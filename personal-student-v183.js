/* V18.3 — Student routes use the existing quiz engine and account-scoped local drafts. */
"use strict";
const p183StateLabels={empty:"Chưa luyện",insufficient:"Cần thêm dữ liệu",weak:"Cần củng cố",practice:"Đang củng cố",good:"Khá vững trên câu đã luyện"};
function p183StudyProfile(now=Date.now()){
 return PersonalV183.profile(PersonalV183.schedule(regularStudyQuestions(),state.records,state.history,bankStore,byId,grade,hasAny,now));
}
function p183Pct(n){return n===null||!Number.isFinite(n)?"—":vn(n,1)+"%"}
function p183Title(id){const l=ArchV14.primary(id);return l?ArchV14.label(id,true)+". "+l.title:"Bài "+id}
function p183Scope(kind,lesson=0){return "personal183:"+gradeScope+":"+kind+":"+Number(lesson)}
function p183Pending(kind,lesson=0){return pendingSessions().find(s=>s.scopeKey===p183Scope(kind,lesson))}
function p183Btn(kind,label,count,lesson=0,style="primary"){
 const pending=p183Pending(kind,lesson);
 return '<button class="btn '+style+'" data-p183-student="'+h(kind)+'" data-lesson="'+Number(lesson)+'" '+(!pending&&!count?"disabled":"")+'>'+(pending?"Tiếp tục bài đang làm":h(label))+'</button>';
}
function p183Daily(p,compact=false){
 const plan=PersonalV183.select(p,{kind:"daily",count:10}),due=p.overall.due,wrong=p.overall.wrong,studied=p.items.filter(x=>x.last&&PersonalV183.day(x.last)===p.today).length;
 const focus=p.topics.filter(x=>x.status==="weak").sort((a,b)=>a.accuracy-b.accuracy||b.attempted-a.attempted).slice(0,2);
 return '<section class="p183-daily '+(compact?"p183-compact":"")+'"><div class="p183-daily-title"><div><span class="p183-date">📅 '+h(PersonalV183.dayLabel(p.today))+' · Lớp '+gradeScope+'</span><h2>Lộ trình ôn tập hôm nay</h2><p>'+(plan.questions.length?"Kết hợp câu đến lịch ôn và kiến thức chưa luyện.":p.overall.available?"Em đã luyện hết câu đến lịch và câu chưa làm trong kho hiện tại.":"Kho câu hỏi đang được bổ sung.")+'</p></div><div class="p183-ring" style="--p:'+Math.min(100,studied*10)+'%" role="img" aria-label="'+studied+' câu khác nhau đã luyện hôm nay"><strong>'+studied+'</strong><small>câu hôm nay</small></div></div><div class="p183-daily-metrics"><div><strong>'+due+'</strong><span>Đến lịch ôn</span></div><div><strong>'+p.overall.unseen+'</strong><span>Chưa luyện</span></div><div><strong>'+p.overall.spaced+'</strong><span>Đúng sau giãn cách</span></div></div><div class="p183-actions">'+p183Btn("daily","Bắt đầu · "+plan.questions.length+" câu",plan.questions.length)+ (compact?'<button class="btn outline" data-action="nav" data-view="adaptive">Xem lịch ôn & tiến độ →</button>':p183Btn("due","Ôn câu đến lịch · "+Math.min(10,due)+" câu",due,0,"outline"))+'</div>'+(!compact?'<p class="p183-plan-info">'+(plan.questions.length?"Lượt gợi ý: "+plan.due+" câu đến lịch, "+plan.fresh+" câu chưa luyện.":"Chưa có lượt ôn tự động cần thực hiện.")+' '+(wrong?"Em cũng có thể chủ động sửa "+wrong+" câu chưa đúng.":"")+'</p><div class="p183-actions">'+p183Btn("wrong","Sửa câu chưa đúng",wrong,0,"outline")+'</div>':'')+(!compact&&focus.length?'<div class="p183-focus"><strong>Nên ôn nhanh lí thuyết trước:</strong>'+focus.map(t=>'<button class="btn outline" data-action="adaptive-start" data-lesson="'+t.id+'">'+h(p183Title(t.id))+'</button>').join("")+'</div>':'')+'</section>';
}
function p183Upcoming(p){
 const due=p.overall.due,days=Array.from({length:7},(_,i)=>({day:p.today+i+1,n:p.items.filter(x=>x.due===p.today+i+1).length})),max=Math.max(1,due,...days.map(x=>x.n));
 const cell=(n,lab,isToday)=>'<div class="p183-cal-cell '+(isToday?"today":"")+'"><strong>'+n+'</strong><div class="p183-cal-track"><span style="height:'+Math.round(n*100/max)+'%"></span></div><span>'+h(lab)+'</span></div>';
 return '<section class="v182-panel p183-panel"><div class="p183-heading"><h2>Lịch ôn 7 ngày tới</h2><span class="p183-chip">Tự điều chỉnh sau khi làm bài</span></div><div class="p183-calendar">'+cell(due,"Hôm nay",true)+days.map(x=>cell(x.n,PersonalV183.dayLabel(x.day).slice(0,5),false)).join("")+'</div><p class="muted small">Câu chưa đúng: ôn lại sau 1 ngày. Câu đúng: sau 3 ngày; nếu tiếp tục đúng khi đến lịch, giãn thành 7, 14 và 30 ngày. Câu đã cập nhật cần xem lại. Làm sớm không kéo dài lịch ôn.</p></section>';
}
function p183TopicCard(t){
 const title=p183Title(t.id),coverage=t.available?Math.round(t.attempted*100/t.available):0;
 return '<article class="p183-topic '+t.status+'"><div class="p183-topic-head"><span class="p183-status '+t.status+'">'+h(p183StateLabels[t.status])+'</span><span class="small muted">'+t.due+' đến lịch</span></div><h3>'+h(title)+'</h3><div class="p183-topic-stat"><div><strong>'+p183Pct(t.accuracy)+'</strong><span>Đúng ý</span></div><div><strong>'+t.attempted+'/'+t.available+'</strong><span>Câu đã luyện phiên bản hiện tại</span></div></div><div class="p183-progress" role="img" aria-label="Đã luyện '+coverage+'% câu của bài"><span style="width:'+coverage+'%"></span></div><p class="small muted">'+t.spaced+' câu đúng sau giãn cách'+(t.changed?" · "+t.changed+" câu đã cập nhật":"")+'</p><div class="p183-actions"><button class="btn outline" data-action="adaptive-start" data-lesson="'+t.id+'">Ôn lí thuyết</button>'+p183Btn("topic","Luyện gợi ý",t.due+t.unseen+t.wrong,t.id,"primary")+'</div></article>';
}
function p183WeeklyStudent(now=Date.now()){
 const weeks=PersonalV183.weekly(regularStudyQuestions(),state.history,bankStore,byId,grade,hasAny,now),cur=weeks[weeks.length-1],prev=weeks[weeks.length-2],c=PersonalV183.compareWeeks(prev,cur),mx=Math.max(1,...weeks.map(w=>w.questions));
 const delta=c.delta===null?"Chưa đủ 5 câu cùng phiên bản và cách làm":(c.delta>0?"+":"")+vn(c.delta,1)+" điểm % trên "+c.questions+" câu đối chiếu";
 return '<section class="v182-panel p183-panel"><div class="p183-heading"><h2>Tiến bộ 4 tuần của em</h2><span class="p183-chip">Lớp '+gradeScope+'</span></div><div class="p183-week-grid">'+weeks.map(w=>'<article class="p183-week"><strong>'+h(w.label)+'</strong><span class="small muted">'+(w.partial?"Tuần đang diễn ra":"Đã kết thúc")+'</span><div class="p183-progress"><span style="width:'+Math.round(w.questions*100/mx)+'%"></span></div><div><b>'+w.questions+'</b> câu khác nhau</div><div>'+w.days+' ngày · '+w.sessions+' lượt nộp</div><div><b>'+p183Pct(w.accuracy)+'</b> đúng ý đã trả lời</div></article>').join("")+'</div><div class="p183-compare"><div><strong>Đối chiếu tuần này với tuần trước</strong><p>'+h(delta)+'</p></div>'+(c.delta!==null?'<span class="p183-chip">'+p183Pct(c.before)+' → '+p183Pct(c.after)+'</span>':'')+'</div><p class="muted small">Chỉ tính câu đã trả lời trong lượt đã nộp. Không lấy chênh lệch hai tỉ lệ chung của đề khác nhau làm kết luận tiến bộ. Tuần hiện tại có thể chưa đủ 7 ngày.</p></section>';
}
function p183Page(){
 const p=p183StudyProfile(),weak=p.topics.filter(x=>x.status==="weak").length,ready=p.topics.filter(x=>x.attempted>=PersonalV183.MIN).length;
 const order={weak:0,insufficient:1,empty:2,practice:3,good:4};
 const topics=p.topics.slice().sort((a,b)=>order[a.status]-order[b.status]||b.due-a.due||a.id-b.id);
 const types=Object.entries(StudioV182.types).map(([key,title])=>({key,title,...PersonalV183.summarize(p.items.filter(x=>x.q.type===key))}));
 return shell('<div class="detail-heading"><h1>Lộ trình của em · Lớp '+gradeScope+'</h1><p class="muted">Ôn đúng nội dung, đúng thời điểm và theo dõi sự tiến bộ của mình.</p></div>'+p183Daily(p)+p183Upcoming(p)+'<section class="v182-panel p183-panel"><div class="p183-heading"><h2>Nắm vững kiến thức đến đâu?</h2><span class="p183-chip">'+weak+' bài cần củng cố · '+ready+' bài đủ dữ liệu</span></div><div class="p183-type-grid">'+types.map(t=>'<article class="p183-type"><span>'+h(t.title)+'</span><strong>'+p183Pct(t.accuracy)+'</strong><small>'+t.attempted+'/'+t.available+' câu · '+h(p183StateLabels[t.status])+'</small></article>').join("")+'</div><div class="p183-topics">'+topics.map(p183TopicCard).join("")+'</div><p class="small muted">Đúng ý ở lần trả lời gần nhất trên phiên bản câu hiện tại; tối thiểu 5 câu khác nhau để gợi ý: dưới 70% cần củng cố, 70–dưới 85% đang củng cố, từ 85% khá vững trên câu đã luyện. Không phải đánh giá toàn bộ năng lực hoặc xếp loại học lực. Thanh tiến độ thể hiện độ bao phủ kho.</p></section>'+p183WeeklyStudent(),'adaptive');
}
function p183Start(kind,lesson){
 if(!studentCode||!["daily","due","wrong","topic"].includes(kind))return;
 if(kind!=="topic")lesson=0;
 if(kind==="topic"&&!ownRegularLesson(ArchV14.primary(lesson)))return;
 const pending=p183Pending(kind,lesson);
 if(pending){resumeSaved(pending.id);return}
 const p=p183StudyProfile(),plan=PersonalV183.select(p,{kind,lesson,count:10});
 if(!plan.questions.length){toast("Chưa có câu phù hợp với lịch ôn này.");return}
 const title=kind==="daily"?"Lộ trình hôm nay · Lớp "+gradeScope:kind==="due"?"Ôn theo lịch · Lớp "+gradeScope:kind==="wrong"?"Sửa câu chưa đúng · Lớp "+gradeScope:"Củng cố · "+p183Title(lesson);
 start(plan.questions,title,"practice","",p183Scope(kind,lesson));
}
document.addEventListener("click",e=>{const b=e.target.closest("[data-p183-student]");if(!b||b.disabled)return;p183Start(b.dataset.p183Student,Number(b.dataset.lesson)||0)});
