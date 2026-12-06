/* Pure cleaning rules, progression and portable saves. No renderer or DOM needed. */
const world = () => {
  if (!globalThis.CleanWorld) throw new Error('ステージデータを読み込めませんでした。');
  return globalThis.CleanWorld;
};
const pickupKinds = new Set(['trash', 'tidy']);
const precisionKinds = new Set(['dust','wipe','mop','wash']);
const MAX_LEVEL = 12;
const emptyResult = (error) => ({ok:false,error,hit:false,progress:0,completed:false,loaded:false,count:0,coins:0,areaComplete:false,stageComplete:false,rewards:[]});
const areaReward = (plan) => Math.round(plan.tasks.length * 1.2) + 80;
export const helperTypes=world().HELPERS;
const helperCostAtCount=(type,count)=>{
  const helper=helperTypes.find(h=>h.id===type);
  return helper?Math.round(helper.price*1.85**count):Infinity;
};
const precisionCache=new WeakMap();
/** Stable little patches within a stain. Coordinates and radii are in [0,1]. */
export function precisionCells(task){
  if(!task||!precisionKinds.has(task.kind))return [];
  if(precisionCache.has(task))return precisionCache.get(task);
  const r=world().rand((task.id+1)*1597+Math.round((task.x+100)*37)+Math.round((task.z+100)*57)+task.kind.charCodeAt(0)*7919);
  const spots=Array.from({length:30},(_,i)=>i);
  for(let i=spots.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[spots[i],spots[j]]=[spots[j],spots[i]];}
  const cells=spots.slice(0,world().precisionCount(task)).map(i=>({u:.14+(i%6)*.144+(r()-.5)*.026,v:.14+Math.floor(i/6)*.18+(r()-.5)*.026,r:.035+r()*.02,weight:1}));
  precisionCache.set(task,cells);return cells;
}
const precisionSeconds=task=>.27+Math.min(3.5,Math.max(.2,task.time))*.05;
const average=values=>values.length?Math.round(values.reduce((n,v)=>n+v,0)/values.length*1e9)/1e9:0;
const validDelta=dt=>Number.isFinite(dt)&&dt>0;
const costAtLevel = (id, level) => {
  const tool = world().TOOLS.find(t => t.id === id);
  return tool ? Math.round((id === 'hand' ? 130 : tool.price) * 1.68 ** (level - 1)) : Infinity;
};

/** Rebuild the ledger from unique achievements, never from claimed coin balances. */
function ledger(state) {
  const W = world();
  let earned = 0, spent = 0;
  for (const [key, rec] of Object.entries(state.records)) {
    const [s,z] = key.split(':').map(Number);
    const plan = W.plan(s,z);
    for (const id of rec.done) earned += W.K[plan.tasks[id].kind].value;
    rec.paid = rec.done.length === plan.tasks.length;
    if (rec.paid) earned += areaReward(plan);
  }
  state.paidStages = [];
  for (let s=0; s<W.STAGES.length; s++) {
    if (W.stageProgress(state,s).done !== W.stageTotals[s]) continue;
    state.paidStages.push(s);
    earned += W.STAGES[s].reward;
  }
  for (const tool of W.TOOLS) {
    for (let level=1; level<state.upgrades[tool.id]; level++) spent += costAtLevel(tool.id,level);
  }
  for(const helper of helperTypes)for(let i=0;i<(state.helpers[helper.id]||0);i++)spent+=helperCostAtCount(helper.id,i);
  state.coins = Math.max(0, earned-spent);
  return {earned,spent,debt:Math.max(0,spent-earned)};
}

function cleanState(raw) {
  const W = world(), state = W.sanitize(raw);
  const capacity = 4 + state.upgrades.hand - 1;
  for (const [key, rec] of Object.entries(state.records)) {
    const [s,z] = key.split(':').map(Number), plan = W.plan(s,z), done = new Set(rec.done);
    rec.carry = [...new Set(rec.carry || [])].filter(id => {
      const t = plan.tasks[id];
      return t && !done.has(id) && pickupKinds.has(t.kind);
    }).slice(0,capacity);
    for (const id of rec.carry) delete rec.work[id];
    // Complementary local strokes can finish a stain when two saves merge.
    // Reconcile that completion before rebuilding the unique reward ledger.
    for(const [id,values]of Object.entries(rec.precision))if(values.every(v=>v>=1)){
      if(!done.has(+id)){done.add(+id);rec.done.push(+id);}
      delete rec.work[id];delete rec.precision[id];
    }
  }
  ledger(state);
  return state;
}

