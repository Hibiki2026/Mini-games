import * as T from '../deep-clean/vendor/three.module.js';
import { canvasYard } from './canvas-yard.js';

const cube = new T.BoxGeometry(1, 1, 1);
const wheel = new T.CylinderGeometry(.48, .48, .32, 16);
wheel.rotateZ(Math.PI / 2);
const materials = new Map();

function material(color) {
  if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({color, roughness:.85}));
  return materials.get(color);
}

export function block(parent, x, y, z, w, h, d, color) {
  const m = new T.Mesh(cube, material(color));
  m.position.set(x,y,z);
  m.scale.set(w,h,d);
  parent.add(m);
  return m;
}

export function sign(parent, text, x, z, w, d, color = '#e5ddbf') {
  const image = document.createElement('canvas');
  image.width = 512;
  image.height = 128;
  const ctx = image.getContext('2d');
  ctx.font = '900 88px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text,256,66,500);
  const texture = new T.CanvasTexture(image);
  texture.colorSpace = T.SRGBColorSpace;
  const mesh = new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false}));
  mesh.rotation.x = -Math.PI/2;
  mesh.position.set(x,.021,z);
  parent.add(mesh);
}

function slab() {
  const image = document.createElement('canvas');
  image.width = image.height = 512;
  const c = image.getContext('2d');
  c.fillStyle = '#929891'; c.fillRect(0,0,512,512);
  let seed = 433;
  for(let i=0;i<21000;i++){
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    const x=seed%512;
    const y=(seed>>>14)%512;
    c.fillStyle=i%2?'#f4f2df27':'#3544402c';
    c.fillRect(x,y,1+i%4,1+i%3);
  }
  c.strokeStyle='#53615b'; c.lineWidth=2; c.strokeRect(0,0,512,512);
  const map=new T.CanvasTexture(image);
  map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.repeat.set(8,8);
  map.anisotropy=4;
  const surface = new T.Mesh(new T.PlaneGeometry(40,40),new T.MeshStandardMaterial({map,roughness:1}));
  surface.rotation.x=-Math.PI/2;
  return surface;
}

export function makeYard(canvas){
  const scene=new T.Scene();
  scene.background=new T.Color(0x566863);
  scene.fog=new T.Fog(0x566863,30,53);
  const options={antialias:true,powerPreference:'high-performance'};
  const context=canvas.getContext('webgl2',options);
  const renderer=context?new T.WebGLRenderer({canvas,context,...options}):canvasYard(canvas);
  if(context){
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
    renderer.outputColorSpace=T.SRGBColorSpace;
  }
  const camera=new T.OrthographicCamera(-10,10,7,-7,.1,90);
  scene.add(new T.HemisphereLight(0xe9f3ff,0x746b59,2.05));
  const sun=new T.DirectionalLight(0xffe5b6,2.65);
  sun.position.set(-9,16,8);
  scene.add(sun,slab());
  block(scene,0,.44,11.5,23,1,2.5,0x536560);
  block(scene,0,.04,10.1,23,.13,.36,0xa9ad9d);
  for(let i=-10;i<11;i+=2) block(scene,i,.04,9.7,1.1,.022,.1,0xe6be62);
  for(const [x,width] of [[-9.65,8.7],[.55,3.0],[10.2,7.6]]){
    block(scene,x,1.45,-11.8,width,3,.55,0x6a7b73);
  }
  block(scene,0,3.01,-11.7,28,.22,.75,0x404f4b);
  for(let i=-12;i<=12;i+=4){
    if(Math.abs(i+3.25)>2.3&&Math.abs(i-4.35)>2.3){
      block(scene,i,1.46,-11.45,.19,2.9,.24,0x4b5f57);
      block(scene,i,.25,-10.9,.21,.5,.23,0xe3a849);
    }
    block(scene,i,.025,-9.5,2.25,.021,.14,0xeff0d5);
  }
  for(const x of [-10,10]){
    block(scene,x,.025,1,.14,.025,16,0xe0b958);
    for(let z=-8;z<10;z+=3) block(scene,x,.18,z,.28,.36,.28,0xd9a044);
  }
  for(let i=0;i<6;i++){
    const z=-8.7+i*1.02;
    block(scene,-11.75,.26,z,1.1,.5,.84,0x7d6d48);
    block(scene,-11.75,.54,z,.95,.09,.71,0x9c8659);
  }
  sign(scene,'DISPATCH',.5,8.4,5,1.25);
  return {scene,camera,renderer};
}

export function laneMark(scene,x,id){
  const group=new T.Group();
  group.position.x=x;
  scene.add(group);
  for(const side of [-1,1]){
    block(group,side*1.84,.018,-5.8,.13,.015,7.4,0xf6c865);
    for(let i=0;i<4;i++) block(group,side*1.84,.018,-.8+i*.79,.085,.015,.46,0xe9e3c8);
  }
  sign(group,id,0,2.65,1.65,.7);
  return group;
}

