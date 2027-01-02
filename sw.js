/* APP: ملفات التطبيق والخطوط والأحاديث. QURAN: بيانات Quran.com، وشروطهم لا تسمح بحفظها أكثر من أسبوع */
const APP='quran-v2',QURAN='quran-com-v1',OLD='quran-v1',WEEK=7*864e5;
const FILES=['./','index.html','manifest.json','icon.png','quran-tanzil-uthmani.txt','quran-tanzil-clean.txt'];
const FONTS='https://fonts.googleapis.com/css2?family=Amiri+Quran&family=Amiri:wght@400;700&display=swap';
const QF=['api.quran.com','api.qurancdn.com'],KEEP=['cdn.jsdelivr.net','fonts.googleapis.com','fonts.gstatic.com'];
const host=r=>new URL(r.url).hostname;
async function fonts(){
  const c=await caches.open(APP),r=await fetch(FONTS,{mode:'cors',credentials:'omit'});if(!r.ok)return;
  await c.put(FONTS,r.clone());
  await c.addAll([...new Set((await r.text()).match(/https:\/\/fonts\.gstatic\.com\/[^)'"]+/g)||[])]);
}
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(APP).then(c=>c.addAll(FILES)).then(()=>fonts().catch(()=>{})))});
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  if(OLD&&await caches.has(OLD)){
    /* تنتقل الخطوط والأحاديث المحفوظة، وتُحذف بيانات Quran.com القديمة التي كانت تبقى بلا مدة */
    const from=await caches.open(OLD),to=await caches.open(APP);
    for(const r of await from.keys())if(KEEP.includes(host(r))&&!await to.match(r))await to.put(r,await from.match(r));
    await caches.delete(OLD);
  }
  await expire();await self.clients.claim();
})()));
const fresh=r=>{const age=Date.now()-Number(r.headers.get('x-saved'));return age>=0&&age<WEEK};
async function expire(){const c=await caches.open(QURAN);for(const r of await c.keys()){const hit=await c.match(r);if(hit&&!fresh(hit))await c.delete(r)}}
async function quranCom(r){
  const c=await caches.open(QURAN),hit=await c.match(r);
  if(hit&&fresh(hit))return hit;
  if(hit)await c.delete(r);
  /* no-store: حتى لا يحتفظ المتصفح بنسخة أخرى خارج هذه المدة */
  const res=await fetch(r,{cache:'no-store'});
  if(res.ok){const body=await res.clone().arrayBuffer(),h=new Headers(res.headers);h.set('x-saved',Date.now());h.delete('content-encoding');h.delete('content-length');
    await c.put(r,new Response(body,{status:200,headers:h})).catch(()=>{})}
  return res;
}
async function kept(r){
  const c=await caches.open(APP),hit=await c.match(r);if(hit)return hit;
  const res=await fetch(r);
  if(res.ok){c.put(r,res.clone()).catch(()=>{});
    /* نسخة مصححة من كتاب: تُحذف النسخة الأقدم */
    const u=new URL(r.url);if(u.search&&u.origin===self.location.origin)for(const o of await c.keys()){const x=new URL(o.url);if(x.pathname===u.pathname&&x.search!==u.search)await c.delete(o)}}
  return res;
}
/* ملفات التطبيق: الأحدث أولًا، وإن تأخر الاتصال أو انقطع فالنسخة المحفوظة */
async function own(r){
  const c=await caches.open(APP),hit=await c.match(r,{ignoreSearch:true});
  const net=fetch(r).then(res=>{if(res.ok)c.put(r,res.clone()).catch(()=>{});return res});
  if(!hit)return net;
  net.catch(()=>{});
  return Promise.race([net.catch(()=>hit),new Promise(ok=>setTimeout(ok,3000,hit))]);
}
let checked=0;
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET')return;
  if(Date.now()-checked>36e5){checked=Date.now();e.waitUntil(expire())}
  if(QF.includes(u.hostname))e.respondWith(quranCom(r));
  else if(KEEP.includes(u.hostname)||/\/(quran-tanzil-[a-z]+\.txt|kitab-[a-z]+\.json)$/.test(u.pathname)&&u.origin===self.location.origin)e.respondWith(kept(r));
  else if(u.origin===self.location.origin)e.respondWith(own(r));
});
