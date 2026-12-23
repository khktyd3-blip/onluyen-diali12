/* Public learning material V19.2. Manifest + content-verified lesson shards.
 * All caches separate from student state. V19.0 public snapshot stays as recovery.
 */
(function(g){
'use strict';
const V=g.ContentV19, URLROOT='hoc-lieu-v192/', FORMAT='diali-public-v192', PROJECT=V.PROJECT, TTL=V.TTL;
const grades=[10,11,12], SHA=/^[a-f0-9]{64}$/, KEY=/^g(?:0|10|11|12)-b\d+-p\d+$/, Q=/^Q[A-F0-9]{20}$/;
const safe=x=>typeof x==='string'&&x.length>0&&x.length<=200&&!['__proto__','constructor','prototype'].includes(x)&&!x.includes('/');
const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('');
const size=s=>new TextEncoder().encode(s).length;
const ordered=x=>Array.isArray(x)?x.map(ordered):obj(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,ordered(x[k])])):x;
const json=x=>JSON.stringify(ordered(x));
const empty=C=>({[C.qCatalog]:Object.create(null),[C.qRevisions]:Object.create(null),[C.theory]:Object.create(null)});
let dbp,manifest=null,checked=0,last=null,flight=Promise.resolve(),neededGrades=new Set(),neededRefs=new Set(),memory=new Map();
function db(){
 if(!g.indexedDB)return Promise.resolve(null);
 return dbp||(dbp=new Promise(res=>{try{const r=g.indexedDB.open('dia12-public-content-v192',1);r.onupgradeneeded=()=>r.result.createObjectStore('public');r.onsuccess=()=>res(r.result);r.onerror=r.onblocked=()=>res(null)}catch{res(null)}}));
}
async function read(key){try{const d=await db();if(!d)return null;return await new Promise((res,rej)=>{const t=d.transaction('public','readonly'),q=t.objectStore('public').get(key);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})}catch{return null}}
async function write(key,val){try{const d=await db();if(!d)return false;return await new Promise((res,rej)=>{const t=d.transaction('public','readwrite');t.objectStore('public').put(val,key);t.oncomplete=()=>res(true);t.onerror=t.onabort=()=>rej(t.error)})}catch{return false}}
async function verifyManifest(m){
 if(!obj(m)||m.format!==FORMAT||m.project!==PROJECT||!SHA.test(m.version)||!Number.isFinite(m.created)||!obj(m.index))throw Error('Danh mục học liệu không hợp lệ.');
 const i=m.index;
 if(!['catalog','meta','loc','groups','parts'].every(k=>obj(i[k]))||size(json(i))>8*1024*1024||await hash(json(i))!==m.version)throw Error('Danh mục sai mã kiểm tra.');
 const seen=new Set();
 for(const grade of [0,...grades]){
  if(!Array.isArray(i.groups[grade]))throw Error('Thiếu nhóm học liệu.');
  for(const k of i.groups[grade]){
   if(!KEY.test(k)||!k.startsWith('g'+grade+'-')||seen.has(k)||!obj(i.parts[k])||!SHA.test(i.parts[k].hash)||!Number.isInteger(i.parts[k].bytes)||i.parts[k].bytes<1||i.parts[k].bytes>2*1024*1024)throw Error('Mục dữ liệu không hợp lệ.');
   seen.add(k);
  }
 }
 if(seen.size!==Object.keys(i.parts).length)throw Error('Danh mục chứa phần không nhận dạng.');
 for(const [id,k] of Object.entries(i.loc))if(!Q.test(id)||!seen.has(k))throw Error('Bản đồ câu hỏi không hợp lệ.');
 for(const [id,c] of Object.entries(i.catalog))if(!safe(id)||!obj(c)||!safe(c.currentId)||typeof c.active!=='boolean'||c.active&&Q.test(c.currentId)&&!i.loc[c.currentId])throw Error('Danh mục câu hỏi không đầy đủ.');
 for(const id of Object.keys(i.meta))if(!V.noteId(id)||!obj(i.meta[id]))throw Error('Danh mục chủ đề không hợp lệ.');
 return m;
}
async function fetchText(path,max){
 const ac=new AbortController(),t=setTimeout(()=>ac.abort(),18000);
 try{const r=await fetch(new URL(URLROOT+path,g.location.href),{cache:'no-cache',credentials:'same-origin',signal:ac.signal});if(!r.ok)throw Object.assign(Error('Học liệu chưa sẵn sàng ('+r.status+').'),{status:r.status});if(Number(r.headers.get('content-length'))>max)throw Error('Tệp quá lớn.');const s=await r.text();if(size(s)>max)throw Error('Tệp quá lớn.');return s}finally{clearTimeout(t)}
}
async function part(C,m,k,cacheOnly=false){
 const info=m.index.parts[k],id='part:'+info.hash;
 if(memory.has(id))return memory.get(id);
 async function validate(s){
  if(typeof s!=='string'||size(s)!==info.bytes||await hash(s)!==info.hash)throw Error('Học liệu không khớp phiên bản.');
  const d=JSON.parse(s);
  if(!obj(d)||Object.keys(d).length!==3||!obj(d[C.qCatalog])||Object.keys(d[C.qCatalog]).length||!obj(d[C.qRevisions])||!obj(d[C.theory]))throw Error('Không đúng cấu trúc học liệu.');
  for(const [id,r] of Object.entries(d[C.qRevisions])){
   if(m.index.loc[id]!==k||!Q.test(id)||!obj(r)||!safe(r.rootId)||!obj(r.question)||!['mc','tf','short'].includes(r.question.type))throw Error('Câu hỏi không khớp danh mục.');
  }
  for(const [id,key] of Object.entries(m.index.loc))if(key===k&&!d[C.qRevisions][id])throw Error('Thiếu câu hỏi trong phần học liệu.');
  for(const id of Object.keys(d[C.theory]))if(!V.noteId(id))throw Error('Mục học liệu không hợp lệ.');
  return d;
 }
 const saved=await read(id);if(saved)try{const d=await validate(saved);memory.set(id,d);return d}catch{}
 if(cacheOnly||g.navigator?.onLine===false)throw Error('Phần học liệu chưa có trên máy.');
 const s=await fetchText(k+'.json?v='+info.hash,2*1024*1024);const d=await validate(s);memory.set(id,d);await write(id,s);return d;
}
async function currentManifest(force){
 if(!manifest){const saved=await read('manifest');if(saved)try{manifest=await verifyManifest(saved);checked=Number(await read('checked'))||0}catch{}}
 if(g.navigator?.onLine===false){if(manifest)return {m:manifest,stale:true};throw Error('Chưa lưu danh mục trên thiết bị.')}
 if(manifest&&!force&&Date.now()-checked<TTL)return {m:manifest,stale:false};
 try{
  const m=await verifyManifest(JSON.parse(await fetchText('manifest.json',9*1024*1024)));
  if(manifest&&m.created<manifest.created&&m.version!==manifest.version)throw Error('Máy chủ đang trả phiên bản cũ.');
  return {m,stale:false,fetched:true};
 }catch(e){if(manifest)return {m:manifest,stale:true};throw e}
}
function hasGrade(n){return last?.complete===true||last?.grades?.includes(Number(n))}
async function assemble(C,m,stale){
 const keys=new Set(m.index.groups[0]);
 for(const n of neededGrades)for(const k of m.index.groups[n]||[])keys.add(k);
 for(const id of neededRefs){const k=m.index.loc[id];if(k)keys.add(k)}
 const d=empty(C);Object.assign(d[C.qCatalog],m.index.catalog);Object.assign(d[C.theory],m.index.meta);
 const list=[...keys];
 for(let i=0;i<list.length;i+=6){
  const batch=await Promise.all(list.slice(i,i+6).map(k=>part(C,m,k)));
  for(const p of batch){Object.assign(d[C.qRevisions],p[C.qRevisions]);Object.assign(d[C.theory],p[C.theory])}
 }
 // Restore previously cached exact revisions that disappeared from the published bank.
 // Do not reintroduce old catalog or teacher data.
 const prior=manifest;
 const archived=[];
 if(prior)for(const id of Object.keys(prior.index.loc)){
  if(d[C.qRevisions][id]||!prior.index.loc[id]||m.index.loc[id])continue;
  try{const x=await part(C,prior,prior.index.loc[id],true);if(x[C.qRevisions][id]){const r=x[C.qRevisions][id];if(neededRefs.has(id))d[C.qRevisions][id]=r;archived.push({id,exists:()=>true,data:()=>r})}}catch{}
 }
 if(archived.length)await V.remember(archived);
 // V19.0 cached old public versions may contain history that is no longer public.
 const legacy=await V.loadCache(C);
 if(legacy)for(const id of neededRefs)if(!d[C.qRevisions][id]&&legacy.data[C.qRevisions][id])d[C.qRevisions][id]=legacy.data[C.qRevisions][id];
 return {...m,data:d,grades:[...neededGrades],stale,version:m.version+':'+list.sort().join(',')};
}
async function run(C,{force=false,grade,all=false,refs=[]}={}){
 const previousGrades=new Set(neededGrades);
 if(grades.includes(Number(grade)))neededGrades.add(Number(grade));
 if(all)grades.forEach(g=>neededGrades.add(g));
 for(const id of refs)if(Q.test(id))neededRefs.add(id);
 if(!neededGrades.size)neededGrades.add(12);
 let cur;
 try{
  cur=await currentManifest(force);
  // Preserve old verified cache if any part of a newer release is unavailable.
  const p=await assemble(C,cur.m,cur.stale);last=p;
  if(manifest?.version!==cur.m.version)await write('manifest',cur.m);
  manifest=cur.m;if(cur.fetched){checked=Date.now();await write('checked',checked)}
  return p;
 }catch(e){
  if(last){neededGrades=previousGrades;return {...last,stale:true,error:e}}
  if(manifest&&cur?.m?.version!==manifest.version)try{last=await assemble(C,manifest,true);return last}catch{}
  // Existing V19.0 file is an explicit recovery path during staged rollout.
  try{const old=await V.load(C,{force:false});last={...old,complete:true,stale:true,version:'v19-fallback:'+old.version};return last}catch(legacyError){throw Error('Học liệu V19.2: '+(e?.message||e)+'; dự phòng V19: '+(legacyError?.message||legacyError))}
 }
}
function load(C,options={}){
 // Sequence requests; avoid races between grade switch, history and version polling.
 const x=flight.then(()=>run(C,options));flight=x.catch(()=>{});return x;
}
g.ContentV192={load,hasGrade,verifyManifest,remember:V.remember,install:V.install};
})(window);
