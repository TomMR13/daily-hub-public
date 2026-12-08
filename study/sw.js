const CACHE="secure-study-__VERSION__",BASE=new URL(self.registration.scope),HOME=new URL("index.html",BASE).href;
const FILES=["index.html","payload.bin","manifest.json","icon-192.png","icon-512.png"].map(x=>new URL(x,BASE).href);
self.addEventListener("install",e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);await c.addAll(FILES.map(x=>new Request(x,{cache:"reload"})));const b=await (await c.match(new URL("payload.bin",BASE).href)).arrayBuffer();const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",b)),x=>x.toString(16).padStart(2,"0")).join("");if(hash!=="__VERSION__"){await caches.delete(CACHE);throw Error("Encrypted payload version mismatch");}})()));
self.addEventListener("activate",e=>e.waitUntil((async()=>{await self.clients.claim();for(const k of await caches.keys())if(k.startsWith("secure-study-")&&k!==CACHE)await caches.delete(k)})()));
self.addEventListener("message",e=>{if(e.data==="ACTIVATE_UPDATE")self.skipWaiting()});
self.addEventListener("fetch",e=>{const r=e.request,u=new URL(r.url);if(r.method!=="GET"||u.origin!==BASE.origin)return;const target=r.mode==="navigate"&&(u.pathname===BASE.pathname||u.pathname===new URL(HOME).pathname)?HOME:FILES.includes(u.origin+u.pathname)?u.origin+u.pathname:null;if(target)e.respondWith((async()=>{const c=await caches.open(CACHE);return await c.match(target)||fetch(r)})())});

// Release e3ece2a97ff1a3cd396f69ce4cdd202201d1167e348dabea0be66013d5a22315
