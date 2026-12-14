(() => {
  'use strict';
  const inherited = window.miniArcadeEntrance;
  if (!inherited) return;
  const id8 = 'eight-ball';
  const source = 'assets/entrance-art/eight-ball-shot.mp4?v=1';
  function play8(stage) {
    const root = document.createElement('div');
    root.className = 'arcade-entrance film-intro film-eight-ball';
    root.dataset.gameId = id8;
    root.setAttribute('aria-hidden','true');
    root.style.cssText = 'position:absolute;inset:0;z-index:2;overflow:hidden;isolation:isolate;pointer-events:none;display:grid;place-items:center;opacity:0;background:#041712';
    const art = document.createElement('div');
    art.style.cssText = 'position:absolute;inset:0;z-index:-1;background:linear-gradient(88deg,#051610f5,#0615118c 56%,#06130fe8),url("assets/arcade-covers/eight-ball.webp") center/cover';
    const content = document.createElement('div');
    content.style.cssText = 'width:91%;height:90%;display:flex;align-items:center;justify-content:space-evenly;gap:4%;';
    const words = document.createElement('div');
    words.style.cssText = 'color:#f5d692;min-width:0;text-align:left;line-height:1.08;font-family:system-ui,sans-serif;text-shadow:0 4px 20px #04110c';
    words.innerHTML = '<div style="font-weight:800;letter-spacing:.22em;font-size:clamp(8px,1.7vw,20px)">FINAL SHOT</div><div style="font-weight:950;font-size:clamp(24px,7vw,94px);color:white">8 BALL</div><div style="font-weight:750;font-size:clamp(11px,2vw,24px);margin-top:.65em">白球を引いて、8番を狙う。</div>';
    const film = document.createElement('video');
    root.style.opacity='1';
    words.className='film-title';
    film.muted = true;
    film.defaultPlaybackRate = .8;
    film.playsInline = true;
    film.preload = 'auto';
    film.style.cssText = 'display:block;min-width:0;max-width:49%;height:96%;aspect-ratio:2/5;object-fit:contain;border:1px solid #d0b078;border-radius:clamp(4px,1.4vw,16px);box-shadow:0 18px 52px #020907aa;background:#072019';
    content.append(words,film);
    root.append(art,content);
    stage.append(root);
    let dead = false, seen = false, wait = 0, deadline = 0, beat = 0;
    function stop() {
      if (dead) return;
      dead = true;
      clearTimeout(wait); clearTimeout(deadline); clearTimeout(beat);
      film.pause(); film.removeAttribute('src'); film.load();
      root.remove();
    }
    // Show the existing cover and title immediately, even when a decoder is busy.
    film.style.visibility='hidden';
    film.addEventListener('playing', () => {
      if (dead || seen) return;
      seen = true;
      clearTimeout(wait);
      film.style.visibility='visible';
      root.classList.add('rolling');
      // Fade over the end of the actual shot, without extending playback.
      if(Number.isFinite(film.duration)){
        const remaining=(film.duration-film.currentTime)*1000/film.playbackRate;
        root.animate?.([{opacity:1},{opacity:0}],{duration:300,delay:Math.max(0,remaining-300),fill:'forwards'});
      }
      beat = setTimeout(() => {words.lastElementChild.textContent='8番、ポケットイン！';},2090);
    },{once:true});
    // The existing start deadline also covers unsupported video codecs.
    film.addEventListener('ended',stop,{once:true});
    wait = setTimeout(stop,900);
    deadline = setTimeout(stop,3900);
    film.src = source;
    film.playbackRate = .8;
    void film.play().catch(()=>{});
    return stop;
  }
  window.miniArcadeEntrance = {
    preloadEntrance(id) { if(id!==id8) inherited.preloadEntrance(id); },
    playEntrance(id,stage,name,gentle) {
      if (id!==id8) return inherited.playEntrance(id,stage,name,gentle);
      if (gentle || document.hidden) return null;
      return play8(stage);
    }
  };
})();
