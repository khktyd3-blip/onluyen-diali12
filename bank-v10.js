/* Địa lí 12: immutable published question revisions + small cloud overlay; original bank retained. */
(function(global){
"use strict";
const cp=x=>JSON.parse(JSON.stringify(x));
const TYPE={mc:"Nhiều lựa chọn",tf:"Đúng – sai",short:"Trả lời ngắn"};
const HK1=[1,2,3,5,7,8,9,11,12,13];
const randomId=p=>p+Array.from(crypto.getRandomValues(new Uint8Array(10)),x=>x.toString(16).padStart(2,"0")).join("").toUpperCase();
const pack=d=>({...d,question:JSON.stringify(d.question)});
const unpack=d=>({...d,question:typeof d.question==="string"?JSON.parse(d.question):d.question});
const txt=x=>String(x??"").trim();
const normal=x=>txt(x).normalize("NFC").toLocaleLowerCase("vi").replace(/\s+/g," ").replace(/[.?!;:]+$/g,"");
function requireText(x,n,label,optional=false){x=txt(x);if((!optional&&!x)||x.length>n)throw Error(label+" không hợp lệ (tối đa "+n+" ký tự).");return x}
function vnNumber(x){let s=txt(x).replace(/\s+/g,"").replace("−","-");if(s.includes(",")&&s.includes(".")){s=s.lastIndexOf(",")>s.lastIndexOf(".")?s.replace(/\./g,"").replace(",","."):s.replace(/,/g,"")}else if(s.includes(","))s=s.replace(",",".");if(!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s))return NaN;return Number(s)}
function typeOf(x){let k=normal(x).normalize("NFD").replace(/\p{Diacritic}/gu,"").replace(/đ/g,"d").replace(/[–—-]/g," ");if(["mc","1","nhieu lua chon","trac nghiem nhieu lua chon"].includes(k))return"mc";if(["tf","2","dung   sai","dung sai","dung  sai"].includes(k))return"tf";if(["short","3","tra loi ngan"].includes(k))return"short";return k}
function keyOf(type,x){if(type==="mc"){let s=txt(x).toUpperCase();if(/^[ABCD]$/.test(s))return "ABCD".indexOf(s);if(Number.isInteger(x)&&x>=0&&x<4)return x;throw Error("Đáp án nhiều lựa chọn phải là A, B, C hoặc D.")}
 if(type==="tf"){if(Array.isArray(x)&&x.length===4&&x.every(v=>typeof v==="boolean"))return x;let s=txt(x).normalize("NFC").toUpperCase().replace(/ĐÚNG/g,"Đ").replace(/SAI/g,"S").replace(/TRUE/g,"Đ").replace(/FALSE/g,"S").replace(/[\s,;|/]+/g,"").replace(/D/g,"Đ");if(/^[ĐS]{4}$/.test(s))return Array.from(s,v=>v==="Đ");throw Error("Đáp án đúng – sai phải gồm 4 ký tự Đ/S, ví dụ Đ,S,Đ,S.")}
 const n=typeof x==="number"?x:vnNumber(x);if(!Number.isFinite(n))throw Error("Đáp án trả lời ngắn phải là số.");return n
}
function tableRows(s){let v=txt(s);if(!v)return[];let rows=v.split(/\r?\n/).filter(x=>x.trim()).map(line=>line.split(line.includes("\t")?"\t":"|").map(txt));if(rows.length<2||rows.length>40||rows[0].length<2||rows[0].length>20||rows.some(r=>r.length!==rows[0].length||r.some(x=>x.length>280)))throw Error("Bảng số liệu cần 2–40 dòng, 2–20 cột, ngăn cột bằng dấu | hoặc tab.");return rows}
function cleanContext(q){let out=[];for(let b of q.context||[]){if(b.type==="text"){out.push({type:"text",text:requireText(b.text,14000,"Ngữ liệu")})}else if(b.type==="table"){const rows=b.rows;if(!Array.isArray(rows)||rows.length<2||rows.length>40||!Array.isArray(rows[0])||rows[0].length<2||rows[0].length>20||rows.some(r=>!Array.isArray(r)||r.length!==rows[0].length))throw Error("Bảng số liệu không hợp lệ.");out.push({type:"table",rows:rows.map(r=>r.map(x=>requireText(x,280,"Ô bảng",true)))})}else if(b.type==="image"){let src=global.ArchV14?.safeImage(b.src);if(!src)throw Error("Ảnh cần URL HTTPS hoặc ảnh PNG/JPG/WebP nhỏ đã được chuẩn hoá.");out.push({type:"image",src,alt:requireText(b.alt||"Hình minh họa",200,"Mô tả ảnh")})}else throw Error("Chỉ nhập ngữ liệu chữ, bảng số liệu hoặc URL ảnh HTTPS mới. Biểu đồ/ảnh gốc dùng tùy chọn giữ media gốc.")}return out}
function validate(input){const q=cp(input);q.type=typeOf(q.type);if(!TYPE[q.type])throw Error("Chọn dạng câu hỏi.");
 q.lesson=Number(q.lesson);q.term=Number(q.term||1);
 if(!Number.isInteger(q.lesson)||q.lesson<0||q.lesson>999999999||![1,2].includes(q.term))throw Error("Bài và học kì không hợp lệ.");
 const lesson=global.CurriculumV13?.byId[q.lesson];
 if(q.lesson!==0&&!lesson)throw Error("Chọn bài/chuyên đề đã công bố.");
 if(lesson){q.grade=lesson.grade||12;q.lessonTitle=lesson.title;q.term=lesson.term||1}else{q.grade=[10,11,12].includes(Number(q.grade))?Number(q.grade):12}
 q.lessonTitle=requireText(q.lessonTitle||("Bài "+q.lesson),120,"Tên bài/chủ đề");
 q.stem=requireText(q.stem,9000,"Câu hỏi");
 if(q.skillTag){q.skillTag=requireText(q.skillTag,90,"Mã kĩ năng");if(!/^[a-z0-9-]+$/.test(q.skillTag))throw Error("Mã kĩ năng không hợp lệ.")}else delete q.skillTag;
 q.difficulty=txt(q.difficulty)||"Chưa phân loại";
 if(!["Chưa phân loại","Nhận biết","Thông hiểu","Vận dụng"].includes(q.difficulty))throw Error("Mức độ không hợp lệ.");
 q.guide=requireText(q.guide,12000,"Hướng dẫn giải",q.type!=="short");
 q.explanations=q.type==="short"?[]:Array.from({length:4},(_,i)=>requireText(q.explanations?.[i],4000,"Giải thích "+(i+1),true));
 q.takeaway=requireText(q.takeaway,4000,"Kiến thức cần nhớ",true);q.pitfall=requireText(q.pitfall,4000,"Lỗi dễ mắc",true);
 q.source=requireText(q.source,500,"Nguồn",true);
 q.context=cleanContext(q);
 if(q.contextBaseId){q.contextBaseId=requireText(q.contextBaseId,100,"Mã ngữ liệu gốc")}else delete q.contextBaseId;
 q.key=keyOf(q.type,q.key);
 if(q.type==="mc"||q.type==="tf"){
  const field=q.type==="mc"?"options":"statements",a=q[field];if(!Array.isArray(a)||a.length!==4)throw Error("Cần đúng 4 phương án/nhận định.");
  q[field]=a.map((x,i)=>requireText(x,4000,"Phương án/nhận định "+(i+1)));
  if(new Set(q[field].map(normal)).size!==4)throw Error("Có phương án hoặc nhận định trùng nhau.");
  delete q[q.type==="mc"?"statements":"options"];delete q.answer;delete q.unit;
 }else{q.unit=requireText(q.unit,60,"Đơn vị",true);q.answer=String(q.key).replace(".",",")+(q.unit?" "+q.unit:"");delete q.options;delete q.statements}
 delete q.id;delete q._root;delete q._rev;delete q._source;delete q._stored;
 if(new TextEncoder().encode(JSON.stringify(q)).length>160000)throw Error("Câu hỏi quá lớn (tối đa 160 KB).");
 return q
}
function fingerprint(q){const normContext=(q.context||[]).map(b=>b.type==="text"?normal(b.text):b.type==="table"?JSON.stringify(b.rows?.map(r=>r.map(normal))):b.type==="chart"?JSON.stringify(b.series):b.type==="image"?String(b.src||""):"").join("|");let opts=q.type==="mc"?q.options:q.type==="tf"?q.statements:[];return [q.type,normal(q.stem),normContext,...(opts||[]).map(normal).sort()].join("~")}
class Bank{
 constructor(base,byId){this.base=base;this.baseMap=Object.fromEntries(base.map(q=>[q.id,q]));this.byId=byId;this.catalog={};this.revisions={};this.drafts={};this.revRoots={};this.revLists={};this.loaded=false;this.titles=Object.fromEntries((global.CurriculumV13?.lessons||global.BANK||[]).map(l=>[l.id,l.title]));}
 root(id){return this.revRoots[id]||id}
 title(lesson){return global.CurriculumV13?.byId[lesson]?.title||this.titles[lesson]||("Bài "+lesson)}
 materialize(id,d){
  let q=cp(d.question);q.id=id;q._root=d.rootId;q._rev=true;q._stored=d.question;
  if(q.contextBaseId&&this.baseMap[q.contextBaseId])q.context=[...(q.context||[]),...(this.baseMap[q.contextBaseId].context||[]).filter(b=>b.type!=="text")];
  return q;
 }
 installRevision(id,d){this.revisions[id]=d;this.revRoots[id]=d.rootId;const arr=this.revLists[d.rootId]||(this.revLists[d.rootId]=[]);if(!arr.includes(id))arr.push(id);this.byId[id]=this.materialize(id,d)}
 ingestRevisions(snapshot){
  snapshot.forEach(doc=>{const d=unpack(doc.data());if(d&&d.question&&typeof d.rootId==="string"&&/^Q[A-F0-9]{20}$/.test(doc.id)){this.installRevision(doc.id,d)}});
 }
 ingestCatalog(snapshot){const next={};snapshot.forEach(doc=>{const d=doc.data();if(d&&typeof d.active==="boolean"&&typeof d.currentId==="string")next[doc.id]=d});this.catalog=next}
 ingestDrafts(snapshot){const next={};snapshot.forEach(doc=>{const d=unpack(doc.data());if(d?.question)next[doc.id]=d});this.drafts=next}
 resolve(id,activeOnly=true){const root=this.root(id),c=this.catalog[root];if(c){if(activeOnly&&!c.active)return null;return this.byId[c.currentId]||null}return this.baseMap[root]||null}
 active(qs){return [...new Set(qs.map(q=>this.root(q.id)))].map(id=>this.resolve(id)).filter(Boolean)}
 rootIds(){return [...new Set([...Object.keys(this.baseMap),...Object.keys(this.catalog),...Object.keys(this.drafts)])]}
 activeQuestions(){return this.rootIds().map(id=>this.resolve(id,true)).filter(Boolean)}
 additions(activeOnly=true){return Object.keys(this.catalog).filter(id=>!this.baseMap[id]).map(id=>this.resolve(id,activeOnly)).filter(Boolean)}
 rootQuestions(){return this.rootIds().map(id=>this.resolve(id,false)).filter(Boolean)}
 latestRecord(records,id){let root=this.root(id),best=null;const ids=[root,...(this.revLists[root]||[])];for(const i of ids){const r=records?.[i];if(r&&(!best||Number(r.last)>Number(best.record.last)))best={record:r,question:this.byId[i]}}return best}
 duplicates(){const seen=new Map(),out=new Set();for(const r of this.rootIds()){const q=this.drafts[r]?.question||this.resolve(r,false);if(!q)continue;const f=fingerprint(q);if(seen.has(f)){out.add(r);out.add(seen.get(f))}else seen.set(f,r)}return out}
 async load(conn,C,teacher=false){const list=[C.qCatalog,C.qRevisions,...(teacher?[C.qDrafts]:[])],snaps=await Promise.all(list.map(x=>conn.F.getDocsFromServer(conn.col(x))));this.ingestRevisions(snaps[1]);this.ingestCatalog(snaps[0]);if(teacher)this.ingestDrafts(snaps[2]);this.loaded=true}
}
function editable(q,store){
 const raw=q._stored||q,mediaBase=q.contextBaseId||(!q._rev&&q.context?.some(b=>b.type==="chart"||b.type==="image"||b.type==="table")?q.id:"");
 let context=(raw.context||[]).filter(b=>b.type==="text"||(!mediaBase&&(b.type==="table"||b.type==="image"&&/^https:/.test(b.src))));
 if(q._rev)context=raw.context||[];
 return {...cp(raw),context:cp(context),...(mediaBase?{contextBaseId:mediaBase}:{}),term:q.term||1,lessonTitle:q.lessonTitle||store.title(q.lesson),difficulty:q.difficulty||"Chưa phân loại",source:q.source||"",guide:q.guide||""}
}
function fromFields(f){
 const context=[];if(txt(f.contextText))context.push({type:"text",text:txt(f.contextText)});
 if(txt(f.table))context.push({type:"table",rows:tableRows(f.table)});
 if(txt(f.image))context.push({type:"image",src:txt(f.image),alt:"Hình minh họa"});
 const data={lesson:Number(f.lesson),lessonTitle:f.lessonTitle,term:Number(f.term),type:typeOf(f.type),difficulty:f.difficulty,stem:f.stem,context,guide:f.guide,explanations:f.explanations,takeaway:f.takeaway,pitfall:f.pitfall,source:f.source,unit:f.unit,key:f.key};
 if(f.contextBaseId)data.contextBaseId=f.contextBaseId;if(txt(f.skillTag))data.skillTag=txt(f.skillTag);
 if(data.type==="mc")data.options=f.opts;else if(data.type==="tf")data.statements=f.opts;
 return validate(data);
}
const headers=["Bài","Tên bài/chủ đề","Học kì","Dạng","Mức độ","Câu hỏi","Ngữ liệu","A/a","B/b","C/c","D/d","Đáp án","Hướng dẫn giải","Đơn vị","Bảng số liệu","URL ảnh","Nguồn","Mã kĩ năng","Khối","Giải thích A/a","Giải thích B/b","Giải thích C/c","Giải thích D/d","Kiến thức cần nhớ","Lỗi dễ mắc"];
function headerNorm(x){return normal(x).normalize("NFD").replace(/\p{Diacritic}/gu,"").replace(/đ/g,"d").replace(/[^a-z0-9]/g,"")}
function resolveImportLesson(value,grade,title){
 const ls=global.CurriculumV13?.lessons||[],n=Number(value),g=Number(grade||12);
 if(![10,11,12].includes(g))throw Error("Khối phải là 10, 11 hoặc 12.");
 if(!String(grade||"").trim()&&n>=1000&&ls.some(l=>l.id===n))return n;
 const exact=ls.find(l=>l.id===n&&(l.grade||12)===g);if(exact)return exact.id;
 const matches=ls.filter(l=>(l.grade||12)===g&&(String(l.number)===String(value).trim()||normal(l.title)===normal(title)));
 if(matches.length===1)return matches[0].id;
 if(n===0)return 0;throw Error("Không xác định được bài/chuyên đề đã công bố cho khối "+g+".");
}
function importRows(rows){if(!Array.isArray(rows)||!rows.length)throw Error("Tệp rỗng.");let idx=rows.findIndex((r,i)=>i<30&&r.map(headerNorm).includes("cauhoi")&&r.map(headerNorm).includes("dapan")&&r.map(headerNorm).includes("dang"));if(idx<0)throw Error("Không tìm thấy các cột Câu hỏi, Dạng, Đáp án. Dùng file Excel mẫu.");let heads=rows[idx].map(headerNorm);let data=[],errors=[];
 for(let i=idx+1;i<rows.length;i++){const r=rows[i];if(!r.some(x=>txt(x)))continue;const get=n=>r[heads.indexOf(headerNorm(n))]??"";try{data.push({row:i+1,question:fromFields({lesson:resolveImportLesson(get("Bài"),get("Khối"),get("Tên bài/chủ đề")),lessonTitle:get("Tên bài/chủ đề"),term:get("Học kì")||1,type:get("Dạng"),difficulty:get("Mức độ"),stem:get("Câu hỏi"),contextText:get("Ngữ liệu"),opts:["A/a","B/b","C/c","D/d"].map(get),key:get("Đáp án"),guide:get("Hướng dẫn giải"),explanations:["A/a","B/b","C/c","D/d"].map(l=>get("Giải thích "+l)),takeaway:get("Kiến thức cần nhớ"),pitfall:get("Lỗi dễ mắc"),unit:get("Đơn vị"),table:get("Bảng số liệu"),image:get("URL ảnh"),source:get("Nguồn"),skillTag:get("Mã kĩ năng")})})}catch(e){errors.push({row:i+1,message:e.message})}}
 if(data.length+errors.length>200)throw Error("Mỗi lần nhập tối đa 200 câu; chia tệp thành nhiều phần.");
 return {data,errors}
}
function exportRow(q,store){const a=q.options||q.statements||[],c=q.context||[],text=c.filter(x=>x.type==="text").map(x=>x.text).join("\n"),t=c.find(x=>x.type==="table"),chart=c.find(x=>x.type==="chart"),image=c.find(x=>x.type==="image"&&/^https:/.test(x.src));let chartText="";if(chart?.series&&chart?.years){chartText=JSON.stringify(chart.series)}const key=q.type==="mc"?"ABCD"[q.key]:q.type==="tf"?q.key.map(x=>x?"Đ":"S").join(","):q.key;
 return [q.lesson,q.lessonTitle||store.title(q.lesson),q.term||1,q.type,q.difficulty||"Chưa phân loại",q.stem,text,...Array.from({length:4},(_,i)=>a[i]||""),key,q.guide||"",q.unit||"",t?t.rows.map(r=>r.join("|")).join("\n"):"",image?.src||"",q.source||"",q.skillTag||"",q.grade||global.CurriculumV13?.byId[q.lesson]?.grade||12,...Array.from({length:4},(_,i)=>q.explanations?.[i]||""),q.takeaway||"",q.pitfall||"",q.id,c.some(b=>b.type==="chart"||b.type==="image"&&!/^https:/.test(b.src))?"Có media gốc; giữ trong website":""] }
function explanationStatus(q){return q.type==="tf"?(q.explanations?.length===4&&q.explanations.every(v=>txt(v))||q.guide&&/a\)/i.test(q.guide)&&/d\)/i.test(q.guide)?"complete":q.guide||q.explanations?.some(v=>txt(v))?"partial":"missing"):txt(q.guide)||q.type==="mc"&&txt(q.explanations?.[q.key])?"complete":"missing"}
global.BankV10={explanationStatus,Bank,pack,unpack,TYPE,HK1,randomId,validate,editable,fromFields,fingerprint,headers,importRows,exportRow,keyOf,cp,normal};
})(window);
