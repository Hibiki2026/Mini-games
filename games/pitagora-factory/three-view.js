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
const camera=new THREE.PerspectiveCamera(47,960/560,0.1,130);
const world=new THREE.Group(),machines=new THREE.Group(),marbles=new THREE.Group();
const playSpace=new THREE.Group();playSpace.rotation.x=-Math.PI/2;playSpace.add(machines,marbles);scene.add(world,playSpace);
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
let theme='home',follow=false,view=false,azimuth=.35,elevation=.93,zoom=35;
const userSettings='pitagora_3d_settings_v2';
try{const p=JSON.parse(localStorage.getItem(userSettings)||'{}');theme=p.theme||theme;follow=!!p.follow;}catch{}
const themes={home:'家',school:'教室',festival:'文化祭の教室',studio:'撮影スタジオ',road:'道路'};
function saveSettings(){try{localStorage.setItem(userSettings,JSON.stringify({theme,follow}))}catch{}}
function signage(text,x,y,z=0){const c=document.createElement('canvas');c.width=512;c.height=160;const g=c.getContext('2d');g.fillStyle='#123044';g.fillRect(0,0,512,160);g.strokeStyle='#62d9e2';g.lineWidth=9;g.strokeRect(8,8,496,144);g.font='bold 58px sans-serif';g.fillStyle='#f4fbff';g.textAlign='center';g.textBaseline='middle';g.fillText(text,256,81,475);const t=new THREE.CanvasTexture(c);obj(new THREE.PlaneGeometry(4.8,1.5),new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide}),world,x,y,z);}
function environment(){
 while(world.children.length)world.remove(world.children[0]);
 const colors={home:[0xf3dfc6,0xc99e6d,0x9e704d],school:[0xe4edf1,0xc6c6b4,0x72969b],festival:[0xffdcd6,0xd3b092,0xe2798e],studio:[0x41475c,0x414451,0x9b7aff],road:[0xc6dce8,0x515865,0xfed174]};
 const [wall,floor,accent]=colors[theme]||colors.home;
 scene.background=new THREE.Color(theme==='road'?0x99d4f2:theme==='studio'?0x10192c:0x32465b);
 scene.fog=new THREE.Fog(scene.background,62,140);
 const wm=mat(wall),fm=mat(floor),am=mat(accent);
 block(world,fm,0,-.22,0,38,.4,29);
 // Build freely across the room floor; only the outer room is decorated.
 if(theme!=='road'){
  block(world,wm,0,5,-14.4,38,10,.36);
  block(world,wm,-18.6,5,0,.36,10,29);
  block(world,wm,18.6,5,0,.36,10,29);
 }
 // Light floor grid is just an alignment aid, not a raised or restricted board.
 for(let x=-11;x<=11;x++)rod(world,M.frame,[x,0.022,-7],[x,0.022,7],.008);
 for(let z=-7;z<=7;z++)rod(world,M.frame,[-12,0.022,z],[12,0.022,z],.008);
 if(theme==='home'){
  block(world,am,-15,1.05,8,5,1.6,3.4);block(world,wm,-15,2.1,7.7,5,1.1,1);
  block(world,am,15,1.1,8,4.8,1.7,3.5);
  block(world,M.green,-16,1,-7,1.3,1.8,1.3);
  block(world,M.gold,-13,1.8,-9,4,1.1,2);
  signage('HOME LAB',0,6,-14.1);
 } else if(theme==='school'||theme==='festival'){
  for(const x of [-15,15])for(const z of [-8,0,8]){block(world,am,x,.95,z,2.8,.22,2);for(const dx of [-1,1])block(world,M.frame,x+dx,.47,z,.12,.85,.12);}
  block(world,mat(0x255347),0,5.7,-14.1,10,3,.2);
  signage(theme==='school'?'SCIENCE CLASS':'文化祭 ピタゴラ',0,8,-14.0);
  if(theme==='festival'){for(let x=-17;x<=17;x+=1.4)ball(world,[M.pink,M.gold,M.cyan,M.green][Math.abs(Math.round(x))%4],x,8,-12.9,.28);for(const z of [-12,12])for(let x=-17;x<=17;x+=3.5)ball(world,M.gold,x,7,z,.17);}
 } else if(theme==='studio'){
  for(const x of [-16,16]){rod(world,M.frame,[x,0.2,-4],[x,6,-4],.12);ball(world,M.white,x,6,-4,1.2);}
  for(let x=-15;x<=15;x+=3)ball(world,M.cyan,x,8,-13.5,.18);
  signage('STUDIO / TAKE 01',0,8,-14);
 } else {
  for(let z=-12;z<=12;z+=3)block(world,M.gold,0,.03,z,2,.04,.28);
  for(const x of [-17,17])for(let z=-12;z<=12;z+=6){block(world,wm,x,2,z,2.5,4,2);}
  signage('ROAD MACHINE',0,7,-14);
 }
}

