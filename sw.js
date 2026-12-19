// sempre busca a versão nova; o cache só serve se a rede falhar
const C="dono-v10";
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET"||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request,{cache:"no-cache"}).then(r=>{const copia=r.clone();if(r.ok)caches.open(C).then(c=>c.put(e.request,copia));return r}).catch(()=>caches.match(e.request)));
});
