import { rideLaunch } from './new-game-launch.js?v=2';
import { press } from './press.js?v=launch3';
import { cloth } from './cloth.js?v=launch3';
import { mineShaft, modelCollapse, railwayLaunch, cityRise, dominoWave } from './workshop-new-scenes.js?v=launch3';

const lobby = document.querySelector('#hub-lobby');
const player = document.querySelector('#hub-player');
const stage = document.querySelector('#hub-stage');
const layer = document.querySelector('#hub-fx');
const status = document.querySelector('#stage-status');
const back = document.querySelector('#hub-return');
const direct = document.querySelector('#hub-direct');
const title = document.querySelector('#hub-game-title');
const effects = new Map([
  ['coaster-workshop', rideLaunch],
  ['gashan', press], ['scrap-works', dismantle], ['deep-clean', cloth],
  ['deep-1000', mineShaft], ['miniature-city', cityRise], ['domino-workshop', dominoWave],
  ['demolition-master', modelCollapse], ['mini-railway', railwayLaunch]
]);
const links = new Map([...document.querySelectorAll('a.play[data-game]')].map(link => [link.dataset.game, link]));

// Counts are shared via the dedicated Apps Script deployment, never browser-local.
const endpoint = (() => {
  try {
    const url = new URL(document.querySelector('meta[name="workshop-counter-endpoint"]').content);
    return url.origin === 'https://script.google.com' && /^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url.pathname) && !url.search && !url.hash ? url : null;
  } catch { return null; }
})();
const launchTotal = document.querySelector('#hub-launch-total');
const launchBadges = new Map();
const countFormat = new Intl.NumberFormat('ja-JP');
let readingCounts = false;
let followupCounts = false;
let readSerial = 0;
let nextRefresh = 0;
function renderSharedCounts(data) {
  if (data?.version !== 1 || !data.ok || !data.counts) return;
  let total=0, known=0;
  for (const [key,badge] of launchBadges) {
    const value=data.counts[key];
    if (!Number.isSafeInteger(value)||value<0) { badge.hidden=true; continue; }
    total+=value; known++;
    badge.textContent='起動 '+countFormat.format(value)+'回'; badge.hidden=false;
  }
  if (known) launchTotal.textContent=countFormat.format(total)+'回';
}
function refreshSharedCounts() {
  if (!endpoint) return;
  if (readingCounts) { followupCounts = true; return; }
  readingCounts = true;
  const cb = 'workshopCounts_' + Date.now() + '_' + (++readSerial);
  const url = new URL(endpoint);
  url.searchParams.set('callback', cb);
  const script = document.createElement('script');
  function finish(data) {
    clearTimeout(timer);
    delete window[cb];
    script.remove();
    readingCounts = false;
    renderSharedCounts(data);
    if (followupCounts) { followupCounts = false; refreshSharedCounts(); }
  }
  const timer = setTimeout(finish, 9000);
  window[cb] = finish;
  script.onerror = finish;
  script.src = url.href;
  document.head.append(script);
}
function queueCountRefresh() {
  clearTimeout(nextRefresh);
  nextRefresh = setTimeout(refreshSharedCounts, 1800);
}
function countLaunch(key) {
  if (!endpoint) return;
  fetch(endpoint.href, {
    method: 'POST', mode: 'no-cors', credentials: 'omit', keepalive: true,
    headers: {'Content-Type': 'text/plain;charset=UTF-8'},
    body: JSON.stringify({version: 1, game: key})
  }).then(queueCountRefresh, queueCountRefresh);
}
if (endpoint) {
  for (const [key, link] of links) {
    const badge = document.createElement('span');
    badge.className = 'hub-launch-badge';
    badge.hidden = true;
    link.closest('.card').append(badge);
    launchBadges.set(key, badge);
  }
  launchTotal.parentElement.hidden = false;
  refreshSharedCounts();
  window.addEventListener('pageshow', event => { if (event.persisted) refreshSharedCounts(); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') refreshSharedCounts();
  });
}

const motion = matchMedia('(prefers-reduced-motion: reduce)');
let session = null;
let savedScroll = 0;

function animation(node, frames, options, signal) {
  if (signal.aborted) return Promise.resolve();
  const effect = node.animate(frames, options);
  signal.addEventListener('abort', () => effect.cancel(), { once: true });
  return effect.finished.catch(() => {});
}

