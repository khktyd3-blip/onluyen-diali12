/* Public exam-time check: static Vercel manifest and common shards only.
 * No Firestore, no student state or localStorage, no timers that poll. */
(function(g){
'use strict';
const key='s-fixed-exam-time-v194',partID=/^g0-b0-p[1-9]\d*$/,setID=/^e-G[A-F0-9]{20}$/;
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const minutes=n=>Number.isInteger(n)&&n>=1&&n<=180?n:45;
const ordered=x=>Array.isArray(x)?x.map(ordered):obj(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,ordered(x[k])])):x;
const canon=x=>JSON.stringify(ordered(x));
function meta(x){if(typeof x==='string')try{return JSON.parse(x)}catch{}return x??null}
function sameDefinition(a,b){
 return !!a&&!!b&&a.kind==='set'&&b.kind==='set'&&a.active!==false&&b.active!==false&&a.mode===b.mode&&a.title===b.title&&a.category===b.category&&a.scope===b.scope&&canon(a.queue)===canon(b.queue)&&canon(meta(a.exam193))===canon(meta(b.exam193));
}
const size=s=>new TextEncoder().encode(s).length;
const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('');
const cache=new Map();let flight=null,latestCreated=0,latestVersion='';
function rememberManifest(m){
 const v=String(m?.version||'').split(':')[0],created=Number(m?.created);
 if(!/^[a-f0-9]{64}$/.test(v)||!Number.isFinite(created)||created<latestCreated)return;
 if(created>latestCreated||!latestVersion){latestCreated=created;latestVersion=v}
}
async function fetchText(path,max){
 const ctrl=new AbortController(),t=setTimeout(()=>ctrl.abort(),12000);
 try{
  const r=await fetch(new URL('hoc-lieu-v192/'+path,g.location.href),{cache:'no-cache',credentials:'same-origin',signal:ctrl.signal});
  if(!r.ok||Number(r.headers.get('content-length'))>max)throw Error('Không kiểm tra được học liệu đã công bố.');
  const s=await r.text();if(size(s)>max)throw Error('Học liệu vượt giới hạn.');
  return s;
 }finally{clearTimeout(t)}
}
async function read(C){
 const m=await g.ContentV192.verifyManifest(JSON.parse(await fetchText('manifest.json',9*1024*1024)));
 if(m.created<latestCreated||m.created===latestCreated&&latestVersion&&m.version!==latestVersion)throw Error('Website đang trả học liệu cũ.');
 const sets=Object.create(null),fixed=Object.create(null),seen=new Set();
 const keys=m.index.groups[0].filter(k=>partID.test(k));
 for(const k of keys){
  const p=m.index.parts[k];let d=cache.get(p.hash);
  if(!d){
   const body=await fetchText(k+'.json?v='+p.hash,2*1024*1024);
   if(size(body)!==p.bytes||await hash(body)!==p.hash)throw Error('Học liệu đang được cập nhật.');
   d=JSON.parse(body);
   if(!obj(d)||Object.keys(d).length!==3||!obj(d[C.theory])||!obj(d[C.qCatalog])||!obj(d[C.qRevisions]))throw Error('Không đúng cấu trúc học liệu.');
   cache.set(p.hash,d);if(cache.size>24)cache.delete(cache.keys().next().value);
  }
  for(const [id,n] of Object.entries(d[C.theory])){
   if(id!==key&&!setID.test(id))continue;
   if(seen.has(id))throw Error('Mục đề bị trùng.');seen.add(id);
   if(id===key){
    if(!obj(n)||n.kind!=='fixedExamTime194'||!obj(n.minutes))throw Error('Cấu hình thời lượng không hợp lệ.');
    for(const [id,v] of Object.entries(n.minutes))if(/^D0[1-6]$/.test(id))fixed[id]=minutes(v);
   }else if(obj(n)&&n.kind==='set'&&n.active!==false&&Array.isArray(n.queue))sets[id]=n;
  }
 }
 rememberManifest(m);return {version:m.version,created:m.created,sets,fixed,catalog:m.index.catalog,loc:m.index.loc};
}
function readPublished(C){if(flight)return flight;flight=read(C).finally(()=>{flight=null});return flight}
g.ExamTime195=Object.freeze({readPublished,minutes,sameDefinition,rememberManifest});
})(window);
