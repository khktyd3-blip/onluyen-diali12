"use strict";
let st182Grades=[10,11,12],st182Include=true;
const stu182Root=id=>bankStore.root(id);
function st182Groups(grades=[10,11,12],include=true){
 const qs=studyQuestions(),groups=grades.map(g=>ArchV14.regularQuestions(qs,g,stu182Root));
 if(include){const specialty=SpecialtyV18.publicEntries(theoryCloud,"graduation",qs,stu182Root).flatMap(e=>SpecialtyV18.pool(e.id,e.pub,qs,stu182Root));const linked=new Set(groups.flat().map(q=>stu182Root(q.id)));groups.push(StudioV182.distinct(specialty.filter(q=>!linked.has(stu182Root(q.id))&&(SpecialtyV18.is(ArchV14.primary(q.lesson))||grades.includes(ArchV14.questionGrade(q)))),stu182Root))}
 return groups;
}
function sp182StudentFullExamPool(){return StudioV182.distinct(st182Groups().flat(),stu182Root)}
function stu182Priority(q){const x=bankStore.latestRecord(state.records,q.id);return !x?0:x.record.correct?2:1}
function sp182StudentHubPanel(kind){
 if(kind!=="graduation")return "";
 const gs=st182Groups(st182Grades,st182Include),n=SpecialtyV18.counts(StudioV182.distinct(gs.flat(),stu182Root)),ready=n.mc>=18&&n.tf>=4&&n.short>=6;
 return '<section class="v182-panel"><h2>🧭 Luyện đề tổng hợp liên khối</h2><p>Chọn phạm vi kiến thức. Đề rút từ câu đang có, không tự sinh câu mới; ưu tiên nội dung chưa luyện hoặc chưa đúng.</p><div class="v182-checks">'+[10,11,12].map(g=>'<label><input type="checkbox" data-st182-grade="'+g+'" '+(st182Grades.includes(g)?"checked":"")+'> Lớp '+g+'</label>').join("")+'<label><input type="checkbox" id="stu182-special" '+(st182Include?"checked":"")+'> Câu riêng chuyên đề tốt nghiệp</label></div><div class="v182-gap"><div class="v182-card"><strong>'+n.mc+'</strong> nhiều lựa chọn</div><div class="v182-card"><strong>'+n.tf+'</strong> đúng – sai</div><div class="v182-card"><strong>'+n.short+'</strong> trả lời ngắn</div></div>'+(!ready?'<p class="v182-warn">Kho chưa đủ 18/4/6 cho lựa chọn này. Em có thể luyện nhanh hoặc chọn thêm phạm vi.</p>':'')+'<div class="v182-controls"><button class="btn primary" data-stu182="mock" '+(!ready?"disabled":"")+'>Thi thử tham khảo · 45 phút</button><button class="btn outline" data-stu182="quick" '+(!n.total?"disabled":"")+'>Luyện nhanh '+Math.min(10,n.total)+' câu</button></div><p class="muted small">Đề tham khảo theo cấu trúc luyện tập 18/4/6 của website, không phải đề thi chính thức. Lịch sử lưu riêng ở mục ôn tốt nghiệp; câu đã làm vẫn được tính theo khối kiến thức.</p></section>';
}
function stu182Mock(mode){
 const gs=st182Groups(st182Grades,st182Include),required={mc:18,tf:4,short:6};let qs=[];
 if(mode==="exam"){for(const [type,count] of Object.entries(required)){const picked=StudioV182.balanced(gs.map(a=>a.filter(q=>q.type===type)),count,stu182Root,stu182Priority);if(picked.length!==count){toast("Chưa đủ "+StudioV182.types[type]+".");return}qs.push(...picked)}}else qs=StudioV182.balanced(gs,10,stu182Root,stu182Priority);
 start(qs,mode==="exam"?"Đề tổng hợp liên khối – thi thử tham khảo":"Luyện nhanh liên khối",mode,"","specialty-matrix:graduation:"+st182Grades.join("-")+":"+Number(st182Include)+":"+mode);
}
function stu182Evidence(qs){return StudioV182.evidence(qs,state.records,bankStore,grade,hasAny)}
function sp182GapPanel(kind){
 const es=SpecialtyV18.publicEntries(theoryCloud,kind,studyQuestions(),stu182Root).map(e=>({...e,ev:stu182Evidence(SpecialtyV18.pool(e.id,e.pub,studyQuestions(),stu182Root))})).filter(e=>e.ev.total);
 const weak=es.filter(e=>e.ev.status==="weak").sort((a,b)=>a.ev.accuracy-b.ev.accuracy).slice(0,3),small=es.filter(e=>["none","sample"].includes(e.ev.status)).sort((a,b)=>a.ev.attempted-b.ev.attempted).slice(0,3);
 if(!es.length)return "";
 return '<section class="v182-panel"><h2>🎯 Nội dung em nên củng cố</h2><p class="muted small">Gợi ý từ lần trả lời gần nhất; cần ít nhất 5 câu khác nhau đã làm và dưới 70% đúng ý. Chưa đủ dữ liệu không có nghĩa là yếu.</p>'+(!weak.length?'<p>Chưa phát hiện chuyên đề dưới ngưỡng gợi ý.</p>':'<div class="v182-gap">'+weak.map(e=>'<article class="v182-card"><strong>'+h(e.pub.meta.title)+'</strong><p>'+e.ev.accuracy+'% đúng ý · '+e.ev.attempted+' câu đã luyện</p><button class="btn primary" data-stu182="gap" data-id="'+e.id+'">Luyện lại câu sai</button></article>').join("")+'</div>')+(small.length?'<h3 style="margin-top:14px">Nội dung cần thêm dữ liệu</h3><div class="v182-gap">'+small.map(e=>'<article class="v182-card"><strong>'+h(e.pub.meta.title)+'</strong><p>'+e.ev.attempted+'/'+e.ev.total+' câu đã luyện</p><button class="btn outline" data-action="lesson" data-id="'+e.id+'">Ôn chuyên đề</button></article>').join("")+'</div>':"")+'</section>';
}
function stu182EssayKey(topic,e){return "diali-essay-v182:"+cloudSid+":"+topic+":"+e.id+":"+e.rev}
function stu182EssayDraft(topic,e){try{return JSON.parse(localStorage.getItem(stu182EssayKey(topic,e))||"{}")}catch{return {}}}
function sp182EssayPanel(l,r,note){
 if(l.kind!=="advanced"||!StudioV182.essays(r).length)return essayPanel16(note);
 const items=StudioV182.essays(r).filter(e=>e.active!==false);
 return items.length?'<section class="v182-panel"><h2>✍ Rèn tự luận HSG</h2><p class="muted">Viết bài, tự đối chiếu tiêu chí và xuất tệp gửi giáo viên. Bản nháp lưu trên thiết bị này; điểm do giáo viên chấm.</p>'+items.map((e,i)=>{const draft=stu182EssayDraft("b"+l.id,e);return '<article class="v182-card"><h3>Bài '+(i+1)+' · '+StudioV182.total(e)+' điểm</h3><p style="white-space:pre-wrap">'+h(e.prompt)+'</p><label>Bài làm<textarea maxlength="12000" data-stu182-essay="'+h(e.id)+'" data-topic="b'+l.id+'" data-rev="'+h(e.rev)+'">'+h(draft.answer||"")+'</textarea></label><p class="muted small" id="stu182-status-'+h(e.id)+'">'+(draft.answer?"Có bản nháp trên thiết bị":"Chưa có bản nháp")+'</p><div class="v182-controls"><button class="btn primary" data-stu182="essay-export" data-id="'+h(e.id)+'" data-topic="b'+l.id+'" data-rev="'+h(e.rev)+'">Xuất bài gửi giáo viên</button></div><details><summary>Tự đối chiếu sau khi làm bài</summary><pre>'+h(e.guide||"")+'</pre>'+e.criteria.map(c=>'<p>• '+h(c.label)+' ('+c.max+' điểm)</p>').join("")+'</details></article>'}).join("")+'</section>':'';
}
function stu182EssaySave(el){if(!studentCode||!cloudSid)return;const topic=el.dataset.topic,e=StudioV182.rubric(theoryCloud[topic],el.dataset.stu182Essay,el.dataset.rev);if(!e)return;const last=stu182EssayDraft(topic,e),answer=el.value;try{localStorage.setItem(stu182EssayKey(topic,e),JSON.stringify({answer,updated:Date.now(),...(last.answer===answer&&last.id?{id:last.id,submittedAt:last.submittedAt}:{})}));const p=document.getElementById("stu182-status-"+e.id);if(p)p.textContent="Đã lưu bản nháp trên thiết bị"}catch{toast("Không lưu được bản nháp. Hãy xuất tệp trước khi thoát.")}}
function stu182EssayExport(topic,id,rev){
 if(!studentCode||!cloudSid){toast("Cần đăng nhập mã học sinh.");return}
 const e=StudioV182.essays(theoryCloud[topic]).find(x=>x.id===id&&x.rev===rev&&x.active!==false);if(!e){toast("Bài đã thay đổi. Tải lại học liệu.");return}
 const el=[...document.querySelectorAll("[data-stu182-essay]")].find(x=>x.dataset.stu182Essay===id&&x.dataset.topic===topic),a=el?.value||"";if(!a.trim()){toast("Em hãy viết bài trước khi xuất.");return}
 const old=stu182EssayDraft(topic,e),same=old.answer===a&&old.id&&old.submittedAt,p={format:"diali-essay-v182",id:same?old.id:"E"+Date.now()+"-"+Math.random().toString(36).slice(2,12),code:studentCode,studentId:cloudSid,topic,essay:id,rev,answer:a,submittedAt:same?old.submittedAt:Date.now()};
 try{localStorage.setItem(stu182EssayKey(topic,e),JSON.stringify({answer:a,id:p.id,submittedAt:p.submittedAt,updated:Date.now()}))}catch{}
 const url=URL.createObjectURL(new Blob([JSON.stringify(p,null,2)],{type:"application/json"})),link=document.createElement("a");link.href=url;link.download="Bai_tu_luan_"+studentCode+"_"+id+".json";document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);toast("Đã xuất tệp bài làm. Em gửi tệp qua kênh lớp để giáo viên chấm.")
}
document.addEventListener("input",e=>{if(e.target.matches("[data-stu182-essay]"))stu182EssaySave(e.target)});
document.addEventListener("change",e=>{if(e.target.matches("[data-st182-grade]")){const g=Number(e.target.dataset.st182Grade);st182Grades=e.target.checked?[...new Set([...st182Grades,g])].sort():st182Grades.filter(x=>x!==g);render()}else if(e.target.id==="stu182-special"){st182Include=e.target.checked;render()}});
document.addEventListener("click",e=>{const b=e.target.closest("[data-stu182]");if(!b||!studentCode)return;const a=b.dataset.stu182;
 if(a==="mock"||a==="quick")stu182Mock(a==="mock"?"exam":"practice");
 else if(a==="gap"){const l=ArchV14.primary(Number(b.dataset.id));if(!sp18IsAvailable(l))return;const ev=stu182Evidence(sp18StudentPool(l));start(StudioV182.shuffled(ev.wrong).slice(0,10),"Củng cố · "+l.title,"practice","","lesson:"+l.id+":gap182")}
 else if(a==="essay-export")stu182EssayExport(b.dataset.topic,b.dataset.id,b.dataset.rev)
});

