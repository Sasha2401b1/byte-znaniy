'use strict';
(() => {
  if (document.querySelector('script[data-bz-exit-101]')) return;
  const script = document.createElement('script');
  script.src = '../assets/bz-exit-101.js';
  script.dataset.bzExit101 = '';
  document.head.appendChild(script);
})();
