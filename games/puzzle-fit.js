// Keep the play surface stationary. Dialogs and the sidebar scroll independently.
(() => {
  const body=document.body;
  const main=document.querySelector('.mini-game-main');
  const side=document.querySelector('.mini-game-sidebar');
  const battle=document.querySelector('#battleView');
  if(!main || !side) return;
  const style=document.createElement('style');
  style.textContent=`
    html,body[data-mini-layout]{overflow:hidden!important;overscroll-behavior:none;min-height:0!important;height:100%;box-sizing:border-box}
    body[data-mini-layout]{padding:5px 8px!important;margin:0!important}
    body[data-mini-layout] .mini-game-main{min-height:0!important;justify-self:center;box-sizing:border-box;align-self:start}
    body[data-mini-layout] .mini-game-sidebar{max-height:var(--room);overflow:auto;overscroll-behavior:contain;top:0}
    body.game2048 .mode-nav{margin-bottom:4px}
    body[data-mini-layout=tetris] .screen{padding:3px 6px}
    body[data-mini-layout=tetris]:not(.battle-mode) #boardWrap{width:min(95%,360px,max(165px,calc(50dvh - 116px)))}
    body[data-mini-layout=block-blast] #gameArea>.help{font-size:12px;line-height:1.25;margin:3px}
    body[data-mini-layout=block-blast] #gameArea>h1{margin:0;font-size:20px}
    body[data-mini-layout=block-blast] .hold-panel{margin-block:4px;padding-block:4px}
    #puzzleTools{display:none}
    @media(max-width:740px){
      body[data-mini-layout]:not(.battle-mode):not(:has(#soloView[hidden])) #puzzleTools{display:block;position:fixed;top:3px;left:8px;z-index:10002;margin:0;padding:4px 10px;min-height:28px;border:0;border-radius:9px;font: bold 13px system-ui;color:white;background:#293c65}
      body[data-mini-layout]:not(.battle-mode):not(:has(#soloView[hidden])){padding-top:35px!important}
      body[data-mini-layout] .mini-game-sidebar{display:none}
      body[data-mini-layout]:not(.battle-mode) .mini-game-sidebar.puzzle-open{display:block;position:fixed;inset:36px 6px 6px;width:auto;max-height:none;z-index:10001;margin:0;touch-action:pan-y}
    }
  `;
  document.head.append(style);
  // Drag coordinates come from clientX/Y, outside the board's zoom.
  const ghost=document.getElementById('dragGhost');
  if(ghost)body.append(ghost);
  const btn=document.createElement('button');
  btn.id='puzzleTools';btn.type='button';
  function show(open){
    side.classList.toggle('puzzle-open',open);
    btn.textContent=open?'× 閉じる':'ランキング・設定';
    btn.setAttribute('aria-expanded',String(open));
  }
  show(false);
  btn.onclick=()=>show(!side.classList.contains('puzzle-open'));
  body.append(btn);
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape')show(false);
    if(e.defaultPrevented || e.isComposing || !(e.code==='Space'||e.key===' '||e.key==='Spacebar'))return;
    if(e.target.isContentEditable || e.target.closest?.('input,textarea,select,button,[role=button],summary'))return;
    e.preventDefault();
  });
  function fit(){
    const panel=battle && !battle.hidden?battle:main;
    if(!panel.offsetWidth || !innerHeight)return;
    const layout=panel.parentElement;
    const columns=getComputedStyle(layout).gridTemplateColumns;
    const width=panel===battle?body.clientWidth-16:parseFloat(columns)||layout.clientWidth;
    const room=Math.max(1,innerHeight-panel.getBoundingClientRect().top-8);
    const set=(el,key,v)=>{if(el.style.getPropertyValue(key)!==v)el.style.setProperty(key,v)};
    set(body,'--room',Math.floor(room)+'px');
    set(panel,'width',Math.floor(width)+'px');
    const natural=Math.max(panel.offsetHeight,panel.scrollHeight,1);
    const zoom=Math.min(1,room/natural,width/Math.max(1,panel.scrollWidth));
    set(panel,'zoom',String(Math.floor(zoom*1000)/1000));
  }
  let pending=0;
  const observer=new ResizeObserver(()=>{cancelAnimationFrame(pending);pending=requestAnimationFrame(fit)});
  for(const el of [main,main.parentElement,battle,document.querySelector('.mode-nav')])if(el)observer.observe(el);
  window.addEventListener('resize',fit);
  window.addEventListener('pageshow',fit);
  fit();
})();