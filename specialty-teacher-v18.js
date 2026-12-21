/* V18.0 – Quản trị chuyên đề. Không thay đổi kho câu hỏi hoặc hồ sơ HS. */
"use strict";
let sp18Kind="graduation",sp18Status="all",sp18Edit=null,sp18Busy=false,sp18Grade="all",sp18Type="all",sp18Search="",sp18Page=0,sp18Class="",sp18Track="";
const sp18Kinds=SpecialtyV18.kinds;
function sp18Reset(){sp18Edit=null;sp18Busy=false;sp18Track="";sp18Page=0;sp18Search="";sp18Status="all";sp18Kind="graduation";sp18Class=""}
function sp18Pool(id,r,qs=yearQuestionPool()){return SpecialtyV18.pool(id,r,qs,x=>bankStore.root(x))}
function sp18StatusFor(e,qs){
 if(!e.pub)return ["Bản nháp","warn"];
 if(SpecialtyV18.config(e.pub).archived)return ["Đã ẩn","gray"];
 if(!SpecialtyV18.hasLearning(e.pub,sp18Pool(e.id,e.pub,qs)))return ["Chưa có học liệu","warn"];
 return ["Đang hiển thị",""];
}
function sp18Admin(){
 if(!teacherReady)return "";
 const qs=yearQuestionPool(), entries=SpecialtyV18.entries(theoryPublished,theoryDrafts,sp18Kind), current=entries.filter(e=>{
  const [status]=sp18StatusFor(e,qs);
  return sp18Status==="all"||sp18Status==="visible"&&status==="Đang hiển thị"||sp18Status==="draft"&&!!e.draft||sp18Status==="hidden"&&status==="Đã ẩn"||sp18Status==="empty"&&status==="Chưa có học liệu";
 }),visible=entries.filter(e=>sp18StatusFor(e,qs)[0]==="Đang hiển thị").length,linked=new Set(entries.filter(e=>e.pub&&!SpecialtyV18.config(e.pub).archived).flatMap(e=>sp18Pool(e.id,e.pub,qs).map(q=>bankStore.root(q.id)))).size;
 return '<div class="v18-hero '+(sp18Kind==="advanced"?"advanced":"")+'"><span class="v18-eyebrow">QUẢN TRỊ CHUYÊN ĐỀ · V18.0</span><h1>'+h(sp18Kinds[sp18Kind])+'</h1><p>Quản lí chuyên đề liên khối, học liệu và câu hỏi dùng chung. Chỉ nội dung đã công bố, có thể học mới hiển thị với học sinh.</p><div class="v18-overview"><div><strong>'+entries.length+'</strong><span>Chuyên đề</span></div><div><strong>'+visible+'</strong><span>Đang hiển thị</span></div><div><strong>'+linked+'</strong><span>Câu hỏi dùng chung (không trùng mã)</span></div></div></div>'+
 '<div class="v18-toolbar"><button class="btn '+(sp18Kind==="graduation"?"primary":"")+'" data-v18="kind" data-id="graduation">Ôn luyện tốt nghiệp</button><button class="btn '+(sp18Kind==="advanced"?"primary":"")+'" data-v18="kind" data-id="advanced">Bồi dưỡng HSG</button><button class="btn" data-view="catalog16">Độ phủ theo bài</button><button class="btn" data-view="sets">Kho đề công bố</button><button class="btn" data-v18="reload" '+(sp18Busy?"disabled":"")+'>Tải lại</button></div>'+
 (!theoryLoaded?'<section class="v18-empty"><h3>Đang tải kho học liệu</h3><p>Nếu kết nối bị gián đoạn, nhấn Tải lại.</p></section>':
 '<section class="panel v18-admin-editor"><div class="v18-section-head"><div><h2>Tạo chuyên đề</h2><p class="muted small">Chọn khung gợi ý hoặc tạo mới. Gợi ý không tự tạo câu hỏi hay công bố nội dung.</p></div><button class="btn primary" data-v18="new" '+(sp18Busy?"disabled":"")+'>+ Tạo mới</button></div><details><summary>Khung chuyên đề gợi ý (chỉnh sửa trước khi lưu)</summary><div class="v18-templates" style="margin-top:10px">'+SpecialtyV18.templates.map((t,i)=>t.kind===sp18Kind?'<button class="btn compact" data-v18="template" data-id="'+i+'">'+h(t.title)+'</button>':"").join("")+'</div></details></section>'+
 (sp18Edit?sp18Editor(): "")+
 '<div class="v18-section-head"><h2>Danh sách chuyên đề</h2><label>Trạng thái <select id="sp18-status">'+opts([["all","Tất cả"],["visible","Đang hiển thị"],["draft","Có bản nháp"],["hidden","Đã ẩn"],["empty","Chưa có học liệu"]],sp18Status)+'</select></label></div>'+
 (current.length?'<div class="v18-grid">'+current.map(e=>sp18Card(e,qs)).join("")+'</div>':'<div class="v18-empty"><h3>Chưa có chuyên đề phù hợp</h3><p>Tạo mới hoặc chọn khung gợi ý để bắt đầu. Không có dữ liệu mẫu được tự động đưa lên trang học sinh.</p></div>')+
 (sp18Track?sp18Tracking(qs):""));
}
function sp18Card(e,qs){
 const c=SpecialtyV18.config(e.record),[status,tone]=sp18StatusFor(e,qs),a=sp18Pool(e.id,e.pub||e.record,qs),n=SpecialtyV18.counts(a),r=e.pub||e.record;
 return '<article class="v18-tile '+(sp18Kind==="advanced"?"advanced":"")+'"><div class="v18-tile-head"><span class="v18-chip '+tone+'">'+status+'</span><span class="v18-chip gray">Thứ tự '+c.order+'</span></div><h3>'+h(e.record.meta.title)+'</h3><p>'+h(c.description||e.record.meta.group||sp18Kinds[sp18Kind])+'</p><div class="v18-meta"><span>'+n.total+' câu</span><span>'+ (ArchV14.hasNote(r)?"Có học liệu":"Chưa có học liệu")+'</span><span>'+((r.meta.links||[]).length)+' bài liên kết</span></div><div class="v18-meta"><span>'+n.mc+' nhiều lựa chọn</span><span>'+n.tf+' đúng – sai</span><span>'+n.short+' trả lời ngắn</span></div>'+(e.draft&&e.pub?'<span class="v18-chip warn">Có bản nháp chưa công bố</span>':'')+
 '<div class="v18-card-actions"><button class="btn compact primary" data-v18="edit" data-id="'+e.id+'">Thiết lập</button><button class="btn compact" data-v16-edit="'+e.id+'">Học liệu</button>'+(e.pub?'<button class="btn compact" data-v16-add="'+e.id+'">Thêm câu riêng</button><button class="btn compact" data-v18="track" data-id="'+e.id+'">Tiến độ</button><button class="btn compact" data-v18="archive" data-id="'+e.id+'">'+(SpecialtyV18.config(e.pub).archived?"Khôi phục":"Ẩn chuyên đề")+'</button>':'<button class="btn compact" data-v18="discard" data-id="'+e.id+'">Bỏ nháp</button>')+'</div></article>';
}
function sp18Open(id,template=null){
 if(sp18Busy||!theoryLoaded)return;
 if(sp18Edit&&!confirm("Bỏ thay đổi chưa lưu trong biểu mẫu chuyên đề hiện tại?"))return;
 let k=id?"b"+Number(id):"", pub=k?theoryPublished[k]:null,draft=k?theoryDrafts[k]:null;
 if(k&&!SpecialtyV18.is((draft||pub)?.meta))return;
 if(!k){
  do{k="b"+ArchV14.newId()}while(theoryPublished[k]||theoryDrafts[k]);
  const m={title:template?.title||"",grade:12,term:1,kind:sp18Kind,number:"",group:template?.group||sp18Kinds[sp18Kind],links:template?SpecialtyV18.templateLinks(template):[],target:0,v18:{description:template?.description||"",order:100,archived:false,linkDifficulty:sp18Kind==="advanced"?"Vận dụng":"all",roots:[]}};
  sp18Edit={k,pub:null,draft:null,record:{title:m.title,text:"",image:"",video:"",game:"",meta:m}};
 }else{
  const record=JSON.parse(JSON.stringify(draft||pub)),m=record.meta,c=SpecialtyV18.config(record);
  m.links=[...new Set((m.links||[]).map(x=>ArchV14.primary(x)?.id||Number(x)))];m.v18={...m.v18,...c};
  sp18Edit={k,pub,draft,record};
 }
 sp18Search="";sp18Grade="all";sp18Type="all";sp18Page=0;render();document.getElementById("sp18-editor")?.scrollIntoView({block:"start"});
}
function sp18Editor(){
 const {record,k}=sp18Edit,m=record.meta,c=SpecialtyV18.config(record),qs=yearQuestionPool(),pool=sp18Pool(Number(k.slice(1)),record,qs);
 const lessons=CurriculumV13.lessons.filter(l=>["lesson","special"].includes(l.kind)&&!l.practice);
 return '<section id="sp18-editor" class="panel v18-admin-editor"><div class="v18-section-head"><h2>'+(sp18Edit.pub||sp18Edit.draft?"Thiết lập chuyên đề":"Chuyên đề mới")+'</h2><button class="btn compact" data-v18="close">Đóng</button></div><div class="v18-form">'+
 '<label>Tên chuyên đề<input id="sp18-title" maxlength="120" value="'+h(m.title)+'" placeholder="VD: Dân cư, lao động và đô thị hoá"></label><div class="v18-inline"><label>Nhóm nội dung<input id="sp18-group" maxlength="80" value="'+h(m.group||"")+'"></label><label>Thứ tự hiển thị<input id="sp18-order" type="number" min="0" max="9999" value="'+c.order+'"></label></div><label>Mô tả ngắn<textarea id="sp18-desc" maxlength="600" rows="3">'+h(c.description)+'</textarea></label>'+
 '<details><summary>Liên kết bài học của cả ba khối (<span id="sp18-linkcount">'+(m.links||[]).length+'</span>)</summary><p class="muted">Dùng toàn bộ câu đang hoạt động trong bài đã chọn; tự cập nhật khi ngân hàng của bài thay đổi. Có thể chỉ chọn một số câu bên dưới thay vì chọn toàn bài.</p><div class="v18-picklist">'+[10,11,12].map(g=>'<strong style="display:block;margin:10px 4px">Lớp '+g+'</strong>'+lessons.filter(l=>l.grade===g).map(l=>'<label><input data-v18-link type="checkbox" value="'+l.id+'" '+((m.links||[]).includes(l.id)?"checked":"")+'><span>'+h(ArchV14.title(l.id))+'</span></label>').join("")).join("")+'</div><label style="margin-top:10px">Mức độ câu lấy từ bài liên kết<select id="sp18-difficulty">'+opts([["all","Mọi mức độ"],["Vận dụng","Chỉ câu Vận dụng (đã gắn mức độ)"]],c.linkDifficulty)+'</select></label><p class="muted">Không lọc mức độ đối với câu được chọn trực tiếp hoặc câu riêng của chuyên đề.</p></details>'+
 '<details open><summary>Chọn câu hỏi cụ thể (<span id="sp18-rootcount">'+c.roots.length+'</span>)</summary><p class="muted">Chọn theo mã gốc. Một câu dù được gắn ở nhiều chuyên đề vẫn dùng chung phiên bản, đáp án và lịch sử.</p><div class="v18-inline"><label>Khối<select id="sp18-grade">'+opts([["all","Tất cả"],["10","Lớp 10"],["11","Lớp 11"],["12","Lớp 12"]],sp18Grade)+'</select></label><label>Dạng<select id="sp18-type">'+opts([["all","Tất cả"],["mc","Nhiều lựa chọn"],["tf","Đúng – sai"],["short","Trả lời ngắn"]],sp18Type)+'</select></label></div><label>Tìm lời dẫn hoặc mã gốc<input id="sp18-search" value="'+h(sp18Search)+'" placeholder="VD: mật độ dân số"></label><div id="sp18-picker">'+sp18Picker(qs)+'</div></details>'+
 '<div class="v18-status" id="sp18-counts">'+sp18Counts(pool,record)+'</div><p class="muted">Cô có thể lưu nháp để chỉnh sửa học liệu ở bước tiếp theo. Hệ thống không hiển thị chuyên đề rỗng cho học sinh, kể cả khi đã công bố cấu trúc.</p><div class="actions"><button class="btn" data-v18="save" '+(sp18Busy?"disabled":"")+'>Lưu bản nháp</button><button class="btn primary" data-v18="publish" '+(sp18Busy?"disabled":"")+'>Công bố</button></div></div></section>';
}
function sp18Counts(pool,r){
 const n=SpecialtyV18.counts(pool),active=new Set(yearQuestionPool().map(q=>bankStore.root(q.id))),missing=SpecialtyV18.config(r).roots.filter(x=>!active.has(x)).length;
 return "Kho dự kiến: <strong>"+n.total+" câu đang sử dụng</strong> · "+n.mc+" nhiều lựa chọn · "+n.tf+" đúng – sai · "+n.short+" trả lời ngắn"+(missing?" · "+missing+" mã liên kết đang ẩn/không có (không đưa vào luyện)":"")+".";
}
function sp18Picker(qs=yearQuestionPool()){
 const m=sp18Edit.record,c=SpecialtyV18.config(m),chosen=new Set(c.roots),fold=s=>String(s||"").normalize("NFD").replace(/\p{M}/gu,"").replace(/đ/g,"d").toLowerCase(),s=fold(sp18Search),seen=new Set();
 const rows=qs.filter(q=>{const r=bankStore.root(q.id);if(seen.has(r)||q.generated)return false;seen.add(r);return (sp18Grade==="all"||String(ArchV14.questionGrade(q))===sp18Grade)&&(sp18Type==="all"||q.type===sp18Type)&&(!s||fold(q.stem+" "+r).includes(s))}).sort((a,b)=>+chosen.has(bankStore.root(b.id))-+chosen.has(bankStore.root(a.id)));
 const max=Math.max(0,Math.ceil(rows.length/25)-1);sp18Page=Math.min(max,Math.max(0,sp18Page));
 return '<div class="v18-picklist">'+(rows.length?rows.slice(sp18Page*25,sp18Page*25+25).map(q=>{const id=bankStore.root(q.id);return '<label><input type="checkbox" data-v18-root value="'+h(id)+'" '+(chosen.has(id)?"checked":"")+'><span><small>'+h(ArchV14.title(q.lesson))+' · '+h(q.difficulty||"Chưa phân loại")+' · '+h(id)+'</small>'+h(String(q.stem||"").slice(0,300))+'</span></label>'}).join(""):'<p class="muted">Không có câu phù hợp bộ lọc.</p>')+'</div><div class="v18-resultbar"><span>'+rows.length+' câu phù hợp · Trang '+(sp18Page+1)+'/'+(max+1)+'</span><span><button class="btn compact" data-v18="page" data-id="-1" '+(!sp18Page?"disabled":"")+'>←</button> <button class="btn compact" data-v18="page" data-id="1" '+(sp18Page>=max?"disabled":"")+'>→</button></span></div>';
}
function sp18SyncForm(){
 if(!sp18Edit||!document.getElementById("sp18-title"))return;const r=sp18Edit.record,m=r.meta,c=m.v18;
 m.title=$("sp18-title").value;m.group=$("sp18-group").value;c.description=$("sp18-desc").value;c.order=Number($("sp18-order").value);c.linkDifficulty=$("sp18-difficulty").value;r.title=m.title;
}
function sp18RefreshCounts(){
 if(!sp18Edit||!$("sp18-counts"))return;
 const r=sp18Edit.record;$("sp18-linkcount").textContent=r.meta.links.length;$("sp18-rootcount").textContent=r.meta.v18.roots.length;
 $("sp18-counts").innerHTML=sp18Counts(sp18Pool(Number(sp18Edit.k.slice(1)),r),r);
}
function sp18Same(s,old){if(s.exists()!==!!old)return false;if(!old)return true;return (s.data().updated??null)===(old.updated??null)}
async function sp18Write(publish){
 if(!sp18Edit||!teacherReady||!theoryLoaded||sp18Busy||theoryWorking)return;
 sp18SyncForm();const e=sp18Edit,r=JSON.parse(JSON.stringify(e.record)),m=r.meta,c=m.v18,k=e.k,id=Number(k.slice(1));m.title=m.title.trim();m.group=m.group.trim()||sp18Kinds[m.kind];r.title=m.title;
 if(!m.title||m.title.length>120||!ArchV14.topic(m,id)||!Number.isInteger(c.order)||c.order<0||c.order>9999||m.links.length>100||c.description.length>600){notify("Kiểm tra tên, thứ tự hoặc số bài liên kết (tối đa 100 bài).");return}
 if(new TextEncoder().encode(JSON.stringify(r)).length>750000){notify("Học liệu quá lớn cho một tài liệu Firebase; hãy tách học liệu hoặc dùng URL ảnh.");return}
 const n=sp18Pool(id,r).length,empty=!SpecialtyV18.hasLearning(r,sp18Pool(id,r));
 if(publish&&!confirm(empty?"Lưu cấu trúc chuyên đề? Học sinh chưa thấy cho đến khi có câu hỏi/học liệu được công bố.":"Công bố chuyên đề “"+m.title+"” với "+n+" câu đang hoạt động?"))return;
 // Phiên bản archive được giữ nguyên, tránh vô tình khôi phục khi chỉnh sửa.
 c.archived=e.pub?SpecialtyV18.config(e.pub).archived:c.archived;
 r.updated=Date.now();sp18Busy=true;theoryWorking=true;
 try{
  const p=tc.doc(tm.C.theory,k),d=tc.doc(tm.C.theoryDrafts,k);
  await tc.F.runTransaction(tc.firestore,async tx=>{
   const [ps,ds]=await Promise.all([tx.get(p),tx.get(d)]);
   if(!sp18Same(ps,e.pub)||!sp18Same(ds,e.draft))throw Error("Chuyên đề đã thay đổi ở phiên khác. Tải lại trước khi lưu.");
   if(publish){tx.set(p,r);tx.delete(d)}else tx.set(d,r);
  });
  if(publish){theoryPublished[k]=r;delete theoryDrafts[k];ArchV14.register(theoryPublished)}else theoryDrafts[k]=r;
  sp18Edit=null;notify(publish?(empty?"Đã lưu cấu trúc; chưa hiển thị vì thiếu học liệu.":"Đã công bố chuyên đề."):"Đã lưu nháp chuyên đề.");
 }catch(e){notify(e.message||"Không lưu được chuyên đề.")}
 finally{sp18Busy=false;theoryWorking=false;if(view==="specialty18")render()}
}
async function sp18Archive(id,discard=false){
 if(sp18Busy||theoryWorking||!teacherReady||!theoryLoaded)return;
 const k="b"+Number(id),p=theoryPublished[k],d=theoryDrafts[k];
 if(discard?(p||!d):!p)return;
 if(!SpecialtyV18.is((p||d)?.meta))return;
 const archived=!SpecialtyV18.config(p).archived;
 if(!confirm(discard?"Bỏ bản nháp chưa công bố?":archived?"Ẩn chuyên đề? Câu hỏi, đề đã giao và lịch sử học sinh vẫn được giữ.":"Khôi phục chuyên đề đã ẩn?"))return;
 const time=Date.now(),mark=x=>x?{...x,updated:time,meta:{...x.meta,v18:{...SpecialtyV18.config(x),archived}}}:null,np=mark(p),nd=mark(d);
 sp18Busy=true;theoryWorking=true;
 try{
  const pr=tc.doc(tm.C.theory,k),dr=tc.doc(tm.C.theoryDrafts,k);
  await tc.F.runTransaction(tc.firestore,async tx=>{
   const [ps,ds]=await Promise.all([tx.get(pr),tx.get(dr)]);
   if(!sp18Same(ps,p)||!sp18Same(ds,d))throw Error("Dữ liệu đã thay đổi. Hãy tải lại.");
   if(discard)tx.delete(dr);else{tx.set(pr,np);if(nd)tx.set(dr,nd)}
  });
  if(discard)delete theoryDrafts[k];else{theoryPublished[k]=np;if(nd)theoryDrafts[k]=nd}
  if(sp18Edit?.k===k)sp18Edit=null;ArchV14.register(theoryPublished);notify(discard?"Đã bỏ bản nháp.":archived?"Đã ẩn; không xóa dữ liệu học sinh.":"Đã khôi phục.");
 }catch(e){notify(e.message||"Không lưu được.")}
 finally{sp18Busy=false;theoryWorking=false;if(view==="specialty18")render()}
}
function sp18Tracking(qs){
 const e=theoryPublished["b"+sp18Track];if(!e)return "";
 const pool=sp18Pool(Number(sp18Track),e,qs),classes=uniqueClasses(),cls=classes.includes(sp18Class)?sp18Class:(classes[0]||"");sp18Class=cls;
 const rows=Object.values(db.students).filter(s=>s.cls===cls);
 rows.sort((a,b)=>String(a.code).localeCompare(String(b.code),"vi",{numeric:true}));
 return '<section class="panel v18-admin-editor" id="sp18-tracking"><div class="v18-section-head"><h2>Tiến độ · '+h(e.meta.title)+'</h2><button class="btn compact" data-v18="track-close">Đóng</button></div><p class="muted small">Tính trên '+pool.length+' câu đang dùng trong chuyên đề, gồm lần làm ở các mục khác. Không cộng trùng các câu được dùng lại.</p><label>Lớp <select id="sp18-class">'+opts(classes.map(c=>[c,c]),cls)+'</select></label>'+(rows.length?'<div class="table-wrap"><table><thead><tr><th>Mã HS</th><th>Họ và tên</th><th>Đã luyện</th><th>Đúng hoàn toàn</th><th>Tiến độ</th></tr></thead><tbody>'+rows.map(s=>{const st=statsFor(s.code,pool);return '<tr><td>'+h(s.code)+'</td><td>'+h(s.name||"")+'</td><td>'+st.attempted+'/'+pool.length+'</td><td>'+st.full+'</td><td>'+(pool.length?Math.round(100*st.attempted/pool.length)+"%":"—")+'</td></tr>'}).join("")+'</tbody></table></div>':'<p class="muted">Chưa có học sinh trong lớp này.</p>')+'</section>';
}
document.addEventListener("click",e=>{
 const b=e.target.closest("[data-v18]");if(!b||view!=="specialty18"||sp18Busy)return;
 const a=b.dataset.v18,id=b.dataset.id;
 if(a==="kind"){if(sp18Edit&&!confirm("Bỏ thay đổi chưa lưu?"))return;sp18Kind=id;sp18Edit=null;sp18Track="";render()}
 else if(a==="reload"){if(sp18Edit&&!confirm("Bỏ thay đổi chưa lưu và tải lại?"))return;sp18Edit=null;void loadTheory()}
 else if(a==="new"||a==="template")sp18Open(null,a==="template"?SpecialtyV18.templates[Number(id)]:null);
 else if(a==="edit")sp18Open(id);
 else if(a==="close"){if(confirm("Đóng biểu mẫu? Thay đổi chưa lưu sẽ bị bỏ.")){sp18Edit=null;render()}}
 else if(a==="save"||a==="publish")void sp18Write(a==="publish");
 else if(a==="archive"||a==="discard")void sp18Archive(id,a==="discard");
 else if(a==="page"){sp18Page+=Number(id);$("sp18-picker").innerHTML=sp18Picker()}
 else if(a==="track"){sp18Track=id;render();$("sp18-tracking")?.scrollIntoView({block:"start"})}
 else if(a==="track-close"){sp18Track="";render()}
});
document.addEventListener("change",e=>{
 if(view!=="specialty18")return;const x=e.target;
 if(x.id==="sp18-status"){sp18Status=x.value;sp18SyncForm();render();return}
 if(x.id==="sp18-class"){sp18Class=x.value;sp18SyncForm();render();return}
 if(!sp18Edit)return;
 if(x.hasAttribute("data-v18-link")){const a=new Set(sp18Edit.record.meta.links||[]);x.checked?a.add(Number(x.value)):a.delete(Number(x.value));sp18Edit.record.meta.links=[...a];sp18RefreshCounts()}
 else if(x.hasAttribute("data-v18-root")){const a=new Set(sp18Edit.record.meta.v18.roots||[]);x.checked?a.add(x.value):a.delete(x.value);sp18Edit.record.meta.v18.roots=[...a];sp18RefreshCounts()}
 else if(x.id==="sp18-grade"||x.id==="sp18-type"){if(x.id==="sp18-grade")sp18Grade=x.value;else sp18Type=x.value;sp18Page=0;$("sp18-picker").innerHTML=sp18Picker()}
 else if(x.id==="sp18-difficulty"){sp18SyncForm();sp18RefreshCounts()}
});
document.addEventListener("input",e=>{
 if(view!=="specialty18"||!sp18Edit)return;
 if(e.target.id==="sp18-search"){sp18Search=e.target.value;sp18Page=0;$("sp18-picker").innerHTML=sp18Picker()}
 else if(["sp18-title","sp18-desc","sp18-group","sp18-order"].includes(e.target.id))sp18SyncForm()
});
