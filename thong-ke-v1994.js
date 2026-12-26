/* Local, read-only teacher reports. No data acquisition or persistence here. */
(function(){
"use strict";
if(!window.StatsV1993||typeof renderTable!=="function")return;
const types={mc:"Nhiều lựa chọn",tf:"Đúng – sai",short:"Trả lời ngắn"};
const pctOf=(a,b)=>b?Math.round(a/b*100):null;
const percent=p=>p===null||p===undefined?"—":p+"%";
const date=t=>t?fmtDate(t):"—";
const num=v=>Number(v.toFixed(2)).toLocaleString("vi-VN");
const esc=x=>h(String(x??""));
const sum=(a,k)=>a.reduce((v,x)=>v+(x[k]||0),0);
const blank=()=>({attempted:0,completed:0,full:0,correct:0,units:0,last:0});
function add(to,from){for(const k of ["attempted","completed","full","correct","units"])to[k]+=from[k];to.last=Math.max(to.last,from.last);return to}
function evaluate(records,q){
 const latest=bankStore.latestRecord(records,q.id),a=latest?.record,actual=latest?.question;
 if(!a||!actual||!validAnswer(actual,a.answer,true))return blank();
 const g=grade(actual,a.answer);
 return {attempted:1,completed:+validAnswer(actual,a.answer,false),full:+g.correct,correct:g.count,units:g.total,last:Number(a.last)||0};
}
function proficiency(r){
 if(!r.attempted)return "Chưa luyện";
 if(r.completed<5)return "Ít dữ liệu";
 const p=pctOf(r.correct,r.units);
 return p<50?"Cần hỗ trợ":p<80?"Cần củng cố":"Tốt trên phần đã luyện";
}
function learning(roster,pool,lessons,target){
 const groups=lessons.map(l=>({l,pool:poolLesson17(pool,l),...blank(),students:0}));
 const byQuestion=new Map();
 for(const group of groups)for(const q of group.pool)byQuestion.set(q.id,group);
 const totals=Object.fromEntries(Object.keys(types).map(t=>[t,blank()]));
 const rows=roster.map(s=>{
  const r=blank(),split=Object.fromEntries(Object.keys(types).map(t=>[t,blank()]));
  const seen=new Set(),records=db.results[s.code]?.records||{};
  for(const q of pool){
   const x=evaluate(records,q);add(r,x);const t=split[q.type];if(t)add(t,x);
   const group=byQuestion.get(q.id);if(group){add(group,x);if(x.attempted)seen.add(group)}
  }
  for(const g of seen)g.students++;
  for(const t of Object.keys(types))add(totals[t],split[t]);
  const pending=window.StatsV1993.pendingStudent(s.cloudId);
  return {s,...r,split,accuracy:pctOf(r.correct,r.units),status:proficiency(r),pending:pending.n>0,met:r.completed>=target&&target>0};
 });
 return {rows,groups,totals,target,total:pool.length};
}
function examination(s,g){
 if(s.mode!=="exam"||!sessionInGrade17(s,g)||!s.ended)return null;
 // Use the immutable question IDs saved with this attempt, not current replacements.
 const mixed=Number(s.examGrade193)===g&&examShape193(s.queue.map(id=>byId[id]),g);
 if(!mixed&&!examShape(s.queue))return null;
 let sc=0,answered=0;
 for(const id of s.queue){const q=byId[id],a=s.answers?.[id];if(validAnswer(q,a,false))answered++;const result=grade(q,a);sc+=mixed?examPoints193(q,result):result.points}
 const max=mixed?7:10;
 // Exact question versions, same mode, named exam/assignment and scale. Shuffling alone is not a new exam.
 const key=JSON.stringify([s.assignmentId||"",s.assignmentId?"":String(s.title||"").trim(),max,[...s.queue].sort()]);
 return {key,max,score:Math.round(sc*100)/100,answered,total:s.queue.length,ended:s.ended,title:s.title||"Đề thi thử"};
}
function exams(roster,g){
 const groups=new Map();
 const rows=roster.map(s=>{
  const attempts=Object.values(db.results[s.code]?.sessions||{}).map(x=>examination(x,g)).filter(Boolean).sort((a,b)=>a.ended-b.ended);
  for(const a of attempts){const last=groups.get(a.key);if(!last||last.ended<a.ended)groups.set(a.key,a)}
  return {s,attempts,pending:window.StatsV1993.pendingStudent(s.cloudId).s>0};
 });
 return {rows,groups:[...groups.values()].sort((a,b)=>b.ended-a.ended)};
}
function exactAssignment(a,roster){
 return roster.map(s=>{
  const sessions=Object.values(db.results[s.code]?.sessions||{}).filter(x=>x.assignmentId===a.id&&x.ended).sort((x,y)=>x.ended-y.ended);
  const matched=sessions.filter(x=>x.mode===a.mode&&Array.isArray(x.queue)&&x.queue.join("|")===a.queue.join("|"));
  const last=matched.at(-1),known=a.queue.every(id=>!!byId[id]);
  const stats=last&&known?sessionStats(last):null;
  const full=last&&known?a.queue.filter(id=>validAnswer(byId[id],last.answers?.[id],false)).length:null;
  const pending=window.StatsV1993.pendingStudent(s.cloudId).s>0;
  // For non-standard timed assignments, do not invent a /10 score.
  const g=last&&known&&ArchV14.questionGrade(byId[a.queue[0]]),exam=g&&examination(last,g);
  return {s,matched:matched.length,last,full,stats,exam,pending,old:sessions.length-matched.length};
 });
}
const ui={tab:"roster",scope:"lesson",lesson:"",group:"",target:"all",status:"all",assignment:"",exam:"",scale:"all",key:""};
const original=renderTable;
let mounted=null,exportData=null;
const btn=(id,label,selected=false)=>'<button type="button" class="btn compact '+(selected?"primary":"")+'" data-st94="'+esc(id)+'" '+(selected?'aria-pressed="true"':'')+'>'+esc(label)+'</button>';
const option=(v,label,selected)=>'<option value="'+esc(v)+'" '+(String(v)===String(selected)?"selected":"")+'>'+esc(label)+'</option>';
const select=(id,label,items,val)=>'<label class="st94-control"><span>'+esc(label)+'</span><select data-st94-select="'+id+'">'+items.map(([v,t])=>option(v,t,val)).join("")+'</select></label>';
const badge=(x,kind="")=>'<span class="st94-badge '+kind+'">'+esc(x)+'</span>';
const kpi=(label,value,detail)=>'<div class="st94-kpi"><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong><small>'+esc(detail)+'</small></div>';
const table=(headers,rows)=>'<div class="table-wrap st94-table"><table><thead><tr>'+headers.map(t=>'<th>'+esc(t)+'</th>').join("")+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(t=>'<td>'+t+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>'+(rows.length?"":'<div class="st94-empty">Không có học sinh phù hợp bộ lọc.</div>');
const student=s=>'<strong>'+esc(s.name)+'</strong><span class="st94-code">'+esc(s.code)+'</span>';
const detail=s=>'<button type="button" class="btn compact" data-action="detail" data-code="'+esc(s.code)+'">Chi tiết</button>';
const visible=s=>!query||normalize(s.name+" "+s.code+" "+s.cls).includes(normalize(query));
const statusColor=r=>r.pending?"warn":r.status==="Cần hỗ trợ"?"bad":r.status==="Cần củng cố"?"warn":r.status==="Tốt trên phần đã luyện"?"good":"";
const completedStatus=r=>r.pending?"Dữ liệu chưa đủ":r.met?"Đạt mục tiêu":r.attempted?"Đang luyện":"Chưa luyện";
const controls=(html)=>'<div class="st94-controls">'+html+'</div>';
const note=html=>'<p class="st94-note">'+html+'</p>';
const method=html=>'<details class="st94-method"><summary>Cách tính và phạm vi đánh giá</summary>'+note(html)+'</details>';
const kpis=html=>'<div class="st94-kpis">'+html+'</div>';
const identity=s=>[s.stt,s.cls,s.name,s.code];
function exportButton(){return btn("export","Xuất Excel theo lớp")}
function lessonReport(roster,g){
 const pool=gradePool17(g),lessons=gradeLessonList17(g).filter(l=>poolLesson17(pool,l).length);
 if(!lessons.length){return '<div class="st94-empty">Khối '+g+' chưa có ngân hàng câu hỏi theo bài để đánh giá.</div>'}
 if(!lessons.some(l=>String(l.id)===ui.lesson))ui.lesson=String(lessons[0].id);
 const groups=[...new Set(lessons.map(l=>l.group||"Khác"))];
 if(!groups.includes(ui.group))ui.group=groups[0];
 const ls=ui.scope==="lesson"?lessons.filter(l=>String(l.id)===ui.lesson):ui.scope==="topic"?lessons.filter(l=>(l.group||"Khác")===ui.group):lessons;
 const ids=new Set(ls.flatMap(l=>poolLesson17(pool,l).map(q=>q.id)));
 const qs=pool.filter(q=>ids.has(q.id));
 const choices=[["all","Tất cả "+qs.length+" câu"],...[5,10,15,20,30,40,50,60,100].filter(n=>n<qs.length).map(n=>[String(n),n+" câu"])];
 if(!choices.some(([x])=>x===ui.target))ui.target="all";
 const target=ui.target==="all"?qs.length:Number(ui.target),d=learning(roster,qs,ls,target);
 const known=d.rows.filter(r=>!r.pending),touched=known.filter(r=>r.attempted),met=known.filter(r=>r.met),weak=known.filter(r=>r.status==="Cần hỗ trợ"),not=known.filter(r=>!r.attempted);
 const totalAcc=pctOf(sum(known,"correct"),sum(known,"units"));
 const rows=d.rows.filter(r=>visible(r.s)&&(ui.status==="all"||ui.status==="met"&&!r.pending&&r.met||ui.status==="none"&&!r.pending&&!r.attempted||ui.status==="weak"&&!r.pending&&r.status==="Cần hỗ trợ"||ui.status==="progress"&&!r.pending&&r.attempted&&!r.met||ui.status==="unknown"&&r.pending));
 const scopeName=ui.scope==="lesson"?ArchV14.title(ls[0].id):ui.scope==="topic"?ui.group:"Toàn bộ bài đã có câu hỏi";
 const controlsHtml=select("scope","Phạm vi",[["lesson","Theo bài học"],["topic","Theo chủ đề"],["all","Toàn bộ chương trình"]],ui.scope)+(ui.scope==="lesson"?select("lesson","Bài học",lessons.map(l=>[String(l.id),ArchV14.title(l.id)]),ui.lesson):ui.scope==="topic"?select("group","Chủ đề",groups.map(x=>[x,x]),ui.group):"")+select("target","Mục tiêu hoàn thành",choices,ui.target)+select("status","Lọc học sinh",[["all","Tất cả"],["met","Đạt mục tiêu"],["progress","Đang luyện"],["none","Chưa luyện"],["weak","Cần hỗ trợ"],["unknown","Dữ liệu chưa đủ"]],ui.status);
 const typeCell=(r,t)=>{const x=r.split[t];return x.attempted?percent(pctOf(x.correct,x.units))+'<small>'+x.completed+' câu hoàn thành</small>':"—"};
 const classWeak=d.groups.filter(x=>x.students>=2&&x.completed>=5&&pctOf(x.correct,x.units)<80).sort((a,b)=>pctOf(a.correct,a.units)-pctOf(b.correct,b.units)).slice(0,8);
 const weakTables='<div class="st94-dual"><section><h3>Kết quả theo dạng câu hỏi</h3>'+table(["Dạng","Câu đã luyện (HS × câu)","Tỉ lệ đúng"],Object.keys(types).map(t=>[esc(types[t]),d.totals[t].attempted,percent(pctOf(d.totals[t].correct,d.totals[t].units))]))+'</section><section><h3>Bài cần ưu tiên củng cố</h3>'+(classWeak.length?table(["Bài","HS đã luyện","Tỉ lệ đúng"],classWeak.map(x=>[esc(ArchV14.title(x.l.id)),x.students+"/"+roster.length,percent(pctOf(x.correct,x.units))])):'<div class="st94-empty">Chưa xác định được bài cần củng cố.</div>')+'</section></div>';
 const incomplete=d.rows.length-known.length;
 if(!incomplete)exportData={name:"Theo_doi_bai_hoc",sheets:[{name:"Theo dõi học tập",rows:[["Lớp",classFilter,"Khối kiến thức",g,"Phạm vi",scopeName,"Mục tiêu",target,"Ngân hàng",d.total],["STT","Lớp","Họ tên","Mã HS","Câu đã luyện","Câu hoàn thành","Tổng câu","Đúng hoàn toàn","Tỉ lệ đúng (%)","Mục tiêu","Nhận định","MC (%)","Đ/S (%)","TLN (%)","Lần luyện gần nhất"],...d.rows.map(r=>[...identity(r.s),r.attempted,r.completed,d.total,r.full,r.accuracy??"",completedStatus(r),r.status,...Object.keys(types).map(t=>pctOf(r.split[t].correct,r.split[t].units)??""),date(r.last)])]},{name:"Theo bài",rows:[["Bài","HS đã luyện","Tổng HS","Tỉ lệ đúng (%)"],...d.groups.map(x=>[ArchV14.title(x.l.id),x.students,roster.length,pctOf(x.correct,x.units)??""])]},{name:"Theo dạng",rows:[["Dạng","Câu đã luyện (HS × câu)","Tỉ lệ đúng (%)"],...Object.keys(types).map(t=>[types[t],d.totals[t].attempted,pctOf(d.totals[t].correct,d.totals[t].units)??""])]}]};
 return controls(controlsHtml)+(incomplete?note(esc(incomplete+" học sinh còn kết quả chưa nhận diện; số liệu chỉ phản ánh phần đã nhận.")):"")+kpis(kpi("Đạt mục tiêu",met.length+"/"+roster.length,target+" câu hoàn thành")+kpi("Đã luyện",touched.length+"/"+roster.length,"Có câu trả lời")+kpi("Tỉ lệ đúng",percent(totalAcc),"Trên câu đã luyện · "+sum(known,"units")+" đáp án/nhận định")+kpi("Cần hỗ trợ",weak.length,"Dưới 50%, đã hoàn thành ≥ 5 câu")+kpi("Chưa luyện",not.length,"Trong phạm vi đang chọn"))+'<div class="st94-heading"><h3>Tiến độ từng học sinh</h3>'+(exportData?exportButton():"")+'</div>'+table(["STT","Học sinh","Hoàn thành","Đúng hoàn toàn","Tỉ lệ đúng","Nhiều lựa chọn","Đúng – sai","Trả lời ngắn","Tiến độ","Nhận định","Luyện gần nhất",""],rows.map(r=>[r.s.stt,student(r.s),'<strong>'+r.completed+'/'+d.total+'</strong>'+bar(pctOf(r.completed,d.total)||0)+'<small>'+r.attempted+' câu đã luyện</small>',r.full,percent(r.accuracy),...Object.keys(types).map(t=>typeCell(r,t)),badge(completedStatus(r),r.pending?"warn":r.met?"good":""),badge(r.pending?"Chưa đủ dữ liệu":r.status,statusColor(r)),date(r.last),detail(r.s)]))+weakTables+method("Mức độ hoàn thành tính theo câu đã trả lời đủ; tỉ lệ đúng tính trên các đáp án/nhận định của lần làm gần nhất, không tính các câu chưa luyện. Nhận định chỉ dựa trên phần đã làm: dưới 5 câu hoàn thành chưa đủ căn cứ; 50–79% cần củng cố; từ 80% là tốt trên phần đã luyện. Danh sách bài cần củng cố chỉ hiện bài có ít nhất 2 học sinh đã luyện, tổng từ 5 câu hoàn thành và tỉ lệ đúng dưới 80%. Mục tiêu chọn ở đây chỉ dùng để theo dõi, không tự giao bài.");
}
function assignmentReport(roster){
 const ck=classKeyFor(classFilter),arr=Object.values(db.assignments).filter(a=>Array.isArray(a.queue)&&a.queue.length&&((a.targets||[]).includes(ck)||(a.archivedTargets||[]).includes(ck)||roster.some(s=>Object.values(db.results[s.code]?.sessions||{}).some(x=>x.assignmentId===a.id)))).sort((a,b)=>(b.created||0)-(a.created||0));
 if(!arr.length)return '<div class="st94-empty">Chưa có nhiệm vụ đã giao hoặc lượt nộp được ghi nhận cho lớp này.</div>';
 if(!arr.some(a=>a.id===ui.assignment))ui.assignment=arr[0].id;
 const a=arr.find(x=>x.id===ui.assignment),targeted=!a.archived&&(a.targets||[]).includes(ck),archivedTarget=(a.archivedTargets||[]).includes(ck);
 const eligible=targeted||archivedTarget?roster:roster.filter(s=>Object.values(db.results[s.code]?.sessions||{}).some(x=>x.assignmentId===a.id));
 const rows=exactAssignment(a,eligible),submitted=rows.filter(r=>r.last),unknown=rows.filter(r=>r.pending&&!r.last),unfinished=rows.filter(r=>r.last&&r.full!==null&&r.full<a.queue.length);
 const status=r=>r.last?r.full===null?"Đã nộp · chưa đủ học liệu":r.full===a.queue.length?"Đã nộp đủ câu":"Đã nộp · còn câu bỏ trống":r.pending?"Chưa đủ dữ liệu":r.old?"Có lượt ở bản khác":targeted?"Chưa có lượt nộp":"Không có lượt nộp bản này";
 const score=r=>r.exam?num(r.exam.score)+"/"+r.exam.max:r.stats?percent(r.stats.accuracy):"—";
 const dataRows=rows.filter(r=>visible(r.s)&&(ui.status==="all"||ui.status==="submitted"&&r.last||ui.status==="none"&&!r.last&&!r.pending||ui.status==="unfinished"&&r.last&&r.full!==null&&r.full<a.queue.length||ui.status==="unknown"&&r.pending));
 if(!rows.some(r=>r.pending||r.last&&!r.stats))exportData={name:"Nhiem_vu_da_giao",sheets:[{name:"Kết quả nhiệm vụ",rows:[["Lớp",classFilter,"Nhiệm vụ",a.title,"Số câu",a.queue.length],["STT","Lớp","Họ tên","Mã HS","Lượt nộp đúng bản","Câu trả lời đủ","Tỉ lệ đúng (%)","Điểm","Thang điểm","Trạng thái","Nộp gần nhất"],...rows.map(r=>[...identity(r.s),r.matched,r.full??"",r.stats?.accuracy??"",r.exam?.score??"",r.exam?.max??"",status(r),date(r.last?.ended)])]}]};
 return controls(select("assignment","Nhiệm vụ",arr.map(a=>[a.id,a.title+(a.archived?" (đã thu hồi)":"")]),ui.assignment)+select("status","Lọc học sinh",[["all","Tất cả"],["submitted","Đã nộp"],["none","Chưa có lượt nộp"],["unfinished","Nộp còn câu trống"],["unknown","Chưa đủ dữ liệu"]],ui.status))+note(esc(a.queue.length+" câu · "+(targeted?"Đang giao cho lớp":a.archived?"Đã thu hồi":"Lịch sử lượt nộp")+" · "+(a.mode==="exam"?"Thi thử":"Luyện tập")))+kpis(kpi("Học sinh theo dõi",eligible.length,targeted?"Danh sách lớp":"Theo đối tượng giao / lịch sử")+kpi("Đã nộp",submitted.length+"/"+eligible.length,"Đúng bộ câu hỏi của đề")+kpi("Chưa có lượt nộp",rows.length-submitted.length-unknown.length,"Không gồm dữ liệu chưa rõ")+kpi("Nộp còn câu trống",unfinished.length,"Chưa trả lời đủ")+kpi("Chưa đủ dữ liệu",unknown.length,"Chưa xác nhận được"))+'<div class="st94-heading"><h3>Kết quả từng học sinh</h3>'+(exportData?exportButton():"")+'</div>'+table(["STT","Học sinh","Lượt nộp","Câu hoàn thành","Tỉ lệ đúng","Điểm / tỉ lệ","Trạng thái","Nộp gần nhất",""],dataRows.map(r=>[r.s.stt,student(r.s),r.matched,r.full===null?"—":r.full+"/"+a.queue.length,r.stats?percent(r.stats.accuracy):"—",score(r),badge(status(r),r.pending?"warn":r.last?"good":""),date(r.last?.ended),detail(r.s)]))+method("Chỉ đối chiếu lượt nộp có đúng mã đề, bộ câu hỏi và cách làm; lượt nộp ở bản đề khác vẫn được giữ trong lịch sử. Trang này không xác nhận học sinh đang làm trực tuyến; dùng Theo dõi lớp để xem hoạt động gần nhất.");
}
function examReport(roster,g){
 const d=exams(roster,g),groups=d.groups.filter(a=>ui.scale==="all"||String(a.max)===ui.scale);
 if(ui.exam&&!groups.some(a=>a.key===ui.exam))ui.exam="";
 const chosen=groups.find(a=>a.key===ui.exam);
 const items=d.rows.map(r=>{
  const a=r.attempts.filter(x=>(ui.scale==="all"||String(x.max)===ui.scale)&&(!chosen||x.key===chosen.key));
  const first=a[0],last=a.at(-1),best=chosen&&a.length?Math.max(...a.map(x=>x.score)):null;
  return {...r,first,last,best,count:a.length,delta:chosen&&a.length>=2?Math.round((last.score-first.score)*100)/100:null};
 });
 const submitted=items.filter(r=>r.last),repeat=items.filter(r=>r.delta!==null&&!r.pending),unknown=items.filter(r=>!r.last&&r.pending);
 const visibleRows=items.filter(r=>visible(r.s)&&(ui.status==="all"||ui.status==="submitted"&&r.last||ui.status==="none"&&!r.last&&!r.pending||ui.status==="repeat"&&r.delta!==null||ui.status==="weak"&&r.last&&r.last.score/r.last.max<.5||ui.status==="unknown"&&r.pending));
 const score=a=>a?num(a.score)+"/"+a.max:"—";
 const scales=[7,10].map(max=>{const a=submitted.filter(r=>r.last.max===max);return {max,n:a.length,avg:a.length?num(a.reduce((s,r)=>s+r.last.score,0)/a.length)+"/"+max:"—"}});
 if(!items.some(r=>r.pending))exportData={name:"Ket_qua_thi_luyen",sheets:[{name:"Kết quả thi luyện",rows:[["Lớp",classFilter,"Khối kiến thức",g,"Đề",chosen?.title||"Tất cả đề"],["STT","Lớp","Họ tên","Mã HS","Lượt nộp","Đề gần nhất","Điểm gần nhất","Thang điểm","Lần đầu (cùng đề)","Cao nhất (cùng đề)","Thay đổi","Ngày nộp"],...items.map(r=>[...identity(r.s),r.count,r.last?.title||"",r.last?.score??"",r.last?.max??"",chosen?r.first?.score??"":"",r.best??"",r.delta??"",date(r.last?.ended)])]}]};
 const labels=new Map();const options=groups.map(a=>{let t=a.title+" · /"+a.max;const n=(labels.get(t)||0)+1;labels.set(t,n);return [a.key,t+(n>1?" · bộ "+n:"")]});
 return controls(select("scale","Thang điểm",[["all","Tất cả"],["7","Phần trắc nghiệm /7"],["10","Trắc nghiệm /10"]],ui.scale)+select("exam","Đề thi", [["","Tất cả đề"],...options],ui.exam)+select("status","Lọc học sinh",[["all","Tất cả"],["submitted","Có lượt thi"],["none","Chưa có lượt thi"],["repeat","Làm lại cùng đề"],["weak","Dưới 50% thang điểm"],["unknown","Chưa đủ dữ liệu"]],ui.status))+kpis(kpi("Có lượt thi",submitted.length+"/"+roster.length,"Đề trong phạm vi đang xem")+kpi("Chưa có lượt thi",roster.length-submitted.length-unknown.length,"Không gồm dữ liệu chưa rõ")+scales.map(x=>kpi("Điểm TB /"+x.max,x.avg,x.n+" học sinh · lượt gần nhất")).join("")+(chosen?kpi("Tiến bộ cùng đề",repeat.filter(r=>r.delta>0).length+"/"+repeat.length,"Có ít nhất 2 lượt"):""))+'<div class="st94-heading"><h3>Kết quả thi luyện</h3>'+(exportData?exportButton():"")+'</div>'+table(["STT","Học sinh","Lượt thi","Đề gần nhất","Điểm gần nhất",...(chosen?["Lần đầu","Cao nhất","Thay đổi"]:[]),"Nộp gần nhất",""],visibleRows.map(r=>[r.s.stt,student(r.s),r.count,r.last?esc(r.last.title):r.pending?badge("Chưa đủ dữ liệu","warn"):"—",score(r.last),...(chosen?[score(r.first),r.best===null?"—":num(r.best)+"/"+chosen.max,r.delta===null?"—":badge((r.delta>0?"+":"")+num(r.delta),r.delta>0?"good":r.delta<0?"bad":"")]:[]),date(r.last?.ended),detail(r.s)]))+method("Chỉ tính lượt đã nộp có cấu trúc thi thử nhận diện được. Không quy đổi /7 sang /10 và không gộp điểm hai thang. Chọn một đề để so sánh các lần nộp cùng bộ mã câu hỏi; không so sánh điểm giữa các đề khác nhau. Điểm /7 chưa gồm phần tự luận trên giấy.");
}
function renderSub(){
 if(!mounted?.isConnected)return;
 const root=mounted,panel=root.closest(".panel");
 panel.classList.toggle("st94-report",ui.tab!=="roster");
 panel.classList.toggle("st94-roster",ui.tab==="roster");
 const report=document.getElementById("st94-report");if(!report)return;
 root.querySelectorAll("[data-st94^='tab:']").forEach(b=>{const on=b.dataset.st94==="tab:"+ui.tab;b.classList.toggle("primary",on);b.setAttribute("aria-pressed",String(on))});
 exportData=null;
 if(ui.tab==="roster"){
  report.innerHTML="";
  const rows=allFiltered(),trs=panel.querySelectorAll("#table-body tbody tr"),loaded=new Map();
  for(const st of rows)if(!loaded.has(st.cls))loaded.set(st.cls,window.StatsV1993.state(st.cls).classReady);
  trs.forEach((tr,i)=>{const st=rows[i],cell=tr.cells[tr.cells.length-2];if(st&&cell&&!loaded.get(st.cls))cell.textContent="Chưa tải";else if(cell?.textContent.trim()==="Chưa luyện")cell.textContent="Chưa ghi nhận"});
  return
 }
 if(!classFilter){report.innerHTML='<div class="st94-empty">Chọn lớp ở trên để xem báo cáo học tập.</div>';return}
 const state=window.StatsV1993.state(classFilter);
 if(!state.ready||!state.classReady){report.innerHTML='<div class="st94-empty">'+(state.loading?"Đang tải kết quả lớp…":"Chưa đủ dữ liệu. Vui lòng đợi tải hoặc cập nhật kết quả lớp.")+'</div>';return}
 const roster=numberedRoster().filter(s=>s.cls===classFilter&&includedGrade17(s));
 if(!roster.length){report.innerHTML='<div class="st94-empty">Lớp chưa có học sinh phù hợp.</div>';return}
 const grades=[...new Set(roster.map(contentGrade17))],g=grades[0];
 if(grades.length!==1&&ui.tab!=="assignment"){report.innerHTML='<div class="st94-empty">Chọn một khối kiến thức để thống kê.</div>';return}
 const key=classFilter+"|"+g;
 if(ui.key!==key){ui.key=key;Object.assign(ui,{lesson:"",group:"",assignment:"",exam:"",status:"all",target:"all"})}
 try{
  const body=ui.tab==="learning"?lessonReport(roster,g):ui.tab==="assignment"?assignmentReport(roster):examReport(roster,g);
  if(state.stale||state.pending.n||state.pending.s)exportData=null;
  report.innerHTML=(state.stale||state.pending.n||state.pending.s?'<div class="st94-alert">Dữ liệu có thể chưa đầy đủ. Báo cáo chỉ phản ánh phần đã nhận; xuất Excel tạm ngừng để tránh sai lệch.</div>':"")+body;
  if(!exportData)report.querySelector("[data-st94=export]")?.remove();
 }catch(err){console.error("Local report",err);exportData=null;report.innerHTML='<div class="st94-empty">Chưa thể tính báo cáo cho phạm vi này. Thử chọn phạm vi khác; dữ liệu gốc không bị thay đổi.</div>'}
}
function mount(){
 if(view!=="dashboard")return;
 const old=document.getElementById("table-body"),panel=old?.closest(".panel");if(!panel)return;
 // Keep class/search filters, roster actions, and the existing detailed-pupil modal.
 if(!mounted?.isConnected){
  mounted=document.createElement("div");mounted.id="st94";mounted.innerHTML='<div class="st94-tabs" role="group" aria-label="Chế độ xem">'+btn("tab:roster","Danh sách học sinh")+btn("tab:learning","Theo dõi học tập")+btn("tab:assignment","Nhiệm vụ đã giao")+btn("tab:exams","Kết quả thi luyện")+'</div><div id="st94-report"></div>';
  panel.querySelector(".bulk-toolbar").before(mounted);
  mounted.addEventListener("click",e=>{
   const b=e.target.closest("[data-st94]");if(!b)return;
   const a=b.dataset.st94;if(a.startsWith("tab:")){ui.tab=a.slice(4);ui.status="all";renderSub()}
   else if(a==="export"&&exportData){const state=window.StatsV1993.state(classFilter);if(!state.classReady||state.stale||state.pending.n||state.pending.s)return;ExcelIO.download(exportData.name+"_"+classFilter.replace(/[^a-z0-9_-]/gi,"_")+".xlsx",exportData.sheets)}
  });
  mounted.addEventListener("change",e=>{const k=e.target.dataset.st94Select;if(!k||!Object.hasOwn(ui,k))return;ui[k]=e.target.value;if(k!=="status")ui.status="all";if(k==="scope"||k==="lesson"||k==="group")ui.target="all";renderSub()});
  // Remove redundant version text, not necessary operational warnings.
  const heading=panel.querySelector(".panel-head h2");if(heading)heading.textContent="Quản lí học sinh";
  const app=document.getElementById("app");
  app.querySelector("#metrics")?.setAttribute("hidden","");
  // The class report has its own truthful readiness status and class-level export.
  for(const el of app.children)if(el.textContent.startsWith("Chưa tải kết quả toàn trường."))el.hidden=true;
  app.querySelector('.title-row [data-view="analytics"]')?.setAttribute("hidden","");
  const title=document.querySelector("#app .title-row h1");if(title)title.textContent="Quản lí học tập";
  const p=document.querySelector("#app .title-row p");if(p)p.textContent="Theo dõi kết quả theo lớp, bài học và đề luyện.";
  const ops=panel.querySelector("[data-action=report]");if(ops)ops.textContent="Báo cáo tổng hợp";
 }
 renderSub();
}
const css=`
#app:has(#st94) #metrics,#app:has(#st94)>.panel[hidden],#app:has(#st94) .title-row [hidden]{display:none!important}.st94-method{margin:12px 0;font-size:12px;color:#536b73}.st94-method summary{cursor:pointer;font-weight:600}#st94{padding:0 16px 12px}.st94-tabs{display:flex;flex-wrap:wrap;gap:8px;border-bottom:1px solid #e1e7ef;padding:8px 0 12px}.st94-tabs button{font-weight:700}.st94-controls{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0}.st94-control{display:flex;flex-direction:column;gap:4px;min-width:140px;max-width:100%;flex:1}.st94-control span{font-size:12px;font-weight:700;color:#42556c}.st94-control select{width:100%;min-width:0;max-width:100%;padding:9px;border:1px solid #d6e1e8;border-radius:8px;background:#fff}.st94-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin:14px 0}.st94-kpi{display:flex;flex-direction:column;gap:5px;padding:13px;background:#f4f8fa;border:1px solid #dbe7eb;border-radius:12px;color:#284451}.st94-kpi span{font-size:13px;font-weight:700}.st94-kpi strong{font-size:24px;line-height:1.2;color:#173b42}.st94-kpi small{font-size:11px;color:#536b73}.st94-heading{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:18px 0 8px}.st94-heading h3,.st94-dual h3{margin:0;font-size:16px}.st94-table{border:1px solid #e1e7ef;border-radius:9px;max-width:100%;overflow:auto}.st94-table table{min-width:650px}.st94-table td{padding:10px 9px;vertical-align:middle}.st94-table th{white-space:normal;font-size:11px}.st94-table td small,.st94-code{display:block;font-size:11px;color:#58717a;margin-top:3px}.st94-table .progress-track{min-width:75px;margin:6px 0}.st94-badge{display:inline-block;padding:4px 7px;border-radius:6px;font-size:11px;background:#edf0f4;color:#536171;white-space:normal}.st94-badge.good{background:#e4f3e8;color:#24633b}.st94-badge.warn{background:#fff2d7;color:#86570d}.st94-badge.bad{background:#fde6e4;color:#a03732}.st94-dual{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:18px 0}.st94-dual section{min-width:0}.st94-dual h3{margin-bottom:8px}.st94-dual table{min-width:320px}.st94-note{color:#61747d;font-size:12px;line-height:1.55;margin:10px 0}.st94-empty{padding:24px;text-align:center;color:#61747d}.st94-alert{background:#fff4dc;color:#785114;padding:10px 12px;margin:12px 0;border-radius:8px;font-size:13px}
.st94-report .bulk-toolbar,.st94-report #table-body,.st94-report>.panel-footer,.st94-report>.panel-head .actions,.st94-report #assignment-filter,.st94-roster #assignment-filter,.st94-roster>.panel-footer{display:none!important}
.st94-roster #table-body table th:nth-child(n+5):nth-last-child(n+3),.st94-roster #table-body table td:nth-child(n+5):nth-last-child(n+3){display:none}
.st94-roster #table-body table th,.st94-roster #table-body table td{min-width:0}.st94-roster #table-body table{min-width:650px}
@media(max-width:760px){#st94{padding:0 8px 8px}.st94-dual{grid-template-columns:1fr}.st94-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.st94-controls{flex-direction:column}.st94-control{width:100%}.st94-tabs{display:grid;grid-template-columns:1fr 1fr}.st94-tabs button{white-space:normal}.st94-heading{flex-wrap:wrap}}
`;
const style=document.createElement("style");style.id="st94-style";style.textContent=css;document.head.append(style);
renderTable=function(){const r=original();mount();return r};
if(view==="dashboard"&&document.getElementById("table-body"))mount();
// Exposed pure reports for local tests; no methods to alter source data.
window.StatsV1994=Object.freeze({learning,exams,examination,exactAssignment});
})();
