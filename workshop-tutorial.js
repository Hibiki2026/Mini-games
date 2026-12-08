/* Workshop first-job guide. This UI never writes a game save. */
(function () {
  'use strict';
  const marker = 'data-workshop-tutorial-target';
  const root = document.documentElement;
  const noop = {signal(){return false;},isStep(){return false;},restart(){}};
  let idInUse = null;
  const style = document.createElement('style');
  style.textContent = `
    .ws-lesson{position:fixed;z-index:999;left:50%;transform:translateX(-50%);bottom:max(14px,env(safe-area-inset-bottom));max-width:min(470px,calc(100% - 22px));width:max-content;color:#f2fff8;font:700 14px/1.38 system-ui,sans-serif;text-align:left;pointer-events:none;isolation:isolate}
    .ws-lesson[data-place="top"]{bottom:auto;top:max(10px,env(safe-area-inset-top))}
    .ws-lesson.ws-lesson-inline{position:relative;inset:auto;transform:none;max-width:100%;width:100%;z-index:auto}
    .ws-lesson [hidden]{display:none!important}
    .ws-lesson-card{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:8px;padding:7px 9px 7px 12px;background:#102b26f2;border:1px solid #74e9aa;border-left-width:4px;border-radius:12px;box-shadow:0 4px 18px #0617128f}
    .ws-lesson-copy{min-width:0;white-space:normal;overflow-wrap:anywhere}
    .ws-lesson-kicker{display:block;color:#a4ffcb;font-size:10px;font-weight:800;letter-spacing:.05em}
    .ws-lesson-line{display:block;color:#fff}
    .ws-lesson-button{pointer-events:auto;cursor:pointer;display:inline-block;margin:0;background:#1d4538;border:1px solid #a4ffcb91;border-radius:8px;color:#eafff1;min-height:32px;padding:3px 8px;font:750 12px system-ui,sans-serif;white-space:nowrap;touch-action:manipulation}
    .ws-lesson-replay{float:right;opacity:.92}
    [${marker}]{outline:2px solid #baff80!important;outline-offset:2px!important;box-shadow:0 0 0 5px #89ff4860!important}
    @media (prefers-reduced-motion:no-preference){[${marker}]{animation:ws-lesson-glow 1.15s ease-in-out infinite alternate}@keyframes ws-lesson-glow{to{outline-color:#f9ffd6;box-shadow:0 0 0 5px #89ff4820}}}
    @media(max-width:500px){.ws-lesson{font-size:13px}.ws-lesson-card{gap:5px;padding:5px 6px 5px 9px}.ws-lesson-button{min-height:34px}}
  `;
  document.head.append(style);
  function make(tag, className, label='') {
    const node = document.createElement(tag);
    node.className = className;
    if (label) node.textContent = label;
    return node;
  }
  function read(key) {try{return localStorage.getItem(key)}catch{return null}}
  function write(key, value) {try{localStorage.setItem(key, value)}catch{}}
  function visibleTarget(selector) {
    if (!selector) return null;
    try {
      for (const el of document.querySelectorAll(selector)) {
        const cs = getComputedStyle(el);
        if (el.getClientRects().length && cs.visibility === 'visible' && cs.display !== 'none' && !el.closest('[hidden],[inert]')) return el;
      }
    } catch {}
    return null;
  }
  function register(options) {
    const id=options?.id, steps=options?.steps;
    if(idInUse || typeof id!=='string' || !Array.isArray(steps) || !steps.length || steps.some(s=>!s?.event||!s?.text)) return noop;
    idInUse=id;
    const key='workshop.tutorial.v1.'+id;
    const area=make('aside','ws-lesson');
    area.setAttribute('aria-label',options.title ? options.title+'のチュートリアル' : 'チュートリアル');
    area.dataset.place=options.placement==='top'?'top':'bottom';
    const card=make('div','ws-lesson-card');
    const copy=make('div','ws-lesson-copy');
    const kicker=make('small','ws-lesson-kicker');
    const line=make('strong','ws-lesson-line');
    copy.setAttribute('role','status');
    copy.setAttribute('aria-live','polite');
    copy.setAttribute('aria-atomic','true');
    copy.append(kicker,line);
    const close=make('button','ws-lesson-button','スキップ');
    close.type='button';
    const replay=make('button','ws-lesson-button ws-lesson-replay','▶ やり方');
    replay.type='button';
    replay.setAttribute('aria-label','チュートリアルをもう一度見る');
    card.append(copy,close);
    area.append(card,replay);
    let position=-1, marked=null, timer=0, completedVisible=false, query=0;
    function mount() {
      let parent=null;
      try {if(options.mount)parent=document.querySelector(options.mount)}catch{}
      if(parent)area.classList.add('ws-lesson-inline');
      (parent||document.body).append(area);
    }
    if(document.body)mount();else document.addEventListener('DOMContentLoaded',mount,{once:true});
    function mark(next) {
      if(next===marked)return;
      marked?.removeAttribute(marker);
      marked=next;
      marked?.setAttribute(marker,'');
    }
    function tickTarget() {
      mark(position<0?null:visibleTarget(steps[position].target));
    }
    function paint() {
      const active=position>=0;
      if(active) {
        root.setAttribute('data-workshop-tutorial-active','');
        root.dataset.workshopTutorialStep=steps[position].event;
        kicker.textContent='はじめの作業  '+(position+1)+' / '+steps.length;
        line.textContent=steps[position].text;
        close.textContent='スキップ';
      } else {
        root.removeAttribute('data-workshop-tutorial-active');
        delete root.dataset.workshopTutorialStep;
      }
      card.hidden=!active&&!completedVisible;
      replay.hidden=active||completedVisible;
      tickTarget();
      if(active&&!query)query=setInterval(tickTarget,250);
      if(!active&&query){clearInterval(query);query=0;}
    }
    function stop(why, feedback) {
      clearTimeout(timer);
      write(key,why);
      position=-1;
      completedVisible=why==='done';
      if(completedVisible){
        kicker.textContent='最初の作業クリア！';
        line.textContent=feedback||options.doneText||'ここからは自由に遊ぼう。';
        close.textContent='閉じる';
        timer=setTimeout(()=>{completedVisible=false;paint();},3600);
      }
      paint();
    }
    function start() {
      clearTimeout(timer);
      completedVisible=false;
      let event;
      try {event=options.startEvent?.();}catch{}
      position=Math.max(0,steps.findIndex(s=>s.event===event));
      paint();
    }
    close.addEventListener('click',()=>completedVisible?(clearTimeout(timer),completedVisible=false,paint()):stop('skip'));
    replay.addEventListener('click',start);
    if(read(key))paint();else start();
    return {
      signal(name) {
        if(position<0||steps[position].event!==name)return false;
        if(position===steps.length-1)stop('done',steps[position].feedback);
        else {position++;paint();}
        return true;
      },
      isStep(name) {return position>=0&&steps[position].event===name;},
      restart({resetProgress=false}={}) {
        if(resetProgress)try{localStorage.removeItem(key);}catch{}
        start();
      }
    };
  }
  window.WorkshopTutorial=Object.freeze({register});
})();
