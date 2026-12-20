// Pre-edited clips only. Never access gameplay frames or local recordings.
(() => {
  const films = {badminton:'badminton-smash','eight-ball':'eight-ball-shot','hib-brawl':'hib-brawl-goal'};
  const reels = new Set(["rope-rush","smart-ball","pin-bowling","homerun-sign","tricky-free-kick","block-nuki-volley","table-tennis","giri-slide","quarry-rush","crane-game","shogi","othello","chess","suika","collapse-tower","sway-fruit","garden-gnome","pacman","floppy2048","floppy-bird","tetris","block-blast","2048"]);
  function playEntrance(id,stage,name) {
    const src = reels.has(id) ? 'assets/reels/'+id+'.mp4' :
      Object.hasOwn(films,id) ? 'assets/entrance-art/'+films[id]+'.mp4?v=1' : null;
    if (!src) return;
    const layer = document.createElement('dialog');
    layer.setAttribute('aria-label', name+' ハイライト。タップでスキップ');
    layer.style.cssText = 'position:fixed;inset:0;margin:0;padding:0;border:none;max-width:none;max-height:none;width:100%;height:100%;background:#050609;overflow:hidden;cursor:pointer;touch-action:manipulation;animation:none';
    const film = document.createElement('video');
    film.muted = film.defaultMuted = film.playsInline = true;
    film.disablePictureInPicture = true;
    film.style.cssText = 'display:block;width:100%;height:100%;object-fit:contain;pointer-events:none;position:relative';
    const backdrop = document.createElement('canvas');
    backdrop.width=48; backdrop.height=48;
    backdrop.style.cssText='position:absolute;inset:-10%;width:120%;height:120%;filter:blur(36px);opacity:.43';
    layer.append(backdrop,film);
    stage.append(layer);
    let closed=false, timer;
    function stop(){
      if(closed)return;
      closed=true;
      clearTimeout(timer);
      film.pause();
      film.removeAttribute('src');
      film.load();
      if(layer.open)layer.close();
      layer.remove();
    }
    layer.onclick=stop;
    layer.oncancel=stop;
    layer.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')stop()};
    film.onended=film.onerror=stop;
    film.onplaying=()=>{
      clearTimeout(timer);
      timer=setTimeout(stop,9000);
      backdrop.getContext('2d')?.drawImage(film,0,0,48,48);
    };
    try {
      layer.showModal();
      timer=setTimeout(stop,3500);
      film.src=src;
      film.play().catch(stop);
    } catch {stop()}
    return stop;
  }
  window.miniArcadeEntrance={playEntrance,preloadEntrance(){}};
})();