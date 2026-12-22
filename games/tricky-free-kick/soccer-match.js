import * as T from '../deep-clean/vendor/three.module.js';
import {SoccerMatch} from './soccer-sim.mjs';
const $=id=>document.getElementById(id),params=new URLSearchParams(location.search),settings={count:+params.get('count')||3,level:params.get('level')||'normal',duration:+params.get('duration')||90},venueId=['suita','national','wembley'].includes(params.get('stadium'))?params.get('stadium'):'suita';
const venues={suita:{name:'パナソニック スタジアム 吹田',colors:[0x1749a4,0x256ac5,0x142f5b,0x244b92],roof:0x9ca9b0,wall:0x657985,oval:false,tiers:2},national:{name:'国立競技場',colors:[0xede7d7,0xabba76,0x989d98,0x365b44,0x705b4c],roof:0xe7e0d1,wall:0x9a8c75,oval:true,tiers:3},wembley:{name:'ウェンブリー・スタジアム',colors:[0xb72734,0xa2192b,0xd5333e,0x7f2133],roof:0xe4e9ec,wall:0x6d7c8a,oval:true,tiers:3}};
const theme=venues[venueId];let match=new SoccerMatch(settings);const L=match.L,W=match.W;
$('venue').textContent=theme.name+'　·　'+match.count+'対'+match.count;
const scene=new T.Scene();scene.background=new T.Color(0x94b7cf);scene.fog=new T.Fog(0x94b7cf,140,270);
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;$('view').appendChild(renderer.domElement);
const camera=new T.PerspectiveCamera(42,1,.2,290);const baseCam=new T.Vector3(),baseAim=new T.Vector3(0,0,0);const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const hemi=new T.HemisphereLight(0xf5fbff,0x607955,2.15),sun=new T.DirectionalLight(0xffedd7,2.05);sun.position.set(-24,70,29);scene.add(hemi,sun);
const matCache=new Map();function material(c){if(!matCache.has(c))matCache.set(c,new T.MeshStandardMaterial({color:c,roughness:.86}));return matCache.get(c)}
const boxGeo=new T.BoxGeometry(1,1,1),sphereGeo=new T.SphereGeometry(.5,12,8),cylinderGeo=new T.CylinderGeometry(.5,.5,1,10);
function box(parent,c,x,y,z,w,h,d,rot=0){const m=new T.Mesh(boxGeo,material(c));m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.y=rot;parent.add(m);return m}
function sphere(parent,c,x,y,z,w,h,d){const m=new T.Mesh(sphereGeo,material(c));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m}
function rod(parent,c,a,b,r){const m=new T.Mesh(cylinderGeo,material(c));m.position.copy(a).lerp(b,.5);const v=b.clone().sub(a);m.quaternion.setFromUnitVectors(V(0,1,0),v.clone().normalize());m.scale.set(2*r,v.length(),2*r);parent.add(m);return m}
const arena=new T.Group();scene.add(arena);box(arena,0x37474c,0,-.28,0,L+60,.4,W+60);
const turf=document.createElement('canvas');turf.width=1024;turf.height=512;const tc=turf.getContext('2d');for(let i=0;i<12;i++){tc.fillStyle=i%2?'#42834b':'#357343';tc.fillRect(i*1024/12,0,1024/12+1,512)}let seed=123;function rnd(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}for(let i=0;i<15000;i++){tc.fillStyle=i%3?'#ffffff08':'#072f0616';tc.fillRect(rnd()*1024,rnd()*512,1+2*rnd(),1)}const turfTex=new T.CanvasTexture(turf);turfTex.colorSpace=T.SRGBColorSpace;const field=new T.Mesh(new T.PlaneGeometry(L+6,W+6),new T.MeshStandardMaterial({map:turfTex,roughness:1}));field.rotation.x=-Math.PI/2;arena.add(field);
const lineMat=new T.MeshBasicMaterial({color:0xf0f4ed});function stripe(x,z,w,d){const m=new T.Mesh(new T.PlaneGeometry(w,d),lineMat);m.rotation.x=-Math.PI/2;m.position.set(x,.013,z);arena.add(m)}
stripe(0,-W/2,L,.075);stripe(0,W/2,L,.075);stripe(-L/2,0,.075,W);stripe(L/2,0,.075,W);stripe(0,0,.075,W);
function circle(x,z,r){const g=new T.RingGeometry(r-.045,r+.045,72),m=new T.Mesh(g,lineMat);m.rotation.x=-Math.PI/2;m.position.set(x,.016,z);arena.add(m)}circle(0,0,W*.13);stripe(0,0,.20,.20);
for(const side of [-1,1]){const px=side*L/2,depth=Math.min(9,L*.18),width=Math.min(19,W*.56);stripe(px-side*depth/2,-width/2,depth,.075);stripe(px-side*depth/2,width/2,depth,.075);stripe(px-side*depth,0,.075,width);stripe(px-side*depth*.52,0,.12,.12);
 const gw=match.goalW/2,h=match.goalH,d=1.6;for(const z of [-gw,gw]){rod(arena,0xf6f6ef,V(px,0,z),V(px,h,z),.065);rod(arena,0xf6f6ef,V(px,h,z),V(px+side*d,h,z),.05);rod(arena,0xf6f6ef,V(px+side*d,h,z),V(px+side*d,0,z),.04)}rod(arena,0xf6f6ef,V(px,h,-gw),V(px,h,gw),.065);rod(arena,0xf6f6ef,V(px+side*d,h,-gw),V(px+side*d,h,gw),.04);
 const net=[];for(let y=0;y<=h+.01;y+=.23){net.push(px+side*d,y,-gw,px+side*d,y,gw);for(const z of [-gw,gw])net.push(px,y,z,px+side*d,y,z)}for(let z=-gw;z<=gw+.01;z+=.23){net.push(px+side*d,0,z,px+side*d,h,z,px,h,z,px+side*d,h,z)}for(let x=0;x<=d+.01;x+=.23)for(const z of [-gw,gw])net.push(px+side*x,0,z,px+side*x,h,z);const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(net,3));arena.add(new T.LineSegments(geo,new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.38})));
}
const batch={seats:[],people:[],roof:[],walls:[],beams:[],ads:[]};function inst(kind,x,y,z,w,h,d,color,rot=0){batch[kind].push({x,y,z,w,h,d,color,rot})}
function flush(kind,geo=boxGeo){const list=batch[kind],m=new T.InstancedMesh(geo,new T.MeshStandardMaterial({color:0xffffff,roughness:.9}),list.length),dummy=new T.Object3D();list.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.scale.set(p.w,p.h,p.d);dummy.rotation.set(0,p.rot,0);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);m.setColorAt(i,new T.Color(p.color))});m.computeBoundingSphere();arena.add(m)}
// Rebuild identifiable architecture at game-field scale, keeping spectators instanced.
const clearance=venueId==='national'?8:venueId==='wembley'?5.8:3.2;
if(venueId==='national'){const track=new T.Mesh(new T.RingGeometry(1,1.19,96),material(0xa85a43));track.rotation.x=-Math.PI/2;track.scale.set(L/2+4,W/2+4,1);track.position.y=-.025;arena.add(track)}
const rows=theme.tiers===3?13:10,segments=Math.ceil((L+W)*1.45);
function ringPoint(a,out){if(theme.oval){const cx=Math.cos(a),sz=Math.sin(a),n=venueId==='national'?4:6,scale=Math.pow(Math.abs(cx)**n+Math.abs(sz)**n,-1/n);return {x:cx*scale*(L/2+clearance+out),z:sz*scale*(W/2+clearance+out),rot:Math.atan2(-cx,-sz)}}
 const cx=Math.cos(a),sz=Math.sin(a),scale=1/Math.max(Math.abs(cx),Math.abs(sz));const x=cx*scale*(L/2+clearance+out),z=sz*scale*(W/2+clearance+out);return {x,z,rot:Math.abs(cx)>Math.abs(sz)?(cx>0?-Math.PI/2:Math.PI/2):(sz>0?Math.PI:0)}}
