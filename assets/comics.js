'use strict';
(() => {
  // Порядок чтения внутри серии совпадает с порядком записей.
  const series = 'След Гипербореи';
  const issues = [
    {id:'vrata', title:'Тайна затонувших врат', grade:5, pages:35, topic:'Компьютерные инструменты подготовки текстов', tags:'Word текстовый процессор командная строка'},
    {id:'signal', title:'Последний сигнал', grade:5, pages:27, topic:'Ввод текстов', tags:'Word клавиатура символы раскладка журнал'},
    {id:'steps', folder:'stupeni', title:'Там, где кончаются ступени', grade:5, pages:35, topic:'Редактирование текстов. Работа с фрагментами текста', tags:'Word видео редактирование фрагменты', videos:19}
  ];
  const sample=document.querySelector('article.card[data-id="steps"]');
  const catalogue=document.createDocumentFragment();
  for(const entry of issues){
    const c=sample.cloneNode(true),link='comics/'+(entry.folder||entry.id)+'/index.html';
    Object.assign(c.dataset,{id:entry.id,grade:entry.grade,tags:'комикс информатика '+series+' '+entry.tags,title:entry.title});
    c.querySelector('.level').textContent=entry.grade+' класс';
    c.querySelector('[data-bookmark]').dataset.bookmark=entry.id;
    const title=c.querySelector('h3 a');
    title.textContent=entry.title;
    title.href=link;
    c.querySelector('p').textContent=series+' · '+entry.pages+' страниц. '+entry.topic+'.';
    const video=c.querySelector('.videos');
    if(entry.videos){
      video.href=link+'#video';
      video.setAttribute('aria-label','Все видео · '+entry.title);
      video.lastChild.textContent=entry.videos+' видео';
    }else video.remove();
    const read=c.querySelector('.read');
    read.href=link;
    try{
      const n=Number(localStorage.getItem('byteznaniy-'+entry.id+'-v1-page'));
      if(Number.isInteger(n)&&n>=2&&n<entry.pages){
        read.href=link+'#p'+n;
        read.lastChild.textContent='Продолжить · '+n;
      }
    }catch{}
    catalogue.append(c);
  }
  sample.replaceWith(catalogue);
})();
