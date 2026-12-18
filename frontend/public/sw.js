self.addEventListener('install', e => e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
// Nenhuma resposta autenticada é armazenada pelo service worker.
self.addEventListener('fetch', e=>{
 const url=new URL(e.request.url)
 if(e.request.mode==='navigate'&&url.origin===location.origin&&url.pathname==='/'){
 e.respondWith(fetch(e.request).catch(()=>new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body style="background:#191b22;color:white;font:18px system-ui;padding:10%"><h2>Gracie Barra Maracanã</h2><p>Sem conexão. Reconecte-se para acessar suas turmas.</p><a style="color:#ffaaaa" href="/">Tentar novamente</a>',{headers:{'Content-Type':'text/html; charset=utf-8'}})))
 }
})
