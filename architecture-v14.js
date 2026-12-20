/* V14: cấu trúc chung THPT, mở rộng không đổi mã câu hỏi/lớp 12 đã tồn tại. */
(function(g){
"use strict";
const C=g.CurriculumV13,base=C.lessons.slice();
for(const l of base){l.grade=12;l.kind="lesson";l.number=l.id}
const gradeNames={10:"Địa lí đại cương",11:"Địa lí thế giới",12:"Địa lí Việt Nam"};
const categories={mid1:"Giữa học kì I",end1:"Cuối học kì I",mid2:"Giữa học kì II",end2:"Cuối học kì II",tn:"Ôn luyện tốt nghiệp",hsg:"Bồi dưỡng học sinh giỏi",other:"Luyện tập tổng hợp"};
const groups={lesson:"Bài học",special:"Chuyên đề học tập",advanced:"Chuyên đề HSG",graduation:"Chuyên đề tốt nghiệp"};
function clean(s,n){return String(s||"").trim().slice(0,n)}
function topic(d,id){
 const n=Number(id),grade=Number(d.grade),term=Number(d.term)||1,kind=d.kind;
 if(!Number.isInteger(n)||n<1000||n>999999999||![10,11,12].includes(grade)||![1,2].includes(term)||!Object.hasOwn(groups,kind)||!clean(d.title,120))return null;
 return {id:n,grade,term,kind,number:clean(d.number,30),title:clean(d.title,120),part:kind==="lesson"?"g"+grade:kind,group:clean(d.group,80)||(kind==="lesson"?gradeNames[grade]:groups[kind]),links:Array.isArray(d.links)?[...new Set(d.links.map(Number).filter(x=>Number.isInteger(x)&&x>0&&x!==n))].slice(0,100):[],target:Number.isInteger(Number(d.target))&&Number(d.target)>0?Math.min(500,Number(d.target)):0};
}
function register(pub){
 C.lessons.splice(0,C.lessons.length,...base);for(const k of Object.keys(C.byId))if(Number(k)>=1000)delete C.byId[k];
 for(const [k,d] of Object.entries(pub||{})){const m=k.match(/^b(\d+)$/);if(!m||!d?.meta)continue;const l=topic(d.meta,Number(m[1]));if(l){C.byId[l.id]=l;C.lessons.push(l)}}
 C.lessons.sort((a,b)=>a.grade-b.grade||a.kind.localeCompare(b.kind)||String(a.number).localeCompare(String(b.number),"vi",{numeric:true})||a.id-b.id);
}
function label(id,full=false){const l=C.byId[id];if(!l)return Number(id)===0?"Đề tổng hợp":"Bài "+id;return (full?"Lớp "+l.grade+" · ":"")+(l.kind==="lesson"?"Bài":l.kind==="special"?"Chuyên đề":l.kind==="graduation"?"Ôn TN":"HSG")+(l.number?" "+l.number:"")}
function title(id){const l=C.byId[id];return l?label(id,true)+". "+l.title:label(id,true)}
function newId(){const a=new Uint32Array(1);crypto.getRandomValues(a);return 1000+(a[0]%999998000)}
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
g.ArchV14={gradeNames,categories,groups,topic,register,label,title,newId,hasNote,safeLink,youtube,safeImage,imageFile,publicSets};
})(window);
