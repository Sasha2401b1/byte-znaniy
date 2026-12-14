/* События относятся только к открытой странице. Системные снимки недоступны для контроля. */
'use strict';
(() => {
  const block = event => {
    if (event.cancelable) event.preventDefault();
    event.stopImmediatePropagation();
  };
  let released = 0;
  function warning() {
    const veil = document.getElementById('veil');
    if (!veil || veil.open) return;
    document.querySelectorAll('video').forEach(v=>v.pause());
    veil.showModal();
  }
  window.addEventListener('contextmenu', block, true);
  for (const kind of ['pointerdown','mousedown','mouseup','pointerup','auxclick','click']) {
    window.addEventListener(kind, e => { if (e.button===2) block(e) }, true);
  }
  window.addEventListener('dragstart',e=>{
    if (!e.target.closest?.('input,textarea')) block(e);
  },true);
  function hotkey(e) {
    const key=(e.key||'').toLowerCase();
    const screen=e.code==='PrintScreen'||key==='printscreen'||e.keyCode===44||
        (e.metaKey&&e.shiftKey&&['KeyS','Digit3','Digit4','Digit5'].includes(e.code));
    if (screen) {
      block(e);
      if (!e.repeat && (e.type==='keydown'||Date.now()-released>1200)) warning();
      released=Date.now();
      return;
    }
    if(e.type!=='keydown') return;
    if (key==='contextmenu'||(e.shiftKey&&key==='f10')) return block(e);
    if ((e.ctrlKey||e.metaKey)&&(['KeyS','KeyP'].includes(e.code)||['s','ы','p','з'].includes(key))) {
      block(e);
      if(!e.repeat)warning();
    }
  }
  window.addEventListener('keydown',hotkey,true);
  window.addEventListener('keyup',hotkey,true);
  document.addEventListener('DOMContentLoaded',()=>{
    const veil=document.getElementById('veil');
    veil.querySelector('button').onclick=()=>veil.close();
  });
  document.addEventListener('visibilitychange',()=>{
    document.body.classList.toggle('away',document.hidden);
    if (document.hidden) document.querySelectorAll('video').forEach(v=>v.pause());
  });
})();
