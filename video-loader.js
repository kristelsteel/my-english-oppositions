// Refresh the small catalogue on each page visit, before starting its consumer.
// Future video updates require replacing video-data.js only.
(() => {
  'use strict';
  const loader = document.currentScript;
  const consumer = loader?.dataset.consumer;
  const allowed = {
    menu: 'video-menu.js?v=2',
    daily: 'daily.js?v=videos-1',
    player: 'videos.js?v=1'
  };
  if (!Object.prototype.hasOwnProperty.call(allowed, consumer)) return;
  const root = new URL('.', loader.src);
  let started = false;
  function startConsumer() {
    if (started) return;
    started = true;
    const script = document.createElement('script');
    script.src = new URL(allowed[consumer], root).href;
    document.head.appendChild(script);
  }
  const catalogue = document.createElement('script');
  const catalogueUrl = new URL('video-data.js', root);
  catalogueUrl.searchParams.set('fresh', String(Date.now()));
  catalogue.src = catalogueUrl.href;
  catalogue.onload = startConsumer;
  catalogue.onerror = () => {
    console.warn('Video catalogue could not be refreshed.');
    window.STUDY_VIDEOS = window.STUDY_VIDEOS || {};
    startConsumer();
  };
  document.head.appendChild(catalogue);
})();
