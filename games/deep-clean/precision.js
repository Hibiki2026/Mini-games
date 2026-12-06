import { precisionCells } from './core.js?v=1.1.0';

const W = globalThis.CleanWorld;
const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
const colors = {dust:'#a39b80',wipe:'#825831',mop:'#448d9b',wash:'#413b32'};

/** One selected stain, one saved surface. Pointer coordinates never address a neighbour. */
export class PrecisionClean {
  constructor({game,icon,onTool,onWork,onClose,onSave,onSound,onNext}) {
    Object.assign(this,{game,icon,onTool,onWork,onClose,onSave,onSound,onNext});
    this.active=false;this.task=null;this.cells=[];this.down=false;this.pointerId=null;this.padHeld=false;
    this.cursor={u:.5,v:.5,visible:false};this.keys=new Set();this.tick=0;this.completed=false;
    this.pressing=false;this.working=false;this.scrubTime=0;
    this.element=document.createElement('section');this.element.id='precisionOverlay';
    this.element.hidden=true;this.element.setAttribute('role','dialog');
    this.element.setAttribute('aria-modal','true');this.element.setAttribute('aria-labelledby','precisionTitle');
    this.element.innerHTML='<div class="precision-panel"><header class="precision-head"><div><span class="eyebrow">ひとつずつ、すみずみまで</span><h2 id="precisionTitle"></h2><p id="precisionLocation"></p></div><button id="precisionClose">部屋へ戻る ×</button></header><div class="precision-body"><div class="precision-stage"><canvas id="precisionCanvas" tabindex="0" aria-label="選んだ汚れの拡大画面。適した道具で汚れている部分を長押しして擦る"></canvas><div id="precisionCleaned" hidden><span>✓</span><strong>きれいになった！</strong><small>この汚れの清掃が完了</small></div><span class="precision-stamp">DETAIL CLEANING</span></div><aside class="precision-controls"><div class="precision-progress"><span class="eyebrow">この汚れの清掃率</span><strong id="precisionPercent">0%</strong><div class="bar"><i id="precisionBar"></i></div><small id="precisionRemaining"></small></div><div><p class="precision-tools-label">適した道具を選ぶ</p><div id="precisionTools"></div></div><p id="precisionStatus" role="status"></p><p class="precision-instruction">汚れに照準を合わせて長押し。動かさなくても、その位置を擦り続ける。押したまま動かすと別の場所も磨ける。</p><button id="precisionNext" class="primary" hidden>部屋に戻って次を探す</button></aside></div><footer class="precision-foot"><span>途中で戻っても、磨いた部分は保存される</span><small>PC：マウス長押し / E　スマホ：汚れを長押し</small></footer></div>';
    document.body.append(this.element);
    this.canvas=this.element.querySelector('#precisionCanvas');this.ctx=this.canvas.getContext('2d');
    this.$=id=>this.element.querySelector('#'+id);
    this.$('precisionClose').onclick=()=>this.close();
    this.$('precisionNext').onclick=()=>{this.close();this.onNext?.();};
    this.$('precisionTools').innerHTML=W.TOOLS.filter(t=>['vac','cloth','mop','wash'].includes(t.id)).map(t=>
      '<button data-precision-tool="'+t.id+'"><span>'+icon(t.id)+'</span><b>'+t.name+'</b><small class="precision-match"></small></button>').join('');
    this.$('precisionTools').onclick=e=>{
      const b=e.target.closest('[data-precision-tool]');if(!b)return;
      this.stop();this.onTool(b.dataset.precisionTool);this.refresh();
    };
    const point=e=>{
      const r=this.canvas.getBoundingClientRect(),b=this.board();
      this.cursor.u=(e.clientX-r.left-b.x)/b.size;this.cursor.v=(e.clientY-r.top-b.y)/b.size;
      this.cursor.visible=true;
    };
    this.canvas.addEventListener('pointerdown',e=>{
      if(!this.active||this.completed||e.button>0||this.pointerId!==null)return;
      e.preventDefault();this.canvas.focus({preventScroll:true});point(e);
      this.pointerId=e.pointerId;this.down=true;this.canvas.setPointerCapture(e.pointerId);
    });
    this.canvas.addEventListener('pointermove',e=>{
      if(!this.active)return;
      if(this.pointerId!==null&&e.pointerId!==this.pointerId)return;
      if(this.down&&e.cancelable)e.preventDefault();
      point(e);
    });
    const end=e=>{if(e.pointerId===this.pointerId){this.stop();this.onSave?.();}};
    this.canvas.addEventListener('pointerup',end);this.canvas.addEventListener('pointercancel',end);
    this.canvas.addEventListener('lostpointercapture',end);
    this.canvas.addEventListener('pointerleave',()=>{if(!this.down)this.cursor.visible=false;});
    this.canvas.addEventListener('contextmenu',e=>e.preventDefault());
    document.addEventListener('keydown',e=>{
      if(!this.active)return;
      if(e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();this.close();return;}
      if(e.code==='Tab'){this.trapTab(e);return;}
      if(/^Digit[1-6]$/.test(e.code)){
        e.preventDefault();e.stopImmediatePropagation();if(!e.repeat){this.stop();this.onTool(W.TOOLS[+e.code.slice(-1)-1].id);this.refresh();}return;
      }
      if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyE','Space'].includes(e.code)){
        if(e.code==='Space'&&document.activeElement!==this.canvas)return;
        e.preventDefault();e.stopImmediatePropagation();this.keys.add(e.code);this.cursor.visible=true;
      }
    },true);
    document.addEventListener('keyup',e=>{if(this.active&&this.keys.has(e.code)){e.preventDefault();e.stopImmediatePropagation();}this.keys.delete(e.code);},true);
    addEventListener('blur',()=>this.stop());
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.stop();});
    new ResizeObserver(()=>this.resize()).observe(this.canvas);
  }
  trapTab(e) {
    const list=Array.from(this.element.querySelectorAll('button:not(:disabled),canvas')).filter(n=>n.offsetParent!==null);
    const first=list[0],last=list.at(-1);
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
  }
  open(task) {
    if(!task||!['dust','wipe','mop','wash'].includes(task.kind)||!this.game.available(task))return false;
    this.stop();this.task=task;this.cells=precisionCells(task);this.active=true;this.completed=false;
    this.cursor={u:.5,v:.5,visible:false};this.element.hidden=false;
    this.$('precisionTitle').textContent=task.name;
    this.$('precisionLocation').textContent=this.game.plan.name+' / '+(task.face==='floor'?(task.y>.1?'家具の表面':'床の表面'):'壁の表面');
    this.makeSurface();this.resize();this.refresh();this.canvas.focus({preventScroll:true});
    return true;
  }
  close() {
    if(!this.active)return;
    this.stop();this.onSave?.();this.active=false;this.element.hidden=true;this.onClose?.();
  }
  stop() {
    const pointerId=this.pointerId;
    this.down=false;this.pointerId=null;this.padHeld=false;this.keys.clear();
    this.pressing=false;this.working=false;this.scrubTime=0;
    this.element.classList.remove('scrubbing');
    if(pointerId!==null&&this.canvas.hasPointerCapture?.(pointerId))this.canvas.releasePointerCapture(pointerId);
    this.onSound?.(false);
    if(this.active&&this.task)this.refresh();
  }
  board() {
    const r=this.canvas.getBoundingClientRect(),size=Math.max(1,Math.min(r.width-24,r.height-24));
    return {x:(r.width-size)/2,y:(r.height-size)/2,size,w:r.width,h:r.height};
  }
  resize() {
    if(!this.active)return;
    const r=this.canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
    this.canvas.width=Math.max(1,Math.round(r.width*dpr));this.canvas.height=Math.max(1,Math.round(r.height*dpr));
    this.dpr=dpr;this.draw();
  }
  progressValues() {
    return this.game.record.precision?.[this.task.id] || this.cells.map(()=>this.game.record.work[this.task.id]||0);
  }
  radius() {return this.game.precisionRadius?.()??.085;}
  refresh() {
    if(!this.active)return;
    const task=this.task,needed=W.K[task.kind].tool,tool=W.TOOLS.find(t=>t.id===needed);
    this.completed=this.game.done.has(task.id);
    const progress=this.completed?1:(this.game.record.work[task.id]||0);
    this.$('precisionPercent').textContent=(progress*100).toFixed(1)+'%';
    this.$('precisionBar').style.width=(progress*100)+'%';
    const values=this.progressValues(),left=this.completed?0:values.filter(v=>v<.99999).length;
    this.$('precisionRemaining').textContent=left?'細かな汚れがあと '+left+' か所':'すみずみまで清掃完了';
    this.$('precisionStatus').textContent=this.completed?'報酬を受け取った。部屋に戻って次の汚れを選ぼう。':
      this.game.tool!==needed?'この汚れには「'+tool.name+'」を使おう。':
      this.pressing?(this.working?'擦っている… 長押ししている位置を清掃中。':'長押し中。まだ汚れている部分へ照準を動かそう。'):
      '✓ '+tool.name+'で長押し。動かさなくても、その位置を擦り続ける。';
    this.$('precisionStatus').classList.toggle('wrong',!this.completed&&this.game.tool!==needed);
    this.element.querySelectorAll('[data-precision-tool]').forEach(b=>{
      const active=b.dataset.precisionTool===this.game.tool,match=b.dataset.precisionTool===needed;
      b.classList.toggle('active',active);b.classList.toggle('matched',match);
      b.setAttribute('aria-pressed',String(active));b.querySelector('small').textContent=match?'適正ツール':'';
    });
    this.$('precisionCleaned').hidden=!this.completed;this.$('precisionNext').hidden=!this.completed;
  }
  update(dt) {
    if(!this.active)return;
    const speed=.34,dx=(this.keys.has('ArrowRight')?1:0)-(this.keys.has('ArrowLeft')?1:0),dy=(this.keys.has('ArrowDown')?1:0)-(this.keys.has('ArrowUp')?1:0);
    if(dx||dy){this.cursor.u=clamp(this.cursor.u+dx*speed*dt,0,1);this.cursor.v=clamp(this.cursor.v+dy*speed*dt,0,1);}
    let working=false;
    // Cleaning is driven by the held state on every frame, never by pointer movement.
    this.pressing=!this.completed&&(this.down||this.padHeld||this.keys.has('KeyE')||this.keys.has('Space'));
    this.scrubTime+=this.pressing?dt:0;
    if(this.pressing){
      const r=this.game.precisionWork(this.task.id,this.cursor.u,this.cursor.v,dt);
      if(r.ok&&r.hit){working=true;this.onWork?.(r,this.task);if(r.completed){working=false;this.stop();}}
    }
    this.working=working;
    this.element.classList.toggle('scrubbing',this.pressing&&this.game.tool===W.K[this.task.kind].tool);
    this.onSound?.(working,this.game.tool);this.tick+=dt;
    if(this.tick>.10){this.tick=0;this.refresh();}
    this.draw(working);
  }
  makeSurface() {
    this.surface=document.createElement('canvas');this.surface.width=this.surface.height=512;
    const c=this.surface.getContext('2d'),type=this.task.face!=='floor'?'wall':this.game.plan.profile.floor;
    const rand=W.rand(5317+this.task.id*71+this.game.state.stage*1901+this.game.state.zone*941);
    c.fillStyle=type==='wood'?'#c5a77f':type==='tile'?'#c5d1c7':type==='carpet'?'#a4a99b':type==='wall'?'#d9d5bd':'#b2b5aa';c.fillRect(0,0,512,512);
    if(type==='wood'){
      for(let i=0;i<8;i++){c.fillStyle=i%2?'#b6956d':'#c5a67e';c.fillRect(i*72,0,71,512);c.fillStyle='#68563b';c.fillRect(i*72,0,1.5,512);}
      for(let i=0;i<850;i++){c.strokeStyle='rgba(77,58,35,'+(.012+rand()*.07)+')';c.lineWidth=.5+rand()*1.2;const x=rand()*512,y=rand()*512;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+6,y+30,x-4,y+65,x+2,y+90);c.stroke();}
      for(let x=0;x<512;x+=72){c.strokeStyle='#6c583c55';c.beginPath();c.moveTo(x,180+(x%144));c.lineTo(x+72,180+(x%144));c.stroke();}
    }else if(type==='tile'){
      c.lineWidth=5;c.strokeStyle='#788c8255';for(let i=0;i<=512;i+=128){c.beginPath();c.moveTo(i,0);c.lineTo(i,512);c.moveTo(0,i);c.lineTo(512,i);c.stroke();}
      c.lineWidth=1;c.strokeStyle='#ffffff88';for(let i=3;i<512;i+=128){c.beginPath();c.moveTo(i,0);c.lineTo(i,512);c.moveTo(0,i);c.lineTo(512,i);c.stroke();}
    }
    for(let i=0;i<(type==='carpet'?14000:5500);i++){
      const x=rand()*512,y=rand()*512;c.fillStyle=rand()>.5?'rgba(255,255,240,.10)':'rgba(30,40,30,.045)';
      c.fillRect(x,y,type==='carpet'?2:1,type==='carpet'?4:1);
    }
    const light=c.createLinearGradient(0,0,512,512);light.addColorStop(0,'#fff5cc20');light.addColorStop(1,'#18352a22');c.fillStyle=light;c.fillRect(0,0,512,512);
  }
  draw(working=false) {
    if(!this.active||!this.surface)return;
    const c=this.ctx,b=this.board(),s=b.size;
    c.setTransform(this.dpr||1,0,0,this.dpr||1,0,0);c.clearRect(0,0,b.w,b.h);
    c.fillStyle='#0b1c19';c.fillRect(0,0,b.w,b.h);
    c.save();c.shadowColor='#0008';c.shadowBlur=22;c.drawImage(this.surface,b.x,b.y,s,s);c.restore();
    const values=this.progressValues();
    if(!this.completed)this.cells.forEach((cell,i)=>{
      const remaining=1-clamp(values[i]||0,0,1);if(remaining<.00001)return;
      const x=b.x+cell.u*s,y=b.y+cell.v*s,r=(cell.r||.045)*s*(.45+.55*remaining);
      const rand=W.rand(this.task.id*433+i*101+529),kind=this.task.kind;
      c.save();c.globalAlpha=.5+remaining*.45;c.fillStyle=colors[kind];
      if(kind==='dust'){
        for(let j=0;j<20;j++){const a=rand()*Math.PI*2,d=Math.sqrt(rand())*r,px=x+Math.cos(a)*d,py=y+Math.sin(a)*d;c.fillStyle=j%3?'#81775e':'#c8b88e';c.beginPath();c.ellipse(px,py,1+rand()*3,1+rand()*2,rand()*3,0,Math.PI*2);c.fill();}
        c.strokeStyle='#695f4c99';c.lineWidth=1;for(let j=0;j<5;j++){c.beginPath();c.moveTo(x-r*rand(),y-r*rand());c.quadraticCurveTo(x+r*rand(),y+r*rand(),x+r*.4,y-r*.5);c.stroke();}
      }else{
        const grd=c.createRadialGradient(x,y,0,x,y,r*1.35);
        grd.addColorStop(0,kind==='mop'?'#498b9eb0':kind==='wash'?'#302c26e6':'#74552da8');grd.addColorStop(.7,kind==='mop'?'#508fa575':kind==='wash'?'#49402dca':'#8b643963');grd.addColorStop(1,'#796e3c00');
        c.fillStyle=grd;c.beginPath();
        for(let j=0;j<18;j++){const a=j/18*Math.PI*2,rr=r*(.72+rand()*.6),px=x+Math.cos(a)*rr,py=y+Math.sin(a)*rr;j?c.lineTo(px,py):c.moveTo(px,py);}c.closePath();c.fill();
        if(kind==='mop'){c.strokeStyle='#d2f2e766';c.lineWidth=1.2;c.beginPath();c.ellipse(x-r*.12,y-r*.17,r*.55,r*.31,-.5,Math.PI,Math.PI*1.8);c.stroke();}
        if(kind==='wash'){c.fillStyle='#252b1a66';for(let j=0;j<14;j++){c.beginPath();c.arc(x+(rand()-.5)*r*1.3,y+(rand()-.5)*r*1.3,rand()*2+.5,0,Math.PI*2);c.fill();}}
      }
      c.restore();
    });
    // Small, true-to-rule circular footprint; reticle size matches the core hit radius.
    if(this.cursor.visible&&!this.completed){
      const x=b.x+this.cursor.u*s,y=b.y+this.cursor.v*s,r=this.radius()*s;
      const correct=this.game.tool===W.K[this.task.kind].tool;
      const hit=this.cells.some((cell,i)=>(values[i]||0)<1&&Math.hypot(cell.u-this.cursor.u,cell.v-this.cursor.v)<=this.radius()+(cell.r||0));
      c.save();c.strokeStyle=!correct?'#ffb39a':hit?'#c7ffd8':'#ffffffd0';c.fillStyle=working?'#b1ffdb24':'#001e1718';c.lineWidth=1.4;c.shadowColor='#0009';c.shadowBlur=3;
      c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();c.stroke();
      c.beginPath();c.moveTo(x-6,y);c.lineTo(x+6,y);c.moveTo(x,y-6);c.lineTo(x,y+6);c.stroke();
      for(let i=0;i<4;i++){const a=i*Math.PI/2;c.beginPath();c.moveTo(x+Math.cos(a)*(r+3),y+Math.sin(a)*(r+3));c.lineTo(x+Math.cos(a)*(r+8),y+Math.sin(a)*(r+8));c.stroke();}
      if(this.pressing&&correct){
        c.strokeStyle='#d1ffffaa';for(let j=0;j<6;j++){const a=j*Math.PI/3+this.scrubTime*2;c.beginPath();c.moveTo(x+Math.cos(a)*r*.55,y+Math.sin(a)*r*.55);c.lineTo(x+Math.cos(a)*r*.9,y+Math.sin(a)*r*.9);c.stroke();}
        if(this.game.tool==='cloth'||this.game.tool==='mop'){
          const offset=Math.sin(this.scrubTime*23)*r*.17;
          c.lineWidth=Math.max(3,r*.19);c.lineCap='round';c.strokeStyle='#e5f4c8c9';
          c.beginPath();c.moveTo(x-r*.35+offset,y-r*.11);c.lineTo(x+r*.35+offset,y+r*.11);c.stroke();
        }
      }
      c.restore();
    }
    c.strokeStyle='#e4efd226';c.lineWidth=1;c.strokeRect(b.x+.5,b.y+.5,s-1,s-1);
  }
}
