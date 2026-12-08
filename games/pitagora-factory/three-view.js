import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';

const api=window.Pitagora3D;
if(!api)throw Error('3D integration unavailable');
const canvas2d=document.getElementById('field');
const wrapper=document.querySelector('.canvasbox');
const mount=document.createElement('div');mount.id='pit3d';wrapper.insertBefore(mount,canvas2d);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(1.7,window.devicePixelRatio||1));renderer.setSize(960,560);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
mount.appendChild(renderer.domElement);
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(47,960/560,0.1,220);
const world=new THREE.Group(),machines=new THREE.Group(),marbles=new THREE.Group();
const playSpace=new THREE.Group();playSpace.rotation.x=-Math.PI/2;playSpace.add(marbles);scene.add(world,playSpace,machines);
// Machine models live in world space instead of inheriting floor rotations.
scene.add(new THREE.HemisphereLight(0xe9f3ff,0x364253,2.2));
const sun=new THREE.DirectionalLight(0xffecd6,3);
sun.position.set(-9,16,22);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
sun.shadow.camera.left=-28;sun.shadow.camera.right=28;sun.shadow.camera.top=25;sun.shadow.camera.bottom=-25;
scene.add(sun);
const mat=(c,metalness=.12,roughness=.66)=>new THREE.MeshStandardMaterial({color:c,metalness,roughness});
const M={frame:mat(0x2e5368,.6,.37),cyan:mat(0x59e2e5,.65,.24),gold:mat(0xffb96c,.45,.38),green:mat(0x7aefaa,.3,.4),pink:mat(0xf88cba,.24,.38),purple:mat(0xb99bff,.55,.29),blue:mat(0x83b9fc,.45,.32),dark:mat(0x152b3a,.38,.57),white:mat(0xc9edf4,.35,.25)};
const cube=new THREE.BoxGeometry(1,1,1),sph=new THREE.SphereGeometry(1,18,13);
function obj(g,m,parent=world,x=0,y=0,z=0){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
function block(parent,m,x,y,z,w,h,d){const o=obj(cube,m,parent,x,y,z);o.scale.set(w,h,d);return o;}
function ball(parent,m,x,y,z,r){const o=obj(sph,m,parent,x,y,z);o.scale.setScalar(r);return o;}
function rod(parent,m,a,b,r=.08){const va=new THREE.Vector3(...a),vb=new THREE.Vector3(...b);const d=vb.clone().sub(va);const o=obj(new THREE.CylinderGeometry(r,r,d.length(),10),m,parent,...va.clone().add(vb).multiplyScalar(.5).toArray());o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o;}
function disk(parent,m,x,y,z,r,depth=.7){const o=obj(new THREE.CylinderGeometry(r,r,depth,24),m,parent,x,y,z);o.rotation.x=Math.PI/2;return o;}
let theme='home',follow=false,view=false,azimuth=.42,elevation=1.02,zoom=34,panX=-8,panZ=-3;
const userSettings='pitagora_3d_settings_v2';
try{const p=JSON.parse(localStorage.getItem(userSettings)||'{}');theme=p.theme||theme;follow=!!p.follow;}catch{}
const themes={home:'家',school:'教室',festival:'文化祭の教室',studio:'撮影スタジオ',road:'道路'};
function saveSettings(){try{localStorage.setItem(userSettings,JSON.stringify({theme,follow}))}catch{}}
function signage(text,x,y,z=0){const c=document.createElement('canvas');c.width=512;c.height=160;const g=c.getContext('2d');g.fillStyle='#123044';g.fillRect(0,0,512,160);g.strokeStyle='#62d9e2';g.lineWidth=9;g.strokeRect(8,8,496,144);g.font='bold 58px sans-serif';g.fillStyle='#f4fbff';g.textAlign='center';g.textBaseline='middle';g.fillText(text,256,81,475);const t=new THREE.CanvasTexture(c);obj(new THREE.PlaneGeometry(4.8,1.5),new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide}),world,x,y,z);}
function environment(){
 while(world.children.length)world.remove(world.children[0]);
 const palette={home:[0xc9a47f,0xe7cb9f,0x70513c],school:[0xc5b8a0,0xdfd7c5,0x717a7b],festival:[0xcba983,0xe6d2ac,0x986e43],studio:[0x565766,0x777987,0x303748],road:[0x4e5965,0x7b8791,0xf1d18a]};
 const [floor,trim,accent]=palette[theme]||palette.home;
 scene.background=new THREE.Color(theme==='road'?0xb2d2df:theme==='studio'?0x293342:0xc4d8d8);
 scene.fog=new THREE.Fog(scene.background,90,180);
 const fm=mat(floor,.08,.83),tm=mat(trim,.15,.75),am=mat(accent,.2,.6);
 block(world,fm,0,-.3,0,60,.45,45);
 // Open floor with no enclosing walls or persistent placement grid.
 if(theme==='home'){
  for(const x of [-28,28]){block(world,am,x,.5,-17,2.5,1,4);block(world,tm,x,1.6,-17,2.5,1.1,2);}
  block(world,tm,-25,.45,17,5,.65,3);block(world,am,25,.45,17,5,.65,3);
  block(world,M.green,-25,1.2,-17,.8,1.6,.8);
 }else if(theme==='school'||theme==='festival'){
  // Desks and festival craft materials stay outside the usable build area.
  for(const x of [-26,26])for(const z of [-17,-11,11,17]){
   block(world,tm,x,1.1,z,2.7,.22,1.5);
   for(const dx of [-1.05,1.05])block(world,am,x+dx,.53,z,.12,1.02,.12);
  }
  if(theme==='festival'){
   for(const x of [-27,27]){block(world,tm,x,.45,5,3,.85,2);block(world,am,x,1.05,5,2.2,.18,1.6);}
   // No hanging spheres, dots, confetti or temporary guide markers.
   block(world,mat(0xe4b875),-25,1.6,-18,3.5,.15,.2);
  }
 }else if(theme==='studio'){
  for(const x of [-27,27]){
   rod(world,M.frame,[x,0,-16],[x,4.6,-16],.1);
   block(world,M.white,x,4.5,-16,2.2,.2,1.4);
  }
  block(world,am,0,.15,-20,21,.12,1);
 }else{
  for(let x=-28;x<=28;x+=7)block(world,am,x,-.045,-19,3,.025,.16);
  for(const x of [-27,27])for(const z of [-16,16])block(world,tm,x,.8,z,2.1,1.4,2.1);
 }
 // Start machine is never part of the placement grid and remains obvious.
 const sx=2-21,sz=2-13;
 const stand=new THREE.Group();stand.position.set(sx,0,sz);world.add(stand);
 block(stand,M.frame,0,.23,0,1.8,.45,1.25);
 block(stand,M.gold,0,.55,0,1.75,.13,.92);
 block(stand,M.dark,-.35,.9,0,.7,.62,.68);
 ball(stand,M.cyan,-.35,1.3,0,.29);
 rod(stand,M.gold,[-.1,.72,0],[.75,.72,0],.11);
 const flag=new THREE.CanvasTexture((()=>{const c=document.createElement('canvas');c.width=512;c.height=160;const g=c.getContext('2d');g.fillStyle='#243a43';g.fillRect(0,0,512,160);g.fillStyle='#fff9e2';g.font='bold 78px sans-serif';g.textAlign='center';g.fillText('START ▶',256,115);return c})());
 const label=obj(new THREE.PlaneGeometry(2.65,.83),new THREE.MeshBasicMaterial({map:flag,transparent:true,side:THREE.DoubleSide}),stand,0,1.95,0);
 label.rotation.y=Math.PI/10;
 const launchArt=generatedTexture('launcher');
 if(launchArt){const emblem=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.9),new THREE.MeshBasicMaterial({map:launchArt,side:THREE.DoubleSide}));emblem.position.set(.85,1.2,.67);stand.add(emblem);}
}

