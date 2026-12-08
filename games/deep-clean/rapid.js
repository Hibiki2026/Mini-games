import { precisionCells } from './core.js?v=1.1.0';

// Large continuous cleaning strokes using the existing verified task/credit ledger.
export class RapidClean {
  constructor(options) {
    Object.assign(this,options);
    this.enabled=true;this.fever=0;this.cooldown=0;this.accum=0;this.combo=0;this.idle=0;this.last=0;
    this.buildUI();
  }
  buildUI() {
    const css=document.createElement('style');
    css.textContent='#rapidUI{position:absolute;bottom:100px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:7px;z-index:7;pointer-events:auto;white-space:nowrap}#rapidUI button{font-size:12px;font-weight:850;padding:9px;background:#183e32ea;border:1px solid #98d4a9}#rapidUI button.on{background:#b8f7bd;color:#153d2b}#rapidUI button.feverReady{background:#f5bb52;color:#352713;box-shadow:0 0 18px #f6b449aa}#rapidCombo{background:#123027e8;color:#f9e6ad;border:1px solid #90c8aa77;border-radius:10px;padding:9px 11px;font-size:12px;font-weight:900}#rapidPop{position:absolute;top:28%;left:50%;transform:translateX(-50%);font-size:clamp(18px,4vw,34px);font-weight:900;color:#fff6bc;text-shadow:0 2px 14px #000;pointer-events:none;z-index:7;display:none;text-align:center}#rapidPop.show{display:block}@media(max-width:760px){#rapidUI{bottom:73px;gap:4px}#rapidUI button{font-size:10px;padding:7px}#rapidCombo{font-size:10px;padding:7px}}';
    document.head.append(css);
    const panel=document.createElement('div');panel.id='rapidUI';
    panel.innerHTML='<button id="rapidToggle" class="on" aria-pressed="true">⚡ まとめ掃除 ON</button><button id="rapidFever" class="feverReady">🔥 フィーバー</button><span id="rapidCombo">COMBO ×1</span>';
    this.view.append(panel);
    const pop=document.createElement('div');pop.id='rapidPop';this.view.append(pop);
    this.toggle=panel.querySelector('#rapidToggle');this.feverButton=panel.querySelector('#rapidFever');this.comboEl=panel.querySelector('#rapidCombo');this.pop=pop;
    this.toggle.onclick=()=>{
      this.enabled=!this.enabled;this.combo=0;this.accum=0;
      this.toggle.classList.toggle('on',this.enabled);
      this.toggle.textContent='⚡ まとめ掃除 '+(this.enabled?'ON':'OFF');
      this.toggle.setAttribute('aria-pressed',String(this.enabled));
      this.toast(this.enabled?'長押しで周囲をまとめて掃除！':'丁寧モード：汚れを1つずつ選んで掃除');
    };
    this.feverButton.onclick=()=>{
      if(!this.started()||this.paused()||this.cooldown>0)return;
      this.enabled=true;this.toggle.classList.add('on');this.toggle.textContent='⚡ まとめ掃除 ON';this.toggle.setAttribute('aria-pressed','true');
      this.fever=9;this.cooldown=34;this.accum=.2;this.combo=0;
      this.toast('🔥 9秒の大掃除フィーバー！ 近くの汚れがドパッと消える！',3000);
      this.sound.init();this.sound.cue('win');this.updateUI();
    };
    this.updateUI();
  }
  updateUI() {
    this.feverButton.disabled=!this.started()||this.cooldown>0;
    this.feverButton.textContent=this.fever>0?'🔥 あと'+Math.ceil(this.fever)+'秒':this.cooldown>0?'充電 '+Math.ceil(this.cooldown)+'秒':'🔥 フィーバー';
    this.feverButton.classList.toggle('feverReady',this.cooldown<=0&&this.started());
    this.comboEl.textContent='COMBO ×'+Math.min(12,1+Math.floor(this.combo/4));
    this.pop.classList.toggle('show',performance.now()<this.last);
  }
  tick(dt) {
    if(!this.started())return;
    this.cooldown=Math.max(0,this.cooldown-dt);
    this.fever=Math.max(0,this.fever-dt);
    this.updateUI();
  }
  step(dt,held) {
    this.tick(dt);
    if(!this.enabled)return false;
    if(!held&&this.fever===0) {
      this.idle+=dt;if(this.idle>2){this.combo=0;this.idle=0;}
      return false;
    }
    this.idle=0;this.accum+=dt;
    const interval=this.fever>0?.13:.42;
    if(this.accum<interval)return false;
    let worked=false;
    for(let n=0;n<(this.fever>0?3:1)&&this.accum>=interval;n++){
      this.accum-=interval;
      worked=this.cleanNearest()||worked;
    }
    this.updateUI();
    return worked;
  }
  cleanNearest() {
    const g=this.game,p=g.plan,r=this.fever>0?10:6.5,pos=this.player();
    const candidate=p.tasks.filter(t=>g.available(t)&&(t.x-pos.x)**2+(t.z-pos.z)**2<r*r)
      .sort((a,b)=>((a.x-pos.x)**2+(a.z-pos.z)**2)-((b.x-pos.x)**2+(b.z-pos.z)**2))[0];
    if(!candidate)return false;
    const old=g.tool, tool=globalThis.CleanWorld.K[candidate.kind].tool;
    let result=null;
    try {
      g.selectTool(tool);
      if(candidate.kind==='trash'||candidate.kind==='tidy') {
        if(g.bag.length>=g.capacity())for(const bin of globalThis.CleanWorld.BINS)if(g.bag.some(id=>p.tasks[id].bin===bin.id))g.deposit(bin.id);
        if(g.pick(candidate.id).ok)result=g.deposit(candidate.bin);
      } else if(candidate.kind==='shift') {
        if(g.cart.length)g.unloadCart(p.haulDestination.id);
        const loaded=g.loadCart(candidate.id,10);
        if(loaded.loaded)result=g.unloadCart(p.haulDestination.id);
      } else {
        // Sweep the exact little patches. This still uses the ordinary finish rules.
        for(const cell of precisionCells(candidate)){
          if(g.done.has(candidate.id))break;
          const r=g.precisionWork(candidate.id,cell.u,cell.v,1.3);
          if(r.ok)result=r;
        }
      }
    } finally {g.selectTool(old);}
    if(!result?.completed&&!result?.count)return false;
    this.combo++;
    this.scene.removeTask(candidate.id);
    if(this.scene.emit&&(this.combo%2===0||this.fever>0))
      this.scene.emit({x:candidate.x,y:Math.max(.15,candidate.y),z:candidate.z},this.fever>0?0xffc866:0x9bffcb,15);
    if(this.combo%3===0){
      this.pop.textContent='✨ '+this.combo+'連続！ コンボ ×'+Math.min(12,1+Math.floor(this.combo/4));
      this.last=performance.now()+1100;
      if(this.combo%9===0)this.sound.cue('drop');
    }
    this.sync();
    if(result.areaComplete||result.stageComplete)this.onChange(result);
    else if(this.combo%4===0)this.save();
    return true;
  }
}
