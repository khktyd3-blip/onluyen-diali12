/* Đọc DOCX cục bộ, không gửi tệp ra máy chủ, không suy đoán đáp án. */
(function(g){
"use strict";
const W="http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const R="http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const trim=s=>String(s??"").trim();
const children=(e,k)=>Array.from(e?.children||[]).filter(x=>x.localName===k);
const tags=(e,k)=>Array.from(e?.getElementsByTagNameNS("*",k)||[]);
function xml(s){if(!s||/<!DOCTYPE|<!ENTITY/i.test(s))throw Error("Không đọc được XML an toàn.");const d=new DOMParser().parseFromString(s,"application/xml");if(tags(d,"parsererror").length)throw Error("XML không hợp lệ.");return d}
function runText(r){return Array.from(r.children).map(x=>x.localName==="t"?x.textContent:x.localName==="tab"?"\t":x.localName==="br"?"\n":"").join("")}
function paragraph(p){
 let text="",marks=[];
 for(const r of tags(p,"r").filter(r=>r.namespaceURI===W)){
  const chunk=runText(r),u=children(children(r,"rPr")[0],"u")[0];
  if(u&&!["none","0","false"].includes(u.getAttributeNS(W,"val")))for(let i=0;i<chunk.length;i++)marks.push(text.length+i);
  text+=chunk;
 }
 return {kind:"p",text,marks};
}
function table(p){const rows=children(p,"tr").map(r=>children(r,"tc").map(c=>tags(c,"p").map(x=>paragraph(x).text).join("\n")));return {kind:"table",rows}}
function path(target){const arr=[];for(const x of ("word/"+target).split("/")){if(x==="..")arr.pop();else if(x&&x!==".")arr.push(x)}return arr.join("/")}
async function read(file,unzip){
 if(!/\.docx$/i.test(file.name))throw Error("Chọn tệp Word .docx (không phải .doc hoặc ảnh scan).");
 const z=await unzip(await file.arrayBuffer()),d=xml(await z.get("word/document.xml")),r=await z.get("word/_rels/document.xml.rels"),rels=new Map();
 if(r)for(const a of tags(xml(r),"Relationship"))if(a.getAttribute("TargetMode")!=="External")rels.set(a.getAttribute("Id"),a.getAttribute("Target"));
 const blocks=[],body=tags(d,"body")[0];
 if(!body)throw Error("Tệp không có nội dung Word.");
 for(const el of body.children){
  if(el.localName==="tbl"){blocks.push(table(el));if(tags(el,"drawing").length||tags(el,"pict").length)blocks.push({kind:"issue",text:"Ảnh trong ô bảng chưa hỗ trợ. Chuyển ảnh ra ngoài bảng rồi nhập lại."});continue}
  if(el.localName!=="p")continue;
  const p=paragraph(el);if(p.text.trim())blocks.push(p);
  const blips=tags(el,"blip"),charts=tags(el,"chart");
  for(const b of blips){
   const id=b.getAttributeNS(R,"embed"),target=rels.get(id);
   if(!target||!/^media\//.test(target)){blocks.push({kind:"issue",text:"Ảnh liên kết hoặc đường dẫn nội bộ không hỗ trợ."});continue}
   try{const ext=target.split(".").pop().toLowerCase(),type={png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",webp:"image/webp"}[ext];if(!type)throw Error("Ảnh "+ext+" cần chuyển PNG/JPG");
    const bytes=await z.getBytes(path(target));if(!bytes)throw Error("Không tìm thấy ảnh trong Word.");
    const source=await g.ArchV14.imageFile(new File([bytes],target.split("/").pop(),{type}),100000);
    blocks.push({kind:"image",src:source,alt:"Hình minh hoạ từ Word"});
   }catch(e){blocks.push({kind:"issue",text:e.message||"Không đọc được ảnh"})}
  }
  if(charts.length||tags(el,"pict").length||tags(el,"object").length||tags(el,"drawing").length&&!blips.length&&!charts.length)blocks.push({kind:"issue",text:"Biểu đồ/đối tượng Word chưa thể trích xuất chính xác. Hãy chuyển thành ảnh PNG/JPG và nhập lại."});
 }
 return blocks;
}
function textBlocks(s){return String(s||"").split(/\r?\n/).map(text=>({kind:"p",text,marks:[]}))}
function phase(s){let v=trim(s).toUpperCase();if(!/^PHẦN\s+(?:IV|III|II|I|[1-4])\b/.test(v))return null;if(/TỰ LUẬN/.test(v))return "essay";if(/TRẢ LỜI NGẮN|NGẮN/.test(v))return"short";if(/ĐÚNG\s*[–—-]?\s*SAI/.test(v))return"tf";if(/NHIỀU LỰA CHỌN/.test(v))return"mc";return (/^PHẦN\s+III\b/.test(v)?"short":/^PHẦN\s+II\b/.test(v)?"tf":/^PHẦN\s+IV\b/.test(v)?"essay":"mc")}
function parse(blocks,lesson,source=""){
 const rows=[],outside=[],pre=[],patt=/(?:^|[\t\n ]+)([A-D])\s*[.)]\s*/g,pattTF=/(?:^|[\t\n ]+)([a-d])\s*[.)]\s*/g;let section=null,cur=null,seq=0,answersMode=false,shared=null,pendingIssue=false;
 function finish(){if(!cur)return;rows.push(cur);cur=null}
 function addBlock(b){if(!cur){if(shared?.pending){if(b.kind==="issue")shared.issues.push(b.text);else if(b.kind==="table"){shared.context.push({type:"table",rows:b.rows});if(!b.rows.length||b.rows.some(r=>r.length!==b.rows[0].length))shared.issues.push("Bảng có ô gộp hoặc số cột không đồng nhất.")}else if(b.kind==="image")shared.context.push({type:"image",src:b.src,alt:b.alt});return}if(b.kind!=="p"){outside.push("Ngữ liệu trước câu hỏi chưa xác định được câu.");pendingIssue=true}return}if(b.kind==="issue"){cur.issues.push(b.text);return}if(b.kind==="table"){cur.context.push({type:"table",rows:b.rows});if(!b.rows.length||b.rows.some(r=>r.length!==b.rows[0].length))cur.issues.push("Bảng có ô gộp hoặc số cột không đồng nhất.");return}if(b.kind==="image"){cur.context.push({type:"image",src:b.src,alt:b.alt});return}}
 function handle(p){
  let s=p.text,st=trim(s);if(!st)return;if(/^[-–—\s]*HẾT[-–—\s.]*$/i.test(st)){finish();answersMode=true;return}
  const sec=phase(st);if(sec){finish();section=sec;answersMode=false;shared=null;return}
  if(/^(BẢNG\s+ĐÁP\s+ÁN|HƯỚNG DẪN CHẤM)/i.test(st)){finish();answersMode=true;outside.push("Bảng đáp án riêng chưa tự ghép; kiểm tra các câu chưa nhận diện được đáp án.");return}
  if(answersMode)return;
  if(/trả lời\s+câu\s+\d+/i.test(st)&&/^(?:Dựa vào|Căn cứ vào|Sử dụng|Cho)/i.test(st)){finish();const refs=st.slice(st.search(/trả lời\s+câu/i)).match(/câu\s*\d+/gi)||[],nums=refs.map(x=>Number(x.match(/\d+/)[0]));shared={numbers:nums,context:[],issues:[],pending:true};if(nums.length<2)shared.issues.push("Phạm vi câu hỏi dùng chung ngữ liệu chưa rõ.");return}
  const start=s.match(/^\s*Câu\s*(\d+)\s*[.:)]\s*/i);
  if(start){finish();cur={row:++seq,number:Number(start[1]),type:section||"mc",lesson:lesson.id,lessonTitle:lesson.title,term:lesson.term,grade:lesson.grade||12,stem:"",context:[],opts:["","","",""],marks:[],tf:[],key:"",explicit:false,guide:"",explanations:["","","",""],takeaway:"",pitfall:"",unit:"",difficulty:"Chưa phân loại",source,issues:[],last:"stem"};if(shared){shared.pending=false;if(shared.numbers.includes(cur.number)){cur.context=shared.context.map(x=>JSON.parse(JSON.stringify(x)));cur.issues.push(...shared.issues);if(!cur.context.length)cur.issues.push("Không đọc được ngữ liệu dùng chung.")}}if(pendingIssue){cur.issues.push("Có ngữ liệu trước câu này chưa xác định được liên kết. Sửa Word rồi nhập lại.");pendingIssue=false}s=s.slice(start[0].length);p={...p,text:s,marks:p.marks.map(i=>i-start[0].length).filter(i=>i>=0)};st=trim(s)}
  if(!cur){if(st){if(shared?.pending)shared.context.push({type:"text",text:st});else pre.push(st)}return}
  if(cur.type==="essay"){cur.stem+=(cur.stem?"\n":"")+st;return}
  let m=st.match(/^Đáp án\s*[:：]\s*(.*)$/i);
  if(m){cur.explicit=true;let raw=trim(m[1]);if(cur.type==="short"){const a=raw.match(/^([+−-]?(?:\d{1,3}(?: \d{3})+(?:[.,]\d+)?|\d+(?:[.,]\d+)?))(.*)$/);if(a){cur.key=a[1];cur.unit=a[2].trim().replace(/\.$/,"")}else cur.issues.push("Không nhận diện được đáp án số.")}else cur.key=raw.replace(/\.$/,"");cur.last="answer";return}
  m=st.match(/^Giải thích\s+([A-D])\s*[:：]\s*(.*)$/i);if(m){const i=m[1].toLowerCase().charCodeAt(0)-97;cur.explanations[i]=trim(m[2]);cur.last="reason"+i;return}
  m=st.match(/^(Kiến thức cần nhớ|Lỗi dễ mắc)\s*[:：]\s*(.*)$/i);if(m){cur.last=/kiến thức/i.test(m[1])?"takeaway":"pitfall";cur[cur.last]=trim(m[2]);return}
  m=st.match(/^(?:Hướng dẫn giải|Lời giải|Giải thích)\s*[:：]\s*(.*)$/i);if(m){cur.guide=trim(m[1]);cur.last="guide";return}
  if(cur.last==="guide"||cur.last==="takeaway"||cur.last==="pitfall"){cur[cur.last]+="\n"+st;return}
  if(cur.last.startsWith("reason")){cur.explanations[Number(cur.last.slice(6))]+="\n"+st;return}
  const re=cur.type==="tf"?pattTF:patt;re.lastIndex=0;const matches=cur.type==="short"?[]:[...s.matchAll(re)];
  // Không coi A/B/C/D ngẫu nhiên nằm trong một câu dẫn là phương án nếu giữa dòng chỉ có một dấu hiệu.
  const valid=matches.length&&(matches.length>1||matches[0].index===0||!trim(s.slice(0,matches[0].index)));
  if(valid){
   const pretext=trim(s.slice(0,matches[0].index));if(pretext){if(!cur.stem)cur.stem=pretext;else cur.context.push({type:"text",text:pretext})}
   for(let i=0;i<matches.length;i++){
    const a=matches[i],idx=a[1].toLowerCase().charCodeAt(0)-97,pos=a.index+a[0].indexOf(a[1]);let v=trim(s.slice(a.index+a[0].length,matches[i+1]?.index??s.length));
    if(cur.opts[idx])cur.issues.push("Phương án "+a[1]+" xuất hiện nhiều lần.");
    if(cur.type==="tf"){const k=v.match(/\s*\((Đúng|Sai)\)\s*$/i);if(k){cur.tf[idx]=k[1].toLowerCase()==="đúng";v=v.slice(0,k.index).trim()}else if(p.marks.includes(pos))cur.tf[idx]=true}
    else if(p.marks.includes(pos))cur.marks.push(idx);
    cur.opts[idx]=v;cur.last="opt"+idx;
   }
   return;
  }
  if(!cur.stem){cur.stem=st;return}
  if(cur.last==="guide"){cur.guide+="\n"+st;return}
  if(cur.last==="answer"){cur.issues.push("Nội dung sau đáp án chưa xác định: "+st.slice(0,120));return}
  if(cur.last.startsWith("opt")){cur.opts[Number(cur.last.slice(3))]+="\n"+st;return}
  cur.context.push({type:"text",text:st});
 }
 for(const b of blocks){if(b.kind==="p")handle(b);else addBlock(b)}finish();
 for(const r of rows){
  if(r.type==="mc"&&!r.explicit&&new Set(r.marks).size===1)r.key="ABCD"[r.marks[0]];
  if(r.type==="tf"&&!r.explicit&&[0,1,2,3].every(i=>typeof r.tf[i]==="boolean"))r.key=r.tf.map(x=>x?"Đ":"S").join(",");
  if(r.type==="mc"&&r.explicit&&r.marks.length&&(!r.marks.includes("ABCD".indexOf(r.key.toUpperCase()))||new Set(r.marks).size!==1))r.issues.push("Đáp án ghi và chữ cái gạch chân không khớp.");
  if(r.type==="essay")r.issues.push("Tự luận chưa có bộ chấm trong V14; lưu ở tài liệu nguồn, không công bố như câu trắc nghiệm.");
 }
 return {rows,notes:outside};
}
function toQuestion(r){
 if(r.issues?.length)throw Error(r.issues.join(" "));
 const q={lesson:r.lesson,lessonTitle:r.lessonTitle,term:r.term,grade:r.grade,type:r.type,stem:r.stem,context:r.context,guide:r.guide,explanations:r.explanations,takeaway:r.takeaway,pitfall:r.pitfall,source:r.source,unit:r.unit,key:r.key,difficulty:r.difficulty};
 if(r.type==="mc")q.options=r.opts;if(r.type==="tf")q.statements=r.opts;
 return g.BankV10.validate(q)
}
const template="PHẦN I. Trắc nghiệm nhiều lựa chọn\nCâu 1. [Nội dung câu hỏi]\nA. [Phương án A]\nB. [Phương án B]\nC. [Phương án C]\nD. [Phương án D]\nĐáp án: A\nGiải thích: [Vì sao đúng]\n\nPHẦN II. Trắc nghiệm đúng – sai\nCâu 1. Cho thông tin sau:\n[Ngữ liệu hoặc bảng số liệu]\na) [Nhận định] (Đúng)\nb) [Nhận định] (Sai)\nc) [Nhận định] (Đúng)\nd) [Nhận định] (Sai)\nGiải thích a: [Lí do]\nGiải thích b: [Lí do]\nGiải thích c: [Lí do]\nGiải thích d: [Lí do]\n\nPHẦN III. Trắc nghiệm trả lời ngắn\nCâu 1. [Câu hỏi tính toán, đơn vị và làm tròn]\nHướng dẫn giải: [Công thức, phép tính]\nĐáp án: 12,5 %";
g.WordImportV14={read,parse,textBlocks,toQuestion,template,paragraph};
})(window);
