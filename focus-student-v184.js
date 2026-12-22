"use strict";
let f184LastStore=0;
function f184Current(){return typeof studentCode!=="undefined"&&studentCode&&typeof state!=="undefined"&&state.session&&!state.session.finished&&state.session.focus184?.v===1?state.session.focus184:null}
function f184Visible(){return document.visibilityState!=="hidden"}
function f184RecoverProfile(st,now=Date.now()){
 for(const s of [st.session,...(st.pausedSessions||[])]){
  if(s&&!s.finished&&s.focus184){const f=FocusV184.recover(s.focus184,s.mode,now);if(f)s.focus184=f;else delete s.focus184}
 }
 return st;
}
function f184Home(){
 const count=regularStudyQuestions().length,pending=pendingSessions().find(s=>s.scopeKey==="focus184:self:"+gradeScope);
 return '<section class="f184-home"><div class="f184-home-icon" aria-hidden="true">◎</div><div class="f184-home-content"><h2>Luyện tập tập trung</h2><p>Chọn thời lượng mục tiêu, luyện câu từ kho lớp '+gradeScope+' và hạn chế rời màn hình. Không khóa thiết bị.</p><div class="f184-home-controls"><label>Mục tiêu <select id="f184-self-minutes"><option value="10">10 phút</option><option value="15" selected>15 phút</option><option value="25">25 phút</option><option value="45">45 phút</option></select></label><button type="button" class="btn primary" data-f184-student="self" '+(!pending&&!count?"disabled":"")+'>'+(pending?"Tiếp tục lượt tập trung":"Bắt đầu tập trung")+' →</button></div></div></section>';
}
function f184PolicyText(p){
 if(!p)return "";
 return (p.mode==="strict"?"Thi thử tập trung nghiêm túc":"Luyện tập tập trung")+" · "+p.minutes+" phút";
}
function f184PolicyDetails(p){
 return "Trong lượt này website ghi nhận lần trang bị ẩn hoặc rời bài theo chế độ. Mục tiêu "+p.minutes+" phút; thiết bị vẫn có thể thoát. Không theo dõi ứng dụng khác. Giáo viên có thể xem bản tổng hợp khi em nộp bài."+(p.mode==="strict"?" Thời gian thi vẫn chạy khi rời bài.":"")+(p.limit?" Ngưỡng "+p.limit+" lần.":"")+(p.autoSubmit?" Khi đủ "+p.limit+" lần rời bài, hệ thống sẽ nộp khi em quay lại (hoặc khi hết giờ).":" Chỉ nhắc nhở; không tự nộp vì rời màn hình.");
}
function f184AssignmentBadge(a){
 const p=FocusV184.policy(a?.focus184,a?.mode);if(p&&a.mode==="exam")p.minutes=examMinutes194(a);
 return p?' <span class="f184-chip">'+h(f184PolicyText(p))+(p.autoSubmit?" · Tự nộp ở "+p.limit+" lần":"")+'</span>':"";
}
function f184Full(){
 if(view!=="quiz"||!f184Current())return;
 if(document.fullscreenElement)return;
 if(!document.documentElement?.requestFullscreen){toast("Thiết bị không hỗ trợ toàn màn hình; chế độ tập trung vẫn hoạt động.");return}
 try{const p=document.documentElement.requestFullscreen();if(p?.catch)p.catch(()=>toast("Không bật được toàn màn hình; chế độ tập trung vẫn hoạt động."))}catch{toast("Không bật được toàn màn hình; chế độ tập trung vẫn hoạt động.")}
}
function f184ExitFull(){if(document.fullscreenElement&&document.exitFullscreen)try{const p=document.exitFullscreen();if(p?.catch)p.catch(()=>{})}catch{}}
function f184StartAssigned(a){
 const p=FocusV184.policy(a.focus184,a.mode);
 const launch=()=>{start(a.queue.map(id=>byId[id]),a.title,a.mode,a.id,"",p?{policy:p,source:"teacher"}:null,null,{durationMinutes:examMinutes194(a)});if(p&&a.mode!=="exam"&&view==="quiz"&&f184Current())f184Full()};
 // The main exam start handler supplies one confirmation, also for strict focus.
 if(a.mode==="exam")launch();else if(p)ask(f184PolicyText(p),f184PolicyDetails(p),"Bắt đầu",launch);else launch();
}
function f184StartSelf(){
 if(!studentCode)return;
 const old=pendingSessions().find(s=>s.scopeKey==="focus184:self:"+gradeScope);
 if(old){resumeSaved(old.id);return}
 const profile=p183StudyProfile(),qs=PersonalV183.select(profile,{kind:"daily",count:10}).questions;
 // Extra voluntary practice can use existing bank if today's queue is empty.
 const chosen=qs.length?qs:AdaptiveV12.build(adaptiveProfile(),{count:10}).questions;
 if(!chosen.length){toast("Chưa có câu hỏi để luyện.");return}
 const p=FocusV184.policy({mode:"focus",minutes:Number(document.getElementById("f184-self-minutes")?.value)||15},"practice");
 ask("Bắt đầu luyện tập tập trung?",f184PolicyDetails(p),"Bắt đầu",()=>{start(chosen,"Luyện tập tập trung · Lớp "+gradeScope,"practice","","focus184:self:"+gradeScope,{policy:p,source:"self"});if(f184Current())f184Full()});
}
function f184EnableCurrent(){
 const s=state.session;if(!s||s.finished||view!=="quiz"||s.focus184)return;
 const p=FocusV184.policy({mode:"focus",minutes:s.mode==="exam"?examMinutes194(s):15},s.mode);
 ask("Bật chế độ tập trung?",f184PolicyDetails(p)+" Thống kê bắt đầu từ thời điểm bật.","Bật tập trung",()=>{
  if(state.session!==s||s.finished||view!=="quiz")return;
  s.focus184=FocusV184.create(p,s.mode,"self");if(f184Visible())FocusV184.enter(s.focus184);
  storageOnly();render();f184Full()
 })
}
function f184BeforeView(next){
 if(view==="quiz"&&next!=="quiz"){
  const f=f184Current();if(f&&FocusV184.pause(f))storageOnly();
  if(f||state.session?.focus184)f184ExitFull();
 }
}
function f184AfterView(){
 const f=f184Current();if(!f||view!=="quiz")return;
 if(!f184Visible())return;
 if(FocusV184.enter(f))storageOnly();
 // Strict auto submission only after the learner returns to a visible quiz.
 if(FocusV184.shouldSubmit(f)){
  if(dialog.open)dialog.close("cancel");
  finish(true,"focus");return;
 }
 f184Paint();
}
function f184Reset(){
 const f=f184Current();if(f&&view==="quiz"){FocusV184.pause(f);storageOnly()}
 f184ExitFull();
}
function f184Notice(f){
 if(!f?.notice)return "";
 if(f.unknown&&!f.leaves)return "Có một gián đoạn chưa xác định do tải lại hoặc đóng đột ngột. Em có thể tiếp tục; sự kiện này không tính vào giới hạn.";
 return "Em đã rời màn hình "+f.leaves+" lần. Hãy tiếp tục tập trung."+(f.policy.limit?" Ngưỡng đã chọn: "+f.policy.limit+" lần.":"")+(f.policy.limit&&f.leaves>=f.policy.limit&&!f.policy.autoSubmit?" Em đã tới ngưỡng nhắc nhở. Bài làm vẫn được giữ.":"");
}
function f184QuizPanel(s){
 if(s.finished)return "";
 const f=s.focus184;
 if(!f)return '<div class="f184-optional"><button type="button" class="btn outline" data-f184-student="enable">◎ Bật chế độ tập trung</button></div>';
 const t=FocusV184.snapshot(f);
 return '<section class="f184-quiz" aria-label="Luyện tập tập trung"><div class="f184-quiz-head"><div><strong>'+h(f184PolicyText(f.policy))+'</strong><span class="f184-subtle">'+(f.policy.autoSubmit?"Tự nộp khi quay lại sau "+f.policy.limit+" lần rời":"Chỉ nhắc nhở")+'</span></div><button class="btn outline" data-f184-student="fullscreen" id="f184-full-btn">⛶ Toàn màn hình</button></div><div class="f184-quiz-metrics"><div><span>Thời gian tập trung</span><strong id="f184-active">'+h(FocusV184.duration(t.visibleMs))+'</strong></div><div><span>Lần rời màn hình</span><strong id="f184-leaves">'+t.leaves+(f.policy.limit?" / "+f.policy.limit:"")+'</strong></div><div><span>Gián đoạn</span><strong id="f184-away">'+h(FocusV184.duration(t.awayMs))+'</strong></div></div><div class="f184-goal" role="progressbar" aria-label="Mục tiêu tập trung" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+Math.min(100,Math.round(t.visibleMs/(f.policy.minutes*60000)*100))+'" id="f184-goal"><span style="width:'+Math.min(100,t.visibleMs/(f.policy.minutes*60000)*100)+'%"></span></div><p class="f184-goal-label" id="f184-goal-label">Mục tiêu '+f.policy.minutes+' phút tập trung</p><div class="f184-warning" id="f184-warning" role="status" '+(!f.notice?"hidden":"")+'><span id="f184-warning-text">'+h(f184Notice(f))+'</span><button class="btn outline" data-f184-student="ack">Tiếp tục</button></div><p class="f184-subtle">Chỉ ghi nhận trạng thái hiển thị của trang; không theo dõi ứng dụng khác. Số liệu thời gian là ước tính.</p></section>';
}
function f184Paint(){
 const f=f184Current();if(!f||view!=="quiz")return;
 const t=FocusV184.snapshot(f),set=(id,v)=>{const e=document.getElementById(id);if(e)e.textContent=v};
 set("f184-active",FocusV184.duration(t.visibleMs));set("f184-leaves",t.leaves+(f.policy.limit?" / "+f.policy.limit:""));set("f184-away",FocusV184.duration(t.awayMs));
 const per=Math.min(100,Math.round(t.visibleMs/(f.policy.minutes*60000)*100)),goal=document.getElementById("f184-goal");if(goal){goal.setAttribute("aria-valuenow",String(per));if(goal.firstElementChild)goal.firstElementChild.style.width=per+"%"}
 set("f184-goal-label",per>=100?"Đã đạt mục tiêu "+f.policy.minutes+" phút tập trung!":"Mục tiêu "+f.policy.minutes+" phút tập trung");
 const warning=document.getElementById("f184-warning");if(warning)warning.hidden=!f.notice;set("f184-warning-text",f184Notice(f));
 const b=document.getElementById("f184-full-btn");if(b){b.textContent=document.fullscreenElement?"✓ Toàn màn hình":"⛶ Toàn màn hình";b.disabled=!!document.fullscreenElement}
}
function f184Result(s){
 const raw=s.focus184Report||state.history.find(x=>x.id===s.id)?.focus184;
 const x=FocusV184.report(raw,s.mode,s.started,s.ended);if(!x)return "";
 return '<section class="f184-result"><h2>◎ Kết quả tập trung</h2><p>'+(x.reason==="focus"?"Bài đã tự nộp khi đạt ngưỡng rời màn hình do giáo viên thiết lập.":x.visibleMs>=x.policy.minutes*60000?"Em đã đạt mục tiêu tập trung.":"Em đã hoàn thành một lượt luyện tập tập trung.")+'</p><div class="f184-quiz-metrics"><div><span>Trang hiển thị khi làm bài</span><strong>'+h(FocusV184.duration(x.visibleMs))+'</strong></div><div><span>Lần rời màn hình</span><strong>'+x.leaves+'</strong></div><div><span>Thời gian gián đoạn</span><strong>'+h(FocusV184.duration(x.awayMs))+'</strong></div></div>'+(x.pauses||x.unknown?'<p class="f184-subtle">Tạm nghỉ chủ động: '+x.pauses+' lần · Gián đoạn chưa xác định: '+x.unknown+' lần.</p>':"")+'<p class="f184-subtle">Đây là tín hiệu hỗ trợ tự học, không chứng minh mức độ chú ý hay hành vi gian lận.</p></section>';
}
document.addEventListener("visibilitychange",()=>{
 const f=f184Current();if(!f||view!=="quiz")return;
 if(!f184Visible()){if(FocusV184.leave(f))storageOnly()}
 else{
  const returned=FocusV184.enter(f);if(returned)storageOnly();
  f184AfterView();
  if(returned&&f.notice&&view==="quiz"){playGeoSound("tick");toast("Em đã quay lại. Hãy tiếp tục tập trung.")}
 }
});
window.addEventListener("pagehide",()=>{const f=f184Current();if(f&&view==="quiz"&&FocusV184.leave(f))storageOnly()});
window.addEventListener("pageshow",()=>{if(f184Visible())f184AfterView()});
document.addEventListener("fullscreenchange",f184Paint);
setInterval(()=>{
 const f=f184Current();if(!f||view!=="quiz")return;
 if(!f184Visible()){if(FocusV184.leave(f))storageOnly();return}
 const now=Date.now();if(f.phase==="away"||f.phase==="idle"||f.phase==="paused"){f184AfterView();return}
 if(now-f184LastStore>=15000){FocusV184.heartbeat(f,now);storageOnly();f184LastStore=now}
 f184Paint()
},1000);
document.addEventListener("click",e=>{const b=e.target.closest("[data-f184-student]");if(!b||b.disabled||!studentCode)return;
 switch(b.dataset.f184Student){
 case "self":f184StartSelf();break;
 case "enable":f184EnableCurrent();break;
 case "fullscreen":f184Full();break;
 case "ack":{const f=f184Current();if(f){f.notice=false;storageOnly();f184Paint();if(!document.fullscreenElement)f184Full()}break}
 }
});
