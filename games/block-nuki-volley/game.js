import {STEP, clamp, newRally, step, jump, swing, jumpCue, hitter, plays} from './court.js?v=fire1';
import {makeArena} from './arena.js?v=fire1';

const $=id=>document.getElementById(id);
const canvas=$('court');
let arena;
try {arena=makeArena(canvas);} catch(e) {$('menu').hidden=true;$('error').hidden=false;throw e;}
let screen='menu', mode='match', rally, results=[], drill=0, round=0, bag=[], guided=0, carry=0;
let pointer=null, shownResult=false, soundOn=true, audio=null;
const soundPath='<path d="M3 9h4l5-4v14l-5-4H3z"/>';
function soundIcon(){
  $('sound').innerHTML='<svg viewBox="0 0 24 24">'+soundPath+(soundOn?'<path d="M16 8q4 4 0 8m3-11q7 7 0 14"/>':'<path d="m16 9 6 6m0-6-6 6"/>')+'</svg>';
  $('sound').setAttribute('aria-pressed',String(soundOn));
  $('sound').setAttribute('aria-label',soundOn?'音を消す':'音を出す');
}
function unlock() {
  if(!soundOn)return;
  try {audio ||= new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{});} catch{}
}
function sound(event){
  if(!audio||!soundOn||audio.state!=='running')return;
  const now=audio.currentTime, tip=!rally.counter&&rally.shot==='フェイント';
  const hardHit=event==='fire'||(event==='hit'&&!tip);
  const frequencies={hit:tip?[490,250,.085]:[182,57,.115],block:[240,91,.10],dig:[290,138,.09],set:[405,233,.075],fire:[235,47,.20],net:[100,65,.08],floor:tip?[210,105,.065]:[137,49,.13]};
  const f=frequencies[event];if(!f)return;
  const osc=audio.createOscillator(), amp=audio.createGain();
  osc.type=hardHit?'triangle':'sine';
  osc.frequency.setValueAtTime(f[0],now);osc.frequency.exponentialRampToValueAtTime(f[1],now+f[2]);
  amp.gain.setValueAtTime(event==='fire'?.27:event==='hit'?.22:.155,now);amp.gain.exponentialRampToValueAtTime(.001,now+f[2]);
  osc.connect(amp).connect(audio.destination);osc.start(now);osc.stop(now+f[2]);
  if(hardHit){
    const n=Math.ceil(audio.sampleRate*.036),buffer=audio.createBuffer(1,n,audio.sampleRate);
    const data=buffer.getChannelData(0);for(let i=0;i<n;i++)data[i]=(Math.random()*2-1)*(1-i/n)**2;
    const snap=audio.createBufferSource(),level=audio.createGain();snap.buffer=buffer;level.gain.value=.20;
    snap.connect(level).connect(audio.destination);snap.start(now);
  }
}
function clearPointer(){
  if(pointer && canvas.hasPointerCapture(pointer.id))canvas.releasePointerCapture(pointer.id);
  pointer=null;
}
function marks(el,count){
  const fragment=document.createDocumentFragment();
  for(let i=0;i<count;i++){
    const mark=document.createElement('span'), result=results[i];
    mark.className='mark'+(result?(result.won?' win':' loss'):'');
    if(result)mark.title=(i+1)+'本目 '+(result.won?'得点':'失点')+'・'+result.reason;
    fragment.append(mark);
  }
  el.replaceChildren(fragment);el.setAttribute('aria-label',results.map((r,i)=>(i+1)+'本目 '+(r.won?'得点':'失点')+' '+r.reason).join('、'));
}
function hud(){
  $('modeName').textContent=mode==='match'?'10本勝負':'練習';
  $('ballNo').textContent=String(round).padStart(2,'0');
  $('total').textContent=mode==='match'?'/ 10 本目':'本目';
  $('points').textContent=results.filter(r=>r.won).length;
  $('marks').hidden=mode==='practice';if(mode==='match')marks($('marks'),10);
  $('practiceBar').hidden=mode!=='practice';$('pattern').textContent=plays[drill].name+'　↻';
}
function next(){
  clearPointer();carry=0;round++;
  if(mode==='match'&&!bag.length){
    bag=round===1?[0,1,3,2]:[0,1,2,3];
    for(let i=bag.length-1;i>(round===1?1:0);i--){
      const j=(round===1?1:0)+Math.floor(Math.random()*(i+1-(round===1?1:0)));[bag[i],bag[j]]=[bag[j],bag[i]];
    }
  }
  const preset=mode==='match'?bag.shift():drill;
  const varied=mode==='match'&&round>1;
  rally=newRally(preset,varied?-1.63+(Math.random()-.5)*1.0:-1.63,varied?(Math.random()-.5)*.18:0);
  shownResult=false;$('feedback').hidden=true;hud();cue();
}
function start(which){
  unlock();mode=which;round=0;results=[];bag=[];drill=0;screen='play';$('menu').hidden=true;
  $('dialog').hidden=true;$('hud').hidden=false;$('pause').hidden=false;next();
}
function menu(){
  screen='menu';clearPointer();$('menu').hidden=false;$('dialog').hidden=true;$('hud').hidden=true;$('pause').hidden=true;
  rally=newRally(0);
  while(rally.t<rally.ideal-.025){if(rally.jumpAt===null&&rally.t>=jumpCue(rally))jump(rally);step(rally);}
  arena.draw(rally,false,true);
}
function dialog(done){
  clearPointer();screen=done?'done':'pause';$('pause').hidden=true;$('dialog').hidden=false;
  $('cue').hidden=true;$('practiceBar').hidden=true;$('feedback').hidden=true;
  $('dialogTitle').textContent=done?'10本勝負の結果':'一時停止';
  $('summary').hidden=!done;$('resume').textContent=done?'もう一度挑戦':'再開';
  if(done){
    $('summary').innerHTML='<strong>'+results.filter(r=>r.won).length+'</strong> / 10 得点<div class="marks"></div>';
    marks($('summary').lastElementChild,10);
  }
}
function cue(){
  const el=$('cue');
  if(screen==='play' && rally.counter && !rally.result){
    const text=rally.phase==='counter-pass'?'相手のレシーブ':rally.phase==='counter-set'?'相手のトス':'炎のスマッシュ';
    if(el.textContent!==text)el.textContent=text;
    el.hidden=false;el.classList.toggle('lit',rally.phase==='counter-spike');return;
  }
  if(screen!=='play'||guided>=3||rally.phase!=='toss'||rally.result){el.hidden=true;return;}
  el.hidden=false;
  const timing=rally.t-jumpCue(rally),hand=hitter(rally).hand,b=rally.ball;
  const canHit=rally.jumpAt!==null&&Math.hypot(hand.x-b.x,hand.y-b.y,hand.z-b.z)<.47;
  const lit=rally.jumpAt===null?Math.abs(timing)<.17:canHit;
  const label=rally.jumpAt===null?(timing<-.17?'トスを待つ':timing<.22?'今タップ！':'タップでジャンプ'):(canHit?'今、狙って払う！':'空いたコースを狙う');
  if(el.textContent!==label)el.textContent=label;el.classList.toggle('lit',lit);
}
function record(){
  shownResult=true;const {won,reason}=rally.result;
  results.push({won,reason});guided++;hud();
  $('feedback').hidden=false;$('cue').hidden=true;$('feedback').classList.toggle('win',won);
  $('verdict').textContent=won?'得点 ＋1':'失点';$('reason').textContent=reason;
}
function tick(){
  step(rally);
  if(rally.event){sound(rally.event);rally.event=null;}
  if(rally.result&&!shownResult)record();
  if(rally.result && rally.t-rally.result.at>1.0 && (rally.jumpAt===null||rally.t-rally.jumpAt>.94)){
    if(mode==='match'&&round===10)dialog(true);else next();
  }
}
let prev=0;
function animate(ms) {
  const dt=prev?Math.min(.10,(ms-prev)/1000):0;prev=ms;
  if(screen==='play'&&!$('rulesDialog').open){
    carry+=dt;
    while(carry>=STEP && screen==='play'){carry-=STEP;tick();}
    cue();arena.draw(rally,guided<3);
  }
  requestAnimationFrame(animate);
}
function sample(e) {
  if(!pointer||e.pointerId!==pointer.id)return;
  const now=performance.now(),dx=e.clientX-pointer.lastX,dy=e.clientY-pointer.lastY;
  if(Math.hypot(dx,dy)<1.1)return;
  // Only moving time counts. A finger may hold through takeoff before flicking.
  const elapsed=now-pointer.lastAt;
  if(pointer.firstMove===null)pointer.firstMove=now-Math.min(elapsed,32);
  pointer.lastX=e.clientX;pointer.lastY=e.clientY;pointer.lastAt=now;
}
canvas.addEventListener('pointerdown',e=>{
  if(screen!=='play'||pointer||rally.result||rally.phase!=='toss'||!e.isPrimary||e.button!==0)return;
  e.preventDefault();unlock();jump(rally);canvas.setPointerCapture(e.pointerId);
  pointer={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,lastAt:performance.now(),firstMove:null};
});
canvas.addEventListener('pointermove',sample);
canvas.addEventListener('pointerup',e=>{
  if(!pointer||pointer.id!==e.pointerId)return;
  e.preventDefault();sample(e);
  const p=pointer;clearPointer();
  const dx=e.clientX-p.x,dy=e.clientY-p.y,pixels=Math.hypot(dx,dy);
  const unit=clamp(Math.min(canvas.clientWidth,canvas.clientHeight)/630,.67,1.34);
  const length=pixels/unit;
  if(length<10||p.firstMove===null)return;
  const duration=Math.max(24,performance.now()-p.firstMove);
  const across=dx/Math.max(Math.abs(dy),pixels*.55,1);
  swing(rally,across,length*1000/duration,length);
  if(rally.event){sound(rally.event);rally.event=null;}
});
canvas.addEventListener('pointercancel',clearPointer);
canvas.addEventListener('lostpointercapture',e=>{if(pointer?.id===e.pointerId)pointer=null;});
for(const type of ['contextmenu','selectstart','dragstart','gesturestart'])document.addEventListener(type,e=>e.preventDefault(),{passive:false});
$('match').onclick=()=>start('match');$('practice').onclick=()=>start('practice');
$('pattern').onclick=()=>{
  if(screen!=='play'||mode!=='practice')return;
  drill=(drill+1)%plays.length;round=results.length;next();
};
$('pause').onclick=()=>dialog(false);$('home').onclick=menu;
$('resume').onclick=()=>{
  unlock();if(screen==='done'){start('match');return;}
  screen='play';prev=0;$('dialog').hidden=true;$('pause').hidden=false;hud();cue();
  $('feedback').hidden=!shownResult;
};
$('sound').onclick=()=>{soundOn=!soundOn;if(soundOn)unlock();soundIcon();};
$('rulesOpen').addEventListener('click',clearPointer);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&screen==='play'&&!$('rulesDialog').open)dialog(false);prev=0;});
new ResizeObserver(()=>{if(rally)arena.draw(rally,screen==='play'&&guided<3,screen==='menu');}).observe(canvas);
soundIcon();menu();
$('matchLabel').textContent='10本勝負';
$('match').disabled=false;$('practice').disabled=false;
requestAnimationFrame(animate);
