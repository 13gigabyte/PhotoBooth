/* PhotoBooth service worker: caches the app so it opens instantly and works offline. Bump V to ship an update.
   The two networks live in their own files and their own cache (M), so an app update doesn't download them again. */
const V='photobooth-ea8f0485f7';
const M='photobooth-models-ca6e2f77e6';   /* changes only when the networks do */
const ASSETS=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable-512.png','./apple-touch-icon.png'];
const MODELS=['./face-model.js','./cutout-model.js'];
const isModel=u=>MODELS.some(m=>u.pathname.endsWith(m.slice(1)));
self.addEventListener('install',e=>{e.waitUntil(Promise.all([
  caches.open(V).then(c=>Promise.all(ASSETS.map(u=>c.add(new Request(u,{cache:'reload'}))))),
  caches.open(M).then(c=>Promise.all(MODELS.map(u=>c.match(u,{ignoreVary:true}).then(hit=>hit||c.add(new Request(u,{cache:'no-cache'}))).catch(()=>{}))))
]).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!==M).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const url=new URL(r.url),same=url.origin===location.origin;
  if(same&&isModel(url)){e.respondWith(caches.open(M).then(c=>c.match(r,{ignoreVary:true}).then(hit=>hit||fetch(r).then(res=>{if(res&&res.ok)c.put(r,res.clone());return res}))));return}
  if(r.mode==='navigate'){e.respondWith(caches.match('./index.html').then(hit=>{const net=fetch(r).then(res=>{if(res&&res.ok){const cp=res.clone();caches.open(V).then(c=>c.put('./index.html',cp))}return res}).catch(()=>hit);return hit||net}));return}
  e.respondWith(caches.match(r).then(hit=>{
    const net=fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque')){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res}).catch(()=>hit);
    return hit||net;
  }));
});