export class CleaningGame {
  constructor(state = world().fresh()) {
    this.tool = 'hand';
    this.replaceState(state);
  }

  /** Atomically replace imported/reset state and rebuild every derived value. */
  replaceState(raw) {
    const state=cleanState(raw),debt=ledger(state).debt;
    this.state=state;
    this.done=new Set(this.record.done);
    this._debt=debt;
    return {ok:true};
  }

  get plan() { return world().plan(this.state.stage,this.state.zone); }
  get record() {
    const rec = world().record(this.state,this.state.stage,this.state.zone);
    if (!Array.isArray(rec.carry)) rec.carry = [];
    if (!Array.isArray(rec.cart)) rec.cart = [];
    rec.precision ||= {};rec.helperCargo ||= {};
    return rec;
  }
  get bag() { return this.record.carry; }
  get cart() { return this.record.cart; }
  get helperCargo() { return this.record.helperCargo; }
  get removedObstacles() { return new Set([...this.done,...this.cart,...Object.values(this.helperCargo)]); }

  load(s,z) {
    const W = world();
    if (!Number.isInteger(s) || !Number.isInteger(z) || !W.STAGES[s]?.zones[z]) return emptyResult('このエリアは存在しません。');
    if (!W.unlocked(this.state,s)) return emptyResult('前のステージをすべて清掃すると解放されます。');
    const changed = this.state.stage !== s || this.state.zone !== z;
    this.state.stage=s; this.state.zone=z;
    if (changed) this.state.pose=null;
    this.done=new Set(this.record.done);
    return {ok:true};
  }

  selectTool(id) {
    if (!world().TOOLS.some(t => t.id === id)) return emptyResult('この道具はありません。');
    this.tool=id;
    return {ok:true,tool:id};
  }
  capacity() { return 4 + this.state.upgrades.hand - 1; }
  cartCapacity() { return 2 + Math.floor((this.state.upgrades.move-1)/3); }
  speed(id=this.tool) { return 1 + .22 * ((this.state.upgrades[id] || 1)-1); }
  reach(id=this.tool) { return (id==='hand'?3.4:id==='wash'?6.5:4.2) + Math.min(1,.1*((this.state.upgrades[id]||1)-1)); }
  precisionRadius(tool=this.tool) { return Math.min(.13,.085+.0035*((this.state.upgrades[tool]||1)-1)); }
  precisionProgress(id) { return this.done.has(id)?1:average(this.record.precision[id]||[])||(this.record.work[id]||0); }

  available(task) {
    const active=task && this.plan.tasks[task.id];
    return !!active && !this.done.has(active.id) && !this.bag.includes(active.id) && !this.cart.includes(active.id) && !Object.values(this.helperCargo).includes(active.id)
      && (active.hiddenBy===undefined || this.removedObstacles.has(active.hiddenBy));
  }

  pick(id) {
    const task=this.plan.tasks[id];
    if (this.tool!=='hand') return emptyResult('「手」に切り替えて拾おう。');
    if (!task || !pickupKinds.has(task.kind)) return emptyResult('この対象は道具で清掃しよう。');
    if (!this.available(task)) return emptyResult('この対象は今は拾えません。');
    if (this.bag.length>=this.capacity()) return emptyResult('手荷物がいっぱい。入口の分別箱や収納棚に運ぼう。');
    this.bag.push(id);
    delete this.record.work[id];
    return {ok:true,task,id,count:this.bag.length,capacity:this.capacity()};
  }

  deposit(binId) {
    if (this.tool!=='hand') return emptyResult('「手」に切り替えて分別しよう。');
    if (!world().BINS.some(b=>b.id===binId)) return emptyResult('ここには分別できません。');
    const ids=this.bag.filter(id=>this.plan.tasks[id].bin===binId);
    if (!ids.length) return emptyResult(this.bag.length?'この箱に入れられる物を持っていません。':'先にゴミや小物を拾おう。');
    const result={ok:true,count:0,ids:[],coins:0,areaComplete:false,stageComplete:false,rewards:[]};
    for (const id of ids) {
      const completed=this._finish(id,'bag');
      if (!completed.ok) continue;
      result.count++;
      result.ids.push(id);
      result.coins+=completed.coins;
      result.areaComplete ||= completed.areaComplete;
      result.stageComplete ||= completed.stageComplete;
      result.rewards.push(...completed.rewards);
    }
    return result;
  }

