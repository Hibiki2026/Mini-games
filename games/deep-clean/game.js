import { RapidClean } from './rapid.js?v=2.0.0';
import * as THREE from './vendor/three.module.js';
import { CleaningScene } from './scene.js?v=1.1.0';
import { PrecisionClean } from './precision.js?v=1.1.1';
import { HelperCrew } from './helpers.js?v=1.1.0';
import { CleaningGame, encodeSave, decodeSave, mergeStates, helperTypes } from './core.js?v=1.1.0';

const W = globalThis.CleanWorld;
const $ = id => document.getElementById(id);
const KEY = 'deep_clean_campaign_v1';
const BACKUP = KEY + '_backup';
const MAX_DELTA = 0.045;
const icons = {
  hand: '<path d="M8 12V5a2 2 0 0 1 4 0v6-8a2 2 0 0 1 4 0v8-6a2 2 0 0 1 4 0v7-3a2 2 0 0 1 4 0v9c0 6-4 10-9 10-3 0-6-2-8-5l-4-6c-2-3 1-5 3-3l2 2"/>',
  vac: '<path d="m23 3-4 13v8M19 16c-6-10-15-8-15 0v8h9v-8M17 24h7l3 4H15z"/><circle cx="6" cy="26" r="2"/><circle cx="12" cy="26" r="2"/>',
  cloth: '<path d="m5 9 20-4 3 18-21 5zM8 14l13-3M9 20l14-3M10 24l10-2"/>',
  mop: '<path d="M23 2 12 22M7 20l13 6-3 4-14-5zM6 24l1 4m4-3 1 4m4-2v3"/>',
  wash: '<path d="m21 3-6 10 7 4-5 7-7-3-4 7-4-2 7-13h7m5-6 7-4m-5 8 6-1m-4 5 5 2"/>',
  move: '<path d="M9 2H5v25h19M9 11h13v12H9zM15 11v4"/><circle cx="8" cy="28" r="2"/><circle cx="23" cy="28" r="2"/>'
};
const icon = id => `<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[id] || icons.hand}</svg>`;
const num = n => Math.floor(n).toLocaleString('ja-JP');
const pct = (n,t) => (t ? n / t * 100 : 0).toFixed(1) + '%';
const time = s => { const n = Math.floor(s); return n >= 3600 ? `${Math.floor(n/3600)}:${String(Math.floor(n/60)%60).padStart(2,'0')}:${String(n%60).padStart(2,'0')}` : `${Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`; };
const clamp = W.clamp;

let loadError = '';
function readSave() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return W.sanitize(JSON.parse(raw));
  } catch { loadError = '前の保存データを読み込めなかったため、バックアップを確認した。'; }
  try { const raw = localStorage.getItem(BACKUP); if(raw) return W.sanitize(JSON.parse(raw)); } catch {}
  return W.fresh();
}
const game = new CleaningGame(readSave());
let scene, focus, helperSystem, rapid, started = false, paused = false, switching = false, fatal = false;
let yaw = 0, pitch = -.28, walking = 0, actionHeld = false, mouseHeld = false, locked = false;
let keys = new Set(), target = null, beacon = null, lastTime = 0, uiTick = 0, workTick = 0, clickCooldown = 0;
let toastTimeout, saveTimer, dirty = false, lastSaved = 0, currentPage = 'contracts', previewBefore = false;
let justCompleted = false, focusBeforeModal = null, scanCooldown = 0, autosaveWarning = false;
const position = new THREE.Vector3(0, 1.7, 4);
const velocity = new THREE.Vector2();
const joystick = new THREE.Vector2();
const raycaster = new THREE.Raycaster();
const occlusionRay = new THREE.Raycaster();
const center = new THREE.Vector2();
let touchMode = matchMedia('(pointer:coarse)').matches;
let drag = null, joystickPointer = null, slowFrames = 0, adaptiveTime = 0;
let padPrevious = [], hasGamepad = false, focusPadArmed = false;
let mutedVisibility = false;

class Soundscape {
  constructor(){ this.ctx = null; this.loop = null; this.enabled = true; this.next = 0; }
  init(){
    if(!this.enabled) return;
    try {
      this.ctx ||= new (window.AudioContext || window.webkitAudioContext)();
      if(this.ctx.state === 'suspended') this.ctx.resume().catch(()=>{});
    } catch {}
  }
  tone(freq=600, duration=.07, volume=.035, type='sine', end){
    if(!this.enabled||!this.ctx||this.ctx.state!=='running')return;
    const c=this.ctx, o=c.createOscillator(), g=c.createGain(), t=c.currentTime;
    o.type=type;o.frequency.setValueAtTime(freq,t);
    if(end)o.frequency.exponentialRampToValueAtTime(end,t+duration);
    g.gain.setValueAtTime(volume,t);g.gain.exponentialRampToValueAtTime(.001,t+duration);
    o.connect(g).connect(c.destination);o.start(t);o.stop(t+duration+.02);
  }
  cue(kind){
    if(kind==='pick')this.tone(390,.055,.035,'sine',650);
    else if(kind==='drop'){this.tone(650,.1,.035);setTimeout(()=>this.tone(880,.1,.025),70);}
    else if(kind==='clean'){this.tone(930,.12,.025,'sine',1450);}
    else if(kind==='error')this.tone(190,.12,.02,'triangle',120);
    else if(kind==='win')[523,659,784,1047].forEach((f,i)=>setTimeout(()=>this.tone(f,.4,.045),i*90));
    else this.tone(600,.04,.02);
  }
  working(on, tool){
    if(!on||!this.enabled||!this.ctx){this.stop();return;}
    if(this.loop?.tool===tool)return;
    this.stop();const c=this.ctx;
    const len=c.sampleRate*2, buffer=c.createBuffer(1,len,c.sampleRate),data=buffer.getChannelData(0);
    let prev=0;for(let i=0;i<len;i++){prev=(prev+(Math.random()*2-1)*.08)/1.03;data[i]=prev*3;}
    const source=c.createBufferSource();source.buffer=buffer;source.loop=true;
    const filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.value=tool==='wash'?2800:tool==='vac'?420:950;
    const gain=c.createGain();gain.gain.value=tool==='wash'?.055:tool==='vac'?.07:.04;
    source.connect(filter).connect(gain).connect(c.destination);source.start();this.loop={source,gain,tool};
  }
  stop(){if(this.loop){try{this.loop.source.stop();}catch{}this.loop.source.disconnect();this.loop.gain.disconnect();this.loop=null;}}
}
const sound = new Soundscape();
sound.enabled = game.state.sound;

