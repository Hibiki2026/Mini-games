import * as T from '../deep-clean/vendor/three.module.js';
import { makeYard, laneMark, makeTruck, makeBox, block, sign } from './yard.js?v=2';
import { beltNetwork } from './belts.js?v=2';

const el=id=>document.getElementById(id);
const canvas=el('yard');
const saveKey='workshop03:full-load-rush:v1';
const v=(x,z)=>new T.Vector2(x,z);
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const smooth=n=>1-(1-n)**3;
const feeder=v(-7.55,5.25);
const secondLaneAt=2;
const maxLoose=14;
const colors=[0xbb8049,0xd09559,0xe5ab62,0xac6a3f];
let saved={};
try{saved=JSON.parse(localStorage.getItem(saveKey)||'{}')||{};}catch{}
let shipped=Number.isSafeInteger(saved.shipped)&&saved.shipped>=0?saved.shipped:0;
let mode='throw', soundOn=saved.sound!==false, audio;
let now=0, lastShip=-100, combo=0, calloutTimeout=0;
let routes=[], nextFeed=0, feedIndex=0, ambientTime=0;
let hand=null, pointers=new Map();
const boxes=[];
const activeTrucks=[];
const departures=[];
const sparks=[];
const cameraGoal={focus:new T.Vector3(),yaw:0,zoom:1,tilt:.86};
let viewChanged=false;

let yard;
try{yard=makeYard(canvas);}catch{
  el('failure').hidden=false;
}
if(yard) start();

