(() => {
  'use strict';
  const entrance = window.miniArcadeEntrance;
  if (!entrance) return;
  const gameId = 'badminton';
  const media = 'assets/entrance-art/badminton-smash.mp4?v=1';

  function show(stage) {
    const root = document.createElement('div');
    root.className = 'arcade-entrance film-intro film-badminton';
    root.dataset.gameId = gameId;
    root.setAttribute('aria-hidden', 'true');
    root.style.cssText = 'position:absolute;inset:0;z-index:2;display:grid;place-items:center;isolation:isolate;overflow:hidden;pointer-events:none;opacity:0;background:#071e28';
    const backdrop = document.createElement('div');
    backdrop.style.cssText = 'position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,#061823ed 0%,#06182393 55%,#061823ba),url("assets/arcade-covers/badminton.webp") 48% center/cover';
    const row = document.createElement('div');
    row.style.cssText = 'width:92%;height:91%;display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);align-items:center;gap:4%';
    const copy = document.createElement('div');
    copy.style.cssText = 'font:900 clamp(17px,5.8vmin,76px)/1.12 system-ui,sans-serif;color:#fffefe;text-shadow:0 4px 19px #041a25;padding-left:5%';
    copy.innerHTML = '<div style="color:#d4ff87;letter-spacing:.16em;font-size:.39em;margin-bottom:.6em">SINGLES / SMASH</div><div>逆を突け！<br>バドミントン</div><div style="color:#ebffd4;font-size:.36em;margin-top:.8em">浮いた球を振り抜け</div>';
    const film = document.createElement('video');
    root.style.opacity='1';
    copy.className='film-title';
    film.muted = true;
    film.defaultPlaybackRate = .8;
    film.playsInline = true;
    film.preload = 'auto';
    film.style.cssText = 'width:auto;height:100%;aspect-ratio:2/5;max-width:100%;min-height:0;min-width:0;object-fit:contain;justify-self:center;border-radius:13px;border:1px solid #c9fa8e;box-shadow:0 0 33px #95d37762;background:#071e28';
    row.append(copy, film); root.append(backdrop, row); stage.append(root);
    let stopped = false, deadline, reveal, payoff;
    function stop() {
      if (stopped) return;
      stopped = true;
      clearTimeout(deadline); clearTimeout(reveal); clearTimeout(payoff);
      film.pause(); film.removeAttribute('src'); film.load(); root.remove();
    }
    // Show the existing cover and title immediately, even when a decoder is busy.
    film.style.visibility='hidden';
    film.addEventListener('playing', () => {
      if (stopped) return;
      clearTimeout(reveal);
      film.style.visibility='visible';
      root.classList.add('rolling');
      // Fade over the end of the actual shot, without extending playback.
      if(Number.isFinite(film.duration)){
        const remaining=(film.duration-film.currentTime)*1000/film.playbackRate;
        root.animate?.([{opacity:1},{opacity:0}],{duration:300,delay:Math.max(0,remaining-300),fill:'forwards'});
      }
      payoff = setTimeout(() => { if (!stopped) copy.lastElementChild.textContent = 'スマッシュで得点！'; }, 1490);
    }, {once:true});
    // The existing start deadline also covers unsupported video codecs.
    film.addEventListener('ended', stop, {once:true});
    reveal = setTimeout(stop, 730);
    deadline = setTimeout(stop, 3900);
    film.src = media;
    film.playbackRate = .8;
    void film.play().catch(()=>{});
    return stop;
  }

  window.miniArcadeEntrance = {
    preloadEntrance(id) { if (id !== gameId) entrance.preloadEntrance(id); },
    playEntrance(id, stage, name, gentle) {
      if (id !== gameId) return entrance.playEntrance(id, stage, name, gentle);
      return gentle || document.hidden ? null : show(stage);
    }
  };
})();
