import * as THREE from './vendor/three.module.js';

// All artwork is modeled or drawn locally. No network textures or model downloads.
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function random(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function canvasTexture(w, h, draw) {
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4; return texture;
}
function mixed(color, other, n) { return new THREE.Color(color).lerp(new THREE.Color(other), n).getHex(); }

export class CleaningScene {
  constructor(container, options = {}) {
    this.container = container;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    this.renderer.domElement.tabIndex = 0;
    this.renderer.domElement.setAttribute('aria-label', '3Dの掃除する部屋');
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    container.prepend(this.renderer.domElement);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(70, 1, .055, 130);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);
    this.materials = new Map(); this.textures = new Map(); this.geometry = new Map();
    this.zoneGroup = new THREE.Group(); this.scene.add(this.zoneGroup);
    this.taskObjects = new Map(); this.binObjects = []; this.destinationObjects = []; this.occluders = []; this.colliders = [];
    this.baseColliders=[];this.cartIds=[];this.cartKey='';this.helperNodes=new Map();this.loadedWorldKey='';this.loadedWorldIds=new Set();
    this.taskData = new Map(); this.done = new Set(); this.zoneTextures = []; this.zoneMaterials = []; this.zoneGeometries = [];
    this.time = 0; this.heldId = null; this.toolName = null;
    this.hemisphere = new THREE.HemisphereLight(0xcce6ed, 0xa88a62, 2.5); this.scene.add(this.hemisphere);
    this.sun = new THREE.DirectionalLight(0xffe6bf, 2.7); this.sun.position.set(-8, 12, 5);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(1536,1536);
    this.sun.shadow.bias = -.0004; this.sun.shadow.normalBias = .025;
    this.sun.shadow.camera.near = .5; this.sun.shadow.camera.far = 80;
    this.scene.add(this.sun); this.scene.add(this.sun.target);
    this.fill = new THREE.DirectionalLight(0xc6e6fa, .65); this.fill.position.set(8, 5, -5); this.scene.add(this.fill);
    this.toolRoot = new THREE.Group(); this.camera.add(this.toolRoot);
    this.carryRoot = new THREE.Group(); this.camera.add(this.carryRoot);
    this.cartRoot=new THREE.Group();this.cartRoot.position.set(0,-1.35,-1.32);this.camera.add(this.cartRoot);this.cartRoot.visible=false;
    this.cartBody=this.buildCartBody(this.cartRoot);this.cartLoad=new THREE.Group();this.cartRoot.add(this.cartLoad);
    this.focus = new THREE.BoxHelper(new THREE.Object3D(), 0xa5f4ce);
    this.focus.material.depthTest = false; this.focus.material.transparent = true; this.focus.material.opacity = .7;
    this.focus.renderOrder = 12; this.focus.visible = false; this.scene.add(this.focus);
    this.beacon = new THREE.Group(); this.scene.add(this.beacon); this.beacon.visible = false;
    const arrowTex = canvasTexture(128, 128, c => {
      c.fillStyle = '#b9ffe3'; c.shadowColor = '#48dfae'; c.shadowBlur = 14;
      c.beginPath(); c.moveTo(64,111); c.lineTo(24,62); c.lineTo(46,62); c.lineTo(46,19); c.lineTo(82,19); c.lineTo(82,62); c.lineTo(104,62); c.closePath(); c.fill();
    });
    this.textures.set('beacon', arrowTex);
    this.beaconArrow = new THREE.Sprite(new THREE.SpriteMaterial({ map: arrowTex, depthTest: false, transparent: true, opacity: .95 }));
    this.beaconArrow.scale.set(.6,.6,1); this.beaconArrow.position.y = .8; this.beaconArrow.renderOrder = 20; this.beacon.add(this.beaconArrow);
    this.beaconRing = new THREE.Mesh(new THREE.RingGeometry(.26,.3,40),new THREE.MeshBasicMaterial({color:0xa7f5d4,side:THREE.DoubleSide,transparent:true,opacity:.85,depthTest:false}));
    this.beaconRing.rotation.x = -Math.PI/2; this.beaconRing.renderOrder = 18; this.beacon.add(this.beaconRing);
    this.particles = [];
    this.particleMesh = new THREE.InstancedMesh(this.geo('spark'),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9}),100);
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.particleMesh.frustumCulled = false;
    this.particleDummy = new THREE.Object3D(); this.particleDummy.scale.setScalar(0); this.particleDummy.updateMatrix();
    for(let i=0;i<100;i++) {this.particles.push({life:0});this.particleMesh.setMatrixAt(i,this.particleDummy.matrix);this.particleMesh.setColorAt(i,new THREE.Color(0xffffff));}
    this.scene.add(this.particleMesh);
    this.workBeam = new THREE.Mesh(this.geo('cylinder'),new THREE.MeshBasicMaterial({color:0xb7f1ed,transparent:true,opacity:.5,depthWrite:false}));
    this.workBeam.visible=false;this.workBeam.frustumCulled=false;this.scene.add(this.workBeam);
    this.beamStart=new THREE.Vector3();this.beamEnd=new THREE.Vector3();this.beamDirection=new THREE.Vector3();this.upVector=new THREE.Vector3(0,1,0);this.lastWorkParticle=0;
    this.setQuality(options.quality || 'auto'); this.resize();
    this.observer = new ResizeObserver(() => this.resize()); this.observer.observe(container);
    this.setTool('hand');
  }
  geo(key) {
    if (this.geometry.has(key)) return this.geometry.get(key);
    let geo;
    if(key==='box')geo=new THREE.BoxGeometry(1,1,1);
    else if(key==='cylinder')geo=new THREE.CylinderGeometry(1,1,1,12);
    else if(key==='pot')geo=new THREE.CylinderGeometry(1,.7,1,12);
    else if(key==='sphere')geo=new THREE.SphereGeometry(1,12,8);
    else if(key==='paper')geo=new THREE.IcosahedronGeometry(1,0);
    else if(key==='spark')geo=new THREE.OctahedronGeometry(.06,0);
    else if(key==='plane')geo=new THREE.PlaneGeometry(1,1);
    else if(key==='leaf')geo=new THREE.SphereGeometry(1,7,5);
    else geo=new THREE.BoxGeometry(1,1,1);
    this.geometry.set(key,geo); return geo;
  }
  mat(color, options = {}) {
    const key = String(color)+JSON.stringify(options);
    if(!this.materials.has(key))this.materials.set(key,new THREE.MeshStandardMaterial({color,roughness:.78,...options}));
    return this.materials.get(key);
  }
  mesh(group, geometry, material, x=0,y=0,z=0,sx=1,sy=1,sz=1,cast=true) {
    const m=new THREE.Mesh(typeof geometry==='string'?this.geo(geometry):geometry,material);
    m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=cast;m.receiveShadow=true;group.add(m);return m;
  }
  box(g,x,y,z,w,h,d,color,options={}){return this.mesh(g,'box',typeof color==='number'?this.mat(color,options):color,x,y,z,w,h,d);}
  cyl(g,x,y,z,r,h,color,r2=r){const geo=r2===r?'cylinder':'pot';return this.mesh(g,geo,typeof color==='number'?this.mat(color):color,x,y,z,r,h,r);}
  ball(g,x,y,z,rx,ry,rz,color){return this.mesh(g,'sphere',typeof color==='number'?this.mat(color):color,x,y,z,rx,ry,rz);}
  legged(g,w,h,d,wood,metal=0x454d4d){
    this.box(g,0,h-.065,0,w,.13,d,wood);
    for(const x of [-1,1])for(const z of [-1,1])this.box(g,x*(w/2-.14),(h-.13)/2,z*(d/2-.14),.1,h-.13,.1,metal);
  }
  textureFloor(kind) {
    if(this.textures.has('floor-'+kind))return this.textures.get('floor-'+kind);
    const r=random(722),t=canvasTexture(512,512,(c,w,h)=>{
      if(kind==='wood') {
        c.fillStyle='#b9a17b';c.fillRect(0,0,w,h);
        for(let j=0;j<8;j++)for(let i=-1;i<3;i++){
          const x=i*256+(j%2)*128,y=j*64;
          const shade=Math.floor(160+r()*28);c.fillStyle=`rgb(${shade+30},${shade+8},${shade-29})`;c.fillRect(x+1,y+1,254,62);
          c.strokeStyle='rgba(77,57,29,.10)';c.lineWidth=1;
          for(let k=0;k<14;k++){const yy=y+4+r()*55;c.beginPath();c.moveTo(x,yy);c.bezierCurveTo(x+60,yy+4,x+150,yy-4,x+256,yy+1);c.stroke();}
          c.fillStyle='rgba(247,229,194,.16)';c.fillRect(x+2,y+2,252,2);
        }
      }else if(kind==='tile'){
        c.fillStyle='#a8b7b2';c.fillRect(0,0,w,h);
        for(let j=0;j<4;j++)for(let i=0;i<4;i++){
          const sh=207+Math.floor(r()*12);c.fillStyle=`rgb(${sh},${sh+3},${sh-1})`;c.fillRect(i*128+2,j*128+2,124,124);
          c.fillStyle='rgba(255,255,255,.4)';c.fillRect(i*128+3,j*128+3,122,2);
        }
      }else if(kind==='carpet'){
        c.fillStyle='#9aaba8';c.fillRect(0,0,w,h);
        for(let i=0;i<13000;i++){c.fillStyle=r()>.5?'#c1c9be60':'#5f79742c';c.fillRect(r()*w,r()*h,1,3);}
        c.strokeStyle='#829b9140';c.lineWidth=2;for(let i=0;i<=4;i++){c.beginPath();c.moveTo(i*128,0);c.lineTo(i*128,h);c.stroke();c.beginPath();c.moveTo(0,i*128);c.lineTo(w,i*128);c.stroke();}
      }else{
        c.fillStyle='#a3ada7';c.fillRect(0,0,w,h);
        for(let i=0;i<10000;i++){let v=r()>.5?255:31;c.fillStyle=`rgba(${v},${v},${v},${r()*.06})`;c.fillRect(r()*w,r()*h,1+r()*3,1+r()*3);}
        c.strokeStyle='#6b817818';c.lineWidth=2;c.strokeRect(1,1,510,510);
      }
    });t.wrapS=t.wrapT=THREE.RepeatWrapping;this.textures.set('floor-'+kind,t);return t;
  }
  dirtTexture(kind, variant) {
    const key=kind+'-'+variant;if(this.textures.has(key))return this.textures.get(key);
    const r=random(515+variant*5131+kind.charCodeAt(0)*17);
    const t=canvasTexture(192,192,(c,w,h)=>{
      if(kind==='dust'){
        for(let i=0;i<70;i++){
          const a=r()*TAU,rad=Math.sqrt(r())*63,x=96+Math.cos(a)*rad,y=96+Math.sin(a)*rad;
          c.fillStyle=i%3?'rgba(103,94,79,.25)':'rgba(65,61,53,.28)';c.beginPath();c.ellipse(x,y,2+r()*8,1+r()*4,r()*TAU,0,TAU);c.fill();
        }
        c.strokeStyle='rgba(75,69,60,.25)';for(let i=0;i<12;i++){c.beginPath();c.ellipse(50+r()*90,50+r()*90,5+r()*12,1+r()*3,r()*TAU,0,TAU);c.stroke();}
      }else if(kind==='mop'){
        const path=new Path2D();for(let i=0;i<=30;i++){const a=i/30*TAU,rad=54+Math.sin(a*5+variant)*13+Math.sin(a*3)*12;const x=96+Math.cos(a)*rad,y=96+Math.sin(a)*rad*.72;if(i===0)path.moveTo(x,y);else path.lineTo(x,y);}path.closePath();
        const gr=c.createRadialGradient(85,90,5,96,96,76);gr.addColorStop(0,'rgba(86,153,164,.48)');gr.addColorStop(1,'rgba(101,172,180,.12)');c.fillStyle=gr;c.fill(path);c.strokeStyle='rgba(54,106,106,.32)';c.lineWidth=2;c.stroke(path);
        c.strokeStyle='rgba(220,250,255,.7)';c.lineWidth=3;c.beginPath();c.ellipse(78,76,26,7,-.3,3.5,5.6);c.stroke();
      }else{
        const oil=kind==='wash';
        for(let i=0;i<42;i++){
          let a=r()*TAU,rad=Math.sqrt(r())*50,x=96+Math.cos(a)*rad,y=96+Math.sin(a)*rad;
          c.fillStyle=oil?`rgba(64,58,44,${.06+r()*.13})`:`rgba(125,92,51,${.05+r()*.13})`;
          c.beginPath();c.ellipse(x,y,10+r()*22,6+r()*16,r()*TAU,0,TAU);c.fill();
        }
        if(oil){c.fillStyle='#443e3040';for(let i=0;i<30;i++){c.beginPath();c.arc(35+r()*125,35+r()*125,1+r()*2.3,0,TAU);c.fill();}}
        else{c.strokeStyle='#7a593b25';c.lineWidth=3;for(let i=0;i<5;i++){c.beginPath();c.moveTo(35,65+i*12);c.bezierCurveTo(70,60+i*12,120,85+i*10,150,70+i*11);c.stroke();}}
      }
    });this.textures.set(key,t);return t;
  }
  sign(g,text,x,y,z,w=1,h=.32,{color='#24433b',bg='#f5f1df',rotation=0,subtitle=''}={}){
    const t=canvasTexture(512,192,(c,cw,ch)=>{
      c.fillStyle=bg;c.fillRect(0,0,cw,ch);c.fillStyle=color;c.font='bold 53px system-ui, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(text,cw/2,subtitle?75:96,480);
      if(subtitle){c.font='24px system-ui, sans-serif';c.globalAlpha=.7;c.fillText(subtitle,cw/2,135,480);}
    });this.zoneTextures.push(t);
    const mat=new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide});this.zoneMaterials.push(mat);
    const m=this.mesh(g,'plane',mat,x,y,z,w,h,1,false);m.rotation.y=rotation;return m;
  }
  loadZone(plan,doneSet=new Set(),workMap={}) {
    this.clearZone();this.plan=plan;this.done=new Set(doneSet);this.heldId=null;this.carryRoot.clear();
    this.taskData=new Map(plan.tasks.map(t=>[t.id,t]));
    this.scene.background=new THREE.Color(plan.type==='outside'?0xb8d9df:0xbac8c5);
    this.scene.fog=new THREE.Fog(this.scene.background,40,90);
    this.hemisphere.intensity=plan.type==='outside'?2.9:2.2;
    this.sun.intensity=plan.type==='outside'?3.0:2.8;
    const sh=Math.max(plan.w,plan.d)*.66;Object.assign(this.sun.shadow.camera,{left:-sh,right:sh,top:sh,bottom:-sh});this.sun.shadow.camera.updateProjectionMatrix();
    this.sun.position.set(-plan.w*.4,18,plan.d*.15);this.sun.target.position.set(0,0,0);
    const shell=new THREE.Group();this.zoneGroup.add(shell);this.buildRoom(shell,plan);
    for(let i=0;i<plan.fixtures.length;i++)this.buildFurniture(shell,plan.fixtures[i],plan.profile,i);
    // Merge static meshes by material. Furniture and walls render in tens of draws.
    this.mergeStatic(shell);
    for(const bin of plan.bins)this.buildBin(bin);
    this.buildHaulDestination(plan.haulDestination||{id:'bulk',name:'大型荷物の搬出置き場',x:6.3,y:1.55,z:plan.d/2-.16,markerZ:plan.d/2-1.4});
    for(const task of plan.tasks){if(this.done.has(task.id))continue;const obj=this.buildTask(task);obj.visible=task.hiddenBy===undefined||this.done.has(task.hiddenBy);this.zoneGroup.add(obj);this.taskObjects.set(task.id,obj);if(workMap[task.id])this.setTaskProgress(task.id,workMap[task.id]);}
    this.baseColliders=this.colliders.map(c=>({...c}));
    this.camera.position.set(0,1.72,plan.d/2-3.35);this.camera.rotation.set(-.22,0,0,'YXZ');
    this.setTool(this.toolName||'hand');this.renderer.shadowMap.needsUpdate=true;
    this.scene.updateMatrixWorld(true);this.resize();this.render();
  }
  buildRoom(g,p){
    const {w,d,profile}=p,outside=p.type==='outside',height=outside?3.1:4.6;
    const floorTexture=this.textureFloor(profile.floor).clone();floorTexture.repeat.set(w/4,d/4);floorTexture.needsUpdate=true;this.zoneTextures.push(floorTexture);
    const floorMat=new THREE.MeshStandardMaterial({map:floorTexture,roughness:profile.floor==='tile'?.4:.9,color:0xffffff});this.zoneMaterials.push(floorMat);
    this.box(g,0,-.16,0,w+.4,.32,d+.4,floorMat);
    const wallMat=this.mat(profile.wall),trim=mixed(profile.wood,0x4b5047,.1),upper=mixed(profile.wall,0xffffff,.4);
    this.box(g,0,height/2,-d/2-.16,w+.64,height,.32,wallMat);
    this.box(g,-w/2-.16,height/2,0,.32,height,d,wallMat);
    this.box(g,w/2+.16,height/2,0,.32,height,d,wallMat);
    this.box(g,0,height/2,d/2+.16,w+.64,height,.32,wallMat);
    for(const z of [-d/2+.025,d/2-.025]){this.box(g,0,.12,z,w,.24,.065,trim);this.box(g,0,height-.18,z,w,.12,.11,upper);}
    for(const x of [-w/2+.025,w/2-.025]){this.box(g,x,.12,0,.065,.24,d,trim);this.box(g,x,height-.18,0,.11,.12,d,upper);}
    if(!outside){
      this.box(g,0,height+.12,0,w+.4,.24,d+.4,this.mat(mixed(profile.wall,0xffffff,.55),{emissive:0xe8e8d7,emissiveIntensity:.15})).castShadow=false;
      for(let x=-w/2+2;x<w/2-1;x+=5){
        this.box(g,x,height-.07,0,.16,.2,d,upper);
        for(let z=-d/2+2;z<d/2;z+=5){
          this.box(g,x,height-.14,z,1.25,.08,.34,0x627773);
          this.box(g,x,height-.19,z,1.1,.035,.23,this.mat(0xfff1ce,{emissive:0xfff0cc,emissiveIntensity:.8}));
        }
      }
      // Windows live above cleaning targets and never cover an interactable stain.
      const sky=canvasTexture(256,192,(c,cw,ch)=>{const gr=c.createLinearGradient(0,0,0,ch);gr.addColorStop(0,'#acd5df');gr.addColorStop(.65,'#e5eedc');gr.addColorStop(1,'#8aa68a');c.fillStyle=gr;c.fillRect(0,0,cw,ch);c.fillStyle='#8fb0a4';for(let i=0;i<5;i++){c.beginPath();c.ellipse(i*70,ch+10,100,48+i*2,0,0,TAU);c.fill();}});this.zoneTextures.push(sky);
      const skyMat=new THREE.MeshBasicMaterial({map:sky});this.zoneMaterials.push(skyMat);
      for(let x=-w/2+3;x<w/2-1;x+=5){
        this.box(g,x,3.32,-d/2+.045,2.6,1.62,.08,trim);
        this.box(g,x,3.32,-d/2+.095,2.38,1.4,.04,skyMat);
        this.box(g,x,3.32,-d/2+.135,.055,1.46,.04,0xf0eadb);
        this.box(g,x,3.32,-d/2+.135,2.42,.055,.04,0xf0eadb);
        this.box(g,x,2.48,-d/2+.18,2.85,.12,.44,0xebe3d0);
        const sunPatch=this.mesh(g,'plane',this.mat(0xffe7a8,{transparent:true,opacity:.09,depthWrite:false}),x,.012,-d/2+3,2.4,4.3,1,false);sunPatch.rotation.x=-Math.PI/2;
      }
    }else{
      const r=random(p.s*721+p.z);
      for(let i=0;i<12;i++){const x=(r()-.5)*w*1.5,z=-d/2-3-r()*8;this.box(g,x,2+r()*3,z,2+r()*3,4+r()*6,2+r()*3,mixed(0x9fb9b6,0xdef0e5,r()));}
      for(let x=-w/2+2;x<w/2;x+=5)this.box(g,x,.008,0,.08,.016,d*.65,0xe8ddae);
    }
    if(['bath','kitchen','restaurant'].includes(p.type)){
      // Washable tile wainscoting distinguishes wet rooms from residential spaces.
      for(const side of ['back','left','right']){
        const width=side==='back'?w:d;
        const tex=this.textureFloor('tile').clone();tex.repeat.set(width/2.3,1.25);tex.needsUpdate=true;this.zoneTextures.push(tex);
        const mat=new THREE.MeshStandardMaterial({map:tex,color:mixed(profile.wall,0xffffff,.2),roughness:.45});this.zoneMaterials.push(mat);
        const panel=this.mesh(g,'plane',mat,side==='left'?-w/2+.008:side==='right'?w/2-.008:0,1.5,side==='back'?-d/2+.008:0,width,2.72,1,false);
        panel.rotation.y=side==='left'?Math.PI/2:side==='right'?-Math.PI/2:0;
      }
      this.box(g,0,2.87,-d/2+.032,w,.08,.055,profile.accent);
      for(const x of [-1,1])this.box(g,x*(w/2-.032),2.87,0,.055,.08,d,profile.accent);
    }
    if(p.type==='gym'){
      const line=this.mat(0xf1ddb0,{roughness:1});
      for(const x of [-1,1])this.box(g,x*w*.32,.007,0,.065,.008,d*.68,line).castShadow=false;
      for(const z of [-1,1])this.box(g,0,.007,z*d*.34,w*.64,.008,.065,line).castShadow=false;
      this.box(g,0,.007,0,w*.64,.008,.065,line).castShadow=false;
      const circle=new THREE.RingGeometry(2.2,2.26,72);this.zoneGeometries.push(circle);const ring=new THREE.Mesh(circle,line);ring.rotation.x=-Math.PI/2;ring.position.y=.011;g.add(ring);
    }
    if(['storage','industrial'].includes(p.type)){
      this.sign(g,'WORK ZONE',0,3.35,-d/2+.15,2.5,.53,{color:'#344d45',bg:'#dfc084',subtitle:'KEEP THE FLOOR CLEAR'});
      for(const x of [-1,1])this.box(g,x*(w/2-.04),.42,0,.04,.08,d,0xb9a676);
    }
    this.sign(g,'DEEP CLEAN',0,3.4,d/2-.025,3.1,.78,{rotation:Math.PI,color:'#5e8b79',bg:'#e8eddb',subtitle:'RECYCLE  /  RESTORE  /  RELAX'});
    this.sign(g,p.name,-w/2+.025,3.25,0,2.7,.65,{rotation:Math.PI/2,color:'#405e58',bg:'#e6e4d5',subtitle:`AREA ${String(p.z+1).padStart(2,'0')}`});
    this.colliders.push(...p.fixtures.map(f=>({x:f.x,z:f.z,wx:f.w/2,dz:f.d/2})));
  }
  buildFurniture(parent,f,p,index){
    const g=new THREE.Group();g.position.set(f.x,0,f.z);parent.add(g);
    const {w,h,d,type}=f,wood=p.wood,light=mixed(wood,0xffedcc,.28),dark=mixed(wood,0x1b2e2a,.45),accent=p.accent,metal=0x687b7c,cream=0xf0e8d6,r=random(index*6391+this.plan.s*71+this.plan.z);
    const B=(x,y,z,bw,bh,bd,c=wood)=>this.box(g,x,y,z,bw,bh,bd,c);
    const legs=(top=wood)=>this.legged(g,w,h,d,top,dark);
    const knob=(x,y,z)=>this.cyl(g,x,y,z,.035,.065,0xd6c48b).rotation.x=Math.PI/2;
    const doorCabinet=(n=2)=>{B(0,h/2,0,w,h,d,wood);for(let i=0;i<n;i++){let x=(i-(n-1)/2)*w/n;B(x,h/2,d/2+.012,w/n-.035,h-.14,.035,light);knob(x+w/n*.32,h*.52,d/2+.07);}B(0,h-.04,0,w+.035,.08,d+.035,wood);};
    switch(type){
      case 'bed':{
        B(0,.27,0,w,.3,d,dark);for(const x of [-1,1])for(const z of [-1,1])B(x*(w/2-.2),.15,z*(d/2-.2),.13,.3,.13,dark);
        B(0,.65,0,w-.08,.48,d-.12,cream);B(0,.94,.32,w-.05,.12,d-.75,accent);
        B(0,.92,-d*.31,w*.77,.2,d*.23,0xf5efe0);B(0,.68,-d/2+.025,w+.1,1.36,.14,wood);
        B(0,.99,.6,.035,.02,d*.6,mixed(accent,0xffffff,.25));B(0,.99,.1,w*.98,.02,.035,mixed(accent,0xffffff,.25));break;
      }
      case 'desk':case 'workbench':case 'table':case 'schooldesk':{
        legs(type==='workbench'?0xa28b66:light);
        if(type==='desk'){B(-w*.3,h*.56,0,w*.28,h*.64,d*.85,wood);for(let i=0;i<3;i++){B(-w*.3,.3+i*.21,d*.44,w*.26,.18,.04,light);B(-w*.3,.31+i*.21,d*.48,.22,.025,.025,metal);}
          B(w*.11,h+.33,-d*.43,w*.48,.53,.065,dark);B(w*.11,h+.33,-d*.47,w*.43,.45,.015,0x7a9e9c);B(w*.11,h+.08,-d*.43,.055,.16,.08,metal);
        }
        if(type==='workbench'){B(0,h*.3,0,w*.85,.07,d*.8,wood);B(w*.38,h-.28,0,.12,.18,d*.85,metal);}
        if(type==='schooldesk'){B(0,h*.65,-d*.2,w*.78,.09,d*.48,dark);}
        break;
      }
      case 'wardrobe':case 'cabinet':{doorCabinet(type==='wardrobe'?2:3);break;}
      case 'dresser':{
        B(0,h/2,0,w,h,d,wood);B(0,h-.035,0,w+.05,.07,d+.05,light);
        for(let i=0;i<3;i++){B(0,.17+i*(h-.12)/3,d/2+.015,w-.08,(h-.16)/3-.035,.04,light);B(0,.17+i*(h-.12)/3,d/2+.06,w*.2,.035,.05,0x95866a);}break;
      }
      case 'bookcase':case 'rack':case 'shoprack':{
        const steel=type!=='bookcase',shelves=type==='shoprack'?4:4;
        for(const x of [-1,1])for(const z of [-1,1])B(x*(w/2-.045),h/2,z*(d/2-.045),steel?.075:.11,h,steel?.075:.11,steel?metal:wood);
        B(0,h/2,-d/2+.025,w,.98*h,.05,steel?mixed(metal,0xffffff,.4):dark);
        for(let j=0;j<shelves;j++){
          const sy=.13+j*(h-.25)/(shelves-1);B(0,sy,0,w,.075,d,steel?0x9ca9a2:wood);
          if(j===shelves-1)continue;
          const n=type==='shoprack'?7:type==='bookcase'?7:3;
          for(let i=0;i<n;i++){
            const x=(i-(n-1)/2)*(w-.25)/n;
            const palette=[0xa4b4a1,0xcfb480,0xb9826b,0x6f8e98,0xc4ccae,0xc2949d];let col=palette[Math.floor(r()*palette.length)];
            if(type==='bookcase'){const bh=.28+r()*.21,bw=(w-.3)/n*.72;B(x,sy+.05+bh/2,d*.12,bw,bh,d*.58,col);B(x,sy+.06+bh*.75,d*.42,bw*.65,.025,.015,0xe4d8bd);}
            else if(type==='shoprack'){const bh=.26+r()*.1;B(x,sy+.045+bh/2,.14,(w-.4)/n*.75,bh,d*.44,col);B(x,sy+.06+bh/2,d*.37,(w-.4)/n*.6,bh*.3,.012,cream);}
            else{const bh=.3+r()*.18;B(x,sy+.045+bh/2,0,w*.22,bh,d*.72,col);B(x,sy+.045+bh/2,d*.365,w*.13,bh*.32,.012,cream);}
          }
        }break;
      }
      case 'chair':{
        B(0,.46,0,w,.13,d*.85,accent);B(0,.78,-d*.39,w,.46,.09,accent);
        for(const x of [-1,1])for(const z of [-1,1])B(x*w*.35,.22,z*d*.32,.06,.44,.06,dark);break;
      }
      case 'sofa':case 'booth':{
        B(0,.2,0,w-.12,.25,d-.12,dark);B(0,.48,.08,w-.25,.3,d*.75,accent);
        B(0,.78,-d*.4,w,.54,d*.19,mixed(accent,0xffffff,.1));
        for(const x of [-1,1])B(x*(w/2-.12),.66,0,.24,.55,d,mixed(accent,0xffffff,.07));
        for(let i=-1;i<=1;i++)B(i*w*.27,.65,.12,w*.25,.05,d*.65,mixed(accent,0xffffff,.13));break;
      }
      case 'tv':{
        B(0,.24,0,w,.48,d,wood);B(0,.78,0,.08,.62,.12,metal);B(0,1.08,0,w*.92,.8,.075,0x293d40);B(0,1.08,.043,w*.87,.72,.014,this.mat(0x496769,{roughness:.24}));B(w*.41,.72,.065,.025,.025,.015,0xa6dfaf);break;
      }
      case 'plant':case 'planter':{
        if(type==='plant'){this.cyl(g,0,.3,0,w*.38,.6,0xb4aa8c,w*.3);B(0,1.0,0,.055,1.2,.055,0x697354);for(let i=0;i<7;i++){let a=i*2.4;const leaf=this.mesh(g,'leaf',this.mat(i%2?0x688a60:0x7f9e67),Math.sin(a)*.22,1.03+i*.085,Math.cos(a)*.22,.22,.32,.12);leaf.rotation.set(.3, a, .65);}}
        else{B(0,.3,0,w,.6,d,0xb2b4a0);B(0,.62,0,w-.12,.06,d-.12,0x615c45);for(let i=0;i<6;i++)this.ball(g,(i-2.5)*w*.14,.83+r()*.16,0,w*.17,.35,d*.42,i%2?0x6f9668:0x8aa774);}break;
      }
      case 'pallet':{
        B(0,.08,0,w,.16,d,dark);for(let i=0;i<5;i++)B((i-2)*w*.19,.19,0,w*.16,.1,d,wood);
        B(0,(h+.25)/2,0,w*.88,h-.25,d*.85,0xad946f);B(0,h-.015,0,w,.03,d,0xbca079);B(0,h/2,d*.43,.13,h-.25,.013,0xd1bd91);break;
      }
      case 'crate':{
        B(0,h/2,0,w,h,d,0xa78c60);for(const z of [-1,1])for(const y of [.1,h-.1])B(0,y,z*(d/2+.015),w,.1,.045,0xbda47a);for(const x of [-1,1])B(x*(w/2-.06),h/2,d/2+.035,.1,h,.04,0xc2a877);B(0,h-.02,0,w,.04,d,0xb69b70);break;
      }
      case 'locker':{
        B(0,h/2,0,w,h,d,0x738d89);for(let i=0;i<3;i++){const x=(i-1)*w/3;B(x,h/2,d/2+.015,w/3-.025,h-.08,.025,0x9daf9f);B(x+w*.09,h*.48,d/2+.045,.035,.22,.035,0x465c59);for(let j=0;j<4;j++)B(x,h*.8+j*.045,d/2+.035,w*.15,.014,.018,0x738b7f);}break;
      }
      case 'counter':case 'sink':case 'stove':{
        B(0,h*.46,0,w,h*.92,d,type==='counter'?cream:0xb5c1b7);B(0,h-.045,0,w+.03,.09,d+.04,type==='counter'?0xe3d9c1:0xcad4cc);
        for(let i=0;i<3;i++){B((i-1)*w/3,h*.45,d/2+.015,w/3-.03,h*.8,.025,mixed(cream,accent,.15));B((i-1)*w/3,h*.7,d/2+.055,w*.14,.03,.035,metal);}
        if(type==='sink'){B(0,h+.015,0,w*.55,.035,d*.68,metal);B(0,h+.025,.025,w*.46,.02,d*.54,0x526f74);this.cyl(g,0,h+.18,-d*.36,.025,.34,0xbecdc9);B(.1,h+.35,-d*.36,.2,.04,.04,0xbecdc9);}
        if(type==='stove'){for(const x of [-1,1])for(const z of [-1,1])this.cyl(g,x*w*.27,h+.012,z*d*.25,w*.12,.025,0x3e5250);B(0,h*.4,d/2+.035,w*.64,h*.5,.04,0x3b5355);B(0,h*.68,d/2+.075,w*.5,.035,.04,0xb5c0b4);}break;
      }
      case 'fridge':{
        B(0,h/2,0,w,h,d,0xe1e5d9);B(0,h*.75,d/2+.018,w-.06,h*.45,.04,0xd4dfd4);B(0,h*.255,d/2+.018,w-.06,h*.48,.04,0xd4dfd4);for(const y of [h*.59,h*.4])B(w*.32,y,d/2+.08,.035,.3,.07,metal);break;
      }
      case 'bath':{
        B(0,.2,0,w,.4,d,0xdde8dc);for(const x of [-1,1])B(x*(w/2-.09),.49,0,.18,.52,d,cream);for(const z of [-1,1])B(0,.49,z*(d/2-.1),w-.3,.52,.2,cream);B(0,.4,0,w-.4,.04,d-.42,0xa9c3bc);B(-w*.35,.85,-d*.4,.12,.25,.055,metal);break;
      }
      case 'toilet':{
        B(0,.4,-d*.29,w*.7,.8,d*.3,cream);this.ball(g,0,.43,d*.15,w*.44,.33,d*.38,cream);this.cyl(g,0,.63,d*.2,w*.34,.04,0xb2c8bd);this.cyl(g,0,.64,d*.2,w*.23,.045,0x617d7b);B(0,.2,d*.08,w*.48,.4,d*.42,cream);B(w*.2,.75,-d*.48,.15,.04,.04,metal);break;
      }
      case 'shower':{
        B(0,.09,0,w,.18,d,0xd8e5db);B(0,1.22,-d/2+.06,w,h-.05,.1,0x94b8b3);B(-w/2+.045,h/2,0,.09,h,d,0xa2c4ba);
        this.cyl(g,0,h*.54,-d*.42,.028,h*.75,metal);this.box(g,0,h*.88,-d*.31,.32,.04,.34,metal);B(.2,h*.42,-d*.41,.24,.11,.05,metal);break;
      }
      case 'laundry':{
        B(0,h/2,0,w,h,d,0xe2e6da);B(0,h-.04,0,w+.03,.08,d+.02,cream);
        const drum=this.cyl(g,0,h*.45,d/2+.025,w*.26,.08,0xa4b9b4);drum.rotation.x=Math.PI/2;const glass=this.cyl(g,0,h*.45,d/2+.075,w*.2,.05,0x5d8084);glass.rotation.x=Math.PI/2;
        B(-w*.22,h*.84,d/2+.025,w*.28,.1,.035,0xa6c5bc);B(w*.27,h*.84,d/2+.04,.1,.1,.04,metal);break;
      }
      case 'board':{
        B(0,h*.58,0,w,h*.74,.13,wood);B(0,h*.58,.075,w-.18,h*.74-.16,.025,0x3b6258);B(0,h*.2,.15,w*.94,.05,.2,light);
        for(const x of [-1,1])B(x*w*.34,h*.15,0,.07,h*.3,d*.65,metal);
        const chalk=this.mat(0xc4d2b9);for(let i=0;i<5;i++){B(-w*.18,h*.65-i*.14,.096,w*.39,.017,.01,chalk);B(w*.28,h*.65-i*.14,.096,w*.12,.017,.01,chalk);}break;
      }
      case 'bench':{legs(wood);B(0,h*.55,0,w*.9,.08,d*.65,dark);break;}
      case 'bleachers':{
        for(let i=0;i<3;i++){const dd=d/3;B(0,h*(i+1)/3/2,d/2-dd*(i+.5),w,h*(i+1)/3,dd,0x8ca19c);B(0,h*(i+1)/3+.02,d/2-dd*(i+.5),w+.05,.04,dd,wood);}break;
      }
      case 'machine':{
        B(0,h*.42,0,w,h*.84,d,accent);B(0,h-.08,0,w,.16,d,0x93aaa5);B(0,h*.45,d/2+.015,w*.45,h*.45,.035,0x304b4d);B(0,h*.45,d/2+.04,w*.34,h*.32,.02,0x698f92);
        for(let i=0;i<3;i++)this.ball(g,w*.32,h*.35+i*.16,d/2+.05,.04,.04,.025,[0xc48965,0x95b68d,0xe2c481][i]);break;
      }
      default:doorCabinet(2);
    }
    // Soft contact shadow, complementary to the crisp sun shadows.
    const key='contact';if(!this.textures.has(key))this.textures.set(key,canvasTexture(64,64,(c)=>{const gr=c.createRadialGradient(32,32,8,32,32,32);gr.addColorStop(0,'rgba(22,39,31,.25)');gr.addColorStop(1,'rgba(22,39,31,0)');c.fillStyle=gr;c.fillRect(0,0,64,64);}));
    const shadow=this.mesh(g,'plane',this.mat(0x000000,{map:this.textures.get(key),transparent:true,opacity:.7,depthWrite:false}),0,.004,0,w*1.4,d*1.4,1,false);shadow.rotation.x=-Math.PI/2;shadow.userData.noOcclusion=true;
  }
  buildHaulDestination(destination){
    const g=new THREE.Group();g.position.set(destination.x,0,destination.z);g.userData.destination=destination;
    const floorZ=(destination.markerZ??destination.z)-destination.z,y=destination.y??1.55;
    const marker=canvasTexture(512,384,(c,w,h)=>{
      c.fillStyle='rgba(225,174,70,.22)';c.fillRect(0,0,w,h);c.strokeStyle='#e4ba63';c.lineWidth=15;c.strokeRect(12,12,w-24,h-24);
      c.fillStyle='#f4d489';c.font='bold 52px system-ui,sans-serif';c.textAlign='center';c.fillText('大型荷物',w/2,143);c.fillText('搬出エリア',w/2,205);
      c.fillStyle='#e6b85d';for(let i=0;i<4;i++){const x=70+i*120;c.beginPath();c.moveTo(x,270);c.lineTo(x+32,304);c.lineTo(x+64,270);c.lineTo(x+64,292);c.lineTo(x+32,326);c.lineTo(x,292);c.closePath();c.fill();}
    });this.zoneTextures.push(marker);
    const paint=new THREE.MeshBasicMaterial({map:marker,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});this.zoneMaterials.push(paint);
    const floor=this.mesh(g,'plane',paint,0,.008,floorZ,2.25,1.7,1,false);floor.rotation.set(-Math.PI/2,0,Math.PI);
    this.box(g,0,y,.035,2.28,.68,.08,0xc7a661).castShadow=false;
    this.sign(g,destination.name,0,y,-.012,2.17,.58,{rotation:Math.PI,color:'#3f493c',bg:'#f5d995',subtitle:'段ボール・木箱・ケースをここへ'});
    for(const x of [-1,1])this.box(g,x*.94,y/2,.05,.055,y,.055,0xa5af9d).castShadow=false;
    this.sign(g,'搬出',0,y+.54,.028,.9,.36,{rotation:Math.PI,color:'#fff2ca',bg:'#5d7461'});
    g.traverse(o=>{o.userData.destination=destination;});this.zoneGroup.add(g);this.destinationObjects.push(g);
  }
  buildCartBody(parent){
    const g=new THREE.Group();parent.add(g);
    this.box(g,0,.22,0,1.02,.09,.86,0x91b6a3);this.box(g,0,.275,0,.96,.025,.8,0xc3cfb5);
    for(const x of [-1,1])for(const z of [-1,1]){const wheel=this.cyl(g,x*.43,.1,z*.29,.09,.075,0x354c47);wheel.rotation.z=Math.PI/2;}
    for(const x of [-1,1])this.box(g,x*.4,.48,.35,.035,.56,.035,0x577c6c);
    this.box(g,0,.76,.35,.84,.045,.045,0x3b5f50);g.traverse(o=>{if(o.isMesh)o.castShadow=false;});return g;
  }
  cargoIds(value){
    if(Number.isInteger(value))return[value];
    if(Array.isArray(value))return value.map(v=>Number.isInteger(v)?v:v?.id).filter(Number.isInteger);
    if(value&&Number.isInteger(value.id))return[value.id];
    return[];
  }
  cargoClone(id){
    const source=this.taskObjects.get(id);if(!source)return null;
    const clone=source.clone(true);clone.position.set(0,0,0);clone.rotation.set(0,0,0);clone.visible=true;
    clone.traverse(o=>{o.userData={};if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}});return clone;
  }
  setCart(ids=[]){
    ids=this.cargoIds(ids);const key=ids.join(',');if(key===this.cartKey)return;
    this.cartKey=key;this.cartIds=ids.slice();this.cartLoad.clear();
    ids.forEach((id,i)=>{const object=this.cargoClone(id);if(!object)return;object.scale.setScalar(.42);object.position.set(ids.length===1?0:(i%2?-.25:.25),.46+Math.floor(i/2)*.35,0);object.rotation.y=i%2?.13:-.09;this.cartLoad.add(object);});
    this.cartRoot.visible=ids.length>0;this.syncLoadedWorld();
  }
  syncLoadedWorld(){
    const loaded=new Set(this.cartIds);for(const n of this.helperNodes.values())for(const id of n.cargoIds)loaded.add(id);
    const key=[...loaded].sort((a,b)=>a-b).join(',')+'|'+this.done.size;if(key===this.loadedWorldKey)return;
    this.loadedWorldKey=key;
    for(const [id,obj]of this.taskObjects){const t=this.taskData.get(id);
      if(loaded.has(id))obj.visible=false;
      else if(this.loadedWorldIds.has(id)||t.hiddenBy!==undefined)obj.visible=t.hiddenBy===undefined||this.done.has(t.hiddenBy)||loaded.has(t.hiddenBy);
    }
    this.loadedWorldIds=loaded;this.colliders=this.baseColliders.filter(c=>c.id===undefined||(!this.done.has(c.id)&&!loaded.has(c.id)));
    this.renderer.shadowMap.needsUpdate=true;
  }
  buildHelper(data){
    const g=new THREE.Group();g.userData.helperId=data.id;this.zoneGroup.add(g);
    const palette=[0x7ba99c,0xc5a66d,0x7c9fb7,0xb391a8];let hash=0;for(const c of String(data.id))hash=(hash*31+c.charCodeAt(0))>>>0;
    const color=data.color?new THREE.Color(data.color).getHex():palette[hash%palette.length],dark=0x45635e,skin=0xe5c9a3;
    const body=new THREE.Group();g.add(body);this.box(body,0,.99,0,.39,.5,.25,color);
    this.box(body,0,.91,-.137,.36,.065,.017,0xd4ddbd);this.box(body,0,1.1,-.137,.36,.04,.017,0xd4ddbd);
    this.box(body,0,.68,0,.34,.18,.25,dark);this.cyl(body,0,1.29,0,.065,.11,skin);
    this.ball(body,0,1.44,-.008,.155,.185,.15,skin);this.cyl(body,0,1.615,0,.17,.065,color);this.box(body,0,1.6,-.11,.3,.025,.2,color);
    if(!this.textures.has('helper-face'))this.textures.set('helper-face',canvasTexture(128,96,c=>{c.fillStyle='#3d4e42';for(const x of[41,87]){c.beginPath();c.arc(x,33,5,0,TAU);c.fill();}c.lineWidth=5;c.lineCap='round';c.strokeStyle='#82634b';c.beginPath();c.arc(64,45,20,.2,Math.PI-.2);c.stroke();}));
    const face=this.mesh(body,'plane',this.mat(0xffffff,{map:this.textures.get('helper-face'),transparent:true,depthWrite:false}),0,1.44,-.159,.24,.18,1,false);face.rotation.y=Math.PI;
    const legs=[],arms=[];
    for(const x of[-1,1]){
      const leg=new THREE.Group();leg.position.set(x*.105,.65,0);body.add(leg);this.box(leg,0,-.24,0,.14,.48,.17,dark);this.box(leg,0,-.53,-.045,.16,.12,.25,0x354d46);legs.push(leg);
      const arm=new THREE.Group();arm.position.set(x*.255,1.19,0);body.add(arm);this.box(arm,0,-.17,0,.13,.34,.145,color);this.ball(arm,0,-.37,0,.075,.085,.075,0xbcd2b5);arms.push(arm);
    }
    const tool=new THREE.Group();tool.position.set(0,-.34,0);arms[1].add(tool);
    const cargo=new THREE.Group();g.add(cargo);const cart=new THREE.Group();cart.position.set(0,0,-.76);g.add(cart);this.buildCartBody(cart);cart.visible=false;
    const labelCanvas=document.createElement('canvas');labelCanvas.width=384;labelCanvas.height=96;const labelTexture=new THREE.CanvasTexture(labelCanvas);labelTexture.colorSpace=THREE.SRGBColorSpace;
    const labelMaterial=new THREE.SpriteMaterial({map:labelTexture,transparent:true,depthWrite:false});const label=new THREE.Sprite(labelMaterial);label.position.set(0,1.97,0);label.scale.set(1.85,.46,1);g.add(label);
    const contact=this.mesh(g,'plane',this.mat(0x000000,{map:this.textures.get('contact'),transparent:true,opacity:.4,depthWrite:false}),0,.005,0,.9,.9,1,false);contact.rotation.x=-Math.PI/2;
    g.traverse(o=>{if(o.isMesh)o.castShadow=false;});
    return{group:g,body,legs,arms,tool,cargo,cart,labelCanvas,labelTexture,labelMaterial,statusKey:'',toolKey:'',cargoKey:'',cargoIds:[],data:{...data},lastX:data.x,lastZ:data.z,speed:0,phase:(hash%40)/8,color};
  }
  helperTool(node,id){
    if(node.toolKey===id)return;node.toolKey=id;node.tool.clear();const g=node.tool;
    if(id==='mop'||id==='cloth'){
      const handle=this.cyl(g,0,-.33,-.03,.022,.98,0xa9beb0);handle.rotation.x=.11;this.box(g,0,-.82,-.09,.3,.07,.14,id==='mop'?0xcbd7c2:0xe0c794);
    }else if(id==='vac'){
      this.box(g,0,-.04,0,.16,.2,.23,0x88ad97);this.box(g,0,-.17,-.17,.06,.055,.28,0x536e62);this.box(g,0,-.2,-.32,.25,.055,.13,0xa9c2b0);
    }else if(id==='wash'){
      this.box(g,0,.015,-.05,.1,.13,.2,0x57776a);this.box(g,0,.05,-.22,.035,.035,.24,0xa9c3b5);
    }
  }
  setHelpers(helpers=[]){
    const ids=new Set(helpers.map(h=>h.id));
    for(const [id,node]of this.helperNodes)if(!ids.has(id)){node.group.removeFromParent();node.labelTexture.dispose();node.labelMaterial.dispose();this.helperNodes.delete(id);}
    for(const data of helpers){
      if(!Number.isFinite(data.x)||!Number.isFinite(data.z))continue;
      let node=this.helperNodes.get(data.id);if(!node){node=this.buildHelper(data);this.helperNodes.set(data.id,node);}
      node.data={...data};node.group.position.set(data.x,0,data.z);node.group.rotation.y=Number.isFinite(data.yaw)?data.yaw:0;
      this.helperTool(node,data.tool||'hand');node.tool.traverse(o=>{if(o.isMesh)o.castShadow=false;});const cargoIds=this.cargoIds(data.carrying),cargoKey=cargoIds.join(',')+(data.carrying===true?':generic':'');
      if(cargoKey!==node.cargoKey){
        node.cargoKey=cargoKey;node.cargoIds=cargoIds;node.cargo.clear();node.cart.visible=false;
        cargoIds.forEach((id,i)=>{const t=this.taskData.get(id),o=this.cargoClone(id);if(!o)return;
          if(t.kind==='shift'){node.cart.visible=true;o.scale.setScalar(.52);o.position.set(0,.5+i*.4,-.76);}else{o.scale.setScalar(1);o.position.set(i*.14,.98,-.37);}
          node.cargo.add(o);
        });
        if(data.carrying===true)this.box(node.cargo,0,1.0,-.35,.32,.28,.3,0xc3a57a);
      }
      const role=String(data.id).split(':')[0],names={cleaner:'お掃除スタッフ',sorter:'分別スタッフ',porter:'運搬スタッフ'},status=data.status||(node.cargoKey?'運んでいる':data.working?'掃除している':'作業場所へ');
      const statusKey=String(data.name||names[role]||'清掃スタッフ')+'|'+status;
      if(statusKey!==node.statusKey){node.statusKey=statusKey;const c=node.labelCanvas.getContext('2d');c.clearRect(0,0,384,96);c.fillStyle='rgba(32,61,52,.86)';c.fillRect(0,0,384,96);c.fillStyle='#e0f5dc';c.font='bold 27px system-ui,sans-serif';c.textAlign='center';c.fillText(String(data.name||names[role]||'清掃スタッフ'),192,36,366);c.fillStyle='#c9ddc8';c.font='23px system-ui,sans-serif';c.fillText(String(status),192,72,366);node.labelTexture.needsUpdate=true;}
    }
    this.syncLoadedWorld();
  }
  animateHelpers(dt){
    for(const node of this.helperNodes.values()){
      const data=node.data,dist=Math.hypot(data.x-node.lastX,data.z-node.lastZ);node.lastX=data.x;node.lastZ=data.z;node.speed+=((dt>0?dist/dt:0)-node.speed)*Math.min(1,dt*14);
      const walking=clamp(node.speed/1.25,0,1),phase=this.time*7.2+node.phase,carry=!!node.cargoKey;
      node.legs[0].rotation.x=Math.sin(phase)*.45*walking;node.legs[1].rotation.x=-Math.sin(phase)*.45*walking;
      node.body.position.y=Math.abs(Math.sin(phase))*.018*walking;
      const wiping=node.toolKey==='mop'||node.toolKey==='cloth';
      for(let i=0;i<2;i++)node.arms[i].rotation.x=carry?.85:(data.working?(wiping?.12+Math.sin(this.time*9+node.phase)*.09:.45+Math.sin(this.time*9+node.phase)*.22):Math.sin(phase+(i?0:Math.PI))*.28*walking);
      node.tool.visible=!carry;node.cargo.position.y=Math.abs(Math.sin(phase))*.014*walking;
    }
  }

  buildBin(bin){
    const g=new THREE.Group();g.position.set(bin.x,0,bin.z);g.userData.bin=bin;
    const color=bin.color;
    if(bin.id==='shelf'){
      for(const x of [-1,1])this.box(g,x*.53,.72,0,.08,1.44,.9,color);
      this.box(g,0,.72,.43,1.1,1.44,.06,mixed(color,0x183b2b,.26));
      for(const y of [.08,.54,1.0,1.44])this.box(g,0,y,0,1.1,.075,.94,color);
      for(let i=0;i<3;i++)this.box(g,(i-1)*.29,.28,.03,.22,.3,.48,[0xcbb996,0x7b9ca4,0xcc9d86][i]);
    }else{
      this.box(g,0,.5,0,1.05,.98,.92,color);
      this.box(g,0,1.02,0,1.16,.1,1.03,mixed(color,0xffffff,.2));
      this.box(g,0,1.077,-.04,.68,.012,.45,0x3c554f);
      this.box(g,0,.1,-.47,.47,.09,.055,mixed(color,0x182e2a,.3));
      this.box(g,0,.61,-.473,.74,.5,.016,0xeee9d5);
      this.sign(g,bin.name,0,.63,-.488,.75,.3,{rotation:Math.PI,color:'#2c5146',bg:'#eee9d5'});
    }
    this.sign(g,bin.name,0,1.8,.02,1.4,.39,{rotation:Math.PI,color:'#e9fff0',bg:'#365c50',subtitle:bin.id==='shelf'?'RETURN ITEMS':'SORT HERE'});
    this.box(g,0,1.52,.37,.035,.42,.035,0x596f63);
    g.traverse(o=>{o.userData.bin=bin;});
    this.zoneGroup.add(g);this.binObjects.push(g);
    this.colliders.push({x:bin.x,z:bin.z,wx:.6,dz:.55});
  }
  buildTask(t){
    const g=new THREE.Group();g.position.set(t.x,t.y,t.z);g.userData.taskId=t.id;g.userData.kind=t.kind;
    const col=t.color??0xc0a278;
    if(['dust','wipe','mop','wash'].includes(t.kind)){
      const tex=this.dirtTexture(t.kind,t.id%9);
      const m=new THREE.MeshStandardMaterial({map:tex,transparent:true,depthWrite:false,roughness:t.kind==='mop'?.2:.96,metalness:t.kind==='mop'?.05:0,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,alphaTest:.012});
      this.zoneMaterials.push(m);
      const clean={value:0};g.userData.cleanUniform=clean;
      m.onBeforeCompile=shader=>{
        shader.uniforms.uClean=clean;
        shader.fragmentShader='uniform float uClean;\n'+shader.fragmentShader;
        shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
          float cleanBand = fract(vMapUv.x * 8.0 + sin(vMapUv.y * 14.0) * .16);
          diffuseColor.a *= smoothstep(uClean - .05, uClean + .05, cleanBand);
          #include <alphatest_fragment>`);
      };
      m.customProgramCacheKey=()=> 'cleaning-decal-v1';
      const plane=this.mesh(g,'plane',m,0,0,0,t.size,t.size,1,false);
      if(t.face==='left')g.rotation.y=Math.PI/2;
      else if(t.face==='right')g.rotation.y=-Math.PI/2;
      else if(t.face==='back')g.rotation.y=0;
      else g.rotation.x=-Math.PI/2;
      g.rotateZ(t.rot);g.userData.decal=plane;
      g.userData.baseSize=t.size;
    }else if(t.kind==='shift'){
      // Distinct cardboard, timber crates and reusable cases share the reserved footprint.
      if(t.name.includes('ケース')){
        this.box(g,0,-.09,0,1.05,.78,1.02,0x71938e);this.box(g,0,.32,0,1.1,.07,1.07,0x9eb6a8);
        for(const x of [-1,1])this.box(g,x*.49,-.08,-.52,.07,.64,.035,0xb7c9b4);
        this.box(g,0,-.03,-.545,.33,.13,.045,0x314e4a);this.box(g,0,-.03,-.571,.23,.055,.012,0xbed0c0);
      }else if(t.name.includes('重い')){
        this.box(g,0,-.04,0,1.09,.87,1.04,0x9b8059);
        for(const z of [-1,1])for(let j=0;j<4;j++)this.box(g,0,-.37+j*.24,z*.53,1.16,.085,.04,0xc1a273);
        for(const x of [-1,1])this.box(g,x*.49,-.04,-.56,.1,.88,.035,0xd0b285);
        this.box(g,0,.41,0,1.14,.045,1.08,0xc1a273);
      }else{
        this.box(g,0,-.13,0,1.05,.7,1.02,0xb59770);this.box(g,0,.23,0,1.08,.035,1.04,0xd3ba8b);
        this.box(g,0,-.1,-.516,.14,.67,.018,0xcfb68b);this.box(g,0,-.1,.516,.14,.67,.018,0xcfb68b);
        const b=this.box(g,-.13,.43,-.05,.75,.39,.7,0xa98e65);b.rotation.y=.1;
        this.box(g,-.13,.63,-.05,.78,.025,.72,0xc2a77c);this.box(g,.29,-.05,-.527,.3,.16,.012,0xece4c9);
      }
      this.colliders.push({x:t.x,z:t.z,wx:.62,dz:.62,id:t.id});g.rotation.y=t.rot*.12;
    }else{
      g.rotation.y=t.rot;
      switch(t.shape){
        case 'can':{
          this.cyl(g,0,0,0,.13,.33,col);this.cyl(g,0,.168,0,.135,.018,0xd6ded2);this.cyl(g,0,-.164,0,.135,.018,0x9aa9a5);
          const ring=this.box(g,.02,.18,0,.07,.014,.035,0x7d918c);
          const label=this.cyl(g,0,-.01,0,.132,.12,mixed(col,0xe9e5d3,.6));break;
        }
        case 'bottle':{
          this.cyl(g,0,.015,0,.105,.32,col);this.cyl(g,0,.19,0,.063,.07,col);this.cyl(g,0,.24,0,.044,.06,0x86a5a0);this.cyl(g,0,-.02,0,.109,.11,0xe1e6d2);g.rotation.z=.48;break;
        }
        case 'book':{
          this.box(g,0,-.075,0,.38,.065,.52,0xe6dfc9);this.box(g,0,-.116,0,.41,.018,.55,col);this.box(g,0,-.034,0,.41,.018,.55,col);this.box(g,-.196,-.074,0,.018,.09,.55,col);this.box(g,.025,-.022,-.11,.21,.009,.07,mixed(col,0xfff6d5,.55));break;
        }
        case 'box':{
          this.box(g,0,0,0,.37,.3,.34,col);this.box(g,0,.157,0,.38,.018,.35,mixed(col,0xffffff,.12));this.box(g,0,.169,0,.055,.012,.36,0xddcda8);break;
        }
        case 'bag':{
          const m=this.mesh(g,'paper',this.mat(col),0,-.075,0,.23,.09,.19);m.rotation.set(.3,.1,.3);
          this.box(g,0,-.037,0,.23,.012,.12,mixed(col,0xffffff,.38));break;
        }
        default:{
          const m=this.mesh(g,'paper',this.mat(col),0,-.03,0,.19,.14,.17);m.rotation.set(.5,.7,.2);const fold=this.mesh(g,'paper',this.mat(mixed(col,0xffffff,.12)),.07,.035,.02,.1,.09,.11);fold.rotation.z=.7;break;
        }
      }
    }
    if(!g.userData.decal)this.mergeTask(g);
    g.traverse(o=>{o.userData.taskId=t.id;if(o.isMesh&&t.kind!=='shift')o.castShadow=false;});
    return g;
  }
  mergeTask(group){
    // Bake the small object's colors into one mesh instead of several draw calls.
    const geos=[],colors=[];let count=0;
    for(const m of group.children){if(!m.isMesh)continue;m.updateMatrix();const geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();geo.applyMatrix4(m.matrix);geos.push(geo);colors.push(m.material.color);count+=geo.attributes.position.count;}
    const p=new Float32Array(count*3),n=new Float32Array(count*3),c=new Float32Array(count*3);let offset=0;
    for(let i=0;i<geos.length;i++){const geo=geos[i],len=geo.attributes.position.array.length,col=colors[i];p.set(geo.attributes.position.array,offset);n.set(geo.attributes.normal.array,offset);for(let a=offset;a<offset+len;a+=3){c[a]=col.r;c[a+1]=col.g;c[a+2]=col.b;}offset+=len;geo.dispose();}
    const merged=new THREE.BufferGeometry();merged.setAttribute('position',new THREE.BufferAttribute(p,3));merged.setAttribute('normal',new THREE.BufferAttribute(n,3));merged.setAttribute('color',new THREE.BufferAttribute(c,3));merged.computeBoundingSphere();
    this.zoneGeometries.push(merged);group.clear();const m=new THREE.Mesh(merged,this.mat(0xffffff,{vertexColors:true}));m.castShadow=group.userData.kind==='shift';m.receiveShadow=true;group.add(m);
  }
  mergeStatic(group){
    group.updateMatrixWorld(true);
    const batches=new Map(),passthrough=[];
    group.traverse(o=>{
      if(!o.isMesh)return;
      if(o.userData.noOcclusion||o.material.transparent){passthrough.push(o);return;}
      const key=o.material.uuid+'-'+o.castShadow;
      if(!batches.has(key))batches.set(key,{material:o.material,geos:[],cast:o.castShadow});
      const geo=(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone());geo.applyMatrix4(o.matrixWorld);batches.get(key).geos.push(geo);
    });
    for(const o of passthrough){o.updateWorldMatrix(true,false);const matrix=o.matrixWorld.clone();this.zoneGroup.attach(o);o.matrix.copy(matrix);o.matrix.decompose(o.position,o.quaternion,o.scale);}
    group.removeFromParent();
    for(const b of batches.values()){
      const size=b.geos.reduce((n,g)=>n+g.attributes.position.count,0);
      const positions=new Float32Array(size*3),normals=new Float32Array(size*3),uvs=new Float32Array(size*2);let po=0,uo=0;
      for(const geo of b.geos){positions.set(geo.attributes.position.array,po);normals.set(geo.attributes.normal.array,po);uvs.set(geo.attributes.uv.array,uo);po+=geo.attributes.position.array.length;uo+=geo.attributes.uv.array.length;geo.dispose();}
      const merged=new THREE.BufferGeometry();merged.setAttribute('position',new THREE.BufferAttribute(positions,3));merged.setAttribute('normal',new THREE.BufferAttribute(normals,3));merged.setAttribute('uv',new THREE.BufferAttribute(uvs,2));merged.computeBoundingSphere();merged.userData.zoneOwned=true;
      const m=new THREE.Mesh(merged,b.material);m.castShadow=b.cast;m.receiveShadow=true;this.zoneGroup.add(m);this.occluders.push(m);
    }
  }
  setTaskProgress(id,p){
    const o=this.taskObjects.get(id);if(!o)return;
    p=clamp(p,0,1);o.userData.progress=p;
    if(o.userData.cleanUniform)o.userData.cleanUniform.value=p;
    if(o.userData.decal){o.userData.decal.material.opacity=1-p*.25;}
    else if(o.userData.kind==='shift'){o.rotation.z=Math.sin(this.time*25)*p*.025;}
  }
  removeTask(id){
    const obj=this.taskObjects.get(id);if(!obj)return;
    this.done.add(id);obj.removeFromParent();this.taskObjects.delete(id);
    this.colliders=this.colliders.filter(c=>c.id!==id);this.baseColliders=this.baseColliders.filter(c=>c.id!==id);
    for(const [otherId,other] of this.taskObjects){const task=this.taskData.get(otherId);if(task.hiddenBy===id)other.visible=true;}
    if(this.focusId===id)this.markTask(null);
    if(this.beaconId===id)this.setBeacon(null);
    this.renderer.shadowMap.needsUpdate=true;
  }
  setTaskVisible(id,visible){const obj=this.taskObjects.get(id);if(obj)obj.visible=visible;}
  setHeld(id){
    this.carryRoot.clear();this.heldId=id;
    if(id===null||id===undefined)return;
    const source=this.taskObjects.get(id);if(!source)return;
    source.visible=false;const clone=source.clone(true);clone.position.set(0,0,0);clone.rotation.set(.08,-.4,-.1);clone.visible=true;clone.scale.setScalar(1.4);
    clone.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;o.frustumCulled=false;}});this.carryRoot.add(clone);
    this.carryRoot.position.set(.4,-.34,-.65);
  }
  markTask(id){
    if(this.focusId===id)return;this.focusId=id;
    const obj=this.taskObjects.get(id);this.focus.visible=!!obj&&obj.visible;
    if(obj){obj.updateMatrixWorld(true);this.focus.setFromObject(obj);}
  }
  setBeacon(task){
    this.beaconId=task?.id??null;this.beacon.visible=!!task;
    if(task){this.beacon.position.set(task.x,Math.max(.08,task.y+.06),task.z);this.beaconBase=task.y+.06;}
  }
  setTool(tool){
    if(this.toolName===tool&&this.toolRoot.children.length)return;
    this.toolName=tool;this.toolRoot.clear();this.toolRoot.position.set(.43,-.37,-.7);this.toolRoot.rotation.set(-.1,-.2,-.07);
    const g=new THREE.Group();this.toolRoot.add(g);
    const dark=0x294b4a,green=0x89b6a0,light=0xd4dbbc,metal=0xa3b8b2;
    if(tool==='hand'){
      this.box(g,.05,-.02,.04,.2,.12,.26,green);
      for(let i=0;i<4;i++)this.box(g,(i-1.5)*.052,.016,-.11,.045,.08,.12,0xb0cbb1);
      this.box(g,-.095,.012,.02,.055,.095,.11,0xb0cbb1);
    }else if(tool==='cloth'){
      this.box(g,0,0,0,.35,.06,.28,0xdcc58c);for(let i=-2;i<=2;i++)this.box(g,i*.06,.035,0,.015,.012,.27,0xf3e2ad);
      this.box(g,.07,-.06,.11,.18,.08,.17,green);
    }else if(tool==='mop'){
      const pole=this.cyl(g,0,.03,0,.025,.9,metal);pole.rotation.x=-.9;
      this.box(g,0,.31,-.36,.48,.06,.19,green);for(let i=-4;i<=4;i++)this.box(g,i*.05,.27,-.39,.035,.07,.21,0xd2d6bb);
      this.box(g,0,-.12,.2,.08,.1,.17,dark);
    }else if(tool==='vac'){
      this.box(g,0,-.02,.04,.19,.22,.35,green);this.box(g,0,.1,-.2,.1,.1,.47,dark);this.box(g,0,.075,-.48,.34,.075,.2,metal);this.box(g,0,.021,-.5,.36,.025,.23,dark);this.box(g,.11,-.02,.08,.06,.13,.14,light);
    }else if(tool==='wash'){
      this.box(g,0,0,.1,.11,.26,.16,green);this.box(g,0,.13,-.07,.13,.1,.4,dark);this.box(g,0,.13,-.45,.045,.045,.4,metal);this.box(g,0,.13,-.66,.07,.065,.07,green);this.box(g,0,-.02,.035,.06,.07,.05,light);
    }else{
      this.box(g,0,-.13,-.1,.5,.055,.45,metal);for(const x of [-1,1]){this.box(g,x*.19,.05,.16,.035,.39,.035,green);this.ball(g,x*.2,-.17,.1,.065,.065,.065,dark);}this.box(g,0,.25,.16,.42,.035,.04,dark);
    }
    g.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;o.frustumCulled=false;}});
  }
  emit(position,color=0xbef5d7,count=10){
    let n=0;const c=new THREE.Color(color);
    for(let i=0;i<this.particles.length&&n<count;i++){
      const p=this.particles[i];if(p.life>0)continue;
      p.life=p.max=.45+Math.random()*.35;p.x=position.x;p.y=position.y+.08;p.z=position.z;p.vx=(Math.random()-.5)*1.4;p.vy=.4+Math.random()*1.2;p.vz=(Math.random()-.5)*1.4;
      this.particleMesh.setColorAt(i,c);n++;
    }
    this.particleMesh.instanceColor.needsUpdate=true;
  }
  update(dt,info={}){
    this.time+=Math.min(dt,.1);
    if(info.tool&&info.tool!==this.toolName)this.setTool(info.tool);
    this.animateHelpers(dt);
    this.cartRoot.visible=this.cartIds.length>0;
    if(this.cartRoot.visible){this.cartRoot.position.y=-1.35+Math.sin(this.time*7)*(info.moving?.012:0);this.cartRoot.rotation.z=Math.sin(this.time*7)*(info.moving?.006:0);}
    const moving=info.moving?1:0,working=info.working?1:0;
    this.toolRoot.visible=(this.heldId===null||this.heldId===undefined)&&!(this.toolName==='move'&&this.cartIds.length);
    this.toolRoot.position.y=-.37+Math.sin(this.time*8)*moving*.015+Math.sin(this.time*19)*working*.018;
    this.toolRoot.position.x=.43+Math.sin(this.time*13)*working*.022;
    this.toolRoot.rotation.z=-.07+Math.sin(this.time*11)*working*.06;
    this.carryRoot.position.y=-.34+Math.sin(this.time*8)*moving*.013;
    if(this.beacon.visible){this.beaconArrow.position.y=.8+Math.sin(this.time*4)*.1;this.beaconRing.material.opacity=.55+Math.sin(this.time*3)*.22;}
    if(this.focus.visible){const obj=this.taskObjects.get(this.focusId);if(obj&&obj.visible)this.focus.setFromObject(obj);else this.focus.visible=false;}
    let changed=false;
    for(let i=0;i<this.particles.length;i++){
      const p=this.particles[i];if(p.life<=0)continue;p.life=Math.max(0,p.life-dt);p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vy-=2*dt;
      this.particleDummy.position.set(p.x,p.y,p.z);this.particleDummy.scale.setScalar(p.life/p.max);this.particleDummy.rotation.set(p.life*7,p.life*4,0);this.particleDummy.updateMatrix();this.particleMesh.setMatrixAt(i,this.particleDummy.matrix);changed=true;
    }
    if(changed)this.particleMesh.instanceMatrix.needsUpdate=true;
    const hit=info.target||this.workPoint;
    this.workBeam.visible=!!(working&&hit&&(this.toolName==='wash'||this.toolName==='vac'));
    if(this.workBeam.visible){
      this.beamStart.set(0,.13,this.toolName==='wash'?-.67:-.49);this.toolRoot.localToWorld(this.beamStart);
      this.beamEnd.set(hit.x,hit.y,hit.z);this.beamDirection.subVectors(this.beamEnd,this.beamStart);
      const length=this.beamDirection.length();this.workBeam.position.copy(this.beamStart).add(this.beamEnd).multiplyScalar(.5);this.workBeam.scale.set(this.toolName==='wash'?.012:.028,length,this.toolName==='wash'?.012:.028);this.workBeam.quaternion.setFromUnitVectors(this.upVector,this.beamDirection.normalize());
      this.workBeam.material.color.setHex(this.toolName==='wash'?0xc3f2f8:0xe3e0b4);this.workBeam.material.opacity=this.toolName==='wash'?.65:.16;
    }
    if(working&&hit&&this.time-this.lastWorkParticle>.11){this.lastWorkParticle=this.time;this.emit(hit,this.toolName==='wash'?0xc6f4ff:this.toolName==='vac'?0xc7c0a6:0xd2f6db,2);}
    this.render();
  }
  render(){this.renderer.render(this.scene,this.camera);}
  resize(){
    const w=Math.max(1,this.container.clientWidth),h=Math.max(1,this.container.clientHeight);
    this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();
  }
  setQuality(quality){
    this.quality=quality;const mobile=matchMedia('(pointer:coarse)').matches;
    const dpr=quality==='low'?1:quality==='high'?Math.min(devicePixelRatio,2):Math.min(devicePixelRatio,mobile?1.25:1.6);
    this.renderer.setPixelRatio(dpr);this.renderer.shadowMap.enabled=quality!=='low';
    const size=quality==='high'?2048:1024;
    if(this.sun){this.sun.shadow.mapSize.set(size,size);if(this.sun.shadow.map){this.sun.shadow.map.dispose();this.sun.shadow.map=null;}this.renderer.shadowMap.needsUpdate=true;}
    this.resize();
  }
  clearZone(){
    this.focus.visible=false;this.focusId=null;this.beacon.visible=false;this.beaconId=null;
    this.zoneGroup.traverse(o=>{if(o.isMesh&&o.geometry?.userData.zoneOwned)o.geometry.dispose();});
    for(const n of this.helperNodes.values()){n.labelTexture.dispose();n.labelMaterial.dispose();}this.helperNodes.clear();
    this.zoneGroup.clear();this.taskObjects.clear();this.binObjects=[];this.destinationObjects=[];this.occluders=[];this.colliders=[];this.baseColliders=[];
    this.cartIds=[];this.cartKey='';this.cartLoad.clear();this.cartRoot.visible=false;this.loadedWorldKey='';this.loadedWorldIds=new Set();
    for(const t of this.zoneTextures)t.dispose();for(const m of this.zoneMaterials)m.dispose();for(const g of this.zoneGeometries)g.dispose();this.zoneTextures=[];this.zoneMaterials=[];this.zoneGeometries=[];
    this.renderer.renderLists.dispose();
  }
  dispose(){
    this.observer.disconnect();this.clearZone();for(const m of this.materials.values())m.dispose();for(const t of this.textures.values())t.dispose();for(const g of this.geometry.values())g.dispose();
    this.focus.geometry.dispose();this.focus.material.dispose();this.beaconRing.geometry.dispose();this.beaconRing.material.dispose();this.beaconArrow.material.dispose();this.particleMesh.material.dispose();this.workBeam.material.dispose();this.renderer.dispose();this.renderer.domElement.remove();
  }
}
