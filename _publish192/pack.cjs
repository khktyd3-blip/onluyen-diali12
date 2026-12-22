'use strict';
const crypto=require('node:crypto');
const PROJECT='diali12-b2422', C={qCatalog:'dia12V10QuestionCatalog',qRevisions:'dia12V10QuestionRevisions',theory:'dia12V13Theory'};
const Q=/^Q[A-F0-9]{20}$/, safeId=x=>typeof x==='string'&&x.length>0&&x.length<=200&&!['__proto__','constructor','prototype'].includes(x)&&!x.includes('/');
const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const ordered=x=>Array.isArray(x)?x.map(ordered):obj(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,ordered(x[k])])):x;
const json=x=>JSON.stringify(ordered(x));
const bytes=s=>Buffer.byteLength(s,'utf8');
const PREFIX='hoc-lieu-v192/', MANIFEST=PREFIX+'manifest.json';
const empty=()=>({[C.qCatalog]:{},[C.qRevisions]:{},[C.theory]:{}});
function assert(ok,msg){if(!ok)throw Error(msg)}
// Reject rather than silently redact unknown record shapes. Only public-source collections
// can enter this pack; exclude internal derived chunks, drafts and hidden sets.
function pack(source,created=Date.now()){
 const catalog={},revisions={},theory={},roots=new Set(),needed=new Set();
 for(const [id,d] of Object.entries(source[C.qCatalog]||{})){
  assert(safeId(id)&&obj(d)&&typeof d.active==='boolean'&&safeId(d.currentId),'Danh mục lỗi: '+id);
  catalog[id]={active:d.active,currentId:d.currentId,...(Number.isFinite(d.updated)?{updated:d.updated}:{})};
  if(d.active){roots.add(id);if(Q.test(d.currentId))needed.add(d.currentId)}
 }
 for(const [id,n] of Object.entries(source[C.theory]||{})){
  if(id.startsWith('~v1891-'))continue;
  assert(/^(?:b\d+|s-[a-zA-Z0-9_-]+|e-G[A-F0-9]{20})$/.test(id)&&obj(n),'Mục học liệu không nhận dạng: '+id);
  if(n.kind==='set'&&n.active===false)continue;
  if(n.kind==='set'){
   assert(id.startsWith('e-')&&Array.isArray(n.queue)&&n.queue.length&&n.queue.every(safeId),'Đề luyện lỗi: '+id);
   for(const q of n.queue)if(Q.test(q))needed.add(q);
  }
  theory[id]=n;
 }
 for(const [id,r] of Object.entries(source[C.qRevisions]||{}))if(roots.has(r.rootId))needed.add(id);
 for(const id of [...needed].sort()){
  const r=source[C.qRevisions][id];assert(Q.test(id)&&obj(r)&&safeId(r.rootId),'Thiếu phiên bản: '+id);
  // Stored Firestore revisions use a JSON string. Preserve its exact content;
  // attach only immutable revision fields, not editor metadata.
  const q=typeof r.question==='string'?JSON.parse(r.question):r.question;
  assert(obj(q)&&['mc','tf','short'].includes(q.type)&&typeof q.stem==='string'&&q.stem.trim()&&Number.isFinite(Number(q.lesson)),'Câu hỏi lỗi: '+id);
  assert(q.type==='mc'?Array.isArray(q.options)&&q.options.length===4&&Number.isInteger(q.key)&&q.key>=0&&q.key<=3:q.type==='tf'?Array.isArray(q.statements)&&q.statements.length===4&&Array.isArray(q.key)&&q.key.length===4&&q.key.every(v=>typeof v==='boolean'):Number.isFinite(Number(q.key)),'Đáp án lỗi: '+id);
  revisions[id]={rootId:r.rootId,question:q,...(Number.isFinite(r.published)?{published:r.published}:{})};
 }
 const grade=(id,hint)=>{
  const g=Number(theory['b'+id]?.meta?.grade??hint);
  if([10,11,12].includes(g))return g;
  if(id>=1000000&&id<1000100)return 10;
  if(id>=1100000&&id<1100100)return 11;
  if(id>=1201001&&id<=1201003||id>=0&&id<1000)return 12;
  return 0;
 };
 const buckets=new Map(), meta={}, loc={}, groups={'0':[],'10':[],'11':[],'12':[]};
 const add=(g,topic,collection,id,v)=>{
  const k='g'+g+'-b'+topic;let a=buckets.get(k);if(!a)buckets.set(k,a={grade:g,items:[]});a.items.push([collection,id,v]);
 };
 for(const [id,r] of Object.entries(revisions)){
  const l=Number(r.question.lesson),g=grade(l,r.question.grade);
  // Unknown custom topic goes in common group, never omitted.
  add(g,Number.isInteger(l)&&l>=0?l:0,C.qRevisions,id,r);
 }
 for(const [id,n] of Object.entries(theory)){
  const m=id.match(/^b(\d+)$/),l=m?Number(m[1]):0,g=m?grade(l,n.meta?.grade):0;
  if(n.meta)meta[id]={meta:n.meta};
  add(g,m?l:0,C.theory,id,n);
 }
 const files={},parts={};
 // Topic files split further if needed. Bound each request to GitHub and each
 // student static download; deterministic ordering makes unchanged parts reusable.
 for(const [prefix,b] of [...buckets].sort(([a],[z])=>a.localeCompare(z))){
  let d=empty(),idx=0,used=0,ids=[];
  function finish(){
   if(!ids.length)return;
   const k=prefix+'-p'+(++idx),s=json(d);
   assert(bytes(s)<=2*1024*1024,'Một phần học liệu vượt 2 MB: '+k);
   parts[k]={hash:sha(s),bytes:bytes(s)};files[PREFIX+k+'.json']=s;groups[b.grade].push(k);
   for(const [c,id] of ids)if(c===C.qRevisions)loc[id]=k;
   d=empty();ids=[];used=0;
  }
  for(const [c,id,v] of b.items.sort((a,z)=>(a[0]+a[1]).localeCompare(z[0]+z[1]))){
   const n=bytes(json(v))+bytes(id)+32;
   if(used+n>1400000&&ids.length)finish();
   d[c][id]=v;ids.push([c,id]);used+=n;
  }finish();
 }
 const index={catalog,meta,loc,groups,parts};
 const body=json(index);
 assert(bytes(body)<=8*1024*1024,'Danh mục vượt 8 MB. Chưa công bố.');
 assert(Object.values(files).reduce((n,s)=>n+bytes(s),bytes(body))<=90*1024*1024,'Gói học liệu vượt 90 MB.');
 const manifest={format:'diali-public-v192',project:PROJECT,created,version:sha(body),index:ordered(index)};
 files[MANIFEST]=JSON.stringify(manifest);
 return {manifest,files,counts:{active:Object.values(catalog).filter(x=>x.active).length,revisions:Object.keys(revisions).length,theory:Object.keys(theory).length,parts:Object.keys(parts).length}};
}
module.exports={pack,sha,json,PROJECT,C,PREFIX,MANIFEST};