const generatedNames=['ramp','bumper','spring','booster','spinner','magnet','splitter','portal','multiplier','collector','launcher'];
const generatedTextureCache=new Map();
function generatedTexture(id){
 if(!window.PitagoraToolSprite)return null;
 const index=generatedNames.indexOf(id);if(index<0)return null;
 if(generatedTextureCache.has(id))return generatedTextureCache.get(id);
 const tex=new THREE.TextureLoader().load(window.PitagoraToolSprite);
 tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=THREE.ClampToEdgeWrapping;tex.wrapT=THREE.ClampToEdgeWrapping;
 tex.repeat.set(.25,1/3);tex.offset.set(index%4*.25,1-(Math.floor(index/4)+1)/3);
 generatedTextureCache.set(id,tex);return tex;
}
// Compact workshop machines have true floor-contact feet, heavy bases,
// extruded bodies, raised components and soft contact shadows.
const oak=mat(0xb17b4b,.12,.72),oakLight=mat(0xd5ad79,.06,.7),
 steelBrushed=mat(0x9daeb6,.58,.35),steelDark=mat(0x465968,.48,.52),
 rubberBlack=mat(0x39464b,.05,.87),copper=mat(0xb8793e,.52,.35),
 cherry=mat(0xbe5247,.3,.49),skyBlue=mat(0x438ca5,.38,.35),
 leafGreen=mat(0x53895f,.24,.55),goldWarm=mat(0xd8b15f,.4,.4);
