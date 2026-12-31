const version='dew-01',list=['/','/icon.png','/app.webmanifest','/cover','/song','/sky','/shot0','/shot1','/shot2','/shot3','/shot4','/shot5','/shot6','/shot7','/shot8','/shot9','/mcyrillic','/mlatin']
self.oninstall=e=>e.waitUntil(caches.open(version).then(c=>c.addAll(list)).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(self.clients.claim())
self.onfetch=e=>{let u=new URL(e.request.url)
if(e.request.method==='GET'&&u.origin===location.origin&&list.includes(u.pathname))e.respondWith(caches.open(version).then(c=>c.match(u.pathname)).then(r=>r||fetch(e.request)))}
