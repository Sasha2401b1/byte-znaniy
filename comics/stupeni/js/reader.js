/* След Гипербореи • навигация, крупный план и интерактивные задания. */
'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const main=$('#comic'),contents=$('#contents'),light=$('#light'),list=$('#list');
const last=BOOK.length-1, indexOf=n=>String(n).padStart(2,'0');
const steps=EDITION.layout==='steps';
const portrait=matchMedia('(max-aspect-ratio: 4/5)');
function icon(name){return '<svg aria-hidden="true"><use href="#i-'+name+'"/></svg>'}
function saved(key){try{return localStorage.getItem(EDITION.key+'-'+key)}catch{return null}}
function save(key,value){try{localStorage.setItem(EDITION.key+'-'+key,value)}catch{}}
let current=1,shot=0,large=saved('large')==='1',startPage=Math.max(1,Math.min(last,Math.trunc(Number(saved('page'))||1)));
let mobile=matchMedia('(max-width: 760px)'),savedStates=new Map();
const version=EDITION.name;
const shape=f=>f.shape||(f.clip?f.clip[0]+'% 0,'+f.clip[1]+'% 0,'+f.clip[2]+'% 100%,'+f.clip[3]+'% 100%':'0 0,100% 0,100% 100%,0 100%');
function pic(f){
 const alt=[f.description,...f.talk].filter(Boolean).join(' ');
 return '<span class="ink" style="--poly:polygon('+shape(f)+');--ar:'+f.w+'/'+f.h+'">'+pictures.tag(f.id,alt||f.cap||'Иллюстрация к комиксу',f.w,f.h)+(f.label?'<span class="filename" aria-hidden="true">'+esc(f.label)+'</span>':'')+'</span>';
}
function panel(p,k,opts=''){
 const f=p.frames[k-1],video=MOVIES[f.id],cap=f.cap&&(!steps||p.n!==2)?'<div class="caption">'+esc(f.cap)+'</div>':'';
 let pictures=pic(f);
 if(steps&&p.n===32&&mobile.matches){
  pictures='<span class="piece">'+pic(f)+'</span><span class="piece" aria-hidden="true">'+pic(f)+'</span>';
 }
 let bar='<button class="frame" style="--hit:polygon('+shape(f)+')" data-shot="'+k+'" title="'+(video?'Смотреть видео':'Увеличить кадр')+'">'+pictures+(video?'<span class="play">'+icon('play')+'Видео</span>':'')+'</button>';
 if(steps&&(p.n===33||p.n===34)&&k===1&&mobile.matches){
   bar+='<div class="readable">'+f.talk.map(t=>'<p>'+esc(t)+'</p>').join('')+'</div>';
 }
 if(f.prose){
  const blocks=f.prose.map((s,i)=>'<p class="storytext shade'+i+'">'+esc(s)+'</p>');
  if(steps&&p.n===26&&k===3)bar=blocks[0]+bar+blocks[1];
  else bar+=blocks.join('');
 }
 return '<div class="panel k'+k+'" '+opts+'>'+cap+bar+'</div>';
}
function layout(p){
 const n=p.n,frame=k=>panel(p,k),wrap=(s,cl='strip')=>'<div class="'+cl+'">'+s+'</div>';
 function strip(ids){
   const frames=ids.map(i=>p.frames[i-1]);
   if(ids.length===1)return frame(ids[0]);
   const start=frames[0].from,width=frames.at(-1).from+frames.at(-1).w-start;
   const body=frames.map((f,i)=>{
    const gap=i?f.from-frames[i-1].from-frames[i-1].w:0;
    return panel(p,ids[i],'style="width:'+100*f.w/width+'%;margin-left:'+100*gap/width+'%;clip-path:polygon('+shape(f)+')"');
   }).join('');
   return wrap(body,'strip merged');
 }
 if(!steps){
   return (mobile.matches?p.mobile:p.rows).map(row=>'<div class="simpleRow" style="--units:'+row.map(k=>p.frames[k-1].weight||1).map(w=>'minmax(0,'+w+'fr)').join(' ')+'">'+row.map(frame).join('')+'</div>').join('');
 }
 if(n===2)return '<div class="caption">'+esc(p.frames[0].cap)+'</div>'+ (mobile.matches?frame(1)+frame(2):strip([1,2]));
 if(n===18){
  const a=frame(1)+wrap(frame(2)+frame(3),'duo');
  return wrap(wrap(a,'stack')+wrap(frame(4)+frame(5),'stack'),'roseGrid');
 }
 if(n>=25&&n<=28)return wrap(p.frames.map((_,j)=>frame(j+1)).join(''),'narrative');
 if(n===6||n===22)return wrap(frame(1)+wrap(frame(2)+frame(3),'stack'),'feature');
 if(n===23)return wrap([1,2,3,4].map(frame).join(''),'dive');
 if(n===33&&mobile.matches)return wrap(frame(1)+frame(2)+frame(3),'stack');
 if(n===32||n===33) return wrap(frame(1)+strip(p.rows[1]),'horizon');
 const rows=(mobile.matches?p.mobile:p.rows);
 return rows.map(strip).join('');
}
function coverHtml(){
 return '<h1 class="sr">'+esc(EDITION.series+'. '+version)+'</h1><button class="cover" aria-label="Читать комикс">'+pictures.tag(portrait.matches?'cover-tall':'cover',[EDITION.series,version,EDITION.grade,EDITION.topic,EDITION.author].join('. '))+'</button>';
}
function remember(){
 if(current===1||!$('.lessons, .rose'))return;
 const term=main.querySelector('[name=term]');
 savedStates.set(current,{cards:[...main.querySelectorAll('details')].map(e=>e.open),examples:[...main.querySelectorAll('.example')].map(e=>+e.dataset.step),term:term?.value});
}
function restore(n){
 const data=savedStates.get(n);
 if(data){
  main.querySelectorAll('details').forEach((el,i)=>{el.open=data.cards[i]});
  main.querySelectorAll('.example').forEach((el,i)=>{el.dataset.step=data.examples[i];el.innerHTML=exercise(el.dataset.task,data.examples[i])});
  const inp=main.querySelector('[name=term]');
  if(inp&&data.term!==undefined)inp.value=data.term;
 }
 const form=main.querySelector('.find');if(form)findText(form);
}
function showPage(n,update=true){
 if(!Number.isInteger(n)||n<1||n>last)return;
 if(light.open&&reel<0)light.close();
 if(contents.open)contents.close();
 remember();
 current=n;
 const p=BOOK[n],isCover=n===1,aside=steps&&[5,14,20,31].includes(n);
 document.body.dataset.page=steps||n===1?n:'other';
 document.body.dataset.end=String(n===last);
 document.title=(isCover?version:p.title[0]+p.title.slice(1).toLowerCase())+' · '+EDITION.series;
 if(isCover){
  main.innerHTML=coverHtml();fillImages(main);
 }else{
  const header='<h1 class="banner '+(p.title.length>23?'long':'')+'">'+(ART.items.compass?pictures.tag('compass'):'')+'<span class="headline">'+esc(p.title)+'</span></h1>';
  const content='<article class="sheet'+(aside?' aside':'')+'"><section aria-label="Кадры" class="panels">'+layout(p)+'</section>'+lessons(p)+'</article>';
  main.innerHTML=header+content+'<footer><span>'+esc(EDITION.copyright)+'</span><span class="printpage">'+indexOf(n)+' / '+last+'</span></footer>';
  fillImages(main);restore(n);
 }
 $('#num').textContent=n;$('#progress').style.width=(n*100/last)+'%';
 $('#prev span').textContent=isCover?(startPage>1?'К стр. '+startPage:'Помощь'):'Назад';
 $('#prev use').setAttribute('href',isCover?(startPage>1?'#i-right':'#i-help'):'#i-left');
 $('#next span').textContent=isCover?'Читать':n===last?'Следующий выпуск':'Дальше';
 $('#status').textContent='Страница '+n+' из '+last+'. '+p.title;
 if(update){
  if(!isCover){save('page',n);startPage=n}
  try{history.replaceState(null,'','#p'+n)}catch{}
 }
 window.scrollTo(0,0);
}
function goHash(){
 if(light.open){reel=-1;light.close()}
 if(location.hash==='#video'){
  showPage(startPage,false);openMenu(true);return;
 }
 const m=location.hash.match(/^#p(\d+)$/);const p=m?Number(m[1]):1;showPage(p>=1&&p<=last?p:1,false)}
function markLarge(){
 document.body.classList.toggle('large',large);
 $('#letters').setAttribute('aria-pressed',String(large));
}
const sections=EDITION.sections||{};
const scenes=BOOK.slice(1).flatMap(p=>(p.frames||[]).flatMap((f,i)=>MOVIES[f.id]?[{p,k:i+1,f}]:[]));
let reel=-1;
const movies=$('#movies');
function tabVideo(on){
 list.hidden=on;movies.hidden=!on;
 $('#pagesTab').setAttribute('aria-pressed',String(!on));
 $('#videoTab').setAttribute('aria-pressed',String(on));
 if(on&&!movies.children.length){
  movies.innerHTML=scenes.map(({p,k,f},i)=>{
   const title=p.title.toLowerCase().replace(/[а-яё]/,c=>c.toUpperCase());
   return '<button data-clip="'+i+'"><span class="preview">'+pictures.tag(f.id)+'</span><span><small>Стр. '+p.n+' · Кадр '+k+'</small>'+esc(title)+'</span>'+icon('play')+'</button>';
  }).join('');
  if('IntersectionObserver' in window){
   const io=new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting){
     io.unobserve(entry.target);fillImages(entry.target);
    }
   },{root:movies,rootMargin:'120px 0px'});
   movies.querySelectorAll('.preview').forEach(el=>io.observe(el));
  }else fillImages(movies);
 }
 if(on){
  const active=movies.querySelector('[data-clip="'+reel+'"]');
  movies.querySelector('[aria-current]')?.removeAttribute('aria-current');
  if(active)active.setAttribute('aria-current','true');
  movies.scrollTop=active?active.offsetTop-(movies.clientHeight-active.offsetHeight)/2:0;
 }else{
  const cur=list.querySelector('[aria-current]');
  list.scrollTop=cur&&current>1?cur.offsetTop-(list.clientHeight-cur.offsetHeight)/2:0;
 }
}
$('#pagesTab').onclick=()=>tabVideo(false);
$('#videoTab').onclick=()=>tabVideo(true);
function playClip(i){
 const scene=scenes[i];if(!scene)return;
 reel=i;
 if(current!==scene.p.n||contents.open)showPage(scene.p.n);
 seeFrame(scene.k,true);
}
movies.onclick=e=>{const b=e.target.closest('button[data-clip]');if(b)playClip(+b.dataset.clip)};
$('#clipsIndex').onclick=()=>{light.close();openMenu(true)};
$('#swap').onclick=()=>seeFrame(shot,!$('#art video'));
contents.addEventListener('close',()=>{
 if(location.hash==='#video')try{history.replaceState(null,'','#p'+current)}catch{}
});
function openMenu(video=false){
 $('#pagesTab').textContent='Страницы · '+last;
 $('#videoTab').hidden=!scenes.length;
 $('#videoTab').innerHTML=icon('play')+'Видео · '+scenes.length;
 if(!scenes.length)video=false;
 if(!list.children.length){
  list.innerHTML=BOOK.slice(1).map(p=>{
   const name=p.title.toLowerCase().replace(/[а-яё]/,c=>c.toUpperCase());
   return (sections[p.n]?'<h3>'+sections[p.n]+'</h3>':'')+'<button data-goto="'+p.n+'">'+pictures.tag('thumb-'+indexOf(p.n))+'<b>'+indexOf(p.n)+'</b><span>'+esc(name)+(p.frames?.some(f=>MOVIES[f.id])?'<small class="withClips">▶ '+p.frames.filter(f=>MOVIES[f.id]).length+' видео</small>':'')+'</span></button>';
  }).join('');fillImages(list);
 }
 list.querySelector('[aria-current]')?.removeAttribute('aria-current');
 const active=list.querySelector('[data-goto="'+current+'"]');
 active.setAttribute('aria-current','page');contents.showModal();
 if(video!==true)reel=-1;
 tabVideo(video===true);
}
function resetZoom(){
 $('#art').classList.remove('enlarge'); $('#zoom use').setAttribute('href','#i-zoom');$('#zoom').setAttribute('aria-label','Увеличить');
 $('#view').scrollTop=0;$('#art').scrollLeft=0;
}
function seeFrame(k,play=false){
 const p=BOOK[current],f=p.frames[k-1];if(!f)return;
 shot=k;const title='Страница '+p.n+' · Кадр '+k;
 $('#light-title').textContent=title;
 const art=$('#art'),speech=$('#speech');
 const old=art.querySelector('video');if(old)old.pause();
 const moving=!!(play&&MOVIES[f.id]);
 $('#swap').hidden=!MOVIES[f.id];$('#swap').textContent=moving?'Кадр':'Видео';
 $('#swap').setAttribute('aria-label',moving?'Показать исходный кадр':'Смотреть видео');
 resetZoom();art.replaceChildren();
 if(!moving){art.innerHTML=pic(f);fillImages(art)}
 speech.innerHTML=[f.cap,...(f.showDescription?[f.description]:[]),...f.talk,...(f.prose||[])].filter(Boolean).map(s=>'<p>'+esc(s)+'</p>').join('');
 speech.hidden=!speech.innerHTML;
 $('#fraction').textContent=k+' / '+p.frames.length;
 $('#backShot').disabled=k===1;$('#nextShot').disabled=k===p.frames.length;
 $('#clipsIndex').hidden=reel<0;
 if(reel>=0){
  $('#fraction').textContent=(reel+1)+' / '+scenes.length;
  $('#backShot').disabled=reel===0;$('#nextShot').disabled=reel===scenes.length-1;
 }
 $('#zoom').hidden=false;
 if(!light.open)light.showModal();
 if(MOVIES[f.id]&&play){
  const vid=document.createElement('video');vid.controls=true;vid.playsInline=true;vid.preload='metadata';
  vid.controlsList?.add('nodownload');vid.disablePictureInPicture=true;vid.setAttribute('aria-label',title);
  vid.addEventListener('error',()=>{if(!vid.isConnected)return;seeFrame(k);speech.hidden=false;speech.insertAdjacentHTML('beforeend','<small>Ролик недоступен. Открыт исходный кадр.</small>')},{once:true});
  const box=document.createElement('div');box.className='screen';
  box.append(vid);
  if(EDITION.watermark){const wm=document.createElement('span');wm.className='filmCredit';wm.textContent=EDITION.watermark;box.append(wm)}
  art.replaceChildren(box);$('#zoom').hidden=true;vid.src=typeof CLIPS==="undefined"?MOVIES[f.id]:(CLIPS[MOVIES[f.id]]||MOVIES[f.id]);vid.play().catch(()=>{});
 }
}
function flip(delta){
 if(contents.open||$('#textview').open)return;
 if(light.open){
  if(!$('#art').classList.contains('enlarge')){
   if(reel>=0)playClip(reel+delta);else seeFrame(shot+delta,true);
  }
  return;
 }
 showPage(current+delta);
}
function zoom(){
 const el=$('#art'),on=el.classList.toggle('enlarge');
 $('#zoom use').setAttribute('href',on?'#i-minus':'#i-zoom');
 $('#zoom').setAttribute('aria-label',on?'Уменьшить':'Увеличить');
 el.scrollLeft=(el.scrollWidth-el.clientWidth)/2;
}
function setFull(){
 const active=!!document.fullscreenElement||document.body.classList.contains('solo'),label=active?'Выйти из полноэкранного режима':'На весь экран';
 $('#full use').setAttribute('href',active?'#i-small':'#i-big');$('#full span').textContent=active?'Свернуть':label;
 $('#full').setAttribute('aria-label',label);$('#full').title=label;
}
async function toggleFull(){
 try{
  if(document.fullscreenElement)await document.exitFullscreen();
  else if(document.body.classList.contains('solo'))document.body.classList.remove('solo');
  else await document.documentElement.requestFullscreen();
 }catch{document.body.classList.toggle('solo')}
 setFull();
}
$('#full').onclick=toggleFull;
document.addEventListener('fullscreenchange',setFull);
$('#prev').onclick=()=>{
 if(current!==1)flip(-1);
 else if(startPage>1)showPage(startPage);
 else {openMenu();$('#manual').hidden=false;$('#help').textContent='Скрыть подсказку'}
};
$('#next').onclick=()=>current===last?location.assign('../white-v5/index.html'):showPage(current+1);
$('#menu').onclick=$('#index').onclick=()=>openMenu(false);
$('#help').onclick=()=>{const el=$('#manual');el.hidden=!el.hidden;$('#help').textContent=el.hidden?'Как читать':'Скрыть подсказку'};
$('#letters').onclick=()=>{large=!large;save('large',large?'1':'0');markLarge()};
list.onclick=e=>{const el=e.target.closest('button[data-goto]');if(el)showPage(+el.dataset.goto)};
$$('#contents,#light,#textview').forEach(d=>{
 d.querySelector('.x').onclick=()=>d.close();
 d.onclick=e=>{if(e.target===d&&!(e.clientX>=d.getBoundingClientRect().left&&e.clientX<=d.getBoundingClientRect().right&&e.clientY>=d.getBoundingClientRect().top&&e.clientY<=d.getBoundingClientRect().bottom))d.close()};
});
light.onclose=()=>{if(!light.open){if(!contents.open)reel=-1;const vid=$('#art video');if(vid)vid.pause();$('#art').replaceChildren()}};
$('#backShot').onclick=()=>flip(-1);$('#nextShot').onclick=()=>flip(1);$('#zoom').onclick=zoom;
$('#art').onclick=e=>{if(!$('#art video'))zoom()};
main.onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.matches('.cover'))showPage(2);
 else if(b.dataset.shot){reel=-1;seeFrame(Number(b.dataset.shot),true)}
 else if(b.dataset.do!==undefined)action(b);
};
main.onsubmit=e=>{if(e.target.matches('.find')){e.preventDefault();findText(e.target)}};
document.addEventListener('keydown',e=>{
 if($('#textview').open||$('#veil').open||$('#again').open||contents.open||e.altKey||e.target.matches('input,textarea,video'))return;
 if(e.ctrlKey||e.metaKey){
  if(steps&&current===17&&!light.open&&['KeyY','KeyZ'].includes(e.code)&&document.querySelector('.example[data-task="undo"]')?.closest('details').open){
   e.preventDefault();action(document.querySelector('[data-do="'+(e.code==='KeyZ'?'undo':'redo')+'"]'));
  }return;
 }
 if(steps&&current===17&&!light.open&&document.querySelector('.example[data-task="undo"]')?.closest('details').open){
  const cmd=e.key==='Delete'?'delete':null;
  if(cmd){e.preventDefault();action(document.querySelector('[data-do="'+cmd+'"]'));return}
 }
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();flip(e.key==='ArrowRight'?1:-1)}
 if(e.key==='Escape'&&!light.open&&document.body.classList.contains('solo'))toggleFull();
});
let point=null;
document.addEventListener('touchstart',e=>{
 point=null;if($('#textview').open||$('#veil').open||$('#again').open||contents.open||e.touches.length!==1||e.target.closest('input,video,summary,.actions,.enlarge,.table-wrap'))return;
 const t=e.touches[0];point={x:t.clientX,y:t.clientY};
},{passive:true});
document.addEventListener('touchend',e=>{
 if(!point||e.touches.length||window.visualViewport?.scale>1.02)return;
 const t=e.changedTouches[0],x=t.clientX-point.x,y=t.clientY-point.y;point=null;
 if(Math.abs(x)>58&&Math.abs(x)>Math.abs(y)*1.8)flip(x<0?1:-1);
},{passive:true});
document.addEventListener('touchcancel',()=>point=null);
window.addEventListener('hashchange',goHash);
mobile.addEventListener('change',()=>{if(current>1){let at=light.open?shot:0;$('.panels').innerHTML=layout(BOOK[current]);fillImages($('.panels'));if(at)shot=at}});
portrait.addEventListener('change',()=>{if(current===1){main.innerHTML=coverHtml();fillImages(main)}});
$('#retry').onclick=()=>{$('#again').close();fillImages(document)};
$('#dismiss').onclick=()=>$('#again').close();
const textview=$('#textview');
$('#textmode').onclick=()=>{
 contents.close();textview.showModal();
 const active=textview.querySelector('#page-text-'+current);
 if(active)textview.querySelector('.reading').scrollTop=active.offsetTop-8;
};
textview.querySelector('.reading').onclick=e=>{
 const b=e.target.closest('button[data-read]');
 if(b){textview.close();showPage(Number(b.dataset.read))}
};
markLarge();goHash();

