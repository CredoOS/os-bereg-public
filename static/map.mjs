import {pad,names,states} from './model.mjs'
export function setup(houses,open){
 const $=s=>document.querySelector(s),box=$('#map'),f=$('#filters')
 let seed=42
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const coords=houses.slice(0,32).map((o,i)=>{
 const r=Math.floor(i/8),c=i%8
 return {o,x:112+c*88,y:[73,190,337,454][r],dy:Math.round(14*Math.sin(c*.7)-c*2)}
 })
 const coast='M0 0H840Q961 85 921 260T963 436Q927 566 733 586T384 649Q220 652 0 603Z'
 let trees=''
 for(let i=0;i<1950;i++){
 const x=rand()*965,y=rand()*660,r=4+rand()*11
 if(y>42&&y<560&&x>80&&x<846&&rand()>.13)continue
 trees+=`<use href="#pine" transform="translate(${~~x} ${~~y}) scale(${(r/10).toFixed(1)})"/>`
 }
 box.innerHTML=`<svg viewBox="0 0 1020 710" aria-label="Генплан, участки с 1 по 32">
 <defs><path id="cape" d="${coast}"/><clipPath id="shore"><use href="#cape"/></clipPath><g id="pine" stroke="#718379" stroke-width=".6"><circle cx="4" cy="5" r="10" fill="#19252e" opacity=".14"/><circle r="10" fill="#a5ad99"/><path d="M-8 -4L8 4M-6 7L6 -7M-2 -9L2 9M-9 2L9 -2"/></g></defs>
 <use href="#cape" fill="#ded9c8" stroke="#eff1e4" stroke-width="8"/><g clip-path="url(#shore)" id="forest">${trees}</g>
 <g fill="none" stroke="#faf7ec" stroke-width="17" stroke-linejoin="round"><path d="M0 307H858M82 307V185Q300 205 485 181T853 161V424Q618 416 442 448T82 449V307"/></g>
 <path d="M83 464Q76 567 201 592T561 589Q849 561 880 479T897 198" fill="none" stroke="#79593e" stroke-width="3" stroke-dasharray="6 6"/>
 <path d="M555 592V688H606" fill="none" stroke="#89694f" stroke-width="12"/>
 <g font-family="sans-serif" font-size="17" fill="#19252e"><text x="24" y="286">Въезд</text><text x="641" y="654" letter-spacing="9">ОЗЕРО</text><text x="392" y="614">Павильон</text><rect x="503" y="591" width="38" height="22"/><text x="463" y="681">Причал</text><text x="958" y="67">С</text><path d="M964 80l-9 52 9-10 9 10Z"/></g>
 ${coords.map(({o,x,y,dy},i)=>{
 const d=i%8===7?dy:coords[i+1].dy
 return `<g transform="translate(${x} ${y+dy})" role="button" aria-label="Участок ${o.id}, ${states[o.state]}" tabindex="0" data-lot="${o.id}" class="lot">
 <path class="plot" d="M0 0L88 ${d-dy}v108L0 108Z" stroke="#887d6e" fill="#f3eddb" fill-opacity=".72"/>
 <g class="building" transform="translate(15 14)" fill="#687077" stroke="#fff"><path d="${['M5 0H49V27H5Z','M0 0H60V19H0Z','M0 0H56V15H20V36H0Z','M0 0H60V36H43V15H17V36H0Z'][o.t]}"/><path d="M2 40H56" stroke="#ab866a" stroke-width="5"/></g>
 <circle cx="44" cy="79" r="20" fill="${['#19252e','#925834','#68737b'][o.state]}"/><text x="44" y="85" font-size="18" fill="white" text-anchor="middle">${pad(o.id)}</text></g>`
 }).join('')}</svg><div><button aria-label="Уменьшить" data-z="0.75">−</button><button aria-label="Весь план" data-z="0">⤢</button><button aria-label="Увеличить" data-z="1.5">+</button></div>`
 const svg=box.querySelector('svg'),pts=new Map()
 let z=1,x=0,y=0,moved=false,dist=0
 function paint(){
 x=Math.max(0,Math.min(x,1020-1020/z));y=Math.max(0,Math.min(y,710-710/z))
 svg.setAttribute('viewBox',[x,y,1020/z,710/z].join(' '))
 }
 function zoom(n){const prev=z;z=n?Math.min(5,Math.max(1,z*n)):1;x+=510/prev-510/z;y+=355/prev-355/z;paint()}
 svg.onpointerdown=e=>{if(!pts.size)moved=false;pts.set(e.pointerId,e);dist=0}
 svg.onpointermove=e=>{
 const p=pts.get(e.pointerId);if(!p)return
 const dx=e.clientX-p.clientX,dy=e.clientY-p.clientY
 if(!moved&&Math.hypot(dx,dy)<5)return
 moved=true;svg.setPointerCapture(e.pointerId);pts.set(e.pointerId,e)
 if(pts.size===2){const [a,b]=pts.values(),d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);if(dist)zoom(d/dist);dist=d}
 else{const k=Math.max(1020/svg.clientWidth,710/svg.clientHeight)/z;x-=dx*k;y-=dy*k;paint()}
 }
 svg.onpointerup=svg.onpointercancel=e=>pts.delete(e.pointerId)
 box.onclick=e=>{const b=e.target.closest('[data-z]');if(b)return zoom(+b.dataset.z)
 const g=e.target.closest('.lot');if(!moved&&g)pick(+g.dataset.lot)}
 svg.onkeydown=e=>{if(['Enter',' '].includes(e.key)&&e.target.dataset.lot){e.preventDefault();pick(+e.target.dataset.lot)}}
 $('#trees').onchange=e=>$('#forest').style.display=e.target.checked?'':'none'
 $('#buildings').onchange=e=>box.querySelectorAll('.building').forEach(b=>b.style.display=e.target.checked?'':'none')
 function pick(id){box.querySelectorAll('.lot').forEach(g=>g.classList.toggle('selected',+g.dataset.lot===id));open(id)}
 $('#list').onclick=e=>{const b=e.target.closest('[data-row]');if(b)pick(+b.dataset.row)}
 function update(){
 const v=Object.fromEntries(new FormData(f)),a=houses.filter(o=>(!v.id||pad(o.id).includes(v.id.trim()))&&(!v.t||o.t===+v.t)&&(!v.state||o.state===+v.state)&&(!v.price||o.price<=+v.price)&&o.area>=+v.area)
 $('#total').textContent='Найдено: '+a.length+' / '+houses.length
 $('#list').innerHTML=a.map(o=>`<button data-row="${o.id}"><img loading="lazy" src="${o.photo}" alt=""><span>№ ${pad(o.id)} · ${names[o.t]}<br>${o.area} м² · ${o.price} млн ₽<br><span class="st${o.state}">${states[o.state]}</span></span><span><svg aria-hidden="true" class="arrow" viewBox="0 0 20 20"><path d="M3 17L17 3M4 3H17V16" stroke="currentColor" fill="none" stroke-width="1.3"/></svg></span></button>`).join('')||'<p>Измените параметры поиска</p>'
 box.querySelectorAll('.lot').forEach(g=>{const off=!a.some(o=>o.id===+g.dataset.lot);g.classList.toggle('off',off);g.setAttribute('tabindex',off?-1:0);g.setAttribute('aria-disabled',off)})
 }
 f.oninput=update;f.onreset=()=>setTimeout(update);f.onsubmit=e=>e.preventDefault();update()
}
