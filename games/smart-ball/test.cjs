'use strict';
const assert=require('node:assert/strict');
const p=require('./game.js');
function shot(s,power){const n=s.n,sum=s.sum;assert(p.fire(s,power));assert(!p.fire(s,1),'cannot launch two balls');let result,drop=false;for(let i=0;i<5600&&s.ball;i++){p.step(s,(kind,b,h,v)=>{if(kind==='fall'){drop=true;assert.equal(s.n,n);assert.equal(s.sum,sum);}if(['weak','hit','miss'].includes(kind))result={kind,h,b,v};});}assert(result,'shot must resolve');assert.equal(s.n,n+(result.kind==='weak'?0:1));assert.equal(s.log.length,s.n);if(result.kind==='hit')assert(drop);return result;}
const counts=Array(8).fill(0),signatures=new Set();for(let id=0;id<16;id++){const b=p.makeBoard(id);signatures.add(JSON.stringify([b.p,b.w,b.holes,b.m]));for(const mode of p.supported[id])counts[mode]++;let hits=0;for(const power of [.46,.48,.5,.54,.58,.62,.66,.7,.74,.78,.82,.86,.9,.94,.98,1]){const s=p.createRun(id,0);const r=shot(s,power);if(r.kind==='hit')hits++;}assert(hits>0,'unreachable board '+id);}assert.equal(signatures.size,16);assert(counts.every((n,i)=>i===6||n>=2));
let s=p.createRun(0,0);assert.equal(shot(s,.22).kind,'weak');assert.equal(s.n,0);assert.equal(shot(s,.68).kind,'hit');assert.equal(shot(s,.78).kind,'miss');for(let i=0;i<8;i++)shot(s,.68);assert.equal(s.n,10);assert.equal(s.phase,'done');assert(!p.fire(s,1));
s=p.createRun(-1,0);assert.equal(shot(s,.22).kind,'weak');assert(shot(s,.7).b.entered);s=p.createRun(-1,0);let r=shot(s,.7);assert.equal(r.kind,'hit');assert.equal(r.h.id,0);assert(r.b.hit.size>0);
s=p.createRun(3,1);for(const v of [.56,.56,.516,.476])shot(s,v);assert.equal(s.filled.size,3);assert.equal(p.bingo(s),1);assert.equal(p.metric(s),1);
s=p.createRun(1,2);const target=p.targetId(s);shot(s,.22);assert.equal(p.targetId(s),target);let found=false;for(let i=456;i<=1000;i++){const sample=p.createRun(1,2);r=shot(sample,i/1000);if(r.kind==='hit'&&r.h.id===target){shot(s,i/1000);assert.equal(s.target,1);found=true;break;}}assert(found);
s=p.createRun(0,3);shot(s,.68);shot(s,.68);assert.equal(p.metric(s),1);
s=p.createRun(0,4);r=shot(s,.48);assert.equal(r.kind,'hit');assert(r.b.hit.size>0);assert.equal(s.sum,r.h.value+5*r.b.hit.size);
s=p.createRun(0,5);for(let i=0;i<10;i++)shot(s,.68);assert(s.sum>s.board.goal);assert.equal(p.metric(s),s.sum-s.board.goal);
// Rapid fire: reservations, several live marbles, weak-shot refund, and finish only after all 10 settle.
s=p.createRun(0,0);let launched=0,maxLive=0,weak=0,hits=0,misses=0;
for(let i=0;i<12000&&s.phase!=='done';i++){if(p.canFire(s)){const power=launched===0?.22:[.68,.78,.56,.52,.72][launched%5];if(p.fire(s,power))launched++;}p.step(s,(kind)=>{if(kind==='weak')weak++;if(kind==='hit')hits++;if(kind==='miss')misses++;});maxLive=Math.max(maxLive,s.balls.length);assert(s.n+s.balls.length<=10);assert.equal(s.log.length,s.n);if(s.phase==='done'){assert.equal(s.n,10);assert.equal(s.balls.length,0);}}
assert.equal(s.phase,'done');assert(maxLive>=2);assert(weak>=1);assert.equal(launched,10+weak);assert.equal(hits+misses,10);assert(!p.fire(s,1));
s=p.createRun(-1,0);assert(p.fire(s,.7));for(let i=0;i<250;i++){p.step(s);if(s.ball)assert(!p.canFire(s));}
const a={x:100,y:100,vx:100,vy:0},b={x:120,y:100,vx:0,vy:0};p.collideBalls(a,b,()=>{});assert(a.vx<b.vx);assert(b.x-a.x>=22);
console.log('PASS: rapid launch, concurrent reservations, weak refund, marble collision, 10 resolved results, tutorial sequential.');
console.log('PASS: 16 layouts, each rule >=2 boards, weak/strong, collision/capture, 10-ball limit, training, bingo line + duplicate, ordered target, unique colors, peg combo, exact score over target.');