  dropAll() {
    const ids=this.bag.slice();
    this.record.carry=[];
    return {ok:true,count:ids.length,ids};
  }

  work(id,dt) {
    const W=world(), task=this.plan.tasks[id];
    if (!task || !this.available(task)) return emptyResult('この対象は今は清掃できません。');
    if (pickupKinds.has(task.kind)) return emptyResult('拾って、対応する箱や収納棚に運ぼう。');
    if (W.K[task.kind].tool!==this.tool) return emptyResult(W.TOOLS.find(t=>t.id===W.K[task.kind].tool).name+'を選ぼう。');
    if(task.kind==='shift')return this.loadCart(id,dt);
    return {...emptyResult('汚れを選んで拡大し、道具を汚れている部分に当てよう。'),needsPrecision:true};
  }

  precisionWork(id,u,v,dt) {
    const task=this.plan.tasks[id];
    if(!task||!precisionKinds.has(task.kind)||!this.available(task))return emptyResult('この汚れは今は作業できません。');
    if(world().K[task.kind].tool!==this.tool)return emptyResult(world().TOOLS.find(t=>t.id===world().K[task.kind].tool).name+'で作業しよう。');
    return this._precision(id,u,v,dt,this.speed(),this.precisionRadius());
  }

  _precision(id,u,v,dt,speed,radius) {
    if(!validDelta(dt))return emptyResult('作業時間が無効です。');
    const task=this.plan.tasks[id],cells=precisionCells(task);
    const values=this.record.precision[id]||(this.record.precision[id]=Array(cells.length).fill(this.record.work[id]||0));
    const result={ok:true,hit:false,progress:average(values),completed:false,coins:0,areaComplete:false,stageComplete:false,rewards:[],affected:[]};
    if(!Number.isFinite(u)||!Number.isFinite(v)||u<0||u>1||v<0||v>1)return result;
    for(let i=0;i<cells.length;i++){
      const c=cells[i];if(values[i]>=1||(c.u-u)**2+(c.v-v)**2>(radius+c.r)**2)continue;
      result.hit=true;result.affected.push(i);
      values[i]=Math.min(1,values[i]+dt*speed/precisionSeconds(task));
    }
    result.progress=average(values);this.record.work[id]=result.progress;
    if(values.every(value=>value>=1))return {...this._finish(id,'precision'),hit:result.hit,affected:result.affected};
    return result;
  }

  loadCart(id,dt) {
    const task=this.plan.tasks[id];
    if(this.tool!=='move')return emptyResult('運搬台車に持ち替えて荷物を積もう。');
    if(!task||task.kind!=='shift'||!this.available(task))return emptyResult('この荷物は今は積めません。');
    if(this.cart.length>=this.cartCapacity())return emptyResult('台車がいっぱい。入口の「大型荷物の搬出置き場」へ運ぼう。');
    if(!validDelta(dt))return emptyResult('作業時間が無効です。');
    const progress=Math.min(1,(this.record.work[id]||0)+dt*this.speed('move')/Math.max(.2,task.time));
    if(progress<1){this.record.work[id]=progress;return {ok:true,progress,loaded:false,completed:false,coins:0,rewards:[]};}
    this.cart.push(id);delete this.record.work[id];
    return {ok:true,progress:1,loaded:true,completed:false,id,task,count:this.cart.length,coins:0,areaComplete:false,stageComplete:false,rewards:[]};
  }

  unloadCart(destinationId) {
    if(this.tool!=='move')return emptyResult('運搬台車に持ち替えて荷降ろししよう。');
    if(destinationId!==this.plan.haulDestination.id)return emptyResult('大型荷物は入口の「大型荷物の搬出置き場」へ運ぼう。');
    if(!this.cart.length)return emptyResult('台車に荷物がありません。');
    const result={ok:true,count:0,ids:[],coins:0,areaComplete:false,stageComplete:false,rewards:[]};
    for(const id of [...this.cart]){
      const r=this._finish(id,'cart');if(!r.ok)continue;
      result.count++;result.ids.push(id);result.coins+=r.coins;result.areaComplete ||=r.areaComplete;result.stageComplete ||=r.stageComplete;result.rewards.push(...r.rewards);
    }
    return result;
  }

