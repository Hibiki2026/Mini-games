'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium,webkit}=require('playwright');
const base=process.env.TEST_URL||'http://127.0.0.1:3000';
(async()=>{const engine=process.env.TEST_WEBKIT?webkit:chromium;const b=await engine.launch(engine===chromium?{executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']}:{});try{for(const viewport of [{width:1024,height:768},{width:390,height:844}]){
 const context=await b.newContext({viewport,hasTouch:true,isMobile:true});await context.addInitScript(()=>{try{for(const id of ['badminton','block-nuki-volley','tricky-free-kick','pin-bowling'])localStorage.setItem('tutorial.hide.v2.'+id,'1')}catch{}});
 const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('https://cdn.jsdelivr.net/npm/three@*/build/three.module.js',r=>r.fulfill({path:'games/deep-clean/vendor/three.module.js',contentType:'application/javascript'}));
 await p.goto(base+'/games/badminton/');await p.waitForTimeout(3200);await p.locator('#quick').tap();
 const formTest=await p.evaluate(()=>{ball={x:0,y:2.6,z:3};shot('スマッシュ',0,-3,0);const regular=flight.T;for(let i=0;i<3;i++)form.point(0,clock);ball={x:0,y:2.6,z:3};shot('スマッシュ',0,-3,0);const boosted=flight.T;form.reset();for(let i=0;i<3;i++)form.point(1,clock);ball={x:0,y:2.6,z:-3};shot('スマッシュ',0,3,1);const opponent=flight.T;start('practice');for(let i=0;i<3;i++)form.point(0,clock);ball={x:0,y:2.6,z:3};shot('スマッシュ',0,-3,0);return {regular,boosted,opponent,practice:flight.T};});
 assert(Math.abs(formTest.regular/formTest.boosted-1.12)<1e-9);assert.equal(formTest.opponent,formTest.boosted);assert.equal(formTest.practice,formTest.regular);
 await p.goto(base+'/games/block-nuki-volley/');await p.waitForFunction(()=>document.querySelector('canvas').width>10);assert(!(await p.locator('#error').isVisible()));
 await p.route('**/games/tricky-free-kick/',r=>r.fulfill({body:fs.readFileSync('games/tricky-free-kick/index.html','utf8').replace('setup();let prev=', 'globalThis.__kickTest={get state(){return state},get courses(){return courses},get ball(){return project(ball.position)},get canvas(){return canvas},get shots(){return shots},gestureCurve,fitShot,get net(){return netNodes}};setup();let prev='),contentType:'text/html'}));
 await p.goto(base+'/games/tricky-free-kick/');await p.locator('#practice').tap();await p.waitForFunction(()=>document.querySelectorAll('#courseSelect option').length===29);
 for(const id of ['16','17','19','22','24','26','27']){await p.locator('#courseSelect').selectOption(id);assert((await p.locator('#courseInfo').textContent()).length>5);}
 // Module lexical state remains private. Perform actual gestures using the same visible canvas coordinates.
 await p.locator('#courseSelect').selectOption('7');await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 const position=await p.evaluate(()=>{const t=__kickTest,q=t.ball,b=t.canvas.getBoundingClientRect();return {x:b.x+b.width*q.x,y:b.y+b.height*q.y};});
 await p.mouse.move(position.x,position.y);await p.mouse.down();await p.mouse.move(position.x+20,position.y-130,{steps:12});await p.mouse.up();
 try{await p.waitForFunction(()=>__kickTest.shots.length>0,{},{timeout:10000});}catch(e){console.log('gesture debug',viewport,position,await p.evaluate(()=>({state:__kickTest.state,ball:__kickTest.ball,rect:__kickTest.canvas.getBoundingClientRect().toJSON(),hit:document.elementFromPoint(innerWidth/2,innerHeight/2)?.outerHTML.slice(0,120)})));await p.screenshot({path:'work/kick-failed.png'});throw e;}
 assert.equal(await p.evaluate(()=>__kickTest.shots.length),1);
 const straight=await p.evaluate(()=>__kickTest.gestureCurve([{x:.5,y:.8},{x:.5,y:.6},{x:.5,y:.4}]));assert.equal(straight.spin,0);
 await p.goto(base+'/games/pin-bowling/');await p.waitForTimeout(300);assert(await p.locator('#lane').isVisible());assert(!(await p.locator('#error').isVisible()));
 assert.deepEqual(errors,[]);console.log('PASS',engine.name(),viewport.width,'both badminton boosts + practice isolation, volleyball startup, 28 kick courses/gesture, bowling renderer');await context.close();
}}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
