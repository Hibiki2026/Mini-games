(() => {
  'use strict';
  const config = document.currentScript.dataset;
  const lobby = document.getElementById(config.lobby);
  const player = document.getElementById(config.player);
  if (!lobby || !player) return;

  const chapters = [
    [0, "ガシャン！リサイクル工場", "ベルトで缶を運んでプレス"],
    [5.9, "SCRAP WORKS", "部品を集めて設備を作る"],
    [8.0333, "DEEP CLEAN", "道具で汚れを落としてピカピカ"],
    [14.3667, "地下1000m 掘削会社", "掘り進めて鉱石を取り出す"],
    [20.8667, "ビル解体マスター", "建物が崩れる瞬間"],
    [26.8667, "ミニチュアシティ", "道路から街が育っていく"],
    [32.1, "ひとふでドミノ工房", "一筆書きから連鎖が始まる"],
    [36.3, "ジェットコースター工房", "建てたコースで一気に急降下"],
    [41.8, "からくり機械製造所", "モーターと歯車で加工ラインが動く"]
  ];
  const rows = Math.ceil(chapters.length / 4);
  const workshop = config.target === 'workshop';
  const title = workshop ? '工場ゲーム集' : 'ミニゲーム集';
  const link = workshop ? 'https://workshop-03-ikuh.onrender.com/' : 'https://mini-games-jhpr.onrender.com/';
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let wantsPlayback = !reducedMotion.matches;
  let chapter = -1;
  let initialized = false;

  const aside = document.createElement('aside');
  aside.className = workshop ? 'xpromo xpromo--workshop' : 'xpromo';
  aside.hidden = true;
  aside.setAttribute('aria-label', title + 'の紹介');
  aside.innerHTML = `
    <a class="xp-main">
      <span class="xp-hero">
        <span class="xp-cover" aria-hidden="true"><span class="xp-art"></span></span>
        <span class="xp-label"></span>
        <span><strong class="xp-title"></strong><span class="xp-caption"></span></span>
      </span>
      <span class="xp-screen"><video muted loop playsinline preload="none" aria-hidden="true" tabindex="-1"></video></span>
      <span class="xp-go">遊ぶ <span aria-hidden="true">↗</span></span>
    </a>
    <button class="xp-toggle" type="button" aria-label="紹介動画を再生"></button>`;
  const anchor = aside.querySelector('a');
  anchor.href = link;
  anchor.setAttribute('aria-label', title + 'を開く');
  aside.querySelector('.xp-label').textContent = title;
  const art = aside.querySelector('.xp-art');
  const name = aside.querySelector('.xp-title');
  const caption = aside.querySelector('.xp-caption');
  const video = aside.querySelector('video');
  const toggle = aside.querySelector('button');
  video.muted = true;
  video.disablePictureInPicture = true;
  video.disableRemotePlayback = true;
  lobby.append(aside);
  lobby.classList.add('has-xpromo');

  const loading = document.createElement('div');
  loading.className = 'xp-loading' + (workshop ? ' xp-loading--workshop' : '');
  loading.hidden = true;
  loading.innerHTML = '<div class="xp-loading-card" role="status"><span class="xp-loading-ring" aria-hidden="true"></span><span lang="en">Now Loading</span></div>';
  document.body.append(loading);
  let navigationPending = false;
  let navigationTimer = 0;

  anchor.addEventListener('click', (event) => {
    // Keep native browser behavior for shortcuts and context/new-tab navigation.
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.altKey || event.shiftKey || (anchor.target && anchor.target !== '_self') ||
        anchor.hasAttribute('download')) return;
    event.preventDefault();
    if (navigationPending) return;
    navigationPending = true;
    loading.hidden = false;
    let sent = false;
    const go = () => {
      if (sent || !navigationPending) return;
      sent = true;
      clearTimeout(navigationTimer);
      window.location.assign(anchor.href);
    };
    // Give the source page one paint before departing. The timer also handles
    // suspended animation frames on a backgrounded mobile tab.
    navigationTimer = setTimeout(go, 150);
    requestAnimationFrame(() => requestAnimationFrame(go));
  });

  function restorePage(event) {
    if (event.persisted) {
      clearTimeout(navigationTimer);
      navigationPending = false;
      loading.hidden = true;
    }
    sync();
  }

  function showChapter() {
    let index = 0;
    while (index + 1 < chapters.length && chapters[index + 1][0] <= video.currentTime) index++;
    if (index === chapter) return;
    chapter = index;
    name.textContent = chapters[index][1];
    caption.textContent = chapters[index][2];
    art.style.backgroundPosition = (index % 4) * 100 / 3 + '% ' + Math.floor(index / 4) * 100 / (rows - 1) + '%';
  }

  function updateButton() {
    toggle.classList.toggle('is-playing', !video.paused);
    toggle.setAttribute('aria-label', video.error ? '紹介動画を再読み込み' : video.paused ? '紹介動画を再生' : '紹介動画を一時停止');
    toggle.title = toggle.getAttribute('aria-label');
  }

  function sync() {
    const onList = !lobby.hidden && !lobby.inert && player.hidden;
    aside.hidden = !onList;
    if (!onList || document.hidden) {
      video.pause();
      return;
    }
    if (!initialized) {
      video.poster = config.poster;
      art.style.backgroundImage = 'url("' + config.art + '")';
      art.style.backgroundSize = '400% ' + rows * 100 + '%';
      initialized = true;
      showChapter();
    }
    if (!wantsPlayback) { video.pause(); return; }
    if (!video.hasAttribute('src')) video.src = config.video;
    if (video.paused && !video.error) video.play().catch(updateButton);
  }

  toggle.addEventListener('click', () => {
    wantsPlayback = video.paused || !!video.error;
    if (video.error) video.load();
    sync();
  });
  for (const event of ['play', 'pause', 'error']) video.addEventListener(event, updateButton);
  for (const event of ['timeupdate', 'seeked']) video.addEventListener(event, showChapter);
  const observer = new MutationObserver(sync);
  for (const host of [lobby, player]) observer.observe(host, { attributes: true, attributeFilter: ['hidden', 'inert'] });
  function motionChanged() {
    if (reducedMotion.matches) wantsPlayback = false;
    sync();
  }
  if (reducedMotion.addEventListener) reducedMotion.addEventListener('change', motionChanged);
  else reducedMotion.addListener(motionChanged);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', () => video.pause());
  window.addEventListener('pageshow', restorePage);
  sync();
  updateButton();
})();
