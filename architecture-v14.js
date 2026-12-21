/* V14: cấu trúc chung THPT, mở rộng không đổi mã câu hỏi/lớp 12 đã tồn tại. */
(function(g){
"use strict";
const C=g.CurriculumV13,base=C.lessons.slice(),framework=g.UpperSchoolFramework?.lessons||[];
for(const l of base){l.grade=12;l.kind=l.kind||"lesson";l.number=l.number??l.id}
const gradeNames={10:"Địa lí đại cương",11:"Địa lí thế giới",12:"Địa lí Việt Nam"};
const categories={mid1:"Giữa học kì I",end1:"Cuối học kì I",mid2:"Giữa học kì II",end2:"Cuối học kì II",tn:"Ôn luyện tốt nghiệp",hsg:"Bồi dưỡng học sinh giỏi",other:"Luyện tập tổng hợp"};
const groups={lesson:"Bài học",special:"Chuyên đề học tập",advanced:"Chuyên đề HSG",graduation:"Chuyên đề tốt nghiệp"};
function clean(s,n){return String(s||"").trim().slice(0,n)}
function topic(d,id){
 const n=Number(id),grade=Number(d.grade),term=Number(d.term)||1,kind=d.kind;
 if(!Number.isInteger(n)||n<1000||n>999999999||![10,11,12].includes(grade)||![1,2].includes(term)||!Object.hasOwn(groups,kind)||!clean(d.title,120))return null;
 return {id:n,grade,term,kind,number:clean(d.number,30),title:clean(d.title,120),part:kind==="lesson"?"g"+grade:kind,group:clean(d.group,80)||(kind==="lesson"?gradeNames[grade]:groups[kind]),links:Array.isArray(d.links)?[...new Set(d.links.map(Number).filter(x=>Number.isInteger(x)&&x>0&&x!==n))].slice(0,100):[],target:Number.isInteger(Number(d.target))&&Number(d.target)>0?Math.min(500,Number(d.target)):0};
}
function lessonNumber(v){const m=String(v??"").trim().match(/^(?:Bài\s*)?0*(\d+)$/i);return m?Number(m[1]):null}
function register(pub){
 C.lessons.splice(0,C.lessons.length,...base.map(l=>({...l,aliases:[],links:l.links||[]})));for(const k of Object.keys(C.byId))if(Number(k)>=1000)delete C.byId[k];for(const l of C.lessons)C.byId[l.id]=l;
 const legacy=[],used=new Set(base.map(l=>l.id));
 for(const [k,d] of Object.entries(pub||{})){const m=k.match(/^b(\d+)$/);if(!m||!d?.meta)continue;const l=topic(d.meta,Number(m[1]));if(l){legacy.push({l,d});used.add(l.id)}}
 const matched=new Set();
 // Merge old published topics only when grade/kind and the title identify the
 // same curriculum item. A similarly numbered but different topic stays separate.
 const fold=v=>String(v||'').normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/gi,'d').toLowerCase().replace(/^(?:bai|chuyen de)\s*[0-9.]+\s*[:.\-–]?\s*/, '').replace(/[^a-z0-9]/g,'');
 const specialNumber=v=>String(v||'').trim().replace(/^chuyên đề\s*/i,'').replace(/,/g,'.');
 for(const l of C.lessons.filter(x=>x.curriculum12)){
  if(l.kind==='special'&&legacy.some(({l:o})=>o.id===l.id&&(o.grade!==12||o.kind!=='special'||fold(o.title)!==fold(l.title)))){
   delete C.byId[l.id];let id=l.id+10000000;while(used.has(id))id+=10000000;l.id=id;used.add(id);C.byId[id]=l;
  }
  const found=legacy.filter(({l:o})=>o.grade===12&&o.kind===l.kind&&(o.id===l.id||(fold(o.title)===fold(l.title)&&(l.kind==='lesson'?lessonNumber(o.number)===l.number:!o.number||[String(l.number),String(l.number).split('.')[1]].includes(specialNumber(o.number))))));
  found.sort((a,b)=>Number(hasNote(b.d))-Number(hasNote(a.d))||a.l.id-b.l.id);
  const existing=found[0]?.l;
  l.aliases=found.map(x=>x.l.id).filter(id=>id!==l.id);l.legacyIds=found.map(x=>x.l.id);l.target=existing?.target||0;l.links=existing?.links||[];
  for(const {l:o} of found){matched.add(o.id);if(o.id!==l.id)C.byId[o.id]={...l,id:o.id,canonicalId:l.id,aliases:[l.id,...l.aliases.filter(id=>id!==o.id)]}}
 }

 for(const f of framework){
  const found=legacy.filter(({l})=>l.kind==="lesson"&&l.grade===f.grade&&lessonNumber(l.number)===f.number);
  found.sort((a,b)=>Number(hasNote(b.d))-Number(hasNote(a.d))||Number(b.l.id===f.id)-Number(a.l.id===f.id)||a.l.id-b.l.id);
  let primary=found[0]?.l.id??f.id;
  if(!found.length&&used.has(primary)){primary+=10000000;while(used.has(primary))primary+=10000000}
  const all=[...new Set([primary,...found.map(x=>x.l.id),...(!used.has(f.id)||found.some(x=>x.l.id===f.id)?[f.id]:[])])];
  found.forEach(x=>matched.add(x.l.id));
  const l={...f,id:primary,frameworkId:f.id,aliases:all.filter(x=>x!==primary),legacyIds:found.map(x=>x.l.id),target:found[0]?.l.target||0,links:[]};
  C.lessons.push(l);for(const id of all){C.byId[id]=id===primary?l:{...l,id,canonicalId:primary,aliases:all.filter(x=>x!==id)};used.add(id)}
 }
 for(const {l} of legacy)if(!matched.has(l.id)){C.byId[l.id]=l;C.lessons.push(l)}
 C.lessons.sort((a,b)=>a.grade-b.grade||(a.kind==="lesson"?0:1)-(b.kind==="lesson"?0:1)||a.kind.localeCompare(b.kind)||String(a.number).localeCompare(String(b.number),"vi",{numeric:true})||a.id-b.id);
}
function primary(id){const l=C.byId[Number(id)];return l?.canonicalId?C.byId[l.canonicalId]:l}
// V17: grade is assigned by the roster, never by selected question filters.
function rosterGrade(value){
 const raw=String(value??'').normalize('NFD').replace(/\p{M}/gu,'').toUpperCase().replace(/[^A-Z0-9_]/g,'');
 const name=raw.replace(/^LOP/,'');
 const m=name.match(/^L?(10|11|12)(?=[A-Z_]|$)/);
 return m?Number(m[1]):12; // existing A9/12A9 keys are legacy grade 12
}
function regularLesson(l,g){return !!(l&&l.grade===Number(g)&&l.kind==='lesson'&&!l.practice)}
function regularQuestions(qs,g,root=id=>id){
 const seen=new Set();return qs.filter(q=>{const l=primary(q.lesson),id=root(q.id);if(!regularLesson(l,g)||seen.has(id))return false;seen.add(id);return true});
}
function questionGrade(q){const l=primary(q?.lesson);return l?.grade??([10,11,12].includes(Number(q?.grade))?Number(q.grade):q&&Number(q.lesson)>=0&&Number(q.lesson)<1000?12:null)}
function findLesson(grade,number){return C.lessons.find(l=>l.kind==="lesson"&&l.grade===Number(grade)&&lessonNumber(l.number)===lessonNumber(number))}
function idsFor(id,withLinks=true){const l=primary(id);if(!l)return [Number(id)];const all=new Set([l.id,...(l.aliases||[])]);if(withLinks)for(const link of l.links||[]){const next=primary(link);if(next&&["lesson","special"].includes(next.kind)&&!next.practice)for(const n of idsFor(next.id,false))all.add(n)}return [...all]}
function related(id){
 const l=primary(id);if(!l)return [];
 if(l.grade===12&&l.kind==="lesson")return C.lessons.filter(x=>x.framework&&!x.practice&&x.related12?.includes(l.id));
 if(l.framework)return (l.related12||[]).map(n=>C.byId[n]).filter(Boolean);
 return [];
}
function resolveLesson(value,grade,title,fallback){
 const val=String(value??"").trim(),explicit=String(grade??"").trim(),num=lessonNumber(val),gNum=explicit?Number(explicit):fallback?.grade;
 if(explicit&&![10,11,12].includes(gNum))throw Error("Khối phải là 10, 11 hoặc 12.");
 const specNo=val.replace(/^chuyên đề\s*/i,'').replace(',','.');
 if(gNum===12&&/^12\.[123]$/.test(specNo)){
  const spec=C.lessons.find(l=>l.grade===12&&l.kind==='special'&&String(l.number)===specNo);
  if(spec){if(fallback&&fallback.id!==spec.id&&primary(fallback.id)?.id!==spec.id)throw Error("Chuyên đề không khớp bài đích.");return spec}
 }
 if(val==="0"){if(fallback?.id===0||!fallback)return {id:0,title:"Đề tổng hợp",grade:gNum||12,term:1};throw Error("Mã đề tổng hợp không khớp bài đích.")}
 if(num>=1000){const hit=primary(num);if(!hit)throw Error("Mã bài không tồn tại: "+val);if(explicit&&hit.grade!==gNum)throw Error("Mã bài và khối không khớp.");return hit}
 if(!val&&!title){if(!fallback)throw Error("Thiếu bài đích.");if(explicit&&fallback.grade!==gNum)throw Error("Khối không khớp bài đích.");return fallback}
 if(![10,11,12].includes(gNum))throw Error("Thiếu cột Khối. Số bài có thể trùng giữa lớp 10, 11 và 12.");
 const fold=t=>String(t||"").trim().normalize("NFC").toLocaleLowerCase("vi").replace(/\s+/g," ");
 let result=num!==null?findLesson(gNum,num):null;
 if(result&&title&&fold(title)!==fold(result.title)){const named=C.lessons.filter(l=>l.grade===gNum&&fold(l.title)===fold(title));if(named.length===1&&named[0].id!==result.id||C.lessons.some(l=>l.grade!==gNum&&fold(l.title)===fold(title)))throw Error("Số bài, tên bài hoặc khối không khớp.")}
 if(!result&&title){const named=C.lessons.filter(l=>l.grade===gNum&&fold(l.title)===fold(title));if(named.length===1)result=named[0]}
 if(!result)throw Error("Không xác định được bài "+val+" của lớp "+gNum+".");
 return result;
}
function label(id,full=false){const l=C.byId[id];if(!l)return Number(id)===0?"Đề tổng hợp":"Bài "+id;return (full?"Lớp "+l.grade+" · ":"")+(l.kind==="lesson"?"Bài":l.kind==="special"?"Chuyên đề":l.kind==="graduation"?"Ôn TN":"HSG")+(l.number?" "+l.number:"")}
function title(id){const l=C.byId[id];return l?label(id,true)+". "+l.title:label(id,true)}
function newId(){const a=new Uint32Array(1);let id;do{crypto.getRandomValues(a);id=1000+(a[0]%999998000)}while(C.byId[id]);return id}
function hasNote(n){return !!(n&&(String(n.text||"").trim()||n.image||n.video||n.game||String(n.essayText||"").trim()))}
function safeLink(s){try{const u=new URL(String(s||"").trim());return u.protocol==="https:"&&!u.username&&!u.password?u.href:""}catch{return ""}}
function youtube(s){try{const u=new URL(safeLink(s)),host=u.hostname.toLowerCase(),p=u.pathname.split("/").filter(Boolean);let id=host==="youtu.be"?p[0]:["youtube.com","www.youtube.com","m.youtube.com","youtube-nocookie.com","www.youtube-nocookie.com"].includes(host)?(u.searchParams.get("v")||(["shorts","embed","live"].includes(p[0])?p[1]:"")):"";return /^[A-Za-z0-9_-]{11}$/.test(id||"")?id:""}catch{return ""}}
function safeImage(s){s=String(s||"").trim();if(/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(s)&&s.length<=120000)return s;return safeLink(s)}
async function imageFile(file,max=105000){
 if(!file||!/^image\/(?:png|jpeg|webp)$/.test(file.type)||file.size>12*1024*1024)throw Error("Chọn PNG, JPG hoặc WebP dưới 12 MB.");
 const src=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>rej(Error("Không đọc được ảnh"));r.readAsDataURL(file)});
 if(src.length<=max)return src;
 const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(Error("Ảnh không hợp lệ"));i.src=src});
 for(const size of [1800,1500,1200,1000]){const ratio=Math.min(1,size/Math.max(img.width,img.height)),canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(img.width*ratio));canvas.height=Math.max(1,Math.round(img.height*ratio));const ctx=canvas.getContext("2d");ctx.fillStyle="white";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);for(const q of [.88,.78,.68,.58]){const v=canvas.toDataURL("image/webp",q);if(v.length<=max&&v.startsWith("data:image/webp"))return v}}
 throw Error("Ảnh quá lớn để lưu rõ trên hệ thống. Hãy nén/tách ảnh hoặc dùng đường dẫn HTTPS.");
}
function publicSets(pub){return Object.entries(pub||{}).filter(([k,n])=>k.startsWith("e-")&&n?.kind==="set"&&n.active!==false&&Array.isArray(n.queue)&&Object.hasOwn(categories,n.category)).map(([id,n])=>({...n,id})).sort((a,b)=>(b.updated||0)-(a.updated||0))}
g.ArchV14={rosterGrade,regularLesson,regularQuestions,questionGrade,gradeNames,categories,groups,topic,register,label,title,newId,hasNote,safeLink,youtube,safeImage,imageFile,publicSets,lessonNumber,primary,findLesson,idsFor,related,resolveLesson};
register({});
})(window);
