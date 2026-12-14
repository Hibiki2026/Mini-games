// 操作がゲーム側で受理された時だけ進む。デモ操作やセーブの書き換えはしない。
(() => {
  'use strict';
  const page = document.currentScript.dataset.game;
  const params = new URLSearchParams(location.search);
  const step = (event, text, target, path) => ({event, text, target, path});
  const boardStart = step('start', '「対局開始！」を押そう。最初は先手がおすすめ。', '#settings button[onclick="startGame()"]');
  const boardMove = step('move', '光っているマスをタップして、選んだ駒を進めよう。', '#board .dot, #board .capture-dot');
  const lift = [
    step('flap', '画面をタップして飛び上がろう。PCは Enter。', '#game', [.48,.45]),
    step('flap', '少し落ちてからもう一度タップ。高さを調節しよう。', '#game', [.48,.45])
  ];
  const drive = [
    step('gas', '加速を長押しして走り出そう。PCは ↑。', '[data-drive="up"],[data-drive="gas"]'),
    step('turn', '走りながら ◀ か ▶ を押してハンドルを切ろう。', '[data-drive="left"]'),
    step('brake', 'ブレーキを押して減速しよう。PCは ↓。', '[data-drive="down"],[data-drive="brake"]')
  ];
  const lessons = {
    'eight-ball': [
      step('aim', '白球に指を置こう。右に打つときは左へ引くよ。', '#c', [.275,.5,.095,.5]),
      step('shoot', '白球から左に引き、点線が右を向いたら離そう。', '#c', [.275,.5,.095,.5]),
      step('fast', '球が転がる間に「早送り」を2回続けて押そう。', '#speed')
    ],
    'rope-rush': [
      step('hook', '画面を長押し。ロープがつながるまで押し続けよう。', '#start'),
      step('release', '前に振れたら指を離して飛ぼう！'),
      step('hook', '次の輪が近づいたら、また画面を長押ししよう。', '#canvas', [.6,.55])
    ],
    'tricky-free-kick': [
      step('practice', '「練習」を押そう。何度でも同じ操作を試せるよ。', '#practice'),
      step('course', 'コース欄を開いて「基本・正面」を選ぼう。', '#courseSelect'),
      step('straight', 'ボールからゴールに向かってまっすぐ線を引き、離そう。', '#view canvas'),
      step('curve', '次はボールから点線に沿って、大きな弧を描こう。', '#view canvas')
    ],
    'giri-slide': [
      step('hold', '手前の物を押して、的に向けて短くスワイプしよう。', '#c'),
      step('launch', '的の方向へ短くスワイプして離そう。速いほど遠くへ！', '#c')
    ],
    'quarry-rush': document.querySelector('#pad') && params.get('view')!=='manage' ? [
      step('draw','コースを一筆で大きく描き、指を離そう。','#pad',[.15,.58,.84,.42,-.24]),
      step('save','「名前をつけて保存」を押して、自分のコースに名前をつけよう。','#save'), ...drive
    ] : document.querySelector('.modeCard')
      ? [step('race', '「レース」を選んで、加速・カーブ・減速を試そう。', 'a[href^="index.html"]'), ...drive]
      : drive,
    'crane-game': [
      step('top', '「上から」を押して、景品の位置を確認しよう。', '#top'),
      step('move', '矢印を長押し。取りたい景品の真上へ移動しよう。', '[data-dir="1,0"]'),
      step('drop', '位置が決まったら降ろすボタンを押そう。', '#drop')
    ],
    sweet: [
      step('scoop','景品が近づいたら「すくう」を押そう。','#drop'),
      step('dump','スコップが止まったら「落とす」を押して台にのせよう。','#drop')
    ],
    shogi: [
      boardStart,
      step('pick', '自分の番に、前列の「歩」を1つタップしよう。'),
      boardMove
    ],
    chess: [
      boardStart,
      step('pick', '自分の番に、前列のポーンを1つ選ぼう。'),
      boardMove
    ],
    othello: [
      boardStart,
      step('place', '印のある空きマスをタップして、相手の石をはさもう。', '#board .dot'),
      step('place', '相手の番が終わったら、もう一度はさんで裏返そう。', '#board .dot')
    ],
    suika: [
      step('left', '箱の左半分をタップして、果物を落とそう。', '#game', [.3,.4]),
      step('right', '次は右側に落とそう。同じ果物をくっつけると大きくなるよ。', '#game', [.7,.4])
    ],
    'sway-fruit': [
      step('left', '船の左側まで指を動かし、離して果物を落とそう。', '#game', [.5,.42,.32,.42]),
      step('right', '次の果物が見えたら、右側に落として傾きを戻そう。', '#game', [.5,.42,.68,.42])
    ],
    'collapse-tower': [
      step('drop', '土台の真上に来たら「ブロックを落とす」をタップ。', '#drop'),
      step('stack', '揺れが収まったら、次のブロックを重ねてみよう。', '#drop')
    ],
    'garden-gnome': [
      step('swing', '準備ができたら下のボタンをタップして振り始めよう。', '#act'),
      step('launch', '緑の範囲で「今だ！ 発射」を押して飛ばそう。', '#act'),
      step('dive', '空中でボタンを押すと急降下。地面で跳ねてみよう！', '#act')
    ],
    pacman: [
      step('start', 'START を押して迷路に入ろう。', '#start'),
      step('move', '右か下の通れる方へスワイプして、点を食べよう。', '#game', [.35,.45,.63,.45]),
      step('turn', '別の方向にスワイプして曲がろう。矢印キーでも動けるよ。')
    ],
    floppy2048: lift,
    'floppy-bird': lift,
    tetris: [
      step('side', '盤面を横にスワイプしてブロックを動かそう。PCは ← →。', '#game', [.3,.42,.72,.42]),
      step('rotate', '盤面を軽くタップして回転させよう。PCは ↑。', '#game', [.5,.38]),
      step('drop', '下に長くスワイプして一気に落とそう。PCはスペース。', '#game', [.5,.32,.5,.72])
    ],
    'block-blast': [
      step('pick', '下のブロックに指を置き、そのまま盤面へ運ぼう。', '#pieces .piece:not(.used)'),
      step('place', '空いている場所に合わせて指を離そう。'),
      step('place', '別のブロックも置こう。縦か横に1列そろえると消えるよ。', '#pieces .piece:not(.used)')
    ],
    '2048': [
      step('slide', '盤面をスワイプして数字を動かそう。矢印キーでも遊べるよ。', '#board', [.32,.45,.7,.45]),
      step('merge', '同じ数字をぶつけて、1つにまとめよう。', '#board')
    ]
  };

  // メニューや再挑戦中は現在の操作に戻る手順を案内する。
  const menus = {
    '2048': [step('', '操作練習は「通常」で再開できるよ。', '#modeSolo[aria-pressed="false"]')],
    'eight-ball': [step('', '遊び方を閉じて、白球を打ってみよう。', '#rules[open] button')],
    'quarry-rush': [
      step('', 'コースの名前を入力して「保存」を押そう。','#courseDialog[open] #confirm'),
      step('', '自作コースをプレイするか、新しいコースを描いてみよう。', '#management .primary, #management a[href*="draw"]'),
      step('', '「このレースに出る」を押してスタート地点へ。', '#garage[open] #apply'),
      step('', '「出発する」を押して街を走ってみよう。', '#start')
    ],
    'garden-gnome': [step('', '「冒険をはじめる」でノームを準備しよう。', '#start'), step('', 'もう一度、ノームを飛ばしてみよう。', '#retry')],
    'floppy-bird': [step('', 'スタートを押したら、すぐに画面をタップ！', '#startBtn')],
    floppy2048: [step('', '難易度を選ぼう。最初は一番上がおすすめ。', '.levelBtn.easy')],
    tetris: [step('', '通常モードを選んで、ブロックを動かしてみよう。', '.mode-button')],
    'block-blast': [step('', 'まずはクラシックを選んでみよう。', '#classicMode')],
    'collapse-tower': [step('', 'もう一度挑戦して、2個重ねてみよう。', '#again')]
  };
  for (const id of ['floppy-bird','floppy2048']) menus[id].push(step('', 'もう一度プレイして、タップで高さを調節しよう。', '#retryBtn'));

  const host = document.createElement('aside');
  host.id = 'first-play';
  host.setAttribute('aria-label','操作チュートリアル');
  const shadow = host.attachShadow({mode:'open'});
  shadow.innerHTML = `
    <style>
      :host{all:initial!important;position:fixed!important;inset:0!important;z-index:2147483645!important;pointer-events:none!important}
      section{box-sizing:border-box;position:absolute;left:50%;transform:translateX(-50%);width:min(450px,calc(100% - 20px));top:max(8px,env(safe-area-inset-top));display:flex;align-items:center;gap:10px;padding:8px 9px 8px 14px;background:#10243afa;color:white;border:1px solid #70edd3;border-radius:15px;box-shadow:0 5px 18px #00122747;font:700 14px/1.45 system-ui,sans-serif;text-align:left;letter-spacing:normal}
      section.low{top:auto;bottom:max(8px,env(safe-area-inset-bottom))}
      div{flex:1} small{display:block;font-size:11px;font-weight:800;letter-spacing:.05em;color:#80ffe0;margin-bottom:2px}
      button{pointer-events:auto;touch-action:manipulation;cursor:pointer;min-height:44px;padding:0 12px;border-radius:10px;border:1px solid #88abbf;background:#203e58;color:white;font:700 13px system-ui,sans-serif;white-space:nowrap}
      button:active{background:#395e7e}
      i,b{position:absolute;box-sizing:border-box;border:3px solid #80ffe0;box-shadow:0 0 0 2px #113e54c9,0 0 16px #67fbdc99;border-radius:12px}
      b{width:29px;height:29px;margin:-14px;border-radius:50%;background:#80ffe055;animation:show 1.65s ease-in-out infinite}
      svg{position:absolute;overflow:visible;width:1px;height:1px}
      path{fill:none;stroke:#8affdf;stroke-width:4;stroke-linecap:round;stroke-dasharray:6 9;filter:drop-shadow(0 1px 2px #0a253b)}
      @keyframes show{0%,15%{transform:scale(.8)}42%{transform:translate(calc(var(--dx)*.5 + var(--bend)),calc(var(--dy)*.5))}70%,90%,100%{transform:translate(var(--dx),var(--dy)) scale(1.16)}90%,100%{opacity:0}}
      @media(prefers-reduced-motion:reduce){b{animation:none}}
      @media(max-width:520px){section{font-size:12px;padding:6px 6px 6px 10px;gap:5px}button{padding:0 9px}}
    </style>
    <i hidden></i><svg aria-hidden="true"><path/></svg><b hidden></b>
    <section><div role="status" aria-live="polite" aria-atomic="true"><small></small><span></span></div>
      <button type="button">スキップ</button>
    </section>`;
  const $ = selector => shadow.querySelector(selector);
  const card = $('section'), ring = $('i'), finger = $('b'), skip = $('button');
  let id, key, steps, index, timer, finishTimer, hint, last, playing = false;
  const visible = selector => {
    if (!selector) return null;
    for (const el of document.querySelectorAll(selector)) {
      if (el.getClientRects().length && getComputedStyle(el).visibility === 'visible') return el;
    }
    return null;
  };
  // ボタンや戻るリンクを覆わない位置を選ぶ。操作中はカードを動かさない。
  function position(target) {
    const {width,height} = card.getBoundingClientRect();
    const top = 8, bottom = innerHeight-height-8, left = (innerWidth-width)/2;
    const boxes = Array.from(document.querySelectorAll('button,a[href],select,input,[role=button],.hud,#score'),
      el => el.getBoundingClientRect()).filter(r=>r.width && r.height);
    if (target && target.height<innerHeight*.45) boxes.push(target);
    // フリーキックはカメラが変わっても画面の下側から蹴るので空けておく。
    const kicking = id==='tricky-free-kick' && index>1;
    const candidates = kicking ? [top,top+68,top+122] : [top,bottom,top+68,bottom-68];
    const options = candidates.filter(y=>y>=0 && y+height<=innerHeight);
    if (!kicking && target && target.bottom<innerHeight*.4) options.unshift(bottom);
    let best = Infinity, y = top;
    for (const candidate of options) {
      let cost = 0;
      for (const box of boxes) {
        if (box.left < left+width+4 && box.right > left-4 && box.bottom > candidate-4 && box.top < candidate+height+4)
          cost += box===target ? 50 : 1;
      }
      if (cost < best) {best=cost; y=candidate;}
      if (!cost) break;
    }
    card.classList.toggle('low',y===bottom);
    card.style.top = y===top || y===bottom ? '' : y+'px';
  }
  let track, lastBox;
  function draw() {
    if (!playing || (window.frameElement?.hidden && host.isConnected)) return;
    const parent = document.querySelector('dialog[open]') || document.body;
    if (host.parentNode !== parent) parent.append(host);
    const menu = menus[id]?.find(item => visible(item.target));
    const item = menu || steps[index];
    if (id==='2048' && document.hidden) return;
    let el = visible(item.target);
    if (item.event==='pick' && (id==='chess'||id==='shogi')) {
      const second = document.querySelector('#turnChoices [data-v="second"].selected');
      el = visible('#board .square:nth-child('+(id==='chess'?(second?13:53):(second?23:59))+')');
    }
    const r = el?.getBoundingClientRect();
    const path = menu ? null : hint?.path || item.path || track?.(item.event);
    const text = menu ? item.text : hint?.text || item.text;
    if (item !== last) host.dataset.step = item.event || 'menu';
    const label = menu ? '操作練習　準備' : '操作練習　' + (index+1) + ' / ' + steps.length;
    if ($('small').textContent !== label) $('small').textContent = label;
    if ($('span').textContent !== text) $('span').textContent = text;
    if (item !== last || (r && !lastBox)) {
      position(r);
      last = item;
    }
    lastBox = !!r;
    if (!r || !r.width || !r.height) {
      ring.hidden = finger.hidden = true;
      $('path').removeAttribute('d');
      return;
    }
    ring.hidden = !!path || el.matches('canvas,#board');
    finger.hidden = !path;
    if (!path || path.length<4) $('path').removeAttribute('d');
    if (path) {
      const [a,b,c=a,d=b,bend=0] = path;
      const x = r.x+a*r.width, y = r.y+b*r.height;
      const dx = (c-a)*r.width, dy = (d-b)*r.height;
      finger.style.cssText = `left:`+x+'px;top:'+y+'px;--dx:'+dx+'px;--dy:'+dy+'px';
      finger.style.setProperty('--bend',(bend*r.width/2)+'px');
      if (dx || dy) {
        const control = (dx/2+bend*r.width)+' '+dy/2;
        $('path').setAttribute('d','M'+x+' '+y+' q'+control+' '+dx+' '+dy);
      }
    } else if (!ring.hidden) {
      ring.style.cssText = 'left:'+(r.x-4)+'px;top:'+(r.y-4)+'px;width:'+(r.width+8)+'px;height:'+(r.height+8)+'px';
    }
  }
  function clear() {
    playing = false;
    clearInterval(timer);
    clearTimeout(finishTimer);
    host.remove();
  }
  function start(game, screen, watching) {
    clear();
    if (!Object.hasOwn(lessons,game) || watching || (screen && !['settings','play'].includes(screen))) return;
    id = game;
    key = 'mini.first-play.v1.' + id;
    try { if (localStorage.getItem(key) && params.get('guide') !== '1') return; } catch {}
    steps = lessons[id];
    index = screen === 'play' ? 1 : 0;
    last = hint = null;
    playing = true;
    skip.hidden = false;
    draw();
    timer = setInterval(draw, 250);
  }
  function finish(result) {
    try { localStorage.setItem(key,result); } catch {}
    clear();
    if (result !== 'done') return;
    host.dataset.step = 'done';
    $('path').removeAttribute('d');
    ring.hidden = finger.hidden = skip.hidden = true;
    $('small').textContent = '操作練習　✓';
    $('span').textContent = 'できた！ このまま続けて遊ぼう。';
    document.body.append(host);
    finishTimer = setTimeout(clear, 1800);
  }
  function hit(event) {
    if (!playing || event !== steps[index].event) return;
    hint = null;
    if (++index === steps.length) finish('done');
    else draw();
  }
  for (const type of ['pointerdown','pointerup','touchstart','touchend','keydown','keyup','mousedown','click']) {
    skip.addEventListener(type,e=>e.stopPropagation());
  }
  skip.addEventListener('click',()=>{
    if (id==='eight-ball') document.querySelector('#rules[open]')?.close();
    finish('skip');
  });
  addEventListener('resize',()=>{last=null;draw()});
  let firstDirection;
  window.FirstPlay = {
    moved({x,y}) {
      if (this.is('move')) {
        firstDirection = {x,y};
        hit('move');
      } else if (this.is('turn') && (x !== firstDirection.x || y !== firstDirection.y)) hit('turn');
    },
    drive(throttle,steering,braking,speed) {
      if (!playing) return;
      if (this.is('gas') && throttle && speed > .5) hit('gas');
      else if (this.is('turn') && steering && speed > .5) hit('turn');
      else if (this.is('brake') && braking && speed > .1) hit('brake');
    },
    hit,
    board:start,
    crane(mode) {
      if (!playing || id!=='crane-game') return;
      const next = mode==='sweet' ? lessons.sweet : lessons[id];
      if (steps===next) return;
      steps=next;
      index=0;
      last=hint=null;
      draw();
    },
    track(fn) { track=fn; draw(); },
    is:event => playing && steps[index].event === event,
    hint(event,text,path) {
      if (!this.is(event)) return;
      hint = {text,path};
      draw();
    }
  };
  if (page === 'board-games') start(params.get('game'),'settings');
  else start(page);
})();