for(let row=0;row<rows;row++){
 const out=row*.85,y=.46+row*.52+(row>=7?.8:0),n=segments+row*3;
 for(let j=0;j<n;j++){const a=j/n*Math.PI*2,p=ringPoint(a,out),next=ringPoint((j+1)/n*Math.PI*2,out),width=Math.hypot(next.x-p.x,next.z-p.z)*1.05;inst('walls',p.x,y-.30,p.z,width,.59,.92,theme.wall,p.rot);
  if(j%17<2)continue;const c=theme.colors[(venueId==='national'?Math.floor(rnd()*5):Math.floor(row/3)+Math.floor(j/18))%theme.colors.length];inst('seats',p.x,y+.07,p.z,Math.min(.64,width*.82),.18,.50,c,p.rot);
  if(rnd()<.68){inst('people',p.x,y+.38,p.z,.32,.49,.28,theme.colors[Math.floor(rnd()*theme.colors.length)],p.rot);inst('people',p.x,y+.72,p.z,.22,.23,.22,[0xcb9270,0xe4b899,0x855b48][Math.floor(rnd()*3)],p.rot)}
 }
}
// Roof segments at the outside of the terraces: keep the pitch open.
for(let j=0;j<segments;j++){const a=j/segments*2*Math.PI,p=ringPoint(a,rows*.85+1),q=ringPoint((j+1)/segments*Math.PI*2,rows*.85+1),width=Math.hypot(q.x-p.x,q.z-p.z)*1.05;const y=rows*.52+3.1;inst('roof',p.x,y,p.z,width,.30,5.8,theme.roof,p.rot);if(j%6===0){inst('beams',p.x,y*.5,p.z,.21,y,.22,0xbfc5c6,p.rot);inst('beams',p.x,y-.37,p.z,.13,.16,6.3,venueId==='national'?0xa88159:0xe0e1e0,p.rot)}}
if(venueId==='national'){for(let j=0;j<segments;j++){const p=ringPoint(j/segments*2*Math.PI,rows*.85+3.4);inst('beams',p.x,rows*.52+2.5,p.z,.15,1.1,.25,0xb18d66,p.rot)}}
if(venueId==='wembley'){const span=L/2+17,h=rows*.52+18,z=-(W/2+rows*.85+7);for(let i=0;i<35;i++){const a=Math.PI*i/35,b=Math.PI*(i+1)/35;const p=V(Math.cos(a)*span,3+Math.sin(a)*h,z),q=V(Math.cos(b)*span,3+Math.sin(b)*h,z);rod(arena,0xf6f9fa,p,q,.33);if(i%4===0)rod(arena,0xcfd9de,p,V(p.x,rows*.52+3,z+4),.07)}}
for(let i=0;i<segments;i++){const p=ringPoint(i/segments*Math.PI*2,-.65);inst('ads',p.x,.29,p.z,1.15,.58,.16,[0x173e77,0x14684e,0x293d54][i%3],p.rot)}
flush('walls');flush('seats');flush('people',sphereGeo);flush('roof');flush('beams');flush('ads');
const ballCanvas=document.createElement('canvas');ballCanvas.width=256;ballCanvas.height=128;const bc=ballCanvas.getContext('2d');bc.fillStyle='#f9f9ef';bc.fillRect(0,0,256,128);bc.fillStyle='#172a35';for(const [x,y] of [[28,31],[95,20],[163,32],[230,20],[60,94],[128,91],[196,94],[5,98],[252,98]]){bc.beginPath();for(let j=0;j<5;j++){const a=j*Math.PI*2/5;bc.lineTo(x+Math.cos(a)*13,y+Math.sin(a)*13)}bc.closePath();bc.fill()}const ballTex=new T.CanvasTexture(ballCanvas);ballTex.colorSpace=T.SRGBColorSpace;
const ballMesh=new T.Mesh(new T.SphereGeometry(.22,20,14),new T.MeshStandardMaterial({map:ballTex,roughness:.65}));scene.add(ballMesh);
const shadowMat=new T.MeshBasicMaterial({color:0x09180e,transparent:true,opacity:.24,depthWrite:false});function shadow(r){const m=new T.Mesh(new T.CircleGeometry(r,20),shadowMat);m.rotation.x=-Math.PI/2;m.position.y=.019;scene.add(m);return m}const ballShadow=shadow(.29);
const models=[];for(const p of match.players){const group=new T.Group();scene.add(group);const color=p.gk?(p.team?0xf1ac35:0x38b986):p.team?0xd83e40:0x158de1,short=p.team?0x711e2c:0x143665,skin=[0xe4b091,0xb67f58,0x875640][p.id%3];sphere(group,color,0,1.05,0,.55,.73,.36);sphere(group,skin,0,1.57,0,.36,.40,.35);sphere(group,0x292629,0,1.71,-.03,.35,.20,.34);box(group,short,0,.68,0,.45,.25,.31);
 const legs=[],arms=[];for(const side of [-1,1]){const leg=new T.Group();leg.position.set(side*.13,.65,0);box(leg,short,0,-.17,0,.19,.34,.20);box(leg,0xe8e8e1,0,-.40,0,.14,.26,.15);box(leg,0x222c36,0,-.56,.07,.17,.13,.27);group.add(leg);legs.push(leg);const arm=new T.Group();arm.position.set(side*.31,1.27,0);sphere(arm,color,0,-.09,0,.18,.32,.20);sphere(arm,skin,0,-.31,0,.13,.29,.14);group.add(arm);arms.push(arm)}
 const foot=shadow(.42);models.push({group,legs,arms,foot});}
