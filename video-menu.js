(() => {
  const match=location.pathname.match(/topic(\d+)-menu\.html$/);
  if(!match)return;
  const topic=Number(match[1]), videos=window.STUDY_VIDEOS?.[String(topic)];
  if(!Array.isArray(videos)||!videos.some(v=>/^[\w-]{11}$/.test(v.id)))return;
  const grid=document.querySelector('main .grid');
  if(!grid)return;
  const card=document.createElement('section');
  card.className='card video-mode-card';
  const heading=document.createElement('h2');heading.textContent='🎬 Video Overview';
  const description=document.createElement('p');description.textContent='Watch the NotebookLM explanation and revise the topic at your own pace.';
  const info=document.createElement('p');info.className='muted';info.textContent=(videos.length===1?'1 video available':videos.length+' videos available')+' · Log each viewing in your Study Tracker.';
  const link=document.createElement('a');link.className='btn';link.href='videos.html?topic='+topic+'&catalogue=2';link.textContent='Watch Video →';
  card.append(heading,description,info,link);
  grid.insertBefore(card,grid.children[1]||null);
  grid.classList.add('with-video');
  const css=document.createElement('style');css.textContent='@media(min-width:640px){.grid.with-video{grid-template-columns:repeat(2,minmax(0,1fr))!important}} .video-mode-card{border-color:#d4bfdf!important}.video-mode-card .btn{background:#86519c}';
  document.head.append(css);
})();
