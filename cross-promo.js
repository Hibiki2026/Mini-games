(()=>{
  'use strict';
  const s=document.currentScript;
  const lobby=document.getElementById(s.dataset.lobby);
  if(!lobby)return;
  const isToWorkshop=s.dataset.target==='workshop';
  const title=isToWorkshop?'工場ゲーム集':'ミニゲーム集';
  const url=isToWorkshop?'https://workshop-03-ikuh.onrender.com/':'https://mini-games-jhpr.onrender.com/';
  const videoUrl=s.dataset.video;
  const posterUrl=s.dataset.poster;
  const player=document.getElementById(s.dataset.player);
  const wide=matchMedia('(min-width: 1450px) and (min-height: 580px)');
  const quiet=matchMedia('(prefers-reduced-motion: reduce)');
  const aside=document.createElement('aside');
  aside.hidden=true;
  aside.className='xpromo'+(isToWorkshop?' xpromo--workshop':'');
  aside.setAttribute('aria-label',title+'の紹介');
  aside.innerHTML='<button type="button" class="xp-open" aria-expanded="false" aria-controls="xp-panel"></button><div class="xp-panel" id="xp-panel" hidden><a class="xp-media"><span class="xp-video"><video muted loop playsinline preload="none" aria-hidden="true" tabindex="-1"></video></span><span class="xp-go"></span></a><div class="xp-row"><button type="button" class="xp-toggle">再生</button><button type="button" class="xp-close">閉じる</button></div></div>';
  const panel=aside.querySelector('.xp-panel'),open=aside.querySelector('.xp-open'),close=aside.querySelector('.xp-close');
  const a=aside.querySelector('.xp-media'),v=aside.querySelector('video'),toggle=aside.querySelector('.xp-toggle');
  open.textContent=title+' ▶';
  a.href=url;a.setAttribute('aria-label',title+'へ');aside.querySelector('.xp-go').textContent=title+'へ ›';
  v.muted=true; v.poster=posterUrl; v.disablePictureInPicture=true; v.disableRemotePlayback=true;
  let preference=null,wantsMotion=!quiet.matches;
  function setVisible(){
    const available=!lobby.hidden && !lobby.inert && getComputedStyle(lobby).display!=='none' && (!player || player.hidden || getComputedStyle(player).display==='none');
    aside.hidden=!available;
    const show=available && (preference===null?wide.matches:preference);
    panel.hidden=!show;open.hidden=show;open.setAttribute('aria-expanded',String(show));
    if(!show||document.hidden||!wantsMotion){v.pause();return}
    if(!v.getAttribute('src'))v.src=videoUrl;
    v.play().catch(()=>{toggle.textContent='再生'});
  }
  function controls(){toggle.textContent=v.paused?'再生':'停止';toggle.setAttribute('aria-label',v.paused?'紹介動画を再生':'紹介動画を一時停止')}
  v.addEventListener('play',controls);v.addEventListener('pause',controls);
  v.addEventListener('error',()=>{toggle.textContent='再読込';toggle.setAttribute('aria-label','紹介動画を読み直す')});
  open.addEventListener('click',()=>{preference=true;setVisible();if(!panel.hidden)close.focus()});
  close.addEventListener('click',()=>{preference=false;setVisible();open.focus()});
  toggle.addEventListener('click',()=>{wantsMotion=v.paused;if(wantsMotion&&v.error){v.removeAttribute('src');v.load()}setVisible()});
  aside.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.stopPropagation();close.click()}});
  const settingsChanged=()=>{if(quiet.matches){wantsMotion=false}setVisible()};
  const attrs={attributes:true,attributeFilter:['hidden','inert','class','style']};
  const mo=new MutationObserver(setVisible);mo.observe(lobby,attrs);if(player)mo.observe(player,attrs);
  const onChange=(m,f)=>m.addEventListener?m.addEventListener('change',f):m.addListener(f);
  onChange(wide,setVisible);onChange(quiet,settingsChanged);
  addEventListener('hashchange',setVisible);document.addEventListener('visibilitychange',setVisible);
  lobby.append(aside);setVisible();controls();
})();
