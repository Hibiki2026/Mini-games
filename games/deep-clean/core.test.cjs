'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
require('./world.js');
const W=globalThis.CleanWorld;

(async()=>{
  // Import without imposing package.json module settings on the game collection.
  const source=fs.readFileSync(path.join(__dirname,'core.js'),'utf8');
  const {CleaningGame,encodeSave,decodeSave,mergeStates,precisionCells,helperTypes}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
  let checks=0;
  const check=(name,fn)=>{fn();checks++;process.stdout.write('PASS '+name+'\n');};
  const complete=(game,task)=>{
    game.selectTool(W.K[task.kind].tool);
    if (['trash','tidy'].includes(task.kind)) {assert.equal(game.pick(task.id).ok,true);return game.deposit(task.bin);}
    if(task.kind==='shift'){assert.equal(game.loadCart(task.id,100).loaded,true);return game.unloadCart('bulk');}
    let result;
    for(const c of precisionCells(task)){if(game.done.has(task.id))break;result=game.precisionWork(task.id,c.u,c.v,10);assert.equal(result.ok,true);}
    assert.equal(game.done.has(task.id),true);return result;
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
    restored.selectTool('move');const loaded=restored.work(shift.id,10);assert.equal(loaded.loaded,true);assert.equal(loaded.completed,false);
    assert.equal(restored.available(restored.plan.tasks[hidden.id]),true);
    assert.equal(restored.work(shift.id,10).ok,false);
    assert.equal(restored.state.coins,0);assert.equal(restored.unloadCart('bulk').coins,W.K.shift.value);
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
    complete(a,t1);complete(b,t2);
    a.record.work[t3.id]=.25;b.record.work[t3.id]=.65;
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

  check('precision aiming hits only local dirty cells with the correct tool',()=>{
    const g=new CleaningGame(),task=g.plan.tasks.find(t=>t.kind==='wipe'&&t.hiddenBy===undefined),other=g.plan.tasks.find(t=>t.kind==='wipe'&&t.id!==task.id&&t.hiddenBy===undefined);
    const cells=precisionCells(task),cell=cells[0];
    assert(cells.length>=18&&cells.length<=26);assert(cells.every(c=>c.u>.1&&c.u<.9&&c.v>.1&&c.v<.9&&c.r>=.035&&c.r<=.055));
    assert.deepEqual(precisionCells({...task}),cells);
    assert.equal(g.precisionWork(task.id,cell.u,cell.v,.03).ok,false);
    g.selectTool('cloth');assert.equal(g.work(task.id,100).needsPrecision,true);assert.equal(g.done.has(task.id),false);
    assert.equal(g.precisionWork(task.id,.01,.01,.03).hit,false);assert.equal(g.precisionProgress(task.id),0);
    assert.equal(g.precisionWork(task.id,NaN,cell.v,.03).hit,false);
    assert.equal(g.precisionWork(task.id,cell.u,cell.v,Infinity).ok,false);
    const hit=g.precisionWork(task.id,cell.u,cell.v,.03,{radius:Infinity});
    assert.equal(hit.hit,true);assert(hit.progress>0&&hit.progress<.1);
    assert(g.record.precision[task.id].some(v=>v===0));assert.equal(g.record.work[other.id],undefined);
    assert(g.precisionRadius()<=.13);
    const copy=new CleaningGame(decodeSave(encodeSave(g.state)));
    assert.deepEqual(copy.record.precision[task.id],g.record.precision[task.id]);
  });

  check('v1 partial stains migrate and complementary precision saves merge cell by cell',()=>{
    const task=W.plan(0,0).tasks.find(t=>t.kind==='dust'),legacy=W.fresh();
    legacy.records['0:0']={done:[],work:{[task.id]:.4},carry:[],paid:false,seconds:12};
    const migrated=new CleaningGame(legacy);assert(migrated.record.precision[task.id].every(v=>v===.4));
    assert.equal(migrated.precisionProgress(task.id),.4);
    const a=new CleaningGame(),b=new CleaningGame(),count=precisionCells(task).length;
    a.record.precision[task.id]=Array.from({length:count},(_,i)=>i%2?0:1);
    b.record.precision[task.id]=Array.from({length:count},(_,i)=>i%2?1:0);
    const merged=mergeStates(a.state,b.state),g=new CleaningGame(merged);
    assert.equal(g.done.has(task.id),true);assert.equal(g.state.coins,W.K.dust.value);
    assert.equal(mergeStates(g.state,b.state).coins,W.K.dust.value);
    g.selectTool('vac');const c=precisionCells(task)[0];assert.equal(g.precisionWork(task.id,c.u,c.v,10).ok,false);
  });

  check('cart loading exposes dirt but requires real unloading before completion and reward',()=>{
    const g=new CleaningGame(),shifts=g.plan.tasks.filter(t=>t.kind==='shift'),first=shifts[0],hidden=g.plan.tasks.find(t=>t.hiddenBy===first.id);
    assert.equal(g.loadCart(first.id,10).ok,false);g.selectTool('move');
    assert.equal(g.cartCapacity(),2);
    assert.equal(g.loadCart(first.id,.01).loaded,false);assert.equal(g.cart.length,0);
    assert.equal(g.loadCart(first.id,10).loaded,true);assert.equal(g.done.has(first.id),false);assert.equal(g.state.coins,0);
    assert.equal(g.available(hidden),true);assert.equal(g.available(first),false);
    complete(g,hidden);const dirtyReward=g.state.coins;
    let restored=new CleaningGame(decodeSave(encodeSave(g.state)));
    assert.equal(restored.done.has(hidden.id),true);assert.deepEqual(restored.cart,[first.id]);
    restored.load(0,1);restored.load(0,0);assert.deepEqual(restored.cart,[first.id]);restored.selectTool('move');
    assert.equal(restored.loadCart(shifts[1].id,10).loaded,true);assert.equal(restored.loadCart(shifts[2].id,10).ok,false);
    assert.equal(restored.unloadCart('paper').ok,false);assert.equal(restored.cart.length,2);assert.equal(restored.state.coins,dirtyReward);
    const delivered=restored.unloadCart('bulk');assert.equal(delivered.count,2);assert.equal(delivered.coins,W.K.shift.value*2);
    assert.equal(restored.unloadCart('bulk').ok,false);assert.equal(restored.cart.length,0);
  });

  check('hiring is persistent, paid once and limited to the configured roster',()=>{
    const poor=new CleaningGame();assert.equal(poor.hireHelper('cleaner').ok,false);
    const g=new CleaningGame(completedStage),before=g.state.coins;
    assert.equal(g.helperCost('cleaner'),450);assert.equal(g.hireHelper('cleaner').workerId,'cleaner:0');
    assert.equal(g.state.coins,before-450);assert.equal(g.helperCost('cleaner'),833);
    assert.deepEqual(g.helperIds(),['cleaner:0']);assert.equal(g.hireHelper('unknown').ok,false);
    const restored=new CleaningGame(decodeSave(encodeSave(g.state)));
    assert.equal(restored.helperCount('cleaner'),1);assert.equal(restored.state.coins,g.state.coins);
    assert.equal(mergeStates(g.state,g.state).coins,g.state.coins);
    assert.equal(helperTypes.length,3);assert(helperTypes.every(h=>h.speed>0&&h.speed<=.35&&h.max===3));
  });

  check('helpers clean slower than a baseline player and never change player inventory or tool',()=>{
    const g=new CleaningGame(completedStage);g.hireHelper('cleaner');
    const task=g.plan.tasks.find(t=>t.kind==='dust'),cell=precisionCells(task)[0],player=new CleaningGame(g.state);
    g.selectTool('mop');player.selectTool('vac');
    const helperResult=g.helperWork('cleaner:0',task.id,.02,{u:cell.u,v:cell.v});
    const playerResult=player.precisionWork(task.id,cell.u,cell.v,.02);
    assert.equal(helperResult.ok,true);assert.equal(g.tool,'mop');assert.deepEqual(g.bag,[]);
    assert(g.record.precision[task.id][0]<=player.record.precision[task.id][0]*.35);
    assert(helperResult.progress<playerResult.progress);
    assert.equal(g.helperWork('cleaner:2',task.id,.02).ok,false);
    const before=JSON.stringify(g.record.precision);g.state.helpersEnabled=false;
    assert.equal(g.helperWork('cleaner:0',task.id,100).ok,false);assert.equal(JSON.stringify(g.record.precision),before);
    g.state.seconds+=999999;const restored=new CleaningGame(decodeSave(encodeSave(g.state)));
    assert.equal(JSON.stringify(restored.record.precision),before);assert.equal(restored.state.helpersEnabled,false);
  });

  check('sorter and porter helpers persist real cargo and pay only on correct delivery',()=>{
    const g=new CleaningGame(completedStage);g.hireHelper('sorter');g.hireHelper('porter');
    const trash=g.plan.tasks.find(t=>t.kind==='trash'),shift=g.plan.tasks.find(t=>t.kind==='shift'),hidden=g.plan.tasks.find(t=>t.hiddenBy===shift.id),before=g.state.coins;
    assert.equal(g.helperPick('sorter:0',trash.id,.01).loaded,false);
    assert.equal(g.helperPick('sorter:0',trash.id,100).loaded,true);
    assert.equal(g.available(trash),false);assert.equal(g.pick(trash.id).ok,false);assert.equal(g.state.coins,before);
    assert.equal(g.helperPick('porter:0',shift.id,100).loaded,true);assert.equal(g.available(hidden),true);assert.equal(g.done.has(shift.id),false);
    const restored=new CleaningGame(decodeSave(encodeSave(g.state)));
    assert.deepEqual(restored.helperCargo,g.helperCargo);restored.load(1,1);restored.load(1,0);assert.deepEqual(restored.helperCargo,g.helperCargo);
    assert.equal(restored.helperDeliver('sorter:0','bulk').ok,false);assert.equal(restored.helperDeliver('porter:0','paper').ok,false);
    assert.equal(restored.helperDeliver('sorter:0',trash.bin).coins,W.K.trash.value);
    assert.equal(restored.helperDeliver('porter:0','bulk').coins,W.K.shift.value);
    assert.equal(restored.helperDeliver('porter:0','bulk').ok,false);assert.deepEqual(restored.helperCargo,{});
    assert.equal(restored.tool,'hand');assert.deepEqual(restored.cart,[]);assert.deepEqual(restored.bag,[]);
  });

  check('merging conflicting helper loads keeps every shifted obstacle exposed without duplicate ownership',()=>{
    const base=new CleaningGame(completedStage);base.hireHelper('porter');
    const a=new CleaningGame(base.state),b=new CleaningGame(base.state),shifts=a.plan.tasks.filter(t=>t.kind==='shift');
    a.helperPick('porter:0',shifts[0].id,100);b.helperPick('porter:0',shifts[1].id,100);
    const hidden=b.plan.tasks.find(t=>t.hiddenBy===shifts[1].id);complete(b,hidden);
    const merged=new CleaningGame(mergeStates(a.state,b.state));
    const owned=[...merged.cart,...Object.values(merged.helperCargo)];
    assert.equal(owned.length,2);assert.equal(new Set(owned).size,2);assert.equal(merged.done.has(hidden.id),true);
    assert(merged.removedObstacles.has(shifts[0].id));assert(merged.removedObstacles.has(shifts[1].id));
    const copy=new CleaningGame(decodeSave(encodeSave(merged.state)));
    assert.equal(copy.done.has(hidden.id),true);assert.deepEqual(copy.cart,merged.cart);
    assert.equal(copy.helperCount('porter'),1);assert.equal(copy.state.coins,merged.state.coins);
  });
  process.stdout.write('\n'+checks+' meaningful core checks passed.\n');
})().catch(error=>{console.error(error);process.exitCode=1;});
