const CACHE='cronotools-032';
const LOCAL=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./favicon.png','./assets/laboratorio.webp','./assets/home.css','./assets/tools.css','./assets/site.css','./assets/subpagina.css','./assets/home.js','./assets/calculator.js','./assets/qr.js','./assets/documents.js','./assets/offline-calculadora.html','./assets/offline-qr.html','./cronoport.html','./cronogeo.html','./calculadora.html','./generador-qr.html','./documentos.html','./guia-cronotools.html','./actualizaciones.html','./privacidad.html','./cookies.html','./aviso-legal.html','./licencias.html','./assets/privacy.js','./assets/launch-notify.js'];
const REMOTE=['https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js','https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js','https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js','https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js','https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js','https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'];
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(LOCAL);await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith('cronotools-')&&key!==CACHE)await caches.delete(key);
  await self.clients.claim();
})()));
async function diagnose(cache){
  const count=async list=>({ready:(await Promise.all(list.map(async url=>{const r=await cache.match(url);return !!r&&r.ok}))).filter(Boolean).length,total:list.length});
  return {local:await count(LOCAL),remote:await count(REMOTE)};
}
self.addEventListener('message',e=>{
  if(!['prepare','diagnose'].includes(e.data?.type)||!e.ports[0])return;
  e.waitUntil((async()=>{
    const cache=await caches.open(CACHE),failed=[];
    if(e.data.type==='prepare'){
      await Promise.all([...LOCAL,...REMOTE].map(async url=>{
        try{
          const existing=await cache.match(url);
          if(existing?.ok)return;
          const response=await fetch(url,{mode:'cors',cache:'reload',signal:AbortSignal.timeout(25000)});
          if(!response.ok)throw Error();
          await cache.put(url,response);
        }catch{failed.push(url)}
      }));
    }
    e.ports[0].postMessage({...await diagnose(cache),failed});
  })());
});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url),same=u.origin===self.location.origin;
  const allowedRemote=REMOTE.includes(u.href);
  if(!same&&!allowedRemote)return;
  // Do not store arbitrary paths or user queries.
  const scope=new URL(self.registration.scope);
  const relative=same&&u.pathname.startsWith(scope.pathname)?'./'+u.pathname.slice(scope.pathname.length):'';
  const file=relative==='./'?'./index.html':relative.endsWith('.html')?relative:relative+'.html';
  const allowedLocal=LOCAL.includes(relative)||LOCAL.includes(file);
  if(!allowedRemote&&!allowedLocal)return;
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    if(e.request.mode==='navigate'&&same){
      try{
        const r=await fetch(e.request,{cache:'no-cache'});
        if(r.ok)await cache.put(LOCAL.includes(relative)?relative:file,r.clone());
        return r;
      }catch{return await cache.match(relative)||await cache.match(file)||new Response('No disponible sin conexión',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})}
    }
    const key=allowedRemote?u.href:relative;
    const cached=await cache.match(key);
    if(cached?.ok)return cached;
    const r=await fetch(e.request);
    if(r.ok)await cache.put(key,r.clone());
    return r;
  })());
});
