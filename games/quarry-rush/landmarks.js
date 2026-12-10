/* Lightweight, locally modelled landmark silhouettes at the map's real coordinates. */
const variants=[
  ['clock',17,18],['cable',73,30],['fort',19,32],['station',32,35],['park',13,25],
  ['fort',20,31],['castle',38,27,'snow'],['garden',16,24],['temple',32,26,'nikkō'],
  ['warehouse',17,30,'mill'],['bell',17,14],['temple',30,23,'narita'],['tokyo',333,41],
  ['warehouse',23,35,'port'],['stonebridge',13,26],['castle',24,24,'toyama'],['garden',10,25,'lantern'],
  ['fort',17,34],['torii',10,16],['castle',30,29,'black'],['oldtown',14,32],
  ['fort',24,34,'sunpu'],['castle',48,33,'gold'],['torii',9,16,'ise'],['castle',25,24,'small'],
  ['temple',32,38,'stage'],['castle',48,37,'osaka'],['castle',46,37,'white'],['temple',35,39,'great'],
  ['castle',31,25,'wakayama'],['dunes',24,0],['castle',29,24,'black'],['oldtown',14,28,'canal'],
  ['dome',25,22],['woodbridge',13,26],['station',27,26,'awa'],['garden',11,25,'pond'],
  ['temple',22,25,'bath'],['castle',27,24,'small'],['fukuoka',234,25],['fort',16,30],
  ['church',27,22],['castle',35,32,'kumamoto'],['beppu',90,22],['torii',12,24,'shrine'],
  ['aquarium',23,29],['temple',19,34,'shuri']
];
export const landmarkProfile=index=>variants[index]??variants[12];