function drawPiece(p){
 const x=p.x*40/40-12,y=7-p.y*40/40;
 const g=new THREE.Group();machines.add(g);g.position.set(x,y,0.85);
 g.rotation.z=-p.rot*Math.PI/2;
 const t=p.type;
 if(t==='ramp'){rod(g,M.gold,[-.45,.36,0],[.45,-.36,0],.16);rod(g,M.white,[-.45,.36,.24],[.45,-.36,.24],.035);}
 else if(t==='bumper'||t==='spring'||t==='spinner'){
   const m=t==='spring'?M.green:t==='spinner'?M.purple:M.pink;
   disk(g,m,0,0,0,.45,.42);disk(g,M.white,0,0,.27,.18,.14);
   if(t==='spinner'){for(let i=0;i<8;i++){let a=i*Math.PI/4;rod(g,m,[Math.cos(a)*.15,Math.sin(a)*.15,.45],[Math.cos(a)*.55,Math.sin(a)*.55,.45],.07)}}
 }else if(t==='collector'){
   const m=M.green;disk(g,m,0,0,0,.48,.24);disk(g,M.dark,0,0,.15,.3,.14);
 }else if(t==='booster'){block(g,M.blue,0,0,0,.79,.79,.5);rod(g,M.white,[-.3,0,.34],[.34,0,.34],.09);rod(g,M.white,[.1,.23,.34],[.34,0,.34],.08);rod(g,M.white,[.1,-.23,.34],[.34,0,.34],.08);}
 else if(t==='magnet'){block(g,M.pink,0,0,0,.75,.75,.45);rod(g,M.white,[-.18,.18,.28],[-.18,-.2,.28],.1);rod(g,M.white,[.18,.18,.28],[.18,-.2,.28],.1);rod(g,M.white,[-.18,-.2,.28],[.18,-.2,.28],.1);}
 else{const m=t==='portal'?M.purple:t==='splitter'?M.pink:M.gold;disk(g,m,0,0,0,.43,.38);disk(g,M.dark,0,0,.25,.28,.13);}
}
const floating=[],ballMaterial=new THREE.MeshPhysicalMaterial({color:0x96edff,metalness:.55,roughness:.12,clearcoat:1,clearcoatRoughness:.08});
let previous='',cameraTarget=new THREE.Vector3(0,0,0),pointer=null,down=null;
function sync(){
 const pieces=api.state.placed;
 const sig=JSON.stringify(pieces);
 if(sig!==previous){previous=sig;while(machines.children.length)machines.remove(machines.children[0]);pieces.forEach(drawPiece);}
 const balls=api.balls();
 while(floating.length<balls.length){const o=ball(marbles,ballMaterial,0,0,1.6,.21);floating.push(o)}
 for(let i=0;i<floating.length;i++){
   const b=balls[i],o=floating[i];if(!b){o.visible=false;continue;}o.visible=true;o.position.set(b.x/40-12,7-b.y/40,1.6);o.rotation.x+=.02;o.rotation.z+=.03;
 }
 return balls;
}
function updateCamera(dt,balls){
 if(follow&&balls.length){const b=balls[0];cameraTarget.lerp(new THREE.Vector3(b.x/40-12,.5,b.y/40-7),Math.min(1,dt*3));}
 else cameraTarget.lerp(new THREE.Vector3(0,0,0),Math.min(1,dt*2));
 const pitch=Math.max(.23,Math.min(1.43,elevation));
 const distance=follow?Math.min(zoom,19):zoom;
 const pos=new THREE.Vector3(cameraTarget.x+distance*Math.sin(azimuth)*Math.cos(pitch),cameraTarget.y+distance*Math.sin(pitch),cameraTarget.z+distance*Math.cos(azimuth)*Math.cos(pitch));
 camera.position.lerp(pos,Math.min(1,dt*7));camera.lookAt(cameraTarget);
}

