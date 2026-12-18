'use strict';
(()=>{
const $=q=>document.querySelector(q), body=document.body, key=body.dataset.bookmarkId||body.dataset.id;
const list=Array.from(document.querySelectorAll('.sheet')), pairs=JSON.parse($('#resources').textContent);
const box=$('#viewport'), field=$('#page'), status=$('#status'), rail=$('#rail'), go=$('#forward'), prev=$('#back');
const bookmark=$('#save'), mode=$('#mode'), progress=$('#progress'), count=list.length;
let page=0,zoom=1,reading=false,serial=0;
const packs=new Map(),pending=new Map();
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
const favorite='byte-znaniy:favorites:1', position='byteznaniy-'+body.dataset.id+'-v1-page';
function mark(){
 const on=read(favorite,[]).includes(key);
 bookmark.setAttribute('aria-pressed',String(on));bookmark.textContent=on?'В закладках':'В закладки';
}
bookmark.onclick=()=>{let ids=new Set(read(favorite,[]));if(ids.has(key))ids.delete(key);else ids.add(key);
 if(write(favorite,[...ids]))mark();else bookmark.textContent='Не удалось сохранить'};
mark();window.addEventListener('pageshow',mark);
window.BZ={tiles(group,part,data){packs.set(group+'-'+part,data)}};
function load(group,part){
 const tag=group+'-'+part;
 if(packs.has(tag))return Promise.resolve(packs.get(tag));
 if(pending.has(tag))return pending.get(tag);
 const promise=new Promise((resolve,reject)=>{
  const el=document.createElement('script');
  el.src='../media/'+pairs[group][part];
  el.onload=()=>{el.remove();if(packs.has(tag))resolve(packs.get(tag));else reject()};
  el.onerror=()=>{el.remove();reject()};document.head.append(el);
 }).finally(()=>pending.delete(tag));
 pending.set(tag,promise);return promise;
}
function scale(){
 rail.style.setProperty('--mag',zoom);
 $('#size').textContent=Math.round(zoom*100)+'%';
 $('#smaller').disabled=reading||zoom<=1;$('#bigger').disabled=reading||zoom>=3;
 $('#size').disabled=reading;box.scrollLeft=0;
}
async function show(n){
 n=Math.max(1,Math.min(count,Math.round(Number(n)||1)));
 let token=++serial;
 if(page&&page!==n){list[page-1].hidden=true;list[page-1].querySelector('.picture').textContent=''}
 page=n;field.value=n;prev.disabled=n===1;go.disabled=n===count;
 progress.value=n;progress.setAttribute('aria-label','Страница '+page+' из '+count);
 const article=list[n-1],picture=article.querySelector('.picture');
 article.hidden=false;box.scrollLeft=0;box.scrollTop=0;
 mode.disabled=!article.querySelector('.transcript');if(mode.disabled)reading=false;
 body.classList.toggle('reading',reading);mode.textContent=reading?'С иллюстрациями':'Текст';mode.setAttribute('aria-pressed',String(reading));
 scale();status.textContent='';$('#again').hidden=true;
 write(position,n);try{history.replaceState(null,'','#p'+n)}catch{}
 $('#end').hidden=n!==count;
 if(reading||picture.childElementCount)return;
 status.textContent='Открываю страницу…';
 try{
  const g=Math.floor((n-1)/4),i=(n-1)%4;
  const data=await Promise.all([load(g,0),load(g,1)]);
  if(token!==serial)return;
  const pieces=[];let indices=[0,0];
  for(let row=0;row<3;row++)for(let col=0;col<4;col++){
    const o=(row+col)%2,im=new Image();
    im.alt='';im.draggable=false;im.src='data:image/webp;base64,'+data[o][i][indices[o]++];pieces.push(im)
  }
  await Promise.all(pieces.map(x=>x.decode()));
  if(token!==serial)return;
  picture.textContent='';picture.append(...pieces);status.textContent='';
  for(const k of packs.keys())if(Math.abs(parseInt(k)-g)>1)packs.delete(k);
 }catch{if(token===serial){status.textContent='Не удалось загрузить страницу.';$('#again').hidden=false}}
}
function turn(n){show(n);if(document.querySelector('.tools').getBoundingClientRect().top<=1)document.querySelector('main').scrollIntoView()}
$('#again').onclick=()=>show(page);prev.onclick=()=>turn(page-1);go.onclick=()=>turn(page+1);
$('#jump').onsubmit=e=>{e.preventDefault();field.blur();turn(field.value)};
field.onfocus=()=>field.select();
$('#smaller').onclick=()=>{zoom=Math.max(1,zoom-.25);scale()};
$('#bigger').onclick=()=>{zoom=Math.min(3,zoom+.25);scale()};$('#size').onclick=()=>{zoom=1;scale()};
mode.onclick=()=>{reading=!reading;show(page)};
const expand=$('#expand');
expand.onclick=()=>{const wide=body.classList.toggle('wide');expand.textContent=wide?'Свернуть':'На весь экран';expand.setAttribute('aria-pressed',String(wide));window.scrollTo(0,0)};
document.addEventListener('keydown',e=>{
 if(e.target.tagName==='INPUT'||e.ctrlKey||e.altKey||e.metaKey)return;
 if(e.key==='Escape'&&body.classList.contains('wide'))expand.click();
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();turn(page+(e.key==='ArrowRight'?1:-1))}
});
let start;
box.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
box.addEventListener('touchmove',e=>{if(e.touches.length>1)start=null},{passive:true});
box.addEventListener('touchend',e=>{if(!start||reading||zoom>1||window.visualViewport?.scale>1)return;
const last=e.changedTouches[0],dx=last.clientX-start.clientX;if(Math.abs(dx)>65&&Math.abs(dx)>2*Math.abs(last.clientY-start.clientY))turn(page+(dx<0?1:-1));start=null},{passive:true});
function fromHash(){show(parseInt(location.hash.slice(2))||read(position,1))}
window.addEventListener('hashchange',fromHash);fromHash();
})();

// В старых WebView у сетки с фрагментами нет собственной высоты.
if (!window.CSS || !CSS.supports('aspect-ratio', '4 / 3')) {
  const sizeSheet = () => {
    const sheet = document.querySelector('.sheet:not([hidden])');
    if (!sheet) return;
    const frame = sheet.querySelector('.picture');
    const ratio = parseFloat(sheet.style.getPropertyValue('--ratio'));
    if (frame && ratio > 0) frame.style.height = (frame.clientWidth / ratio) + 'px';
  };
  if (window.ResizeObserver) {
    const observer = new ResizeObserver(() => requestAnimationFrame(sizeSheet));
    document.querySelectorAll('.sheet').forEach(s => observer.observe(s));
  }
  const changes = new MutationObserver(sizeSheet);
  changes.observe(document.getElementById('rail'), {childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
  window.addEventListener('resize',sizeSheet);
  sizeSheet();
}

// Единая заметная кнопка выхода и Esc для всех читалок.
if (!document.querySelector('script[data-bz-exit-101]')) {
  const bzExit = document.createElement('script');
  bzExit.src = '../assets/bz-exit-101.js';
  bzExit.dataset.bzExit101 = '';
  document.head.appendChild(bzExit);
}

;(()=>{
 if(document.querySelector('script[src*="assets/downloads.js"]'))return;
 const s=document.createElement('script');
 s.src=new URL('../assets/downloads.js?v=1.1.1',document.currentScript.src).href;
 document.head.append(s);
})();
