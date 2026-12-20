/* V16: local extraction + conservative duplicate screening; no AI or answer guessing. */
(function(g){
'use strict';
const trim=x=>String(x??'').trim();
const fold=x=>trim(x).normalize('NFC').toLocaleLowerCase('vi').replace(/\s+/g,' ');
const heading=x=>fold(x).normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/g,'d').replace(/[^a-z0-9]/g,'');
const keyView=q=>q.type==='mc'?'ABCD'[q.key]:q.type==='tf'?q.key.map(v=>v?'Đ':'S').join(','):String(q.key);
const rawRow=(q,l,source,n)=>({row:n,number:n,lesson:q.lesson??l.id,lessonTitle:l.title,term:l.term||1,grade:l.grade||12,type:q.type||'mc',stem:trim(q.stem),opts:Array.from({length:4},(_,j)=>trim((q.options||q.statements||q.opts||[])[j])),context:Array.isArray(q.context)?q.context:[],key:q.type==='mc'&&typeof q.key==='number'?'ABCD'[q.key]:q.type==='tf'&&Array.isArray(q.key)&&q.key.every(x=>typeof x==='boolean')?q.key.map(x=>x?'Đ':'S').join(','):trim(q.key),guide:trim(q.guide),explanations:Array.from({length:4},(_,i)=>trim(q.explanations?.[i])),takeaway:trim(q.takeaway),pitfall:trim(q.pitfall),unit:trim(q.unit),difficulty:q.difficulty||'Chưa phân loại',source:trim(q.source)||source,issues:[]});
function parseCSV(text){
 const first=text.split(/\r?\n/).find(x=>x.trim())||'', sep=['\t',';',','].map(c=>[c,first.split(c).length]).sort((a,b)=>b[1]-a[1])[0][0];
 let rows=[],row=[],v='',quoted=false;
 for(let i=0;i<text.length;i++){let c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){v+='"';i++}else quoted=!quoted}
 else if(!quoted&&c===sep){row.push(v);v=''}else if(!quoted&&(c==='\n'||c==='\r')){if(c==='\r'&&text[i+1]==='\n')i++;row.push(v);rows.push(row);row=[];v=''}else v+=c}
 if(quoted)throw Error('CSV có dấu ngoặc kép chưa đóng.');if(v||row.length){row.push(v);rows.push(row)}return rows;
}
const aliases={stem:['cauhoi','question','stem','noidungcauhoi','questiontext','noidung','cauhoi1'],type:['dang','type','loaicauhoi','dangcauhoi'],key:['dapan','answer','key','correctanswer','dapandung','phuongan dung','correctoption','answerkey'],lesson:['bai','lesson','sobai','machude'],title:['tenbaichude','tenbai','chude','topic'],grade:['khoi','grade','lop'],difficulty:['mucdo','difficulty','level'],a:['aa','a','phuongana','dapan a','optiona','option1','nhan dinh a','answer1'],b:['bb','b','phuonganb','dapan b','optionb','option2','nhan dinh b','answer2'],c:['cc','c','phuonganc','dapan c','optionc','option3','nhan dinh c','answer3'],d:['dd','d','phuongand','dapan d','optiond','option4','nhan dinh d','answer4'],guide:['huongdangiai','loigiai','giaithich','explanation','guide','solution'],unit:['donvi','unit'],context:['ngulieu','context','thongtin'],table:['bangsolieu','table'],image:['urlanh','image','imageurl'],source:['nguon','source'],takeaway:['kienthuccan nho','takeaway'],pitfall:['loidemac','pitfall'],r0:['giaithichaa','giaithicha','explanationa'],r1:['giaithichbb','giaithichb','explanationb'],r2:['giaithichcc','giaithichc','explanationc'],r3:['giaithichdd','giaithichd','explanationd']};
for(const k in aliases)aliases[k]=aliases[k].map(heading);
function inferType(v,opts,key){const k=heading(v);if(['tf','2','dungsai','tracnghiemdungsai'].includes(k))return'tf';if(['short','3','traloingan','tracnghiemtraloingan'].includes(k))return'short';if(['mc','1','nhieuluachon','tracnghiemnhieuluachon','multiplechoice'].includes(k))return'mc';if(v)return v;if(opts.some(Boolean))return /^(?:[ĐDS]|đúng|sai|true|false)(?:[ ,;|/]*(?:[ĐDS]|đúng|sai|true|false)){3}$/i.test(key)?'tf':'mc';return 'short'}
function spreadsheet(rows,l,source){
 let ix=-1,map={};for(let i=0;i<Math.min(30,rows.length);i++){const h=rows[i].map(heading);const m=Object.fromEntries(Object.entries(aliases).map(([k,a])=>[k,h.findIndex(x=>a.includes(x))]));if(m.stem>=0&&(m.key>=0||m.a>=0)){ix=i;map=m;break}}
 if(ix<0)throw Error('Không tìm thấy cột Câu hỏi và Đáp án/phương án. Dùng mẫu Excel hoặc dán văn bản.');
 const out=[];
 for(let i=ix+1;i<rows.length;i++){
  let a=rows[i];if(!a.some(x=>trim(x)))continue;const get=k=>trim(a[map[k]]);let opts=['a','b','c','d'].map(get),type=inferType(get('type'),opts,get('key')),context=[],issues=[];
  if(get('context'))context.push({type:'text',text:get('context')});
  if(get('table'))context.push({type:'table',rows:get('table').split(/\r?\n/).filter(trim).map(s=>s.split(s.includes('\t')?'\t':'|').map(trim))});
  if(get('image'))context.push({type:'image',src:get('image'),alt:'Hình minh hoạ theo tệp'});
  let dest=l, b=get('lesson'),gr=get('grade');if(b){const list=g.CurriculumV13.lessons.filter(x=>(!gr||x.grade===Number(gr))&&(String(x.id)===b||String(x.number)===b||fold(x.title)===fold(get('title'))));if(list.length===1)dest=list[0];else if(String(l.id)!==b&&String(l.number)!==b)issues.push('Không xác định được bài trong cột Bài: '+b+'. Chọn bài đích và xác nhận.')}
  let q={type,stem:get('stem'),opts,key:get('key'),guide:get('guide'),unit:get('unit'),context,difficulty:get('difficulty')||'Chưa phân loại',source:get('source')||source,takeaway:get('takeaway'),pitfall:get('pitfall'),explanations:['r0','r1','r2','r3'].map(get)};
  let r=rawRow(q,dest,source,i+1);r.issues=issues;out.push(r)
 }return out;
}
function jsonRows(data,l,source){
 const a=Array.isArray(data)?data:data?.questions;if(!Array.isArray(a))throw Error('JSON cần mảng questions hoặc mảng câu hỏi.');
 return a.map((q,i)=>{if(!q||typeof q!=='object')throw Error('Câu '+(i+1)+' không hợp lệ.');let dest=q.lesson!=null?g.CurriculumV13.byId[Number(q.lesson)]:null;
 if(q.lesson==null&&!Array.isArray(data)&&(data.grade!=null||data.number!=null)){const matches=g.CurriculumV13.lessons.filter(x=>x.kind==='lesson'&&x.grade===Number(data.grade)&&String(x.number)===String(data.number));if(matches.length===1)dest=matches[0];else{const r=rawRow({...q,lesson:l.id},l,source,i+1);r.issues.push('Không xác định được khối/bài của gói JSON. Kiểm tra bài đích.');return r}}
 if(q.lesson!=null&&!dest&&Number(q.lesson)!==0){let r=rawRow({...q,lesson:l.id},l,source,i+1);r.issues.push('Bài trong JSON chưa tồn tại: '+q.lesson);return r}
 return rawRow({...q,lesson:undefined},dest||l,source,i+1)});
}
// Recognise explicit compact answer lists only if each number maps to a unique MC question.
function textRows(text,l,source){
 let raw=String(text||'').replace(/^\uFEFF/,'').replace(/\r/g,'');
 let lines=raw.split('\n').map(s=>s.replace(/^\s*(\d{1,4})\s*[.)]\s+(?=\p{L})/u,'Câu $1. '));
 // Normalize common single-line markers; keep options and question numbers.
 let out=g.WordImportV14.parse(g.WordImportV14.textBlocks(lines.join('\n')),l,source);
 let answerPart=raw.match(/(?:BẢNG\s+ĐÁP\s+ÁN|ĐÁP\s+ÁN\s*(?:THAM\s+KHẢO|TRẮC\s+NGHIỆM)|HẾT)[\s\S]*$/i)?.[0]||'';
 if(answerPart){
  let map=new Map();for(let m of answerPart.matchAll(/(?:^|[\s;|,])(?:Câu\s*)?(\d{1,4})\s*[.):-]?\s*([ABCD])(?=\s|[;|,.]|$)/gim)){let n=Number(m[1]),k=m[2].toUpperCase();if(map.has(n)&&map.get(n)!==k)map.set(n,'!');else map.set(n,k)}
  for(const r of out.rows){let k=map.get(r.number);if(!k||r.type!=='mc'||out.rows.filter(x=>x.type==='mc'&&x.number===r.number).length!==1)continue;
   if(k==='!'||r.key&&r.key.toUpperCase()!==k)r.issues.push('Đáp án trong bảng cuối tệp không nhất quán.');else if(!r.key){r.key=k;r.reviewRequired=true}}
 }
 return out;
}
function script(url){return new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=url;s.onload=resolve;s.onerror=()=>{s.remove();reject(Error('Không tải được thư viện nhận dạng. Kiểm tra mạng hoặc dùng Word/JSON.'))};document.head.append(s)})}
let pdfLib=null,ocrWorker=null;
async function ocr(image,progress){
 if(!g.Tesseract)await script('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js');
 if(!ocrWorker)ocrWorker=await g.Tesseract.createWorker('vie+eng',1,{logger:m=>{if(m.status==='recognizing text')progress('OCR '+Math.round(m.progress*100)+'%')}});
 const result=await ocrWorker.recognize(image);return result.data.text;
}
async function readPDF(file,useOCR,progress){
 if(!pdfLib){pdfLib=await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.mjs');pdfLib.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.mjs'}
 const task=pdfLib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,enableXfa:false});
 const doc=await task.promise;let pages=[],scanned=0;
 try{if(doc.numPages>50)throw Error('PDF trên 50 trang. Hãy chia tệp nhỏ hơn.');
  for(let i=1;i<=doc.numPages;i++){
   progress('PDF trang '+i+'/'+doc.numPages);
   const page=await doc.getPage(i),content=await page.getTextContent(),items=content.items.filter(x=>typeof x.str==='string');
   let rows=[],row='',lastY=null;for(const x of items){const y=x.transform?.[5];if(lastY!==null&&Math.abs(y-lastY)>4){rows.push(row.trim());row=''}row+=(row?' ':'')+x.str;if(x.hasEOL){rows.push(row.trim());row='';lastY=null}else lastY=y}
   if(row.trim())rows.push(row.trim());let text=rows.join('\n');
   if(text.replace(/\s/g,'').length<35){scanned++;if(!useOCR)throw Error('Trang '+i+' là ảnh scan hoặc ít chữ. Bật OCR hoặc chuyển thành văn bản trước.');let viewport=page.getViewport({scale:2}),canvas=document.createElement('canvas');canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;text=await ocr(canvas,progress);canvas.width=canvas.height=1}
   pages.push(text);page.cleanup()
  }return {text:pages.join('\n'),scanned};
 }finally{await doc.destroy()}
}
async function stopOCR(){if(ocrWorker){try{await ocrWorker.terminate()}finally{ocrWorker=null}}}
async function readFile(file,l,io,useOCR,progress=()=>{}){
 if(file.size>30*1024*1024)throw Error('Tệp vượt 30 MB. Hãy chia nhỏ.');
 let ext=file.name.split('.').pop().toLowerCase(),rows=[],notes=[],raw='';
 if(ext==='docx'){let b=await g.WordImportV14.read(file,io.unzip);let result=g.WordImportV14.parse(b,l,file.name);rows=result.rows;notes=result.notes;raw=b.filter(x=>x.kind==='p').map(x=>x.text).join('\n')}
 else if(ext==='xlsx'){for(const s of await io.read(file)){try{rows.push(...spreadsheet(s.rows,l,file.name+' / '+s.name))}catch(e){notes.push(s.name+': '+e.message)}}}
 else if(ext==='csv'||ext==='tsv'){raw=await file.text();rows=spreadsheet(parseCSV(raw),l,file.name)}
 else if(ext==='json'){let d=JSON.parse(await file.text());rows=jsonRows(d,l,file.name);if(d.theory)notes.push('Gói có lí thuyết: dùng chức năng Nhập gói JSON để giữ học liệu.')}
 else if(ext==='txt'){raw=await file.text();let result=textRows(raw,l,file.name);rows=result.rows;notes=result.notes}
 else if(ext==='pdf'||['png','jpg','jpeg','webp'].includes(ext)){
   if(ext==='pdf'){const r=await readPDF(file,useOCR,progress);raw=r.text;}else{if(!useOCR)throw Error('Bật OCR để nhận dạng ảnh.');raw=await ocr(file,progress)}
   const result=textRows(raw,l,file.name);rows=result.rows;notes=[...result.notes,'PDF/ảnh: chữ được trích xuất, chưa tự gắn bảng/biểu đồ/bản đồ; so sánh với tệp gốc và bổ sung ngữ liệu trước khi chọn.'];
   rows.forEach(r=>r.reviewRequired=true)
 }else throw Error('Định dạng chưa hỗ trợ. .doc/.xls cũ: lưu lại thành .docx/.xlsx.');
 if(!rows.length)notes.push('Không nhận diện được câu; kiểm tra văn bản trích xuất hoặc dùng mẫu Word.');
 return {rows,notes,raw};
}
function answerSignature(q){
 if(q.type==='mc')return g.BankV10.normal(q.options?.[q.key]);
 if(q.type==='tf')return JSON.stringify((q.statements||[]).map((s,i)=>[g.BankV10.normal(s),q.key[i]]).sort((a,b)=>a[0].localeCompare(b[0])));
 return JSON.stringify([q.key,fold(q.unit)]);
}
const tokens=s=>new Set(fold(s).match(/[\p{L}\p{N}]+/gu)||[]);
const inter=(a,b)=>{let n=0;for(const x of a)if(b.has(x))n++;return n};
const jacc=(a,b)=>{const n=inter(a,b);return n/(a.size+b.size-n||1)};
const masked=s=>fold(s).replace(/\d+(?:[.,]\d+)*/g,'#');
function content(q,numbers=false){
 let normal=numbers?masked:fold;
 let c=(q.context||[]).map(b=>b.type==='text'?normal(b.text):b.type==='table'?JSON.stringify(b.rows.map(r=>r.map(normal))):b.type==='chart'?JSON.stringify(b.series):b.type==='image'?'@image:'+String(b.src||''):'').join('|');
 return normal(q.stem)+'|'+c;
}
function features(q){let c=content(q);return {stem:tokens(q.stem),ctx:tokens(c.replace(/@image:[^|]*/g,'@image')),opt:tokens((q.options||q.statements||[]).join(' ')),masked:content(q,true),hasMedia:(q.context||[]).some(b=>b.type==='image'||b.type==='chart'),content:c}}
function index(entries){
 const exact=new Map(),items=[],byType=new Map();
 function add(item){const q=item.q;if(!q?.stem)return;const fp=g.BankV10.fingerprint(q);if(!exact.has(fp))exact.set(fp,[]);exact.get(fp).push(item);const entry={...item,f:features(q)};items.push(entry);if(!byType.has(q.type))byType.set(q.type,[]);byType.get(q.type).push(entry)}
 for(const item of entries)add(item);
 function check(q){
  const same=exact.get(g.BankV10.fingerprint(q))||[];
  if(same.length){const s=answerSignature(q),conflict=same.find(x=>answerSignature(x.q)!==s);return {kind:conflict?'conflict':'duplicate',match:conflict||same[0],score:1}}
  const f=features(q);let best=null;for(const e of byType.get(q.type)||[]){
   const b=e.f;let score=0,kind='near';if(!f.hasMedia&&!b.hasMedia&&f.masked===b.masked&&f.content!==b.content&&/\d/.test(f.content)){score=.99;kind='variant'}
   else if(f.stem.size>=5&&b.stem.size>=5){const stem=jacc(f.stem,b.stem);if(stem<.70)continue;const cs=jacc(f.ctx,b.ctx),os=f.opt.size&&b.opt.size?jacc(f.opt,b.opt):1;score=.55*stem+.25*cs+.20*os;if(stem===1&&cs>.94)score=Math.max(score,.86);if(score<.82)continue}
   if(score&&(!best||score>best.score))best={kind,match:e,score}
  }return best||{kind:'new'}
 }
 return {add,check}
}
g.ImportV16={parseCSV,spreadsheet,jsonRows,textRows,rawRow,readFile,stopOCR,index,answerSignature,keyView};
})(window);
