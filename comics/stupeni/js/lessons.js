/* Учебная часть. Все примеры работают локально, в пределах своего кадра. */
'use strict';
const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function phrase(p,a,b=a) {
  return esc(p.text.slice(a,b+1).join(' ').replace(/\s+([.,!?»])/g,'$1').replace(/«\s+/g,'«').replace(/\s{2,}/g,' '));
}
function keys(s){
  return s.replace(/Ctrl\+Shift\+→|Ctrl\+[ACFHXYZV]|Shift\+F3|Shift\+7|Page Down|Page Up|Backspace|Delete|Insert|Enter|Ctrl|Shift|F7|Home|End/g,'<kbd>$&</kbd>');
}
function card(label,content,tint='blue',opened=true,id=''){
  return '<details class="card '+tint+'" '+(opened?'open ':'')+(id?'id="'+id+'"':'')+'><summary>'+label+'</summary><div class="inside">'+content+'</div></details>';
}
function table(head,rows){
  const cells=(row,tag)=>'<tr>'+row.map(x=>'<'+tag+'>'+x+'</'+tag+'>').join('')+'</tr>';
  return '<div class="table-wrap"><table>'+(head?'<thead>'+cells(head,'th')+'</thead>':'')+'<tbody>'+rows.map(r=>cells(r,'td')).join('')+'</tbody></table></div>';
}
const curs='<i class="caret"></i>', para='<b class="paragraph">¶</b>';
function doc(...lines){return '<div class="paper">'+lines.map(t=>'<div>'+t+'</div>').join('')+'</div>'}
function control(cmd,name,selected=false){return '<button type="button" class="do'+(selected?' on':'')+'" data-do="'+cmd+'">'+name+'</button>'}
function tools(...buttons){return '<div class="actions">'+buttons.join('')+'</div>'}
function demo(task,initial=0){
  return '<div class="example" data-task="'+task+'" data-step="'+initial+'">'+exercise(task,initial)+'</div>'
}
function exercise(t,k){
  const choice=(a,b)=>tools(control('0',a,k===0),control('1',b,k===1));
  const result=s=>'<div class="result" aria-live="polite">'+s+'</div>';
  switch(t){
    case 'caption': return doc(k?'Плита у нижней ступени':'Каменная арка')+choice('В черновике','После правки');
    case 'letter': return doc(k===0?'плин'+curs+'та → пли'+curs+'та':'пли'+curs+'нта → пли'+curs+'та')+choice('Backspace','Delete')+result(k?'Курсор перед «н». Удаляем справа.':'Курсор после «н». Удаляем слева.');
    case 'insert': return doc('Снимок '+curs+'3 → Снимок <strong>4</strong>'+curs+(k?'':'3'))+choice('Вставка','Замена')+result(k?'Снимок 4. Плита у нижней ступени':'Цифра 3 сдвинулась вправо. Получилось 43.');
    case 'find':return '<form class="find"><label>Найти<input name="term" value="осмотр" maxlength="64" autocomplete="off"></label><button>Поиск</button></form><p><strong>Последнее сообщение</strong></p><p class="match">«Дошли до площадки. Начинаем осмотр».</p><div class="result" aria-live="polite"></div>';
    case 'select':return doc(k?'<mark>«Дошли до площадки. Начинаем осмотр».</mark>':'«<mark>Дошли до площадки.</mark> Начинаем осмотр».')+choice('Одна фраза','Вся запись')+result(k?'Теперь видно, что осмотр только начался.':'Захвати и вторую фразу, и обе кавычки.');
    case 'copy':return '<small>Журнал_5А_2.docx</small>'+doc('<mark>«Дошли до площадки. Начинаем осмотр».</mark>')+
      tools(control('1','Ctrl+C · Копировать',k===1),control('paste','Ctrl+V · Вставить'))+'<small>Сводка.docx</small>'+
      doc(...(k===2||k>3?Array(k===2?1:k-2).fill('«Дошли до площадки. Начинаем осмотр».'):[curs]))+result(['Сначала скопируй выделенную запись.','Копия в буфере обмена. Вставь её в сводку.','Сводка пополнилась. Оригинал остался в журнале.','Буфер пуст. Сначала нажми Ctrl+C.','Вставили ещё одну копию из того же буфера.','Одна копия в буфере, три в сводке.'][k]);
    case 'journal':return doc(...['1 ч   Ответа нет.','2 ч   Связи нет.','3 ч   Начали поиск.'].map((l,i)=>i===2||k?'<mark>'+l+'</mark>':l))+choice('Одна строка','Все три строки');
    case 'space':return doc(k&1?'батискаф':'бати'+curs+'<strong>·</strong>скаф',k&2?'на<strong>·</strong>поверхности':'на'+curs+'поверхности')+tools(control('bit1','Delete',!!(k&1)),control('bit2','Пробел',!!(k&2)))+result(k===3?'Батискаф на поверхности. Винты погнуты.':'Убери лишний пробел и поставь пропущенный.');
    case 'split':return [doc('Винты погнуты.Площадка'+curs+para,'осмотрена.'+para),doc('Винты погнуты.'+curs+'Площадка осмотрена.'+para),doc('Винты погнуты.'+para,'Площадка осмотрена.'+para)][k]+
      tools(control('0','Было',k===0),control('1','Убрать разрыв',k===1),control('2','Разделить записи',k===2))+result(['Граница абзаца попала внутрь записи.','Удалили ¶ и добавили пробел. Теперь поставь курсор после слова «погнуты» и точки.','Enter разделил записи на два абзаца.'][k]);
    case 'undo': return doc('Винты погнуты.'+para,...(k===1||k===3?[]:['<mark>Площадка осмотрена.'+para+'</mark>']),'Площадка осмотрена.'+para)+
      tools(control('delete','Delete',k===1),control('undo','Ctrl+Z',k===2),control('redo','Ctrl+Y',k===3))+
      result(['','Повтор удалён. Верни его сочетанием Ctrl+Z.','Отмена вернула абзац. Теперь можно нажать Ctrl+Y.','Удаление выполнено повторно. В сводке две записи.','Сначала удали выделенный повтор.'][k]);
    case 'replace':return '<p>Найти <b>Батискаф</b> → заменить на <b>Колокол</b></p>'+doc((k===0||k===3?'<mark>Батискаф</mark>':'Батискаф')+' на палубе.',(k===2?'<strong>Колокол</strong>':k===1?'<mark>Батискаф</mark>':'Батискаф')+' уходит к арке.')+tools(control('next','Найти далее'),control('replace','Заменить'),control('0','Сначала'))+result(['Пропусти первое совпадение.','Выбрано второе совпадение.','Верно! Колокол уходит к арке.','На палубе остался батискаф. Нажми «Найти далее».'][k]);
    case 'spell':return doc('Фрагмент '+(k?'<strong>обшивки</strong>':'<u>обшывки</u>'),k===2?'Найден <strong>у ступеней</strong>.':'Найден <mark>у стены</mark>.')+tools(control('0','Было',!k),control('1','Проверка F7',k===1),control('2','По снимку',k===2))+result(['Сверь правописание, затем место находки.','Слово исправлено. Место ещё нужно проверить.','Только на снимке видно, где лежала обшивка.'][k]);
    case 'two':return doc('Причина повреждения батискафа '+(k?'<mark>не</mark> ':curs)+'установлена.')+tools(control(k?'0':'1',k?'Вернуть черновик':'Вставить «не»'))+result(k?'Две буквы изменили смысл вывода.':'');
    case 'cut':return '<small>Установлено</small>'+doc('Свежих сколов нет.'+para,...(k===0||k===3?['<mark>Возможен удар извне.'+para+'</mark>']:[]))+'<small>Версия</small>'+doc(k===2?'Возможен удар извне.'+para:curs)+tools(control('1','Ctrl+X · Вырезать',k===1),control('paste','Ctrl+V · Вставить',k===2),control('0','Сначала'))+result(['Перенеси предположение в раздел «Версия».','В первом разделе остались только факты.','Версия на месте. Повтора в начале нет.','Сначала вырежи версию.'][k]);
  }
}
function action(button){
 const box=button.closest('.example'),t=box.dataset.task,cmd=button.dataset.do;
 let k=Number(box.dataset.step);
 if(/^\d+$/.test(cmd))k=+cmd;
 else if(cmd==='bit1') k^=1;
 else if(cmd==='bit2') k^=2;
 else if(cmd==='paste'&&t==='copy'&&(k===2||k>3))k=k===2?4:5;
 else if(cmd==='paste')k=(k===1||k===2)?2:3;
 else if(cmd==='delete')k=1;
 else if(cmd==='undo')k=(k>=1&&k<=3)?2:4;
 else if(cmd==='redo')k=(k===2||k===3)?3:k===1?1:4;
 else if(cmd==='next')k=k===2?2:k===1?0:1;
 else if(cmd==='replace')k=(k===1||k===2)?2:3;
 box.dataset.step=k;
 box.innerHTML=exercise(t,k);
 const b=box.querySelector('[data-do="'+cmd+'"]')||box.querySelector('button');
 if(b)b.focus({preventScroll:true});
}
function findText(form){
 const box=form.closest('.example'),el=box.querySelector('.match');
 const source='«Дошли до площадки. Начинаем осмотр».',term=form.elements.term.value.trim().toLowerCase();
 box.querySelector('.result').textContent='';
 el.textContent='';
 let count=0,last=0;
 if(term)for(let i=source.toLowerCase().indexOf(term);i!==-1;i=source.toLowerCase().indexOf(term,last)){
   const mark=document.createElement('mark');
   mark.textContent=source.slice(i,i+term.length);el.append(source.slice(last,i),mark);
   last=i+term.length;count++;
 }
 el.append(source.slice(last));
 box.querySelector('.result').textContent=term?count?'Совпадений — '+count+'. Текст не изменился.':'Совпадений нет. Попробуй другое слово.':'Введи слово или фразу.';
}

