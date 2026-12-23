/* V19.9: shared skill topics, static base + teacher published overrides. */
(function(g){'use strict';
const groups=['calc-general','calc-nature','calc-population','calc-economy','units'];
let data={formulas:[],questions:[]},loading=null,ready=false;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function merge(base,updated){const m=new Map((base||[]).map(x=>[x.id,x]));for(const x of updated||[])if(x&&x.id)m.set(x.id,x);return [...m.values()].filter(x=>!x.hidden)}
function update(v){data={formulas:merge(data.formulas,v.formulas),questions:merge(data.questions,v.questions)};}
function ensure(done){if(ready)return;if(loading)return;
 loading=(async()=>{try{const r=await fetch('./cong-thuc-v197.json?v=19.9',{cache:'no-cache',credentials:'same-origin'});if(!r.ok)throw Error('HTTP '+r.status);update(await r.json());ready=true;done?.();}catch(e){console.warn('Skills base unavailable',e);ready=true;done?.();return}
 try{const mod=await import('./firebase-connect.js?v=19.9');const c=mod.connect('skills199-student');const ref=c.F.doc(c.firestore,'dia12V13Theory','skills197-library');const snap=await c.F.getDoc(ref);if(snap.exists()){const v=JSON.parse(snap.data().payload||'{}');update(v);done?.()}}catch(e){console.info('Skills: using static base',e.message)}
 })();}
function panel(group){if(!groups.includes(group))return '';
 const fs=data.formulas.filter(x=>x.group===group),qs=data.questions.filter(x=>x.group===group);
 let html='<section class="panel stack v199-integrated"><h2>Công thức và ví dụ theo chủ đề ('+fs.length+')</h2><p class="muted">Học công thức và ví dụ, sau đó tự kiểm tra bài tập ngay trong chủ đề. Nội dung bổ sung do giáo viên công bố sẽ được cập nhật tại đây.</p>';
 if(!ready)html+='<p>Đang tải công thức…</p>';
 else html+=fs.map((x,i)=>'<details class="v199-formula" '+(i<3?'open':'')+'><summary><strong>'+esc(x.title)+'</strong> <span class="muted">'+esc(x.level||'')+'</span></summary><div class="v199-math">'+esc(x.formula)+'</div><p><b>Đơn vị:</b> '+esc(x.unit||'Theo đề')+'</p>'+(x.conditions?'<p><b>Lưu ý:</b> '+esc(x.conditions)+'</p>':'')+(x.example?'<p><b>Ví dụ:</b> '+esc(x.example)+'</p>':'')+(x.answer?'<p><b>Kết quả:</b> '+esc(x.answer)+'</p>':'')+'</details>').join('');
 html+='<h2>Bài tập vận dụng theo chủ đề ('+qs.length+')</h2>';
 if(ready&&!qs.length)html+='<p class="muted">Chưa có bài tập bổ sung. Giáo viên có thể nhập câu hỏi từ trang quản trị.</p>';
 else html+=qs.map((x,i)=>'<details class="v199-exercise"><summary><b>Câu '+(i+1)+'.</b> '+esc(x.stem||x.title)+'</summary>'+(Array.isArray(x.options)&&x.options.length?'<p>'+x.options.map((o,j)=>String.fromCharCode(65+j)+'. '+esc(o)).join('　')+'</p>':'')+'<div class="v199-answer"><b>Đáp án:</b> '+esc(x.answer??x.key)+'<p><b>Hướng dẫn:</b> '+esc(x.guide||'')+'</p></div></details>').join('');
 return html+'</section>';
}
const style=document.createElement('style');style.textContent='.v199-integrated details{border:1px solid #d9e9e3;border-radius:9px;padding:12px 15px;margin:9px 0;background:#fff}.v199-integrated summary{cursor:pointer;line-height:1.55}.v199-math{background:#eaf5f0;padding:12px;margin:12px 0;font-size:1.05rem;font-weight:600;white-space:pre-wrap}.v199-answer{background:#f0f7f3;padding:10px;margin:12px 0;border-radius:8px}.v199-integrated h2{margin-top:20px}';document.head.appendChild(style);
g.SkillIntegrated199={ensure,panel,count:id=>data.questions.filter(x=>x.group===id).length};
})(window);
