/* Student shell only; no Firestore API, private records, teacher HTML, Auth API or
 * public snapshot caching here. Snapshot verification/caching is in ContentV19. */
'use strict';
const CACHE='dia12-v19-shell-9';
const SHELL=["./", "./On_luyen_Dia_li_12_Hoc_sinh.html", "./manifest-v19.webmanifest", "./icon-v19-192.png", "./icon-v19-512.png", "./firebase-connect.js?v=18.9.1", "./question-bank.js", "./curriculum-v13.js", "./curriculum-10-11.js", "./curriculum-12-v187.js?v=18.7", "./architecture-v14.js?v=18.7", "./bank-v10.js?v=18.9.1", "./read-opt-v1891.js?v=18.9.1", "./content-v19.js?v=19.6.2", "./content-v192.js?v=19.6.2", "./exam-time-v1995.js?v=19.9.5", "./adaptive-v12.js", "./specialty-v18.js?v=18.0", "./specialty-student-v18.js?v=18.2", "./studio-v182.js?v=18.2", "./studio-student-v182.js?v=18.2", "./personal-v183.js?v=18.3", "./personal-student-v183.js?v=18.3", "./focus-v184.js?v=19.4", "./focus-student-v184.js?v=19.4"];
const urls=new Set(SHELL.map(x=>new URL(x,self.registration.scope).href));
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const c=await caches.open(CACHE);
 // Shell installs even if optional resources have not yet been uploaded.
 const results=await Promise.allSettled(SHELL.map(x=>c.add(new Request(x,{cache:'reload',credentials:'same-origin'}))));
 if(results.filter(x=>x.status==='fulfilled').length<2)throw Error('Shell not downloaded');
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 // Only V19 shell cache generations; do not remove any progress/cache of older application.
 for(const k of await caches.keys())if(k.startsWith('dia12-v19-shell-')&&k!==CACHE)await caches.delete(k);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const r=event.request;if(r.method!=='GET')return;const u=new URL(r.url);
 const scope=new URL(self.registration.scope),student=new URL('On_luyen_Dia_li_12_Hoc_sinh.html',scope);
 // Never intercept any Firebase database/Auth, teacher/admin pages, or arbitrary media.
 const nav=r.mode==='navigate'&&u.origin===scope.origin&&(u.pathname===scope.pathname||u.pathname===student.pathname||u.pathname===scope.pathname+'index.html');
 const sdk=u.origin==='https://www.gstatic.com'&&u.pathname.startsWith('/firebasejs/13.5.1/')&&u.pathname.endsWith('.js')&&r.destination==='script';
 const staticOK=urls.has(u.href)&&r.mode!=='navigate';
 if(!nav&&!sdk&&!staticOK)return;
 event.respondWith((async()=>{
 const c=await caches.open(CACHE),key=nav?(u.pathname===student.pathname?student.href:scope.href):r;
 if(sdk){const cached=await c.match(key);if(cached)return cached}
 try{const response=await fetch(nav?new Request(r,{cache:"reload"}):r);if(response.ok&&response.type!=='opaque')await c.put(key,response.clone());return response}
 catch(e){const cached=await c.match(key);if(cached)return cached;throw e}
 })());
});
