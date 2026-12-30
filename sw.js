const C='quran-v1';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','manifest.json','icon.png'])))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET')return;
  const data=u.hostname==='api.quran.com'||u.hostname==='api.qurancdn.com'||u.hostname==='cdn.jsdelivr.net'||u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com';
  const own=u.origin===self.location.origin;
  if(!data&&!own)return;
  const net=()=>fetch(r).then(res=>{if(res.ok){const copy=res.clone();caches.open(C).then(c=>c.put(r,copy))}return res});
  // own files: newest first; Quran data: saved copy first
  e.respondWith(data?caches.match(r).then(hit=>hit||net()):net().catch(()=>caches.match(r,{ignoreSearch:true})));
});
