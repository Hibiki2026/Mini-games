'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const crypto=require('node:crypto');
const source=fs.readFileSync(__dirname+'/world.js','utf8');
function load(){const context={};vm.createContext(context);vm.runInContext(source,context);return context.CleanWorld;}
const W=load();
const plain=v=>JSON.parse(JSON.stringify(v));
const zones=[];
W.STAGES.forEach((s,si)=>s.zones.forEach((_,zi)=>zones.push(W.plan(si,zi))));

// A conservative standing-player navigation model: no jumping, no furniture
// clipping, 32 cm body radius and 3 m straight-line tool reach. This catches
// inaccessible work, rather than merely checking that task coordinates exist.
function obstacles(p,includeShifts=false){
 const out=p.fixtures.map(f=>({x:f.x,z:f.z,wx:f.w/2,dz:f.d/2,h:f.h}));
 for(const b of p.bins)out.push({x:b.x,z:b.z,wx:.68,dz:.75,h:1.35,bin:b.id});
 if(includeShifts)for(const t of p.tasks)if(t.kind==='shift')out.push({x:t.x,z:t.z,wx:.7,dz:.7,h:.96,id:t.id});
 return out;
}
function walkMap(p,obs){
 const step=.42,minX=-p.w/2+.45,minZ=-p.d/2+.45;
 const nx=Math.floor((p.w-.9)/step)+1,nz=Math.floor((p.d-.9)/step)+1;
 const open=new Uint8Array(nx*nz),visited=new Uint8Array(nx*nz),points=[];
 const free=(x,z)=>!obs.some(o=>Math.abs(x-o.x)<o.wx+.32&&Math.abs(z-o.z)<o.dz+.32);
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)open[j*nx+i]=+free(minX+i*step,minZ+j*step);
 const spawn={x:0,z:p.d/2-3.35};assert(free(spawn.x,spawn.z),p.key+' spawn blocked');
 let best=-1,dist=Infinity;
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)if(open[j*nx+i]){const d=(minX+i*step-spawn.x)**2+(minZ+j*step-spawn.z)**2;if(d<dist){dist=d;best=j*nx+i;}}
 const queue=[best];visited[best]=1;
 for(let k=0;k<queue.length;k++){
  const cur=queue[k],i=cur%nx,j=Math.floor(cur/nx);points.push({x:minX+i*step,z:minZ+j*step});
  for(const [ni,nj] of [[i+1,j],[i-1,j],[i,j+1],[i,j-1]]){
   if(ni<0||ni>=nx||nj<0||nj>=nz)continue;const id=nj*nx+ni;
   if(open[id]&&!visited[id]){visited[id]=1;queue.push(id);}
  }
 }
 return points;
}
function blocks(a,b,o){
 let low=0,high=1;
 for(const [axis,min,max] of [['x',o.x-o.wx,o.x+o.wx],['y',0,o.h],['z',o.z-o.dz,o.z+o.dz]]){
  const d=b[axis]-a[axis];
  if(Math.abs(d)<1e-9){if(a[axis]<min||a[axis]>max)return false;continue;}
  let t1=(min-a[axis])/d,t2=(max-a[axis])/d;
  if(t1>t2)[t1,t2]=[t2,t1];low=Math.max(low,t1);high=Math.min(high,t2);
  if(low>high)return false;
 }
 return high>0&&low<.996;
}
function reachable(task,points,obs){
 const tx=task.x,ty=task.y,tz=task.z;
 for(const p of points){
  if((p.x-tx)**2+(p.z-tz)**2+(1.62-ty)**2>9)continue;
  const eye={x:p.x,y:1.62,z:p.z};
  if(!obs.some(o=>o.id!==task.id&&blocks(eye,task,o)))return true;
 }
 return false;
}

