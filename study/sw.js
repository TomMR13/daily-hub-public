const CACHE="secure-study-v1",BASE=new URL(self.registration.scope),HOME=new URL("index.html",BASE).href;
const FILES=["index.html","payload.bin","manifest.json","icon-192.png","icon-512.png"].map(x=>new URL(x,BASE).href);
self.addEventListener("install",e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);await c.addAll(FILES.map(x=>new Request(x,{cache:"reload"})));})()));
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("message",e=>{if(e.data==="ACTIVATE_UPDATE")self.skipWaiting()});
self.addEventListener("fetch",e=>{const r=e.request,u=new URL(r.url);if(r.method!=="GET"||u.origin!==BASE.origin)return;const target=r.mode==="navigate"&&(u.pathname===BASE.pathname||u.pathname===new URL(HOME).pathname)?HOME:FILES.includes(u.origin+u.pathname)?u.origin+u.pathname:null;if(target)e.respondWith((async()=>{const c=await caches.open(CACHE);return await c.match(target)||fetch(r)})())});

// Release 7c4b712bc07979895493db3fe611f5cfd949fa68893673eb85b77e2e186fca52
