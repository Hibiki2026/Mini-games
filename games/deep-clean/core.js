/* Pure cleaning rules, progression and portable saves. No renderer or DOM needed. */
const world = () => {
  if (!globalThis.CleanWorld) throw new Error('ステージデータを読み込めませんでした。');
  return globalThis.CleanWorld;
};
const pickupKinds = new Set(['trash', 'tidy']);
const MAX_LEVEL = 12;
const emptyResult = (error) => ({ok:false,error,progress:0,completed:false,count:0,coins:0,areaComplete:false,stageComplete:false,rewards:[]});
const areaReward = (plan) => Math.round(plan.tasks.length * 1.2) + 80;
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
      return t && !done.has(id) && pickupKinds.has(t.kind) && (t.hiddenBy === undefined || done.has(t.hiddenBy));
    }).slice(0,capacity);
    for (const id of rec.carry) delete rec.work[id];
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
    return rec;
  }
  get bag() { return this.record.carry; }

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
  speed(id=this.tool) { return 1 + .22 * ((this.state.upgrades[id] || 1)-1); }
  reach(id=this.tool) { return (id==='hand'?3.4:id==='wash'?6.5:4.2) + Math.min(1,.1*((this.state.upgrades[id]||1)-1)); }

  available(task) {
    const active=task && this.plan.tasks[task.id];
    return !!active && !this.done.has(active.id) && !this.bag.includes(active.id)
      && (active.hiddenBy===undefined || this.done.has(active.hiddenBy));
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
      const completed=this._finish(id,true);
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
    if (!Number.isFinite(dt) || dt<=0) return emptyResult('作業時間が無効です。');
    const progress=Math.min(1,(this.record.work[id]||0)+dt*this.speed()/Math.max(.2,task.time));
    if (progress>=1) return {...this._finish(id,false),progress:1,completed:true};
    this.record.work[id]=progress;
    return {ok:true,progress,completed:false,coins:0,areaComplete:false,stageComplete:false,rewards:[]};
  }

  _finish(id,fromBag) {
    const W=world(),task=this.plan.tasks[id];
    if (!task || this.done.has(id) || (task.hiddenBy!==undefined&&!this.done.has(task.hiddenBy))) return emptyResult('完了済みか、まだ作業できない対象です。');
    if (pickupKinds.has(task.kind) && (!fromBag || !this.bag.includes(id))) return emptyResult('対応する箱へ運ぼう。');
    if (!pickupKinds.has(task.kind) && fromBag) return emptyResult('対応する道具で清掃しよう。');
    this.done.add(id);
    this.record.done.push(id);
    delete this.record.work[id];
    const index=this.bag.indexOf(id);
    if (index>=0) this.bag.splice(index,1);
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
  const keys=new Set([...Object.keys(current.records),...Object.keys(incoming.records)]);
  for (const key of keys) {
    const [s,z]=key.split(':').map(Number), p=W.plan(s,z), ar=current.records[key],br=incoming.records[key];
    const done=[...new Set([...(ar?.done||[]),...(br?.done||[])])].sort((x,y)=>x-y),set=new Set(done),work={};
    for (const id of new Set([...Object.keys(ar?.work||{}),...Object.keys(br?.work||{})])) {
      const task=p.tasks[+id];
      if (set.has(+id) || !task || (task.hiddenBy!==undefined&&!set.has(task.hiddenBy))) continue;
      work[id]=Math.max(ar?.work?.[id]||0,br?.work?.[id]||0);
    }
    const carry=[...new Set([...(ar?.carry||[]),...(br?.carry||[])])].filter(id=>!set.has(id)).slice(0,4+merged.upgrades.hand-1);
    for (const id of carry) delete work[id];
    merged.records[key]={done,work,carry,seconds:Math.max(ar?.seconds||0,br?.seconds||0),paid:done.length===p.tasks.length};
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