  helperIds() { return helperTypes.flatMap(h=>Array.from({length:this.state.helpers[h.id]||0},(_,i)=>h.id+':'+i)); }
  helperInfo(workerId) {
    const match=/^(cleaner|sorter|porter):(0|1|2)$/.exec(String(workerId));
    if(!match||+match[2]>=(this.state.helpers[match[1]]||0))return null;
    return {...helperTypes.find(h=>h.id===match[1]),workerId,index:+match[2],type:match[1]};
  }
  helperCount(type) { return this.state.helpers[type]||0; }
  helperCost(type) { return helperCostAtCount(type,this.helperCount(type)); }
  hireHelper(type) {
    const helper=helperTypes.find(h=>h.id===type);if(!helper)return emptyResult('このスタッフは雇えません。');
    const count=this.helperCount(type);if(count>=helper.max)return emptyResult('このスタッフは最大人数まで雇っています。');
    const cost=this.helperCost(type);if(this.state.coins<cost)return emptyResult('雇用資金が足りません。掃除を進めて報酬を集めよう。');
    this.state.coins-=cost;this.state.helpers[type]=count+1;
    return {ok:true,type,workerId:type+':'+count,count:count+1,cost,coins:this.state.coins};
  }
  helperWork(workerId,id,dt,options={}) {
    const worker=this.helperInfo(workerId),task=this.plan.tasks[id];
    if(!this.state.helpersEnabled||worker?.type!=='cleaner')return emptyResult('清掃スタッフが待機中です。');
    if(!task||!precisionKinds.has(task.kind)||!this.available(task))return emptyResult('この対象は清掃スタッフが作業できません。');
    const cells=precisionCells(task),values=this.record.precision[id]||Array(cells.length).fill(this.record.work[id]||0);
    const next=cells.find((_,i)=>values[i]<1)||cells[0];
    return this._precision(id,options.u??next.u,options.v??next.v,dt,worker.speed,.065);
  }
  helperPick(workerId,id,dt) {
    const worker=this.helperInfo(workerId),task=this.plan.tasks[id];
    if(!this.state.helpersEnabled||!worker||worker.type==='cleaner')return emptyResult('運搬スタッフが待機中です。');
    if(this.helperCargo[workerId]!==undefined)return emptyResult('先に持っている荷物を運ぼう。');
    if(!task||!this.available(task)||(worker.type==='porter'?task.kind!=='shift':!pickupKinds.has(task.kind)))return emptyResult('この対象は担当できません。');
    if(!validDelta(dt))return emptyResult('作業時間が無効です。');
    const duration=worker.type==='porter'?Math.max(.2,task.time):Math.max(.7,task.time);
    const progress=Math.min(1,(this.record.work[id]||0)+dt*worker.speed/duration);
    if(progress<1){this.record.work[id]=progress;return {ok:true,progress,loaded:false,completed:false,coins:0,rewards:[]};}
    this.helperCargo[workerId]=id;delete this.record.work[id];
    return {ok:true,progress:1,loaded:true,completed:false,id,task,workerId,coins:0,areaComplete:false,stageComplete:false,rewards:[]};
  }
  helperDeliver(workerId,destinationId) {
    const worker=this.helperInfo(workerId),id=this.helperCargo[workerId],task=this.plan.tasks[id];
    if(!this.state.helpersEnabled||!worker||!task)return emptyResult('運ぶ荷物がありません。');
    const correct=worker.type==='porter'?this.plan.haulDestination.id:task.bin;
    if(destinationId!==correct)return emptyResult('この荷物の運び先が違います。');
    return {...this._finish(id,{helperId:workerId}),count:1,ids:[id],workerId};
  }

