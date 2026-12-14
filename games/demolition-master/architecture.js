// Demolition Master: manually designed campaign. No random architectural layout.
// Each entry is an explicit authored site. Helpers construct destructible details.
export function createCampaign(THREE, part, scene, addDecor, expanded=false) {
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
 let group=0,decorMats=new Map(),plotCount=0,propJobs=[],detailBoost=false,excavation=null,basementUpgrade=false,basementPits=[],basementBudget=0,buildLevel=0;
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
  const door=kind==='door'||kind==='garage',big=kind==='shop'||kind==='glass',originalHole=w*(kind==='garage'?.82:door?.48:big?.84:kind==='wide'?.73:.56),hole=door&&basementUpgrade?Math.min(w-.16,Math.max(originalHole,.92)):originalHole,bottom=door?0:big?.22:h*.31,top=door?(basementUpgrade?Math.min(h-.10,Math.max(h*.84,2.06)):h*.84):big?h*.91:h*.82,oh=top-bottom;
  const all=[make(-(w+hole)/4,base+h/2,(w-hole)/2,h,mat,color,.18,tex),make((w+hole)/4,base+h/2,(w-hole)/2,h,mat,color,.18,tex),make(0,base+bottom/2,hole,bottom,mat,color,.18,tex),make(0,base+(top+h)/2,hole,h-top,mat,color,.18,tex)];
  const closure=make(0,base+bottom+oh/2,hole-.045,oh-.035,door?(kind==='garage'?'steel':'wood'):'glass',door?(kind==='garage'?0x9eabb0:0x74513c):0x86bcd5,.085,door?(kind==='garage'?'metal':'siding'):'glass');if(closure&&door)closure.walkDoor=true;all.push(closure);
  if(!door){
   all.push(make(0,base+bottom+.025,hole,.055,'wood',trim,.20),make(0,base+top-.025,hole,.055,'wood',trim,.20));
   for(const s of [-1,1])all.push(make(s*(hole/2-.028),base+bottom+oh/2,.055,oh,'wood',trim,.20));
   if(hole>1)all.push(make(0,base+bottom+oh/2,.055,oh,'wood',trim,.18));
  }else if(kind==='door'){
   const knob=make(hole*.33,base+oh*.49,.075,.075,'steel',0xd2b16c,.20);if(knob)knob.walkDoor=true;all.push(knob);
  }
  return all.filter(Boolean);
 }
 function roof(x,z,y,w,d,rise,color,links,mat='wood',gableColor=0xe6d8bc){
  const half=w/2+.26,L=Math.hypot(half,rise),a=Math.atan2(rise,half),n=Math.max(2,Math.ceil(d/(detailBoost?1.32:1.65)));
  const out=[];
  for(const s of [-1,1])for(let j=0;j<n;j++){
   const p=P('floor',x+s*half/2,y+rise/2,z+(j+.5-n/2)*(d+.55)/n,L,.16,(d+.55)/n+.015,mat,color,links,false,null,'roof');p.mesh.rotation.z=-s*a;out.push(p);
  }
  for(const s of [-1,1])out.push(P('wall',x,y+rise/2,z+s*d/2,w,rise,.15,mat,gableColor,links,false,TRI,'siding'));
  out.push(P('beam',x,y+rise+.07,z,.15,.14,d+.58,mat,color,links));return out;
 }
 function registerPit(x,z,w,d,below){
  const p={minX:x-w/2-.06,maxX:x+w/2+.06,minZ:z-d/2-.06,maxZ:z+d/2+.06,depth:below*3.2+.34};
  basementPits.push(p);
  if(!excavation)excavation={...p};
  else{excavation.minX=Math.min(excavation.minX,p.minX);excavation.maxX=Math.max(excavation.maxX,p.maxX);excavation.minZ=Math.min(excavation.minZ,p.minZ);excavation.maxZ=Math.max(excavation.maxZ,p.maxZ);excavation.depth=Math.max(excavation.depth,p.depth)}
 }
 function maybeBasement(x,z,w,d,levels,mat){
  if(!basementUpgrade||basementBudget<=0||w<4.8||d<4.1)return;
  if(basementPits.some(p=>x+w/2+.30>p.minX&&x-w/2-.30<p.maxX&&z+d/2+.30>p.minZ&&z-d/2-.30<p.maxZ))return;
  basementBudget--;
  const below=levels>=6&&buildLevel>=80?Math.min(3,2+Math.floor((buildLevel-80)/60)):1;
  registerPit(x,z,w,d,below);
  let deck=slabTiles(x,-below*3.2-.19,z,w-.10,d-.10,[],0x899993,true,4.5);
  for(let f=-below;f<0;f++){
   const y=f*3.2,posts=[],pw=.30;
   for(const xx of [x-w*.42,x,x+w*.42])for(const zz of [z-d*.42,z+d*.42])posts.push(post(xx,zz,y-.04,3.24,pw,'concrete',0xa2aaa3,deck,false));
   for(let side=0;side<4;side++){
    const len=side%2?d-.22:w-.22,n=Math.max(2,Math.ceil(len/2.5));
    for(let j=0;j<n;j++){
     const u=(j+.5-n/2)*len/n,xx=x+(side===1?w/2-.12:side===3?-w/2+.12:u),zz=z+(side===0?d/2-.12:side===2?-d/2+.12:u);
     panel(xx,zz,y-.035,len/n-.01,3.23,side,'concrete',0xa5b4b4,posts,'solid','plaster');
    }
   }
   const sx=x+w*.30,sz=z-d*.35,flight=Math.min(2.6,d*.60);
   const beams=[beamBetween([sx-.37,y+.02,sz],[sx-.37,y+3.17,sz+flight],.20,'steel',0x758784,deck),beamBetween([sx+.37,y+.02,sz],[sx+.37,y+3.17,sz+flight],.20,'steel',0x758784,deck)];
   for(let j=0;j<11;j++)P('floor',sx,y+.08+(j+1)*3.12/11,sz+(j+.5)*flight/11,1.05,.16,flight/11+.035,'concrete',0xc1c8c0,beams).walkStair=true;
   furniture(mat==='wood'?'shelf':levels>=5?'rack':'crate',x-w*.25,y+.01,z-d*.20,deck);
   if(w>7)furniture(levels>=5?'server':'crate',x-w*.24,y+.01,z+d*.20,deck);
   if(f<-1)deck=slabTiles(x,y+3.05,z,w-.10,d-.10,posts,0xb6c2b9,false,4.5);
  }
 }
 function entranceBay(n,len,centralPost=false){
  let best=0,score=Infinity;
  for(let j=0;j<n;j++){const u=(j+.5-n/2)*len/n;if(centralPost&&Math.abs(u)<.60&&n>1)continue;const d=Math.abs(u)+((j===0||j===n-1)&&n>2?.15:0);if(d<score){score=d;best=j}}
  return best;
 }
 function flatShell(x,z,w,d,levels,h,wallColor,accent,opts={}){
  plotCount++;group++;
  const mat=opts.mat||'concrete',tex=opts.tex||'plaster',base=opts.base||.16;
  maybeBasement(x,z,w+.28,d+.28,levels,mat);
  P('floor',x,.075,z,w+.28,.15,d+.28,'concrete',0xbdbfb1,[],true).walkFloor=true;
  let prev=null,firstPosts=null,top=0,posts=[],decks=[],previousPosts=[];
  for(let f=0;f<levels;f++){
   const y=base+f*h;posts=[];
   const positions=[[-1,-1],[1,-1],[-1,1],[1,1]];
   if(w>=6)positions.push([0,-1],[0,1]);if(d>7)positions.push([-1,0],[1,0]);
   if(opts.core)positions.push([0,0]);
   for(const [sx,sz] of positions){
    const pw=sx===0&&sz===0&&opts.core?Math.min(w,d)*.17:mat==='wood'?.21:mat==='steel'?.25:.35;
    const px=x+sx*(w/2-.14),pz=z+sz*(d/2-.14);
    const aligned=previousPosts.filter(p=>Math.hypot(p.mesh.position.x-px,p.mesh.position.z-pz)<.48);
    const q=post(px,pz,y,h,pw,mat,mat==='wood'?0x8c6746:0x7c8585,prev?[...aligned,prev]:[],f===0);
    q.columnLink=aligned[0]||null;posts.push(q);
   }
   if(f===0)firstPosts=posts.slice();
   for(let side=0;side<4;side++){
    const len=side%2?d:w,n=opts.bays?.[side]||Math.max(1,Math.ceil(len/(detailBoost?2.3:2.8)));
    for(let j=0;j<n;j++){
     const off=(j+.5-n/2)*len/n,px=x+(side===1?w/2:side===3?-w/2:off),pz=z+(side===0?d/2:side===2?-d/2:off);
     const nearest=posts.slice().sort((a,b)=>Math.hypot(a.mesh.position.x-px,a.mesh.position.z-pz)-Math.hypot(b.mesh.position.x-px,b.mesh.position.z-pz)).slice(0,2);
     let type=opts.facade?opts.facade(side,j,n,f):side===0&&f===0&&j===Math.floor(n/2)?'door':'window';
     if(basementUpgrade&&side===0&&f===0&&j===entranceBay(n,len,w>=6)&&type!=='open'&&type!=='garage')type='door';
     if(type==='open')continue;
     panel(px,pz,y,len/n-.015,h-.06,side,mat==='steel'?'concrete':mat,wallColor,nearest,type,tex,opts.trim||0xece5d3);
     if(opts.balcony&&side===0&&f>0){
      const b=floor(px,y+.07,pz+.62,len/n-.06,1.25,nearest,0xe2dfd1);P('wall',px,y+.55,pz+1.16,len/n-.13,.8,.10,'glass',0x82aebb,[b],false,null,'glass');
     }
    }
   }
   if(expanded&&w>=4.5&&d>=3.6&&f<8){
    furnishLevel(x,y+.02,z,w*.78,d*.78,prev?[prev]:firstPosts,opts.interior||mat==='wood'?'home':mat==='steel'?'factory':'office',f,false);
   }else if(opts.interior&&w>3){
    const supports=prev?[prev]:firstPosts;
    P('wall',x+w*.14,y+h*.47,z-.2,.13,h*.91,d*.60,mat,0xf1e7d7,supports);
    const sofa=P('wall',x-w*.25,y+.45,z-d*.24,1.15,.9,.62,'wood',0x64917b,supports);
    const table=P('floor',x+w*.23,y+.72,z+d*.15,1.0,.12,.65,'wood',0xa77a51,supports);
    for(const dx of [-.34,.34])for(const dz of [-.2,.2])P('pillar',x+w*.23+dx,y+.36,z+d*.15+dz,.085,.67,.085,'wood',0x8a6647,[table]);
   }
   prev=floor(x,y+h,z,w,d,posts,opts.deckColor||0xdfdbce,mat==='wood'?'wood':'concrete');prev.minLinks=2;prev.isFrameDeck=true;prev.walkFloor=true;decks.push(prev);top=y+h+.1;previousPosts=posts.slice();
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
  plotCount++;group++;maybeBasement(x,z,w+.7,d+.7,n,'concrete');P('floor',x,.09,z,w+.7,.18,d+.7,'concrete',0xbec2b9,[],true).walkFloor=true;
  let prev=null,first=null,top=0,previousPosts=[];
  for(let f=0;f<n;f++){
   if(shape==='step'&&(f===Math.floor(n*.55)||f===Math.floor(n*.82))){w*=.78;d*=.84;}
   if(shape==='blade'&&f>=n-3){w*=.88;d*=.96}
   const y=.18+f*2.85,posts=[];
   for(const [sx,sz] of [[0,0],[-1,-1],[1,-1],[-1,1],[1,1]]){
    const px=x+sx*w*.44,pz=z+sz*d*.44;
    const aligned=previousPosts.filter(p=>Math.hypot(p.mesh.position.x-px,p.mesh.position.z-pz)<.55);
    const q=post(px,pz,y,2.85,sx===0?Math.min(w,d)*.21:.37,'concrete',0xb7c0be,prev?[...aligned,prev]:[],!prev);
    q.columnLink=aligned[0]||null;posts.push(q);
   }
   if(!first)first=posts;
   for(let side=0;side<4;side++){
    const len=side%2?d:w,bays=Math.max(2,Math.ceil(len/2.1));
    for(let j=0;j<bays;j++){
     const u=(j+.5-bays/2)*len/bays,px=x+(side===1?w/2:side===3?-w/2:u),pz=z+(side===0?d/2:side===2?-d/2:u);
     if(basementUpgrade&&f===0&&side===0&&j===entranceBay(bays,len,false)){panel(px,pz,y,len/bays-.035,2.66,side,'concrete',accent,posts,'door','plaster');continue;}
     const pane=P('wall',px,y+1.43,pz,side%2?.12:len/bays-.035,2.66,side%2?len/bays-.035:.12,'glass',f%4===2?new THREE.Color(glass).multiplyScalar(.84).getHex():glass,posts,false,null,'glass');
     P('beam',px,y+2.73,pz,side%2?.18:len/bays,.18,side%2?len/bays:.18,'steel',accent,posts);
     if(j===0)P('beam',px,y+1.43,pz,.075,2.67,.075,'steel',accent,[pane]);
    }
   }
   if(expanded&&f%2===0)furnishLevel(x,y+.10,z,w*.74,d*.72,prev?[prev]:posts,'office',f,false);
   prev=floor(x,y+2.85,z,w,d,posts,accent);prev.minLinks=2;prev.isFrameDeck=true;prev.walkFloor=true;top=y+2.95;previousPosts=posts.slice();
  }
  const crown=P('wall',x,top+.65,z,w*.58,1.3,d*.55,'steel',accent,[prev],false,null,'metal');
  P('pillar',x,top+1.85,z,.16,1.6,.16,'steel',0xe1e8e8,[crown]);
  return {x,z,w,d,top,deck:prev,posts:first};
 }
 function arcade(x,z,w,d,h,color,accent,kind='market'){
  group++;plotCount++;
  const n=detailBoost?Math.max(5,Math.ceil(w/1.85)):5,posts=[],rows=[];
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
 // Additional individually designed sites; all destructible components have explicit supports.
 function stiltCabin(x,z,w,d,wall,roofColor){
  group++;const supports=[];
  for(const sx of [-1,1])for(const sz of [-1,1])supports.push(post(x+sx*w*.38,z+sz*d*.38,0,1.7,.28,'wood',0x99724d,[],true));
  const deck=floor(x,1.70,z,w+.5,d+.5,supports,0xb28b61,'wood');
  const a=flatShell(x,z,w,d,1,2.35,wall,roofColor,{mat:'wood',tex:'siding',base:1.82,interior:true});
  for(const p of a.firstPosts){p.anchor=false;p.links=[deck]}
  roof(x,z,a.top,w,d,1.25,roofColor,[a.deck],'wood',wall);
  for(let k=0;k<7;k++)floor(x,1.65-k*.23,z+d/2+.40+k*.33,1.35,.43,[deck],0xb68c63,'wood');
  return a;
 }
 function raisedWaterTower(x,z,r,h,color){
  group++;plotCount++;const feet=[];
  for(let k=0;k<6;k++){const a=k*PI/3;feet.push(post(x+Math.cos(a)*r*.84,z+Math.sin(a)*r*.84,0,h,.34,'steel',0x638794,[],true))}
  for(let k=0;k<6;k++){const a=feet[k].mesh.position,b=feet[(k+1)%6].mesh.position;
   for(const y of [h*.32,h*.64])beamBetween([a.x,y,a.z],[b.x,y,b.z],.20,'steel',0x78919b,[feet[k],feet[(k+1)%6]]);
   beamBetween([a.x,.3,a.z],[b.x,h*.90,b.z],.14,'steel',0x657e89,[feet[k],feet[(k+1)%6]]);
  }
  const platform=P('floor',x,h+.1,z,r*2.12,.27,r*2.12,'concrete',0xb5c3c1,feet,false,CYL);
  const vessel=P('wall',x,h+1.5,z,r*2,2.6,r*2,'steel',color,[platform],false,CYL,'metal');
  P('floor',x,h+2.9,z,r*2.08,.25,r*2.08,'steel',0xe4e9df,[vessel],false,CYL);
  P('wall',x,h+3.35,z,r*2.1,.70,r*2.1,'steel',0x75a8b7,[vessel],false,CONE);
  return platform;
 }
 function radioDish(x,z,r,tilt=.45){
  group++;plotCount++;
  const base=P('wall',x,1.2,z,3.5,2.4,3.5,'concrete',0xc8c8b8,[],true,CYL);
  const neck=post(x,z,2.4,4.1,1.2,'steel',0x7f969f,[base]);
  const hub=P('wall',x,6.5,z,1.6,1.2,1.6,'steel',0xc5d2d2,[neck],false,CYL);
  function point(rr,a){const yy=.13*rr*rr/r,zz=Math.sin(a)*rr;return [x+Math.cos(a)*rr,6.7+yy*Math.cos(tilt)-zz*Math.sin(tilt),z+yy*Math.sin(tilt)+zz*Math.cos(tilt)]}
  for(let j=0;j<16;j++){
   const a=j*PI/8,b=(j+1)*PI/8;
   let link=hub;
   for(let k=0;k<4;k++){
    const r0=k*r/4,r1=(k+1)*r/4,A=point(r0,a),B=point(r1,a),C=point((r0+r1)/2,(a+b)/2);
    const rib=beamBetween(A,B,.12,'steel',0x8da1a6,[link,hub]);
    const p=P('floor',...C,Math.max(.18,2*PI*(r0+r1)*.5/16),.12,r/4+.12,'steel',j%4?0xdee5e0:0xc2d9df,[rib,hub]);p.mesh.rotation.y=-(a+b)/2+PI/2;p.mesh.rotateX(tilt+.15*k);link=rib;
   }
  }
  const feed=post(x,z,6.65,3.3,.13,'steel',0x8b9da1,[hub]);
  P('wall',x,10.1,z,.48,.55,.48,'steel',0xb9cad0,[feed],false,SPHERE);
 }
 function cargoStack(x,z,colors,levels=3){
  group++;plotCount++;let prev=[];
  for(let f=0;f<levels;f++){
   const row=[];
   for(let j=0;j<colors.length;j++){
    if(f===levels-1&&j===colors.length-1)continue;
    const xx=x+(j-(colors.length-1)/2)*2.35;
    const links=f?prev.filter(p=>Math.abs(p.mesh.position.x-xx)<1.3):[];
    const p=P('wall',xx,1.15+f*2.30,z,2.25,2.24,5.15,'steel',colors[(j+f)%colors.length],links,f===0,null,'metal');
    for(const s of [-1,1])P('beam',xx+s*1.08,1.15+f*2.30,z+2.57,.065,2.17,.065,'steel',0x526568,[p]);
    P('beam',xx,1.15+f*2.30,z+2.60,.075,1.95,.065,'steel',0x515f62,[p]);row.push(p);
   }
   prev=row;
  }
 }
 function portalCrane(x,z,w,h,color){
  group++;plotCount++;const p=[];
  for(const s of [-1,1])for(const dz of [-1.25,1.25])p.push(post(x+s*w/2,z+dz,0,h,.40,'steel',color,[],true));
  for(const dz of [-1.25,1.25])beamBetween([x-w/2,h,z+dz],[x+w/2,h,z+dz],.62,'steel',color,p);
  const bridge=P('beam',x,h+.25,z,w+.8,.55,2.7,'steel',color,p);
  const trolley=P('wall',x+w*.16,h-.44,z,1.4,.8,1.65,'steel',0x697e83,[bridge]);
  beamBetween([x+w*.16,h-.85,z],[x+w*.16,h*.47,z],.10,'steel',0x58666a,[trolley]);
  P('beam',x+w*.16,h*.45,z,1.55,.23,1.25,'steel',0xe0b65c,[trolley]);
 }
 function aFrame(x,z,w,d,skin,color){
  group++;plotCount++;
  const base=floor(x,.16,z,w,d,[],0xc7b8a2,'concrete',true),h=w*.72;
  const ribs=[];
  for(let j=0;j<5;j++){
   const zz=z+(j/4-.5)*d;
   for(const s of [-1,1])ribs.push(beamBetween([x+s*w/2,.25,zz],[x,h+.25,zz],.24,'wood',0x6b4938,[base]));
  }
  for(const s of [-1,1])for(let k=0;k<5;k++){
   const p=P('floor',x+s*w*.25,h*.50+.22,z+(k+.5-2.5)*d/5,Math.hypot(w/2,h)+.3,.16,d/5+.04,'wood',color,ribs,false,null,'roof');p.mesh.rotation.z=-s*Math.atan2(h,w/2);
  }
  for(const s of [-1,1]){
   const g=P('wall',x,h*.50+.22,z+s*d/2,w,h,.13,'glass',0xa2c8d3,ribs,false,TRI,'glass');
   for(const sign of [-1,1])beamBetween([x+sign*w*.34,.25,z+s*d/2+.01],[x+sign*w*.12,h*.67,z+s*d/2+.01],.12,'wood',skin,[g]);
  }
  const loft=floor(x,h*.43,z,w*.50,d*.75,ribs,0xb89772,'wood');P('wall',x,.97,z+.45,1.25,1.45,.55,'wood',0x816655,[base]);
  return loft;
 }
 function cathedral(x,z){
  const a=flatShell(x,z-1,10,16,1,6,0xd8c5a4,0x7e6b5f,{mat:'concrete',tex:'brick',facade:(s,j,n)=>s===0?'door':s%2?'wide':'solid',bays:[3,5,3,5]});
  roof(x,z-1,a.top,10,16,3.3,0x667a79,[a.deck],'wood',0xddc5a0);
  for(const s of [-1,1]){
   const t=flatShell(x+s*3.8,z+8,3.8,3.8,3,3.0,0xd5bfa0,0x6f736b,{tex:'brick',bays:[1,1,1,1],facade:(side,j,n,f)=>f===2?'wide':'solid'});
   P('wall',x+s*3.8,t.top+1.6,z+8,4.3,3.2,4.3,'steel',0x6d807a,[t.deck],false,CONE,'roof');
   for(let j=0;j<4;j++){
    const zz=z-6+j*3.4,p=post(x+s*6.0,zz,0,3.8,.47,'concrete',0xcab18d,[],true);
    beamBetween([x+s*6.0,3.8,zz],[x+s*4.85,5.7,zz],.46,'concrete',0xd4bc98,[p,...a.firstPosts]);
   }
  }
  const rosette=P('wall',x,4.3,z+7.08,2.4,.12,2.4,'glass',0xb7d6e2,a.firstPosts,false,CYL,'glass');rosette.mesh.rotation.x=PI/2;
  for(let k=0;k<8;k++){const q=k*PI/4;beamBetween([x,4.3,z+7.17],[x+Math.cos(q)*1.1,4.3+Math.sin(q)*1.1,z+7.17],.06,'steel',0x8b7764,[rosette]);}
 }
 function foldedStation(x,z,w,d){
  group++;plotCount++;const posts=[],N=8;
  for(let j=0;j<=N;j++)for(const s of [-1,1])posts.push(post(x+(j/N-.5)*w,z+s*d*.44,0,3.8,.22,'steel',0x697b84,[],true));
  for(let j=0;j<N;j++){
   const xx=x+(j+.5-N/2)*w/N,links=posts.slice(j*2,j*2+4),rise=j%2?1.85:1.05;
   for(const s of [-1,1]){const p=P('floor',xx,3.9+rise*.5,z+s*d*.25,w/N+.06,.15,Math.hypot(d/2,rise),'steel',j%2?0xf4eddc:0xbad9df,links,false,null,j%2?'metal':'glass');p.mesh.rotation.x=s*Math.atan2(rise,d/2);}
   P('wall',xx,.68,z, w/N-.2,1.0,.20,'steel',0xbccbd0,links);
  }
 }
 function cantileverGallery(x,z){
  group++;plotCount++;const roots=[];
  for(const s of [-1,1])roots.push(post(x+s*1.35,z,0,6.8,.9,'concrete',0xd7d8cd,[],true));
  const base=floor(x,2.15,z,5.0,6.0,roots,0xe5e0d1);
  const wings=[[-3.5,4.1,0,10.5,5.5,0xd9be97],[3.4,7.1,.8,10.6,6,0xe7e7dd],[0,10.1,-.8,5.8,9,0x9cbdc5]];
  let supports=[...roots,base];
  for(const [dx,y,dz,w,d,color] of wings){
   const deck=floor(x+dx,y,z+dz,w,d,supports,color);
   for(const s of [-1,1]){
    P('wall',x+dx,y+1.2,z+dz+s*d/2,w,2.4,.18,'glass',0x8cb6c7,[deck],false,null,'glass');
    P('wall',x+dx+s*w/2,y+1.2,z+dz,.22,2.4,d,'concrete',color,[deck]);
   }
   const roof=floor(x+dx,y+2.42,z+dz,w+.1,d+.1,[deck],color);supports=[roof,...roots];
  }
 }
 function aquariumTank(x,z,r,h){
  group++;plotCount++;const foot=P('floor',x,.19,z,r*2.17,.38,r*2.17,'concrete',0xa8bcb6,[],true,CYL),posts=[];
  for(let j=0;j<18;j++){const a=j*PI/9;posts.push(post(x+Math.cos(a)*r,z+Math.sin(a)*r,.38,h,.15,'steel',0x427889,[foot]))}
  for(let j=0;j<18;j++){
   const a=(j+.5)*PI/9,link=[foot,posts[j],posts[(j+1)%18]],pane=P('wall',x+Math.cos(a)*r,.38+h*.5,z+Math.sin(a)*r,2*r*Math.sin(PI/18)+.02,h-.10,.16,'glass',0x73b8c6,link,false,null,'glass');pane.mesh.rotation.y=-a-PI/2;
   const cap=P('beam',x+Math.cos(a)*r,.38+h,z+Math.sin(a)*r,2*r*Math.sin(PI/18)+.10,.22,.30,'steel',0x456d7d,link);cap.mesh.rotation.y=-a-PI/2;
  }
  D(x,.45,z,r*1.95,.045,r*1.95,0x409fb8,CYL);
  for(let j=0;j<7;j++){const a=j*2*PI/7;D(x+Math.cos(a)*r*.52,.63,z+Math.sin(a)*r*.52,.6,.36,.6,0x8b9f86,SPHERE)}
 }
 function slideTower(x,z){
  group++;plotCount++;const posts=[];
  for(const sx of [-1,1])for(const sz of [-1,1])posts.push(post(x+sx*1.6,z+sz*1.6,0,9.0,.29,'steel',0x648e9a,[],true));
  const deck=floor(x,9.0,z,3.8,3.8,posts,0xf2c65d,'steel');
  let prev=deck;
  for(let j=0;j<26;j++){
   const a=j*PI/8,r=3.1,xx=x+Math.cos(a)*r,zz=z+Math.sin(a)*r,y=8.8-j*.29;
   const p=P('floor',xx,y,zz,1.35,.14,1.1,'steel',j%3?0x4baec0:0xf2cb62,[prev,...posts]);p.mesh.rotation.y=-a+PI/2;p.mesh.rotateX(.16);
   for(const s of [-1,1]){const rail=P('wall',xx+Math.cos(a)*s*.53,y+.25,zz+Math.sin(a)*s*.53,.13,.50,1.1,'steel',0x3f92a7,[p]);rail.mesh.rotation.y=-a+PI/2;}
   prev=p;
  }
 }
 function rectangularStadium(x,z){
  group++;plotCount++;court(x,z,18,11);
  for(const side of [-1,1]){
   const posts=[];
   for(let j=0;j<9;j++)posts.push(post(x+(j-4)*2.5,z+side*9.0,0,6.5,.40,'concrete',0xc0c6bb,[],true));
   for(let j=0;j<8;j++)for(let row=0;row<5;row++){
    const yy=.65+row*.74,zz=z+side*(6.4+row*.65),xx=x+(j-3.5)*2.5;
    const deck=floor(xx,yy,zz,2.52,.76,[posts[j],posts[j+1]],0xd4d4c9);
    P('wall',xx,yy+.27,zz+side*.22,2.35,.29,.22,'steel',row%2?0x437fa4:0xd5b557,[deck]);
   }
   for(let j=0;j<8;j++){const p=P('floor',x+(j-3.5)*2.5,6.55,z+side*7.8,2.54,.20,4.7,'steel',0xdde1d8,[posts[j],posts[j+1]],false,null,'metal');p.mesh.rotation.x=side*.19;}
  }
  for(const sx of [-1,1])for(const sz of [-1,1]){
   const p=post(x+sx*12,z+sz*10,0,10,.23,'steel',0x637985,[],true);
   P('wall',x+sx*12,10,z+sz*10,1.45,.52,.25,'steel',0xeee1b8,[p]);
  }
 }
 function observationWheel(x,z,r){
  group++;plotCount++;
  const feet=[];
  for(const sx of [-1,1])for(const sz of [-1,1])feet.push(post(x+sx*r*.55,z+sz*1.5,0,.65,.7,'concrete',0xc4c2b4,[],true));
  const yy=r+1.5,hub=P('wall',x,yy,z,.65,.65,1.6,'steel',0x677e8b,feet);
  for(const p of feet){const a=p.mesh.position;beamBetween([a.x,.55,a.z],[x,yy,z],.32,'steel',0x6996a4,[p,hub])}
  const rim=[],N=24;
  for(let j=0;j<N;j++){const a=j*2*PI/N,b=(j+1)*2*PI/N;
   const A=[x+Math.cos(a)*r,yy+Math.sin(a)*r,z],B=[x+Math.cos(b)*r,yy+Math.sin(b)*r,z];
   rim.push(beamBetween(A,B,.18,'steel',0xe0d2a9,[hub]));
   beamBetween([x,yy,z],A,.095,'steel',0x8ca9ae,[hub]);
  }
  for(let j=0;j<N;j+=2){const a=j*2*PI/N,xx=x+Math.cos(a)*r,y=yy+Math.sin(a)*r-.55,links=[rim[j],rim[(j+N-1)%N]];
   const gondola=P('wall',xx,y,z,1.05,1.00,.85,'steel',[0xce7353,0x6ba8b5,0xd8b751,0x80a976][(j/2)%4],links);
   P('wall',xx,y+.10,z+.44,.84,.55,.07,'glass',0xa5d0db,[gondola],false,null,'glass');
  }
 }
 function airportControl(x,z){
  group++;plotCount++;
  const foot=P('wall',x,1.0,z,3.5,2,3.5,'concrete',0xc6ccc3,[],true,CYL);
  let stem=foot;for(let f=0;f<5;f++)stem=P('wall',x,3.2+f*2.3,z,1.8,2.30,1.8,'concrete',0xe0ddd1,[stem],false,CYL);
  const deck=P('floor',x,13.95,z,4.5,.4,4.5,'concrete',0x9baeb2,[stem],false,CYL);
  for(let j=0;j<12;j++){const a=(j+.5)*PI/6,p=P('wall',x+Math.cos(a)*2.05,15.15,z+Math.sin(a)*2.05,1.12,2.2,.14,'glass',0x7aa8b9,[deck],false,null,'glass');p.mesh.rotation.y=-a-PI/2;}
  const roof=P('floor',x,16.32,z,4.75,.25,4.75,'steel',0x778d95,[deck],false,CYL);
  post(x,z,16.44,1.85,.12,'steel',0xd2d7d3,[roof]);
 }
 function tensileHall(x,z,w,d){
  group++;plotCount++;const posts=[];
  for(const sx of [-1,1])for(const sz of [-1,1])posts.push(post(x+sx*w*.44,z+sz*d*.43,0,9,.24,'steel',0x7b9ba4,[],true));
  const low=P('beam',x,4.6,z,.48,.44,d*.74,'steel',0xa1b6b9,posts);
  for(let j=0;j<10;j++){
   const xx=x+(j+.5-5)*w/10;
   for(let k=0;k<6;k++){
    const zz=z+(k+.5-3)*d/6,fx=xx-x,fz=zz-z,yy=4.7+Math.abs(fx*fz)/(w*d)*13;
    const p=P('floor',xx,yy,zz,w/10+.08,.12,d/6+.08,'steel',(j+k)%5===0?0xc7dfe0:0xf2eee0,[low,...posts]);p.mesh.rotation.x=-fx/(w*.5)*.37;p.mesh.rotation.z=fz/(d*.5)*.37;
   }
  }
  for(const p of posts){const a=p.mesh.position;beamBetween([a.x,9,a.z],[x,4.8,z],.09,'steel',0x7e9ca5,[p,low]);}
 }
 function ceremonialGate(x,z){
  group++;plotCount++;const posts=[];
  for(const sx of [-1,1])for(const sz of [-1,1])posts.push(post(x+sx*4.1,z+sz*1.2,0,5.0,.7,'wood',0xa84c36,[],true));
  for(const sz of [-1,1])P('beam',x,4.9,z+sz*1.2,10.5,.52,.57,'wood',0xaf4b32,posts);
  const deck=floor(x,5.45,z,11.2,4.4,posts,0x95523b,'wood');roof(x,z,5.55,11.2,4.4,1.65,0x42686a,[deck],'wood',0xe6ccab);
  for(const s of [-1,1]){
   const p=P('beam',x+s*4.1,3.4,z,1.2,.28,2.9,'wood',0xa65d44,posts);P('wall',x+s*4.1,3.7,z+.8,.65,.45,.12,'wood',0xf1dbac,[p]);
  }
 }
 function solarYard(x,z){
  group++;plotCount++;
  for(let a=0;a<5;a++)for(let b=0;b<4;b++){
   const xx=x+(a-2)*3.3,zz=z+(b-1.5)*3.5,base=post(xx,zz,0,1.1,.17,'steel',0x627d87,[],true);
   const frame=P('beam',xx,1.18,zz,2.7,.13,.15,'steel',0x8fadb4,[base]);
   const panel=P('floor',xx,1.35,zz,2.8,.085,1.9,'glass',0x386a8e,[frame],false,null,'glass');panel.mesh.rotation.x=.33;
   for(let i=-1;i<=1;i++){const p=P('beam',xx+i*.85,1.40,zz,.035,.035,1.88,'steel',0x9cb4b9,[panel]);p.mesh.rotation.x=.33;}
  }
 }
 function skyBridgeTowers(x,z){
  const a=tower(x-6.2,z,7.2,7.5,10,0x88bac9,0x527886,'blade'),b=tower(x+6.2,z,7.8,7.1,12,0xb1ccc9,0x6c9697,'step');
  group++;plotCount++;const al=a.deck,bl=b.deck;
  const piers=[];
  for(const s of [-1,1])piers.push(post(x+s*2.6,z-.4,0,13.2,.52,'concrete',0xd6d5ca,[],true));
  const bridgeDeck=floor(x,13.3,z,12.7,3.2,[...piers,al,bl],0xd9dfd5);
  for(let j=0;j<6;j++){
   const xx=x+(j-2.5)*2.1;
   for(const s of [-1,1])P('wall',xx,14.55,z+s*1.60,2.11,2.35,.12,'glass',0x95c6cf,[bridgeDeck],false,null,'glass');
   floor(xx,15.80,z,2.15,3.40,[bridgeDeck],0x94b0b4,'steel');
  }
  garden(x,z,4,4);
 }
 // Props are appended after the original structural meshes: old save indices stay stable.
 function prop(fn){propJobs.push(fn)}
 function Q(...args){const p=P(...args);p.scenery=true;return p}
 function tree(x,z,s=1,t=0){prop(()=>{
  group++;
  const trunk=Q('pillar',x,.85*s,z,.22*s,1.7*s,.22*s,'wood',0x806044,[],true,CYL);
  const branch=Q('beam',x-.18*s,1.36*s,z+.09*s,.12*s,.95*s,.12*s,'wood',0x8e6d49,[trunk],false,CYL);branch.mesh.rotation.z=.48;
  const crown=Q('wall',x,2*s,z,1.55*s,1.85*s,1.55*s,'wood',[0x4f8d4c,0x79a95b,0x91b95e,0xb6754c][t%4],[trunk],false,SPHERE);
  crown.shape='sphere';crown.mass*=.24;crown.hp*=.48;crown.max=crown.hp;
  const leaf=Q('wall',x-.34*s,1.78*s,z+.17*s,.95*s,1.0*s,.95*s,'wood',0x6fa65c,[branch],false,SPHERE);
  leaf.shape='sphere';leaf.mass*=.24;leaf.hp*=.48;leaf.max=leaf.hp;
 })}
 function car(x,z,color=0x4b85ad){prop(()=>{
  group++;const wheels=[];
  for(const dx of [-.53,.53])for(const dz of [-.66,.66]){
   const p=Q('wall',x+dx,.20,z+dz,.43,.14,.43,'steel',0x292f35,[],true,CYL);p.mesh.rotation.z=PI/2;wheels.push(p);
  }
  const body=Q('wall',x,.31,z,1.04,.44,2.0,'steel',color,wheels);body.minLinks=2;
  const roof=Q('floor',x,.80,z-.1,.86,.12,1.02,'steel',color,[body]);
  for(const side of [-1,1]){
   Q('wall',x+side*.40,.60,z-.1,.085,.36,.92,'glass',0x78a6b8,[body,roof]);
   Q('wall',x,.60,z-.1+side*.49,.82,.35,.07,'glass',0x78a6b8,[body,roof]);
   Q('wall',x+side*.52,.34,z-.12,.06,.32,.81,'steel',color,[body]);
  }
  Q('wall',x,.34,z+1,.70,.11,.06,'glass',0xf5e8bc,[body]);
  Q('wall',x,.32,z-1,.65,.12,.06,'glass',0xd14f3d,[body]);
 })}
 function roadZ(z,w,x=0){D(x,.012,z,w,.05,3.6,0x555d64);for(const s of [-1,1])D(x,.071,z+s*2.12,w,.14,.70,0xc7c6b8);for(let k=-w/2+2;k<w/2;k+=3.8)D(x+k,.043,z,1.55,.018,.07,0xf4e8ba)}
 function roadX(x,d,z=0){D(x,.014,z,3.6,.05,d,0x555d64);for(const s of [-1,1])D(x+s*2.12,.074,z,.70,.14,d,0xc7c6b8);for(let k=-d/2+2;k<d/2;k+=3.8)D(x,.045,z+k,.07,.018,1.55,0xf4e8ba)}
 function lawn(x,z,w,d,color=0x9dbb77){D(x,.006,z,w,.03,d,color)}
 function path(x,z,w,d){D(x,.038,z,w,.065,d,0xd3c9ad)}
 function parking(x,z,w,d){D(x,.027,z,w,.06,d,0x767f82);for(let k=-w/2+.4;k<w/2;k+=1.7)D(x+k,.067,z,.055,.02,d*.83,0xf2ebd8)}
 function water(x,z,w,d){D(x,.017,z,w,.05,d,0x519bb3);for(let j=0;j<Math.ceil(d/2.3);j++){const zz=z-d/2+(j+.5)*d/Math.ceil(d/2.3);for(let k=-w/2+.65;k<w/2-.55;k+=2.2){const xx=x+k+Math.sin(j*1.7+k)*.22;D(xx,.048,zz,.85,.012,.075,0x9ad2d9)}}}
 function fence(x,z,w){prop(()=>{
  group++;const posts=[],n=Math.ceil(w);
  for(let k=0;k<=n;k++)posts.push(Q('pillar',x-w/2+k*w/n,.46,z,.07,.92,.07,'wood',0x926f4e,[],true));
  for(let k=0;k<n;k++)for(const y of [.30,.65])Q('beam',x-w/2+(k+.5)*w/n,y,z,w/n,.095,.08,'wood',0xbc9a71,[posts[k],posts[k+1]]);
 })}
 function lamp(x,z){prop(()=>{group++;const pole=Q('pillar',x,1.12,z,.09,2.24,.09,'steel',0x596c70,[],true,CYL);Q('wall',x,2.26,z,.34,.15,.31,'glass',0xf5e8bc,[pole]);})}
 function garden(x,z,w,d){lawn(x,z,w,d);for(let k=0;k<4;k++){const xx=x+(k-1.5)*w/5;D(xx,.16,z,.8,.25,.75,0x608f4f,SPHERE);D(xx,.30,z,.25,.12,.25,k%2?0xe5a044:0xc95e69,SPHERE)}}
 function court(x,z,w,d){D(x,.035,z,w,.06,d,0x91a68e);D(x,.073,z,.06,.02,d,0xf1ead7);for(const s of [-1,1]){D(x+s*w/2,.073,z,.055,.02,d,0xf1ead7);D(x,.073,z+s*d/2,w,.02,.055,0xf1ead7)}}
 // Larger, individually laid out early sites. The extra structures are authored,
 // not copies randomly placed on the map.
 function expandedAnnex(index){
  switch(index){
   case 0:{
    group++;plotCount++;
    const posts=[];
    for(const x of [-5.8,-3.0])for(const z of [-4.1,-2.1])posts.push(post(x,z,.05,2.0,.15,'wood',0x8e6243,[],true));
    const deck=floor(-4.4,2.05,-3.1,3.15,2.4,posts,0x9f6749,'wood');
    roof(-4.4,-3.1,2.15,3.15,2.4,.58,0xa84e3c,[deck],'wood',0xf2dfb8);
    path(-4.4,-.85,1.2,2.2);break;
   }
   case 1:{
    const a=flatShell(7.4,.6,3.9,4.0,1,2.35,0xe1d4bb,0x4d6a77,{mat:'wood',tex:'siding',bays:[1,2,1,2],facade:s=>s===0?'garage':s===2?'solid':'window'});
    roof(7.4,.6,a.top,3.9,4.0,.82,0x3d6274,[a.deck]);path(7.4,5.2,3.1,4.0);car(7.4,5.7,0x628b9c);break;
   }
   case 2:{
    const a=flatShell(7.0,-.9,4.0,4.7,1,2.6,0xdac8ad,0x738d93,{mat:'steel',tex:'metal',facade:s=>s===0?'garage':s===2?'solid':'wide',bays:[1,2,1,2]});
    roof(7.0,-.9,a.top,4.0,4.7,.78,0x78919b,[a.deck],'steel',0xdac8ad);parking(7.2,4.2,4.3,2.8);break;
   }
   case 3:{
    group++;plotCount++;const posts=[];
    for(const x of [6.1,9.5])for(const z of [1.2,3.8])posts.push(post(x,z,.12,2.55,.14,'wood',0xc0a16f,[],true));
    for(let j=0;j<8;j++)P('floor',6.05+j*.50,2.67,2.5,.13,.13,3.0,'wood',0x517c69,posts);
    for(const x of [6.8,8.7]){const p=P('floor',x,.76,2.5,1.12,.12,.78,'wood',0xae8259,posts);for(const dx of [-.4,.4])for(const dz of [-.24,.24])post(x+dx,2.5+dz,0,.70,.09,'wood',0x866343,[p])}
    path(7.8,2.5,4.5,4.5);break;
   }
   case 5:{
    retail(-10.2,-1,3.5,3.5,1,0xf3d5a4,0x95694e,'FLOWERS',{h:2.65});garden(-10.2,2.7,3.4,1.4);break;
   }
   case 6:{
    industrial(8.7,-1,5.5,5.0,2.9,0xd5dfd8,0x7b8f9a,'gable','PARTS');path(8.7,4,5.6,2.7);break;
   }
   case 9:{
    const a=flatShell(9.3,-1.2,3.6,4.2,1,2.4,0xe3d2b6,0x527e6d,{mat:'wood',tex:'siding',facade:s=>s===0?'door':'window'});
    roof(9.3,-1.2,a.top,3.6,4.2,.72,0x577f68,[a.deck]);garden(9.3,3.7,3.7,2.5);break;
   }
   case 10:{
    const a=flatShell(11.1,-.8,5.2,5.8,1,3.4,0xb7c8ca,0x638392,{mat:'steel',tex:'metal',bays:[2,2,2,2],facade:s=>s===0?'garage':'solid',parapet:true});
    sign(11.1,a.top-.5,2.22,3.2,.45,[a.deck],'STORAGE','#527788');parking(11.1,5.2,5,2.6);break;
   }
   case 11:{
    group++;plotCount++;
    const posts=[];for(const x of [10.0,13.0])for(const z of [-1.35,1.35])posts.push(post(x,z,.12,2.5,.16,'steel',0x6e9199,[],true));
    const p=P('floor',11.5,2.64,0,3.4,.16,3.2,'steel',0x86a6af,posts);p.mesh.rotation.x=.10;
    for(const x of [10.4,12.5])P('floor',x,.66,.7,1.3,.14,.45,'wood',0xb89a6c,posts);
    path(11.6,0,4.3,3.8);break;
   }
  }
 }
 // Furnished structures with true below-grade coordinates and independent load-bearing slabs.
 function furniture(kind,x,y,z,support,color=0x8ba6a5){
  const F=(dx,dy,dz,w,h,d,mat,col,links=support)=>{const p=P('wall',x+dx,y+dy,z+dz,w,h,d,mat,col,links);p.scenery=true;return p};
  const legs=(w,d,h,col=0x7f7970)=>{const a=[];for(const dx of [-w/2+.08,w/2-.08])for(const dz of [-d/2+.08,d/2-.08])a.push(F(dx,h/2,dz,.10,h,.10,'wood',col));return a};
  const desk=()=>{const a=legs(1.45,.72,.67);const top=F(0,.71,0,1.52,.10,.80,'wood',0xb38b60,a);F(.34,.82,-.18,.38,.12,.27,'steel',0x344650,[top]);F(.34,1.05,-.23,.49,.34,.065,'glass',0x78b1c4,[top]);return top};
  if(kind==='office'||kind==='lab'){const p=desk();F(-.42,.82,.08,.28,.10,.23,'wood',0xede6d1,[p]);}
  else if(kind==='bed'){const base=F(0,.19,0,1.65,.38,2.14,'wood',0x88644c);const mattress=F(0,.47,0,1.61,.18,2.02,'wood',0xe8dec7,[base]);F(0,.63,-.67,1.36,.13,.47,'wood',0xf7f0e4,[mattress]);F(0,.76,-1.04,1.65,.76,.12,'wood',0x9e7452,[base]);}
  else if(kind==='sofa'||kind==='bench'){const a=F(0,.24,0,1.80,.48,.76,'wood',color);F(0,.72,-.32,1.80,.58,.16,'wood',color,[a]);if(kind==='sofa')for(const sign of [-1,1])F(sign*.83,.59,0,.15,.28,.76,'wood',color,[a]);}
  else if(kind==='shelf'||kind==='rack'||kind==='server'){const h=kind==='server'?2.05:1.78,w=kind==='server'?.82:1.20,d=kind==='server'?.85:.46,mat=kind==='shelf'?'wood':'steel';
   const ends=[];for(const sign of [-1,1])ends.push(F(sign*(w/2-.055),h/2,0,.11,h,d,mat,color));
   for(let i=0;i<4;i++){const sh=F(0,.10+i*(h-.15)/3,0,w,.10,d,mat,color,ends);if(i<3)for(let j=0;j<2;j++)F((j-.5)*w*.39,.29+i*(h-.15)/3,0,w*.32,.27,d*.72,kind==='server'?'steel':'wood',kind==='server'?0x3d515c:[0xb65b4c,0x669db2,0xd4be73][(i+j)%3],[sh]);}
  }
  else if(kind==='table'||kind==='class'){const w=kind==='class'?1.10:1.65,d=kind==='class'?.60:.94,a=legs(w,d,.69);F(0,.73,0,w,.09,d,'wood',color,a);}
  else if(kind==='chair'){const a=legs(.48,.48,.42,0x636e70);const seat=F(0,.46,0,.50,.08,.50,'wood',color,a);F(0,.73,-.22,.48,.48,.10,'wood',color,[seat]);}
  else if(kind==='kitchen'||kind==='counter'){const base=F(0,.44,0,2.1,.88,.64,'wood',color);const top=F(0,.91,0,2.18,.10,.70,'steel',0xd2d5cc,[base]);F(.64,1.0,0,.52,.06,.42,'steel',0x6f888f,[top]);F(-.65,1.05,-.12,.45,.18,.29,'wood',0xaebcca,[top]);}
  else if(kind==='machine'){const base=F(0,.32,0,1.65,.64,1.10,'steel',0x6c8588);F(-.32,.99,0,.86,.70,1.02,'steel',color,[base]);F(.49,.82,0,.64,.36,.90,'steel',0xb1bfc0,[base]);F(-.30,1.39,.42,.48,.11,.13,'glass',0x71c8d6,[base]);}
  else if(kind==='crate'){const base=F(0,.36,0,.90,.72,.82,'wood',0xc39a66);F(0,.82,0,.83,.20,.78,'wood',0xa97a4f,[base]);}
  else if(kind==='locker'){const a=F(0,.91,0,1.05,1.82,.46,'steel',color);for(const dx of [-.34,0,.34])F(dx,.94,.24,.30,1.70,.045,'steel',0x9db3b7,[a]);}
  else if(kind==='display'){const a=F(0,.38,0,1.28,.76,.90,'wood',color);F(0,1.02,0,1.18,.51,.80,'glass',0x98cbd4,[a]);}
 }
 function furnishLevel(x,y,z,w,d,support,kind,f=0,dense=false){
  const rows=Math.min(dense?3:2,Math.max(1,Math.floor(d/4))),cols=Math.min(dense?5:2,Math.max(1,Math.floor(w/4)));
  const schemes={
   home:['sofa','table','bed','kitchen','shelf','chair'],hotel:['bed','shelf','chair','office'],office:['office','chair','shelf','sofa'],
   school:['class','chair','shelf','class'],shop:['counter','display','shelf','counter'],hospital:['bed','locker','lab','chair'],
   factory:['machine','rack','crate','machine'],library:['shelf','table','shelf','chair'],server:['server','server','rack','lab'],
   theater:['bench','bench','bench','bench'],station:['bench','counter','locker','bench'],parking:['crate','locker','machine','crate'],
   storage:['rack','crate','rack','crate'],sports:['locker','bench','locker','bench']
  };
  const list=schemes[kind]||schemes.office;
  for(let a=0;a<cols;a++)for(let b=0;b<rows;b++){
   const xx=x+(a+.5-cols/2)*w/(cols+0.3),zz=z+(b+.5-rows/2)*d/(rows+.3);
   const type=list[(a+b*cols+f)%list.length];
   furniture(type,xx,y,zz,support,[0x7397aa,0xb28a68,0x83a88d,0xc49f71][(a+b+f)%4]);
  }
 }
 function slabTiles(x,y,z,w,d,links,color=0xc8c7ba,root=false,step=5.5,voidSpace=null){
  const nx=Math.max(1,Math.ceil(w/step)),nz=Math.max(1,Math.ceil(d/step)),tiles=[];
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
   const xx=x+(i+.5-nx/2)*w/nx,zz=z+(j+.5-nz/2)*d/nz;
   if(voidSpace&&Math.abs(xx-x)<voidSpace[0]/2&&Math.abs(zz-z)<voidSpace[1]/2)continue;
   const a=P('floor',xx,y,zz,w/nx-.018,.30,d/nz-.018,'concrete',color,links,root);a.isFrameDeck=true;a.walkFloor=true;tiles.push(a);
  }
  return tiles;
 }
 function complex(x,z,w,d,above,below,kind,skin,accent,options={}){
  group++;plotCount++;
  const h=options.h||3.25,bh=3.20,base=-below*bh,step=options.span||5.5;
  if(below&&basementUpgrade){registerPit(x,z,w+.22,d+.22,below);}
  else if(below){
   const extent={minX:x-w/2-5,maxX:x+w/2+5,minZ:z-d/2-5,maxZ:z+d/2+5,depth:below*bh+.34};
   if(!excavation)excavation=extent;else{excavation.minX=Math.min(extent.minX,excavation.minX);excavation.maxX=Math.max(extent.maxX,excavation.maxX);excavation.minZ=Math.min(extent.minZ,excavation.minZ);excavation.maxZ=Math.max(extent.maxZ,excavation.maxZ);excavation.depth=Math.max(extent.depth,excavation.depth)}
  }
  const foundation=slabTiles(x,base-.19,z,w,d,[],0x989b95,true,step);
  let belowDeck=foundation,topDeck=foundation;
  for(let f=-below;f<above;f++){
   const y=f<0?f*bh:f*h,fh=f<0?bh:h;
   const nx=Math.max(2,Math.ceil(w/step)),nz=Math.max(2,Math.ceil(d/step)),posts=[];
   for(let a=0;a<=nx;a++)for(let b=0;b<=nz;b++){
    if(a>0&&a<nx&&b>0&&b<nz&&options.atrium&&Math.abs(a-nx/2)<1&&Math.abs(b-nz/2)<1)continue;
    const xx=x+(a/nx-.5)*(w-.50),zz=z+(b/nz-.5)*(d-.50);
    const p=post(xx,zz,y-.04,fh,.38+(above>6?.12:0),'concrete',f<0?0xa0aaa4:0xc3c6bc,belowDeck,false);posts.push(p);
   }
   for(let side=0;side<4;side++){
    const len=side%2?d:w,n=Math.ceil(len/(options.bay||3.4));
    for(let j=0;j<n;j++){
     const u=(j+.5-n/2)*len/n,xx=x+(side===1?w/2:side===3?-w/2:u),zz=z+(side===0?d/2:side===2?-d/2:u);
     const links=posts.slice().sort((a,b)=>a.mesh.position.distanceToSquared(new THREE.Vector3(xx,y,zz))-b.mesh.position.distanceToSquared(new THREE.Vector3(xx,y,zz))).slice(0,3);
     if(f<0){panel(xx,zz,y-.035,len/n-.02,fh-.12,side,'concrete',f===-1?0x9ba9a4:0xb8b9a8,links,'solid','plaster');}
     else if(options.open&&side===0&&f===0&&j%2===0){P('beam',xx,y+fh-.28,zz,len/n-.03,.46,.35,'steel',accent,links)}
     else {
      // Glass bands, stone piers, and distinct ground-floor entrances.
      const type=f===0&&side===0&&j===(basementUpgrade?entranceBay(n,len,nx%2===0):Math.floor(n/2))?'door':options.glass?'shop':kind==='factory'&&side===0?'garage':f%3===2?'wide':options.facade||'window';
      panel(xx,zz,y-.03,len/n-.018,fh-.07,side,options.mat||'concrete',f%3===1?new THREE.Color(skin).multiplyScalar(.92).getHex():skin,links,type,options.tex||'plaster',accent);
     }
    }
   }
   // Independent rooms: circulation corridor, paired rooms, and interior partitions.
   const roomKind=f<0?(options.basementKinds?.[f+below]||'storage'):kind;
   if(!['parking','factory','theater','station'].includes(roomKind)){
    const divisions=Math.min(4,Math.max(1,Math.floor(w/5)));
    for(let j=1;j<divisions;j++){
     const xx=x+(j/divisions-.5)*w;
     for(const sign of [-1,1])P('wall',xx,y+fh*.44,z+sign*d*.32,.14,fh*.89,d*.32,'concrete',f<0?0xc1c8b6:0xede4d4,belowDeck);
    }
    for(const sign of [-1,1])for(let j=0;j<divisions;j++){
     const xx=x+(j+.5-divisions/2)*w/divisions;
     P('wall',xx-w/divisions*.32,y+fh*.44,z+sign*d*.18,w/divisions*.36,fh*.89,.12,'concrete',0xd8d8cd,belowDeck);
    }
   }
   furnishLevel(x,y+.02,z,w*.83,d*.81,belowDeck,roomKind,f+below,true);
   if(f<0&&roomKind==='parking'){
    for(let j=0;j<Math.min(4,Math.floor(w/4));j++){
     const xx=x+(j+.5-Math.min(4,Math.floor(w/4))/2)*3.6;
     const body=P('wall',xx,y+.54,z-d*.29,1.72,.58,3.25,'steel',[0x739bab,0xb8644f,0xdbb96b,0x99aaa1][j],belowDeck);
     P('wall',xx,y+1.05,z-d*.29,1.40,.49,1.75,'glass',0x87b7c4,[body],false,null,'glass');
     for(const sx of [-1,1])for(const sz of [-1,1]){const wh=P('wall',xx+sx*.85,y+.31,z-d*.29+sz*.96,.61,.26,.61,'steel',0x33393d,[body],false,CYL);wh.mesh.rotation.z=PI/2;}
    }
   }
   // Service stair flight against a wall, with each tread a separate member.
   const stairsX=x+w*.37,stairsZ=z-d*.32;
   const stringers=[];for(const side of [-1,1])stringers.push(beamBetween([stairsX+side*.40,y+.02,stairsZ-.23],[stairsX+side*.40,y+fh-.12,stairsZ+2.48],.25,'steel',0x7f8987,belowDeck));
   for(let j=0;j<9;j++){const yy=y+.14+(j+1)*(fh-.20)/9,zz=stairsZ+j*.28;
    P('floor',stairsX,yy,zz,1.20,.20,.32,'concrete',0xb2b7af,stringers).walkStair=true;}
   const yy=y+fh-.15;
   topDeck=slabTiles(x,yy,z,w,d,posts,accent,false,step,options.atrium&&f>=0&&f<above-1?[w*.25,d*.27]:null);
   belowDeck=topDeck;
  }
  if(options.roof==='gable')roof(x,z,above*h,w,d,Math.min(3.4,w*.21),accent,topDeck,options.mat||'wood',skin);
  else {
   for(const side of [-1,1]){P('wall',x,above*h+.27,z+side*d/2,w,.54,.18,'concrete',accent,topDeck);P('wall',x+side*w/2,above*h+.27,z,.18,.54,d,'concrete',accent,topDeck);}
   for(let i=0;i<Math.min(4,Math.ceil(w/7));i++){
    const xx=x+(i+.5-Math.min(4,Math.ceil(w/7))/2)*3.0;
    const p=P('wall',xx,above*h+.65,z-d*.28,1.85,1.12,1.24,'steel',0x82979d,topDeck,false,null,'metal');
    P('beam',xx,above*h+1.22,z-d*.28,1.5,.10,.12,'steel',0x596f77,[p]);
   }
  }
  if(options.label)sign(x,above*h-.65,z+d/2+.13,Math.min(w*.70,9),.64,topDeck,options.label,'#345465');
  return {deck:topDeck,top:above*h};
 }
 // New city districts are laid out as complete blocks, with streets between plots.
 let cityGrowthLevel=-1;
 function cityPlan(index){
  const n=Math.max(0,index-80);
  const count=index>=230?Math.min(49,44+Math.floor((index-230)/12)):index>=200?28+Math.floor((index-200)*16/29):n<=11?4+Math.ceil(n*12/11):16+Math.floor((n-11)/10);
  const cols=Math.ceil(Math.sqrt(count)),rows=Math.ceil(count/cols);
  return {count,cols,rows,spacing:index>=200?Math.min(29,25+(index-200)*.065):19+n*.045};
 }
 function cityDistrict(cfg){
  const plan=cityGrowthLevel>=80?cityPlan(cityGrowthLevel):{cols:cfg.cols,rows:cfg.rows,spacing:cfg.spacing||19,count:cfg.cols*cfg.rows};
  const {cols,rows,spacing,count}=plan,width=cols*spacing+6,depth=rows*spacing+6;
  for(let col=0;col<=cols;col++)roadX((col-cols/2)*spacing,depth);
  for(let row=0;row<=rows;row++)roadZ((row-rows/2)*spacing,width);
  for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
   const n=row*cols+col;if(n>=count)continue;const x=(col-(cols-1)/2)*spacing,z=(row-(rows-1)/2)*spacing;
   const kind=cfg.plots[n%cfg.plots.length],c=[0xe3cbb3,0xc2d7d7,0xd8c69f,0xc5d3bc,0xd6bcb0][n%5],accent=[0x597d91,0x9c6554,0x527c72,0x858a9d][(n+row)%4];
   if(kind==='home'){home(x-3.6,z,5.7,5.4,1+n%2,c,accent,{porch:false,interior:false,rise:1.1});home(x+3.6,z,5.2,4.8,1,c,0x865a50,{porch:false,interior:false});garden(x,z+4,7,2);}
   else if(kind==='shops'){retail(x,z-2,12,6,2,c,accent,['MARKET','BOOKS','CAFE','MALL'][n%4],{h:3.0});parking(x,z+4,12,2.7);car(x-3,z+4,accent);}
   else if(kind==='apart'){apartment(x,z,10.5,7,3+(n%3),c,accent);garden(x,z+5,10,2);}
   else if(kind==='office'){tower(x,z,8.5,8,6+(n%4),c,accent,n%2?'step':'blade');path(x,z+5,9,2);}
   else if(kind==='factory'){industrial(x,z,12,8,4,c,accent,n%2?'saw':'arch','WORKS');parking(x,z+5,10,2.4);}
   else if(kind==='school'){flatShell(x,z-1,12,6,2,3,c,accent,{parapet:true,facade:()=> 'wide'});court(x,z+5,11,3);}
   else if(kind==='station'){foldedStation(x,z,12,5);path(x,z+4,11,2);}
   else if(kind==='park'){lawn(x,z,13,13);path(x,z,12,1.5);path(x,z,1.5,12);for(const dx of [-4,4])for(const dz of [-4,4])tree(x+dx,z+dz,1.1);garden(x,z+3,4,2);}
   else if(kind==='water'){water(x,z,12,12);path(x,z+7,12,1.5);}
   else if(kind==='hotel'){apartment(x,z,11,8,5+n%3,c,accent,'hotel');parking(x,z+6,11,2.5);}
   else if(kind==='market'){arcade(x,z,13,6,3.2,c,accent,'market');retail(x,z-5,9,3.4,1,c,accent,'FOOD');}
   else if(kind==='arena'){ring(x,z,6,2,c,accent,'arena');path(x,z+7,12,1.5);}
   else if(kind==='museum'){flatShell(x,z,12,9,2,3.8,c,accent,{parapet:true,facade:()=> 'glass'});garden(x,z+6,9,2);}
   else if(kind==='garage'){flatShell(x,z,11,9,3,2.7,c,accent,{core:true,facade:()=> 'open'});parking(x,z+6,11,2.3);}
   else if(kind==='tower'){tower(x,z,9,9,10+n%5,0x86b9ce,accent,n%2?'step':'blade');}
   else if(kind==='plaza'){path(x,z,13,13);garden(x-4,z-4,4,3);garden(x+4,z+4,4,3);D(x,.6,z,1.2,1.2,1.2,0xb8a481,SPHERE);}
   else if(kind==='tank'){tank(x-3,z,1.7,6.2,c);tank(x+3,z,2.1,8.2,accent);industrial(x,z+5,10,3.4,2.8,c,accent,'gable','PUMP');}
   else if(kind==='wheel'){observationWheel(x,z,5.7);path(x,z+6,12,2);}
   else if(kind==='green'){greenhouse(x,z,12,7,2.8);garden(x,z+5,12,2);}
   else if(kind==='air'){airportControl(x-3,z-3);industrial(x+2,z+3,9,5,3.5,c,accent,'arch','AIR');}
   else if(kind==='light'){lighthouse(x,z,1.8,10,0xf3eee4,0xbc5344);garden(x,z+5,10,2);}
   else if(kind==='solar'){solarYard(x,z);}
   else if(kind==='observatory'){observatory(x,z,4.2);}
   else if(kind==='wind'){windmill(x,z);garden(x,z+5,8,2);}
   else if(kind==='glass'){glassPavilion(x,z,10,6);path(x,z+5,10,2);}
   else if(kind==='lodge'){aFrame(x-3,z,5,6,c,accent);aFrame(x+3,z,5,6,c,0x6b8190);}
   else if(kind==='waterworks'){raisedWaterTower(x-3,z,1.6,7,accent);tank(x+3,z,1.8,4,c);}
   else if(kind==='expressway'){bridge(x,z,18,6,0x718e9e,'arch');parking(x,z-7,15,3);path(x,z+6,16,2);}
   else if(kind==='transit'){foldedStation(x,z-4,17,7);bridge(x,z+4,16,4,0x768d98,'arch');parking(x,z+8,15,2);}
   else if(kind==='twintower'){skyBridgeTowers(x,z);}
   else if(kind==='warehouse'){industrial(x,z,17,12,5,c,accent,'saw','LOGISTICS');cargoStack(x-5,z+8,[0x658b9b,0xb96a51,0xc9a461],2);}
   else if(kind==='civic'){flatShell(x,z-1,16,10,4,3.6,c,accent,{parapet:true,core:true,facade:()=> 'wide',interior:'office'});path(x,z+7,16,3);}
   else if(kind==='superblock'){apartment(x-5.5,z,9,11,6,c,accent);apartment(x+5.5,z,9,11,7,c,0x729a98);garden(x,z+8,18,2);}
   else if(kind==='yard'){cargoStack(x-2,z-2,[0xb86952,0x6494a9,0xd9b755],2);industrial(x,z+4,11,4,3,c,accent,'gable','DEPOT');}
   lamp(x-spacing*.38,z+spacing*.38);
   if(kind!=='park'&&kind!=='water')tree(x+spacing*.35,z+spacing*.34,.9);
  }
 }
 const entry=(name,description,build)=>({name,description,build});
 const stages=[
 entry('赤い屋根の地下倉庫付き住宅','二階建ての木造住宅。地下倉庫と室内の家具まで解体。',()=>{lawn(0,0,17,15);home(0,0,3.9,3.0,1,0xf2dfb8,0xb54b36,{h:2.15,rise:.85,porch:false,interior:false,bays:[2,1,1,1]});path(0,3.7,1.1,4.5);garden(-4,2.5,4,2);tree(5,-3,.9);fence(0,-5.4,13);roadZ(7,20)}),
 entry('庭付きの和風平屋','深い青の切妻屋根と縁側、庭石と植栽。',()=>{lawn(0,0,23,20);home(0,0,7.8,5.4,1,0xf5e7cf,0x3d6274,{rise:1.15,veranda:true,porch:false});path(1,6,1.3,5);garden(-5,4,5,3);tree(6,-5,1.3);tree(-7,-4,.9,2);fence(0,-8,19);roadZ(10,26)}),
 entry('赤レンガの小さな工房','レンガの外壁と大きな搬入口。',()=>{industrial(0,0,7.0,5.4,3.1,0xa95943,0x75828a,'brick','ATELIER');parking(0,5.2,8,2.6);car(3.1,5.2,0x527d9d);roadZ(8.3,25);tree(-6,-4,.9,3)}),
 entry('海辺のカフェ','緑の庇、ガラス窓、海沿いのテラス。',()=>{retail(0,0,8.8,5.8,1,0xf4dbac,0x398b76,'SEA  CAFE');path(0,4.8,10,3.4);for(const x of [-3,0,3]){D(x,.56,4.7,.95,.10,.95,0xb38455,CYL);D(x,.30,4.7,.13,.60,.13,0x766958);D(x,1.65,4.7,1.9,.20,1.9,0xe3b86b,CONE)}water(-17,0,12,30);tree(-7,0,1.0);roadZ(-7,26)}),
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
 entry('大都市再開発・中央地区','住宅、商店、工場、橋、広場、劇場、高層塔が一つの街に。',()=>{roadX(-8,62);roadX(8,62);roadZ(-8,62);roadZ(8,62);home(-19,-19,7,5,2,0xe7ceb1,0x517b92,{chimney:true});retail(0,-19,10,6,2,0xf0d9af,0x3c8e7c,'GRAND  CAFE');industrial(19,-19,11,7,4,0xa96149,0x6a8594,'saw','WORKS');apartment(-19,0,10,6.5,5,0xe6c8a8,0x9c6955);ring(0,0,6,2,0xe4eced,0x5695b2,'dome');tower(19,0,8,7,11,0x80b7d2,0x47728a,'blade');arcade(-19,19,11,5.5,3,0xe4bb6d,0x54817d,'market');sails(0,19,11,7,0xf1e8d8,0x8db0be);lattice(19,19,3.4,8,0x947956,0x705d4e);for(const x of [-13,13])for(const z of [-13,13])tree(x,z,1.3);for(const x of [-5,5])lamp(x,12);parking(-23,12,6,3);car(-22,12,0x538ba8)}),
 entry('湖畔の高床集落','水辺に浮かぶ三つの高床住宅と木の通路。',()=>{water(0,0,34,27);stiltCabin(-8,-3,5.8,4.5,0xf2dfb6,0x397e88);stiltCabin(0,2,6.2,4.8,0xd4e3c2,0xaf6549);stiltCabin(8,-4,6,4.6,0xe3c4a4,0x567d91);path(0,9,25,2);lawn(0,14,34,5);for(const x of [-12,-4,4,12])tree(x,14,1.1)}),
 entry('青い給水塔の浄水場','高い水タンク、配管、浄水棟、沈殿池。',()=>{raisedWaterTower(0,-3,2.7,10,0x5b9cb5);industrial(-8,2,8,6,3.3,0xe0e4d8,0x52899b,'gable','WATER');tank(7,-4,1.65,5,0xc0c9c6);water(8,5,8,5);path(0,8,24,2);roadZ(12,34);tree(-11,-7,1.1)}),
 entry('山岳の巨大電波観測所','傾いたパラボラと観測機械棟。',()=>{radioDish(0,0,7.2,.44);flatShell(-10,5,7,4.6,2,2.8,0xd8dcd1,0x6d8896,{parapet:true,facade:()=> 'wide'});path(0,10,25,4);lawn(0,0,36,32,0x9fac8b);for(const [x,z] of [[-13,-10],[11,-8],[13,5]])tree(x,z,1.8,2);roadZ(15,40)}),
 entry('穀物サイロの積み込み施設','色違いの大型サイロ、搬送用の架橋、穀物倉庫。',()=>{const a=tank(-6,-5,2.0,10.1,0xd0d5ca),b=tank(0,-5,2.2,12.0,0xa2b9b9),c=tank(6,-5,2.1,9.7,0xe2c783);const shed=industrial(0,4,15,7,4.7,0xbdc5bd,0x7f9aa1,'saw','GRAIN');beamBetween([-6,9.7,-5],[0,11.7,-5],.6,'steel',0x6d8b96,[a,b]);beamBetween([0,11.7,-5],[6,9.3,-5],.6,'steel',0x6d8b96,[b,c]);beamBetween([0,8,-5],[0,5.5,1],.48,'steel',0x8a9ea0,[b,shed.deck]);roadZ(11,40);parking(-10,8,5,2.6);car(-10,8,0xe1ba63)}),
 entry('色とりどりの貨物ターミナル','コンテナの山、門型クレーン、海沿いの物流倉庫。',()=>{cargoStack(-9,-4,[0xb95b45,0x5087a0,0xd0a94d,0x769c76],3);cargoStack(8,4,[0x659ab1,0xd3c073,0xa75e50,0x9bb8b7],4);portalCrane(0,0,18,10,0xd9a340);industrial(-10,7,10,6,3.8,0xd6dbd1,0x6b8d9c,'arch','CARGO');water(19,0,10,38);roadZ(-13,40);parking(0,12,12,3);car(2,12,0x7a9f9a)}),
 entry('雪山の三角屋根ロッジ','急勾配のAフレーム屋根、三角窓、雪の斜面。',()=>{lawn(0,0,34,30,0xe5e8e1);aFrame(-7,-2,8.0,8.8,0xb79169,0x677887);aFrame(6,-3,6.8,7.5,0xe3cfae,0x9a6554);home(5,7,5.2,4.2,1,0xddcfb7,0x526e79,{porch:false,interior:false});path(0,12,22,3);for(const [x,z] of [[-12,-8],[0,-10],[12,-8],[-12,6]]){D(x,.9,z,.2,1.8,.2,0x735747,CYL);D(x,2.7,z,2.1,3.5,2.1,0x63836e,CONE);D(x,3.5,z,1.4,2.2,1.4,0xdde9df,CONE)}}),
 entry('双塔の石造大聖堂風ホール','長い身廊、二つの尖塔、色ガラスの丸窓と控え柱。',()=>{cathedral(0,0);path(0,12,17,6);garden(-9,7,4,4);garden(9,7,4,4);tree(-12,-4,1.4,3);tree(12,-4,1.4);roadZ(17,40);lamp(-7,13);lamp(7,13)}),
 entry('折り紙屋根の鉄道駅','山折りの屋根が連なる開放的な駅と低層駅舎。',()=>{foldedStation(0,0,23,7);flatShell(-8,7,7,4,2,2.6,0xe4d8bc,0x739baa,{parapet:true,facade:()=> 'wide'});for(const z of [-5.5,-6.6,-8.5,-9.6])D(0,.08,z,32,.10,.08,0x555e65);for(let j=-15;j<16;j++)D(j,.045,-7.55,.13,.08,4.6,0x9b8c71);roadZ(12,38);tree(12,7,1.2);lamp(9,6)}),
 entry('空中に突き出す美術館','高さの異なる箱型展示室、中央の太い支持柱。',()=>{cantileverGallery(0,0);path(0,0,25,23);water(-10,0,3.2,11);garden(10,6,3.6,5);D(-7,.8,7,1.3,1.6,1.3,0xd1a15e,SPHERE);tree(11,-8,1.2);roadZ(14,36)}),
 entry('海洋水族館の巨大円筒水槽','円筒のガラス水槽、アーチ屋根の展示通路、受付棟。',()=>{aquariumTank(0,-2,5.8,6.0);aquariumTank(10,-3,2.7,4.3);arcade(-10,3,8,5,3.0,0xc6e0e2,0x4c899e,'station');retail(3,8,9,5,1,0xe3e9da,0x4d9bb0,'AQUARIUM');water(0,-12,35,6);path(0,3,24,5);roadZ(13,40);tree(13,7,1.2)}),
 entry('大型ウォーターパーク','らせん滑り台、高いプール塔、カラフルな施設。',()=>{slideTower(-4,0);water(-4,5,9,6);water(7,0,8,11);retail(6,-9,10,5,1,0xf1d7a6,0x55a5aa,'SPLASH');path(0,0,25,23);for(const x of [-10,10])for(const z of [-5,5]){D(x,1.1,z,.12,2.2,.12,0x967d52);D(x,2.1,z,2.1,.34,2.1,0xe9bc59,CONE)}roadZ(14,36)}),
 entry('屋根付きサッカー競技場','長方形のピッチ、段々の観客席、照明塔と観客用大屋根。',()=>{rectangularStadium(0,0);path(0,14,27,3);retail(-8,-14,8,4,1,0xe6d8b9,0x537e9d,'TICKETS');parking(6,-14,11,3);roadZ(18,46);for(const x of [-15,15])tree(x,3,1.4)}),
 entry('湖畔の遊園地','大観覧車、ガラスの入園口、色付き屋台。',()=>{observationWheel(0,-2,8.0);arcade(-10,6,9,5,2.9,0xe2b75f,0x598f96,'market');retail(9,6,7,5,1,0xf1dfb5,0xb86e55,'PARK');water(0,-14,36,7);path(0,8,28,6);garden(0,4,5,3);for(const x of [-14,14])tree(x,-4,1.3);roadZ(14,40)}),
 entry('国際空港のターミナル','航空管制塔、巨大な格納庫、長いガラスの搭乗棟。',()=>{airportControl(-13,-7);industrial(11,-8,15,11,5.0,0xc2d4d7,0x6899aa,'arch','HANGAR');foldedStation(0,6,25,7.5);flatShell(-3,13,17,5.8,2,3.5,0xdce4dd,0x6a9bb0,{mat:'steel',parapet:true,facade:()=> 'shop'});D(0,.018,-19,54,.05,6.5,0x626c70);for(let x=-24;x<24;x+=4)D(x,.05,-19,2.2,.02,.10,0xf0ebd6);roadZ(19,52);parking(15,14,10,4);car(15,14,0xb1a16b)}),
 entry('波打つ大屋根の会議場','四本の高い柱と曲面の布風屋根、大きな広場。',()=>{tensileHall(0,0,21,16);flatShell(-13,5,7,5,2,3.1,0xe6ddd0,0x7fadb3,{mat:'steel',parapet:true,facade:()=> 'glass'});path(0,0,38,30);water(0,14,12,3);garden(-12,12,4,3);garden(12,12,4,3);roadZ(18,45)}),
 entry('朱色の大山門と回廊','朱塗りの門、緑の瓦、左右の木造回廊と池の庭。',()=>{ceremonialGate(0,2);home(-9,-5,6,7,1,0xe8d8b6,0x456d69,{porch:false,veranda:true,interior:false});home(9,-5,6,7,1,0xe8d8b6,0x456d69,{porch:false,veranda:true,interior:false});lawn(0,0,32,29,0x99b57d);path(0,4,4,18);water(-8,5,5,4);garden(8,6,5,4);fence(0,-12,26);for(const [x,z] of [[-13,-2],[13,-3],[-6,11],[6,11]])tree(x,z,1.5,3)}),
 entry('太陽光と研究棟のエネルギー基地','広い太陽光パネル畑、ガラス研究棟、青い貯蔵タンク。',()=>{solarYard(-6,-4);cantileverGallery(11,-4);tank(10,10,1.6,4.3,0x8db5be);retail(-6,11,12,5,1,0xe2e3d4,0x5f9696,'LAB');roadZ(17,46);roadX(2,34);parking(8,15,8,3);car(7,15,0x6a8fa1);tree(-17,10,1.2)}),
 entry('空中庭園のツインタワー','異なる高さのガラス塔、空中連絡橋、街の庭園。',()=>{skyBridgeTowers(0,-2);retail(-10,10,9,5,1,0xe7d7b9,0x4f9998,'GARDEN');path(0,7,27,7);water(10,8,5,4);roadZ(15,40);for(const x of [-14,14])tree(x,-6,1.2)}),
 entry('運河に囲まれた水上都市','運河を挟む高床住宅、アーチ橋、ホテル、商店街。',()=>{water(0,0,10,52);bridge(0,0,18,5,0x718e9e,'arch');stiltCabin(-10,-12,6,4.8,0xf2d7b0,0x4d8595);stiltCabin(10,-12,6,5,0xe5c0a6,0xa75f4d);crescent(-13,14);retail(13,12,10,8,2,0xe4e6ce,0x518d8d,'CANAL');roadX(-20,49);roadX(20,49);path(-13,0,6,5);path(13,0,6,5);for(const x of [-17,17])for(const z of [-18,5,19])tree(x,z,1.15)}),
 entry('巨大都市・港湾と空港の再開発','管制塔、格納庫、物流ヤード、観覧車、ホテル、高層塔、浄水場と駅。',()=>{roadX(-10,74);roadX(10,74);roadZ(-10,74);roadZ(10,74);airportControl(-25,-23);industrial(0,-25,13,9,4.8,0xc4d6d5,0x658b9a,'arch','AIR');cargoStack(24,-24,[0xb86952,0x6494a9,0xd9b755],4);portalCrane(24,-17,12,8,0xd6a44c);observationWheel(-25,0,7.5);tower(0,0,8.2,7.4,12,0x80b7cb,0x527f94,'step');apartment(25,0,10,7,6,0xe3c9a4,0x749a9e,'hotel');raisedWaterTower(-25,24,2.8,10,0x5495aa);foldedStation(0,23,15,7);aquariumTank(25,24,5.0,5.3);water(35,0,9,74);parking(-24,12,8,3);car(-24,12,0xe0b963);for(const x of [-16,16])for(const z of [-16,16])tree(x,z,1.4);garden(0,15,6,3)})
,
 entry('地下二階の市庁舎','地上5階・地下2階。執務室、窓口、会議室、文書保管庫。',()=>{complex(0,0,24,18,5,2,'office',0xe4ddc6,0x839a98,{label:'CITY HALL',basementKinds:['storage','parking'],span:6.2});}),
 entry('総合医療センター','地上6階の病棟と診療棟。病室・診察机・地下設備と駐車場。',()=>{complex(0,0,30,19,6,2,'hospital',0xe8e5d8,0x76a6a8,{label:'MEDICAL CENTER',glass:true,basementKinds:['factory','parking'],span:6.8,h:3.5});}),
 entry('地下ライブホールと劇場','観客席、舞台裏の倉庫、地下リハーサル室。',()=>{complex(0,0,27,23,2,1,'theater',0xc8af96,0x8b5e55,{label:'GRAND THEATRE',h:5.0,atrium:true,basementKinds:['storage'],span:6.3});}),
 entry('三層地下鉄ターミナル','地下3層の駅ビル。改札階、待合室、設備区画と地上オフィス。',()=>{complex(0,0,40,19,3,3,'station',0xdce3db,0x63949d,{label:'METRO TERMINAL',h:3.8,glass:true,basementKinds:['factory','station','shop'],span:7.5});}),
 entry('大型立体物流センター','4階建ての大規模倉庫。パレット、棚、荷捌き場と地下機械室。',()=>{complex(0,0,38,26,4,1,'factory',0xc8d5d2,0x678da0,{label:'LOGISTICS',h:4.5,open:true,mat:'steel',tex:'metal',basementKinds:['factory'],span:7.5,bay:4.5});}),
 entry('高級グランドホテル','地上8階の客室とロビー、地下2階のサービス設備。ベッドや家具付き。',()=>{complex(0,0,24,20,8,2,'hotel',0xe5cbb1,0x9b745b,{label:'GRAND HOTEL',basementKinds:['storage','parking'],span:6.2,facade:'wide'});}),
 entry('吹き抜けの中央図書館','地上4階の本棚と閲覧室、中央アトリウム、地下書庫。',()=>{complex(0,0,30,24,4,2,'library',0xd9d4c2,0x6a9b99,{label:'CENTRAL LIBRARY',atrium:true,glass:true,basementKinds:['storage','library'],span:7,h:3.8});}),
 entry('地下設備を備えたデータセンター','機器ラック、サーバー室、地下電源設備と冷却機械室。',()=>{complex(0,0,32,23,4,2,'server',0xb9c8ce,0x4b7387,{label:'DATA CAMPUS',mat:'steel',tex:'metal',facade:'solid',basementKinds:['factory','server'],span:7,h:3.8});}),
 entry('巨大屋内スポーツセンター','体育館を囲む観覧室と地下ロッカー・用具庫。',()=>{complex(0,0,36,28,2,1,'sports',0xd9decf,0x83a59a,{label:'SPORTS ARENA',h:5.0,roof:'gable',atrium:true,basementKinds:['sports'],span:8});}),
 entry('地下食品街の大型百貨店','地上6階の売り場と地下2階の食品売り場、バックヤード。',()=>{complex(0,0,38,29,6,2,'shop',0xe4d6bd,0xae7c58,{label:'DEPARTMENT STORE',glass:true,atrium:true,basementKinds:['storage','shop'],span:7.4,h:3.8});}),
 entry('連絡橋のある超大型複合ビル','二つの高さの異なるオフィス棟と共有の地下階、空中連絡橋。',()=>{const a=complex(-13,0,22,20,8,2,'office',0xa6c8d0,0x658b9b,{glass:true,span:7,basementKinds:['parking','shop']});const b=complex(13,0,21,19,6,2,'hotel',0xd6d7c4,0x8f9f8d,{glass:true,span:7,basementKinds:['storage','station']});group++;const links=[...a.deck,...b.deck];const deck=P('floor',0,18.8,0,5.8,.32,5.2,'concrete',0xaebabb,links);for(const s of [-1,1])P('wall',0,20.15,s*2.6,5.8,2.4,.16,'glass',0x89bac9,[deck],false,null,'glass');P('floor',0,21.45,0,5.8,.26,5.4,'steel',0x6d8997,[deck]);}),
 entry('巨大中央駅・地下都市','全長約50mの駅舎、地下3階の商業・設備フロアと大屋根。',()=>{complex(0,0,52,32,5,3,'station',0xdfe3d7,0x648e9d,{label:'CENTRAL STATION',glass:true,atrium:true,basementKinds:['factory','station','shop'],span:8.5,bay:4.8,h:4.2});})
,
 entry("住宅街・四つの街区","住宅と商店、公園が並ぶ小さな街区。",()=>cityDistrict({"cols":2,"rows":2,"spacing":19,"plots":["home","shops","apart","park"]})),
 entry("駅前の商業地区","駅と商店、集合住宅が囲む交差点。",()=>cityDistrict({"cols":3,"rows":2,"spacing":19,"plots":["station","shops","apart","shops","home","park"]})),
 entry("工業団地の道路網","工場、物流倉庫、駐車場のある工業地区。",()=>cityDistrict({"cols":3,"rows":2,"spacing":19,"plots":["factory","yard","factory","shops","yard","park"]})),
 entry("学園都市の街並み","校舎と住宅、商店、公園のある街。",()=>cityDistrict({"cols":3,"rows":2,"spacing":19,"plots":["school","home","park","apart","shops","school"]})),
 entry("運河沿いの市街地","水辺と道路が交互に並ぶ商業住宅地区。",()=>cityDistrict({"cols":3,"rows":3,"spacing":19,"plots":["home","water","shops","apart","water","office","park","water","station"]})),
 entry("郊外ニュータウン","住宅、集合住宅、学校と商店が広がる九街区。",()=>cityDistrict({"cols":3,"rows":3,"spacing":19,"plots":["home","apart","home","school","park","shops","home","apart","station"]})),
 entry("中心駅と繁華街","駅前の店舗、高層ビル、広場の九街区。",()=>cityDistrict({"cols":3,"rows":3,"spacing":19,"plots":["office","station","shops","shops","park","office","apart","shops","office"]})),
 entry("港湾物流都市","港の水面、倉庫、作業棟を囲む街路。",()=>cityDistrict({"cols":4,"rows":3,"spacing":19,"plots":["yard","factory","yard","water","factory","shops","factory","water","apart","station","park","water"]})),
 entry("大都市の東地区","十二街区に住宅、学校、商店、オフィスが並ぶ。",()=>cityDistrict({"cols":4,"rows":3,"spacing":19,"plots":["home","apart","school","shops","office","park","shops","apart","station","office","home","factory"]})),
 entry("大都市の西地区","高層街と商業施設、工業地帯を含む十二街区。",()=>cityDistrict({"cols":4,"rows":3,"spacing":19,"plots":["office","shops","office","apart","station","park","factory","yard","apart","shops","office","home"]})),
 entry("メトロポリス中央街区","十六街区の道路網と複合都市。",()=>cityDistrict({"cols":4,"rows":4,"spacing":19,"plots":["office","apart","shops","office","home","park","station","shops","factory","office","park","apart","home","shops","school","office"]})),
 entry("巨大都市・全地区再開発","十六街区、住宅・商業・高層・物流・水辺の最終都市。",()=>cityDistrict({"cols":4,"rows":4,"spacing":19,"plots":["home","office","station","water","apart","shops","office","water","school","park","factory","yard","shops","apart","office","factory"]})),
 entry("温泉観光街","6街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":3,"rows":2,"spacing":19,"plots":["hotel","market","home","park","shops","plaza"]})),
 entry("古いレンガ商店街","6街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":3,"rows":2,"spacing":19,"plots":["market","shops","home","museum","plaza","apart"]})),
 entry("競技場周辺の街","6街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":3,"rows":2,"spacing":19,"plots":["arena","garage","shops","hotel","plaza","station"]})),
 entry("研究学園都市","6街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":3,"rows":2,"spacing":19,"plots":["school","museum","office","green","park","apart"]})),
 entry("海辺の観光都市","6街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":3,"rows":2,"spacing":19,"plots":["water","hotel","wheel","market","shops","plaza"]})),
 entry("物流と燃料の工業街","6街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":3,"rows":2,"spacing":19,"plots":["tank","factory","yard","garage","station","shops"]})),
 entry("駅北の住宅地区","9街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":3,"rows":3,"spacing":19,"plots":["station","home","home","apart","school","park","shops","garage","office"]})),
 entry("駅南の飲食街","9街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":3,"rows":3,"spacing":19,"plots":["station","market","shops","hotel","garage","plaza","apart","shops","office"]})),
 entry("文化芸術地区","9街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":3,"rows":3,"spacing":19,"plots":["museum","arena","plaza","market","hotel","park","office","shops","apart"]})),
 entry("新興オフィス地区","9街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":3,"rows":3,"spacing":19,"plots":["tower","office","garage","shops","plaza","office","station","hotel","apart"]})),
 entry("臨海工業都市","9街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":3,"rows":3,"spacing":19,"plots":["water","yard","tank","factory","garage","tank","yard","station","shops"]})),
 entry("植物園と住宅都市","9街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":3,"rows":3,"spacing":19,"plots":["green","park","home","school","apart","shops","museum","green","station"]})),
 entry("環状道路の商業街","12街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":4,"rows":3,"spacing":19,"plots":["shops","garage","market","hotel","plaza","station","office","apart","shops","garage","park","home"]})),
 entry("高層住宅ニュータウン","12街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":4,"rows":3,"spacing":19,"plots":["apart","tower","school","home","park","apart","shops","station","tower","garage","green","apart"]})),
 entry("港町の旧市街","12街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":4,"rows":3,"spacing":19,"plots":["water","market","home","shops","museum","hotel","yard","station","plaza","apart","factory","park"]})),
 entry("巨大観光リゾート","12街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":4,"rows":3,"spacing":19,"plots":["hotel","wheel","water","market","plaza","hotel","arena","garage","green","shops","museum","station"]})),
 entry("都市交通の結節点","12街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":4,"rows":3,"spacing":19,"plots":["station","garage","office","station","shops","plaza","hotel","apart","garage","market","tower","park"]})),
 entry("工場と高層街の境界","12街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":4,"rows":3,"spacing":19,"plots":["factory","yard","tank","office","shops","garage","station","tower","apart","home","park","school"]})),
 entry("西湾再開発地区","12街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":4,"rows":3,"spacing":19,"plots":["water","yard","factory","hotel","shops","plaza","station","garage","tower","apart","museum","park"]})),
 entry("東湾再開発地区","12街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":4,"rows":3,"spacing":19,"plots":["water","hotel","market","wheel","station","office","garage","tower","shops","park","apart","school"]})),
 entry("超高層ビジネス街","16街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":4,"rows":4,"spacing":22,"plots":["tower","office","tower","garage","office","plaza","station","shops","tower","hotel","office","park","tower","shops","apart","garage"]})),
 entry("巨大学園と住宅地区","16街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":4,"rows":4,"spacing":22,"plots":["school","home","apart","park","green","school","museum","shops","station","garage","apart","home","tower","park","shops","school"]})),
 entry("大都市の文化中心部","16街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":4,"rows":4,"spacing":22,"plots":["museum","hotel","arena","plaza","market","station","office","tower","shops","wheel","park","garage","hotel","apart","museum","shops"]})),
 entry("巨大コンテナ港","16街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":4,"rows":4,"spacing":22,"plots":["water","yard","tank","factory","water","yard","garage","station","tank","factory","shops","office","yard","park","apart","hotel"]})),
 entry("海沿いの超高層地区","16街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":4,"rows":4,"spacing":22,"plots":["water","tower","hotel","office","water","plaza","shops","tower","water","station","garage","apart","market","museum","park","tower"]})),
 entry("大都市・中央駅周辺","16街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":4,"rows":4,"spacing":22,"plots":["station","shops","tower","hotel","garage","plaza","office","apart","market","station","tower","shops","home","park","museum","office"]})),
 entry("大都市・住宅環状区","16街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":4,"rows":4,"spacing":22,"plots":["home","apart","school","home","apart","park","shops","garage","school","tower","green","station","home","shops","apart","park"]})),
 entry("大都市・工業環状区","16街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":4,"rows":4,"spacing":22,"plots":["factory","tank","yard","factory","station","garage","shops","office","tank","factory","yard","park","tower","apart","station","shops"]})),
 entry("首都の金融街","16街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":4,"rows":4,"spacing":22,"plots":["tower","tower","office","garage","office","plaza","station","tower","hotel","shops","museum","office","tower","apart","park","tower"]})),
 entry("首都の観光街","16街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":4,"rows":4,"spacing":22,"plots":["hotel","museum","market","wheel","plaza","shops","arena","garage","station","park","hotel","tower","water","apart","market","museum"]})),
 entry("首都の物流・商業街","16街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":4,"rows":4,"spacing":22,"plots":["yard","factory","tank","station","garage","shops","office","market","tower","apart","hotel","plaza","factory","yard","water","shops"]})),
 entry("湾岸メガシティ","16街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":4,"rows":4,"spacing":22,"plots":["water","yard","hotel","tower","water","factory","station","shops","water","market","office","apart","wheel","park","garage","tower"]})),
 entry("複合都市・北区","16街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":4,"rows":4,"spacing":22,"plots":["home","school","apart","tower","shops","park","station","garage","museum","hotel","market","office","factory","yard","green","plaza"]})),
 entry("複合都市・南区","16街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":4,"rows":4,"spacing":22,"plots":["tower","office","hotel","water","station","shops","market","water","arena","garage","apart","park","home","school","factory","yard"]})),
 entry("複合都市・中央区","16街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":4,"rows":4,"spacing":22,"plots":["tower","station","tower","office","market","plaza","shops","hotel","garage","museum","park","tower","apart","school","arena","shops"]})),
 entry("最終巨大都市・第一工区","16街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":4,"rows":4,"spacing":22,"plots":["tower","office","shops","station","hotel","garage","apart","park","factory","yard","tank","shops","school","home","museum","plaza"]})),
 entry("最終巨大都市・第二工区","16街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":4,"rows":4,"spacing":22,"plots":["water","tower","market","hotel","yard","station","garage","shops","factory","tank","office","tower","apart","green","park","arena"]})),
 entry("最終巨大都市・第三工区","16街区の道路・施設・建物をまとめて解体する都市現場。",()=>cityDistrict({"cols":4,"rows":4,"spacing":22,"plots":["tower","tower","station","tower","office","shops","plaza","hotel","market","arena","garage","museum","apart","school","home","park"]})),
 entry("海浜都市・北部","12街区の市街地。道路網と海浜都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":3,"spacing":22,"plots":["water","light","hotel","market","wheel","shops","park","station","apart","plaza","garage","office"]})),
 entry("海浜都市・東部","12街区の市街地。道路網と海浜都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":3,"spacing":22,"plots":["market","water","shops","park","apart","plaza","garage","office","station","hotel","market","wheel"]})),
 entry("海浜都市・南部","12街区の市街地。道路網と海浜都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":3,"spacing":22,"plots":["garage","office","apart","plaza","water","light","wheel","shops","park","station","apart","plaza"]})),
 entry("海浜都市・西部","12街区の市街地。道路網と海浜都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":3,"spacing":22,"plots":["plaza","garage","office","water","wheel","shops","market","station","office","park","light","apart"]})),
 entry("海浜都市・中央部","12街区の市街地。道路網と海浜都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":3,"spacing":22,"plots":["water","light","hotel","market","apart","plaza","garage","office","wheel","shops","park","station"]})),
 entry("空港都市・北部","12街区の市街地。道路網と空港都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":3,"spacing":22,"plots":["garage","hotel","station","yard","factory","shops","office","park","air","apart","plaza","air"]})),
 entry("空港都市・東部","12街区の市街地。道路網と空港都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":3,"spacing":22,"plots":["yard","factory","garage","office","air","apart","plaza","shops","hotel","park","yard","factory"]})),
 entry("空港都市・南部","12街区の市街地。道路網と空港都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":3,"spacing":22,"plots":["office","plaza","air","apart","garage","hotel","station","factory","shops","park","air","apart"]})),
 entry("空港都市・西部","12街区の市街地。道路網と空港都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":3,"spacing":22,"plots":["apart","plaza","air","garage","factory","shops","office","yard","air","garage","hotel","park"]})),
 entry("空港都市・中央部","12街区の市街地。道路網と空港都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":3,"spacing":22,"plots":["garage","hotel","station","yard","air","apart","plaza","air","factory","shops","office","park"]})),
 entry("山岳観光都市・北部","12街区の市街地。道路網と山岳観光都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":3,"spacing":22,"plots":["green","hotel","observatory","park","market","home","shops","station","museum","apart","lodge","wind"]})),
 entry("山岳観光都市・東部","12街区の市街地。道路網と山岳観光都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":3,"spacing":22,"plots":["park","market","home","green","museum","apart","lodge","wind","hotel","shops","station","market"]})),
 entry("山岳観光都市・南部","12街区の市街地。道路網と山岳観光都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":3,"spacing":22,"plots":["shops","station","lodge","wind","green","hotel","observatory","park","market","home","museum","apart"]})),
 entry("山岳観光都市・西部","12街区の市街地。道路網と山岳観光都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":3,"spacing":22,"plots":["apart","museum","wind","green","market","home","shops","station","park","green","hotel","observatory"]})),
 entry("山岳観光都市・中央部","12街区の市街地。道路網と山岳観光都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":3,"spacing":22,"plots":["green","hotel","observatory","park","museum","apart","lodge","wind","market","home","shops","station"]})),
 entry("科学研究都市・北部","12街区の市街地。道路網と科学研究都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":3,"spacing":22,"plots":["school","glass","green","park","tower","station","waterworks","apart","shops","observatory","solar","office"]})),
 entry("科学研究都市・東部","12街区の市街地。道路網と科学研究都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":3,"spacing":22,"plots":["shops","tower","station","waterworks","school","observatory","solar","office","glass","green","park","apart"]})),
 entry("科学研究都市・南部","12街区の市街地。道路網と科学研究都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":3,"spacing":22,"plots":["waterworks","apart","shops","solar","office","school","glass","green","park","tower","station","observatory"]})),
 entry("科学研究都市・西部","12街区の市街地。道路網と科学研究都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":3,"spacing":22,"plots":["observatory","solar","shops","school","tower","station","waterworks","apart","office","park","glass","green"]})),
 entry("科学研究都市・中央部","12街区の市街地。道路網と科学研究都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":3,"spacing":22,"plots":["school","glass","green","park","shops","observatory","solar","office","tower","station","waterworks","apart"]})),
 entry("水道・エネルギー都市・北部","16街区の市街地。道路網と水道・エネルギー都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":4,"spacing":23,"plots":["water","yard","garage","station","office","apart","park","shops","waterworks","tank","solar","factory","water","yard","garage","station"]})),
 entry("水道・エネルギー都市・東部","16街区の市街地。道路網と水道・エネルギー都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":4,"spacing":23,"plots":["station","office","apart","park","waterworks","water","solar","factory","yard","garage","station","office","park","shops","waterworks","tank"]})),
 entry("水道・エネルギー都市・南部","16街区の市街地。道路網と水道・エネルギー都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":4,"spacing":23,"plots":["park","shops","waterworks","tank","solar","factory","garage","station","park","shops","office","apart","water","yard","garage","station"]})),
 entry("水道・エネルギー都市・西部","16街区の市街地。道路網と水道・エネルギー都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":4,"spacing":23,"plots":["tank","solar","factory","water","office","apart","park","shops","factory","water","station","garage","park","shops","waterworks","tank"]})),
 entry("水道・エネルギー都市・中央部","16街区の市街地。道路網と水道・エネルギー都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":4,"spacing":23,"plots":["water","yard","garage","station","waterworks","tank","solar","factory","office","apart","park","shops","water","yard","garage","station"]})),
 entry("芸術文化都市・北部","16街区の市街地。道路網と芸術文化都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":4,"spacing":23,"plots":["market","wheel","station","tower","shops","park","apart","glass","museum","arena","plaza","hotel","market","wheel","station","tower"]})),
 entry("芸術文化都市・東部","16街区の市街地。道路網と芸術文化都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":4,"spacing":23,"plots":["tower","shops","park","apart","museum","arena","market","hotel","wheel","station","tower","shops","apart","glass","museum","arena"]})),
 entry("芸術文化都市・南部","16街区の市街地。道路網と芸術文化都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":4,"spacing":23,"plots":["apart","glass","museum","arena","market","plaza","hotel","tower","apart","glass","museum","shops","park","wheel","station","tower"]})),
 entry("芸術文化都市・西部","16街区の市街地。道路網と芸術文化都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":4,"spacing":23,"plots":["arena","plaza","hotel","market","shops","park","apart","glass","hotel","market","wheel","tower","apart","glass","museum","arena"]})),
 entry("芸術文化都市・中央部","16街区の市街地。道路網と芸術文化都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":4,"spacing":23,"plots":["market","wheel","station","tower","museum","arena","plaza","hotel","shops","park","apart","glass","market","wheel","station","tower"]})),
 entry("海上物流都市・北部","16街区の市街地。道路網と海上物流都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":4,"spacing":23,"plots":["water","station","garage","office","shops","hotel","water","yard","light","factory","tank","yard","water","station","garage","office"]})),
 entry("海上物流都市・東部","16街区の市街地。道路網と海上物流都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":4,"spacing":23,"plots":["office","shops","hotel","water","light","factory","tank","yard","station","garage","office","shops","water","yard","light","factory"]})),
 entry("海上物流都市・南部","16街区の市街地。道路網と海上物流都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":4,"spacing":23,"plots":["water","yard","light","factory","water","station","tank","office","water","yard","light","factory","shops","hotel","garage","office"]})),
 entry("海上物流都市・西部","16街区の市街地。道路網と海上物流都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":4,"spacing":23,"plots":["factory","tank","yard","water","shops","hotel","water","yard","yard","water","station","garage","office","yard","light","factory"]})),
 entry("海上物流都市・中央部","16街区の市街地。道路網と海上物流都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":4,"spacing":23,"plots":["water","station","garage","office","light","factory","tank","yard","shops","hotel","water","yard","water","station","garage","office"]})),
 entry("巨大住宅都市・北部","16街区の市街地。道路網と巨大住宅都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":4,"spacing":23,"plots":["station","home","tower","green","market","home","apart","school","park","shops","apart","garage","station","home","tower","green"]})),
 entry("巨大住宅都市・東部","16街区の市街地。道路網と巨大住宅都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":4,"spacing":23,"plots":["green","market","home","apart","park","shops","apart","garage","station","tower","green","market","apart","school","park","shops"]})),
 entry("巨大住宅都市・南部","16街区の市街地。道路網と巨大住宅都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":4,"spacing":23,"plots":["apart","school","park","shops","station","home","tower","green","garage","school","park","shops","station","market","tower","green"]})),
 entry("巨大住宅都市・西部","16街区の市街地。道路網と巨大住宅都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":4,"spacing":23,"plots":["shops","apart","garage","station","market","home","apart","school","garage","station","home","tower","apart","green","park","shops"]})),
 entry("巨大住宅都市・中央部","16街区の市街地。道路網と巨大住宅都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":4,"spacing":23,"plots":["station","home","tower","green","park","shops","apart","garage","market","home","apart","school","station","home","tower","green"]})),
 entry("国際商業都市・北部","16街区の市街地。道路網と国際商業都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":4,"spacing":23,"plots":["tower","museum","apart","park","tower","shops","office","hotel","market","garage","station","plaza","tower","museum","apart","park"]})),
 entry("国際商業都市・東部","16街区の市街地。道路網と国際商業都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":4,"spacing":23,"plots":["park","tower","shops","office","market","garage","station","plaza","museum","apart","park","tower","office","hotel","market","garage"]})),
 entry("国際商業都市・南部","16街区の市街地。道路網と国際商業都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":4,"spacing":23,"plots":["office","hotel","market","shops","tower","museum","apart","park","station","plaza","market","garage","tower","museum","apart","park"]})),
 entry("国際商業都市・西部","16街区の市街地。道路網と国際商業都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":4,"spacing":23,"plots":["garage","station","plaza","tower","tower","shops","office","hotel","plaza","tower","museum","apart","office","hotel","park","garage"]})),
 entry("国際商業都市・中央部","16街区の市街地。道路網と国際商業都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":4,"spacing":23,"plots":["tower","museum","apart","park","market","garage","station","plaza","tower","shops","office","hotel","tower","museum","apart","park"]})),
 entry("中央交通都市・北部","16街区の市街地。道路網と中央交通都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":4,"spacing":23,"plots":["park","apart","plaza","station","garage","air","office","hotel","market","tower","shops","yard","park","apart","plaza","station"]})),
 entry("中央交通都市・東部","16街区の市街地。道路網と中央交通都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":4,"spacing":23,"plots":["station","garage","air","office","market","tower","shops","yard","apart","plaza","park","garage","office","hotel","market","tower"]})),
 entry("中央交通都市・南部","16街区の市街地。道路網と中央交通都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":4,"spacing":23,"plots":["office","hotel","market","garage","air","apart","plaza","station","office","shops","yard","tower","park","apart","plaza","station"]})),
 entry("中央交通都市・西部","16街区の市街地。道路網と中央交通都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":4,"spacing":23,"plots":["tower","shops","yard","station","garage","air","office","hotel","yard","park","apart","plaza","office","hotel","market","tower"]})),
 entry("中央交通都市・中央部","16街区の市街地。道路網と中央交通都市の施設を解体する。",()=>cityDistrict({"cols":4,"rows":4,"spacing":23,"plots":["park","apart","plaza","station","market","tower","shops","yard","garage","air","office","hotel","park","apart","plaza","station"]})),
 entry("新都心・北部","20街区の市街地。道路網と新都心の施設を解体する。",()=>cityDistrict({"cols":5,"rows":4,"spacing":24,"plots":["market","park","tower","office","tower","station","hotel","shops","plaza","garage","museum","apart","market","park","tower","office","tower","station","hotel","shops"]})),
 entry("新都心・東部","20街区の市街地。道路網と新都心の施設を解体する。",()=>cityDistrict({"cols":5,"rows":4,"spacing":24,"plots":["office","tower","station","hotel","shops","garage","museum","plaza","market","park","office","tower","station","hotel","shops","garage","museum","apart","market","park"]})),
 entry("新都心・南部","20街区の市街地。道路網と新都心の施設を解体する。",()=>cityDistrict({"cols":5,"rows":4,"spacing":24,"plots":["hotel","shops","plaza","garage","museum","park","tower","office","tower","station","plaza","garage","museum","apart","market","office","tower","station","hotel","shops"]})),
 entry("新都心・西部","20街区の市街地。道路網と新都心の施設を解体する。",()=>cityDistrict({"cols":5,"rows":4,"spacing":24,"plots":["garage","museum","apart","market","park","station","hotel","shops","plaza","garage","park","tower","office","tower","station","garage","museum","apart","market","park"]})),
 entry("新都心・中央部","20街区の市街地。道路網と新都心の施設を解体する。",()=>cityDistrict({"cols":5,"rows":4,"spacing":24,"plots":["market","park","tower","office","tower","garage","museum","apart","market","park","hotel","shops","plaza","garage","museum","office","tower","station","hotel","shops"]})),
 entry("未来都市・北部","20街区の市街地。道路網と未来都市の施設を解体する。",()=>cityDistrict({"cols":5,"rows":4,"spacing":24,"plots":["shops","glass","solar","tower","observatory","station","office","green","hotel","waterworks","arena","apart","shops","glass","solar","tower","observatory","station","office","green"]})),
 entry("未来都市・東部","20街区の市街地。道路網と未来都市の施設を解体する。",()=>cityDistrict({"cols":5,"rows":4,"spacing":24,"plots":["tower","observatory","solar","office","green","waterworks","arena","apart","hotel","glass","tower","observatory","station","office","green","waterworks","arena","apart","shops","glass"]})),
 entry("未来都市・南部","20街区の市街地。道路網と未来都市の施設を解体する。",()=>cityDistrict({"cols":5,"rows":4,"spacing":24,"plots":["office","green","hotel","waterworks","arena","glass","solar","tower","observatory","station","hotel","waterworks","arena","apart","shops","tower","observatory","station","office","green"]})),
 entry("未来都市・西部","20街区の市街地。道路網と未来都市の施設を解体する。",()=>cityDistrict({"cols":5,"rows":4,"spacing":24,"plots":["waterworks","arena","apart","shops","glass","station","office","green","hotel","waterworks","glass","solar","tower","observatory","station","waterworks","arena","apart","shops","glass"]})),
 entry("未来都市・中央部","20街区の市街地。道路網と未来都市の施設を解体する。",()=>cityDistrict({"cols":5,"rows":4,"spacing":24,"plots":["shops","glass","solar","tower","observatory","waterworks","arena","apart","shops","glass","office","green","hotel","waterworks","arena","tower","observatory","station","office","green"]})),
 entry("湾岸超高層都市・北部","20街区の市街地。道路網と湾岸超高層都市の施設を解体する。",()=>cityDistrict({"cols":5,"rows":4,"spacing":24,"plots":["water","tower","hotel","light","office","station","shops","tower","yard","garage","park","market","water","tower","hotel","light","office","station","shops","tower"]})),
 entry("湾岸超高層都市・東部","20街区の市街地。道路網と湾岸超高層都市の施設を解体する。",()=>cityDistrict({"cols":5,"rows":4,"spacing":24,"plots":["light","office","station","hotel","tower","garage","park","market","water","yard","light","office","station","shops","tower","garage","park","market","water","tower"]})),
 entry("湾岸超高層都市・南部","20街区の市街地。道路網と湾岸超高層都市の施設を解体する。",()=>cityDistrict({"cols":5,"rows":4,"spacing":24,"plots":["shops","tower","yard","garage","park","tower","hotel","light","office","station","yard","garage","park","market","water","light","office","station","shops","tower"]})),
 entry("湾岸超高層都市・西部","20街区の市街地。道路網と湾岸超高層都市の施設を解体する。",()=>cityDistrict({"cols":5,"rows":4,"spacing":24,"plots":["garage","park","market","water","tower","station","shops","tower","yard","garage","tower","hotel","light","office","station","garage","park","market","water","tower"]})),
 entry("湾岸超高層都市・中央部","20街区の市街地。道路網と湾岸超高層都市の施設を解体する。",()=>cityDistrict({"cols":5,"rows":4,"spacing":24,"plots":["water","tower","hotel","light","office","garage","park","market","water","tower","shops","tower","yard","garage","park","light","office","station","shops","tower"]})),
 entry("巨大複合首都・北部","20街区の市街地。道路網と巨大複合首都の施設を解体する。",()=>cityDistrict({"cols":5,"rows":4,"spacing":24,"plots":["station","air","office","museum","hotel","arena","market","factory","yard","school","apart","tower","station","air","office","museum","hotel","arena","market","factory"]})),
 entry("巨大複合首都・東部","20街区の市街地。道路網と巨大複合首都の施設を解体する。",()=>cityDistrict({"cols":5,"rows":4,"spacing":24,"plots":["museum","hotel","arena","market","office","school","apart","tower","station","air","yard","hotel","arena","market","factory","school","apart","tower","station","air"]})),
 entry("巨大複合首都・南部","20街区の市街地。道路網と巨大複合首都の施設を解体する。",()=>cityDistrict({"cols":5,"rows":4,"spacing":24,"plots":["market","factory","yard","school","apart","air","office","museum","hotel","arena","yard","school","apart","tower","station","museum","hotel","arena","market","factory"]})),
 entry("巨大複合首都・西部","20街区の市街地。道路網と巨大複合首都の施設を解体する。",()=>cityDistrict({"cols":5,"rows":4,"spacing":24,"plots":["school","apart","tower","station","air","arena","market","factory","yard","school","air","office","museum","hotel","arena","school","apart","tower","station","air"]})),
 entry("巨大複合首都・中央部","20街区の市街地。道路網と巨大複合首都の施設を解体する。",()=>cityDistrict({"cols":5,"rows":4,"spacing":24,"plots":["station","air","office","museum","hotel","school","apart","tower","station","air","market","factory","yard","school","apart","museum","hotel","arena","market","factory"]})),
 entry("巨大住宅再開発・第一地区","28街区の巨大都市。高架・駅・複合施設を含む再開発現場。",()=>cityDistrict({"cols":6,"rows":5,"spacing":25,"plots":["home","superblock","school","shops","apart","park","garage","market","civic","station"]})),
 entry("巨大住宅再開発・第二地区","28街区の巨大都市。高架・駅・複合施設を含む再開発現場。",()=>cityDistrict({"cols":6,"rows":5,"spacing":25.065,"plots":["shops","apart","park","garage","market","civic","station","home","superblock","school"]})),
 entry("巨大住宅再開発・第三地区","29街区の巨大都市。高架・駅・複合施設を含む再開発現場。",()=>cityDistrict({"cols":6,"rows":5,"spacing":25.13,"plots":["garage","market","civic","station","home","superblock","school","shops","apart","park"]})),
 entry("巨大住宅再開発・第四地区","29街区の巨大都市。高架・駅・複合施設を含む再開発現場。",()=>cityDistrict({"cols":6,"rows":5,"spacing":25.195,"plots":["station","home","superblock","school","shops","apart","park","garage","market","civic"]})),
 entry("巨大住宅再開発・中央地区","30街区の巨大都市。高架・駅・複合施設を含む再開発現場。",()=>cityDistrict({"cols":6,"rows":5,"spacing":25.26,"plots":["school","shops","apart","park","garage","market","civic","station","home","superblock"]})),
 entry("広域港湾物流都市・第一地区","30街区の巨大都市。高架・駅・複合施設を含む再開発現場。",()=>cityDistrict({"cols":6,"rows":5,"spacing":25.325,"plots":["water","warehouse","yard","factory","tank","expressway","light","shops","garage","station"]})),
 entry("広域港湾物流都市・第二地区","31街区の巨大都市。高架・駅・複合施設を含む再開発現場。",()=>cityDistrict({"cols":6,"rows":6,"spacing":25.39,"plots":["factory","tank","expressway","light","shops","garage","station","water","warehouse","yard"]})),
 entry("広域港湾物流都市・第三地区","31街区の巨大都市。高架・駅・複合施設を含む再開発現場。",()=>cityDistrict({"cols":6,"rows":6,"spacing":25.455,"plots":["light","shops","garage","station","water","warehouse","yard","factory","tank","expressway"]})),
 entry("広域港湾物流都市・第四地区","32街区の巨大都市。高架・駅・複合施設を含む再開発現場。",()=>cityDistrict({"cols":6,"rows":6,"spacing":25.52,"plots":["station","water","warehouse","yard","factory","tank","expressway","light","shops","garage"]})),
 entry("広域港湾物流都市・中央地区","32街区の巨大都市。高架・駅・複合施設を含む再開発現場。",()=>cityDistrict({"cols":6,"rows":6,"spacing":25.585,"plots":["yard","factory","tank","expressway","light","shops","garage","station","water","warehouse"]})),
 entry("高架交通メガシティ・第一地区","33街区の巨大都市。高架・駅・複合施設を含む再開発現場。",()=>cityDistrict({"cols":6,"rows":6,"spacing":25.65,"plots":["expressway","transit","garage","station","office","warehouse","plaza","apart","shops","civic"]})),
 entry("高架交通メガシティ・第二地区","34街区の巨大都市。高架・駅・複合施設を含む再開発現場。",()=>cityDistrict({"cols":6,"rows":6,"spacing":25.715,"plots":["station","office","warehouse","plaza","apart","shops","civic","expressway","transit","garage"]})),
 entry("高架交通メガシティ・第三地区","34街区の巨大都市。高架・駅・複合施設を含む再開発現場。",()=>cityDistrict({"cols":6,"rows":6,"spacing":25.78,"plots":["plaza","apart","shops","civic","expressway","transit","garage","station","office","warehouse"]})),
 entry("高架交通メガシティ・第四地区","35街区の巨大都市。高架・駅・複合施設を含む再開発現場。",()=>cityDistrict({"cols":6,"rows":6,"spacing":25.845,"plots":["civic","expressway","transit","garage","station","office","warehouse","plaza","apart","shops"]})),
 entry("高架交通メガシティ・中央地区","35街区の巨大都市。高架・駅・複合施設を含む再開発現場。",()=>cityDistrict({"cols":6,"rows":6,"spacing":25.91,"plots":["garage","station","office","warehouse","plaza","apart","shops","civic","expressway","transit"]})),
 entry("超高層都心・第一地区","36街区の巨大都市。高架・駅・複合施設を含む再開発現場。",()=>cityDistrict({"cols":6,"rows":6,"spacing":25.975,"plots":["tower","office","twintower","hotel","civic","transit","plaza","garage","shops","apart"]})),
 entry("超高層都心・第二地区","36街区の巨大都市。高架・駅・複合施設を含む再開発現場。",()=>cityDistrict({"cols":6,"rows":6,"spacing":26.04,"plots":["hotel","civic","transit","plaza","garage","shops","apart","tower","office","twintower"]})),
 entry("超高層都心・第三地区","37街区の巨大都市。高架・駅・複合施設を含む再開発現場。",()=>cityDistrict({"cols":7,"rows":6,"spacing":26.105,"plots":["plaza","garage","shops","apart","tower","office","twintower","hotel","civic","transit"]})),
 entry("超高層都心・第四地区","37街区の巨大都市。高架・駅・複合施設を含む再開発現場。",()=>cityDistrict({"cols":7,"rows":6,"spacing":26.17,"plots":["apart","tower","office","twintower","hotel","civic","transit","plaza","garage","shops"]})),
 entry("超高層都心・中央地区","38街区の巨大都市。高架・駅・複合施設を含む再開発現場。",()=>cityDistrict({"cols":7,"rows":6,"spacing":26.235,"plots":["twintower","hotel","civic","transit","plaza","garage","shops","apart","tower","office"]})),
 entry("湾岸国際都市・第一地区","39街区の巨大都市。高架・駅・複合施設を含む再開発現場。",()=>cityDistrict({"cols":7,"rows":6,"spacing":26.3,"plots":["water","hotel","light","tower","transit","warehouse","arena","market","office","park"]})),
 entry("湾岸国際都市・第二地区","39街区の巨大都市。高架・駅・複合施設を含む再開発現場。",()=>cityDistrict({"cols":7,"rows":6,"spacing":26.365,"plots":["tower","transit","warehouse","arena","market","office","park","water","hotel","light"]})),
 entry("湾岸国際都市・第三地区","40街区の巨大都市。高架・駅・複合施設を含む再開発現場。",()=>cityDistrict({"cols":7,"rows":6,"spacing":26.43,"plots":["arena","market","office","park","water","hotel","light","tower","transit","warehouse"]})),
 entry("湾岸国際都市・第四地区","40街区の巨大都市。高架・駅・複合施設を含む再開発現場。",()=>cityDistrict({"cols":7,"rows":6,"spacing":26.495,"plots":["park","water","hotel","light","tower","transit","warehouse","arena","market","office"]})),
 entry("湾岸国際都市・中央地区","41街区の巨大都市。高架・駅・複合施設を含む再開発現場。",()=>cityDistrict({"cols":7,"rows":6,"spacing":26.56,"plots":["light","tower","transit","warehouse","arena","market","office","park","water","hotel"]})),
 entry("超巨大複合首都・第一地区","41街区の巨大都市。高架・駅・複合施設を含む再開発現場。",()=>cityDistrict({"cols":7,"rows":6,"spacing":26.625,"plots":["twintower","expressway","superblock","transit","civic","warehouse","hotel","tower","school","water","market","arena","office","park"]})),
 entry("超巨大複合首都・第二地区","42街区の巨大都市。高架・駅・複合施設を含む再開発現場。",()=>cityDistrict({"cols":7,"rows":6,"spacing":26.69,"plots":["transit","civic","warehouse","hotel","tower","school","water","market","arena","office","park","twintower","expressway","superblock"]})),
 entry("超巨大複合首都・第三地区","42街区の巨大都市。高架・駅・複合施設を含む再開発現場。",()=>cityDistrict({"cols":7,"rows":6,"spacing":26.755,"plots":["hotel","tower","school","water","market","arena","office","park","twintower","expressway","superblock","transit","civic","warehouse"]})),
 entry("超巨大複合首都・第四地区","43街区の巨大都市。高架・駅・複合施設を含む再開発現場。",()=>cityDistrict({"cols":7,"rows":7,"spacing":26.82,"plots":["water","market","arena","office","park","twintower","expressway","superblock","transit","civic","warehouse","hotel","tower","school"]})),
 entry("超巨大複合首都・中央地区","44街区の巨大都市。高架・駅・複合施設を含む再開発現場。",()=>cityDistrict({"cols":7,"rows":7,"spacing":26.885,"plots":["office","park","twintower","expressway","superblock","transit","civic","warehouse","hotel","tower","school","water","market","arena"]})),
 entry("山岳ニュータウン・東地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["home","apart","school","park","shops"]})),
 entry("山岳ニュータウン・西地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["apart","school","park","shops","home"]})),
 entry("山岳ニュータウン・南地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["school","park","shops","home","apart"]})),
 entry("山岳ニュータウン・北地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["park","shops","home","apart","school"]})),
 entry("山岳ニュータウン・中央地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["shops","home","apart","school","park"]})),
 entry("旧空港再開発・東地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["warehouse","garage","transit","office","yard"]})),
 entry("旧空港再開発・西地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["garage","transit","office","yard","warehouse"]})),
 entry("旧空港再開発・南地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["transit","office","yard","warehouse","garage"]})),
 entry("旧空港再開発・北地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["office","yard","warehouse","garage","transit"]})),
 entry("旧空港再開発・中央地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["yard","warehouse","garage","transit","office"]})),
 entry("巨大物流ターミナル・東地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["warehouse","factory","expressway","station","yard"]})),
 entry("巨大物流ターミナル・西地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["factory","expressway","station","yard","warehouse"]})),
 entry("巨大物流ターミナル・南地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["expressway","station","yard","warehouse","factory"]})),
 entry("巨大物流ターミナル・北地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["station","yard","warehouse","factory","expressway"]})),
 entry("巨大物流ターミナル・中央地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["yard","warehouse","factory","expressway","station"]})),
 entry("地下鉄乗換都市・東地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["station","transit","office","shops","apart"]})),
 entry("地下鉄乗換都市・西地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["transit","office","shops","apart","station"]})),
 entry("地下鉄乗換都市・南地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["office","shops","apart","station","transit"]})),
 entry("地下鉄乗換都市・北地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["shops","apart","station","transit","office"]})),
 entry("地下鉄乗換都市・中央地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["apart","station","transit","office","shops"]})),
 entry("臨海製鉄工業地帯・東地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["factory","tank","warehouse","yard","expressway"]})),
 entry("臨海製鉄工業地帯・西地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["tank","warehouse","yard","expressway","factory"]})),
 entry("臨海製鉄工業地帯・南地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["warehouse","yard","expressway","factory","tank"]})),
 entry("臨海製鉄工業地帯・北地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["yard","expressway","factory","tank","warehouse"]})),
 entry("臨海製鉄工業地帯・中央地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["expressway","factory","tank","warehouse","yard"]})),
 entry("高架高速道路都市・東地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["expressway","garage","station","office","transit"]})),
 entry("高架高速道路都市・西地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["garage","station","office","transit","expressway"]})),
 entry("高架高速道路都市・南地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["station","office","transit","expressway","garage"]})),
 entry("高架高速道路都市・北地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["office","transit","expressway","garage","station"]})),
 entry("高架高速道路都市・中央地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["transit","expressway","garage","station","office"]})),
 entry("大学研究学園都市・東地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["school","civic","park","office","apart"]})),
 entry("大学研究学園都市・西地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["civic","park","office","apart","school"]})),
 entry("大学研究学園都市・南地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["park","office","apart","school","civic"]})),
 entry("大学研究学園都市・北地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["office","apart","school","civic","park"]})),
 entry("大学研究学園都市・中央地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["apart","school","civic","park","office"]})),
 entry("巨大商業副都心・東地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["shops","market","hotel","tower","garage"]})),
 entry("巨大商業副都心・西地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["market","hotel","tower","garage","shops"]})),
 entry("巨大商業副都心・南地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["hotel","tower","garage","shops","market"]})),
 entry("巨大商業副都心・北地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["tower","garage","shops","market","hotel"]})),
 entry("巨大商業副都心・中央地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["garage","shops","market","hotel","tower"]})),
 entry("国際展示会都市・東地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["arena","civic","hotel","plaza","transit"]})),
 entry("国際展示会都市・西地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["civic","hotel","plaza","transit","arena"]})),
 entry("国際展示会都市・南地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["hotel","plaza","transit","arena","civic"]})),
 entry("国際展示会都市・北地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["plaza","transit","arena","civic","hotel"]})),
 entry("国際展示会都市・中央地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["transit","arena","civic","hotel","plaza"]})),
 entry("複合高層住宅都市・東地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["apart","twintower","school","park","tower"]})),
 entry("複合高層住宅都市・西地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["twintower","school","park","tower","apart"]})),
 entry("複合高層住宅都市・南地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["school","park","tower","apart","twintower"]})),
 entry("複合高層住宅都市・北地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["park","tower","apart","twintower","school"]})),
 entry("複合高層住宅都市・中央地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["tower","apart","twintower","school","park"]})),
 entry("旧港湾コンテナ地区・東地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["water","warehouse","yard","factory","tank"]})),
 entry("旧港湾コンテナ地区・西地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["warehouse","yard","factory","tank","water"]})),
 entry("旧港湾コンテナ地区・南地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["yard","factory","tank","water","warehouse"]})),
 entry("旧港湾コンテナ地区・北地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["factory","tank","water","warehouse","yard"]})),
 entry("旧港湾コンテナ地区・中央地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["tank","water","warehouse","yard","factory"]})),
 entry("最終首都再開発・東地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["twintower","superblock","expressway","tower","transit","civic","market"]})),
 entry("最終首都再開発・西地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["superblock","expressway","tower","transit","civic","market","twintower"]})),
 entry("最終首都再開発・南地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["expressway","tower","transit","civic","market","twintower","superblock"]})),
 entry("最終首都再開発・北地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["tower","transit","civic","market","twintower","superblock","expressway"]})),
 entry("最終首都再開発・中央地区", "大規模都市の解体・回収現場",()=>cityDistrict({cols:7,rows:7,spacing:27,plots:["transit","civic","market","twintower","superblock","expressway","tower"]}))
 ];
 const giantSites=[
 entry('巨大空港ターミナル・架空の南空港','二層の出発ロビー、長い連絡棟と複数の搭乗口。',()=>{complex(0,0,32,14,2,1,'station',0xd4e3e2,0x4d92a5,{h:4,span:5});for(const x of [-14,-7,0,7,14]){flatShell(x,-14,4.2,14,1,3.5,0xcbd8da,0x547785,{mat:'steel',facade:()=> 'window'});}tower(19,1,5,5,7,0x92c5cf,0x426679);roadZ(25,72);}),
 entry('環状アトリウムの巨大モール','中央吹き抜けを囲む四棟の売り場と渡り廊下。',()=>{for(const x of [-12,12])retail(x,0,12,28,3,0xe4d9bc,0x9076b8,'MALL',{h:3.5});for(const z of [-11,11])retail(0,z,12,6,3,0xe5d5b8,0x4d9696,'MARKET',{h:3.5});for(const z of [-5,5]){const a=P('pillar',-6,5,z,.5,10,.5,'steel',0x819294,[],true),b=P('pillar',6,5,z,.5,10,.5,'steel',0x819294,[],true);beamBetween([-6,7,z],[6,7,z],.45,'steel',0x89989a,[a,b]);}parking(0,23,38,8);}),
 entry('放射状トラスの巨大ドーム球場','周囲の柱で放射状の大屋根を支える内部空間。',()=>{const posts=[];for(let i=0;i<16;i++){const a=i*Math.PI/8,x=Math.cos(a)*17,z=Math.sin(a)*17;const p=P('pillar',x,3.5,z,.6,7,.6,'steel',0x76868b,[],true);posts.push(p);for(let row=0;row<3;row++)P('floor',x*.86,1+row*.65,z*.86,3,.3,2,'concrete',0xa5b2b5,[p]);}for(let i=0;i<16;i++){const a=i*Math.PI/8;beamBetween([Math.cos(a)*17,7,Math.sin(a)*17],[0,11,0],.45,'steel',0x8ea1a6,[posts[i]]);}D(0,.05,0,23,.1,23,0x548865);roadZ(24,65);}),
 entry('中空コアの超高層タワー','高層の柱・床と中央コア。階ごとの荷重を考えて解体。',()=>{complex(0,0,17,15,26,2,'office',0x8bafb9,0x375e7c,{h:3.1,span:4.2});complex(17,2,10,9,5,1,'office',0xc1d1d4,0x64828b,{h:3.2});roadZ(26,62);}),
 entry('連続大梁の巨大物流倉庫','三つの荷捌き棟、広い倉庫と積荷棚。',()=>{for(const x of [-17,0,17])industrial(x,0,16,30,8,0xb9c5c0,0xd3a74d,'saw','LOGISTICS');for(let x=-22;x<=22;x+=5)for(let z=-8;z<=8;z+=8){P('pillar',x,2,z,.25,4,.25,'steel',0x54727a,[],true);for(let y=1;y<=3;y++)P('floor',x,y,z,3,.15,2,'steel',0x869697,[]);}parking(0,23,55,8);}),
 entry('八層の大型立体駐車場','開放された外周と交互の斜路、薄い床を支える柱。',()=>{const a=flatShell(0,0,28,23,8,2.8,0xb8c3bf,0x4e7784,{core:true,facade:()=> 'open'});for(let f=0;f<7;f++){const r=P('floor',0,1.6+f*2.8,0,4,.3,13,'concrete',0xaab6b1,[a.decks[f]]);r.mesh.rotation.x=f%2?.21:-.21;}parking(0,19,30,6);roadZ(21,62);}),
 entry('二棟連結のホテル複合施設','客室塔二棟、低層の宴会場、連結廊下と地下設備。',()=>{for(const x of [-11,11])complex(x,0,13,12,14,1,'hotel',0xcbbdae,0x6797a5,{h:3.1});complex(0,14,30,12,3,1,'hotel',0xd8cab2,0x4e7d89,{h:3.5});for(const y of [12,24])P('floor',0,y,0,10,.5,3,'steel',0x75929e,[]);roadZ(26,65);}),
 entry('四翼の巨大公共文化施設','中央広場、展示棟、図書棟、長い吹き抜けと地下保管庫。',()=>{complex(-14,0,12,26,4,1,'school',0xdacfb8,0x6b999d,{h:3.6});complex(14,0,12,26,4,1,'office',0xb8d0d0,0x4c8195,{h:3.6});for(const z of [-13,13])complex(0,z,18,9,2,1,'station',0xe5dac4,0x6d8198,{h:4});garden(0,0,12,12);roadZ(26,70);})
 ];for(const site of giantSites){site.largeFacility=true;stages.push(site);}
 function describe(index,progressiveCities=false){const st=stages[index];if(!st)return '';if(st.largeFacility)return st.description;return (progressiveCities||index>=200)&&index>=80?cityPlan(index).count+'街区の市街地。道路・施設・建物をまとめて解体する。':st.description;}
 return {stages,describe,build(index,progressiveCities=false,upgradeBasements=false){if(!Number.isInteger(index)||index<0||index>=stages.length)throw Error('Invalid curated stage');group=0;plotCount=0;decorMats=new Map();propJobs=[];excavation=null;basementUpgrade=upgradeBasements;basementPits=[];buildLevel=index;basementBudget=index<80?1:index>=200?5+Math.floor((index-200)/10):2+Math.floor((index-80)/40);cityGrowthLevel=!stages[index].largeFacility&&(progressiveCities||index>=200)?index:-1;detailBoost=expanded&&index<43;if(expanded&&index===0){complex(0,0,10.5,8.2,2,1,'home',0xf0dfbf,0xb54b36,{h:2.8,roof:'gable',mat:'wood',tex:'siding',basementKinds:['storage'],span:4.6});}else{stages[index].build();if(expanded&&!stages[index].largeFacility)expandedAnnex(index)}for(const buildProp of propJobs)buildProp();propJobs=[];return {count:plotCount,name:stages[index].name,description:describe(index,progressiveCities),excavation:excavation&&basementUpgrade?{...excavation,pits:basementPits}:excavation};}};
}
