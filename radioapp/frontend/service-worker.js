/* Cache only the app shell; never intercept audio, API calls or other apps. */
const PREFIX='crios-radio-', CACHE=PREFIX+'v3';
const ASSETS=['./index.html','./styles.css','./app.js','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k))))));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url);if(u.origin!==self.location.origin||e.request.headers.has('range'))return;const allowed=ASSETS.some(a=>new URL(a,self.registration.scope).href===u.href);if(!allowed&&!(e.request.mode==='navigate'&&u.href===self.registration.scope))return;e.respondWith(fetch(e.request).catch(async()=>{const c=await caches.open(CACHE);return await c.match(e.request.mode==='navigate'?new URL('./index.html',self.registration.scope).href:e.request)||Response.error();}));});
