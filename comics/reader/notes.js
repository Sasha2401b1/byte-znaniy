'use strict';
const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const answers=new Map();
function question(p){
 if(!p.quiz)return '';
 const [ask,a,b,correct,why]=p.quiz,choice=answers.get(p.n);
 return '<div class="selfcheck"><strong>'+esc(ask)+'</strong><div class="choices">'+[a,b].map((s,i)=>'<button data-do="'+(i+1)+'" type="button" aria-pressed="'+(choice===i+1)+'">'+esc(s)+'</button>').join('')+'</div><p role="status">'+(choice?(choice===correct?'Верно. ':'Попробуй ещё раз. ')+esc(why):'')+'</p></div>'
}
function lessons(p){
 const [scene,note]=p.text;
 let next='';
 if(p.n===last&&EDITION.next){
  next='<a class="continue" href="'+esc(EDITION.next.path)+'">Дальше · '+esc(EDITION.next.name)+' →</a>';
 }
 return '<div class="lessons"><details class="card mint" '+(p.quiz||large?'open':'')+'><summary>'+(p.quiz?'Проверь себя':'Коротко о главном')+'</summary><div class="inside"><p>'+esc(scene)+'</p><p>'+esc(note)+'</p>'+question(p)+'</div></details></div>'+next
}
function action(b){
 const p=BOOK[current],choice=Number(b.dataset.do);
 if(!p.quiz)return;
 answers.set(current,choice);
 const box=b.closest('.selfcheck');
 for(const item of box.querySelectorAll('button'))item.setAttribute('aria-pressed',String(item===b));
 box.querySelector('[role=status]').textContent=(choice===p.quiz[3]?'Верно. ':'Попробуй ещё раз. ')+p.quiz[4];
}
