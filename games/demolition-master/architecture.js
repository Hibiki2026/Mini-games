// Demolition Master: manually designed campaign. No random architectural layout.
// Each entry is an explicit authored site. Helpers construct destructible details.
export function createCampaign(THREE, part, scene, addDecor) {
 const PI=Math.PI, GEO=new THREE.BoxGeometry(1,1,1), CYL=new THREE.CylinderGeometry(.5,.5,1,20), CONE=new THREE.CylinderGeometry(0,.5,1,20), SPHERE=new THREE.IcosahedronGeometry(.5,2);
 const gableShape=new THREE.Shape();gableShape.moveTo(-.5,-.5);gableShape.lineTo(.5,-.5);gableShape.lineTo(0,.5);gableShape.closePath();
 const TRI=new THREE.ExtrudeGeometry(gableShape,{depth:1,bevelEnabled:false});TRI.translate(0,0,-.5);
 const textures=new Map();
 function texture(kind){
  if(textures.has(kind))return textures.get(kind);
  const cv=document.createElement('canvas');cv.width=cv.height=128;const ctx=cv.getContext('2d');
  ctx.fillStyle='#f2f0e9';ctx.fillRect(0,0,128,128);
  if(kind==='brick'){
   ctx.fillStyle='#c6c1b6';ctx.fillRect(0,0,128,128);
   for(let y=0;y<8;y++)for(let x=-1;x<5;x++){
    const k=(x*19+y*31+300)%17;ctx.fillStyle='rgb('+(226+k)+','+(220+k)+','+(210+k)+')';ctx.fillRect(x*32+(y%2)*16+1,y*16+1,30,14);
   }
  }else if(kind==='roof'){
   for(let y=0;y<8;y++)for(let x=-1;x<8;x++){
    ctx.fillStyle=(x+y)%3?'#e8e6df':'#d3d0c8';ctx.fillRect(x*20+(y%2)*10,y*16,19,15);ctx.fillStyle='#aca9a1';ctx.fillRect(x*20+(y%2)*10,y*16+14,20,2);
   }
  }else if(kind==='siding'){
   for(let y=0;y<128;y+=12){ctx.fillStyle='#d6d4c9';ctx.fillRect(0,y,128,1);ctx.fillStyle='#fffdf5';ctx.fillRect(0,y+1,128,1)}
  }else if(kind==='metal'){
   for(let x=0;x<128;x+=8){ctx.fillStyle='#c7c8c5';ctx.fillRect(x,0,1,128);ctx.fillStyle='#fcfcf8';ctx.fillRect(x+1,0,2,128)}
  }else if(kind==='glass'){
   const gradient=ctx.createLinearGradient(0,0,128,128);gradient.addColorStop(0,'#d8f5ff');gradient.addColorStop(.45,'#91b8cc');gradient.addColorStop(.50,'#c8e3e8');gradient.addColorStop(1,'#7899af');ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
   ctx.fillStyle='#ffffff25';ctx.beginPath();ctx.moveTo(0,20);ctx.lineTo(128,2);ctx.lineTo(128,28);ctx.lineTo(0,70);ctx.fill();
  }else{
   for(let n=0;n<380;n++){const x=(n*61)%128,y=(n*n*11)%128;ctx.fillStyle=n%2?'#e1dfd7':'#faf8f2';ctx.fillRect(x,y,2,2)}
  }
  const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;textures.set(kind,t);return t;
 }
 let group=0,decorMats=new Map(),plotCount=0;
 function D(x,y,z,w,h,d,color,geometry=GEO){
  if(!decorMats.has(color))decorMats.set(color,new THREE.MeshStandardMaterial({color,roughness:.93}));
  const m=new THREE.Mesh(geometry,decorMats.get(color));m.position.set(x,y,z);m.scale.set(w,h,d);m.receiveShadow=true;m.castShadow=h>.5;addDecor(m);return m;
 }
 function P(type,x,y,z,w,h,d,mat,color,links=[],root=false,geo=null,tex=null){
  const p=part(type,x,y,z,Math.max(.035,w),Math.max(.035,h),Math.max(.035,d),mat,0);
  p.links=links.filter(Boolean);p.anchor=root;p.group=group;
  p.mesh.material.color.setHex(color);p.fragmentColor=color;
  if(geo){p.mesh.geometry=geo;p.shape=geo===TRI?'triangle':geo===CYL?'cylinder':geo===CONE?'cone':'box';p.mass*=p.shape==='triangle'?.5:p.shape==='cylinder'?PI/4:p.shape==='cone'?PI/12:1;}
  if(tex){p.mesh.material.map=texture(tex);p.mesh.material.needsUpdate=true;}
  return p;
 }
 const floor=(x,y,z,w,d,links,color=0xe3ded3,mat='concrete',root=false)=>P('floor',x,y,z,w,.20,d,mat,color,links,root);
 function post(x,z,base,h,w,mat,color,links=[],root=false){return P('pillar',x,base+h/2,z,w,h,w,mat,color,links,root)}
 function beamBetween(a,b,width,mat,color,links){
  const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),delta=B.clone().sub(A),center=A.clone().add(B).multiplyScalar(.5);
  const p=P('beam',center.x,center.y,center.z,delta.length(),width,width,mat,color,links);p.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0),delta.normalize());return p;
 }
 function sign(x,y,z,w,h,links,label,bg='#356d63',color=0xffffff){
  const p=P('wall',x,y,z,w,h,.10,'steel',color,links);
  const cv=document.createElement('canvas');cv.width=384;cv.height=96;const ctx=cv.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,384,96);ctx.fillStyle='#fff7e6';ctx.font='bold 42px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,192,48,360);
  const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;p.mesh.material.map=t;p.mesh.material.needsUpdate=true;p.uniqueTexture=t;return p;
 }
 function panel(x,z,base,w,h,side,mat,color,links,kind='solid',tex=null,trim=0xf6eed9){
  const Z=side%2===0;
  const make=(u,y,ww,hh,m,c,depth=.15,t=null)=>ww>.03&&hh>.03?P('wall',x+(Z?u:0),y,z+(Z?0:u),Z?ww:depth,hh,Z?depth:ww,m,c,links,false,null,t):null;
  if(kind==='solid'){return [make(0,base+h/2,w,h,mat,color,.18,tex)]}
  const door=kind==='door'||kind==='garage',big=kind==='shop'||kind==='glass',hole=w*(kind==='garage'?.82:door?.48:big?.84:kind==='wide'?.73:.56),bottom=door?0:big?.22:h*.31,top=door?h*.84:big?h*.91:h*.82,oh=top-bottom;
  const all=[make(-(w+hole)/4,base+h/2,(w-hole)/2,h,mat,color,.18,tex),make((w+hole)/4,base+h/2,(w-hole)/2,h,mat,color,.18,tex),make(0,base+bottom/2,hole,bottom,mat,color,.18,tex),make(0,base+(top+h)/2,hole,h-top,mat,color,.18,tex)];
  all.push(make(0,base+bottom+oh/2,hole-.045,oh-.035,door?(kind==='garage'?'steel':'wood'):'glass',door?(kind==='garage'?0x9eabb0:0x74513c):0x86bcd5,.085,door?(kind==='garage'?'metal':'siding'):'glass'));
  if(!door){
   all.push(make(0,base+bottom+.025,hole,.055,'wood',trim,.20),make(0,base+top-.025,hole,.055,'wood',trim,.20));
   for(const s of [-1,1])all.push(make(s*(hole/2-.028),base+bottom+oh/2,.055,oh,'wood',trim,.20));
   if(hole>1)all.push(make(0,base+bottom+oh/2,.055,oh,'wood',trim,.18));
  }else if(kind==='door'){
   const knob=make(hole*.33,base+oh*.49,.075,.075,'steel',0xd2b16c,.20);all.push(knob);
  }
  return all.filter(Boolean);
 }
 function roof(x,z,y,w,d,rise,color,links,mat='wood',gableColor=0xe6d8bc){
  const half=w/2+.26,L=Math.hypot(half,rise),a=Math.atan2(rise,half),n=Math.max(2,Math.ceil(d/1.65));
  const out=[];
  for(const s of [-1,1])for(let j=0;j<n;j++){
   const p=P('floor',x+s*half/2,y+rise/2,z+(j+.5-n/2)*(d+.55)/n,L,.16,(d+.55)/n+.015,mat,color,links,false,null,'roof');p.mesh.rotation.z=-s*a;out.push(p);
  }
  for(const s of [-1,1])out.push(P('wall',x,y+rise/2,z+s*d/2,w,rise,.15,mat,gableColor,links,false,TRI,'siding'));
  out.push(P('beam',x,y+rise+.07,z,.15,.14,d+.58,mat,color,links));return out;
 }
 function flatShell(x,z,w,d,levels,h,wallColor,accent,opts={}){
  plotCount++;group++;
  const mat=opts.mat||'concrete',tex=opts.tex||'plaster',base=opts.base||.16;
  D(x,.075,z,w+.28,.15,d+.28,0xbdbfb1);
  let prev=null,firstPosts=null,top=0,posts=[],decks=[];
  for(let f=0;f<levels;f++){
   const y=base+f*h;posts=[];
   const positions=[[-1,-1],[1,-1],[-1,1],[1,1]];
   if(w>=6)positions.push([0,-1],[0,1]);if(d>7)positions.push([-1,0],[1,0]);
   if(opts.core)positions.push([0,0]);
   for(const [sx,sz] of positions){
    const pw=sx===0&&sz===0&&opts.core?Math.min(w,d)*.17:mat==='wood'?.21:mat==='steel'?.25:.35;
    posts.push(post(x+sx*(w/2-.14),z+sz*(d/2-.14),y,h,pw,mat,mat==='wood'?0x8c6746:0x7c8585,prev?[prev]:[],f===0));
   }
   if(f===0)firstPosts=posts.slice();
   for(let side=0;side<4;side++){
    const len=side%2?d:w,n=opts.bays?.[side]||Math.max(1,Math.ceil(len/2.8));
    for(let j=0;j<n;j++){
     const off=(j+.5-n/2)*len/n,px=x+(side===1?w/2:side===3?-w/2:off),pz=z+(side===0?d/2:side===2?-d/2:off);
     const nearest=posts.slice().sort((a,b)=>Math.hypot(a.mesh.position.x-px,a.mesh.position.z-pz)-Math.hypot(b.mesh.position.x-px,b.mesh.position.z-pz)).slice(0,2);
     const type=opts.facade?opts.facade(side,j,n,f):side===0&&f===0&&j===Math.floor(n/2)?'door':'window';
     if(type==='open')continue;
     panel(px,pz,y,len/n-.015,h-.06,side,mat==='steel'?'concrete':mat,wallColor,nearest,type,tex,opts.trim||0xece5d3);
     if(opts.balcony&&side===0&&f>0){
      const b=floor(px,y+.07,pz+.62,len/n-.06,1.25,nearest,0xe2dfd1);P('wall',px,y+.55,pz+1.16,len/n-.13,.8,.10,'glass',0x82aebb,[b],false,null,'glass');
     }
    }
   }
   if(opts.interior&&w>3){
    const supports=prev?[prev]:firstPosts;
    P('wall',x+w*.14,y+h*.47,z-.2,.13,h*.91,d*.60,mat,0xf1e7d7,supports);
    const sofa=P('wall',x-w*.25,y+.45,z-d*.24,1.15,.9,.62,'wood',0x64917b,supports);
    const table=P('floor',x+w*.23,y+.72,z+d*.15,1.0,.12,.65,'wood',0xa77a51,supports);
    for(const dx of [-.34,.34])for(const dz of [-.2,.2])P('pillar',x+w*.23+dx,y+.36,z+d*.15+dz,.085,.67,.085,'wood',0x8a6647,[table]);
   }
   prev=floor(x,y+h,z,w,d,posts,opts.deckColor||0xdfdbce,mat==='wood'?'wood':'concrete');prev.minLinks=2;decks.push(prev);top=y+h+.1;
  }
  if(opts.parapet)for(const s of [-1,1]){
   P('wall',x,top+.25,z+s*d/2,w,.45,.15,mat,accent,[prev]);P('wall',x+s*w/2,top+.25,z,.15,.45,d,mat,accent,[prev]);
  }
  return {x,z,w,d,top,deck:prev,posts,firstPosts,decks,group};
 }
 function home(x,z,w,d,levels,wallColor,roofColor,opts={}){
  const a=flatShell(x,z,w,d,levels,opts.h||2.65,wallColor,roofColor,{mat:'wood',tex:'siding',interior:opts.interior!==false,facade:(s,j,n,f)=>s===0&&f===0&&j===Math.floor(n/2)?'door':s===2&&j===0?'solid':'window',bays:opts.bays});
  roof(x,z,a.top,w,d,opts.rise||1.35,roofColor,[a.deck],'wood',wallColor);
  if(opts.porch!==false){
   D(x,.11,z+d/2+.45,2.0,.22,1.0,0xb9b6a8);
   const porch=P('floor',x,2.36,z+d/2+.55,2.3,.16,1.35,'wood',roofColor,a.firstPosts);
   for(const s of [-1,1])post(x+s*.95,z+d/2+1.02,.18,2.1,.14,'wood',0xeee2cc,[],true);
  }
  if(opts.chimney)P('wall',x+w*.25,a.top+.95,z-d*.25,.48,1.8,.48,'concrete',0xa76b51,[a.deck],false,null,'brick');
  if(opts.veranda){
   const v=floor(x,.29,z+d/2+.70,w*.86,1.30,a.firstPosts,0xb58b60,'wood');P('floor',x,2.48,z+d/2+.70,w*.94,.14,1.55,'wood',roofColor,a.firstPosts,false,null,'roof');
   for(const s of [-1,0,1])post(x+s*w*.40,z+d/2+1.30,.35,2.08,.14,'wood',0x927351,[],true);
  }
  return a;
 }
 function retail(x,z,w,d,levels,wallColor,accent,label,opts={}){
  const a=flatShell(x,z,w,d,levels,opts.h||3.1,wallColor,accent,{mat:'steel',tex:opts.brick?'brick':'plaster',parapet:true,facade:(s,j,n,f)=>s===0?(j===Math.floor(n/2)&&f===0?'door':'shop'):s===2?'solid':'wide'});
  const aw=P('floor',x,2.68,z+d/2+.65,w*.92,.17,1.30,'steel',accent,a.firstPosts);
  for(let k=0;k<Math.floor(w);k+=2)P('floor',x-w*.43+k*.85,2.79,z+d/2+.65,.42,.045,1.28,'steel',0xffecd0,[aw]);
  sign(x,a.top-.38,z+d/2+.14,w*.70,.55,[a.deck],label,opts.sign||'#326e66');
  for(let k=0;k<2;k++)P('wall',x+(k-.5)*1.7,a.top+.48,z-d*.23,1.1,.85,.9,'steel',0x9ea9aa,[a.deck],false,null,'metal');
  return a;
 }
 function industrial(x,z,w,d,h,wallColor,accent,style='gable',label='WORKS'){
  const a=flatShell(x,z,w,d,1,h,wallColor,accent,{mat:'steel',tex:style==='brick'?'brick':'metal',facade:(s,j,n)=>s===0?'garage':s===2?'solid':'wide',bays:[3,2,3,2]});
  if(style==='saw'){for(let k=0;k<3;k++)roof(x+(k-1)*w/3,z,a.top,w/3,d,.95,accent,[a.deck],'steel',wallColor)}
  else if(style==='arch'){
   for(let j=0;j<14;j++){const a0=(j+.5)*PI/14,xx=x+Math.cos(a0)*w/2,yy=a.top+Math.sin(a0)*2.65;
    const p=P('floor',xx,yy,z,PI*w/28+.23,.16,d+.5,'steel',accent,[a.deck],false,null,'metal');p.mesh.rotation.z=Math.atan2(-2.65*Math.cos(a0),w/2*Math.sin(a0));}
  }else roof(x,z,a.top,w,d,1.32,accent,[a.deck],'steel',wallColor);
  sign(x,a.top-.40,z+d/2+.13,w*.40,.45,a.firstPosts,label,'#405c6d');return a;
 }
 function tank(x,z,r,h,color,links=[],root=true){
  const p=P('wall',x,h/2,z,r*2,h,r*2,'steel',color,links,root,CYL,'metal');
  P('floor',x,h+.12,z,r*2.05,.24,r*2.05,'steel',0xc9d1d0,[p],false,CYL);
  for(const s of [-1,1])P('beam',x+s*r*.83,h*.5,z,.10,h,.10,'steel',0x5b6971,[p]);return p;
 }
 function apartment(x,z,w,d,levels,skin,accent,style='balcony'){
  const a=flatShell(x,z,w,d,levels,2.8,skin,accent,{mat:'concrete',core:true,tex:style==='brick'?'brick':'plaster',balcony:style==='balcony',parapet:true,facade:(s,j,n,f)=>s===0&&f===0&&j===0?'door':'wide'});
  for(const s of [-1,1])P('wall',x+s*w*.26,a.top+.65,z-d*.19,1.2,1.15,.9,'steel',accent,[a.deck],false,null,'metal');
  if(style==='hotel'){P('floor',x,a.top+.05,z+d*.2,w*.56,.13,d*.31,'glass',0x39b8d9,[a.deck]);for(const s of [-1,1])P('beam',x+s*w*.29,a.top+.22,z+d*.2,.10,.20,d*.32,'steel',0xe8e4d6,[a.deck]);}
  return a;
 }
 function tower(x,z,w,d,n,glass,accent,shape='step'){
  plotCount++;group++;D(x,.09,z,w+.7,.18,d+.7,0xbec2b9);
  let prev=null,first=null,top=0;
  for(let f=0;f<n;f++){
   if(shape==='step'&&(f===Math.floor(n*.55)||f===Math.floor(n*.82))){w*=.78;d*=.84;}
   if(shape==='blade'&&f>=n-3){w*=.88;d*=.96}
   const y=.18+f*2.85,posts=[];
   for(const [sx,sz] of [[0,0],[-1,-1],[1,-1],[-1,1],[1,1]])posts.push(post(x+sx*w*.44,z+sz*d*.44,y,2.85,sx===0?Math.min(w,d)*.21:.37,'concrete',0xb7c0be,prev?[prev]:[],!prev));
   if(!first)first=posts;
   for(let side=0;side<4;side++){
    const len=side%2?d:w,bays=Math.max(2,Math.ceil(len/2.1));
    for(let j=0;j<bays;j++){
     const u=(j+.5-bays/2)*len/bays,px=x+(side===1?w/2:side===3?-w/2:u),pz=z+(side===0?d/2:side===2?-d/2:u);
     const pane=P('wall',px,y+1.43,pz,side%2?.12:len/bays-.035,2.66,side%2?len/bays-.035:.12,'glass',f%4===2?new THREE.Color(glass).multiplyScalar(.84).getHex():glass,posts,false,null,'glass');
     P('beam',px,y+2.73,pz,side%2?.18:len/bays,.18,side%2?len/bays:.18,'steel',accent,posts);
     if(j===0)P('beam',px,y+1.43,pz,.075,2.67,.075,'steel',accent,[pane]);
    }
   }
   prev=floor(x,y+2.85,z,w,d,posts,accent);prev.minLinks=2;top=y+2.95;
  }
  const crown=P('wall',x,top+.65,z,w*.58,1.3,d*.55,'steel',accent,[prev],false,null,'metal');
  P('pillar',x,top+1.85,z,.16,1.6,.16,'steel',0xe1e8e8,[crown]);
  return {x,z,w,d,top,deck:prev,posts:first};
 }
 function arcade(x,z,w,d,h,color,accent,kind='market'){
  group++;plotCount++;
  const n=5,posts=[],rows=[];
  for(let j=0;j<=n;j++)for(const s of [-1,1])posts.push(post(x+(j/n-.5)*w,z+s*d/2,.1,h,.24,'steel',accent,[],true));
  for(let j=0;j<n;j++){
   const cx=x+(j+.5-n/2)*w/n,links=posts.slice(j*2,j*2+4);
   for(let k=0;k<7;k++){const a=(k+.5)*PI/7,yy=h+.1+Math.sin(a)*1.55;const p=P('floor',cx,yy,z+Math.cos(a)*d/2,w/n+.04,.13,PI*d/14+.14,k%2?'glass':'steel',k%2?0x9cced5:color,links,false,null,k%2?'glass':'metal');p.mesh.rotation.x=Math.atan2(1.55*Math.cos(a),d/2*Math.sin(a));}
   if(kind==='market')for(const s of [-1,1]){
    const table=P('floor',cx,.9,z+s*d*.30,w/n*.72,.16,.8,'wood',0xb48a5f,links);
    P('wall',cx,1.18,z+s*d*.30,w/n*.50,.4,.48,'wood',j%2?0xe6b84e:0x83aa5a,[table]);
   }
  }
  return posts;
 }
 function ring(x,z,r,levels,skin,accent,kind='arena'){
  group++;plotCount++;let prev=[],row=[],m=24,h=2.15;
  for(let f=0;f<levels;f++){
   row=[];
   for(let j=0;j<m;j++){const a=j*2*PI/m;row.push(post(x+Math.cos(a)*r,z+Math.sin(a)*r,f*h,h,.40,'concrete',skin,prev.length?[prev[j]]:[],f===0));}
   for(let j=0;j<m;j++){
    const a=(j+.5)*2*PI/m,t=2*r*Math.sin(PI/m),links=[row[j],row[(j+1)%m]];
    const beam=P('beam',x+Math.cos(a)*r,f*h+h-.08,z+Math.sin(a)*r,t+.06,.38,.42,'concrete',skin,links);beam.mesh.rotation.y=-a-PI/2;
    const p=P(kind==='arena'?'floor':'wall',x+Math.cos(a)*(kind==='arena'?r-.95:r),f*h+(kind==='arena'?1.18:1.14),z+Math.sin(a)*(kind==='arena'?r-.95:r),t-.08,kind==='arena'?.24:1.5,kind==='arena'?1.7:.15,kind==='arena'?'concrete':'glass',kind==='arena'?(j%3?accent:skin):0x8fbfd4,links);p.mesh.rotation.y=-a-PI/2;
   }prev=row;
  }
  if(kind!=='arena')for(let j=0;j<m;j++){
   const a=j*2*PI/m;let link=row[j];
   for(let k=0;k<5;k++){const t=(k+.5)/5,rr=r*Math.cos(t*PI/2),y=levels*h+3.8*Math.sin(t*PI/2);
    const p=P('floor',x+Math.cos(a)*rr,y,z+Math.sin(a)*rr,Math.max(.22,2*PI*rr/m+.13),.16,2.2,'steel',j%4?skin:accent,[link],false,null,'metal');p.mesh.rotation.y=-a-PI/2;p.mesh.rotation.x=(1-t)*.82;link=p;}
  }
  return row;
 }
 function lighthouse(x,z,r,h,color,accent){
  group++;plotCount++;let prev=null,N=Math.ceil(h/2.1);
  for(let f=0;f<N;f++){
   const rr=r*(1-.25*f/N),p=P('wall',x,(f+.5)*h/N,z,rr*2,h/N,rr*2,'concrete',f%2?accent:color,prev?[prev]:[],f===0,CYL);prev=p;
  }
  const deck=P('floor',x,h+.13,z,r*2.15,.26,r*2.15,'concrete',0xddd9c8,[prev],false,CYL);
  const lantern=P('wall',x,h+.95,z,r*1.48,1.45,r*1.48,'glass',0x8bd1de,[deck],false,CYL,'glass');
  P('wall',x,h+2.12,z,r*1.9,1.0,r*1.9,'steel',accent,[lantern],false,CONE);
  return prev;
 }
 function lattice(x,z,r,n,color,accent){
  group++;plotCount++;let prev=[],h=2.85;
  for(let f=0;f<n;f++){
   const r0=r*Math.pow(1-f/(n+1),1.55)+.2,r1=r*Math.pow(1-(f+1)/(n+1),1.55)+.2,row=[];
   for(let j=0;j<4;j++){const a=j*PI/2+PI/4;
    const p=P('pillar',x+Math.cos(a)*(r0+r1)/2,(f+.5)*h,z+Math.sin(a)*(r0+r1)/2,.29,Math.hypot(h,r0-r1),.29,'steel',color,prev,f===0);
    p.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(Math.cos(a)*(r1-r0),h,Math.sin(a)*(r1-r0)).normalize());row.push(p);
   }
   for(let j=0;j<4;j++){
    const a=row[j].mesh.position,b=row[(j+1)%4].mesh.position;
    beamBetween([a.x,(f+1)*h,a.z],[b.x,(f+1)*h,b.z],.24,'steel',color,[row[j],row[(j+1)%4]]);
    beamBetween([a.x,f*h,a.z],[b.x,(f+1)*h,b.z],.13,'steel',accent,[row[j],row[(j+1)%4]]);
   }
   if(f%3===1)floor(x,(f+1)*h,z,r0*1.45,r0*1.45,row,accent,'steel');prev=row;
  }
 }
 function pyramid(x,z,w,n,color,accent){
  group++;plotCount++;let prev=[];
  for(let f=0;f<n;f++){
   const span=w*(1-f/n),m=Math.max(1,Math.ceil(span/2.0)),row=[];
   for(let a=0;a<m;a++)for(let b=0;b<m;b++){
    const xx=x+(a+.5-m/2)*span/m,zz=z+(b+.5-m/2)*span/m;
    const links=prev.filter(p=>Math.abs(p.mesh.position.x-xx)<(p.w+span/m)/2+.1&&Math.abs(p.mesh.position.z-zz)<(p.d+span/m)/2+.1);
    row.push(P('wall',xx,(f+.5)*1.1,zz,span/m-.018,1.1,span/m-.018,'concrete',f%2?color:accent,links.length?links:prev,f===0));
   }prev=row;
  }
 }
 function bridge(x,z,w,d,accent,style='arch'){
  group++;plotCount++;const p=[];
  for(const sx of [-1,1])for(const sz of [-1,1])p.push(post(x+sx*w*.36,z+sz*d*.37,0,3.3,.65,'concrete',0xc9c8bd,[],true));
  const deck=[];
  for(let j=0;j<7;j++)deck.push(floor(x+(j+.5-3.5)*w/7,3.4,z,w/7+.02,d,p,0x858e92));
  for(const s of [-1,1]){
   if(style==='suspension'){
    const towers=[];
    for(const u of [-.31,.31])towers.push(post(x+u*w,z+s*d*.42,3.4,8,.43,'steel',accent,p));
    for(let j=0;j<12;j++){
     const xx=x+(j+.5-6)*w/12,yy=5+6.5*Math.pow(Math.abs((xx-x)/(w*.32)),1.7);
     const nextX=xx+w/12,nextY=5+6.5*Math.pow(Math.abs((nextX-x)/(w*.32)),1.7);
     if(Math.abs(xx-x)<w*.43){const cable=beamBetween([xx,yy,z+s*d*.42],[nextX,nextY,z+s*d*.42],.12,'steel',accent,towers);beamBetween([xx,3.5,z+s*d*.42],[xx,yy,z+s*d*.42],.075,'steel',0xd6dbd7,[cable,...deck]);}
    }
   }else for(let j=0;j<14;j++){
    const a=(j+.5)*PI/14,xx=x-Math.cos(a)*w/2,yy=3.6+Math.sin(a)*4.8;
    const arch=P('beam',xx,yy,z+s*d*.41,w/12,.32,.35,'steel',accent,deck);arch.mesh.rotation.z=Math.atan2(4.8*Math.cos(a),w/2*Math.sin(a));
    beamBetween([xx,3.5,z+s*d*.41],[xx,yy,z+s*d*.41],.12,'steel',accent,[arch,...deck]);
   }
  }
 }
 function sails(x,z,w,d,color,accent){
  group++;plotCount++;const bases=[];
  for(let k=-2;k<=2;k++){const xx=x+k*w/5;const root=post(xx,z,0,2.1,.45,'concrete',0xd1c7b4,[],true);bases.push(root);
   for(let j=0;j<7;j++){const a=(j+.5)/7,yy=2.1+Math.sin(a*PI)*3.4+Math.abs(k)*.35;
    const p=P('floor',xx+k*.12,yy,z+(j-3)*d*.115,w/5+.16,.18,d*.15,'steel',j%2?color:0xf4f2e8,[root]);p.mesh.rotation.x=(j-3)*.28;p.mesh.rotation.z=k*.09;}
  }
  for(let j=0;j<4;j++)floor(x+(j-1.5)*w/4,1.0,z+d*.37,w/4+.04,d*.32,bases,accent);
 }
 function greenhouse(x,z,w,d,h){
  group++;plotCount++;const rows=[],N=6;
  D(x,.06,z,w+.6,.12,d+.6,0xb6c4a1);
  for(let k=0;k<=N;k++){
   const xx=x+(k/N-.5)*w,posts=[];
   for(const s of [-1,1])posts.push(post(xx,z+s*d/2,0,h,.13,'steel',0x5b8b72,[],true));
   const ridge=post(xx,z,h,1.1,.12,'steel',0x648c78,posts);rows.push({posts,ridge});
   for(const s of [-1,1])beamBetween([xx,h,z+s*d/2],[xx,h+1.1,z],.10,'steel',0x5b8b72,posts);
  }
  for(let j=0;j<N;j++){
   const xx=x+(j+.5-N/2)*w/N,links=[...rows[j].posts,...rows[j+1].posts,rows[j].ridge,rows[j+1].ridge];
   for(const s of [-1,1]){
    P('wall',xx,h*.50,z+s*d/2,w/N-.04,h-.14,.075,'glass',0xa4d3c2,links,false,null,'glass');
    const roof=P('floor',xx,h+.55,z+s*d/4,w/N+.04,.08,Math.hypot(d/2,1.1),'glass',0xb4dbe0,links,false,null,'glass');roof.mesh.rotation.x=s*Math.atan2(1.1,d/2);
   }
   const bed=P('wall',xx,.36,z-d*.22,w/N*.80,.60,.9,'wood',0x9d7451,links);
   for(const dx of [-.4,.4])P('wall',xx+dx,.83,z-d*.22,.70,.48,.64,'wood',j%2?0x6b9b50:0x86ad60,[bed],false,SPHERE);
  }
  for(const s of [-1,1]){
   const xx=x+s*w/2,links=rows[s<0?0:N].posts;
   P('wall',xx,h*.5,z,.075,h,d,'glass',0xa4d3c2,links,false,null,'glass');
   const tri=P('wall',xx,h+.55,z,d,1.10,.075,'glass',0xaed5d4,links,false,TRI,'glass');tri.mesh.rotation.y=PI/2;
  }
 }
 function clockFace(x,y,z,r,links){
  const p=P('wall',x,y,z,r*2,.12,r*2,'steel',0xf0e5c8,links,false,CYL);p.mesh.rotation.x=PI/2;
  for(let j=0;j<12;j++){const a=j*PI/6;const t=P('wall',x+Math.sin(a)*r*.78,y+Math.cos(a)*r*.78,z+.085,.065,.18,.07,'steel',0x4e504a,[p]);t.mesh.rotation.z=-a;}
  for(const [a,l,w] of [[.75,r*.56,.08],[2.4,r*.77,.05]])beamBetween([x,y,z+.14],[x+Math.sin(a)*l,y+Math.cos(a)*l,z+.14],w,'steel',0x494b47,[p]);
 }
 function observatory(x,z,r){
  group++;plotCount++;const posts=[],base=[];
  for(let j=0;j<16;j++){const a=j*2*PI/16;posts.push(post(x+Math.cos(a)*r,z+Math.sin(a)*r,0,3.8,.26,'concrete',0xe9e5d9,[],true));}
  for(let j=0;j<16;j++){const a=(j+.5)*2*PI/16,t=2*r*Math.sin(PI/16);
   const wall=P('wall',x+Math.cos(a)*r,1.9,z+Math.sin(a)*r,t+.025,3.7,.20,'concrete',j%4===1?0xa7bac1:0xf0ebe0,[posts[j],posts[(j+1)%16]]);wall.mesh.rotation.y=-a-PI/2;
  }
  const collar=P('floor',x,3.82,z,r*2.06,.30,r*2.06,'concrete',0xd8e0de,posts,false,CYL);
  for(let j=0;j<20;j++){const a=j*2*PI/20;let link=collar;
   for(let k=0;k<5;k++){const t=(k+.5)/5*PI/2,rr=r*Math.cos(t),y=4+Math.sin(t)*r*.80;
    const p=P('floor',x+Math.cos(a)*rr,y,z+Math.sin(a)*rr,Math.max(.18,2*PI*rr/20+.12),.13,r*.33,'steel',j===0||j===1?0x4b6c82:0xe8e7dc,[link]);p.mesh.rotation.y=-a-PI/2;p.mesh.rotation.x=(1-k/5)*.85;link=p;
   }
  }
 }
 function windmill(x,z){
  group++;plotCount++;let prev=null;
  for(let f=0;f<5;f++){const r=1.8-f*.18;prev=P('wall',x,(f+.5)*1.3,z,r*2,1.3,r*2,'concrete',f%2?0xd8c8ac:0xe6dac2,prev?[prev]:[],f===0,CYL,'brick');}
  const cap=P('wall',x,7.3,z,2.4,1.7,2.4,'wood',0x6a5748,[prev],false,CONE,'roof');
  const axle=P('beam',x,6,z+1.22,.36,.36,1.1,'steel',0x786654,[prev]);
  for(let k=0;k<4;k++){const a=k*PI/2+.30,xx=x+Math.cos(a)*1.95,yy=6+Math.sin(a)*1.95;
   beamBetween([x,6,z+1.85],[x+Math.cos(a)*3.6,6+Math.sin(a)*3.6,z+1.85],.20,'wood',0x76553c,[axle]);
   const blade=P('wall',xx,yy,z+1.89,3.1,.68,.10,'wood',0xe6d0a2,[axle],false,null,'siding');blade.mesh.rotation.z=a;
  }
 }
 function pagoda(x,z){
  group++;plotCount++;let prev=null;const widths=[8.0,6.3,4.9,3.6,2.4];let y=0;
  for(let f=0;f<widths.length;f++){
   const w=widths[f],h=2.25,posts=[];
   for(const sx of [-1,1])for(const sz of [-1,1])posts.push(post(x+sx*w*.38,z+sz*w*.38,y,h,.25,'wood',0x9e3b2d,prev?[prev]:[],f===0));
   for(let j=0;j<4;j++){
    const a=j*PI/2;const p=P('wall',x+Math.sin(a)*w*.39,y+1.15,z+Math.cos(a)*w*.39,w*.76,1.85,.14,'wood',0xf0ddbc,posts,false,null,'siding');p.mesh.rotation.y=a;
   }
   const deck=floor(x,y+h,z,w*.82,w*.82,posts,0xa46848,'wood');deck.minLinks=2;
   for(let j=0;j<4;j++){
    const a=j*PI/2,p=P('floor',x+Math.sin(a)*w*.33,y+h+.46,z+Math.cos(a)*w*.33,w*1.04,.15,w*.62,'wood',0x355d63,[deck],false,null,'roof');p.mesh.rotation.y=a;p.rotateRoof=true;p.mesh.rotateX(-.28);
   }
   prev=deck;y+=h+.80;
  }
  P('pillar',x,y+.95,z,.13,1.9,.13,'steel',0xb79a52,[prev]);
 }
 function castle(x,z){
  group++;plotCount++;const roots=[];
  for(const sx of [-1,1])for(const sz of [-1,1]){
   let prev=null;
   for(let f=0;f<4;f++)prev=P('wall',x+sx*5, (f+.5)*1.5,z+sz*4,3.2,1.5,3.2,'concrete',0xcabda5,prev?[prev]:[],f===0,CYL,'brick');
   const deck=P('floor',x+sx*5,6.05,z+sz*4,3.6,.22,3.6,'concrete',0xd6cbb8,[prev],false,CYL);
   for(let j=0;j<8;j++){const a=j*PI/4;P('wall',x+sx*5+Math.cos(a)*1.45,6.48,z+sz*4+Math.sin(a)*1.45,.45,.7,.45,'concrete',0xe1d3bc,[deck]);}
   roots.push(prev);
  }
  for(const s of [-1,1]){
   const p=P('wall',x,2.45,z+s*4,8.0,4.9,.50,'concrete',0xd3c6ad,roots,false,null,'brick');
   for(let j=-3;j<=3;j++)P('wall',x+j*1.05,5.2,z+s*4,.52,.68,.52,'concrete',0xe0d3bd,[p]);
   const q=P('wall',x+s*5,2.45,z,.5,4.9,6.0,'concrete',0xd3c6ad,roots,false,null,'brick');
   for(let j=-2;j<=2;j++)P('wall',x+s*5,5.2,z+j*1.08,.52,.68,.52,'concrete',0xe0d3bd,[q]);
  }
  const keep=flatShell(x,z,5,4,3,2.1,0xe4d6ba,0x63574e,{tex:'brick',facade:()=> 'wide',parapet:true});
  roof(x,z,keep.top,5,4,1.4,0x735a4f,[keep.deck],'wood',0xe4d6ba);
 }
 function glassPavilion(x,z,w,h){
  group++;plotCount++;const bases=[];
  for(const sx of [-1,1])for(const sz of [-1,1])bases.push(post(x+sx*w/2,z+sz*w/2,0,.65,.32,'concrete',0xc9d4d1,[],true));
  for(let side=0;side<4;side++){
   const a=side*PI/2;
   for(let f=0;f<6;f++){
    const span=w*(1-(f+.5)/6),s=span/2,yy=.65+(f+.5)*h/6;
    const pane=P('wall',x+Math.sin(a)*s,yy,z+Math.cos(a)*s,span+.06,Math.hypot(h/6,w/12)+.03,.10,'glass',f%2?0x99c8d6:0xc1e2e7,bases,false,null,'glass');pane.mesh.rotation.y=a;pane.mesh.rotateX(-Math.atan2(w/2,h));
    beamBetween([x+Math.sin(a)*s+Math.cos(a)*span/2,yy,z+Math.cos(a)*s-Math.sin(a)*span/2],[x+Math.sin(a)*s-Math.cos(a)*span/2,yy,z+Math.cos(a)*s+Math.sin(a)*span/2],.10,'steel',0x7399a9,[pane]);
   }
  }
 }
 function butterflyVilla(x,z){
  const a=flatShell(x,z,10,6.5,1,3.1,0xf3e6cc,0x7198a5,{mat:'wood',tex:'siding',facade:(s,j,n)=>s===0?'shop':s===2?'solid':'wide',interior:true});
  for(const s of [-1,1]){const p=P('floor',x+s*2.6,a.top+.73,z,5.65,.21,7.15,'steel',0x456f83,[a.deck],false,null,'metal');p.mesh.rotation.z=s*.24;}
  P('wall',x,a.top+.80,z-3.25,10,1.55,.15,'glass',0xa2c6cc,[a.deck],false,null,'glass');
  for(const s of [-1,1])post(x+s*4.5,z+3.7,0,3.0,.13,'steel',0x4b6c77,[],true);
 }
 function crescent(x,z){
  group++;plotCount++;const R=10,N=11;let prev=[];
  for(let f=0;f<4;f++){
   const row=[];
   for(let j=0;j<=N;j++){
    const a=-1.08+2.16*j/N;
    for(const rr of [R-2.1,R+2.1])row.push(post(x+Math.sin(a)*rr,z+Math.cos(a)*rr-R,f*2.75,2.75,.32,'concrete',0xd5d5c7,prev.length?[prev[row.length]]:[],f===0));
   }
   for(let j=0;j<N;j++){
    const a=-1.08+2.16*(j+.5)/N,links=row.slice(j*2,j*2+4),xx=x+Math.sin(a)*R,zz=z+Math.cos(a)*R-R;
    const deck=floor(xx,(f+1)*2.75,zz,2.15,4.4,links,0xd6d1c1);deck.mesh.rotation.y=a;
    const pane=P('wall',x+Math.sin(a)*(R+2.1),f*2.75+1.43,z+Math.cos(a)*(R+2.1)-R,2.4,2.58,.13,'glass',0x9fc8d0,links,false,null,'glass');pane.mesh.rotation.y=a;
    const inner=P('wall',x+Math.sin(a)*(R-2.1),f*2.75+1.4,z+Math.cos(a)*(R-2.1)-R,1.65,2.48,.17,'concrete',0xe3cfac,links);inner.mesh.rotation.y=a;
    if(f>0){const rail=P('wall',x+Math.sin(a)*(R+2.7),f*2.75+.57,z+Math.cos(a)*(R+2.7)-R,2.45,.8,.10,'glass',0x79a6b5,links);rail.mesh.rotation.y=a;}
   }prev=row;
  }
 }
 function tree(x,z,s=1,t=0){D(x,.85*s,z,.20*s,1.7*s,.20*s,0x806044,CYL);D(x,2*s,z,1.55*s,1.85*s,1.55*s,[0x4f8d4c,0x79a95b,0x91b95e,0xb6754c][t%4],SPHERE);D(x-.34*s,1.78*s,z+.17*s,.95*s,1.0*s,.95*s,0x6fa65c,SPHERE)}
 function car(x,z,color=0x4b85ad){D(x,.29,z,1.04,.44,2.0,color);D(x,.63,z-.1,.86,.36,1.04,0x436271);for(const dx of [-.53,.53])for(const dz of [-.66,.66]){const q=D(x+dx,.20,z+dz,.43,.14,.43,0x292f35,CYL);q.rotation.z=PI/2}D(x,.34,z+1,.70,.11,.06,0xf5e8bc);D(x,.32,z-1,.65,.12,.06,0xd14f3d)}
 function roadZ(z,w,x=0){D(x,.012,z,w,.05,3.6,0x555d64);for(const s of [-1,1])D(x,.071,z+s*2.12,w,.14,.70,0xc7c6b8);for(let k=-w/2+2;k<w/2;k+=3.8)D(x+k,.043,z,1.55,.018,.07,0xf4e8ba)}
 function roadX(x,d,z=0){D(x,.014,z,3.6,.05,d,0x555d64);for(const s of [-1,1])D(x+s*2.12,.074,z,.70,.14,d,0xc7c6b8);for(let k=-d/2+2;k<d/2;k+=3.8)D(x,.045,z+k,.07,.018,1.55,0xf4e8ba)}
 function lawn(x,z,w,d,color=0x9dbb77){D(x,.006,z,w,.03,d,color)}
 function path(x,z,w,d){D(x,.038,z,w,.065,d,0xd3c9ad)}
 function parking(x,z,w,d){D(x,.027,z,w,.06,d,0x767f82);for(let k=-w/2+.4;k<w/2;k+=1.7)D(x+k,.067,z,.055,.02,d*.83,0xf2ebd8)}
 function water(x,z,w,d){D(x,.017,z,w,.05,d,0x519bb3);for(let k=-w/2+1;k<w/2;k+=2.6)D(x+k,.048,z+d*.17,.9,.012,.04,0x9ad2d9)}
 function fence(x,z,w){for(let k=0;k<=Math.ceil(w);k++){const xx=x-w/2+k*w/Math.ceil(w);D(xx,.46,z,.07,.92,.07,0x926f4e)}for(const y of [.30,.65])D(x,y,z,w,.095,.08,0xbc9a71)}
 function lamp(x,z){D(x,1.12,z,.09,2.24,.09,0x596c70,CYL);D(x,2.26,z,.34,.15,.31,0xf5e8bc)}
 function garden(x,z,w,d){lawn(x,z,w,d);for(let k=0;k<4;k++){const xx=x+(k-1.5)*w/5;D(xx,.16,z,.8,.25,.75,0x608f4f,SPHERE);D(xx,.30,z,.25,.12,.25,k%2?0xe5a044:0xc95e69,SPHERE)}}
 function court(x,z,w,d){D(x,.035,z,w,.06,d,0x91a68e);D(x,.073,z,.06,.02,d,0xf1ead7);for(const s of [-1,1]){D(x+s*w/2,.073,z,.055,.02,d,0xf1ead7);D(x,.073,z+s*d/2,w,.02,.055,0xf1ead7)}}
 const entry=(name,description,build)=>({name,description,build});
 const stages=[
 entry('赤い屋根の庭の物置','白い木壁、瓦屋根、小さな窓、庭の小道。',()=>{lawn(0,0,17,15);home(0,0,3.9,3.0,1,0xf2dfb8,0xb54b36,{h:2.15,rise:.85,porch:false,interior:false,bays:[2,1,1,1]});path(0,3.7,1.1,4.5);garden(-4,2.5,4,2);tree(5,-3,.9);fence(0,-5.4,13);roadZ(7,20)}),
 entry('庭付きの和風平屋','深い青の切妻屋根と縁側、庭石と植栽。',()=>{lawn(0,0,23,20);home(0,0,7.8,5.4,1,0xf5e7cf,0x3d6274,{rise:1.15,veranda:true,porch:false});path(1,6,1.3,5);garden(-5,4,5,3);tree(6,-5,1.3);tree(-7,-4,.9,2);fence(0,-8,19);roadZ(10,26)}),
 entry('赤レンガの小さな工房','レンガの外壁と大きな搬入口。',()=>{industrial(0,0,7.0,5.4,3.1,0xa95943,0x75828a,'brick','ATELIER');parking(0,5.2,8,2.6);car(3.1,5.2,0x527d9d);roadZ(8.3,25);tree(-6,-4,.9,3)}),
 entry('海辺のカフェ','緑の庇、ガラス窓、海沿いのテラス。',()=>{retail(0,0,8.8,5.8,1,0xf4dbac,0x398b76,'SEA  CAFE');path(0,4.8,10,3.4);for(const x of [-3,0,3]){D(x,.56,4.7,.95,.10,.95,0xb38455,CYL);D(x,.30,4.7,.13,.60,.13,0x766958);D(x,1.65,4.7,1.9,.20,1.9,0xe3b86b,CONE)}water(0,10,30,8);tree(-7,0,1.0);roadZ(-7,26)}),
 entry('二階建ての青い洋館','玄関ポーチ、煙突と花壇、屋根の高さが違う離れ。',()=>{home(-1,0,7.0,6.1,2,0xe7d6b8,0x356d91,{chimney:true,rise:1.6});home(4.8,-1,3.7,3.7,1,0xe7d6b8,0x356d91,{porch:false,rise:.8,interior:false});garden(5.5,3.3,4,3);path(0,6.5,1.4,6);tree(-5,-4,1.5,2);fence(0,-6,17);roadZ(10,24)}),
 entry('市場のアーケード','曲面の色付き屋根と屋台の並ぶ通路。',()=>{arcade(0,0,12,5.8,3.1,0xe0b665,0x527b83,'market');path(0,0,14,7.0);roadZ(6,26);tree(-8,2,.9);lamp(8,4);car(7,-3,0xc66b48)}),
 entry('街の車庫','赤い看板、銀色のシャッター、工具倉庫。',()=>{industrial(0,0,10,6.8,3.8,0xe4dfd0,0xbe4f43,'gable','GARAGE');parking(0,6.1,13,3);car(-4,6.1,0xe5c76b);car(2,6.1,0x568aac);roadZ(10,28);lamp(7,7)}),
 entry('丘の小さな礼拝堂','急勾配屋根と鐘楼を備えた建築。',()=>{const a=flatShell(0,-.6,5.8,9,1,3.8,0xe5cba3,0x795942,{mat:'concrete',tex:'brick',facade:(s,j,n)=>s===0&&j===1?'door':s%2?'window':'solid',bays:[3,4,2,4]});roof(0,-.6,a.top,5.8,9,2.25,0x8b5550,[a.deck],'wood',0xd9bc93);const t=flatShell(0,5,2.2,2.2,2,2.6,0xe5cba3,0x795942,{facade:()=> 'wide',bays:[1,1,1,1]});P('wall',0,t.top+1,5,2.6,2.2,2.6,'steel',0x6e7b76,[t.deck],false,CONE);path(0,8,2,5);tree(-5,2,1.5,2);tree(5,-4,1.4,3)}),
 entry('赤レンガの水車小屋','水辺に張り出した屋根と大きな水車。',()=>{const a=flatShell(-1,0,6.0,5.5,2,2.55,0xb56a51,0x6c5145,{mat:'concrete',tex:'brick'});roof(-1,0,a.top,6,5.5,1.5,0x79564c,[a.deck],'wood',0xc08a67);const axle=P('beam',2.5,1.85,0,1.8,.28,.28,'wood',0x775539,a.firstPosts);for(let j=0;j<12;j++){const q=j*PI/6;beamBetween([3.35,1.85,0],[3.35,1.85+1.65*Math.sin(q),1.65*Math.cos(q)],.14,'wood',0x9e7149,[axle]);P('wall',3.35,1.85+1.58*Math.sin(q),1.58*Math.cos(q),.68,.22,.43,'wood',0xa27950,[axle]);}water(5,0,4.8,19);tree(-6,-3,1.1);path(-1,5,2.5,5)}),
 entry('ガラス温室','透明な曲面屋根と園芸用ベンチ。',()=>{greenhouse(0,0,12,7,2.55);for(const x of [-5,-2,2,5])garden(x,4.5,2.5,1.4);lawn(0,0,22,17);tree(-9,-4,1.0);path(0,7,2,5);roadZ(10,28)}),
 entry('のこぎり屋根の織物工場','三連の三角屋根と重い鉄骨。',()=>{industrial(0,0,14,8.5,4.1,0xd3c7ab,0x5893ad,'saw','TEXTILE');parking(0,7.2,15,3);car(-5,7.2);roadZ(11,32);for(const x of [-9,9])lamp(x,6)}),
 entry('路面電車の小駅','長いホームとガラス屋根、線路のある風景。',()=>{const a=flatShell(-5,0,5,4,1,2.85,0xf4e1b6,0x527c8c,{mat:'wood',tex:'siding'});roof(-5,0,a.top,5,4,1,0x4d7f9b,[a.deck]);arcade(3,0,11,3.5,2.8,0xc7d8de,0x54808a,'station');path(1,0,20,4);for(const z of [-3.5,-4.4])D(0,.08,z,25,.11,.075,0x555e64);for(let x=-12;x<12;x+=.65)D(x,.045,-3.95,.13,.08,1.3,0x93836c);roadZ(6,27);lamp(9,2)}),
 entry('中庭のある学校','L字の校舎、渡り廊下、運動場。',()=>{const a=flatShell(-3,-3,13,4.5,2,3.0,0xf3e2b3,0x8c9d79,{parapet:true,facade:(s,j,n,f)=>s===0&&f===0&&j===1?'door':'wide'});const b=flatShell(6,1,4.6,11,2,3,0xece0b9,0x729b86,{parapet:true,facade:()=> 'wide'});P('floor',2,3.1,-1,5,.23,1.4,'concrete',0xc9cdbf,[a.deck,b.deck]);court(-3,5,11,6);garden(3,5,3,2);roadZ(10,32);tree(-10,-7,1.4)}),
 entry('斜路付き立体駐車場','開放的な柱と階層をつなぐ斜路。',()=>{const a=flatShell(0,0,11,8,3,2.65,0xc9ccc7,0x6d8695,{core:true,facade:()=> 'open'});for(let f=0;f<3;f++){const ramp=P('floor',0,1.55+f*2.65,0,3.1,.22,7.5,'concrete',0xaeb5b4,[a.decks[f]]);ramp.mesh.rotation.x=(f%2?-.32:.32);for(const s of [-1,1])P('wall',0,.55+f*2.65,s*4,11,.8,.18,'concrete',0xd8dcd4,[a.decks[f]]);}parking(0,7.1,13,3);car(-4,7,0x718caa);roadZ(11,30)}),
 entry('白壁の現代美術館','段違いの白い棟と大きなガラスの入口。',()=>{const a=flatShell(-3,0,8,8,2,3.7,0xe9e4da,0x598d9d,{parapet:true,facade:(s,j,n,f)=>s===0?'shop':s===1?'wide':'solid'});const b=flatShell(5,0,7,10,1,4.2,0xf6efdf,0x397c92,{parapet:true,facade:(s)=>s===0?'glass':'solid'});P('floor',1,4.2,5.3,8,.24,2.1,'steel',0x537a85,[a.deck,b.deck]);path(0,7.4,17,3);garden(-7,6,3,1.5);D(8,.85,7,1.2,1.7,1.2,0xd19b57,SPHERE);roadZ(11,32)}),
 entry('海を見下ろす灯台','赤白の円筒塔とガラスの灯室。',()=>{lighthouse(0,0,2.1,12,0xf3eee4,0xbc5344);home(-5,-2,4.5,3.8,1,0xf3e4c5,0x7d5143,{porch:false});water(7,0,12,27);path(-3,4,4,2);tree(-7,-5,.9);roadZ(8,25)}),
 entry('郊外の大型スーパー','大きな入口看板と駐車場のある店舗。',()=>{retail(0,-1,14,8.8,1,0xe9e1bf,0x317d77,'FRESH  MARKET',{h:4.0});parking(0,7.2,18,5);for(const [x,c] of [[-7,0xb85845],[-3,0x5784a4],[2,0xe0b963],[6,0x6b8792]])car(x,7.2,c);roadZ(12,38);tree(-10,-4);lamp(10,7)}),
 entry('アーチ型の航空展示館','丸い大屋根と広い開口。',()=>{industrial(0,0,15,10,4.5,0xd2e3e8,0x5b859d,'arch','AERO  HALL');parking(0,8.1,18,4);roadZ(13,37);D(10,.12,-2,4,.22,9,0x9eaaa8);lamp(-10,6)}),
 entry('バルコニーの集合住宅','奥行きのあるベランダと屋上設備。',()=>{apartment(0,0,10.5,6.2,4,0xe3c2a7,0x9e6655);garden(0,5.2,11,2);path(0,8.2,1.6,5);tree(-8,-3,1.2);tree(8,-3,1.2,2);roadZ(11,29)}),
 entry('赤レンガの時計塔広場','石造の塔と時計盤、広場を囲む低層棟。',()=>{const a=flatShell(0,-1,4,4,4,2.4,0xa96149,0xe0c49b,{tex:'brick',facade:(s,j,n,f)=>f===3?'wide':'solid',bays:[1,1,1,1]});clockFace(0,a.top-1.0,1.12,.74,[a.deck]);roof(0,-1,a.top,4,4,1.8,0x566e79,[a.deck]);retail(-6,0,6,5,1,0xd8bda0,0x845b48,'BOOKS',{brick:true});path(0,5,17,6);for(const x of [-8,6])lamp(x,5);roadZ(10,32)}),
 entry('色付きタンクの工業プラント','複数の円筒設備、配管橋と製造棟。',()=>{const a=industrial(-4,-1,10,8,4.1,0xd3d0ba,0x54899d,'saw','PROCESS');const a1=tank(5,-3,1.7,6.3,0xd7b44f);const a2=tank(5,2,1.5,4.7,0x4e93ac);beamBetween([5,5.2,-3],[5,5.2,2],.30,'steel',0xb6c5c6,[a1,a2]);beamBetween([0,4.2,-1],[5,4.2,-1],.45,'steel',0x8a999a,[a.deck,a1]);parking(0,8,17,3);roadZ(12,32)}),
 entry('屋上プールのホテル','温かい外壁、屋上の水色とテラス。',()=>{apartment(0,0,10,8,6,0xe6cda7,0x4489a8,'hotel');garden(-7,3,3,4);path(0,7,14,4);car(5,7,0x486b85);roadZ(11,31);tree(-8,-5,1.4,3)}),
 entry('円形競技場','観客席が中心を囲む石造の円形建築。',()=>{ring(0,0,8.5,3,0xd9bf95,0xb28b65,'arena');court(0,0,9,7);path(0,11,20,2);tree(-11,-6,1.2);tree(11,6,1.2);roadZ(14,36)}),
 entry('雪色のドームホール','白い曲面屋根と青いガラス外周。',()=>{ring(0,0,8.4,3,0xe5edf0,0x4b9ac0,'dome');path(0,11,20,4);garden(-11,7,3,3);garden(11,7,3,3);roadZ(15,38);lamp(-10,10);lamp(10,10)}),
 entry('赤いアーチ橋','水面の上の赤い鉄骨アーチ。',()=>{water(0,0,13,35);bridge(0,0,20,6,0xb75043,'arch');path(-15,0,10,7);path(15,0,10,7);tree(-13,6,1.2);tree(13,-6,1.2)}),
 entry('砂色の段状ピラミッド','積み上げた石材の段が頂上に向かう。',()=>{lawn(0,0,29,29,0xd9c08d);pyramid(0,0,15,7,0xe6ca8f,0xc5a16d);path(0,10,4,5);D(-11,.15,-7,3,.3,3,0xbfa778);D(11,.15,-7,3,.3,3,0xbfa778)}),
 entry('帆屋根の音楽劇場','複数の白い帆状シェルと水辺の広場。',()=>{sails(0,0,15,12,0xf4ead7,0x8fb6c1);path(0,8,21,6);water(0,-11,32,8);roadZ(14,36);for(const x of [-10,10])lamp(x,8)}),
 entry('青いガラスの段状タワー','高さごとに外形が変わる超高層の塔。',()=>{tower(0,0,9,8,11,0x80b7d3,0x466d81,'step');path(0,6.5,15,4);garden(-7,5,4,3);tree(-8,-4,1.4);roadZ(11,34);car(4,7,0x556e84)}),
 entry('鉄骨の展望塔','先端が細くなる格子状の架構。',()=>{lattice(0,0,5.0,10,0x92775a,0x6d5b4d);path(0,7.2,17,4);garden(-8,5,3,3);roadZ(11,32);tree(8,-5,1.2)}),
 entry('研究施設の観測ドーム','円筒の観測棟、球面屋根、低層棟。',()=>{observatory(1,-1,5.2);flatShell(-6,2,5.4,4.2,1,3,0xe4dcc5,0x65818c,{parapet:true,facade:()=> 'wide'});path(0,6,18,3);tree(8,0,1);roadZ(10,32)}),
 entry('山のケーブルカー駅','斜面に沿う長い駅舎と高い支柱。',()=>{const a=industrial(-4,-1,10,6,3.8,0xe3cdb2,0x6c8578,'gable','HILL  STATION');group++;const p1=post(5,-2,0,7,.42,'steel',0x697f83,[],true),p2=post(5,2,0,7,.42,'steel',0x697f83,[],true);beamBetween([5,7,-2],[5,7,2],.38,'steel',0x59767a,[p1,p2]);beamBetween([-1,4.6,0],[5,7,0],.10,'steel',0x647e80,[a.deck,p1,p2]);P('wall',3,4.9,0,1.5,1.1,1.2,'steel',0xbf694b,[p1,p2]);for(const x of [-10,10])tree(x,-6,1.6,2);path(-4,5,12,3)}),
 entry('水道橋の石造アーケード','長く連なるアーチの石積み。',()=>{group++;plotCount++;const posts=[];for(let j=0;j<8;j++)posts.push(post((j-3.5)*3.1,0,0,5.3,.80,'concrete',0xcab28a,[],true));for(let j=0;j<7;j++){const x=(j-3)*3.1,links=[posts[j],posts[j+1]];for(let k=0;k<7;k++){const a=(k+.5)*PI/7,p=P('wall',x+1.55*Math.cos(a),3.25+1.55*Math.sin(a),0,.78,.46,1.1,'concrete',0xd5bf9c,links);p.mesh.rotation.z=a-PI/2}floor(x,5.5,0,3.14,1.35,links,0xb8a07a)}water(0,-5,27,3);tree(-12,3,1.5);tree(11,4,1.4,2)}),
 entry('港の造船ヤード','大型格納庫、荷物置き場、クレーン。',()=>{const a=industrial(-5,-1,13,9,5,0xc1d1d4,0x4b8098,'arch','SHIP  WORKS');group++;const p1=post(7,-4,0,8,.45,'steel',0xd5a248,[],true),p2=post(7,4,0,8,.45,'steel',0xd5a248,[],true);beamBetween([7,8,-4],[7,8,4],.65,'steel',0xd5a248,[p1,p2]);beamBetween([7,8,0],[-1,8,0],.45,'steel',0xd5a248,[p1,p2]);P('wall',2,6,0,.6,2.5,.6,'steel',0x6c7578,[p1,p2]);water(12,0,9,28);parking(-5,7,17,3);roadZ(12,37)}),
 entry('銀色の吊り橋','高い塔と弧を描くケーブルの橋。',()=>{water(0,0,19,35);bridge(0,0,28,6,0x728d9e,'suspension');path(-18,0,10,7);path(18,0,10,7);tree(-16,6,1.1);tree(16,-6,1.1)}),
 entry('大型ショッピングモール','二つの売場棟とガラスの中央アトリウム。',()=>{const a=retail(-6,0,10,10,2,0xe9dfbc,0x368d83,'PARK  MALL',{h:3.7});const b=retail(6,0,10,9,2,0xd9e0d4,0x558da7,'GALLERY',{h:3.7,sign:'#486b80'});arcade(0,0,4.5,9.5,6.0,0xc6dae0,0x6c949f,'station');parking(0,10,25,5);for(const x of [-9,-4,2,8])car(x,10,x>0?0x5288a4:0xb96952);roadZ(15,43)}),
 entry('風車のある農場','回転翼と丸い塔、農場の色彩豊かな庭。',()=>{windmill(0,0);home(-6,-2,5.0,4.4,1,0xf2d8ab,0x80604e,{porch:false,interior:false});lawn(0,0,26,22);for(let z=3;z<9;z+=2){for(let x=-9;x<-3;x+=1.5)D(x,.18,z,.95,.35,1.1,0x7ca451,SPHERE)}fence(0,-9,23);tree(7,-5,1.4);path(0,8,2,6)}),
 entry('五重塔の庭園','朱色の柱、五段に重なる深緑の屋根。',()=>{pagoda(0,0);lawn(0,0,25,25);path(0,8,2.5,8);garden(-7,5,5,3);garden(7,5,5,3);water(-8,-6,5,4);tree(-9,-2,1.5,3);tree(9,-3,1.5);fence(0,-11,21)}),
 entry('石造りの城塞','四隅の円塔と中庭のある石造城。',()=>{castle(0,0);lawn(0,0,27,26,0xa4b78b);water(0,-10,23,3);path(0,10,3,8);for(const x of [-10,10])tree(x,6,1.4,2)}),
 entry('ガラスピラミッドの展示広場','青く光る三角形のガラス壁と石の広場。',()=>{glassPavilion(0,0,13,8);path(0,0,23,23);for(const x of [-8,8])for(const z of [-8,8])garden(x,z,3,3);water(-8,0,2.2,10);water(8,0,2.2,10);roadZ(14,33)}),
 entry('蝶屋根のモダン住宅','中央に低く傾く二枚の屋根、広いガラス面。',()=>{butterflyVilla(0,0);lawn(0,0,23,20);water(-7,4,4,3);path(0,6,7,3);garden(7,4,4,3);tree(-7,-4,1.3);tree(7,-4,1.2,2);roadZ(10,28)}),
 entry('三日月型の海辺ホテル','緩い円弧の客室棟、正面の海とプール。',()=>{crescent(0,0);water(0,12,34,9);path(0,5.8,20,4);water(0,-7,10,4);garden(-10,2,3,4);garden(10,2,3,4);roadZ(-12,33);for(const x of [-12,12])tree(x,-7,1.4)}),
 entry('高架駅と歩道橋','持ち上がったホーム、ガラスの連絡橋、二つの駅舎。',()=>{const a=flatShell(-8,-1,6,5,2,3.1,0xdadfd7,0x6194a7,{parapet:true,facade:()=> 'wide'});const b=flatShell(8,-1,6,5,2,3.1,0xe4d6b8,0x6c8f83,{parapet:true,facade:()=> 'wide'});group++;const columns=[];for(const x of [-6,0,6])for(const z of [-1.6,1.6])columns.push(post(x,z,0,4.4,.46,'concrete',0xaeb8b4,[],true));for(let j=0;j<6;j++){const x=(j-2.5)*2.3,deck=floor(x,4.42,0,2.35,3.5,columns,0xcad0c8);P('wall',x,5.72,1.75,2.29,2.45,.12,'glass',0x9ac5d6,[deck],false,null,'glass');P('floor',x,6.99,0,2.35,.15,3.68,'steel',0x76a0ae,[deck]);}roadZ(7,36);roadX(0,18);parking(-8,5,9,2.5);car(-9,5,0x657d9d);tree(10,5,1.2)}),
 entry('庭のある住宅街','三つの違う家と小さな公園。',()=>{roadX(0,32);roadZ(9,35);home(-7,-5,6,4.8,1,0xf3e1bd,0x527b91,{veranda:true,porch:false});home(7,-4.5,5.8,4.8,2,0xe6c8b0,0xa85a49,{chimney:true});home(-7,4.5,5.4,4.2,1,0xd5e4c7,0x657f66,{rise:.85});garden(7,4.5,8,6);tree(8,6,1.5);tree(5,3,1);car(-4,8,0x5d86a3)}),
 entry('旧市街の商店通り','レンガ店、カフェ、市場と街路樹。',()=>{roadZ(0,43);retail(-11,-6,8,6,2,0xc38b71,0x846454,'BOOKS',{brick:true});retail(0,-6,8,6,1,0xf5dfac,0x398b78,'CAFE');arcade(11,-6,9,5,3,0xe4bd79,0x5f8a87,'market');home(-9,7,6,5,2,0xd8c1a2,0x635a50,{chimney:true});parking(5,7,12,4);for(const x of [-15,-4,5,14])lamp(x,2.7)}),
 entry('海港の物流地区','倉庫、曲面屋根の作業場とタンク群。',()=>{water(17,0,12,43);roadX(0,40);industrial(-8,-8,11,7,4,0xb2664d,0x657d87,'brick','CARGO');industrial(-8,8,12,7,4.2,0xd3e0dc,0x598aa0,'arch','DOCK');tank(7,-9,1.8,6,0xd6ac4c);tank(11,-9,1.6,4.8,0x4f90a9);retail(8,7,7,5,1,0xe0d8bb,0x4e7a74,'OFFICE');parking(8,12,10,3);roadZ(0,30)}),
 entry('学園キャンパス','校舎、体育館、温室、広い中庭。',()=>{roadZ(0,43);flatShell(-10,-7,12,6,3,2.9,0xece1ba,0x759c7d,{parapet:true,facade:()=> 'wide'});industrial(7,-7,13,8,4.0,0xe1e6df,0x648ba2,'arch','GYM');arcade(-9,8,10,6,2.8,0xb2c8b7,0x67917a,'station');court(8,8,12,8);tree(0,-12,1.6);tree(0,12,1.6,2);garden(-1,5,3,5)}),
 entry('高層オフィス街','異なる外形の三つの塔と商業広場。',()=>{roadX(0,46);roadZ(0,46);tower(-10,-10,8,7,10,0x82b7d2,0x426d88,'step');tower(10,-10,7.2,9,12,0x9ac6ba,0x407c74,'blade');apartment(-10,10,10,7,5,0xdac6a7,0x788598,'hotel');retail(10,10,11,8,2,0xf0e4c6,0x398e84,'CITY  PLAZA');for(const x of [-3,3])for(const z of [-14,14])tree(x,z,1.2)}),
 entry('最後の大都市再開発','住宅、商店、工場、橋、広場、劇場、高層塔が一つの街に。',()=>{roadX(-8,62);roadX(8,62);roadZ(-8,62);roadZ(8,62);home(-19,-19,7,5,2,0xe7ceb1,0x517b92,{chimney:true});retail(0,-19,10,6,2,0xf0d9af,0x3c8e7c,'GRAND  CAFE');industrial(19,-19,11,7,4,0xa96149,0x6a8594,'saw','WORKS');apartment(-19,0,10,6.5,5,0xe6c8a8,0x9c6955);ring(0,0,6,2,0xe4eced,0x5695b2,'dome');tower(19,0,8,7,11,0x80b7d2,0x47728a,'blade');arcade(-19,19,11,5.5,3,0xe4bb6d,0x54817d,'market');sails(0,19,11,7,0xf1e8d8,0x8db0be);lattice(19,19,3.4,8,0x947956,0x705d4e);for(const x of [-13,13])for(const z of [-13,13])tree(x,z,1.3);for(const x of [-5,5])lamp(x,12);parking(-23,12,6,3);car(-22,12,0x538ba8)})
 ];
 return {stages,build(index){if(!Number.isInteger(index)||index<0||index>=stages.length)throw Error('Invalid curated stage');group=0;plotCount=0;decorMats=new Map();stages[index].build();return {count:plotCount,name:stages[index].name,description:stages[index].description};}};
}
