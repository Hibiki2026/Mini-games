'use strict';
// MATTER_PATH can point to the project's existing pinned Matter 0.20.0 CDN artifact.
const assert=require('node:assert/strict'),Matter=require(process.env.MATTER_PATH||'./vendor/matter.min.js');
globalThis.Matter=Matter;
const {supportedBodies}=require('./support.js');
const {Engine,Bodies,Body,Composite}=Matter;
function scene(){const engine=Engine.create({gravity:{x:0,y:1.45},enableSleeping:true});engine.positionIterations=12;engine.velocityIterations=10;const ground=Bodies.rectangle(0,16,240,32,{isStatic:true});Composite.add(engine.world,ground);return {engine,ground};}
function add(s,x,y,w=145,h=31){const b=Bodies.rectangle(x,y,w,h,{friction:.78,frictionStatic:1.1,restitution:.025,density:.00145});Composite.add(s.engine.world,b);return b;}
function tick(s,n){for(let i=0;i<n;i++)Engine.update(s.engine,1000/60);}
let s=scene(),a=add(s,0,-150);tick(s,240);assert(supportedBodies(s.engine,s.ground).has(a));assert(Math.abs(a.position.y+15.5)<2);
let b=add(s,10,a.position.y-70);tick(s,240);assert(supportedBodies(s.engine,s.ground).has(b));
const floating=add(s,0,-150);assert(!supportedBodies(s.engine,s.ground).has(floating),'no proximity-only support');
s=scene();a=add(s,55,-90);tick(s,240);assert(supportedBodies(s.engine,s.ground).has(a),'wide but supported overhang is legitimate');assert(a.position.y<0);
s=scene();a=add(s,190,-90);tick(s,240);assert(!supportedBodies(s.engine,s.ground).has(a));assert(a.position.y>150,'unsupported body falls under gravity');
s=scene();a=add(s,0,-17);Body.setAngle(a,.11);tick(s,1);assert(Math.abs(a.angle)>.04,'tilt must not be force-levelled');
// Test a tilted body on a physical ramp and a bridge supported by either column.
s=scene();const left=add(s,-60,-40,45,80),right=add(s,60,-40,45,80);tick(s,150);b=add(s,0,-100,190,28);tick(s,240);assert(supportedBodies(s.engine,s.ground).has(b));Composite.remove(s.engine.world,left);tick(s,120);assert([...supportedBodies(s.engine,s.ground)].every(x=>[s.ground,right,b].includes(x)));
console.log('PASS: actual ground and stacked contacts, overhang, unsupported fall, tilt, bridge support');
