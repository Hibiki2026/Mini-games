(function(){'use strict';
if(window.MiniQuality||!window.MiniQualityCore)return;
const script=document.currentScript,game=script.dataset.game,KEY='mini-quality.v1.'+game;
let humanReady=false;
let stored=null,error='',writeTimer=0;try{stored=localStorage.getItem(KEY);if(stored)MiniQualityCore.parse(stored);}catch{error='称号データを読めませんでした。既存のゲームセーブはそのままです。';try{localStorage.setItem(KEY+'.unreadable',stored||'')}catch{}stored=null;}
const core=MiniQualityCore.create(game,stored);let guard=()=>true,automated=false,session=false,lastFx=0,audio,canvas,ctx,raf=0,particles=[],pending=[];
const training=()=>window.GameTutorial?.training===true;
const valid=()=>!training()&&!automated&&guard();
function save(){clearTimeout(writeTimer);try{const old=localStorage.getItem(KEY);if(old){try{MiniQualityCore.parse(old);localStorage.setItem(KEY+'.backup',old)}catch{}}localStorage.setItem(KEY,JSON.stringify(core.snapshot()));}catch{error='この端末では称号を保存できません。';}}
function persist(){if(!writeTimer)writeTimer=setTimeout(()=>{writeTimer=0;save()},500);const got=core.drain();if(got.length){pending.push(...got);notify();}}
let toast,badge,dialog;
function notify(){if(!toast||!pending.length||toast.dataset.busy||document.hidden)return;const title=pending.shift();toast.dataset.busy='1';toast.textContent='🏅 '+title.name;toast.hidden=false;setTimeout(()=>{toast.hidden=true;delete toast.dataset.busy;notify()},1900);}
function unlock(){try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{});}catch{}}
function sound(tier){if(!audio||audio.state!=='running'||localStorageSafe('sound')==='off')return;const now=audio.currentTime;[523,659,...(tier>1?[784]:[]),...(tier>2?[1047]:[])].forEach((hz,i)=>{const o=audio.createOscillator(),g=audio.createGain(),t=now+i*.055;o.frequency.value=hz;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.025,t+.01);g.gain.exponentialRampToValueAtTime(.001,t+.20);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.21);});}
function localStorageSafe(k){try{return localStorage.getItem('mini-quality.'+k)}catch{return null}}
function effect(options={}){
 if(!valid()||document.hidden)return;const now=performance.now();if(now-lastFx<240)return;lastFx=now;
 const tier=Math.max(1,Math.min(3,options.tier||1));sound(tier);
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 // Bursts originate at the edge, keeping the ball and every input target clear.
 const x=options.x??innerWidth*.85,y=options.y??Math.min(innerHeight*.2,110),count=[0,6,14,26][tier];
 for(let i=0;i<count&&particles.length<64;i++){const a=i*2.4;particles.push({x,y,vx:Math.cos(a)*(30+i%5*12),vy:Math.sin(a)*(30+i%4*12)-30,t:now,color:['#ffe492','#8dffe1','#f8c4ff'][i%3]});}
 if(!raf)raf=requestAnimationFrame(draw);
}
function draw(now){raf=0;if(!ctx)return;const d=Math.min(devicePixelRatio||1,1.5);if(canvas.width!==Math.round(innerWidth*d)||canvas.height!==Math.round(innerHeight*d)){canvas.width=Math.round(innerWidth*d);canvas.height=Math.round(innerHeight*d);}ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,innerWidth,innerHeight);particles=particles.filter(p=>now-p.t<900);for(const p of particles){const t=(now-p.t)/1000;ctx.globalAlpha=1-t/.9;ctx.fillStyle=p.color;ctx.fillRect(p.x+p.vx*t,p.y+p.vy*t+70*t*t,3,3);}ctx.globalAlpha=1;if(particles.length&&!document.hidden)raf=requestAnimationFrame(draw);}
function start(options={}){if(!humanReady){session=false;return;}if(session&&core.eligible&&!options.restart&&!options.ai&&!options.assisted&&!options.tutorial)return;if(!options.implicit)document.body?.classList.add('mq-playing');automated=!!options.ai;session=true;core.start({...options,tutorial:training()||options.tutorial||!guard()});persist();}
window.MiniQuality=Object.freeze({
 start,guard(fn){guard=fn;},block(){if(automated)return;automated=true;core.block();pending=[];if(toast){toast.hidden=true;delete toast.dataset.busy;}persist();},event(metric,value=1,options={}){if(!valid()||!humanReady)return;if(!session)start();if(options.max)core.max(metric,Math.round(value));else core.add(metric,Math.round(value));persist();if(options.tier)effect(options);},
 finish(score,won,options={}){if(!valid()||!humanReady)return;if(!session)start();core.finish(score,won);persist();if(won)effect({tier:options.tier||2});session=false;document.body?.classList.remove('mq-playing');},menu(){session=false;core.stop();persist();document.body?.classList.remove('mq-playing');},effect,
 show:()=>show(),get eligible(){return valid()&&core.eligible;}
});
function show(){if(!dialog)return;render();dialog.showModal();}
function render(){const data=core.snapshot(),titles=core.titles(),list=dialog.querySelector('ol');list.replaceChildren();dialog.querySelector('[data-status]').textContent=error||'ゲームのセーブと分けて、この端末に自動保存します。AI・練習・引き継ぎプレイは対象外。';for(const t of titles){const earned=data.earned[t.id]!==undefined,li=document.createElement('li');const b=document.createElement('button');b.type='button';b.disabled=!earned;b.textContent=earned?(data.favorite===t.id?'★ ':'☆ ')+t.name:t.hidden?'🔒 隠し称号':t.name;const p=document.createElement('small');p.textContent=earned?'獲得済み':t.hidden?'遊びの中で発見しよう':Math.min(data.stats[t.metric]||0,t.target).toLocaleString()+' / '+t.target.toLocaleString();b.onclick=()=>{core.favorite(data.favorite===t.id?null:t.id);save();render();};li.append(b,p);list.append(li);}const favorite=titles.find(t=>t.id===data.favorite);badge.textContent=favorite?'🏅 '+favorite.name:'🏅 称号';}
function mount(){const css=document.createElement('style');css.textContent=`.mq-badge{position:fixed!important;left:8px!important;bottom:8px!important;z-index:10000!important;width:auto!important;max-width:42vw!important;min-height:32px!important;font:700 11px system-ui!important;padding:5px 8px!important;margin:0!important;border:1px solid #9bc9b8!important;border-radius:14px!important;background:#153d3ce8!important;color:#fff!important;touch-action:manipulation!important}.mq-toast{position:fixed;top:8px;right:8px;z-index:10001;max-width:65vw;padding:9px 12px;background:#132f3fe8;color:#ffe599;border:1px solid #f0cc77;border-radius:12px;font:700 12px system-ui;pointer-events:none}.mq-dialog{inset:0;margin:auto;max-width:min(560px,92vw);width:92vw;max-height:80dvh;background:#142538;color:#fff;border:1px solid #7a9eb5;border-radius:17px;z-index:10005;padding:16px;touch-action:pan-y;font:14px system-ui}.mq-dialog::backdrop{background:#030b16b8}.mq-dialog ol{padding:0;list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:7px}.mq-dialog li{background:#223b50;padding:8px;border-radius:9px}.mq-dialog button{position:static;transform:none;pointer-events:auto;width:auto;max-width:100%;padding:7px;min-height:36px;background:#25525a;color:#fff;border:1px solid #729a9d;border-radius:8px;font:inherit;touch-action:manipulation}.mq-dialog button:disabled{opacity:.65}.mq-dialog small{display:block;color:#cfdae7;margin-top:5px}.mq-dialog header{position:static;inset:auto;pointer-events:auto;background:none;border:0;padding:0;box-shadow:none;display:flex;justify-content:space-between;gap:8px;align-items:center}.mq-dialog h2{margin:0;font-size:20px}.mq-dialog p{font-size:12px}.mq-fx{position:fixed;inset:0;z-index:9998;pointer-events:none;width:100vw;height:100dvh}canvas,[data-game-surface]{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}canvas{touch-action:none}.mq-dialog[open]~.mq-badge,.mq-playing .mq-badge{visibility:hidden}.mq-playing dialog[open] .mq-badge{visibility:visible}`;document.head.append(css);
 badge=document.createElement('button');badge.type='button';badge.className='mq-badge';badge.textContent='🏅 称号';badge.onclick=show;badge.setAttribute('aria-haspopup','dialog');
 toast=document.createElement('aside');toast.className='mq-toast';toast.hidden=true;toast.setAttribute('role','status');
 dialog=document.createElement('dialog');dialog.className='mq-dialog';dialog.innerHTML='<header><h2>称号コレクション</h2><button type="button" data-close>閉じる</button></header><p data-status></p><label><input type="checkbox" data-sound> 成功音</label><ol></ol>';dialog.querySelector('[data-close]').onclick=()=>dialog.close();const audioSetting=dialog.querySelector('[data-sound]');audioSetting.checked=localStorageSafe('sound')!=='off';audioSetting.onchange=()=>{try{localStorage.setItem('mini-quality.sound',audioSetting.checked?'on':'off')}catch{}};
 for(const event of ['keydown','keyup','pointerdown','pointerup','click'])dialog.addEventListener(event,e=>e.stopPropagation());
 canvas=document.createElement('canvas');canvas.className='mq-fx';canvas.setAttribute('aria-hidden','true');ctx=canvas.getContext('2d');document.body.append(canvas,toast,dialog,badge);render();
 const placeBadge=()=>{const native=[...document.querySelectorAll('dialog[open]')].filter(d=>d!==dialog).at(-1),parent=native||document.body;if(badge.parentNode!==parent)parent.append(badge);};
 new MutationObserver(placeBadge).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open']});placeBadge();
}
function human(e){if(!e.isTrusted||e.target.closest?.('.mq-dialog,.mq-badge,input,select,textarea,dialog'))return;if(!valid()||!humanReady)return;if(!session)return;if(e.type==='pointerdown'||!e.repeat){core.add('moves',1);persist();}}
addEventListener('pointerdown',e=>{if(e.isTrusted)humanReady=true},{capture:true,passive:true});addEventListener('keydown',e=>{if(e.isTrusted)humanReady=true},{capture:true});
addEventListener('pointerdown',unlock,{once:true,passive:true});addEventListener('keydown',unlock,{once:true});addEventListener('pointerdown',human,{passive:true});addEventListener('keydown',human);
addEventListener('keydown',e=>{if(e.altKey&&e.code==='KeyT'){e.preventDefault();show();}});
const pressedKeys=new Map(),pressedPointers=new Map();
addEventListener('keydown',e=>{if(e.isTrusted)pressedKeys.set(e.code||e.key,{target:e.target,key:e.key,code:e.code,keyCode:e.keyCode});},{capture:true});
addEventListener('keyup',e=>pressedKeys.delete(e.code||e.key),{capture:true});
addEventListener('pointerdown',e=>{if(e.isTrusted)pressedPointers.set(e.pointerId,{target:e.target,pointerId:e.pointerId,pointerType:e.pointerType,clientX:e.clientX,clientY:e.clientY,isPrimary:e.isPrimary});},{capture:true,passive:true});
for(const name of ['pointerup','pointercancel','lostpointercapture'])addEventListener(name,e=>pressedPointers.delete(e.pointerId),{capture:true,passive:true});
function resetInput(){
 const keys=[...pressedKeys.values()],pointers=[...pressedPointers.values()];pressedKeys.clear();pressedPointers.clear();
 for(const p of pointers){const target=p.target?.isConnected?p.target:window;target.dispatchEvent(new PointerEvent('pointercancel',{...p,bubbles:true}));try{if(target.hasPointerCapture?.(p.pointerId))target.releasePointerCapture(p.pointerId);}catch{}}
 for(const k of keys){const target=k.target?.isConnected?k.target:window;target.dispatchEvent(new KeyboardEvent('keyup',{key:k.key,code:k.code,keyCode:k.keyCode,which:k.keyCode,bubbles:true}));}
 dispatchEvent(new CustomEvent('mini-input-reset'));
}
addEventListener('blur',resetInput);document.addEventListener('visibilitychange',()=>{if(document.hidden){resetInput();particles=[];if(raf)cancelAnimationFrame(raf);raf=0;ctx?.clearRect(0,0,canvas.width,canvas.height);save();}else notify();});addEventListener('pagehide',save);
if(document.readyState==='loading')addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
