export const names=['Контур','Горизонт','Причал','Мыс'],states=['Свободен','В резерве','Продан']
export const desc=['Компактный дом с тихим спальным крылом. Из общей комнаты можно выйти прямо на террасу.','Все комнаты собраны вдоль одной оси. Длинный навес защищает остекление от высокого летнего солнца.','Два крыла образуют укрытую от ветра террасу. От гостиной к воде ведёт деревянный настил.','Два частных крыла обращены во внутренний двор. За длинным столом у камина собирается вся семья.']
export const settings={brand:'Тихий Мыс',line:'Место, где время',second:'принадлежит вам.',intro:'32 частные резиденции на берегу озера. Архитектура, созданная для жизни в собственном ритме.',story:'Между домами оставлены полосы соснового леса. Террасы обращены к свету, а окна спален выходят в тихую часть сада.',contact:'',final:'Встретимся у воды'}
export const seed=Array.from({length:32},(_,i)=>{
 const t=i%4,k=Math.floor(i/4)
 return {id:i+1,t,area:[180,240,300,364][t]+k*8,land:12+t*4+k,price:[38,51,65,81][t]+2*k,beds:[2,3,3,4][t],state:[4,14,25,30].includes(i)?2:[2,7,12,17,26].includes(i)?1:0,photo:'/h'+t+'.webp',plan:'',interior:'/s1.webp'}
})
export const pad=n=>String(n).padStart(2,'0'),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
export function payment(price,down,rate,years){
 const sum=price*1e6*(1-down/100),r=rate/1200
 return Math.round(r?sum*r/(1-(1+r)**(-years*12)):sum/(years*12))
}
export function floor({t,beds,plan}){
 if(plan)return '<img src="'+esc(plan)+'" alt="Планировка">'
 const w=[460,620,540,620][t],bw=w/beds,h=[320,254,346,360][t],wing=t>=2
 return `<svg role="img" aria-label="Схема этажа" viewBox="-20 -20 ${w+40} ${h+45}" xmlns="http://www.w3.org/2000/svg">
 <defs><pattern id="boards" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 0V6" stroke="#b09a81"/></pattern></defs>
 <rect width="${w}" height="${h}" fill="url(#boards)"/>
 <g stroke="#19252e" stroke-width="5" fill="#faf8f2"><path d="M0 0H${w}V${t===3?h:218}H${t===3?w-125:w}V218H${wing?128:0}V${wing?h:218}H0Z"/>
 ${Array.from({length:beds},(_,i)=>`<g transform="translate(${i*bw} 0)"><path d="M0 0V98H${bw-24}"/><path stroke-width="1" d="M${bw} 98v-24a24 24 0 0 0-24 24M16 8h54v56H16Z M16 22h54 M43 8v14"/><text x="15" y="87" stroke="none" fill="#19252e" font-size="12">Спальня ${i+1}</text></g>`).join('')}
 <path d="M0 142H85v18m0 22v36M${w} 142h-92v18m0 22v36"/>
 <g stroke-width="1.5" fill="none"><path d="M114 151h73v35h-73zM123 148v-6h20v6m12 0v-6h20v6M123 189v6h20v-6m12 0v6h20v-6M${w-200} 155h76v26h-76zM${w-200} 164h76"/><circle cx="${w-162}" cy="199" r="11"/></g>
 <path stroke="#92aab6" d="M135 218H${w-135}"/></g>
 <g fill="#19252e" text-anchor="middle" font-family="sans-serif" font-size="13"><text x="42" y="182">Ванная</text><text x="${w-46}" y="182">Холл</text><text x="${w/2}" y="133">Кухня · гостиная</text><text x="${w/2}" y="${(h+218)/2+5}">Терраса</text>${wing?'<text x="64" y="282">Кабинет</text>':''}${t===3?'<text x="558" y="282">Салон</text>':''}</g></svg>`
}