async function dismantle({lobby, layer, signal, origin}) {
  const candidates = [...lobby.querySelectorAll('.play, #save-help, .card img, .card-body h2, .card-body .tag, .card-body .desc, .hero p, .hero h1, details summary, footer, .brand')];
  const boxes = new Map(candidates.map(node => [node,node.getBoundingClientRect()]));
  const parts = candidates.filter(node => {
    const r = boxes.get(node);
    return r.height && r.bottom > 0 && r.top < innerHeight && r.left < innerWidth;
  });
  parts.sort((a,b) => {
    if (a === origin) return -1;
    if (b === origin) return 1;
    const rank = node => node.matches('.play, #save-help, summary') ? 0 : node.matches('img, h2') ? 1 : 2;
    return rank(a) - rank(b);
  });
  // Avoid animating every text run on wide screens. All reads precede writes.
  parts.length = Math.min(parts.length,12);
  await Promise.all(parts.map((part,i) => {
    const r = boxes.get(part);
    const bolt = document.createElement('i');
    const side = i % 2 ? -1 : 1;
    const delay = i * Math.min(130, 1040 / Math.max(1, parts.length - 1));
    bolt.className = 'fx-fastener';
    bolt.style.setProperty('--flight',side*92+'px');
    bolt.style.left = Math.max(12, Math.min(innerWidth-12, r.right-10)) + 'px';
    bolt.style.top = Math.max(12, Math.min(innerHeight-12, r.top+12)) + 'px';
    layer.append(bolt);
    return Promise.all([
      animation(bolt,[
        {opacity:0,transform:'rotate(0) scale(.6)'},
        {opacity:1,transform:'rotate(120deg) scale(1) translateY(-3px)',offset:.46},
        {opacity:0,transform:`translate(var(--flight),-98px) rotate(460deg) scale(.45)`}
      ],{delay,duration:590,easing:'ease-out',fill:'both'},signal).then(() => bolt.remove()),
      animation(part,[
        {opacity:1,transform:'translate(0,0)'},
        {opacity:1,transform:`translate(${-side * 5}px,-5px) rotate(${-side * 3}deg)`,offset:.22},
        {opacity:0,transform:`translate(${side * (innerWidth*.72+80)}px,-110px) rotate(${side*32}deg)`}
      ],{delay:delay+160,duration:660,easing:'cubic-bezier(.42,0,.6,1)',fill:'forwards'},signal)
    ]);
  }));
  if (signal.aborted) return;
  await animation(lobby,[
    {transform:'translateY(0) scale(1)',opacity:1},
    {transform:'translateY(-8%) scale(.9) rotate(-2deg)',opacity:.86,offset:.44},
    {transform:'translateY(-38%) scale(.63) rotate(-7deg)',opacity:0}
  ],{duration:540,easing:'cubic-bezier(.35,0,.6,1)',fill:'forwards'},signal);
}

const stamps = {
  'miniature-city':['CITY BUILDER','#99ffe1'],
  'domino-workshop':['CHAIN REACTION','#ffc466'],
  'demolition-master':['DEMOLITION','#ffbc7f'],
  'deep-1000':['DEEP MINING','#e0b1ff']
};
function stamp(key,name) {
  const design=stamps[key];
  if(!design)return;
  const badge=document.createElement('div');
  badge.className='fx-title';
  badge.style.setProperty('--ink',design[1]);
  const small=document.createElement('span');
  small.textContent=design[0];
  badge.append(small,name);
  layer.append(badge);
}

