const duration = 2200;
const scenes = {
  coaster: {
    title: 'ジェットコースター工房', kicker: 'SKYLINE / TEST RIDE',
    beats: ['試運転、スタート。', '急降下で一気に加速！'],
    poster: './coaster-workshop-cover.webp', clip: './coaster-intro.mp4'
  },
  karakuri: {
    title: 'からくり機械製造所', kicker: 'KARAKURI / POWER ON',
    beats: ['モーター、始動。', 'ベルトで運んで、プレス！'],
    poster: './karakuri-factory-cover.webp', clip: './karakuri-intro.mp4'
  }
};
function cinematic(key, { layer, signal }) {
  const scene = scenes[key];
  return new Promise(resolve => {
    if (signal.aborted) { resolve(); return; }
    const root = document.createElement('div');
    root.className = 'workshop-launch workshop-launch--' + key;
    root.style.setProperty('--launch-art', 'url("' + new URL(scene.poster, import.meta.url).href + '")');
    root.innerHTML = '<div class="workshop-launch__words"><small></small><strong></strong><span></span></div><div class="workshop-launch__shot"><video muted playsinline preload="auto" aria-hidden="true"></video></div><i aria-hidden="true"></i>';
    root.querySelector('small').textContent = scene.kicker;
    root.querySelector('strong').textContent = scene.title;
    const line = root.querySelector('span');
    line.textContent = scene.beats[0];
    const video = root.querySelector('video');
    root.style.opacity = '0';
    layer.append(root);
    let closed = false, ready = false;
    let watchdog = 0, beat = 0, whole = 0;
    function stop() {
      if (closed) return;
      closed = true;
      clearTimeout(watchdog); clearTimeout(beat); clearTimeout(whole);
      signal.removeEventListener('abort', stop);
      video.pause();
      video.removeAttribute('src');
      video.load();
      root.remove();
      resolve();
    }
    video.muted = true;
    video.playsInline = true;
    video.addEventListener('error', stop, { once:true });
    video.addEventListener('playing', () => {
      if (closed || ready) return;
      ready = true;
      clearTimeout(watchdog);
      root.style.opacity = '';
      root.classList.add('workshop-launch--playing');
      beat = setTimeout(() => { line.textContent = scene.beats[1]; }, 730);
    }, { once:true });
    signal.addEventListener('abort', stop, { once:true });
    watchdog = setTimeout(stop, 950);
    whole = setTimeout(stop, duration+1030);
    video.addEventListener('ended', stop, { once:true });
    video.src = new URL(scene.clip, import.meta.url).href;
    void video.play().catch(stop);
  });
}
export const rideLaunch = options => cinematic('coaster', options);
export const machineLaunch = options => cinematic('karakuri', options);
