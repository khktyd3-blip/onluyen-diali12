/* V19.9.3 – Teacher-only statistics repair. Public content via Vercel;
   no Firebase writes, rule changes, or student localStorage changes. */
(function(){
"use strict";
if(typeof v196Ensure!=="function"||typeof bankStore==="undefined"||typeof ContentV192==="undefined"||typeof renderTable!=="function"||typeof receiveProgress!=="function"||typeof receiveSession!=="function")return;
const statsViews=new Set(["dashboard","activity187","analytics","tracking","weekly183","focus184"]);
const original={render,renderTable,receiveProgress,receiveSession,lockTeacher,v196Ensure,activity187Stop,exportReport};
let generation=0,publicState="idle",publicPromise=null,publicError="",publicRetryAt=0,publicStale=false,publicSource="",classFlight=null;
const partialRecords=new Map(),partialSessions=new Map(),classLoads=new Map();
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o||{},k);
const known=id=>own(byId,id)&&!!byId[id];
const active=()=>teacherReady&&tc&&tm;
const ready=()=>bankStore.loaded&&theoryLoaded||publicState==="ready";
const sidList=cls=>[...new Set(Object.values(db.students).filter(s=>s.cls===cls&&s.cloudId).map(s=>s.cloudId))].sort();
const classKey=cls=>JSON.stringify(sidList(cls));
const hasClass=cls=>!!results1891Last||classLoads.get(cls)?.key===classKey(cls)&&classLoads.get(cls)?.state==="ready";
const waitClass=cls=>classLoads.get(cls)?.state==="loading";
function replay(){
 for(const [sid,arr] of partialRecords){
  if(!codeForSid(sid)){partialRecords.delete(sid);continue}
  const records=Object.create(null);for(const [id,r] of arr)if(known(id)){records[id]=r;arr.delete(id)}
  if(Object.keys(records).length)original.receiveProgress(sid,{records,received:0});
  if(!arr.size)partialRecords.delete(sid);
 }
 for(const [sid,arr] of partialSessions){
  if(!codeForSid(sid)){partialSessions.delete(sid);continue}
  for(const [id,s] of arr)if(s.queue.every(known)){original.receiveSession(sid,s);arr.delete(id)}
  if(!arr.size)partialSessions.delete(sid);
 }
}
receiveProgress=function(sid,data){
 if(codeForSid(sid)){
  let a=partialRecords.get(sid);
  for(const [id,r] of Object.entries(data?.records||{})){
   if(known(id)||!/^[-A-Za-z0-9_]{1,160}$/.test(id)||!r||!validTime(r.last))continue;
   if(!a){a=new Map();partialRecords.set(sid,a)}
   if(!a.has(id)||a.get(id).last<r.last)a.set(id,copyJSON(r))
  }
 }
 return original.receiveProgress(sid,data)
};
receiveSession=function(sid,s){
 if(codeForSid(sid)&&s&&typeof s.id==="string"&&/^[A-Za-z0-9_-]{1,100}$/.test(s.id)&&Array.isArray(s.queue)&&s.queue.length>0&&s.queue.length<=568&&s.queue.every(id=>typeof id==="string"&&/^[-A-Za-z0-9_]{1,160}$/.test(id))&&!s.queue.every(known)){
  let a=partialSessions.get(sid);if(!a){a=new Map();partialSessions.set(sid,a)}if(!a.has(s.id))a.set(s.id,copyJSON(s));
 }
 return original.receiveSession(sid,s)
};
function redraw(){
 if(!active())return;
 if(view==="dashboard"&&$("metrics"))renderTable();
 else if(view==="activity187")activity187Refresh();
 else if(statsViews.has(view))original.render()
}
async function ensurePublic(force=false){
 if(!active())return false;
 if(bankStore.loaded&&theoryLoaded){publicSource="Firebase (đã tải trong phiên)";publicStale=false;replay();paint();return true}
 if(publicPromise)return publicPromise;
 if(!force&&publicState==="ready")return true;
 if(Date.now()<publicRetryAt)return false;
 const ep=generation,conn=tc,C=tm.C;
 publicState="loading";publicError="";
 const work=(async()=>{
  try{
   const p=await ContentV192.load(C,{all:true,force:true});
   if(ep!==generation||!active()||tc!==conn)return false;
   if(!(p.complete||[10,11,12].every(g=>p.grades?.includes(g))))throw Error("Chưa tải đủ học liệu cả ba khối.");
   // If editing loaded the real bank meanwhile, never replace it with public data.
   if(!(bankStore.loaded&&theoryLoaded)){
    const fake=map=>({forEach:fn=>Object.entries(map).forEach(([id,v])=>fn({id,data:()=>v}))});
    // Public revisions are immutable; install exact IDs but preserve 'loaded'
    // (editor still requires its real catalog, drafts and theory).
    if(!bankStore.loaded){
     bankStore.ingestRevisions(fake(p.data[C.qRevisions]));
     bankStore.ingestCatalog(fake(p.data[C.qCatalog]));
    }
    if(!theoryLoaded)ArchV14.register(p.data[C.theory]);
   }
   publicState="ready";publicSource="học liệu đã công bố";publicStale=!!p.stale;publicRetryAt=0;replay();return true
  }catch(e){
   if(ep===generation){publicState="error";publicError=String(e?.message||e);publicRetryAt=Date.now()+60000}
   return false
  }finally{if(ep===generation){publicPromise=null;redraw()}}
 })();
 publicPromise=work;return work
}
// Serialize editor loading after any public request; no editor reads on statistics view.
v196Ensure=async function(name){
 if(publicPromise)await publicPromise;
 const z=await original.v196Ensure(name);
 if(bankStore.loaded&&theoryLoaded){publicState="ready";publicStale=false;publicSource="Firebase (đã tải trong phiên)";replay()}
 return z
};
activity187Stop=function(){
 if(active()&&activity187Class&&activity187Health==="ready"&&activity187ClassKey1891===sidList(activity187Class).join("|"))
  classLoads.set(activity187Class,{state:"ready",key:classKey(activity187Class),at:Date.now()});
 return original.activity187Stop()
};
async function loadClass(cls,force=false){
 if(!active()||!cls||!ready()||classFlight)return false;
 const ids=sidList(cls),key=JSON.stringify(ids),prior=classLoads.get(cls),now=Date.now();
 if(!ids.length)return false;
 if(!force&&hasClass(cls))return true;
 if(prior?.key===key&&now-(prior.tryAt||prior.at||0)<60000)return false;
 const ep=generation,conn=tc,C=tm.C;
 classLoads.set(cls,{state:"loading",key,tryAt:now});paint();
 const work=(async()=>{
  try{
   // A maximum of two queries per group of <=25 students. No whole-school read.
   for(const group of ReadOpt1891.split(ids,25)){
    const [ps,ss]=await Promise.all([conn.F.getDocsFromServer(conn.query(C.progress,conn.F.where("studentId","in",group))),conn.F.getDocsFromServer(conn.query(C.sessions,conn.F.where("studentId","in",group)))]);
    if(ep!==generation||!active()||tc!==conn)return false;
    ps.forEach(d=>receiveProgress(d.id,d.data()));ss.forEach(d=>{const x=d.data();receiveSession(x.studentId,x.session)});
   }
   if(ep!==generation)return false;
   classLoads.set(cls,{state:"ready",key,at:Date.now()});replay();return true
  }catch(e){
   if(ep===generation)classLoads.set(cls,{state:"error",key,tryAt:now,error:String(e?.message||e)});
   return false
  }finally{if(ep===generation){classFlight=null;redraw()}}
 })();
 classFlight=work;return work
}
function pendingFor(cls){
 let n=0,s=0;
 for(const st of Object.values(db.students)){if(cls&&st.cls!==cls)continue;n+=partialRecords.get(st.cloudId)?.size||0;s+=partialSessions.get(st.cloudId)?.size||0}
 return {n,s}
}
function paint(){
 if(!active()||!statsViews.has(view))return;
 const anchor=view==="dashboard"?$("metrics"):$("app");
 if(!anchor)return;
 let el=$("stats1993-status");
 if(!el){el=document.createElement("div");el.id="stats1993-status";el.className="panel";el.style.cssText="margin:0 0 12px;padding:12px;border:1px solid #c6dfdb;background:#f3faf8";if(view==="dashboard")anchor.before(el);else anchor.prepend(el)}
 // No misleading previous 'bank only on editor' notice.
 const old=[...$("app").children].find(x=>x!==el&&x.textContent.startsWith("V19.6: Ngân hàng câu hỏi chỉ được tải"));
 if(old)old.remove();
 const cls=view==="dashboard"?classFilter:view==="activity187"?activity187Class:"",state=classLoads.get(cls),pend=pendingFor(cls),msg=[];
 if(!ready())msg.push(publicState==="error"?"Chưa tải được ngân hàng đã công bố: "+publicError+". Chưa thể tính tiến độ chính xác.":"Đang tải ngân hàng đã công bố của lớp 10, 11 và 12. Chưa thể tính tiến độ.");
 else msg.push(publicStale?"Đang dùng học liệu đã lưu; có thể chưa cập nhật.":"Học liệu đã sẵn sàng.");
 if(view==="dashboard"){
  if(!cls)msg.push("Chọn một lớp để tải kết quả của lớp đó; không tự đọc cả trường.");
  else if(waitClass(cls))msg.push("Đang tải kết quả "+cls+"…");
  else if(state?.state==="error")msg.push("Chưa tải đủ kết quả "+cls+". Vui lòng thử lại sau: "+state.error);
  else if(hasClass(cls))msg.push("Kết quả "+cls+" đã tải"+(state?.at?" lúc "+new Date(state.at).toLocaleTimeString("vi-VN"):"")+".");
  else msg.push("Chưa tải kết quả "+cls+".");
 }
 if(pend.n||pend.s)msg.push("Còn "+pend.n+" câu và "+pend.s+" lượt có mã học liệu chưa nhận diện; chưa đưa vào thống kê, dữ liệu gốc không bị xóa.");
 el.replaceChildren();
 const top=document.createElement("div");top.textContent=msg.join(" ");top.setAttribute("role","status");el.append(top);
 const controls=document.createElement("div");controls.className="actions";controls.style.marginTop="8px";
 const btn=(label,disabled,fun)=>{const b=document.createElement("button");b.type="button";b.className="btn compact";b.textContent=label;b.disabled=disabled;b.addEventListener("click",fun);controls.append(b);return b};
 const retry=btn("Kiểm tra học liệu",!!publicPromise||Date.now()<publicRetryAt,()=>void ensurePublic(true));if(!publicPromise&&Date.now()<publicRetryAt)setTimeout(()=>{if(retry.isConnected)retry.disabled=false},Math.max(0,publicRetryAt-Date.now()));
 if(view==="dashboard"&&cls){const delay=Math.max(0,60000-(Date.now()-(state?.tryAt||state?.at||0))),b=btn("Cập nhật kết quả lớp "+cls,!ready()||!!classFlight||delay>0,()=>void loadClass(cls,true));if(ready()&&!classFlight&&delay)setTimeout(()=>{if(b.isConnected)b.disabled=false},delay);}
 el.append(controls);
 // Only mask rows whose class or bank has not been read. Leave name, code and timestamp intact.
 if(view==="dashboard"){
  const counts=Object.fromEntries([10,11,12].map(g=>[g,gradePool17(g).length])),rows=allFiltered(),trs=$("table-body")?.querySelectorAll("tbody tr")||[];
  for(let i=0;i<trs.length;i++){
   const st=rows[i];if(!st)continue;
   const g=contentGrade17(st),bankMissing=!ready()||!counts[g],missing=!hasClass(st.cls);
   if(bankMissing||missing){const cells=trs[i].cells,txt=bankMissing?(ready()?"Chưa có câu theo bài":"Chưa tải học liệu"):"Chưa tải kết quả lớp";if(cells[4])cells[4].innerHTML='<span class="small muted">Lớp '+g+'</span><br><strong>'+txt+'</strong>';for(const n of [5,6,7])if(cells[n])cells[n].textContent="—"}
  }
  // Do not imply class-wide zeros while a selected class isn't loaded.
  if(!ready()||(!cls&&!results1891Last)||cls&&!hasClass(cls)){
   const m=$("metrics");if(m)m.innerHTML=metric("Học sinh",rows.length,cls||"Tất cả lớp")+metric("Đã có tiến độ","—","Chưa đủ dữ liệu để thống kê")+metric("Tiến độ theo chương trình","—","Chọn lớp / tải dữ liệu")+metric("Điểm thi thử gần nhất","—","Chưa đủ dữ liệu");
  }
 }
}
function schedule(){
 if(!active()||!statsViews.has(view))return;
 // Run only once per transition; public files don't consume Firestore reads.
 if(!ready()&&publicState==="idle"&&!publicPromise)void ensurePublic();
 if(view==="dashboard"&&classFilter&&ready()&&!classFlight&&!results1891Last){
  // Let render finish stopping the previous class watcher; if its server
  // results were already complete, do not repeat those same reads.
  const cls=classFilter;
  Promise.resolve().then(()=>{if(active()&&view==="dashboard"&&classFilter===cls&&ready()&&!classFlight&&!results1891Last&&(!classLoads.has(cls)||classLoads.get(cls).key!==classKey(cls)))void loadClass(cls)})
 }
}
renderTable=function(){const v=original.renderTable();paint();schedule();return v};
render=function(){const v=original.render();if(statsViews.has(view)){paint();schedule()}return v};
lockTeacher=function(){
 generation++;publicPromise=null;publicState="idle";publicError="";publicRetryAt=0;publicSource="";publicStale=false;classFlight=null;classLoads.clear();partialRecords.clear();partialSessions.clear();
 // Old public/teacher question revisions must not masquerade as a newly loaded catalog.
 bankStore.catalog={};bankStore.revisions={};bankStore.drafts={};bankStore.revRoots={};bankStore.revLists={};for(const id of Object.keys(byId))if(!bankStore.baseMap[id])delete byId[id];
 const z=original.lockTeacher();classLoads.clear();return z
};
// Permit reporting only after the public/current bank has been identified.
// The legacy export function already requires a full-school load.
exportReport=function(codesOnly=false){if(!codesOnly&&!ready()){notify("Chưa tải học liệu để tính thống kê. Vui lòng chờ hoặc kiểm tra học liệu.");return}if(!codesOnly){const p=pendingFor("");if(p.n||p.s){notify("Còn mã câu/lượt chưa nhận diện. Hãy kiểm tra học liệu; không xuất báo cáo thiếu dữ liệu.");return}}return original.exportReport(codesOnly)};
document.addEventListener("click",e=>{
 if(!active()||view!=="dashboard")return;
 const b=e.target?.closest?.("button[data-action=detail]");
 if(!b)return;
 const st=db.students[b.dataset.code];
 if(st&&(!ready()||!hasClass(st.cls))){e.preventDefault();e.stopImmediatePropagation();notify("Chưa tải đủ học liệu hoặc kết quả lớp. Chọn lớp và chờ tải kết quả trước khi xem chi tiết.")}
},true);
// Read-only status for the local reporting UI. No requests or mutations.
window.StatsV1993=Object.freeze({
 state(cls){const x=classLoads.get(cls);return {ready:ready(),classReady:!!cls&&hasClass(cls),loading:waitClass(cls),stale:publicStale,pending:pendingFor(cls),at:x?.at||results1891Last||0}},
 pendingStudent(sid){return {n:partialRecords.get(sid)?.size||0,s:partialSessions.get(sid)?.size||0}}
});
if(active()&&statsViews.has(view)){paint();schedule()}
})();
