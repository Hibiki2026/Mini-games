// Fit the game itself to the viewport. Keep controls at their native size,
// and reserve scaling for exceptionally short screens and non-play menus.
(() => {
  const body=document.body, game=body.dataset.miniLayout;
  const main=document.querySelector('.mini-game-main');
  const side=document.querySelector('.mini-game-sidebar');
  const battle=document.querySelector('#battleView');
  if(!main||!side)return;
  const narrow=matchMedia('(max-width:900px)');
  const style=document.createElement('style');
  style.textContent=`
    html,body[data-mini-layout]{overflow:hidden!important;overscroll-behavior:none;min-height:0!important;height:100%;box-sizing:border-box}
    body[data-mini-layout]{padding:5px 8px!important;margin:0!important}
    body[data-mini-layout] .mini-game-main{min-height:0!important;min-width:0;justify-self:stretch;box-sizing:border-box;align-self:start}
    body[data-mini-layout] .mini-game-sidebar{max-height:var(--room,calc(100dvh - 16px));overflow:auto;overscroll-behavior:contain;top:0}
    body.game2048 .mode-nav{margin-bottom:4px}
    body.game2048 .mode-nav button{min-height:38px;padding:6px 8px}
    body.game2048 .game2048-header{margin-bottom:5px}
    body.game2048 #board{width:min(100%,var(--play-width,550px));margin-inline:auto}
    body.game2048 .game2048-actions{margin-top:6px;gap:5px}
    body.game2048 .game2048-actions button{min-height:38px;font-size:13px}
    body.game2048 .controls{display:grid;grid-template-columns:repeat(4,minmax(38px,54px));gap:5px;margin:6px auto 3px;justify-content:center}
    body.game2048 .controls button{grid-column:auto;grid-row:auto;min-height:42px;height:42px}
    body.game2048 .controls .left{order:-2}body.game2048 .controls .up{order:-1}
    body.game2048 .battle-heading{margin-bottom:4px}
    body.game2048 .battle-toolbar{margin-bottom:6px}
    body.game2048 .battle-arena,body.game2048 .battle-input-row{max-width:var(--play-width,1120px);margin-inline:auto}
    body.game2048 .battle-player{padding:6px}
    body.game2048 .battle-player-head,body.game2048 .battle-metrics{margin-bottom:3px}
    body.game2048 .battle-input-row{margin-top:5px}
    body.game2048 .battle-keys{grid-template-columns:repeat(4,minmax(28px,46px));gap:3px}
    body.game2048 .battle-keys button{grid-column:auto!important;grid-row:auto!important;min-height:38px;height:38px}
    body.game2048 .battle-keys button:nth-child(2){order:-2}body.game2048 .battle-keys button:first-child{order:-1}
    body.game2048 .battle-breakdown{margin-top:4px;padding:6px 9px}
    body.game2048 .battle-breakdown[open]{max-height:100px;overflow:auto;overscroll-behavior:contain}
    body[data-mini-layout=tetris] .screen{padding:3px 6px}
    body[data-mini-layout=tetris] .stats{margin:5px auto;gap:5px}
    body[data-mini-layout=tetris] .stat{padding:4px 10px}
    body[data-mini-layout=tetris] .topbar button,body[data-mini-layout=tetris] .controls button{padding:7px 12px;min-height:40px;font-size:14px}
    body[data-mini-layout=tetris]:not(.battle-mode) #boardWrap{width:min(100%,var(--play-width,360px));margin:4px auto}
    body[data-mini-layout=tetris].battle-mode #fields{width:min(100%,var(--play-width,650px));max-width:none;min-width:0;gap:10px}
    body[data-mini-layout=tetris] #mobileControls{margin:5px auto;gap:6px}
    body[data-mini-layout=tetris] #mobileControls button{padding:8px 5px;min-height:46px}
    body[data-mini-layout=tetris] .controls{margin:5px auto;gap:6px}
    body[data-mini-layout=tetris] .note{margin:4px 0}
    body[data-mini-layout=tetris] #battleStatus{margin:3px auto}
    body[data-mini-layout=block-blast] #gameArea>h1{margin:0;font-size:20px}
    body[data-mini-layout=block-blast] #gameArea>.subtitle{display:none}
    body[data-mini-layout=block-blast] #gameArea>.help{display:none}
    body[data-mini-layout=block-blast] #comboStatus{min-height:18px!important;font-size:13px}
    body[data-mini-layout=block-blast] .stat small{display:inline-block;margin-right:6px}
    body[data-mini-layout=block-blast] .stat strong{display:inline-block}
    body[data-mini-layout=block-blast] .hold-slot .mini{max-width:11px;max-height:11px}
    body[data-mini-layout=block-blast] .hold-slot .return-btn{font-size:10px;white-space:normal}
    body[data-mini-layout=block-blast] .hold-slot{min-width:0}
    @media(min-width:901px){
      body[data-mini-layout=block-blast] .mini-game-main>main{max-width:100%}
      body[data-mini-layout=block-blast] #gameArea:not([style*="none"]){display:grid!important;grid-template-columns:minmax(0,1fr) minmax(180px,220px);grid-template-areas:"title title" "stage stage" "stats stats" "combo combo" "board pieces" "board hold" "board actions" "board msg";align-items:start;gap:4px 12px}
      body[data-mini-layout=block-blast] #gameArea>h1{grid-area:title}
      body[data-mini-layout=block-blast] #stageInfo{grid-area:stage}
      body[data-mini-layout=block-blast] #gameArea>.stats{grid-area:stats}
      body[data-mini-layout=block-blast] #comboStatus{grid-area:combo}
      body[data-mini-layout=block-blast] #board{grid-area:board;align-self:center}
      body[data-mini-layout=block-blast] #pieces{grid-area:pieces;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
      body[data-mini-layout=block-blast] .hold-panel{grid-area:hold}
      body[data-mini-layout=block-blast] #gameArea:not([style*="none"]) #holdSlots{grid-template-columns:repeat(3,minmax(0,1fr))}
      body[data-mini-layout=block-blast] #gameArea>.controls{grid-area:actions;flex-direction:column;gap:5px}
      body[data-mini-layout=block-blast] #message{grid-area:msg}
      body.game2048 #soloView .container{max-width:100%;display:grid;grid-template-columns:minmax(0,1fr) minmax(150px,185px);grid-template-areas:"header header" "board actions" "board keys" "board help" "board msg";gap:5px 12px;align-items:start}
      body.game2048 #soloView .game2048-header{grid-area:header}
      body.game2048 #soloView #board{grid-area:board;align-self:center}
      body.game2048 #soloView .game2048-actions{grid-area:actions;grid-template-columns:1fr}
      body.game2048 #soloView .controls{grid-area:keys;grid-template-columns:repeat(4,minmax(28px,1fr));width:100%}
      body.game2048 #soloView .help{grid-area:help}
      body.game2048 #soloView .game-message{grid-area:msg}
      body[data-mini-layout=sway-fruit] > #game-tutorial,body[data-mini-layout=suika] > #game-tutorial{left:auto!important;right:8px!important;bottom:64px!important;top:auto!important}
    }
    body[data-mini-layout=block-blast] .stats{margin:4px 0;gap:6px}
    body[data-mini-layout=block-blast] .stat{padding:3px 10px;min-width:84px}
    body[data-mini-layout=block-blast] .stat strong{font-size:22px}
    body[data-mini-layout=block-blast] .stage-info{margin:2px 0}
    body[data-mini-layout=block-blast] #board{width:min(100%,var(--play-width,480px));margin-inline:auto}
    body[data-mini-layout=block-blast] #message{min-height:23px;margin:3px 0}
    body[data-mini-layout=block-blast] #pieces{margin:3px 0;gap:6px}
    body[data-mini-layout=block-blast] .piece{height:72px;padding:3px}
    body[data-mini-layout=block-blast] .piece .mini{max-width:14px;max-height:14px}
    body[data-mini-layout=block-blast] .hold-panel{margin:3px 0;padding:4px 6px}
    body[data-mini-layout=block-blast] .hold-heading{margin:0 0 3px;font-size:13px}
    body[data-mini-layout=block-blast] #holdSlots{grid-template-columns:repeat(6,minmax(0,1fr));gap:4px;max-height:132px;overflow-y:auto;overscroll-behavior:contain}
    body[data-mini-layout=block-blast] .hold-slot{min-height:52px;gap:2px}
    body[data-mini-layout=block-blast] .hold-caption{margin-top:2px}
    body[data-mini-layout=block-blast] #gameArea>.controls{margin:4px 0;gap:6px}
    body[data-mini-layout=block-blast] #gameArea>.controls button{min-height:40px;padding:6px;font-size:14px}
    body[data-mini-layout=block-blast] #gameArea>.help{font-size:11px;line-height:1.2;margin:2px 0}
    body[data-mini-layout=suika] .mini-game-layout{padding:0 4px}
    body[data-mini-layout=suika] .toprow{margin-bottom:5px}
    body[data-mini-layout=suika] #statusBar{margin-top:5px}
    body[data-mini-layout=suika] #game{width:min(100%,var(--play-width,420px))!important}
    body[data-mini-layout=suika] #controls{margin-bottom:4px}
    body[data-mini-layout=suika] #toolRow{margin-top:3px}
    body[data-mini-layout=suika] > #game-tutorial{bottom:8px!important;top:auto!important}
    body[data-mini-layout=suika] > #game-report{bottom:8px!important;top:auto!important}
    body[data-mini-layout=sway-fruit] .mini-game-main{gap:5px}
    body[data-mini-layout=sway-fruit] .top small{display:none}
    body[data-mini-layout=sway-fruit] .stat{padding:4px 7px}
    body[data-mini-layout=sway-fruit] .playfield{width:min(100%,var(--play-width,760px));max-width:none}
    #puzzleTools{display:none}
    @media(max-width:900px){
      body[data-mini-layout]{padding-top:42px!important}
      body[data-mini-layout] .mini-game-layout{grid-template-columns:minmax(0,1fr);grid-template-rows:auto;padding:0;margin-inline:auto}
      body[data-mini-layout] .mini-game-main{grid-row:1;grid-column:1;padding-left:0}
      body[data-mini-layout] .mini-game-sidebar{display:none}
      body[data-mini-layout]:not(.puzzle-battle) #puzzleTools{display:block;position:fixed;top:4px;left:6px;z-index:10002;margin:0;padding:4px 7px;min-height:34px;max-width:42vw;border:0;border-radius:9px;font:bold 12px system-ui;color:white;background:#293c65}
      body[data-mini-layout]:not(.puzzle-battle) .mini-game-sidebar.puzzle-open{display:block;position:fixed;inset:42px 6px 6px;width:auto;max-height:none;z-index:10001;margin:0;touch-action:pan-y;overflow:auto}
      body[data-mini-layout] > #game-tutorial{position:fixed!important;top:4px!important;left:auto!important;right:106px!important;bottom:auto!important;height:34px!important;min-height:34px!important;width:94px!important;font-size:11px!important;padding:5px 6px!important}
      body[data-mini-layout] > #game-report{position:fixed!important;top:4px!important;right:6px!important;left:auto!important;bottom:auto!important;height:34px!important;min-height:34px!important;width:94px!important;font-size:11px!important;padding:5px 6px!important}
      body[data-mini-layout=suika] #wheelDock{display:none}
      body[data-mini-layout=suika] #wheelSmall{display:flex;align-items:center;justify-content:center;font-size:13px}
    }
    @media(max-width:420px){
      body[data-mini-layout=block-blast] #holdSlots{grid-template-columns:repeat(4,minmax(0,1fr))}
      body[data-mini-layout=block-blast] #gameArea>.help{font-size:10px}
      body[data-mini-layout=suika] .toprow h1{font-size:clamp(16px,4.6vw,22px)}
      body[data-mini-layout=suika] .toprow h1 .fruit{display:none}
    }
  `;
  document.head.append(style);
  // Preserve the fixed-position drag ghost in viewport coordinates.
  const ghost=document.getElementById('dragGhost');if(ghost)body.append(ghost);
  const btn=document.createElement('button');
  btn.id='puzzleTools';btn.type='button';body.append(btn);
  let priorFocus=null;
  function show(open,restore=true){
    const wasOpen=side.classList.contains('puzzle-open');
    if(open&&!wasOpen)priorFocus=document.activeElement;
    side.classList.toggle('puzzle-open',open);
    main.inert=open;
    btn.textContent=open?'× 閉じる':'ランキング・設定';
    btn.setAttribute('aria-expanded',String(open));
    if(open&&!wasOpen)side.querySelector('button,input,select,[tabindex]')?.focus({preventScroll:true});
    else if(!open&&wasOpen&&restore)(priorFocus?.isConnected?priorFocus:btn)?.focus({preventScroll:true});
  }
  show(false);btn.onclick=()=>show(!side.classList.contains('puzzle-open'));
  // Keep the ranking/settings UI keyboard interactions out of the game.
  side.addEventListener('keydown',e=>e.stopPropagation());
  const guarded=new WeakSet();
  function guardDialogs(){
    for(const d of document.querySelectorAll('dialog'))if(!guarded.has(d)){
      guarded.add(d);d.addEventListener('keydown',e=>e.stopPropagation());
    }
  }
  guardDialogs();
  document.addEventListener('focusin',e=>{if(e.target.closest?.('dialog'))guardDialogs()});
  window.addEventListener('keydown',e=>{
    if(!side.classList.contains('puzzle-open')||document.querySelector('dialog[open]'))return;
    if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();show(false);return}
    if(side.contains(e.target))return;
    if(e.key==='Tab')return;
    e.stopImmediatePropagation();
    if(e.target!==btn)e.preventDefault();
  },true);
  window.addEventListener('keydown',e=>{
    if(e.defaultPrevented||e.isComposing||!(e.code==='Space'||e.key===' '||e.key==='Spacebar'))return;
    if(e.target.isContentEditable||e.target.closest?.('input,textarea,select,button,[role=button],summary'))return;
    e.preventDefault();
  });
  narrow.addEventListener?.('change',()=>{if(!narrow.matches)show(false,false);schedule()});
  let pending=0;
  const set=(el,key,v)=>{if(el.style.getPropertyValue(key)!==v)el.style.setProperty(key,v)};
  function fit(){
    const battleActive=body.classList.contains('battle-mode')||!!(battle&&!battle.hidden);
    body.classList.toggle('puzzle-battle',battleActive);
    if((!narrow.matches||battleActive)&&side.classList.contains('puzzle-open'))show(false,false);
    const panel=battle&&!battle.hidden?battle:main;
    if(!panel.offsetWidth||!innerHeight)return;
    const room=Math.max(1,innerHeight-panel.getBoundingClientRect().top-8);
    set(body,'--room',Math.floor(Math.max(1,innerHeight-side.getBoundingClientRect().top-8))+'px');
    // Calculate the space available to the playfield, not the whole game scale.
    // All measured controls remain real CSS pixels; only the board takes the remainder.
    set(panel,'zoom','1');
    let board=null,ratio=1,cap=550,extra=0;
    if(game==='2048'&&panel===battle){board=battle.querySelector('.battle-arena');ratio=2;cap=1120;extra=0}
    else if(game==='2048'){board=main.querySelector('#board');cap=550}
    else if(game==='block-blast'){board=main.querySelector('#board');cap=480}
    else if(game==='suika'){board=main.querySelector('#game');ratio=420/530;cap=520}
    else if(game==='sway-fruit'){board=main.querySelector('.playfield');ratio=760/620;cap=1000}
    else if(game==='tetris'){
      if(body.classList.contains('battle-mode')){board=main.querySelector('#fields');ratio=1;cap=800}
      else{board=main.querySelector('#boardWrap');ratio=.5;cap=360}
    }
    if(board?.offsetWidth){
      const pr=panel.getBoundingClientRect(),br=board.getBoundingClientRect();
      let free=room-(pr.height-br.height);
      // The battle area has a constant-height label strip and two square/2:1 boards.
      if(game==='2048'&&panel===battle){const tile=battle.querySelector('.battle-board')?.getBoundingClientRect();if(tile?.height){free-=br.height-tile.height;extra=br.width-2*tile.width;}}
      if(game==='tetris'&&body.classList.contains('battle-mode')){const bw=main.querySelector('#boardWrap')?.getBoundingClientRect();if(bw?.height){free-=br.height-bw.height;extra=br.width-2*bw.width;}}
      // In wide puzzle layouts, the controls sit beside the board instead of below it.
      // Compute from the grid row start so a taller side does not shrink the board.
      if(!narrow.matches&&panel===main&&(game==='block-blast'||game==='2048')){
        const grid=board.parentElement;
        const tracks=getComputedStyle(grid).gridTemplateColumns;
        const first=parseFloat(tracks);
        if(first>0){free=Math.max(1,room-(br.top-pr.top));cap=Math.min(cap,first)}
      }
      const width=Math.min(cap,Math.max(110,Math.floor(free*ratio+extra)));
      set(panel,'--play-width',width+'px');
    }
    // Menus or truly short viewports may still need a small proportional fit.
    const natural=Math.max(panel.getBoundingClientRect().height,panel.scrollHeight,1);
    const zoom=Math.min(1,room/natural);
    if(zoom<.995)set(panel,'zoom',String(Math.floor(zoom*1000)/1000));
  }
  function schedule(){cancelAnimationFrame(pending);pending=requestAnimationFrame(fit)}
  const observer=new ResizeObserver(schedule);
  for(const el of [main,main.parentElement,battle,document.querySelector('.mode-nav')])if(el)observer.observe(el);
  const modes=new MutationObserver(schedule);
  modes.observe(body,{attributes:true,attributeFilter:['class','data-mode']});
  if(battle)modes.observe(battle,{attributes:true,attributeFilter:['hidden']});
  window.addEventListener('resize',schedule);window.addEventListener('pageshow',schedule);
  fit();
})();
