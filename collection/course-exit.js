'use strict';
(() => {
  const target = document.querySelector('.title a');
  if (!target || document.querySelector('script[src*="bz-exit-101.js"]')) return;
  const exit = document.createElement('a');
  exit.href = target.href;
  exit.textContent = '× Закрыть';
  exit.setAttribute('aria-label', 'Закрыть урок и вернуться к темам класса');
  exit.setAttribute('aria-keyshortcuts', 'Escape');
  exit.style.cssText = 'background:#1646be;color:white;border-radius:10px;padding:8px 13px;white-space:nowrap;display:inline-flex;align-items:center;min-height:40px';
  document.querySelector('.tools').insertBefore(exit,document.querySelector('#progress'));
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || e.defaultPrevented || e.repeat) return;
    if (document.body.classList.contains('wide')) return;
    e.preventDefault();
    exit.click();
  }, true);
})();
