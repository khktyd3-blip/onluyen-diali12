/* Teacher-only quality centre. Metadata goes into existing teacher-only C.meta,
   never into question, progress, session, roster or assignment documents. */
(function(g){
'use strict';
const CATALOG='yccd188-2026-12-21', FORMAT='diali-yccd-review-v188', RESPONSE='diali-yccd-decisions-v188';
const STATUS={pass:'Đã duyệt chuyên môn',revise:'Cần chỉnh sửa',duplicate:'Nghi trùng nội dung',scope:'Ngoài phạm vi',manual:'Cần đối chiếu thêm'};
const LEVELS=['Nhận biết','Thông hiểu','Vận dụng'];
const all=()=>g.RequirementsV188||[];
function criteria(grade,number){return all().filter(x=>x.grade===Number(grade)&&x.lessons.includes(Number(number)))}
function keyOf(s){return 'qc188_'+RevisionV1711.stamp([s.root,s.version,s.stamp,CATALOG])}
function matching(s,d){return !!d&&d.root===s.root&&d.version===s.version&&d.stamp===s.stamp&&d.catalog===CATALOG}
function reviewData(s,input){
 const status=String(input.status||''),ids=[...new Set(Array.isArray(input.ids)?input.ids:[])],note=String(input.note||'').trim(),level=String(input.level||'');
 if(!Object.hasOwn(STATUS,status)||!LEVELS.includes(level)||note.length>1200||ids.some(id=>!s.criteria.some(x=>x.id===id)))throw Error('Kết luận, mức độ hoặc mã YCCĐ không hợp lệ.');
 if(status==='pass'&&(!ids.length||s.issues.some(x=>x.level==='block')))throw Error('Chỉ duyệt khi đã gắn YCCĐ và không có lỗi cấu trúc nghiêm trọng.');
 if(status!=='pass'&&!note)throw Error('Ghi rõ lí do cần xử lí.');
 return {kind:'quality188-'+s.grade,catalog:CATALOG,root:s.root,version:s.version,stamp:s.stamp,grade:s.grade,lesson:s.lesson,ids,status,level,note,updated:Date.now()};
}
function coverage(reqs,rows,read){
 return reqs.map(r=>{const counts=[0,0,0];for(const s of rows){const x=read(s);if(s.state==='active'&&matching(s,x)&&x.status==='pass'&&Array.isArray(x.ids)&&x.ids.includes(r.id)){const i=LEVELS.indexOf(x.level);if(i>=0)counts[i]++}}return {...r,counts,total:counts.reduce((a,b)=>a+b,0)}})
}
g.QC188Core={CATALOG,FORMAT,RESPONSE,STATUS,LEVELS,criteria,keyOf,matching,reviewData,coverage};
})(window);