export function buildLandmark(T,index) {
  const [kind,height,radius,detail]=landmarkProfile(index);
  const root=new T.Group();root.name='landmark-'+index;
  const meshBox=new T.BoxGeometry(1,1,1), cylinder=new T.CylinderGeometry(1,1,1,12);
  const meshCone=new T.ConeGeometry(1,1,12);
  const batches=new Map(), transform=new T.Object3D(), up=new T.Vector3(0,1,0);
  const palette={plaster:0xe8e2cf,wood:0x523827,charcoal:0x282c2e,tile:0x41494e,
    brick:0x9d4f36,orange:0xe5512c,white:0xf3eee4,gold:0xe7b75c,stone:0x817d6d,
    glass:0x528495,verdigris:0x517365,black:0x25272a,pine:0x57704d};
  const v=(x,y,z)=>new T.Vector3(x,y,z);
  function add(geo,color,x,y,z,sx,sy,sz,yaw=0,orientation) {
    const shade=typeof color==='string'?palette[color]:color;
    const key=geo.id+':'+shade;
    if(!batches.has(key))batches.set(key,{geo,shade,matrices:[]});
    transform.position.set(x,y,z);transform.scale.set(sx,sy,sz);
    transform.rotation.set(0,yaw,0);if(orientation)transform.quaternion.copy(orientation);
    transform.updateMatrix();batches.get(key).matrices.push(transform.matrix.clone());
  }
  const box=(color,x,y,z,w,h,d,yaw=0)=>add(meshBox,color,x,y,z,w,h,d,yaw);
  const cyl=(color,x,y,z,r,h)=>add(cylinder,color,x,y,z,r,h,r);
  function rod(color,a,b,w=.33) {
    const delta=b.clone().sub(a),mid=a.clone().add(b).multiplyScalar(.5);
    const q=new T.Quaternion().setFromUnitVectors(up,delta.clone().normalize());
    add(meshBox,color,mid.x,mid.y,mid.z,w,delta.length(),w,0,q);
  }
  // Six indexed faces form a pitched roof with a long ridge and lifted eaves.
  const roofGeo=new T.BufferGeometry();
  roofGeo.setAttribute('position',new T.Float32BufferAttribute([
    -.54,0,-.52,.54,0,-.52,.32,.82,0, -.54,0,-.52,.32,.82,0,-.32,.82,0,
    -.54,0,.52,-.32,.82,0,.32,.82,0, -.54,0,.52,.32,.82,0,.54,0,.52,
    -.54,0,-.52,-.32,.82,0,-.54,0,.52, .54,0,-.52,.54,0,.52,.32,.82,0
  ],3));roofGeo.computeVertexNormals();
  const roof=(x,y,z,w,h,d,color='tile',yaw=0)=>add(roofGeo,color,x,y,z,w,h,d,yaw);
  function windows(w,h,d,x,y,z,columns=5,stories=2,color='glass') {
    for(let j=0;j<stories;j++)for(let i=0;i<columns;i++) {
      const xx=x+(i-(columns-1)/2)*w*.82/columns, yy=y+(j-(stories-1)/2)*h*.77/stories;
      for(const sign of [-1,1])box(color,xx,yy,z+sign*d*.501,w*.43/columns,h*.45/stories,.13);
    }
  }
  function conifer(x,z,s) {
    cyl('wood',x,s*.23,z,s*.09,s*.44);
    for(let i=0;i<3;i++)add(meshCone,'pine',x,s*(.43+i*.19),z,s*(.29-i*.054),s*.43,s*(.29-i*.054));
  }
  function castle() {
    const wide=detail==='osaka'||detail==='white'||detail==='gold';
    const base=height*.20,w=wide?28:20;
    box('stone',0,base*.43,0,w+13,base*.86,w+10);
    box('stone',0,base*.92,0,w+5,base*.22,w+4);
    for(let j=0;j<5;j++){
      const size=w*(1-j*.131),y=base+j*height*.137,story=height*.117;
      const walls=['black','kumamoto'].includes(detail)?j%2?'plaster':'charcoal':'plaster';
      const roofColor=['osaka','gold'].includes(detail)?'verdigris':detail==='snow'?'brick':'tile';
      box(walls,0,y+story*.48,0,size,story,size*.86);
      windows(size,story,size*.86,0,y+story*.50,0,j>2?3:5,1,'black');
      roof(0,y+story*.78,0,size*1.14,height*.080,size,roofColor,j%2?Math.PI*.5:0);
      if(j<2){
        roof(size*.35,y+story*.59,size*.31,size*.38,height*.071,size*.40,roofColor,Math.PI*.5);
        roof(-size*.35,y+story*.59,-size*.31,size*.38,height*.071,size*.40,roofColor,Math.PI*.5);
      }
      if(['gold','osaka'].includes(detail)&&j>=2)for(const side of [-1,1])box('gold',side*size*.28,y+story+height*.057,0,1.5,2,.9,side*.4);
    }
    if(detail==='white'||detail==='kumamoto'){
      for(const side of [-1,1]){
        box(detail==='white'?'plaster':'charcoal',side*w*.63,base+3,4,w*.55,6,w*.54);
        roof(side*w*.63,base+6,4,w*.61,4,w*.61);
      }
    }
  }
  function gate(w,y=0,z=0,col='wood') {
    for(const side of [-1,1])cyl(col,side*w*.37,y+height*.39,z,.53,height*.78);
    box(col,0,y+height*.56,z,w*.95,.62,1.05);
    box(col,0,y+height*.80,z,w,1.02,1.45);
    box(detail==='ise'?'wood':'charcoal',0,y+height*.88,z,w*1.12,.44,1.72);
  }
  function wallGate() {
    box('stone',0,1.2,0,44,2.4,17);
    box('plaster',0,height*.34,0,31,height*.40,8.2);
    box('wood',0,height*.23,4.16,5.6,height*.43,.16);
    roof(0,height*.53,0,34,height*.27,11);
    for(const sign of [-1,1]) {
      box('stone',sign*20,2,3,14,4,10);
      box('plaster',sign*20,5,3,14,2.7,1.2);
      roof(sign*20,6.34,3,15,1.9,2.4);
    }
  }
  function temple() {
    const shuri=detail==='shuri', stage=detail==='stage', bath=detail==='bath';
    const col=shuri?'brick':bath?'plaster':'wood', roofColor=shuri?'brick':'tile';
    const w=stage?38:detail==='great'?46:29,d=w*.66,y=stage?height*.47:2;
    if(stage) {
      for(let x=-18;x<=18;x+=4.5)for(let z=0;z<17;z+=5.2)box('wood',x,y*.5,z,.65,y,.655);
      for(let j=1;j<=4;j++)for(let z=0;z<17;z+=5.2)box('wood',0,y*j/5,z,38,.36,.44);
      for(let x=-18;x<=18;x+=4.5)rod('wood',v(x,2,16),v(x,y,5),.34);
      box('wood',0,y,11,40,1,18);
      for(const x of [-19,19])box('wood',x,y+.92,11,.28,.6,18);
    }else box('stone',0,1,0,w+4,2,d+4);
    box(col,0,y+height*.19,0,w,height*.36,d);
    windows(w,height*.30,d,0,y+height*.18,0,bath?7:6,2,'charcoal');
    for(let i=-3;i<=3;i++)box(shuri?'orange':'wood',i*w*.136,y+height*.16,d*.505,.52,height*.34,.57);
    roof(0,y+height*.33,0,w*1.18,height*.25,d*1.24,roofColor);
    if(!stage){
      box(col,0,y+height*.52,0,w*.57,height*.15,d*.61);
      roof(0,y+height*.58,0,w*.70,height*.23,d*.73,roofColor);
    }
    if(detail==='nikkō'||detail==='narita')for(let j=0;j<3;j++)roof(13,y+2+j*6,-9,13-j*2,5,12-j*2,detail==='nikkō'?'gold':'brick');
    if(bath)roof(0,y+height*.80,0,8,3,7,'brick');
  }
  function latticeTower(beppu=false) {
    const levels=beppu?[0,14,29,46,63,76,90]:[0,22,49,76,102,130,150,181,213,250,285,309,333];
    const widths=beppu?[13,10,8,7,5,3,1]:[32,28,23,18,13,9,7,5.8,4.4,3.8,2.7,1.5,.34];
    for(let i=0;i<levels.length-1;i++) {
      const y=levels[i], y2=levels[i+1], r=widths[i], r2=widths[i+1], color=i%4===2?'white':'orange';
      for(const [x,z] of [[-1,-1],[-1,1],[1,1],[1,-1]]) {
        const a=v(x*r,y,z*r),b=v(x*r2,y2,z*r2);
        rod(color,a,b,beppu?.62:Math.max(.32,r*.069));
        if(r2>.5) {
          const next=v(z*r,y,-x*r),nextTop=v(z*r2,y2,-x*r2);
          rod(color,a,next,Math.max(.26,r*.043));
          rod(color,a,nextTop,Math.max(.21,r*.036));rod(color,next,b,Math.max(.21,r*.036));
        }
      }
    }
    if(beppu){cyl('glass',0,57,0,8,6);cyl('orange',0,61,0,8.3,1.4);}
    else{
      box('white',0,6,0,43,12,42);
      box('charcoal',0,151,0,32,9,32);box('white',0,156,0,34,2.8,34);
      box('glass',0,250,0,13,5.6,13);box('white',0,253,0,15,1.6,15);
    }
  }
  function warehouse() {
    const sets=detail==='port'?[[-11,57],[12,77]]:[[0,66]];
    for(const [z,w] of sets) {
      const h=detail==='port'?12:14;
      box('brick',0,h*.5,z,w,h,11);
      box('plaster',0,1.05,z,w,2.1,11.2);
      roof(0,h,z,w+1,6,12);
      windows(w,h,11,0,h*.61,z,w>65?13:10,3,'charcoal');
      for(let i=-3;i<=3;i++)box('plaster',i*w/7,h*.62,z+5.56,.24,h*.90,.1);
    }
  }
  function bridge(style) {
    const cable=style==='cable', arches=style==='woodbridge'?5:6, spacing=cable?31:style==='woodbridge'?17:19;
    box(style==='woodbridge'?'wood':'stone',0,2.8,0,arches*spacing+5,.8,7);
    for(let i=0;i<arches;i++) {
      const cx=(i-(arches-1)*.5)*spacing;
      if(!cable) {
        for(const side of [-1,1])for(let j=0;j<13;j++){
          const a=j*Math.PI/13,b=(j+1)*Math.PI/13;
          rod(style==='woodbridge'?'wood':'stone',v(cx+Math.cos(a)*spacing*.48,Math.sin(a)*(style==='woodbridge'?5:3),side*2.8),
            v(cx+Math.cos(b)*spacing*.48,Math.sin(b)*(style==='woodbridge'?5:3),side*2.8),style==='woodbridge'?.67:1.06);
        }
        box('stone',cx-spacing*.49,1.2,0,2.2,2.4,8);
      }
    }
    if(cable)for(const sign of [-1,1]){
      const x=sign*26;
      for(const side of [-1,1]){
        box('white',x,32,side*4.4,2.8,64,2.5);
        for(let k=0;k<5;k++){
          rod('white',v(x,60-k*5,side*4.4),v(x+(k+2)*8,3.4,side*3.2),.18);
          rod('white',v(x,60-k*5,side*4.4),v(x-(k+2)*8,3.4,side*3.2),.18);
        }
      }
      box('white',x,52,0,2.6,1.5,9);
    }
  }
  switch(kind){
    case 'castle':castle();break;
    case 'temple':temple();break;
    case 'fort':wallGate();break;
    case 'tokyo':latticeTower();break;
    case 'beppu':latticeTower(true);break;
    case 'warehouse':warehouse();break;
    case 'cable':case 'stonebridge':case 'woodbridge':bridge(kind);break;
    case 'clock':case 'bell':{
      const clock=kind==='clock', tone=clock?'white':'wood';
      box(tone,0,4.6,0,clock?22:9,9.2,clock?13:9);roof(0,9,0,clock?24:11,4.3,clock?15:11,clock?'brick':'tile');
      box(tone,0,12.3,clock?3.6:0,6.2,7.5,5.4);roof(0,16,clock?3.6:0,7.4,3.8,6.5,clock?'brick':'tile');
      windows(clock?22:9,9.1,clock?13:9,0,5.0,0,clock?7:3,2,'charcoal');
      if(clock)for(const sign of [-1,1]) {
        const z=3.6+sign*2.73;
        add(cylinder,'white',0,14,z,1.4,.16,1.4,0,new T.Quaternion().setFromAxisAngle(v(1,0,0),Math.PI*.5));
        rod('black',v(0,14,z+sign*.11),v(.78,14.52,z+sign*.11),.12);
        rod('black',v(0,14,z+sign*.11),v(-.08,14.83,z+sign*.11),.12);
      }
      break;
    }
    case 'torii':
      box('stone',0,.3,0,25,.6,19);gate(detail==='ise'?13:15,0,0,detail==='ise'?'wood':'charcoal');
      if(detail==='shrine')for(let i=0;i<8;i++)conifer((i%4-1.5)*12,(i<4?1:-1)*11,7+i%3);break;
    case 'garden':case 'park':{
      const pond=detail==='pond'||detail==='lantern';
      box(pond?0x4a8791:0x809565,0,.16,0,36,.32,25);
      for(let i=0;i<10;i++)conifer(Math.cos(i*.68)*20,Math.sin(i*.68)*14,5+i%4);
      if(detail==='lantern'){
        for(const sign of [-1,1])rod('stone',v(sign*1.4,0,0),v(sign*.67,3,0),.56);
        box('stone',0,3.1,0,2.7,.55,2.7);roof(0,3.4,0,3.25,1.6,3.25,'stone');
      } else if(pond) bridge('woodbridge');
      else {box('wood',0,3,0,18,5,10);roof(0,5,0,20,4,12);for(const x of [-6,0,6])box('plaster',x,3,5.2,4.8,3,.44);}
      break;
    }
    case 'oldtown':{
      if(detail==='canal')box(0x4d8795,0,.13,0,54,.26,8);
      for(let j=0;j<7;j++){
        const x=(j-3)*8, z=detail==='canal'?8:-4;
        box(detail==='canal'?'plaster':'wood',x,3.7,z,7.3,7.4,8);
        roof(x,7.4,z,8.1,3.1,9);
        for(let k=-2;k<=2;k++)box('charcoal',x+k*.85,2.8,z+4.03,.18,3.0,.15);
      }
      break;
    }
    case 'dome':{
      box(0xb29e83,0,3.6,0,21,7.2,15);box(0xb19c82,0,9.6,0,9.2,6.5,9.2);
      for(const sign of [-1,1]){
        box(0x9c8c75,sign*10,5.5,0,4.4,10,12);
        windows(19,8,15,0,4.7,0,6,2,'black');
      }
      const r=4.5,y=13.1;
      for(let k=0;k<12;k++){
        const theta=k*Math.PI/6,n=theta+Math.PI/6;
        rod('verdigris',v(Math.cos(theta)*r,y,Math.sin(theta)*r),v(Math.cos(n)*r,y,Math.sin(n)*r),.16);
        for(let j=0;j<7;j++){
          const a=j*Math.PI/14,b=(j+1)*Math.PI/14;
          rod('verdigris',v(Math.cos(theta)*r*Math.cos(a),y+4.7*Math.sin(a),Math.sin(theta)*r*Math.cos(a)),
            v(Math.cos(theta)*r*Math.cos(b),y+4.7*Math.sin(b),Math.sin(theta)*r*Math.cos(b)),.16);
        }
      }
      rod('verdigris',v(0,y+4.6,0),v(0,y+6,0),.14);
      break;
    }
    case 'fukuoka':
      add(meshCone,'glass',0,115,0,10.4,229,10.4);
      cyl('glass',0,117,0,11.6,9.5);cyl('white',0,124,0,10.9,1.5);
      rod('white',v(0,216,0),v(0,234,0),.55);
      for(let i=0;i<3;i++){
        const a=i*2*Math.PI/3;
        rod('white',v(Math.cos(a)*9.8,1,Math.sin(a)*9.8),v(Math.cos(a)*.85,215,Math.sin(a)*.85),.63);
      }
      break;
    case 'dunes':
      for(let i=0;i<9;i++)add(meshCone,0xc9ae7c,-67+i*18,0,(i%3-1)*19,27+i%3*5,19+i%4*4,37);
      break;
    case 'church':
      box('white',0,7,0,16,14,23);roof(0,14,0,18,8,24,'tile');
      box('plaster',0,14,9,7,26,7);add(meshCone,'tile',0,28,9,4.4,8,4.4);
      box('wood',0,4,12.6,3.5,7,.14);box('glass',0,14.2,12.7,2.1,5.2,.14);
      rod('black',v(0,32,9),v(0,36,9),.20);rod('black',v(-1,34.6,9),v(1,34.6,9),.18);
      break;
    case 'aquarium':
      cyl('plaster',0,8.6,0,20,17.2);cyl('glass',0,12.5,0,20.15,6.4);
      cyl('white',0,18,0,20.7,2.2);box('glass',0,7.2,15,17,12,14);break;
    case 'station':
      box('plaster',0,9,0,detail==='awa'?27:57,18,19);
      box('glass',0,12,8,detail==='awa'?21:51,11,7);box('white',0,19,3,detail==='awa'?31:61,1.2,28);
      for(const x of [-14,-7,0,7,14])box('stone',x,4.6,18,.62,9.2,.65);
      box('glass',0,9.4,17,35,.9,7);break;
  }
  const collision=[];
  const solidKind=!['dunes','cable','woodbridge','stonebridge'].includes(kind);
  for(const {geo,shade,matrices} of batches.values()) {
    const mat=new T.MeshStandardMaterial({color:shade,roughness:.79,transparent:false,opacity:1,
      depthWrite:true,fog:false,side:geo===roofGeo?T.DoubleSide:T.FrontSide});
    const mesh=new T.InstancedMesh(geo,mat,matrices.length);
    geo.computeBoundingBox();
    const neutral=new T.Color(1,1,1);
    for(const [i,matrix] of matrices.entries()){
      mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,neutral);
      if(!solidKind||geo===roofGeo)continue;
      const bounds=geo.boundingBox.clone().applyMatrix4(matrix), lo=bounds.min, hi=bounds.max;
      const dx=hi.x-lo.x,dz=hi.z-lo.z;
      if(lo.y>1.86||hi.y-lo.y<.85||dx<.29||dz<.29)continue;
      const middle=bounds.getCenter(new T.Vector3()), objectCenter=new T.Vector3();
      const orientation=new T.Quaternion(), size=new T.Vector3();
      matrix.decompose(objectCenter,orientation,size);
      let crushX=0,crushZ=0;
      const outline=[[lo.x,lo.z],[hi.x,lo.z],[hi.x,hi.z],[lo.x,hi.z]];
      const compact={rings:[outline.map(p=>[...p])],base:Math.max(0,lo.y),height:hi.y,
        minX:lo.x,maxX:hi.x,minZ:lo.z,maxZ:hi.z};
      compact.deform=(nx,nz,severity)=>{
        const shift=Math.min(.32,severity*.009);
        crushX=Math.min(.40,crushX+Math.abs(nx)*shift);
        crushZ=Math.min(.40,crushZ+Math.abs(nz)*shift);
        // Shrink toward the sound side of the installed landmark part.
        const sag=1-Math.max(crushX,crushZ)*.35;
        transform.position.copy(objectCenter).add(v(-nx*dx*crushX*.28,-(hi.y-lo.y)*(1-sag)*.26,-nz*dz*crushZ*.28));
        transform.quaternion.copy(orientation);
        transform.scale.set(size.x*(1-crushX),size.y*sag,size.z*(1-crushZ));
        transform.updateMatrix();mesh.setMatrixAt(i,transform.matrix);mesh.instanceMatrix.needsUpdate=true;
        const dark=1-Math.max(crushX,crushZ)*.78;
        mesh.setColorAt(i,new T.Color(dark,dark,dark));mesh.instanceColor.needsUpdate=true;
        compact.rings[0]=outline.map(([x,z])=>[
          middle.x+(x-middle.x)*(1-crushX)-nx*dx*crushX*.28,
          middle.z+(z-middle.z)*(1-crushZ)-nz*dz*crushZ*.28
        ]);
      };
      collision.push(compact);
    }
    root.add(mesh);
  }
  const angles={tokyo:.72,castle:1.08,temple:.68,station:1.16,oldtown:1.1,warehouse:.66,cable:.63,dome:.71,torii:.38};
  return {root,height,radius,collision,angle:angles[kind]??.78};
}