const raycaster=new THREE.Raycaster(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),-.85),hit=new THREE.Vector3();
function cell(e){const r=renderer.domElement.getBoundingClientRect();const ndc=new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height*2-1));raycaster.setFromCamera(ndc,camera);if(!raycaster.ray.intersectPlane(plane,hit))return null;return {gx:Math.round(hit.x+12),gy:Math.round(hit.z+7)};}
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
 ghost.visible=true;ghost.position.set(p.gx-12,7-p.gy,0);
 indicator.material=valid?allowedMaterial:deniedMaterial;
 ring.material.color.setHex(valid?0x40ff92:0xff4259);
 return valid;
}
function inside(e){const r=screen.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;}
function pointerCell(e){return inside(e)?cell(e):null;}
function startDrag(from,p,e){drag={from,origin:p,point:p,startX:e.clientX,startY:e.clientY,moved:false};preview(p,from?api.find(from.gx,from.gy):-1);}
screen.addEventListener('pointerdown',e=>{
 e.preventDefault();screen.setPointerCapture(e.pointerId);
 const p=pointerCell(e);
 const idx=p?api.find(p.gx,p.gy):-1;
 if(idx>=0&&e.button!==2){startDrag(p,p,e);}
 else if(e.button===2){drag={camera:true,point:p,startX:e.clientX,startY:e.clientY};}
 else{drag={camera:true,point:p,startX:e.clientX,startY:e.clientY};}
});
screen.addEventListener('pointermove',e=>{
 if(!drag){preview(pointerCell(e));return;}
 const dx=e.clientX-drag.startX,dy=e.clientY-drag.startY;
 if(Math.abs(dx)+Math.abs(dy)>5)drag.moved=true;
 if(drag.camera){
  if(drag.moved){azimuth+=dx*.008;elevation=Math.max(.23,Math.min(1.43,elevation+dy*.006));drag.startX=e.clientX;drag.startY=e.clientY;}
  if(!drag.moved)preview(pointerCell(e));
 } else {
  drag.point=pointerCell(e);
  preview(drag.point,api.find(drag.from.gx,drag.from.gy));
 }
});
screen.addEventListener('pointerup',e=>{
 if(!drag)return;
 const d=drag;drag=null;
 const p=pointerCell(e);
 ghost.visible=false;
 if(d.camera){if(!d.moved&&p&&e.button!==2&&api.find(p.gx,p.gy)<0)api.place(p.gx,p.gy,false);return;}
 if(!p||!d.from)return;
 if(d.moved){if(validCell(p,api.find(d.from.gx,d.from.gy)))api.move(d.from.gx,d.from.gy,p.gx,p.gy);else api.toast('赤い場所には置けないよ');}
 else if(api.state.placed[api.find(d.from.gx,d.from.gy)])api.place(d.from.gx,d.from.gy,false);
});
screen.addEventListener('pointercancel',()=>{drag=null;ghost.visible=false;});
screen.addEventListener('pointerleave',()=>{if(!drag)ghost.visible=false});
screen.addEventListener('contextmenu',e=>e.preventDefault());
screen.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(13,Math.min(61,zoom+e.deltaY*.025));},{passive:false});
// Drag a tool from the shop directly onto an empty spot on the room floor.
const catalog=document.getElementById('catalog');
let shopDrag=null;
catalog.addEventListener('pointerdown',e=>{
 const button=e.target.closest('.item');
 if(!button)return;
 const buttons=[...catalog.querySelectorAll('.item')];
 const i=buttons.indexOf(button);
 if(i<0)return;
 shopDrag={index:i,started:false,startX:e.clientX,startY:e.clientY};
});
document.addEventListener('pointermove',e=>{
 if(!shopDrag)return;
 if(Math.hypot(e.clientX-shopDrag.startX,e.clientY-shopDrag.startY)>6)shopDrag.started=true;
 if(shopDrag.started)preview(pointerCell(e));
});
document.addEventListener('pointerup',e=>{
 if(!shopDrag)return;
 const dragTool=shopDrag;shopDrag=null;ghost.visible=false;
 if(!dragTool.started)return;
 const p=pointerCell(e);
 if(!p)return;
 if(!validCell(p)){api.toast('赤い場所には置けないよ');return;}
 const item=document.querySelectorAll('#catalog .item')[dragTool.index];
 if(item){item.click();api.place(p.gx,p.gy,false);}
});

const toolbar=document.querySelector('.toolbar'),followButton=document.createElement('button'),resetCamera=document.createElement('button'),themeLabel=document.createElement('label'),themeSelect=document.createElement('select');
followButton.textContent='🎥 追跡 '+(follow?'ON':'OFF');resetCamera.textContent='🎯 視点を戻す';
followButton.onclick=()=>{follow=!follow;saveSettings();followButton.textContent='🎥 追跡 '+(follow?'ON':'OFF');followButton.classList.toggle('active',follow);};
resetCamera.onclick=()=>{azimuth=.35;elevation=.93;zoom=35;cameraTarget.set(0,0,0)};
themeLabel.textContent='🏠 ステージ ';themeLabel.className='themePicker';themeLabel.append(themeSelect);
for(const [id,title] of Object.entries(themes)){const o=document.createElement('option');o.value=id;o.textContent=title;themeSelect.append(o)}
themeSelect.value=theme;themeSelect.onchange=()=>{theme=themeSelect.value;saveSettings();environment();};
toolbar.append(followButton,resetCamera,themeLabel);
const css=document.createElement('style');css.textContent='#pit3d{width:100%;aspect-ratio:12/7;border-radius:12px;overflow:hidden;background:#0a1a2b;touch-action:none}#pit3d canvas{width:100%!important;height:100%!important;display:block;touch-action:none;cursor:grab}.themePicker{display:inline-flex;align-items:center;gap:7px;color:#d8f1fc;font-size:13px}.themePicker select{background:#153348;border:1px solid #356078;border-radius:8px;padding:7px;color:#fff}.canvasbox>#field{display:none!important}.hint{display:none}';document.head.append(css);
environment();followButton.classList.toggle('active',follow);
const obs=new ResizeObserver(()=>{const r=mount.getBoundingClientRect();if(r.width<30)return;renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();});obs.observe(mount);
let lastTime=performance.now();
function animate(t){const dt=Math.min(.05,(t-lastTime)/1000);lastTime=t;const balls=sync();updateCamera(dt,balls);renderer.render(scene,camera);requestAnimationFrame(animate)}requestAnimationFrame(animate);
api.toast('3D床モード｜道具をドラッグで移動（緑=設置OK / 赤=不可）｜空き床ドラッグで視点移動');
