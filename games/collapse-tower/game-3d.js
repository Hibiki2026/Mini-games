export function start3D(THREE,CANNON){
const $=id=>document.getElementById(id);
const KEY='collapse_tower_v1';
const field=$('field'),canvas=$('scene'),notice=$('notice');
const world=new CANNON.World({gravity:new CANNON.Vec3(0,-11.2,0)});
world.allowSleep=true;world.solver.iterations=13;world.broadphase=new CANNON.SAPBroadphase(world);
const material=new CANNON.Material('tower');
world.defaultContactMaterial.friction=.67;world.defaultContactMaterial.restitution=.025;
const scene=new THREE.Scene();scene.background=new THREE.Color('#162d4c');scene.fog=new THREE.FogExp2('#203c5f',.012);
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.8));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.5;renderer.outputColorSpace=THREE.SRGBColorSpace;
scene.add(new THREE.HemisphereLight(0xc5eaff,0x34455b,2.4));
const sun=new THREE.DirectionalLight(0xffe2b6,3.3);sun.position.set(9,16,13);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-14;sun.shadow.camera.right=14;sun.shadow.camera.top=20;sun.shadow.camera.bottom=-20;sun.shadow.normalBias=.025;scene.add(sun);
const fill=new THREE.DirectionalLight(0x83baff,1.3);fill.position.set(-9,5,-9);scene.add(fill);
const camera=new THREE.PerspectiveCamera(44,1,.08,400);
const baseGeo=new THREE.BoxGeometry(4,.48,3),baseMat=new THREE.MeshStandardMaterial({color:0x344e69,metalness:.55,roughness:.46});
const plinth=new THREE.Mesh(baseGeo,baseMat);plinth.position.y=-.32;plinth.receiveShadow=true;plinth.castShadow=true;scene.add(plinth);
const grid=new THREE.GridHelper(90,90,0x56728b,0x2d435b);grid.position.y=-.57;scene.add(grid);
const groundMesh=new THREE.Mesh(new THREE.PlaneGeometry(260,260),new THREE.MeshStandardMaterial({color:0x1b3047,roughness:1}));groundMesh.rotation.x=-Math.PI/2;groundMesh.position.y=-.59;groundMesh.receiveShadow=true;scene.add(groundMesh);
const ground=new CANNON.Body({mass:0,shape:new CANNON.Box(new CANNON.Vec3(2,.24,1.5)),position:new CANNON.Vec3(0,-.32,0)});world.addBody(ground);

