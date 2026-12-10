import {mapEndpoint,readTile} from './map-data.js';
import {landmarkProfile} from './landmarks.js?v=landmark12';
import {maxZoom,mercatorSize,tileCoordinates} from './world-data.js';

const split=8, earth=40075016.68557849;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const key=(x,z)=>x+','+z;

export async function spawnExcerpt(index) {
  const response=await fetch('map-start-'+Math.floor(index/6)+'.json.gz');
  if(!response.ok)throw new Error('出発地点のデータが見つからない');
  let stream=response.body;
  // Some static hosts apply Content-Encoding for gzip assets themselves.
  if(response.headers.get('content-encoding')!=='gzip') {
    stream=stream.pipeThrough(new DecompressionStream('gzip'));
  }
  return (await new Response(stream).json())[index%6];
}

function nearestOnLine(x,z,a,b) {
  const dx=b[0]-a[0], dz=b[1]-a[1], length=dx*dx+dz*dz;
  if(length<1e-7)return null;
  const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/length,0,1);
  const px=a[0]+dx*t,pz=a[1]+dz*t;
  return {x:px,z:pz,d2:(x-px)**2+(z-pz)**2,angle:Math.atan2(dz,dx)};
}

export async function createCity(T,scene,lat,lon,preset) {
  const [originX,originZ]=tileCoordinates(lat,lon);
  const scale=earth/mercatorSize*Math.cos(lat*Math.PI/180);
  const [spotShape,,spotRadius]=landmarkProfile(preset);
  const replaceLocal=!['park','garden','fort','torii','cable','stonebridge','woodbridge','dunes'].includes(spotShape);
  const mounted=new Map(), slabs=new Map(), inflight=new Map(), failed=new Map(), cityGround=new Map();
  const damageMemory=new Map();
  const cellSize=23, roadAxes=new T.MeshStandardMaterial({vertexColors:true,roughness:.95});
  const buildingMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.85});
  buildingMaterial.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 facadePosition; varying float facadeSide;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nfacadePosition=position; facadeSide=abs(normal.y);');
    shader.fragmentShader='varying vec3 facadePosition; varying float facadeSide;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec2 floorCell=fract(vec2((facadePosition.x+facadePosition.z)*.64,facadePosition.y/3.15));
        float windowMask=step(.21,floorCell.x)*step(floorCell.x,.77)*step(.27,floorCell.y)*step(floorCell.y,.68);
        windowMask*=step(facadeSide,.50)*step(1.35,facadePosition.y)*step(facadePosition.y,88.);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.16,.19),windowMask*.64);
      `);
  };
  const terrainMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide});
  const poleMaterial=new T.MeshStandardMaterial({color:0x666c69,roughness:.7});
  const poleGeometry=new T.CylinderGeometry(.06,.095,4.4,6);
  const poleLampGeometry=new T.BoxGeometry(.48,.13,.18);
  const lampMaterial=new T.MeshStandardMaterial({color:0xe3d4a7,emissive:0xb3a975,emissiveIntensity:.2});
  const scratch=new T.Object3D(), pivot=new T.Vector3(), up=new T.Vector3(0,1,0);
  const groundColors={water:new T.Color(0x4d92a6),park:new T.Color(0x8ba374),landcover:new T.Color(0x91a07b)};
  const asphalt=new T.Color(0x4c5257), kerb=new T.Color(0x96968c), center=new T.Color(0xd0cabc);
  const blockPalette=[0xbdb7aa,0xd6d3c9,0x929b9d,0xbca692,0xadafa5,0x8f9da4].map(color=>new T.Color(color));
  let metadata=null, retryMetadata=0;
  function templateForTiles() {
    if(metadata)return metadata;
    if(performance.now()<retryMetadata)return Promise.resolve(null);
    metadata=fetch(mapEndpoint,{signal:AbortSignal.timeout(12000)})
      .then(r=>{if(!r.ok)throw Error('地図サービスに接続できない');return r.json();})
      .then(data=>data.tiles[0]).catch(()=>{
        metadata=null;retryMetadata=performance.now()+10000;return null;
      });
    return metadata;
  }

  function pair(tx,tz,extent,raw,i){
    return [(tx+raw[i]/extent-originX)*scale,(tz+raw[i+1]/extent-originZ)*scale];
  }
  function ring(tx,tz,extent,raw){
    const out=[];
    for(let i=0;i<raw.length-2;i+=2)out.push(pair(tx,tz,extent,raw,i));
    return out;
  }
  function extentOf(outline) {
    let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
    for(const [x,z] of outline){minX=Math.min(minX,x);minZ=Math.min(minZ,z);maxX=Math.max(maxX,x);maxZ=Math.max(maxZ,z);}
    return {minX,maxX,minZ,maxZ};
  }
  function bucketOf(tx,tz,rawX,rawZ,extent) {
    return key(tx*split+clamp(Math.floor(rawX*split/extent),0,split-1),
      tz*split+clamp(Math.floor(rawZ*split/extent),0,split-1));
  }
  function partition(data,tx,tz) {
    const buckets=new Map(), {extent}=data;
    const bucket=(x,z)=>{
      const id=bucketOf(tx,tz,x,z,extent);
      if(!buckets.has(id))buckets.set(id,{roads:[],buildings:[]});
      return buckets.get(id);
    };
    for(const [width,line,bridge] of data.roads) for(let i=0;i<line.length-2;i+=2) {
      const ax=line[i],az=line[i+1],dx=line[i+2]-ax,dz=line[i+3]-az;
      const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)*scale/extent/58));
      for(let j=0;j<steps;j++) {
        const a=[ax+dx*j/steps,az+dz*j/steps], b=[ax+dx*(j+1)/steps,az+dz*(j+1)/steps];
        bucket((a[0]+b[0])*.5,(a[1]+b[1])*.5).roads.push([width,pair(tx,tz,extent,a,0),pair(tx,tz,extent,b,0),bridge]);
      }
    }
    for(const [height,outlines,color,base=0] of data.buildings) {
      const raw=outlines[0];
      const rings=outlines.map(line=>ring(tx,tz,extent,line)).filter(line=>line.length>=3);
      if(!rings.length)continue;
      if(replaceLocal){
        const b=extentOf(rings[0]), w=b.maxX-b.minX,length=b.maxZ-b.minZ;
        const x=(b.minX+b.maxX)/2,z=(b.minZ+b.maxZ)/2;
        const edge=Math.hypot(Math.max(b.minX,-b.maxX,0),Math.max(b.minZ,-b.maxZ,0));
        const warehouse=spotShape==='warehouse'&&height<42&&edge<spotRadius*1.25&&Math.max(w,length)<180;
        if(warehouse||Math.hypot(x,z)<spotRadius*.91&&Math.max(w,length)<spotRadius*3.1)continue;
      }
      const x=raw[0],z=raw[1];
      bucket(x,z).buildings.push({height,base,rings,color,id:tx+':'+tz+':'+lineId(raw)});
    }
    const areas=data.ground.map(([tag,outlines])=>[tag,outlines.map(line=>ring(tx,tz,extent,line))]);
    return {buckets,areas,access:performance.now(),partial:false};
  }
  // Geometry fingerprint keeps local impact records when a chunk is reloaded.
  function lineId(line) {
    let hash=2166136261;
    for(const n of line)hash=Math.imul(hash^n,16777619);
    return hash>>>0;
  }
  function request(tx,tz) {
    const id=key(tx,tz), known=slabs.get(id);
    if((known&&!known.partial)||inflight.has(id)||(failed.get(id)??0)>performance.now()) return;
    const promise=(async()=>{
      const template=await templateForTiles();
      if(!template)throw new Error('地図サービスに接続できない');
      const data=await readTile(template,maxZoom,tx,tz,AbortSignal.timeout(16000));
      slabs.set(id,partition(data,tx,tz));
      for(const [chunk,current] of mounted)if(current.slab===id)unmount(chunk,current);
      if(cityGround.has(id)){disposeGroup(cityGround.get(id));cityGround.delete(id);}
    })().catch(()=>failed.set(id,performance.now()+10000)).finally(()=>inflight.delete(id));
    inflight.set(id,promise);
  }

  let source;
  try {
    source=await spawnExcerpt(preset);
  } catch {
    const template=await templateForTiles();
    if(!template) throw new Error('出発地点の地図を読み込めない');
    const tx=Math.floor(originX),ty=Math.floor(originZ);
    source={...await readTile(template,maxZoom,tx,ty,AbortSignal.timeout(16000)),tx,ty};
  }
  const first=partition(source,source.tx,source.ty);first.partial=true;
  slabs.set(key(source.tx,source.ty),first);
  let spawn=null, bestDistance=Infinity;
  const footings=source.buildings.filter(([, , ,base=0])=>base<2.4)
    .map(([,rings])=>ring(source.tx,source.ty,source.extent,rings[0]));
  const open=(x,z)=>!footings.some(outline=>{
    let inside=false;
    for(let i=0,j=outline.length-1;i<outline.length;j=i++){
      const [a,b]=outline[i],[c,d]=outline[j];
      if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside;
    }
    return inside;
  });
  let alternative=null, alternativeDistance=Infinity;
  for(const [width,line,bridge] of source.roads) for(let i=0;i<line.length-2;i+=2) {
    const a=pair(source.tx,source.ty,source.extent,line,i),b=pair(source.tx,source.ty,source.extent,line,i+2);
    const location=nearestOnLine(0,0,a,b);
    if(!location||Math.floor(originX+location.x/scale)!==source.tx||
      Math.floor(originZ+location.z/scale)!==source.ty)continue;
    const cost=location.d2+(width<5.5?1550:0)+(bridge?180:0);
    if(cost<alternativeDistance){alternativeDistance=cost;alternative=location;}
    if(cost>=bestDistance||!open(location.x,location.z))continue;
    const dx=Math.cos(location.angle)*4,dz=Math.sin(location.angle)*4;
    if(!open(location.x+dx,location.z+dz)) {
      if(!open(location.x-dx,location.z-dz))continue;
      location.angle+=Math.PI;
    }
    bestDistance=cost;spawn=location;
  }
  spawn??=alternative;
  if(!spawn)throw new Error('出発できる道路が見つからない');

  function buffer(){return {p:[],c:[]};}
  function triangle(out,a,b,c,color) {
    out.p.push(...a,...b,...c);
    for(let i=0;i<3;i++)out.c.push(color.r,color.g,color.b);
  }
  function quad(out,a,b,c,d,color) {
    triangle(out,a,b,c,color);triangle(out,a,c,d,color);
  }
  function surface(out,polygon,y,color) {
    const shape=polygon[0]?.map(([x,z])=>new T.Vector2(x,z));
    if(!shape||shape.length<3)return;
    const holes=polygon.slice(1).map(line=>line.map(([x,z])=>new T.Vector2(x,z)));
    const faces=T.ShapeUtils.triangulateShape(shape,holes), vertices=[...shape,...holes.flat()];
    for(const [i,j,k] of faces){
      const a=vertices[i],b=vertices[j],c=vertices[k];
      triangle(out,[a.x,y,a.y],[c.x,y,c.y],[b.x,y,b.y],color);
    }
  }
  function made(out,material,parent) {
    if(!out.p.length)return null;
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(out.p,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(out.c,3));
    geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,material);parent.add(mesh);return mesh;
  }
  function segmentQuad(out,a,b,width,y,color) {
    const dx=b[0]-a[0], dz=b[1]-a[1], length=Math.hypot(dx,dz);
    if(length<.05) return;
    const ox=-dz/length*width*.5, oz=dx/length*width*.5;
    const padX=dx/length*.27,padZ=dz/length*.27;
    quad(out,[a[0]-ox-padX,y,a[1]-oz-padZ],[a[0]+ox-padX,y,a[1]+oz-padZ],
      [b[0]+ox+padX,y,b[1]+oz+padZ],[b[0]-ox+padX,y,b[1]-oz+padZ],color);
  }
  function indexBounds(grid,entry,bounds) {
    for(let x=Math.floor(bounds.minX/cellSize);x<=Math.floor(bounds.maxX/cellSize);x++)
      for(let z=Math.floor(bounds.minZ/cellSize);z<=Math.floor(bounds.maxZ/cellSize);z++) {
        const id=key(x,z);
        if(!grid.has(id))grid.set(id,[]);
        grid.get(id).push(entry);
      }
  }
  const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  function structure(out,feature) {
    const {rings,height,base}=feature, mark=out.p.length/3, hue=blockPalette[feature.id.length%blockPalette.length].clone();
    const bounds=extentOf(rings[0]);
    hue.multiplyScalar(.90+Math.abs(Math.sin(bounds.minX*673))* .23);
    if(/^#[a-f\d]{6}$/i.test(feature.color))hue.lerp(new T.Color(feature.color),.57);
    for(const outline of rings) for(let i=0;i<outline.length;i++) {
      const a=outline[i],b=outline[(i+1)%outline.length], pieces=Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/3.3));
      const rim=base+Math.min(2.4,(height-base)*.46);
      for(let j=0;j<pieces;j++) {
        const p=lerp(a,b,j/pieces),q=lerp(a,b,(j+1)/pieces);
        for(const [floor,ceiling] of [[base,rim],[rim,height]])quad(out,[q[0],floor,q[1]],[p[0],floor,p[1]],
          [p[0],ceiling,p[1]],[q[0],ceiling,q[1]],hue);
      }
    }
    surface(out,rings,height,hue.clone().multiplyScalar(.85));
    return {...feature,...bounds,first:mark,last:out.p.length/3};
  }

  function mount(id,bucket,slab) {
    const group=new T.Group(), roads=buffer(), buildings=buffer(), grid=new Map(), structures=[], poles=[], placed=new Set();
    for(const [width,a,b] of bucket.roads) {
      segmentQuad(roads,a,b,width+1.15,.027,kerb);
      segmentQuad(roads,a,b,width,.044,asphalt);
      if(width>=7) {
        const length=Math.hypot(a[0]-b[0],a[1]-b[1]);
        for(let n=2;n<length-2;n+=8)segmentQuad(roads,lerp(a,b,n/length),lerp(a,b,Math.min(1,(n+3)/length)),.10,.057,center);
        if(length>=11&&poles.length<22) {
          const x=(a[0]+b[0])/2-(b[1]-a[1])/length*(width*.5+.62);
          const z=(a[1]+b[1])/2+(b[0]-a[0])/length*(width*.5+.62);
          const slot=key(Math.round(x/12),Math.round(z/12));
          if(!placed.has(slot)){placed.add(slot);poles.push({x,z,angle:0,w:0,axis:new T.Vector3(1,0,0),dirty:true});}
        }
      }
    }
    for(const feature of bucket.buildings) {
      const data=structure(buildings,feature);
      structures.push(data);
      if(data.base<2.4)indexBounds(grid,data,data);
    }
    made(roads,roadAxes,group);
    const skyline=made(buildings,buildingMaterial,group);
    if(skyline)skyline.material.side=T.DoubleSide;
    const trunks=new T.InstancedMesh(poleGeometry,poleMaterial,poles.length);
    const lamps=new T.InstancedMesh(poleLampGeometry,lampMaterial,poles.length);
    trunks.frustumCulled=lamps.frustumCulled=false;
    group.add(trunks,lamps);scene.add(group);
    const original=new Float32Array(buildings.p), originalColor=new Float32Array(buildings.c);
    const state={group,slab,grid,structures,poles,trunks,lamps,skyline,original,originalColor,dirty:false};
    for(const b of structures) {
      b.chunk=state;
      const dents=damageMemory.get(b.id);
      if(dents)for(const dent of dents)dentBuilding(b,...dent,false);
    }
    mounted.set(id,state);
  }
  function disposeGroup(group) {
    scene.remove(group);
    group.traverse(object=>{
      if(object.isInstancedMesh)object.dispose();
      else if(object.geometry)object.geometry.dispose();
    });
  }
  function unmount(id,entry){
    mounted.delete(id);disposeGroup(entry.group);
  }
  function terrain(id,slab) {
    const out=buffer(), group=new T.Group();
    for(const [tag,rings] of slab.areas)surface(out,rings,tag==='water'?.011:.004,groundColors[tag]);
    made(out,terrainMaterial,group);scene.add(group);cityGround.set(id,group);
  }
  let visibleRadius=1;
  function refresh(x,z){
    const cx=Math.floor((originX+x/scale)*split),cz=Math.floor((originZ+z/scale)*split);
    const wanted=new Set(), tiles=new Set();
    for(let dx=-visibleRadius;dx<=visibleRadius;dx++)for(let dz=-visibleRadius;dz<=visibleRadius;dz++) {
      const ix=cx+dx, iz=cz+dz, id=key(ix,iz),tx=Math.floor(ix/split),tz=Math.floor(iz/split), tileId=key(tx,tz);
      wanted.add(id);tiles.add(tileId);request(tx,tz);
      const cached=slabs.get(tileId);
      if(!cached)continue;
      cached.access=performance.now();
      if(!cityGround.has(tileId))terrain(tileId,cached);
      const bucket=cached.buckets.get(id);
      if(bucket&&!mounted.has(id))mount(id,bucket,tileId);
    }
    for(const [id,entry] of mounted)if(!wanted.has(id))unmount(id,entry);
    for(const [id,group] of cityGround)if(!tiles.has(id)){disposeGroup(group);cityGround.delete(id);}
    if(slabs.size>11) {
      const old=[...slabs].filter(([id])=>!tiles.has(id)).sort((a,b)=>a[1].access-b[1].access);
      for(const [id] of old.slice(0,slabs.size-11))slabs.delete(id);
    }
  }
  function dentBuilding(b,x,z,nx,nz,severity,remember=true) {
    if(severity<4)return;
    const {chunk}=b, geo=chunk.skyline.geometry, pos=geo.attributes.position,color=geo.attributes.color;
    const amount=Math.min(1.15,severity*.029);
    for(let i=b.first;i<b.last;i++) {
      const j=i*3, ox=chunk.original[j],oy=chunk.original[j+1],oz=chunk.original[j+2];
      const distance=Math.hypot(ox-x,(oy-.85)*.74,oz-z);
      if(distance>6)continue;
      const weight=(1-distance/6)**2, shift=amount*weight;
      const xx=clamp(pos.getX(i)-nx*shift,ox-1.35,ox+1.35),zz=clamp(pos.getZ(i)-nz*shift,oz-1.35,oz+1.35);
      pos.setXYZ(i,xx,Math.max(0,pos.getY(i)-shift*.16),zz);
      const darken=1-Math.min(.58,Math.hypot(xx-ox,zz-oz)*.42);
      color.setXYZ(i,chunk.originalColor[j]*darken,chunk.originalColor[j+1]*darken,chunk.originalColor[j+2]*darken);
    }
    chunk.dirty=true;
    if(remember) {
      const effects=damageMemory.get(b.id)??[];
      if(effects.length<12)effects.push([x,z,nx,nz,severity]);
      damageMemory.set(b.id,effects);
      if(damageMemory.size>180)damageMemory.delete(damageMemory.keys().next().value);
    }
  }
  function colliders(x,z) {
    const result=new Set(),cx=Math.floor(x/cellSize),cz=Math.floor(z/cellSize);
    for(const chunk of mounted.values())
      for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)
        for(const b of chunk.grid.get(key(cx+dx,cz+dz))??[])result.add(b);
    return result;
  }
  function bumpPoles(x,z,vx,vz,reach) {
    let count=0;
    for(const chunk of mounted.values())for(const p of chunk.poles) {
      if(p.angle>.30||p.w>0||(p.x-x)**2+(p.z-z)**2>reach**2)continue;
      const speed=Math.hypot(vx,vz);
      if(speed<3)continue;
      p.axis.set(vz,0,-vx).normalize();p.w=Math.min(4.8,speed*.25);p.dirty=true;count++;
    }
    return count;
  }
  function animate(dt,night) {
    lampMaterial.emissiveIntensity=.18+night*1.2;
    for(const chunk of mounted.values()) {
      if(chunk.dirty) {
        const geo=chunk.skyline.geometry;
        geo.attributes.position.needsUpdate=geo.attributes.color.needsUpdate=true;geo.computeVertexNormals();chunk.dirty=false;
      }
      let changed=false;
      for(const [i,p] of chunk.poles.entries()) {
        if(p.w>0) {
          p.w+=dt*6*Math.max(.15,Math.sin(p.angle));
          p.angle=Math.min(Math.PI*.5,p.angle+p.w*dt);
          if(p.angle>=Math.PI*.5)p.w=0;
          p.dirty=true;
        }
        if(!p.dirty)continue;
        scratch.quaternion.setFromAxisAngle(p.axis,p.angle);
        pivot.copy(up).applyQuaternion(scratch.quaternion);
        scratch.position.set(p.x+pivot.x*2.2,Math.max(.11,pivot.y*2.2),p.z+pivot.z*2.2);
        scratch.updateMatrix();chunk.trunks.setMatrixAt(i,scratch.matrix);
        scratch.position.set(p.x+pivot.x*4.35,Math.max(.12,pivot.y*4.35),p.z+pivot.z*4.35);
        scratch.updateMatrix();chunk.lamps.setMatrixAt(i,scratch.matrix);
        p.dirty=false;changed=true;
      }
      if(changed)chunk.trunks.instanceMatrix.needsUpdate=chunk.lamps.instanceMatrix.needsUpdate=true;
    }
  }
  refresh(spawn.x,spawn.z);
  const available=(x,z)=>{
    const tx=Math.floor(originX+x/scale),tz=Math.floor(originZ+z/scale);
    const slab=slabs.get(key(tx,tz));
    return !!slab&&(!slab.partial||Math.hypot(x,z)<scale*.16);
  };
  return {spawn,refresh,colliders,dentBuilding,bumpPoles,animate,available,chunkCount:()=>mounted.size,
    streaming:()=>inflight.size>0,limitView:n=>{visibleRadius=n;}};
}
