(() => {
  'use strict';
  const config = document.currentScript.dataset;
  const lobby = document.getElementById(config.lobby);
  const player = document.getElementById(config.player);
  if (!lobby || !player) return;

  const chapters = [
    [0.0, "2048", "同じ数字を重ねる"],
    [5.0, "3D野球", "芯でとらえて外野へ"],
    [10.0, "ROPE RUSH", "ロープを放して次の支点へ"],
    [14.7333, "クォーリー・ラッシュ", "ライバルを抜いて走る"],
    [16.8667, "十球スマートボール", "狙いを決めて玉を弾く"],
    [19.0, "ピンで決めろ！ボウリング", "ポケットを狙う一投"],
    [23.0333, "裏をかくフリーキック", "壁の外からゴールへ"],
    [25.1667, "ブロック抜きバレー", "トスに合わせて打ち抜く"],
    [27.3, "卓球", "ラケットでコースを打ち分ける"],
    [29.9667, "ギリ止めスライド", "わっかの中心で止める"],
    [32.1, "クレーンハブ", "爪を合わせて景品を狙う"],
    [34.2333, "将棋", "駒を進めて王を追う"],
    [36.3667, "オセロ", "石を挟んで一気に返す"],
    [39.5667, "チェス", "駒を連携させて攻める"],
    [41.7, "Suika", "果物を落として合体"],
    [43.8333, "崩壊寸前タワー", "揺れる塔に積み上げる"],
    [45.9667, "横揺れフルーツ", "船の傾きで果物を寄せる"],
    [48.1, "Garden Gnome", "タイミングを合わせて飛ばす"],
    [50.2333, "Pacman", "迷路のドットを集める"],
    [52.6, "Floppy 2048", "数字のゲートをくぐる"],
    [55.6333, "Floppy Bird", "羽ばたいてすき間を抜ける"],
    [58.4667, "Tetris", "ブロックを回して列を消す"],
    [60.8667, "Block Blast", "形を合わせて列をそろえる"]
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