const backup=document.createElement('canvas');
backup.setAttribute('aria-hidden','true');
backup.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:1;pointer-events:none;display:block';
field.appendChild(backup);
const bctx=backup.getContext('2d');
let visibleWebGL=false,renderIssue='',lastErrorReport=0;
function resizeBackup(){const w=Math.max(1,field.clientWidth),h=Math.max(1,field.clientHeight),d=Math.min(2,devicePixelRatio||1);backup.width=Math.round(w*d);backup.height=Math.round(h*d);bctx.setTransform(d,0,0,d,0,0);}
function screenProjection(x,y,z){
 const w=Math.max(1,field.clientWidth),h=Math.max(1,field.clientHeight);
 // Stable isometric projection: never crosses the camera's near plane.
 const zoom=Math.min(w/8.6,h/8.5)*12.5/distance;
 const ux=x*Math.cos(orbit)-z*Math.sin(orbit);
 const depth=x*Math.sin(orbit)+z*Math.cos(orbit);
 return {x:w*.5+ux*zoom,y:h*.70-(y-focusY+1.9)*zoom+depth*Math.sin(tilt)*zoom*.60,depth};
}
function projectedBox(x,y,z,w,h,d,color){
 if(![x,y,z,w,h,d].every(Number.isFinite))return;
 const verts=[];
 for(const X of [-1,1])for(const Y of [-1,1])for(const Z of [-1,1])
   verts.push(screenProjection(x+X*w/2,y+Y*h/2,z+Z*d/2));
 const faces=[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]];
 const shades=['#526c8b','#a8c0d4','#ebb56a','#bd8b61','#f9d78c','#ca9568'];
 const order=faces.map((face,i)=>({face,i,depth:face.reduce((v,k)=>v+verts[k].depth,0)/4})).sort((a,b)=>b.depth-a.depth);
 for(const {face,i} of order){
  bctx.beginPath();
  for(let j=0;j<4;j++){const p=verts[face[j]];if(j)bctx.lineTo(p.x,p.y);else bctx.moveTo(p.x,p.y)}
  bctx.closePath();bctx.fillStyle=color||shades[i];bctx.fill();
  bctx.strokeStyle='#243447';bctx.lineWidth=1;bctx.stroke();
 }
}
function renderBackup(){
 const w=Math.max(1,field.clientWidth),h=Math.max(1,field.clientHeight);
 const d=Math.min(2,devicePixelRatio||1);
 if(backup.width!==Math.round(w*d)||backup.height!==Math.round(h*d))resizeBackup();
 bctx.clearRect(0,0,w,h);
 const sky=bctx.createLinearGradient(0,0,0,h);
 sky.addColorStop(0,'#152f52');sky.addColorStop(1,'#729cad');bctx.fillStyle=sky;bctx.fillRect(0,0,w,h);
 bctx.fillStyle='#fff6';
 for(let i=0;i<32;i++){const x=(i*137.1)%w,y=(i*81.7)%h;bctx.fillRect(x,y,2,2)}
 projectedBox(0,-.32,0,4,.48,3,'#526d8b');
 // Draw farthest blocks first. A fixed isometric projection prevents giant polygons.
 const sorted=blocks.slice().sort((a,b)=>(b.body.position.x*Math.sin(orbit)+b.body.position.z*Math.cos(orbit))-(a.body.position.x*Math.sin(orbit)+a.body.position.z*Math.cos(orbit)));
 for(const e of sorted){const p=e.body.position;projectedBox(p.x,p.y,p.z,e.w,e.h,e.d)}
 if(active)projectedBox(active.x,active.y,active.z,active.w,active.h,active.d,'#f9d489');
 bctx.fillStyle='#ffffffb9';bctx.textAlign='center';bctx.font='bold 12px system-ui';bctx.fillText('立体互換表示モード',w/2,h-92);
}
function reportError(e){
 const message=e?.message||String(e);renderIssue=message;console.error('Tower rendering error:',e);
 const now=Date.now();
 if(now-lastErrorReport>1500){lastErrorReport=now;const n=document.getElementById('notice');n.textContent='3D表示を修復中：互換モードで表示しています';n.classList.add('show');}
}

