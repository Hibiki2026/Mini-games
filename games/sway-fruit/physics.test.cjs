'use strict';
const assert=require('node:assert/strict');
const create=require('./physics.js');
const m=create(), tick=(n=1)=>{for(let i=0;i<n;i++)m.step();};
m.reset('harbor',123);m.state.fruits.push({level:0,x:-15,y:-60,vx:0,vy:0,spin:0,squash:0},{level:0,x:15,y:-60,vx:0,vy:0,spin:0,squash:0});tick();
assert.equal(m.state.fruits.length,1);assert.equal(m.state.fruits[0].level,1);assert.ok(m.state.score>0);
m.reset('harbor',123);m.state.fruits.push({level:4,x:165,y:-42,vx:0,vy:0,spin:0,squash:0});tick(100);assert.ok(m.state.angle>0);
const harbor=m.state.angle;m.reset('storm',123);m.state.fruits.push({level:4,x:165,y:-42,vx:0,vy:0,spin:0,squash:0});tick(100);assert.ok(m.state.angle>harbor);
m.reset('ocean',12);assert.ok(m.drop());assert.equal(m.drop(),false);tick(150);const data=m.exportState();const n=create();n.importState(data);assert.deepEqual(n.exportState(),data);tick(120);for(let i=0;i<120;i++)n.step();assert.deepEqual(n.exportState(),m.exportState());
assert.throws(()=>n.importState({...data,score:-1}));assert.throws(()=>n.importState({...data,level:'fake'}));
m.reset('storm',21);m.state.fruits.push({level:0,x:260,y:160,vx:0,vy:0,spin:0,squash:0});tick();assert.equal(m.state.over,true);
m.reset('harbor',2);m.state.fruits.push({level:8,x:-77,y:-80,vx:0,vy:0,spin:0,squash:0},{level:8,x:77,y:-80,vx:0,vy:0,spin:0,squash:0});tick();assert.equal(m.state.won,true);
m.reset('harbor',41);const heights=[];
for(let i=0;i<840;i++){tick();heights.push(m.seaMotion().heave);}
const harborRange=Math.max(...heights)-Math.min(...heights);
m.reset('storm',41);const rough=[];let roll=0;
for(let i=0;i<840;i++){tick();rough.push(m.seaMotion().heave);roll=Math.max(roll,Math.abs(m.state.angle));}
assert.ok(harborRange>5);assert.ok(Math.max(...rough)-Math.min(...rough)>harborRange*3);assert.ok(roll>.08);
assert.ok(Math.abs(m.world(0,0).y-(m.CY+m.seaMotion().heave))<1e-8);
assert.ok(m.waterY(50)!==m.waterY(650));
console.log('sway-fruit physics + wave tests passed');
