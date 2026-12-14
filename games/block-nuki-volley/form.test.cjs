'use strict';
const assert=require('node:assert/strict');
(async()=>{const c=await import('./court.js');function shoot(hot){const r=c.newRally(0);r.hot=[hot,false];while(r.t<c.jumpCue(r))c.step(r);c.jump(r);while(r.t<r.ideal-.008)c.step(r);assert(c.swing(r,0,900,100));return r;}
const normal=shoot(false),hot=shoot(true);assert.equal(hot.shot,'スマッシュ');assert(Math.abs(hot.vel.z/normal.vel.z-1.12)<1e-10);assert.equal(hot.ball.x,normal.ball.x);let miss=c.newRally(0);miss.hot=[true,true];assert(!c.swing(miss,0,900,100));assert(!miss.result?.won,'form never bypasses the actual contact window');console.log('PASS: real 12% smash speed boost, contact window unchanged');})().catch(e=>{console.error(e);process.exitCode=1});
