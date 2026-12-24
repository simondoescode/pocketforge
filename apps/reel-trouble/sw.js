// Offline cache for Reel Trouble only (PocketForge). Bump the version in CACHE whenever you change a file.
// The 'reel-trouble-offline-' prefix is also used by the in-game "Refresh game files" recovery, so keep it.
const CACHE='reel-trouble-offline-v41';
const ROOT=self.registration.scope;
const base=(path)=>new URL(path,ROOT).href;
const core=['./','./index.html','./manifest.webmanifest','./assets/title-logo.webp','./icons/apple-touch-icon.png','./icons/favicon.ico','./icons/favicon.png','./icons/icon-180.png','./icons/icon-192.png','./icons/icon-512.png','./icons/icon-maskable-512.png','./fonts/press-start-2p-latin-400-normal.woff2','./fonts/press-start-2p-latin-ext-400-normal.woff2'];
const raw=['./src/airborne.js','./src/arcade-ui.js','./src/audio.js','./src/boat-customisation.js','./src/career.js','./src/collection.js','./src/daily-challenge.js','./src/deep-creatures.js','./src/discoveries.js','./src/expeditions.js','./src/fish-art.js','./src/game.js','./src/haptics.js','./src/legendary.js','./src/ocean.js','./src/pwa.js','./src/region-mechanics.js','./src/seascape.js','./src/shooting.js','./src/shop-art.js','./src/shop-item-assets.js','./src/shop-secrets.js','./src/styles.css','./src/tech-equipment.js','./src/tilt.js'];
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll([...core,...raw].map(path=>new Request(base(path),{cache:'reload'})));
  await self.skipWaiting();
 })());
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  await Promise.all((await caches.keys()).filter(k=>k.startsWith('reel-trouble-offline-')&&k!==CACHE)
    .map(k=>caches.delete(k)));
  await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 const req=event.request;
 const url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==self.location.origin||!url.href.startsWith(ROOT))return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  try{
   const response=await fetch(req);
   if(response.ok)cache.put(req,response.clone()).catch(()=>{});
   return response;
  }catch(_){
   const cached=await cache.match(req,{ignoreSearch:true});
   if(cached)return cached;
   if(req.mode==='navigate'){
    const fallback=await cache.match(base('./index.html'));
    if(fallback)return fallback;
   }
   return Response.error();
  }
 })());
});
