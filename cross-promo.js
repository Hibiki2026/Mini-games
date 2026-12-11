(()=>{
  'use strict';
  const s=document.currentScript;
  const lobby=document.getElementById(s.dataset.lobby);
  if(!lobby)return;
  const player=document.getElementById(s.dataset.player);
  const isToWorkshop=s.dataset.target==='workshop';
  const title=isToWorkshop?'工場ゲーム集':'ミニゲーム集';
  const url=isToWorkshop?'https://workshop-03-ikuh.onrender.com/':'https://mini-games-jhpr.onrender.com/';
  const quiet=matchMedia('(prefers-reduced-motion: reduce)');
  const escapeFullscreen=()=>{if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{})};
  const aside=document.createElement('aside');
  aside.className='xpromo'+(isToWorkshop?' xpromo--workshop':'');
  aside.setAttribute('aria-label',title+'の紹介');
  aside.innerHTML='<a class="xp-media"><span class="xp-video"><video muted loop playsinline preload="none" aria-hidden="true" tabindex="-1"></video></span><span class="xp-go"></span></a><button type="button" class="xp-toggle">再生</button>';
  const a=aside.querySelector('.xp-media'),v=aside.querySelector('video'),toggle=aside.querySelector('.xp-toggle');
  a.href=url;a.setAttribute('aria-label',title+'へ');aside.querySelector('.xp-go').textContent=title+'へ ›';
  a.addEventListener('click',escapeFullscreen);
  v.muted=true;v.poster=s.dataset.poster;v.disablePictureInPicture=true;v.disableRemotePlayback=true;
  let wantsMotion=!quiet.matches;
  const active=el=>el&&!el.hidden&&!el.inert&&getComputedStyle(el).display!=='none';
  function controls(){
    toggle.textContent=v.error?'再読込':v.paused?'再生':'停止';
    toggle.setAttribute('aria-label',v.error?'紹介動画を読み直す':v.paused?'紹介動画を再生':'紹介動画を一時停止');
  }
  function sync(){
    const host=active(player)?player:document.body;
    aside.hidden=!active(player)&&!active(lobby);
    if(aside.parentNode!==host)host.append(aside);
    if(aside.hidden||document.hidden||!wantsMotion){v.pause();return}
    if(!v.getAttribute('src'))v.src=s.dataset.video;
    if(v.paused&&!v.error)v.play().catch(controls);
  }
  for(const type of ['play','pause','error'])v.addEventListener(type,controls);
  toggle.addEventListener('click',()=>{
    wantsMotion=v.paused;
    if(wantsMotion&&v.error){v.removeAttribute('src');v.load()}
    sync();
  });
  const settingsChanged=()=>{if(quiet.matches)wantsMotion=false;sync()};
  if(quiet.addEventListener)quiet.addEventListener('change',settingsChanged);else quiet.addListener(settingsChanged);
  const attrs={attributes:true,attributeFilter:['hidden','inert','class','style']};
  const observer=new MutationObserver(sync);observer.observe(lobby,attrs);if(player)observer.observe(player,attrs);
  addEventListener('hashchange',sync);document.addEventListener('visibilitychange',sync);
  document.body.classList.add('xpromo-ready');
  sync();controls();
})();