// The file is loaded before the teacher's main script; callbacks run only after login.
var qc188={grade:'12',lesson:'all',type:'all',state:'active',status:'all',search:'',page:0,docs:{},loaded:'',busy:false,notice:'',epoch:0,proposals:{},details:null,scanned:null};
function qc188Reset(){qc188.epoch++;Object.assign(qc188,{docs:{},loaded:'',busy:false,notice:'',proposals:{},details:null,scanned:null,page:0})}
function qc188Stamp(q){return RevisionV1711.stamp(q._stored||q)}
function qc188Scope(s){
 const l=ArchV14.primary(s.q.lesson),grade=Number(l?.grade||ArchV14.questionGrade(s.q)||0),number=l?.kind==='lesson'?Number(l.number):NaN;
 const root=s.root,version=s.version,stamp=qc188Stamp(s.q);
 return {...s,root,version,stamp,grade,lesson:l?.id??s.q.lesson??0,number,criteria:QC188Core.criteria(grade,number),issues:s.issues||[]};
}
function qc188Entries(){
 // qaEntries171 omits generated old variants by design; expose them below separately.
 const entries=qaEntries171().filter(e=>Number(e.grade||0)===Number(qc188.grade));
 const cachedRows=qaScanned171&&!qaDirty171?new Map(qaRows171.map(v=>[v.key+'|'+v.version+'|'+v.stamp,v])):new Map();
 const out=entries.map(e=>{const cached=cachedRows.get(e.key+'|'+e.version+'|'+e.stamp);return qc188Scope({...e,issues:cached?.issues||qaScan171(e.q)})});
 if(qc188.state==='legacy')for(const x of bkEntries().filter(x=>x.source==='Biến thể cũ'&&x.published)){const e=qaEntry171(x.id,x.published,'legacy',x.source,x.published.id||x.id);out.push(qc188Scope({...e,issues:qaScan171(e.q)}))}
 return out.filter(s=>s.grade===Number(qc188.grade));
}
function qc188Current(s){const a=bkEntry(s.root),q=s.state==='draft'?a.draft?.question:a.published;return !!q&&(s.state==='draft'?'draft:'+a.draft.updated:q.id||s.root)===s.version&&qc188Stamp(q)===s.stamp}
function qc188Read(s){const d=qc188.docs[QC188Core.keyOf(s)];return QC188Core.matching(s,d)?d:null}
function qc188Picked(rows){let t=BankV10.normal(qc188.search);return rows.filter(s=>(qc188.lesson==='all'||String(s.lesson)===qc188.lesson)&&(qc188.type==='all'||s.q.type===qc188.type)&&(qc188.state==='all'||qc188.state===s.state)&&(!t||BankV10.normal(s.root+' '+s.q.stem).includes(t))).sort((a,b)=>a.lesson-b.lesson||a.root.localeCompare(b.root,undefined,{numeric:true})||a.state.localeCompare(b.state))}
function qc188Filtered(rows){return rows.filter(s=>{const r=qc188Read(s);return qc188.status==='all'||qc188.status==='none'&&!r||qc188.status==='flagged'&&s.issues.length||qc188.status==='proposal'&&!!qc188.proposals[QC188Core.keyOf(s)]||r?.status===qc188.status})}
function qc188LoadGuard(){if(!teacherReady||!theoryLoaded)throw Error('Chưa tải đủ ngân hàng và học liệu.');if(qc188.loaded!==qc188.grade)throw Error('Hãy tải hồ sơ kiểm định của khối trước.')}
async function qc188Load(){
 if(!teacherReady||!theoryLoaded||qc188.busy)return;const token=++qc188.epoch,gr=qc188.grade;qc188.busy=true;qc188.notice='Đang đọc hồ sơ đã lưu…';render();
 try{const snap=await tc.F.getDocsFromServer(tc.query(tm.C.meta,tc.F.where('kind','==','quality188-'+gr))),docs={};snap.forEach(d=>{const x=d.data();if(x.catalog===QC188Core.CATALOG)docs[d.id]=x});if(token!==qc188.epoch||!teacherReady)return;qc188.docs=docs;qc188.loaded=gr;qc188.notice='Đã tải '+Object.keys(docs).length+' hồ sơ kiểm định. Chưa thay đổi câu hỏi.'}
 catch(e){if(token===qc188.epoch)qc188.notice='Chưa tải được hồ sơ: '+(tm.cloudMessage(e)||e.message)}
 finally{if(token===qc188.epoch){qc188.busy=false;if(view==='quality188')render()}}
}
function qc188UI(){
 if(!theoryLoaded)return '<div class="title-row"><h1>Kiểm định theo yêu cầu cần đạt</h1></div><div class="panel">Đang tải ngân hàng và học liệu… <button class="btn" data-view="bank">Về ngân hàng</button></div>';
 const entries=qc188Entries(),scope=qc188Picked(entries),rows=qc188Filtered(scope),pages=Math.max(1,Math.ceil(rows.length/20));qc188.page=Math.min(qc188.page,pages-1);
 const ls=CurriculumV13.lessons.filter(l=>String(l.grade)===qc188.grade),l=ArchV14.primary(qc188.lesson),reqs=qc188.lesson==='all'?RequirementsV188.filter(x=>String(x.grade)===qc188.grade):QC188Core.criteria(Number(qc188.grade),l?.kind==='lesson'?l.number:NaN),cov=QC188Core.coverage(reqs,scope,qc188Read);
 const counts={pass:0,other:0,none:0};scope.forEach(s=>{const d=qc188Read(s);counts[d?d.status==='pass'?'pass':'other':'none']++});
 const sel=(n,label,v)=>'<label>'+h(label)+'<select data-qc188-filter="'+n+'">'+opts(v,qc188[n])+'</select></label>';
 const dis=qc188.busy?' disabled':'',read=qc188.loaded===qc188.grade;
 return '<div class="title-row"><div><h1>Kiểm định theo yêu cầu cần đạt</h1><p>Đánh giá từng phiên bản câu hỏi. Không thay đổi kết quả học sinh.</p></div><button class="btn" data-view="bank">Ngân hàng</button></div>'+
  '<div class="panel qc188-panel"><div class="qc188-tools"><button class="btn primary" data-qc188="load"'+dis+'>'+(read?'Đọc lại hồ sơ':'Tải hồ sơ kiểm định')+'</button><button class="btn" data-view="quality171">Quét lỗi & trùng lặp</button><button class="btn" data-view="revision1711">Chuẩn hóa / công bố phiên bản</button><button class="btn" data-qc188="backup">Sao lưu dữ liệu hiện đang tải</button></div><p class="muted small">'+h(qc188.notice||'Chọn khối, tải hồ sơ rồi đối chiếu từng bài. Kiểm định tự động không phải chứng nhận đạt chuẩn.')+'</p>'+
  '<div class="qc188-filters">'+sel('grade','Khối',[['10','Lớp 10'],['11','Lớp 11'],['12','Lớp 12'],['0','Chưa phân khối']])+sel('lesson','Bài / chuyên đề',[['all','Tất cả'],...ls.map(x=>[String(x.id),ArchV14.label(x.id)+' · '+x.title])])+sel('type','Dạng',[['all','Tất cả'],...Object.entries(BankV10.TYPE)])+sel('state','Kho',[['active','Đang sử dụng'],['draft','Bản nháp'],['hidden','Đã ẩn'],['all','Tất cả (trừ biến thể cũ)'],['legacy','Biến thể cũ']])+sel('status','Kết luận',[['all','Tất cả'],['none','Chưa duyệt'],['flagged','Có dấu hiệu lỗi'],['proposal','Có đề xuất nhập'],...Object.entries(QC188Core.STATUS)])+'<label>Tìm câu<input id="qc188-search" value="'+h(qc188.search)+'" placeholder="Mã hoặc từ khóa"></label></div>'+
  '<div class="stats-grid">'+metric('Câu trong phạm vi',scope.length,'Theo bộ lọc bài/dạng/kho')+metric('Đã duyệt chuyên môn',read?counts.pass:'—','Đúng phiên bản đã đối chiếu')+metric('Cần xử lí',read?counts.other:'—','Có kết luận chưa đạt')+metric('Chưa có kết luận',read?counts.none:'—','Không mặc định đạt')+'</div>'+
  '<div class="qc188-tools"><button class="btn" data-qc188="export"'+dis+'>Xuất gói đối chiếu (tối đa 60 câu)</button><label class="btn qc188-file">Nhập đề xuất JSON<input type="file" id="qc188-import" accept=".json,application/json"'+dis+'></label><button class="btn" data-qc188="excel"'+dis+'>Xuất bảng kiểm định Excel</button></div></div>'+
  '<details class="panel" '+(qc188.lesson!=='all'?'open':'')+'><summary><strong>Ma trận yêu cầu cần đạt · '+cov.length+' yêu cầu</strong></summary><p class="muted small">Nguồn: hai tệp YCCĐ do giáo viên cung cấp. Ghép theo nội dung bài; yêu cầu thực hành có thể cần đánh giá ngoài trắc nghiệm. Chỉ đếm câu đang sử dụng đã được giáo viên duyệt chuyên môn và gắn đúng mã trong phạm vi chọn; một câu có thể gắn nhiều yêu cầu.</p>'+
  (!cov.length?'<p>Chưa có YCCĐ nguồn cho mục này. Không suy đoán và không cho duyệt đạt tự động.</p>':'<div class="table-wrap"><table class="qc188-table"><thead><tr><th>Mã / YCCĐ</th><th>Nhận biết</th><th>Thông hiểu</th><th>Vận dụng</th><th>Tổng</th></tr></thead><tbody>'+cov.map(c=>'<tr><td><small>'+h(c.id)+'</small><br>'+h(c.text)+'</td>'+[...c.counts,c.total].map(n=>'<td>'+(read?n:'—')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>')+'</details>'+
  '<section class="panel"><div class="panel-head"><h2>Danh sách đối chiếu</h2><span>'+rows.length+' kết quả</span></div>'+
  '<div class="qc188-pages"><button class="btn compact" data-qc188="prev"'+(qc188.page===0?' disabled':'')+'>← Trước</button> Trang '+(qc188.page+1)+' / '+pages+' <button class="btn compact" data-qc188="next"'+(qc188.page>=pages-1?' disabled':'')+'>Sau →</button></div>'+
  (rows.length?rows.slice(qc188.page*20,qc188.page*20+20).map(s=>{const d=qc188Read(s),st=d?QC188Core.STATUS[d.status]:read?'Chưa duyệt':'Chưa tải hồ sơ';return '<article class="qc188-item"><div><div class="qc188-tags"><span>'+h(s.root)+'</span><span>'+h(BankV10.TYPE[s.q.type]||s.q.type)+'</span><span>'+h(s.q.difficulty||'Chưa phân mức')+'</span><span>'+h(s.state)+'</span></div><strong>'+h(s.q.stem)+'</strong><p class="small muted">'+h(st)+' · '+s.criteria.length+' YCCĐ liên quan · '+s.issues.length+' dấu hiệu tự động'+(qc188.proposals[QC188Core.keyOf(s)]?' · Có đề xuất':'')+'</p></div><button class="btn" data-qc188="detail" data-id="'+h(QC188Core.keyOf(s))+'"'+dis+'>Đối chiếu</button></article>'}).join(''):'<p class="muted">Không có câu hỏi trong phạm vi này.</p>')+'</section>';
}
function qc188Open(s){
 if(!s)return;qc188.details=s;
 const existing=qc188Read(s),proposal=qc188.proposals[QC188Core.keyOf(s)],d=proposal||existing||{status:'manual',ids:[],level:QC188Core.LEVELS.includes(s.q.difficulty)?s.q.difficulty:'Nhận biết',note:''};
 const optsText=s.q.options||s.q.statements||[],ctx=QualityV171.contextOf(s.q,qaEnvironment171().resolve);
 const block=ctx.map(b=>b.type==='text'?'<p>'+h(b.text)+'</p>':b.type==='table'?'<div class="table-wrap"><table><tbody>'+b.rows.map(r=>'<tr>'+r.map(c=>'<td>'+h(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':b.type==='image'&&/^(https:\/\/|data:image\/(?:png|jpeg|webp|gif);base64,)/i.test(b.src||'')?'<img style="max-width:100%;max-height:300px" alt="Ngữ liệu" src="'+h(b.src)+'">':'<p>Ngữ liệu khác – mở câu hỏi gốc để xem.</p>').join('');
 $('qc188-detail-body').innerHTML='<p class="muted small">'+h(s.root)+' · '+h(s.version)+' · '+h(ArchV14.title(s.q.lesson))+'</p><h3>'+h(s.q.stem)+'</h3>'+block+optsText.map((a,i)=>'<p><b>'+('ABCD'[i]||i+1)+'. </b>'+h(a)+'</p>').join('')+'<p><strong>Đáp án: '+h(bkDisplay(s.q))+'</strong></p><p>'+h(s.q.guide||'')+'</p>'+qaIssuesHTML171(s.issues)+
 '<hr><h3>Đối chiếu chuyên môn</h3><p class="small muted">'+(proposal?'Đề xuất nhập chưa được lưu. Giáo viên cần kiểm tra.':'Kết luận được lưu riêng cho phiên bản này.')+'</p><div class="qc188-criteria">'+(s.criteria.length?s.criteria.map(r=>'<label><input type="checkbox" value="'+h(r.id)+'" data-qc188-req '+(d.ids.includes(r.id)?'checked':'')+'> <span><b>'+h(r.id)+'</b> '+h(r.text)+'<small>'+h(r.source)+'</small></span></label>').join(''):'<p>Chưa có YCCĐ nguồn phù hợp; cần bổ sung tài liệu trước khi duyệt đạt.</p>')+'</div>'+
 '<div class="qc188-filters"><label>Kết luận<select id="qc188-decision">'+opts(Object.entries(QC188Core.STATUS),d.status)+'</select></label><label>Mức độ đã đối chiếu<select id="qc188-level">'+opts(QC188Core.LEVELS.map(x=>[x,x]),d.level)+'</select></label></div><label>Nhận xét / lí do<textarea id="qc188-note" rows="3" maxlength="1200">'+h(d.note)+'</textarea></label><label class="qc188-confirm"><input type="checkbox" id="qc188-confirm"> Tôi đã đối chiếu nội dung, lời dẫn, phương án, đáp án và ngữ liệu với tài liệu nguồn.</label>';
 $('qc188-dialog').showModal();
}
async function qc188Save(){
 const s=qc188.details;if(!s||qc188.busy)return;
 try{qc188LoadGuard();if(!qc188Current(s))throw Error('Phiên bản đã thay đổi. Mở câu mới để kiểm định.');if(!$('qc188-confirm').checked)throw Error('Cần xác nhận đã kiểm tra chuyên môn.');
 const d=QC188Core.reviewData(s,{ids:[...document.querySelectorAll('[data-qc188-req]:checked')].map(x=>x.value),status:$('qc188-decision').value,level:$('qc188-level').value,note:$('qc188-note').value});
 const key=QC188Core.keyOf(s),ref=tc.doc(tm.C.meta,key),previous=qc188Read(s),epoch=qc188.epoch;qc188.busy=true;$('qc188-save').disabled=true;
 await tc.F.runTransaction(tc.firestore,async tx=>{
   const cur=await tx.get(ref),cat=await tx.get(tc.doc(tm.C.qCatalog,s.root));
   if(s.state==='draft'){const dr=await tx.get(tc.doc(tm.C.qDrafts,s.root));if(!dr.exists()||'draft:'+dr.data().updated!==s.version)throw Error('Bản nháp đã đổi. Tải lại.')}
   else if((cat.exists()?cat.data().currentId:s.root)!==s.version)throw Error('Phiên bản công bố đã đổi. Tải lại.');
   if(cur.exists()&&(!QC188Core.matching(s,cur.data())||cur.data().updated!==previous?.updated)||!cur.exists()&&previous)throw Error('Hồ sơ đã thay đổi ở phiên khác. Tải lại hồ sơ.');
   tx.set(ref,d);
 });
 if(epoch!==qc188.epoch||!teacherReady)return;qc188.docs[key]=d;delete qc188.proposals[key];$('qc188-dialog').close();qc188.notice='Đã lưu kết luận riêng cho '+s.root+'. Không sửa ngân hàng hoặc dữ liệu HS.';render();
 }catch(e){notify(tm?.cloudMessage(e)||e.message)}finally{qc188.busy=false;const b=$('qc188-save');if(b)b.disabled=false}
}
function qc188Export(){
 const rows=qc188Filtered(qc188Picked(qc188Entries()));if(!rows.length)throw Error('Không có câu để xuất.');const offset=Math.floor(qc188.page*20/60)*60,items=rows.slice(offset,offset+60).map(s=>({root:s.root,version:s.version,stamp:s.stamp,grade:s.grade,lesson:s.lesson,source:s.source,criteria:s.criteria,question:{type:s.q.type,stem:s.q.stem,options:s.q.options,statements:s.q.statements,key:s.q.key,answer:s.q.answer,unit:s.q.unit,guide:s.q.guide,difficulty:s.q.difficulty,context:QualityV171.contextOf(s.q,qaEnvironment171().resolve).map(b=>b.type==='image'?{type:'image',note:'Ảnh cần đối chiếu riêng; không nhúng ảnh trong gói'}:b)},issues:s.issues,prior:qc188Read(s)}));
 jsonFile('Goi_YCCD_V188_Lop_'+qc188.grade+'_trang_'+(Math.floor(offset/60)+1)+'.json',{format:QC188Core.FORMAT,catalog:QC188Core.CATALOG,instructions:'Đối chiếu yêu cầu cần đạt và hướng dẫn biên soạn Bộ mà GV cung cấp. Trả JSON format '+QC188Core.RESPONSE+'; catalog giữ nguyên; items [{root,version,stamp,ids:[mã YCCĐ],status:pass|revise|duplicate|scope|manual,level:Nhận biết|Thông hiểu|Vận dụng,note}]. Không đổi mã hay đáp án. Nếu thiếu ảnh/ngữ liệu hoặc chưa kiểm chứng, chọn manual. Sửa câu qua chức năng Chuẩn hóa V17.1.1, không sửa trong gói này.',items});
 notify('Đã xuất '+items.length+' câu; gói không chứa hồ sơ học sinh.');
}
async function qc188Import(f){
 if(!f)return;
 try{qc188LoadGuard();if(f.size>5e6)throw Error('Gói tối đa 5 MB.');const p=JSON.parse(await f.text());qc188LoadGuard();if(p.format!==QC188Core.RESPONSE||p.catalog!==QC188Core.CATALOG||!Array.isArray(p.items)||!p.items.length||p.items.length>60)throw Error('Sai định dạng gói đề xuất V18.8.');
 const rows=qc188Entries(),next={},seen=new Set();for(const x of p.items){const s=rows.find(s=>s.root===x.root&&s.version===x.version&&s.stamp===x.stamp);if(!s||!qc188Current(s))throw Error('Không tìm thấy phiên bản '+x.root+'; hãy xuất lại đúng khối và phiên bản.');const k=QC188Core.keyOf(s);if(seen.has(k))throw Error('Gói có mã trùng.');seen.add(k);next[k]=QC188Core.reviewData(s,x)}
 Object.assign(qc188.proposals,next);qc188.status='proposal';qc188.page=0;qc188.notice='Đã đọc '+p.items.length+' đề xuất. Chưa lưu Firebase; chọn từng câu và xác nhận.';render();
 }catch(e){notify(e.message)}
}
function qc188Excel(){
 qc188LoadGuard();const scope=qc188Picked(qc188Entries()),rows=qc188Filtered(scope),l=ArchV14.primary(qc188.lesson),reqs=qc188.lesson==='all'?RequirementsV188.filter(x=>String(x.grade)===qc188.grade):QC188Core.criteria(Number(qc188.grade),l?.kind==='lesson'?l.number:NaN),cov=QC188Core.coverage(reqs,scope,qc188Read);
 ExcelIO.download('Kiem_dinh_YCCD_V188_Lop_'+qc188.grade+'.xlsx',[{name:'Đối chiếu',rows:[['Mã gốc','Phiên bản','Bài','Dạng','Câu hỏi','Kết luận','YCCĐ','Mức độ','Nhận xét','Dấu hiệu'],...rows.map(s=>{const d=qc188Read(s);return [s.root,s.version,ArchV14.title(s.q.lesson),s.q.type,s.q.stem,d?QC188Core.STATUS[d.status]:'Chưa duyệt',(d?.ids||[]).join(', '),d?.level||'',d?.note||'',s.issues.map(i=>i.message).join('; ')]})]},{name:'Ma trận YCCĐ',rows:[['Mã','Yêu cầu','Nhận biết','Thông hiểu','Vận dụng','Tổng','Nguồn'],...cov.map(x=>[x.id,x.text,...x.counts,x.total,x.source])]}]);
}
function qc188Backup(){
 if(!teacherReady||!theoryLoaded)throw Error('Chưa tải đủ dữ liệu.');
 if(!confirm('Xuất bản sao dữ liệu quản trị đang tải (có thông tin học sinh). Giữ tệp riêng tư; đây không phải bản sao hoàn chỉnh toàn bộ Firebase. Tiếp tục?'))return;
 jsonFile('Sao_luu_quan_tri_va_ngan_hang_V188_'+new Date().toISOString().slice(0,10)+'.json',{format:'diali-backup-readonly-v188',exportedAt:Date.now(),data:db,bank:{catalog:bankStore.catalog,revisions:bankStore.revisions,drafts:bankStore.drafts},theory:theoryPublished,theoryDrafts,qualityGrade:qc188.loaded,quality:qc188.docs});
}
document.addEventListener('change',e=>{
 const a=e.target,k=a.dataset.qc188Filter;if(k&&Object.hasOwn(qc188,k)&&view==='quality188'){
  if(qc188.busy)return;qc188[k]=a.value;qc188.page=0;if(k==='grade'){qc188Reset();qc188.lesson='all';qc188.status='all'}render();
 }else if(a.id==='qc188-search'){qc188.search=a.value;qc188.page=0;render()}else if(a.id==='qc188-import')void qc188Import(a.files[0])
});
document.addEventListener('click',e=>{const b=e.target.closest('[data-qc188]');if(!b||!teacherReady||b.disabled)return;const a=b.dataset.qc188;
 try{if(a==='load')void qc188Load();else if(a==='prev'||a==='next'){qc188.page=Math.max(0,qc188.page+(a==='prev'?-1:1));render()}else if(a==='detail')qc188Open(qc188Entries().find(s=>QC188Core.keyOf(s)===b.dataset.id));else if(a==='save')void qc188Save();else if(a==='edit'){const s=qc188.details;if(!s||!qc188Current(s))throw Error('Phiên bản đã đổi.');if(!confirm('Mở bản sửa của câu này? Các kết luận chưa lưu trong hộp thoại sẽ không được ghi. Nội dung cũ vẫn giữ đến khi công bố phiên bản mới.'))return;$('qc188-dialog').close();view='bank';render();openBankEditor(s.root);}else if(a==='export')qc188Export();else if(a==='excel')qc188Excel();else if(a==='backup')qc188Backup()}catch(e){notify(e.message)}
});
