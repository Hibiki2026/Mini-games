(function(){'use strict';
if(!document.getElementById('game-selection-guard')){
  const guardStyle=document.createElement('style');guardStyle.id='game-selection-guard';guardStyle.textContent="/* Keep touch/drag play free of the browser's blue text and tap overlays. Editable and explicitly copyable text stays selectable. */\nhtml,body,body *{-webkit-user-select:none!important;user-select:none!important;-webkit-touch-callout:none!important;-webkit-tap-highlight-color:transparent!important}\nbody :is(input:not([type]),input:is([type=\"text\"],[type=\"search\"],[type=\"email\"],[type=\"url\"],[type=\"tel\"],[type=\"password\"],[type=\"number\"]),textarea,[contenteditable=\"\"],[contenteditable=\"true\"],[contenteditable=\"plaintext-only\"],[contenteditable=\"\"] *,[contenteditable=\"true\"] *,[contenteditable=\"plaintext-only\"] *,pre,pre *,code,code *,[data-copyable],[data-copyable] *,.copyable,.copyable *,.code-area,.transfer-code){-webkit-user-select:text!important;user-select:text!important;-webkit-touch-callout:default!important}\n";(document.head||document.documentElement).append(guardStyle);
}
if(window.MiniQuality)return;
let humanReady=false,guard=()=>true,automated=false,session=false,roundEligible=false,lastFx=0,audio,canvas,ctx,raf=0,particles=[];
const training=()=>window.GameTutorial?.training===true;
const valid=()=>!training()&&!automated&&guard();
// Former achievement storage is intentionally not read or written. Keep the
// gameplay-effects, sound preference and held-input cleanup below.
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
function start(options={}){
 if(!humanReady){session=false;return;}
 if(session&&roundEligible&&!options.restart&&!options.ai&&!options.assisted&&!options.tutorial)return;
 if(!options.implicit)document.body?.classList.add('mq-playing');
 automated=!!options.ai;session=true;roundEligible=!automated&&!options.assisted&&!options.tutorial&&!training()&&guard();
}
window.MiniQuality=Object.freeze({
 start,guard(fn){guard=fn;},block(){if(automated)return;automated=true;roundEligible=false;},
 event(metric,value=1,options={}){if(!valid()||!humanReady)return;if(!session)start();if(options.tier)effect(options);},
 finish(score,won,options={}){if(!valid()||!humanReady)return;if(!session)start();if(won)effect({tier:options.tier||2});session=false;roundEligible=false;document.body?.classList.remove('mq-playing');},
 menu(){session=false;roundEligible=false;document.body?.classList.remove('mq-playing');},effect,
 get eligible(){return valid()&&roundEligible;}
});
function mount(){
 const css=document.createElement('style');
 css.textContent=`.mq-fx{position:fixed;inset:0;z-index:9998;pointer-events:none;width:100vw;height:100dvh}canvas,[data-game-surface]{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}canvas{touch-action:none}`;
 document.head.append(css);
 canvas=document.createElement('canvas');canvas.className='mq-fx';canvas.setAttribute('aria-hidden','true');
 ctx=canvas.getContext('2d');document.body.append(canvas);
}
addEventListener('pointerdown',e=>{if(e.isTrusted)humanReady=true},{capture:true,passive:true});addEventListener('keydown',e=>{if(e.isTrusted)humanReady=true},{capture:true});
addEventListener('pointerdown',unlock,{once:true,passive:true});addEventListener('keydown',unlock,{once:true});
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
addEventListener('blur',resetInput);document.addEventListener('visibilitychange',()=>{if(document.hidden){resetInput();particles=[];if(raf)cancelAnimationFrame(raf);raf=0;ctx?.clearRect(0,0,canvas.width,canvas.height);}});
if(document.readyState==='loading')addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
