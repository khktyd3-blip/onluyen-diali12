/* V18.0 – Chuyên đề liên khối. Dữ liệu nằm trong kho theory/drafts hiện hành. */
(function(g) {
"use strict";
const kinds={graduation:"Ôn luyện tốt nghiệp",advanced:"Bồi dưỡng học sinh giỏi"};
const is=l=>!!l&&Object.hasOwn(kinds,l.kind);
const key=id=>"b"+Number(id);
const unique=a=>[...new Set(a)];
const clean=(s,n)=>String(s??"").trim().slice(0,n);
function config(record) {
 const m=record?.meta?.v18||{};
 return {description:clean(m.description,600),order:Number.isInteger(Number(m.order))?Math.max(0,Math.min(9999,Number(m.order))):100,
  archived:m.archived===true,linkDifficulty:m.linkDifficulty==="Vận dụng"?"Vận dụng":"all",
  roots:unique(Array.isArray(m.roots)?m.roots.filter(x=>typeof x==="string"&&x.length>0&&x.length<=180):[])};
}
function pool(id,record,questions,root=id=>id) {
 const l=g.ArchV14.primary(id),m=record?.meta||l;
 if(!is(m))return [];
 const own=new Set(g.ArchV14.idsFor(id,false)),c=config(record),links=new Set(),roots=new Set(c.roots),seen=new Set();
 for(const link of m.links||[]){
  const target=g.ArchV14.primary(link);
  if(target&&["lesson","special"].includes(target.kind)&&!target.practice&&target.id!==Number(id))
   for(const a of g.ArchV14.idsFor(target.id,false))links.add(a);
 }
 return questions.filter(q=>{
  const r=root(q.id);
  if(!r||seen.has(r)||q.generated||!["mc","tf","short"].includes(q.type))return false;
  const direct=own.has(Number(q.lesson))||roots.has(r),linked=links.has(Number(q.lesson))&&(c.linkDifficulty==="all"||q.difficulty===c.linkDifficulty);
  if(!direct&&!linked)return false;
  seen.add(r);return true;
 });
}
function entries(pub,drafts,kind) {
 const ids=unique([...Object.keys(pub||{}),...Object.keys(drafts||{})]);
 return ids.filter(k=>/^b\d+$/.test(k)&&is((drafts?.[k]||pub?.[k])?.meta))
 .map(k=>({key:k,id:Number(k.slice(1)),pub:pub?.[k]||null,draft:drafts?.[k]||null,record:drafts?.[k]||pub?.[k]}))
 .filter(e=>!kind||e.record.meta.kind===kind)
 .sort((a,b)=>config(a.record).order-config(b.record).order||a.record.meta.title.localeCompare(b.record.meta.title,"vi")||a.id-b.id);
}
function hasLearning(r,qs){return !!r&&(g.ArchV14.hasNote(r)||qs.length>0)}
function publicEntries(pub,kind,qs,root) {
 return entries(pub,{},kind).filter(e=>!config(e.pub).archived&&hasLearning(e.pub,pool(e.id,e.pub,qs,root)));
}
function counts(qs){return {mc:qs.filter(q=>q.type==="mc").length,tf:qs.filter(q=>q.type==="tf").length,short:qs.filter(q=>q.type==="short").length,total:qs.length}}
function gradeStats(qs,grade,root,read){const arr=qs.filter(q=>g.ArchV14.questionGrade(q)===grade);return {grade,total:arr.length,...read(arr)}}
function title(l){return is(l)?(g.ArchV14.primary(l.id)?.title||l.title):g.ArchV14.title(l.id)}
// Gợi ý để GV kiểm tra và lưu bản nháp; không tự công bố hay khẳng định phạm vi đề thi.
const templates=[
 {kind:"graduation",title:"Địa lí tự nhiên đại cương và Việt Nam",group:"Tự nhiên",refs:{10:[4,5,6,7,9,11,12,14,15,17,18],12:[1,2,3,5]},description:"Hệ thống kiến thức nền về các thành phần tự nhiên, quy luật địa lí và vận dụng vào Việt Nam."},
 {kind:"graduation",title:"Dân cư, lao động và đô thị hoá",group:"Dân cư",refs:{10:[19,20],12:[7,8,9]},description:"Dân số, cơ cấu dân số, phân bố dân cư, lao động, việc làm và đô thị hoá."},
 {kind:"graduation",title:"Nông nghiệp, lâm nghiệp và thuỷ sản",group:"Kinh tế",refs:{10:[23,24,25,26],12:[11,12,13,14]},description:"Nhân tố, cơ cấu, phát triển và phân bố các ngành; đối chiếu kiến thức đại cương với Việt Nam."},
 {kind:"graduation",title:"Công nghiệp và tổ chức lãnh thổ công nghiệp",group:"Kinh tế",refs:{10:[28,29,30,31],12:[16,17,18]},description:"Cơ cấu, phân bố, chuyển dịch công nghiệp và các hình thức tổ chức lãnh thổ."},
 {kind:"graduation",title:"Dịch vụ và liên kết kinh tế",group:"Kinh tế",refs:{10:[33,34,35,36,37],11:[2,4,9,13],12:[20,21,22]},description:"Vai trò và nhân tố phát triển dịch vụ, giao thông, thương mại, du lịch và liên kết kinh tế."},
 {kind:"graduation",title:"Địa lí các vùng kinh tế – xã hội Việt Nam",group:"Vùng kinh tế",refs:{12:[24,25,27,28,30,31,33]},description:"So sánh thế mạnh, hạn chế và hướng phát triển của các vùng."},
 {kind:"graduation",title:"Địa lí khu vực và quốc gia",group:"Thế giới",refs:{11:[1,2,4,6,7,9,11,12,13,15,16,18,19,20,21,23,24,26,27,30,31]},description:"Hệ thống hoá vấn đề kinh tế – xã hội thế giới, khu vực và quốc gia theo tài liệu đã học."},
 {kind:"advanced",title:"Giải thích quy luật và sự phân hoá tự nhiên",group:"Tự nhiên",refs:{10:[5,7,9,11,14,15,17,18],12:[1,2,3,5]},description:"Rèn phân tích nguyên nhân, tác động qua lại và sự phân hoá theo không gian, thời gian."},
 {kind:"advanced",title:"Phân tích dân cư, nguồn lao động và đô thị",group:"Dân cư",refs:{10:[19,20],12:[7,8,9]},description:"Rèn so sánh, lập luận nhân quả và đánh giá các vấn đề dân cư – xã hội."},
 {kind:"advanced",title:"Tư duy kinh tế ngành và tổ chức lãnh thổ",group:"Kinh tế",refs:{10:[21,22,23,26,28,30,33],12:[11,12,13,14,16,17,18,20,21,22]},description:"Rèn giải thích sự phát triển, chuyển dịch cơ cấu, phân bố và liên kết ngành."},
 {kind:"advanced",title:"So sánh vùng và quốc gia",group:"Vùng kinh tế",refs:{11:[6,7,9,11,12,15,16,18,19,20,21,23,24,26,27,30,31],12:[24,25,27,28,30,31,33]},description:"Khái quát, so sánh và chứng minh thế mạnh, hạn chế, hướng phát triển theo lãnh thổ."},
 {kind:"advanced",title:"Kĩ năng xử lí số liệu và lập luận địa lí",group:"Kĩ năng",refs:{},description:"Giáo viên tuyển chọn bài tập nhiều bước, biểu đồ, bản đồ và tự luận có hướng dẫn."}
];
function templateLinks(t){return unique(Object.entries(t?.refs||{}).flatMap(([g,ns])=>ns.map(n=>gThisLesson(g,n)).filter(Boolean)))}
function gThisLesson(grade,no){const l=g.ArchV14.findLesson(Number(grade),no);return l&&!l.practice?l.id:null}
g.SpecialtyV18={kinds,is,key,config,pool,entries,publicEntries,hasLearning,counts,gradeStats,title,templates,templateLinks};
})(window);
