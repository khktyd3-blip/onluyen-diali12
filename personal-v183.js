/* V18.3 — purely derived learning recommendations and weekly reports.
   No additional Firestore reads, writes or persisted schema. Vietnam calendar (UTC+7). */
(function(g){
"use strict";
const DAY=86400000,OFFSET=7*3600000,INTERVALS=[1,3,7,14,30],MIN=5,WEAK=70,GOOD=85;
const day=t=>Math.floor((t+OFFSET)/DAY);
const monday=d=>d-((d+3)%7+7)%7; // 1970-01-01 Thursday
const date=d=>new Date(d*DAY).toISOString().slice(0,10);
const dayLabel=d=>{const a=date(d).split("-");return a[2]+"/"+a[1]+"/"+a[0]};
const validTime=(t,now)=>Number.isFinite(t)&&t>0&&t<=now+5*60000;
const asList=s=>Array.isArray(s)?s:Object.values(s||{});
function safeGrade(q,a,grade,valid){
 if(!q||!valid(q,a))return null;
 const x=grade(q,a);
 return x&&Number.isFinite(x.count)&&Number.isFinite(x.total)&&x.total>0&&x.count>=0&&x.count<=x.total?x:null;
}
function activePool(qs,root){
 const map=new Map();
 for(const q of qs||[]){const r=q&&root(q.id);if(r&&!q.generated&&["mc","tf","short"].includes(q.type)&&!map.has(r))map.set(r,q)}
 return map;
}
function events(qs,records,sessions,bank,byId,grade,valid,now=Date.now()){
 const active=activePool(qs,id=>bank.root(id)),ids=new Map([...active].map(([r,q])=>[q.id,r])),daily=new Map(),latestByRoot=new Map();
 function add(root,q,a,t,rank){if(!active.has(root)||!validTime(t,now))return;
  const gr=safeGrade(q,a,grade,valid);if(!gr)return;
  const e={q,gr,t,rank},l=latestByRoot.get(root);
  if(!l||t>l.t||t===l.t&&rank>=l.rank)latestByRoot.set(root,e);
  if(!ids.has(q.id))return;
  const d=day(t),m=daily.get(root)||new Map(),old=m.get(d);
  const chosen=!old||t>old.t||t===old.t&&rank>=old.rank?e:old;
  m.set(d,{...chosen,hadWrong:!!old?.hadWrong||!gr.correct});
  daily.set(root,m);
 }
 // Completed-session timestamps are the best available historical evidence.
 const seen=new Set();
 for(const s of asList(sessions)){if(!s?.id||seen.has(s.id)||!validTime(s.ended,now)||!Array.isArray(s.queue))continue;seen.add(s.id);
  for(const id of s.queue){const q=byId[id];if(q)add(bank.root(id),q,s.answers?.[id],s.ended,0)}
 }
 // Latest records also include checked responses in unfinished practice.
 for(const [r,q] of active){
  const latest=bank.latestRecord(records||{},q.id);
  if(latest?.question&&latest.record)add(r,latest.question,latest.record.answer,latest.record.last,1);
  const rec=records?.[q.id];if(rec)add(r,q,rec.answer,rec.last,1);
 }
 return {active,daily,latestByRoot};
}
function schedule(qs,records,sessions,bank,byId,grade,valid,now=Date.now()){
 const e=events(qs,records,sessions,bank,byId,grade,valid,now),today=day(now),out=[];
 for(const [root,q] of e.active){
  const latest=e.latestByRoot.get(root),history=[...(e.daily.get(root)||new Map())].sort((a,b)=>a[0]-b[0]);
  let stage=0,due=null,last=null,gr=null;
  for(const [d,x] of history){
   if(!x.gr.correct){stage=0;due=d+INTERVALS[0]}
   else if(due===null||stage===0||x.hadWrong){stage=1;due=d+INTERVALS[1]}
   else if(d>=due){stage=Math.min(stage+1,INTERVALS.length-1);due=d+INTERVALS[stage]}
   // Early correct practice doesn't move the scheduled review or promote the stage.
   last=x.t;gr=x.gr;
  }
  const changed=!!latest&&latest.q.id!==q.id,unseen=!latest;
  if(changed){stage=0;due=today;gr=null}
  out.push({root,q,lesson:g.ArchV14.primary(q.lesson)?.id??q.lesson,stage,due,last:latest?.t??last,gr,changed,unseen,
    isDue:due!==null&&due<=today,wrong:!!gr&&!gr.correct,spaced:!!gr&&gr.correct&&stage>=2&&!changed});
 }
 return {items:out,today};
}
function summarize(items){
 const n=items.length,known=items.filter(x=>!!x.gr&&!x.changed),attempted=known.length,units=known.reduce((a,x)=>a+x.gr.total,0),correct=known.reduce((a,x)=>a+x.gr.count,0),accuracy=units?100*correct/units:null;
 const status=attempted===0?"empty":attempted<MIN?"insufficient":accuracy<WEAK?"weak":accuracy<GOOD?"practice":"good";
 return {available:n,attempted,units,correct,accuracy,status,due:items.filter(x=>x.isDue).length,unseen:items.filter(x=>x.unseen).length,changed:items.filter(x=>x.changed).length,wrong:items.filter(x=>x.wrong).length,spaced:items.filter(x=>x.spaced).length};
}
function profile(s){
 const m=new Map();
 for(const x of s.items){if(!m.has(x.lesson))m.set(x.lesson,[]);m.get(x.lesson).push(x)}
 return {...s,overall:summarize(s.items),topics:[...m].map(([id,items])=>({id,...summarize(items)}))};
}
function select(p,opts={}){
 const n=Math.max(1,Math.min(20,Math.floor(Number(opts.count)||10))),kind=opts.kind||"daily",items=p.items.filter(x=>(!opts.lesson||x.lesson===Number(opts.lesson))&&(!opts.type||opts.type==="all"||x.q.type===opts.type));
 const topicMap=new Map(p.topics.map(t=>[t.id,t])),picked=[],roots=new Set(),families=new Set(),lessonCounts=new Map(),typeCounts=new Map();
 const priority=x=>{const t=topicMap.get(x.lesson);return t?.status==="weak"?0:t?.status==="insufficient"?1:t?.status==="empty"?2:t?.status==="practice"?3:4};
 function pick(pool,count,rank){
  for(let i=0;i<count&&picked.length<n;i++){
   const arr=pool.filter(x=>!roots.has(x.root));
   arr.sort((a,b)=>Number(families.has(a.q.family||a.root))-Number(families.has(b.q.family||b.root))||rank(a)-rank(b)||(lessonCounts.get(a.lesson)||0)-(lessonCounts.get(b.lesson)||0)||(typeCounts.get(a.q.type)||0)-(typeCounts.get(b.q.type)||0)||(a.last||0)-(b.last||0)||String(a.root).localeCompare(String(b.root)));
   const x=arr[0];if(!x)break;
   picked.push(x);roots.add(x.root);families.add(x.q.family||x.root);lessonCounts.set(x.lesson,(lessonCounts.get(x.lesson)||0)+1);typeCounts.set(x.q.type,(typeCounts.get(x.q.type)||0)+1);
  }
 }
 const due=items.filter(x=>x.isDue),fresh=items.filter(x=>x.unseen),wrong=items.filter(x=>x.wrong);
 const dueRank=x=>(x.changed||x.wrong?0:1000)+priority(x)*100+Math.max(-90,(x.due??p.today)-p.today);
 if(kind==="due")pick(due,n,dueRank);
 else if(kind==="wrong")pick(wrong,n,x=>priority(x)*100+(x.gr.count/x.gr.total)*10);
 else if(kind==="topic"){
  pick(due,Math.ceil(n*.4),dueRank);
  pick(fresh,Math.ceil(n*.5),priority);
  pick(wrong,n-picked.length,x=>priority(x)*100+x.gr.count/x.gr.total*10);
  pick(due,n-picked.length,dueRank);pick(fresh,n-picked.length,priority);
 }else{
  pick(due,Math.ceil(n*.6),dueRank);
  pick(fresh,n-picked.length,priority);
  pick(due,n-picked.length,dueRank);
 }
 // Automatic daily plan never fills with early reviews or same-day corrections.
 return {items:picked,questions:picked.map(x=>x.q),due:picked.filter(x=>x.isDue).length,fresh:picked.filter(x=>x.unseen).length,wrong:picked.filter(x=>x.wrong).length};
}
function windows(now=Date.now(),offset=0,num=4){
 const today=day(now),end=monday(today)-Math.max(0,Math.min(52,Math.floor(offset)||0))*7;
 return Array.from({length:num},(_,i)=>{const start=end-(num-i-1)*7;return {start,end:start+7,label:dayLabel(start)+" – "+dayLabel(start+6),partial:start<=today&&today<start+7}});
}
function weekly(qs,sessions,bank,byId,grade,valid,now=Date.now(),offset=0){
 const pool=activePool(qs,id=>bank.root(id)),ws=windows(now,offset),buckets=ws.map(w=>({...w,days:new Set(),sessions:new Set(),entries:new Map(),modeEntries:new Map()})),seen=new Set();
 for(const s of asList(sessions)){
  if(!s?.id||seen.has(s.id)||!Array.isArray(s.queue)||!validTime(s.ended,now))continue;
  seen.add(s.id);const d=day(s.ended),w=buckets.find(b=>d>=b.start&&d<b.end);if(!w)continue;
  for(const id of s.queue){const q=byId[id],root=q&&bank.root(id);if(!root||!pool.has(root))continue;
   const gr=safeGrade(q,s.answers?.[id],grade,valid);if(!gr)continue;
   const entry={root,id,mode:s.mode==="exam"?"exam":"practice",t:s.ended,gr,sid:String(s.id)},old=w.entries.get(root);
   const later=o=>!o||entry.t>o.t||entry.t===o.t&&entry.sid>o.sid;
   if(later(old))w.entries.set(root,entry);
   const k=JSON.stringify([id,entry.mode]);
   if(later(w.modeEntries.get(k)))w.modeEntries.set(k,entry);
   w.sessions.add(s.id);w.days.add(d);
  }
 }
 return buckets.map(w=>{let units=0,correct=0;for(const x of w.entries.values()){units+=x.gr.total;correct+=x.gr.count}return {...w,days:w.days.size,sessions:w.sessions.size,questions:w.entries.size,units,correct,accuracy:units?100*correct/units:null}});
}
function compareWeeks(a,b){
 if(!a||!b)return {questions:0,units:0,before:null,after:null,delta:null};
 // Same exact question revision AND practice/exam mode; keep at most one pair per root.
 const pairs=new Map();
 for(const [k,x] of b.modeEntries){const y=a.modeEntries.get(k);if(!y||x.root!==y.root)continue;const old=pairs.get(x.root);if(!old||x.t>old.x.t||x.t===old.x.t&&y.t>old.y.t)pairs.set(x.root,{x,y})}
 let units=0,pre=0,post=0;for(const {x,y} of pairs.values()){if(x.gr.total!==y.gr.total)continue;units+=x.gr.total;pre+=y.gr.count;post+=x.gr.count}
 const n=pairs.size,before=units?pre*100/units:null,after=units?post*100/units:null;
 return {questions:n,units,before,after,delta:n>=MIN&&units?(post-pre)*100/units:null};
}
function aggregate(weeks){
 const n=weeks.length,active=weeks.filter(w=>w.questions>0).length,questions=weeks.reduce((s,w)=>s+w.questions,0),sessions=weeks.reduce((s,w)=>s+w.sessions,0),units=weeks.reduce((s,w)=>s+w.units,0),correct=weeks.reduce((s,w)=>s+w.correct,0);
 return {students:n,active,questions,sessions,units,correct,accuracy:units?100*correct/units:null};
}
g.PersonalV183={MIN,WEAK,GOOD,INTERVALS,day,dayLabel,monday,windows,activePool,events,schedule,summarize,profile,select,weekly,compareWeeks,aggregate};
})(window);