export function makeTruck(width, length, color) {
  const group=new T.Group();
  const dark=0x263838, silver=0x8e9f96, rail=0xc4cfc0;
  block(group,0,.063,-length/2-.55,width+.3,.044,length+2.4,0x5c6861);
  block(group,0,.4,-length/2,width,.24,length+.14,dark);
  block(group,0,.67,-length/2,width,.18,length,0x899486);
  for(let i=0;i<8;i++) block(group,0,.772,-(i+.5)*length/8,width-.16,.018,.037,0x657971);
  for(const side of [-1,1]){
    block(group,side*(width/2-.054),.97,-length/2,.108,.45,length,rail);
    block(group,side*(width/2-.054),1.22,-length/2,.13,.064,length,color);
    for(const z of [-.63,-length-1.23]){
      const tire=new T.Mesh(wheel,material(dark));
      tire.position.set(side*(width/2-.03),.47,z);
      group.add(tire);
      block(group,side*(width/2+.14),.47,z,.035,.33,.33,silver);
    }
    block(group,side*(width/2-.18),.52,.015,.29,.12,.09,0xe05e39);
  }
  block(group,0,1.04,-length-.95,width*.93,1.48,1.8,color);
  block(group,0,1.7,-length-1.12,width*.73,.39,1.44,0x263f43);
  block(group,0,1.95,-length-.93,width*.9,.13,1.67,color);
  for(const side of [-1,1]) block(group,side*(width/2+.04),1.62,-length-1.26,.22,.25,.22,dark);
  block(group,0,1.02,-length+.08,width-.1,.48,.12,rail);
  block(group,0,.66,.015,width,.075,.115,0xeec563);
  const gate=new T.Group();
  gate.position.set(0,.76,0);
  block(gate,0,.045,.32,width-.1,.09,.65,0x91a092);
  block(gate,0,.095,.56,width-.14,.025,.13,0xf6c256);
  group.add(gate);
  return {group,gate};
}

export function makeBox(w,d,h,color) {
  const m=new T.Group();
  block(m,0,h/2,0,w,h,d,color);
  block(m,0,h+.007,0,w*.235,.017,d*.998,0xe2bd80);
  block(m,0,h*.82,d/2+.004,w*.235,h*.36,.012,0xe2bd80);
  block(m,-w*.27,h+.013,-d*.2,w*.26,.014,d*.26,0xffeed0);
  block(m,-w*.27,h+.022,-d*.2,w*.17,.012,d*.034,0x59665d);
  block(m,w*.27,h*.51,d/2+.009,w*.22,h*.18,.014,0xeccf9f);
  return m;
}

export function beltMesh(points, color, arrows){
  const group=new T.Group();
  const positions=[],indices=[];
  const width=.42;
  for(let i=0;i<points.length;i++){
    const previous=points[Math.max(0,i-1)], next=points[Math.min(points.length-1,i+1)];
    const direction=next.clone().sub(previous).normalize();
    const side=new T.Vector2(-direction.y,direction.x).multiplyScalar(width);
    const p=points[i];
    positions.push(p.x+side.x,.085,p.y+side.y,p.x-side.x,.085,p.y-side.y);
    if(i){
      const j=i*2;
      indices.push(j-2,j,j-1,j-1,j,j+1);
    }
  }
  const track=new T.BufferGeometry();
  track.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  track.setIndex(indices);
  track.computeVertexNormals();
  const trackMaterial=new T.MeshBasicMaterial({color,side:T.DoubleSide});
  group.add(new T.Mesh(track,trackMaterial));
  if(arrows){
    const decals=[], rollers=[];
    let remaining=.44, rollerOffset=.12;
    for(let i=1;i<points.length;i++){
      const start=points[i-1], end=points[i];
      const dir=end.clone().sub(start);
      const len=dir.length();
      dir.normalize();
      while(remaining<=len){
        const p=start.clone().addScaledVector(dir,remaining);
        const side=new T.Vector2(-dir.y,dir.x);
        for(const [a,b] of [[.19,0],[-.16,-.22],[-.09,0],[.19,0],[-.09,0],[-.16,.22]]){
          decals.push(p.x+dir.x*a+side.x*b,.095,p.y+dir.y*a+side.y*b);
        }
        remaining+=.77;
      }
      remaining-=len;
      while(rollerOffset<=len){
        const r=start.clone().addScaledVector(dir,rollerOffset);
        const side=new T.Vector2(-dir.y,dir.x);
        for(const [along,across] of [[-.025,-.37],[.025,-.37],[-.025,.37],[-.025,.37],[.025,-.37],[.025,.37]]){
          rollers.push(r.x+dir.x*along+side.x*across,.089,r.y+dir.y*along+side.y*across);
        }
        rollerOffset+=.18;
      }
      rollerOffset-=len;
    }
    const rollerGeo=new T.BufferGeometry();
    rollerGeo.setAttribute('position',new T.Float32BufferAttribute(rollers,3));
    group.add(new T.Mesh(rollerGeo,new T.MeshBasicMaterial({color:0x77877b,side:T.DoubleSide})));
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(decals,3));
    group.add(new T.Mesh(geo,new T.MeshBasicMaterial({color:0xffcc65,side:T.DoubleSide})));
  }
  return group;
}
