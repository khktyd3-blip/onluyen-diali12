'use strict';
// Vercel Node.js function. No service account, no Firebase writes, no student reads.
// Only this function holds a repository-scoped GitHub token.
const {pack,PROJECT,C,PREFIX,MANIFEST}=require('../_publish192/pack.cjs');
const crypto=require('node:crypto');
const {requestOK,patchExamTimes}=require('../_publish192/exam-times.cjs');
const API_KEY='AIzaSyCAujTWVeicyVQDbBdhFw3FetqIQpuEgEY';
const UID='zYXEBuZZR6RmH7RC7JdMgugcLsn2';
const ORIGIN='https://onluyendiali12.vercel.app';
const FIRE='https://firestore.googleapis.com/v1/projects/'+PROJECT+'/databases/(default)/documents';
const FAIL=(status,message)=>Object.assign(new Error(message),{status});
async function request(url,init={},label='Máy chủ'){
 let r;try{r=await fetch(url,{...init,signal:AbortSignal.timeout(20000),redirect:'error'})}catch{throw FAIL(503,label+' không phản hồi. Chưa xác nhận công bố.')}
 if(r.status===429&&label==='Firestore')throw FAIL(429,'Firebase báo quá tải hoặc hết hạn ngạch. Chờ hạn ngạch phục hồi; không bấm công bố liên tục.');
 if(!r.ok)throw FAIL(r.status===429?429:r.status===409||r.status===422?409:r.status===401||r.status===403?403:502,label+' báo lỗi '+r.status+'.');
 return r.json();
}
async function authorize(token){
 // Auth service validates the actual ID token; the local claims alone NEVER grant access.
 let claims;try{claims=JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString())}catch{throw FAIL(401,'Phiên đăng nhập không hợp lệ.')}
 if(claims.aud!==PROJECT||claims.iss!=='https://securetoken.google.com/'+PROJECT||claims.sub!==UID||claims.firebase?.sign_in_provider!=='password'||claims.exp*1000<=Date.now())throw FAIL(403,'Chỉ tài khoản giáo viên được công bố.');
 let x;try{x=await request('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+API_KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:token})},'Firebase Auth')}catch{throw FAIL(401,'Không xác thực được giáo viên. Đăng nhập lại.')}
 if(x.users?.length!==1||x.users[0].localId!==UID||x.users[0].disabled||Number(x.users[0].validSince||0)>Number(claims.auth_time||0))throw FAIL(403,'Tài khoản không có quyền công bố.');
}
function value(v){
 if('stringValue' in v)return v.stringValue;
 if('integerValue' in v){const n=Number(v.integerValue);if(!Number.isSafeInteger(n))throw Error('Số nguyên vượt giới hạn');return n}
 if('doubleValue' in v){if(!Number.isFinite(v.doubleValue))throw Error('Số không hợp lệ');return v.doubleValue}
 if('booleanValue' in v)return v.booleanValue;
 if('nullValue' in v)return null;
 if('arrayValue' in v)return (v.arrayValue.values||[]).map(value);
 if('mapValue' in v)return fields(v.mapValue.fields||{});
 if('timestampValue' in v)return v.timestampValue;
 throw Error('Kiểu dữ liệu chưa hỗ trợ trong học liệu');
}
function fields(f){return Object.fromEntries(Object.entries(f).map(([k,v])=>[k,value(v)]))}
async function source(token){
 const headers={Authorization:'Bearer '+token,'Content-Type':'application/json'};
 // One current Firestore read timestamp, then all pages at exactly that timestamp.
 // Only SOURCE collections, never student progress, roster, assignments or drafts.
 const probe=await request(FIRE+':runQuery',{method:'POST',headers,body:JSON.stringify({structuredQuery:{from:[{collectionId:C.qCatalog}],limit:1}})},'Firestore');
 const readTime=probe.find(x=>x.readTime)?.readTime;if(!readTime)throw FAIL(502,'Không lấy được mốc nhất quán của học liệu.');
 async function collection(c){
  const out=Object.create(null);let cursor='',pages=0;
  if(c===C.theory){
   // Bounded name-range query, same filter as ReadOpt1891.publicQuery.
   const before='projects/'+PROJECT+'/databases/(default)/documents/'+c+'/~v1891-';
   do{
    if(++pages>300)throw FAIL(413,'Kho lí thuyết vượt giới hạn một lượt.');
    const structuredQuery={from:[{collectionId:c}],where:{fieldFilter:{field:{fieldPath:'__name__'},op:'LESS_THAN',value:{referenceValue:before}}},orderBy:[{field:{fieldPath:'__name__'},direction:'ASCENDING'}],limit:100,...(cursor?{startAt:{values:[{referenceValue:cursor}],before:false}}:{})};
    const rows=await request(FIRE+':runQuery',{method:'POST',headers,body:JSON.stringify({structuredQuery,readTime})},'Firestore');
    const docs=rows.filter(x=>x.document).map(x=>x.document);for(const d of docs)out[d.name.split('/').pop()]=fields(d.fields||{});
    cursor=docs.length===100?docs.at(-1).name:'';
   }while(cursor);return out;
  }
  do{
   if(++pages>300)throw FAIL(413,'Kho học liệu vượt giới hạn một lượt công bố.');
   const u=new URL(FIRE+'/'+c);u.searchParams.set('pageSize','200');u.searchParams.set('readTime',readTime);if(cursor)u.searchParams.set('pageToken',cursor);
   const r=await request(u,{headers},'Firestore');
   for(const d of r.documents||[]){
    const id=d.name.split('/').pop();
    if(c===C.theory&&id.startsWith('~v1891-'))continue;
    out[id]=fields(d.fields||{});
   }cursor=r.nextPageToken||'';
  }while(cursor);return out;
 }
 return Object.fromEntries(await Promise.all(Object.values(C).map(async c=>[c,await collection(c)])));
}
function githubConfig(){
 const token=process.env.DIALI_GITHUB_TOKEN,repo=process.env.DIALI_GITHUB_REPO,branch=process.env.DIALI_GITHUB_BRANCH||'main',name=process.env.DIALI_GIT_AUTHOR_NAME,email=process.env.DIALI_GIT_AUTHOR_EMAIL;
 if(!token||!/^[-\w.]+\/[-\w.]+$/.test(repo||'')||!branch||!name||!email)throw FAIL(503,'Chưa cấu hình 5 biến môi trường GitHub trên Vercel.');
 return {repo,branch,token,author:{name,email}};
}
async function publish(cfg,token,timeRequest=null){
 const base='https://api.github.com/repos/'+cfg.repo;
 const headers={Authorization:'Bearer '+cfg.token,Accept:'application/vnd.github+json','Content-Type':'application/json','X-GitHub-Api-Version':'2022-11-28'};
 const gh=(path,method='GET',body)=>request(base+path,{method,headers,...(body?{body:JSON.stringify(body)}:{})},'GitHub');
 const refPath='/git/refs/heads/'+cfg.branch.split('/').map(encodeURIComponent).join('/');
 // GET singular ref; PATCH plural refs. Capture old head before source read.
 const head=(await gh(refPath.replace('/refs/','/ref/'))).object.sha;
 const parent=await gh('/git/commits/'+head);
 let previous=null;
 const old=await fetch(base+'/contents/'+MANIFEST+'?ref='+head,{headers:{...headers,Accept:'application/vnd.github.raw+json'},signal:AbortSignal.timeout(15000),redirect:'error'});
 if(old.ok){previous=JSON.parse(await old.text());if(previous?.format!=='diali-public-v192'||previous.project!==PROJECT)throw FAIL(502,'Danh mục cũ không đúng dự án.')}
 else if(old.status!==404)throw FAIL(502,'Không kiểm tra được phiên bản GitHub hiện có.');
 const result=timeRequest?await patchExamTimes(previous,timeRequest,async k=>{
  const r=await fetch(base+'/contents/'+PREFIX+k+'.json?ref='+head,{headers:{...headers,Accept:'application/vnd.github.raw+json'},signal:AbortSignal.timeout(15000),redirect:'error'});
  if(!r.ok)throw FAIL(409,'Không đọc được học liệu đã công bố trên GitHub.');
  return r.text();
 }):pack(await source(token));
 const m=result.manifest;
 if(!timeRequest&&!result.counts.active&&!result.counts.theory&&!result.counts.revisions)throw FAIL(409,'Kho học liệu rỗng; không thay thế phiên bản đang dùng.');
 if(previous&&Object.keys(previous.index?.catalog||{}).some(id=>!Object.hasOwn(m.index.catalog,id)))throw FAIL(409,'Có mã danh mục cũ bị thiếu; hãy đối soát Firebase trước khi công bố.');
 // Confirm the actual Git tree objects. A manually removed/corrupted shard
 // must be restored even if the manifest version has not changed.
 const dir=await fetch(base+'/contents/'+PREFIX.slice(0,-1)+'?ref='+head,{headers,signal:AbortSignal.timeout(15000),redirect:'error'});
 let existing={};if(dir.ok){const arr=await dir.json();if(!Array.isArray(arr))throw FAIL(409,'Đường dẫn học liệu không phải thư mục.');existing=Object.fromEntries(arr.filter(x=>x.type==='file').map(x=>[x.path,x.sha]))}else if(dir.status!==404)throw FAIL(502,'Không kiểm tra được thư mục học liệu.');
 const gitSha=s=>crypto.createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex');
 const same=previous?.format===m.format&&previous.version===m.version;
 if(same&&Object.entries(result.files).every(([p,s])=>p===MANIFEST||existing[p]===gitSha(s)))return {version:m.version,commit:head,unchanged:true,counts:result.counts};
 // Only managed static paths. Leave all other repo files intact. Never force-push.
 const changes=Object.entries(result.files).filter(([p,s])=>p===MANIFEST||existing[p]!==gitSha(s)).map(([path,content])=>({path,mode:'100644',type:'blob',content}));
 for(const k of Object.keys(previous?.index?.parts||{}))if(/^g(?:0|10|11|12)-b\d+-p\d+$/.test(k)&&!m.index.parts[k]&&existing[PREFIX+k+'.json'])changes.push({path:PREFIX+k+'.json',mode:'100644',type:'blob',sha:null});
 // GitHub creates inline blobs with each tree. Batch only changed content,
 // never expose a partial tree on the live branch.
 let t={sha:parent.tree.sha},batch=[],total=0;
 async function flush(){if(!batch.length)return;t=await gh('/git/trees','POST',{base_tree:t.sha,tree:batch});batch=[];total=0}
 for(const e of changes){const n=Buffer.byteLength(JSON.stringify(e));if(batch.length&&total+n>8*1024*1024)await flush();batch.push(e);total+=n}await flush();
 const current=(await gh(refPath.replace('/refs/','/ref/'))).object.sha;if(current!==head)throw FAIL(409,'GitHub đã thay đổi trong lúc công bố; hãy kiểm tra rồi thử lại.');
 const commit=await gh('/git/commits','POST',{message:(timeRequest?'Cập nhật thời lượng đề Địa lí ':'Công bố học liệu Địa lí ')+m.version.slice(0,12),tree:t.sha,parents:[head],author:cfg.author,committer:cfg.author});
 await gh(refPath,'PATCH',{sha:commit.sha,force:false});
 return {version:m.version,commit:commit.sha,unchanged:false,counts:result.counts};
}
module.exports=async function handler(req,res){
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method==='GET'&&(req.query?.capability==='exam-times-v1996'||new URL(req.url||'/',ORIGIN).searchParams.get('capability')==='exam-times-v1996'))return res.status(200).json({protocol:196,examTimes:true});
 if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json({error:'Chỉ hỗ trợ POST.'})}
 if(req.headers.origin!==ORIGIN)return res.status(403).json({error:'Chỉ công bố từ website chính.'});
 const token=String(req.headers.authorization||'').match(/^Bearer ([A-Za-z0-9._-]{100,8000})$/)?.[1];if(!token)return res.status(401).json({error:'Cần đăng nhập giáo viên.'});
 try{
  await authorize(token);const cfg=githubConfig();
  let body=req.body??{};if(typeof body==='string')try{body=JSON.parse(body)}catch{throw FAIL(400,'Yêu cầu không hợp lệ.')}
  if(!body||typeof body!=='object'||Array.isArray(body))throw FAIL(400,'Yêu cầu không hợp lệ.');
  // Never turn an invalid timing request into a full Firestore-reading publication.
  let timing=null;if(body.action==='exam-times')timing=requestOK(body);else if(Object.keys(body).length)throw FAIL(400,'Thao tác công bố không hợp lệ.');
  const result=await publish(cfg,token,timing);return res.status(200).json(result)
 }
 catch(e){return res.status(e.status||500).json({error:e.status?e.message:'Dữ liệu học liệu không hợp lệ hoặc công bố chưa hoàn tất. Kiểm tra ngân hàng và thử lại sau.'})}
};
module.exports._test={authorize,source,publish,value,fields};
