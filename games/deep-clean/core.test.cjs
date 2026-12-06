'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
require('./world.js');
const W=globalThis.CleanWorld;

(async()=>{
  // Import without imposing package.json module settings on the game collection.
  const source=fs.readFileSync(path.join(__dirname,'core.js'),'utf8');
  const {CleaningGame,encodeSave,decodeSave,mergeStates}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
  let checks=0;
  const check=(name,fn)=>{fn();checks++;process.stdout.write('PASS '+name+'\n');};
  const complete=(game,task)=>{
    game.selectTool(W.K[task.kind].tool);
    if (['trash','tidy'].includes(task.kind)) {assert.equal(game.pick(task.id).ok,true);return game.deposit(task.bin);}
    return game.work(task.id,100);
  };

  check('picking, wrong bin, matching bin and no duplicate awards',()=>{
    const g=new CleaningGame(),task=g.plan.tasks.find(t=>t.kind==='trash');
    assert.equal(g.pick(task.id).ok,true);
    assert.equal(g.done.size,0);
    assert.equal(g.pick(task.id).ok,false);
    assert.equal(g.deposit(W.BINS.find(b=>b.id!==task.bin).id).ok,false);
    assert.equal(g.bag.length,1);
    g.selectTool('vac');
    assert.equal(g.deposit(task.bin).ok,false);assert.equal(g.bag.length,1);
    g.selectTool('hand');
    const result=g.deposit(task.bin);
    assert.equal(result.count,1);assert.equal(result.coins,W.K.trash.value);
    assert.equal(g.state.coins,W.K.trash.value);assert.equal(g.bag.length,0);
    assert.equal(g.deposit(task.bin).ok,false);assert.equal(g.state.coins,W.K.trash.value);
  });

  check('capacity, dropping and carried objects survive reload',()=>{
    const g=new CleaningGame(),tasks=g.plan.tasks.filter(t=>t.kind==='trash');
    for (const t of tasks.slice(0,4)) assert.equal(g.pick(t.id).ok,true);
    assert.equal(g.pick(tasks[4].id).ok,false);
    const restored=new CleaningGame(decodeSave(encodeSave(g.state)));
    assert.deepEqual(restored.bag,g.bag);
    assert.equal(restored.load(0,1).ok,true);assert.equal(restored.bag.length,0);
    assert.equal(restored.load(0,0).ok,true);assert.equal(restored.bag.length,4);
    assert.equal(restored.dropAll().count,4);
    assert.equal(restored.available(restored.plan.tasks[tasks[0].id]),true);
  });

  check('wrong tool, hidden dirt dependency and normalized partial work',()=>{
    const g=new CleaningGame(),hidden=g.plan.tasks.find(t=>t.hiddenBy!==undefined),shift=g.plan.tasks[hidden.hiddenBy];
    g.selectTool(W.K[hidden.kind].tool);
    assert.equal(g.available(hidden),false);assert.equal(g.work(hidden.id,10).ok,false);
    assert.equal(g.work(shift.id,10).ok,false);
    g.selectTool('move');assert.equal(g.work(shift.id,0).ok,false);
    const partial=g.work(shift.id,shift.time/3);
    assert.equal(partial.ok,true);assert.ok(Math.abs(partial.progress-1/3)<1e-10);
    const restored=new CleaningGame(decodeSave(encodeSave(g.state)));
    assert.ok(Math.abs(restored.record.work[shift.id]-1/3)<1e-10);
    restored.selectTool('move');assert.equal(restored.work(shift.id,10).completed,true);
    assert.equal(restored.available(restored.plan.tasks[hidden.id]),true);
    assert.equal(restored.work(shift.id,10).ok,false);
    assert.equal(restored.state.coins,W.K.shift.value);
  });

  check('upgrade prices, affordability, speed and hand capacity',()=>{
    const g=new CleaningGame();
    assert.equal(g.upgradeCost('hand'),130);assert.equal(g.upgrade('hand').ok,false);
    for (const task of g.plan.tasks) {if(g.state.coins>=130)break;complete(g,task);}
    const before=g.state.coins;assert.equal(g.upgrade('hand').ok,true);
    assert.equal(g.state.coins,before-130);assert.equal(g.capacity(),5);assert.equal(g.speed('hand'),1.22);
    assert.equal(g.upgradeCost('hand'),218);
    assert.equal(g.upgrade('unknown').ok,false);
    assert.equal(new CleaningGame(decodeSave(encodeSave(g.state))).state.coins,g.state.coins);
  });

  let completedStage;
  check('all four first-stage areas complete, exact rewards and next stage unlock',()=>{
    const g=new CleaningGame();let earnings=0,areas=0,stages=0;
    assert.equal(g.load(1,0).ok,false);
    for(let z=0;z<W.STAGES[0].zones.length;z++){
      assert.equal(g.load(0,z).ok,true);
      for(const task of g.plan.tasks){const result=complete(g,task);assert.equal(result.ok,true);earnings+=result.coins;areas+=Number(result.areaComplete);stages+=Number(result.stageComplete);}
      assert.equal(g.record.paid,true);assert.equal(g.done.size,g.plan.tasks.length);
    }
    assert.equal(areas,4);assert.equal(stages,1);assert.equal(g.state.coins,earnings);
    assert.equal(g.load(1,0).ok,true);assert.equal(g.load(2,0).ok,false);
    const reloaded=new CleaningGame(decodeSave(encodeSave(g.state)));
    assert.equal(reloaded.state.coins,earnings);assert.deepEqual(reloaded.state.paidStages,[0]);
    completedStage=g.state;
  });

  check('checksum detects corruption, truncation and invalid formats',()=>{
    const code=encodeSave(completedStage);
    assert.equal(decodeSave(code).stage,1);
    assert.throws(()=>decodeSave(code.slice(0,-2)));
    assert.throws(()=>decodeSave(code.slice(0,-1)+(code.endsWith('0')?'1':'0')));
    assert.throws(()=>decodeSave('unrelated-data'));
    assert.throws(()=>decodeSave('DC1:e30=.5465b825'));
  });

  check('merging older progress cannot erase completions, purchases or current area',()=>{
    const newer=new CleaningGame(completedStage);newer.load(1,2);
    assert.equal(newer.upgrade('vac').ok,true);
    const old=new CleaningGame();complete(old,old.plan.tasks[0]);
    const merged=mergeStates(newer.state,old.state);
    assert.equal(merged.stage,1);assert.equal(merged.zone,2);assert.equal(merged.upgrades.vac,2);
    assert.equal(W.stageProgress(merged,0).done,W.stageTotals[0]);
    assert.equal(merged.coins,newer.state.coins);
    assert.deepEqual(mergeStates(merged,old.state),merged);
  });

  check('merging partial saves takes maximum work and unions distinct achievements once',()=>{
    const a=new CleaningGame(),b=new CleaningGame();
    const tasks=a.plan.tasks.filter(t=>t.kind==='dust'),[t1,t2,t3]=tasks;
    a.selectTool('vac');b.selectTool('vac');
    a.work(t1.id,100);b.work(t2.id,100);
    a.work(t3.id,t3.time*.25);b.work(t3.id,t3.time*.65);
    a.state.sound=false;b.state.sound=true;
    const merged=mergeStates(a.state,b.state);
    assert.equal(merged.records['0:0'].done.length,2);
    assert.equal(merged.coins,W.K.dust.value*2);
    assert.ok(Math.abs(merged.records['0:0'].work[t3.id]-.65)<1e-10);
    assert.equal(merged.sound,false);
    assert.equal(mergeStates(merged,merged).coins,merged.coins);
  });

  check('pending full-area reward is reconciled exactly once on import',()=>{
    const raw=W.fresh(),plan=W.plan(0,0);
    raw.records['0:0']={done:plan.tasks.map(t=>t.id),work:{},carry:[],seconds:10,paid:false};
    const expected=plan.tasks.reduce((n,t)=>n+W.K[t.kind].value,0)+Math.round(plan.tasks.length*1.2)+80;
    const g=new CleaningGame(raw);
    assert.equal(g.state.coins,expected);assert.equal(g.record.paid,true);
    const restored=decodeSave(encodeSave(g.state));
    assert.equal(restored.coins,expected);assert.equal(mergeStates(restored,raw).coins,expected);
  });

  check('maximum upgrades preserve no duplicate cash when divergent saves merge',()=>{
    const a=new CleaningGame(),b=new CleaningGame();
    for(const task of a.plan.tasks){if(a.state.coins>=200)break;complete(a,task);}
    const c=new CleaningGame(a.state);
    a.upgrade('vac');c.upgrade('cloth');
    const merged=mergeStates(a.state,c.state),g=new CleaningGame(merged);
    assert.equal(merged.upgrades.vac,2);assert.equal(merged.upgrades.cloth,2);assert.equal(merged.coins,0);
    assert.equal(new CleaningGame(decodeSave(encodeSave(merged))).state.coins,0);
    const remaining=g.plan.tasks.find(t=>g.available(t));complete(g,remaining);
    assert.equal(g.state.coins,0);
  });

  check('replacing imported state rebuilds completion and economy debt; resetting clears it',()=>{
    const seed=new CleaningGame();
    for(const task of seed.plan.tasks){if(seed.state.coins>=200)break;complete(seed,task);}
    const branchA=new CleaningGame(seed.state),branchB=new CleaningGame(seed.state);
    assert.equal(branchA.upgrade('vac').ok,true);assert.equal(branchB.upgrade('cloth').ok,true);
    const merged=mergeStates(branchA.state,branchB.state),active=new CleaningGame();
    active.replaceState(merged);
    assert.equal(active.done.size,merged.records['0:0'].done.length);
    assert.equal(active.state.coins,0);
    const dirt=active.plan.tasks.find(t=>active.available(t)&&t.kind==='dust');
    complete(active,dirt);assert.equal(active.state.coins,0);
    active.replaceState(W.fresh());
    assert.equal(active.done.size,0);assert.equal(active.bag.length,0);
    complete(active,active.plan.tasks.find(t=>t.kind==='dust'));
    assert.equal(active.state.coins,W.K.dust.value);
    active.replaceState(completedStage);
    assert.equal(active.state.stage,1);assert.equal(active.done.size,0);
    assert.equal(active.load(0,0).ok,true);assert.equal(active.done.size,W.plan(0,0).tasks.length);
    const previous=active.state;
    assert.throws(()=>active.replaceState({version:99,records:{}}));
    assert.equal(active.state,previous);
  });
  process.stdout.write('\n'+checks+' meaningful core checks passed.\n');
})().catch(error=>{console.error(error);process.exitCode=1;});
