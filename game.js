const $=s=>document.querySelector(s),back=$('#back'),sound=$('#sound'),audio=new Audio(),pics=[],seq=[...Array(6).keys()]
let key,t,n=0,muted=false,ctx,gain,source,busy=false,attempt=0,fade,ready=false,playing=false,timer
const art=a=>'<div class="art '+a+'"><img src="'+a+'.webp" alt="Сима"></div>'
const go=a=>'<button class="go">'+a+'</button>'
const txt=a=>'<p>'+a+'</p>'
const raw=async f=>{let r=await fetch(f);if(!r.ok)throw Error(f);return r.arrayBuffer()}
const decrypt=async b=>crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},key,b.slice(12))
const url=(b,type)=>URL.createObjectURL(new Blob([b],{type}))
function icon(){sound.innerHTML='<svg viewBox="0 0 24 24"><path d="M3 9h4l6-5v16l-6-5H3zM'+(muted?'17 9l5 6m0-6-5 6':'16 8q4 4 0 8m3-11q6 7 0 14')+'"/></svg>';sound.setAttribute('aria-label',muted?'Включить звук':'Выключить звук')}
function volume(){if(!gain)return;gain.gain.setTargetAtTime(muted||n<2?0:n===14?.09:n>=8?.27:.58,ctx.currentTime,.42)}
function initAudio(){try{if(!ctx){ctx=new AudioContext();source=ctx.createMediaElementSource(audio);gain=ctx.createGain();source.connect(gain);gain.connect(ctx.destination);gain.gain.value=0}ctx.resume()}catch{}}
function play(){initAudio();if(!audio.src)return;audio.muted=muted;audio.play().then(()=>playing=true).catch(()=>{muted=true;icon()});volume()}
sound.onclick=()=>{muted=!muted;audio.muted=muted;icon();if(!muted&&n>=2)play();volume()}
function noise(purr=false){
 if(!ctx||muted)return
 let len=purr?5:.28,b=ctx.createBuffer(1,ctx.sampleRate*len,ctx.sampleRate),d=b.getChannelData(0)
 for(let i=0;i<d.length;i++){let x=i/ctx.sampleRate;d[i]=(Math.random()-.5)*Math.sin(Math.PI*x/len)*(purr?.25*(1+Math.sin(154*x))*(.6+.4*Math.sin(4*x)):.085)}
 let a=ctx.createBufferSource(),f=ctx.createBiquadFilter();a.buffer=b;f.type='lowpass';f.frequency.value=purr?540:2200;a.connect(f);f.connect(ctx.destination);a.start()
}
async function load(){
 try{
 let h=location.hash.slice(1)
 if(!h){$('#status').textContent='У этого письма есть адресат. Открой полную ссылку, которую тебе прислали.';return}
 key=await crypto.subtle.importKey('raw',Uint8Array.from(atob(h.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)),'AES-GCM',false,['decrypt'])
 t=JSON.parse(new TextDecoder().decode(await decrypt(await raw('story.bin'))))
 render()
 for(let a of ['flowers','hug','sleep'])new Image().src=a+'.webp'
 await Promise.all([Promise.all(seq.map(async i=>{pics[i]=url(await decrypt(await raw(i+'.bin')),'image/webp')})),(async()=>{
 let list=await Promise.all(Array.from({length:11},(_,i)=>raw('m'+String(i).padStart(2,'0'))))
 audio.src=url(await decrypt(await new Blob(list).arrayBuffer()),'audio/mpeg');audio.preload='auto';audio.load()
 })()])
 ready=true;if(n===1)enable()
 }catch(e){let p=$('#status')||$('main');p.innerHTML='Не удалось открыть письмо. Проверь соединение и полную ссылку.<br><button class="small" onclick="location.reload()">Попробовать ещё раз</button>'}
}
function enable(){let b=$('.go');b.disabled=!ready;b.textContent=ready?'Открыть конверт':'Секундочку…';$('.env').disabled=!ready}
function next(){if(busy)return;initAudio();if(n===1){if(!ready)return;busy=true;$('.env').classList.add('open');noise();if(!muted)play();timer=setTimeout(()=>{busy=false;n=2;render()},980);return}
 if(n>=2&&n<=9)noise()
 if(n===14||n===-1){n=0;audio.pause();audio.currentTime=0;attempt=0;playing=false}else n++
 render()
}
back.onclick=()=>{if(busy)return;n=Math.max(0,n-1);if(n<2)audio.pause();render()}
function letter(s){return '<article>'+s.split('\n\n').map((x,i)=>i===0||x===t.last.split('\n').at(-1)?'<p class="hand">'+x+'</p>':txt(x)).join('')+'</article>'}
function render(){
 clearTimeout(timer);let v='';back.hidden=n<=0;sound.hidden=n<0;icon();volume()
 if(n===-1)v=art('sleep')+txt(t.speech[0])+'<button class="go">Вернуться</button>'
 if(n===0)v=art('start')+'<h1>'+t.hi+'</h1><p id="msg">'+t.prompt+'</p><nav>'+go('Да, конечно')+'<button class="small" id="no">Нет</button></nav>'
 if(n===1)v='<h1>Секретная доставка</h1>'+txt(t.speech[1])+'<button class="env"><span>'+t.name+'</span></button>'+go('Открыть конверт')
 if(n>=2&&n<=7){let i=n-2;v='<figure style="--r:'+(i%2?1.6:-1.6)+'deg"><div class="scene"><img class="'+(i>1?'tall':'')+'" src="'+pics[i]+'" alt="'+t.alt[i]+'">'+(i===5?'<i class="glow"></i>':'')+'</div>'+(i<5?'<figcaption>'+t.captions[i]+'</figcaption>':'')+'</figure>'+go(i===5?'К письму':'Дальше →')}
 if(n===8)v=art('sleep')+txt(t.speech[2])+go('Развернуть письмо')
 if(n===9)v=letter(t.letter)+go('Сложить письмо')
 if(n===10)v=art('sleep')+txt(t.speech[3])+go('Что там, Сима?')
 if(n===11)v=art('flowers')+txt(t.speech[4])+go('Принять цветы')
 if(n===12)v=letter(t.last)+go('Дальше')
 if(n===13)v=art('flowers')+txt(t.speech[5])+go('Иди ко мне, Сима')
 if(n===14){v=art('hug')+'<h1>'+t.end+'</h1><button class="go">Сначала</button>';noise(true);timer=setTimeout(()=>gain?.gain.setTargetAtTime(0,ctx.currentTime,1.5),6000)}
 let m=document.createElement('main');m.innerHTML=v;$('main').replaceWith(m);window.scrollTo(0,0);$('.go').onclick=next
 if(n===1){enable();$('.env').onclick=next}
 if(n===0){$('#no').onclick=()=>{if(attempt++){n=-1;render();return}$('#msg').textContent=t.joke;$('#no').style.transform='translate(-4px,-6px) rotate(6deg)';$('#no').textContent='Не сейчас'}}
 if(n===14){$('.go').className='small';$('.hug').onclick=()=>noise(true)}
 if(n>=2&&n<=7){let f=$('figure'),x,y,skip=false;f.onclick=()=>{if(!skip)next()};f.ontouchstart=e=>{x=e.touches[0].clientX;y=e.touches[0].clientY;skip=false};f.ontouchend=e=>{let d=e.changedTouches[0].clientX-x;if(Math.abs(d)>45&&Math.abs(d)>Math.abs(e.changedTouches[0].clientY-y)){skip=true;d<0?next():back.click()}}}
}
document.onkeydown=e=>{if(!t||busy)return;if(e.key==='ArrowRight'&&n>=2&&n<=7)next();if(e.key==='ArrowLeft'&&n>0)back.click()}
window.onhashchange=()=>location.reload()
load()
