(() => {
  'use strict';
  const config = document.currentScript.dataset;
  const lobby = document.getElementById(config.lobby);
  const player = document.getElementById(config.player);
  if (!lobby || !player) return;

  const chapters = [
    [0, "2048", "同じ数字を重ねる"],
    [5.0, "3D野球", "打った瞬間からホームランの歓声まで"],
    [11.0333, "ROPE RUSH", "ロープを放して次の支点へ"],
    [15.7667, "クォーリー・ラッシュ", "スタート！ 1コーナーへ"],
    [20.4333, "十球スマートボール", "右のレーンから打って入球！"],
    [25.4333, "ピンで決めろ！ボウリング", "ピン10本、ストライク！"],
    [29.9333, "裏をかくフリーキック", "壁を越えて、ゴールネットへ"],
    [33.7667, "ブロック抜きバレー", "トスから一気にスマッシュ"],
    [37.3, "卓球", "バウンドを見て打ち返す"],
    [41.5, "ギリ止めスライド", "滑らせてど真ん中にピタッ"],
    [46.4333, "スイートランド", "お菓子をすくって、押し出してゲット！"],
    [51.4333, "将棋", "駒を進めて王を追う"],
    [53.5666, "オセロ", "石を挟んで一気に返す"],
    [56.7666, "チェス", "駒を連携させて攻める"],
    [58.8999, "Suika", "ついにスイカが合体で完成"],
    [62.1333, "崩壊寸前タワー", "高く積んだ塔が一気に崩れる"],
    [65.7666, "横揺れフルーツ", "揺れる船の荷台に果物を落とす"],
    [70.4666, "Garden Gnome", "タイミングを合わせて飛ばす"],
    [72.5999, "Pacman", "すぐ後ろにゴースト！"],
    [76.5999, "Floppy 2048", "数字のゲートを高速で通過"],
    [81.2999, "Floppy Bird", "続けて土管のすき間を抜ける"],
    [87.2999, "Tetris", "4列を一気に消す！"],
    [93.8999, "Block Blast", "縦と横をまとめて消す！"],
    [98.9, "8 BALL / ビリヤード", "狙いを決めて黒い8番をポケットへ"],
    [103.1, "逆を突け！バドミントン", "高く浮いた球をスマッシュで決める", "badmintonArt"],
    [Infinity, "Hibブロスタ", "仲間とボールを奪って、ゴールを決めろ！", "hibArt"]
  ];
  const rows = Math.ceil(chapters.filter(item => !item[3]).length / 4);
  const workshop = config.target === 'workshop';
  const title = workshop ? '工場ゲーム集' : 'ミニゲーム集';
  const link = workshop ? 'https://workshop-03-ikuh.onrender.com/' : 'https://mini-games-jhpr.onrender.com/';
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let wantsPlayback = !reducedMotion.matches;
  let chapter = -1;
  let initialized = false;
  // Immutable main reel stays cached; the new chapter is a small second segment.
  let hibActive = false;
  let hibAvailable = !!config.hibVideo;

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
  const mainVideo = aside.querySelector('video');
  const hibVideo = hibAvailable ? mainVideo.cloneNode(false) : null;
  let video = mainVideo;
  const toggle = aside.querySelector('button');
  for (const segment of [mainVideo, hibVideo].filter(Boolean)) {
    segment.muted = true;
    segment.disablePictureInPicture = true;
    segment.disableRemotePlayback = true;
    segment.loop = !hibAvailable;
  }
  if (hibVideo) {
    hibVideo.style.display = 'none';
    hibVideo.poster = config.hibArt;
    mainVideo.after(hibVideo);
  }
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
    if (hibActive) index = chapters.length - 1;
    if (index === chapter) return;
    chapter = index;
    name.textContent = chapters[index][1];
    caption.textContent = chapters[index][2];
    const coverKey = chapters[index][3];
    if (coverKey && config[coverKey]) {
      art.style.backgroundImage = 'url("' + config[coverKey] + '")';
      art.style.backgroundSize = 'cover';
      art.style.backgroundPosition = '50% 50%';
    } else {
      art.style.backgroundImage = 'url("' + config.art + '")';
      art.style.backgroundSize = '400% ' + rows * 100 + '%';
      const atlasIndex = chapters.slice(0, index).filter(item => !item[3]).length;
      art.style.backgroundPosition = (atlasIndex % 4) * 100 / 3 + '% ' + Math.floor(atlasIndex / 4) * 100 / (rows - 1) + '%';
    }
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
    if (!video.hasAttribute('src')) video.src = hibActive ? config.hibVideo : config.video;
    if (video.paused && !video.error) video.play().catch(updateButton);
  }

  toggle.addEventListener('click', () => {
    wantsPlayback = video.paused || !!video.error;
    if (video.error) video.load();
    sync();
  });
  function selectSegment(hib) {
    video.pause();
    video.style.display = 'none';
    hibActive = hib;
    video = hib ? hibVideo : mainVideo;
    video.style.display = '';
    if (video.hasAttribute('src') && video.readyState > 0) video.currentTime = 0;
    showChapter();
    updateButton();
    sync();
  }

  for (const segment of [mainVideo, hibVideo].filter(Boolean)) {
    segment.addEventListener('ended', () => {
      if (segment === video && hibAvailable) selectSegment(!hibActive);
    });
    segment.addEventListener('error', () => {
      if (segment === hibVideo && segment === video) {
        // A failure in the bonus chapter must not disable the original loop.
        hibAvailable = false;
        mainVideo.loop = true;
        selectSegment(false);
      }
    });
    for (const event of ['play', 'pause', 'error']) segment.addEventListener(event, () => {
      if (segment === video) updateButton();
    });
  }
  for (const segment of [mainVideo, hibVideo].filter(Boolean)) {
    for (const event of ['timeupdate', 'seeked']) segment.addEventListener(event, () => {
      if (segment === video) showChapter();
    });
  }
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
