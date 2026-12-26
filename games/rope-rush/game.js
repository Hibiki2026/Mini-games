'use strict';
(function game(){
'use strict';
const E=SwingPhysics,$=id=>document.getElementById(id),C=$('canvas'),ctx=C.getContext('2d'),D=E.DT;
const key='rope-rush-progress-v1', modes={stage:'無限ステージ',endless:'エンドレス',time:'タイムアタック',race:'AI対戦',speed:'爆速モード'};
const colors=['#ff526c','#19dfc2','#ffd34d','#ac80ff','#4dbaff','#f5f8ff'];
const aiColors=['#5ce8ff','#ff664c','#8072ff','#ffe04c','#ff8b49','#8039db'];
const fresh=()=>({v:1,max:1,fastMax:1,total:0,best:{},endless:0,peak:0,skin:0,sound:true});
let save=fresh();try{const raw=JSON.parse(localStorage.getItem(key)||'null');if(raw&&raw.v===1)save=normalize(raw);}catch{}
function normalize(o){const n=fresh(),num=(v,a,b)=>Number.isFinite(+v)?E.clamp(Math.floor(+v),a,b):a;n.max=num(o.max,1,Number.MAX_SAFE_INTEGER);n.fastMax=num(o.fastMax,1,Number.MAX_SAFE_INTEGER);n.total=num(o.total,0,Number.MAX_SAFE_INTEGER);n.endless=num(o.endless,0,Number.MAX_SAFE_INTEGER);n.peak=num(o.peak,0,5000);n.skin=num(o.skin,0,colors.length-1);n.sound=o.sound!==false;const entries=Object.entries(o.best||{}).filter(([k,v])=>/^(normal|fast):[0-9]+$/.test(k)&&Number.isFinite(v)&&v>0&&v<=180).slice(-600);n.best=Object.fromEntries(entries);return n;}
function store(){try{localStorage.setItem(key,JSON.stringify(save))}catch{}}
let mode='stage',level=save.max,stage,p,ai=null,ghost=false,cam=0,state='ready',held=false,pointer=null,acc=0,last=0,elapsed=0,wait=0,chain=0,totalTime=0,paused=false,fx=[],trail=[],hudAt=0,screenW=1,screenH=1,scale=1,view=800,noise=null,ac=null,flash=0,tip='',tipTime=0,menu=false;
const isFast=()=>mode==='speed',recordKey=()=> (isFast()?'fast:':'normal:')+level,unlocked=()=>isFast()?save.fastMax:save.max;
function resize(){const b=C.getBoundingClientRect();screenW=Math.max(1,b.width);screenH=Math.max(1,b.height);const dpr=Math.min(1.5,Math.max(1,Math.sqrt(1100000/(screenW*screenH))),window.devicePixelRatio||1);C.width=Math.round(screenW*dpr);C.height=Math.round(screenH*dpr);scale=screenH/720;view=screenW/scale;}
function audio(freq,d=.09,type='sine',gain=.065){if(!save.sound||!ac)return;try{const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(freq,ac.currentTime);o.frequency.exponentialRampToValueAtTime(Math.max(50,freq*.76),ac.currentTime+d);g.gain.setValueAtTime(gain,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+d)}catch{}}
function unlockAudio(){if(!save.sound)return;try{ac??=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume().catch(()=>{})}catch{}}
function burst(x,y,col,n=18,force=260){for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,v=force*(.3+Math.random());fx.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.35+Math.random()*.65,max:1,col,r:2+Math.random()*5});}if(fx.length>350)fx.splice(0,fx.length-350);}
function say(t,seconds=1){tip=t;tipTime=seconds;}
function load(n,resetRun=false){
 level=E.clamp(Math.floor(+n||1),1,Number.MAX_SAFE_INTEGER);
 if(resetRun){chain=0;totalTime=0;}
 try{stage=E.generate(level,isFast());}catch(err){$('overlay').hidden=false;$('headline').textContent='生成エラー';$('detail').textContent='再挑戦でコースを再生成してください。';state='error';return;}
 p=E.spawn();ai=mode==='race'?E.spawn():null;ghost=false;state='ready';held=false;pointer=null;paused=false;menu=false;$('pauseLayer').hidden=true;wait=0;cam=0;acc=0;fx=[];trail=[];waves=[];art=null;flash=0;tip='';tipTime=0;elapsed=0;
 $('overlay').hidden=false;$('headline').textContent=mode==='race'?'AIに勝て！':mode==='endless'?'どこまで行ける？':'STAGE '+level.toLocaleString('ja-JP');
 $('detail').textContent=stage.name+'　·　'+(stage.desc||'試走済み ✓');
 $('instruction').textContent='画面を押してフック接続／離して飛ぶ';
 $('start').textContent='タップしてスタート';$('start').hidden=false;
 $('stageInput').value=String(level);$('pause').textContent='一時停止';$('help').hidden=true;hud();
}
function begin(){if(state!=='ready')return;window.MiniQuality?.start({restart:true});unlockAudio();state='playing';$('overlay').hidden=true;audio(720);say('HOLD & RELEASE',1.1);}
function press(){if(paused||menu)return;if(state==='ready')begin();if(state!=='playing')return;held=true;E.input(p,stage,true);}
function release(){held=false;if(p){if(state==='playing'&&!paused&&!menu&&!ghost&&p.hook>=0)releaseArt();E.input(p,stage,false);}}
function retry(){if(mode==='endless'&&state==='failed')load(1,true);else load(level);}
function chooseMode(m){if(!modes[m])return;mode=m;document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode===m));load(mode==='endless'?1:unlocked(),true);}
function advance(){if(level<Number.MAX_SAFE_INTEGER)load(level+1);else load(1);}
function clear(){if(!ghost){window.MiniQuality?.event('success',1,{tier:chain>=3?3:2});window.MiniQuality?.event('hook',p.links);window.MiniQuality?.finish(level,mode!=='race'||!ai?.done||ai.t>=p.t);}
 state='cleared';release();chain++;totalTime+=p.t;save.total=Math.min(Number.MAX_SAFE_INTEGER,save.total+1);save.peak=Math.max(save.peak,Math.round(p.peak*3.6/100));
 if(mode!=='endless'){const prop=isFast()?'fastMax':'max';save[prop]=Math.max(save[prop],Math.min(Number.MAX_SAFE_INTEGER,level+1));const k=recordKey();save.best[k]=Math.min(save.best[k]||Infinity,p.t);if(Object.keys(save.best).length>600)delete save.best[Object.keys(save.best)[0]];}else save.endless=Math.max(save.endless,chain);
 store();flash=1;wave(p.x,p.y,'#ffe36c',280,1.05,'finish');wave(p.x,p.y,'#8dffe3',180,.75,'finish');burst(p.x,p.y,'#ffe36c',80,450);burst(p.x,p.y,'#27e9cd',60,380);audio(880,.14,'triangle');setTimeout(()=>audio(1175,.17,'triangle'),110);setTimeout(()=>audio(1568,.22,'triangle'),220);
 $('overlay').hidden=false;$('headline').textContent=mode==='race'?(ai?.done&&ai.t<p.t?'FINISH! AIの勝ち':'WIN! AIに勝利'):'STAGE CLEAR!';
 $('detail').textContent=p.t.toFixed(2)+' 秒 · フック '+p.links+' 回 · '+(mode==='endless'?chain+' 面連続':'次のステージへ');
 $('instruction').textContent='';$('start').textContent='次のステージ ▶';$('start').hidden=false;wait=1.45;hud();
}
function fail(){
 state='failed';release();audio(140,.24,'triangle');burst(p.x,p.y,'#fa5878',24);
 if(mode==='endless'){save.endless=Math.max(save.endless,chain);store();}
 $('overlay').hidden=false;$('headline').textContent=mode==='endless'?'RUN OVER':'もう一回！';$('detail').textContent=mode==='endless'?chain+' 面クリア · 最高 '+save.endless+' 面':'落ちてもすぐ再挑戦';$('instruction').textContent='';$('start').textContent='リトライ ↻';$('start').hidden=false;wait=mode==='endless'?0:.8;hud();
}
function hud(){C.parentElement.dataset.phase=state;C.parentElement.dataset.velocity=Math.hypot(p?.vx||0,p?.vy||0)>680?'high':'normal';
 $('stageNo').textContent=mode==='endless'?'RUN '+level:'STAGE '+level.toLocaleString('ja-JP');$('course').textContent=stage?.name||'';
 $('speed').textContent=Math.round(Math.hypot(p?.vx||0,p?.vy||0)*3.6/100);$('timer').textContent=(p?.t||0).toFixed(1);$('progress').style.width=(stage?E.clamp(p.x/stage.goal,0,1)*100:0)+'%';$('bestStage').textContent=save.max.toLocaleString('ja-JP');$('bestFast').textContent=save.fastMax.toLocaleString('ja-JP');$('bestRun').textContent=save.endless+' 面';$('peak').textContent=save.peak+' km/h';$('bestTime').textContent=save.best[recordKey()]?save.best[recordKey()].toFixed(2)+' 秒':'—';$('total').textContent=save.total.toLocaleString('ja-JP');$('raceInfo').textContent=ai?'AI '+Math.round(E.clamp(ai.x/stage.goal,0,1)*100)+'%'+(ai.done?' · '+ai.t.toFixed(2)+' 秒':''):'';
 $('raceInfo').style.color=ai?aiColors[save.skin]:'';$('sound').textContent=save.sound?'音 ON':'音 OFF';$('skin').style.setProperty('--skin',colors[save.skin]);
}
function step(){
 if(paused||menu)return;
 if(state==='playing'){
 const prevHook=p.hook;E.input(p,stage,ghost?E.pilot(p,stage,stage.solution.style):held);if(ghost&&prevHook>=0&&p.hook<0){wave(p.x,p.y,'#9dffe9',78,.34,'release');}E.step(p,stage,D,isFast());
 if(ai&&!ai.done&&!ai.dead){E.input(ai,stage,E.pilot(ai,stage,stage.solution.style));E.step(ai,stage,D,isFast());}
 if(p.event==='hook'){if(!ghost)window.FirstPlay?.hit('hook');const a=stage.anchors[p.hook];if(a){wave(a.x,a.y,'#92ffe0',52,.45);burst(a.x,a.y,'#f5ffea',12,120);}audio(620,.07,'triangle');}
 if(p.event==='bounce'){wave(p.x,p.y+17,'#ffdd7c',104,.48);burst(p.x,p.y+17,'#ffcf4a',24,210);audio(310,.13,'square',.035);say('BOUNCE!',.55);flash=.24;}
 if(p.event==='wall'){wave(p.x,p.y,'#ffb28d',46,.26);audio(170,.07,'triangle');burst(p.x,p.y,'#ff9a74',8,110);}
 if(Math.hypot(p.vx,p.vy)>580&&Math.floor(p.t*120)%3===0){trail.push({x:p.x,y:p.y,life:.35});if(trail.length>32)trail.shift();}
 if(p.done){if(ghost){state='demoDone';release();wave(p.x,p.y,'#8dffe3',190,.8,'finish');burst(p.x,p.y,'#ffe36c',35,340);burst(p.x,p.y,'#85ffe9',30,280);$('overlay').hidden=false;$('headline').textContent='試走クリア！';$('detail').textContent='このコースは実際にクリア可能';$('instruction').textContent='';$('start').textContent='自分でプレイ';$('start').hidden=false;}else clear();}
 else if(p.dead){if(ghost){load(level);}else fail();}
 }else if(wait>0){wait-=D;if(wait<=0){if(state==='cleared')advance();else if(state==='failed')retry();}}
 flash=Math.max(0,flash-D*1.7);tipTime=Math.max(0,tipTime-D);for(const a of fx){a.x+=a.vx*D;a.y+=a.vy*D;a.vy+=420*D;a.life-=D;}fx=fx.filter(a=>a.life>0);for(const a of trail)a.life-=D;trail=trail.filter(a=>a.life>0);for(const a of waves)a.life-=D;waves=waves.filter(a=>a.life>0);
 const focus=Math.max(0,p.x-view*.30+Math.min(150,Math.max(0,p.vx*.12)));cam+=(focus-cam)*Math.min(1,D*8);
}
function round(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
function circle(x,y,r,color){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();}
function line(x1,y1,x2,y2,color,w=2){ctx.strokeStyle=color;ctx.lineWidth=w;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
/* Canvas-only artwork. The backdrop tiles are built once per course, and the
   physics/world-space hitboxes remain identical to those of the base game. */
const reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches===true;
const palettes=[
 ['#09142e','#294670','#a8b9c4','#10263b','#8ae9ee','#28405b','#1b344c','#14263b'],
 ['#170f31','#574371','#e6ad96','#251f42','#ffcaa3','#554467','#313654','#292a47'],
 ['#101d31','#355677','#dfbb81','#233346','#ffe1a0','#5d6274','#3e4b62','#2a3c57'],
 ['#07152c','#19345d','#7bb8dd','#0d253e','#d3eaff','#304d72','#203b5e','#182d48'],
 ['#081f2a','#245a59','#a5d8ba','#102f31','#daffb8','#345b5d','#21494d','#173b40'],
 ['#181a32','#425777','#d5cce4','#222d44','#c7d8ff','#4a5773','#34465e','#263b52']
];
let art=null,waves=[];
const bgCanvas=document.createElement('canvas');bgCanvas.setAttribute('aria-hidden','true');Object.assign(bgCanvas.style,{position:'absolute',left:'0',top:'0',right:'auto',bottom:'auto',width:'100%',height:'100%',pointerEvents:'none',touchAction:'auto',zIndex:'-1'});bgCanvas.dataset.ropeBackdrop='1';C.after(bgCanvas);
function rectPath(c,x,y,w,h,r=0){c.beginPath();if(r>0&&c.roundRect)c.roundRect(x,y,w,h,Math.min(r,w/2,h/2));else c.rect(x,y,w,h);}
function gradientLine(x,y,x2,y2,stops){const g=ctx.createLinearGradient(x,y,x2,y2);for(const [o,c]of stops)g.addColorStop(o,c);return g;}
function shape(c,points,fill,stroke=null,lw=1){c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke();}}
function tile(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')];}
function rngArt(seed){let v=(seed>>>0)||1;return()=>{v=(Math.imul(v,1664525)+1013904223)>>>0;return v/4294967296;};}
function glowSprite(){const [c,g]=tile(192,192),v=g.createRadialGradient(96,96,0,96,96,96);v.addColorStop(0,'#fff9dd');v.addColorStop(.19,'#fff9ddb0');v.addColorStop(.45,'#fff4a734');v.addColorStop(1,'#fff4a700');g.fillStyle=v;g.fillRect(0,0,192,192);return c;}
function makeMountainLayer(seed,pal){const W=1008,[c,g]=tile(W,720),rand=rngArt(seed);const peaks=[[0,472]];for(let x=0;x<W-96;x+=110){peaks.push([x+55,330+rand()*120],[x+105,430+rand()*65]);}peaks.push([W,472],[W,720],[0,720]);const grad=g.createLinearGradient(0,330,0,720);grad.addColorStop(0,pal[5]);grad.addColorStop(.85,pal[3]);shape(g,peaks,grad);g.globalAlpha=.23;for(let i=1;i<peaks.length-3;i+=2){const [x,y]=peaks[i],a=peaks[i-1],b=peaks[i+1];if(!a||!b)continue;shape(g,[[x,y],[b[0],b[1]],[x+26,520]],pal[4]);}g.globalAlpha=1;return c;}
function makeCityLayer(seed,pal,depth){const W=1008,[c,g]=tile(W,720),rand=rngArt(seed),far=depth===0,near=depth===2;
 const bottom=far?675:720,base=far?pal[5]:near?pal[7]:pal[6];
 for(let x=-6;x<W+10;){const bw=Math.floor((far?29:near?65:43)+rand()*(far?46:near?70:62)),top=Math.round((far?410:near?515:455)-rand()*(far?105:near?110:145)),ledge=4+Math.floor(rand()*7);
  const fade=g.createLinearGradient(x,top,x+bw,top+40);fade.addColorStop(0,base);fade.addColorStop(.82,base);fade.addColorStop(1,pal[3]);
  g.fillStyle=fade;g.fillRect(x,top,bw,bottom-top);g.fillStyle=pal[3];g.fillRect(x+bw-ledge,top+7,ledge,bottom-top-7);
  g.fillStyle=near?'#d9eeff28':'#e2f8ff10';g.fillRect(x,top,bw,2);g.fillRect(x+2,top+5,1,bottom-top);
  if(rand()>.65){const roof=bw*.42;g.fillStyle=base;g.fillRect(x+bw*.22,top-12,roof,12);g.strokeStyle=pal[5];g.lineWidth=1.2;g.beginPath();g.moveTo(x+bw*.42,top-12);g.lineTo(x+bw*.42,top-26-rand()*18);g.stroke();if(rand()>.65){g.fillStyle=pal[4];g.globalAlpha=.65;g.fillRect(x+bw*.42-1.5,top-27,3,3);g.globalAlpha=1;}}
  const ww=far?2.5:near?5:4,gx=far?9:near?12:10,gy=far?13:near?17:14;
  for(let wy=top+17;wy<bottom-5;wy+=gy){for(let wx=x+7;wx<x+bw-ledge-5;wx+=gx){const lit=rand();if(lit>.52){g.globalAlpha=near?(lit*.26):(lit*.17);g.fillStyle=lit>.84?'#ffdf9c':pal[4];g.fillRect(wx,wy,ww,far?6:near?8:7);}}}
  g.globalAlpha=1;
  if(near&&rand()>.5){g.strokeStyle='#0c192d80';g.lineWidth=2;g.beginPath();g.moveTo(x+3,top+4);g.lineTo(x+bw-8,Math.min(bottom,top+68));g.moveTo(x+bw-8,top+4);g.lineTo(x+3,Math.min(bottom,top+68));g.stroke();}
  x+=bw+2+Math.floor(rand()*(far?9:near?18:12));
 }
 const fog=g.createLinearGradient(0,450,0,720);fog.addColorStop(0,'#00000000');fog.addColorStop(1,pal[3]);g.fillStyle=fog;g.globalAlpha=far?.45:.58;g.fillRect(0,450,W,270);g.globalAlpha=1;return c;
}
function makeCloudLayer(seed,pal){const [c,g]=tile(1008,720),rand=rngArt(seed);for(let i=0;i<25;i++){const x=rand()*1008,y=30+rand()*275,w=35+rand()*170,h=3+rand()*15;g.save();g.translate(x,y);g.scale(w,h);const fade=g.createRadialGradient(0,0,0,0,0,1);fade.addColorStop(0,'#ebf6ff16');fade.addColorStop(1,'#ebf6ff00');g.fillStyle=fade;g.fillRect(-1,-1,2,2);g.restore();}
 for(let i=0;i<44;i++){const x=Math.round(rand()*1008),y=Math.round(18+rand()*280);g.globalAlpha=.18+rand()*.35;g.fillStyle=pal[4];g.fillRect(x,y,rand()>.9?2:1,rand()>.9?2:1);}g.globalAlpha=1;return c;}
const worldArt={
 sky:['#478ed8','#a8daeb','#d9f5ff','#263d6a','#ffebbc','#739ebb','#507da4','#295177'],
 canyon:['#492540','#b65e43','#efb16f','#3c2527','#ffdda2','#b57b59','#8c4a31','#5d3426'],
 metro:['#090f26','#263655','#809cac','#102034','#79dfff','#304159','#253954','#17263b'],
 ice:['#13354e','#719ab9','#deefff','#19354e','#d8fbff','#9ebfdc','#6693b7','#396483'],
 forest:['#0b292a','#477459','#9fb678','#142e2a','#c6eda4','#527f61','#365842','#203c2a'],
 factory:['#252e34','#506576','#d0a883','#1d2b35','#ffe78b','#62737d','#435663','#283b43'],
 ocean:['#194675','#6fc3db','#e8e5c3','#15394f','#ffe7ab','#88b9c5','#3b91b0','#205b7e'],
 temple:['#4b3653','#a87a61','#e6c28c','#332b39','#ffe0a0','#98795e','#725740','#514134'],
 space:['#080c25','#192a50','#5b5e86','#10142e','#b4ecff','#353b78','#24284e','#161c39'],
 volcano:['#2d1424','#8c352c','#f8a04c','#321f25','#ffba65','#a85239','#75392d','#451f23'],
 neon:['#081126','#3e236c','#9c659b','#171229','#a5eefe','#53458c','#382b62','#252047'],
 desert:['#654e66','#c7926a','#f8dfaa','#55434a','#fff1c9','#baa08b','#9c765f','#765243']
};
function themedLayer(seed,pal,key,depth){
 if(key==='metro')return makeCityLayer(seed,pal,depth);
 const W=1008,[c,g]=tile(W,720),rand=rngArt(seed),near=depth===2,base=pal[5+depth],bottom=720;
 const poly=(pts,fill=base,stroke=null)=>shape(g,pts,fill,stroke,1.3);
 const ln=(x,y,a,b,col=pal[4],lw=1)=>{g.strokeStyle=col;g.lineWidth=lw;g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke()};
 const block=(x,y,w,h,color=base)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
 if(key==='forest'){
  for(let x=-60;x<W+100;x+=near?116:80){const y=190+rand()*200+depth*48,w=18+rand()*35;poly([[x-w*.8,bottom],[x-w*.35,y],[x+w*.3,y-24],[x+w*.9,bottom]]);for(let b=0;b<4;b++){const h=y+35+b*43,sign=b%2?1:-1;poly([[x,h],[x+sign*(37+rand()*60),h-48],[x+sign*12,h+15]]);}for(let k=0;k<5;k++){const xx=x+(rand()-.5)*170,yy=y+(rand()-.5)*82;g.fillStyle=base;g.beginPath();g.ellipse(xx,yy,45+rand()*55,22+rand()*36,0,0,Math.PI*2);g.fill();}if(near)ln(x+4,y+18,x+14,bottom,'#a5d7ab33',3);}
 }else if(key==='canyon'||key==='ice'||key==='volcano'||key==='desert'){
  for(let x=-50;x<W+140;){const w=85+rand()*150,y=key==='volcano'?300+rand()*170:near?375+rand()*170:290+rand()*170;
   const ice=key==='ice',desert=key==='desert';poly([[x-35,bottom],[x,y+100],[x+w*.17,y+25],[x+w*.42,ice?y-70:y],[x+w*.72,y+(desert?10:34)],[x+w,y+100],[x+w+32,bottom]]);
   poly([[x+w*.42,ice?y-70:y],[x+w*.72,y+34],[x+w+24,bottom],[x+w*.44,bottom]],pal[7]);
   if(ice)poly([[x+w*.17,y+25],[x+w*.42,y-70],[x+w*.72,y+34],[x+w*.48,y+12],[x+w*.35,y+34]],'#e5f7ffad');
   else if(key==='volcano'){poly([[x+w*.42,y],[x+w*.48,y+25],[x+w*.40,y+77],[x+w*.65,y+150],[x+w*.52,y+200],[x+w*.62,bottom],[x+w*.73,bottom],[x+w*.65,y+200],[x+w*.78,y+150],[x+w*.50,y+71],[x+w*.6,y+24]],'#f08b376b');}
   else {for(let k=1;k<6;k++)ln(x,y+k*37,x+w,y+20+k*37,'#fce1ba33',2);}
   x+=w*.75;
  }
 }else if(key==='ocean'||key==='sky'){
  for(let x=-80;x<W+180;x+=near?290:220){const y=(near?530:470)+rand()*65;g.fillStyle=base;g.beginPath();g.ellipse(x+70,y+23,112,24,0,0,Math.PI*2);g.fill();poly([[x-38,y+25],[x+175,y+25],[x+85,y+95],[x+25,y+70]]);
   if(key==='ocean'){block(x-38,y+20,213,7,pal[5]);for(let i=0;i<7;i++)ln(x+i*27,y-14,x+i*27,y+20,'#e3f9f14a');ln(x-6,y-14,x+163,y-14,'#ffffff45',2);}
   else {g.fillStyle='#ffffff4c';g.beginPath();g.ellipse(x+50,y,115,35,0,0,6.284);g.fill();ln(x-25,y-12,x+155,y-12,'#eaffff55',2);}
  }
  if(key==='ocean'){for(let y=590;y<720;y+=28)for(let x=0;x<W;x+=120)ln(x+(y%50),y,x+60+(y%50),y,'#a0e3ee39',2);}
 }else if(key==='space'){
  for(let x=30;x<W;x+=180){const y=300+rand()*300;block(x,y,108,44);block(x+38,y-52,32,149);for(let j=0;j<5;j++){block(x-42+j*31,y-26,26,18,pal[6]);ln(x-42+j*31,y-25,x-42+j*31,y-8,'#a4cdff83');}ln(x-45,y-1,x+155,y-1,pal[4],2);}
 }else if(key==='temple'||key==='factory'||key==='neon'){
  for(let x=-30;x<W+90;x+=near?190:160){const y=350+rand()*150,w=key==='temple'?35:40;
   block(x,y,w,720-y);block(x-12,y,w+24,12);if(key==='temple'){block(x-19,y-18,w+38,10);ln(x+9,y+15,x+9,720,'#f4d9a64a',3);poly([[x-18,y-18],[x+17,y-55],[x+w+20,y-18]],base);}
   else {block(x,y+42,120,22,base);ln(x,y+64,x+120,y+64,key==='neon'?'#d9a0ff99':'#baccd966',3);for(let j=0;j<4;j++)ln(x,y+70+j*35,x+40,y+83+j*35,'#c8edff30',2);if(key==='factory'){block(x+55,y+10,16,130);block(x+50,y+4,26,14);}}
  }
 }
 return c;
}
function makeCourseArt(){const key=stage.theme||'metro',pal=worldArt[key]||palettes[stage.hue%palettes.length],seed=(stage.hue+1)*2654435761+stage.variant*19;
 return {key,pal,glow:glowSprite(),cloud:makeCloudLayer(seed+5,pal),mount:makeMountainLayer(seed+9,pal),city:[themedLayer(seed+21,pal,key,0),themedLayer(seed+31,pal,key,1),themedLayer(seed+41,pal,key,2)]};
}
function tiles(c,offset,w){const tw=c.width,x=-((offset%tw)+tw)%tw;for(let k=x;k<w;k+=tw)ctx.drawImage(c,k,0);}
function wave(x,y,col,r=90,life=.52,kind='normal'){if(reducedMotion&&kind==='release')return;waves.push({x,y,col,r,max:life,life,kind});if(waves.length>16)waves.shift();}
function releaseArt(){const v=Math.hypot(p.vx,p.vy),a=stage?.anchors[p.hook];if(!a)return;wave(p.x,p.y,'#b7fff1',v>700?116:68,.34,'release');burst(p.x,p.y,'#b4fff2',v>700?18:8,v>700?190:115);if(v>600)say('高速リリース！',.6);}
function drawScenery(w,h){
 if(!art)art=makeCourseArt();
 // One composed, slightly soft background texture replaces six expensive
 // full-DPR layer draws; the simulation and sharp foreground run every frame.
 const pad=100,res=.66,stamp=performance.now(),bw=Math.ceil((w+pad*2)*res),bh=Math.ceil(h*res);
 if(!art.scene||art.scene.width!==bw||art.scene.height!==bh){art.scene=bgCanvas;art.scene.width=bw;art.scene.height=bh;art.sceneCam=NaN;art.sceneTime=0;}
 if(!Number.isFinite(art.sceneCam)||(!reducedMotion&&Math.abs(cam-art.sceneCam)>8&&stamp-art.sceneTime>38)){
  const g=art.scene.getContext('2d'),pal=art.pal;art.sceneCam=cam;art.sceneTime=stamp;g.setTransform(res,0,0,res,pad*res,0);
  const sky=g.createLinearGradient(0,0,0,h);for(const [o,c]of [[0,pal[0]],[.48,pal[1]],[.72,pal[2]],[1,pal[3]]])sky.addColorStop(o,c);g.fillStyle=sky;g.fillRect(-pad,0,w+pad*2,h);
  const sx=w*.78-Math.sin(cam*.0007)*Math.min(56,w*.08),sy=206,orb=Math.min(330,w*.55);
  g.globalAlpha=.72;g.drawImage(art.glow,sx-orb/2,sy-orb/2,orb,orb);g.globalAlpha=.7;g.beginPath();g.arc(sx,sy,Math.min(44,w*.072),0,Math.PI*2);g.fillStyle='#fff4d5';g.fill();g.globalAlpha=1;
  const layer=(tile,offset)=>{const tw=tile.width,x=-pad-(((offset-pad)%tw)+tw)%tw;for(let k=x;k<w+pad;k+=tw)g.drawImage(tile,k,0);};
  layer(art.cloud,cam*.04);if(!['space','neon','ocean','sky','forest'].includes(art.key))layer(art.mount,cam*.13);layer(art.city[0],cam*.23);layer(art.city[1],cam*.40);layer(art.city[2],cam*.59);
  const haze=g.createLinearGradient(0,410,0,720);haze.addColorStop(0,'#b7e8ff00');haze.addColorStop(.32,'#aacfff0d');haze.addColorStop(1,'#0713259c');g.fillStyle=haze;g.fillRect(-pad,410,w+pad*2,310);
 }
 const drift=reducedMotion?0:E.clamp((cam-art.sceneCam)*.36,-pad*.8,pad*.8);const cssW=(w+pad*2)*scale+'px',cssH=h*scale+'px',cssX=-pad*scale+'px';if(bgCanvas.style.width!==cssW){bgCanvas.style.width=cssW;bgCanvas.style.height=cssH;bgCanvas.style.left=cssX;}bgCanvas.style.transform='translateX('+(-drift*scale)+'px)';
}
function backdrop(w,h,velocity){
 drawScenery(w,h);
 // Subtle thin overhead carrier beams reveal the depth of the route.
 if(['metro','factory','neon','space'].includes(art.key)){ctx.strokeStyle='#e4f1ff17';ctx.lineWidth=1;ctx.beginPath();for(let x=-(cam*.73%180);x<w;x+=180){ctx.moveTo(x,0);ctx.lineTo(x+52,32);ctx.lineTo(x+112,32);ctx.lineTo(x+162,0);}ctx.stroke();}
 if(!reducedMotion&&state==='playing'&&velocity>470){const boost=Math.min(1,(velocity-470)/670),dir=p.vx>=0?1:-1;ctx.lineCap='round';for(let j=0;j<2;j++){ctx.beginPath();ctx.strokeStyle=j?'rgba(225,254,255,'+(.065+boost*.18)+')':'rgba(170,224,255,'+(.04+boost*.12)+')';ctx.lineWidth=j?2.2:1.2;for(let i=0;i<11;i++){const x=((i*163+j*43-p.t*(350+velocity*.48))%w+w)%w,y=110+(i*91+j*29)%530;ctx.moveTo(x,y);ctx.lineTo(x-dir*(31+velocity*(j?.12:.073)),y+dir*(p.vy*.012));}ctx.stroke();}}
}
function anchorArt(a,selected,active,i){
 // Physical hook center is untouched; bright concentric target visibly follows E.target.
 line(a.x,0,a.x,a.y-17,'#0a1124b0',8);line(a.x-1,0,a.x-1,a.y-17,'#a8c7e44b',2);
 round(a.x-18,2,36,11,3);ctx.fillStyle='#1c314a';ctx.fill();line(a.x-14,13,a.x+14,13,'#96b6d05e',1.5);
 circle(a.x,a.y,18,'#0a1426');circle(a.x,a.y,16,'#8197b7');circle(a.x,a.y,13,'#31425b');circle(a.x,a.y,9,active?'#ffe7a0':selected?'#7bffe0':'#b4d6ea');
 circle(a.x,a.y,5,'#0f263d');circle(a.x-2,a.y-2,2.2,active?'#fff4bf':'#efffff');
 for(const side of [-1,1]){circle(a.x+side*13,a.y,2.2,'#d3edf9');line(a.x+side*7,a.y-10,a.x+side*4,a.y-12,'#ddf5ff7d',1.5);}
 if(selected||active){const c=active?'#ffe4a4':'#82ffe0',pulse=reducedMotion?0:Math.sin(p.t*8)*2.5;ctx.strokeStyle=c;ctx.lineWidth=2.5;ctx.beginPath();for(let k=0;k<4;k++){const angle=Math.PI*.5*k-p.t*.16;ctx.arc(a.x,a.y,23+pulse,angle+.14,angle+1.1);ctx.moveTo(a.x+(25+pulse)*Math.cos(angle+1.55),a.y+(25+pulse)*Math.sin(angle+1.55));}ctx.stroke();
 ctx.globalAlpha=.21;circle(a.x,a.y,27,c);ctx.globalAlpha=1;circle(a.x,a.y,9,c);circle(a.x,a.y,4,'#16334b');
 if(selected&&!active){ctx.font='800 12px system-ui';ctx.textAlign='center';ctx.fillStyle='#091a2cba';round(a.x-36,a.y+31,72,19,9);ctx.fill();ctx.fillStyle=c;ctx.fillText('接続できる',a.x,a.y+44);ctx.textAlign='left';}}
}
function padArt(b){
 const {x,y,w,h}=b;ctx.save();ctx.translate(x,y);ctx.rotate(b.angle||0);round(0,0,w,h,0);ctx.fillStyle=gradientLine(0,0,0,h,[[0,'#ffe9a8'],[.25,'#e4ac37'],[.53,'#b67821'],[1,'#483721']]);ctx.fill();ctx.strokeStyle='#f9d56e';ctx.lineWidth=1.8;ctx.stroke();
 line(8,3,w-8,3,'#fff3c4',2);line(6,h-3,w-6,h-3,'#fff0a43b',1.5);
 ctx.save();ctx.beginPath();ctx.rect(5,7,w-10,h-12);ctx.clip();ctx.fillStyle='#3f3225';for(let xx=-12;xx<w;xx+=32){shape(ctx,[[xx,7],[xx+10,7],[xx+3,h-5],[xx-7,h-5]],'#654821');}ctx.restore();
 for(const px of [8,w-8])circle(px,h*.6,2.2,'#f7de8f');ctx.restore();
}
function wallArt(b){const {x,y,w,h}=b;round(x,y,w,h,5);ctx.fillStyle=gradientLine(x,y,x+w,y,[[0,'#7295ba'],[.12,'#405c7c'],[.6,'#293c5d'],[1,'#172b49']]);ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle='#a1b5cf';ctx.stroke();ctx.save();ctx.beginPath();ctx.rect(x+3,y+3,w-6,h-6);ctx.clip();for(let yy=y+10;yy<y+h;yy+=37){line(x+9,yy,x+w-8,yy,'#829cb22c',1.5);line(x+5,yy+20,x+w-5,yy+5,'#0c1c3a4f',3);}ctx.restore();
 line(x+3,y+4,x+3,y+h-4,'#ffd198a8',2);line(x+w-3,y+3,x+w-3,y+h-4,'#d3eaff55',2);for(let yy=y+9;yy<y+h-3;yy+=36)circle(x+w/2,yy,2.3,'#c9d2de');}
function gateArt(goal){
 const cy=state==='cleared'?'#ffe88c':'#8bffd9',gr=gradientLine(goal-44,0,goal+100,0,[[0,'#8fffc800'],[.36,'#90ffd228'],[.7,'#90ffd248'],[1,'#8fffc800']]);ctx.fillStyle=gr;ctx.fillRect(goal-44,0,144,650);
 for(const xx of [goal,goal+43]){round(xx-5,15,9,638,4);ctx.fillStyle=gradientLine(xx-5,0,xx+4,0,[[0,'#506982'],[.48,'#deeceb'],[1,'#29405c']]);ctx.fill();line(xx,15,xx,650,cy,1.8);}
 for(let y=20;y<649;y+=24)for(let k=0;k<2;k++){ctx.fillStyle=(Math.floor(y/24)+k)%2?'#182c45e0':'#e9fff4ef';ctx.fillRect(goal+4+k*17,y,17,24);}
 round(goal-27,20,103,28,7);ctx.fillStyle='#142a3eea';ctx.fill();ctx.strokeStyle=cy;ctx.lineWidth=1.5;ctx.stroke();ctx.font='1000 16px system-ui';ctx.textAlign='center';ctx.fillStyle=cy;ctx.fillText('FINISH',goal+25,39);ctx.textAlign='left';
 if(state==='cleared'){ctx.globalAlpha=.22+flash*.27;ctx.drawImage(art.glow,goal-93,194,250,250);ctx.globalAlpha=1;}
}
function limb(a,b,c,col,width=8){const pts=[a,b,c];for(let k=0;k<2;k++){line(...pts[k],...pts[k+1],'#0b1530',width+3);line(...pts[k],...pts[k+1],col,width);}circle(c[0],c[1],width*.58,'#cfe8ee');line(c[0]-2,c[1],c[0]+2,c[1],'#f7ffff',2);}
function person(q,col,alpha=1){
 const v=Math.hypot(q.vx,q.vy),hook=q.hook>=0?stage.anchors[q.hook]:null,flip=q.vx< -35?-1:1;
 const angle=hook?E.clamp(Math.atan2(q.x-hook.x,q.y-hook.y)*-.55,-.9,.9):E.clamp(q.vx*.00050+q.vy*.00022,-.76,.76);
 let grip=[-5,-29],reach=null;
 if(hook){const dh=Math.hypot(hook.x-q.x,hook.y-q.y)||1,dx=(hook.x-q.x)/dh,dy=(hook.y-q.y)/dh;reach=[q.x+dx*19,q.y+dy*19];const g=gradientLine(hook.x,hook.y,reach[0],reach[1],[[0,'#e8fbf7'],[.45,'#cceaea'],[1,'#fff5bd']]);ctx.save();ctx.globalAlpha=alpha;line(hook.x,hook.y,...reach,'#08172a',7);line(hook.x,hook.y,...reach,'#66d9e584',5);line(hook.x,hook.y,...reach,g,2.5);if(!reducedMotion){const f=(q.t*2.75)%1;circle(hook.x+(reach[0]-hook.x)*f,hook.y+(reach[1]-hook.y)*f,3.8,'#ffffe4');}ctx.restore();grip=[(reach[0]-q.x)*Math.cos(angle)+(reach[1]-q.y)*Math.sin(angle),-(reach[0]-q.x)*Math.sin(angle)+(reach[1]-q.y)*Math.cos(angle)];}
 ctx.save();ctx.globalAlpha=alpha;ctx.translate(q.x,q.y);ctx.rotate(angle);
 // The fabric ribbon, limbs, armor panels and mirrored visor make a compact
 // parkour flyer silhouette without increasing its collision radius.
 const swing=hook?.6:Math.sin(q.t*14)*.65,dir=flip,back=-dir;
 shape(ctx,[[back*7,-6],[back*(18+Math.min(11,v*.012)),-5+swing*3],[back*(29+Math.min(13,v*.014)),1+swing*6],[back*13,7]],col,'#142645',1);
 limb([-4,7],[-13+dir*3,16+swing*2],[-16+dir*5,22+swing*4],'#344865',6);
 limb([4,7],[10+dir*4,15-swing*3],[15+dir*3,20-swing*5],col,6);
 limb([back*3,-6],[back*12,-9+swing*4],[back*19,-4+swing*7],'#526580',5.5);
 const suit=gradientLine(-9,-11,12,15,[[0,'#f3f9fd'],[.18,col],[.63,col],[1,'#153753']]);shape(ctx,[[-9,-14],[8,-14],[12,-3],[7,12],[-6,12],[-12,1]],suit,'#0b1831',2.2);
 shape(ctx,[[-6,-10],[6,-10],[8,2],[0,8],[-7,2]],'#d0ecf044','#eaffe878',1);line(-6,7,6,7,'#142c48',2);circle(0,-2,2.4,'#eafff9');
 const helmet=gradientLine(-10,-27,9,-10,[[0,'#fff9f7'],[.27,col],[.78,col],[1,'#1b3151']]);circle(0,-15,12.4,'#07172d');circle(0,-15,10.7,helmet);
 ctx.save();ctx.scale(dir,1);shape(ctx,[[-5,-19],[9,-20],[10,-13],[5,-9],[-2,-10],[-8,-15]],gradientLine(0,-20,0,-9,[[0,'#dffbff'],[.42,'#77d4f0'],[.45,'#174d75'],[1,'#152638']]),'#0d2947',1.2);line(-3,-17,5,-17,'#fffffff0',1.8);ctx.restore();circle(-dir*8,-13,2.6,'#dbeaff');circle(-dir*8,-13,1.2,'#2c4e6c');
 if(hook)limb([dir*6,-7],[grip[0]*.62,grip[1]*.60],grip,col,6.5);else limb([dir*5,-7],[dir*16,-11+swing*4],[dir*22,-17+swing*5],col,6.5);
 ctx.restore();
}
function draw(){
 if(!p||!stage)return;const dpr=C.width/screenW;ctx.setTransform(dpr*scale,0,0,dpr*scale,0,0);const w=view,h=720,velocity=Math.hypot(p.vx,p.vy);ctx.clearRect(0,0,w,h);backdrop(w,h,velocity);
 ctx.save();ctx.translate(-cam,0);const visible=x=>x>cam-500&&x<cam+w+500,candidate=E.target(p,stage);
 for(let i=0;i<stage.anchors.length;i++){const a=stage.anchors[i];if(visible(a.x))anchorArt(a,i===candidate&&p.hook<0,i===p.hook,i);}
 for(const b of stage.walls)if(visible(b.x))wallArt(b);
 for(const b of stage.pads)if(visible(b.x))padArt(b);
 const goal=stage.goal;if(visible(goal))gateArt(goal);
 const trailColor=ghost?'#82ffe0':colors[save.skin];
 if(!reducedMotion&&trail.length>1){for(let i=1;i<trail.length;i++){const a=trail[i-1],b=trail[i];if(!visible(b.x)||Math.hypot(b.x-a.x,b.y-a.y)>100)continue;ctx.globalAlpha=Math.min(.32,a.life*.9);line(a.x,a.y,b.x,b.y,trailColor,Math.max(2,b.life*27));ctx.globalAlpha=Math.min(.75,a.life*2);line(a.x,a.y,b.x,b.y,'#effbff',Math.max(1,b.life*6));}ctx.globalAlpha=1;}
 for(const a of waves){if(!visible(a.x))continue;const t=1-a.life/a.max;ctx.globalAlpha=(1-t)*.65;ctx.lineWidth=Math.max(1,4*(1-t));ctx.strokeStyle=a.col;ctx.beginPath();ctx.arc(a.x,a.y,8+a.r*t,0,Math.PI*2);ctx.stroke();if(a.kind==='release'){ctx.globalAlpha*=.55;ctx.beginPath();ctx.arc(a.x,a.y,5+a.r*t*.72,0,Math.PI*2);ctx.stroke();}}ctx.globalAlpha=1;
 if(ai){const aiColor=aiColors[save.skin];person(ai,aiColor,.96);ctx.save();ctx.font='900 13px system-ui';ctx.textAlign='center';round(ai.x-16,ai.y-47,32,17,5);ctx.fillStyle='#0b1426';ctx.fill();ctx.strokeStyle=aiColor;ctx.lineWidth=1.5;ctx.stroke();ctx.fillStyle='#fff';ctx.fillText('AI',ai.x,ai.y-34);ctx.restore();}person(p,colors[save.skin]);
 for(const a of fx){if(!visible(a.x))continue;ctx.globalAlpha=Math.min(1,a.life*2);if(state==='cleared'){ctx.save();ctx.translate(a.x,a.y);ctx.rotate(a.life*12+a.vx*.015);ctx.fillStyle=a.col;ctx.fillRect(-a.r*.7,-a.r,a.r*1.4,a.r*2);ctx.restore();}else if(a.r>3.6){line(a.x,a.y,a.x-a.vx*.025,a.y-a.vy*.025,a.col,Math.max(1,a.r*.6));}else circle(a.x,a.y,a.r,a.col);}ctx.globalAlpha=1;ctx.restore();
 if(flash>0){ctx.fillStyle='rgba(255,222,105,'+(flash*(reducedMotion?.045:.10))+')';ctx.fillRect(0,0,w,h);}
 if(!reducedMotion&&state==='playing'&&p.y>627){const fog=gradientLine(0,616,0,h,[[0,'#e8406100'],[1,'rgba(230,53,88,'+(E.clamp((p.y-627)/120,0,1)*.21)+')']]);ctx.fillStyle=fog;ctx.fillRect(0,616,w,104);}
 if(tipTime>0&&state==='playing'){ctx.font='1000 24px system-ui';ctx.textAlign='center';const tw=ctx.measureText(tip).width+28;round(w/2-tw/2,85,tw,38,14);ctx.fillStyle='#08162cba';ctx.fill();ctx.strokeStyle='#a8f2d5a8';ctx.lineWidth=1;ctx.stroke();ctx.fillStyle='#fff2ad';ctx.fillText(tip,w/2,112);ctx.textAlign='left';}
 if(ghost){ctx.font='800 16px system-ui';ctx.fillStyle='#9bffe0';ctx.textAlign='center';ctx.fillText('AI 試走デモ',w/2,151);ctx.textAlign='left';}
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
