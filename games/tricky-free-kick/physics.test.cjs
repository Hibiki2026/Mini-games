'use strict';
const assert=require('node:assert/strict'),{advance,createNet}=require('./kick-physics.js');
function simulate(weather={},spin=0){const p={x:0,y:1,z:20},v={x:0,y:4,z:-25};for(let i=0;i<120;i++)advance(p,v,spin,1/120,weather);return {p,v};}
const dry=simulate(),right=simulate({wind:1.4}),left=simulate({wind:-1.4}),wet=simulate({rain:true});assert.equal(dry.p.x,0);assert(right.p.x>0);assert(Math.abs(left.p.x+right.p.x)<1e-10);assert(wet.p.z>dry.p.z);assert(simulate({},1).p.x>0);assert.deepEqual(simulate({wind:1,rain:true}),simulate({wind:1,rain:true}));
const net=createNet(7.32,2.44);net.impact(1.4,1.2,25);net.step(1/60);const near=net.nodes.filter(n=>Math.hypot(n.x-1.4,n.y-1.2)<.4),far=net.nodes.filter(n=>n.x<-2);assert(Math.min(...near.map(n=>n.z))<-.01);assert(far.every(n=>n.z===0));for(let i=0;i<900;i++)net.step(1/120);assert(net.nodes.every(n=>Number.isFinite(n.z)&&Math.abs(n.z)<.002));assert(net.nodes.filter(n=>n.x===-3.66||n.x===3.66||n.y===0).every(n=>n.z===0));
console.log('PASS: deterministic dry/rain/wind, straight shots without spurious spin, localized spring net and damping');
