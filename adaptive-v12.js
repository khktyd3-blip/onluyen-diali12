/* V12: phân tích kết quả hiện có, không lưu thêm dữ liệu cá nhân hoặc gọi AI bên ngoài. */
(function(global){
"use strict";
const TYPES=["mc","tf","short"],LABELS={mc:"Nhiều lựa chọn",tf:"Đúng – sai",short:"Trả lời ngắn"};
const MIN=5,WEAK=70,GOOD=85;
function blank(key,title){return {key,title,available:0,attempted:0,correct:0,units:0,full:0,accuracy:null,status:"empty"}}
function finish(s){s.accuracy=s.units?100*s.correct/s.units:null;s.status=s.attempted===0?"empty":s.attempted<MIN?"insufficient":s.accuracy<WEAK?"weak":s.accuracy<GOOD?"practice":"good";return s}
function add(s,g){s.available++;if(g){s.attempted++;s.correct+=g.count;s.units+=g.total;s.full+=+g.correct}}
function pool(store,lessons){
 const ids=new Set(lessons.map(l=>Number(l.id))),seen=new Set();
 return store.activeQuestions().filter(q=>{const r=store.root(q.id);if(seen.has(r)||!ids.has(Number(q.lesson))||Number(q.term||1)!==1||!TYPES.includes(q.type))return false;seen.add(r);return true})
}
function analyze(questions,lessons,records,store,grade,valid){
 const lm=new Map(lessons.map(l=>[Number(l.id),blank(Number(l.id),l.title)])),tm=new Map(TYPES.map(t=>[t,blank(t,LABELS[t])])),cells=new Map(),overall=blank("all","Tất cả"),items=[];
 for(const l of lessons)for(const t of TYPES)cells.set(Number(l.id)+":"+t,blank(Number(l.id)+":"+t,l.title+" · "+LABELS[t]));
 for(const q of questions){
  const lesson=Number(q.lesson),l=lm.get(lesson),t=tm.get(q.type),cell=cells.get(lesson+":"+q.type);if(!l||!t||!cell)continue;
  const latest=store.latestRecord(records||{},q.id);let g=null,last=0;
  if(latest&&latest.question&&latest.record&&valid(latest.question,latest.record.answer)){
   const a=grade(latest.question,latest.record.answer);
   if(a&&Number.isFinite(a.count)&&Number.isFinite(a.total)&&a.total>0&&a.count>=0&&a.count<=a.total){g=a;last=Number(latest.record.last)||0}
  }
  for(const s of [l,t,cell,overall])add(s,g);
  items.push({q,root:store.root(q.id),g,last});
 }
 const byLesson=[...lm.values()].map(finish),byType=[...tm.values()].map(finish);
 return{overall:finish(overall),lessons:byLesson,types:byType,cells:[...cells.values()].map(finish),items}
}
function orderedWeak(stats){return stats.filter(s=>s.status==="weak").sort((a,b)=>a.accuracy-b.accuracy||b.attempted-a.attempted||String(a.key).localeCompare(String(b.key),"vi",{numeric:true}))}
function focus(profile){
 const weak=orderedWeak(profile.lessons);
 if(weak.length)return{kind:"weak",ids:weak.slice(0,2).map(x=>x.key),types:orderedWeak(profile.types).map(x=>x.key),topics:weak.slice(0,2)};
 const hints=profile.lessons.filter(l=>l.status==="insufficient"&&l.correct<l.units).sort((a,b)=>a.accuracy-b.accuracy||a.attempted-b.attempted);
 const gap=profile.lessons.filter(l=>l.status==="empty"||l.status==="insufficient").sort((a,b)=>a.attempted-b.attempted||a.key-b.key);
 if(gap.length){
  const topics=[...hints,...gap.filter(x=>!hints.includes(x))].slice(0,3);
  return{kind:"diagnostic",ids:topics.map(x=>x.key),types:[],topics}
 }
 const topics=[...profile.lessons].filter(x=>x.available).sort((a,b)=>a.accuracy-b.accuracy||a.attempted-b.attempted).slice(0,2);
 return{kind:"review",ids:topics.map(x=>x.key),types:profile.types.filter(t=>t.status==="weak"||t.status==="practice").sort((a,b)=>a.accuracy-b.accuracy).map(t=>t.key),topics}
}
/* Tạo lượt luyện trên các câu đã duyệt, không đổi ID, không tạo văn bản câu hỏi. */
function build(profile,opts={}){
 const lesson=Number(opts.lesson)||0,type=TYPES.includes(opts.type)?opts.type:"all",n=Math.max(1,Math.min(30,Number(opts.count)||10));
 const scope=profile.items.filter(x=>(!lesson||Number(x.q.lesson)===lesson)&&(type==="all"||x.q.type===type));
 const f=focus(profile),focused=lesson?scope:scope.filter(x=>f.ids.includes(Number(x.q.lesson))),target=focused.length?focused:scope;
 const picked=[],used=new Set(),families=new Set(),lessonCounts={},typeCounts={};
 function pick(from,amount,rank=()=>0){
  for(let i=0;i<amount;i++){
   const candidates=from.filter(x=>!used.has(x.root));
   if(!candidates.length||picked.length>=n)break;
   candidates.sort((a,b)=>(+families.has(a.q.family||a.root)-+families.has(b.q.family||b.root))||rank(a)-rank(b)||(lessonCounts[a.q.lesson]||0)-(lessonCounts[b.q.lesson]||0)||(typeCounts[a.q.type]||0)-(typeCounts[b.q.type]||0)||a.last-b.last||String(a.root).localeCompare(String(b.root)));
   const x=candidates[0];picked.push(x);used.add(x.root);families.add(x.q.family||x.root);lessonCounts[x.q.lesson]=(lessonCounts[x.q.lesson]||0)+1;typeCounts[x.q.type]=(typeCounts[x.q.type]||0)+1;
  }
 }
 const bad=x=>x.g&&!x.g.correct,never=x=>!x.g,rank=x=>((f.types.includes(x.q.type)?0:1)*2)+(x.g?x.g.count/x.g.total:0);
 if(!lesson&&type==="all"&&profile.overall.attempted<MIN){
  // Chưa có đủ bằng chứng: khảo sát cả 3 dạng, trải đều các bài đã chọn.
  const mc=Math.round(n*.6),tf=Math.floor((n-mc)/2),counts=[mc,tf,n-mc-tf];
  TYPES.forEach((t,i)=>pick(scope.filter(x=>x.q.type===t),counts[i],x=>never(x)?0:bad(x)?1:2));
 }else{
  pick(target.filter(bad),Math.ceil(n*.4),rank);
  pick(target.filter(never),Math.ceil(n*.4),rank);
  // Câu đã làm đúng hoặc câu mới ngoài trọng tâm để duy trì kiến thức; không vượt phạm vi yêu cầu.
  const outside=scope.filter(x=>!f.ids.includes(Number(x.q.lesson)));
  pick(lesson||type!=="all"?target:outside,Math.min(2,n-picked.length),x=>never(x)?0:bad(x)?1:2);
  pick(target,n-picked.length,x=>bad(x)?0:never(x)?1:2);
 }
 pick(scope,n-picked.length,x=>bad(x)?0:never(x)?1:2);
 return{questions:picked.map(x=>x.q),focus:f,scope:scope.length,reviewed:picked.filter(bad).length,newCount:picked.filter(never).length}
}
function aggregate(profiles,field){
 const m=new Map();
 for(const p of profiles)for(const s of p[field]){
  if(!m.has(s.key))m.set(s.key,{key:s.key,title:s.title,students:0,empty:0,insufficient:0,qualified:0,weak:0,practice:0,good:0,sum:0,average:null,attempted:0});
  const r=m.get(s.key);r.students++;r.attempted+=s.attempted;
  if(s.status==="empty")r.empty++;else if(s.status==="insufficient")r.insufficient++;else{r.qualified++;r[s.status]++;r.sum+=s.accuracy}
 }
 return [...m.values()].map(r=>({...r,average:r.qualified?r.sum/r.qualified:null}))
}

// Lịch sử nộp bài: chỉ so sánh các lần có cùng mã câu hỏi/phiên bản, cùng cách làm.
function sessionMetric(s,byId,grade){
 if(!s||!Array.isArray(s.queue)||!s.queue.length||new Set(s.queue).size!==s.queue.length||!Number.isFinite(s.ended)||s.queue.some(id=>!byId[id]))return null;
 let correct=0,units=0,points=0,full=0;
 for(const id of s.queue){const g=grade(byId[id],s.answers?.[id]);correct+=g.count;units+=g.total;points+=g.points;full+=+g.correct}
 const exam=s.mode==="exam"&&s.queue.length===28&&s.queue.filter(id=>byId[id].type==="mc").length===18&&s.queue.filter(id=>byId[id].type==="tf").length===4&&s.queue.filter(id=>byId[id].type==="short").length===6;
 if(!units||!Number.isFinite(correct)||!Number.isFinite(points))return null;
 return{session:s,accuracy:100*correct/units,score:exam?Math.round(points*100)/100:null,exam,full,total:s.queue.length,correct,units};
}
function timeline(sessions,byId,grade){
 const seen=new Set();
 return (Array.isArray(sessions)?sessions:Object.values(sessions||{})).filter(s=>s?.id&&!seen.has(s.id)&&(seen.add(s.id),true)).map(s=>sessionMetric(s,byId,grade)).filter(Boolean).sort((a,b)=>a.session.ended-b.session.ended||a.session.id.localeCompare(b.session.id))
}
function comparableKey(m){
 const s=m.session;return JSON.stringify([m.exam?"exam":"practice",s.assignmentId||"",[...s.queue].sort()])
}
function compare(series){
 if(!series.length)return null;
 const first=series[0],last=series[series.length-1],keys=new Set(series.map(comparableKey));
 if(keys.size!==1)return null;
 const val=m=>m.exam?m.score:m.accuracy,delta=series.length>=2?Math.round((val(last)-val(first))*(first.exam?100:10))/(first.exam?100:10):null;
 return{series,first,last,delta,attempts:series.length,best:series.reduce((a,b)=>val(a)>=val(b)?a:b),exam:first.exam}
}
function repeated(metrics){
 const groups=new Map();for(const m of metrics){const key=comparableKey(m);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(m)}
 return [...groups.values()].map(compare).filter(x=>x&&x.attempts>=2).sort((a,b)=>b.last.session.ended-a.last.session.ended)
}
function assignmentAttempts(metrics,a){
 const ids=[...a.queue].sort().join("|");
 return compare(metrics.filter(m=>m.session.assignmentId===a.id&&(m.exam?"exam":"practice")===a.mode&&[...m.session.queue].sort().join("|")===ids))
}
global.AdaptiveV12={TYPES,LABELS,MIN,WEAK,GOOD,pool,analyze,orderedWeak,focus,build,aggregate,sessionMetric,timeline,comparableKey,compare,repeated,assignmentAttempts};
})(window);
