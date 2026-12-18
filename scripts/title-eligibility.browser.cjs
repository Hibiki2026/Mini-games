'use strict';
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const engine=process.env.TEST_WEBKIT?webkit:chromium;
 const launch=engine===chromium?{executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']}:{};
 const browser=await engine.launch(launch);
 try{
  const context=await browser.newContext({viewport:{width:1024,height:768},hasTouch:true});
  const pages=['2048','table-tennis','homerun-sign'];
  const old='{"version":1,"stats":{"plays":22},"earned":{"plays:0":1},"favorite":"plays:0"}';
  await context.addInitScript(({pages,old})=>{
   for(const g of pages){localStorage.setItem('tutorial.hide.v2.'+g,'1');localStorage.setItem('mini-quality.v1.'+g,old);localStorage.setItem('mini-quality.v1.'+g+'.backup',old);}
  },{pages,old});
  for(const game of pages){
   const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto((process.env.TEST_BASE||'http://127.0.0.1:3000')+'/games/'+game+'/');
   await p.waitForFunction(()=>window.MiniQuality&&document.querySelector('.mq-fx'));
   await p.mouse.click(2,2);
   await p.evaluate(()=>{MiniQuality.start({restart:true});MiniQuality.event('merge',20);MiniQuality.finish(100,true);MiniQuality.start({restart:true});MiniQuality.block();dispatchEvent(new Event('pagehide'));});
   await p.keyboard.press('Alt+t');
   await p.waitForTimeout(600);
   assert.equal(await p.locator('#titlesOpen,.mq-badge,.mq-dialog,.mq-toast').count(),0,game);
   const saved=await p.evaluate(g=>[localStorage.getItem('mini-quality.v1.'+g),localStorage.getItem('mini-quality.v1.'+g+'.backup'),MiniQuality.eligible],game);
   assert.deepEqual(saved,[old,old,false],game);assert.deepEqual(errors,[],game);
   await p.close();console.log('PASS',engine.name(),game,'no title UI or writes; shared effects layer remains');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