function start(key, { animate = false, origin = null } = {}) {
  if (!links.has(key) || (session && session.key === key)) return;
  if (session) showLobby(false);
  const link = links.get(key);
  savedScroll = window.scrollY;
  const controller = new AbortController();
  const active = { key, link, controller, isReady: false, reveal: false, gameReady: false, timer: null };
  const { signal } = controller;
  session = active;
  title.textContent = (link.getAttribute('aria-label') || link.closest('.card')?.querySelector('h2')?.textContent || link.textContent.trim()).replace(/を遊ぶ$/, '');
  window.setGameReport?.(title.textContent);
  direct.href = link.href;

  const frame = document.createElement('iframe');
  frame.title = title.textContent;
  frame.allow = 'fullscreen; gamepad; clipboard-write';
  frame.allowFullscreen = true;
  active.frame = frame;
  status.textContent = 'ゲームを読み込み中…';
  status.hidden = false;
  frame.addEventListener('load', () => {
    if (session !== active) return;
    clearTimeout(active.timer);
    // The two WebGL games load their own assets and show their own loading UI.
    active.isReady = true;
    status.hidden = true;
    if (key === 'scrap-works' && active.reveal && document.activeElement === document.body) focusScrap(active);
  }, { once: true });
  frame.src = link.href;
  stage.prepend(frame);
  active.timer = setTimeout(() => {
    if (session === active && !active.isReady) status.textContent = '読み込みに時間がかかっています。「ゲーム画面だけ開く」も使えます。';
  }, 8000);

  player.hidden = false;
  document.body.classList.add('hub-running');
  lobby.scrollTop = savedScroll;
  const shouldAnimate = animate && effects.has(key) && !document.hidden && !motion.matches && typeof lobby.animate === 'function';
  lobby.inert = true;
  if (shouldAnimate) {
    layer.dataset.effect = key;
    layer.hidden = false;
  }
  (async () => {
    try {
      if (shouldAnimate) {
        // Release the player on tap, page hide or a slow frame. The game loads in parallel.
        const skip = () => controller.abort();
        const onHide = () => { if (document.hidden) skip(); };
        const deadline = setTimeout(skip,key==='demolition-master'?4100:2950);
        layer.addEventListener('click',skip,{once:true});
        document.addEventListener('visibilitychange',onHide);
        signal.addEventListener('abort',()=>{
          clearTimeout(deadline);
          layer.removeEventListener('click',skip);
          document.removeEventListener('visibilitychange',onHide);
        },{once:true});
        const effect = effects.get(key)({ lobby, layer, signal, origin });
        stamp(key,title.textContent);
        await effect;
      }
    } catch (err) {
      console.warn('Launch effect skipped:', err);
    } finally {
      if (session === active) {
        // Hide lobby before clearing retained Web Animations, so it never flashes back.
        lobby.hidden = true;
        controller.abort();
        layer.hidden = true;
        layer.replaceChildren();
        delete layer.dataset.effect;
        player.inert = false;
        active.reveal = true;
        if (key === 'scrap-works') focusScrap(active);
        else back.focus({preventScroll:true});
      }
    }
  })();
}

function focusScrap(active) {
  if (session !== active || active.key !== 'scrap-works' || !active.reveal) return;
  // Do not leave focus on the toolbar on entry: the yard handles arrow input.
  active.frame.focus({preventScroll:true});
  try {
    const c = active.frame.contentDocument?.querySelector('#scene canvas[tabindex]');
    if (c) c.focus({preventScroll:true});
  } catch {}
}

window.addEventListener('message', event => {
  const active = session;
  if (!active || active.key !== 'scrap-works' || event.origin !== location.origin || event.source !== active.frame.contentWindow) return;
  if (event.data?.type !== 'workshop-game-ready' || event.data.game !== 'scrap-works') return;
  active.gameReady = true;
  if (active.reveal && (document.activeElement === active.frame || document.activeElement === document.body)) focusScrap(active);
});

function showLobby(focus = true) {
  if (!session) return;
  const previous = session;
  session = null;
  clearTimeout(previous.timer);
  previous.controller.abort();
  layer.hidden = true;
  layer.replaceChildren();
  delete layer.dataset.effect;
  player.inert = true;
  player.hidden = true;
  lobby.inert = false;
  lobby.hidden = false;
  document.body.classList.remove('hub-running');
  window.scrollTo(0, savedScroll);
  previous.frame.remove();
  if (focus) previous.link.focus({preventScroll:true});
  if (endpoint) queueCountRefresh();
}

function syncRoute() {
  const key = location.hash.startsWith('#play/') ? location.hash.slice(6) : '';
  if (links.has(key)) start(key);
  else {
    showLobby();
    if (location.hash === "#saves") document.querySelector("#saves").open = true;
  }
}

for (const [key, link] of links) {
  link.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
      if (!event.altKey) countLaunch(key);
      return;
    }
    event.preventDefault();
    if (session) return;
    history.pushState({workshopLaunch:true}, '', '#play/' + key);
    start(key, {animate:true, origin:link});
    countLaunch(key);
  });
  link.addEventListener("auxclick", event => {
    if (!event.defaultPrevented && event.button === 1) countLaunch(key);
  });
}
back.addEventListener('click', () => {
  const next = new URL(location.href);
  next.hash = '';
  history.replaceState(null, '', next);
  showLobby();
});
window.addEventListener('hashchange', syncRoute);
window.addEventListener('popstate', syncRoute);
syncRoute();
