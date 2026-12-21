/* V18.0 – Mục học chuyên sâu liên khối của học sinh. */
"use strict";
let sp18StudentGroup="all",sp18StudentKind="";
const sp18StudentRoot=id=>bankStore.root(id);
function sp18IsCurrent(){return view==="graduation"||view==="hsg"||view==="lesson"&&SpecialtyV18.is(ArchV14.primary(lessonId))}
function sp18IsAvailable(l){
 if(!SpecialtyV18.is(l))return false;const r=theoryCloud["b"+l.id];
 return !!r&&!SpecialtyV18.config(r).archived&&SpecialtyV18.hasLearning(r,SpecialtyV18.pool(l.id,r,studyQuestions(),sp18StudentRoot));
}
function sp18StudentPool(l){return SpecialtyV18.pool(l.id,theoryCloud["b"+l.id],studyQuestions(),sp18StudentRoot)}
function sp18Hero(kind,title,description,body=""){
 const adv=kind==="advanced";
 return '<section class="v18-hero '+(adv?"advanced":"")+'"><span class="v18-eyebrow">'+(adv?"🏅 BỒI DƯỠNG CHUYÊN SÂU":"🧭 ÔN LUYỆN LIÊN KHỐI")+'</span><h1>'+h(title)+'</h1><p>'+h(description)+'</p>'+body+'</section>';
}
function sp18StudentHub(kind){
 if(sp18StudentKind!==kind){sp18StudentKind=kind;sp18StudentGroup="all"}
 const adv=kind==="advanced", qs=studyQuestions(), entries=SpecialtyV18.publicEntries(theoryCloud,kind,qs,sp18StudentRoot).map(e=>({...e,l:ArchV14.primary(e.id),qs:SpecialtyV18.pool(e.id,e.pub,qs,sp18StudentRoot)})).filter(e=>!!e.l);
 const allQ=[...new Map(entries.flatMap(e=>e.qs.map(q=>[sp18StudentRoot(q.id),q]))).values()], st=stats(allQ),sets=ArchV14.publicSets(theoryCloud).filter(a=>a.category===(adv?"hsg":"tn")&&permittedPublicSet(a));
 const groups=[...new Set(entries.map(x=>x.l.group||"Khác"))];if(sp18StudentGroup!=="all"&&!groups.includes(sp18StudentGroup))sp18StudentGroup="all";
 const rows=entries.filter(x=>sp18StudentGroup==="all"||(x.l.group||"Khác")===sp18StudentGroup);
 const summary='<div class="v18-overview"><div><strong>'+entries.length+'</strong><span>Chuyên đề có nội dung</span></div><div><strong>'+st.attempted+'/'+st.total+'</strong><span>Câu đã luyện (không tính trùng)</span></div><div><strong>'+sets.length+'</strong><span>Đề luyện công bố</span></div></div>';
 const group=groups.length>1?'<div class="v18-toolbar"><label for="sp18-group-filter">Nhóm nội dung</label><select id="sp18-group-filter"><option value="all">Tất cả</option>'+groups.map(g=>'<option '+(g===sp18StudentGroup?"selected":"")+' value="'+h(g)+'">'+h(g)+'</option>').join("")+'</select></div>':"";
 return shell(sp18Hero(kind,sp18StudentKind==="advanced"?"Bồi dưỡng học sinh giỏi":"Ôn luyện tốt nghiệp",adv?"Luyện tư duy địa lí, câu hỏi chọn lọc và bài tập tự luận có hướng dẫn.":"Hệ thống kiến thức lớp 10, 11, 12 theo chuyên đề, rèn kĩ năng và luyện đề.",summary)+
 '<div class="v18-steps"><button class="btn primary" data-action="sp18-jump" data-id="sp18-topics">📚 Chuyên đề</button><button class="btn outline" data-action="sp18-jump" data-id="sp18-sets">📝 Đề luyện</button><button class="btn outline" data-action="nav" data-view="skills">🧮 Kĩ năng</button></div>'+
 sp182StudentHubPanel(kind)+sp182GapPanel(kind)+sp182HistoryPanel(kind)+
 '<section id="sp18-topics" class="section"><div class="v18-section-head"><h2>Học theo chuyên đề</h2><span class="muted small">'+rows.length+' chuyên đề</span></div>'+group+
 (rows.length?'<div class="v18-grid">'+rows.map(e=>sp18StudentCard(e)).join("")+'</div>':'<div class="v18-empty"><h3>Chuyên đề đang được bổ sung</h3><p>Chưa có học liệu chuyên đề được công bố. Em có thể ôn bài của cả ba khối hoặc rèn kĩ năng trong khi chờ.</p><div><button class="btn outline" data-action="nav" data-view="home">Chọn bài học →</button></div></div>')+'</section>'+
 '<section id="sp18-sets" class="section"><div class="v18-section-head"><h2>Đề luyện được giáo viên công bố</h2><span class="muted small">'+sets.length+' đề</span></div>'+
 (sets.length?'<div class="v18-sets">'+sets.map(a=>'<article class="v18-set"><div><span class="v18-chip '+(adv?"blue":"")+'">'+h(a.scope||"Liên khối")+'</span><h3>'+h(a.title)+'</h3><p class="muted small">'+a.queue.length+' câu · '+(a.mode==="exam"?"45 phút":"Luyện tập")+'</p></div><button class="btn primary" data-action="public-set" data-id="'+h(a.id)+'">Vào làm →</button></article>').join("")+'</div>':'<div class="v18-empty"><p>Chưa có đề luyện được công bố trong mục này.</p></div>')+'</section>'+
 '<section class="section panel stack"><h2>Luyện thêm theo từng khối</h2><p class="muted">Chọn khối tại trang chủ, rồi tự tạo đề từ các bài đã có. Đề tự tạo theo lớp không được coi là đề tốt nghiệp hoặc đề HSG chuyên biệt.</p><div><button class="btn outline" data-action="nav" data-view="home">Chọn khối và bài học</button> <button class="btn outline" data-action="nav" data-view="self">Tự tạo đề lớp '+gradeScope+'</button></div></section>',adv?"hsg":"graduation");
}
function sp18StudentCard(e){
 const {l,qs,pub}=e,c=SpecialtyV18.config(pub),st=stats(qs),n=SpecialtyV18.counts(qs),ready=ArchV14.hasNote(pub),essay=!!String(pub.essayText||"").trim()||StudioV182.essays(pub).some(x=>x.active!==false);
 const groups=[...new Set([...(pub.meta.links||[]).map(id=>ArchV14.primary(id)?.grade),...qs.filter(q=>!SpecialtyV18.is(ArchV14.primary(q.lesson))).map(q=>ArchV14.questionGrade(q))].filter(g=>[10,11,12].includes(g)))].sort((a,b)=>a-b);
 return '<article class="v18-tile '+(l.kind==="advanced"?"advanced":"")+'"><div class="v18-tile-head"><span class="v18-chip '+(l.kind==="advanced"?"blue":"")+'">'+h(l.group||"Chuyên đề")+'</span><span class="v18-chip gray">'+(groups.length?"Lớp "+groups.join(" · "):"Chuyên đề riêng")+'</span></div><h3>'+h(l.title)+'</h3>'+(c.description?'<p>'+h(c.description)+'</p>':"")+
 '<div class="v18-meta">'+(ready?'<span>📖 Có học liệu</span>':'<span>Chưa có lí thuyết</span>')+(essay?'<span>✍ Có tự luận</span>':"")+'<span>'+n.total+' câu</span></div>'+
 (n.total?'<div class="row"><span class="small muted">Đã luyện '+st.attempted+'/'+st.total+'</span><strong>'+percent(st.attempted,st.total)+'%</strong></div>'+meter(percent(st.attempted,st.total)):'<p class="small muted">Chưa có câu trắc nghiệm</p>')+
 '<button class="btn primary" data-action="lesson" data-id="'+l.id+'">'+(ready?"Ôn chuyên đề":"Vào luyện tập")+' →</button></article>';
}
function sp18StudentDetail(l){
 const r=theoryCloud["b"+l.id],c=SpecialtyV18.config(r),qs=sp18StudentPool(l),st=stats(qs),note=noteFor("b"+l.id),adv=l.kind==="advanced",back=adv?"hsg":"graduation",n=SpecialtyV18.counts(qs);
 const ready=!!note;
 const header='<div class="breadcrumb"><button class="return" data-action="nav" data-view="'+back+'">← '+(adv?"Bồi dưỡng HSG":"Ôn luyện tốt nghiệp")+'</button></div>'+
 sp18Hero(l.kind,l.title,c.description||"Ôn kiến thức và luyện tập theo chuyên đề.",'<div class="v18-overview"><div><strong>'+n.total+'</strong><span>Câu đang sử dụng</span></div><div><strong>'+st.attempted+'</strong><span>Đã luyện</span></div><div><strong>'+st.mastered+'</strong><span>Đúng hoàn toàn</span></div></div>')+
 '<div class="v18-steps"><button class="btn '+(lessonStage!=="practice"?"primary":"outline")+'" data-action="theory-back">📖 Ôn kiến thức</button><button class="btn '+(lessonStage==="practice"?"primary":"outline")+'" data-action="theory-done" '+(!n.total?"disabled":"")+'>📝 Luyện tập</button></div>';
 if(lessonStage==="practice"){
  const modes=[["quick","Luyện tổng hợp","Rút câu đa dạng từ kho chuyên đề."],["mc","Nhiều lựa chọn","Chọn một đáp án đúng."],["tf","Đúng – sai","Đánh giá từng nhận định."],["short","Trả lời ngắn","Tính toán và xem cách giải."]];
  return shell(header+'<section class="panel stack"><div class="row"><h3>Tiến độ chuyên đề</h3><strong>'+st.attempted+'/'+st.total+'</strong></div>'+meter(percent(st.attempted,st.total))+'<p class="muted small">Dùng chung lịch sử câu hỏi, kể cả câu đã làm ở lớp 10, 11 hoặc 12.</p></section><section class="section"><h2>Chọn cách luyện</h2><div class="mode-grid">'+modes.map(([m,t,d])=>{const count=m==="quick"?n.total:n[m],size=Math.min(count,lessonBatchSize(m));return '<div class="panel mode"><div><span class="count">'+count+'</span><h2>'+h(t)+'</h2><p>'+h(d)+'</p>'+((m==="quick"||m==="mc")&&count>10?'<label>Số câu mỗi lượt<select id="batch16-'+m+'">'+[10,20,30].filter(x=>x<=count).map(x=>'<option value="'+x+'">'+x+' câu</option>').join("")+'</select></label>':size?'<p class="muted small">'+size+' câu mỗi lượt</p>':"")+'</div><button class="btn '+(m==="quick"?"primary":"outline")+'" data-action="start-lesson" data-mode="'+m+'" '+(!size?"disabled":"")+'>Bắt đầu</button></div>'}).join("")+'</div></section>',back);
 }
 const links=(r.meta.links||[]).map(id=>ArchV14.primary(id)).filter(x=>x&&["lesson","special"].includes(x.kind)&&!x.practice);
 return shell(header+(ready?lessonTheoryPanel(note,"b"+l.id,n.total>0):'<section class="v18-empty"><h3>Chưa có lí thuyết riêng cho chuyên đề</h3><p>Em có thể đọc lại các bài liên quan hoặc chuyển sang luyện tập nếu đã có câu hỏi.</p>'+(n.total?'<button class="btn primary" data-action="theory-done">Vào luyện tập →</button>':"")+'</section>')+sp182EssayPanel(l,r,note)+
 (links.length?'<section class="section panel stack"><h2>Kiến thức nền liên quan</h2><p class="muted small">Mở bài theo lớp để củng cố kiến thức.</p><div class="v18-linked">'+links.map(x=>'<button class="btn outline" data-action="lesson" data-id="'+x.id+'">'+h(ArchV14.title(x.id))+'</button>').join("")+'</div></section>':"")+
 (!n.total?'<section class="section v18-empty"><p>Giáo viên đang bổ sung câu hỏi luyện tập cho chuyên đề này.</p></section>':""),back);
}
document.addEventListener("change",e=>{if(e.target.id==="sp18-group-filter"){sp18StudentGroup=e.target.value;render()}});
