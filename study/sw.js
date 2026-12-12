const CACHE="secure-study-dbe6deed342ffe502a58f7e000a95f1b5d499ec1dfdd20f7c63e3f520c507953",BASE=new URL(self.registration.scope),HOME=new URL("index.html",BASE).href;
const FILES=["index.html","payload.bin","manifest.json","icon-192.png","icon-512.png"].map(x=>new URL(x,BASE).href);
const PAYLOAD=new URL("payload.bin",BASE).href,TOTAL=Number("16078074");
const CLEANUP_META=new URL(".secure-study-cleanup.json",BASE).href;
const isStudyCache=name=>/^secure-study-(?:[a-f0-9]{64}|v1)$/.test(name)||/^daily-hub-study-pwa-[a-zA-Z0-9-]+$/.test(name);
let progress=null,lastReport=0;
// Snapshot names BEFORE installation. Never sweep a newer waiting worker's cache.
async function cleanupCandidates(){const result=[];for(const name of await caches.keys()){
 if(name===CACHE||!isStudyCache(name))continue;
 // CacheStorage is shared by the origin. Do not remove a cache used at another scope.
 const keys=await (await caches.open(name)).keys();
 if(keys.every(r=>{const u=new URL(r.url);return u.origin===BASE.origin&&u.pathname.startsWith(BASE.pathname)}))result.push(name);
}return result}
async function cleanupAfterBoot(hash,source){
 if(hash!=="dbe6deed342ffe502a58f7e000a95f1b5d499ec1dfdd20f7c63e3f520c507953"||!source?.url)return false;
 const u=new URL(source.url);if(u.origin!==BASE.origin||!(u.pathname===BASE.pathname||u.pathname===new URL(HOME).pathname))return false;
 if(!(await caches.keys()).includes(CACHE))return false;
 const current=await caches.open(CACHE);
 if(!(await Promise.all(FILES.map(url=>current.match(url)))).every(Boolean))return false;
 const pending=await current.match(CLEANUP_META);if(!pending)return true;
 const names=await pending.json();if(!Array.isArray(names))return false;
 for(const name of names){if(typeof name!=="string"||name===CACHE||!isStudyCache(name))continue;
  // Recheck ownership without creating a cache that has already disappeared.
  if(!(await caches.keys()).includes(name))continue;
  const keys=await (await caches.open(name)).keys();
  if(keys.every(r=>{const u=new URL(r.url);return u.origin===BASE.origin&&u.pathname.startsWith(BASE.pathname)}))await caches.delete(name);
 }
 await current.delete(CLEANUP_META);return true;
}
async function report(stage,loaded=0,files=0,force=false){const now=Date.now();progress={type:"SECURE_UPDATE_PROGRESS",version:CACHE,stage,loaded,total:TOTAL,files,fileTotal:FILES.length};if(!force&&now-lastReport<180)return;lastReport=now;try{for(const client of await self.clients.matchAll({type:"window",includeUncontrolled:true}))client.postMessage(progress)}catch{}}
self.addEventListener("install",e=>e.waitUntil((async()=>{const obsolete=await cleanupCandidates();const c=await caches.open(CACHE);let loaded=0,files=0;try{
 await report("download",0,0,true);
 for(const url of FILES){const response=await fetch(new Request(url,{cache:"reload"}));if(!response.ok)throw Error("Asset download failed");
 if(url===PAYLOAD&&response.body){const reader=response.body.getReader(),chunks=[];while(true){const {done,value}=await reader.read();if(done)break;chunks.push(value);loaded+=value.byteLength;await report("download",loaded,files)}const bytes=new Uint8Array(loaded);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength}await c.put(url,new Response(bytes,{headers:{"Content-Type":"application/octet-stream"}}))}
 else{await c.put(url,response);if(url===PAYLOAD)loaded=(await (await c.match(url)).arrayBuffer()).byteLength}
 files++;await report("download",loaded,files,true);
 }
 await report("verify",loaded,files,true);
 const b=await (await c.match(PAYLOAD)).arrayBuffer();const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",b)),x=>x.toString(16).padStart(2,"0")).join("");if(hash!=="dbe6deed342ffe502a58f7e000a95f1b5d499ec1dfdd20f7c63e3f520c507953"||b.byteLength!==TOTAL)throw Error("Encrypted payload version mismatch");
 await c.put(CLEANUP_META,new Response(JSON.stringify(obsolete),{headers:{"Content-Type":"application/json"}}));
 await report("ready",loaded,files,true);
 }catch(error){await caches.delete(CACHE);await report("error",loaded,files,true);throw error}
})()));
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("message",e=>{if(e.data==="ACTIVATE_UPDATE")self.skipWaiting();if(e.data==="SECURE_UPDATE_STATUS"&&progress)e.source?.postMessage(progress);if(e.data?.type==="SECURE_STUDY_BOOT_OK")e.waitUntil(cleanupAfterBoot(e.data.hash,e.source).catch(()=>false))});
self.addEventListener("fetch",e=>{const r=e.request,u=new URL(r.url);if(r.method!=="GET"||u.origin!==BASE.origin)return;// Exact app-root GETs must resolve to the cached shell even when WebKit reports a reload as non-navigate.
const target=u.pathname===BASE.pathname||u.pathname===new URL(HOME).pathname?HOME:FILES.includes(u.origin+u.pathname)?u.origin+u.pathname:null;if(target)e.respondWith((async()=>{const c=await caches.open(CACHE);return await c.match(target)||fetch(r)})())});
