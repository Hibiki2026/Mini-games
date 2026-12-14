'use strict';
// NODE_PATH=<directory containing playwright> node scripts/gameplay-quality.browser.cjs
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const base=process.env.TEST_URL||'http://127.0.0.1:3000';
(async()=>{
 for(const engine of (process.env.TEST_WEBKIT?[webkit]:[chromium])){
  const browser=await engine.launch(engine===chromium?{executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']}:{});
  try{
   for(const viewport of [{width:1024,height:768},{width:390,height:844}]){
    const context=await browser.newContext({viewport,hasTouch:true,isMobile:true});
    const page=await context.newPage(),errors=[],remote=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('https://script.google.com/**',route=>{remote.push(route.request().url());return route.abort();});
    await context.addInitScript(()=>{try{localStorage.setItem('tutorial.hide.v2.block-blast','1')}catch{}});
    await page.goto(base+'/games/block-blast/');
    await page.waitForFunction(()=>typeof blastAuto!=='undefined');
    await page.evaluate(()=>{document.querySelector('arcade-tutorial')?.remove();startMode('classic');});
    await page.evaluate(()=>localStorage.setItem('blockBlastBest','424242'));
    const result=await page.evaluate(async()=>{
      const tick=()=>new Promise(r=>setTimeout(r,850));
      const color=COLORS[0];
      function setup(rows=1){state.board=emptyBoard();for(let r=0;r<rows;r++)for(let c=0;c<7;c++)state.board[r][c]=color;state.hand[0]={color,shape:Array.from({length:rows},(_,r)=>[r,0])};state.over=state.busy=false;render();}
      setup();place(0,7,{type:'hand',index:0});await tick();const first=state.score;
      setup();place(0,7,{type:'hand',index:0});await tick();const second=state.score-first;
      setup(2);place(0,7,{type:'hand',index:0});await tick();const third=state.score-first-second;
      const saved=MiniTransfer.export();const bestBefore=localStorage.getItem(bestKey());
      MiniTransfer.import(saved);const comboRestored=clearCombo;
      MiniTransfer.import({...saved,score:999999});setup();place(0,7,{type:'hand',index:0});await tick();
      const bestAfter=localStorage.getItem(bestKey());
      const legacy={...saved};delete legacy.clearCombo;delete legacy.scoreRule;MiniTransfer.import(legacy);const oldRule=scoreRule;
      startMode('gems');const gemSave=MiniTransfer.export();
      startMode('classic');MiniRank.finish(321);
      return {first,second,third,saved,comboRestored,bestBefore,bestAfter,oldRule,gemSave,oldKey:localStorage.getItem('mini-games.manual-ranking.v1.block-blast:classic'),newKey:localStorage.getItem('mini-games.manual-ranking.v1.block-blast:classic:combo-v2'),legacyBest:localStorage.getItem('blockBlastBest'),particles:document.querySelectorAll('.particle').length};
    });
    assert.equal(result.first,81);assert.equal(result.second,121);assert.equal(result.third,402);
    assert.equal(result.saved.scoreRule,2);assert.equal(result.comboRestored,3);assert.equal(result.oldRule,1);
    assert.equal(result.bestBefore,result.bestAfter);assert.equal(result.gemSave.mode,'gems');assert.equal(result.oldKey,null);assert.equal(result.newKey,'321');assert.equal(result.legacyBest,'424242');assert.equal(remote.length,0);
    // Test real touch tap selection, cancelled drag, and AI continuation without persisting a manual best.
    await page.evaluate(()=>{startMode('classic');});
    await page.locator('#pieces .piece').first().tap();
    assert(await page.evaluate(()=>selected!==null));
    await page.evaluate(()=>{const el=piecesEl.children[0];el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:31,button:0,clientX:100,clientY:100}));window.dispatchEvent(new PointerEvent('pointermove',{pointerId:31,clientX:150,clientY:160}));window.dispatchEvent(new PointerEvent('pointercancel',{pointerId:31}));});
    assert(await page.evaluate(()=>drag===null&&ghost.hidden));
    await page.locator('#mini-side-tab-ai').click();
    await page.locator('#autoSpeed').selectOption('turbo');
    await page.evaluate(()=>document.getElementById('autoStart').click());
    await page.waitForFunction(()=>Number(document.getElementById('autoStatus').textContent.match(/([\d,]+) 手/)?.[1]?.replaceAll(',',''))>=5,{},{timeout:20000});
    await page.evaluate(()=>document.getElementById('autoStop').click());
    assert(await page.evaluate(()=>assistedRun&&!MiniRank.eligible('block-blast:classic:combo-v2')));
    await page.evaluate(()=>{startMode('classic');const position=MiniTransfer.export();position.clearCombo=7;position.scoreRule=2;sessionStorage.setItem('blockBlastAutoRun.v1',JSON.stringify({position,over:false,history:[],speed:'strong',turns:0,rewinds:0}));});
    await page.reload();await page.waitForFunction(()=>typeof blastAuto!=='undefined'&&blastAuto.running);
    assert.equal(await page.evaluate(()=>clearCombo),7);
    await page.evaluate(()=>document.getElementById('autoStop').click());
    assert.deepEqual(errors,[]);console.log('PASS',engine.name(),viewport.width,'combo scoring, import, ranking separation, touch/cancel, turbo AI');
    await context.close();
   }
  }finally{await browser.close();}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
