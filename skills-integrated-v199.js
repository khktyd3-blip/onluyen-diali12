/* V19.9: shared skill topics, static base + teacher published overrides. */
(function(g){'use strict';
const groups=['calc-general','calc-nature','calc-population','calc-economy','units'];
let data={formulas:[],questions:[]},loading=null,ready=false;
const attempts=new Map();
const normalize=s=>String(s??'').trim().replace(/\s/g,'').replace(',','.');
function isCorrect(input,expected){const a=normalize(input),b=normalize(expected);if(!a)return false;const n=Number(a),m=Number(b);return Number.isFinite(n)&&Number.isFinite(m)?Math.abs(n-m)<1e-8:a.toLowerCase()===b.toLowerCase();}
function score(group){const qs=data.questions.filter(x=>x.group===group),done=qs.filter(x=>attempts.get(x.id)?.checked);return {done:done.length,total:qs.length,correct:done.filter(x=>attempts.get(x.id)?.correct).length};}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function merge(base,updated){const m=new Map((base||[]).map(x=>[x.id,x]));for(const x of updated||[])if(x&&x.id)m.set(x.id,x);return [...m.values()].filter(x=>!x.hidden)}
function update(v){data={formulas:merge(data.formulas,v.formulas),questions:merge(data.questions,v.questions)};}
function ensure(done){if(ready)return;if(loading)return;
 loading=(async()=>{try{const r=await fetch('./cong-thuc-v197.json?v=19.9',{cache:'no-cache',credentials:'same-origin'});if(!r.ok)throw Error('HTTP '+r.status);update(await r.json());ready=true;done?.();}catch(e){console.warn('Skills base unavailable',e);ready=true;done?.();return}
 try{const mod=await import('./firebase-connect.js?v=19.9');const c=mod.connect('skills199-student');const ref=c.F.doc(c.firestore,'dia12V13Theory','skills197-library');const snap=await c.F.getDoc(ref);if(snap.exists()){const v=JSON.parse(snap.data().payload||'{}');update(v);done?.()}}catch(e){console.info('Skills: using static base',e.message)}
 })();}
function panel(group,mode='theory'){if(!groups.includes(group))return '';
 const fs=data.formulas.filter(x=>x.group===group),qs=data.questions.filter(x=>x.group===group);
 let html='<section class="panel stack v199-integrated" data-v191-mode="'+mode+'">'+(mode==='practice'?'':'<h2>Công thức và ví dụ theo chủ đề ('+fs.length+')</h2><p class="muted">Chọn công thức để xem ví dụ, sau đó chuyển sang Luyện tập.</p>');
 if(!ready)html+='<p>Đang tải công thức…</p>';
 else if(mode!=='practice')html+=fs.map((x,i)=>'<details class="v199-formula" '+(i<3?'open':'')+'><summary><strong>'+esc(x.title)+'</strong> <span class="muted">'+esc(x.level||'')+'</span></summary><div class="v199-math">'+esc(x.formula)+'</div><p><b>Đơn vị:</b> '+esc(x.unit||'Theo đề')+'</p>'+(x.conditions?'<p><b>Lưu ý:</b> '+esc(x.conditions)+'</p>':'')+(x.example?'<p><b>Ví dụ:</b> '+esc(x.example)+'</p>':'')+(x.answer?'<p><b>Kết quả:</b> '+esc(x.answer)+'</p>':'')+'</details>').join('');
 if(mode!=='practice')return html+'</section>';
 const sc=score(group);
 html+='<h2>Bài tập vận dụng theo chủ đề ('+qs.length+')</h2>';
 html+='<div class="v191-progress" aria-live="polite"><b>Tiến độ trong lượt luyện:</b> '+sc.done+'/'+sc.total+' câu đã kiểm tra · '+sc.correct+' câu đúng'+(sc.done===sc.total&&sc.total?' · Điểm: '+(10*sc.correct/sc.total).toFixed(1).replace('.',',')+'/10':'')+'</div>';
 if(ready&&!qs.length)html+='<p class="muted">Chưa có bài tập bổ sung. Giáo viên có thể nhập câu hỏi từ trang quản trị.</p>';
 else html+=qs.map((x,i)=>{
 const st=attempts.get(x.id)||{},correct=st.checked&&st.correct;
 const options=Array.isArray(x.options)?x.options:[];
 let form=options.length?'<fieldset class="v191-options"><legend>Chọn một đáp án</legend>'+options.map((o,j)=>'<label><input type="radio" name="v191-'+esc(x.id)+'" value="'+j+'" '+(String(st.input)===String(j)?'checked':'')+'> '+String.fromCharCode(65+j)+'. '+esc(o)+'</label>').join('')+'</fieldset>':'<label class="v191-label" for="v191-'+esc(x.id)+'">Nhập kết quả (chỉ nhập số, dùng dấu phẩy hoặc dấu chấm cho phần thập phân)</label><input id="v191-'+esc(x.id)+'" class="v191-input" type="text" inputmode="decimal" autocomplete="off" value="'+esc(st.input||'')+'" placeholder="Nhập đáp án của em">';
 let feedback=st.checked?'<div class="v191-feedback '+(correct?'v191-good':'v191-bad')+'" role="status">'+(correct?'✓ Chính xác!':'✕ Chưa chính xác. Em có thể sửa và kiểm tra lại.')+'</div>':'';
 return '<details class="v199-exercise" data-v191-id="'+esc(x.id)+'" '+(st.checked?'open':'')+'><summary><b>Câu '+(i+1)+'.</b> '+esc(x.stem||x.title)+'</summary><div class="v191-question">'+form+'<div class="v191-actions"><button type="button" class="v191-check" data-v191-check="'+esc(x.id)+'">Kiểm tra đáp án</button><button type="button" class="v191-solution-btn" data-v191-solution="'+esc(x.id)+'">'+(st.solution?'Ẩn lời giải':'Xem lời giải')+'</button></div>'+feedback+(st.solution?'<div class="v199-answer"><b>Đáp án:</b> '+esc(x.answer??x.key)+'<p><b>Hướng dẫn:</b> '+esc(x.guide||'')+'</p></div>':'')+'</div></details>';
 }).join('');
 return html+'</section>';
}
function refreshPanel(group){const old=document.querySelector('.v199-integrated');if(!old)return;const replacement=document.createElement('div');replacement.innerHTML=panel(group,old.dataset.v191Mode||'practice');const next=replacement.firstElementChild;old.replaceWith(next);}
document.addEventListener('click',e=>{
 const check=e.target.closest('[data-v191-check]'),sol=e.target.closest('[data-v191-solution]');
 if(!check&&!sol)return;
 const id=(check||sol).getAttribute(check?'data-v191-check':'data-v191-solution');
 const q=data.questions.find(x=>x.id===id),card=(check||sol).closest('[data-v191-id]');
 if(!q||!card)return;
 const prev=attempts.get(id)||{};
 const input=card.querySelector('.v191-options input:checked')?.value??card.querySelector('.v191-input')?.value??'';
 if(check){if(!String(input).trim()){card.querySelector('.v191-input')?.focus();return;}const expected=(q.options?.length)?String(q.key??q.answer):String(q.answer??q.key);const result=(q.options?.length)?(String(input)===expected||String.fromCharCode(65+Number(input))===expected.toUpperCase()):isCorrect(input,expected);attempts.set(id,{...prev,input,checked:true,correct:result});}
 else attempts.set(id,{...prev,input,solution:!prev.solution});
 const openIds=[...document.querySelectorAll('.v199-exercise[open]')].map(x=>x.dataset.v191Id);
 refreshPanel(q.group);
 document.querySelectorAll('.v199-exercise').forEach(x=>{if(openIds.includes(x.dataset.v191Id)||x.dataset.v191Id===id)x.open=true;});
});
const style=document.createElement('style');style.textContent='.v199-integrated details{border:1px solid #d9e9e3;border-radius:9px;padding:12px 15px;margin:9px 0;background:#fff}.v199-integrated summary{cursor:pointer;line-height:1.55}.v199-math{background:#eaf5f0;padding:12px;margin:12px 0;font-size:1.05rem;font-weight:600;white-space:pre-wrap}.v199-answer{background:#f0f7f3;padding:10px;margin:12px 0;border-radius:8px}.v199-integrated h2{margin-top:20px}.v191-progress{background:#e9f4f0;border-radius:8px;padding:12px;margin:12px 0}.v191-question{padding:12px 0 4px}.v191-label{display:block;margin:4px 0 8px}.v191-input{width:min(100%,360px);padding:12px;border:1px solid #a8bbb4;border-radius:8px;font-size:1rem}.v191-actions{display:flex;gap:10px;flex-wrap:wrap;margin:12px 0}.v191-actions button{cursor:pointer;border-radius:8px;padding:10px 15px;border:1px solid #15745b;background:#15745b;color:white}.v191-actions .v191-solution-btn{background:white;color:#15745b}.v191-feedback{padding:10px;border-radius:7px;font-weight:600}.v191-good{background:#e0f3e7;color:#135b31}.v191-bad{background:#fff0e9;color:#923e1d}.v191-options{border:0;padding:0}.v191-options label{display:block;margin:8px 0}';document.head.appendChild(style);
g.SkillIntegrated199={ensure,panel,count:id=>data.questions.filter(x=>x.group===id).length,has:id=>groups.includes(id)};
})(window);
