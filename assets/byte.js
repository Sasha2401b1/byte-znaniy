'use strict';
(() => {
 const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
 const home=!!$('#materials'), phone=$('#phone-nav'), menu=$('#menu-btn'), picker=$('.drop');
 const q=$('#q'), search=$('#finder'), suggested=$('#suggest'), lens=$('#lens'), erase=$('#erase');
 const savedLink=$('#saved-nav'), KEY='byte-znaniy:favorites:1';
 const all=$$('.card'), catalog=$('#materials'), grades=$$('.grade');
 const names={it:'Информатика',tech:'Труд (технология)',project:'Индивидуальный проект',comics:'Комиксы'};
 const plain=e=>!(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.button>0);
 let section='',grade='',query='',onlySaved=false,limit=6,timer;
 const readSaved=()=>{try{return new Set(JSON.parse(localStorage.getItem(KEY)||'[]'))}catch{return new Set()}};
 let saved=readSaved();
 const message=t=>{
   clearTimeout(timer);
   $('#toast').textContent=t;
   timer=setTimeout(()=>$('#toast').textContent='',2500);
 };
 function bookmarks(){
   savedLink.querySelector('i').hidden=!saved.size;
   for(const b of $$('[data-bookmark]')){
     const on=saved.has(b.dataset.bookmark),n=b.closest('article').querySelector('h1,h3').textContent;
     b.setAttribute('aria-pressed',String(on));
     b.title=on?'Убрать из закладок':'В закладки';
     b.setAttribute('aria-label',b.title+' — '+n);
   }
 }
 function closePhone(){
   phone.hidden=true;menu.setAttribute('aria-expanded','false');
 }
 function closeSearch(){
   suggested.hidden=true;search.classList.remove('expanded');lens.setAttribute('aria-expanded','false');
 }
 const close=()=>{closeSearch();closePhone();picker.open=false};
 menu.onclick=()=>{
   const open=phone.hidden;close();phone.hidden=!open;menu.setAttribute('aria-expanded',String(open));
 };
 lens.onclick=()=>{
   const open=!search.classList.contains('expanded');close();
   if(open){search.classList.add('expanded');lens.setAttribute('aria-expanded','true');q.focus()}
 };
 document.addEventListener('click',e=>{
   if(!e.target.closest('#phone-nav,#menu-btn'))closePhone();
   if(!e.target.closest('#finder,#lens'))closeSearch();
   if(!e.target.closest('.drop'))picker.open=false;
 });
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape'){
     if(picker.open)$('#catalog-link').focus();
     if(!phone.hidden)menu.focus();
     if(search.classList.contains('expanded'))lens.focus();
     close();
   }
 });
 document.addEventListener('focusin',e=>{
   if(!e.target.closest('#finder,#lens'))closeSearch();
   if(!e.target.closest('#phone-nav,#menu-btn'))closePhone();
   if(!e.target.closest('.drop'))picker.open=false;
 });
 const about=$('#about-dialog');
 $$('[data-about]').forEach(a=>a.onclick=e=>{
   if(!plain(e)||!about.showModal)return;
   e.preventDefault();close();about.showModal();
 });
 about.onclick=e=>{
   const r=about.getBoundingClientRect();
   if(e.target===about&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))about.close();
 };
 $$('[data-bookmark]').forEach(b=>b.onclick=()=>{
   const key=b.dataset.bookmark;
   const remove=saved.has(key);
   if(remove)saved.delete(key);else saved.add(key);
   let text=remove?'Закладка удалена':'Сохранено в закладках';
   try{localStorage.setItem(KEY,JSON.stringify([...saved]))}catch{text='Закладки доступны только до закрытия страницы'}
   message(text);bookmarks();if(onlySaved)render();
 });
 bookmarks();
 $$('button.answer').forEach(b=>b.onclick=()=>{
   const ok=b.dataset.valid==='1',box=$('.feedback');
   $$('button.answer').forEach(answer=>answer.setAttribute('aria-pressed',String(answer===b)));
   box.className='feedback '+(ok?'right':'wrong');
   box.querySelector('strong').textContent=ok?'Верно!':'Попробуй ещё раз.';
   box.querySelector('span').hidden=!ok;
 });
 function normalize(value){return value.toLowerCase().replaceAll('ё','е').replace(/[^а-яa-z0-9]+/g,' ').trim()}
 const indexed=all.map(card=>{
   const d=card.dataset;
   return {card,words:normalize([names[d.section],d.tags,d.grade,'класс',card.textContent].join(' ')).split(' ')};
 });
 function find(value){
   const parts=normalize(value).replace(/([0-9]+)\s+(?:й|ый|го)\s+класс/g,'$1 класс').split(' ');
   return indexed.filter(item=>parts.every(word=>item.words.some(w=>/^\d+$/.test(word)?w===word:w.startsWith(word)))).map(item=>item.card);
 }
 function suggestions(){
   const value=q.value.trim();
   erase.hidden=!value;
   if(!home||!value){suggested.hidden=true;return}
   const results=find(value);
   suggested.replaceChildren();
   for(const el of results.slice(0,4)){
     const a=document.createElement('a'),caption=document.createElement('small');
     a.href=el.querySelector('h3 a').href;
     a.textContent=el.dataset.title;
     caption.textContent=names[el.dataset.section]+' · '+el.dataset.grade+' класс';
     a.append(caption);suggested.append(a);
   }
   if(results.length){
     const b=document.createElement('button');b.type='submit';b.textContent='Все результаты ('+results.length+')';suggested.append(b);
   }else{
     const p=document.createElement('p');p.textContent='Ничего не найдено. Попробуй другую тему или класс.';suggested.append(p);
   }
   suggested.hidden=false;
 }
 q.oninput=suggestions;q.onfocus=suggestions;
 erase.onclick=()=>{q.value='';q.focus();suggestions();if(home&&query){query='';limit=6;render();setURL(true)}};
 if(!home)return;
 const more=$('.more'),empty=$('#empty');
 function render(){
    const available=all.filter(el=>(!section||el.dataset.section===section)&&(!onlySaved||saved.has(el.dataset.id)));
    const gradeSet=new Set(available.map(el=>el.dataset.grade));
    if(!gradeSet.has(grade))grade='';
    grades.forEach(b=>{
      const g=b.dataset.grade;
      b.hidden=!!g&&!gradeSet.has(g);
      b.setAttribute('aria-pressed',String(g===grade));
    });
    $('.grades').hidden=!available.length;
    $('.grades').classList.toggle('limited',gradeSet.size<7);
    const matches=new Set(query?find(query):all);
    const filtered=available.filter(el=>(!grade||el.dataset.grade===grade)&&matches.has(el));
    const visible=new Set(filtered.slice(0,limit));
    all.forEach(el=>el.hidden=!visible.has(el));
    $('#count').textContent='Найдено материалов — '+filtered.length;
    $('#title').textContent=onlySaved?'Закладки':query?'Результаты поиска':names[section]||'Все материалы';
    $('#home-link').classList.toggle('current',!(section||grade||query||onlySaved));
    $('#catalog-link').classList.toggle('current',!onlySaved&&section!=='comics'&&!!(section||grade||query));
    $('#comic-link').classList.toggle('current',section==='comics');
    savedLink.classList.toggle('active',onlySaved);
    $('.clear-section').hidden=!(section||grade||query||onlySaved);
    $('#search-summary').hidden=!query;
    $('#search-summary span').textContent='«'+query+'» · '+filtered.length;
    more.hidden=filtered.length<=limit;
    empty.hidden=filtered.length>0;
    empty.classList.toggle('for-saved',onlySaved);
    $('#empty h3').textContent=onlySaved?'Закладок пока нет':'Ничего не найдено';
    $('#empty p').textContent=onlySaved?'Нажми на значок закладки в карточке, чтобы сохранить материал в этом браузере.':'Измени запрос или выбери другой класс.';
    for(const a of $$('.tile')){
      if(section===a.dataset.pick)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');
    }
 }
 function setURL(replace=false){
   const url=new URL(location.href);
   ['q','grade','section','saved','show'].forEach(s=>url.searchParams.delete(s));
   if(query)url.searchParams.set('q',query);
   if(grade)url.searchParams.set('grade',grade);
   if(section)url.searchParams.set('section',section);
   if(onlySaved)url.searchParams.set('saved','1');
   if(limit>6)url.searchParams.set('show',limit);
   url.hash='materials';
   if(url.href!==location.href)try{history[replace?'replaceState':'pushState'](null,'',url)}catch{}
 }
 function sync(){
   const p=new URLSearchParams(location.search);
   onlySaved=p.get('saved')==='1';
   query=(p.get('q')||'').trim().slice(0,96);
   const name=p.get('section');
   section=!onlySaved&&Object.hasOwn(names,name)?name:'';
   grade=p.get('grade')||'';
   limit=Math.max(6,Math.min(all.length,parseInt(p.get('show'))||6));
   q.value=query;erase.hidden=!query;close();render();
 }
 function display(next='',savedOnly=false,term=''){
    const fromGrade=grade;
    section=next;onlySaved=savedOnly;limit=6;query=term;
    grade=next&&fromGrade&&all.some(c=>c.dataset.grade===fromGrade&&c.dataset.section===next)?fromGrade:'';
    q.value=term;erase.hidden=!term;
    close();render();setURL();
    catalog.scrollIntoView();
 }
 grades.forEach(b=>b.onclick=()=>{grade=b.dataset.grade;limit=6;render();setURL();catalog.scrollIntoView()});
 $$('#empty .reset,.clear-section,#search-summary button').forEach(b=>b.onclick=()=>display());
 search.onsubmit=e=>{e.preventDefault();const term=q.value.trim();q.blur();display('',false,term)};
 $$('[data-pick]').forEach(el=>el.onclick=e=>{
   if(!plain(e))return;
   e.preventDefault();display(el.dataset.pick==='all'?'':el.dataset.pick);
 });
 savedLink.onclick=e=>{if(plain(e)){e.preventDefault();display('',!onlySaved)}};
 more.onclick=()=>{
   const previous=all.filter(c=>!c.hidden);
   limit+=6;render();setURL(true);
   const first=all.find(c=>!c.hidden&&!previous.includes(c));
   first?.querySelector('h3 a').focus({preventScroll:true});
   if(first&&first.getBoundingClientRect().top>innerHeight*.84)first.scrollIntoView({block:'start'});
 };
 function resume(){
   const a=$('#featured-read');
   try{
     const n=Number(localStorage.getItem('byteznaniy-steps-v1-page'));
     if(Number.isInteger(n)&&n>=2&&n<35){
       a.href='comics/stupeni/index.html#p'+n;
       a.querySelector('b').textContent='Продолжить';
       $('#featured-size').textContent='Стр. '+n+' из 35';
     }
   }catch{}
 }
 sync();resume();
 window.addEventListener('popstate',sync);
 window.addEventListener('pageshow',()=>{saved=readSaved();bookmarks();resume();render()});
 window.addEventListener('storage',e=>{if(e.key===KEY){saved=readSaved();bookmarks();render()}});
})();