const shadowTexture=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');const grad=g.createRadialGradient(64,64,7,64,64,62);grad.addColorStop(0,'rgba(16,20,21,.34)');grad.addColorStop(.55,'rgba(16,20,21,.21)');grad.addColorStop(1,'rgba(16,20,21,0)');g.fillStyle=grad;g.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)})();
function drawPiece(p){
 const tx=p.x-21,tz=p.y-13;
 const shadow=new THREE.Mesh(new THREE.PlaneGeometry(1.85,1.85),new THREE.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
 shadow.rotation.x=-Math.PI/2;shadow.position.set(tx,.015,tz);shadow.renderOrder=1;
 machines.add(shadow);
 const g=new THREE.Group();machines.add(g);
 // Local X/Y are horizontal tabletop dimensions, local Z is height.
 g.position.set(tx,.35,tz);g.rotation.x=-Math.PI/2;g.rotation.z=-p.rot*Math.PI/2;g.scale.setScalar(1.13);
 g.userData.kind=p.type;
 // Four feet actually meet the floor; the wood base rests above them.
 for(const x of [-.36,.36])for(const y of [-.36,.36]){
  block(g,steelDark,x,y,-.215,.13,.13,.36);
  ball(g,steelBrushed,x,y,-.015,.045);
 }
 block(g,oak,0,0,-.12,.94,.94,.25);
 block(g,oakLight,0,0,.03,.91,.91,.075);
 // Visible corner screws emphasize that the device is physically assembled.
 for(const x of [-.4,.4])for(const y of [-.4,.4])disk(g,steelBrushed,x,y,.086,.039,.03);
 const t=p.type;
 if(t==='ramp'){
  // Angled wooden gutter, supported at two different heights.
  block(g,steelBrushed,-.29,0,.25,.13,.19,.34);
  block(g,steelBrushed,.28,0,.48,.13,.19,.8);
  const ramp=block(g,oakLight,0,0,.52,.88,.53,.105);ramp.rotation.y=-.34;
  for(const y of [-.235,.235]){const rail=block(g,oak,0,y,.63,.88,.065,.16);rail.rotation.y=-.34;}
 }else if(t==='bumper'){
  block(g,steelDark,0,0,.17,.76,.76,.22);
  const disc=disk(g,cherry,0,0,.36,.39,.28);
  disk(g,rubberBlack,0,0,.56,.31,.12);
  disk(g,cherry,0,0,.65,.24,.06);
  for(const angle of [0,2.09,4.18]){const x=Math.cos(angle)*.32,y=Math.sin(angle)*.32;ball(g,steelBrushed,x,y,.7,.045);}
 }else if(t==='spring'){
  block(g,steelDark,0,0,.2,.65,.65,.16);
  for(let i=0;i<5;i++){const z=.27+i*.115;const ring=disk(g,steelBrushed,0,0,z,.24,.045);ring.material=steelBrushed;}
  block(g,leafGreen,0,0,.86,.68,.68,.15);
  for(const x of [-.25,.25])rod(g,steelDark,[x,0,.2],[x,0,.91],.05);
 }else if(t==='booster'){
  for(const y of [-.3,.3]){rod(g,steelDark,[-.38,y,.32],[.4,y,.32],.085);}
  block(g,skyBlue,0,0,.29,.82,.45,.2);
  for(let x=-.27;x<=.27;x+=.18)block(g,goldWarm,x,0,.41,.085,.39,.035);
  block(g,steelDark,-.4,0,.28,.2,.68,.28);
  block(g,leafGreen,.35,0,.4,.15,.5,.32);
 }else if(t==='spinner'){
  rod(g,steelDark,[0,0,.09],[0,0,.86],.15);
  disk(g,steelBrushed,0,0,.71,.36,.17);
  for(let i=0;i<9;i++){const a=i*2*Math.PI/9;const x=Math.cos(a)*.34,y=Math.sin(a)*.34;block(g,copper,x,y,.77,.17,.16,.19);}
  disk(g,goldWarm,0,0,.89,.13,.08);
 }else if(t==='magnet'){
  const redMat=cherry,blueMat=skyBlue;
  for(const x of [-.28,.28])block(g,x<0?redMat:blueMat,x,.08,.53,.24,.25,.75);
  block(g,steelDark,0,-.26,.35,.76,.24,.31);
  block(g,steelBrushed,0,.24,.15,.78,.12,.19);
 }else if(t==='splitter'){
  block(g,steelDark,0,0,.15,.67,.66,.14);
  rod(g,oakLight,[-.36,.08,.57],[.1,.08,.23],.105);
  rod(g,oakLight,[.1,.08,.23],[.37,.31,.61],.095);
  rod(g,oakLight,[.1,.08,.23],[.37,-.3,.61],.095);
  for(const y of [-.3,.3])block(g,oak,.33,y,.65,.19,.18,.22);
 }else if(t==='portal'||t==='multiplier'){
  for(const x of [-.32,.32])rod(g,steelDark,[x,0,.12],[x,0,.9],.075);
  const ringMat=t==='portal'?skyBlue:goldWarm;
  const halo=new THREE.Mesh(new THREE.TorusGeometry(.38,.105,10,28),ringMat);
  halo.position.set(0,0,.9);halo.rotation.x=Math.PI/2;g.add(halo);
  const inner=new THREE.Mesh(new THREE.TorusGeometry(.22,.048,8,25),steelBrushed);
  inner.position.set(0,0,.9);inner.rotation.x=Math.PI/2;g.add(inner);
 }else if(t==='collector'){
  block(g,steelDark,0,0,.21,.75,.75,.22);
  const funnel=new THREE.Mesh(new THREE.CylinderGeometry(.43,.16,.59,22,1,true),steelBrushed);
  funnel.position.set(0,0,.59);funnel.rotation.x=Math.PI/2;g.add(funnel);
  disk(g,rubberBlack,0,0,.29,.16,.09);
  for(const x of [-.32,.32])rod(g,steelBrushed,[x,0,.19],[x,0,.81],.055);
 }
 // Generated artwork is a small label fixed onto the wooden front edge,
 // NOT a floating billboard over the machine.
 const tex=generatedTexture(t);
 if(tex){
  const nameplate=new THREE.Mesh(new THREE.PlaneGeometry(.42,.31),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide,depthWrite:false}));
  nameplate.position.set(0,-.477,.22);nameplate.rotation.x=Math.PI/2;g.add(nameplate);
 }
}

