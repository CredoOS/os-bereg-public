import {pad,names,states,floor,payment,esc} from './model.mjs'
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const {houses,o,demo,privacy,metric}=JSON.parse($('#data').textContent)
const find=id=>houses.find(h=>h.id===+id),dialog=$('#modal'),inside=$('#inside'),calc=$('#calc')
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
function motion(){
 const y=scrollY
 $('header').classList.toggle('solid',y>45)
 $('#progress').style.transform='scaleX('+y/Math.max(1,document.documentElement.scrollHeight-innerHeight)+')'
 if(!o&&!reduced&&y<innerHeight*1.6){
 $('.hero picture').style.transform='translateY('+y*.25+'px) scale('+(1+y*.00013)+')'
 $('.copy').style.transform='translateY('+y*.1+'px)'
 $('.copy').style.opacity=Math.max(0,1-y/innerHeight*1.45)
 }
}
addEventListener('scroll',motion,{passive:true});motion()
const io=new IntersectionObserver(items=>items.forEach(i=>{if(i.isIntersecting)i.target.classList.remove('wait')}))
all('figure').forEach(el=>{el.classList.add('wait');io.observe(el)})
all('details').forEach((el,i)=>el.ontoggle=()=>{if(el.open)$('#texture').src='/m'+i+'.webp'})
let saved=[],compare=[]
try{[saved,compare]=['saved','compare'].map(k=>JSON.parse(localStorage.getItem('cape-'+k)||'[]').filter(find))}catch{}
function sync(){
 $('#count').textContent=saved.length||''
 all('[data-save]').forEach(b=>b.textContent=saved.includes(+b.dataset.save)?'♥ В избранном':'♡ В избранное')
 all('[data-compare]').forEach(b=>b.textContent=compare.includes(+b.dataset.compare)?'✓ В сравнении':'+ Сравнить')
 try{localStorage.setItem('cape-saved',JSON.stringify(saved));localStorage.setItem('cape-compare',JSON.stringify(compare))}catch{}
}
sync()
function show(html){inside.innerHTML=html;if(!dialog.open)dialog.showModal();dialog.scrollTop=0;sync()}
const tools=id=>`<div class="actions"><button data-save="${id}"></button><button data-compare="${id}"></button></div>`
function card(id){
 const h=find(id)
 show(`<img alt="${names[h.t]}" src="${h.photo}"><h2>${names[h.t]} № ${pad(id)}</h2><p>${states[h.state]} · ${h.area} м² · ${h.land} сот. · ${h.price} млн ₽</p><a class="btn" href="/home/${id}">Открыть резиденцию <svg aria-hidden="true" class="arrow" viewBox="0 0 20 20"><path d="M3 17L17 3M4 3H17V16" stroke="currentColor" fill="none" stroke-width="1.3"/></svg></a>${tools(id)}<button data-act="saved">Перейти к сравнению →</button>`)
}
function selection(){
 show(`<div id="selection"><h2>Избранное</h2>${saved.map(find).map(h=>`<div class="bar"><a href="/home/${h.id}">${names[h.t]} № ${pad(h.id)}</a><button data-compare="${h.id}"></button><button data-save="${h.id}"></button></div>`).join('')||'Добавляйте дома с помощью ♡'}<h2>Сравнение</h2>${compare.length?`<div class="table"><table><tbody>${['Дом','Тип','Площадь','Участок','Спален','Цена','Статус',''].map((l,i)=>'<tr><th>'+l+'</th>'+compare.map(find).map(h=>'<td>'+[`<a href="/home/${h.id}">№ ${pad(h.id)} <svg aria-hidden="true" class="arrow" viewBox="0 0 20 20"><path d="M3 17L17 3M4 3H17V16" stroke="currentColor" fill="none" stroke-width="1.3"/></svg></a>`,names[h.t],h.area+' м²',h.land+' сот.',h.beds,h.price+' млн ₽',states[h.state],`<button data-compare="${h.id}"></button>`][i]+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`:'Отметьте дома для сравнения.'}<p><a class="line" href="/#c5">К генплану →</a></p></div>`)
}
function calculate(){
 const n=[0,1,2].map(i=>+calc.elements['p'+i].value)
 $('output').textContent=calc.matches(':valid')?payment(find(calc.house.value).price,...n).toLocaleString('ru')+' ₽ / мес.':'Проверьте значения'
}
calc.oninput=calculate;calc.onsubmit=e=>e.preventDefault();calculate()
function request(){
 show(`<h2>Презентация</h2><form id="request"><label>Резиденция<select name="house">${calc.house.innerHTML}</select></label>${demo?'<p>Это вымышленный проект. Тестовая заявка появится только в вашей демопанели. Контакты не нужны.</p>':`<label>Телефон<input required name="phone" type="tel" placeholder="+79001234567" pattern="[+]7[0-9]{10}"></label><label><input required name="consent" type="checkbox"> Принимаю <a href="${esc(privacy)}">условия обработки данных</a></label>`}<input hidden name="website" tabindex="-1" autocomplete="off"><button class="btn">${demo?'Отправить тестовую заявку':'Отправить заявку'}</button><span role="status"></span></form>`)
 const f=$('#request');f.house.value=calc.house.value
 f.onsubmit=async e=>{
 e.preventDefault();f.querySelector('button').disabled=true
 try{const r=await fetch('/api/request',{method:'POST',headers:{'Content-Type':'application/json','X-Cape':'1'},body:JSON.stringify({house:+f.house.value,phone:f.phone?.value,consent:f.consent?.checked,website:f.website.value})})
 if(!r.ok)throw Error()
 show('<h2>Заявка № '+(await r.json()).id+' принята</h2>'+(demo?'<a class="line" href="/admin">Посмотреть в демопанели <svg aria-hidden="true" class="arrow" viewBox="0 0 20 20"><path d="M3 17L17 3M4 3H17V16" stroke="currentColor" fill="none" stroke-width="1.3"/></svg></a>':'Мы свяжемся с вами.'))
 window.ym?.(+metric,'reachGoal','request')
 }catch{f.querySelector('button').disabled=false;f.querySelector('span').textContent='Ошибка отправки. Повторите позже.'}
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button,a');if(!b)return
 if(b.tagName==='A'){b.closest('dialog')?.close();return}
 const d=b.dataset
 if(d.move){const track=$('.track');let i=Math.round(track.scrollLeft/track.clientWidth);track.scrollTo({left:((i+ +d.move+4)%4)*track.clientWidth})}
 if(d.plan)show('<h2>'+names[find(d.plan).t]+'</h2>'+floor(find(d.plan))+'Схема этажа без масштаба')
 if(d.type){const f=$('#filters');f.reset();f.elements.t.value=d.type;f.dispatchEvent(new Event('input'));location.hash='c5'}
 if(d.act==='close')b.closest('dialog').close()
 if(d.act==='menu')$('#menu').showModal()
 if(d.act==='list'){b.textContent=$('.atlas').classList.toggle('expanded')?'Показать план':'Весь список ⇅'}
 if(d.act==='saved')selection()
 if(d.act==='request')request()
 if(d.save||d.compare){const a=d.save?saved:compare,id=+(d.save||d.compare);if(a.includes(id))a.splice(a.indexOf(id),1);else a.push(id);sync();if($('#selection'))selection()}
})
if(o){const t=$('#photos');t.onscroll=()=>$('#frame').textContent=pad(1+Math.round(t.scrollLeft/t.clientWidth))+' / 04'}
else import('./map.mjs').then(m=>m.setup(houses,card))
if(!demo&&/^\d+$/.test(metric)){const s=document.createElement('script');s.src='https://mc.yandex.ru/metrika/tag.js';s.onload=()=>window.ym?.(+metric,'init',{clickmap:true});document.head.append(s)}
