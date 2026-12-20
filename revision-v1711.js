/* V17.1.1 — chuẩn hóa/đối chiếu theo mã câu gốc. Không gọi AI, không đổi đáp án tự động. */
(function(g){
"use strict";
const FORMAT="diali-review-v1711",PATCH="diali-corrections-v1711",MAX=60;
const fields=["stem","options","statements","guide","explanations","takeaway","pitfall","difficulty"];
const fieldNames={stem:"Lời dẫn",options:"Phương án lựa chọn",statements:"Nhận định",guide:"Hướng dẫn giải",explanations:"Giải thích từng ý",takeaway:"Kiến thức cần nhớ",pitfall:"Lỗi dễ mắc",difficulty:"Mức độ tư duy"};
function canonical(x){if(x===null||typeof x!=="object")return JSON.stringify(x);if(Array.isArray(x))return "["+x.map(canonical).join(",")+"]";return "{"+Object.keys(x).filter(k=>x[k]!==undefined).sort().map(k=>JSON.stringify(k)+":"+canonical(x[k])).join(",")+"}"}
function stamp(x){const s=canonical(x);let a=2166136261,b=5381;for(let i=0;i<s.length;i++){a=Math.imul(a^s.charCodeAt(i),16777619);b=Math.imul(b,33)^s.charCodeAt(i)}return (a>>>0).toString(36)+"-"+(b>>>0).toString(36)+"-"+s.length.toString(36)}
const eq=(a,b)=>canonical(a)===canonical(b),copy=x=>JSON.parse(JSON.stringify(x));
const tidy=x=>typeof x==="string"?x.normalize("NFC").replace(/\r\n?/g,"\n").split("\n").map(s=>s.replace(/[ \t]+/g," ").trim()).join("\n").trim():x;
// Capitalize only a common natural-language opening, never MC fragments, abbreviations or units.
const openWords=new Set("cho căn dựa theo từ trong ở tại đối nước việt địa thiên khí dân kinh xã các mức một những đặc hoạt ngành khu điều biểu bảng hình quan nhận xác tính hãy nội nguyên mục vai sự phát loại nhân vấn phương vùng miền thời quá tình việc hướng diện xu thế cơ mức".split(" "));
function startCase(s){if(typeof s!=="string")return s;return s.replace(/^([\p{Ll}]+)(?=\s)/u,(word)=>openWords.has(word)?word[0].toLocaleUpperCase("vi-VN")+word.slice(1):word)}
function formatChanges(q){
 const out={};const update=(k,v)=>{if(!eq(q[k],v))out[k]=v};
 if(typeof q.stem==="string")update("stem",startCase(tidy(q.stem)));
 for(const k of ["guide","takeaway","pitfall"])if(typeof q[k]==="string")update(k,tidy(q[k]));
 for(const k of ["options","statements","explanations"])if(Array.isArray(q[k])&&q[k].every(x=>typeof x==="string")){
  let a=q[k].map(tidy);
  if(k==="options"&&a.length===4&&a.every((s,i)=>new RegExp("^"+("ABCD"[i])+"[.)] +\\S").test(s)))a=a.map(s=>s.replace(/^[A-D][.)] +/,""));
  if(k==="statements")a=a.map(startCase);
  update(k,a);
 }
 return out;
}
function checkChanges(q,changes){
 if(!changes||typeof changes!=="object"||Array.isArray(changes))throw Error("Thiếu đối tượng changes.");
 for(const [k,v] of Object.entries(changes)){
  if(!fields.includes(k))throw Error("Không cho sửa tự động trường "+k+". Đáp án, dạng câu, bài, nguồn và ngữ liệu phải chỉnh thủ công.");
  if(k==="options"&&q.type!=="mc"||k==="statements"&&q.type!=="tf")throw Error("Không được đổi dạng câu hỏi.");
  if(["options","statements","explanations"].includes(k)){if(!Array.isArray(v)||v.length!==4||v.some(s=>typeof s!=="string"))throw Error("Cần đúng bốn nội dung dạng chữ cho "+fieldNames[k]+".");if(k==="explanations"&&q.type==="short")throw Error("Câu trả lời ngắn dùng hướng dẫn giải.");}
  else if(typeof v!=="string")throw Error(fieldNames[k]+" phải là văn bản.");
 }
 return Object.fromEntries(Object.entries(changes).filter(([k,v])=>!eq(q[k],v)));
}
function safeContext(q){return (Array.isArray(q.context)?q.context:[]).map(b=>{if(!b||typeof b!=="object")return {type:"unknown"};if(b.type==="image")return {type:"image",alt:b.alt||"",note:"Ảnh gốc giữ nguyên trên website; không có dữ liệu ảnh trong gói này. Giáo viên phải đối chiếu ảnh."};return copy(b)})}
function exportItem(s,issues){const q=s.q;const current={stem:q.stem,type:q.type,key:q.key,options:q.options,statements:q.statements,guide:q.guide,explanations:q.explanations,takeaway:q.takeaway,pitfall:q.pitfall,difficulty:q.difficulty,source:q.source,unit:q.unit,context:safeContext(q)};return {root:s.root,version:s.version,stamp:s.token,grade:s.grade,lesson:q.lesson,lessonTitle:q.lessonTitle||"",current,issues:issues.map(i=>({code:i.code,level:i.level,message:i.message,suggestion:i.suggestion}))}}
const instructions="Rà soát theo tài liệu tập huấn Địa lí 2024 và yêu cầu cần đạt cập nhật do GV cung cấp. Chỉ đề xuất chỉnh sửa câu hiện tại, không tự sinh thêm. Đối chiếu từng câu với YCCĐ đúng khối/bài, lời dẫn rõ nghĩa, khoa học, chính tả và dấu câu, bỏ lời dẫn kiểu “theo SGK”, tránh gợi ý đáp án; phương án đồng dạng, nhiễu hợp lí và độ dài tương đối cân đối; đúng–sai có ngữ liệu đủ, mỗi nhận định rõ nghĩa; trả lời ngắn có phép tính, đơn vị, yêu cầu làm tròn và hướng dẫn giải nhất quán nếu phù hợp. Không áp dụng máy móc nếu thay đổi nội dung đánh giá. Giữ nguyên root, version, stamp, khối, bài, dạng, đáp án và thứ tự phương án. Nếu cần đổi đáp án, số liệu, nguồn, ảnh, biểu đồ, bảng hoặc phạm vi thì báo needsManual (không đưa vào changes). Chỉ dùng các trường stem, options, statements, guide, explanations, takeaway, pitfall, difficulty trong changes. Không đề xuất nội dung không thể kiểm chứng. Câu không cần sửa có thể bỏ qua hoặc changes rỗng. Xuất duy nhất JSON dạng "+PATCH+" với items:[{root,version,stamp,changes,reason,needsManual}]. reason ghi rõ lí do; needsManual là chuỗi hoặc rỗng. Không trả mã mới, không đưa thông tin học sinh.";
g.RevisionV1711={FORMAT,PATCH,MAX,fields,fieldNames,canonical,stamp,eq,copy,formatChanges,checkChanges,exportItem,instructions};
})(window);

