const version='legasiakhir-1.4.0'
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('legasiakhir-')&&k!==version).map(k=>caches.delete(k))))))
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||!['style.css?v=1.4.0','legasi-akhir-2027.webp','pwa-192.png','pwa-512.png'].some(p=>new URL(p,self.registration.scope).href===e.request.url))return
  e.respondWith(caches.open(version).then(async cache=>{
    const hit=await cache.match(e.request)
    if(hit)return hit
    const response=await fetch(e.request)
    if(response.ok)await cache.put(e.request,response.clone())
    return response
  }))
})