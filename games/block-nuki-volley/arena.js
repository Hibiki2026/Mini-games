import * as T from '../deep-clean/vendor/three.module.js';
import {NET, hitter, palm, jumpCue, clamp, airborne} from './court.js?v=retap1';

const V=(x,y,z)=>new T.Vector3(x,y,z);
const up=V(0,1,0), temp=new T.Object3D(), tint=new T.Color();
const geometries={
  box:new T.BoxGeometry(1,1,1), orb:new T.SphereGeometry(.5,14,10),
  tube:new T.CylinderGeometry(.5,.5,1,10), taper:new T.CylinderGeometry(.43,.5,1,10),
  leaf:new T.SphereGeometry(.5,7,4), portrait:new T.SphereGeometry(.5,24,18)
};
function batch(scene,capacity,dynamic=false){
  const pools={};
  const mat=new T.MeshStandardMaterial({roughness:.88});
  for(const [key,geo] of Object.entries(geometries)){
    const m=new T.InstancedMesh(geo,mat,capacity);
    m.count=0;m.frustumCulled=false;if(dynamic)m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    pools[key]=m;scene.add(m);
  }
  function put(shape,x,y,z,w,h,d,color,rx=0,ry=0,rz=0,q=null){
    const m=pools[shape], i=m.count++;
    temp.position.set(x,y,z);temp.scale.set(w,h,d);
    if(q)temp.quaternion.copy(q);else temp.rotation.set(rx,ry,rz);
    temp.updateMatrix();m.setMatrixAt(i,temp.matrix);m.setColorAt(i,tint.set(color));
  }
  const rotation=new T.Quaternion(),delta=V(0,0,0);
  function rod(a,b,width,color,shape='tube',depth=width){
    delta.subVectors(b,a);const len=delta.length();
    rotation.setFromUnitVectors(up,delta.normalize());
    put(shape,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,width,len,depth,color,0,0,0,rotation);
  }
  return {put,rod,clear(){for(const m of Object.values(pools))m.count=0;},
    flush(){for(const m of Object.values(pools)){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}}};
}
function texture(w,h,draw) {
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;
}
function plane(scene,tex,w,h,x,y,z,rx=0) {
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));
  m.position.set(x,y,z);m.rotation.x=rx;scene.add(m);return m;
}
function courtPaint(scene) {
  const tex=texture(1152,1728,(g,w,h)=>{
    const scale=82; g.translate(w/2,h/2);g.scale(scale,scale);
    const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
    rect(-8,-11,16,22,'#278f96');
    rect(-4.53,-9.03,9.06,18.06,'#ef9461');
    rect(-4.5,-3,9,6,'#f4ab72');
    for(let row=-10;row<11;row++){
      for(let col=-7;col<7;col++){
        if((col+row)%3===0)rect(col,row,1,1,'rgba(255,248,209,.031)');
      }
    }
    g.strokeStyle='#ffeed6';g.lineWidth=.06;g.strokeRect(-4.5,-9,9,18);
    for(const y of [-3,0,3])rect(-4.5,y-.03,9,.06,'#fff1dc');
    for(const x of [-4.5,4.5])for(const y of [-9.55,9.55])rect(x-.032,y-.19,.064,.38,'#f7e9cf');
    g.save();g.translate(-5.54,-4.7);g.rotate(-Math.PI/2);
    g.fillStyle='#a4d9cf';g.font='bold .48px sans-serif';g.textAlign='center';g.fillText('S E A S I D E',0,0);g.restore();
  });
  const floor=plane(scene,tex,1152/82,1728/82,0,.012,0,-Math.PI/2);
  floor.material.transparent=false;floor.material.depthWrite=true;tex.anisotropy=4;
}
function environment(scene) {
  const s=batch(scene,1600),p=s.put;
  let seed=172811; const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
  p('box',0,-.30,-1,17,.56,25,'#14606c');courtPaint(scene);
  p('box',0,-.72,0,45,.8,35,'#d6b489');
  p('box',0,-1.24,-56,190,.40,140,'#419cb0');
  for(let i=0;i<55;i++)p('box',(rand()-.5)*105,-1.022,-21-rand()*41,1+rand()*5,.015,.10+rand()*.17,'#b2dad6');
  // Silhouettes of islands fade towards the horizon.
  for(const [dist,base,height,col] of [[72,2.1,6.1,'#98b3b2'],[56,.8,4.4,'#729eaa']]){
    const ridge=[], tris=[];
    for(let i=0;i<=65;i++){
      const x=-120+i*3.8,y=base+height*(.46+.30*Math.sin(i*.53)+.19*Math.sin(i*.92))+.65*rand();
      ridge.push(x,-1.34,-dist,x,y,-dist-.4);
      if(i>0){const n=i*2;tris.push(n-2,n,n-1,n,n+1,n-1);}
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(ridge,3));geo.setIndex(tris);
    scene.add(new T.Mesh(geo,new T.MeshBasicMaterial({color:col,side:T.DoubleSide,fog:false})));
  }
  for(let i=0;i<7;i++){
    const x=13+i*2.55,z=-27-rand()*2,h=1+rand()*2.1,w=1.4+rand()*.6;
    p('box',x,h/2-.7,z,w,h,2,'#d3c8aa');
    p('box',x,h-.67,z,w+.17,.10,2.13,'#5e8a8e');
    for(let k=0;k<2;k++)p('box',x+(k-.5)*.61,h*.56-.36,z+1.005,.38,.52,.035,'#658d94');
  }
  for(const [x,z,k] of [[-5,-28,1],[7,-35,.72]]){
    p('orb',x,-.95,z,2.45*k,.36*k,.78*k,'#fdf5d9');
    s.rod(V(x,-1,z),V(x,2.1*k,z),.043,'#5c7780');
    const sail=new T.BufferGeometry();sail.setAttribute('position',new T.Float32BufferAttribute([x,-.68,z,x,2.1*k,z,x-1.07*k,-.53,z],3));
    scene.add(new T.Mesh(sail,new T.MeshBasicMaterial({color:'#ffdfac',side:T.DoubleSide})));
  }
  for(const [x,z] of [[-13,-14],[12,-13],[17,-18],[-16,-22],[-12,4],[15,2],[-21,-19]]) {
    const h=6+rand()*1.4;
    const crown=V(x+.42,h-.6,z);
    s.rod(V(x,-.6,z),crown,.31,'#957964','taper');
    for(let i=0;i<10;i++){
      const a=i*Math.PI*.2+rand()*.25,reach=1.55+rand()*.7;
      const tip=V(crown.x+Math.cos(a)*reach,crown.y+.28+rand()*.24,crown.z+Math.sin(a)*reach);
      s.rod(crown,tip,.57,i%2?'#307768':'#498772','leaf',.20);
      s.rod(tip,V(tip.x+Math.cos(a)*.75,tip.y-.60,tip.z+Math.sin(a)*.75),.39,'#427e68','leaf',.17);
    }
  }
  // End bleachers, individual seats and spectators.
  const shirt=['#f2b85b','#376678','#d36954','#43958c','#eee2c7','#40536b'];
  for(let row=0;row<3;row++){
    const z=-11.5-row*.78,y=.10+row*.41;
    p('box',0,y-.08,z,13,.32,1.0,'#326e76');
    p('box',0,y+.11,z+.26,13,.09,.43,'#e3b68b');
    for(let i=0;i<25;i++){
      if(i===12||rand()<.24)continue;
      const x=-5.94+i*.49;const skin=rand()>.40?'#cf9976':'#985f4d';
      p('orb',x,y+.45,z,.33,.55,.27,shirt[(i+row*3)%shirt.length]);
      p('orb',x,y+.82,z,.23,.26,.23,skin);
      p('orb',x,y+.90,z-.014,.235,.14,.23,'#4c4746');
    }
  }
  function board(x,z,w,text,bg,fg){
    p('box',x,.32,z,w,.78,.13,bg);
    const tex=texture(768,100,(g,ww,hh)=>{
      g.fillStyle=bg;g.fillRect(0,0,ww,hh);g.fillStyle=fg;g.font='italic 800 58px sans-serif';
      g.textAlign='center';g.textBaseline='middle';g.fillText(text,ww/2,hh*.53);});
    plane(scene,tex,w-.08,.62,x,.34,z+.07);
  }
  board(-4.75,-10.52,4.6,'SIDEOUT','#184757','#f5d38d');
  board(0,-10.52,4.65,'SEASIDE  V.C.','#f0ca8f','#284f5b');
  board(4.75,-10.52,4.6,'VOLLEYBALL','#184757','#f5d38d');
  for(const x of [-7.7,8.2]) {
    s.rod(V(x,-.2,-9.5),V(x,6.9,-9.5),.12,'#517277');
    p('box',x,7.0,-9.5,1.37,.35,.27,'#344954',-.22);
    for(const offset of [-.44,0,.44])p('box',x+offset,7.01,-9.34,.34,.21,.035,'#ffe6a8',-.22);
  }
  // Fine woven net with bright binding, striped antennae and padded posts.
  for(const x of [-4.76,4.76]){
    p('tube',x,1.25,0,.11,2.5,.11,'#d4d9c7');
    p('tube',x,.78,0,.27,1.56,.27,'#167988');
    for(const y of [.27,1.20])p('tube',x,y,0,.28,.055,.28,'#ffc768');
  }
  for(const x of [-4.5,4.5])for(let i=0;i<8;i++)p('tube',x,NET+.056+i*.105,0,.035,.106,.035,i%2?'#fff8dd':'#e75540');
  const strands=[];
  for(let i=0;i<=76;i++){const x=-4.74+i*9.48/76;strands.push(x,NET-.91,0,x,NET,0);}
  for(let i=0;i<=8;i++){const y=NET-i*.114;strands.push(-4.74,y,0,4.74,y,0);}
  const mesh=new T.BufferGeometry();mesh.setAttribute('position',new T.Float32BufferAttribute(strands,3));
  scene.add(new T.LineSegments(mesh,new T.LineBasicMaterial({color:'#344c53',transparent:true,opacity:.48})));
  p('box',0,NET,0,9.51,.065,.045,'#fff5da');p('box',0,NET-.92,0,9.51,.026,.028,'#d5d3b7');
  // Referee stand outside the antenna, with steps and protective railing.
  const rx=5.65;
  p('box',rx,1.32,0,1.05,.13,.95,'#526779');
  for(const dx of [-.43,.43])for(const dz of [-.38,.38])p('box',rx+dx,.66,dz,.09,1.32,.09,'#e9e7dd');
  for(let i=0;i<5;i++)p('box',rx, .18+i*.23,.65,.67,.08,.22,'#dce7ec');
  for(const dx of [-.48,.48]){p('box',rx+dx,1.76,0,.055,.85,.055,'#f5eee5');p('box',rx+dx,2.16,0,.055,.055,.86,'#f5eee5');}
  s.flush();
}
function ballMesh() {
  const tex=texture(400,200,(g,w,h)=>{
    g.fillStyle='#fff4ce';g.fillRect(0,0,w,h);
    for(let i=-1;i<4;i++){
      const x=i*w/3;
      for(const [off,col] of [[0,'#183e63'],[16,'#ffad23']]){
        g.fillStyle=col;g.beginPath();g.moveTo(x+off,0);
        g.bezierCurveTo(x+110+off,60,x+110+off,140,x+off,h);
        g.lineTo(x+33+off,h);g.bezierCurveTo(x+150+off,145,x+150+off,55,x+33+off,0);g.fill();
      }
    }
  });
  const mesh=new T.Mesh(new T.SphereGeometry(.128,24,16),new T.MeshStandardMaterial({map:tex,roughness:.60,emissive:'#48310c',emissiveIntensity:.15}));
  tex.wrapS=T.RepeatWrapping;return mesh;
}

