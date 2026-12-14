import {crashVisuals} from './crash-visual.js';
import {createFleet,graphFromSegments} from './road-fleet.js';
import {prefectures,vehicleChoices} from './world-data.js';
import {createCity,isInside} from './map-geometry.js?v=free15';
import {buildLandmark} from './landmarks.js?v=free14';

const $=id=>document.getElementById(id);
const place=$('prefecture'), carChoice=$('vehicle'), deformation=$('carDamage'), driveMode=$('driveMode');
const driveModes={normal:'通常',drift:'ドリフト',unlimited:'速度リミッターなし'};
for(const [i,[pref]] of prefectures.entries())place.add(new Option(pref,String(i)));
for(const [id,name] of vehicleChoices)carChoice.add(new Option(name,id));
place.value='12';
try {
  const saved=JSON.parse(localStorage.getItem('quarry-free-settings')??'{}');
  if(prefectures[saved.place])place.value=saved.place;
  if(vehicleChoices.some(car=>car[0]===saved.car))carChoice.value=saved.car;
  if(['0','.5','1','2'].includes(saved.traffic))$('trafficDensity').value=saved.traffic;
  if(saved.damage==='off')deformation.value='off';
  if(Object.hasOwn(driveModes,saved.mode))driveMode.value=saved.mode;
} catch {}
if(!place.value) place.value='12';
function showPlace() {$('landmark').textContent='出発地点 · '+prefectures[Number(place.value)][1]+'の近く';}
place.onchange=showPlace;showPlace();
$('freeForm').onsubmit=async e=>{
  e.preventDefault();
  if($('start').disabled)return;
  $('start').disabled=true;$('setupStatus').textContent='出発地点の街を準備中…';
  $('trafficLive').value=$('trafficDensity').value;const preset=Number(place.value), damage=deformation.value, drivingMode=driveMode.value;
  const vehicle=vehicleChoices.find(car=>car[0]===carChoice.value)??vehicleChoices[0];
  try {
    try{localStorage.setItem('quarry-free-settings',JSON.stringify({place:preset,car:vehicle[0],damage,mode:drivingMode,traffic:$('trafficDensity').value}));}catch{}
    const T=await import('../deep-clean/vendor/three.module.js');
    await launch(T,preset,vehicle,damage==='on',drivingMode);
  } catch(error) {
    console.error(error);
    $('setupStatus').textContent='街を起動できなかった。ネット接続と WebGL を確認して、もう一度出発して。';
    $('start').disabled=false;
  }
};

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const cross=(x,z,u,v)=>x*v-z*u;
function edgeContact(x,z,feature,radius) {
  if(x<feature.minX-radius||x>feature.maxX+radius||z<feature.minZ-radius||z>feature.maxZ+radius)return null;
  let nearest=null,min=Infinity;
  for(const ring of feature.rings)for(let i=0;i<ring.length;i++) {
    const a=ring[i],b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1],len=dx*dx+dz*dz;
    if(len<.001)continue;
    const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/len,0,1), px=a[0]+dx*t,pz=a[1]+dz*t;
    const d=(x-px)**2+(z-pz)**2;
    if(d<min){min=d;nearest={px,pz,dx,dz,len};}
  }
  if(!nearest)return null;
  const inside=isInside(x,z,feature.rings[0])&&!feature.rings.slice(1).some(ring=>isInside(x,z,ring));
  const d=Math.sqrt(min);
  if(!inside&&d>=radius)return null;
  const sign=inside?-1:1;
  return {...nearest,nx:d>.0001?(x-nearest.px)*sign/d:nearest.dz/Math.sqrt(nearest.len),
    nz:d>.0001?(z-nearest.pz)*sign/d:-nearest.dx/Math.sqrt(nearest.len),depth:radius-d*sign,feature};
}

