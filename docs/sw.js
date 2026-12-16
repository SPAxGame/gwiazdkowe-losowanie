// Isolate this project from other applications on the same GitHub Pages host.
const prefix = "gwiazdka:" + self.registration.scope + ":";
const cacheName = prefix + "1";
const files = [
  "./", "./manifest.webmanifest", "./style.css", "./app.js", "./draw.js",
  "./wheel.js", "./flight.js", "./install.js",
  ...["apple-touch-icon.png","icon-192.png","icon-512.png","maskable-512.png",
    "arrow-left.svg","link.svg","lock-keyhole.svg","gift.svg","snowflake.svg",
    "sniezynka.svg","sanie.svg","laska.svg","swierk.webp","bell.webp","deer.webp",
    "present.webp","snowman.webp","tree.webp","star.webp"].map(name=>"./assets/"+name)
].map(path=>new URL(path,self.registration.scope).href);

self.addEventListener("install", event=>{
  event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(
    files.map(url=>new Request(url,{cache:"reload"}))
  )));
});
self.addEventListener("activate", event=>{
  event.waitUntil((async()=>{
    for (const key of await caches.keys()) {
      if(key.startsWith(prefix) && key!==cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event=>{
  const {request}=event;
  if(request.method!=="GET") return;
  const url = new URL(request.url);
  url.hash="";
  if(url.href===self.registration.scope+"index.html") url.pathname=url.pathname.slice(0,-10);
  if(!files.includes(url.href)) return;
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    return await cache.match(url.href) || fetch(request);
  })());
});
