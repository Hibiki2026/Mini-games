'use strict';
(function game(){
'use strict';
const E=SwingPhysics,$=id=>document.getElementById(id),C=$('canvas'),ctx=C.getContext('2d'),D=E.DT;
const key='rope-rush-progress-v1', modes={stage:'無限ステージ',endless:'エンドレス',time:'タイムアタック',race:'AI対戦',speed:'爆速モード'};
const colors=['#ff526c','#19dfc2','#ffd34d','#ac80ff','#4dbaff','#f5f8ff'];
const fresh=()=>({v:1,max:1,fastMax:1,total:0,best:{},endless:0,peak:0,skin:0,sound:true});
let save=fresh();try{const raw=JSON.parse(localStorage.getItem(key)||'null');if(raw&&raw.v===1)save=normalize(raw);}catch{}
function normalize(o){const n=fresh(),num=(v,a,b)=>Number.isFinite(+v)?E.clamp(Math.floor(+v),a,b):a;n.max=num(o.max,1,Number.MAX_SAFE_INTEGER);n.fastMax=num(o.fastMax,1,Number.MAX_SAFE_INTEGER);n.total=num(o.total,0,Number.MAX_SAFE_INTEGER);n.endless=num(o.endless,0,Number.MAX_SAFE_INTEGER);n.peak=num(o.peak,0,5000);n.skin=num(o.skin,0,colors.length-1);n.sound=o.sound!==false;const entries=Object.entries(o.best||{}).filter(([k,v])=>/^(normal|fast):[0-9]+$/.test(k)&&Number.isFinite(v)&&v>0&&v<=180).slice(-600);n.best=Object.fromEntries(entries);return n;}
function store(){try{localStorage.setItem(key,JSON.stringify(save))}catch{}}
let mode='stage',level=save.max,stage,p,ai=null,ghost=false,cam=0,state='ready',held=false,pointer=null,acc=0,last=0,elapsed=0,wait=0,chain=0,totalTime=0,paused=false,fx=[],trail=[],hudAt=0,screenW=1,screenH=1,scale=1,view=800,noise=null,ac=null,flash=0,tip='',tipTime=0,menu=false;
const isFast=()=>mode==='speed',recordKey=()=> (isFast()?'fast:':'normal:')+level,unlocked=()=>isFast()?save.fastMax:save.max;
function resize(){const b=C.getBoundingClientRect();screenW=Math.max(1,b.width);screenH=Math.max(1,b.height);const dpr=Math.min(2,window.devicePixelRatio||1);C.width=Math.round(screenW*dpr);C.height=Math.round(screenH*dpr);scale=screenH/720;view=screenW/scale;}
function audio(freq,d=.09,type='sine',gain=.065){if(!save.sound||!ac)return;try{const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(freq,ac.currentTime);o.frequency.exponentialRampToValueAtTime(Math.max(50,freq*.76),ac.currentTime+d);g.gain.setValueAtTime(gain,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+d)}catch{}}
function unlockAudio(){if(!save.sound)return;try{ac??=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume().catch(()=>{})}catch{}}
function burst(x,y,col,n=18,force=260){for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,v=force*(.3+Math.random());fx.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.35+Math.random()*.65,max:1,col,r:2+Math.random()*5});}if(fx.length>350)fx.splice(0,fx.length-350);}
function say(t,seconds=1){tip=t;tipTime=seconds;}
function load(n,resetRun=false){
 level=E.clamp(Math.floor(+n||1),1,Number.MAX_SAFE_INTEGER);
 if(resetRun){chain=0;totalTime=0;}
 try{stage=E.generate(level,isFast());}catch(err){$('overlay').hidden=false;$('headline').textContent='生成エラー';$('detail').textContent='再挑戦でコースを再生成してください。';state='error';return;}
 p=E.spawn();ai=mode==='race'?E.spawn():null;ghost=false;state='ready';held=false;pointer=null;paused=false;menu=false;$('pauseLayer').hidden=true;wait=0;cam=0;acc=0;fx=[];trail=[];flash=0;tip='';tipTime=0;elapsed=0;
 $('overlay').hidden=false;$('headline').textContent=mode==='race'?'AIに勝て！':mode==='endless'?'どこまで行ける？':'STAGE '+level.toLocaleString('ja-JP');
 $('detail').textContent=stage.name+'　·　試走済み ✓';
 $('instruction').textContent='画面を押してフック接続／離して飛ぶ';
 $('start').textContent='タップしてスタート';$('start').hidden=false;
 $('stageInput').value=String(level);$('pause').textContent='一時停止';$('help').hidden=true;hud();
}
function begin(){if(state!=='ready')return;window.MiniQuality?.start({restart:true});unlockAudio();state='playing';$('overlay').hidden=true;audio(720);say('HOLD & RELEASE',1.1);}
function press(){if(paused||menu)return;if(state==='ready')begin();if(state!=='playing')return;held=true;E.input(p,stage,true);}
function release(){held=false;if(p)E.input(p,stage,false);}
function retry(){if(mode==='endless'&&state==='failed')load(1,true);else load(level);}
function chooseMode(m){if(!modes[m])return;mode=m;document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode===m));load(mode==='endless'?1:unlocked(),true);}
function advance(){if(level<Number.MAX_SAFE_INTEGER)load(level+1);else load(1);}
function clear(){if(!ghost){window.MiniQuality?.event('success',1,{tier:chain>=3?3:2});window.MiniQuality?.event('hook',p.links);window.MiniQuality?.finish(level,mode!=='race'||!ai?.done||ai.t>=p.t);}
 state='cleared';release();chain++;totalTime+=p.t;save.total=Math.min(Number.MAX_SAFE_INTEGER,save.total+1);save.peak=Math.max(save.peak,Math.round(p.peak*3.6/100));
 if(mode!=='endless'){const prop=isFast()?'fastMax':'max';save[prop]=Math.max(save[prop],Math.min(Number.MAX_SAFE_INTEGER,level+1));const k=recordKey();save.best[k]=Math.min(save.best[k]||Infinity,p.t);if(Object.keys(save.best).length>600)delete save.best[Object.keys(save.best)[0]];}else save.endless=Math.max(save.endless,chain);
 store();flash=1;burst(p.x,p.y,'#ffe36c',80,450);burst(p.x,p.y,'#27e9cd',60,380);audio(880,.14,'triangle');setTimeout(()=>audio(1175,.17,'triangle'),110);setTimeout(()=>audio(1568,.22,'triangle'),220);
 $('overlay').hidden=false;$('headline').textContent=mode==='race'?(ai?.done&&ai.t<p.t?'FINISH! AIの勝ち':'WIN! AIに勝利'):'STAGE CLEAR!';
 $('detail').textContent=p.t.toFixed(2)+' 秒 · フック '+p.links+' 回 · '+(mode==='endless'?chain+' 面連続':'次のステージへ');
 $('instruction').textContent='';$('start').textContent='次のステージ ▶';$('start').hidden=false;wait=1.45;hud();
}
function fail(){
 state='failed';release();audio(140,.24,'triangle');burst(p.x,p.y,'#fa5878',24);
 if(mode==='endless'){save.endless=Math.max(save.endless,chain);store();}
 $('overlay').hidden=false;$('headline').textContent=mode==='endless'?'RUN OVER':'もう一回！';$('detail').textContent=mode==='endless'?chain+' 面クリア · 最高 '+save.endless+' 面':'落ちてもすぐ再挑戦';$('instruction').textContent='';$('start').textContent='リトライ ↻';$('start').hidden=false;wait=mode==='endless'?0:.8;hud();
}
function hud(){
 $('stageNo').textContent=mode==='endless'?'RUN '+level:'STAGE '+level.toLocaleString('ja-JP');$('course').textContent=stage?.name||'';
 $('speed').textContent=Math.round(Math.hypot(p?.vx||0,p?.vy||0)*3.6/100);$('timer').textContent=(p?.t||0).toFixed(1);$('progress').style.width=(stage?E.clamp(p.x/stage.goal,0,1)*100:0)+'%';$('bestStage').textContent=save.max.toLocaleString('ja-JP');$('bestFast').textContent=save.fastMax.toLocaleString('ja-JP');$('bestRun').textContent=save.endless+' 面';$('peak').textContent=save.peak+' km/h';$('bestTime').textContent=save.best[recordKey()]?save.best[recordKey()].toFixed(2)+' 秒':'—';$('total').textContent=save.total.toLocaleString('ja-JP');$('raceInfo').textContent=ai?'AI '+Math.round(E.clamp(ai.x/stage.goal,0,1)*100)+'%'+(ai.done?' · '+ai.t.toFixed(2)+' 秒':''):'';
 $('sound').textContent=save.sound?'音 ON':'音 OFF';$('skin').style.setProperty('--skin',colors[save.skin]);
}
function step(){
 if(paused||menu)return;
 if(state==='playing'){
 E.input(p,stage,ghost?E.pilot(p,stage,stage.solution.style):held);E.step(p,stage,D,isFast());
 if(ai&&!ai.done&&!ai.dead){E.input(ai,stage,E.pilot(ai,stage,stage.solution.style));E.step(ai,stage,D,isFast());}
 if(p.event==='hook'){if(!ghost)window.FirstPlay?.hit('hook');const a=stage.anchors[p.hook];if(a)burst(a.x,a.y,'#f5ffea',9,100);audio(620,.07,'triangle');}
 if(p.event==='bounce'){burst(p.x,p.y+17,'#ffcf4a',24,210);audio(310,.13,'square',.035);say('BOUNCE!',.55);flash=.24;}
 if(p.event==='wall'){audio(170,.07,'triangle');burst(p.x,p.y,'#ff9a74',8,110);}
 if(Math.hypot(p.vx,p.vy)>580&&Math.floor(p.t*120)%3===0){trail.push({x:p.x,y:p.y,life:.35});if(trail.length>32)trail.shift();}
 if(p.done){if(ghost){state='demoDone';release();$('overlay').hidden=false;$('headline').textContent='試走クリア！';$('detail').textContent='このコースは実際にクリア可能';$('instruction').textContent='';$('start').textContent='自分でプレイ';$('start').hidden=false;}else clear();}
 else if(p.dead){if(ghost){load(level);}else fail();}
 }else if(wait>0){wait-=D;if(wait<=0){if(state==='cleared')advance();else if(state==='failed')retry();}}
 flash=Math.max(0,flash-D*1.7);tipTime=Math.max(0,tipTime-D);for(const a of fx){a.x+=a.vx*D;a.y+=a.vy*D;a.vy+=420*D;a.life-=D;}fx=fx.filter(a=>a.life>0);for(const a of trail)a.life-=D;trail=trail.filter(a=>a.life>0);
 const focus=Math.max(0,p.x-view*.30+Math.min(150,Math.max(0,p.vx*.12)));cam+=(focus-cam)*Math.min(1,D*8);
}
function round(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
function circle(x,y,r,color){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();}
function line(x1,y1,x2,y2,color,w=2){ctx.strokeStyle=color;ctx.lineWidth=w;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
function person(q,col,alpha=1){
 ctx.save();ctx.globalAlpha=alpha;ctx.translate(q.x,q.y);const v=Math.hypot(q.vx,q.vy),a=q.hook>=0?Math.atan2(q.x-stage.anchors[q.hook].x,q.y-stage.anchors[q.hook].y):E.clamp(q.vx*.001,-.8,.8);ctx.rotate(-a*.55);
 const t=q.t*11,k=q.hook>=0?.3:Math.sin(t)*.65;ctx.shadowColor=col;ctx.shadowBlur=13;line(0,-3,0,13,col,10);circle(0,-13,11,col);ctx.shadowBlur=0;line(-2,0,-13,-7-k*7,col,6);line(2,0,13,-7+k*7,col,6);line(-1,10,-10,22+k*5,col,7);line(1,10,11,20-k*6,col,7);circle(4,-15,2,'#18304a');ctx.restore();
 if(q.hook>=0){const h=stage.anchors[q.hook];line(h.x,h.y,q.x,q.y-7,'#f1f9ff',3.5);circle(h.x,h.y,4,col);}
}
function draw(){
 if(!p||!stage)return;const dpr=C.width/screenW;ctx.setTransform(dpr*scale,0,0,dpr*scale,0,0);const w=view,h=720,hue=stage.hue;
 const bg=ctx.createLinearGradient(0,0,0,h);bg.addColorStop(0,'hsl('+hue+' 46% 12%)');bg.addColorStop(.65,'#12213e');bg.addColorStop(1,'#0b142a');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 for(let j=0;j<3;j++){const spacing=100+j*56,off=cam*(.09+j*.07);ctx.fillStyle=['#ffffff05','#ffffff08','#ffffff09'][j];for(let i=-1;i<Math.ceil(w/spacing)+1;i++){const x=i*spacing-off%spacing, y=470+j*55+Math.sin((i+Math.floor(off/spacing))*1.8)*38;round(x,y,spacing*.64,h-y,12);ctx.fill();}}
 ctx.strokeStyle='#ffffff0b';ctx.lineWidth=1;for(let x=-(cam*.45%72);x<w;x+=72){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}for(let y=0;y<h;y+=72){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
 if(Math.abs(p.vx)>620){ctx.strokeStyle='#d6f8ff19';ctx.lineWidth=2;for(let i=0;i<15;i++){const x=((i*137-p.t*700)%w+w)%w,y=60+(i*89)%590;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-35-Math.abs(p.vx)*.06,y+8);ctx.stroke();}}
 ctx.save();ctx.translate(-cam,0);const visible=x=>x>cam-500&&x<cam+w+500;const candidate=E.target(p,stage);
 for(let i=0;i<stage.anchors.length;i++){const a=stage.anchors[i];if(!visible(a.x))continue;const selected=i===candidate&&p.hook<0,active=i===p.hook;
 line(a.x,0,a.x,a.y,'#c7e3ff1c',2);if(selected||active){ctx.strokeStyle=active?'#fff3ac':'#66f4db';ctx.lineWidth=3;ctx.beginPath();ctx.arc(a.x,a.y,22+Math.sin(p.t*7)*2,0,7);ctx.stroke();}circle(a.x,a.y,15,'#213453');circle(a.x,a.y,11,selected?'#59f8d0':'#a9c2e7');circle(a.x,a.y,5,'#193754');}
 for(const b of stage.pads){if(!visible(b.x))continue;ctx.shadowColor='#fbd152';ctx.shadowBlur=12;round(b.x,b.y,b.w,b.h,9);ctx.fillStyle='#ffcf47';ctx.fill();ctx.shadowBlur=0;round(b.x+3,b.y+3,b.w-6,5,3);ctx.fillStyle='#fff2a0';ctx.fill();for(let x=b.x+12;x<b.x+b.w-6;x+=25)line(x,b.y+10,x+9,b.y+19,'#a3732b',3);}
 for(const b of stage.walls){if(!visible(b.x))continue;round(b.x,b.y,b.w,b.h,8);ctx.fillStyle='#3a4a70';ctx.fill();ctx.strokeStyle='#7993b8';ctx.lineWidth=2;ctx.stroke();}
 const goal=stage.goal;if(visible(goal)){ctx.fillStyle='#65ffb91b';ctx.fillRect(goal,0,46,665);for(let y=20;y<660;y+=24)for(let k=0;k<2;k++){ctx.fillStyle=(Math.floor(y/24)+k)%2?'#132039':'#e5fbff';ctx.fillRect(goal+k*20,y,20,24);}ctx.font='900 21px system-ui';ctx.fillStyle='#e7fff0';ctx.fillText('FINISH',goal-16,50);}
 for(const a of trail){ctx.globalAlpha=a.life*.8;circle(a.x,a.y,10,colors[save.skin]);}ctx.globalAlpha=1;
 if(ai)person(ai,'#a885ff',.8);person(p,ghost?'#67ffcd':colors[save.skin]);for(const a of fx){ctx.globalAlpha=Math.min(1,a.life*2);circle(a.x,a.y,a.r,a.col);}ctx.globalAlpha=1;ctx.restore();
 if(flash>0){ctx.fillStyle='rgba(255,222,105,'+(flash*.12)+')';ctx.fillRect(0,0,w,h);}
 if(tipTime>0&&state==='playing'){ctx.font='900 26px system-ui';ctx.textAlign='center';ctx.fillStyle='#fff1ab';ctx.fillText(tip,w/2,72);ctx.textAlign='left';}
 if(ghost){ctx.font='800 18px system-ui';ctx.fillStyle='#85ffcf';ctx.fillText('AI 試走デモ',16,36);}
 }
function loop(t){const delta=last?Math.min(.085,(t-last)/1000):0;last=t;if(!paused&&!menu){acc+=delta;let k=0;while(acc>=D&&k++<12){step();acc-=D;}}else acc=0;draw();if(t-hudAt>90){hudAt=t;hud();}requestAnimationFrame(loop);}
C.addEventListener('pointerdown',e=>{if(pointer!==null||paused||menu)return;pointer=e.pointerId;try{C.setPointerCapture(e.pointerId)}catch{}press();e.preventDefault();});
function endPointer(e){if(e.pointerId!==pointer)return;if(e.type==='pointerup'&&held&&!ghost&&p?.hook>=0)window.FirstPlay?.hit('release');pointer=null;release();e.preventDefault();}
C.addEventListener('pointerup',endPointer);C.addEventListener('pointercancel',endPointer);C.addEventListener('lostpointercapture',endPointer);C.addEventListener('contextmenu',e=>e.preventDefault());
$('start').addEventListener('pointerdown',e=>{if(state!=='ready'||paused||menu)return;pointer=e.pointerId;try{$('start').setPointerCapture(e.pointerId)}catch{}press();e.preventDefault();});window.addEventListener('pointerup',endPointer);window.addEventListener('pointercancel',endPointer);$('start').onclick=()=>{unlockAudio();if(state==='ready')begin();else if(state==='cleared')advance();else if(state==='demoDone')load(level);else retry();};
$('overlay').addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;if(state==='ready'){begin();pointer=e.pointerId;try{C.setPointerCapture(e.pointerId)}catch{}press();e.preventDefault();}});
window.addEventListener('keydown',e=>{if(e.target.matches('input,textarea,select,button'))return;if(e.code==='Space'||e.code==='ArrowUp'){e.preventDefault();if(!e.repeat){if(state==='cleared')advance();else if(state==='failed'||state==='demoDone')retry();else press();}}else if(e.code==='KeyR'){retry();}else if(e.code==='Escape'||e.code==='KeyP')togglePause();});
window.addEventListener('keyup',e=>{if(e.code==='Space'||e.code==='ArrowUp'){if(held&&!ghost&&p?.hook>=0)window.FirstPlay?.hit('release');e.preventDefault();release();}});
window.addEventListener('blur',()=>{release();pointer=null;});document.addEventListener('visibilitychange',()=>{if(document.hidden){release();pointer=null;if(state==='playing'&&!paused)togglePause();}});
function togglePause(){if(state!=='playing')return;paused=!paused;release();pointer=null;$('pause').textContent=paused?'再開 ▶':'一時停止';$('pauseLayer').hidden=!paused;}
$('pause').onclick=togglePause;$('resume').onclick=togglePause;$('retry').onclick=()=>{retry();$('pauseLayer').hidden=true;};$('prev').onclick=()=>{if(mode!=='endless')load(Math.max(1,level-1));};$('next').onclick=()=>{if(mode!=='endless'&&level<unlocked())load(level+1);};
$('go').onclick=()=>{if(mode==='endless')return;const n=Number($('stageInput').value);if(Number.isSafeInteger(n)&&n>=1&&n<=unlocked())load(n);else {$('stageInput').value=level;notice('解放済みのステージを選んでね');}};
$('demo').onclick=()=>{load(level);begin();ghost=true;window.MiniQuality?.block();};$('sound').onclick=()=>{save.sound=!save.sound;store();if(save.sound)unlockAudio();hud();};$('skin').onclick=()=>{save.skin=(save.skin+1)%colors.length;store();hud();};
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>chooseMode(b.dataset.mode));
function notice(t){$('notice').textContent=t;}
$('helpButton').onclick=()=>{menu=!menu;release();$('help').hidden=!menu;};$('closeHelp').onclick=()=>{menu=false;$('help').hidden=true;};
$('export').onclick=async()=>{const code='RR1.'+btoa(unescape(encodeURIComponent(JSON.stringify(save))));$('transfer').value=code;try{await navigator.clipboard.writeText(code);notice('コピーしました')}catch{ $('transfer').focus();$('transfer').select();notice('コードを選択しました。コピーしてください');}};
$('import').onclick=()=>{try{const v=$('transfer').value.trim();if(!v.startsWith('RR1.'))throw Error();const raw=JSON.parse(decodeURIComponent(escape(atob(v.slice(4)))));if(raw.v!==1)throw Error();const n=normalize(raw);save.max=Math.max(save.max,n.max);save.fastMax=Math.max(save.fastMax,n.fastMax);save.total=Math.max(save.total,n.total);save.peak=Math.max(save.peak,n.peak);save.endless=Math.max(save.endless,n.endless);for(const [k,t]of Object.entries(n.best))save.best[k]=Math.min(t,save.best[k]||Infinity);save=normalize(save);store();load(unlocked(),true);notice('引き継ぎ完了（進んだ記録を優先）');}catch{notice('コードが正しくありません');}};
new ResizeObserver(resize).observe(C);resize();load(level,true);requestAnimationFrame(loop);
})();
