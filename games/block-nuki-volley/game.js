import {STEP, clamp, newRally, step, jump, swing, jumpCue, hitter, plays, airborne} from './court.js?v=retap1';
import {makeArena} from './arena.js?v=retap1';

const $=id=>document.getElementById(id);
const canvas=$('court');
let arena;
try {arena=makeArena(canvas);} catch(e) {$('menu').hidden=true;$('error').hidden=false;throw e;}
let screen='menu', mode='match', rally, results=[], drill=0, round=0, bag=[], guided=0, carry=0;
const form=GameForm.create();let matchTime=0;
let pointer=null, shownResult=false, soundOn=true, audio=null;
// A new rally must start with a fresh press, not a continuation of result-screen tapping.
const RESTART_QUIET_MS=320;
const heldCourtPointers=new Set();
let restartGuard=false,lastCourtInput=-Infinity;
function guardReady(now=performance.now()){
  return !heldCourtPointers.size && now-lastCourtInput>=RESTART_QUIET_MS;
}
function releaseCourtInput(e){
  if(heldCourtPointers.delete(e.pointerId))lastCourtInput=performance.now();
}
for(const type of ['pointerup','pointercancel'])document.addEventListener(type,releaseCourtInput,true);
window.addEventListener('blur',()=>{heldCourtPointers.clear();lastCourtInput=performance.now();clearPointer();});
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
  const now=audio.currentTime, tip=rally.shot==='フェイント';
  const frequencies={hit:tip?[490,250,.085]:[182,57,.115],block:[240,91,.10],dig:[290,138,.09],net:[100,65,.08],floor:tip?[210,105,.065]:[137,49,.13]};
  const f=frequencies[event];if(!f)return;
  const osc=audio.createOscillator(), amp=audio.createGain();
  osc.type=event==='hit'&&!tip?'triangle':'sine';
  osc.frequency.setValueAtTime(f[0],now);osc.frequency.exponentialRampToValueAtTime(f[1],now+f[2]);
  amp.gain.setValueAtTime(event==='hit'?.22:.155,now);amp.gain.exponentialRampToValueAtTime(.001,now+f[2]);
  osc.connect(amp).connect(audio.destination);osc.start(now);osc.stop(now+f[2]);
  if(event==='hit'&&!tip){
    const n=Math.ceil(audio.sampleRate*.036),buffer=audio.createBuffer(1,n,audio.sampleRate);
    const data=buffer.getChannelData(0);for(let i=0;i<n;i++)data[i]=(Math.random()*2-1)*(1-i/n)**2;
    const snap=audio.createBufferSource(),level=audio.createGain();snap.buffer=buffer;level.gain.value=.20;
    snap.connect(level).connect(audio.destination);snap.start(now);
  }
}
function hidePoint(){ $('pointFlash').hidden=true; }
function pointSound(won){
  if(!audio||!soundOn||audio.state!=='running')return;
  const notes=won?[523,659,784]:[330,220];
  notes.forEach((freq,i)=>{const t=audio.currentTime+i*.085,o=audio.createOscillator(),a=audio.createGain();o.type='sine';o.frequency.value=freq;a.gain.setValueAtTime(.001,t);a.gain.exponentialRampToValueAtTime(.12,t+.012);a.gain.exponentialRampToValueAtTime(.001,t+.15);o.connect(a).connect(audio.destination);o.start(t);o.stop(t+.16);});
}
function showPoint(result,training=false,playSound=true){
  const el=$('pointFlash'),won=result.won;
  el.className=(won?'win':'loss')+(training?' tutorial':'');
  el.querySelector('.point-main').textContent=won?'得点 ＋1':'失点 ×';
  el.querySelector('.point-reason').textContent=result.reason;
  const wins=results.filter(r=>r.won).length;
  el.querySelector('.point-score').textContent='あなた '+wins+' － '+(results.length-wins)+' 相手';
  el.hidden=false;if(playSound)pointSound(won);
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
  if(mode==='tutorial'){$('hud').hidden=true;return;}
  $('modeName').textContent=(mode==='match'?'10本勝負':'練習')+(mode==='match'?(form.hot(0,matchTime)?' · 🔥あなた':form.hot(1,matchTime)?' · 🔥相手':''):'');
  $('ballNo').textContent=String(round).padStart(2,'0');
  $('total').textContent=mode==='match'?'/ 10 本目':'本目';
  $('points').textContent=results.filter(r=>r.won).length;
  $('marks').hidden=mode==='practice';if(mode==='match')marks($('marks'),10);
  $('practiceBar').hidden=mode!=='practice';$('pattern').textContent=(drill<0?'ランダム':plays[drill].name)+'　↻';
}
function next(){
  restartGuard=round>0&&!!rally?.result;
  if(restartGuard)lastCourtInput=performance.now();
  hidePoint();clearPointer();carry=0;round++;
  if(mode==='match'&&!bag.length){
    bag=round===1?[0,1,3,2]:[0,1,2,3];
    for(let i=bag.length-1;i>(round===1?1:0);i--){
      const j=(round===1?1:0)+Math.floor(Math.random()*(i+1-(round===1?1:0)));[bag[i],bag[j]]=[bag[j],bag[i]];
    }
  }
  const preset=mode==='match'?bag.shift():drill>=0?drill:Math.floor(Math.random()*plays.length);
  const varied=mode==='match'&&round>1;
  rally=newRally(preset,varied?-1.63+(Math.random()-.5)*1.0:-1.63,varied?(Math.random()-.5)*.18:0);
  rally.hot=mode==='match'?[form.hot(0,matchTime),form.hot(1,matchTime)]:[false,false];
  shownResult=false;$('feedback').hidden=true;hud();cue();
}
function start(which){
  hidePoint();$('training').hidden=true;
  unlock();window.MiniQuality?.start({restart:true,tutorial:which!=='match'});form.reset();matchTime=0;mode=which;round=0;results=[];bag=[];drill=which==='practice'?-1:0;screen='play';$('menu').hidden=true;
  $('dialog').hidden=true;$('hud').hidden=false;$('pause').hidden=false;next();
}
function menu(){
  restartGuard=false;
  hidePoint();$('training').hidden=true;
  screen='menu';clearPointer();$('menu').hidden=false;$('dialog').hidden=true;$('hud').hidden=true;$('pause').hidden=true;
  rally=newRally(0);
  while(rally.t<rally.ideal-.025){if(rally.jumpAt===null&&rally.t>=jumpCue(rally))jump(rally);step(rally);}
  arena.draw(rally,false,true);
}
function dialog(done){
  hidePoint();clearPointer();screen=done?'done':'pause';$('pause').hidden=true;$('dialog').hidden=false;
  $('cue').hidden=true;$('practiceBar').hidden=true;$('feedback').hidden=true;
  $('dialogTitle').textContent=done?'10本勝負の結果':'一時停止';
  $('summary').hidden=!done;$('resume').textContent=done?'もう一度挑戦':'再開';
  if(done){
    $('summary').innerHTML='<strong>'+results.filter(r=>r.won).length+'</strong> / 10 得点<div class="marks"></div>';
    marks($('summary').lastElementChild,10);
  }
}
function cue(){
  if(mode==='tutorial'){$('cue').hidden=true;return;}
  const el=$('cue');
  if(screen==='play'&&restartGuard){el.hidden=false;el.textContent='指を離して次のトス';el.classList.remove('lit');return;}
  if(screen!=='play'||guided>=3||rally.phase!=='toss'||rally.result){el.hidden=true;return;}
  el.hidden=false;
  const timing=rally.t-jumpCue(rally),hand=hitter(rally).hand,b=rally.ball;
  const inAir=airborne(rally);
  const canHit=inAir&&Math.hypot(hand.x-b.x,hand.y-b.y,hand.z-b.z)<.47;
  const lit=!inAir?Math.abs(timing)<.17:canHit;
  const label=!inAir?(timing<-.17?'トスを待つ':timing<.22?'今タップ！':'タップでジャンプ'):(canHit?'今、狙って払う！':'空いたコースを狙う');
  if(el.textContent!==label)el.textContent=label;el.classList.toggle('lit',lit);
}
function record(){
  shownResult=true;const {won,reason}=rally.result;
  if(mode==='match')form.point(won?0:1,matchTime);
  if(won&&mode==='match')window.MiniQuality?.event(reason==='ブロックアウト'?'edge':'smash',1,{tier:reason==='ブロックアウト'?3:2});
  results.push({won,reason});guided++;hud();
  $('feedback').hidden=false;$('cue').hidden=true;$('feedback').classList.toggle('win',won);
  $('verdict').textContent=won?'得点 ＋1':'失点';$('reason').textContent=reason;showPoint(rally.result);
}
function tick(){
  if(mode==='tutorial'){trainingTick();return;}
  matchTime+=STEP;
  rally.hot=mode==='match'?[form.hot(0,matchTime),form.hot(1,matchTime)]:[false,false];
  step(rally);
  if(rally.event==='hit'&&rally.last==='hitter'&&rally.shot==='スマッシュ'&&mode==='match')form.skill(0,matchTime);
  if(rally.event){sound(rally.event);rally.event=null;}
  if(rally.result&&!shownResult)record();
  if(rally.result && rally.t-rally.result.at>1.65 && (rally.jumpAt===null||rally.t-rally.jumpAt>.94)){
    if(mode==='match'&&round===10)dialog(true);else next();
  }
}
let prev=0;
function animate(ms) {
  const dt=prev?Math.min(.10,(ms-prev)/1000):0;prev=ms;
  if(screen==='play'&&!$('rulesDialog').open){
    if(restartGuard){
      // Keep the next toss at its start until the finger is up and tapping has stopped.
      if(guardReady())restartGuard=false;
      carry=0;cue();arena.draw(rally,guided<3);requestAnimationFrame(animate);return;
    }
    carry+=dt*(mode==='tutorial'&&trainingPhase==='approach'?.65:mode==='tutorial'&&trainingPhase==='jumping'?.55:mode==='tutorial'&&trainingPhase==='flight'&&rally.teachEdge&&!rally.result?.42:1);
    while(carry>=STEP && screen==='play' && !restartGuard){carry-=STEP;tick();}
    cue();arena.draw(rally,mode==='tutorial'||guided<3);
  }
  requestAnimationFrame(animate);
}
function sample(e) {
  if(!pointer||e.pointerId!==pointer.id)return;
  const now=performance.now(),dx=e.clientX-pointer.lastX,dy=e.clientY-pointer.lastY;
  if(Math.hypot(dx,dy)<.65)return;
  // Only moving time counts. A finger may hold through takeoff before flicking.
  const elapsed=now-pointer.lastAt;
  if(pointer.firstMove===null)pointer.firstMove=now-Math.min(elapsed,pointer.separate?180:65);
  pointer.lastX=e.clientX;pointer.lastY=e.clientY;pointer.lastAt=now;
}
canvas.addEventListener('pointerdown',e=>{
  if(e.button===0){heldCourtPointers.add(e.pointerId);lastCourtInput=performance.now();}
  if(restartGuard){e.preventDefault();return;}
  if(screen!=='play'||pointer||rally.result||rally.phase!=='toss'||!e.isPrimary||e.button!==0)return;
  e.preventDefault();unlock();
  if(mode==='tutorial'&&!trainingDown())return;
  const separate=airborne(rally);
  jump(rally);canvas.setPointerCapture(e.pointerId);
  pointer={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,lastAt:performance.now(),firstMove:null,separate};
});
canvas.addEventListener('pointermove',sample);
canvas.addEventListener('pointerup',e=>{
  if(!pointer||pointer.id!==e.pointerId)return;
  e.preventDefault();sample(e);
  const p=pointer;clearPointer();
  const dx=e.clientX-p.x,dy=e.clientY-p.y,pixels=Math.hypot(dx,dy);
  const unit=clamp(Math.min(canvas.clientWidth,canvas.clientHeight)/630,.67,1.34);
  const length=pixels/unit;
  if(length<5||p.firstMove===null){
    if(mode==='tutorial'&&trainingPhase==='waitSwing')trainingUI('指を少し動かそう！',lessons[lesson].hint,lessons[lesson].kind==='soft'?'slow':lessons[lesson].kind==='aim'||lessons[lesson].kind==='edge'?'left':'swipe',1);
    return;
  }
  const duration=Math.max(24,performance.now()-p.firstMove);
  const across=dx/Math.max(Math.abs(dy),pixels*.55,1);
  if(mode==='tutorial'){if(lessons[lesson].kind==='real')trainingSwing(across,length*1000/duration,length);return;}
  swing(rally,across,length*1000/duration,length);
  if(rally.event){sound(rally.event);rally.event=null;}
});
canvas.addEventListener('pointercancel',clearPointer);
canvas.addEventListener('lostpointercapture',e=>{if(pointer?.id===e.pointerId)pointer=null;});
for(const type of ['contextmenu','selectstart','dragstart','gesturestart'])document.addEventListener(type,e=>e.preventDefault(),{passive:false});
$('match').onclick=()=>start('match');$('practice').onclick=()=>start('practice');
$('pattern').onclick=()=>{
  if(screen!=='play'||mode!=='practice')return;
  drill=drill===plays.length-1?-1:drill+1;round=results.length;next();
};
$('pause').onclick=()=>dialog(false);$('home').onclick=menu;
$('resume').onclick=()=>{
  unlock();if(screen==='done'){start('match');return;}
  screen='play';prev=0;$('dialog').hidden=true;$('pause').hidden=false;hud();cue();
  $('feedback').hidden=!shownResult;if(shownResult&&rally.result)showPoint(rally.result,false,false);
};
$('sound').onclick=()=>{soundOn=!soundOn;if(soundOn)unlock();soundIcon();};
$('rulesOpen').addEventListener('click',clearPointer);
document.addEventListener('visibilitychange',()=>{if(document.hidden){heldCourtPointers.clear();lastCourtInput=performance.now();}if(document.hidden&&screen==='play'&&mode!=='tutorial'&&!$('rulesDialog').open)dialog(false);prev=0;});
new ResizeObserver(()=>{if(rally)arena.draw(rally,screen==='play'&&guided<3,screen==='menu');}).observe(canvas);
const trainingKey='block-nuki-volley.tutorial.v1';
const lessons=[
 {name:'ジャンプ',pattern:0,kind:'jump',hint:'光ったらタップ！'},
 {name:'スマッシュ',pattern:0,kind:'strong',hint:'右斜め上へ速く払う！'},
 {name:'フェイント',pattern:1,kind:'soft',hint:'右斜め上へ短くゆっくり'},
 {name:'ブロックを避ける',pattern:3,kind:'aim',hint:'左斜め上の空いたコースへ'},
 {name:'ブロックアウト',pattern:2,kind:'edge',hint:'ブロックの外側の手を狙おう！'},
 {name:'実戦チャレンジ',pattern:1,kind:'real',hint:'自分でタイミングを合わせよう'}
];
let lesson=0,trainingPhase='approach',pendingTrainingSwing=null;
let trace=null;
const traceSpecs={strong:{a:[82,143],b:[147,18],shot:[.5,1000,100]},soft:{a:[105,123],b:[131,72],shot:[.5,220,35]},aim:{a:[154,143],b:[104,18],shot:[-.4,1000,100]},edge:{a:[181,143],b:[56,18],shot:[-1,1000,100]}};
function tracePoint(e){const svg=$('trainingGesture').querySelector('svg'),p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse());}
function tracePaint(spec,u){const [x,y]=spec.a,[bx,by]=spec.b;const dx=bx-x,dy=by-y,len=Math.hypot(dx,dy),nx=dx/len,ny=dy/len;
  $('gestureLine').setAttribute('d',`M${x} ${y}L${bx} ${by}`);
  $('gestureProgress').setAttribute('d',`M${x} ${y}L${x+dx*u} ${y+dy*u}`);
  $('gestureArrow').setAttribute('d',`M${bx-nx*22-ny*13} ${by-ny*22+nx*13}L${bx} ${by}L${bx-nx*22+ny*13} ${by-ny*22-nx*13}`);
  for(const [id,px,py] of [['gestureStart',x,y],['gestureEnd',bx,by]]){ $(id).setAttribute('cx',px);$(id).setAttribute('cy',py); }
  $('trainingMeter').firstElementChild.style.width=(100*u)+'%';
}
function traceMove(e){if(!trace||e.pointerId!==trace.id||trainingPhase!=='waitSwing')return; e.preventDefault();const p=tracePoint(e),{a,b}=trace.spec,dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);const u=clamp(((p.x-a[0])*dx+(p.y-a[1])*dy)/(len*len),0,1),side=Math.abs((p.x-a[0])*dy-(p.y-a[1])*dx)/len;
  if(side>35)return; if(u>trace.u+.55&&Math.hypot(p.x-b[0],p.y-b[1])>24)return;
  trace.u=Math.max(trace.u,u);tracePaint(trace.spec,trace.u);
  if(trace.u>=.84&&Math.hypot(p.x-b[0],p.y-b[1])<30){const shot=trace.spec.shot;trace=null;tracePaint(traceSpecs[lessons[lesson].kind],1);trainingSwing(...shot);}
}
const gestureTarget=$('trainingGesture');
gestureTarget.addEventListener('pointerdown',e=>{const spec=traceSpecs[lessons[lesson].kind];if(mode!=='tutorial'||trainingPhase!=='waitSwing'||!spec||trace)return;e.preventDefault();const p=tracePoint(e);if(Math.hypot(p.x-spec.a[0],p.y-spec.a[1])>45){$('trainingHint').textContent='緑の丸からスタート！';return;}trace={id:e.pointerId,spec,u:0};gestureTarget.setPointerCapture(e.pointerId);tracePaint(spec,0);});
gestureTarget.addEventListener('pointermove',traceMove);
gestureTarget.addEventListener('pointerup',e=>{traceMove(e);if(trace&&trace.id===e.pointerId){trace=null;tracePaint(traceSpecs[lessons[lesson].kind],0);$('trainingHint').textContent='緑の丸から黄色の丸までなぞろう';}});
gestureTarget.addEventListener('pointercancel',()=>{trace=null;if(trainingPhase==='waitSwing'&&traceSpecs[lessons[lesson].kind])tracePaint(traceSpecs[lessons[lesson].kind],0);});
function trainingUI(title,hint,gesture='',progress=0,advance=false){
  $('trainingStep').textContent=(lesson+1)+' / '+lessons.length;
  $('trainingDots').innerHTML=lessons.map((_,i)=>'<i class="'+(i<=lesson?'on':'')+'"></i>').join('');
  $('trainingTitle').textContent=title;$('trainingHint').textContent=hint;
  $('trainingGesture').hidden=!gesture;$('trainingGesture').className=gesture;
  $('trainingMeter').firstElementChild.style.width=(progress*100)+'%';
  $('trainingContinue').hidden=!advance;
  const spec=traceSpecs[lessons[lesson].kind];if(trainingPhase==='waitSwing'&&spec){$('trainingGesture').hidden=false;$('trainingGesture').className='trace';$('trainingHint').textContent='緑の丸から黄色の丸までなぞろう';tracePaint(spec,0);}
}
function trainingLesson(){
  restartGuard=false;
  window.GameTutorial?.cue(lessons[lesson].name+'　'+lessons[lesson].hint,lesson+1,lessons.length);
  hidePoint();shownResult=false;clearPointer();trace=null;carry=0;pendingTrainingSwing=null;trainingPhase='approach';rally=newRally(lessons[lesson].pattern);rally.teachEdge=lessons[lesson].kind==='edge';
  trainingUI(lessons[lesson].name,'トスを見よう','',0);
}
function startTraining(){
  unlock();lesson=0;screen='play';mode='tutorial';$('menu').hidden=true;$('dialog').hidden=true;$('hud').hidden=true;$('pause').hidden=true;$('training').hidden=false;trainingLesson();
}
function trainingDone(){
  trainingPhase='success';clearPointer();
  trainingUI('✓ クリア！',lesson===lessons.length-1?'すべての操作をマスター！':'次の操作へ進もう','',1,true);
  $('trainingContinue').textContent=lesson===lessons.length-1?'メニューへ →':'次へ →';
}
function trainingRetry(hint){
  trainingPhase='retry';clearPointer();trainingUI('もう一度！',hint,'',0,true);$('trainingContinue').textContent='再挑戦';
}
function trainingTick(){
  const l=lessons[lesson];
  if(['waitJump','waitSwing','success','retry'].includes(trainingPhase))return;
  matchTime+=STEP;
  rally.hot=mode==='match'?[form.hot(0,matchTime),form.hot(1,matchTime)]:[false,false];
  step(rally);
  if(rally.event==='hit'&&rally.last==='hitter'&&rally.shot==='スマッシュ'&&mode==='match')form.skill(0,matchTime);
  if(rally.event){sound(rally.event);if(rally.teachEdge&&rally.event==='block'&&rally.deflect==='edge')trainingUI('ブロックに当たった！','弾かれたボールがコートの外へ','',1);rally.event=null;}
  if(rally.result&&!shownResult){shownResult=true;showPoint(rally.result,true);}
  if(trainingPhase==='approach'){
    if(l.kind==='real'){
      const timing=rally.t-jumpCue(rally);
      trainingUI(l.name,timing<-.15?'トスを見よう':'今タップ！','tap',clamp(rally.t/jumpCue(rally),0,1));
      if(rally.result)trainingRetry('ジャンプのタイミングを合わせよう');
    }else if(rally.t>=jumpCue(rally)){trainingPhase='waitJump';trainingUI('今、タップ！','画面のどこでもOK','tap',.5);}
  }else if(trainingPhase==='jumping'){
    if(l.kind==='jump'&&rally.t>=rally.ideal){trainingDone();return;}
    if(l.kind==='real'){
      if(rally.result)trainingRetry('手が球に届く瞬間に払おう');
      else if(rally.t>=rally.ideal-.13)trainingUI('今、払う！','空いた方向へ','swipe',1);
    }else if(rally.t>=rally.ideal){
      trainingPhase='waitSwing';trainingUI(l.name,l.hint,l.kind==='soft'?'slow':l.kind==='aim'||l.kind==='edge'?'left':'swipe',1);
      if(pendingTrainingSwing){const args=pendingTrainingSwing;pendingTrainingSwing=null;trainingSwing(...args);}
    }
  }else if(trainingPhase==='flight'&&rally.result&&rally.t-rally.result.at>1.25){
    const ok=l.kind==='edge'?rally.result.reason==='ブロックアウト':rally.result.won;
    if(ok)trainingDone();else trainingRetry(rally.result.won?'得点！ ただしブロックアウトを狙おう':l.hint);
  }
}
function trainingDown(){
  if(trainingPhase==='waitJump'||(trainingPhase==='approach'&&lessons[lesson].kind==='real')){
    trainingPhase='jumping';trainingUI('ジャンプ！','ボールに手を合わせよう','',.65);return true;
  }
  return trainingPhase==='waitSwing'||trainingPhase==='jumping';
}
function trainingSwing(across,speed,length){
  const l=lessons[lesson];
  if(trainingPhase==='jumping'&&l.kind!=='real')return;
  if(trainingPhase!=='waitSwing'&&!(l.kind==='real'&&trainingPhase==='jumping'))return;
  if(traceSpecs[l.kind]){[across,speed,length]=traceSpecs[l.kind].shot;}
  const strong=speed>445&&length>26;
  if((l.kind==='strong'||l.kind==='aim'||l.kind==='edge')&&!strong){trainingUI('もっと速く！',l.hint,l.kind==='strong'?'swipe':'left',1);return;}
  if(l.kind==='soft'&&(strong||length>65)){trainingUI('短く、ゆっくり！',l.hint,'slow',1);return;}
  if(l.kind==='strong'&&(across<.32||across>.78)||l.kind==='soft'&&(across<-.15||across>1.2)||l.kind==='aim'&&(across>-.12||across<-.65)||l.kind==='edge'&&across>-.78){trainingUI('矢印の方向へ！',l.hint,l.kind==='aim'||l.kind==='edge'?'left':l.kind==='soft'?'slow':'swipe',1);return;}
  if(l.kind==='soft'&&!strong) speed=Math.min(speed,440);
  swing(rally,across,speed,length);trainingPhase='flight';trainingUI(rally.shot||'タイミング確認','ボールの行方を見よう','',1);
}
$('tutorialStart').onclick=startTraining;
$('trainingExit').onclick=()=>{if(window.GameTutorial?.training){window.GameTutorial.leave();return}try{localStorage.setItem(trainingKey,'1');}catch{}menu();};
$('trainingContinue').onclick=()=>{
  if(trainingPhase==='retry'){trainingLesson();return;}
  if(trainingPhase!=='success')return;
  if(++lesson>=lessons.length){if(window.GameTutorial?.training){window.GameTutorial.finish();return}try{localStorage.setItem(trainingKey,'1');}catch{}menu();}else trainingLesson();
};
soundIcon();menu();
$('matchLabel').textContent='10本勝負';
$('match').disabled=false;$('practice').disabled=false;
requestAnimationFrame(animate);

if(window.GameTutorial?.training)window.GameTutorial.follow(()=>{
  if(!$('trainingContinue').hidden)return [$('trainingContinue'),null,'tap','next'];
  const guide=$('trainingGesture');
  if(guide.hidden)return;
  if(guide.className==='tap')return [guide,[.50,.53],'tap','jump'];
  const line=$('gestureLine'),matrix=line.getScreenCTM(),box=guide.getBoundingClientRect();
  if(!matrix||!box.width||!box.height)return;
  const point=length=>{
    const p=line.getPointAtLength(length).matrixTransform(matrix);
    return [(p.x-box.left)/box.width,(p.y-box.top)/box.height];
  };
  return [guide,[...point(0),...point(line.getTotalLength())],'drag','swing'];
});
if(window.GameTutorial?.training)startTraining();