test('campaign has 12 substantial contracts and 75 stable deterministic areas',()=>{
 assert.equal(W.STAGES.length,12);assert.equal(zones.length,75);
 assert.equal(W.stageTotals.reduce((a,b)=>a+b,0),24801);
 assert(W.stageTotals.every(n=>n>=800));
 assert.equal(crypto.createHash('sha256').update(JSON.stringify(zones.map(p=>p.tasks))).digest('hex'),'6b32d37743be998fdac8a324ac36322b83278c1a8f1d21b659f1996a78585e71','Version 1 task IDs or layouts changed');
 const again=load();
 for(const p of zones){
  assert.deepEqual(plain(p),plain(again.plan(p.s,p.z)),p.key+' generation differs');
  assert(p.tasks.length>=150,p.key+' is too small');
  for(const [i,t] of p.tasks.entries()){
   assert.equal(t.id,i,p.key+' unstable task index');assert(W.K[t.kind]);
   assert([t.x,t.y,t.z,t.time,t.size].every(Number.isFinite));
   assert(t.time>0&&t.size>0);
   assert(Math.abs(t.x)<p.w/2&&Math.abs(t.z)<p.d/2);
   if(t.hiddenBy!==undefined){assert(t.hiddenBy<t.id);assert.equal(p.tasks[t.hiddenBy].kind,'shift');}
  }
 }
});

test('all furniture-top stains lie fully on a solid modeled top',()=>{
 let surfaces=0;
 const valid=new Set(['desk','table','dresser','cabinet','counter','workbench','crate','pallet','laundry','machine','schooldesk','bench']);
 for(const p of zones)for(const t of p.tasks){
  if(t.face!=='floor'||t.y<.1)continue;surfaces++;
  const f=p.fixtures[t.surfaceFixture];assert(f,p.key+' missing surface reference');
  assert(valid.has(f.type));assert.equal(t.y,f.h+.018);
  assert(Math.abs(t.x-f.x)+t.size/2<=f.w/2,p.key+' stain over top edge');
  assert(Math.abs(t.z-f.z)+t.size/2<=f.d/2,p.key+' stain over top edge');
 }
 assert(surfaces>500);
});

test('every shift obstacle is initially removable and all work has a walkable visible approach',()=>{
 let checked=0;
 for(const p of zones){
  const all=obstacles(p,true),initialPoints=walkMap(p,all);
  assert.equal(p.haulDestination.id,'bulk');
  assert(reachable(p.haulDestination,initialPoints,all),p.key+' hauling dropoff inaccessible');
  for(const t of p.tasks.filter(t=>t.kind==='shift'))assert(reachable(t,initialPoints,all),p.key+' shift '+t.id+' inaccessible');
  const obs=obstacles(p),points=walkMap(p,obs);
  for(const t of p.tasks){assert(reachable(t,points,obs),p.key+' task '+t.id+' '+t.kind+' inaccessible');checked++;}
 }
 assert.equal(checked,24801);
});

test('save round trip preserves completed work, partial progress, carry and settings',()=>{
 const st=W.fresh(),p=zones[0],rec=W.record(st,0,0);
 const trash=p.tasks.find(t=>t.kind==='trash'),tidy=p.tasks.find(t=>t.kind==='tidy'),wash=p.tasks.find(t=>t.kind==='wash'&&t.hiddenBy===undefined);
 rec.done=[0,1,trash.id];rec.work[wash.id]=.456;rec.carry=[tidy.id];rec.seconds=1234;
 rec.precision[wash.id]=Array(W.precisionCount(wash)).fill(.456);
 st.coins=2845;st.upgrades.hand=4;st.sensitivity=1.3;st.headbob=false;st.tutorial=true;
 st.pose={key:'0:0',x:2,z:3,yaw:.6,pitch:-.2};
 assert.deepEqual(plain(W.sanitize(plain(st))),plain(st));
});

test('v1 scalar dirt progress migrates into a persistent precision mask',()=>{
 const st=W.fresh(),p=zones[0],task=p.tasks.find(t=>t.kind==='wipe'&&t.hiddenBy===undefined);
 st.records['0:0']={done:[],work:{[task.id]:.37},carry:[],seconds:100,paid:false};
 delete st.helpers;delete st.helpersEnabled;
 const clean=W.sanitize(st),rec=clean.records['0:0'];
 assert.equal(rec.work[task.id],.37);assert.equal(rec.precision[task.id].length,W.precisionCount(task));
 assert(rec.precision[task.id].every(v=>v===.37));assert.equal(clean.helpersEnabled,true);
 assert.deepEqual(plain(clean.helpers),{cleaner:0,sorter:0,porter:0});
});

