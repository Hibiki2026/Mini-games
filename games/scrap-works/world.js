
/* Full-world view; share the persistent simulation with world-core.js. */
const CDN='https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
let THREE;
try{THREE=await import(CDN);await init()}catch(error){console.error(error);$('loading-message').textContent='3D表示を開始できませんでした。ネット接続またはWebGL設定を確認してください。';$('fallback-link').hidden=false}
async function init(){
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x839da0);scene.fog=new THREE.Fog(0x839da0,32,80);
 const camera=new THREE.PerspectiveCamera(55,innerWidth/innerHeight,.1,120);
 const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.7));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;$('scene').append(renderer.domElement);
 scene.add(new THREE.HemisphereLight(0xf2f6e8,0x465c49,2.15));
 const sun=new THREE.DirectionalLight(0xfff2dc,2.5);sun.position.set(-15,24,18);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-23;sun.shadow.camera.right=23;sun.shadow.camera.top=18;sun.shadow.camera.bottom=-18;sun.shadow.normalBias=.025;scene.add(sun);
 const mats=new Map(),mat=(c,r=.8,e=0)=>{const key=[c,r,e].join('/');if(!mats.has(key))mats.set(key,new THREE.MeshStandardMaterial({color:c,roughness:r,emissive:e,emissiveIntensity:e?.22:0}));return mats.get(key)};
 const geometries=new Map();
 function geo(w,h,d){const k=[w,h,d].join('/');if(!geometries.has(k))geometries.set(k,new THREE.BoxGeometry(w,h,d));return geometries.get(k)}
 function box(parent,w,h,d,c,x=0,y=0,z=0){const m=new THREE.Mesh(geo(w,h,d),typeof c==='object'?c:mat(c));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
 function cyl(parent,rt,rb,h,c,x=0,y=0,z=0,segments=16){const k=['c',rt,rb,h,segments].join('/');if(!geometries.has(k))geometries.set(k,new THREE.CylinderGeometry(rt,rb,h,segments));const m=new THREE.Mesh(geometries.get(k),typeof c==='object'?c:mat(c));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
 function group(parent,x=0,y=0,z=0){const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g}
 const M={floor:0x7c8a84,metal:0x83989c,dark:0x283b40,rubber:0x263236,green:0x508e78,gold:0xd6aa58,orange:0xd08148,blue:0x618e9d,glass:0x7eb5be};
 const floor=box(scene,32,.16,24,M.floor,0,-.08,0);floor.castShadow=false;
 box(scene,90,.08,90,0x64796a,0,-.21,0).castShadow=false;
 const grid=new THREE.GridHelper(32,32,0x4c625e,0x687b74);grid.position.y=.014;scene.add(grid);
 box(scene,31.8,.015,4.1,0x465c56,0,.012,0);
 for(let x=-15;x<=15;x+=1.5){box(scene,.75,.02,.075,0xd0bd79,x,.035,-2.2);box(scene,.75,.02,.075,0xd0bd79,x,.035,2.2)}
 // Open-roof workshop, concrete curb and industrial columns.
 for(const z of [-11.9,11.9]){box(scene,32,.28,.22,0x405b57,0,.14,z);for(let x=-15;x<=15;x+=5){box(scene,.32,2.35,.34,M.dark,x,1.17,z);box(scene,.48,.18,.48,M.gold,x,2.38,z)}}
 for(const x of [-15.9,15.9]){box(scene,.22,.28,24,0x405b57,x,.14,0);for(let z=-9;z<=9;z+=6)box(scene,.32,2.35,.34,M.dark,x,1.17,z)}
 function pad(x,z,w,d,color){const g=group(scene,x,0,z);box(g,w,.05,d,color,0,.025,0);for(const xx of [-w/2,w/2])box(g,.08,.04,d,0xd4b567,xx,.065,0);for(const zz of [-d/2,d/2])box(g,w,.04,.08,0xd4b567,0,.065,zz);return g}
 pad(-11,-6.6,8.5,8.4,0x596f65);pad(-10,7,5.8,5,0x536a67);const stationPads={bench:pad(0,-6,5.8,4.9,0x536a67),storage:pad(10,-6,6,5,0x596f65),process:pad(0,7,6,5,0x536a67),shipping:pad(10,7,6,5,0x596f65),belt:pad(5,0,4.1,2.9,0x536a67)};
 const targets=[],obstacles=[],labels=[],junkGroups=[],fx=[],stationSigns={};
 function target(g,key,i){g.userData.hit={key,i};targets.push(g);return g}
 function obstacle(x,z,w,d,key){obstacles.push({x,z,w,d,key,active:true})}
 function textSprite(lines,{color='#f8ebce',bg='#1b302fee',scale=1,goal=false}={}){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable');
  ctx.fillStyle=bg;ctx.beginPath();ctx.roundRect?.(9,9,494,110,17);if(!ctx.roundRect){ctx.rect(9,9,494,110)}ctx.fill();ctx.strokeStyle=goal?'#f3d58c':'#adc7b9';ctx.lineWidth=4;ctx.stroke();
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;ctx.font='bold 34px sans-serif';ctx.fillText(lines[0],256,lines[1]?42:64,470);
  if(lines[1]){ctx.font='22px sans-serif';ctx.fillStyle='#c0d2c4';ctx.fillText(lines[1],256,86,470)}
  const tx=new THREE.CanvasTexture(canvas);tx.colorSpace=THREE.SRGBColorSpace;const spr=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,depthWrite:false,transparent:true}));spr.scale.set(3.5*scale,.875*scale,1);return spr
 }
 function sign(g,lines,x,y,z,scale=1){const spr=textSprite(lines,{scale});spr.position.set(x,y,z);g.add(spr);labels.push(spr);return spr}
 function signUpdate(spr,lines,scale=1){const fresh=textSprite(lines,{scale});spr.material.map.dispose();spr.material.dispose();spr.material=fresh.material;spr.scale.copy(fresh.scale)}
 const yardSign=sign(scene,['搬入口'], -11,2.7,-10.6,.95);
 const dock=group(scene,-11,0,-11);box(dock,7.8,2.6,.35,M.dark,0,1.3,0);box(dock,7.1,2.25,.1,0x526b6a,0,1.23,.22);for(let y=.35;y<=2.1;y+=.23)box(dock,7.05,.04,.12,0x93a8a0,0,y,.3);
 function partModel(p,parent,scale=1){
  const g=group(parent),c=new THREE.Color(MAT[p.mat]?.color||'#9cadab');const m=mat(c.getHex());
  if(p.art==='bolt'){cyl(g,.11,.1,.17,m,0,.085,0,6);box(g,.15,.03,.035,M.dark,0,.18,0);box(g,.035,.03,.15,M.dark,0,.18,0)}
  else if(p.art==='wire'||p.art==='tube'){for(let i=0;i<5;i++){const a=box(g,.13,.13,.55,m,(i-2)*.14,.08,Math.sin(i*1.6)*.12);a.rotation.y=Math.sin(i*1.3)*.55}}
  else if(p.art==='motor'){const a=cyl(g,.25,.25,.64,m,0,.27,0);a.rotation.z=Math.PI/2;cyl(g,.09,.09,.2,M.metal,.39,.26,0).rotation.z=Math.PI/2;for(let i=-2;i<=2;i++)box(g,.06,.45,.48,M.dark,i*.1,.25,0)}
  else if(['gear','wheel','fan','disc','lens'].includes(p.art)){cyl(g,.38,.38,.14,p.art==='wheel'?M.rubber:m,0,.09,0);cyl(g,.24,.24,.17,m,0,.1,0);cyl(g,.08,.08,.2,M.dark,0,.12,0);for(let i=0;i<6;i++){const v=group(g);v.rotation.y=i*Math.PI/3;box(v,.07,.02,.16,M.dark,0,.2,.18)}}
  else if(['board','chip'].includes(p.art)){box(g,.72,.07,.48,0x477d61,0,.06,0);box(g,.28,.13,.23,M.dark,0,.14,0);for(let i=0;i<5;i++){box(g,.035,.035,.1,M.gold,(i-2)*.1,.11,-.15);box(g,.035,.035,.1,M.gold,(i-2)*.1,.11,.15)}}
  else if(p.art==='cell'){box(g,.66,.19,.46,m,0,.11,0);box(g,.53,.06,.35,M.dark,0,.23,0);box(g,.14,.03,.06,M.gold,0,.27,-.15)}
  else if(p.art==='frame'){box(g,1.1,.15,.67,m,0,.09,0);box(g,.9,.04,.48,M.dark,0,.19,0)}
  else{box(g,.8,.13,.52,m,0,.075,0);box(g,.65,.035,.41,M.metal,0,.16,0)}
  g.scale.setScalar(scale);return g
 }
 function modelFor(i,parent,s=1){
  const g=group(parent),shape=D[i].shape,c=[0xc5cbca,0xca8350,0x526675,0x6d8286,0xbac9bf,0xb98349,0x76958b,0x7894a1,0x75a0a7,0xc4c8c3,0x6f9698,0x7c8f8b][i];
  if(shape==='can'){cyl(g,.27,.27,.65,c,0,.325,0);cyl(g,.275,.275,.05,M.metal,0,.66,0);cyl(g,.28,.28,.25,0xcc934f,0,.32,0);box(g,.15,.035,.09,M.dark,0,.7,0)}
  else if(shape==='toy'){box(g,1,.48,.68,c,0,.25,0);box(g,.63,.18,.5,M.dark,0,.53,0);for(const x of [-.38,.38])for(const z of [-.36,.36]){const a=cyl(g,.18,.18,.15,M.rubber,x,.19,z);a.rotation.x=Math.PI/2}}
  else if(shape==='phone'){box(g,.62,.14,1.12,c,0,.08,0);box(g,.53,.025,.94,M.dark,0,.165,0);box(g,.37,.018,.7,0x364f61,0,.185,0);cyl(g,.05,.05,.03,M.glass,.16,.18,-.43)}
  else if(shape==='pc'||shape==='factory'){box(g,1.08,.88,.85,c,0,.44,0);box(g,.91,.75,.04,M.dark,0,.46,.45);for(let y=.17;y<.77;y+=.11)box(g,.7,.045,.05,0x657f80,0,y,.49);cyl(g,.055,.055,.04,M.gold,.35,.72,.5).rotation.x=Math.PI/2;if(shape==='factory'){for(const x of [-.53,.53])box(g,.2,.4,.96,M.dark,x,.24,0)}}
  else if(shape==='washer'){box(g,1,.94,.83,c,0,.47,0);const door=cyl(g,.32,.32,.1,M.dark,0,.45,.45);door.rotation.x=Math.PI/2;cyl(g,.24,.24,.12,M.glass,0,.45,.49).rotation.x=Math.PI/2;box(g,.72,.13,.06,M.metal,0,.8,.47)}
  else if(shape==='bike'){for(const x of [-.63,.63]){cyl(g,.29,.29,.18,M.rubber,x,.29,0).rotation.x=Math.PI/2;cyl(g,.16,.16,.2,M.metal,x,.29,0).rotation.x=Math.PI/2}box(g,.9,.28,.3,c,0,.48,0);box(g,.38,.14,.27,M.dark,-.13,.7,0);box(g,.1,.64,.1,M.metal,.48,.6,0).rotation.z=-.3;box(g,.12,.1,.45,M.dark,.57,.9,0)}
  else if(shape==='car'||shape==='truck'||shape==='train'){const w=shape==='car'?1.6:1.8;box(g,w,.4,.8,c,0,.32,0);box(g,shape==='truck'?.58:1.03,.42,.65,M.blue,shape==='truck'?-.55:0,.72,0);box(g,shape==='truck'?.58:1.03,.09,.69,c,shape==='truck'?-.55:0,.96,0);if(shape==='truck')box(g,1,.4,.78,c,.4,.62,0);for(const x of [-.58,.58])for(const z of [-.4,.4])cyl(g,.22,.22,.14,M.rubber,x,.21,z).rotation.x=Math.PI/2}
  else if(shape==='plane'){box(g,.38,.38,1.6,c,0,.26,0);box(g,1.7,.09,.52,c,0,.24,.07);box(g,.7,.08,.3,c,0,.28,.62);box(g,.11,.45,.3,M.blue,0,.5,.65);for(const x of [-.45,.45])cyl(g,.11,.11,.45,M.metal,x,.22,.03).rotation.x=Math.PI/2}
  else if(shape==='ship'){box(g,1.1,.37,1.7,c,0,.2,0);box(g,.8,.22,1.4,M.dark,0,.47,0);box(g,.63,.45,.55,M.metal,0,.65,-.36);box(g,.58,.13,.58,M.blue,0,.9,-.36);box(g,.14,.55,.14,M.orange,0,.65,.45)}
  else box(g,.9,.65,.7,c,0,.33,0);
  g.scale.setScalar(s);return g
 }
 for(let i=0;i<D.length;i++){
  const p=junkPosition(i),g=target(group(scene,p.x,0,p.z),'junk',i);box(g,1.8,.13,1.55,0x605c45,0,.065,0);for(let j=-1;j<=1;j++)box(g,1.72,.035,.05,0xafa075,0,.146,j*.47);const model=modelFor(i,g,.83);model.position.y=.17;const label=sign(g,[D[i].name],0,1.62,0,.56);junkGroups.push({g,model,label})
 }
 const bench=target(group(scene,0,0,-6),'bench');
 for(const x of [-1.8,1.8])for(const z of [-.9,.9]){box(bench,.2,1.15,.2,M.dark,x,.575,z);box(bench,.38,.13,.38,M.metal,x,.1,z)}
 box(bench,4.4,.22,2.55,M.metal,0,1.2,0);box(bench,4.2,.055,2.33,0x486c66,0,1.34,0);box(bench,4.4,.22,.18,M.gold,0,1.15,1.2);box(bench,3.9,.35,.18,M.dark,0,.5,-1.05);
 const liftVisual=group(bench),workGroup=group(bench,0,1.38,0);const benchLabel=sign(bench,['解体台'],0,2.95,-.1,.93);stationSigns.bench=benchLabel;obstacle(0,-6,4.35,2.5,'bench');
 const storage=target(group(scene,10,0,-6),'storage');box(storage,5.1,.24,3.25,M.dark,0,.12,0);
 for(let i=0;i<9;i++){const x=(i%3-1)*1.49,z=(Math.floor(i/3)-1)*.92,c=new THREE.Color(MAT[RAW[i]].color).getHex();box(storage,1.29,.65,.77,c,x,.55,z);box(storage,1.03,.075,.54,M.dark,x,.925,z);box(storage,1.12,.1,.66,c,x,.9,z);box(storage,.96,.075,.5,M.dark,x,.96,z);if(i%2===0)box(storage,.38,.08,.31,c,x-.15,.99,z)}
 const rackVisual=group(storage),storageLabel=sign(storage,['部品置き場'],0,2.55,-.1,.93);stationSigns.storage=storageLabel;obstacle(10,-6,5.1,3.25,'storage');
 const shop=target(group(scene,-10,0,7),'shop');box(shop,4.6,.23,3.1,M.dark,0,.12,0);box(shop,4.3,2.05,.28,0x69867b,0,1.15,1.35);box(shop,4.65,.16,3.35,0x46655e,0,2.34,0);for(const x of [-2.1,2.1])box(shop,.22,2.3,.22,M.dark,x,1.15,-1.35);box(shop,3.5,.9,.65,M.metal,0,.56,-.85);box(shop,3.65,.12,.74,M.gold,0,1.04,-.85);for(let i=0;i<5;i++){box(shop,.43,.3,.12,[M.gold,M.blue,M.green,M.orange,M.metal][i],(i-2)*.65,1.6,1.15)}stationSigns.shop=sign(shop,['能力・工具店'],0,3.2,0,.98);obstacle(-10,7,4.4,2.85,'shop');
 const processing=target(group(scene,0,0,7),'process');box(processing,5.3,.24,3.3,M.dark,0,.12,0);for(let i=0;i<3;i++){const x=(i-1)*1.64;box(processing,1.45,1.3,2.4,0x64837b,x,.78,0);box(processing,1.19,.85,.2,M.dark,x,.85,-1.23);for(let z=-.7;z<.8;z+=.4)cyl(processing,.17,.17,.08,M.metal,x,1.48,z);box(processing,.85,.12,.22,M.gold,x,.63,-1.38);box(processing,.2,.2,.11,mat(0x78c98f,.55,0x78c98f),x+.43,1.15,-1.38)}stationSigns.process=sign(processing,['加工機'],0,2.85,0,.93);obstacle(0,7,5.3,3.3,'process');
 const shipping=target(group(scene,10,0,7),'shipping');box(shipping,5.3,.22,3.4,M.dark,0,.11,0);for(let i=0;i<5;i++){const x=-1.9+(i%3)*.8,z=-.7+Math.floor(i/3)*.9;box(shipping,.68,.64,.69,0x9b8053,x,.43,z);box(shipping,.7,.065,.71,0xc3a36d,x,.78,z)}box(shipping,1.66,.92,1.55,M.blue,1.18,.57,.2);box(shipping,.84,.7,1.2,M.gold,1.18,.55,-1.05);box(shipping,.68,.4,.08,M.glass,1.18,.77,-1.69);for(const z of [-1.05,.82])for(const x of [.35,2])cyl(shipping,.23,.23,.16,M.rubber,x,.26,z).rotation.z=Math.PI/2;const dispatchVisual=group(shipping);stationSigns.shipping=sign(shipping,['出荷口'],0,2.7,0,.93);obstacle(10,7,5.3,3.4,'shipping');

 const beltStation=target(group(scene,5,0,0),'belt'),beltRollers=[],beltCargo=group(beltStation);
 box(beltStation,3.65,.18,1.34,M.dark,0,.35,0);for(const x of [-1.5,1.5])for(const z of [-.48,.48])box(beltStation,.15,.68,.15,M.metal,x,.34,z);
 for(const z of [-.67,.67])box(beltStation,3.7,.2,.13,M.gold,0,.69,z);
 for(let i=0;i<11;i++){const m=cyl(beltStation,.12,.12,1.16,M.metal,-1.52+i*.305,.62,0);m.rotation.x=Math.PI/2;beltRollers.push(m);box(beltStation,.05,.018,1.16,M.dark,-1.52+i*.305,.738,0)}
 box(beltStation,.54,.53,1.25,M.green,1.86,.46,0);box(beltStation,.43,.05,1.07,M.dark,1.86,.75,0);
 stationSigns.belt=sign(beltStation,['搬送コンベア'],0,2.1,0,.9);obstacle(5,0,3.9,1.45,'belt');
 const stationModels={bench,storage,process:processing,shipping,belt:beltStation,shop};
 let factoryLayoutSig='',beltMeshSig='',transportSig='';
 const beltMeshes=new Map();
 function syncFactoryLayout(){
  const sig=JSON.stringify([S.layout,S.beltOwned,S.transport.mode]);if(sig===factoryLayoutSig&&canWalk(S.worldPos.x,S.worldPos.z))return;factoryLayoutSig=sig;
  for(const [k,g] of Object.entries(stationModels)){const st=WORLD_STATIONS[k];g.visible=!!st;if(st)g.position.set(st.x,0,st.z);if(stationPads[k]){stationPads[k].visible=!!st;if(st)stationPads[k].position.set(st.x,0,st.z)}}
  for(const o of obstacles){const st=WORLD_STATIONS[o.key];o.active=!!st;if(st){o.x=st.x;o.z=st.z}}
  document.querySelectorAll('[data-map-station]').forEach(el=>{const st=WORLD_STATIONS[el.dataset.mapStation];el.hidden=!st;if(st){el.style.left=((st.x+16)/32*100)+'%';el.style.top=((st.z+12)/24*100)+'%'}});
  if(!canWalk(S.worldPos.x,S.worldPos.z)){let best=null,dist=Infinity;for(let x=-15;x<=15;x+=.5)for(let z=-11;z<=11;z+=.5){if(!canWalk(x,z))continue;const d=worldDistance(S.worldPos,x,z);if(d<dist){dist=d;best={x,z}}}if(best){worldPosition(best.x,best.z);save()}}
 }
 function refreshBeltMeshes(){
  const sig=S.beltQueue.map(t=>t.id).join('|');if(sig===beltMeshSig)return;beltMeshSig=sig;
  clearGroup(beltCargo);beltMeshes.clear();
  for(const t of S.beltQueue){const mesh=partModel({mat:t.mat,art:itemArt(t)},beltCargo,.54);beltMeshes.set(t.id,mesh)}
 }
 function animateBelt(dt){
  if(!S.beltOwned)return;
  for(const m of beltRollers)if(S.beltQueue.length)m.rotateY(dt*6);
  for(const t of S.beltQueue){const m=beltMeshes.get(t.id);if(!m)continue;const f=1-t.remaining/t.total;m.position.set(-1.54+3.18*f,.77,(S.beltQueue.indexOf(t)%2-.5)*.36);m.scale.setScalar(.54*(f>.9?Math.max(.1,(1-f)*10):1))}
 }

 // Player and visible cargo. Camera movement is continuous and never teleports.
 const player=group(scene,S.worldPos.x,0,S.worldPos.z),skin=0xebba8c,shirt=0xda9d50,pants=0x385362,legs=[],arms=[];
 box(player,.53,.7,.34,shirt,0,1.02,0);box(player,.56,.09,.36,0xf1d69e,0,1.06,0);box(player,.39,.42,.39,skin,0,1.59,0);cyl(player,.24,.27,.17,M.gold,0,1.86,0);cyl(player,.29,.29,.04,0xf4d079,0,1.76,0);box(player,.08,.08,.035,M.dark,-.1,1.62,.2);box(player,.08,.08,.035,M.dark,.1,1.62,.2);
 for(const v of [-1,1]){const a=group(player,v*.35,1.25,0),l=group(player,v*.15,.65,0);box(a,.18,.35,.2,shirt,0,-.15,0);box(a,.16,.17,.17,skin,0,-.4,0);box(l,.21,.43,.23,pants,0,-.21,0);box(l,.24,.14,.36,M.dark,0,-.48,.05);arms.push(a);legs.push(l)}
 const vehicleVisual=group(player),cargo=group(player,0,1.28,-.34),carriedMesh=group(cargo),workTool=group(scene);let highlight=null,highlightAnchor=null,highlightBase=null,workSig='',selectedSlot=null,modalType=null,held=false,heldBy=null,workSoundTime=0,workMode=false,workGestureState=null,workToolSig='',layoutSelected='bench';
 const ring=new THREE.Mesh(new THREE.RingGeometry(.44,.51,40),new THREE.MeshBasicMaterial({color:0xf4d477,side:THREE.DoubleSide,transparent:true,opacity:.85}));ring.rotation.x=-Math.PI/2;ring.position.y=.045;player.add(ring);
 const pathLine=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineDashedMaterial({color:0xffe49c,dashSize:.36,gapSize:.22,transparent:true,opacity:.88}));pathLine.visible=false;scene.add(pathLine);
 const goalRing=new THREE.Mesh(new THREE.RingGeometry(.65,.8,48),new THREE.MeshBasicMaterial({color:0xffd78a,side:THREE.DoubleSide,transparent:true,opacity:.75}));goalRing.rotation.x=-Math.PI/2;goalRing.position.y=.07;scene.add(goalRing);
 function clearGroup(g){while(g.children.length)g.remove(g.children[0])}

 function exposedAssembly(j,g){
  const shape=D[j.type].shape,zone=D[j.type].zones[j.zone].name;
  if(shape==='can'){const base=cyl(g,.94,.94,.075,M.metal,0,.05,0,32);cyl(g,.89,.89,.04,0x596e6d,0,.1,0,32);return}
  box(g,3.25,.09,1.88,0x31494a,0,.05,0);box(g,3.06,.035,1.69,0x7a918c,0,.12,0);
  if(shape==='phone'){box(g,2.86,.06,1.59,0x213638,0,.16,0);for(const x of [-1.51,1.51])box(g,.09,.13,1.77,M.metal,x,.18,0);for(const z of [-.88,.88])box(g,3.1,.13,.09,M.metal,0,.18,z)}
  else if(shape==='pc'||shape==='factory'){for(const x of [-1.51,1.51])box(g,.12,.22,1.78,M.dark,x,.2,0);for(let i=0;i<9;i++)box(g,.11,.025,.25,0x475f60,-1.29+i*.32,.15,-.77);box(g,3,.15,.08,M.metal,0,.2,.86)}
  else if(shape==='washer'){const r=new THREE.Mesh(new THREE.RingGeometry(.65,.79,36),new THREE.MeshStandardMaterial({color:0xa9c0bc,side:THREE.DoubleSide,roughness:.65}));r.rotation.x=-Math.PI/2;r.position.y=.17;g.add(r);for(const x of [-1.46,1.46])box(g,.1,.17,1.66,M.metal,x,.19,0)}
  else if(['car','truck','train','bike'].includes(shape)){for(const z of [-.84,.84])box(g,3.12,.16,.09,M.dark,0,.2,z);for(const x of [-1.42,1.42])box(g,.12,.16,1.74,M.dark,x,.2,0);for(const x of [-1.19,1.19])box(g,.11,.08,1.62,M.metal,x,.15,0);if(zone.includes('足')||zone.includes('台車'))for(const x of [-1.32,1.32])for(const z of [-.73,.73])cyl(g,.16,.16,.15,M.rubber,x,.18,z)}
  else if(shape==='plane'||shape==='ship'){for(const z of [-.77,.77]){const edge=box(g,2.98,.12,.075,M.metal,0,.18,z);edge.rotation.y=z*.08}for(const x of [-1.21,1.21])box(g,.1,.15,1.52,0x658c85,x,.17,0)}
  else{for(const x of [-1.46,1.46])box(g,.12,.14,1.6,M.dark,x,.16,0);for(const z of [-.84,.84])box(g,3,.09,.1,M.metal,0,.16,z)}
 }

 function updateBench(){
  const j=S.job,p=nextWorldPart(),sig=j?j.seed+':'+j.zone+':'+j.done.join(','):'empty';if(sig===workSig)return;
  workSig=sig;clearGroup(workGroup);highlight=null;highlightAnchor=null;highlightBase=null;workToolSig='';
  if(!j)return;
  const parts=partsFor(j,j.zone),done=new Set(j.done),cover=parts.find(t=>t.art==='cover'),closed=!done.has(cover.id);let closedModel=null;
  if(closed){closedModel=modelFor(j.type,workGroup,1.35);closedModel.position.y=.015}
  else{exposedAssembly(j,workGroup)}
  const visible=parts.filter(t=>!done.has(t.id)&&(closed?(t.art==='bolt'||t.art==='cover'):(t.art!=='bolt'&&t.art!=='cover')));
  for(const t of visible){
   const x=(t.x-380)/115,z=(t.y-207)/102,v=group(workGroup,x,.16,z);
   let mesh=null;
   if(t.art==='cover'){if(t.id===p?.id){mesh=closedModel;v.position.y=.9}}
   else{mesh=partModel(t,v,t.art==='bolt'?1.15:.78);if(t.art==='bolt')v.position.y=.36}
   if(t.id===p?.id&&mesh){
    highlight=mesh;highlightAnchor=v;highlightBase=mesh.position.clone();
    const r=new THREE.Mesh(new THREE.RingGeometry(.38,.46,32),new THREE.MeshBasicMaterial({color:0xffe199,side:THREE.DoubleSide,transparent:true,opacity:.9}));r.rotation.x=-Math.PI/2;r.position.y=.08;v.add(r)
   }
  }
 }

 function refreshVehicle(){
  const mode=S.transport.mode;
  if(mode!==transportSig){transportSig=mode;clearGroup(vehicleVisual);for(const l of legs)l.visible=mode!=='forklift';
   if(mode==='cart'){
    box(vehicleVisual,1.12,.14,1.25,M.metal,0,.25,-1.02);for(const x of [-.45,.45]){cyl(vehicleVisual,.18,.18,.16,M.rubber,x,.18,-1.36).rotation.z=Math.PI/2;cyl(vehicleVisual,.18,.18,.16,M.rubber,x,.18,-.65).rotation.z=Math.PI/2;box(vehicleVisual,.09,.55,.09,M.gold,x,.58,-.51)}
    box(vehicleVisual,1.05,.09,.09,M.gold,0,.88,-.51);for(const x of [-.52,.52])box(vehicleVisual,.08,.32,1.24,M.gold,x,.47,-1.02);
   }else if(mode==='forklift'){
    box(vehicleVisual,1.17,.38,1.65,0xe0ab49,0,.31,.03);box(vehicleVisual,.95,.45,.62,0x485a59,0,.65,-.5);
    for(const x of [-.56,.56])for(const z of [-.53,.53])cyl(vehicleVisual,.23,.23,.19,M.rubber,x,.24,z).rotation.z=Math.PI/2;
    for(const x of [-.37,.37]){box(vehicleVisual,.11,1.85,.14,M.dark,x,1.01,.8);box(vehicleVisual,.15,.09,.95,M.metal,x,.21,1.23)}
    box(vehicleVisual,.93,.12,.13,M.metal,0,1.9,.8);box(vehicleVisual,.91,.12,.13,M.metal,0,.54,.8);for(const x of [-.5,.5])box(vehicleVisual,.08,1.5,.08,M.dark,x,1.28,-.61);box(vehicleVisual,1.13,.095,1.06,M.gold,0,2.03,-.13)
   }
  }
  cargo.position.set(0,mode==='foot'?1.28:mode==='cart'?.45:.34,mode==='foot'?-.34:mode==='cart'?-1.05:1.15)
 }

 function cargoUpdate(){refreshVehicle();clearGroup(carriedMesh);if(S.carryJob){const g=modelFor(S.carryJob.type,carriedMesh,.55);g.position.set(0,.03,-.23)}else if(S.tray.length){const max=Math.min(S.transport.mode==='foot'?4:12,S.tray.length);for(let i=0;i<max;i++){const t=S.tray[i],g=partModel({mat:t.mat,art:itemArt(t)},carriedMesh,.48);const wide=S.transport.mode!=='foot';g.position.set(wide?(i%2-.5)*.37:0,Math.floor(i/(wide?2:1))*.16,-.13)}}}
 
 // Recognizable, compact item drawings, using the same part types as the 3D models.
 const partArts=new Map(D.flatMap(d=>d.zones.flatMap(z=>z.parts.map(p=>[p.name,p.art]))));
 function itemArt(t){
  if(/ネジ|ボルト/.test(t.name))return 'bolt';
  if(/フレーム|缶本体/.test(t.name))return 'frame';
  return partArts.get(t.name)||({copper:'wire',battery:'cell',circuit:'board',rubber:'wheel',glass:'lens'}[t.mat])||'sheet';
 }
 function inventoryIcon(t){
  const c=t.id==='job'?'#c5c9bf':MAT[t.mat].color,outline='#192d30',shine='#e7f0e7';
  let a='';
  if(t.id==='job'){
   const shape=D[S.carryJob.type].shape;
   if(shape==='can')a='<path d="M17 15Q17 9 32 9Q47 9 47 15V48Q47 54 32 54Q17 54 17 48Z" fill="'+c+'" stroke="'+outline+'" stroke-width="2"/><path d="M18 23H46V40H18Z" fill="#c99053"/><ellipse cx="32" cy="15" rx="15" ry="6" fill="#e0e6dc" stroke="'+outline+'" stroke-width="1.5"/><path d="M27 14H36L34 18H29Z" fill="#607473"/>';
   else if(shape==='phone')a='<rect x="20" y="6" width="24" height="52" rx="5" fill="#a0b2b4" stroke="'+outline+'" stroke-width="2"/><rect x="23" y="10" width="18" height="40" rx="2" fill="#405d6f"/><path d="M25 14L38 27" stroke="#8daeb8" stroke-width="3"/><circle cx="32" cy="54" r="1.6" fill="#566b6d"/>';
   else if(shape==='washer')a='<rect x="13" y="9" width="38" height="47" rx="4" fill="'+c+'" stroke="'+outline+'" stroke-width="2"/><circle cx="32" cy="35" r="15" fill="#415b60" stroke="#91b1b5" stroke-width="3"/><circle cx="32" cy="35" r="10" fill="#71949e"/><path d="M17 18H47" stroke="#6b8484" stroke-width="3"/>';
   else if(shape==='plane')a='<path d="M32 5L38 24L58 39V45L37 37L36 48L45 56L32 53L19 56L28 48L27 37L6 45V39L26 24Z" fill="'+c+'" stroke="'+outline+'" stroke-width="2"/><path d="M32 14V48" stroke="#72918d" stroke-width="3"/>';
   else if(shape==='ship')a='<path d="M32 5L50 25L48 50Q32 61 16 50L14 25Z" fill="#789a9b" stroke="'+outline+'" stroke-width="2"/><rect x="22" y="25" width="20" height="15" rx="2" fill="#d5dbca"/><rect x="24" y="28" width="16" height="4" fill="#466875"/><path d="M32 10V23M20 47H44" stroke="#e0c58a" stroke-width="2"/>';
   else if(['car','truck','train','bike','toy'].includes(shape))a='<rect x="7" y="27" width="50" height="20" rx="5" fill="#b5a275" stroke="'+outline+'" stroke-width="2"/><path d="M19 27L25 15H43L51 27Z" fill="#7695a2" stroke="'+outline+'" stroke-width="2"/><circle cx="18" cy="47" r="7" fill="#273639" stroke="#80918d" stroke-width="2"/><circle cx="46" cy="47" r="7" fill="#273639" stroke="#80918d" stroke-width="2"/><path d="M12 32H18M47 32H52" stroke="#f6dba3" stroke-width="3"/>';
   else a='<rect x="12" y="10" width="40" height="43" rx="3" fill="#96a7a1" stroke="'+outline+'" stroke-width="2"/><rect x="17" y="15" width="30" height="32" rx="3" fill="#3a5352"/><path d="M21 23H43M21 30H43M21 37H43" stroke="#8ca89e" stroke-width="3"/><circle cx="43" cy="42" r="2" fill="#e7cb7d"/>';
  }else{
   const art=itemArt(t);
   if(art==='bolt')a='<g transform="rotate(-32 32 32)"><rect x="26" y="23" width="12" height="31" rx="2" fill="'+c+'" stroke="'+outline+'" stroke-width="2"/><path d="M26 30L38 34M26 37L38 41M26 44L38 48" stroke="#52696c" stroke-width="2"/><path d="M19 12L25 7H39L45 12V23L39 28H25L19 23Z" fill="#d7e0dd" stroke="'+outline+'" stroke-width="2"/><path d="M26 17H38M32 11V23" stroke="#50696d" stroke-width="3" stroke-linecap="round"/></g>';
   else if(art==='wire'||art==='tube')a='<path d="M12 38C15 13 51 10 51 28C51 49 20 54 17 35C14 24 34 21 40 30" fill="none" stroke="'+outline+'" stroke-width="11" stroke-linecap="round"/><path d="M12 38C15 13 51 10 51 28C51 49 20 54 17 35C14 24 34 21 40 30" fill="none" stroke="'+c+'" stroke-width="7" stroke-linecap="round"/><path d="M10 43L8 50M40 30L46 34" stroke="#f0d19a" stroke-width="4" stroke-linecap="round"/>';
   else if(art==='board'||art==='chip')a='<rect x="8" y="13" width="48" height="39" rx="4" fill="#568b6c" stroke="'+outline+'" stroke-width="2"/><path d="M13 22H25V28H48M13 43H23V36H48M17 17V47M47 17V47" fill="none" stroke="#cabb77" stroke-width="2"/><rect x="23" y="24" width="19" height="17" rx="3" fill="#203638" stroke="#aabdb2"/><path d="M27 20V24M32 20V24M37 20V24M27 41V45M32 41V45M37 41V45" stroke="#e2c88b" stroke-width="2"/>';
   else if(art==='cell')a='<rect x="17" y="9" width="30" height="48" rx="5" fill="'+c+'" stroke="'+outline+'" stroke-width="2"/><rect x="26" y="5" width="12" height="7" rx="2" fill="#dce0cd" stroke="'+outline+'"/><rect x="21" y="19" width="22" height="30" rx="3" fill="#344740"/><path d="M35 21L26 35H33L29 45L40 31H33Z" fill="#f1cb76"/>';
   else if(['gear','wheel','fan','disc','lens'].includes(art))a='<circle cx="32" cy="32" r="24" fill="'+c+'" stroke="'+outline+'" stroke-width="2"/><circle cx="32" cy="32" r="18" fill="'+(art==='lens'?'#648e9d':'#3b5558')+'" stroke="#c6d4c9" stroke-width="2"/>'+[0,60,120,180,240,300].map(r=>'<path d="M29 13H35L38 26L32 31L26 26Z" fill="'+c+'" transform="rotate('+r+' 32 32)"/>').join('')+'<circle cx="32" cy="32" r="6" fill="#c4d1c8" stroke="'+outline+'" stroke-width="2"/>';
   else if(art==='motor')a='<rect x="11" y="19" width="40" height="29" rx="7" fill="'+c+'" stroke="'+outline+'" stroke-width="2"/><ellipse cx="12" cy="33" rx="6" ry="13" fill="#aabcb8" stroke="'+outline+'"/><ellipse cx="51" cy="33" rx="6" ry="13" fill="#586e70" stroke="'+outline+'"/><path d="M19 22V45M26 22V45M33 22V45M40 22V45" stroke="#52686b" stroke-width="2"/><path d="M3 33H8M56 33H62" stroke="#c8d8cf" stroke-width="5"/>';
   else a='<path d="M10 23L39 11L54 25L25 40Z" fill="'+c+'" stroke="'+outline+'" stroke-width="2"/><path d="M10 23V35L25 50V40Z" fill="#4e6969" stroke="'+outline+'" stroke-width="2"/><path d="M25 40L54 25V37L25 50Z" fill="'+c+'" stroke="'+outline+'" stroke-width="2"/><path d="M17 24L39 15L46 24" fill="none" stroke="'+shine+'" stroke-opacity=".6" stroke-width="2"/>';
  }
  return '<svg class="item-drawing" viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="57" rx="22" ry="4" fill="#000" opacity=".22"/>'+a+'</svg>';
 }
 function inventoryItems(){return (S.carryJob?[{id:'job',name:D[S.carryJob.type].name,mat:'steel',qty:1}]:[]).concat(S.tray)}
 function inventoryDetail(){
  const items=inventoryItems(),item=items.find(t=>t.id===selectedSlot)||items[0],full=used()>=cap();
  $('inventory-detail').textContent=item?(item.id==='job'?'廃品：'+item.name+' ／ 解体台へ運ぶ':item.name+' · '+MAT[item.mat].name+' ×'+item.qty+' ／ 部品置き場へ'):'廃品・部品を拾うとここに入る';
  $('inventory-status').textContent=full?'満杯':('空き '+Math.max(0,cap()-used())+' 枠');
  $('inventory-dock').classList.toggle('full',full);
 }
 function renderInventory(){
  const items=inventoryItems();if(selectedSlot&&!items.some(t=>t.id===selectedSlot))selectedSlot=null;
  const bar=$('hotbar'),scroll=bar.scrollLeft;
  $('inventory-count').textContent=used()+' / '+cap()+' 枠';
  bar.innerHTML=items.map((t,i)=>'<button class="hot-slot occupied '+(selectedSlot===t.id?'selected':'')+'" data-slot="'+esc(t.id)+'" aria-label="'+esc(t.name)+' '+t.qty+'個" title="'+esc(t.name)+'"><small class="slot-number">'+(i+1)+'</small>'+inventoryIcon(t)+'<b>'+esc(t.name)+'</b><span class="slot-quantity">×'+t.qty+'</span></button>').join('')+Array.from({length:Math.max(0,cap()-items.length)},(_,i)=>'<div class="hot-slot empty"><small class="slot-number">'+(items.length+i+1)+'</small><b>＋</b><span>空き枠</span></div>').join('');
  bar.scrollLeft=scroll;inventoryDetail();
 }
 function updateWorldLabels(){
  const goal=routeDestination?.key||worldGoal().key,p=S.worldPos;
  for(const [k,label] of Object.entries(stationSigns)){const st=WORLD_STATIONS[k];label.visible=!!st&&(k===goal||worldDistance(p,st.x,st.z)<5.8)}
  yardSign.visible=goal==='junk'&&worldDistance(p,-11,-6.6)>4.5;
  for(let i=0;i<D.length;i++){const q=junkPosition(i);junkGroups[i].label.visible=S.lv>=D[i].level&&worldDistance(p,q.x,q.z)<3.2}
 }

 
 let facilitySig='';
 function refreshFacilities(){
  const sig=[S.lift,S.rack,S.dispatch].join(':');if(sig===facilitySig)return;facilitySig=sig;
  clearGroup(liftVisual);clearGroup(rackVisual);clearGroup(dispatchVisual);
  if(S.lift>1){for(const x of [-1.75,1.75]){cyl(liftVisual,.17,.17,.88,0x678e88,x,.61,0);cyl(liftVisual,.1,.1,.82,0xc1d5cd,x,.75,0)}
   box(liftVisual,4.45,.12,.19,S.lift>=6?0xe6c16a:0x80baa0,0,1.24,-1.25);for(let i=0;i<Math.min(10,S.lift-1);i++)box(liftVisual,.18,.08,.04,0x9bd7a8,-1.8+i*.37,1.25,-1.35)
  }
  if(S.lift>=4){box(liftVisual,.2,1.75,.23,M.dark,1.93,2.15,-.86);box(liftVisual,1.35,.19,.24,M.gold,1.35,2.95,-.86);cyl(liftVisual,.12,.12,.73,M.metal,.81,2.53,-.86);box(liftVisual,.33,.15,.31,M.dark,.81,2.1,-.86)}
  if(S.rack>1){for(const x of [-2.25,2.25])box(rackVisual,.11,1.65,.13,0x405c5b,x,.85,-1.45);box(rackVisual,4.65,.1,.62,0x76998a,0,1.43,-1.35);for(let i=0;i<Math.min(8,S.rack+1);i++)box(rackVisual,.43,.35,.48,[M.metal,M.gold,M.green][i%3],-1.95+i*.55,1.65,-1.35)}
  if(S.dispatch>1){box(dispatchVisual,2.5,.14,.7,0x577c70,-1.05,1.0,-1.03);for(let i=0;i<8;i++)cyl(dispatchVisual,.11,.11,.65,0xa4b6ac,-2.1+i*.3,1.12,-1.03).rotation.x=Math.PI/2;for(let i=0;i<Math.min(6,S.dispatch-1);i++)box(dispatchVisual,.31,.3,.3,0xc5a269,-2.08+i*.38,1.35,-1.03)}
 }
 function updateBatchIndicator(){
  const b=S.batch,q=S.beltQueue[0];$('batch-indicator').hidden=!b&&!q;if(!b&&!q)return;
  $('batch-title').textContent=b?'加工中：'+RECIPE[b.i].name+' · '+Math.ceil(b.remaining)+'秒':'搬送中：'+S.beltQueue.length+' 部品';
  $('batch-fill').style.width=(100*(1-(b||q).remaining/(b||q).total))+'%';
 }

 let guidanceSignature='';
 function updateGuidance(g=worldGoal()){
  const near=goalReady(),label=['','搬入','設置','解体','保管','出荷','強化'][g.step]||'作業',w=workMode?currentWork():null;
  const distant={1:'搬入口で廃品を拾う',2:'解体台へ廃品を運ぶ',3:'解体台で部品を外す',4:'部品を置き場へ運ぶ',5:'出荷口で素材を売る',6:'能力店で持ち物を増やす'};
  const nearby={1:'「拾う」を押そう',2:'「廃品を置く」を押そう',3:'「分解する」を押そう',4:'「部品を置く」を押そう',5:'「資源を出荷」を押そう',6:'能力店で持ち物を増やす'};
  const title=w?w.op.instruction:g.key==='belt'?(near?'「コンベアに載せる」を押そう':'部品をコンベアへ運ぶ'):(near?nearby:distant)[g.step]||g.title;
  const detail=w?w.p.name+' ／ '+w.op.name+' ／ '+Math.round(worldProgress*100)+'%':g.detail;
  const sig=[label,title,detail].join('|');
  if(sig!==guidanceSignature){guidanceSignature=sig;$('mission-step').textContent='今やること ／ '+label;$('mission-title').textContent=title;$('mission-detail').textContent=detail}
 }
 function missionUI(g){
  updateGuidance(g);
  const next=D.find(d=>d.level>S.lv);
  $('next-unlock').textContent=S.contract?'受注：'+D[S.contract.type].name+' · 報酬 ＋'+num(S.contract.reward):(next?'次の解放：'+next.name+' Lv.'+next.level:'全廃品解放済み');
  const bar=$('job-progress');bar.hidden=!S.job;
  if(S.job)bar.firstElementChild.style.width=(S.job.done.length/allParts(S.job).length*100)+'%';
  updateBatchIndicator();
 }


 const WORK_ICONS={turn:'↺',cut:'↔',pull:'↑',hammer:'●'};
 function currentWork(){const p=nextWorldPart();return p?{p,op:workOperation(p)}:null}
 function workTarget(){if(!highlightAnchor)return null;const v=new THREE.Vector3();highlightAnchor.getWorldPosition(v);v.y+=.17;return v}
 function projectedTarget(){
  const pos=workTarget();if(!pos)return null;const v=pos.project(camera),r=renderer.domElement.getBoundingClientRect();
  if(v.z<-1||v.z>1)return null;
  return {x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2}
 }
 function beginWork(){
  if(!S.job||!nearWorld('bench')||used()>=cap())return false;
  cancelRoute();keys.clear();resetStick();stopHold();workMode=true;workGestureState=null;document.body.classList.add('work-mode');$('work-assist').hidden=false;$('part-target').hidden=false;updateGuidance();updateNear(true);return true
 }
 function endWork(){
  if(!workMode)return;workMode=false;workGestureState=null;workTool.visible=false;document.body.classList.remove('work-mode');$('work-assist').hidden=true;$('part-target').hidden=true;guidanceSignature='';updateGuidance();updateNear(true)
 }
 function updateWorkVisual(t){
  if(!workMode||!S.job||!nearWorld('bench')||used()>=cap()){if(workMode)endWork();workTool.visible=false;return}
  const w=currentWork();if(!w)return;
  const {p,op}=w,pos=workTarget(),screen=projectedTarget(),ret=$('part-target');
  ret.hidden=!screen;
  if(screen){ret.style.left=screen.x+'px';ret.style.top=screen.y+'px';ret.dataset.kind=op.kind;ret.style.setProperty('--work-fill',Math.round(worldProgress*100)+'%');$('part-target-mark').textContent=WORK_ICONS[op.kind]}
  if(!pos)return;
  const sig=p.id+':'+op.name;if(sig!==workToolSig){
   workToolSig=sig;clearGroup(workTool);
   if(op.kind==='turn'){cyl(workTool,.065,.065,.52,M.metal,0,.29,0);cyl(workTool,.13,.13,.39,M.gold,0,.73,0);if(op.name.startsWith('電動'))box(workTool,.31,.38,.21,M.dark,.12,.72,0)}
   else if(op.kind==='hammer'){box(workTool,.075,.56,.075,0xb58c52,0,.28,0);box(workTool,.42,.16,.22,M.metal,0,.6,0)}
   else if(op.kind==='cut'||op.tool==='pliers'){for(const x of [-1,1]){const a=group(workTool,x*.095,.22,0);a.rotation.z=x*.32;box(a,.08,.38,.08,M.orange,0,.18,0);box(a,.055,.25,.055,M.metal,0,-.12,0)}}
   else{box(workTool,.21,.13,.17,0xebba8c,0,.27,0);for(let i=0;i<3;i++)box(workTool,.045,.15,.065,0xebba8c,(i-1)*.07,.18,.08)}
  }
  workTool.visible=true;workTool.position.copy(pos);workTool.position.x+=.38;workTool.position.y+=.1;workTool.rotation.set(0,op.kind==='turn'?-worldProgress*Math.PI*5:0,op.kind==='hammer'?Math.sin(t*.018)*.13:0);
  if(highlight&&highlightBase){highlight.position.copy(highlightBase);highlight.rotation.y=op.kind==='turn'?-worldProgress*Math.PI*4:0;highlight.position.y+=op.kind==='pull'?worldProgress*.48:op.kind==='turn'?worldProgress*.15:0;highlight.position.x+=op.kind==='hammer'&&workGestureState?Math.sin(t*.09)*.035:0}
 }
 function toolSound(kind,done=false){
  if(!S.sound)return;
  const now=performance.now();if(!done&&now-workSoundTime<85)return;workSoundTime=now;
  try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();
   o.type=kind==='turn'?'square':kind==='cut'?'triangle':kind==='hammer'?'sawtooth':'sine';
   const hz=done?730:kind==='hammer'?125:kind==='cut'?490:kind==='turn'?260:320;
   o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(done?1120:hz*.52,t+.08);
   g.gain.setValueAtTime(done?.055:.025,t);g.gain.exponentialRampToValueAtTime(.001,t+.095);o.connect(g);g.connect(audio.destination);o.start();o.stop(t+.105)
  }catch(_){}
 }
 function flyPart(part,origin){
  if(!origin)return;const mesh=partModel(part,scene,.62);mesh.position.copy(origin);
  fx.push({mesh,from:origin.clone(),age:0,duration:.48,kind:'part'});
 }
 function spark(origin){
  if(!origin)return;
  for(let i=0;i<3;i++){const mesh=box(scene,.06,.06,.06,mat(0xf9d478,.5,0xffc66b),origin.x,origin.y,origin.z);fx.push({mesh,from:origin.clone(),age:0,duration:.23+i*.045,kind:'spark',vx:(i-1)*1.7,vz:(i%2-.5)*1.8})}
 }
 function animateEffects(dt){
  for(let i=fx.length-1;i>=0;i--){const e=fx[i];e.age+=dt;const t=Math.min(1,e.age/e.duration);
   if(e.kind==='part'){e.mesh.position.set(e.from.x+(S.worldPos.x-e.from.x)*t,e.from.y+(1.2-e.from.y)*t+Math.sin(t*Math.PI)*.65,e.from.z+(S.worldPos.z-e.from.z)*t);e.mesh.rotation.y=t*Math.PI*2;e.mesh.scale.setScalar(.62*(1-.55*t))}
   else{e.mesh.position.set(e.from.x+e.vx*t,e.from.y+Math.sin(t*Math.PI)*.6,e.from.z+e.vz*t);e.mesh.scale.setScalar(1-t)}
   if(t>=1){scene.remove(e.mesh);fx.splice(i,1)}
  }
 }
 function performGesture(kind,amount,id){
  const w=currentWork();if(!workMode||!w||w.p.id!==id||w.op.kind!==kind||amount<=0)return false;
  const origin=workTarget(),before=worldProgress,complete=worldGesture(kind,Math.min(1,amount),id);
  if(complete){flyPart(w.p,origin);toolSound(kind,true);workGestureState=null}
  else if(worldProgress>before){toolSound(kind);if((kind==='cut'||kind==='hammer')&&fx.length<16)spark(origin)}
  return complete
 }
 function beginPartGesture(e){
  if(!workMode)return false;
  if(workGestureState)return true;
  const w=currentWork(),center=projectedTarget();if(!w||!center)return true;
  const dx=e.clientX-center.x,dy=e.clientY-center.y,r=Math.hypot(dx,dy);
  if(r>Math.max(82,Math.min(112,renderer.domElement.clientWidth*.19))){toast('黄色い印の部品を操作しよう');return true}
  e.preventDefault();renderer.domElement.setPointerCapture?.(e.pointerId);
  workGestureState={pid:e.pointerId,id:w.p.id,kind:w.op.kind,cx:center.x,cy:center.y,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,angle:Math.atan2(dy,dx),radius:r,travel:0};return true
 }
 function movePartGesture(e){
  if(!workMode)return false;const g=workGestureState;if(!g||e.pointerId!==g.pid)return true;
  const x=e.clientX-g.cx,y=e.clientY-g.cy,r=Math.hypot(x,y),a=Math.atan2(y,x),dx=e.clientX-g.x,dy=e.clientY-g.y;let units=0;
  if(g.kind==='turn'){const da=Math.atan2(Math.sin(a-g.angle),Math.cos(a-g.angle));if(r>=11&&g.radius>=11&&r<=135)units=Math.max(0,-da)/(Math.PI*2.1)}
  else if(g.kind==='cut'&&Math.abs(dx)>Math.abs(dy)*.7&&Math.abs(y)<85){const d=Math.abs(e.clientX-g.startX);if(d>g.travel){units=(d-g.travel)/100;g.travel=d}}
  else if(g.kind==='pull'){const d=Math.max(0,g.startY-e.clientY);if(d>g.travel){units=(d-g.travel)/95;g.travel=d}}
  g.x=e.clientX;g.y=e.clientY;g.angle=a;g.radius=r;
  if(units>0)performGesture(g.kind,Math.min(.45,units),g.id);return true
 }
 function endPartGesture(e,cancel=false){
  if(!workMode&&!workGestureState)return false;
  const g=workGestureState;if(g&&g.pid===e.pointerId){workGestureState=null;if(!cancel&&g.kind==='hammer'&&Math.hypot(e.clientX-g.startX,e.clientY-g.startY)<24)performGesture('hammer',1/3,g.id)}
  return true
 }
 function assistWork(){const w=currentWork();if(w&&workMode)performGesture(w.op.kind,w.op.kind==='hammer'?1/3:.22,w.p.id)}
 $('work-assist').onclick=assistWork;

 function stateUI(){
  syncFactoryLayout();if(workMode&&(!S.job||used()>=cap()||!nearWorld('bench')))endWork();const g=worldGoal();$('stats').innerHTML='<div class="stat money"><small>コイン</small><b>◈ '+num(S.money)+'</b></div><div class="stat"><small>職人レベル</small><b>Lv.'+S.lv+'</b></div>';
  missionUI(g);
  renderInventory();refreshFacilities();refreshBeltMeshes();
  updateBench();cargoUpdate();
  for(let i=0;i<D.length;i++){const u=S.lv>=D[i].level,j=junkGroups[i];j.g.visible=u;j.model.visible=u}updateWorldLabels();
  if(modalType)renderModal();updateNear(true)
 }
 const getGoal=()=>{const g=worldGoal();return g.key==='junk'?junkPosition(g.type||0):(WORLD_STATIONS[g.key]||WORLD_STATIONS.bench)};
 let nearSig='',nearAction=null;
 function candidate(){
  const list=[];
  if(!S.job&&!S.carryJob&&used()<cap())D.forEach((d,i)=>{if(S.lv>=d.level&&S.money>=d.fee&&nearJunk(i)){const p=junkPosition(i);list.push({key:'junk',i,name:d.name,detail:(S.contract?.type===i?CONDITIONS[S.contract.condition].name+' ・ 受注報酬 ＋'+num(S.contract.reward)+' ・ ':'')+(d.fee?'仕入れ ◈ '+d.fee:'無料で拾える'),action:'拾う (E)',d:worldDistance(S.worldPos,p.x,p.z)})}});
  for(const [key,p] of Object.entries(WORLD_STATIONS))if(nearWorld(key)){
   let v={key,name:p.name,d:worldDistance(S.worldPos,p.x,p.z)};
   if(key==='bench'){if(S.carryJob&&!S.job)Object.assign(v,{detail:'持っている廃品を台に置く',action:'廃品を置く (E)',kind:'install'});else if(S.job&&used()<cap()){const p=nextWorldPart();Object.assign(v,{detail:p?p.name+' · '+workOperation(p).name+' · '+S.job.done.length+'/'+allParts(S.job).length:'解体中',action:'分解する (E)',kind:'work'})}else Object.assign(v,{detail:S.job?'持ち物がいっぱい。部品置き場へ':'搬入口から廃品を運ぼう',action:'解体できない',disabled:true})}
   else if(key==='storage')Object.assign(v,{detail:S.tray.length?'部品 '+S.tray.length+' 個を保管':'持っている部品がありません',action:'部品を置く (E)',disabled:!S.tray.length});
   else if(key==='belt')Object.assign(v,{detail:'搬送中 '+S.beltQueue.length+'/'+BELT_LIMIT+' 枠',action:'コンベアに載せる (E)',disabled:!S.tray.length||S.beltQueue.length>=BELT_LIMIT});
   else if(key==='shipping')Object.assign(v,{detail:'売却額 ◈ '+num(shippingValue()),action:'資源を出荷 (E)',disabled:shippingValue()<=0});
   else if(key==='shop')Object.assign(v,{detail:'持てる数・歩く速さ・工具を強化',action:'能力店を開く (E)'});
   else Object.assign(v,{detail:S.batch?'加工中：'+RECIPE[S.batch.i].name:'回収素材の加工・精製',action:'加工機を使う (E)'});
   list.push(v)
  }
  const g=worldGoal();
  if(arrivalFocus&&!destinationInRange(arrivalFocus))arrivalFocus=null;
  const match=(v,d)=>d&&v.key===d.key&&(v.key!=='junk'||v.i===d.type);
  return list.sort((a,b)=>{const pref=v=>match(v,arrivalFocus)?0:match(v,g)&&!v.disabled?1:2;return pref(a)-pref(b)||a.d-b.d})[0]||null
 }
 function updateNear(force=false){
  nearAction=candidate();if(workMode){const w=currentWork();$('nearby').hidden=false;$('near-name').textContent=w?w.op.name:'解体';$('near-detail').textContent=w?w.p.name+' · '+w.op.instruction:'';$('action-button').textContent='作業を終了 (E)';$('action-button').disabled=false;$('work-progress').style.display='block';$('work-progress').firstElementChild.style.width=(worldProgress*100)+'%';nearSig='';return}const n=nearAction,sig=n?[n.key,n.i,n.detail,n.action,n.disabled].join(':'):'none';
  if(force||sig!==nearSig){nearSig=sig;$('nearby').hidden=!n;$('near-name').textContent=n?n.name:'';$('near-detail').textContent=n?n.detail:'';$('action-button').textContent=n?n.action:'作業 (E)';$('action-button').disabled=!n||!!n.disabled}
  $('work-progress').style.display=n?.kind==='work'?'block':'none';$('work-progress').firstElementChild.style.width=(worldProgress*100)+'%'
 }
 function doAction(n){
  if(workMode){endWork();return}
  if(!n||n.disabled||modalType)return;
  if(route)cancelRoute();
  if(n.key==='junk'){worldPickup(n.i);return}
  if(n.key==='bench'){if(n.kind==='install')worldInstall();else if(n.kind==='work')beginWork();return}
  if(n.key==='storage'){worldDeposit(selectedSlot&&selectedSlot!=='job'?selectedSlot:null);return}
  if(n.key==='belt'){worldBeltDeposit(selectedSlot&&selectedSlot!=='job'?selectedSlot:null);return}
  if(n.key==='shipping'){worldSell();return}
  if(n.key==='shop'||n.key==='process')openModal(n.key)
 }
 function stopHold(){held=false;heldBy=null}
 const priceFacility=k=>Math.round((k==='station'?240:310)*Math.pow(1.75,S[k]-1));
 function openModal(type){endWork();modalType=type;if(type!=='travel')cancelRoute();stopHold();keys.clear();resetStick();$('modal-back').hidden=false;renderModal()}
 function closeModal(){modalType=null;$('modal-back').hidden=true;stopHold();keys.clear();resetStick()}

 function factoryLayoutHTML(){
  const disabled=!!(S.job||S.carryJob||S.batch||S.beltQueue.length);
  const names={bench:'解体台',storage:'部品置き場',process:'加工機',shipping:'出荷口',belt:'搬送コンベア'};
  if(layoutSelected==='belt'&&!S.beltOwned)layoutSelected='bench';
  const cards=Object.keys(BASE_LAYOUT).filter(k=>k!=='belt'||S.beltOwned).map(k=>'<button class="layout-choice '+(layoutSelected===k?'selected':'')+'" data-layout-select="'+k+'">'+names[k]+'</button>').join('');
  const bays=BAYS.map((b,i)=>{const k=Object.keys(S.layout).find(n=>S.layout[n]===i&&(n!=='belt'||S.beltOwned));return '<button class="layout-bay '+(k===layoutSelected?'selected':'')+'" data-bay="'+i+'" style="grid-column:'+([2,3,2,3,1,2][i])+';grid-row:'+([1,1,3,3,2,2][i])+'" '+(disabled?'disabled':'')+'><small>区画 '+(i+1)+'</small><b>'+(k?names[k]:'空き')+'</b></button>'}).join('');
  return '<div class="modal-kicker">工場の設計</div><h2>設備の配置を変える</h2><p>移したい設備を選び、床の区画を押す。ほかの設備がある場合は入れ替えます。搬入口と能力店は固定です。</p>'+(disabled?'<div class="contract-active">解体・加工・コンベア搬送を終えると配置変更できます。</div>':'')+'<h3>1. 設備を選ぶ</h3><div class="layout-choices">'+cards+'</div><h3>2. 移動先を選ぶ</h3><div class="layout-board"><div class="layout-fixed yard">搬入口（固定）</div>'+bays+'<div class="layout-fixed shop">能力店（固定）</div></div><p>6つの安全な設置区画。通路を確保したまま移動できます。</p><button data-layout-back>能力店に戻る</button>'
 }
 function vehicleShopHTML(){
  const rows=Object.entries(TRANSPORT).map(([k,t])=>{const owned=k==='foot'||S.transport[k],active=S.transport.mode===k,locked=!owned&&S.lv<t.level,full=used()>S.capacity+t.bonus;return '<div class="vehicle-row"><div><b>'+t.name+(active?'（使用中）':'')+'</b><small>持ち物 '+(S.capacity+t.bonus)+' 枠 ・ 速度 '+Math.round(t.speed*100)+'%</small></div><button class="primary" data-vehicle="'+k+'" '+(active||locked||full||(!owned&&S.money<t.price)?'disabled':'')+'>'+(active?'使用中':locked?'Lv.'+t.level:full?'荷物を降ろす':owned?'切り替え':'購入 ◈ '+num(t.price))+'</button></div>'}).join('');
  return '<h3>運搬設備</h3><div class="vehicle-shop">'+rows+'</div><h3>工場のレイアウト</h3><p>自分が運びやすい工場に並べ替えよう。</p><button class="primary" data-layout-open>設備を配置する</button><div class="vehicle-row"><div><b>搬送コンベア</b><small>自分で載せた部品を置き場へ搬送。最大8部品。</small></div><button class="primary" data-buy-belt '+(S.beltOwned||S.lv<BELT_LEVEL||S.money<BELT_PRICE?'disabled':'')+'>'+(S.beltOwned?'購入済み':S.lv<BELT_LEVEL?'Lv.'+BELT_LEVEL:'購入 ◈ '+num(BELT_PRICE))+'</button></div>'
 }

 function renderModal(){
  const row=(title,detail,btn)=>'<div class="modal-row"><div><b>'+title+'</b><small>'+detail+'</small></div>'+btn+'</div>';
  const button=(attr,label,disabled=false)=>'<button class="primary" '+attr+' '+(disabled?'disabled':'')+'>'+label+'</button>';
  let h='';
  if(modalType==='layout'){
   h=factoryLayoutHTML();
  }else if(modalType==='travel'){
   h=travelMenuHTML();
  }else if(modalType==='shop'){
   h='<div class="modal-kicker">PLAYER UPGRADE / 能力店</div><h2>自分を強化</h2><p>所持金 ◈ '+num(S.money)+' ・ 工場での作業を効率化しよう。</p><div class="modal-grid">'+[['capacity','手持ちの枠',S.capacity+' 枠',(S.capacity+1)+' 枠'],['speed','歩く速さ',Math.round((1+(S.speed-1)*.18)*100)+'%',Math.round((1+S.speed*.18)*100)+'%']].map(([k,n,a,b])=>'<div class="ability"><small>Lv.'+S[k]+'</small><h3>'+n+'</h3><strong>'+a+'</strong><p>次：'+(S[k]>=20?'最大':b)+'</p>'+button('data-up="'+k+'"','強化 ◈ '+num(abilityPrice(k)),S[k]>=20||S.money<abilityPrice(k))+'</div>').join('')+ '</div>'+vehicleShopHTML()+'<h3>工具の強化・修理</h3>'+Object.keys(TOOLS).map(k=>row(TOOLS[k].name,'Lv.'+S.tools[k].lv+(k==='hand'?'':' ・ 耐久 '+S.tools[k].wear+'%'),'<div class="row-actions">'+button('data-up="'+k+'"','強化 ◈ '+num(upgradePrice(k)),S.tools[k].lv>=20||S.money<upgradePrice(k))+(k==='hand'?'':button('data-repair="'+k+'"','修理 ◈ '+num(repairPrice(k)),S.tools[k].wear===100||S.money<repairPrice(k)))+'</div>')).join('')+'<h3>工場設備</h3>'+[['station','加工速度'],['market','買取価格']].map(([k,n])=>row(n,'Lv.'+S[k],button('data-up="'+k+'"','強化 ◈ '+num(priceFacility(k)),S[k]>=20||S.money<priceFacility(k)))).join('')+'<h3>工場を拡張する</h3>'+Object.entries(FACILITIES).map(([k,f])=>row(f.name,'Lv.'+S[k]+' ・ '+f.desc,button('data-up="'+k+'"','強化 ◈ '+num(facilityPrice(k)),S[k]>=12||S.money<facilityPrice(k)))).join('')
  }else if(modalType==='process'){
   h='<div class="modal-kicker">工場 / 加工機</div><h2>素材を加工する</h2><p>開始後は機械が動くので、解体や運搬に戻れる。加工に使う素材は出荷されない。</p>'+(S.batch?'<div class="contract-active">加工中：'+RECIPE[S.batch.i].name+' · 残り '+Math.ceil(S.batch.remaining)+' 秒</div>':'')+RECIPE.map((r,i)=>row(r.name,MAT[r.input].name+' '+availableStock(r.input)+'/'+r.n+' → '+MAT[r.out].name+' ×'+r.m+' ・ 約 '+Math.ceil(Math.max(2,(r.steps-(S.process[i]||0))*1.6/S.station))+' 秒',button('data-process="'+i+'"',S.lv<r.level?'Lv.'+r.level:S.batch?'稼働中':'加工開始',!!S.batch||S.lv<r.level||availableStock(r.input)<r.n))).join('')
  }else if(modalType==='orders'){
   const qs=makeOrders(S.orders.cycle,S.orders.level),active=S.contract;
   const contractHTML=active?'<div class="contract-active"><b>'+D[active.type].name+' ・ '+CONDITIONS[active.condition].name+'</b><p>解体完了で通常報酬に ＋'+num(active.reward)+' コイン</p>'+button('data-contract-cancel','受注を取り消す',!!S.job||!!S.carryJob)+'</div>':contractOffers().map(c=>row(D[c.type].name+' ・ '+CONDITIONS[c.condition].name,'追加報酬 ＋'+num(c.reward)+' コイン · '+(c.condition===1?'難易度高め':c.condition===2?'レア部品が出やすい':'標準の解体'),button('data-contract="'+c.id+'"','受注する',!!S.job||!!S.carryJob||S.money<D[c.type].fee))).join('');
   h='<div class="modal-kicker">CONTRACTS</div><h2>仕事を選ぶ</h2><p>特別受注 '+S.contractCount+' 件達成。期限なし・自由に挑戦できる。</p><h3>特別受注</h3>'+contractHTML+'<h3>素材納品・依頼セット '+(S.orders.cycle+1)+'</h3>'+qs.map(q=>{const n=q.kind==='mat'?availableStock(q.mat):S.stats.jobs-S.orders.base;return row(q.kind==='mat'?MAT[q.mat].name+' ×'+q.n+' 納品':'廃品 '+q.n+' 台を解体',Math.min(n,q.n)+'/'+q.n+' ・ 報酬 ◈ '+num(q.reward),button('data-order="'+q.id+'"',S.orders.claimed.includes(q.id)?'達成済み':'受け取る',n<q.n||S.orders.claimed.includes(q.id)))}).join('')+button('data-renew','次の依頼へ',S.orders.claimed.length<3)+'<h3>解体図鑑</h3>'+D.map((d,i)=>row(d.name,'解放 Lv.'+d.level+' ・ 解体 '+(S.catalog[i]||0)+' 台','')).join('')+'<h3>実績</h3>'+ACH.map(([name,k,n])=>row(name,num(Math.min(S.stats[k],n))+'/'+num(n),S.stats[k]>=n?'達成':'')).join('')
  }else{
   h='<div class="modal-kicker">DATA / SETTINGS</div><h2>設定・引き継ぎ</h2><p>作業ごとに自動保存されます。'+(saveWarning?'保存失敗：コードを控えてください。':'')+'</p><div class="settings-actions"><button data-sound>効果音 '+(S.sound?'ON':'OFF')+'</button><button data-camera>視点を初期化</button></div><h3>引き継ぎコード</h3><textarea id="save-export" readonly>'+encode()+'</textarea><button data-copy>コピー</button><h3>別の端末から引き継ぐ</h3><textarea id="save-import" placeholder="SW1. から始まるコード"></textarea><div class="settings-actions"><button class="primary" data-import>読み込む</button><button class="danger" data-reset>リセット</button><a href="legacy.html" style="color:#efcf8b">2D版</a></div>'
  }
  $('modal-content').innerHTML=h
 }
 $('modal-close').onclick=closeModal;$('modal-back').addEventListener('click',e=>{if(e.target===$('modal-back'))closeModal()});
 $('modal-content').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;
  if(d.vehicle){worldVehicle(d.vehicle)}else if(d.buyBelt!==undefined){worldBuyBelt()}else if(d.layoutOpen!==undefined){openModal('layout')}else if(d.layoutBack!==undefined){openModal('shop')}else if(d.layoutSelect){layoutSelected=d.layoutSelect;renderModal()}else if(d.bay!==undefined){if(!worldRelocate(layoutSelected,Number(d.bay)))toast('作業を終えてから配置しよう')}else if(d.travel!==undefined){const dest=makeDestination(d.travel,d.junkType===undefined?undefined:Number(d.junkType));closeModal();if(dest)startRoute(dest)}else if(d.travelStop!==undefined){cancelRoute();closeModal()}else if(d.contract!==undefined){if(worldAcceptContract(Number(d.contract)))closeModal()}else if(d.contractCancel!==undefined)worldCancelContract();else if(d.up)worldUpgrade(d.up);else if(d.repair)worldRepair(d.repair);else if(d.process!==undefined){if(worldProcess(Number(d.process)))closeModal()}else if(d.order)worldClaim(d.order);else if(d.renew!==undefined)worldRenew();else if(d.sound!==undefined){S.sound=!S.sound;notify('効果音 '+(S.sound?'ON':'OFF'))}else if(d.camera!==undefined){yaw=0;pitch=.88;distance=14.5;closeModal()}else if(d.copy!==undefined){const t=$('save-export');t.select();if(navigator.clipboard)navigator.clipboard.writeText(t.value).then(()=>toast('コピーした')).catch(()=>toast('選択したコードをコピーしてね'));else{try{document.execCommand('copy');toast('コピーした')}catch(_){toast('選択したコードをコピーしてね')}}}
  else if(d.import!==undefined){try{const code=$('save-import').value;if(confirm('引き継ぎデータに切り替える？')){worldImport(code);closeModal()}}catch(error){toast(error.message)}}else if(d.reset!==undefined&&confirm('すべての進行を消して最初からやり直す？')){worldReset();closeModal()}
 });
 $('travel-menu').onclick=()=>openModal('travel');$('orders-button').onclick=()=>openModal('orders');$('settings-button').onclick=()=>openModal('settings');$('map-toggle').onclick=()=>{const m=$('minimap');m.hidden=!m.hidden;$('map-toggle').setAttribute('aria-expanded',String(!m.hidden));$('map-toggle').classList.toggle('active',!m.hidden)};
 $('hotbar').addEventListener('click',e=>{const b=e.target.closest('[data-slot]');if(b){selectedSlot=selectedSlot===b.dataset.slot?null:b.dataset.slot;document.querySelectorAll('[data-slot]').forEach(el=>el.classList.toggle('selected',el.dataset.slot===selectedSlot));inventoryDetail()}});
 let yaw=0,pitch=.88,distance=14.5,walkTime=0,keys=new Set(),stickId=null,sx=0,sy=0;
 function resetStick(){stickId=null;sx=sy=0;$('knob').style.transform='translate(-50%,-50%)'}
 function stickMove(e){const r=$('stick').getBoundingClientRect(),m=r.width*.31;let x=(e.clientX-r.left-r.width/2)/m,y=(e.clientY-r.top-r.height/2)/m;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}sx=x;sy=y;$('knob').style.transform='translate(calc(-50% + '+x*m+'px),calc(-50% + '+y*m+'px))'}
 $('stick').addEventListener('pointerdown',e=>{if(modalType)return;e.preventDefault();if(route)cancelRoute();arrivalFocus=null;stickId=e.pointerId;$('stick').setPointerCapture(e.pointerId);stickMove(e)});
 $('stick').addEventListener('pointermove',e=>{if(e.pointerId===stickId)stickMove(e)});for(const n of ['pointerup','pointercancel','lostpointercapture'])$('stick').addEventListener(n,e=>{if(e.pointerId===stickId)resetStick()});
 $('action-button').addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();heldBy=e.pointerId;try{$('action-button').setPointerCapture(e.pointerId)}catch(_){}doAction(nearAction)});
 for(const n of ['pointerup','pointercancel','lostpointercapture'])$('action-button').addEventListener(n,()=>stopHold());
 $('action-button').addEventListener('click',e=>{if(e.detail===0)doAction(nearAction)});
 window.addEventListener('keydown',e=>{if(e.key==='Escape'){if(modalType)closeModal();else if(workMode)endWork();else if(route)cancelRoute();return}if(workMode&&e.code==='Space'&&!e.repeat&&!modalType){e.preventDefault();assistWork();return}if(modalType||e.target.closest?.('input,textarea'))return;const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','e'].includes(k)){e.preventDefault();keys.add(k);if(k==='e'&&!e.repeat)doAction(nearAction);else if(k!=='e'){if(route)cancelRoute();arrivalFocus=null}}});
 window.addEventListener('keyup',e=>{const k=e.key.toLowerCase();keys.delete(k);if(k==='e')stopHold()});
 window.addEventListener('blur',()=>{keys.clear();stopHold();resetStick();cancelRoute();workGestureState=null});
 $('zoom-in').onclick=()=>distance=Math.max(8,distance-2);$('zoom-out').onclick=()=>distance=Math.min(24,distance+2);
 const raycaster=new THREE.Raycaster(),mouse=new THREE.Vector2(),canvas=renderer.domElement;
 function rayHit(x,y){const r=canvas.getBoundingClientRect();mouse.set((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);raycaster.setFromCamera(mouse,camera);const hits=raycaster.intersectObjects(targets.filter(g=>g.visible),true);for(const hit of hits){let o=hit.object;while(o&&!o.userData.hit)o=o.parent;if(o?.userData.hit)return o.userData.hit}return null}
 let camPointer=null,startX=0,startY=0,lastX=0,lastY=0,moved=false;
 canvas.addEventListener('pointerdown',e=>{if(modalType||e.button!==0)return;if(beginPartGesture(e))return;camPointer=e.pointerId;startX=lastX=e.clientX;startY=lastY=e.clientY;moved=false;canvas.setPointerCapture(e.pointerId)});
 canvas.addEventListener('pointermove',e=>{if(movePartGesture(e))return;if(e.pointerId!==camPointer)return;if(Math.hypot(e.clientX-startX,e.clientY-startY)>6)moved=true;if(moved){yaw-=(e.clientX-lastX)*.006;pitch=clamp(pitch+(e.clientY-lastY)*.004,.58,1.35)}lastX=e.clientX;lastY=e.clientY});
 canvas.addEventListener('pointerup',e=>{if(endPartGesture(e))return;if(e.pointerId!==camPointer)return;camPointer=null;if(moved)return;const hit=rayHit(e.clientX,e.clientY);if(!hit)return;if(hit.key==='junk'){
   if(!nearJunk(hit.i)){const dest=makeDestination('junk',hit.i);if(dest)startRoute(dest);return}
   if(route)cancelRoute();arrivalFocus=makeDestination('junk',hit.i);
   if(!worldPickup(hit.i)){toast(S.lv<D[hit.i].level?'Lv.'+D[hit.i].level+' で解放':'解体中、持ち物がいっぱい、または残高不足');sound('bad')}return
  }
  if(!nearWorld(hit.key)){const dest=makeDestination(hit.key);if(dest)startRoute(dest);return}
  if(route)cancelRoute();arrivalFocus=makeDestination(hit.key);
  if(hit.key==='bench'){if(S.carryJob)worldInstall();else if(S.job&&used()<cap()){beginWork()}else toast(S.job?'部品を置き場へ運ぼう':'搬入口で廃品を拾おう')}
  else if(hit.key==='storage')worldDeposit(selectedSlot&&selectedSlot!=='job'?selectedSlot:null);else if(hit.key==='belt')worldBeltDeposit(selectedSlot&&selectedSlot!=='job'?selectedSlot:null);else if(hit.key==='shipping')worldSell();else openModal(hit.key)
 });canvas.addEventListener('pointercancel',e=>{endPartGesture(e,true);camPointer=null});canvas.addEventListener('lostpointercapture',e=>{if(workGestureState?.pid===e.pointerId)endPartGesture(e,true);if(camPointer===e.pointerId)camPointer=null});canvas.addEventListener('wheel',e=>{e.preventDefault();distance=clamp(distance+e.deltaY*.013,8,24)},{passive:false});
 // Drag a hotbar item onto the nearby machine; tap still selects it.
 let slotDrag=null;
 $('hotbar').addEventListener('pointerdown',e=>{const b=e.target.closest('[data-slot]');if(b)slotDrag={id:b.dataset.slot,pid:e.pointerId,x:e.clientX,y:e.clientY}});
 document.addEventListener('pointerup',e=>{if(!slotDrag||slotDrag.pid!==e.pointerId)return;const d=slotDrag;slotDrag=null;if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<18)return;const hit=rayHit(e.clientX,e.clientY);if(d.id==='job'&&hit?.key==='bench'){if(!worldInstall())toast('解体台の近くまで歩こう')}else if(d.id!=='job'&&hit?.key==='storage'){if(!worldDeposit(d.id))toast('置き場まで歩いて運ぼう')}else if(d.id!=='job'&&hit?.key==='belt'){if(!worldBeltDeposit(d.id))toast('コンベアに近づこう・空き枠を確認してね')}});
 document.addEventListener('pointercancel',()=>slotDrag=null);
 const walkClearance=()=>S.transport.mode==='foot'?.25:S.transport.mode==='cart'?.43:.55;
 function canWalk(x,z){const r=walkClearance();return !obstacles.some(o=>o.active&&Math.abs(x-o.x)<o.w/2+r&&Math.abs(z-o.z)<o.d/2+r)}

 // A destination is independent of the recommended task. Moving never performs work automatically.
 let route=null,routeDestination=null,arrivalFocus=null;
 const TRAVEL_INFO={junk:'廃品を拾う',bench:'廃品を置く・分解する',storage:'部品を保管する',shop:'能力・工具を強化する',process:'素材を加工する',shipping:'素材を売却する',belt:'部品を置き場へ搬送する'};
 const TRAVEL_ORDER=['junk','bench','storage','process','shipping','shop'];
 function recommendedJunk(){
  const g=worldGoal();if(g.key==='junk')return g.type||0;
  if(S.contract)return S.contract.type;
  return D.reduce((best,d,i)=>d.level<=S.lv&&d.fee<=S.money?i:best,0)
 }
 function makeDestination(key,type){
  if(key==='junk'){
   const i=Number.isInteger(type)?type:recommendedJunk();
   if(!D[i]||D[i].level>S.lv)return null;
   return {key,type:i,point:junkPosition(i),name:'搬入口',detail:D[i].name,radius:1.85,range:2.35};
  }
  const st=WORLD_STATIONS[key];if(!st)return null;
  return {key,point:{x:st.x,z:st.z},name:st.name,detail:TRAVEL_INFO[key],radius:3.15,range:3.5}
 }
 function goalDestination(){const g=worldGoal();return makeDestination(g.key,g.type)}
 function destinationInRange(dest){return !!dest&&Math.hypot(S.worldPos.x-dest.point.x,S.worldPos.z-dest.point.z)<=dest.range}
 function atGoal(){return destinationInRange(goalDestination())}
 function goalReady(){const g=goalDestination();return destinationInRange(g)&&(!arrivalFocus||!destinationInRange(arrivalFocus)||(arrivalFocus.key===g.key&&(g.key!=='junk'||arrivalFocus.type===g.type)))}
 function clearRouteLine(){pathLine.visible=false}
 function cancelRoute(){
  const wasMoving=!!route;route=null;routeDestination=null;clearRouteLine();
  $('walk-to-goal').textContent='目標へ歩く';$('walk-to-goal').classList.remove('travelling');
  if(wasMoving)save()
 }
 function segmentClear(a,b){
  if(!canWalk(b.x,b.z))return false;
  // Exact continuous segment/rectangle intersection, including narrow corners.
  for(const o of obstacles){
   if(!o.active)continue;const clearance=walkClearance();let lo=0,hi=1,hit=true;
   for(const [v,d,c,r] of [[a.x,b.x-a.x,o.x,o.w/2+clearance],[a.z,b.z-a.z,o.z,o.d/2+clearance]]){
    const low=c-r+1e-8,high=c+r-1e-8;
    if(Math.abs(d)<1e-12){if(v<low||v>high){hit=false;break}}
    else{const t0=(low-v)/d,t1=(high-v)/d;lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));if(lo>hi){hit=false;break}}
   }
   if(hit&&lo<=hi)return false
  }
  return true
 }
 function findRoute(start,target,radius){
  const step=.5,W=61,H=45,minX=-15,minZ=-11,toIndex=(x,z)=>z*W+x,toPos=i=>({x:minX+(i%W)*step,z:minZ+Math.floor(i/W)*step});
  const sx=clamp(Math.round((start.x-minX)/step),0,W-1),sz=clamp(Math.round((start.z-minZ)/step),0,H-1);
  const prev=new Int32Array(W*H);prev.fill(-2);const queue=[];
  // Seed the search from all nearby grid points that are actually reachable from the exact position.
  for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){
   const x=sx+dx,z=sz+dz;if(x<0||x>=W||z<0||z>=H)continue;
   const i=toIndex(x,z),q=toPos(i);if(!canWalk(q.x,q.z)||!segmentClear(start,q))continue;
   queue.push(i)
  }
  queue.sort((a,b)=>{const x=toPos(a),y=toPos(b);return Math.hypot(x.x-start.x,x.z-start.z)-Math.hypot(y.x-start.x,y.z-start.z)});
  for(const i of queue)prev[i]=-1;
  let found=-1;
  for(let h=0;h<queue.length;h++){
   const i=queue[h],q=toPos(i),x=i%W,z=Math.floor(i/W);
   if(Math.hypot(q.x-target.x,q.z-target.z)<=radius){found=i;break}
   for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,nz=z+dz;if(nx<0||nx>=W||nz<0||nz>=H)continue;const n=toIndex(nx,nz);if(prev[n]!==-2)continue;const v=toPos(n);if(!canWalk(v.x,v.z)||!segmentClear(q,v))continue;prev[n]=i;queue.push(n)}
  }
  if(found<0)return null;
  const points=[];for(let i=found;i>=0;i=prev[i])points.push(toPos(i));points.reverse();
  // Straighten the route only when the entire shortcut is clear.
  const smooth=[];let anchor=start;
  for(let i=0;i<points.length;){let j=points.length-1;while(j>i&&!segmentClear(anchor,points[j]))j--;smooth.push(points[j]);anchor=points[j];i=j+1}
  return smooth
 }
 function remainingRoute(){
  if(!route?.length)return 0;let last=S.worldPos,n=0;for(const q of route){n+=Math.hypot(q.x-last.x,q.z-last.z);last=q}return n
 }
 function redrawRoute(){
  if(!route?.length){clearRouteLine();return}
  const points=[S.worldPos,...route].map(q=>new THREE.Vector3(q.x,.11,q.z));pathLine.geometry.dispose();pathLine.geometry=new THREE.BufferGeometry().setFromPoints(points);pathLine.computeLineDistances();pathLine.visible=true
 }
 function arrive(dest){
  cancelRoute();arrivalFocus=dest;save();updateNear(true);updateGuidance();toast(dest.name+'に到着！ 作業は自分で行おう','good')
 }
 function startRoute(dest){
  if(modalType||!dest)return false;endWork();cancelRoute();arrivalFocus=null;
  if(destinationInRange(dest)){arrive(dest);return true}
  const points=findRoute(S.worldPos,dest.point,dest.radius);
  if(!points?.length){toast('通路から手動で近づこう');return false}
  route=points;routeDestination=dest;stopHold();keys.clear();resetStick();
  $('walk-to-goal').textContent='移動を止める';$('walk-to-goal').classList.add('travelling');redrawRoute();toast(dest.name+'まで自動で歩く');return true
 }
 $('walk-to-goal').onclick=()=>{if(route)cancelRoute();else startRoute(goalDestination())};
 function routeMove(dt){
  if(!route||!routeDestination)return null;
  const dest=routeDestination;
  if(!route.length){if(destinationInRange(dest))arrive(dest);else cancelRoute();return false}
  let travel=walkingSpeed()*dt,moving=false;
  while(route.length&&travel>1e-7){
   const p=route[0],dx=p.x-S.worldPos.x,dz=p.z-S.worldPos.z,len=Math.hypot(dx,dz);
   if(len<1e-6){route.shift();continue}
   const step=Math.min(len,travel),x=S.worldPos.x+dx/len*step,z=S.worldPos.z+dz/len*step;
   if(!canWalk(x,z)||!segmentClear(S.worldPos,{x,z})){cancelRoute();toast('通路から手動で近づこう');return false}
   worldPosition(x,z);player.rotation.y=Math.atan2(dx,dz);moving=true;travel-=step;
   if(step>=len-1e-7)route.shift();else break
  }
  if(!route.length){if(destinationInRange(dest))arrive(dest);else cancelRoute()}
  return moving
 }
 function travelMenuHTML(){
  const g=goalDestination(),current=routeDestination;
  const dist=d=>Math.ceil(Math.hypot(S.worldPos.x-d.point.x,S.worldPos.z-d.point.z));
  const list=(S.beltOwned?[...TRAVEL_ORDER,'belt']:TRAVEL_ORDER).map(k=>{
   const d=makeDestination(k),recommended=d.key===g?.key&&(d.key!=='junk'||d.type===g.type);
   return '<button class="travel-choice '+(recommended?'recommended':'')+'" data-travel="'+k+'" '+(k==='junk'?'data-junk-type="'+d.type+'"':'')+'><span><b>'+d.name+'</b><small>'+esc(d.detail)+'</small></span><span class="travel-distance">'+(recommended?'<em>次の作業</em>':'')+(destinationInRange(d)?'近くにいます':dist(d)+' m')+' <span>›</span></span></button>'
  }).join('');
  const junk=D.map((d,i)=>({d,i})).filter(v=>v.d.level<=S.lv).map(({d,i})=>'<button class="travel-junk" data-travel="junk" data-junk-type="'+i+'">'+esc(d.name)+' <small>'+(d.fee?'◈ '+num(d.fee):'無料')+'</small></button>').join('');
  return '<div class="modal-kicker">工場内の移動</div><h2>行き先を選ぶ</h2><p>無料で目的地まで歩く。到着後の作業は手動。移動中もスティックやキーで中止できます。</p>'+(current?'<div class="contract-active">移動中：'+esc(current.name)+' <button data-travel-stop>停止</button></div>':'')+'<div class="travel-list">'+list+'</div><details class="travel-extra"><summary>搬入口の廃品を個別に選ぶ</summary><div class="travel-junk-list">'+junk+'</div></details><p class="muted">距離は現在地からの直線距離です。</p>'
 }

 function move(dt){
  if(modalType)return false;
  let f=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0)-sy;
  let r=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+sx;
  const len=Math.hypot(f,r);if(len<.05){const auto=routeMove(dt);return auto===true}if(workMode)endWork();if(route)cancelRoute();arrivalFocus=null;if(len>1){f/=len;r/=len}
  const dx=-Math.sin(yaw)*f+Math.cos(yaw)*r,dz=-Math.cos(yaw)*f-Math.sin(yaw)*r;const speed=walkingSpeed(),x=clamp(S.worldPos.x+dx*speed*dt,-15.3,15.3),z=clamp(S.worldPos.z+dz*speed*dt,-11.3,11.3);
  let nx=S.worldPos.x,nz=S.worldPos.z;if(segmentClear({x:nx,z:nz},{x,z:nz}))nx=x;if(segmentClear({x:nx,z:nz},{x:nx,z}))nz=z;worldPosition(nx,nz);player.rotation.y=Math.atan2(dx,dz);return true
 }
 const follow=new THREE.Vector3(S.worldPos.x,.7,S.worldPos.z),camTarget=new THREE.Vector3(),camOffset=new THREE.Vector3();
 function cameraUpdate(dt){
  const b=WORLD_STATIONS.bench,workDistance=Math.max(5.8,4.8/Math.max(.35,camera.aspect));
  if(workMode)camTarget.set(b.x,1.55,b.z);else camTarget.set(S.worldPos.x,.7,S.worldPos.z);
  follow.lerp(camTarget,1-Math.exp(-dt*13));const a=workMode?1.13:pitch,d=workMode?workDistance:distance,angle=workMode?0:yaw;
  camOffset.set(Math.sin(angle)*Math.cos(a)*d,Math.sin(a)*d+(workMode?0:1.1),Math.cos(angle)*Math.cos(a)*d);camera.position.copy(follow).add(camOffset);camera.lookAt(follow);camera.updateMatrixWorld()
 }
 let last=0,uiTime=0,saveTime=0;
 function frame(t){requestAnimationFrame(frame);const dt=last?Math.min(.05,(t-last)/1000):.016;last=t;
  if(!modalType||modalType==='process'){tickBatch(dt);tickBelt(dt)}
  const moving=move(dt);player.position.set(S.worldPos.x,0,S.worldPos.z);
  walkTime+=dt*10;for(let i=0;i<2;i++){const swing=moving?Math.sin(walkTime+i*Math.PI):0;legs[i].rotation.x=THREE.MathUtils.lerp(legs[i].rotation.x,swing*.58,.28);arms[i].rotation.x=THREE.MathUtils.lerp(arms[i].rotation.x,swing*-.36,.28)}
  animateBelt(dt);animateEffects(dt);goalRing.visible=!workMode;
  const target=routeDestination?.point||getGoal(),p=S.worldPos,marker=route?.[route.length-1]||target;goalRing.position.set(marker.x,.07,marker.z);goalRing.material.opacity=.5+.27*Math.sin(t/250);
  cameraUpdate(dt);updateWorkVisual(t);
  uiTime+=dt;saveTime+=dt;if(uiTime>.085){uiTime=0;updateNear();updateWorldLabels();updateBatchIndicator();updateGuidance();$('walk-to-goal').disabled=workMode||(!route&&goalReady());$('mini-dot').style.left=((p.x+16)/32*100)+'%';$('mini-dot').style.top=((p.z+12)/24*100)+'%';const dx=target.x-p.x,dz=target.z-p.z;const side=dx*Math.cos(yaw)-dz*Math.sin(yaw),front=-dx*Math.sin(yaw)-dz*Math.cos(yaw);const arrow=Math.abs(side)>Math.abs(front)?(side>0?'→':'←'):(front>0?'↑':'↓');const status=$('goal-direction');status.classList.toggle('auto-walking',!!routeDestination);status.textContent=routeDestination?'自動移動中：'+routeDestination.name+' · 残り '+Math.ceil(remainingRoute())+' m':goalReady()?'作業場所に到着！':arrivalFocus&&destinationInRange(arrivalFocus)?'到着：'+arrivalFocus.name+' ／ 次の作業は案内を確認':arrow+' 目標まで 約 '+Math.ceil(Math.hypot(dx,dz))+' m';if(route)redrawRoute()}
  if(saveTime>3){saveTime=0;save()}
  renderer.render(scene,camera)
 }
 let viewWidth=0,viewHeight=0;
 function syncViewport(){
  const root=document.documentElement;
  root.style.setProperty('--hud-bottom',Math.ceil($('hud').getBoundingClientRect().bottom+4)+'px');
  const top=Math.ceil($('mission').getBoundingClientRect().bottom+4);
  root.style.setProperty('--scene-top',Math.min(top,Math.max(0,innerHeight-100))+'px');
  const view=$('scene'),w=Math.max(1,view.clientWidth),h=Math.max(1,view.clientHeight);
  if(viewWidth!==w||viewHeight!==h){viewWidth=w;viewHeight=h;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h)}
 }
 window.addEventListener('resize',syncViewport);window.visualViewport?.addEventListener('resize',syncViewport);
 if(typeof ResizeObserver!=='undefined'){const observer=new ResizeObserver(syncViewport);observer.observe($('hud'));observer.observe($('mission'))}
 window.addEventListener('pagehide',save);
 worldChanged=stateUI;stateUI();syncViewport();cameraUpdate(1);renderer.render(scene,camera);$('loading').hidden=true;requestAnimationFrame(frame);if(saveWarning)toast('保存データを確認できません。設定で引き継ぎを確認してね');
}