// Unlimited time attack: starts on the first real launch, never stops at ten, then settles every live marble.
for(const seconds of [30,60,120]){const t=p.createRun(0,6,seconds);p.advanceClock(t,5);assert.equal(t.remaining,seconds);assert(!p.fire(t,0));assert.equal(t.started,false);let launched=0,maxLive=0;for(let i=0;i<(seconds+24)*240&&t.phase!=='done';i++){if(p.canFire(t)&&p.fire(t,.68))launched++;p.step(t);maxLive=Math.max(maxLive,t.balls.length);assert(t.balls.length<=p.LIVE_LIMIT);if(t.remaining===0)assert(!p.canFire(t));}assert.equal(t.phase,'done');assert.equal(t.remaining,0);assert.equal(t.balls.length,0);assert(t.n>10);assert(launched>10);assert(maxLive>1);assert.equal(t.n,t.log.length);assert.equal(p.bestKey(t),'0:6:'+seconds);}
let clock=p.createRun(0,6,30);p.fire(clock,.68);p.advanceClock(clock,30);assert.equal(clock.remaining,0);assert(clock.phase!=='done');for(let i=0;i<6000&&clock.phase!=='done';i++)p.step(clock);assert.equal(clock.phase,'done');assert.equal(clock.n,1);
for(let id=0;id<16;id++){const x=p.createRun(id,0),h=p.aimFor(x);assert(h);const a=p.hintFor(x,h.id);if(a)assert(a[2]>=a[0]&&a[2]<=a[1]);}
const aim=p.createRun(3,1);aim.aim=4;assert.equal(p.aimFor(aim).id,4);const ordered=p.createRun(1,2);ordered.aim=3;assert.equal(p.aimFor(ordered).id,0);assert.equal(p.bestKey(ordered),'1:2');console.log('PASS: 30/60/120s unlimited balls, first shot clock, end lock + settling, distinct records, aim selection.');
// Closed bonus mouth is a collider; scoring requires a real capture, and gate rewards are mode-isolated.
let chain=p.createRun(0,7),bonus=chain.board.holes[p.gateId(chain)];
assert(!p.gateOpen(chain));assert.equal(p.bestKey(chain),'0:7');
function placeMarble(s,h){s.started=true;const b={id:++s.nextId,x:h.x,y:h.y,vx:0,vy:0,entered:true,age:1,still:0,hit:new Set(),power:.7,drop:0,hole:null};s.balls.push(b);return b;}
let locked=placeMarble(chain,bonus);p.step(chain);assert.equal(locked.hole,null);assert.equal(chain.n,0);assert.equal(chain.sum,0);chain.balls=[];
const trigger=chain.board.holes[0];placeMarble(chain,trigger);for(let i=0;i<90;i++)p.step(chain);assert(p.gateOpen(chain));assert.equal(chain.n,1);assert.equal(chain.sum,trigger.value);
placeMarble(chain,bonus);for(let i=0;i<90;i++)p.step(chain);assert.equal(chain.n,2);assert.equal(chain.sum,trigger.value+bonus.value*4);assert(!p.gateOpen(chain));assert.equal(chain.maxChain,2);
placeMarble(chain,trigger);for(let i=0;i<90;i++)p.step(chain);assert(p.gateOpen(chain));for(let i=0;i<1500;i++)p.step(chain);assert(!p.gateOpen(chain));assert.equal(chain.n,3);
const ordinary=p.createRun(0,0);placeMarble(ordinary,bonus);for(let i=0;i<90;i++)p.step(ordinary);assert.equal(ordinary.sum,bonus.value);
console.log('PASS: physical chain gate, six-second expiry, multiplier, no duplicate rewards, original scoring unchanged');
