'use strict';
const assert=require('node:assert/strict'),{create}=require('./form-state.js');
const f=create();assert.equal(f.power(0,0),1);
f.point(0,0);f.point(0,1);assert(!f.hot(0,1));assert(f.point(0,2));assert.equal(f.power(0,2),1.12);assert(!f.hot(1,2));
assert(!f.hot(0,14));for(let i=0;i<5;i++)f.skill(1,20+i);assert(f.hot(1,24));assert.equal(f.power(1,24),1.12);
f.reset();for(let i=0;i<20;i++)f.point(i%2,i);assert(!f.hot(0,20));assert(!f.hot(1,20));
console.log('PASS: symmetric, bounded 12-second form, technical skills, streak reset and expiry');