const floating=[],ballMaterial=new THREE.MeshPhysicalMaterial({color:0x96edff,metalness:.55,roughness:.12,clearcoat:1,clearcoatRoughness:.08});
let previous='',cameraTarget=new THREE.Vector3(-8,0,-3),pointer=null,down=null,focusUntil=0,focusPosition=null,spotlight=null;
function sync(){
 const pieces=api.state.placed;
 const sig=JSON.stringify(pieces);
 if(sig!==previous){previous=sig;while(machines.children.length)machines.remove(machines.children[0]);for(const piece of pieces){try{drawPiece(piece)}catch(err){console.error('Pitagora 3D piece failure',piece,err)}}showCount();}
 const balls=api.balls();
 while(floating.length<balls.length){const o=ball(marbles,ballMaterial,0,0,1.6,.21);floating.push(o)}
 for(let i=0;i<floating.length;i++){
   const b=balls[i],o=floating[i];if(!b){o.visible=false;continue;}o.visible=true;o.position.set(b.x/40-21,13-b.y/40,1.6);o.rotation.x+=.02;o.rotation.z+=.03;
 }
 return balls;
}
function updateCamera(dt,balls){
 if(follow&&balls.length){const b=balls[0];cameraTarget.lerp(new THREE.Vector3(b.x/40-21,.5,b.y/40-13),Math.min(1,dt*3));}
 else cameraTarget.lerp(new THREE.Vector3(panX,0,panZ),Math.min(1,dt*3));
 const pitch=Math.max(.23,Math.min(1.43,elevation));
 const distance=follow?Math.min(zoom,19):zoom;
 const pos=new THREE.Vector3(cameraTarget.x+distance*Math.sin(azimuth)*Math.cos(pitch),cameraTarget.y+distance*Math.sin(pitch),cameraTarget.z+distance*Math.cos(azimuth)*Math.cos(pitch));
 camera.position.lerp(pos,Math.min(1,dt*7));camera.lookAt(cameraTarget);
}

