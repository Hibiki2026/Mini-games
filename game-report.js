// Shared by the collection toolbar and the stand-alone games.
(() => {
  'use strict';
  if(location.hostname==='hibiki-mini-games-lite.onrender.com'&&!window.hlSiteGate&&!document.querySelector('script[src*="site-gate-v6.js"]')){const ownGate=document.createElement('script');ownGate.src='/site-gate-v6.js?v=1';(document.head||document.documentElement).append(ownGate)}
  if(!window.SiteMaintenance&&!document.querySelector('script[data-site="mini"]')){const gate=document.createElement('script');gate.src='https://linkbase-admin-message.onrender.com/maintenance.js?v=1';gate.dataset.site='mini';document.head.append(gate);}

  if(window.GameTutorial?.training)return;
  const {source, name, hub} = document.currentScript.dataset;
  const root = document.documentElement;
  function setReport(link, title) {
    // The public form reads source and target. Its first category is 不具合.
    const url = new URL('https://linkbase-admin-message.onrender.com/');
    url.searchParams.set('source', source);
    url.searchParams.set('target', title);
    link.textContent = 'バグ&意見箱';
    link.href = url.href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.title = title + 'のバグ&意見箱（新しいタブ）';
  }

  if (hub !== undefined) {
    const link = document.getElementById('game-report');
    const guide=document.getElementById('game-tutorial');
    if(guide)guide.onclick=()=>{
      const active=document.querySelector('#stage iframe:not([hidden]),#hub-stage iframe:not([hidden])');
      if(!active)return;
      const open=()=>active.contentWindow?.GameTutorial?.open();
      if(active.contentWindow?.GameTutorial)open();
      else active.addEventListener('load',open,{once:true});
    };
    window.setGameReport = title => setReport(link, title);
    return;
  }

  // Inside either collection the toolbar stays outside the play area, even
  // when the game is loading. Only stand-alone URLs need their own button.
  const embedded = window.frameElement?.closest('#stage, #hub-stage');
  const link = embedded ? parent.document.getElementById('game-report') : document.createElement('a');
  const defaultName = name || document.title;
  function update() {
    if (embedded && window.frameElement?.hidden) return;
    setReport(link, root.dataset.reportGame || defaultName);
  }
  if (embedded && !root.hasAttribute('data-report-game')) return;
  update();
  // Several board games share one HTML page and can switch without navigation.
  if (root.hasAttribute('data-report-game')) {
    new MutationObserver(update).observe(root, {attributes:true, attributeFilter:['data-report-game']});
  }
  if (embedded) return;

  link.id = 'game-report';
  link.textContent = 'バグ&意見箱';
  link.addEventListener('focus', () => { link.style.outline = '3px solid #66f2ce'; });
  link.addEventListener('blur', () => { link.style.outline = ''; });
  link.style.cssText = `
    all:initial; box-sizing:border-box; position:fixed; z-index:2147483646;
    top:max(8px,env(safe-area-inset-top)); right:max(8px,env(safe-area-inset-right));
    display:flex; align-items:center; justify-content:center; width:124px; height:48px; white-space:nowrap;
    color:#eef8ff; background:#102236ed; border:1px solid #92b3c9a6; border-radius:12px;
    box-shadow:0 2px 8px #0003; font:700 15px/1.2 system-ui,sans-serif;
    touch-action:manipulation; cursor:pointer; user-select:none; -webkit-user-select:none`;
  for (const type of ['pointerdown','touchstart','mousedown','click']) {
    link.addEventListener(type, event => event.stopPropagation());
  }
  const guide = window.GameTutorial && document.createElement('button');
  if(guide){
    guide.type='button';
    guide.id='game-tutorial';
    guide.textContent='チュートリアル';
    guide.style.cssText=link.style.cssText+';width:106px;height:44px;font-size:12px;background:#153b39f5;color:#adffda;border-color:#58cfb4';
    for (const type of ['pointerdown','touchstart','mousedown','click']) guide.addEventListener(type,e=>e.stopPropagation());
    guide.onclick=()=>window.GameTutorial.open();
  }
  // A native modal makes all controls outside it inert. Promote the same
  // link into the open dialog until it closes (e.g. first-play instructions).
  function mount() {
    const modal = document.querySelector('#tutorial-room[open]') || document.querySelector('dialog[open]');
    // Do not cover the two promotion options; they deliberately block input until chosen.
    if (modal?.id==='shogi-promotion') return;
    const host = modal || document.body;
    if (link.parentNode !== host) host.append(link);
    if (guide && guide.parentNode!==host) host.append(guide);
    if (guide) guide.style.display=modal?.id==='tutorial-room'?'none':'flex';
    position();
  }

  // Prefer a free corner. Re-evaluate when a menu opens or the iPad rotates,
  // never while rendering frames or dragging on the game surface.
  const controls = 'button,a[href],input,select,textarea,summary,[role=button],[onclick],label';
  const obstacles = controls + ',h1,h2,header,footer,nav,[role=status],.hud,#score,.score';
  function position() {
    if (link.parentNode?.id==='tutorial-room'){
      link.style.inset='max(6px,env(safe-area-inset-top)) max(8px,env(safe-area-inset-right)) auto auto';
      return;
    }
    place(link);
    if(guide)place(guide);
  }
  function place(button) {
    const width=button.offsetWidth||124, height=button.offsetHeight||48;
    const boxes = [];
    for (const el of document.querySelectorAll(obstacles)) {
      if (el === button || (button===link && el===guide) || !el.getClientRects().length) continue;
      const r = el.getBoundingClientRect();
      if (r.width && r.height && r.height < innerHeight * .8) boxes.push({r,weight:el.matches(controls)?100:1});
    }
    let best = Infinity, chosen = {side:'right',edge:'top',offset:8};
    for (const offset of [8,64,120,176,232,288].filter(n=>n<innerHeight/2)) {
      for (const side of ['right','left']) {
        for (const edge of ['top','bottom']) {
          const x = side === 'right' ? innerWidth - width - 8 : 8;
          const y = edge === 'top' ? offset : innerHeight - height - offset;
          let hits = 0;
          for (const {r,weight} of boxes) {
            if (r.right > x-5 && r.left < x+width+5 && r.bottom > y-5 && r.top < y+height+5) hits += weight;
          }
          if (hits < best) { best = hits; chosen = {side,edge,offset}; }
        }
      }
    }
    const {side,edge,offset} = chosen;
    button.style.inset = 'auto';
    button.style[side] = 'max(8px,env(safe-area-inset-' + side + '))';
    button.style[edge] = 'calc(' + offset + 'px + env(safe-area-inset-' + edge + '))';
  }
  mount();
  new MutationObserver(mount).observe(document.body, {subtree:true, attributes:true, attributeFilter:['open']});
  addEventListener('load', () => {
    mount();
    // Dynamically imported games finish constructing controls after load.
    setTimeout(position, 350);
    setTimeout(position, 1500);
  }, {once:true});
  addEventListener('resize', position);
  document.addEventListener('click', event => {
    if (event.target.closest('button,a,select,summary,[role=button],[onclick]')) requestAnimationFrame(position);
  });
})();