function start(){
  const {scene,camera,renderer}=yard;
  const lanes=[-3.25,4.35].map((x,i)=>{
    const name=i===0?'A':'B';
    const mark=laneMark(scene,x,'DOCK '+name);
    const status=document.createElement('div');
    status.className='lane';
    status.innerHTML='レーン '+name+' <b></b>';
    el('lanes').append(status);
    return {x,name,i,mark,status,inlet:v(x,-1.48),cycle:0,spawnAt:0,truck:null,restockAt:0};
  });
  const source=new T.Group();
  source.position.set(feeder.x,0,feeder.y);
  scene.add(source);
  block(source,0,.1,0,1.1,.18,1.04,0x2e4540);
  block(source,0,.21,0,.9,.08,.82,0xc9a55d);
  for(const x of [-.47,.47]) block(source,x,.34,0,.08,.28,.91,0x506d61);
  const feederLamp=block(source,0,.32,.34,.29,.13,.14,0x83f3b2);
  sign(source,'供給口',0,.95,1.48,.49,'#e9f2c4');
  const glow=new T.Mesh(new T.RingGeometry(.59,.66,32),new T.MeshBasicMaterial({color:0xffd367,transparent:true,side:T.DoubleSide,opacity:.75}));
  glow.rotation.x=-Math.PI/2;
  glow.position.y=.026;
  scene.add(glow);
  const aim=new T.Mesh(new T.RingGeometry(.32,.41,24),new T.MeshBasicMaterial({color:0xffd16b,transparent:true,side:T.DoubleSide,opacity:.95}));
  aim.rotation.x=-Math.PI/2;
  aim.visible=false;
  scene.add(aim);
  const belt=beltNetwork(scene,lanes,feeder,changedBelt,source);

  function persist(){
    try{localStorage.setItem(saveKey,JSON.stringify({shipped,sound:soundOn,belts:belt.serialize()}));}catch{}
  }

  function layoutFor(lane){
    const design=Math.floor((shipped+lane.i*2)/2)%3;
    if(lane.i===0&&shipped<2){
      return {width:2.82,length:3.05,slots:[
        {x:-.62,z:-2.16,kind:'normal'},{x:.62,z:-2.16,kind:'normal'},{x:0,z:-.83,kind:'small'}]};
    }
    if(design===0)return {width:3.36,length:3.05,slots:[
      {x:-.77,z:-2.1,kind:'heavy'},{x:.73,z:-2.1,kind:'normal'},{x:-.65,z:-.8,kind:'normal'},{x:.68,z:-.66,kind:'small'}]};
    if(design===1)return {width:2.65,length:3.65,slots:[
      {x:0,z:-2.74,kind:'heavy'},{x:-.57,z:-1.47,kind:'normal'},{x:.56,z:-1.41,kind:'small'},{x:0,z:-.55,kind:'small'}]};
    return {width:3.4,length:3.6,slots:[
      {x:-.8,z:-2.61,kind:'heavy'},{x:.76,z:-2.6,kind:'heavy'},{x:0,z:-1.4,kind:'normal'},
      {x:-.73,z:-.57,kind:'small'},{x:.72,z:-.57,kind:'small'}]};
  }

  const specs={
    normal:{w:1.04,d:.91,h:.75,mass:1},
    heavy:{w:1.27,d:1.04,h:.91,mass:1.65},
    small:{w:.69,d:.65,h:.58,mass:.61}
  };
  const starterOffsets=[[-.04,.48],[.04,1.51],[-.025,2.48]];
  const reserveOffsets=[[-1.32,1.65],[.95,2.07],[-.96,3.54],[.48,3.49],[1.53,3.32]];
  function createBox(kind,at,lane,state='floor'){
    const spec=specs[kind];
    const m=makeBox(spec.w,spec.d,spec.h,kind==='small'?colors[2]:kind==='heavy'?colors[3]:colors[boxes.length%2]);
    const shadow=block(scene,at.x,.023,at.y,spec.w*.96,.017,spec.d*.83,0x737d6e);
    const box={...spec,kind,group:m,shadow,pos:at.clone(),origin:at.clone(),vel:v(0,0),y:0,vy:0,
      angle:(boxes.length%3-1)*.085,lane,state,slot:null,lastMotion:now,catchUntil:-1,flight:0};
    scene.add(m);
    boxes.push(box);
    return box;
  }

  function removeBox(box){
    box.group.removeFromParent();
    box.shadow.removeFromParent();
    const index=boxes.indexOf(box);
    if(index>=0)boxes.splice(index,1);
  }

  function addTruck(lane,initial=false){
    const design=layoutFor(lane);
    const model=makeTruck(design.width,design.length,lane.i?0x539398:0xd48648);
    const truck={...design,...model,lane,arrive:initial?null:now,done:false};
    truck.group.position.set(lane.x,0,lane.inlet.y+(initial?0:-4.5));
    scene.add(truck.group);
    lane.truck=truck;
    lane.cycle++;
    lane.restockAt=now+.12;
    activeTrucks.push(truck);
    if(initial)stock(lane);
    updateHud();
  }

  function stock(lane){
    if(!lane.truck||lane.truck.done)return;
    const waiting=boxes.filter(b=>b.lane===lane&&['floor','held','flight'].includes(b.state));
    const handled=b=>b.state!=='floor';
    waiting.sort((a,b)=>Number(handled(b))-Number(handled(a)));
    const needed=lane.truck.slots.filter(slot=>!slot.box).map(slot=>slot.kind);
    for(const b of waiting){
      const index=needed.indexOf(b.kind);
      if(index>=0)needed.splice(index,1);
      else if(!handled(b))removeBox(b);
    }
    const offsets=lane.i===0&&shipped<2?starterOffsets:reserveOffsets;
    for(const kind of needed){
      if(boxes.filter(b=>b.state==='floor').length>=maxLoose)break;
      const place=offsets.find(([x,z])=>!boxes.some(b=>['floor','held','flight'].includes(b.state)&&b.pos.distanceTo(v(lane.x+x,z))<.84));
      if(!place)break;
      createBox(kind,v(lane.x+place[0],place[1]),lane);
    }
  }

  function updateHud(){
    el('shipped').textContent=String(shipped).padStart(2,'0');
    for(const lane of lanes){
      lane.status.hidden=!lane.mark.visible;
      if(!lane.mark.visible)continue;
      const truck=lane.truck;
      lane.status.querySelector('b').textContent=truck
        ?truck.slots.filter(s=>s.box).length+' / '+truck.slots.length
        :'入庫中';
    }
  }

  function changedBelt(write){
    routes=belt.routesToTrucks();
    for(const box of boxes.filter(b=>b.state==='belt')){
      if(!routes.some(route=>route.lane===box.route.lane&&route.points.length===box.route.points.length&&
        route.points.every((point,i)=>point.distanceTo(box.route.points[i])<.025)))removeBox(box);
    }
    el('reverse').disabled=!belt.selected;
    el('undo').disabled=!belt.canUndo;
    belt.setActive(mode==='belt');
    if(write)persist();
    setHint();
  }

  function setHint(message){
    el('hint').textContent=message??(mode==='belt'
      ? routes.length?'接続済み · ベルトをタップして選択':'供給口からレーンへ、床をなぞる'
      :'');
  }

  function setMode(value){
    abortHand();
    mode=value;
    canvas.dataset.mode=value;
    for(const id of ['throw','belt'])el(id).setAttribute('aria-pressed',String(id===value));
    belt.setActive(mode==='belt');
    if(!viewChanged)cameraHome();
    setHint();
  }

  function enableLanes(){
    lanes[1].mark.visible=shipped>=secondLaneAt;
    if(lanes[1].mark.visible&&!lanes[1].truck&&lanes[1].cycle===0)addTruck(lanes[1],true);
  }

  function note(type){
    if(!soundOn||!audio||audio.state!=='running')return;
    const ctx=audio;
    const schedule=type==='ship'?[[95,0,.15,'triangle'],[137,.08,.21,'triangle'],[450,0,.055,'square']]
      :type==='load'?[[150,0,.09,'triangle'],[320,.015,.045,'sine']]
      :[[110,0,.055,'triangle']];
    for(const [freq,delay,length,wave] of schedule){
      const oscillator=ctx.createOscillator(), gain=ctx.createGain(), startAt=ctx.currentTime+delay;
      oscillator.type=wave;
      oscillator.frequency.setValueAtTime(freq,startAt);
      oscillator.frequency.exponentialRampToValueAtTime(freq*.68,startAt+length);
      gain.gain.setValueAtTime(type==='ship'?.09:.05,startAt);
      gain.gain.exponentialRampToValueAtTime(.001,startAt+length);
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start(startAt);
      oscillator.stop(startAt+length);
    }
  }

  function wakeAudio(){
    if(!soundOn)return;
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    try{
      audio??=new Audio();
      if(audio.state==='suspended')audio.resume().catch(()=>{});
    }catch{}
  }

  function announce(text){
    const panel=el('callout');
    panel.textContent=text;
    panel.classList.remove('show');
    void panel.offsetWidth;
    panel.classList.add('show');
    clearTimeout(calloutTimeout);
    calloutTimeout=setTimeout(()=>panel.classList.remove('show'),1200);
  }

  function burst(at,tint,count){
    for(let i=0;i<count;i++){
      const a=Math.random()*Math.PI*2;
      const speed=1.7+Math.random()*4;
      const mesh=block(scene,at.x,.9,at.y,.10,.10,.10,tint);
      sparks.push({mesh,v:new T.Vector3(Math.cos(a)*speed,2+Math.random()*3,Math.sin(a)*speed),until:now+.28+Math.random()*.32});
    }
  }

  function dispatch(truck,last){
    const {lane}=truck;
    truck.done=true;
    truck.leave=now;
    activeTrucks.splice(activeTrucks.indexOf(truck),1);
    departures.push(truck);
    lane.truck=null;
    lane.spawnAt=now+.53;
    shipped++;
    combo=now-lastShip<13?combo+1:1;
    lastShip=now;
    const perfect=last.kind==='small'&&truck.slots.some(s=>s.kind!=='small');
    const label=perfect?'パーフェクト！':'満載・出荷！';
    announce(combo>1?label+'  ×'+combo:label);
    burst(lane.inlet,0xffcf67,18);
    note('ship');
    enableLanes();
    changedBelt(true);
    updateHud();
  }

  function freeSlot(truck,kind,p){
    return truck.slots.filter(s=>!s.box&&s.kind===kind).sort((a,b)=>
      Math.hypot(p.x-truck.lane.x-a.x,p.y-truck.lane.inlet.y-a.z)-
      Math.hypot(p.x-truck.lane.x-b.x,p.y-truck.lane.inlet.y-b.z))[0];
  }

  function loadBox(box,truck,slot){
    const end=v(truck.lane.x+slot.x,truck.lane.inlet.y+slot.z);
    slot.box=box;
    box.slot=slot;
    box.state='loading';
    box.shadow.visible=false;
    box.loadFrom=box.pos.clone();
    box.loadY=box.y;
    box.since=now;
    box.end=end;
    box.truck=truck;
    box.vel.set(0,0);
    note('load');
    updateHud();
  }

  function attemptLoad(box,previous){
    if(box.vel.lengthSq()<.035&&box.state!=='flight')return;
    for(const truck of activeTrucks){
      const {lane,width,length}=truck;
      const slot=freeSlot(truck,box.kind,box.pos);
      if(!slot)continue;
      const across=Math.abs(box.pos.x-lane.x);
      const delta=box.pos.y-lane.inlet.y;
      const floorCapture=box.vel.y<-.42&&delta<.23&&previous.y>=lane.inlet.y-.46&&across<width*.5+.28;
      const landedAbove=delta<.30&&delta>-length-.42&&across<width*.5+.62&&box.y<1.8;
      if(floorCapture||((box.state==='flight'||now<box.catchUntil)&&landedAbove)){
        loadBox(box,truck,slot);
        return;
      }
    }
  }

  function launch(box,to,gestureLength){
    const offset=to.clone().sub(box.origin);
    const length=offset.length();
    if(gestureLength<.16||length<.12){
      box.state='floor';
      box.pos.copy(box.origin);
      box.y=0;
      return;
    }
    const at=box.origin.clone();
    const candidate=activeTrucks
      .map(truck=>({truck,d:Math.abs(to.x-truck.lane.x)+Math.max(0,to.y-truck.lane.inlet.y-.2)*.95}))
      .sort((a,b)=>a.d-b.d)[0];
    const near=candidate?.d<2.05&&to.y<-.63&&to.y>candidate.truck.lane.inlet.y-candidate.truck.length-1.1;
    const aimPoint=near?v(
      clamp(to.x,candidate.truck.lane.x-candidate.truck.width*.49,candidate.truck.lane.x+candidate.truck.width*.49),
      Math.min(to.y,candidate.truck.lane.inlet.y-.29)
    ):null;
    if(aimPoint&&!freeSlot(candidate.truck,box.kind,to)){
      box.state='floor';
      box.pos.copy(box.origin);
      box.y=0;
      return;
    }
    const direction=(aimPoint||to).clone().sub(at);
    const speed=clamp(5.8+length*2.6,6.1,20.5)/Math.sqrt(box.mass);
    box.pos.copy(at);
    box.vel.copy(direction.normalize().multiplyScalar(speed));
    box.y=.23;
    box.vy=near?4.0:3.0;
    box.flight=near?.66:.61;
    box.catchUntil=now+.9;
    box.lastMotion=now;
    box.state='flight';
    note('throw');
  }

  function moveCargo(dt){
    const dynamic=boxes.filter(b=>b.state==='flight'||b.state==='floor');
    for(const box of dynamic){
      if(box.state==='floor'&&box.vel.lengthSq()<.005){
        if(box.pos.distanceTo(box.origin)>1.05&&now-box.lastMotion>.17){
          const safe=box.pos.x>-9.45&&box.pos.x<9.45&&box.pos.y>-.55&&box.pos.y<7.1;
          if(!safe){box.pos.copy(box.origin);box.vel.set(0,0);}
        }
        continue;
      }
      const previous=box.pos.clone();
      box.pos.addScaledVector(box.vel,dt);
      const glide=now<box.catchUntil?1.4:2.65;
      box.vel.multiplyScalar(Math.exp(-dt*(box.state==='flight'?.53:glide)));
      box.angle+=clamp(box.vel.x*.044,-.6,.6)*dt;
      if(box.state==='flight'){
        box.y=Math.max(0,box.y+box.vy*dt);
        box.vy-=15.2*dt;
        box.flight-=dt;
        if(box.y===0&&box.flight<=0)box.state='floor';
      }
      attemptLoad(box,previous);
      const behindDock=box.pos.y < -3.4 && now-box.lastMotion>.96;
      if(behindDock||Math.abs(box.pos.x)>10||box.pos.y>8.4||box.pos.y<-8.6){
        box.pos.copy(box.origin);
        box.vel.set(0,0);
        box.y=0;
        box.state='floor';
      }
    }
    for(let i=0;i<dynamic.length;i++)for(let j=i+1;j<dynamic.length;j++){
      const a=dynamic[i],b=dynamic[j];
      if(a.state==='loading'||b.state==='loading'||Math.abs(a.y-b.y)>.69)continue;
      if(a.vel.lengthSq()+b.vel.lengthSq()<.03)continue;
      const dx=b.pos.x-a.pos.x,dz=b.pos.y-a.pos.y,distance=Math.hypot(dx,dz);
      const clearance=(Math.min(a.w,a.d)+Math.min(b.w,b.d))*.48;
      if(distance>=clearance||distance<.0001)continue;
      const axis=v(dx/distance,dz/distance);
      const overlap=clearance-distance;
      a.pos.addScaledVector(axis,-overlap*.51);
      b.pos.addScaledVector(axis,overlap*.51);
      const approach=a.vel.clone().sub(b.vel).dot(axis);
      if(approach<=0)continue;
      const impulse=approach*1.25/(1/a.mass+1/b.mass);
      a.vel.addScaledVector(axis,-impulse/a.mass);
      b.vel.addScaledVector(axis,impulse/b.mass);
      a.catchUntil=b.catchUntil=now+.75;
      a.lastMotion=b.lastMotion=now;
      if(approach>2.4)note('throw');
    }
  }

  function lineFeed(dt){
    let transporting=boxes.filter(b=>b.state==='belt');
    if(routes.length&&now>=nextFeed&&transporting.length<10){
      for(let i=0;i<routes.length;i++){
        const route=routes[(feedIndex+i)%routes.length];
        const truck=route.lane.truck;
        if(!truck)continue;
        const slot=truck.slots.find(s=>!s.box&&!transporting.some(b=>b.route.lane===route.lane&&b.planned===s));
        if(!slot)continue;
        const box=createBox(slot.kind,feeder,route.lane,'belt');
        box.route=route;
        box.planned=slot;
        box.segment=1;
        box.y=.15;
        nextFeed=now+.66;
        feedIndex=(feedIndex+i+1)%routes.length;
        transporting.push(box);
        break;
      }
    }
    for(const box of transporting){
      const {points,lane}=box.route;
      let step=dt*5.35;
      while(step>0&&box.segment<points.length){
        const to=points[box.segment];
        const delta=to.clone().sub(box.pos);
        const distance=delta.length();
        if(distance>.001)box.angle=Math.atan2(delta.x,delta.y);
        if(distance<=step){
          box.pos.copy(to);
          step-=distance;
          box.segment++;
        }else{
          box.pos.addScaledVector(delta,step/distance);
          step=0;
        }
      }
      if(box.segment<points.length)continue;
      const truck=lane.truck;
      if(!truck)continue;
      const slot=freeSlot(truck,box.kind,box.pos);
      if(slot)loadBox(box,truck,slot);
      else removeBox(box);
    }
  }

  function cameraHome(){
    const full=shipped>=secondLaneAt;
    cameraGoal.focus.set(full?-.85:mode==='belt'?-3.65:-2.6,0,full?-.85:mode==='belt'?-.77:-1.32);
    cameraGoal.yaw=.39;
    cameraGoal.tilt=.92;
    cameraGoal.zoom=1;
    viewChanged=false;
    updateCamera();
  }

  function updateCamera(){
    const {focus,yaw,tilt,zoom}=cameraGoal;
    const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);
    const full=shipped>=secondLaneAt;
    const halfWidth=full?10.25:mode==='belt'?6.8:5.45;
    const size=Math.max(6.15,halfWidth/aspect)/zoom;
    camera.left=-size*aspect;
    camera.right=size*aspect;
    camera.top=size;
    camera.bottom=-size;
    camera.position.set(focus.x+19*Math.cos(tilt)*Math.sin(yaw),19*Math.sin(tilt),focus.z+19*Math.cos(tilt)*Math.cos(yaw));
    camera.lookAt(focus);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  const ray=new T.Raycaster();
  const plane=new T.Plane(new T.Vector3(0,1,0),0);
  function world(x,y,height=0){
    const rect=canvas.getBoundingClientRect();
    ray.setFromCamera(v(2*(x-rect.left)/rect.width-1,1-2*(y-rect.top)/rect.height),camera);
    plane.constant=-height;
    const hit=ray.ray.intersectPlane(plane,new T.Vector3());
    return hit?v(hit.x,hit.z):null;
  }

  function boxAt(x,y){
    const rect=canvas.getBoundingClientRect();
    ray.setFromCamera(v(2*(x-rect.left)/rect.width-1,1-2*(y-rect.top)/rect.height),camera);
    const pickable=boxes.filter(b=>b.state==='floor'||b.state==='flight');
    const rayHits=ray.intersectObjects(pickable.map(b=>b.group),true);
    if(rayHits.length)return pickable.find(b=>b.group===rayHits[0].object.parent);
    let nearest=null,distance=.65;
    const p=world(x,y,.42);
    if(p)for(const b of pickable){
      const d=b.pos.distanceTo(p);
      if(d<distance){nearest=b;distance=d;}
    }
    return nearest;
  }

  function abortHand(){
    if(hand?.kind==='box'){
      hand.box.pos.copy(hand.box.origin);
      hand.box.state='floor';
      hand.box.y=0;
    }
    belt.cancel();
    aim.visible=false;
    hand=null;
    canvas.dataset.dragging='false';
  }

  function touchPair(){
    const [a,b]=pointers.values();
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)};
  }

  function rotate(dx,dy){
    viewChanged=true;
    cameraGoal.yaw-=dx*.007;
    cameraGoal.tilt=clamp(cameraGoal.tilt+dy*.005,.46,1.34);
    updateCamera();
  }

  function pan(from,to){
    const before=world(from.x,from.y);
    const after=world(to.x,to.y);
    if(!before||!after)return;
    viewChanged=true;
    cameraGoal.focus.x=clamp(cameraGoal.focus.x+before.x-after.x,-13,13);
    cameraGoal.focus.z=clamp(cameraGoal.focus.z+before.y-after.y,-12,13);
    updateCamera();
  }

  function zoom(step,pivot){
    const before=world(pivot.x,pivot.y);
    cameraGoal.zoom=clamp(cameraGoal.zoom*step,.64,2.7);
    updateCamera();
    const after=world(pivot.x,pivot.y);
    if(before&&after){
      cameraGoal.focus.x=clamp(cameraGoal.focus.x+before.x-after.x,-13,13);
      cameraGoal.focus.z=clamp(cameraGoal.focus.z+before.y-after.y,-12,13);
      viewChanged=true;
      updateCamera();
    }
  }

  canvas.addEventListener('pointerdown',event=>{
    if(event.pointerType==='mouse'&&event.button!==0&&event.button!==2)return;
    const {pointerId:id,clientX:x,clientY:y}=event;
    event.preventDefault();
    wakeAudio();
    canvas.setPointerCapture(id);
    pointers.set(id,{x,y});
    if(pointers.size>=2){
      abortHand();
      hand={kind:'camera',pair:touchPair()};
      return;
    }
    const floor=world(x,y);
    if(event.button===2||!floor){
      hand={kind:'rotate',id};
    }else if(mode==='belt'){
      belt.start(floor);
      hand={kind:'belt',id};
    }else{
      const box=boxAt(x,y);
      if(box){
        box.origin.copy(box.pos);
        box.vel.set(0,0);
        box.state='held';
        box.y=.46;
        hand={kind:'box',id,box,start:floor,last:floor,offset:box.pos.clone().sub(floor)};
        canvas.dataset.dragging='true';
      }else hand={kind:'rotate',id};
    }
  });

  canvas.addEventListener('pointermove',event=>{
    const {pointerId:id,clientX:x,clientY:y}=event;
    const last=pointers.get(id);
    if(!last)return;
    pointers.set(id,{x,y});
    if(!hand)return;
    if(hand.kind==='camera'){
      if(pointers.size<2)return;
      const pair=touchPair();
      pan(hand.pair,pair);
      if(hand.pair.d>0&&pair.d>0)zoom(pair.d/hand.pair.d,pair);
      hand.pair=pair;
      return;
    }
    if(hand.kind==='rotate'){
      rotate(x-last.x,y-last.y);
      return;
    }
    const floor=world(x,y);
    if(!floor)return;
    if(hand.kind==='belt'){
      belt.move(floor);
      return;
    }
    const {box,offset}=hand;
    hand.last=floor;
    box.pos.copy(floor).add(offset);
    aim.position.set(box.pos.x,.042,box.pos.y);
    aim.visible=true;
  });

  function release(event,cancelled){
    const {pointerId:id,clientX:x,clientY:y}=event;
    if(!pointers.delete(id))return;
    if(hand?.kind==='camera'){
      if(pointers.size>=2)hand.pair=touchPair();
      else if(!pointers.size)abortHand();
      return;
    }
    if(cancelled){
      abortHand();
      return;
    }
    const p=world(x,y);
    if(hand?.kind==='box'){
      const end=p||hand.last;
      launch(hand.box,end.clone().add(hand.offset),end.distanceTo(hand.start));
    }else if(hand?.kind==='belt'&&p){
      if(belt.finish(p)===false)setHint('赤いルートは置けません');
    }
    hand=null;
    aim.visible=false;
    canvas.dataset.dragging='false';
  }

  canvas.addEventListener('pointerup',e=>release(e,false));
  canvas.addEventListener('pointercancel',e=>release(e,true));
  canvas.addEventListener('lostpointercapture',e=>release(e,true));
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();
    zoom(Math.exp(-clamp(e.deltaY,-120,120)*.0028),{x:e.clientX,y:e.clientY});
  },{passive:false});
  window.addEventListener('blur',()=>{
    abortHand();
    pointers.clear();
  });

  el('throw').onclick=()=>setMode('throw');
  el('belt').onclick=()=>setMode('belt');
  el('reverse').onclick=()=>belt.reverse();
  el('undo').onclick=()=>belt.undo();
  el('view').onclick=cameraHome;
  el('sound').setAttribute('aria-pressed',String(soundOn));
  el('sound').onclick=()=>{
    soundOn=!soundOn;
    if(soundOn)wakeAudio();
    el('sound').setAttribute('aria-pressed',String(soundOn));
    persist();
  };

  belt.restore(saved.belts);
  lanes[1].mark.visible=false;
  addTruck(lanes[0],true);
  enableLanes();
  changedBelt(false);
  cameraHome();

  function resize(){
    const width=canvas.clientWidth, height=canvas.clientHeight;
    if(width&&height){
      renderer.setSize(width,height,false);
      updateCamera();
    }
  }
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  function animate(timestamp){
    requestAnimationFrame(animate);
    if(document.hidden){
      ambientTime=0;
      return;
    }
    const dt=ambientTime?Math.min(.047,(timestamp-ambientTime)*.001):1/60;
    ambientTime=timestamp;
    now+=dt;
    for(const lane of lanes){
      if(!lane.mark.visible)continue;
      if(!lane.truck&&now>=lane.spawnAt)addTruck(lane);
      if(lane.truck?.arrive!==null&&lane.truck){
        const t=clamp((now-lane.truck.arrive)/.29,0,1);
        lane.truck.group.position.z=lane.inlet.y-4.5*(1-smooth(t));
      }
      if(lane.truck&&lane.restockAt&&now>=lane.restockAt){
        lane.restockAt=0;
        stock(lane);
      }
    }
    const steps=Math.max(1,Math.ceil(dt/(1/120)));
    for(let i=0;i<steps;i++)moveCargo(dt/steps);
    lineFeed(dt);

    for(const box of boxes){
      if(box.state==='loading'){
        const t=clamp((now-box.since)/.19,0,1);
        box.pos.copy(box.loadFrom).lerp(box.end,smooth(t));
        box.y=T.MathUtils.lerp(box.loadY,.78,smooth(t))+Math.sin(Math.PI*t)*.29;
        box.angle*=.7;
        if(t===1){
          box.state='stowed';
          const truck=box.truck;
          if(!truck.done&&truck.slots.every(s=>s.box?.state==='stowed'))dispatch(truck,box);
        }
      }
      const offset=box.truck?box.truck.group.position.z-box.truck.lane.inlet.y:0;
      box.group.position.set(box.pos.x,box.y,box.pos.y+offset);
      box.group.rotation.set(box.state==='flight'?-box.vy*.047:0,box.angle,0);
      const cast=['floor','held','flight'].includes(box.state);
      box.shadow.visible=cast;
      if(cast)box.shadow.position.set(box.pos.x+.12,.025,box.pos.y-.1);
    }
    for(let i=departures.length-1;i>=0;i--){
      const truck=departures[i];
      const t=now-truck.leave;
      truck.gate.rotation.x=-Math.min(1,t*11)*Math.PI/2;
      truck.group.position.z=truck.lane.inlet.y-Math.max(0,t-.07)**1.35*28;
      if(t>=.88){
        truck.group.removeFromParent();
        for(const slot of truck.slots)removeBox(slot.box);
        departures.splice(i,1);
      }
    }
    for(let i=sparks.length-1;i>=0;i--){
      const spark=sparks[i];
      if(now>=spark.until){
        spark.mesh.removeFromParent();
        sparks.splice(i,1);
        continue;
      }
      spark.v.y-=16*dt;
      spark.mesh.position.addScaledVector(spark.v,dt);
      spark.mesh.rotation.z+=dt*6;
    }
    const guide=boxes.find(b=>b.state==='floor'&&b.lane===lanes[0]);
    glow.visible=shipped===0&&mode==='throw'&&!!guide;
    if(glow.visible){
      const aroundTruck=Math.floor(now*1.8)%2===1;
      const p=aroundTruck?lanes[0].inlet:guide.pos;
      glow.position.set(p.x,.027,p.y);
      glow.scale.setScalar(aroundTruck?1.55:1.06);
      glow.material.opacity=.52+.29*Math.sin(now*8);
    }
    feederLamp.scale.y=.10+.027*Math.sin(now*6);
    if(shipped===secondLaneAt&&!viewChanged&&cameraGoal.focus.x < -1)cameraHome();
    renderer.render(scene,camera);
  }
  requestAnimationFrame(animate);
}
