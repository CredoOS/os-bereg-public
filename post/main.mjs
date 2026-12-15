import http from 'node:http'
import {createDecipheriv,createHmac} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
const page=readFileSync('index.html','utf8')
const fonts=page.match(/data:font\/woff;base64,[A-Za-z0-9+/=]+/g)
const secret=process.env.POST_SECRET
const payload=Buffer.from(process.env.POST_DATA,'base64')
const headers={'Content-Type':'text/html;charset=utf-8','Cache-Control':'private,no-store','X-Robots-Tag':'noindex, nofollow','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"}
http.createServer(async(req,res)=>{
 if(req.url==='/healthz')return res.end('ok')
 if(req.method!=='POST'||req.url!=='/open'){res.writeHead(200,headers);return res.end(page)}
 try{
 let body=''
 req.setEncoding('utf8')
 for await(const part of req){body+=part;if(body.length>2048)throw Error()}
 const {name,key}=JSON.parse(body)
 if(typeof name!=='string'||typeof key!=='string'||!/^[a-f0-9]{48}$/.test(key))throw Error()
 const derived=createHmac('sha256',secret).update(key+':'+name.trim().replace(/^@/,'').toLowerCase()).digest()
 const cipher=createDecipheriv('aes-256-gcm',derived,payload.subarray(0,12))
 cipher.setAuthTag(payload.subarray(12,28))
 const html=gunzipSync(Buffer.concat([cipher.update(payload.subarray(28)),cipher.final()])).toString().replace('PEN',fonts[0]).replace('BOOK',fonts[1])
 res.writeHead(200,{...headers,'X-Post':'gift'})
 res.end(html)
 }catch{res.writeHead(403,headers);res.end('Мяу, это не вы.')}
}).listen(Number(process.env.PORT)||10000,'0.0.0.0')
