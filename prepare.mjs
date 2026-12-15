import {readdirSync,readFileSync,writeFileSync} from 'node:fs'
for(const f of readdirSync('static').filter(x=>x.endsWith('.data-uri'))){
 const [prefix,body]=readFileSync('static/'+f,'utf8').trim().split(',')
 if(!/^data:(image\/webp|font\/(woff2|ttf));base64$/.test(prefix))throw Error(f)
 writeFileSync('static/'+f.slice(0,-9),Buffer.from(body,'base64'))
}
for(const name of ['server','views','integrations']){
 const source=process.env[name.toUpperCase()+'_SOURCE']
 if(source)writeFileSync(name+'.mjs',source)
}