  _finish(id,source) {
    const W=world(),task=this.plan.tasks[id];
    if (!task || this.done.has(id) || (task.hiddenBy!==undefined&&!this.removedObstacles.has(task.hiddenBy))) return emptyResult('完了済みか、まだ作業できない対象です。');
    const helper=source?.helperId,fromHelper=helper&&this.helperCargo[helper]===id;
    if(pickupKinds.has(task.kind)&&!(source==='bag'&&this.bag.includes(id))&&!fromHelper)return emptyResult('対応する箱へ運ぼう。');
    if(task.kind==='shift'&&!(source==='cart'&&this.cart.includes(id))&&!fromHelper)return emptyResult('荷物を大型荷物の搬出置き場へ運ぼう。');
    if(precisionKinds.has(task.kind)&&(source!=='precision'||!this.record.precision[id]?.every(v=>v>=1)))return emptyResult('汚れている部分をすべて清掃しよう。');
    this.done.add(id);
    this.record.done.push(id);
    delete this.record.work[id];
    delete this.record.precision[id];
    const index=this.bag.indexOf(id);
    if (index>=0) this.bag.splice(index,1);
    const cartIndex=this.cart.indexOf(id);if(cartIndex>=0)this.cart.splice(cartIndex,1);
    for(const [worker,cargo]of Object.entries(this.helperCargo))if(cargo===id)delete this.helperCargo[worker];
    const rewards=[{type:'task',coins:W.K[task.kind].value,id,kind:task.kind}];
    let areaComplete=false,stageComplete=false;
    if (this.done.size===this.plan.tasks.length && !this.record.paid) {
      areaComplete=true;
      this.record.paid=true;
      rewards.push({type:'area',coins:areaReward(this.plan),stage:this.state.stage,zone:this.state.zone});
    }
    const s=this.state.stage;
    if (W.stageProgress(this.state,s).done===W.stageTotals[s] && !this.state.paidStages.includes(s)) {
      stageComplete=true;
      this.state.paidStages.push(s);
      rewards.push({type:'stage',coins:W.STAGES[s].reward,stage:s});
    }
    let coins=rewards.reduce((sum,reward)=>sum+reward.coins,0);
    // Divergent saves may contain upgrades bought with the same earnings. Keep
    // those upgrades, but pay their remaining ledger cost before granting cash.
    const debtPayment=Math.min(this._debt,coins);
    this._debt-=debtPayment;
    coins-=debtPayment;
    this.state.coins+=coins;
    return {ok:true,completed:true,progress:1,id,coins,areaComplete,stageComplete,rewards};
  }

  upgradeCost(id) { return costAtLevel(id,this.state.upgrades[id]||1); }

  upgrade(id) {
    const tool=world().TOOLS.find(t=>t.id===id);
    if (!tool) return emptyResult('この道具はありません。');
    if (this.state.upgrades[id]>=MAX_LEVEL) return emptyResult('この道具は最大レベルです。');
    const cost=this.upgradeCost(id);
    if (this.state.coins<cost) return emptyResult('コインが足りません。掃除を進めて報酬を集めよう。');
    this.state.coins-=cost;
    this.state.upgrades[id]++;
    return {ok:true,id,level:this.state.upgrades[id],cost,coins:this.state.coins};
  }
}

function checksum(bytes) {
  let hash=0x811c9dc5;
  for (const byte of bytes) hash=Math.imul(hash^byte,0x01000193)>>>0;
  return hash.toString(16).padStart(8,'0');
}

/** A portable, UTF-8-safe save code with an accidental-corruption checksum. */
export function encodeSave(state) {
  const bytes=new TextEncoder().encode(JSON.stringify(cleanState(state)));
  let binary='';
  for (let i=0;i<bytes.length;i+=8192) binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return 'DC1:'+btoa(binary)+'.'+checksum(bytes);
}

export function decodeSave(value) {
  if (typeof value!=='string' || value.length>3000000) throw new Error('引き継ぎコードが長すぎるか、形式が違います。');
  const code=value.replace(/\s+/g,''), match=/^DC1:([A-Za-z0-9+/]+={0,2})\.([0-9a-fA-F]{8})$/.exec(code);
  if (!match) throw new Error('「DC1:」から始まる引き継ぎコードをすべて貼り付けてください。');
  let bytes;
  try { bytes=Uint8Array.from(atob(match[1]),char=>char.charCodeAt(0)); }
  catch { throw new Error('引き継ぎコードを読み取れません。コピーし直してください。'); }
  if (checksum(bytes)!==match[2].toLowerCase()) throw new Error('引き継ぎコードが途中で変更されています。コピーし直してください。');
  try { return cleanState(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))); }
  catch { throw new Error('引き継ぎデータの内容が正しくありません。'); }
}