test('loaded cargo exposes hidden dirt and cannot have duplicate owners',()=>{
 const st=W.fresh(),p=zones[0],rec=W.record(st,0,0),hidden=p.tasks.find(t=>t.hiddenBy!==undefined),parent=hidden.hiddenBy;
 st.helpers={cleaner:1,sorter:2,porter:2};st.helpersEnabled=false;
 const trash=p.tasks.find(t=>t.kind==='trash');
 rec.cart=[parent,parent];rec.helperCargo={'porter:0':parent,'sorter:0':trash.id,'sorter:1':trash.id,'sorter:8':trash.id};
 rec.done=[hidden.id];
 const clean=W.sanitize(st),out=clean.records['0:0'];
 assert.deepEqual(plain(out.cart),[parent]);assert.deepEqual(plain(out.done),[hidden.id]);
 assert.deepEqual(plain(out.helperCargo),{'sorter:0':trash.id});assert.equal(clean.helpersEnabled,false);
 rec.cart=[];rec.helperCargo={'porter:0':parent};rec.done=[];rec.work[hidden.id]=.2;
 const moved=W.sanitize(st).records['0:0'];assert.equal(moved.work[hidden.id],.2);assert.equal(moved.precision[hidden.id].length,W.precisionCount(hidden));
});

test('malformed saves cannot create duplicate progress, inaccessible completion or non-finite state',()=>{
 assert.throws(()=>W.sanitize({version:1,records:[]}));
 assert.throws(()=>W.sanitize(null));
 const st=W.fresh(),p=zones[0],rec=W.record(st,0,0),trash=p.tasks.find(t=>t.kind==='trash');
 rec.done=[1,1,-1,1e9,'2',trash.id];rec.work={'00':.7,'-1':.6,2:Infinity,3:.9,[trash.id]:.4};
 rec.carry=[1,trash.id,trash.id,2,NaN];rec.seconds=Infinity;rec.paid=true;
 st.records['00:0']={done:p.tasks.map(t=>t.id)};st.records['99:0']={done:[0]};
 st.coins=Infinity;st.seconds=NaN;st.upgrades.hand=Infinity;st.stage=Infinity;
 st.paidStages=[0,0,99];st.sensitivity=Infinity;st.pose={key:'0:0',x:NaN,z:2,yaw:0,pitch:0};
 const clean=W.sanitize(st),out=clean.records['0:0'];
 assert.deepEqual(plain(out.done),[trash.id]);assert.equal(out.paid,false);assert.deepEqual(plain(out.carry),[]);
 assert.deepEqual(Object.keys(out.work),[]);assert.deepEqual(Object.keys(clean.records),['0:0']);
 assert.equal(clean.coins,0);assert.equal(clean.seconds,0);assert.equal(clean.upgrades.hand,1);
 assert.equal(clean.sensitivity,1);assert.equal(clean.pose,null);assert.deepEqual(plain(clean.paidStages),[]);
});

test('full campaign completion and paid rewards survive export/import without resetting advanced progress',()=>{
 const st=W.fresh();
 for(const p of zones){const r=W.record(st,p.s,p.z);r.done=p.tasks.map(t=>t.id);r.paid=true;}
 st.paidStages=W.STAGES.map((_,i)=>i);st.stage=11;st.zone=8;st.coins=99999;
 const restored=W.sanitize(plain(st));assert.equal(restored.stage,11);assert.equal(restored.zone,8);
 for(let i=0;i<12;i++){assert(W.unlocked(restored,i));assert.equal(W.stageProgress(restored,i).done,W.stageTotals[i]);}
 assert.deepEqual(plain(restored),plain(st));
 assert.equal(W.unlocked(restored,-1),false);assert.equal(W.unlocked(restored,12),false);
});