const selectRing=new T.Mesh(new T.RingGeometry(.48,.57,36),new T.MeshBasicMaterial({color:0xa2eeff,side:T.DoubleSide,depthWrite:false}));selectRing.rotation.x=-Math.PI/2;scene.add(selectRing);
const aimLine=new T.Mesh(new T.CylinderGeometry(.05,.11,1,8),new T.MeshBasicMaterial({color:0xf5e49b,transparent:true,opacity:.75}));scene.add(aimLine);aimLine.visible=false;
function resize(){const w=$('view').clientWidth,h=$('view').clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;const span=Math.max(W*1.07,L/(camera.aspect)*.90),distance=span/(2*Math.tan(camera.fov*Math.PI/360));baseCam.set(0,distance*.91,distance*.43);camera.updateProjectionMatrix();if(!replay){const corners=[V(-L/2-1,0,-W/2-1),V(L/2+1,0,-W/2-1),V(-L/2-1,0,W/2+1),V(L/2+1,0,W/2+1)];for(let i=0;i<24;i++){camera.position.copy(baseCam);camera.lookAt(baseAim);camera.updateMatrixWorld(true);if(corners.every(p=>{const q=p.clone().project(camera);return Math.abs(q.x)<.91&&Math.abs(q.y)<.86}))break;baseCam.multiplyScalar(1.07)}}}
let replay=null,paused=false,ended=false,last=performance.now(),acc=0,record=[],sample=0,notice=0,eventText='',intro=1.65,aim={x:0,z:0,power:0,active:false};
function setModels(snapshot){const states=snapshot?snapshot.players:match.players.map(p=>[p.x,p.z,p.fx,p.fz,p.anim,p.tackle]);for(let i=0;i<states.length;i++){const [x,z,fx,fz,t,k]=states[i],m=models[i];m.group.position.set(x,0,z);m.group.rotation.y=Math.atan2(fx,fz);const run=Math.min(1,Math.hypot(match.players[i].vx,match.players[i].vz)/3);m.legs.forEach((leg,j)=>leg.rotation.x=Math.sin(t+j*Math.PI)*.66*run+(k>0&&j===0?-.6*Math.sin(k*11):0));m.arms.forEach((arm,j)=>arm.rotation.x=Math.sin(t+j*Math.PI+Math.PI)*.42*run);m.foot.position.set(x,.019,z)}const b=snapshot?snapshot.ball:[match.ball.x,match.ball.y,match.ball.z];ballMesh.position.set(b[0],Math.max(.22,b[1]),b[2]);ballShadow.position.set(b[0],.019,b[2]);const p=match.player;selectRing.position.set(p.x,.028,p.z);selectRing.visible=!snapshot;}
function hud(){ $('ours').textContent=match.score[0];$('theirs').textContent=match.score[1];const t=Math.ceil(match.remaining);$('clock').textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0');const possession=match.owner?.team===0;$('right').classList.toggle('def',!possession);$('shootLabel').textContent=possession?'シュート':'奪う';$('pass').textContent=possession?'パス':'切替';}
let lastBanner='';function banner(txt,small=''){const key=txt+'|'+small;if(key===lastBanner)return;lastBanner=key;const el=$('banner');el.textContent=txt;if(small){const tag=document.createElement('small');tag.textContent=small;el.appendChild(tag)}}
const keys=new Set(),sticks=[];
function inputActive(){return !paused&&!replay&&!ended&&!document.hidden}
function clearControls(){
 keys.clear();
 for(const reset of sticks)reset();
 match.setMove(0,0);aim.active=false;aimLine.visible=false;
}
function replayGoal(){const team=match.event.team;clearControls();replay={team,frames:record.slice(),age:0};record=[];sample=0;acc=0;$('controls').hidden=true;$('skip').hidden=false;banner(team===0?'GOAL!':'失点','SLOW MOTION');}
function finishReplay(){if(!replay)return;const team=replay.team;replay=null;match.kickoff(1-team);$('skip').hidden=true;$('controls').hidden=false;camera.position.copy(baseCam);camera.lookAt(baseAim);banner('');record=[];sample=0}
function showEnd(){ended=true;clearControls();$('controls').hidden=true;$('overlay').hidden=false;const [a,b]=match.score;$('title').textContent=a>b?'勝利！':a===b?'引き分け':'試合終了';$('detail').textContent='YOU '+a+'  –  '+b+' CPU';$('resume').hidden=true}
function loop(now){requestAnimationFrame(loop);const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;if(!paused&&!ended){if(intro>0){intro=Math.max(0,intro-dt);const t=1-intro/1.65,k=t*t*(3-2*t),pos=baseCam.clone().multiplyScalar(1.54).add(V(-L*.18,0,0));camera.position.copy(pos).lerp(baseCam,k);camera.lookAt(baseAim);banner('キックオフ',theme.name);if(!intro)banner('');renderer.render(scene,camera);return}if(replay){replay.age+=dt;const arr=replay.frames;if(arr.length){const pos=Math.min(arr.length-1,replay.age*30*.48),i=Math.floor(pos),a=arr[i],b=arr[Math.min(i+1,arr.length-1)],f=pos-i;const s={ball:a.ball.map((v,j)=>v+(b.ball[j]-v)*f),players:a.players.map((p,k)=>p.map((v,j)=>v+(b.players[k][j]-v)*f))};setModels(s);const gx=(replay.team===0?1:-1)*L/2,target=V(s.ball[0]*.62+gx*.38,1,s.ball[2]*.55);const wanted=target.clone().add(V(-Math.sign(gx)*8,8,11));camera.position.lerp(wanted,1-Math.exp(-dt*8));camera.lookAt(target)}if(replay.age>Math.max(1.8,arr.length/(30*.48)+.35))finishReplay()}else{acc+=dt;while(acc>=1/120&&match.phase==='playing'){match.step(1/120);acc-=1/120;sample+=1/120;if(sample>=1/30){sample-=1/30;record.push(match.snapshot());if(record.length>48)record.shift()}}
 if(match.phase==='goal')replayGoal();else if(match.phase==='end')showEnd();else{if(match.event?.type==='out'){eventText=match.event.label;notice=.8;match.event=null}notice=Math.max(0,notice-dt);banner(notice>0?eventText:'');}
 setModels();ballMesh.rotation.z-=match.ball.vx*dt*2.3;ballMesh.rotation.x+=match.ball.vz*dt*2.3;hud();}
 if(aim.active&&!replay){const p=match.player,a=V(p.x,.17,p.z),d=V(aim.x,0,aim.z).normalize(),b=a.clone().addScaledVector(d,3+aim.power*4);aimLine.position.copy(a).lerp(b,.5);aimLine.quaternion.setFromUnitVectors(V(0,1,0),d);aimLine.scale.y=a.distanceTo(b);aimLine.visible=d.lengthSq()>.1}else aimLine.visible=false;
 }renderer.render(scene,camera)}
function stick(id,onMove,onEnd){
 const el=$(id),knob=el.querySelector('.knob');let pointer=null,last=null;
 function update(e){const r=el.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dz=e.clientY-r.top-r.height/2,max=r.width*.38,l=Math.hypot(dx,dz),f=l>max?max/l:1;knob.style.transform='translate('+dx*f+'px,'+dz*f+'px)';last={x:dx*f/max,z:dz*f/max,power:Math.min(1,l/max)};onMove(last)}
 function reset(){
  const held=pointer;
  pointer=null;last=null;knob.style.transform='';
  if(held!==null&&el.hasPointerCapture(held)){
   try{el.releasePointerCapture(held)}catch{}
  }
 }
 el.addEventListener('pointerdown',e=>{if(pointer!==null||!inputActive())return;intro=0;camera.position.copy(baseCam);camera.lookAt(baseAim);pointer=e.pointerId;el.setPointerCapture(pointer);update(e);e.preventDefault()});
 el.addEventListener('pointermove',e=>{if(e.pointerId===pointer&&inputActive())update(e)});
 function end(e,fire){if(e.pointerId!==pointer)return;const release=fire&&inputActive()?last:null;reset();onEnd(release)}
 el.addEventListener('pointerup',e=>end(e,true));
 el.addEventListener('pointercancel',e=>end(e,false));
 el.addEventListener('lostpointercapture',e=>end(e,false));
 return reset;
}
sticks.push(
 stick('left',p=>match.setMove(p.x,p.z),()=>match.setMove(0,0)),
 stick('right',p=>{aim={...p,active:true}},p=>{aim.active=false;if(p)match.shoot(p.power>.18?p.x:0,p.power>.18?p.z:0,Math.max(.45,p.power))})
);
$('pass').addEventListener('pointerdown',e=>{e.preventDefault();if(inputActive())match.userPass()});$('skip').onclick=finishReplay;
function keyboard(){match.setMove((keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0),(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0))}
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if([' ','e','w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){e.preventDefault();if(!inputActive()||(e.repeat&&!keys.has(k)))return;intro=0;camera.position.copy(baseCam);camera.lookAt(baseAim);keys.add(k);keyboard();if(!e.repeat&&k===' ')match.shoot();if(!e.repeat&&k==='e')match.userPass()}});addEventListener('keyup',e=>{if(keys.delete(e.key.toLowerCase())&&inputActive())keyboard()});
addEventListener('blur',clearControls);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearControls()});
function pause(){if(ended)return;paused=true;clearControls();$('overlay').hidden=false;$('title').textContent='一時停止';$('detail').textContent=theme.name;$('resume').hidden=false}
$('pause').onclick=pause;$('resume').onclick=()=>{paused=false;acc=0;$('overlay').hidden=true};$('menu').onclick=()=>location.href='index.html';$('restart').onclick=()=>location.reload();
new ResizeObserver(resize).observe($('view'));resize();setModels();hud();requestAnimationFrame(loop);
