const CACHE="secure-study-74b2287e626fb4f5a507fb1fdcdc76b40f32997611edffb746afc314e65b270c",BASE=new URL(self.registration.scope),HOME=new URL("index.html",BASE).href;
const FILES=["index.html","payload.bin","manifest.json","icon-192.png","icon-512.png"].map(x=>new URL(x,BASE).href);
const PAYLOAD=new URL("payload.bin",BASE).href,TOTAL=Number("13289286");
let progress=null,lastReport=0;
async function report(stage,loaded=0,files=0,force=false){const now=Date.now();progress={type:"SECURE_UPDATE_PROGRESS",version:CACHE,stage,loaded,total:TOTAL,files,fileTotal:FILES.length};if(!force&&now-lastReport<180)return;lastReport=now;try{for(const client of await self.clients.matchAll({type:"window",includeUncontrolled:true}))client.postMessage(progress)}catch{}}
self.addEventListener("install",e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);let loaded=0,files=0;try{
 await report("download",0,0,true);
 for(const url of FILES){const response=await fetch(new Request(url,{cache:"reload"}));if(!response.ok)throw Error("Asset download failed");
 if(url===PAYLOAD&&response.body){const reader=response.body.getReader(),chunks=[];while(true){const {done,value}=await reader.read();if(done)break;chunks.push(value);loaded+=value.byteLength;await report("download",loaded,files)}const bytes=new Uint8Array(loaded);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength}await c.put(url,new Response(bytes,{headers:{"Content-Type":"application/octet-stream"}}))}
 else{await c.put(url,response);if(url===PAYLOAD)loaded=(await (await c.match(url)).arrayBuffer()).byteLength}
 files++;await report("download",loaded,files,true);
 }
 await report("verify",loaded,files,true);
 const b=await (await c.match(PAYLOAD)).arrayBuffer();const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",b)),x=>x.toString(16).padStart(2,"0")).join("");if(hash!=="74b2287e626fb4f5a507fb1fdcdc76b40f32997611edffb746afc314e65b270c"||b.byteLength!==TOTAL)throw Error("Encrypted payload version mismatch");
 await report("ready",loaded,files,true);
 }catch(error){await caches.delete(CACHE);await report("error",loaded,files,true);throw error}
})()));
self.addEventListener("activate",e=>e.waitUntil((async()=>{await self.clients.claim();const older=(await caches.keys()).filter(k=>k.startsWith("secure-study-")&&k!==CACHE);for(const k of older.slice(0,-1))await caches.delete(k)})()));
self.addEventListener("message",e=>{if(e.data==="ACTIVATE_UPDATE")self.skipWaiting();if(e.data==="SECURE_UPDATE_STATUS"&&progress)e.source?.postMessage(progress)});
self.addEventListener("fetch",e=>{const r=e.request,u=new URL(r.url);if(r.method!=="GET"||u.origin!==BASE.origin)return;const target=r.mode==="navigate"&&(u.pathname===BASE.pathname||u.pathname===new URL(HOME).pathname)?HOME:FILES.includes(u.origin+u.pathname)?u.origin+u.pathname:null;if(target)e.respondWith((async()=>{const c=await caches.open(CACHE);return await c.match(target)||fetch(r)})())});
