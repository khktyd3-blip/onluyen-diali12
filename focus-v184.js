/* V18.4 – focus policy, local attempt state, and validated aggregate report.
   No browser history, camera, microphone, or extra Firestore operations. */
(function(g){
"use strict";
const MINUTES=[10,15,25,45],LIMITS=[0,3,5,10],MAX_MS=7*86400000,MAX_COUNT=10000;
const finite=n=>typeof n==="number"&&Number.isFinite(n);
function number(n,max=MAX_MS){return finite(n)?Math.max(0,Math.min(max,Math.round(n))):0}
function policy(raw,mode="practice"){
 if(!raw||!["focus","strict"].includes(raw.mode))return null;
 const strict=raw.mode==="strict"&&mode==="exam";
 const minutes=mode==="exam"?(Number.isInteger(raw.minutes)&&raw.minutes>=1&&raw.minutes<=180?raw.minutes:45):MINUTES.includes(Number(raw.minutes))?Number(raw.minutes):15;
 const limit=LIMITS.includes(Number(raw.limit))?Number(raw.limit):0;
 return {mode:strict?"strict":"focus",minutes,limit,autoSubmit:strict&&limit>0&&raw.autoSubmit===true};
}
function create(raw,mode,source,now=Date.now()){
 const p=policy(raw,mode);if(!p)return null;
 return {v:1,policy:p,source:source==="teacher"?"teacher":"self",started:now,phase:"idle",since:now,lastSeen:now,visibleMs:0,awayMs:0,pausedMs:0,leaves:0,pauses:0,unknown:0,notice:false};
}
function draft(raw,mode,now=Date.now()){
 if(!raw||raw.v!==1||!finite(raw.started)||raw.started<=0||raw.started>now+300000)return null;
 const p=policy(raw.policy,mode);if(!p)return null;
 const started=Math.min(now,raw.started),stamp=t=>finite(t)?Math.max(started,Math.min(now,t)):started;
 const cap=Math.max(0,Math.min(MAX_MS,now-started)),visibleMs=number(raw.visibleMs,cap),awayMs=number(raw.awayMs,cap-visibleMs);
 return {v:1,policy:p,source:raw.source==="teacher"?"teacher":"self",started,phase:["active","away","paused","idle","done"].includes(raw.phase)?raw.phase:"idle",since:stamp(raw.since),lastSeen:stamp(raw.lastSeen),visibleMs,awayMs,pausedMs:number(raw.pausedMs,cap-visibleMs-awayMs),leaves:number(raw.leaves,MAX_COUNT),pauses:number(raw.pauses,MAX_COUNT),unknown:number(raw.unknown,MAX_COUNT),notice:raw.notice===true};
}
function span(f,now){return Math.max(0,Math.min(MAX_MS,now-f.since))}
function close(f,now){
 if(f.phase==="active")f.visibleMs=number(f.visibleMs+span(f,now));
 if(f.phase==="away")f.awayMs=number(f.awayMs+span(f,now));
 // Deliberate pause is distinct from page hidden. An uncertain crash gap is not timed.
 if(f.phase==="paused")f.pausedMs=number(f.pausedMs+span(f,now));
 f.since=now;f.lastSeen=now;
}
function recover(raw,mode,now=Date.now()){
 const f=draft(raw,mode,now);if(!f)return null;
 if(f.phase==="active"){
  const end=Math.max(f.since,Math.min(now,f.lastSeen));
  close(f,end);f.unknown=number(f.unknown+1,MAX_COUNT);
  f.phase="idle";f.since=now;f.lastSeen=now; // Unknown gap not miscounted as away.
  f.notice=true;
 }
 return f;
}
function enter(f,now=Date.now()){
 if(!f||f.phase==="done"||f.phase==="active")return false;
 const previous=f.phase;close(f,now);f.phase="active";
 if(previous==="away")f.notice=true;
 return true;
}
function leave(f,now=Date.now()){
 if(!f||f.phase!=="active")return false;
 close(f,now);f.phase="away";f.leaves=number(f.leaves+1,MAX_COUNT);f.notice=true;return true;
}
function pause(f,now=Date.now()){
 if(!f||f.phase==="done"||f.phase==="paused"||f.phase==="idle")return false;
 if(f.policy.mode==="strict"){
  // Explicit exit from strict quiz is one leaving event; subsequent hide doesn't double-count.
  return f.phase==="active"?leave(f,now):false;
 }
 close(f,now);f.phase="paused";f.pauses=number(f.pauses+1,MAX_COUNT);return true;
}
function heartbeat(f,now=Date.now()){if(f?.phase==="active")f.lastSeen=Math.max(f.lastSeen,now)}
function shouldSubmit(f){return !!(f&&f.policy.mode==="strict"&&f.policy.autoSubmit&&f.policy.limit>0&&f.leaves>=f.policy.limit)}
function snapshot(f,now=Date.now()){
 if(!f)return null;
 const cap=Math.max(0,Math.min(MAX_MS,now-f.started)),visibleMs=number(f.visibleMs+(f.phase==="active"?span(f,now):0),cap),awayMs=number(f.awayMs+(f.phase==="away"?span(f,now):0),cap-visibleMs);
 return {visibleMs,awayMs,pausedMs:number(f.pausedMs+(f.phase==="paused"?span(f,now):0),cap-visibleMs-awayMs),leaves:f.leaves,pauses:f.pauses,unknown:f.unknown};
}
function complete(f,now=Date.now(),reason="manual"){
 if(!f)return null;
 const totals=snapshot(f,now);close(f,now);f.phase="done";
 return {...totals,v:1,policy:{...f.policy},source:f.source,started:f.started,reason:reason==="focus"&&shouldSubmit(f)?"focus":reason==="time"?"time":"manual"};
}
function report(raw,mode,started,ended){
 if(!raw||raw.v!==1||!finite(raw.started)||!finite(started)||!finite(ended)||ended<started||raw.started<started-1000||raw.started>ended)return null;
 const p=policy(raw.policy,mode);if(!p)return null;
 // Reject malformed numeric fields, rather than silently presenting data as zero.
 for(const k of ["visibleMs","awayMs","pausedMs","leaves","pauses","unknown"])if(!finite(raw[k])||raw[k]<0||!Number.isInteger(raw[k]))return null;
 const cap=Math.max(0,Math.min(MAX_MS,ended-Math.max(started,raw.started)));
 if(raw.visibleMs+raw.awayMs+raw.pausedMs>cap+2000||[raw.leaves,raw.pauses,raw.unknown].some(n=>n>MAX_COUNT))return null;
 const visibleMs=number(raw.visibleMs,cap),awayMs=number(raw.awayMs,cap-visibleMs),pausedMs=number(raw.pausedMs,cap-visibleMs-awayMs);
 const reason=raw.reason==="focus"&&p.autoSubmit&&raw.leaves>=p.limit?"focus":raw.reason==="time"&&mode==="exam"?"time":"manual";
 return {v:1,policy:p,source:raw.source==="teacher"?"teacher":"self",started:Math.max(started,raw.started),visibleMs,awayMs,pausedMs,leaves:raw.leaves,pauses:raw.pauses,unknown:raw.unknown,reason};
}
function duration(ms){let s=Math.max(0,Math.floor(Number(ms||0)/1000));const h=Math.floor(s/3600);s%=3600;const m=Math.floor(s/60);return (h?h+" giờ ":"")+m+" phút "+s%60+" giây"}
g.FocusV184={MINUTES,LIMITS,policy,create,draft,recover,enter,leave,pause,heartbeat,shouldSubmit,snapshot,complete,report,duration};
})(window);
