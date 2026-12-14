'use strict';
const assert=require('node:assert/strict'),{create}=require('./daily-life.js');
const home={node:'h',kind:'home',position:{x:0,z:0}},job={node:'w',kind:'work',position:{x:4,z:4}},school={node:'s',kind:'school',position:{x:0,z:4}},shop={node:'c',kind:'shopping',position:{x:4,z:0}};
const sites={h:home,w:job,s:school,c:shop};let routes=0;
function route(a,b){routes++;return [sites[a].position,{x:0,z:2},{x:4,z:2},sites[b].position];}
const worker=create({index:1,home,job,school,shop,route,speed:1}),student=create({index:0,home,job,school,shop,route,speed:1});
assert.equal(worker.desired(600),job);assert.equal(student.desired(600),school);assert.equal(student.desired(960),home);assert.equal(worker.desired(1110),shop);assert.equal(worker.desired(1320),home);
for(const minute of [600,1110,1320]){for(let i=0;i<300;i++){const previous={...worker.position};worker.step(minute,.1);assert(Math.hypot(worker.position.x-previous.x,worker.position.z-previous.z)<=.10001,'resident may not teleport');}assert.equal(worker.visible,false);assert.deepEqual(worker.position,worker.desired(minute).position);}
assert.equal(routes,3,'path computed once per actual trip, never every frame');
const trapped=create({index:1,home,job,school,shop,route:()=>[]});for(let i=0;i<500;i++)trapped.step(600,.1);assert.equal(trapped.visible,false);assert.deepEqual(trapped.position,home.position);
console.log('PASS: automatic worker/student/shopping/home schedules, road waypoints, bounded movement, route caching and disconnected buildings');