// Immediate scene synchronization: the 3D mesh is authoritative for visible placement.
function refreshScene(){
 previous='';
 sync();
 renderer.render(scene,camera);
}
function clearScene(){
 while(machines.children.length){
  const node=machines.children[0];machines.remove(node);
 }
 previous=JSON.stringify([]);
 for(const o of floating)o.visible=false;
 ghost.visible=false;
 focusPosition=null;
 showCount();
 renderer.render(scene,camera);
}
api.refreshScene=refreshScene;
api.clearScene=clearScene;
const raycaster=new THREE.Raycaster(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),-.22),hit=new THREE.Vector3();
function cell(e){const r=renderer.domElement.getBoundingClientRect();const ndc=new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height*2-1));raycaster.setFromCamera(ndc,camera);if(!raycaster.ray.intersectPlane(plane,hit))return null;return {gx:Math.round(hit.x+21),gy:Math.round(hit.z+13)};}
const screen=renderer.domElement;
const ghost=new THREE.Group();playSpace.add(ghost);
const allowedMaterial=new THREE.MeshBasicMaterial({color:0x40ff92,transparent:true,opacity:.42,depthWrite:false,side:THREE.DoubleSide});
const deniedMaterial=new THREE.MeshBasicMaterial({color:0xff4259,transparent:true,opacity:.52,depthWrite:false,side:THREE.DoubleSide});
const indicator=new THREE.Mesh(new THREE.PlaneGeometry(.95,.95),allowedMaterial);
indicator.position.z=.18;ghost.add(indicator);
const ring=new THREE.Mesh(new THREE.RingGeometry(.44,.57,40),new THREE.MeshBasicMaterial({color:0x40ff92,transparent:true,opacity:.85,side:THREE.DoubleSide,depthWrite:false}));
ring.position.z=.2;ghost.add(ring);
ghost.visible=false;
let drag=null;
function validCell(p,except=-1){return !!p&&api.canPlace(p.gx,p.gy,except);}
function preview(p,except=-1){
 if(!p){ghost.visible=false;return;}
 const valid=validCell(p,except);
 ghost.visible=true;ghost.position.set(p.gx-21,13-p.gy,0);
 indicator.material=valid?allowedMaterial:deniedMaterial;
 ring.material.color.setHex(valid?0x40ff92:0xff4259);
 return valid;
}
function inside(e){const r=screen.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;}
function pointerCell(e){
 if(!inside(e))return null;
 const ground=cell(e);
 if(ground&&Number.isFinite(ground.gx)&&Number.isFinite(ground.gy))return ground;
 const rect=screen.getBoundingClientRect();
 const dx=(e.clientX-(rect.left+rect.width/2))/Math.max(1,rect.width);
 const dy=(e.clientY-(rect.top+rect.height/2))/Math.max(1,rect.height);
 return {gx:Math.round(21+panX+dx*16),gy:Math.round(13+panZ+dy*9)};
}
function nearestFree(p){
 if(!p)return null;
 const x=Math.max(1,Math.min(41,p.gx)),y=Math.max(1,Math.min(25,p.gy));
 if(api.canPlace(x,y))return {gx:x,gy:y};
 for(let radius=1;radius<=6;radius++){
  for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
   if(Math.max(Math.abs(dx),Math.abs(dy))!==radius)continue;
   if(api.canPlace(x+dx,y+dy))return {gx:x+dx,gy:y+dy};
  }
 }
 return null;
}
function placeAt(e){
 if(api.practice?.())return false;
 const target=pointerCell(e);
 if(!target){api.toast('床の上を選んでね');return false;}
 if(!validCell(target)){api.toast('赤い場所には置けないよ');return false;}
 const before=api.state.placed.length;
 api.place(target.gx,target.gy,false);
 if(api.state.placed.length>before){focusOn(target);refreshScene();return true;}
 api.toast('配置できなかったよ。別の場所を選んでね');
 return false;
}
function startDrag(from,p,e){drag={from,origin:p,point:p,startX:e.clientX,startY:e.clientY,moved:false};preview(p,from?api.find(from.gx,from.gy):-1);}
const pointers=new Map();
let pinchDistance=0,pinching=false,placementMode=true;
let nativeGesture=null,lastTerminalAt=-Infinity;
function beginNativeGesture(){
 if(!nativeGesture||nativeGesture.finished)nativeGesture={finished:false,blocked:false,consumed:false};
 return nativeGesture;
}
screen.addEventListener('touchstart',e=>{
 if(e.touches.length>1)beginNativeGesture().blocked=true;
 else beginNativeGesture();
},{passive:true});
const touchDistance=()=>{const a=[...pointers.values()];return a.length>=2?Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y):0;};
screen.addEventListener('pointerdown',e=>{
 e.preventDefault();screen.setPointerCapture(e.pointerId);
 if(e.pointerType==='touch'){
  if(!pointers.size&&nativeGesture?.consumed&&!nativeGesture.finished)nativeGesture=null;
  beginNativeGesture();
 }
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pointers.size===2){
  pinching=true;if(nativeGesture)nativeGesture.blocked=true;pinchDistance=touchDistance();drag=null;ghost.visible=false;return;
 }
 if(pointers.size>2)return;
 const p=pointerCell(e),idx=p?api.find(p.gx,p.gy):-1;
 if(idx>=0&&e.button!==2)startDrag(p,p,e);
 else if(placementMode&&e.button!==2&&!e.shiftKey){drag={placing:true,startX:e.clientX,startY:e.clientY,moved:false};preview(p);}
 else drag={camera:true,pan:e.button===2||e.shiftKey,point:p,startX:e.clientX,startY:e.clientY,moved:false};
});
screen.addEventListener('pointermove',e=>{
 if(pointers.has(e.pointerId))pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pointers.size>=2){
  const next=touchDistance();
  if(pinchDistance>0&&next>0)zoom=Math.max(9,Math.min(115,zoom*pinchDistance/next));
  pinchDistance=next;ghost.visible=false;return;
 }
 if(!drag){if(placementMode&&!pinching)preview(pointerCell(e));return;}
 const dx=e.clientX-drag.startX,dy=e.clientY-drag.startY;
 if(Math.hypot(dx,dy)>(e.pointerType==='touch'?12:5))drag.moved=true;
 if(drag.placing){preview(pointerCell(e));return;}
 if(drag.camera){
  if(drag.moved){
   if(drag.pan){panX-=dx*.045;panZ-=dy*.045;}
   else{azimuth+=dx*.008;elevation=Math.max(.23,Math.min(1.43,elevation+dy*.006));}
   drag.startX=e.clientX;drag.startY=e.clientY;
  }
  if(!drag.moved&&placementMode)preview(pointerCell(e));
 }else{
  drag.point=pointerCell(e);preview(drag.point,api.find(drag.from.gx,drag.from.gy));
 }
});
screen.addEventListener('pointerup',e=>{
 lastTerminalAt=performance.now();
 if(e.pointerType==='touch'&&nativeGesture)nativeGesture.consumed=true;
 pointers.delete(e.pointerId);
 if(pinching){if(pointers.size===0){pinching=false;pinchDistance=0;}drag=null;ghost.visible=false;return;}
 if(!drag)return;
 const d=drag;drag=null;const p=pointerCell(e);ghost.visible=false;
 if(d.placing){placeAt(e);return;}
 if(d.camera){return;}
 if(!p||!d.from)return;
 if(d.moved){
  if(validCell(p,api.find(d.from.gx,d.from.gy))){if(api.move(d.from.gx,d.from.gy,p.gx,p.gy))focusOn(p);}
  else api.toast('赤い場所には置けないよ');
 }else if(api.find(d.from.gx,d.from.gy)>=0)api.place(d.from.gx,d.from.gy,false);
});
screen.addEventListener('pointercancel',e=>{
 lastTerminalAt=performance.now();pointers.delete(e.pointerId);
 if(e.pointerType==='touch'&&nativeGesture){nativeGesture.blocked=true;nativeGesture.consumed=true;}
 if(!pointers.size){pinching=false;pinchDistance=0;}
 drag=null;ghost.visible=false;
});
screen.addEventListener('pointerleave',()=>{if(!drag&&!pointers.size)ghost.visible=false});
// Retain gesture outcome through Safari's native terminal events and compatibility click.
screen.addEventListener('click',e=>{
 if(!placementMode||shopDrag||drag||pinching||pointers.size||performance.now()-lastTerminalAt<450)return;
 if(e.detail!==0)placeAt(e);
});
screen.addEventListener('touchcancel',e=>{
 if(nativeGesture){nativeGesture.blocked=true;nativeGesture.finished=e.touches.length===0;}
 lastTerminalAt=performance.now();
},{passive:true});
screen.addEventListener('touchend',e=>{
 if(e.touches.length)return;
 const gesture=beginNativeGesture();gesture.finished=true;
 lastTerminalAt=performance.now();
 const touch=e.changedTouches[0];
 if(!touch||!placementMode||shopDrag||gesture.blocked||gesture.consumed)return;
 requestAnimationFrame(()=>{
  if(gesture!==nativeGesture||gesture.blocked||gesture.consumed||pointers.size||!placementMode||shopDrag)return;
  gesture.consumed=true;
  placeAt({clientX:touch.clientX,clientY:touch.clientY});
 });
},{passive:true});
screen.addEventListener('contextmenu',e=>e.preventDefault());
screen.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(9,Math.min(115,zoom+e.deltaY*.045));},{passive:false});
screen.addEventListener('gesturestart',e=>e.preventDefault(),{passive:false});
screen.addEventListener('gesturechange',e=>e.preventDefault(),{passive:false});
// Drag a tool from the shop directly onto an empty spot on the room floor.
const catalog=document.getElementById('catalog');
let shopDrag=null;
const toolDock=document.createElement('div');toolDock.id='pitToolDock';mount.append(toolDock);
function rebuildDock(){toolDock.textContent='';for(const btn of catalog.querySelectorAll('.item')){const item=document.createElement('button');item.type='button';item.className='dockItem';item.dataset.tool=btn.dataset.tool;item.title=btn.title;item.innerHTML=btn.querySelector('.ico')?.innerHTML||btn.textContent;toolDock.append(item);}}
rebuildDock();
function beginToolDrag(e){
 const origin=e.target.closest('[data-tool]');if(!origin)return;
 const button=catalog.querySelector('[data-tool="'+origin.dataset.tool+'"]');if(!button)return;
 e.preventDefault();e.stopPropagation();
 if(origin.setPointerCapture)try{origin.setPointerCapture(e.pointerId)}catch{}
 button.click();placementMode=true;updateModeButton();
 shopDrag={tool:button.dataset.tool,button,moved:false,startX:e.clientX,startY:e.clientY,pointerId:e.pointerId};
}
catalog.addEventListener('pointerdown',beginToolDrag);
toolDock.addEventListener('pointerdown',beginToolDrag);
toolDock.addEventListener('click',e=>{const btn=e.target.closest('[data-tool]');if(btn){catalog.querySelector('[data-tool="'+btn.dataset.tool+'"]')?.click();placementMode=true;updateModeButton();}});
document.addEventListener('pointermove',e=>{
 if(!shopDrag||e.pointerId!==shopDrag.pointerId)return;
 e.preventDefault();
 if(Math.hypot(e.clientX-shopDrag.startX,e.clientY-shopDrag.startY)>7)shopDrag.moved=true;
 if(shopDrag.moved)preview(pointerCell(e));
},{passive:false});
document.addEventListener('pointerup',e=>{
 if(!shopDrag||e.pointerId!==shopDrag.pointerId)return;
 e.preventDefault();const d=shopDrag;shopDrag=null;ghost.visible=false;
 if(!d.moved){return;}
 const p=pointerCell(e);
 if(!p){api.toast('床の上に指を離してね');return;}
 if(!validCell(p)){api.toast('赤い場所には置けないよ');return;}
 placeAt(e);
});
document.addEventListener('pointercancel',e=>{if(shopDrag&&e.pointerId===shopDrag.pointerId){shopDrag=null;ghost.visible=false}});
// iPad Safari: cancel page scrolling only while editing the 3D scene or dragging a tool.
document.addEventListener('touchmove',e=>{if(shopDrag||pointers.size>0)e.preventDefault()},{passive:false});

