'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium,webkit}=require('playwright');
const base=process.env.TEST_URL||'http://127.0.0.1:3000';
(async()=>{
 const engine=process.env.TEST_WEBKIT?webkit:chromium;
 const browser=await engine.launch(engine===chromium?{executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']}:{});
 try{
  for(const viewport of [{width:1024,height:768},{width:390,height:844}]){
   const c=await browser.newContext({viewport,hasTouch:true,isMobile:true});
   await c.addInitScript(()=>{try{for(const id of ['sway-fruit','smart-ball','collapse-tower'])localStorage.setItem('tutorial.hide.v2.'+id,'1');}catch{}});
   const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
   await p.route('https://script.google.com/**',r=>r.abort());
   await p.route('**/matter.min.js',r=>r.fulfill({body:fs.readFileSync(process.env.MATTER_PATH||'games/collapse-tower/vendor/matter.min.js','utf8')+`;globalThis.__towerTicks=0;const originalUpdate=Matter.Engine.update;Matter.Engine.update=(...a)=>{__towerTicks++;return originalUpdate(...a)};`,contentType:'application/javascript'}));
   await p.goto(base+'/games/sway-fruit/');
   for(const id of ['harbor','ocean','storm','barge','skiff','deep','hopper','twin','weather']){
    await p.locator('#levelSelect').selectOption(id);await p.locator('#game').tap();
    const data=await p.evaluate(()=>MiniTransfer.export());assert.equal(data.level,id);assert.equal(data.drops,1);
    await p.evaluate(d=>MiniTransfer.import(d),data);
    const copy=await p.evaluate(()=>MiniTransfer.export());assert.equal(copy.drops,1);assert.equal(copy.level,id);
    const drawn=await p.locator('#game').evaluate(c=>{const q=c.getContext('2d');const a=q.getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<a.length;i+=4096)n+=a[i]+a[i+1]+a[i+2];return n;});assert(drawn>10000,'canvas must not be black');
   }
   await p.goto(base+'/games/collapse-tower/');
   await p.waitForFunction(()=>window.Matter&&window.TowerSupport);
   // Pause to make the drop position deterministic: 100 simulation ticks of the actual existing engine.
   await p.waitForFunction(()=>globalThis.__towerTicks>=95);await p.locator('#drop').tap();
   await p.waitForFunction(()=>Number(document.getElementById('floor').textContent)>=1,{},{timeout:12000});
   await p.locator('#pause').tap();await p.locator('#export').tap();
   const code=await p.locator('#code').inputValue();assert(code.startsWith('CT1.'));
   const data=JSON.parse(Buffer.from(code.slice(4),'base64').toString('utf8'));assert.equal(data.v,1);assert(data.run.blocks.every(b=>Number.isFinite(b.a)&&Number.isFinite(b.va)));assert(data.run.running);
   assert(!(await p.locator('#modal').evaluate(el=>el.classList.contains('open'))));
   await p.locator('#import').tap();assert.equal(await p.locator('#floor').textContent(),'1');
   await p.goto(base+'/games/smart-ball/');await p.waitForTimeout(3000);
   await p.locator('#cards .tile').first().tap();
   await p.locator('#ruleList .rule').filter({hasText:'連鎖入賞'}).tap();
   assert.match(await p.locator('#objective').textContent(),/鍵|金/);
   assert.deepEqual(errors,[]);
   console.log('PASS',engine.name(),viewport.width,'9 fruit stages + touch/transfer/render, tower real landing + CT1, smart-ball chain UI');
   await c.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