/* Quản trị GV. Truy cập trạng thái ngân hàng từ trang chính; không có mã ở giao diện HS. */
let rvRows1711=[],rvPage1711=0,rvProposalPage1711=0,rvFilter1711={grade:"all",lesson:"all",type:"all",state:"all",audit:"all",search:""},rvBusy1711=false,rvNotice1711="",rvAuditRoots1711=null;
const rvFieldNames=RevisionV1711.fieldNames;
function rvReset1711(){rvRows1711=[];rvPage1711=0;rvProposalPage1711=0;rvNotice1711="";rvAuditRoots1711=null;rvFilter1711={grade:"all",lesson:"all",type:"all",state:"all",audit:"all",search:""}}
function rvCatSignature1711(cat){return cat?{currentId:cat.currentId,active:cat.active,updated:cat.updated??null}:null}
function rvDraftSignature1711(draft){return draft?{rootId:draft.rootId,updated:draft.updated??null,question:draft.question}:null}
function rvSnapshot1711(root){
 const x=bkEntry(root);if(!x.q||x.source==="Biến thể cũ"||x.published&&!x.active)return null;
 const draft=x.draft||null,cat=bankStore.catalog[root]||null,q=draft?.question||x.published;if(!q)return null;
 const version=draft?"draft:"+draft.updated:x.published?.id||root,raw=q._stored||q;
 const token=RevisionV1711.stamp({root,version,cat:rvCatSignature1711(cat),draft:rvDraftSignature1711(draft),question:raw});
 return {root,version,token,cat:rvCatSignature1711(cat),draft:rvDraftSignature1711(draft),q,raw,state:draft?"draft":"active",grade:ArchV14.questionGrade(q),source:x.source};
}
function rvScope1711(){
 const f=rvFilter1711;return bankStore.rootIds().map(rvSnapshot1711).filter(Boolean).filter(s=>{
  if(f.grade!=="all"&&String(s.grade)!==f.grade||f.lesson!=="all"&&String(ArchV14.primary(s.q.lesson)?.id??s.q.lesson)!==f.lesson||f.type!=="all"&&s.q.type!==f.type||f.state!=="all"&&s.state!==f.state)return false;
  if(rvAuditRoots1711&&!rvAuditRoots1711.has(s.root))return false;
  if(f.audit==="flagged"&&QualityV171.severity(rvIssues1711(s))==="clear")return false;
  return !f.search||BankV10.normal(s.root+" "+s.q.stem).includes(BankV10.normal(f.search));
 }).sort((a,b)=>a.grade-b.grade||a.q.lesson-b.q.lesson||String(a.root).localeCompare(String(b.root),undefined,{numeric:true}))
}
function rvIssues1711(s){const e=qaScanned171&&!qaDirty171?qaRows171.find(e=>e.root===s.root&&e.version===s.version&&qaCurrent171(e)):null;return e?e.issues:qaScan171(s.q)}
function rvPageScope1711(){const list=rvScope1711(),pages=Math.max(1,Math.ceil(list.length/RevisionV1711.MAX));rvPage1711=Math.max(0,Math.min(rvPage1711,pages-1));return {list,page:list.slice(rvPage1711*RevisionV1711.MAX,(rvPage1711+1)*RevisionV1711.MAX),pages}}
function rvEditable1711(s){
 // Existing editor's media-preserving representation; retain metadata and all non-text stimuli.
 const q=s.state==="draft"?RevisionV1711.copy(s.raw):BankV10.editable(s.q,bankStore);
 return q;
}
function rvValidate1711(original,changes={}){
 const q=BankV10.validate({...original,...changes});
 // Preserve the displayed numeric answer and existing classification metadata if already present.
 if(q.type==="short"&&typeof original.answer==="string")q.answer=original.answer;
 if(typeof original.lessonTitle==="string"&&original.lessonTitle)q.lessonTitle=original.lessonTitle;
 if([1,2].includes(original.term))q.term=original.term;
 return q;
}
function rvCandidate1711(s,changes,source,reason="",manual=""){
 const row={root:s.root,snapshot:s,changes:{},origin:source,reason,manual,selected:false,reviewed:false,status:"blocked",issues:[],error:"",candidate:null};
 try{
  row.changes=RevisionV1711.checkChanges(s.q,changes);if(!Object.keys(row.changes).length){row.status=manual?"manual":"unchanged";return row}
  // Key, position, type, origin lesson, all media and the original metadata remain untouched by the patch.
  const original=rvEditable1711(s),resolve=qaEnvironment171().resolve,originalContext=QualityV171.contextOf(s.q,resolve);let q=rvValidate1711(original,row.changes);
  // Legacy tables can be stored directly in original order, without duplicating binary images.
  if(!RevisionV1711.eq(QualityV171.contextOf(q,resolve),originalContext)&&!s.q.contextBaseId&&originalContext.every(b=>b.type==="text"||b.type==="table")){
   const direct={...original,context:originalContext};delete direct.contextBaseId;q=rvValidate1711(direct,row.changes);
  }
  if(!RevisionV1711.eq(q.key,s.q.key)||q.type!==s.q.type||Number(q.lesson)!==Number(s.q.lesson)||Number(ArchV14.questionGrade(q))!==Number(s.grade))throw Error("Không được thay đáp án, bài, khối hoặc dạng câu.");
  if(!RevisionV1711.eq(QualityV171.contextOf(q,qaEnvironment171().resolve),QualityV171.contextOf(s.q,qaEnvironment171().resolve)))throw Error("Ngữ liệu thay đổi hoặc bị mất trong khi chuẩn hóa. Hãy dùng trình chỉnh sửa câu gốc.");
  row.candidate=q;row.issues=qaScan171(q);row.status=QualityV171.severity(row.issues)==="block"?"blocked":manual?"manual":"ready";
  row.selected=source==="format"&&row.status==="ready";if(row.status==="blocked")row.error=row.issues.filter(i=>i.level==="block").map(i=>i.message).join(" ");
 }catch(e){row.error=e.message;row.status="blocked"}
 return row;
}
function rvRequireReplace1711(){return !rvRows1711.some(r=>r.status==="ready"||r.status==="saved")||confirm("Thay danh sách đề xuất đang mở? Bản nháp đã lưu trên Firebase vẫn giữ nguyên; đề xuất chưa lưu sẽ bỏ khỏi màn hình.")}
function rvMakeFormat1711(){if(!rvRequireReplace1711())return;const page=rvScope1711();rvRows1711=page.map(s=>rvCandidate1711(s,RevisionV1711.formatChanges(s.q),"format","Chuẩn hóa hình thức, không đổi ý.")).filter(r=>r.status!=="unchanged");rvProposalPage1711=0;rvNotice1711="Đã kiểm tra "+page.length+" câu trong bộ lọc, có "+rvRows1711.length+" câu có đề xuất hoặc cần xử lí. Chưa ghi Firebase.";render()}
function rvExport1711(){const {page}=rvPageScope1711();if(!page.length){notify("Không có câu hỏi trong phạm vi này.");return}const pack={format:RevisionV1711.FORMAT,generatedAt:new Date().toISOString(),instructions:RevisionV1711.instructions,items:page.map(s=>RevisionV1711.exportItem({...s,q:{...s.q,context:QualityV171.contextOf(s.q,qaEnvironment171().resolve)}},rvIssues1711(s)))};jsonFile("Goi_ra_soat_cau_hoi_V17_1_1_trang_"+(rvPage1711+1)+".json",pack);rvNotice1711="Đã xuất "+page.length+" câu, không chứa dữ liệu học sinh. Gửi gói cùng tài liệu chuyên môn cho ChatGPT và yêu cầu JSON chỉnh sửa.";render()}
function rvParsePatch1711(data){
 if(data?.format!==RevisionV1711.PATCH||!Array.isArray(data.items)||!data.items.length||data.items.length>RevisionV1711.MAX)throw Error("Gói phải có format "+RevisionV1711.PATCH+" và từ 1 đến "+RevisionV1711.MAX+" mục.");
 const seen=new Set(),out=[];
 for(const item of data.items){
  const root=typeof item?.root==="string"?item.root:"",reason=typeof item?.reason==="string"?item.reason.slice(0,2000):"",manual=typeof item?.needsManual==="string"?item.needsManual.slice(0,2000):"";
  const fail=(error,status="blocked")=>({root:root||"(thiếu mã)",snapshot:null,changes:{},origin:"manual-patch",reason,manual,status,error,issues:[],selected:false,reviewed:false});
  if(!root||seen.has(root)){out.push(fail("Thiếu hoặc lặp mã gốc trong gói."));continue}seen.add(root);
  if(data.items.filter(x=>x?.root===root).length>1){out.push(fail("Mã gốc lặp trong gói; không áp dụng cả hai mục."));continue}
  const s=rvSnapshot1711(root);if(!s){out.push(fail("Không tìm thấy câu hiện hành, hoặc câu đã ẩn/thuộc biến thể cũ.","conflict"));continue}
  if(typeof item.version!=="string"||typeof item.stamp!=="string"||item.version!==s.version||item.stamp!==s.token){out.push(fail("Phiên bản đã thay đổi hoặc dấu phiên bản không khớp. Xuất lại câu mới nhất.","conflict"));continue}
  if(Object.keys(item).some(k=>!["root","version","stamp","changes","reason","needsManual"].includes(k))){out.push(fail("Có trường ngoài định dạng cho phép. Không nhập."));continue}
  if(!reason&&item.changes&&Object.keys(item.changes).length){out.push(fail("Thiếu lí do chỉnh sửa."));continue}
  if(item.needsManual!==undefined&&typeof item.needsManual!=="string"){out.push(fail("needsManual phải là chuỗi để giáo viên kiểm tra."));continue}
  out.push(rvCandidate1711(s,item.changes||{},"manual-patch",reason,manual));
 }
 return out;
}
async function rvImport1711(file){if(!file||rvBusy1711)return;try{if(file.size>5*1024*1024)throw Error("Gói chỉnh sửa tối đa 5 MB.");const text=await file.text();if(!teacherReady||view!=="revision1711")return;const rows=rvParsePatch1711(JSON.parse(text));if(!rvRequireReplace1711())return;rvRows1711=rows;rvProposalPage1711=0;rvNotice1711="Đã đọc "+rows.length+" đề xuất. Không tạo câu mới. Mở so sánh và xác nhận từng đề xuất chuyên môn.";render()}catch(e){notify(e.message)}}
function rvLive1711(row){const s=rvSnapshot1711(row.root);return s&&s.token===(row.status==="saved"?row.savedToken:row.snapshot?.token)}
function rvTransactionAvailable1711(){if(typeof tc?.F?.runTransaction!=="function")throw Error("Firebase hiện tại chưa hỗ trợ giao dịch kiểm tra phiên bản. Chưa ghi dữ liệu; hãy cập nhật bộ kết nối chính thức.")}
async function rvReadExpect1711(tx,s){
 const C=tm.C,catRef=tc.doc(C.qCatalog,s.root),draftRef=tc.doc(C.qDrafts,s.root);
 const [catSnap,draftSnap]=await Promise.all([tx.get(catRef),tx.get(draftRef)]);
 const cat=catSnap.exists()?catSnap.data():null,draft=draftSnap.exists()?BankV10.unpack(draftSnap.data()):null;
 if(!RevisionV1711.eq(rvCatSignature1711(cat),s.cat)||!RevisionV1711.eq(rvDraftSignature1711(draft),s.draft))throw Error("Mã "+s.root+" đã thay đổi trên Firebase. Đối soát và xuất lại phiên bản.");
 return {catRef,draftRef};
}
async function rvSave1711(){
 if(rvBusy1711||bkBusy||normBusy||qaBusy171||!teacherReady||!theoryLoaded)return;
 if(normNeedsSync171){notify("Đối soát lại Firebase trước khi ghi dữ liệu.");return}
 const chosen=rvRows1711.filter(r=>r.selected&&r.status==="ready"&&(r.origin==="format"||r.reviewed)&&rvLive1711(r));
 if(!chosen.length){notify("Chưa có đề xuất hợp lệ được chọn và đối chiếu.");return}
 if(!confirm("Lưu "+chosen.length+" đề xuất thành bản nháp đúng mã câu gốc? Bản nháp hiện có của các câu được chọn sẽ được thay bằng nội dung đã so sánh. Chưa công bố cho học sinh."))return;
 rvBusy1711=true;bkSetBusy(true);let count=0;rvNotice1711="Đang lưu 0/"+chosen.length+" bản nháp…";render();
 try{rvTransactionAvailable1711();for(let i=0;i<chosen.length;i+=8){
  const group=chosen.slice(i,i+8);if(!teacherReady||group.some(r=>!rvLive1711(r)))throw Error("Phiên làm việc hoặc câu hỏi đã thay đổi. Dừng trước lô tiếp theo.");
  const docs=group.map(r=>({row:r,s:r.snapshot,d:{rootId:r.root,question:r.candidate,updated:Date.now()}}));
  await tc.F.runTransaction(tc.firestore,async tx=>{const refs=await Promise.all(docs.map(d=>rvReadExpect1711(tx,d.s)));docs.forEach((d,j)=>tx.set(refs[j].draftRef,BankV10.pack(d.d)))});
  for(const d of docs){bankStore.drafts[d.s.root]=d.d;d.row.status="saved";d.row.selected=false;d.row.savedToken=rvSnapshot1711(d.s.root).token;count++}
  qaMarkDirty171();rvNotice1711="Firebase xác nhận "+count+"/"+chosen.length+" bản nháp.";const el=document.getElementById("rv-notice1711");if(el)el.textContent=rvNotice1711;
 }
 rvNotice1711="Đã lưu "+count+" bản nháp theo mã gốc. Chọn duyệt nháp của lượt này hoặc mở ngân hàng; học sinh chưa thấy thay đổi.";notify(rvNotice1711);
 }catch(e){normNeedsSync171=true;rvNotice1711="Đã xác nhận "+count+"/"+chosen.length+" bản nháp. "+e.message+" Đối soát Firebase trước khi thực hiện tiếp.";notify(rvNotice1711)}finally{rvBusy1711=false;bkSetBusy(false);if(view==="revision1711")render()}
}
async function rvPublish1711(){
 if(rvBusy1711||bkBusy||normBusy||qaBusy171||!teacherReady||!theoryLoaded)return;
 if(normNeedsSync171){notify("Đối soát lại Firebase trước khi duyệt.");return}
 const saved=rvRows1711.filter(r=>r.status==="saved"&&rvLive1711(r));if(!saved.length){notify("Không có bản nháp do lượt này lưu còn khớp phiên bản.");return}
 rvBusy1711=true;bkSetBusy(true);let n=0,skipped=0;rvNotice1711="Đang kiểm tra lại ngân hàng trước khi công bố…";render();
 try{rvTransactionAvailable1711();const entries=qaEntries171(),it=qaAuditIter171(entries);while(it.step())if(it.pos%24===0)await new Promise(r=>setTimeout(r,0));const byRoot=new Map(entries.filter(e=>e.state==="draft").map(e=>[e.root,e]));
 const eligible=saved.filter(r=>{const e=byRoot.get(r.root);return e&&qaCurrent171(e)&&rvLive1711(r)&&QualityV171.severity(e.issues)==="clear"});skipped=saved.length-eligible.length;
 if(!eligible.length){rvNotice1711="Không có nháp chưa phát hiện lỗi/cảnh báo. "+skipped+" câu giữ nguyên bản nháp, duyệt riêng sau khi đối chiếu.";notify(rvNotice1711);return}
 if(!confirm("Công bố "+eligible.length+" bản nháp của lượt này chưa phát hiện lỗi/cảnh báo? "+skipped+" câu giữ nguyên nháp. Xác nhận đã đối chiếu kiến thức, đáp án và ngữ liệu.")){rvNotice1711="Đã dừng công bố, mọi bản nháp được giữ.";return}
 for(let i=0;i<eligible.length;i+=6){
  if(!teacherReady)throw Error("Phiên giáo viên đã kết thúc.");
  const docs=eligible.slice(i,i+6).map(r=>{const s=rvSnapshot1711(r.root);if(!s||s.token!==r.savedToken||!s.draft)throw Error("Bản nháp "+r.root+" đã thay đổi.");const id=BankV10.randomId("Q"),q=rvValidate1711(s.draft.question),d={rootId:r.root,question:q,published:Date.now()},cat={currentId:id,active:true,updated:Date.now()};return {row:r,s,id,d,cat}});
  await tc.F.runTransaction(tc.firestore,async tx=>{const refs=await Promise.all(docs.map(d=>rvReadExpect1711(tx,d.s)));docs.forEach((d,j)=>{tx.set(tc.doc(tm.C.qRevisions,d.id),BankV10.pack(d.d));tx.set(refs[j].catRef,d.cat);tx.delete(refs[j].draftRef)})});
  for(const d of docs){bankStore.installRevision(d.id,d.d);bankStore.catalog[d.s.root]=d.cat;delete bankStore.drafts[d.s.root];d.row.status="published";n++}
  qaMarkDirty171();rvNotice1711="Firebase xác nhận công bố "+n+"/"+eligible.length+" câu.";const el=document.getElementById("rv-notice1711");if(el)el.textContent=rvNotice1711;
 }
 rvNotice1711="Đã công bố "+n+" phiên bản mới, "+skipped+" bản nháp cần duyệt riêng. Lịch sử đề đã giao và điểm cũ không đổi.";notify(rvNotice1711);
 }catch(e){normNeedsSync171=true;rvNotice1711="Đã xác nhận "+n+" phiên bản công bố. "+e.message+" Hãy đối soát lại Firebase.";notify(rvNotice1711)}finally{rvBusy1711=false;bkSetBusy(false);if(view==="revision1711")render()}
}
function rvHistory1711(root){
 const s=rvSnapshot1711(root);if(!s){notify("Chỉ khôi phục câu đang sử dụng hoặc có bản nháp mới.");return}
 const ids=[...(bankStore.baseMap[root]?[root]:[]),...(bankStore.revLists[root]||[])].filter(id=>byId[id]).sort((a,b)=>(bankStore.revisions[b]?.published||0)-(bankStore.revisions[a]?.published||0));
 $("detail-body").innerHTML='<h2>Lịch sử phiên bản</h2><p class="muted">'+h(root)+'</p><p>Chọn phiên bản đã duyệt trước đây để tạo đề xuất khôi phục. Không đổi điểm, mã câu gốc hoặc đề đã giao.</p>'+ids.map(id=>{const q=byId[id],current=(bankStore.catalog[root]?.currentId||root)===id;return '<article class="rv1711-row"><p class="small muted">'+h(id)+' · '+(bankStore.revisions[id]?.published?h(fmtDate(bankStore.revisions[id].published)):"Bản gốc")+(current?' · Đang dùng':'')+'</p><strong>'+h(q.stem)+'</strong><p>Đáp án: '+h(QualityV171.safeKey(q))+'</p><button class="btn compact" data-rv1711="restore" data-root="'+h(root)+'" data-id="'+h(id)+'" '+(current?'disabled':'')+'>Đề xuất dùng lại phiên bản này</button></article>'}).join("");
 $("detail-dialog").showModal()
}
function rvRestore1711(root,id){const s=rvSnapshot1711(root),q=byId[id];if(!s||!q||bankStore.root(id)!==root)return;if(!confirm("Tạo đề xuất từ phiên bản cũ? Chỉ khôi phục các trường văn bản được hỗ trợ và giữ nguyên đáp án/ngữ liệu hiện tại. Nếu phiên bản khác đáp án hoặc ngữ liệu phải dùng chỉnh sửa thủ công."))return;
 if(!RevisionV1711.eq(q.key,s.q.key)||q.type!==s.q.type||q.lesson!==s.q.lesson||!RevisionV1711.eq(QualityV171.contextOf(q,qaEnvironment171().resolve),QualityV171.contextOf(s.q,qaEnvironment171().resolve))){notify("Phiên bản cũ khác đáp án/ngữ liệu/phạm vi; không tự động khôi phục. Mở trình chỉnh sửa để đối chiếu.");return}
 const changes={};for(const k of RevisionV1711.fields)if(q[k]!==undefined&&!RevisionV1711.eq(q[k],s.q[k]))changes[k]=q[k];
 if(rvRows1711.some(r=>r.root===root&&["ready","saved"].includes(r.status))&&!confirm("Thay đề xuất hiện tại của mã này trên màn hình? Bản nháp trên Firebase vẫn nguyên đến khi bấm Lưu."))return;
 rvRows1711=rvRows1711.filter(r=>r.root!==root);rvRows1711.unshift(rvCandidate1711(s,changes,"restore","Khôi phục nội dung văn bản từ phiên bản "+id));rvProposalPage1711=0;$("detail-dialog").close();render()
}
function rvStatus1711(r){return r.status==="ready"||r.status==="saved"?(!rvLive1711(r)?"conflict":r.status):r.status}
function rvDisplay1711(v){return Array.isArray(v)?v.map((x,i)=>String.fromCharCode(65+i)+". "+x).join("\n"):v===undefined?"(Chưa có)":String(v)}
function rvRowUI1711(r,i,busy){
 const status=rvStatus1711(r),s=r.snapshot,labels={ready:"Chờ duyệt",saved:"Đã lưu nháp",published:"Đã công bố",blocked:"Không thể áp dụng",conflict:"Phiên bản đã đổi",manual:"Cần sửa thủ công",unchanged:"Không cần sửa"},diff=Object.entries(r.changes||{}).map(([k,v])=>'<div class="rv1711-diff"><h4>'+h(rvFieldNames[k])+'</h4><div class="rv1711-pair"><div><b>Trước</b><pre>'+h(rvDisplay1711(s?.q[k]))+'</pre></div><div><b>Sau</b><pre>'+h(rvDisplay1711(v))+'</pre></div></div></div>').join("");
 const button=(action,label)=>'<button class="btn compact" data-rv1711="'+action+'" data-root="'+h(r.root)+'" '+busy+'>'+label+'</button>';
 return '<article class="rv1711-row"><div class="rv1711-rowtop"><span class="rv1711-tag '+status+'">'+h(labels[status]||status)+'</span><span class="small muted">'+h(r.root)+(s?' · Lớp '+h(s.grade)+' · '+h(ArchV14.title(s.q.lesson)):'')+'</span></div><h3>'+h(s?.q.stem||"Không thể đối chiếu câu này")+'</h3>'+(r.reason?'<p><b>Lí do:</b> '+h(r.reason)+'</p>':'')+(r.manual?'<p class="rv1711-alert"><b>Cần đối chiếu:</b> '+h(r.manual)+'</p>':'')+(r.error?'<p class="rv1711-alert">'+h(r.error)+'</p>':'')+(status==="conflict"?'<p class="rv1711-alert">Không lưu được đề xuất này. Hãy xuất lại gói từ phiên bản mới nhất.</p>':'')+
 (diff?'<details '+(status==="ready"&&r.origin!=="format"?'open':'')+'><summary>So sánh '+Object.keys(r.changes).length+' trường đã sửa</summary>'+diff+'<p class="small muted">Đáp án gốc: '+h(QualityV171.safeKey(s.q))+' · Giữ nguyên mã câu, thứ tự phương án và ngữ liệu.</p></details>':'')+
 (r.issues.length?'<details><summary>'+r.issues.length+' dấu hiệu cần kiểm tra</summary>'+qaIssuesHTML171(r.issues)+'</details>':'')+
 (status==="ready"?'<label class="rv1711-review"><input type="checkbox" data-rv-pick1711="'+i+'" '+(r.selected?'checked':'')+' '+busy+'> '+(r.origin==="format"?'Chọn lưu chỉnh sửa hình thức':'Tôi đã đối chiếu nội dung, đáp án và ngữ liệu; chọn lưu bản nháp')+'</label>':'')+
 (rvSnapshot1711(r.root)?'<div class="actions">'+button("edit","Mở trình sửa câu")+button("history","Lịch sử phiên bản")+'</div>':'')+'</article>'
}
function rvUpdateButtons1711(){
 const n=rvRows1711.filter(r=>r.status==="ready"&&r.selected&&(r.origin==="format"||r.reviewed)&&rvLive1711(r)).length,el=document.getElementById("rv-save1711");if(el){el.textContent="Lưu "+n+" bản nháp đã chọn";el.disabled=!n||rvBusy1711||normNeedsSync171}
}
function revisionUI1711(){
 if(!theoryLoaded)return '<div class="title-row"><h1>Chuẩn hóa &amp; chỉnh sửa</h1></div><section class="panel"><p>Đang chờ kết nối kho học liệu.</p><button class="btn" data-rv1711="load">Tải lại học liệu</button></section>';
 const {list,page,pages}=rvPageScope1711(),f=rvFilter1711,busy=rvBusy1711||bkBusy||normBusy||qaBusy171?'disabled':'',field=(key,label,values)=>'<label>'+label+'<select data-rv-filter1711="'+key+'" '+busy+'>'+opts(values.map(x=>[String(x[0]),x[1]]),f[key])+'</select></label>',
 lessons=[["all","Tất cả bài/chuyên đề"],["0","Đề tổng hợp"],...CurriculumV13.lessons.filter(l=>f.grade==="all"||String(l.grade)===f.grade).map(l=>[l.id,ArchV14.title(l.id)])],
 counts={ready:0,saved:0,published:0,blocked:0,conflict:0,manual:0,unchanged:0};
 rvRows1711.forEach(r=>counts[rvStatus1711(r)]++);const pp=Math.max(1,Math.ceil(rvRows1711.length/15));rvProposalPage1711=Math.max(0,Math.min(rvProposalPage1711,pp-1));
 const selected=rvRows1711.filter(r=>r.selected&&rvStatus1711(r)==="ready"&&(r.origin==="format"||r.reviewed)).length,btn=(act,label,disabled=false,primary=false)=>'<button class="btn '+(primary?'primary':'')+'" data-rv1711="'+act+'" '+(disabled||busy?'disabled':'')+'>'+label+'</button>';
 return '<div class="title-row"><div><h1>Chuẩn hóa &amp; chỉnh sửa câu hỏi</h1><p>Rà soát câu hiện có, không sinh câu mới. Chỉ giáo viên được sửa và công bố.</p></div><div class="actions">'+btn("reload","Đối soát Firebase")+ '<button class="btn" data-view="quality171">Kiểm định chất lượng</button></div></div>'+
 '<div class="rv1711-notice" role="status" id="rv-notice1711">'+h(rvNotice1711||"Chưa có thay đổi nào được ghi từ màn hình này.")+'</div>'+(normNeedsSync171?'<p class="rv1711-alert">Cần đối soát Firebase trước khi lưu hoặc công bố tiếp.</p>':'')+
 '<section class="panel rv1711-panel"><h2>1. Chọn phạm vi rà soát</h2><div class="rv1711-filters">'+field("grade","Khối",[["all","Cả ba khối"],["10","Lớp 10"],["11","Lớp 11"],["12","Lớp 12"]])+field("lesson","Bài / chuyên đề",lessons)+field("type","Dạng câu",[["all","Tất cả"],["mc","Nhiều lựa chọn"],["tf","Đúng – sai"],["short","Trả lời ngắn"]])+field("state","Trạng thái",[["all","Câu đang dùng và nháp"],["active","Đang dùng (chưa có nháp)"],["draft","Có bản nháp"]])+field("audit","Chất lượng",[["all","Tất cả"],["flagged","Có dấu hiệu cần kiểm tra"]])+'<label>Tìm câu hoặc mã<input data-rv-filter1711="search" value="'+h(f.search)+'" placeholder="Nhập từ khóa rồi nhấn Enter" '+busy+'></label></div>'+
 (rvAuditRoots1711?'<p>Đang giới hạn theo '+rvAuditRoots1711.size+' mã từ kết quả kiểm định. '+btn("clear-audit","Bỏ giới hạn")+'</p>':'')+'<p><b>'+list.length+'</b> câu trong phạm vi. Câu ẩn và biến thể cũ không được đưa vào.</p><div class="actions">'+btn("format","Chuẩn hóa hình thức toàn bộ phạm vi",!list.length,true)+btn("export","Xuất gói rà soát ("+page.length+" câu)",!page.length)+'</div><p class="small muted">Chuẩn hóa khoảng trắng, Unicode, viết hoa đầu lời dẫn/nhận định theo mẫu an toàn; không tự sửa kiến thức hoặc đáp án. Gói chuyên môn tối đa 60 câu/trang, không xuất thông tin học sinh.</p><div class="actions">'+btn("prev-scope","← Trang trước",rvPage1711===0)+'<span class="muted">Trang '+(rvPage1711+1)+'/'+pages+'</span>'+btn("next-scope","Trang sau →",rvPage1711+1>=pages)+'</div><details><summary>Xem danh sách '+page.length+' câu trong trang xuất</summary><div class="rv1711-list">'+page.map(s=>'<div><span>'+h(s.root)+' · '+h(s.q.stem)+'</span><button class="btn compact" data-rv1711="history" data-root="'+h(s.root)+'" '+busy+'>Lịch sử</button></div>').join("")+'</div></details></section>'+
 '<section class="panel rv1711-panel"><h2>2. Rà soát chuyên môn với ChatGPT</h2><p>Gửi gói JSON đã xuất cùng tài liệu nguyên tắc của Bộ, yêu cầu cần đạt cập nhật và tài liệu bài học. Nhận lại gói chỉnh sửa đúng định dạng; không dùng API AI trong website.</p><div class="actions">'+btn("copy","Sao chép yêu cầu rà soát")+'<input id="rv-patch-file1711" type="file" accept=".json,application/json" '+busy+'>'+btn("import","Đọc gói chỉnh sửa",false,true)+'</div><details><summary>Xem yêu cầu và định dạng JSON</summary><pre>'+h(RevisionV1711.instructions)+'</pre></details></section>'+
 '<section class="panel rv1711-panel"><h2>3. Đối chiếu, lưu nháp và công bố</h2><div class="rv1711-stats">'+[["ready","Chờ duyệt"],["saved","Đã lưu nháp"],["published","Đã công bố"],["blocked","Bị chặn"],["conflict","Xung đột"],["manual","Sửa thủ công"],["unchanged","Không đổi"]].map(([k,l])=>'<div><strong>'+counts[k]+'</strong><span>'+l+'</span></div>').join("")+'</div><p class="small muted">Chỉnh sửa chuyên môn và khôi phục phiên bản cũ luôn cần xác nhận từng câu. Lưu nháp không thay đổi nội dung học sinh đang dùng. Công bố hàng loạt chỉ áp dụng với nháp của lượt này còn đúng phiên bản và không có cảnh báo trong lần quét lại.</p><div class="actions">'+btn("select-format","Chọn đề xuất hình thức hợp lệ",!counts.ready)+btn("none","Bỏ chọn",!selected)+'</div><div class="rv1711-sticky"><button class="btn primary" id="rv-save1711" data-rv1711="save" '+(!selected||busy||normNeedsSync171?'disabled':'')+'>Lưu '+selected+' bản nháp đã chọn</button>'+btn("publish","Duyệt và công bố nháp của lượt này",!counts.saved||normNeedsSync171)+'</div>'+
 (rvRows1711.length?rvRows1711.slice(rvProposalPage1711*15,rvProposalPage1711*15+15).map((r,j)=>rvRowUI1711(r,rvProposalPage1711*15+j,busy)).join(""):'<p class="muted">Chưa có đề xuất. Chọn chuẩn hóa hình thức hoặc nhập gói chỉnh sửa ở trên.</p>')+'<div class="actions">'+btn("prev-proposal","← Trước",rvProposalPage1711===0)+'<span>Trang '+(rvProposalPage1711+1)+'/'+pp+'</span>'+btn("next-proposal","Sau →",rvProposalPage1711+1>=pp)+'</div></section>'
}
document.addEventListener("change",e=>{
 const el=e.target;if(!teacherReady||rvBusy1711||bkBusy||normBusy||qaBusy171)return;
 const k=el.dataset?.rvFilter1711;if(k&&Object.hasOwn(rvFilter1711,k)){rvFilter1711[k]=el.value;if(k==="grade")rvFilter1711.lesson="all";rvPage1711=0;render();return}
 if(el.dataset?.rvPick1711!==undefined){const r=rvRows1711[Number(el.dataset.rvPick1711)];if(r&&rvStatus1711(r)==="ready"){r.selected=el.checked;r.reviewed=el.checked;rvUpdateButtons1711()}else el.checked=false}
});
document.addEventListener("click",async e=>{
 const b=e.target.closest("[data-rv1711]");if(!b||b.disabled||!teacherReady||rvBusy1711||bkBusy||normBusy||qaBusy171)return;const act=b.dataset.rv1711;
 if(act==="audit-scope"){if(!qaScanned171||qaDirty171){notify("Hãy quét lại ngân hàng trước.");return}rvAuditRoots1711=new Set(qaRowsFiltered171().filter(qaCurrent171).map(r=>r.root));rvFilter1711={grade:"all",lesson:"all",type:"all",state:"all",audit:"all",search:""};rvPage1711=0;view="revision1711";render();return}
 if(act==="load"){void loadTheory();return}if(!theoryLoaded)return;
 if(act==="format")rvMakeFormat1711();
 else if(act==="export")rvExport1711();
 else if(act==="import"){const file=$("rv-patch-file1711")?.files?.[0];if(!file)notify("Chọn tệp JSON chỉnh sửa trước.");else await rvImport1711(file)}
 else if(act==="copy"){try{await navigator.clipboard.writeText(RevisionV1711.instructions);notify("Đã sao chép yêu cầu rà soát.")}catch{notify("Mở mục Xem yêu cầu và sao chép văn bản trực tiếp.")}}
 else if(act==="history")rvHistory1711(b.dataset.root);
 else if(act==="restore")rvRestore1711(b.dataset.root,b.dataset.id);
 else if(act==="edit")openBankEditor(b.dataset.root);
 else if(act==="save")await rvSave1711();
 else if(act==="publish")await rvPublish1711();
 else if(act==="reload"){await normReloadBank171();rvNotice1711="Đã yêu cầu đối soát. Các đề xuất cũ phải còn khớp phiên bản mới được lưu.";render()}
 else{if(act==="clear-audit"){rvAuditRoots1711=null;rvPage1711=0}else if(act==="prev-scope")rvPage1711--;else if(act==="next-scope")rvPage1711++;else if(act==="prev-proposal")rvProposalPage1711--;else if(act==="next-proposal")rvProposalPage1711++;else if(act==="select-format")rvRows1711.forEach(r=>{if(r.origin==="format"&&rvStatus1711(r)==="ready")r.selected=true});else if(act==="none")rvRows1711.forEach(r=>{r.selected=false;r.reviewed=false});else return;render()}
});