function lessons(p){
 const n=p.n,s=(a,b)=>phrase(p,a,b),note=(a,b,c,tint='mint',open=true)=>card(s(a),'<p>'+keys(s(b,c))+'</p>',tint,open);
 const pair=(...html)=>'<div class="lessons">'+html.join('')+'</div>';
 const sample=(a,t)=>card(s(a),demo(t));
 switch(n){
  case 2:return pair(sample(2,'caption'),card(s(7),'<p><strong>'+s(8,9)+'</strong> '+s(10,16)+'</p><p>'+s(17,29)+'</p>','mint'));
  case 3:return pair(card(s(24),'<p class="draft">'+s(38)+'</p>'+demo('letter')+'<p class="hint">ступ'+curs+'ни → <kbd>е</kbd> → ступе'+curs+'ни</p>'),note(1,2,23));
  case 4:return pair(sample(33,'insert'),note(1,2,31));
  case 5:return pair(card(s(1),table([s(2),s(3)],[['← → ↑ ↓',s(11,12)],[s(13),s(14)],['Ctrl+← и Ctrl+→',s(19)],['Ctrl+↑ и Ctrl+↓',s(24)],[s(25),s(26)],[s(27,28),s(29,30)],[s(31),s(32)]])),note(33,34,52,'gold'));
  case 7:return pair(card(s(34),doc('<mark>декорация.</mark> → <mark>Декорация</mark> для съёмок?','<b>ФАКТ.</b> На плите видна надпись «Мосфильм 1956 год».','<b>ВЕРСИЯ.</b> Декорация для съёмок?')),note(1,2,33));
  case 8:case 9:return pair(card('Знакомьтесь · '+s(2,3).replace(',',''),'<p><strong>'+s(2,5)+'</strong> '+s(6,n===8?31:37)+'</p>','gold',false));
  case 11:return pair(sample(37,'find'),note(1,2,36));
  case 12:return pair(sample(1,'select'),note(7,8,33),card(s(34),'<p>'+keys(s(35,51).replace(/Ctrl\+Shift\+$/,'Ctrl+Shift+→')+' '+s(53,62))+'</p>','gold'));
  case 13:return pair(sample(31,'copy'),note(1,2,30));
  case 14:return pair(sample(1,'journal'),card(s(8),table([s(9),s(10)],[[s(11),s(12)],[s(13),s(14)],[s(15),s(16,17)],[s(18),s(19,20)],[s(21),s(22)],[s(23),s(24)]])));
  case 15:return pair(sample(32,'space'),note(1,2,31));
  case 16:return pair(sample(33,'split'),note(1,2,32));
  case 17:return pair(sample(25,'undo'),card(s(1),'<p>'+keys(s(2,9))+'<br>'+keys(s(10,13))+'<br>'+keys(s(14,24))+'</p>','mint'));
  case 18: {
   const bold = (i,word) => s(i).replace(word,'<strong>'+word+'</strong>');
   return '<details class="rose" open><summary><span><small>'+s(9)+'</small><b>'+s(10)+'</b></span></summary>'+
    '<div class="rock">'+pictures.tag('barite','Баритовая роза из Оклахомы. Плоские бурые кристаллы расходятся от центра, как лепестки.')+''+
    '<div><p>'+bold(12,'Каменная роза')+'</p><p>'+bold(13,'плоский кристалл барита')+'</p><p>'+bold(14,'на дне Эгейского моря')+'</p>'+
    '<small>'+s(11).replace('Фото © Rob Lavinsky, iRocks.com','<a href="https://commons.wikimedia.org/wiki/File:Baryte-121038.jpg" target="_blank" rel="noopener noreferrer">Фото © Rob Lavinsky, iRocks.com</a>').replace('CC BY-SA 3.0','<a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 3.0</a>')+'</small>'+
    '</div></div></details>';
  }
  case 20:return pair(sample(6,'replace'),note(19,20,46));
  case 22:return pair(sample(1,'spell'),note(11,12,38),note(39,40,53,'gold'));
  case 26:return pair(note(1,2,2,'gold'));
  case 27:return pair(note(1,2,28,'gold',false));
  case 28:return pair(card(s(1),doc(s(2),s(3))));
  case 29:return pair(sample(1,'two'));
  case 30:return pair(sample(44,'cut'),note(1,2,43));
  case 31:return pair(card(s(1),table(null,[[s(2),s(3,5)],[s(6),s(7)],[s(8),s(9,10)],[s(11,12),s(13)]])),note(17,18,44));
  case 35:return '<div class="end"><b>'+s(1)+'</b><p>'+s(2,5)+'</p></div>';
  default:return '';
 }
}
