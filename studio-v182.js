/* V18.2: matrix allocation, evidence, essay schema. No network or schema migration. */
(function(g){
"use strict";
const types={mc:"Nhiều lựa chọn",tf:"Đúng – sai",short:"Trả lời ngắn"};
const levels=["all","Nhận biết","Thông hiểu","Vận dụng","Chưa phân loại"];
function distinct(qs,root){return [...new Map(qs.filter(q=>q&&types[q.type]&&!q.generated&&root(q.id)).map(q=>[root(q.id),q])).values()]}
function scopePool(scope,qs,pub,root){
 if(scope==="all")return distinct([10,11,12].flatMap(n=>g.ArchV14.regularQuestions(qs,n,root)),root);
 if(/^g(10|11|12)$/.test(scope))return g.ArchV14.regularQuestions(qs,Number(scope.slice(1)),root);
 if(!/^b\d+$/.test(scope))return [];
 const id=Number(scope.slice(1)),l=g.ArchV14.primary(id),r=pub[scope];
 if(g.SpecialtyV18.is(l))return r&&!g.SpecialtyV18.config(r).archived?g.SpecialtyV18.pool(id,r,qs,root):[];
 return l&&["lesson","special"].includes(l.kind)&&!l.practice?distinct(qs.filter(q=>g.ArchV14.idsFor(id,false).includes(Number(q.lesson))),root):[];
}
function shuffled(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function candidates(row,qs,pub,root){return scopePool(row.scope,qs,pub,root).filter(q=>q.type===row.type&&(row.level==="all"||(row.level==="Chưa phân loại"?!levels.slice(1,4).includes(q.difficulty):q.difficulty===row.level)))}
function matrix(rows,qs,pub,root){
 if(!rows.length||rows.length>40||rows.some(r=>!types[r.type]||!levels.includes(r.level)||!Number.isInteger(r.count)||r.count<1||r.count>100)||rows.reduce((s,r)=>s+r.count,0)>100)throw Error("Ma trận cần 1–40 dòng, tổng 1–100 câu.");
 const pools=rows.map(r=>shuffled(candidates(r,qs,pub,root))), slots=rows.flatMap((r,i)=>Array.from({length:r.count},()=>i)),match=new Map(),assigned=new Map();
 function augment(slot,seen){for(const q of pools[slots[slot]]){const k=root(q.id);if(seen.has(k))continue;seen.add(k);if(!match.has(k)||augment(match.get(k),seen)){match.set(k,slot);assigned.set(slot,q);return true}}return false}
 const ordered=slots.map((_,i)=>i).sort((a,b)=>pools[slots[a]].length-pools[slots[b]].length);
 for(const slot of ordered)if(!augment(slot,new Set()))throw Error("Không đủ câu khác nhau tại dòng "+(slots[slot]+1)+". Kho dòng này có "+pools[slots[slot]].length+" câu; có thể trùng với dòng khác. Hãy giảm số câu hoặc mở rộng phạm vi.");
 return rows.map((r,i)=>slots.flatMap((x,s)=>x===i?[assigned.get(s)]:[]));
}
function evidence(qs,records,bank,grade,valid){
 let attempted=0,full=0,units=0,correct=0,wrong=[];
 const unique=distinct(qs,id=>bank.root(id));
 for(const q of unique){const a=bank.latestRecord(records||{},q.id),r=a?.record,actual=a?.question;if(!r||!actual||!valid(actual,r.answer))continue;
 const gr=grade(actual,r.answer);attempted++;units+=gr.total;correct+=gr.count;if(gr.correct)full++;else wrong.push(q)}
 const accuracy=units?Math.round(100*correct/units):null;
 return {total:unique.length,attempted,full,units,correct,accuracy,wrong,status:!attempted?"none":attempted<5?"sample":accuracy<70?"weak":"steady"};
}
function revision(e){const s=JSON.stringify([e.prompt,e.guide,e.criteria]);let a=2166136261;for(let i=0;i<s.length;i++){a^=s.charCodeAt(i);a=Math.imul(a,16777619)}return "r"+(a>>>0).toString(36)}
function validateEssay(e){
 if(!/^[A-Za-z0-9_-]{1,80}$/.test(e.id)||!e.prompt?.trim()||e.prompt.length>2000||typeof e.guide!=="string"||e.guide.length>5000||!Array.isArray(e.criteria)||!e.criteria.length||e.criteria.length>16||e.criteria.some(c=>!c.label?.trim()||c.label.length>700||!Number.isFinite(c.max)||c.max<=0||c.max%0.25!==0)||e.criteria.reduce((s,c)=>s+c.max,0)>20)throw Error("Kiểm tra lời dẫn, hướng dẫn và tiêu chí. Mỗi điểm theo bước 0,25; tổng tối đa 20.");
 return {...e,rev:revision(e),active:e.active!==false};
}
function essays(r){return Array.isArray(r?.meta?.v182?.essays)?r.meta.v182.essays:[]}
function history(r){return Array.isArray(r?.meta?.v182?.history)?r.meta.v182.history:[]}
function mergeEssays(pub,next){const old=history(pub).slice();for(const e of essays(pub))if(!next.some(x=>x.id===e.id&&x.rev===e.rev)&&!old.some(x=>x.id===e.id&&x.rev===e.rev))old.push(e);if(old.length>40)throw Error("Đã đạt giới hạn phiên bản lưu cùng chuyên đề (40). Tạo chuyên đề mới để giữ lịch sử.");return {essays:next,history:old}}
function rubric(r,id,rev){return [...essays(r),...history(r)].find(e=>e.id===id&&e.rev===rev)}
function total(e){return e.criteria.reduce((s,c)=>s+c.max,0)}
function balanced(groups,n,root,priority=()=>0){
 const buckets=groups.map(a=>shuffled(a).sort((x,y)=>priority(x)-priority(y))),seen=new Set(),out=[];
 while(out.length<n){let changed=false;for(const a of buckets){while(a.length&&seen.has(root(a[0].id)))a.shift();if(a.length&&out.length<n){const q=a.shift();seen.add(root(q.id));out.push(q);changed=true}}if(!changed)break}
 return out;
}
g.StudioV182={types,levels,distinct,scopePool,shuffled,candidates,matrix,evidence,revision,validateEssay,essays,history,mergeEssays,rubric,total,balanced};
})(window);