/** Merge achievements and purchases; current settings and further progress win. */
export function mergeStates(a,b) {
  const W=world(), current=cleanState(a), incoming=cleanState(b);
  const merged=W.sanitize(current);
  for (const tool of W.TOOLS) merged.upgrades[tool.id]=Math.max(current.upgrades[tool.id],incoming.upgrades[tool.id]);
  for(const helper of helperTypes)merged.helpers[helper.id]=Math.max(current.helpers[helper.id],incoming.helpers[helper.id]);
  const keys=new Set([...Object.keys(current.records),...Object.keys(incoming.records)]);
  for (const key of keys) {
    const [s,z]=key.split(':').map(Number), p=W.plan(s,z), ar=current.records[key],br=incoming.records[key];
    const done=[...new Set([...(ar?.done||[]),...(br?.done||[])])].sort((x,y)=>x-y),set=new Set(done),work={},precision={};
    const cart=[...new Set([...(ar?.cart||[]),...(br?.cart||[])])].filter(id=>!set.has(id));
    const carry=[...new Set([...(ar?.carry||[]),...(br?.carry||[])])].filter(id=>!set.has(id)).slice(0,4+merged.upgrades.hand-1);
    const claimed=new Set([...cart,...carry]),helperCargo={};
    for(const source of [ar?.helperCargo||{},br?.helperCargo||{}])for(const [worker,id]of Object.entries(source)){
      if(set.has(id)||claimed.has(id))continue;
      const type=worker.split(':')[0];
      let owner=worker;
      if(helperCargo[owner]!==undefined)owner=Array.from({length:merged.helpers[type]},(_,i)=>type+':'+i).find(candidate=>helperCargo[candidate]===undefined);
      if(owner)helperCargo[owner]=id;
      else if(p.tasks[id].kind==='shift')cart.push(id);
      else if(carry.length<4+merged.upgrades.hand-1)carry.push(id);
      // A conflicting sorter load with no remaining slot returns to its original
      // pickup location. It is never marked done or rewarded just by merging.
      claimed.add(id);
    }
    const exposed=new Set([...done,...cart,...Object.values(helperCargo)]);
    for (const id of new Set([...Object.keys(ar?.work||{}),...Object.keys(br?.work||{})])) {
      const task=p.tasks[+id];
      if (set.has(+id) || claimed.has(+id) || !task || (task.hiddenBy!==undefined&&!exposed.has(task.hiddenBy))) continue;
      work[id]=Math.max(ar?.work?.[id]||0,br?.work?.[id]||0);
    }
    for(const id of new Set([...Object.keys(ar?.precision||{}),...Object.keys(br?.precision||{})])){
      const task=p.tasks[+id];if(!task||set.has(+id)||claimed.has(+id)||(task.hiddenBy!==undefined&&!exposed.has(task.hiddenBy)))continue;
      const count=W.precisionCount(task);if(!count)continue;
      precision[id]=Array.from({length:count},(_,i)=>Math.max(ar?.precision?.[id]?.[i]??ar?.work?.[id]??0,br?.precision?.[id]?.[i]??br?.work?.[id]??0));
      work[id]=average(precision[id]);
    }
    merged.records[key]={done,work,precision,carry,cart,helperCargo,seconds:Math.max(ar?.seconds||0,br?.seconds||0),paid:done.length===p.tasks.length};
  }
  const totalDone=state=>Object.values(state.records).reduce((n,rec)=>n+rec.done.length,0);
  const incomingAhead=incoming.stage>current.stage || (incoming.stage===current.stage && incoming.zone>current.zone && totalDone(incoming)>=totalDone(current));
  if (incomingAhead) {
    merged.stage=incoming.stage; merged.zone=incoming.zone; merged.pose=incoming.pose;
  }
  merged.seconds=Math.max(current.seconds,incoming.seconds);
  merged.tutorial=current.tutorial||incoming.tutorial;
  return cleanState(merged);
}

export const encode=encodeSave;
export const decode=decodeSave;
