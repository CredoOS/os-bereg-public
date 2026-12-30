const fs=require('fs'),{randomBytes,randomInt}=require('crypto'),{WebSocketServer}=require('ws')
const read=fs.readFileSync,bank=read('bank','utf8').trim().split('\n\n').map(s=>s.split('\n').map(q=>q.split('|')))
const files={'/':['text/html; charset=utf-8',read('index.html')],'/m.mp3':['audio/mpeg',Buffer.from(read('music.txt','utf8'),'base64')]}
for(let f of ['manrope','cormorant-garamond'])for(let s of ['latin','cyrillic'])for(let style of f=='manrope'?['normal']:['normal','italic'])files['/'+f+s+style]=['font/woff2',read('node_modules/@fontsource/'+f+'/files/'+f+'-'+s+'-500-'+style+'.woff2')]
const server=require('http').createServer((req,res)=>{
let file=files[req.url.split('?')[0]]
if(!Array.isArray(file))return res.writeHead(404).end()
res.writeHead(200,{'Content-Type':file[0],'Cache-Control':file[0].startsWith('text')?'no-store':'public,max-age=86400','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','X-Robots-Tag':'noindex'});res.end(file[1])
})
const rooms=new Map(),key=()=>randomBytes(24).toString('hex'),shuffle=a=>{a=[...a];for(let i=a.length-1;i;i--){let j=randomInt(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function send(w,x){if(w?.readyState===1)w.send(JSON.stringify(x))}
function fail(w){send(w,{expired:true});w?.close()}
function end(r){rooms.delete(r.id);for(let p of [...r.p,...r.wait.values()])if(p)fail(p.w)}
function phase(r,t){r.t=t;r.v++;r.ready=[false,false]}
function begin(r){
r.a=[null,null];r.g=[null,null];r.em=['',''];r.guess=[2,5,8,11,14,17,20,23,29,34].includes(r.n)&&!r.extra
phase(r,r.n===36?'done':r.n===24&&!r.vote?'vote':'play')
}
function sync(r){
r.p.forEach((p,i)=>{
if(!p)return
let b=r.p[1-i]
if(i&& !r.ok)return
send(p.w,{id:r.id,token:p.token,i,n:r.n,t:r.t,v:r.v,ready:r.ready,names:r.p.map(x=>x?.name||''),online:!!b?.w,waiting:!i&&r.wait.size>0,adult:r.adult,
q:['play','show'].includes(r.t)?r.extra||r.deck[r.n]:null,extra:!!r.extra,used:p.used,
a:r.t==='show'?r.a:r.a.map((x,j)=>i===j?x:x!==null),guess:r.guess,g:r.t==='show'?r.g:r.g[i],em:r.em,h:r.t==='done'?r.h:null})
})
}
function attach(r,p,w){if(p.w)p.w.close(4001);p.w=w;w.r=r;w.p=p;if(p.code)send(w,{id:r.id,token:p.token,code:p.code});sync(r)}
const ws=new WebSocketServer({server,maxPayload:2048,verifyClient:({origin,req})=>origin==='https://'+req.headers.host||origin==='http://localhost:'+server.address().port})
ws.on('connection',w=>{
w.alive=true;w.on('pong',()=>w.alive=true);w.on('error',()=>{})
let count=0;let interval=setInterval(()=>count=0,3000)
w.on('close',()=>{clearInterval(interval);if(w.p?.w===w){w.p.w=null;sync(w.r)}})
w.on('message',raw=>{
if(++count>40)return w.close()
let d;try{d=JSON.parse(raw)}catch{return}
if(!d||typeof d.k!='string')return
let {k,x}=d,r=w.r,p=w.p
if(!r){
r=rooms.get(d.id)
if(k==='resume'){
let u=r&&[...r.p,...r.wait.values()].find(z=>z&&z.token===x)
return u?attach(r,u,w):fail(w)}
if(typeof x!='string'||!x.trim())return fail(w)
p={token:key(),name:x.trim().slice(0,20)}
if(k==='new'&&rooms.size<500){
let sets=bank.map(shuffle)
r={a:[null,null],g:[null,null],id:key(),p:[p,null],wait:new Map(),time:Date.now(),deck:sets.flatMap(a=>a.slice(0,6)),alt:sets[2].slice(6,12),n:0,h:[],v:0}
phase(r,'lobby');rooms.set(r.id,r)
}else if(k==='join'&&r&&!r.ok&&r.wait.size<12){
do{p.code=String(randomInt(100000,1000000))}while(r.wait.has(p.code))
p.since=Date.now();r.wait.set(p.code,p)
}else return fail(w)
return attach(r,p,w)
}
if(p.w!==w||rooms.get(r.id)!==r)return
if(k==='pulse')return send(w,{pulse:true})
if(p.code)return
if(d.v!==r.v)return sync(r)
if(r.t==='break'&&k==='next'){begin(r);return sync(r)}
let i=r.p.indexOf(p),j=1-i
if(k==='end'&&!i)return end(r)
if(k==='allow'&&!i&&!r.ok){
let guest=r.wait.get(x)
if(!guest||Date.now()-guest.since>600000)return send(w,{error:'Проверь код. Он действует 10 минут.'})
r.p[1]=guest;delete guest.code;r.ok=true
for(let u of r.wait.values())if(u!==guest)fail(u.w)
r.wait.clear();phase(r,'lobby')
}
if(!r.ok)return
let choice=x===0||x===1
if(r.t==='vote'&&k==='vote'&&choice&&!r.ready[i]){
r.ready[i]=true;r.no=r.no||x===0
if(r.ready.every(Boolean)){r.vote=true;r.adult=!r.no;if(r.no)r.deck.splice(24,6,...r.alt);begin(r)}
}else if(r.t==='play'){
if(k==='skip'){r.a=[null,null];r.g=[null,null];phase(r,'show')}
if(k==='pick'&&choice&&r.a[i]===null)r.a[i]=x
if(k==='guess'&&choice&&r.guess&&r.a[i]!==null&&r.g[i]===null)r.g[i]=x
if(r.a.every(Number.isInteger)&&(!r.guess||r.g.every(Number.isInteger)))phase(r,'show')
}else if(r.t==='show'&&k==='em'&&['Тоже так хочу','Расскажешь?','Вот это сюрприз'].includes(x))r.em[i]=x
else if(r.t==='show'&&k==='custom'&&!p.used&&!r.extra&&!r.pending&&!r.ready[i]&&Array.isArray(x)&&x.length===2&&x.every(y=>typeof y==='string'&&y.trim()&&y.length<=90)){r.pending=x;p.used=true;r.ready[i]=true}
else if(['show','lobby'].includes(r.t)&&k==='next')r.ready[i]=true
if(r.ready.every(Boolean)){
if(r.t==='show'){
r.h.push({q:r.extra||r.deck[r.n],a:r.a,g:r.g,round:Math.floor(r.n/6),extra:!!r.extra})
if(r.pending){r.extra=r.pending;r.pending=null;begin(r)}
else{r.extra=null;r.n++;if(r.n%6===0&&r.n<36)phase(r,'break');else begin(r)}
}else begin(r)
}
sync(r)
})
})
setInterval(()=>{for(let w of ws.clients){if(!w.alive)w.terminate();else{w.alive=false;w.ping()}}
for(let r of rooms.values()){
if(Date.now()-r.time>=86400000)end(r)
else for(let [c,u] of r.wait)if(Date.now()-u.since>600000){r.wait.delete(c);fail(u.w);sync(r)}
}},15000)
server.listen(process.env.PORT||3000,'0.0.0.0')
