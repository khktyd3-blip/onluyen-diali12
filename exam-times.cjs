'use strict';
// Patches only published exam time metadata; never accesses Firestore.
const {C,PROJECT,PREFIX,MANIFEST,sha,json}=require('./pack.cjs');
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const validTime=n=>Number.isInteger(n)&&n>=1&&n<=180;
const setID=/^e-G[A-F0-9]{20}$/,fixedID=/^D0[1-6]$/,partID=/^g0-b0-p[1-9]\d*$/;
const fixedKey='s-fixed-exam-time-v194',max=2*1024*1024,SHA=/^[a-f0-9]{64}$/;
const fail=message=>{throw Object.assign(Error(message),{status:409})};
function requestOK(x){
 if(!obj(x)||x.action!=='exam-times'||!SHA.test(x.expected||'')||!Array.isArray(x.times)||!x.times.length||x.times.length>100)fail('Yêu cầu áp dụng thời gian không hợp lệ.');
 const ids=new Set();
 for(const t of x.times){
  if(!obj(t)||!validTime(t.minutes)||typeof t.id!=='string'||!(setID.test(t.id)||fixedID.test(t.id))||ids.has(t.id)||!validTime(t.previous))fail('Có thời lượng hoặc mã đề không hợp lệ.');
  ids.add(t.id);
 }
 return x;
}
const minutes=n=>validTime(n)?n:45;
async function patchExamTimes(previous,request,readPart,now=Date.now()){
 requestOK(request);
 if(!obj(previous)||previous.format!=='diali-public-v192'||previous.project!==PROJECT||!obj(previous.index)||!SHA.test(previous.version)||sha(json(previous.index))!==previous.version)fail('Danh mục học liệu chưa hợp lệ. Hãy công bố học liệu trước.');
 if(previous.version!==request.expected)fail('Học liệu đã thay đổi. Hãy kiểm tra lại thời gian trên web trước khi áp dụng.');
 const m=JSON.parse(JSON.stringify(previous)),i=m.index;
 if(!obj(i.catalog)||!obj(i.parts)||!obj(i.groups)||!obj(i.loc)||!Array.isArray(i.groups[0]))fail('Danh mục học liệu không đầy đủ.');
 const keys=i.groups[0].filter(k=>partID.test(k));
 const loaded=new Map(),records=new Map();
 for(const k of keys){
  const meta=i.parts[k];if(!obj(meta)||!SHA.test(meta.hash)||!Number.isInteger(meta.bytes)||meta.bytes<1||meta.bytes>max)fail('Phần học liệu không hợp lệ.');
  const text=await readPart(k);
  if(typeof text!=='string'||Buffer.byteLength(text)!==meta.bytes||sha(text)!==meta.hash)fail('Học liệu trên GitHub chưa khớp danh mục.');
  let d;try{d=JSON.parse(text)}catch{fail('Học liệu không đọc được.')}
  if(!obj(d)||!obj(d[C.theory])||!obj(d[C.qCatalog])||!obj(d[C.qRevisions])||Object.keys(d).length!==3)fail('Phần học liệu không hợp lệ.');
  loaded.set(k,d);
  for(const [id,n] of Object.entries(d[C.theory])){if(records.has(id))fail('Mục học liệu trùng lặp.');records.set(id,{k,n})}
 }
 const files={},dirty=new Set();
 // Validate ALL requested changes first; no partial publication.
 for(const t of request.times){
  if(fixedID.test(t.id)){
   const n=records.get(fixedKey)?.n;
   if(n&&(!obj(n)||n.kind!=='fixedExamTime194'||!obj(n.minutes)))fail('Cấu hình đề tham khảo không hợp lệ.');
   if(minutes(n?.minutes?.[t.id])!==t.previous)fail('Thời lượng trên web đã thay đổi; kiểm tra lại.');
  }else{
   const n=records.get(t.id)?.n;
   if(!obj(n)||n.kind!=='set'||n.mode!=='exam'||n.active===false||!Array.isArray(n.queue)||!n.queue.length)fail('Có đề chưa được công bố hoặc không còn tính giờ. Hãy công bố học liệu trước.');
   if(minutes(n.durationMinutes)!==t.previous)fail('Thời lượng trên web đã thay đổi; kiểm tra lại.');
  }
 }
 for(const t of request.times){
  if(t.minutes===t.previous)continue;
  if(fixedID.test(t.id)){
   let r=records.get(fixedKey);
   if(!r){
    // A dedicated appended common part keeps existing part sizes unchanged.
    let n=1;while(i.parts['g0-b0-p'+n])n++;
    const k='g0-b0-p'+n,d={[C.qCatalog]:{},[C.qRevisions]:{},[C.theory]:{}};
    r={k,n:{kind:'fixedExamTime194',minutes:{},updated:now}};d[C.theory][fixedKey]=r.n;
    loaded.set(k,d);records.set(fixedKey,r);i.groups[0].push(k);
   }
   r.n.minutes[t.id]=t.minutes;dirty.add(r.k);
  }else{const r=records.get(t.id);r.n.durationMinutes=t.minutes;dirty.add(r.k)}
 }
 if(dirty.size){
  for(const k of dirty){const s=json(loaded.get(k));if(Buffer.byteLength(s)>max)fail('Phần học liệu vượt giới hạn; hãy công bố học liệu đầy đủ.');files[PREFIX+k+'.json']=s;i.parts[k]={hash:sha(s),bytes:Buffer.byteLength(s)}}
  const body=json(i);if(Buffer.byteLength(body)>8*1024*1024)fail('Danh mục quá lớn; hãy công bố học liệu đầy đủ.');
  m.version=sha(body);m.created=Math.max(now,Number(previous.created)+1);m.index=JSON.parse(body);files[MANIFEST]=JSON.stringify(m);
 }
 return {manifest:m,files,counts:{active:Object.values(i.catalog).filter(x=>x.active).length,revisions:Object.keys(i.loc).length,theory:records.size,parts:Object.keys(i.parts).length},times:request.times.length};
}
module.exports={requestOK,patchExamTimes};
