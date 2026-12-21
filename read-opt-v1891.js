/* V18.9.1 – compact, versioned PUBLIC learning mirror. Source docs & student data never migrated.
   Reserved derived docs in existing published theory collection; no new Rules privileges.
   No persistent Firestore cache for private progress. IndexedDB stores public payload only. */
(function(g){
'use strict';
const PREFIX='~v1891-', MANIFEST=PREFIX+'manifest', SCHEMA=1, MAX_CHUNK=650000, DB='dia12-public-content-v1891', KEY='diali12-b2422:public:1';
const enc=new TextEncoder(), bytes=x=>enc.encode(x).length;
const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),x=>x.toString(16).padStart(2,'0')).join('');
const validPack=id=>typeof id==='string'&&/^~v1891-(?:base|delta)-[a-f0-9]{24}-\d{1,5}$/.test(id);
const collection=(C,c)=>[C.qCatalog,C.qRevisions,C.theory].includes(c);
const isPublic=(C,ref)=>collection(C,ref.parent.id)&&!ref.id.startsWith(PREFIX);
const snapshotData=s=>s.exists()?s.data():null;
const fail=msg=>Object.assign(new Error(msg),{code:'content1891'});
function manifestOK(m){return !!(m&&m.schema===SCHEMA&&typeof m.base==='string'&&m.base&&typeof m.version==='string'&&Array.isArray(m.chunks)&&m.chunks.length>0&&Array.isArray(m.deltas)&&[...m.chunks,...m.deltas].every(validPack)&&new Set([...m.chunks,...m.deltas]).size===m.chunks.length+m.deltas.length)}
function chunkRows(rows,kind,token=uid()){
 const packs=[];let items=[],size=2;
 const flush=()=>{packs.push({id:PREFIX+kind+'-'+token+'-'+packs.length,data:{schema:SCHEMA,kind,payload:JSON.stringify(items)}});items=[];size=2};
 for(const row of rows){const n=bytes(JSON.stringify(row))+1;if(n>MAX_CHUNK-2)throw fail('Một học liệu quá lớn để đóng gói; giữ nguyên dữ liệu gốc và kiểm tra kích thước.');
 if(size+n>MAX_CHUNK&&items.length)flush();items.push(row);size+=n}
 if(items.length||kind==='base'&&!packs.length)flush();
 return packs;
}
function split(a,n){const out=[];for(let i=0;i<a.length;i+=n)out.push(a.slice(i,i+n));return out}
function makeData(C){return {[C.qCatalog]:Object.create(null),[C.qRevisions]:Object.create(null),[C.theory]:Object.create(null)}}
function applyRows(C,data,rows){
 if(!Array.isArray(rows))throw fail('Gói học liệu không hợp lệ.');
 for(const r of rows){if(!Array.isArray(r)||r.length!==3||!collection(C,r[0])||typeof r[1]!=='string'||!r[1]||r[1].startsWith(PREFIX)||['__proto__','constructor','prototype'].includes(r[1])||(r[2]!==null&&(!r[2]||typeof r[2]!=='object'||Array.isArray(r[2]))))throw fail('Dòng học liệu không đúng định dạng.');
 if(r[2]===null)delete data[r[0]][r[1]];else data[r[0]][r[1]]=r[2]}
 return data;
}
function cloneData(C,source){const out=makeData(C);for(const k of Object.keys(out))Object.assign(out[k],source[k]);return out}
function cachedOK(C,x){return !!(x&&x.schema===SCHEMA&&typeof x.version==='string'&&typeof x.base==='string'&&Array.isArray(x.deltas)&&x.deltas.every(validPack)&&x.data&&Object.keys(makeData(C)).every(k=>x.data[k]&&typeof x.data[k]==='object'&&!Array.isArray(x.data[k])))}
let dbPromise=null,memory=null;
function openDB(){
 if(!g.indexedDB)return Promise.resolve(null);
 if(!dbPromise)dbPromise=new Promise(resolve=>{try{const q=g.indexedDB.open(DB,1);q.onupgradeneeded=()=>q.result.createObjectStore('public');q.onsuccess=()=>resolve(q.result);q.onerror=q.onblocked=()=>resolve(null)}catch{resolve(null)}});
 return dbPromise;
}
async function readCache(C){if(cachedOK(C,memory))return memory;try{const d=await openDB();if(!d)return null;const r=await new Promise((resolve,reject)=>{const t=d.transaction('public','readonly'),q=t.objectStore('public').get(KEY);q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)});if(cachedOK(C,r)){memory=r;return r}}catch{}return null}
async function writeCache(x){memory=x;try{const d=await openDB();if(!d)return false;await new Promise((resolve,reject)=>{const t=d.transaction('public','readwrite');t.objectStore('public').put(x,KEY);t.oncomplete=resolve;t.onerror=t.onabort=()=>reject(t.error)});return true}catch{return false}}
async function readManifest(conn,C){return snapshotData(await conn.F.getDocFromServer(conn.doc(C.theory,MANIFEST)))}
async function readPacks(conn,C,ids,data,kind){for(const group of split(ids,8)){const snaps=await Promise.all(group.map(id=>conn.F.getDocFromServer(conn.doc(C.theory,id))));for(let i=0;i<snaps.length;i++){const v=snapshotData(snaps[i]);if(!v||v.schema!==SCHEMA||v.kind!==kind||typeof v.payload!=='string'||bytes(v.payload)>MAX_CHUNK+1024)throw fail('Gói học liệu đang chuyển phiên bản; thử lại sau.');applyRows(C,data,JSON.parse(v.payload))}}return data}
let publicFlight=null;
async function loadPublic(conn,C,{allowCacheOnError=true}={}){
 if(publicFlight)return publicFlight;
 publicFlight=(async()=>{const cache=await readCache(C);
  try{
   let m=await readManifest(conn,C);
   if(!manifestOK(m))throw fail('Giáo viên chưa chuẩn bị gói học liệu V18.9.1. Vui lòng chờ giáo viên khởi tạo; dữ liệu làm bài vẫn được giữ.');
   for(let attempt=0;attempt<2;attempt++){
    if(cache&&cache.version===m.version&&cache.base===m.base)return {...cache,stale:false};
    const incremental=!!(cache&&cache.base===m.base&&cache.deltas.length<=m.deltas.length&&cache.deltas.every((id,i)=>m.deltas[i]===id));
    try{
     const data=incremental?cloneData(C,cache.data):makeData(C);
     if(!incremental)await readPacks(conn,C,m.chunks,data,'base');
     await readPacks(conn,C,m.deltas.slice(incremental?cache.deltas.length:0),data,'delta');
     const x={schema:SCHEMA,base:m.base,version:m.version,deltas:m.deltas.slice(),data};
     const saved=await writeCache(x);
     // Remove only obsolete V18.9 PUBLIC caches after new copy is safely written; no progress keys.
     if(saved)try{localStorage.removeItem('dia12-bank-cache-v1');localStorage.removeItem('dia12-theory-cache-v1')}catch{}
     return {...x,stale:false,persistent:saved};
    }catch(e){if(attempt||e.code!=='content1891')throw e;const next=await readManifest(conn,C);if(!manifestOK(next)||next.version===m.version)throw e;m=next}
   }
  }catch(e){if(cache&&allowCacheOnError&&e.code!=='permission-denied'&&e.code!=='unauthenticated')return {...cache,stale:true,error:e};throw e}
 })().finally(()=>{publicFlight=null});return publicFlight;
}
function installPublic(C,x,bank){
 const data=x.data;
 const fake=map=>({forEach:fn=>Object.entries(map).forEach(([id,v])=>fn({id,data:()=>v}))});
 // All immutable revisions, including hidden/older ones, remain usable for progress & historical exams.
 bank.ingestRevisions(fake(data[C.qRevisions]));bank.ingestCatalog(fake(data[C.qCatalog]));bank.loaded=true;
 return data[C.theory];
}
function publicQuery(conn,C){return conn.query(C.theory,conn.F.where(conn.F.documentId(),'<',PREFIX))}
// Teacher writes mirrored in the SAME atomic batch/transaction. All other writes untouched.
function teacherConnection(conn,C){
 const F=conn.F,wrapped={...F};
 function addDelta(target,rows,count){
  if(!rows.length)return;
  const token=uid(),packs=chunkRows(rows,'delta',token);
  if(count+packs.length+1>490||packs.reduce((n,p)=>n+bytes(p.data.payload),0)>4200000)throw fail('Đợt công bố quá lớn. Chia nhỏ để giữ nguyên tính nguyên tử.');
  for(const p of packs)target.set(conn.doc(C.theory,p.id),p.data);
  target.set(conn.doc(C.theory,MANIFEST),{schema:SCHEMA,version:token,deltas:F.arrayUnion(...packs.map(p=>p.id)),changedAt:F.serverTimestamp()},{merge:true});
 }
 function instrument(target,batch=false){
  let rows=[],count=0;
  const w={
   set(ref,data,...opts){if(isPublic(C,ref)){if(opts[0]?.merge||opts[0]?.mergeFields)throw fail('Công bố học liệu cần ghi đầy đủ tài liệu.');rows.push([ref.parent.id,ref.id,JSON.parse(JSON.stringify(data))])}count++;target.set(ref,data,...opts);return w},
   delete(ref){if(isPublic(C,ref))rows.push([ref.parent.id,ref.id,null]);count++;target.delete(ref);return w},
   update(ref,...args){if(isPublic(C,ref))throw fail('Cập nhật học liệu cần ghi đầy đủ tài liệu.');count++;target.update(ref,...args);return w},
   finish(){addDelta(target,rows,count)}
  };
  if(batch)w.commit=()=>{w.finish();return target.commit()};else w.get=(...args)=>target.get(...args);
  return w;
 }
 wrapped.writeBatch=db=>instrument(F.writeBatch(db),true);
 wrapped.setDoc=(ref,data,...opts)=>{if(!isPublic(C,ref))return F.setDoc(ref,data,...opts);const b=wrapped.writeBatch(conn.firestore);b.set(ref,data,...opts);return b.commit()};
 wrapped.deleteDoc=ref=>{if(!isPublic(C,ref))return F.deleteDoc(ref);const b=wrapped.writeBatch(conn.firestore);b.delete(ref);return b.commit()};
 wrapped.updateDoc=(ref,...args)=>{if(isPublic(C,ref))throw fail('Cập nhật học liệu cần ghi đầy đủ tài liệu.');return F.updateDoc(ref,...args)};
 wrapped.runTransaction=(db,fn,...opts)=>F.runTransaction(db,async tx=>{const w=instrument(tx);const result=await fn(w);w.finish();return result},...opts);
 return {...conn,F:wrapped,rawF:F};
}
async function buildPublic(conn,C,onStatus=()=>{}){
 const F=conn.rawF||conn.F,old=await readManifest(conn,C),token=uid();
 onStatus('Đang đọc dữ liệu học liệu gốc đã công bố…');
 const cols=[C.qCatalog,C.qRevisions,C.theory],snaps=await Promise.all([F.getDocsFromServer(conn.col(cols[0])),F.getDocsFromServer(conn.col(cols[1])),F.getDocsFromServer(publicQuery(conn,C))]),rows=[];
 for(let i=0;i<cols.length;i++)snaps[i].forEach(d=>{if(!d.id.startsWith(PREFIX))rows.push([cols[i],d.id,d.data()])});
 const packs=chunkRows(rows,'base',token),created=[];
 try{
  for(const group of split(packs,6)){onStatus('Đang tạo gói '+(created.length+1)+'/'+packs.length+'…');const b=F.writeBatch(conn.firestore);for(const p of group)b.set(conn.doc(C.theory,p.id),p.data);await b.commit();created.push(...group.map(p=>p.id))}
  // Compare marker after all source reads; concurrent publishes cause abort, never lose new content.
  const ref=conn.doc(C.theory,MANIFEST);
  await F.runTransaction(conn.firestore,async tx=>{const cur=snapshotData(await tx.get(ref));if((cur?.version||'')!==(old?.version||''))throw fail('Có học liệu mới được công bố trong lúc đóng gói. Bấm tạo lại gói.');tx.set(ref,{schema:SCHEMA,base:token,version:token,chunks:packs.map(p=>p.id),deltas:[],changedAt:F.serverTimestamp(),sourceDocs:rows.length})});
 }catch(e){
  // A commit may have succeeded despite a lost acknowledgment. Never remove a referenced pack.
  try{const cur=await readManifest(conn,C);if(cur?.base!==token)for(const group of split(created,100)){const b=F.writeBatch(conn.firestore);for(const id of group)b.delete(conn.doc(C.theory,id));await b.commit()}}catch{}throw e;
 }
 // Only remove derived, obsolete IDs that were referenced by the prior manifest. Source docs untouched.
 let cleanupPending=false;
 try{const obsolete=[...new Set([...(old?.chunks||[]),...(old?.deltas||[])])].filter(validPack);for(const group of split(obsolete,100)){const b=F.writeBatch(conn.firestore);for(const id of group)b.delete(conn.doc(C.theory,id));await b.commit()}}catch{cleanupPending=true}
 return {sources:rows.length,packs:packs.length,cleanupPending};
}
g.ReadOpt1891={PREFIX,MANIFEST,chunkRows,applyRows,manifestOK,readManifest,loadPublic,installPublic,publicQuery,teacherConnection,buildPublic,split,makeData,cloneData};
})(typeof window==='undefined'?globalThis:window);
