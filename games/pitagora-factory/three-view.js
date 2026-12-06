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
scene.add(world,machines,marbles);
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
let theme='home',follow=false,view=false,azimuth=.13,elevation=.12,zoom=32;
const userSettings='pitagora_3d_settings_v2';
try{const p=JSON.parse(localStorage.getItem(userSettings)||'{}');theme=p.theme||theme;follow=!!p.follow;}catch{}
const themes={home:'家',school:'教室',festival:'文化祭の教室',studio:'撮影スタジオ',road:'道路'};
function saveSettings(){try{localStorage.setItem(userSettings,JSON.stringify({theme,follow}))}catch{}}
function signage(text,x,y,z=0){const c=document.createElement('canvas');c.width=512;c.height=160;const g=c.getContext('2d');g.fillStyle='#123044';g.fillRect(0,0,512,160);g.strokeStyle='#62d9e2';g.lineWidth=9;g.strokeRect(8,8,496,144);g.font='bold 58px sans-serif';g.fillStyle='#f4fbff';g.textAlign='center';g.textBaseline='middle';g.fillText(text,256,81,475);const t=new THREE.CanvasTexture(c);obj(new THREE.PlaneGeometry(4.8,1.5),new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide}),world,x,y,z);}
function environment(){
 while(world.children.length)world.remove(world.children[0]);
 const colors={home:[0xecd1ae,0xc2a27e,0xb5885c],school:[0xd1e1e8,0xa8b7ac,0x678988],festival:[0xffe3d9,0xe7b9a2,0xd77377],studio:[0x34394a,0x292f3e,0x526b88],road:[0xb7d9eb,0x626b72,0x293949]};
 const [walls,floor,accent]=colors[theme]||colors.home;
 scene.background=new THREE.Color(theme==='road'?0x94cce8:theme==='studio'?0x0b1123:0x1b3043);
 scene.fog=new THREE.Fog(scene.background,48,110);
 const wm=mat(walls),fm=mat(floor),am=mat(accent);
 block(world,fm,0,-9.6,-5,35,.7,22);
 if(theme!=='road'){
   block(world,wm,0,2,-15,36,25,.5);
   block(world,wm,-17.8,2,-5,.5,25,22);
   block(world,wm,17.8,2,-5,.5,25,22);
 }
 block(world,M.dark,0,0,-.6,24.6,14.7,.28);
 block(world,M.frame,0,7.25,0,25,.3,.45);
 block(world,M.frame,0,-7.25,0,25,.3,.45);
 block(world,M.frame,-12.4,0,0,.3,14.7,.45);
 block(world,M.frame,12.4,0,0,.3,14.7,.45);
 for(let x=-11;x<=11;x++){rod(world,M.frame,[x,-7,-.34],[x,7,-.34],.013);}
 for(let y=-6;y<=6;y++){rod(world,M.frame,[-12,y,-.34],[12,y,-.34],.013);}
 // Everyday objects surround, rather than obstruct, the machine playfield.
 if(theme==='home'){
   block(world,am,-13,-7,3,4,2.2,4);block(world,wm,-13,-4.7,2.5,4,2,1);
   block(world,am,13,-7,3,4.2,2,4);ball(world,M.gold,13, -4.8,3,.65);
   block(world,M.white,-8,7,1,4,1.5,1.4);block(world,M.green,-11,7,1,1.2,2,1.2);
   signage('HOME LAB',0,10,-14.6);
 }else if(theme==='school'||theme==='festival'){
   for(const x of [-12,12])for(const y of [-5,0,5]){block(world,am,x,y,-1.7,2,1.1,2.4);}
   block(world,mat(0x244c43),0,10,-14.6,9,3,.15);
   signage(theme==='school'?'SCIENCE CLASS':'文化祭 ピタゴラ',0,10,-14.3);
   if(theme==='festival'){
     const palette=[M.pink,M.gold,M.cyan,M.green];for(let x=-15;x<=15;x+=1.5){const o=ball(world,palette[Math.abs(Math.round(x))%4],x,13.4,-13,0.36);o.scale.y=1.5;}
     for(let y=-7;y<10;y+=2)ball(world,M.gold,-16,y,4,.24);
   }
 }else if(theme==='studio'){
   for(const x of [-13,13]){const sign=disk(world,M.white,x,7,2,1.5,.25);sign.rotation.y=x<0?-.5:.5;rod(world,M.frame,[x,6.6,2],[x,-7,2],.14);}
   for(let x=-13;x<=13;x+=2.5)ball(world,M.cyan,x,12,-13,.2);
   signage('STUDIO / TAKE 01',0,10,-14.5);
 }else{
   for(let x=-17;x<=17;x+=4){block(world,M.gold,x,-8.8,4,2,.05,.25);}
   for(const x of [-16,16])for(let y=-7;y<12;y+=4){block(world,wm,x,y,-8,2,2.5,1);}
   signage('ROAD MACHINE',0,10,-14.5);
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
 if(follow&&balls.length){const b=balls[0];cameraTarget.lerp(new THREE.Vector3(b.x/40-12,7-b.y/40,0),Math.min(1,dt*3));}
 else cameraTarget.lerp(new THREE.Vector3(0,0,0),Math.min(1,dt*2));
 const pitch=Math.max(-.15,Math.min(1.1,elevation));
 const distance=follow?Math.min(zoom,20):zoom;
 const pos=new THREE.Vector3(cameraTarget.x+distance*Math.sin(azimuth)*Math.cos(pitch),cameraTarget.y+distance*Math.sin(pitch),distance*Math.cos(azimuth)*Math.cos(pitch));
 camera.position.lerp(pos,Math.min(1,dt*7));camera.lookAt(cameraTarget);
}
const raycaster=new THREE.Raycaster(),plane=new THREE.Plane(new THREE.Vector3(0,0,1),0),hit=new THREE.Vector3();
function cell(e){const r=renderer.domElement.getBoundingClientRect();const ndc=new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height*2-1));raycaster.setFromCamera(ndc,camera);if(!raycaster.ray.intersectPlane(plane,hit))return null;return {gx:Math.round(hit.x+12),gy:Math.round(7-hit.y)};}
const screen=renderer.domElement;
screen.addEventListener('pointerdown',e=>{e.preventDefault();screen.setPointerCapture(e.pointerId);down={x:e.clientX,y:e.clientY,button:e.button};});
screen.addEventListener('pointermove',e=>{if(!down)return;const dx=e.clientX-down.x,dy=e.clientY-down.y;if(Math.abs(dx)>2||Math.abs(dy)>2){azimuth+=dx*.008;elevation=Math.max(-.1,Math.min(1.05,elevation+dy*.006));down.moved=true;down.x=e.clientX;down.y=e.clientY;view=true;}});
screen.addEventListener('pointerup',e=>{if(!down)return;if(!down.moved){const p=cell(e);if(p&&p.gx>=1&&p.gx<=23&&p.gy>=1&&p.gy<=13)api.place(p.gx,p.gy,down.button===2);}down=null;});
screen.addEventListener('contextmenu',e=>e.preventDefault());
screen.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(13,Math.min(61,zoom+e.deltaY*.025));},{passive:false});
const toolbar=document.querySelector('.toolbar'),followButton=document.createElement('button'),resetCamera=document.createElement('button'),themeLabel=document.createElement('label'),themeSelect=document.createElement('select');
followButton.textContent='🎥 追跡 '+(follow?'ON':'OFF');resetCamera.textContent='🎯 視点を戻す';
followButton.onclick=()=>{follow=!follow;saveSettings();followButton.textContent='🎥 追跡 '+(follow?'ON':'OFF');followButton.classList.toggle('active',follow);};
resetCamera.onclick=()=>{azimuth=.13;elevation=.12;zoom=32;cameraTarget.set(0,0,0)};
themeLabel.textContent='🏠 ステージ ';themeLabel.className='themePicker';themeLabel.append(themeSelect);
for(const [id,title] of Object.entries(themes)){const o=document.createElement('option');o.value=id;o.textContent=title;themeSelect.append(o)}
themeSelect.value=theme;themeSelect.onchange=()=>{theme=themeSelect.value;saveSettings();environment();};
toolbar.append(followButton,resetCamera,themeLabel);
const css=document.createElement('style');css.textContent='#pit3d{width:100%;aspect-ratio:12/7;border-radius:12px;overflow:hidden;background:#0a1a2b;touch-action:none}#pit3d canvas{width:100%!important;height:100%!important;display:block;touch-action:none;cursor:grab}.themePicker{display:inline-flex;align-items:center;gap:7px;color:#d8f1fc;font-size:13px}.themePicker select{background:#153348;border:1px solid #356078;border-radius:8px;padding:7px;color:#fff}.canvasbox>#field{display:none!important}.hint{display:none}';document.head.append(css);
environment();followButton.classList.toggle('active',follow);
const obs=new ResizeObserver(()=>{const r=mount.getBoundingClientRect();if(r.width<30)return;renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();});obs.observe(mount);
let lastTime=performance.now();
function animate(t){const dt=Math.min(.05,(t-lastTime)/1000);lastTime=t;const balls=sync();updateCamera(dt,balls);renderer.render(scene,camera);requestAnimationFrame(animate)}requestAnimationFrame(animate);
api.toast('3Dモード ON｜ドラッグで視点回転・ホイールでズーム・追跡カメラ');