const kits={
  home:{shirt:'#eaf5ff',side:'#728dc9',short:'#34466e',trim:'#b9c9f5'},
  away:{shirt:'#f768a4',side:'#a92970',short:'#49304f',trim:'#ffe28c'}
};
function spikeArm(s,at,reach,elapsed,soft=false){
  const wind=elapsed<0?reach:Math.max(0,1-elapsed/.065)*reach;
  const strike=elapsed<0?0:clamp(elapsed/.075,0,1);
  const follow=elapsed<0?0:clamp((elapsed-.075)/.22,0,1);
  const recover=elapsed<0?0:clamp((elapsed-.30)/.30,0,1);
  if(s===1){
    const elbow=at(.38-.12*follow,1.30+.38*reach-.28*follow,-.23*wind+.25*strike);
    const hand=at(.32-.48*follow,1.19+.94*reach-.20*wind-(soft?.40:.98)*follow-.18*recover,.11-.43*wind+.27*reach+.32*strike+.23*follow-.55*recover);
    return [elbow,hand];
  }
  return [at(-.40,1.23+.40*reach-.23*follow,.08),at(-.44,1.20+.58*reach-.48*follow,.29)];
}
function athlete(d,x,z,lift,dir,type,pose,index) {
  // Referee faces across the net, toward negative X; rotate the whole local skeleton.
  if(type==='referee'){
    const q=new T.Quaternion().setFromAxisAngle(up,-Math.PI/2),rot=v=>V(v.x-x,v.y,v.z-z).applyQuaternion(q).add(V(x,0,z));
    const original=d;
    d={put(shape,px,py,pz,w,h,depth,color,rx=0,ry=0,rz=0,quat=null){const p=rot(V(px,py,pz));const local=quat||new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz));original.put(shape,p.x,p.y,p.z,w,h,depth,color,0,0,0,q.clone().multiply(local));},rod(a,b,width,color,shape='tube',depth=width){original.rod(rot(a),rot(b),width,color,shape,depth);}};
  }
  const kit=type==='referee'?{shirt:'#f4f5ff',side:'#717daa',short:'#374269',trim:'#d8b8ef'}:type==='hitter'||type==='setter'?kits.home:kits.away;
  const gal=index>=2&&index<6;
  const skin=['#ffe3d4','#ffdac8','#dca47e','#e8b28b','#e5a47d','#f1c09a','#ffdfcf'][index%7];
  const hair=['#28243e','#493548','#dca84d','#f5cc79','#ac7046','#eaa3bc','#49314c'][index%7];
  const at=(a,b,c)=>V(x+a,lift+b,z+c*dir);
  const ball=(v,w,h,l,c)=>d.put('orb',v.x,v.y,v.z,w,h,l,c);
  const stride=pose.stride||0, crouch=pose.crouch||0, tilt=pose.tilt||0;
  const pelvis=.88-crouch, chest=1.30-crouch, head=1.70-crouch;
  for(const side of [-1,1]){
    const hip=at(side*.137,pelvis,0);
    const knee=at(side*.16,pelvis-.37+(lift>.1?.08:0),.08+side*stride-crouch*.45);
    const ankle=at(side*.17,.115+(lift>.10?.13:Math.max(0,side*stride)*.36),side*stride*1.4-(lift>.1?.21:0));
    d.rod(hip,knee,.20,skin,'taper');
    const hem=hip.clone().lerp(knee,.58);d.rod(hip,hem,.255,kit.short,'tube');
    ball(knee,.19,.16,.18,'#273d4b');d.rod(knee,ankle,.15,skin,'taper');
    ball(ankle,.153,.20,.155,'#f4e8d2');
    const shoe=ankle.clone();shoe.y-=.058;shoe.z+=dir*.064;
    ball(shoe,.197,.127,.33,side===1?'#f6d785':'#fff4d6');
  }
  d.put('taper',x,lift+chest-.10,z+dir*tilt,.42,.58,.30,kit.shirt,.05*dir);
  d.put('box',x,lift+pelvis+.015,z,.40,.092,.30,kit.side);
  for(const side of [-1,1]){
    d.put('orb',x+side*.205,lift+chest-.08,z+dir*tilt,.075,.39,.22,kit.side);
    d.put('orb',x+side*.214,lift+chest+.10,z+dir*tilt,.15,.078,.29,kit.trim);
  }
  d.put('orb',x,lift+chest+.087,z+dir*tilt,.46,.24,.31,kit.shirt);
  const neck=at(0,head-.19,tilt);ball(neck,.155,.20,.16,skin);
  const portrait=(v,w,h,l,c)=>d.put('portrait',v.x,v.y,v.z,w,h,l,c);
  const face=at(0,head,tilt+.02);
  portrait(face,.252,.322,.257,skin);
  portrait(at(0,head-.073,tilt+.045),.206,.175,.224,skin);
  portrait(at(0,head-.018,tilt+.152),.046,.081,.055,skin);
  portrait(at(0,head-.056,tilt+.169),.052,.038,.038,skin);
  portrait(at(0,head-.104,tilt+.147),.078,.023,.018,gal?'#a85866':'#bb7882');
  portrait(at(0,head-.111,tilt+.151),.060,.012,.012,'#d89497');
  portrait(at(0,head+.105,tilt-.017),.270,.188,.272,hair);
  portrait(at(0,head-.025,tilt-.085),.270,.285,.175,hair);
  const part=index%2?1:-1;
  for(const side of [-1,1]){
    portrait(at(side*.112,head+.011,tilt+.005),.066,.212,.147,hair);
    portrait(at(side*.125,head-.024,tilt+.016),.038,.068,.046,skin);
  }
  for(let k=0;k<5;k++){
    const x=part*(-.088+k*.038);
    const fringe=at(x,head+.098-Math.abs(k-2)*.009,tilt+.093);d.put('portrait',fringe.x,fringe.y,fringe.z,.063,.109,.066,hair,0,0,part*.32);
  }
  const pony=at(part*.055,head+.025,tilt-.142);
  portrait(pony,.095,.095,.092,kit.trim);
  let previous=pony;
  for(let k=1;k<=5;k++){
    const u=k/5, sway=Math.sin(lift*3+u)*0.024;
    const next=at(part*(.06+.065*u)+sway,head+.025-u*(gal?.37:.43),tilt-.15-.10*Math.sin(u*Math.PI));
    d.rod(previous,next,.112*(1-u*.48),hair,'taper',.095*(1-u*.38));previous=next;
  }
  if(gal){
    for(const side of [-1,1])portrait(at(side*.135,head-.055,tilt+.022),.025,.034,.026,'#ffd75e');
  }else portrait(at(-.105,head+.065,tilt+.092),.055,.012,.022,'#e6eaff');
  for(const side of [-1,1]){
    const eyeX=side*.050;
    portrait(at(eyeX,head+.005,tilt+.137),.052,.025,.018,'#fff9f3');
    portrait(at(eyeX,head+.004,tilt+.146),.021,.024,.010,gal?'#926239':'#52617d');
    portrait(at(eyeX,head+.004,tilt+.152),.011,.017,.006,'#272030');
    portrait(at(eyeX-.004,head+.010,tilt+.156),.005,.006,.004,'#ffffff');
    d.rod(at(eyeX-.025,head+.017,tilt+.143),at(eyeX+.025,head+.020,tilt+.143),gal?.009:.005,'#3c2937');
    d.rod(at(eyeX-.026,head+.043,tilt+.125),at(eyeX+.024,head+.047,tilt+.125),.008,hair);
    portrait(at(side*.085,head-.045,tilt+.128),.037,.017,.009,gal?'#d28b82':'#e9b0a7');
    const shoulder=at(side*.22,chest+.10,tilt);
    const arm=pose.arm(side,at);
    d.rod(shoulder,arm[0],.144,skin,'taper');d.rod(arm[0],arm[1],.119,skin,'taper');
    const sleeve=shoulder.clone().lerp(arm[0],.36);
    d.rod(shoulder,sleeve,.184,kit.shirt);ball(shoulder,.183,.17,.18,kit.shirt);
    ball(arm[0],.121,.13,.12,skin);
    if(type==='blocker'){
      ball(arm[1],.23,.28,.14,skin);
      for(let j=-1;j<=1;j++)ball(arm[1].clone().add(V(j*.060,.107-Math.abs(j)*.013,.008)),.052,.125,.058,skin);
    }else ball(arm[1],.15,.19,.135,skin);
  }
  return {y:lift+chest+.032,z:z+dir*tilt+.185};
}
export function makeArena(canvas) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.setClearColor(0x000000,0);
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(43,1,.1,155);
  scene.fog=new T.FogExp2('#dfc8aa',.013);
  const hemi=new T.HemisphereLight('#fff2d8','#f4b99b',1.78);
  const sun=new T.DirectionalLight('#fff0c9',2.05);sun.position.set(-6,10,-4);scene.add(hemi,sun);
  environment(scene);
  const moving=batch(scene,700,true),ball=ballMesh();scene.add(ball);
  const shadowTex=texture(64,64,(g)=>{const v=g.createRadialGradient(32,32,2,32,32,32);v.addColorStop(0,'rgba(20,45,50,.53)');v.addColorStop(.56,'rgba(20,45,50,.27)');v.addColorStop(1,'rgba(20,45,50,0)');g.fillStyle=v;g.fillRect(0,0,64,64);});
  const shadows=Array.from({length:8},()=>plane(scene,shadowTex,1,1,0,.024,0,-Math.PI/2));
  const numbers=['07','02','11','04','08','03'].map(n=>{
    const tex=texture(64,64,(g)=>{g.fillStyle='#fff6dc';g.textAlign='center';g.font='bold 47px sans-serif';g.fillText(n,32,50);});
    return plane(scene,tex,.252,.252,0,1,0);
  });
  const halo=new T.Mesh(new T.RingGeometry(.32,.355,48),new T.MeshBasicMaterial({color:'#fff4a5',side:T.DoubleSide,transparent:true}));
  halo.rotation.x=-Math.PI/2;scene.add(halo);
  const pulse=new T.Sprite(new T.SpriteMaterial({map:texture(80,80,(g)=>{
    g.strokeStyle='#fff5b0';g.lineWidth=3;g.beginPath();g.arc(40,40,31,0,Math.PI*2);g.stroke();}),transparent:true,depthWrite:false}));
  scene.add(pulse);
  const ribbon=new T.Mesh(new T.ConeGeometry(1,1,8),new T.MeshBasicMaterial({color:'#ffe9a5',transparent:true,opacity:.41,depthWrite:false}));
  scene.add(ribbon);
  // A short, tapered flame follows behind the ball, never over its surface.
  const flame=Array.from({length:12},(_,i)=>{
    const m=new T.Mesh(new T.SphereGeometry(1,8,6),new T.MeshBasicMaterial({color:i<4?'#fff09a':i<8?'#ff9a24':'#ef4817',transparent:true,depthWrite:false,opacity:1-i*.055}));
    m.visible=false;scene.add(m);return m;
  });
  const contactRing=new T.Mesh(new T.RingGeometry(.76,1,32),new T.MeshBasicMaterial({color:'#fff49b',transparent:true,depthWrite:false,side:T.DoubleSide}));
  contactRing.visible=false;scene.add(contactRing);
  const edgeTrail=Array.from({length:14},()=>{const m=new T.Mesh(new T.SphereGeometry(.055,8,6),new T.MeshBasicMaterial({color:'#ffe56b',transparent:true,opacity:.9,depthWrite:false}));m.visible=false;scene.add(m);return m;});
  const bounceRing=new T.Mesh(new T.RingGeometry(.82,1,40),new T.MeshBasicMaterial({color:'#fff5c2',transparent:true,depthWrite:false,side:T.DoubleSide}));
  bounceRing.rotation.x=-Math.PI/2;scene.add(bounceRing);
  let aspect=0,menu=false;
  function frame(w,h,preview) {
    if(aspect===w/h && menu===preview && canvas.clientWidth===w && renderer.domElement.height===Math.floor(h*renderer.getPixelRatio()))return;
    aspect=w/h;menu=preview;renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.65));renderer.setSize(w,h,false);
    camera.aspect=aspect;
    const narrow=clamp((1.34-aspect)/.78,0,1);
    const wide=clamp((aspect-1.65)/1.3,0,1);
    camera.fov=preview?40:44;
    camera.position.set(-4.92-narrow*.13,5.58+narrow*1.05,8.55+narrow*4.55-wide*.50);
    const aimX=preview && aspect>1.22?-1.94:-.37;
    camera.lookAt(aimX,1.55+narrow*.52,-1.8);camera.updateProjectionMatrix();
  }
  function draw(r,guide,preview=false){
    frame(canvas.clientWidth||1,canvas.clientHeight||1,preview);moving.clear();
    shadows.forEach(s=>s.visible=false);numbers.forEach(s=>s.visible=false);
    function shadow(i,x,z,size,lift){
      const s=shadows[i];s.visible=true;s.position.set(x+lift*.12,.029+i*.0005,z+lift*.14);
      s.scale.set(size*(1+lift*.09),size*.68,1);s.material.opacity=1-lift*.14;
    }
    function person(x,z,lift,dir,type,pose,i){
      const tag=athlete(moving,x,z,lift,dir,type,pose,i);
      const m=numbers[i];m.visible=true;m.position.set(x,tag.y,tag.z);
      shadow(i,x,z,.95,lift);
    }
    const h=hitter(r),j=r.jumpAt===null?0:r.t-r.jumpAt;
    const swing=r.swungAt===null?-1:r.t-r.swungAt;
    const reach=clamp(h.lift/.62,0,1);
    person(h.x,h.z,h.lift,-1,'hitter',{stride:.22*Math.sin(r.t*17)*clamp(1.35-r.t,0,1),arm:(s,at)=>{
      return spikeArm(s,at,reach,swing,r.shot==='フェイント');}},0);
    const set= r.t<.48?.88:Math.max(0,1-(r.t-.48)*1.9);
    person(.55,1.34,0,-1,'setter',{arm:(s,at)=>[at(.35*s,1.24+.39*set,.10),at(.17*s,1.35+.70*set,.19)]},1);
    function counterPerson(p,i){
      const c=r.counter,actor=c?.actors.find(a=>a.p===p);
      if(!actor)return false;
      const t=r.t-c.start, lift=p.lift||0;
      if(actor.role==='set'){
        const reach=clamp(1-Math.abs(t-.58)/.32,0,1);
        person(p.x,p.z,lift,1,'guard',{stride:.16*Math.sin(t*20)*clamp(1-t/.52,0,1),arm:(s,at)=>[at(s*.30,1.33+.40*reach,.13),at(s*.08,1.35+.75*reach,.32)]},i);
      }else{
        const reach=clamp(lift/.62,0,1),follow=clamp((t-1.19)/.24,0,1);
        person(p.x,p.z,lift,1,'guard',{stride:.19*Math.sin(t*19)*clamp(1-t/.88,0,1),arm:(s,at)=>spikeArm(s,at,reach,t-1.19)},i);
      }
      return true;
    }
    r.blockers.forEach((b,i)=>{if(counterPerson(b,i+2))return;person(b.x,b.z,b.lift,1,'blocker',{arm:(s,at)=>{
      const palmPos=palm(b,s);
      return [at(s*.31,1.53+.34*clamp(b.lift/.5,0,1),.015),V(palmPos.x,palmPos.y,palmPos.z)];
    }},i+2);});
    r.guards.forEach((g,i)=>{if(counterPerson(g,i+4))return;
      const dig=r.counter?.digger===g?clamp(1-(r.t-r.counter.start)/.32,0,1):0;
      person(g.x,g.z,0,1,'guard',{tilt:.075,crouch:.23-.10*dig,arm:(s,at)=>[at(.30*s,.90+.24*dig,.19),at(.16*s,.71+.47*dig,.35)]},i+4);
    });
    const signal=r.result?(r.result.won?1:-1):0;
    athlete(moving,5.65,0,1.40,1,'referee',{arm:(side,at)=>signal===side?[at(side*.43,1.42,.04),at(side*.76,1.48,.04)]:[at(side*.28,1.03,.10),at(side*.22,.88,.16)]},6);
    const b=r.ball;ball.position.set(b.x,b.y,b.z);
    ball.rotation.set(r.t*(r.shot==='スマッシュ'?13:3.8),.6+r.t*2.6,.50);
    shadow(7,b.x,b.z,.38+b.y*.026,b.y);
    halo.visible=guide&&r.phase==='toss';halo.position.set(r.landingGuide.x,.037,r.landingGuide.z);
    halo.scale.setScalar(.96+.13*Math.sin(r.t*8));halo.material.opacity=.83;
    pulse.visible=guide&&r.phase==='toss'&&(!airborne(r)?Math.abs(r.t-jumpCue(r))<.18:j>0&&Math.hypot(h.hand.x-b.x,h.hand.y-b.y,h.hand.z-b.z)<.48);
    pulse.position.copy(ball.position);pulse.scale.setScalar(.72+.085*Math.sin(r.t*18));
    ribbon.visible=false;
    if(ribbon.visible){
      const axis=V(r.vel.x,r.vel.y,r.vel.z),len=clamp(axis.length()*.022,.12,.43);
      axis.normalize().negate();ribbon.quaternion.setFromUnitVectors(up,axis);
      ribbon.scale.set(.061,len,.061);ribbon.position.copy(ball.position).addScaledVector(axis,len/2+.063);
    }
    const burning=(r.phase==='counter'&&r.counter.stage==='spike')||(r.phase==='flight'&&r.shot==='スマッシュ'&&r.last==='hitter'&&!r.netHit);
    const tail=V(-r.vel.x,-r.vel.y,-r.vel.z).normalize();
    flame.forEach((m,i)=>{
      m.visible=burning;if(!burning)return;
      const hot=r.hot?.[r.phase==='counter'?1:0];
      const f=i/11,dist=.19+i*(hot?.105:.075),rad=(hot?.12:.09)*(1-f*.88);
      m.position.copy(ball.position).addScaledVector(tail,dist);
      m.position.x+=Math.sin(r.t*51+i*2)*rad*.38*f;
      m.position.y+=Math.cos(r.t*43+i*2)*rad*.38*f;
      m.scale.set(rad,rad,rad*1.25);
    });
    const contact=r.blockContact,age=contact?r.t-contact.at:99;
    contactRing.visible=!!contact&&age<.45;
    if(contactRing.visible){contactRing.position.set(contact.x,contact.y,contact.z);contactRing.quaternion.copy(camera.quaternion);contactRing.scale.setScalar(.13+age*1.5);contactRing.material.opacity=1-age/.45;}
    edgeTrail.forEach((m,i)=>{
      m.visible=!!r.teachEdge&&!!contact&&r.deflect==='edge'&&r.phase==='flight'&&age>0;
      if(m.visible){const u=(i+1)/edgeTrail.length;m.position.set(contact.x+(b.x-contact.x)*u,contact.y+(b.y-contact.y)*u+5.3*age*age*u*(1-u),contact.z+(b.z-contact.z)*u);}
    });
    const since=r.bounceAt===null?1:r.t-r.bounceAt;
    bounceRing.visible=!!r.landing&&since<.27;
    if(bounceRing.visible){
      bounceRing.position.set(r.landing.x,.043,r.landing.z);bounceRing.scale.setScalar(.13+since*1.55);
      bounceRing.material.opacity=.65*(1-since/.27);
    }
    moving.flush();renderer.render(scene,camera);
  }
  return {draw};
}
