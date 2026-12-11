(() => {
  'use strict';
  const entrance = window.miniArcadeEntrance;
  if (!entrance) return;
  const gameId = 'badminton';
  const media = 'assets/entrance-art/badminton-smash.mp4?v=1';

  function show(stage) {
    const root = document.createElement('div');
    root.className = 'arcade-entrance';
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
    film.muted = true;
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
    film.addEventListener('playing', () => {
      if (stopped) return;
      clearTimeout(reveal);
      root.style.opacity = '1';
      root.animate?.([{opacity:0},{opacity:1}], {duration:155,easing:'ease-out'});
      payoff = setTimeout(() => { if (!stopped) copy.lastElementChild.textContent = 'スマッシュで得点！'; }, 1190);
    }, {once:true});
    film.addEventListener('error', stop, {once:true});
    film.addEventListener('ended', stop, {once:true});
    reveal = setTimeout(stop, 730);
    deadline = setTimeout(stop, 2975);
    film.src = media;
    void film.play().catch(stop);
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
