"use strict";
let f184Class="",f184Assignment="all",f184Period="30",f184ReportFilter="all";
function f184TeacherReset(){f184Class="";f184Assignment="all";f184Period="30";f184ReportFilter="all"}
function f184TargetSettings(a){
 const p=FocusV184.policy(a.focus184,a.mode),el=$("f184-target-settings");if(!el)return;
 el.innerHTML='<div class="f184-settings"><h3>Chế độ tập trung</h3><label>Kiểu làm bài<select id="f184-assignment-mode">'+opts([["none","Tự luyện bình thường"],["focus","Luyện tập tập trung"],...(a.mode==="exam"?[["strict","Thi thử tập trung nghiêm túc"]]:[])],p?.mode||"none")+'</select></label><div class="f184-settings-grid" id="f184-policy-fields"><label>Thời lượng mục tiêu<select id="f184-assignment-minutes" '+(a.mode==="exam"?"disabled":"")+'>'+opts((a.mode==="exam"?[examMinutes194(a)]:FocusV184.MINUTES).map(x=>[String(x),x+" phút"]),String(a.mode==="exam"?examMinutes194(a):p?.minutes||15))+'</select></label><label>Ngưỡng nhắc nhở<select id="f184-assignment-limit">'+opts(FocusV184.LIMITS.map(x=>[String(x),x?x+" lần":"Không giới hạn"]),String(p?.limit||0))+'</select></label></div><label id="f184-auto-row" class="f184-checkbox"><input type="checkbox" id="f184-auto-submit" '+(p?.autoSubmit?"checked":"")+'> Tự nộp khi đủ số lần rời màn hình (chỉ thi thử nghiêm túc, khi HS quay lại)</label><p class="small muted">Chỉ phát hiện trang bị ẩn và rời bài trong chế độ nghiêm túc. Không khóa tab hoặc thiết bị, không theo dõi nội dung ứng dụng khác. Cuộc gọi, tắt màn hình cũng có thể tạo sự kiện. Thiết lập mới áp dụng cho lượt bắt đầu sau khi cập nhật; không sửa lịch sử.</p></div>';
 f184SettingsState()
}
function f184SettingsState(){
 const mode=$("f184-assignment-mode")?.value,limit=Number($("f184-assignment-limit")?.value||0),row=$("f184-auto-row"),box=$("f184-auto-submit"),fields=$("f184-policy-fields");
 if(fields)fields.hidden=mode==="none";
 if(row)row.hidden=mode!=="strict"||limit===0;
 if(box){box.disabled=mode!=="strict"||limit===0;if(box.disabled)box.checked=false}
}
function f184ReadSettings(a){
 const mode=$("f184-assignment-mode")?.value;if(!mode||mode==="none")return null;
 const p=FocusV184.policy({mode,minutes:a.mode==="exam"?examMinutes194(a):Number($("f184-assignment-minutes")?.value),limit:Number($("f184-assignment-limit")?.value),autoSubmit:$("f184-auto-submit")?.checked===true},a.mode);
 return p
}
function f184AssignmentLabel(a){const p=FocusV184.policy(a?.focus184,a?.mode);if(p&&a.mode==="exam")p.minutes=examMinutes194(a);return !p?"":'<span class="f184-chip">'+(p.mode==="strict"?"Thi thử tập trung":"Tập trung")+' · '+p.minutes+' phút'+(p.autoSubmit?" · Tự nộp ở "+p.limit+" lần":"")+'</span>'}
function f184FocusData(now=Date.now()){
 const classes=uniqueClasses();if(!classes.includes(f184Class))f184Class=classes.includes(classFilter)?classFilter:classes[0]||"";
 const roster=numberedRoster().filter(s=>s.cls===f184Class),assigns=Object.values(db.assignments).sort((a,b)=>(b.created||0)-(a.created||0));
 if(!["all","self"].includes(f184Assignment)&&!db.assignments[f184Assignment])f184Assignment="all";
 const cutoff=f184Period==="all"?0:now-Number(f184Period)*86400000,clsKeys=new Set(cloudClasses().filter(x=>x.cls===f184Class).map(x=>x.key));
 const historicalIds=new Set(roster.flatMap(s=>Object.values(db.results[s.code]?.sessions||{}).map(x=>x.assignmentId).filter(Boolean)));
 const assigned=assigns.filter(a=>(a.targets||[]).some(k=>clsKeys.has(k))||(a.archivedTargets||[]).some(k=>clsKeys.has(k))||historicalIds.has(a.id));
 const match=s=>s&&Number.isFinite(s.ended)&&s.ended>=cutoff&&s.ended<=now+86400000&&(f184Assignment==="all"||f184Assignment==="self"&&!s.assignmentId||s.assignmentId===f184Assignment);
 const rows=roster.map(s=>{
  const sessions=Object.values(db.results[s.code]?.sessions||{}).filter(match).sort((a,b)=>b.ended-a.ended||String(b.id).localeCompare(String(a.id))),data=sessions.map(a=>({a,f:FocusV184.report(a.focus184,a.mode,a.started,a.ended)})),tracked=data.filter(x=>!!x.f);
  return{s,data,tracked,latest:data[0]||null,latestFocus:tracked[0]||null};
 });
 return {classes,roster,assigned,rows,tracked:rows.flatMap(r=>r.tracked),submitted:rows.filter(r=>r.data.length).length}
}
function f184RowsFiltered(rows){return rows.filter(r=>f184ReportFilter==="all"||f184ReportFilter==="tracked"&&r.tracked.length||f184ReportFilter==="none"&&!r.tracked.length||f184ReportFilter==="away"&&r.tracked.some(x=>x.f.leaves>0)||f184ReportFilter==="auto"&&r.tracked.some(x=>x.f.reason==="focus"))}
function f184TeacherUI(){
 const d=f184FocusData(),trackStudents=d.rows.filter(x=>x.tracked.length).length,rows=f184RowsFiltered(d.rows),total=d.tracked.reduce((n,x)=>n+x.f.leaves,0),auto=d.tracked.filter(x=>x.f.reason==="focus").length;
 const choices=[["all","Tất cả lượt nộp"],["self","Lượt không có mã đề giao"],...d.assigned.map(a=>[a.id,a.title+(a.archived?" (Đã thu hồi)":"")])];
 if(f184Assignment!=="all"&&f184Assignment!=="self"&&!choices.some(x=>x[0]===f184Assignment)){f184Assignment="all";return f184TeacherUI()}
 return '<div class="title-row"><div><h1>Theo dõi tập trung</h1><p>Đọc tín hiệu rời màn hình của các lượt đã nộp. Không phải hệ thống giám sát gian lận.</p></div><button class="btn" data-view="builder">Giao đề</button></div><section class="v182-panel"><div class="v182-controls"><label>Lớp<select id="f184-class">'+opts(d.classes.map(c=>[c,c]),f184Class)+'</select></label><label>Đề / phạm vi<select id="f184-report-assignment">'+opts(choices,f184Assignment)+'</select></label><label>Khoảng thời gian<select id="f184-period">'+opts([["7","7 ngày gần nhất"],["30","30 ngày gần nhất"],["all","Tất cả lịch sử"]],f184Period)+'</select></label><button class="btn primary" data-f184-teacher="export" '+(!d.roster.length?"disabled":"")+'>Xuất Excel</button></div><div class="p183-week-kpis"><div class="v182-card"><strong>'+trackStudents+'/'+d.roster.length+'</strong><p>HS có dữ liệu tập trung</p></div><div class="v182-card"><strong>'+d.tracked.length+'</strong><p>Lượt có dữ liệu</p></div><div class="v182-card"><strong>'+total+'</strong><p>Lần rời ghi nhận (tổng lượt)</p></div><div class="v182-card"><strong>'+auto+'</strong><p>Lượt tự nộp do ngưỡng</p></div></div><p class="f184-caution">Chỉ tính lượt đã nộp, dữ liệu từ trình duyệt HS, có thể thiếu hoặc bị thay đổi. Không suy diễn gian lận. Gián đoạn có thể do chuyển tab, tắt màn hình, cuộc gọi hoặc việc khác ngoài ý muốn.</p></section><section class="v182-panel"><div class="p183-heading"><h2>Chi tiết từng học sinh</h2><label>Hiển thị<select id="f184-report-filter">'+opts([["all","Tất cả"],["tracked","Có dữ liệu"],["none","Chưa có dữ liệu"],["away","Có lượt rời"],["auto","Có lượt tự nộp do ngưỡng"]],f184ReportFilter)+'</select></label></div><p class="small muted">Các cột thời gian và số lần lấy từ lượt có dữ liệu tập trung gần nhất trong bộ lọc. Mở lịch sử để xem từng lượt.</p><div class="v182-scroll"><table class="p183-table"><thead><tr><th>STT / Mã</th><th>Học sinh</th><th>Lượt nộp / có dữ liệu</th><th>Lượt tập trung gần nhất</th><th>Trang hiển thị</th><th>Lần rời</th><th>Gián đoạn</th><th>Tạm nghỉ</th><th>Chưa xác định</th><th></th></tr></thead><tbody>'+rows.map(r=>{
 const x=r.latestFocus,f=x?.f;return '<tr><td>'+r.s.stt+' · '+h(r.s.code)+'</td><td>'+h(r.s.name||"")+'</td><td>'+r.data.length+' / '+r.tracked.length+'</td><td>'+(x?h(x.a.title)+'<br><span class="small muted">'+h(new Date(x.a.ended).toLocaleString("vi-VN"))+'</span>':r.data.length?"Đã nộp, chưa có dữ liệu":"Chưa nộp")+'</td><td>'+(f?h(FocusV184.duration(f.visibleMs)):"—")+'</td><td>'+(f?f.leaves:"—")+'</td><td>'+(f?h(FocusV184.duration(f.awayMs)):"—")+'</td><td>'+(f?f.pauses:"—")+'</td><td>'+(f?f.unknown:"—")+'</td><td><button class="btn compact" data-f184-teacher="detail" data-code="'+h(r.s.code)+'" '+(!r.data.length?"disabled":"")+'>Lịch sử</button></td></tr>'
 }).join("")+(!rows.length?'<tr><td colspan="10">Không có học sinh phù hợp.</td></tr>':'')+'</tbody></table></div><p class="small muted">Trong thi thử nghiêm túc, tạm rời bài về trang chủ được tính một lần rời; ở luyện tập tập trung, tạm nghỉ chủ động được ghi riêng. Thoát toàn màn hình đơn thuần không bị đếm trùng. Gián đoạn chưa xác định (đóng đột ngột, mất phiên) không tính vào ngưỡng.</p></section>'
}
function f184Detail(code){
 const r=f184FocusData().rows.find(x=>x.s.code===code);if(!r)return;
 $("detail-body").innerHTML='<h2>'+h(r.s.name||"")+' · '+h(r.s.code)+'</h2><p class="muted small">Lịch sử tập trung theo bộ lọc hiện tại; số liệu từ thiết bị học sinh, không phải kết luận gian lận.</p><div class="table-wrap"><table><thead><tr><th>Lượt</th><th>Kiểu</th><th>Hiển thị</th><th>Rời / Gián đoạn</th><th>Tạm nghỉ / chưa xác định</th><th>Kết thúc</th></tr></thead><tbody>'+r.data.map(({a,f})=>'<tr><td>'+h(a.title)+'<br><span class="small muted">'+h(new Date(a.ended).toLocaleString("vi-VN"))+'</span></td><td>'+(f?h(f.policy.mode==="strict"?"Thi thử tập trung":"Tập trung"):"Chưa có dữ liệu")+'</td><td>'+(f?h(FocusV184.duration(f.visibleMs)):"—")+'</td><td>'+(f?f.leaves+" / "+h(FocusV184.duration(f.awayMs)):"—")+'</td><td>'+(f?f.pauses+" / "+f.unknown:"—")+'</td><td>'+(f?(f.reason==="focus"?"Tự nộp do ngưỡng":f.reason==="time"?"Hết giờ":"Nộp bài"):"Đã nộp")+'</td></tr>').join("")+'</tbody></table></div>';
 $("detail-dialog").showModal()
}
function f184Export(){
 const d=f184FocusData();if(!d.roster.length){notify("Chưa có học sinh.");return}
 const secs=ms=>Math.round(ms/1000),fmt=t=>new Date(t).toLocaleString("vi-VN"),mode=f=>f.policy.mode==="strict"?"Thi thử tập trung":"Tập trung";
 const summary=[["STT","Lớp","Mã","Họ tên","Lượt nộp","Lượt có dữ liệu","Lượt tập trung gần nhất","Ngày nộp","Hiển thị (giây)","Lần rời","Gián đoạn (giây)","Số lần tạm nghỉ","Gián đoạn chưa xác định"],...d.rows.map(r=>{const x=r.latestFocus,f=x?.f;return [r.s.stt,r.s.cls,r.s.code,r.s.name||"",r.data.length,r.tracked.length,x?.a.title||"",x?fmt(x.a.ended):"",f?secs(f.visibleMs):"",f?.leaves??"",f?secs(f.awayMs):"",f?.pauses??"",f?.unknown??""]})];
 const history=[["STT","Lớp","Mã","Họ tên","Tên đề","Mã đề","Mã lượt","Bắt đầu","Kết thúc","Chế độ","Nguồn bật","Mục tiêu phút","Ngưỡng lần","Tự nộp do ngưỡng được bật","Hiển thị (giây)","Lần rời","Gián đoạn (giây)","Tạm nghỉ (lần)","Tạm nghỉ (giây)","Chưa xác định (lần)","Lí do kết thúc"],...d.rows.flatMap(r=>r.data.map(({a,f})=>[r.s.stt,r.s.cls,r.s.code,r.s.name||"",a.title,a.assignmentId||"",a.id,fmt(a.started),fmt(a.ended),f?mode(f):"Chưa có dữ liệu",f?(f.source==="teacher"?"GV thiết lập":"HS tự bật"):"",f?.policy.minutes??"",f?.policy.limit??"",f?(f.policy.autoSubmit?"Có":"Không"):"",f?secs(f.visibleMs):"",f?.leaves??"",f?secs(f.awayMs):"",f?.pauses??"",f?secs(f.pausedMs):"",f?.unknown??"",f?(f.reason==="focus"?"Tự nộp do ngưỡng":f.reason==="time"?"Hết giờ":"Nộp bài"):"Đã nộp"]))];
 ExcelIO.download("Theo_doi_tap_trung_"+f184Class.replace(/[^A-Za-z0-9_-]/g,"_")+".xlsx",[{name:"Tong hop",rows:summary},{name:"Lich su",rows:history},{name:"Cach doc",rows:[["Phạm vi",f184Class],["Đề",db.assignments[f184Assignment]?.title||f184Assignment],["Khoảng ngày",f184Period],["Dữ liệu","Chỉ lượt đã nộp, theo bộ lọc lớp / đề / khoảng thời gian. Xuất tất cả HS trong phạm vi, không giới hạn bởi bộ lọc hiển thị."],["Thời gian","Ước tính theo trạng thái hiển thị trang. Không biết học sinh thực sự tập trung hay làm gì ở ứng dụng khác."],["Giới hạn","Trình duyệt có thể không phát hiện sự kiện hoặc dữ liệu bị sửa. Không phải bằng chứng gian lận."],["Bảo mật","Không chia sẻ tệp có tên và mã học sinh ra ngoài phạm vi quản lí."]]}])
}
document.addEventListener("change",e=>{
 const id=e.target.id;
 if(id==="target-duration194"){const el=$("f184-assignment-minutes"),n=Number(e.target.value);if(el&&Number.isInteger(n)&&n>=1&&n<=180)el.innerHTML=opts([[String(n),n+" phút"]],String(n));return}
 if(["f184-assignment-mode","f184-assignment-limit"].includes(id)){f184SettingsState();return}
 if(view!=="focus184"||!teacherReady)return;
 if(id==="f184-class"){f184Class=e.target.value;f184Assignment="all";render()}
 else if(id==="f184-report-assignment"){f184Assignment=e.target.value;render()}
 else if(id==="f184-period"){f184Period=e.target.value;render()}
 else if(id==="f184-report-filter"){f184ReportFilter=e.target.value;render()}
});
document.addEventListener("click",e=>{const b=e.target.closest("[data-f184-teacher]");if(!b||b.disabled||view!=="focus184"||!teacherReady)return;try{if(b.dataset.f184Teacher==="export")f184Export();else if(b.dataset.f184Teacher==="detail")f184Detail(b.dataset.code)}catch(err){notify(err.message||"Không thực hiện được.")}});