const pieceCount=document.createElement('div');pieceCount.id='pit-piece-count';pieceCount.setAttribute('role','status');
pieceCount.style.cssText='position:absolute;top:12px;left:12px;z-index:12;background:#112c35e9;color:#fff;border:1px solid #6c958e;padding:7px 12px;border-radius:10px;font-size:13px;pointer-events:none';
mount.appendChild(pieceCount);
function showCount(){const saved=api.state.placed.length,drawn=Math.floor(machines.children.length/2);pieceCount.textContent='配置 '+saved+' / 3Dモデル '+drawn+' 個';pieceCount.style.borderColor=saved===drawn?'#6c958e':'#ff5875';}
function focusOn(p){
 if(!p)return;
 panX=p.gx-21;panZ=p.gy-13;zoom=Math.min(zoom,24);
 focusUntil=performance.now()+1700;
 focusPosition=new THREE.Vector3(p.gx-21,.04,p.gy-13);
 showCount();
 api.toast('✓ 道具を設置した（'+api.state.placed.length+' 個）');
}
const flashRing=new THREE.Mesh(new THREE.RingGeometry(.62,.83,48),
 new THREE.MeshBasicMaterial({color:0x40eeb0,transparent:true,opacity:.85,side:THREE.DoubleSide,depthWrite:false}));
