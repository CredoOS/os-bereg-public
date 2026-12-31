const fs=require('fs'),c=require('crypto'),e=process.env,read=f=>fs.readFileSync(f,'utf8')
function open(b){
 b=Buffer.from(b,'base64')
 let a=c.createDecipheriv('aes-256-gcm',Buffer.from(e.KEY,'hex'),b.subarray(0,12))
 a.setAuthTag(b.subarray(-16))
 return Buffer.concat([a.update(b.subarray(12,-16)),a.final()])
}
const pkg=JSON.parse(open(read('game.bin'))),music=open(read('partaa')+read('partab'))
const db=e.REDIS?new (require('ioredis'))(e.REDIS,{maxRetriesPerRequest:1,connectTimeout:4000}):null
db?.on('error',()=>console.error('cache unavailable'))
let memory={},paths={'/':['text/html; charset=utf-8',read('index.html')],'/sw.js':['text/javascript',read('sw.js')],'/song':['audio/mpeg',music],'/cover':['image/webp',Buffer.from(pkg.pic,'base64')],'/icon.png':['image/png',Buffer.from(pkg.icon,'base64')],'/app.webmanifest':['application/manifest+json',JSON.stringify({name:'Не вслух.',short_name:'Не вслух',display:'standalone',start_url:'/',scope:'/',theme_color:'#120e14',background_color:'#120e14',icons:[{src:'/icon.png',sizes:'512x512',type:'image/png'}]})]}
for(let lang of ['latin','cyrillic'])paths['/m'+lang]=['font/woff2',fs.readFileSync('node_modules/@fontsource-variable/onest/files/onest-'+lang+'-wght-normal.woff2')]
for(let [f,image] of Object.entries(JSON.parse(open(read('photoaa')+read('photoab')))))paths['/'+f]=['image/webp',Buffer.from(image,'base64')]
for(let j=0;j<4;j++)paths['/theme'+j]=['audio/mpeg',open(read('suite'+j+'.bin'))]
let limits=new Map()
setInterval(()=>limits.clear(),60000)
require('http').createServer(async(req,res)=>{
res.setHeader('X-Flight','dew-02')
res.setHeader('Cache-Control','no-store');res.setHeader('X-Robots-Tag','noindex');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','DENY')
const send=(d,s=200,m='application/json')=>{res.writeHead(s,{'Content-Type':m});res.end(m==='application/json'?JSON.stringify(d):d)}
try{
let url=req.url.split('?')[0],asset=paths[url]
if(url==='/play'||url==='/flight'||url==='/flight/')asset=paths['/']
if(url==='/health')return db&&await db.ping()==='PONG'?send({ok:true}):send({},503)
if(Array.isArray(asset)&&asset[0]==='audio/mpeg'){
 const b=asset[1],m=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
 res.setHeader('Accept-Ranges','bytes')
 if(m){
  const start=+m[1],end=m[2]?Math.min(+m[2],b.length-1):b.length-1
  if(start>end){res.setHeader('Content-Range','bytes */'+b.length);return send('',416,'text/plain')}
  res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+b.length)
  res.setHeader('Content-Length',end-start+1)
  return send(b.subarray(start,end+1),206,asset[0])
 }
 res.setHeader('Content-Length',b.length)
}
if(Array.isArray(asset))return send(asset[1],200,asset[0])
if(req.method!=='POST'||!['/start','/finish'].includes(url))return send({},404)
let i=[e.A,e.B].indexOf(req.headers.authorization)
if(i<0||!req.headers.authorization)return send({},403)
let body=''
req.setEncoding('utf8')
for await (let p of req){body+=p;if(body.length>65000)return send({},413)}
let data=JSON.parse(body)
if(url==='/start'){
 if(i&&data.code!==e.CODE){
 let n=(limits.get(i)||0)+1;limits.set(i,n);return send({},n>20?429:403)}
 if(limits.get(i)>20)return send({},429)
 return send({i,story:pkg.story,app:pkg.app,version:'dew-02'})}
let x=data.answers
if(!Array.isArray(x)||x.length!==57||!x.every(a=>typeof a==='string'&&a.length<=600))return send({},400)
const seal=x=>{let iv=c.randomBytes(12),a=c.createCipheriv('aes-256-gcm',Buffer.from(e.KEY,'hex'),iv);return Buffer.concat([iv,a.update(JSON.stringify(x)),a.final(),a.getAuthTag()]).toString('base64')}
let key='dew01.'+i,peer='dew01.'+(1-i)
if(db)await db.set(key,seal(x),'EX',259200,'NX')
else memory[key]??=seal(x)
let both=db?await db.mget(key,peer):[memory[key],memory[peer]]
if(!both[0]||!both[1])return send({wait:true})
let [a,b]=both.map(y=>JSON.parse(open(y)))
let out=a.map((ans,k)=>!ans||!b[k]?null:k>=44&&k<=47?ans==='Да'&&b[k]==='Да'?['Да','Да']:null:[ans,b[k]])
send({out})
}catch{send({},503)}
}).listen(e.PORT||3336,'0.0.0.0')