const geometryCache=new Map();
const palette={classic:[0xf7c479,0x78a9dd,0x8cd3b4,0xe9a18d],candy:[0xff91b5,0xa58cff,0xffd36d,0x7fdac7],neon:[0x18edd6,0xc45aff,0xff4bad,0x54aaff]};
const materials={};
for(const [name,colors] of Object.entries(palette)){materials[name]=colors.map(color=>new THREE.MeshStandardMaterial({color,roughness:.33,metalness:.15,envMapIntensity:.6}));}
function meshFor(w,d,h,type,index){const key=w.toFixed(3)+':'+d.toFixed(3)+':'+h.toFixed(3);if(!geometryCache.has(key))geometryCache.set(key,new THREE.BoxGeometry(w,h,d));const mesh=new THREE.Mesh(geometryCache.get(key),materials[skin][type==='heavy'?2:type==='slip'?1:index%4]);mesh.castShadow=true;mesh.receiveShadow=true;const edges=new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry),new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.20}));mesh.add(edges);return mesh;}
let record={bestFloor:0,bestScore:0,bestCombo:0,total:0,ach:[]};
let blocks=[],active=null,falling=null,floor=0,score=0,combo=0,stopped=false,paused=false,mode='normal',skin='classic',clock=0,wind=0,notifTo=0,unstable=0,saveCounter=0;
let targetY=1.9,focusY=1.9,orbit=.62,tilt=.35,distance=12.5,drag=null,zoomTouches=new Map(),lastPinch=null;
let sparkles=[],slowmotion=0;
function msg(s){notice.textContent=s;notice.classList.add('show');notifTo=clock+95}
function stats(){ $('floor').textContent=floor;$('score').textContent=score.toLocaleString('ja-JP');$('combo').textContent='×'+(combo?Math.min(6,1+combo*.25).toFixed(2):'1');$('bestFloor').textContent=record.bestFloor||0;$('bestScore').textContent=(record.bestScore||0).toLocaleString('ja-JP');$('bestCombo').textContent=record.bestCombo||0;$('total').textContent=record.total||0;$('achievements').textContent=record.ach.length?record.ach.map(x=>'🏆 '+x+'階').join(' · '):'まだ実績なし';const next=[5,10,20,25,50,75,100,150,200].find(x=>x>record.bestFloor);$('next').textContent=next?next+'階の実績を目指そう':'すべての実績を解放！';$('progress').style.width=(next?Math.min(100,record.bestFloor/next*100):100)+'%'}
function createBlock({x=0,y=2,z=0,w=2.25,d=1.7,h=.46,type='normal',q=null,v=null}={}){
const density=type==='heavy'?2.7:type==='light'?.55:1;const mass=w*d*h*1.2*density;
const body=new CANNON.Body({mass,material,shape:new CANNON.Box(new CANNON.Vec3(w/2,h/2,d/2)),position:new CANNON.Vec3(x,y,z),linearDamping:type==='slip'?.025:.065,angularDamping:.23,allowSleep:true,sleepSpeedLimit:.08,sleepTimeLimit:1.3});
if(type==='slip')body.material=new CANNON.Material({friction:.03});
if(q)body.quaternion.set(q.x||0,q.y||0,q.z||0,typeof q.w==='number'?q.w:1);
if(v)body.velocity.set(v.x||0,v.y||0,v.z||0);
world.addBody(body);const mesh=meshFor(w,d,h,type,blocks.length);scene.add(mesh);const entry={body,mesh,w,d,h,type};blocks.push(entry);return entry;
}
function clearBlocks(){for(const e of blocks){world.removeBody(e.body);scene.remove(e.mesh);e.mesh.traverse(o=>{if(o.isLineSegments){o.geometry.dispose();o.material.dispose();}})}blocks=[];active=null;falling=null;for(const s of sparkles)scene.remove(s);sparkles=[]}
function snapshot(){return {v:2,record,run:{mode,skin,floor,score,combo,running:!stopped,blocks:blocks.map(e=>({x:e.body.position.x,y:e.body.position.y,z:e.body.position.z,w:e.w,d:e.d,h:e.h,type:e.type,q:{x:e.body.quaternion.x,y:e.body.quaternion.y,z:e.body.quaternion.z,w:e.body.quaternion.w},v:{x:e.body.velocity.x,y:e.body.velocity.y,z:e.body.velocity.z}}))}}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(snapshot()))}catch{}}
function readRecord(data){const prev=record,src=data?.record||{};record={bestFloor:Math.max(prev.bestFloor||0,src.bestFloor||0),bestScore:Math.max(prev.bestScore||0,src.bestScore||0),bestCombo:Math.max(prev.bestCombo||0,src.bestCombo||0),total:Math.max(prev.total||0,src.total||0),ach:[...new Set([...(prev.ach||[]),...(src.ach||[])])]}}
function load(data){if(!data||![1,2].includes(data.v))throw Error('対応していないセーブ形式');readRecord(data);const run=data.run;if(!run||!Array.isArray(run.blocks)||run.blocks.length>2000||!Number.isFinite(run.floor))return;clearBlocks();floor=Math.max(0,Math.min(2000,run.floor));score=run.score||0;combo=run.combo||0;mode=['normal','easy','hard','challenge'].includes(run.mode)?run.mode:'normal';skin=['classic','candy','neon'].includes(run.skin)?run.skin:'classic';$('mode').value=mode;$('skin').value=skin;for(const e of run.blocks){if(!Number.isFinite(e.x)||!Number.isFinite(e.y))continue;const old=data.v===1;const w=old?Math.max(.65,Math.min(3.2,e.w/70)):e.w;const y=old?.25-e.y/70:e.y;const x=old?e.x/80:e.x;if(Math.abs(x)>40||Math.abs(y)>500||!Number.isFinite(w)||w<=0)continue;createBlock({x,y,z:old?0:e.z||0,w,d:old?1.7:e.d||1.7,h:old?.46:e.h||.46,type:e.type||'normal',q:old?{x:0,y:0,z:-(e.a||0),w:1}:e.q,v:old?null:e.v})}stopped=run.running===false;paused=false;$('modal').classList.remove('open');focusY=targetY=Math.max(1.9,...blocks.map(e=>e.body.position.y))+1.25;spawn();stats();save()}
function reset(){clearBlocks();floor=score=combo=0;stopped=paused=false;unstable=clock=0;mode=$('mode').value;skin=$('skin').value;if(skin==='candy'&&record.bestFloor<20||skin==='neon'&&record.bestFloor<50){skin='classic';$('skin').value=skin}targetY=focusY=1.9;$('modal').classList.remove('open');$('pause').textContent='一時停止';spawn();stats();save()}
function spawn(){if(stopped||falling||active)return;const types=['normal'];if(floor>=30)types.push('light');if(floor>=55)types.push('heavy');if(floor>=75)types.push('slip','wide','offset');const type=types[Math.floor(Math.random()*types.length)];const w=type==='wide'?2.9:type==='heavy'?1.95:2.35,d=type==='wide'?2.05:1.75;const top=blocks.length?Math.max(...blocks.map(e=>e.body.position.y+e.h/2)):0;const y=top+2.5;active={x:-2.8,y,z:0,w,d,h:.46,type,dir:1,speed:(1.35+Math.min(2.1,floor*.012))*(mode==='hard'?1.4:mode==='easy'?.72:1)};targetY=Math.max(1.9,top+1.35);}
function drop(){if(paused||stopped||!active||falling)return;const a=active;active=null;const b=createBlock({...a,x:a.x+(a.type==='offset'?.13:0)});falling={entry:b,time:clock,still:0};record.total++;msg('DROP!');save()}
function sparkle(x,y,z,count=24){const geo=new THREE.SphereGeometry(.035,5,4);for(let i=0;i<count;i++){const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:Math.random()>.5?0xffd78b:0x8bf8e7}));m.position.set(x,y,z);scene.add(m);sparkles.push({mesh:m,v:new THREE.Vector3((Math.random()-.5)*.15,(Math.random()*.12)+.07,(Math.random()-.5)*.15),life:60})}}
function scoreLanding(){const b=falling.entry;const prev=blocks.length>1?blocks[blocks.length-2]:null;const dx=Math.abs(b.body.position.x-(prev?.body.position.x||0)),dz=Math.abs(b.body.position.z-(prev?.body.position.z||0));const perfect=dx<.13&&dz<.13&&Math.abs(b.body.quaternion.z)<.045&&Math.abs(b.body.quaternion.x)<.045;floor++;combo=perfect?combo+1:0;score+=Math.round((100+floor*12)*(perfect?Math.min(6,1+combo*.25):1));if(perfect){msg('PERFECT ×'+combo);sparkle(b.body.position.x,b.body.position.y,b.body.position.z,35)}else if(dx<.3)msg('NICE!');record.bestFloor=Math.max(record.bestFloor,floor);record.bestScore=Math.max(record.bestScore,score);record.bestCombo=Math.max(record.bestCombo,combo);for(const v of [5,10,20,25,50,75,100,150,200])if(floor>=v&&!record.ach.includes(v)){record.ach.push(v);msg(v+'階突破！')}falling=null;stats();save();if(mode==='challenge'&&floor>=30){end('30階チャレンジ達成！');return}spawn()}
function end(reason){if(stopped)return;stopped=true;active=null;falling=null;slowmotion=70;record.bestFloor=Math.max(record.bestFloor,floor);record.bestScore=Math.max(record.bestScore,score);$('result').textContent=reason+' '+floor+'階 / '+score.toLocaleString('ja-JP')+'点';$('modal').classList.add('open');stats();save()}
function update(dt){clock++;if(notifTo<clock)notice.classList.remove('show');for(let i=sparkles.length-1;i>=0;i--){const s=sparkles[i];s.mesh.position.add(s.v);s.v.y-=.004;s.mesh.scale.multiplyScalar(.98);if(--s.life<=0){scene.remove(s.mesh);s.mesh.material.dispose();sparkles.splice(i,1)}}if(paused)return;
if(active){active.x+=active.dir*active.speed*dt;if(active.x>2.85){active.x=2.85;active.dir=-1}else if(active.x<-2.85){active.x=-2.85;active.dir=1}active.z=Math.sin(clock*.012)*.08;}
wind=floor>=10?Math.sin(clock*.009)*(.000008+Math.min(150,floor-10)*.00000008):0;
for(const b of blocks){if(floor>=10&&!stopped&&Math.abs(b.body.position.x)<30) b.body.applyForce(new CANNON.Vec3(wind*b.body.mass*(b.type==='light'?1.2:1),0,wind*b.body.mass*.1),b.body.position)}
world.step(1/60,dt,3);
for(const e of blocks){e.mesh.position.copy(e.body.position);e.mesh.quaternion.copy(e.body.quaternion);}
if(falling){const p=falling.entry.body;const vel=p.velocity.length()+p.angularVelocity.length()*.5;const elapsed=(clock-falling.time)/60;const contactHeight=Math.max(.2,...blocks.filter(e=>e!==falling.entry).map(e=>e.body.position.y+e.h/2));const settled=vel<.14&&p.position.y<contactHeight+.7&&elapsed>.5;falling.still=settled?falling.still+1:0;if(falling.still>26)scoreLanding();else if(elapsed>9||p.position.y<-3.3||Math.abs(p.position.x)>7||Math.abs(p.position.z)>6)end('ブロックが落下した！')}
if(!stopped&&blocks.length>3){const lost=blocks.filter(e=>e.body.position.y<-.9||Math.abs(e.body.position.x)>5||Math.abs(e.body.position.z)>4).length;unstable=lost>=2?unstable+1:Math.max(0,unstable-2);if(unstable>95)end('タワーが崩壊した！')}
if(clock%180===0)save();
}
const ghost=new THREE.Mesh(new THREE.BoxGeometry(2.35,.46,1.75),new THREE.MeshStandardMaterial({color:0xffd789,transparent:true,opacity:.7,roughness:.4}));ghost.castShadow=false;scene.add(ghost);const ghostEdges=new THREE.LineSegments(new THREE.EdgesGeometry(ghost.geometry),new THREE.LineBasicMaterial({color:0xffffff}));ghost.add(ghostEdges);
const resize=new ResizeObserver(()=>{const w=Math.max(1,field.clientWidth),h=Math.max(1,field.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()});resize.observe(field);
let prev=performance.now(),acc=0;
window.addEventListener('error',e=>{if(e.error)reportError(e.error)});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();visibleWebGL=false;backup.style.display='block';renderBackup()});
canvas.addEventListener('webglcontextrestored',()=>{visibleWebGL=false});
function frame(now){const dt=Math.min(.05,(now-prev)/1000);prev=now;acc+=dt;let steps=0;while(acc>=1/60&&steps++<4){update(1/60);acc-=1/60}if(active){ghost.visible=true;ghost.position.set(active.x,active.y,active.z);if(ghost.geometry.parameters.width!==active.w){ghost.geometry.dispose();ghost.geometry=new THREE.BoxGeometry(active.w,active.h,active.d);ghostEdges.geometry.dispose();ghostEdges.geometry=new THREE.EdgesGeometry(ghost.geometry)}}else ghost.visible=false;
focusY+=(targetY-focusY)*.035;const angle=orbit,el=clamp(tilt,-.12,1.12);const sin=Math.sin(angle),cos=Math.cos(angle),h=Math.sin(el)*distance;camera.position.set(sin*Math.cos(el)*distance,focusY+h,cos*Math.cos(el)*distance);camera.lookAt(0,focusY,0);const height=Math.max(0,focusY-2);if(height>20){scene.background.set('#151936');scene.fog.color.set('#151936')}else{scene.background.set('#162d4c');scene.fog.color.set('#203c5f')}sun.position.y=Math.max(16,focusY+10);sun.target.position.y=focusY;sun.target.updateMatrixWorld();try{renderer.render(scene,camera);if(!visibleWebGL){const gl=renderer.getContext(),p=new Uint8Array(4);gl.readPixels(Math.max(0,Math.floor(canvas.width/2)),Math.max(0,Math.floor(canvas.height/2)),1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);visibleWebGL=(p[0]+p[1]+p[2]>25)}if(visibleWebGL){bctx.clearRect(0,0,backup.width,backup.height);backup.style.display='none'}else{backup.style.display='block';renderBackup()}}catch(e){reportError(e);backup.style.display='block';renderBackup()}requestAnimationFrame(frame)}
canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);zoomTouches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(zoomTouches.size===1)drag={x:e.clientX,y:e.clientY,moved:false};else drag=null});
canvas.addEventListener('pointermove',e=>{if(!zoomTouches.has(e.pointerId))return;zoomTouches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(zoomTouches.size>=2){const a=[...zoomTouches.values()];const len=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);if(lastPinch)distance=clamp(distance*lastPinch/len,5,27);lastPinch=len;return}if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>4)drag.moved=true;orbit-=dx*.006;tilt=clamp(tilt+dy*.005,-.12,1.1);drag.x=e.clientX;drag.y=e.clientY});
function release(e){if(!zoomTouches.has(e.pointerId))return;zoomTouches.delete(e.pointerId);lastPinch=null;if(drag&&!drag.moved&&zoomTouches.size===0)drop();drag=null}
canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',e=>{zoomTouches.delete(e.pointerId);drag=null;lastPinch=null});
canvas.addEventListener('wheel',e=>{e.preventDefault();distance=clamp(distance+e.deltaY*.012,5,27)},{passive:false});
$('drop').onclick=drop;
window.addEventListener('keydown',e=>{if(e.code==='Space'&&!['BUTTON','TEXTAREA','SELECT','INPUT'].includes(document.activeElement?.tagName)){e.preventDefault();drop()}});
$('restart').onclick=()=>{if(confirm('現在のタワーを終了して新しいゲームを始める？（記録は残る）'))reset()};
$('again').onclick=reset;$('closeModal').onclick=()=>$('modal').classList.remove('open');$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'再開':'一時停止'};
$('mode').onchange=()=>{if(confirm('難易度を変えて新しく始める？'))reset();else $('mode').value=mode};
$('skin').onchange=()=>{let s=$('skin').value;if(s==='neon'&&record.bestFloor<50||s==='candy'&&record.bestFloor<20){alert('まだ解放されていない外観だよ');$('skin').value=skin;return}skin=s;blocks.forEach((b,i)=>b.mesh.material=materials[skin][b.type==='heavy'?2:b.type==='slip'?1:i%4]);save()};
function enc(o){return btoa(unescape(encodeURIComponent(JSON.stringify(o))))}function dec(s){return JSON.parse(decodeURIComponent(escape(atob(s))))}
$('export').onclick=async()=>{const value='CT2.'+enc(snapshot());$('code').value=value;$('code').select();try{await navigator.clipboard.writeText(value);msg('コードをコピーしたよ')}catch{msg('コードを選択したよ')}};
$('import').onclick=()=>{try{const s=$('code').value.trim();if(!s.startsWith('CT2.')&&!s.startsWith('CT1.'))throw Error('形式が違う');const data=dec(s.slice(4));if(!confirm('現在の盤面を引き継ぎコードの盤面に置き換える？（最高記録は維持）'))return;load(data);msg('引き継ぎ完了')}catch(e){alert('読み込み失敗: '+e.message)}};
try{const data=JSON.parse(localStorage.getItem(KEY));if(data){readRecord(data);if(data.run?.running!==false)load(data);else reset()}else reset()}catch(e){reset()}stats();
window.addEventListener('pagehide',save);
resizeBackup();renderBackup();requestAnimationFrame(frame);
 
}