function sp182HistoryPanel(kind){
 const rows=(state.history||[]).filter(s=>s.track18===kind&&Array.isArray(s.queue)&&s.queue.length&&s.queue.every(id=>byId[id])).sort((a,b)=>b.ended-a.ended).slice(0,10);
 if(!rows.length)return "";
 return '<section class="v182-panel"><h2>📈 Lịch sử luyện '+(kind==="graduation"?"tốt nghiệp":"HSG")+'</h2><p class="small muted">10 lượt gần nhất, điểm tính lại theo câu và đáp án của phiên đã lưu.</p><div class="v182-scroll"><table><thead><tr><th>Đề luyện</th><th>Kết quả</th><th>Ngày làm</th></tr></thead><tbody>'+rows.map(s=>{const gs=s.queue.map(id=>grade(byId[id],s.answers?.[id])),units=gs.reduce((n,g)=>n+g.total,0),correct=gs.reduce((n,g)=>n+g.count,0),score=gs.reduce((n,g)=>n+g.points,0);return '<tr><td>'+h(s.title)+'</td><td>'+(s.mode==="exam"?score.toLocaleString("vi-VN",{maximumFractionDigits:2})+"/10":Math.round(100*correct/units)+"% đúng ý")+'</td><td>'+h(new Date(s.ended).toLocaleDateString("vi-VN"))+'</td></tr>'}).join("")+'</tbody></table></div></section>'
}