async function launch(T,preset,vehicle,damageEnabled,drivingMode) {
  const drifting=drivingMode==='drift',unlimited=drivingMode==='unlimited';
  const [pref,landmark,lat,lon]=prefectures[preset];
  const [,name,basePaint,width,length,height,mass,baseSpeed,basePower,baseGrip]=vehicle;
  const garage=RaceGarage.get(),upgrades=garage.stats(vehicle[0]),paint=upgrades.color?Number.parseInt(upgrades.color.slice(1),16):basePaint,maxSpeed=baseSpeed*upgrades.speed,power=basePower*upgrades.power*upgrades.shift,grip=baseGrip*upgrades.grip;
  const world=$('world'), scene=new T.Scene(), camera=new T.PerspectiveCamera(65,1,.1,565);
  const lowPower=matchMedia('(pointer:coarse)').matches;
  const renderer=new T.WebGLRenderer({antialias:!lowPower,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,lowPower?1.1:1.55));
  renderer.outputColorSpace=T.SRGBColorSpace;
  const city=await createCity(T,scene,lat,lon,preset);
  const landmarkModel=buildLandmark(T,preset);scene.add(landmarkModel.root);
  city.addLandmarkCollisions(landmarkModel.collision);
  const previewLight=new T.DirectionalLight(0xffe9d2,0);
  previewLight.position.set(130,180,150);scene.add(previewLight);
  scene.background=new T.Color(0xa2cdda);
  scene.fog=new T.Fog(0xa2cdda,110,455);
  const ground=new T.Mesh(new T.PlaneGeometry(1380,1380),new T.MeshStandardMaterial({color:0x9fa997,roughness:1}));
  ground.rotation.x=-Math.PI/2;ground.position.y=-.036;scene.add(ground);
  const sky=new T.HemisphereLight(0xd8f0ff,0x86856e,2);scene.add(sky);
  const sun=new T.DirectionalLight(0xffe0b9,2.2);
  const moon=new T.DirectionalLight(0x9baee8,.25);
  scene.add(sun,sun.target,moon,moon.target);
  const celestialGeo=new T.SphereGeometry(1,18,10);
  const makeOrb=(size,color)=>{
    const mesh=new T.Mesh(celestialGeo,new T.MeshBasicMaterial({color,fog:false}));
    mesh.scale.setScalar(size);scene.add(mesh);return mesh;
  };
  const sunOrb=makeOrb(9.2,0xffe6a4), moonOrb=makeOrb(6.2,0xe4edff);
  const dayColor=new T.Color(0x9dc8de), nightColor=new T.Color(0x121f3a), duskColor=new T.Color(0xd9a088);
  const shade=new T.Color();
  function daylight(elapsed,x,z) {
    const phase=(elapsed%1200+1200)%1200, angle=phase/1200*Math.PI*2;
    const h=Math.sin(angle), c=Math.cos(angle);
    const light=clamp((h+.19)*4,0,1), dawn=clamp(1-Math.abs(h)*5,0,1);
    shade.copy(nightColor).lerp(dayColor,light).lerp(duskColor,dawn*.38);
    scene.background.copy(shade);scene.fog.color.copy(shade);
    sky.intensity=.38+light*1.62;sun.intensity=2.35*light;moon.intensity=.42*(1-light);
    sun.position.set(x+c*120,Math.max(1,h*120),z-70);sun.target.position.set(x,0,z);
    moon.position.set(x-c*90,Math.max(1,-h*90),z+75);moon.target.position.set(x,0,z);
    sunOrb.visible=h>=-.035;moonOrb.visible=h<=.015;
    sunOrb.position.set(x+c*385,h*310,z-135);moonOrb.position.set(x-c*370,-h*305,z+140);
    return {night:1-light,label:phase<600?'昼':'夜',minutes:Math.floor(phase%600/60),seconds:Math.floor(phase%60)};
  }

  const car=new T.Group();scene.add(car);
  const shell=new T.BoxGeometry(width,height,length,18,8,26), shellPositions=shell.attributes.position;
  const paintColor=new T.Color(paint), rubbed=new T.Color(0x313333), tint=new T.Color();
  const paintAttr=new T.Float32BufferAttribute(new Float32Array(shellPositions.count*3),3);
  const point=new T.Vector3();
  for(let i=0;i<shellPositions.count;i++) {
    point.fromBufferAttribute(shellPositions,i);
    const nose=Math.max(0,point.z/length*2)**1.7;
    shellPositions.setXYZ(i,point.x*(1-nose*.13),point.y+.41+height*.5-nose*.12,point.z);
    paintAttr.setXYZ(i,paintColor.r,paintColor.g,paintColor.b);
  }
  const original=shellPositions.array.slice();
  shell.setAttribute('color',paintAttr);shell.computeVertexNormals();
  car.add(new T.Mesh(shell,new T.MeshStandardMaterial({vertexColors:true,metalness:.2,roughness:.48})));
  const material=color=>new T.MeshStandardMaterial({color,roughness:.69});
  function box(w,h,l,color,x,y,z) {
    const m=new T.Mesh(new T.BoxGeometry(w,h,l),material(color));m.position.set(x,y,z);car.add(m);return m;
  }
  const cabinScale=vehicle[0]==='truck'?.34:vehicle[0]==='touring'||vehicle[0]==='compact'?.51:.39;
  const cabinZ=vehicle[0]==='truck'?length*.10:-length*.075;
  box(width*.71,.43,length*cabinScale,0x2c424b,0,height+.59,cabinZ);
  box(width*.73,.085,length*cabinScale*.84,paint,0,height+.82,cabinZ);
  if(vehicle[0]==='truck')box(width*.75,.10,length*.29,0x252b2c,0,height+.4,-length*.32);
  if(vehicle[0]==='wedge'||vehicle[0]==='coupe')box(width*.8,.09,.31,paint,0,height+.70,-length*.41);
  const tire=new T.CylinderGeometry(.37,.37,.30,12), rim=new T.CylinderGeometry(.20,.20,.314,10);
  const tireMaterial=material(0x151919), rimMaterial=material(0xaeb9b9), wheels=[];
  for(const x of [-1,1])for(const z of [-1,1]) {
    const hub=new T.Group();car.add(hub);
    hub.position.set(x*width*.47,.38,z*length*.32);
    const rubber=new T.Mesh(tire,tireMaterial), metal=new T.Mesh(rim,rimMaterial);
    rubber.rotation.z=metal.rotation.z=Math.PI/2;
    hub.add(rubber,metal);wheels.push({hub,rubber,metal,front:z>0});
  }
  for(const sign of [-1,1]) {
    box(width*.21,.109,.06,0xfff2cc,sign*width*.29,.57,length*.50);
    box(width*.20,.10,.06,0xcc342d,sign*width*.30,.58,-length*.50);
  }
  const shadow=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshBasicMaterial({
    color:0x122024,transparent:true,opacity:.24,depthWrite:false
  }));
  shadow.rotation.x=-Math.PI/2;scene.add(shadow);

  const input=new Set(), touch=new Map();
  const keys={KeyW:'gas',ArrowUp:'gas',KeyS:'brake',ArrowDown:'brake',
    KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',Space:'handbrake'};
  const down=id=>[...input].some(k=>keys[k]===id)||[...touch.values()].includes(id);
  const preventMenu=e=>e.preventDefault();world.addEventListener('contextmenu',preventMenu);
  const crashFX=crashVisuals(T,scene);
  const state={x:city.spawn.x,z:city.spawn.z,angle:city.spawn.angle,vx:0,vz:0,yaw:0,damage:0};
  let fleet=createFleet(graphFromSegments([])),fleetStamp='',trafficCount=0;
  const trafficMesh=new T.InstancedMesh(new T.BoxGeometry(1.8,1,3.8),new T.MeshStandardMaterial({color:0x87a9b6}),72);trafficMesh.frustumCulled=false;scene.add(trafficMesh);const trafficDummy=new T.Object3D();
  function trafficUpdate(dt){const roads=city.roads(),stamp=roads.length+':'+city.chunkCount()+':'+(roads[0]?.[0]?.join(',')||'')+':'+(roads.at(-1)?.[1]?.join(',')||'');if(stamp!==fleetStamp){fleetStamp=stamp;fleet=createFleet(graphFromSegments(roads),{count:36});}fleet.update(dt,{density:Number($('trafficLive')?.value||0),available:(x,z)=>city.available(x,z)&&!city.isWater(x,z)});let i=0;for(const a of fleet.actors){if(!a.active||Math.hypot(a.x-state.x,a.z-state.z)>250)continue;trafficDummy.position.set(a.x,.7,a.z);trafficDummy.rotation.y=Math.PI/2-a.angle;trafficDummy.updateMatrix();trafficMesh.setMatrixAt(i++,trafficDummy.matrix);const dx=state.x-a.x,dz=state.z-a.z,d=Math.hypot(dx,dz);if(!spotView&&d<2.8&&d>.01){state.x+=dx/d*(2.8-d)*.6;state.z+=dz/d*(2.8-d)*.6;state.vx*=.78;state.vz*=.78;}}trafficMesh.count=i;trafficMesh.instanceMatrix.needsUpdate=true;}
  let dryX=state.x,dryZ=state.z,shoreNotice=0;
  const worldMessage=$('worldMessage');
  let elapsed=0,timeOrigin=performance.now(), mode=0, shake=0, cameraInit=false, wheelSpin=0, clock=0, lastFrame=performance.now(), streamClock=0;
  const camTarget=new T.Vector3(), focus=new T.Vector3(), head=new T.Vector3();
  const markLimit=1200, markTemp=new T.Object3D();
  const marks=drifting?new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0x101216,opacity:.42,transparent:true,depthWrite:false}),markLimit):null;
  const rearTrack=[null,null];
  let markCursor=0;
  if(marks){marks.count=0;marks.frustumCulled=false;scene.add(marks);}
  function leaveMarks(forward,slip) {
    if(!marks)return;
    if(forward<5||slip<Math.max(1.5,forward*.105)){rearTrack.fill(null);return;}
    const dx=Math.cos(state.angle),dz=Math.sin(state.angle);
    for(let i=0;i<2;i++){
      const side=(i*2-1)*width*.47;
      const x=state.x-dx*length*.32-dz*side,z=state.z-dz*length*.32+dx*side;
      const before=rearTrack[i];
      if(before) {
        const sx=x-before.x,sz=z-before.z,n=Math.hypot(sx,sz);
        if(n<.34)continue;
        if(n<3.2){
          markTemp.position.set((x+before.x)*.5,.071,(z+before.z)*.5);
          markTemp.rotation.y=Math.atan2(sx,sz);markTemp.scale.set(.18,1,n+.09);markTemp.updateMatrix();
          marks.setMatrixAt(markCursor,markTemp.matrix);
          markCursor=(markCursor+1)%markLimit;marks.count=Math.min(marks.count+1,markLimit);
          marks.instanceMatrix.needsUpdate=true;
        }
      }
      rearTrack[i]={x,z};
    }
  }
  const shardBudget=lowPower?36:64, shardTemp=new T.Object3D();
  const shards=new T.InstancedMesh(new T.DodecahedronGeometry(.15,0),
    new T.MeshStandardMaterial({color:0x7d7770,roughness:.96}),shardBudget);
  shards.count=0;shards.frustumCulled=false;scene.add(shards);
  const chipSlots=Array.from({length:shardBudget},()=>({life:0}));
  let nextChip=0;
  function burst(hit,impact) {
    if(impact<6)return;
    const pieces=Math.min(lowPower?9:16,Math.ceil(impact*.52));
    for(let i=0;i<pieces;i++){
      const angle=Math.random()*Math.PI*2,speed=(1.3+Math.random()*5)*Math.min(2.5,impact*.13);
      const chip=chipSlots[nextChip++%shardBudget];
      Object.assign(chip,{x:hit.px,y:.45+Math.random()*1.2,z:hit.pz,
        vx:hit.nx*speed+Math.cos(angle)*3,vz:hit.nz*speed+Math.sin(angle)*3,
        vy:1.5+Math.random()*5,life:.48+Math.random()*.58,size:.35+Math.random()*.8});
    }
  }
  function drawChips(dt) {
    let n=0;
    for(const p of chipSlots) {
      if(p.life<=0)continue;
      p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vy-=12*dt;
      if(p.y<.07){p.y=.07;p.vy=Math.max(0,-p.vy*.21);p.vx*=.59;p.vz*=.59;}
      shardTemp.position.set(p.x,p.y,p.z);shardTemp.scale.setScalar(p.size);
      shardTemp.rotation.set(p.life*5,p.life*4,p.life*3);shardTemp.updateMatrix();
      shards.setMatrixAt(n++,shardTemp.matrix);
    }
    shards.count=n;if(n)shards.instanceMatrix.needsUpdate=true;
  }

  function reset() {crashFX.reset(car);
    Object.assign(state,{x:city.spawn.x,z:city.spawn.z,angle:city.spawn.angle,vx:0,vz:0,yaw:0,damage:0});
    dryX=state.x;dryZ=state.z;shoreNotice=0;worldMessage.hidden=true;
    shellPositions.array.set(original);shellPositions.needsUpdate=true;shell.computeVertexNormals();
    for(let i=0;i<shellPositions.count;i++)paintAttr.setXYZ(i,paintColor.r,paintColor.g,paintColor.b);
    paintAttr.needsUpdate=true;cameraInit=false;shake=0;city.refresh(state.x,state.z);
    rearTrack.fill(null);markCursor=0;if(marks)marks.count=0;
    for(const chip of chipSlots)chip.life=0;shards.count=0;
  }
  let spotView=true;
  function setSpotView(enabled) {
    spotView=enabled;cameraInit=false;
    city.limitView(enabled&&!lowPower?2:1);
    city.refresh(enabled?0:state.x,enabled?0:state.z);
    $('spotCamera').textContent=enabled?'運転視点':'名所を見る';
    $('spotCamera').setAttribute('aria-pressed',String(enabled));
    $('spotHud').textContent=landmark+' · 出発すると運転視点に戻る';
    $('spotHud').hidden=!enabled;
  }
  setSpotView(true);
  $('spotCamera').onclick=()=>setSpotView(!spotView);
  const changeView=()=>{if(spotView)setSpotView(false);else mode=(mode+1)%3;cameraInit=false;};
  window.addEventListener('keydown',e=>{
    if(keys[e.code]){e.preventDefault();input.add(e.code);if(spotView)setSpotView(false);}
    if(!e.repeat&&e.code==='KeyC')changeView();
    if(!e.repeat&&e.code==='KeyL')setSpotView(!spotView);
    if(!e.repeat&&e.code==='KeyR')reset();
  });
  window.addEventListener('keyup',e=>input.delete(e.code));
  window.addEventListener('blur',()=>{input.clear();touch.clear();});
  document.querySelectorAll('[data-drive]').forEach(button=>{
    button.onpointerdown=e=>{e.preventDefault();if(spotView)setSpotView(false);button.setPointerCapture(e.pointerId);touch.set(e.pointerId,button.dataset.drive);button.classList.add('held');};
    button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>{touch.delete(e.pointerId);button.classList.remove('held');};
  });
  $('cameraButton').onclick=changeView;$('recover').onclick=()=>{reset();setSpotView(true);};
  function dentCar(contact,speed) {
    if(!damageEnabled||speed<3)return;crashFX.hit(car,{x:contact.px,z:contact.pz},speed);
    const f=Math.cos(state.angle), g=Math.sin(state.angle);
    const dx=contact.px-state.x,dz=contact.pz-state.z,x=dx*g-dz*f,z=dx*f+dz*g;
    const nx=contact.nx*g-contact.nz*f,nz=contact.nx*f+contact.nz*g;
    for(let i=0;i<shellPositions.count;i++) {
      const j=i*3,a=original[j],b=original[j+1],c=original[j+2],distance=Math.hypot(a-x,(b-.72)*.9,c-z);
      if(distance>1.6)continue;
      const w=(1-distance/1.6)**2*Math.min(.58,speed*.028);
      const ax=shellPositions.getX(i)-a+nx*w, az=shellPositions.getZ(i)-c+nz*w;
      const ratio=Math.min(1,.77/Math.max(.001,Math.hypot(ax,az)));
      shellPositions.setXYZ(i,a+ax*ratio,b-w*.16,c+az*ratio);
      tint.copy(paintColor).lerp(rubbed,Math.min(.88,Math.hypot(ax,az)*1.25));
      paintAttr.setXYZ(i,tint.r,tint.g,tint.b);
    }
    shellPositions.needsUpdate=paintAttr.needsUpdate=true;shell.computeVertexNormals();
    state.damage=Math.min(1,state.damage+speed*.009/upgrades.durability);
  }
  function resolve(hit) {
    const rx=hit.px-state.x,rz=hit.pz-state.z;
    const fwd=(state.vx-state.yaw*rz)*hit.nx+(state.vz+state.yaw*rx)*hit.nz;
    if(fwd<0) {
      const moment=cross(rx,rz,hit.nx,hit.nz), reciprocal=12/(width*width+length*length);
      const impulse=-fwd*(fwd<-1?.1+1:1)/(1+moment*moment*reciprocal);
      const tx=-hit.nz,tz=hit.nx,lever=cross(rx,rz,tx,tz);
      const slide=(state.vx-state.yaw*rz)*tx+(state.vz+state.yaw*rx)*tz;
      const friction=clamp(-slide/(1+lever*lever*reciprocal),-impulse*.38,impulse*.38);
      state.vx+=impulse*hit.nx+friction*tx;state.vz+=impulse*hit.nz+friction*tz;
      state.yaw+=(moment*impulse+lever*friction)*reciprocal;
      if(-fwd>3.2) {
        city.dentBuilding(hit.feature,hit.px,hit.pz,hit.nx,hit.nz,-fwd*mass/930);
        dentCar(hit,-fwd);burst(hit,-fwd);shake=Math.min(1.05,-fwd*.021);
      }
    }
    const correction=Math.min(hit.depth*.82,1.15);
    state.x+=hit.nx*correction;state.z+=hit.nz*correction;
  }
  function step(dt) {
    state.damage=Math.max(0,state.damage-dt/100);
    const substeps=Math.max(1,Math.ceil(Math.hypot(state.vx,state.vz)*dt/.45));
    let steering=0;
    for(let i=0;i<substeps;i++)steering=driveStep(dt/substeps);
    return steering;
  }
  function driveStep(dt) {
    shoreNotice=Math.max(0,shoreNotice-dt);
    if(city.isWater(state.x,state.z)) {
      // The full map tile can add water missing from the startup excerpt.
      const safe=city.available(dryX,dryZ)&&!city.isWater(dryX,dryZ)?{x:dryX,z:dryZ}:city.spawn;
      state.x=safe.x;state.z=safe.z;state.vx=state.vz=state.yaw=0;
      rearTrack.fill(null);
      return 0;
    }
    const startX=state.x,startZ=state.z;
    const fx=Math.cos(state.angle),fz=Math.sin(state.angle), rx=-fz,rz=fx;
    let forward=state.vx*fx+state.vz*fz, side=state.vx*rx+state.vz*rz;
    const throttle=down('gas'), brake=down('brake'), hand=down('handbrake');
    const limit=unlimited?1:Math.max(0,1-(forward/(maxSpeed*(1-.27*state.damage)))**4);
    if(throttle)forward+=forward<-.3?22*dt:power*limit*(unlimited?1.16*(1-.27*state.damage):1)*dt;
    if(brake)forward=Math.max(-9,forward-(forward>.2?26*upgrades.brake:6)*dt);
    forward*=Math.exp(-(hand?.73:unlimited?.059+.066*state.damage:.095+.10*state.damage)*dt);
    side*=Math.exp(-(hand?1.5:drifting?3.15*grip:7.8*grip)*dt);
    const steer=Number(down('right'))-Number(down('left'));
    window.FirstPlay?.drive(throttle,steer,brake,forward);
    const desired=steer*1.78*clamp(forward/7,-.55,1)/(1+Math.abs(forward)*.031)*(hand?1.5:drifting?1.14:1);
    state.yaw+=(desired-state.yaw)*(1-Math.exp(-4.7*upgrades.response*dt));
    state.vx=fx*forward+rx*side;state.vz=fz*forward+rz*side;
    state.angle+=state.yaw*dt;
    const nextX=state.x+state.vx*dt,nextZ=state.z+state.vz*dt;
    const ready=city.available(nextX,nextZ), wet=ready&&city.isWater(nextX,nextZ);
    if(!ready||wet) {
      state.vx=state.vz=0;
      rearTrack.fill(null);
      if(wet)shoreNotice=.85;
      const label=ready?'水辺には進めません':'先の街を読み込み中';
      if(worldMessage.textContent!==label)worldMessage.textContent=label;
      worldMessage.hidden=false;
      return steer;
    }
    worldMessage.hidden=shoreNotice===0||worldMessage.textContent!=='水辺には進めません';
    state.x=nextX;state.z=nextZ;garage.travel(Math.min(10,Math.hypot(nextX-startX,nextZ-startZ)));
    const cx=Math.cos(state.angle),cz=Math.sin(state.angle);
    const radius=width*.49, offsets=[-length*.5+radius,0,length*.5-radius];
    const nearby=city.colliders(state.x,state.z);
    for(let iteration=0;iteration<2;iteration++) {
      let hit=null;
      for(const offset of offsets) {
        const x=state.x+cx*offset,z=state.z+cz*offset;
        for(const candidate of nearby) {
          const h=edgeContact(x,z,candidate,radius);
          if(h&&(!hit||h.depth>hit.depth))hit=h;
        }
      }
      if(!hit)break;
      resolve(hit);
    }
    if(city.isWater(state.x,state.z)) {
      state.x=startX;state.z=startZ;state.vx=state.vz=0;
      rearTrack.fill(null);
      return steer;
    }
    // Keep a dry position behind the car in case a streaming update changes the shoreline.
    if((state.x-dryX)**2+(state.z-dryZ)**2>=64) {
      dryX=state.x;dryZ=state.z;
    }
    for(const offset of offsets) {
      if(city.bumpPoles(state.x+cx*offset,state.z+cz*offset,state.vx,state.vz,radius+.1)){
        state.vx*=.96;state.vz*=.96;
      }
    }
    leaveMarks(forward,Math.abs(side));
    wheelSpin+=forward*dt/.37;
    return steer;
  }
  function resize(){
    const rect=world.getBoundingClientRect();
    renderer.setSize(rect.width,rect.height,false);
    camera.aspect=rect.width/Math.max(1,rect.height);camera.updateProjectionMatrix();
  }
  $('settings').hidden=true;world.hidden=false;world.prepend(renderer.domElement);
  $('locationText').textContent=pref+' · '+landmark;
  $('velocity').title=name;
  $('driveLabel').textContent=driveModes[drivingMode];
  $('sideButton').hidden=!drifting;
  resize();window.addEventListener('resize',resize);
  let latestSteer=0;
  function frame(now) {
    const dt=Math.min(.08,(now-lastFrame)/1000);lastFrame=now;
    elapsed=(now-timeOrigin)/1000;clock+=dt;streamClock+=dt;
    for(;clock>=1/120;clock-=1/120)if(!spotView)latestSteer=step(1/120);
    if(streamClock>.125) {
      streamClock=0;city.refresh(spotView?0:state.x,spotView?0:state.z);
      const street=$('streetName'), label=spotView?'':city.roadAt(state.x,state.z);
      street.hidden=!label;street.textContent=label;
      ground.position.x=spotView?0:state.x;ground.position.z=spotView?0:state.z;
    }
    const lighting=daylight(elapsed,state.x,state.z);
    city.animate(dt,lighting.night);trafficUpdate(dt);drawChips(dt);crashFX.update(dt);
    car.position.set(state.x,0,state.z);car.rotation.y=Math.PI/2-state.angle;
    shadow.position.set(state.x,.069,state.z);shadow.scale.set(width*.65,length*.51,1);shadow.rotation.z=-state.angle;
    for(const {hub,rubber,metal,front} of wheels) {
      hub.rotation.y=front?-latestSteer*.28:0;rubber.rotation.x=metal.rotation.x=wheelSpin;
    }
    const [back,height,ahead,side]=[[8.9,3.9,5.2,0],[-.7,1.43,14,0],[11,8,2.8,2.6]][mode];
    const fx=Math.cos(state.angle),fz=Math.sin(state.angle), speed=Math.hypot(state.vx,state.vz);
    camTarget.set(state.x-fx*back+fz*side,height,state.z-fz*back-fx*side);
    focus.set(state.x+fx*ahead,.92,state.z+fz*ahead);
    if(mode!==1) {
      const dx=camTarget.x-state.x,dz=camTarget.z-state.z,dy=camTarget.y-1.42;
      const buildings=city.colliders(camTarget.x,camTarget.z);
      for(let t=.25;t<=1;t+=.25) {
        const x=state.x+dx*t,z=state.z+dz*t,y=1.42+dy*t;
        if([...buildings].some(b=>y>b.base&&y<b.height+.2&&isInside(x,z,b.rings[0]))) {
          const f=Math.max(.21,t-.16);camTarget.set(state.x+dx*f,Math.max(2.25,1.42+dy*f),state.z+dz*f);break;
        }
      }
    }
    if(spotView) {
      const {height,radius,angle}=landmarkModel;
      const r=Math.max(34,height*1.29,radius*2.32);
      camTarget.set(Math.cos(angle)*r,Math.max(16,height*.56,radius*1.30+7),Math.sin(angle)*r);
      focus.set(0,height*.51,0);
      scene.fog.near=r*.92;scene.fog.far=r+520;
      previewLight.intensity=1.25;
    } else {
      scene.fog.near=110;scene.fog.far=455;
      previewLight.intensity=0;
    }
    const blend=1-Math.exp(-dt*8);shake*=Math.exp(-dt*10);
    if(!cameraInit){camera.position.copy(camTarget);head.copy(focus);cameraInit=true;}
    camera.position.lerp(camTarget,blend);head.lerp(focus,blend);
    camera.lookAt(head.x+(Math.random()-.5)*shake,head.y+(Math.random()-.5)*shake,head.z);
    camera.fov+=(63+Math.min(12,speed*.25)-camera.fov)*blend;camera.far=spotView?1250:565;camera.updateProjectionMatrix();
    $('velocity').textContent=Math.round(speed*3.6);
    $('timeText').textContent=lighting.label+' '+lighting.minutes+':'+String(lighting.seconds).padStart(2,'0');
    renderer.render(scene,camera);
    requestAnimationFrame(frame);
  }
  reset();
  timeOrigin=lastFrame=performance.now();requestAnimationFrame(frame);
}
