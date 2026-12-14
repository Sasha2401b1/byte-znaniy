/* Две прозрачные поверхности на каждый кадр. Исходных URL картинок в читалке нет. */
'use strict';
const pictures = (() => {
  const chunks=new Map(), ready=new WeakSet(), busy=new WeakSet();
  const local=typeof PACKED!=='undefined';
  const gated=document.querySelector('meta[name="fragment-service"]')?.content==='on';
  const post=async(path,payload)=>{
    const res=await fetch(path,{method:'POST',cache:'no-store',credentials:'same-origin',mode:'same-origin',
      headers:{'Content-Type':'application/json','X-Comic-Reader':'1'},body:JSON.stringify(payload)});
    if(!res.ok)throw Error('Сеанс прерван');
    return res;
  };
  async function bytes(part,ticket){
    if(local){
      const str=atob(PACKED[part]),out=new Uint8Array(str.length);
      for(let i=0;i<str.length;i++)out[i]=str.charCodeAt(i);
      return out;
    }
    const res=gated?await post('read/part',{part,ticket}):
      await fetch('parts/'+part+'.bin',{cache:'no-store',credentials:'same-origin',mode:'same-origin'});
    if(!res.ok)throw Error('Не удалось получить фрагмент');
    return new Uint8Array(await res.arrayBuffer());
  }
  async function load(group) {
    const meta=ART.groups[group];
    const permit=gated?await (await post('read/ticket',{group})).json():{};
    const data=await Promise.all(meta.parts.map(id=>bytes(id,permit[id])));
    for(let i=0;i<data.length;i++){
      if(data[i].length!==Math.ceil((meta.total-i)/data.length))throw Error('Неполная загрузка');
    }
    return data;
  }
  function acquire(group){
    if(chunks.has(group)){
      const value=chunks.get(group);
      chunks.delete(group);chunks.set(group,value);
      return value;
    }
    const task=load(group).catch(err=>{
      if(chunks.get(group)===task)chunks.delete(group);
      throw err;
    });
    chunks.set(group,task);
    while(chunks.size>6)chunks.delete(chunks.keys().next().value);
    return task;
  }
  async function decode(data) {
    const blob=new Blob([data],{type:'image/webp'});
    if(typeof createImageBitmap==='function'){
      try{return await createImageBitmap(blob)}catch{}
    }
    const url=URL.createObjectURL(blob);
    try{
      const image=new Image();
      await new Promise((ok,fail)=>{image.onload=ok;image.onerror=fail;image.src=url});
      return image;
    }finally{URL.revokeObjectURL(url)}
  }
  function unstripe(meta,parts) {
    const out=new Uint8Array(meta.len),stride=parts.length;
    for(let i=0,n=meta.start;i<meta.len;i++,n++)out[i]=parts[n%stride][Math.floor(n/stride)];
    return out;
  }
  function draw(target,meta,atlas){
    const {w,h,s,pad,order}=meta,columns=Math.ceil(w/s),step=s+2*pad;
    if(atlas.width!==columns*step||atlas.height!==Math.ceil(h/s)*step)throw Error('Неверные размеры');
    const ctx=[...target.querySelectorAll('canvas')].map(c=>{
      c.width=w;c.height=h;
      const paint=c.getContext('2d',{alpha:true});
      if(!paint)throw Error('Canvas недоступен');
      return paint;
    });
    for(let i=0;i<order.length;i++){
      const column=i%columns,row=Math.floor(i/columns),layer=(column+row)%2;
      const x=column*s,y=row*s,slot=order[i],b=layer?0:pad;
      const sw=Math.min(s,w-x)+2*b,sh=Math.min(s,h-y)+2*b;
      ctx[layer].drawImage(atlas,slot%columns*step+pad-b,Math.floor(slot/columns)*step+pad-b,
        sw,sh,x-b,y-b,sw,sh);
    }
  }
  async function paint(target) {
    if(busy.has(target)||ready.has(target)||!target.isConnected)return;
    const id=target.dataset.asset,meta=ART.items[id];
    busy.add(target);
    try{
      const bits=await acquire(meta.group);
      if(!target.isConnected)return;
      const img=await decode(unstripe(meta,bits));
      try{
        if(!target.isConnected)return;
        draw(target,meta,img);
        ready.add(target);
        target.classList.remove('unavailable');
        target.dataset.loaded='1';
      }finally{img.close?.()}
    }catch(error){
      if(!target.isConnected)return;
      chunks.delete(meta?.group);
      target.classList.add('unavailable');
      const box=document.getElementById('again');
      if(box){
        box.querySelector('span').textContent=location.protocol==='file:'&&!local
          ?'Откройте сайт через HTTP или запустите автономный HTML.'
          :'Кадр не загрузился. Проверьте соединение.';
        if(!box.open)box.showModal();
      }
    }finally{busy.delete(target)}
  }
  function tag(id,label='',width,height){
    const source=ART.items[id];
    const alt=label?'role="img" aria-label="'+esc(label)+'"':'aria-hidden="true"';
    return '<span class="tiles" data-asset="'+id+'" '+alt+' style="--ratio:'+(width||source.w)+'/'+(height||source.h)+'">'+
      '<canvas width="1" height="1" aria-hidden="true"></canvas><canvas width="1" height="1" aria-hidden="true"></canvas></span>';
  }
  function fill(container){
    const tasks=[...container.querySelectorAll('[data-asset]')];
    return Promise.all(tasks.map(paint));
  }
  return {tag,fill};
})();
const fillImages=pictures.fill;
