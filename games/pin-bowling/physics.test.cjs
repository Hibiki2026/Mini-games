'use strict';
const assert=require('node:assert/strict'),p=require('./game.js');
const perfect=p.gameScore(Array.from({length:10},(_,i)=>i===9?[10,10,10]:[10]));assert.equal(perfect.total,300);
assert.equal(p.gameScore(Array.from({length:10},(_,i)=>i===9?[5,5,5]:[5,5])).total,150);
function shot(x,v,angle,curve){const s=p.newPhysics();p.launch(s,x,v,angle,curve);for(let i=0;i<180*30&&!s.done;i++)p.step(s);assert(s.done,'shot settles');assert.equal(s.pins.length,10,'no automatic pin deletion');assert(s.pins.every(b=>[b.x,b.z,b.vx,b.vz,b.angle,b.spin,b.dx,b.dz].every(Number.isFinite)));return s;}
const outcomes=new Set();let chains=0;for(const x of [-.7,-.3,0,.3,.7])for(const curve of [-.6,0,.6]){const s=shot(x,9,0,curve);outcomes.add(s.pins.filter(b=>b.fallen).length);chains+=s.chains;assert.deepEqual(shot(x,9,0,curve),s);}
assert(outcomes.size>=3);assert(chains>10,'pin-to-pin chains must occur');
const gutter=shot(.9,8,.19,0);assert(gutter.ball.gutter);assert.equal(gutter.pins.filter(b=>b.fallen).length,0);assert(gutter.ball.x>1.05);
const s=p.newPhysics([1,2]);const [a,b]=s.pins;Object.assign(a,{x:0,z:18,fallen:true,angle:Math.PI/2,dx:0,dz:1,vx:2});Object.assign(b,{x:.14,z:18.5,fallen:true,angle:Math.PI/2,dx:0,dz:1});p.contact(a,b,p.centers(a)[2],p.centers(b)[0],1.55,1.55,s,false);assert(Math.abs(a.spin)+Math.abs(b.spin)>.1,'off-centre collision creates angular momentum');const direction={x:a.dx,z:a.dz};p.step(s);assert(Math.abs(a.dx-direction.x)+Math.abs(a.dz-direction.z)>0,'physical capsule rotates with the rendered pin');
console.log('PASS: 300/150 scoring, 30 deterministic shots, contact chains, finite settling, gutter isolation, real pin rotation');
