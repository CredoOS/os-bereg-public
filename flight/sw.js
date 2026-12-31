const version='dew-02', list=['/','/icon.png','/app.webmanifest','/cover','/song','/sky','/shot0','/shot1','/shot2','/shot3','/shot4','/shot5','/shot6','/shot7','/shot8','/shot9','/mcyrillic','/mlatin','/theme0','/theme1','/theme2','/theme3']
async function fill(){
 const cache=await caches.open('dew-audio3')
 const queue=list.slice()
 async function run(){
  while(queue.length){
   const path=queue.shift()
   if(await cache.match(path))continue
   let r=await fetch(path,{cache:'no-store'})
   if(!r.ok||r.headers.get('X-Flight')!==version)throw Error('version')
   await cache.put(path,r)
  }
 }
 await Promise.all(Array.from({length:5},run))
}
self.oninstall=e=>e.waitUntil(fill().then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(self.clients.claim())
self.onfetch=e=>{
 let u=new URL(e.request.url)
 if(u.origin!==location.origin||e.request.method!=='GET')return
 if(u.pathname==='/play'||u.pathname==='/flight'||u.pathname==='/flight/')u.pathname='/'
 if(u.pathname==='/flight-check')return e.respondWith((async()=>{
  let cache=await caches.open('dew-audio3'),ok=await Promise.all(list.map(async path=>{
   const r=await cache.match(path)
   return !!r&&r.headers.get('X-Flight')===version&&(await r.blob()).size>0
  }))
  return Response.json({version,player:3,checked:ok.filter(Boolean).length,total:list.length,ok:ok.every(Boolean)})
 })())
 if(list.includes(u.pathname))e.respondWith((async()=>{
   let cache=await caches.open('dew-audio3'),hit=await cache.match(u.pathname)
   if(hit){
    const range=e.request.headers.get('range')
    if(range&&hit.headers.get('Content-Type')==='audio/mpeg'){
     const b=await hit.blob(),m=/^bytes=(\d+)-(\d*)$/.exec(range)
     if(m){
      const start=+m[1],end=m[2]?Math.min(+m[2],b.size-1):b.size-1
      if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+b.size}})
      return new Response(b.slice(start,end+1,'audio/mpeg'),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Length':String(end-start+1),'Content-Range':'bytes '+start+'-'+end+'/'+b.size,'Accept-Ranges':'bytes'}})
     }
    }
    return hit
   }
   let r=await fetch(u.pathname,{cache:'no-store'})
   if(r.ok&&r.headers.get('X-Flight')===version)await cache.put(u.pathname,r.clone())
   return r
 })())
}
self.onmessage=e=>{if(e.data==='repair')e.waitUntil(fill().then(()=>e.source?.postMessage('repaired')))}