function toast(message, duration=2600){
  $('toast').textContent=message;$('toast').classList.add('on');clearTimeout(toastTimeout);
  toastTimeout=setTimeout(()=>$('toast').classList.remove('on'),duration);
}
function save(immediate=false){
  dirty=true;
  if(immediate){clearTimeout(saveTimer);writeSave();}
  else if(!saveTimer)saveTimer=setTimeout(writeSave,650);
}
function writeSave(){
  saveTimer=null;if(!dirty)return;
  const s=game.state;
  if(scene&&!switching)s.pose={key:game.plan.key,x:position.x,z:position.z,yaw,pitch};
  try{
    const previous=localStorage.getItem(KEY);
    if(previous && Date.now()-lastSaved>60000)localStorage.setItem(BACKUP,previous);
    localStorage.setItem(KEY,JSON.stringify(s));
    lastSaved=Date.now();dirty=false;autosaveWarning=false;
    $('saveStatus').textContent='保存済み';
  }catch{
    $('saveStatus').textContent='保存できない — 引き継ぎコードを保管';
    if(!autosaveWarning){toast('端末への保存ができない。メニューの「引き継ぎ」からコードを保管してね。',6500);autosaveWarning=true;}
  }
}
function resetInput(){focus?.stop();keys.clear();actionHeld=false;mouseHeld=false;joystick.set(0,0);joystickPointer=null;drag=null;$('stick').style.transform='';$('use').classList.remove('pressed');velocity.set(0,0);sound.stop();}
function releasePointer(){if(document.pointerLockElement)document.exitPointerLock?.();locked=false;}
function requestPointer(){
  if(touchMode||!scene||paused||!started)return;
  try{const result=scene.renderer.domElement.requestPointerLock?.();if(result?.catch)result.catch(()=>{});}catch{}
}
function playable(){return started&&!paused&&!switching&&!fatal&&!document.hidden&&!focus?.active;}
function setTool(id){
  if(!W.TOOLS.some(t=>t.id===id))return;
  game.selectTool(id);actionHeld=false;mouseHeld=false;
  scene?.setTool?.(id);syncBag();updateToolbar();sound.stop();
}
function updateToolbar(){
  document.querySelectorAll('#toolbar [data-tool]').forEach(b=>{
    b.classList.toggle('active',b.dataset.tool===game.tool);
    b.setAttribute('aria-pressed',String(b.dataset.tool===game.tool));
    b.title=`${W.TOOLS.find(t=>t.id===b.dataset.tool).desc} · Lv.${game.state.upgrades[b.dataset.tool]}`;
  });
  const t=W.TOOLS.find(t=>t.id===game.tool);
  $('toolGlyph').innerHTML=icon(t.id);$('heldName').textContent=`${t.name} · Lv.${game.state.upgrades[t.id]}`;
  $('toolDesc').textContent=t.desc;
}
function syncBag(){
  if(!scene)return;
  for(const id of game.bag){const obj=scene.taskObjects.get(id);if(obj)obj.visible=false;}
  scene.setHeld(game.tool==='hand'&&game.bag.length?game.bag[game.bag.length-1]:null);
  const counts={};for(const id of game.bag){const t=game.plan.tasks[id];counts[t.bin]=(counts[t.bin]||0)+1;}
  $('bagCount').textContent=`${game.bag.length} / ${game.capacity()}`;
  $('bagSlots').innerHTML=Object.entries(counts).map(([id,n])=>{const b=W.BINS.find(x=>x.id===id);return `<button data-bin-guide="${id}" style="--bin:#${b.color.toString(16).padStart(6,'0')}"><i></i>${b.name}<strong>${n}</strong></button>`;}).join('') || '<span class="muted">手で拾って、分別ボックスへ</span>';
  $('dropBtn').disabled=!game.bag.length;
  $('bagCard').classList.toggle('has-items',!!game.bag.length);
  syncCargo();
}
function syncCargo(){
  if(!scene)return;
  scene.setCart(game.cart);
  helperSystem?.syncCargo();
  $('cargoCard').hidden=game.cart.length===0;
  $('cargoCount').textContent=game.cart.length+' / '+game.cartCapacity();
  $('cargoNames').textContent=game.cart.map(id=>game.plan.tasks[id].name).join('・');
  $('cargoGuide').textContent='入口の搬出置き場へ案内 ↗';
}
function openFocus(task){
  if(!focus||!task||previewBefore)return;
  resetInput();releasePointer();workTick=0;focusPadArmed=false;
  if(focus.open(task))save();
}
function dropBag(){
  if(!game.bag.length)return;
  const ids=[...game.bag];game.dropAll();
  for(const id of ids){const obj=scene.taskObjects.get(id);if(obj)obj.visible=true;}
  syncBag();toast('持っていた物を、拾った場所に戻した');save();
}
function loadZone(s,z, options={}){
  if(switching)return false;
  if(focus?.active)focus.close();
  if(!W.STAGES[s]?.zones[z]||!W.unlocked(game.state,s))return false;
  switching=true;resetInput();
  if(scene&&game.plan?.key!==`${s}:${z}`){game.dropAll();save(true);}
  const loaded=game.load(s,z);
  if(!loaded.ok){switching=false;toast(loaded.error||'このエリアはまだ開いていない');return false;}
  scene.loadZone(game.plan,game.done,game.record.work);
  scene.setCart(game.cart);
  if(!helperSystem)helperSystem=new HelperCrew({game,scene,onChange:r=>changed(r),onCargo:()=>{syncCargo();save();refreshHUD();}});
  else helperSystem.refresh(true);
  const p=game.plan;beacon=null;
  position.set(0,1.7,p.d/2-3.35);yaw=0;pitch=-.4;
  const pose=game.state.pose;
  if(options.restore&&pose?.key===p.key && validPosition(pose.x,pose.z)){
    position.set(pose.x,1.7,pose.z);yaw=pose.yaw||0;pitch=clamp(pose.pitch||0,-1.42,1.3);
  }else if(s===0&&z===0&&game.done.size===0){
    const near=p.tasks.filter(t=>t.kind==='trash').sort((a,b)=>dist2(a)-dist2(b))[0];
    if(near){aimAt(near);beacon=near;scene.setBeacon(near);}
  }
  scene.camera.position.copy(position);scene.camera.rotation.order='YXZ';scene.camera.rotation.set(pitch,yaw,0);scene.camera.updateMatrixWorld();
  target=null;previewBefore=false;justCompleted=false;
  scene.setTool?.(game.tool);syncBag();refreshHUD(true);
  $('sidebar').classList.remove('open');switching=false;
  updateToolbar();save();
  scene.render?.();
  return true;
}
function dist2(t){return (t.x-position.x)**2+(t.z-position.z)**2;}
function aimAt(t){
  const dx=t.x-position.x,dz=t.z-position.z,dy=(t.y??.65)-position.y;
  yaw=Math.atan2(-dx,-dz);pitch=clamp(Math.atan2(dy,Math.hypot(dx,dz)),-1.42,1.25);
}
function validPosition(x,z){
  const p=game.plan,r=.26;
  if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>p.w/2-r-.12||Math.abs(z)>p.d/2-r-.12)return false;
  return !scene.colliders.some(c=>(c.id===undefined||!game.removedObstacles.has(c.id))&&Math.abs(x-c.x)<c.wx+r&&Math.abs(z-c.z)<c.dz+r);
}
function movement(dt){
  const forward=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-joystick.y;
  const side=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+joystick.x;
  let ax=side,ay=forward,len=Math.hypot(ax,ay);if(len>1){ax/=len;ay/=len;}
  const speed=(keys.has('ShiftLeft')||keys.has('ShiftRight')?5.4:3.45)*(keys.has('KeyC')?.55:1);
  const tx=(Math.cos(yaw)*ax-Math.sin(yaw)*ay)*speed;
  const tz=(-Math.sin(yaw)*ax-Math.cos(yaw)*ay)*speed;
  const f=1-Math.exp(-dt*15);velocity.x+=(tx-velocity.x)*f;velocity.y+=(tz-velocity.y)*f;
  // Slide against furniture and walls; split steps to avoid tunnelling at low FPS.
  const steps=Math.max(1,Math.ceil(velocity.length()*dt/.10));
  for(let i=0;i<steps;i++){
    const nx=position.x+velocity.x*dt/steps,nz=position.z+velocity.y*dt/steps;
    if(validPosition(nx,position.z))position.x=nx;
    if(validPosition(position.x,nz))position.z=nz;
  }
  walking+=Math.hypot(velocity.x,velocity.y)*dt;
  const eye=keys.has('KeyC')?1.10:1.7;
  position.y+=(eye-position.y)*(1-Math.exp(-dt*12));
  scene.camera.position.copy(position);
  if(game.state.headbob!==false)scene.camera.position.y+=Math.sin(walking*7)*Math.min(.016,velocity.length()*.005);
  if(keys.has('KeyJ'))yaw+=dt*1.6;
  if(keys.has('KeyL'))yaw-=dt*1.6;
  if(keys.has('KeyI'))pitch=clamp(pitch+dt*1.2,-1.42,1.3);
  if(keys.has('KeyK'))pitch=clamp(pitch-dt*1.2,-1.42,1.3);
  scene.camera.rotation.set(pitch,yaw,0,'YXZ');scene.camera.updateMatrixWorld();
}
function available(t){return game.available(t);}
function ancestorData(obj){
  while(obj){if(Number.isInteger(obj.userData.taskId))return {taskId:obj.userData.taskId};if(obj.userData.bin)return {bin:obj.userData.bin};if(obj.userData.destination)return {destination:obj.userData.destination};obj=obj.parent;}return null;
}
function pickTarget(pointer=center){
  scene.scene.updateMatrixWorld();raycaster.setFromCamera(pointer,scene.camera);raycaster.far=12;
  const objects=[];
  for(const [id,obj] of scene.taskObjects)if(obj.visible&&available(game.plan.tasks[id]))objects.push(obj);
  objects.push(...scene.binObjects,...scene.destinationObjects,...scene.occluders);
  const hits=raycaster.intersectObjects(objects,true);
  for(const hit of hits){
    if(!hit.object.visible)continue;
    const data=ancestorData(hit.object);
    if(data?.taskId!==undefined){
      const task=game.plan.tasks[data.taskId];
      if(!available(task))continue;
      return {task,distance:hit.distance,point:hit.point,inReach:hit.distance<=game.reach(game.tool)};
    }
    if(data?.destination){
      return {destination:data.destination,distance:hit.distance,point:hit.point,inReach:hit.distance<=game.reach('move')};
    }
    if(data?.bin){
      const bin=typeof data.bin==='string'?W.BINS.find(x=>x.id===data.bin):data.bin;
      return {bin,distance:hit.distance,point:hit.point,inReach:hit.distance<=game.reach('hand')};
    }
    // A wall or a solid piece of furniture blocks work through it.
    return null;
  }
  return null;
}
function canSeeTask(t){
  const end=new THREE.Vector3(t.x,t.y+.025,t.z), delta=end.clone().sub(scene.camera.position),d=delta.length();
  occlusionRay.set(scene.camera.position,delta.normalize());occlusionRay.far=Math.max(0,d-.07);
  return !occlusionRay.intersectObjects(scene.occluders,true).length;
}
function working(dt){
  if(clickCooldown>0)clickCooldown-=dt;
  const act=actionHeld||mouseHeld||keys.has('KeyE')||keys.has('Space');
  $('use').classList.toggle('pressed',act);
  if(!act||!target?.inReach||previewBefore){workTick=0;sound.working(false);return false;}
  sound.init();
  if(target.destination){
    sound.working(false);if(clickCooldown>0)return false;clickCooldown=.55;
    const result=game.unloadCart(target.destination.id);
    if(!result.ok){toast(result.error);sound.cue('error');return false;}
    result.ids.forEach(id=>scene.removeTask(id));syncCargo();sound.cue('drop');
    toast('搬出置き場に '+result.count+' 個を荷下ろし · +'+result.coins+' C',3000);
    if(!game.cart.length){beacon=null;scene.setBeacon(null);}changed(result);return false;
  }
  if(target.bin){
    sound.working(false);if(clickCooldown>0)return false;clickCooldown=.45;
    if(game.tool==='move'&&game.cart.length){toast('台車の大型荷物は、入口の黄色い「搬出置き場」へ。台車欄の案内を押そう。',4000);return false;}
    if(game.tool!=='hand'){toast('手に持ち替えて分別しよう（1キー）');sound.cue('error');return false;}
    const result=game.deposit(target.bin.id);
    if(result.ok&&result.count){
      result.ids.forEach(id=>scene.removeTask(id));if(beacon?.id===target.bin.id){beacon=null;scene.setBeacon(null);}
      syncBag();sound.cue('drop');scene.emit?.(target.point,0x9ef0c3,16);
      toast(target.bin.name+'に '+result.count+' 個 · +'+result.coins+' C');changed(result);
    }else{toast(result.error);sound.cue('error');}
    return false;
  }
  const t=target.task;if(!t)return false;
  if(['dust','wipe','mop','wash'].includes(t.kind)){
    openFocus(t);return false;
  }
  if(W.K[t.kind].tool!==game.tool){
    sound.working(false);
    if(clickCooldown<=0){toast('「'+W.TOOLS.find(v=>v.id===W.K[t.kind].tool).name+'」で作業しよう');clickCooldown=1.4;}
    return false;
  }
  if(t.kind==='trash'||t.kind==='tidy'){
    sound.working(false);if(clickCooldown>0)return false;clickCooldown=.23;
    const result=game.pick(t.id);
    if(result.ok){
      if(beacon?.id===t.id){beacon=game.plan.bins.find(b=>b.id===t.bin);scene.setBeacon(beacon);}
      syncBag();sound.cue('pick');const bin=W.BINS.find(b=>b.id===t.bin);
      toast(t.name+' → '+bin.name+'（'+game.bag.length+'/'+game.capacity()+'）',1800);save();refreshHUD();
    }else{toast(result.error);clickCooldown=.8;}
    return false;
  }
  const result=game.loadCart(t.id,dt);
  if(!result.ok){
    sound.working(false);if(clickCooldown<=0){toast(result.error,3200);clickCooldown=1.5;}return false;
  }
  if(result.loaded){
    syncCargo();beacon=game.plan.haulDestination;scene.setBeacon(beacon);
    sound.cue('pick');toast(t.name+'を台車に積んだ。入口の黄色い搬出置き場へ運ぼう。',4200);
    save();refreshHUD();return false;
  }
  scene.setTaskProgress(t.id,result.progress);scene.workPoint=target.point;save();
  sound.working(true,'move');return true;
}
function changed(result){
  if(beacon?.id!==undefined&&game.done.has(beacon.id)){beacon=null;scene.setBeacon(null);}
  save();refreshHUD();
  if(result.areaComplete&&!justCompleted){window.MiniQuality?.event('success',1,{tier:3});const completedKey=game.plan.key;justCompleted=true;sound.stop();sound.cue('win');save(true);setTimeout(()=>{if(game.plan.key===completedKey&&game.done.size===game.plan.tasks.length)showCompletion(result);},450);}
}
function updateAim(){
  scene.markTask(target?.task?.id??null);
  const bar=$('aimBar'),label=$('aimLabel'),sub=$('aimSub');
  bar.style.display='none';$('reticle').classList.toggle('target',!!target?.inReach);
  if(previewBefore){label.textContent='掃除前を比較中';sub.textContent='もう一度「ビフォー」を押して作業へ';return;}
  if(!target){
    label.textContent=game.tool==='move'&&game.cart.length?'大型荷物の搬出置き場へ':game.bag.length&&game.tool==='hand'?'分別ボックスへ運ぼう':W.TOOLS.find(t=>t.id===game.tool).name+'で作業';
    sub.textContent=game.tool==='move'?'荷物を台車に積み、入口の黄色い置き場で荷下ろし':game.tool==='hand'?'ゴミに照準を合わせて、作業ボタン':'汚れを狙って選択 → 拡大画面で細かく清掃';return;
  }
  if(!target.inReach){label.textContent=target.task?.name||target.bin?.name||target.destination?.name;sub.textContent='もう少し近づこう · '+target.distance.toFixed(1)+' m';return;}
  if(target.destination){label.textContent='大型荷物の搬出置き場';sub.textContent=game.cart.length?(game.tool==='move'?'作業で台車の '+game.cart.length+' 個を荷下ろし':'運搬台車に持ち替えて荷下ろし（6）'):'段ボール・大型荷物を台車でここへ';return;}
  if(target.bin){label.textContent=target.bin.name;const n=game.bag.filter(id=>game.plan.tasks[id].bin===target.bin.id).length;sub.textContent=n?'作業で '+n+' 個をまとめて分別':'この種類のものを拾って運ぼう';return;}
  const t=target.task;label.textContent=t.name;
  if(['dust','wipe','mop','wash'].includes(t.kind)){
    sub.textContent='クリック / Eで汚れを選ぶ · '+W.TOOLS.find(x=>x.id===W.K[t.kind].tool).name+'で細かく清掃';
    bar.style.display='block';bar.firstElementChild.style.width=((game.record.work[t.id]||0)*100)+'%';return;
  }
  const tool=W.TOOLS.find(x=>x.id===W.K[t.kind].tool);
  if(tool.id!==game.tool){sub.textContent=tool.name+'に持ち替える（'+(W.TOOLS.indexOf(tool)+1)+'）';return;}
  if(t.kind==='trash'||t.kind==='tidy'){sub.textContent='拾う → '+W.BINS.find(b=>b.id===t.bin).name;return;}
  sub.textContent='長押しで台車に積む → 入口の大型荷物の搬出置き場';
  bar.style.display='block';bar.firstElementChild.style.width=((game.record.work[t.id]||0)*100)+'%';
}
function findWork(binId){
  if(!scene||!started||focus?.active)return;
  if(previewBefore)toggleBefore();
  let item;
  if(binId==='bulk'||(game.tool==='move'&&game.cart.length)){
    setTool('move');item=game.plan.haulDestination;
  }else if(binId||(game.tool==='hand'&&game.bag.length>=game.capacity())){
    const id=binId||game.plan.tasks[game.bag[0]].bin;item=game.plan.bins.find(b=>b.id===id);
  }else{
    let tasks=game.plan.tasks.filter(t=>available(t)&&W.K[t.kind].tool===game.tool);
    if(!tasks.length&&game.bag.length)item=game.plan.bins.find(b=>b.id===game.plan.tasks[game.bag[0]].bin);
    else if(!tasks.length&&game.cart.length){setTool('move');item=game.plan.haulDestination;}
    else{
      if(!tasks.length)tasks=game.plan.tasks.filter(available);
      tasks.sort((a,b)=>dist2(a)-dist2(b));item=tasks[0];
      if(item&&W.K[item.kind].tool!==game.tool)setTool(W.K[item.kind].tool);
    }
  }
  if(!item){toast(Object.keys(game.helperCargo).length?'残った荷物はヘルパーが運んでいる':'このエリアはすべて完了！ 次のエリアへ進もう');return;}
  beacon=item;scene.setBeacon(item);aimAt(item);scene.camera.rotation.set(pitch,yaw,0,'YXZ');
  toast(item.name+'まで '+Math.sqrt(dist2(item)).toFixed(1)+' m · 光の目印へ',3000);
  $('sidebar').classList.remove('open');
}
function toggleBefore(){
  if(!scene)return;if(focus?.active)focus.close();previewBefore=!previewBefore;resetInput();
  $('beforeBtn').classList.toggle('active',previewBefore);$('beforeBtn').textContent=previewBefore?'作業に戻る':'ビフォー';
  if(previewBefore){scene.loadZone(game.plan,new Set(),{});scene.setTool?.(game.tool);scene.setBeacon(null);scene.setHelpers([]);toast('掃除前の状態を比較中。作業は一時停止している');}
  else{scene.loadZone(game.plan,game.done,game.record.work);scene.setTool?.(game.tool);scene.setCart(game.cart);helperSystem?.refresh(true);syncBag();scene.setBeacon(beacon);}
}
function refreshHUD(full=false){
  const p=game.plan,s=W.STAGES[p.s],d=game.done.size,total=p.tasks.length,sp=W.stageProgress(game.state,p.s);
  $('coins').textContent=`${num(game.state.coins)} C`;
  $('hudPct').textContent=$('pct').textContent=pct(d,total);
  $('hudCount').textContent=$('count').textContent=`${num(d)} / ${num(total)}`;
  $('areaBar').style.width=`${d/total*100}%`;
  $('stageBar').style.width=`${sp.done/sp.total*100}%`;
  $('stageCount').textContent=pct(sp.done,sp.total);
  $('clock').textContent=time(game.record.seconds||0);
  if(full){
    $('headerloc').textContent=`${s.name} / ${p.name}`;$('location').textContent=p.name;
    $('stageNo').textContent=$('sideStage').textContent=`CONTRACT ${String(p.s+1).padStart(2,'0')} / 12`;
    $('sideTitle').textContent=s.name;$('sideDesc').textContent=s.subtitle;
  }
  const totals={},left={};
  p.tasks.forEach(t=>{totals[t.kind]=(totals[t.kind]||0)+1;if(!game.done.has(t.id))left[t.kind]=(left[t.kind]||0)+1;});
  $('taskList').innerHTML=Object.keys(W.K).map(k=>`<div class="task ${!left[k]?'finished':''}"><i style="background:${W.K[k].color}"></i><span>${W.K[k].name}</span><strong>${(totals[k]||0)-(left[k]||0)} / ${totals[k]||0}</strong></div>`).join('');
  $('areaList').innerHTML=s.zones.map((z,i)=>{const q=W.progress(game.state,p.s,i);return `<button data-zone="${i}" class="${i===p.z?'active':''} ${q.done===q.total?'done':''}"><b>${q.done===q.total?'✓ ':''}${z[0]}</b><span>${pct(q.done,q.total)}</span></button>`;}).join('');
  let hint;
  if(d===total)hint='このエリアは100%。エリア一覧から次の場所へ。すべて完了すると次のステージが開く。';
  else if(game.cart.length&&game.tool==='move')hint='台車に '+game.cart.length+' 個の荷物。入口の黄色い「大型荷物の搬出置き場」へ運んで荷下ろししよう。台車欄の案内ボタンで場所がわかる。';
  else if(game.bag.length>=game.capacity())hint='手荷物がいっぱい。持ち物欄の分別名を押すと、対応するボックスへ案内するよ。';
  else if(game.tool==='hand')hint=game.bag.length?'分別先が同じ物をまとめて運べる。ボックスを狙って「作業」で分別。':'ゴミや小物を手で拾い、入口の分別ボックスや収納棚へ。大きな段ボールは運搬台車を使おう。';
  else if(game.tool==='move')hint='荷物を狙って長押しで台車に積む → 入口の黄色い搬出置き場へ歩く → 作業で荷下ろし。荷下ろしした時に報酬が入る。';
  else if(rapid?.enabled)hint='⚡「作業」を長押しすると、周囲の汚れ・ゴミ・大きな荷物が次々に片付く！ フィーバーで一気にドパッと清掃。細かい掃除は「まとめ掃除 OFF」で切り替え。';
  else hint='汚れを一つ選ぶと拡大画面が開く。適正ツールを選んで、小さな照準で汚れている部分をなぞろう。途中でも保存される。';
  $('nextHint').textContent=hint;
  refreshCrew();
  const totalDone=Object.values(game.state.records).reduce((a,r)=>a+r.done.length,0);
  $('careerCount').textContent=`${num(totalDone)} 件の作業を完了`;
  $('guide').hidden=game.state.tutorial===true||totalDone>=12;
  if(!$('guide').hidden){$('guideText').textContent=game.bag.length?'入口の同じ分別ボックスを狙って「作業」。持ち物欄の分別名を押すと場所がわかる。':totalDone>0?'1〜6で道具を変更。Fキーか「探す」で、対応する汚れの場所がわかる。':'WASDで歩く → ゴミに照準を合わせる → Eか「作業」で拾う。スマホは左スティック＋画面スワイプ。';}
}
function openModal(page='contracts'){
  if(!scene||fatal)return;
  if(focus?.active)focus.close();
  if(previewBefore)toggleBefore();
  focusBeforeModal=document.activeElement;resetInput();releasePointer();paused=true;
  $('modal').hidden=false;currentPage=page;
  $('modalNav').hidden=false;
  document.querySelectorAll('[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===page));
  const titles={helpers:'ヘルパーを雇う',contracts:'ステージを選ぶ',shop:'道具を育てる',save:'セーブ・データ引き継ぎ',settings:'設定と遊び方',records:'清掃の記録',reset:'最初からやり直す'};
  $('modalTitle').textContent=titles[page]||'メニュー';
  if(page==='helpers')renderHelpers();if(page==='contracts')renderContracts();if(page==='reset')renderResetConfirm();if(page==='shop')renderShop();if(page==='save')renderSave();if(page==='settings')renderSettings();if(page==='records')renderRecords();
  $('closeModal').focus();save(true);
}
function closeModal(){
  $('modal').hidden=true;paused=false;resetInput();focusBeforeModal?.focus?.({preventScroll:true});
}
function renderContracts(){
  $('modalBody').innerHTML=`<p class="muted tiny" style="margin-bottom:14px">エリア内の作業を100%終えると次のステージが解放。途中の進行はいつでも保存される。</p><div style="display:flex;justify-content:flex-end;margin-bottom:12px"><button id="quickReset" style="border-color:#b17a72;color:#ffddd5">↺ 最初からやり直す</button></div><div class="grid">${W.STAGES.map((s,i)=>{
    const q=W.stageProgress(game.state,i),open=W.unlocked(game.state,i),complete=q.done===q.total;
    return `<button class="contract ${game.state.stage===i?'selected':''} ${!open?'lock':''}" data-contract="${i}" ${!open?'disabled':''}><span class="tag">${complete?'✓ COMPLETE':open?'CONTRACT '+String(i+1).padStart(2,'0'):'LOCKED · '+String(i+1).padStart(2,'0')}</span><h3>${s.name}</h3><small>${s.subtitle}</small><div class="contract-stat"><span>${s.zones.length} エリア</span><span>${num(q.total)} 作業</span></div><div class="bar"><i style="width:${q.done/q.total*100}%"></i></div><small>${open?`${pct(q.done,q.total)} · 完了報酬 ${num(s.reward)} C`:'前のステージを100%にしよう'}</small></button>`;
  }).join('')}</div>`;
  $('quickReset').onclick=renderResetConfirm;
}
function renderShop(){
  $('modalBody').innerHTML='<div class="shop-intro"><p>全ての道具を最初から使える。作業で得たコインで効率を上げよう。</p><strong>'+num(game.state.coins)+' C</strong></div><div class="shop">'+W.TOOLS.map(t=>{
    const lv=game.state.upgrades[t.id],cost=game.upgradeCost(t.id),max=lv>=12;
    const benefit=t.id==='hand'?'手荷物 '+game.capacity()+' → '+(game.capacity()+1)+' 個':'作業速度 ×'+game.speed(t.id).toFixed(2)+' → ×'+(1+.22*lv).toFixed(2);
    const extra=t.id==='move'?'台車の積載量 '+game.cartCapacity()+' 個。Lv.4・7・10で1個ずつ増える。':t.id==='hand'?'小物は手荷物、大型の荷物は台車に積む。':'狙った汚れの中で、照準の作業範囲も少し広がる。';
    return '<article><div class="shop-tool">'+icon(t.id)+'<div><h3>'+t.name+'</h3><small>LEVEL '+lv+' / 12</small></div></div><p class="tiny muted">'+t.desc+'</p><p class="tiny">'+(max?'最大レベルまで強化済み':benefit)+'</p><small class="tiny muted">'+extra+'</small><button data-upgrade="'+t.id+'" '+(max||game.state.coins<cost?'disabled':'')+'>'+(max?'MAX LEVEL':'強化する · '+num(cost)+' C')+'</button></article>';
  }).join('')+'</div>';
}
function refreshCrew(){
  const n=game.helperIds().length;
  $('crewSummary').textContent=n?(game.state.helpersEnabled?'勤務中 '+n+' 人 · いまのエリアを手伝っている':'休憩中 '+n+' 人'):'清掃・分別・運搬を手伝う仲間を雇おう。';
}
function renderHelpers(){
  const total=game.helperIds().length;
  $('modalBody').innerHTML='<div class="crew-intro"><p>今いるエリアで一緒に働くヘルパー。<br>全員、自分よりゆっくり移動して、ゆっくり作業する。</p><strong>'+num(game.state.coins)+' C</strong></div><div class="crew-rules"><span>作業速度：自分の初期速度の28%</span><span>移動速度：約35%</span><span>各職種3人まで</span><span>雇用は買い切り</span></div><div class="crew-shop">'+helperTypes.map(h=>{
    const count=game.helperCount(h.id),cost=game.helperCost(h.id),max=count>=h.max,color='#'+h.color.toString(16).padStart(6,'0');
    const desc=h.id==='cleaner'?'汚れに合う道具で、細かい部分をひとつずつ清掃。自分が拡大している汚れは任せてくれる。':h.id==='sorter'?'ゴミや小物を拾い、種類に合う分別ボックスや収納棚まで歩いて運ぶ。':'大きな段ボールや荷物を積み、入口の搬出置き場まで運んで荷下ろしする。';
    return '<article><div class="crew-portrait" style="--crew:'+color+'"></div><h3>'+h.name+'</h3><p>'+desc+'</p><small class="crew-owned">雇用済み '+count+' / '+h.max+' 人</small><button data-hire-helper="'+h.id+'" '+(max||game.state.coins<cost?'disabled':'')+'>'+(max?'最大人数まで雇用済み':'雇う · '+num(cost)+' C')+'</button></article>';
  }).join('')+'</div><div class="crew-settings"><span>チーム '+total+' 人 · '+(game.state.helpersEnabled?'勤務中':'休憩中')+'</span><button id="helpersToggle">'+(game.state.helpersEnabled?'全員を休憩させる':'作業を再開する')+'</button></div><p class="tiny muted">プレイしているエリアで働く。メニューを開いている間、掃除前の比較中、ブラウザを閉じている間は作業しない。雇用と運搬中の荷物も保存される。</p><div class="crew-roster">'+(helperSystem?.workers||[]).map(w=>'<div style="--crew:#'+w.color.toString(16).padStart(6,'0')+'"><i></i><b>'+w.name+'</b><span>'+(game.state.helpersEnabled?w.status:'休憩中')+'</span></div>').join('')+'</div>';
  $('helpersToggle').onclick=()=>{game.state.helpersEnabled=!game.state.helpersEnabled;helperSystem.render();save();refreshCrew();renderHelpers();};
}
function renderSave(){
  save(true);
  const code=encodeSave(game.state);
  $('modalBody').innerHTML='<p class="tiny muted">進行はこのブラウザに自動保存。別の端末へはコードか保存ファイルを渡してね。読み込み時は、すでに終えた作業を残したまま進行を統合する。</p><label for="exportCode">現在の引き継ぎコード</label><textarea id="exportCode" readonly spellcheck="false" aria-label="現在の引き継ぎコード"></textarea><div class="savebuttons"><button id="copyCode">コードをコピー</button><button id="downloadSave">保存ファイルをダウンロード</button></div><label for="importCode">引き継ぎコードを貼り付ける</label><textarea id="importCode" placeholder="DC1: で始まるコード" spellcheck="false" aria-label="読み込む引き継ぎコード"></textarea><div class="savebuttons"><button id="importSave" class="primary">進行を読み込む</button><button id="pickSaveFile">保存ファイルを選ぶ</button><input id="saveFile" type="file" accept=".json,.txt" hidden></div><p id="importStatus" class="tiny" role="status"></p>';
  $('exportCode').value=code;
  $('copyCode').onclick=async()=>{try{await navigator.clipboard.writeText(code);$('copyCode').textContent='コピーした';}catch{$('exportCode').select();$('copyCode').textContent='選択済み · コピーしてね';}};
  $('downloadSave').onclick=()=>{
    const blob=new Blob([JSON.stringify({game:'DEEP CLEAN',format:1,savedAt:new Date().toISOString(),code},null,2)],{type:'application/json'});
    const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download='deep-clean-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  $('importSave').onclick=()=>importProgress($('importCode').value);
  $('pickSaveFile').onclick=()=>$('saveFile').click();
  $('saveFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;if(f.size>2e6){$('importStatus').textContent='ファイルが大きすぎる';return;}try{let raw=await f.text();try{raw=JSON.parse(raw).code||raw;}catch{}$('importCode').value=raw;importProgress(raw);}catch{$('importStatus').textContent='ファイルを読み込めなかった';}};
}
function importProgress(code){
  try{
    if(code.length>2e6)throw Error('データが大きすぎる');
    const incoming=decodeSave(code.trim());
    const merged=mergeStates(game.state,incoming);
    try{localStorage.setItem(BACKUP,JSON.stringify(game.state));}catch{}
    game.replaceState(merged);
    const s=merged.stage,z=merged.zone;
    loadZone(s,z,{restore:true});sound.enabled=merged.sound;scene.setQuality(merged.quality);
    save(true);renderSave();$('importStatus').textContent='読み込み完了。元の進行を保ったまま統合した。';sound.cue('drop');
  }catch(error){$('importStatus').textContent='読み込めなかった。コード全体を確認してね。'+(error.message?`（${error.message}）`:'');}
}

function renderResetConfirm(){
  $('modalTitle').textContent='最初からやり直す';
  $('modalNav').hidden=true;
  $('modalBody').innerHTML='<div class="reset-confirm"><h3>本当に最初からやり直す？</h3><p>全12ステージの進行、コイン、道具の強化、雇ったヘルパーが初期化される。現在のセーブは自動的にバックアップへ保存する。</p><div class="savebuttons"><button id="cancelReset" class="primary">キャンセル（進行を残す）</button><button id="confirmReset" style="background:#643732;color:#ffe5df;border-color:#d78379">すべて初期化する</button></div><p class="tiny muted">誤操作を防ぐため、確認ボタンを押すまで進行は変わらない。</p></div>';
  $('cancelReset').onclick=()=>openModal('contracts');
  $('confirmReset').onclick=()=>{
    let backupOk=false;
    try {
      localStorage.setItem(BACKUP,JSON.stringify(game.state));
      backupOk=true;
    } catch {}
    if(!backupOk){
      toast('保存データのバックアップが作れないため、初期化を中止した。引き継ぎコードを先に保存してね。',5000);
      openModal('save');return;
    }
    clearTimeout(saveTimer);saveTimer=null;
    game.replaceState(W.fresh());game.selectTool('hand');
    if(rapid){rapid.combo=0;rapid.accum=0;rapid.fever=0;rapid.cooldown=0;rapid.updateUI();}
    if(!loadZone(0,0)){toast('初期化画面の読み込みに失敗した');return;}
    closeModal();save(true);refreshHUD(true);
    toast('最初からやり直した。以前のデータはバックアップとして保管した。',4000);
  };
}

function renderSettings(){
  $('modalBody').innerHTML=`<div class="settings"><div class="settings-row"><label for="soundToggle">効果音</label><button id="soundToggle">${game.state.sound?'オン':'オフ'}</button></div><div class="settings-row"><label for="qualitySelect">画質</label><select id="qualitySelect"><option value="auto">自動</option><option value="low">軽量</option><option value="high">高画質</option></select></div><div class="settings-row"><label for="sensitivity">視点の感度</label><input id="sensitivity" type="range" min=".35" max="2" step=".05" value="${game.state.sensitivity||1}"></div><div class="settings-row"><label for="bobToggle">歩行中の揺れ</label><button id="bobToggle">${game.state.headbob!==false?'オン':'オフ'}</button></div><div class="settings-row"><label for="touchToggle">タッチ操作ボタン</label><button id="touchToggle">${touchMode?'表示':'非表示'}</button></div><button id="gamepadEnable">ゲームパッド操作を有効にする</button><button id="respawnBtn">入口へ戻る（持ち物はそのまま）</button><button id="fullscreenBtn">全画面表示を切り替える</button><div class="help-grid"><article><h3>PC</h3><p>WASD / 矢印：移動<br>マウス / 画面ドラッグ：視点<br>クリック / E：汚れを選択・作業<br>1〜6：道具　F：未作業を探す<br>Q：手荷物を戻す　C：かがむ<br>Shift：走る　M：地図　Esc：メニュー<br>I / J / K / L：キーボードで視点</p></article><article><h3>スマホ・タブレット</h3><p>左スティック：移動<br>画面スワイプ：視点<br>汚れを選択 → 適正ツールでなぞる<br>下の道具：持ち替え<br>「進捗」：エリア一覧<br>持ち物の分別名：ボックスへ案内<br>画面を横にすると広く見える。</p></article></div><p class="tiny muted">ゲームパッド：上のボタンで接続後、左スティック移動・右スティック視点・RT / Aで作業・LB / RBで道具切替。汚れの拡大画面はスティックで照準、RT / Aで清掃、Bで部屋に戻る。保存データを消す操作は引き継ぎコードを保管してから。</p><button id="showTutorial">操作ガイドをもう一度表示</button><details class="danger"><summary>保存データの初期化</summary><p class="tiny warning">この端末の全ステージの進行と道具を初期化する。実行前に引き継ぎコードを保存してね。</p><button id="resetGame">初期化の確認へ</button></details></div>`;
  $('qualitySelect').value=game.state.quality;
  $('qualitySelect').onchange=e=>{game.state.quality=e.target.value;scene.setQuality(e.target.value);save();};
  $('sensitivity').oninput=e=>{game.state.sensitivity=+e.target.value;save();};
  $('soundToggle').onclick=()=>{game.state.sound=!game.state.sound;sound.enabled=game.state.sound;if(sound.enabled)sound.init();else sound.stop();save();$('soundToggle').textContent=game.state.sound?'オン':'オフ';};
  $('bobToggle').onclick=()=>{game.state.headbob=game.state.headbob===false;save();$('bobToggle').textContent=game.state.headbob?'オン':'オフ';};
  $('touchToggle').onclick=()=>{touchMode=!touchMode;document.body.classList.toggle('touch',touchMode);$('touchToggle').textContent=touchMode?'表示':'非表示';};
  $('gamepadEnable').onclick=()=>{hasGamepad=true;$('gamepadEnable').textContent='有効 · 接続したゲームパッドのボタンを押してね';};
  $('respawnBtn').onclick=()=>{position.set(0,1.7,game.plan.d/2-3.35);yaw=0;pitch=-.35;closeModal();save();toast('入口に戻った');};
  $('fullscreenBtn').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{toast('このブラウザでは全画面表示を使えない');}};
  $('showTutorial').onclick=()=>{game.state.tutorial=false;save();closeModal();$('guide').hidden=false;};
  $('resetGame').onclick=renderResetConfirm;
}
function renderRecords(){
  const entries=Object.values(game.state.records),done=entries.reduce((s,r)=>s+r.done.length,0),areas=entries.filter(r=>r.paid).length;
  const earned=game.state.paidStages.length;
  const milestones=[['はじめの一歩',1,'初めての作業を完了'],['手慣れた清掃員',100,'100件の作業を完了'],['ピカピカ職人',1000,'1,000件の作業を完了'],['清掃の達人',5000,'5,000件の作業を完了'],['街をきれいに',10000,'10,000件の作業を完了'],['最後のひと磨き',W.stageTotals.reduce((a,b)=>a+b,0),'全ての作業を完了']];
  $('modalBody').innerHTML=`<div class="career-stats"><article><strong>${num(done)}</strong><span>完了した作業</span></article><article><strong>${areas} / 75</strong><span>完了エリア</span></article><article><strong>${earned} / 12</strong><span>完了ステージ</span></article><article><strong>${time(game.state.seconds)}</strong><span>清掃した時間</span></article></div><div class="grid">${milestones.map(([name,n,desc])=>`<article class="badge-card ${done>=n?'earned':''}"><span>${done>=n?'✦':'◇'}</span><h3>${name}</h3><small>${desc}</small><div class="bar"><i style="width:${Math.min(100,done/n*100)}%"></i></div></article>`).join('')}</div>`;
}
function showCompletion(result){
  if(!justCompleted)return;
  if(focus?.active)focus.close();
  resetInput();releasePointer();paused=true;$('modal').hidden=false;$('modalNav').hidden=true;
  const s=game.state.stage,z=game.state.zone,stage=W.STAGES[s],sp=W.stageProgress(game.state,s),all=sp.done===sp.total;
  const next=stage.zones.findIndex((_,i)=>{const p=W.progress(game.state,s,i);return p.done<p.total;});
  $('modalTitle').textContent=all?'ステージ清掃完了！':'エリア清掃完了！';
  $('modalBody').innerHTML=`<div class="completion"><div class="completion-seal">✓</div><p class="eyebrow">${all?'CONTRACT COMPLETE':'AREA COMPLETE'}</p><h2>${all?stage.name:game.plan.name}</h2><p>すべての作業を終えて、きれいな空間を取り戻した。</p><div class="completion-numbers"><div><strong>100<span>%</span></strong><small>清掃率</small></div><div><strong>${num(all?sp.total:game.plan.tasks.length)}</strong><small>完了した作業</small></div><div><strong>${time(game.record.seconds)}</strong><small>このエリアの作業時間</small></div></div>${all?`<div class="doneBanner">ステージ報酬 +${num(stage.reward)} C ${s<11?'・次のステージが解放された！':'・全12ステージ制覇！'}</div>`:'<div class="doneBanner">エリア完了報酬を受け取った。次の場所もきれいにしよう。</div>'}<div class="savebuttons"><button id="nextArea" class="primary">${all?(s<11?'次のステージへ':'清掃の記録を見る'):'次のエリアへ'}</button><button id="stayArea">きれいになった部屋を見る</button></div></div>`;
  $('nextArea').onclick=()=>{closeModal();if(all){if(s<11)loadZone(s+1,0);else openModal('records');}else loadZone(s,next>=0?next:0);};
  $('stayArea').onclick=()=>{closeModal();toast('「ビフォー」で掃除前と見比べられる');};$('closeModal').focus();
}
function drawMap(){
  const canvas=$('minimap');if(!canvas||$('mapCard').hidden)return;
  const ctx=canvas.getContext('2d'),p=game.plan,sz=160,margin=9,scale=(sz-margin*2)/Math.max(p.w,p.d);
  ctx.clearRect(0,0,sz,sz);ctx.fillStyle='#13232bd9';ctx.fillRect(0,0,sz,sz);
  const x=v=>sz/2+v*scale,y=v=>sz/2+v*scale;
  ctx.strokeStyle='#8ba7a1';ctx.lineWidth=1;ctx.strokeRect(x(-p.w/2),y(-p.d/2),p.w*scale,p.d*scale);
  ctx.fillStyle='#546660';p.fixtures.forEach(f=>ctx.fillRect(x(f.x-f.w/2),y(f.z-f.d/2),f.w*scale,f.d*scale));
  for(const t of p.tasks){if(!available(t)||W.K[t.kind].tool!==game.tool)continue;ctx.fillStyle=W.K[t.kind].color;ctx.beginPath();ctx.arc(x(t.x),y(t.z),1.6,0,Math.PI*2);ctx.fill();}
  for(const b of p.bins){ctx.fillStyle='#'+b.color.toString(16).padStart(6,'0');ctx.fillRect(x(b.x)-3,y(b.z)-3,6,6);}
  const bulk=p.haulDestination;ctx.fillStyle='#efcd77';ctx.fillRect(x(bulk.x)-4,y(bulk.markerZ??bulk.z)-4,8,8);
  for(const w of helperSystem?.workers||[]){ctx.fillStyle='#'+w.color.toString(16).padStart(6,'0');ctx.beginPath();ctx.arc(x(w.x),y(w.z),2.7,0,Math.PI*2);ctx.fill();}
  if(beacon){ctx.strokeStyle='#d1fff0';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x(beacon.x),y(beacon.z),5,0,Math.PI*2);ctx.stroke();}
  ctx.save();ctx.translate(x(position.x),y(position.z));ctx.rotate(-yaw);ctx.fillStyle='#f6fff9';ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(4,4);ctx.lineTo(0,2);ctx.lineTo(-4,4);ctx.closePath();ctx.fill();ctx.restore();
}
function beaconHUD(){
  const e=$('beaconHint');e.hidden=!beacon;if(!beacon)return;
  const distance=Math.sqrt(dist2(beacon));
  e.textContent=`${beacon.name} · ${distance.toFixed(1)} m`;
}
function checkGamepad(dt){
  if(!hasGamepad)return;
  const pad=Array.from(navigator.getGamepads?.()||[]).find(Boolean);if(!pad)return;
  const dead=v=>Math.abs(v)<.15?0:v;
  joystick.set(dead(pad.axes[0]||0),dead(pad.axes[1]||0));
  yaw-=dead(pad.axes[2]||0)*dt*2.2*(game.state.sensitivity||1);
  pitch=clamp(pitch-dead(pad.axes[3]||0)*dt*1.7*(game.state.sensitivity||1),-1.42,1.3);
  actionHeld=!!pad.buttons[7]?.pressed||!!pad.buttons[0]?.pressed;
  const pressed=i=>pad.buttons[i]?.pressed&&!padPrevious[i];
  if(pressed(4)||pressed(5)){const i=W.TOOLS.findIndex(t=>t.id===game.tool),n=(i+(pressed(5)?1:-1)+6)%6;setTool(W.TOOLS[n].id);}
  if(pressed(2))findWork();
  if(pressed(9))openModal();
  padPrevious=pad.buttons.map(b=>b.pressed);
}
function checkFocusGamepad(dt){
  if(!hasGamepad||!focus?.active)return;
  const pad=Array.from(navigator.getGamepads?.()||[]).find(Boolean);
  if(!pad){focus.padHeld=false;return;}
  const pressed=i=>pad.buttons[i]?.pressed&&!padPrevious[i];
  const act=!!pad.buttons[7]?.pressed||!!pad.buttons[0]?.pressed;
  if(!act)focusPadArmed=true;
  const dead=v=>Math.abs(v)<.15?0:v;
  const axis=(a,b)=>Math.abs(a)>Math.abs(b)?a:b;
  const x=axis(dead(pad.axes[0]||0),dead(pad.axes[2]||0))+(pad.buttons[15]?.pressed?1:0)-(pad.buttons[14]?.pressed?1:0);
  const y=axis(dead(pad.axes[1]||0),dead(pad.axes[3]||0))+(pad.buttons[13]?.pressed?1:0)-(pad.buttons[12]?.pressed?1:0);
  if(x||y){focus.cursor.u=clamp(focus.cursor.u+x*.42*dt,0,1);focus.cursor.v=clamp(focus.cursor.v+y*.42*dt,0,1);focus.cursor.visible=true;}
  if(pressed(4)||pressed(5)){
    const list=['vac','cloth','mop','wash'],index=list.indexOf(game.tool),direction=pressed(4)?-1:1;
    setTool(list[index<0?(direction>0?0:list.length-1):(index+direction+list.length)%list.length]);focus.refresh();
  }
  if(pressed(1)||pressed(9)){focus.close();focusPadArmed=false;}
  else{focus.padHeld=focusPadArmed&&act;if(focus.padHeld)focus.cursor.visible=true;}
  padPrevious=pad.buttons.map(b=>b.pressed);
}
function frame(t){
  requestAnimationFrame(frame);if(!scene||fatal)return;
  const raw=lastTime?(t-lastTime)/1000:0;lastTime=t;const dt=Math.min(MAX_DELTA,raw);
  let isWorking=false;
  const active=started&&!paused&&!switching&&!fatal&&!document.hidden;
  if(playable()){
    checkGamepad(dt);movement(dt);target=pickTarget();isWorking=rapid?.enabled?rapid.step(dt,actionHeld||mouseHeld||keys.has('KeyE')||keys.has('Space')):working(dt);if(!focus?.active)updateAim();
  }else if(!focus?.active)sound.working(false);
  if(active&&!previewBefore){
    if(!playable()||!rapid?.enabled)rapid?.tick(dt);
    checkFocusGamepad(dt);focus?.update(dt);helperSystem?.update(dt,focus?.active?focus.task.id:null);
    game.state.seconds+=dt;game.record.seconds=(game.record.seconds||0)+dt;
  }
  if(active){
    adaptiveTime+=dt;if(raw>.045)slowFrames++;
    if(adaptiveTime>12&&game.state.quality==='auto'&&slowFrames>180){scene.setQuality('low');toast('動作を滑らかにするため、画質を軽量にした');adaptiveTime=-1e9;}
    uiTick+=dt;if(uiTick>.18){uiTick=0;$('clock').textContent=time(game.record.seconds);drawMap();beaconHUD();}
  }
  scene.update(dt,{moving:playable()?velocity.length():0,working:isWorking,tool:game.tool,held:game.bag.length?game.bag[game.bag.length-1]:null,target:target?.point,headbob:game.state.headbob!==false});
}
function bindInput(){
  const canvas=scene.renderer.domElement;canvas.setAttribute('aria-label','3Dの清掃エリア');canvas.tabIndex=0;
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('pointerdown',e=>{
    if(!playable())return;e.preventDefault();sound.init();
    if(e.pointerType==='touch'){touchMode=true;document.body.classList.add('touch');drag={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY};canvas.setPointerCapture(e.pointerId);return;}
    if(locked){if(e.button===0)mouseHeld=true;return;}
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY};canvas.setPointerCapture(e.pointerId);
    if(e.button===0)requestPointer();
  });
  canvas.addEventListener('pointermove',e=>{
    if(!playable()||locked)return;
    if(drag&&drag.id===e.pointerId){const factor=(game.state.sensitivity||1)*.004;yaw-=(e.clientX-drag.x)*factor;pitch=clamp(pitch-(e.clientY-drag.y)*factor,-1.42,1.3);drag.x=e.clientX;drag.y=e.clientY;}
  });
  const endPointer=e=>{
    const tapped=e.type==='pointerup'&&drag?.id===e.pointerId&&Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<8;
    if(drag?.id===e.pointerId)drag=null;if(e.pointerType!=='touch')mouseHeld=false;
    if(tapped&&playable()&&!locked){
      const r=canvas.getBoundingClientRect(),hit=pickTarget(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1));
      if(hit?.inReach&&!rapid?.enabled&&['dust','wipe','mop','wash'].includes(hit.task?.kind))openFocus(hit.task);
    }
  };
  canvas.addEventListener('pointerup',endPointer);canvas.addEventListener('pointercancel',endPointer);
  document.addEventListener('pointerup',e=>{if(e.pointerType!=='touch')mouseHeld=false;});
  document.addEventListener('mousemove',e=>{if(locked&&playable()){const f=.0024*(game.state.sensitivity||1);yaw-=e.movementX*f;pitch=clamp(pitch-e.movementY*f,-1.42,1.3);}});
  document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===canvas;drag=null;mouseHeld=false;$('mouseHint').hidden=locked||touchMode||!started;});
  document.addEventListener('pointerlockerror',()=>{$('mouseHint').textContent='画面ドラッグで視点 · Eで作業';$('mouseHint').hidden=false;});
  document.addEventListener('keydown',e=>{
    if(focus?.active)return;
    const typing=/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||'');
    if(e.code==='Escape'){if(!$('modal').hidden)closeModal();else if(started)openModal();return;}
    if(typing||!playable())return;
    if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(e.code))e.preventDefault();
    keys.add(e.code);
    if(e.repeat)return;
    if(/^Digit[1-6]$/.test(e.code))setTool(W.TOOLS[+e.code.slice(-1)-1].id);
    if(e.code==='KeyQ')dropBag();if(e.code==='KeyF')findWork();if(e.code==='KeyM')$('mapCard').hidden=!$('mapCard').hidden;
    if(e.code==='Tab')openModal('shop');
  });
  document.addEventListener('keyup',e=>keys.delete(e.code));
  addEventListener('blur',()=>{resetInput();save(true);});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){resetInput();save(true);}lastTime=0;});
  const use=$('use');
  use.addEventListener('pointerdown',e=>{e.preventDefault();if(!playable())return;use.setPointerCapture(e.pointerId);actionHeld=true;sound.init();});
  const stopUse=e=>{actionHeld=false;use.classList.remove('pressed');};
  use.addEventListener('pointerup',stopUse);use.addEventListener('pointercancel',stopUse);use.addEventListener('lostpointercapture',stopUse);
  const joy=$('joystick');
  const moveJoy=e=>{const r=joy.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2),y=(e.clientY-r.top-r.height/2),max=r.width*.35,len=Math.hypot(x,y),ratio=Math.min(1,max/Math.max(.001,len));joystick.set(x*ratio/max,y*ratio/max);$('stick').style.transform=`translate(${x*ratio}px,${y*ratio}px)`;};
  joy.addEventListener('pointerdown',e=>{if(!playable())return;e.preventDefault();joystickPointer=e.pointerId;joy.setPointerCapture(e.pointerId);moveJoy(e);});
  joy.addEventListener('pointermove',e=>{if(e.pointerId===joystickPointer)moveJoy(e);});
  const stopJoy=e=>{if(e.pointerId===joystickPointer){joystickPointer=null;joystick.set(0,0);$('stick').style.transform='';}};
  joy.addEventListener('pointerup',stopJoy);joy.addEventListener('pointercancel',stopJoy);joy.addEventListener('lostpointercapture',stopJoy);
  addEventListener('pagehide',()=>save(true));
  // Merge other tabs without echo saves or resetting a player on time-only updates.
  addEventListener('storage',e=>{
    if(e.key!==KEY||!e.newValue||!scene)return;
    try{
      const oldKey=game.plan.key,oldDone=new Set(game.done),oldBag=new Set(game.bag);
      focus?.stop();
      game.state.pose={key:oldKey,x:position.x,z:position.z,yaw,pitch};
      const incoming=W.sanitize(JSON.parse(e.newValue));
      const merged=mergeStates(game.state,incoming);
      game.replaceState(merged);
      if(game.plan.key!==oldKey){
        loadZone(game.state.stage,game.state.zone,{restore:true});
        toast('別タブの進行を取り込んだ');
        return;
      }
      let changedVisual=false;
      for(const id of game.done)if(!oldDone.has(id)){scene.removeTask(id);changedVisual=true;}
      for(const id of oldBag)if(!game.bag.includes(id)&&!game.done.has(id))scene.setTaskVisible(id,true);
      for(const [id,progress] of Object.entries(game.record.work))scene.setTaskProgress(+id,progress);
      helperSystem?.refresh();syncBag();refreshHUD();updateToolbar();
      if(focus?.active){if(game.done.has(focus.task.id))focus.refresh();else if(!game.available(focus.task))focus.close();else focus.refresh();}
      if(changedVisual)toast('別タブの進行を取り込んだ');
    }catch{}
  });
  new ResizeObserver(()=>scene.resize()).observe($('view'));
}
function bindUI(){
  const editable=target=>target instanceof Element&&target.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"])');
  const playSurface=target=>target instanceof Element&&target.closest('#app,#precisionOverlay,#modal button');
  // Browser selection and native long-press menus must not take over a cleaning hold.
  // Save fields retain their normal selection, paste and context-menu behaviour.
  for(const event of ['selectstart','dragstart','contextmenu']){
    document.addEventListener(event,e=>{if(playSurface(e.target)&&!editable(e.target))e.preventDefault();},true);
  }
  document.addEventListener('pointerdown',e=>{
    if(playSurface(e.target)&&!editable(e.target)){
      const selection=window.getSelection();
      if(selection&&!selection.isCollapsed)selection.removeAllRanges();
    }
  },true);
  $('toolbar').innerHTML=W.TOOLS.map((t,i)=>`<button data-tool="${t.id}" aria-label="${t.name}" aria-pressed="false"><kbd>${i+1}</kbd>${icon(t.id)}<small>${t.name}</small></button>`).join('');
  $('toolbar').onclick=e=>{const b=e.target.closest('[data-tool]');if(b)setTool(b.dataset.tool);};
  $('helpersBtn').onclick=() =>openModal('helpers');$('crewManage').onclick=()=>openModal('helpers');
  $('contractsBtn').onclick=()=>openModal('contracts');$('shopBtn').onclick=()=>openModal('shop');$('saveBtn').onclick=()=>openModal('save');$('settingsBtn').onclick=()=>openModal('settings');$('menuBtn').onclick=()=>openModal('contracts');
  $('closeModal').onclick=closeModal;
  $('modal').addEventListener('click',e=>{if(e.target===$('modal'))closeModal();});
  $('modal').addEventListener('keydown',e=>{
    if(e.key!=='Tab')return;
    const focusables=Array.from($('modal').querySelectorAll('button:not(:disabled),a,input:not([hidden]),select,textarea,summary')).filter(x=>x.offsetParent!==null),first=focusables[0],last=focusables.at(-1);
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
  });
  $('modalNav').onclick=e=>{const b=e.target.closest('[data-page]');if(b)openModal(b.dataset.page);};
  $('modalBody').addEventListener('click',e=>{
    const hire=e.target.closest('[data-hire-helper]');
    if(hire&&!hire.disabled){const r=game.hireHelper(hire.dataset.hireHelper);if(r.ok){helperSystem.refresh();save(true);refreshHUD();renderHelpers();sound.cue('drop');toast('新しいヘルパーを雇った。メニューを閉じると手伝い始める。',3500);}else toast(r.error);}
    const c=e.target.closest('[data-contract]');if(c&&!c.disabled){const s=+c.dataset.contract;const z=W.STAGES[s].zones.findIndex((_,i)=>{const p=W.progress(game.state,s,i);return p.done<p.total;});closeModal();loadZone(s,Math.max(0,z));}
    const u=e.target.closest('[data-upgrade]');if(u&&!u.disabled){const r=game.upgrade(u.dataset.upgrade);if(r.ok){save();renderShop();refreshHUD();updateToolbar();syncBag();sound.cue('drop');}else toast(r.error||'コインが足りない');}
  });
  $('areaList').onclick=e=>{const b=e.target.closest('[data-zone]');if(b)loadZone(game.state.stage,+b.dataset.zone);};
  $('panelBtn').onclick=()=>{$('sidebar').classList.toggle('open');resetInput();releasePointer();};
  $('findBtn').onclick=()=>findWork();$('quickFind').onclick=()=>findWork();$('dropBtn').onclick=dropBag;
  $('bagSlots').onclick=e=>{const b=e.target.closest('[data-bin-guide]');if(b){setTool('hand');findWork(b.dataset.binGuide);}};
  $('cargoGuide').onclick=()=>findWork('bulk');
  $('beforeBtn').onclick=toggleBefore;$('mapBtn').onclick=()=>$('mapCard').hidden=!$('mapCard').hidden;
  $('dismissGuide').onclick=()=>{game.state.tutorial=true;$('guide').hidden=true;save();};
  $('startBtn').onclick=()=>{started=true;paused=false;$('startOverlay').hidden=true;sound.init();if(!touchMode)requestPointer();toast(game.done.size?'前回の続きから。次の場所をきれいにしよう':'まずは、近くのゴミを拾ってみよう',4000);if(loadError)setTimeout(()=>toast(loadError),4500);};
  $('mouseHint').onclick=()=>requestPointer();
}
function fatalError(error){
  fatal=true;resetInput();releasePointer();save(true);console.error('DEEP CLEAN:',error);
  $('startOverlay').hidden=false;
  $('startBtn').disabled=false;$('startBtn').textContent='再読み込みする';$('startBtn').onclick=()=>location.reload();
  $('startTips').textContent='3D画面を開始できなかった。ブラウザのWebGLを有効にして、もう一度読み込んでね。保存済みの進行は残っている。';
}
async function boot(){
  try{
    document.body.classList.toggle('touch',touchMode);
    scene=new CleaningScene($('view'),{quality:game.state.quality});
    focus=new PrecisionClean({game,icon,onTool:setTool,onWork:(r,task)=>{
      scene.setTaskProgress(task.id,r.progress);
      if(r.completed){scene.removeTask(task.id);sound.cue('clean');changed(r);}else save();
    },onClose:()=>{resetInput();clickCooldown=.25;updateAim();scene.renderer.domElement.focus({preventScroll:true});},
    onSave:()=>save(true),onSound:(working,tool)=>{if(working)sound.init();sound.working(working,tool);},onNext:()=>findWork()});
    bindUI();rapid=new RapidClean({view:$('view'),game,scene,player:()=>position,started:()=>started,paused:()=>paused||focus?.active,toast,sound,sync:()=>{syncBag();refreshHUD();},onChange:changed,save:()=>save()});loadZone(game.state.stage,game.state.zone,{restore:true});bindInput();
    $('startBtn').disabled=false;$('startBtn').textContent=Object.values(game.state.records).some(r=>r.done.length)?'続きから掃除する':'大掃除をはじめる';
    $('startStats').textContent=`12 ステージ / 75 エリア / ${num(W.stageTotals.reduce((a,b)=>a+b,0))} の作業`;
    scene.renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();fatalError(new Error('WebGL context lost'));});
    requestAnimationFrame(frame);
    setInterval(()=>{if(started&&!fatal)save();},12000);
    // Introspection is intentionally available only on local development hosts.
    if(['localhost','127.0.0.1','[::1]'].includes(location.hostname)){
      globalThis.__deepClean={game,scene,focus,helperSystem,loadZone,openFocus,syncCargo,save:()=>save(true),setTool,findWork,get target(){return target;},get position(){return position;},aimAt,refreshHUD,syncBag,get paused(){return paused;},setPose(x,z,y,p){position.set(x,1.7,z);yaw=y;pitch=p;scene.camera.position.copy(position);scene.camera.rotation.set(pitch,yaw,0,'YXZ');scene.camera.updateMatrixWorld();},work:working,showCompletion,openModal,closeModal};
    }
    document.documentElement.dataset.ready='true';
  }catch(error){fatalError(error);}
}
boot();