flashRing.rotation.x=-Math.PI/2;flashRing.visible=false;scene.add(flashRing);

const toolbar=document.querySelector('.toolbar'),followButton=document.createElement('button'),resetCamera=document.createElement('button'),themeLabel=document.createElement('label'),themeSelect=document.createElement('select'),modeButton=document.createElement('button');
function updateModeButton(){modeButton.textContent=placementMode?'🛠 配置モード':'🎥 視点モード';modeButton.classList.toggle('active',placementMode)}
modeButton.onclick=()=>{placementMode=!placementMode;updateModeButton();ghost.visible=false};updateModeButton();
followButton.textContent='🎥 追跡 '+(follow?'ON':'OFF');resetCamera.textContent='🎯 視点を戻す';
followButton.onclick=()=>{follow=!follow;saveSettings();followButton.textContent='🎥 追跡 '+(follow?'ON':'OFF');followButton.classList.toggle('active',follow);};
resetCamera.onclick=()=>{azimuth=.42;elevation=1.02;zoom=34;panX=-8;panZ=-3;cameraTarget.set(-8,0,-3)};
const findLauncher=document.createElement('button');findLauncher.textContent='🚀 発射台へ';
findLauncher.onclick=()=>{follow=false;followButton.textContent='🎥 追跡 OFF';followButton.classList.remove('active');panX=-19;panZ=-11;zoom=19;azimuth=.42;elevation=1.02;api.toast('ここがボールのスタート台だよ')};
themeLabel.textContent='🏠 ステージ ';themeLabel.className='themePicker';themeLabel.append(themeSelect);
for(const [id,title] of Object.entries(themes)){const o=document.createElement('option');o.value=id;o.textContent=title;themeSelect.append(o)}
themeSelect.value=theme;themeSelect.onchange=()=>{theme=themeSelect.value;saveSettings();environment();};
const zoomIn=document.createElement('button'),zoomOut=document.createElement('button'),panHelp=document.createElement('span');
zoomIn.textContent='＋ 拡大';zoomOut.textContent='－ 縮小';
zoomIn.onclick=()=>{zoom=Math.max(9,zoom*.78)};
zoomOut.onclick=()=>{zoom=Math.min(115,zoom*1.28)};
panHelp.textContent='Shift＋ドラッグで床を移動';panHelp.className='mini';
const placeCenter=document.createElement('button');placeCenter.type='button';placeCenter.textContent='＋ 画面中央に設置';placeCenter.className='primary';
placeCenter.onclick=()=>{
 const center={gx:Math.max(1,Math.min(41,Math.round(21+panX))),gy:Math.max(1,Math.min(25,Math.round(13+panZ)))};
 const target=nearestFree(center);
 if(!target){api.toast('空いている床が見つからないよ');return;}
 const before=api.state.placed.length;api.place(target.gx,target.gy,false);
 if(api.state.placed.length>before)focusOn(target);
};
toolbar.append(modeButton,placeCenter,followButton,resetCamera,findLauncher,zoomIn,zoomOut,themeLabel,panHelp);
for(const control of [modeButton,placeCenter,followButton,resetCamera,findLauncher,themeLabel,panHelp])control.classList.add('pit-build-only');
const practiceMarks=new THREE.Group();practiceMarks.visible=false;scene.add(practiceMarks);
function practiceRing(x,z,color){
 const mesh=new THREE.Mesh(new THREE.RingGeometry(.63,.81,48),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,transparent:true,opacity:.9,depthWrite:false}));
 mesh.position.set(x-21,.02,z-13);mesh.rotation.x=-Math.PI/2;practiceMarks.add(mesh);return mesh;
}
const routeSwitch=practiceRing(4,3,0xfad36c);
practiceRing(10,4,0x2dcfff);practiceRing(13,8,0xffbf40);
function gateSign(text,x,z,color){
 const c=document.createElement('canvas');c.width=256;c.height=64;const g=c.getContext('2d');
 g.fillStyle='#0d2632';g.fillRect(0,0,256,64);g.strokeStyle=color;g.lineWidth=6;g.strokeRect(3,3,250,58);
 g.fillStyle='#fff';g.font='bold 34px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(text,128,33);
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
 const sign=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,depthTest:false,depthWrite:false}));sign.position.set(x-21,1.81,z-13);sign.scale.set(2.1,.53,1);practiceMarks.add(sign);
}
gateSign('青ゲート',10,4,'#31d4ff');gateSign('金ゲート',13,8,'#ffc148');
const trailPositions=new Float32Array(180*3);
const trailGeometry=new THREE.BufferGeometry(),trailAttr=new THREE.BufferAttribute(trailPositions,3).setUsage(THREE.DynamicDrawUsage);
trailGeometry.setAttribute('position',trailAttr);trailGeometry.setDrawRange(0,0);
const trail=new THREE.Line(trailGeometry,new THREE.LineBasicMaterial({color:0x64dfff,transparent:true,opacity:.8,depthWrite:false}));
trail.frustumCulled=false;practiceMarks.add(trail);
let savedPracticeCamera=null,trailRun=-1,trailCount=0;
function updatePracticeView(t,balls){
 const practice=api.practice?.();
 practiceMarks.visible=!!practice;
 if(!practice)return;
 routeSwitch.material.opacity=practice.stage==='twist'?.64+.32*Math.sin(t*.013):.82;
 routeSwitch.scale.setScalar(practice.stage==='twist'?1.12+.15*Math.sin(t*.013):1);
 if(practice.run!==trailRun){trailRun=practice.run;trailCount=0;trailGeometry.setDrawRange(0,0);trail.material.color.setHex(practice.stage==='launch'?0x64dfff:0xffdf72);}
 const b=balls[0],x=b?.x/40-21,z=b?.y/40-13,i=3*(trailCount-1);
 if(b&&trailCount<180&&(trailCount===0||Math.hypot(x-trailPositions[i],z-trailPositions[i+2])>.07)){
  trailAttr.setXYZ(trailCount++,x,1.58,z);trailAttr.needsUpdate=true;trailGeometry.setDrawRange(0,trailCount);
 }
}
api.showPractice=on=>{
 if(on){
  if(savedPracticeCamera)return;
  savedPracticeCamera={panX,panZ,zoom,azimuth,elevation,follow,placementMode,target:cameraTarget.clone(),position:camera.position.clone()};
  panX=-13.5;panZ=-7.9;zoom=camera.aspect<1.5?18:16;azimuth=.05;elevation=1.20;
  follow=false;placementMode=false;focusPosition=null;ghost.visible=false;drag=null;
  cameraTarget.set(panX,0,panZ);camera.position.set(panX+zoom*Math.sin(azimuth)*Math.cos(elevation),zoom*Math.sin(elevation),panZ+zoom*Math.cos(azimuth)*Math.cos(elevation));camera.lookAt(cameraTarget);
  trailRun=-1;
 }else if(savedPracticeCamera){
  ({panX,panZ,zoom,azimuth,elevation,follow,placementMode}=savedPracticeCamera);
  cameraTarget.copy(savedPracticeCamera.target);camera.position.copy(savedPracticeCamera.position);camera.lookAt(cameraTarget);
  savedPracticeCamera=null;
 }
 practiceMarks.visible=on;updateModeButton();
};
const css=document.createElement('style');css.textContent='#pit3d{width:100%;aspect-ratio:12/7;border-radius:12px;overflow:hidden;background:#0a1a2b;touch-action:none}#pit3d canvas{width:100%!important;height:100%!important;display:block;touch-action:none;cursor:grab}.themePicker{display:inline-flex;align-items:center;gap:7px;color:#d8f1fc;font-size:13px}.themePicker select{background:#153348;border:1px solid #356078;border-radius:8px;padding:7px;color:#fff}.canvasbox>#field{display:none!important}.hint{display:none}#pit3d{position:relative;overflow:hidden}#pitToolDock{position:absolute;bottom:8px;left:8px;right:8px;z-index:10;display:none;gap:7px;overflow-x:auto;padding:8px;background:#0b2438e8;border:1px solid #487084;border-radius:14px;touch-action:pan-x;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}#pitToolDock .dockItem{flex:0 0 72px;width:72px;height:74px;padding:3px;border-radius:10px;touch-action:none!important;user-select:none!important;-webkit-user-select:none!important;-webkit-touch-callout:none!important}#pitToolDock .dockItem img{width:61px;height:61px;object-fit:contain;pointer-events:none}@media(max-width:1020px){#pitToolDock{display:flex}}';document.head.append(css);
environment();followButton.classList.toggle('active',follow);
const obs=new ResizeObserver(()=>{const r=mount.getBoundingClientRect();if(r.width<30)return;renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();});obs.observe(mount);
let lastTime=performance.now();
function animate(t){const dt=Math.min(.05,(t-lastTime)/1000);lastTime=t;const balls=sync();updatePracticeView(t,balls);for(const b of toolDock.children)b.classList.toggle('active',b.dataset.tool===api.getSelected());flashRing.visible=!!focusPosition&&t<focusUntil;if(flashRing.visible){flashRing.position.copy(focusPosition);flashRing.scale.setScalar(1+.19*Math.sin(t*.012));flashRing.material.opacity=Math.max(.1,(focusUntil-t)/1700);}updateCamera(dt,balls);renderer.render(scene,camera);requestAnimationFrame(animate)}requestAnimationFrame(animate);
api.showCleared=()=>{follow=false;panX=-8;panZ=-3;zoom=34;focusPosition=null;ghost.visible=false;clearScene();};
api.showGenerated=(pieces)=>{if(pieces?.length){const xx=pieces.reduce((n,p)=>n+p.x,0)/pieces.length,yy=pieces.reduce((n,p)=>n+p.y,0)/pieces.length;panX=xx-21;panZ=yy-13;zoom=25;follow=false;followButton.textContent='🎥 追跡 OFF';followButton.classList.remove('active');}placementMode=true;updateModeButton();};
showCount();api.toast('道具を配置すると左上に配置数と3D描画数を表示します。');
