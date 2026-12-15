import {names,states,esc} from './model.mjs'
const $=s=>document.querySelector(s),root=$('#panel'),{demo}=JSON.parse($('#data').textContent)
async function api(url,body){
 const r=await fetch('/api/'+url,body?{method:'POST',headers:{'Content-Type':'application/json','X-Cape':'1'},body:JSON.stringify(body)}:{})
 if(!r.ok)throw Error(r.status===409?'Номер уже занят':r.status===401?'Требуется вход':'Проверьте данные, размер файлов и частоту запросов')
 return r.json()
}
const input=(k,label,v,type='number')=>`<label>${label}<input type="${type}" name="${k}" value="${esc(v)}" ${k==='contact'?'':'required'}></label>`
function login(){
 root.innerHTML=`<form>${demo?'<p>Изолированная демонстрация на 2 часа. Изменения видны только в этом браузере. Загрузка файлов доступна в рабочей версии.</p>':input('key','Ключ доступа','','password')}<button>${demo?'Открыть демопанель':'Войти'}</button></form>`
 $('form').onsubmit=async e=>{e.preventDefault();await api('login',{key:e.target.key?.value});await load()}
}
window.onunhandledrejection=e=>{e.preventDefault();alert(e.reason.message)}
async function load(id=1,message=''){
 const {houses,cfg,leads}=await api('manage')
 root.innerHTML=`<div class="bar"><span role="status">${message|| (demo?'Личная демонстрация':'Рабочий режим')}</span><button id="exit">Выйти</button></div>
 <h2>Резиденции</h2><select aria-label="Объект" id="object">${houses.map(o=>`<option value="${o.id}">№ ${o.id} · ${names[o.t]} · ${o.price} млн ₽</option>`).join('')}<option value="0">Добавить дом</option></select>
 <form id="house"></form><h2>Заявки</h2><div class="bar"><label>Номер дома<input id="query" type="search"></label><button id="export">Экспорт CSV ↓</button></div><div class="table"></div>
 <h2>Проект</h2><form id="cfg">${Object.keys(cfg).map((k,i)=>input(k,['Название','Заголовок','Вторая строка','Описание','О месте','Контакты','Финал'][i],cfg[k],'text')).join('')}<button>Обновить тексты</button></form>`
 $('#exit').onclick=async()=>{await api('logout',{});login()}
 const select=$('#object'),form=$('#house');select.value=id
 function edit(){
 const o=houses.find(x=>x.id===+select.value)||{id:Math.max(...houses.map(x=>x.id))+1,t:0,state:0,area:180,land:12,price:38,beds:2}
 form.innerHTML=(+select.value?'':input('id','Номер',o.id)+'<p>Новые дома доступны в списке. Для участка нужны координаты на плане.</p>')+
 [['t','Тип',names],['state','Статус',states]].map(([k,l,a])=>`<label>${l}<select name="${k}">${a.map((v,i)=>`<option value="${i}" ${o[k]===i?'selected':''}>${v}</option>`).join('')}</select></label>`).join('')+
 ['price','area','land','beds'].map((k,i)=>input(k,['Цена, млн ₽','Дом, м²','Участок, сот.','Спален'][i],o[k])).join('')+
 ['photo','interior','plan'].map((k,i)=>`<label>${['Фасад','Интерьер','План'][i]}${demo?'':`<input type="file" id="${k}" accept="image/png,image/jpeg,image/webp">`}<input type="checkbox" id="reset${k}"> Сбросить</label>`).join('')+'<button>Сохранить дом</button>'
 }
 select.onchange=edit;edit()
 form.onsubmit=async e=>{
 e.preventDefault()
 const b={id:+select.value,create:!+select.value};for(const [k,v] of new FormData(form))b[k]=+v
 for(const k of ['photo','interior','plan']){
 const file=$('#'+k)?.files[0]
 if(file)b[k]=await new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result.split(',')[1]);reader.onerror=no;reader.readAsDataURL(file)})
 else if($('#reset'+k).checked||k==='photo'&&houses.find(h=>h.id===b.id)?.t!==b.t)b[k]='reset'
 }
 await api('manage/home',b);await load(b.id,'Сохранено · № '+b.id)
 }
 $('#cfg').onsubmit=async e=>{e.preventDefault();await api('manage/settings',Object.fromEntries(new FormData(e.target)));await load(1,'Тексты сохранены')}
 const rows=()=>leads.filter(x=>String(x.house).includes($('#query').value)).map(x=>[x.id,x.created,x.house,"'"+x.phone])
 function list(){$('.table').innerHTML='<table><tr><th>№</th><th>Дата UTC</th><th>Дом</th><th>Контакт</th></tr>'+rows().map(a=>'<tr>'+a.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</table>'}
 $('#query').oninput=list;list()
 $('#export').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff№;Дата UTC;Дом;Контакт\n'+rows().map(x=>x.join(';')).join('\n')],{type:'text/csv'}));a.download='leads.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
}
if(JSON.parse($('#data').textContent).authenticated)load().catch(login);else login()
