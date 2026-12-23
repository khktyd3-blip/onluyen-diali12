/* V19: public study content served by Vercel, never student data.
   Same catalog and immutable revision IDs; original Firestore stays authoritative for teacher.
   No Firestore download of the entire bank on student devices. */
(function(g){
'use strict';
const FORMAT='diali-public-v19', PROJECT='diali12-b2422', FILE='hoc-lieu-v19.json';
const DB='dia12-public-content-v19', LEGACY_DB='dia12-public-content-v1891', LEGACY_KEY=PROJECT+':public:1';
const MAX=90*1024*1024, TTL=30*60000, Q=/^Q[A-F0-9]{20}$/, safeId=x=>typeof x==='string'&&x.length>0&&x.length<=200&&!['__proto__','constructor','prototype'].includes(x)&&!x.includes('/');
const own=(o,k)=>Object.hasOwn(o,k), obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const cp=x=>JSON.parse(JSON.stringify(x)), size=s=>new TextEncoder().encode(s).length;
const keys=C=>[C.qCatalog,C.qRevisions,C.theory];
const empty=C=>Object.fromEntries(keys(C).map(k=>[k,Object.create(null)]));
const noteId=id=>/^(?:b\d+|s-[a-zA-Z0-9_-]+|e-G[A-F0-9]{20})$/.test(id);
const sha=async x=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(x))),b=>b.toString(16).padStart(2,'0')).join('');
const error=m=>Object.assign(Error(m),{code:'content-v19'});
let openPromise=null,memory=null,archive=Object.create(null),flight=null;
function idb(name,store,create){
 if(!g.indexedDB)return Promise.resolve(null);
 return new Promise(resolve=>{try{const q=g.indexedDB.open(name,1);
 q.onupgradeneeded=()=>{if(create)q.result.createObjectStore(store);else q.transaction.abort()};
 q.onsuccess=()=>resolve(q.result);q.onerror=q.onblocked=()=>resolve(null)
 }catch{resolve(null)}});
}
function db(){return openPromise||(openPromise=idb(DB,'public',true))}
async function get(d,k){if(!d)return null;try{return await new Promise((res,rej)=>{const t=d.transaction('public','readonly'),q=t.objectStore('public').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})}catch{return null}}
async function put(k,v){try{const d=await db();if(!d)return false;await new Promise((res,rej)=>{const t=d.transaction('public','readwrite');t.objectStore('public').put(v,k);t.oncomplete=res;t.onerror=t.onabort=()=>rej(t.error)});return true}catch{return false}}
function revision(id,r){if(!Q.test(id)||!obj(r)||!safeId(r.rootId))throw error('Mã phiên bản câu hỏi không hợp lệ: '+id);let q=r.question;try{if(typeof q==='string')q=JSON.parse(q)}catch{throw error('Phiên bản câu hỏi lỗi: '+id)}
 if(!obj(q)||!['mc','tf','short'].includes(q.type)||typeof q.stem!=='string'||!q.stem.trim()||!Number.isFinite(Number(q.lesson))||
 q.type==='mc'&&(!Array.isArray(q.options)||q.options.length!==4||!Number.isInteger(q.key)||q.key<0||q.key>3)||
 q.type==='tf'&&(!Array.isArray(q.statements)||q.statements.length!==4||!Array.isArray(q.key)||q.key.length!==4||q.key.some(v=>typeof v!=='boolean'))||
 q.type==='short'&&!Number.isFinite(Number(q.key)))throw error('Nội dung phiên bản câu hỏi lỗi: '+id);
 return r;
}
function catalog(id,d){if(!safeId(id)||!obj(d)||typeof d.active!=='boolean'||!safeId(d.currentId))throw error('Danh mục không hợp lệ: '+id);return d}
function dataOK(C,d,{legacy=false}={}){
 if(!obj(d)||Object.keys(d).length!==3||keys(C).some(k=>!obj(d[k])))throw error('Gói không đúng ba kho học liệu công bố.');
 for(const [id,r] of Object.entries(d[C.qCatalog])){catalog(id,r);if(r.active&&Q.test(r.currentId)&&!own(d[C.qRevisions],r.currentId))throw error('Thiếu phiên bản đang dùng: '+r.currentId)}
 for(const [id,r] of Object.entries(d[C.qRevisions]))revision(id,r);
 for(const [id,r] of Object.entries(d[C.theory]))if(!noteId(id)||!obj(r))throw error('Mục học liệu không hợp lệ: '+id);
 return d;
}
async function verify(C,p){if(!obj(p)||p.format!==FORMAT||p.project!==PROJECT||!Number.isFinite(p.created)||!/^([a-f0-9]{64})$/.test(p.version))throw error('Tệp học liệu V19 không hợp lệ.');
 dataOK(C,p.data);const body=JSON.stringify(p.data);if(size(body)>MAX||await sha(body)!==p.version)throw error('Tệp học liệu thiếu dữ liệu hoặc không khớp mã kiểm tra.');
 return p;
}
async function build(C,bank,theory,{baseMap=bank.baseMap}={}){
 const data=empty(C),wanted=new Set(),activeRoots=new Set();
 for(const [id,c] of Object.entries(bank.catalog)){catalog(id,c);data[C.qCatalog][id]={active:c.active,currentId:c.currentId,...(Number.isFinite(c.updated)?{updated:c.updated}:{})};if(c.active){activeRoots.add(id);if(Q.test(c.currentId))wanted.add(c.currentId);else if(!baseMap[c.currentId])throw error('Thiếu câu hỏi gốc: '+c.currentId)}}
 // Only current public practice and published sets; no draft, inactive revision or assignment collection.
 for(const [id,n] of Object.entries(theory||{})){if(id.startsWith('~v1891-'))continue;if(!noteId(id))throw error('Có mục học liệu chưa nhận dạng: '+id+'. Cần kiểm tra trước khi xuất.');if(!obj(n))throw error('Học liệu không hợp lệ: '+id);
 if(n.kind==='set'&&n.active===false)continue;
 data[C.theory][id]=cp(n);if(n.kind==='set'&&Array.isArray(n.queue))for(const q of n.queue){if(Q.test(q))wanted.add(q);else if(!baseMap[q])throw error('Đề công bố thiếu câu: '+q)}
 }
 // Old published versions of still-active roots preserve practice history. Hidden roots remain in
 // catalog as inactive, but their question bodies are fetched by exact ID for past practice only.
 for(const [id,r] of Object.entries(bank.revisions))if(activeRoots.has(r.rootId))wanted.add(id);
 for(const id of wanted){const r=bank.revisions[id];if(!r)throw error('Thiếu phiên bản: '+id);revision(id,r);data[C.qRevisions][id]=cp(r)}
 dataOK(C,data);const body=JSON.stringify(data);if(size(body)>MAX)throw error('Gói lớn hơn 90 MB; chưa xuất. Cần chia theo khối trước khi công bố.');
 return {format:FORMAT,project:PROJECT,created:Date.now(),version:await sha(body),data};
}
async function loadCache(C){
 if(memory)return memory;
 const a=await get(await db(),'snapshot');const oldArchive=await get(await db(),'archive');
 if(obj(oldArchive))for(const [id,r] of Object.entries(oldArchive))try{archive[id]=revision(id,r)}catch{}
 if(a?.format===FORMAT)try{await verify(C,a);memory=a;return a}catch{}
 // Read (never change/delete) the V18.9.1 public cache as fallback for previously used devices.
 try{
 const old=await get(await idb(LEGACY_DB,'public',false),LEGACY_KEY);
 if(old?.data){
 const data=empty(C);for(const [id,r] of Object.entries(old.data[C.qCatalog]||{}))data[C.qCatalog][id]=catalog(id,r);
 for(const [id,r] of Object.entries(old.data[C.qRevisions]||{})){data[C.qRevisions][id]=revision(id,r);archive[id]=r}
 for(const [id,r] of Object.entries(old.data[C.theory]||{}))if(noteId(id))data[C.theory][id]=r;
 dataOK(C,data,{legacy:true});return {format:'legacy-v1891',project:PROJECT,version:'legacy:'+old.version,created:0,data,stale:true};
 }
 }catch{}
 return null;
}
async function load(C,{force=false}={}){
 if(flight)return flight;
 flight=(async()=>{const prior=await loadCache(C);let checked=0;try{checked=Number(localStorage.getItem('dia12-v19-public-check'))||0}catch{}
 if(g.navigator?.onLine===false){if(prior)return {...prior,stale:true};throw error('Chưa có học liệu trên thiết bị; cần tải lần đầu khi có mạng.')}
 if(prior?.format===FORMAT&&!force&&Date.now()-checked<TTL)return {...prior,stale:false,cached:true};
 try{
 const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),18000);
 let p;try{const r=await fetch(new URL(FILE,g.location.href),{cache:'no-cache',credentials:'same-origin',signal:ac.signal});if(!r.ok)throw error('Chưa có tệp học liệu V19 ('+r.status+').');if(Number(r.headers.get('content-length'))>MAX)throw error('Tệp quá lớn.');const s=await r.text();if(size(s)>MAX)throw error('Tệp quá lớn.');p=await verify(C,JSON.parse(s))}finally{clearTimeout(timer)}
 if(prior?.format===FORMAT&&p.created<prior.created&&p.version!==prior.version)throw error('Máy chủ đang trả gói cũ. Giữ phiên bản đã lưu.');
 if(prior&&prior.version!==p.version){for(const [id,r] of Object.entries(prior.data[C.qRevisions]))if(!own(p.data[C.qRevisions],id))archive[id]=r;await put('archive',archive)}
 // New package cached only after complete verification. Do not remove old local progress.
 memory=p;const persistent=await put('snapshot',p);
 if(persistent)try{localStorage.setItem('dia12-v19-public-check',String(Date.now()))}catch{}
 return {...p,stale:false,persistent};
 }catch(e){if(prior)return {...prior,stale:true,error:e};throw error('Chưa tải được học liệu V19. '+(e?.message||'Kiểm tra mạng.'))}
 })().finally(()=>{flight=null});return flight;
}
function install(C,p,bank){
 const fake=map=>({forEach:fn=>Object.entries(map).forEach(([id,v])=>fn({id,data:()=>v}))});
 bank.ingestRevisions(fake(archive));
 bank.ingestRevisions(fake(p.data[C.qRevisions]));bank.ingestCatalog(fake(p.data[C.qCatalog]));bank.loaded=true;
 return p.data[C.theory];
}
async function remember(docs){for(const d of docs){if(!d.exists())continue;try{archive[d.id]=revision(d.id,d.data())}catch{}}await put('archive',archive)}
g.ContentV19={FORMAT,FILE,PROJECT,TTL,build,verify,load,install,remember,noteId,loadCache};
})(typeof window==='undefined'?globalThis:window);
