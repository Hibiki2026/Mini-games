'use strict';
const $=id=>document.getElementById(id), canvas=$('court'),ctx=canvas.getContext('2d');
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),rand=(a,b)=>a+Math.random()*(b-a);
const labels=['ドロップ','クリア','ドロップ','スマッシュ'],key='badminton.lesson.v1';
let mode='intro',phase='',step=0,points=[0,0],games=[0,0],difficulty=1,ball,flight,elapsed=0,clock=0,wait=0,after,gesture,deep=.5,aim,actual,trail=[],audio,marks=[],introTime=0;
const p={x:0,z:3.6},cpu={x:0,z:-3.5};let swing=0,enemySwing=0,ready=false,anticipation=0,underhand=false;
function tone(smash){if(!audio)return;let o=audio.createOscillator(),g=audio.createGain();o.type=smash?'sawtooth':'triangle';o.frequency.setValueAtTime(smash?610:400,audio.currentTime);o.frequency.exponentialRampToValueAtTime(80,audio.currentTime+.085);g.gain.setValueAtTime(.11,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.09);o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+.1)}
function notice(main='',sub=''){$('result').textContent=main;if(sub){let s=document.createElement('small');s.textContent=sub;$('result').append(s)}}
function status(){$('score').textContent=mode==='lesson'?'操作練習　'+(step+1)+' / 4':mode==='practice'?'球出し　'+$('drill').value:mode==='intro'||mode==='menu'?'BADMINTON　／　SINGLES':'あなた　'+points[0]+' – '+points[1]+'　相手'+(mode==='match'?'　｜　ゲーム '+games.join('–'):'')}
function menu(){mode='menu';phase='';gesture=null;ball=null;notice();$('hint').hidden=true;$('panel').hidden=false;$('back').hidden=true;status()}
function finishLesson(){try{localStorage.setItem(key,'1')}catch{}menu()}
function start(m){mode=m;step=0;points=[0,0];games=[0,0];deep=.5;marks=[];cpu.x=p.x=0;cpu.z=-3.5;p.z=3.6;difficulty=$('level').selectedIndex;$('panel').hidden=true;$('back').hidden=false;$('back').textContent=m==='lesson'?'スキップ':'メニュー';$('hint').hidden=false;feed()}
$('back').onclick=()=>mode==='lesson'?finishLesson():mode==='intro'?boot():menu();
for(const [id,m] of [['again','lesson'],['practice','practice'],['quick','quick'],['match','match']])$(id).onclick=()=>start(m);
function boot(){let seen=false;try{seen=localStorage.getItem(key)}catch{}seen?menu():start('lesson')}
function later(seconds,fn){phase='wait';wait=seconds;after=fn}
function desired(){return mode==='lesson'?labels[step]:$('drill').value}
// Keep the smash practice cue open long enough to finish the swipe it teaches.
function smashPractice(){return mode==='practice'&&desired()==='スマッシュ'}
function smashPracticeCue(){return smashPractice()&&ready&&ball.y>=2.15}
function launch(from,x,z,T,side,type){ball={...from};flight={from:{...from},x,z,T,side,type};elapsed=0;trail=[];phase='fly';ready=false;anticipation=0}
function position(t){let f=flight,k=(1-Math.exp(-1.45*t))/(1-Math.exp(-1.45*f.T));return {x:f.from.x+(f.x-f.from.x)*k,z:f.from.z+(f.z-f.from.z)*k,y:f.from.y*(1-t/f.T)+5*t*(f.T-t)}}
function feed(){notice();aim=actual=null;status();let guided=mode==='lesson'||mode==='practice';let high=guided&&desired()==='スマッシュ';$('hint').textContent=mode==='lesson'?['短く払う','奥に返す','空いた手前へ','高い球を振り下ろす'][step]:mode==='practice'?'水色の輪が狙い ／ 黄点が着地点':'光の輪でスワイプ';launch({x:guided?0:cpu.x,z:guided?-4:cpu.z,y:1.6},guided?0:rand(-1.6,1.6),guided?3.6:rand(2.8,5),high?2.05:1.65,1,'feed')}
function move(person,x,z,speed,dt){let dx=x-person.x,dz=z-person.z,r=Math.hypot(dx,dz),f=Math.min(1,speed*dt/(r||1));person.x+=dx*f;person.z+=dz*f}
function miss(msg){notice(msg);gesture=null;ready=false;later(.8,feed)}
function award(winner,reason){let guided=mode==='lesson';if(!guided)points[winner]++;status();notice(winner?'相手の得点':'あなたの得点',reason);if(guided){later(1.35,()=>++step===4?finishLesson():feed());return}let a=points[winner],b=points[1-winner],won=mode==='quick'?a>=7:a>=21&&(a-b>=2||a>=30);
if(won){games[winner]++;let end=mode==='quick'||games[winner]>=$('sets').selectedIndex+1;later(1.3,()=>{notice(winner?'相手の勝利':'あなたの勝利',points.join(' – '));later(1.8,()=>{if(end)menu();else{points=[0,0];feed()}})})}else later(1.3,feed)}
function landing(net){const f=flight,out=Math.abs(ball.x)>2.59+.025||Math.abs(ball.z)>6.7+.025;const fault=net||out;actual={x:ball.x,z:ball.z};let reason=net?'ネット':out?'アウト':f.side===0?'相手が拾えず':'あなたが拾えず';if(mode==='lesson'){if(f.side||fault)return miss(f.side?'遅かった':reason);if(step===1){step++;later(.35,feed)}else award(0,reason)}else if(mode==='practice'){if(!f.side){marks.push({aim,actual});marks=marks.slice(-4)}notice(fault||f.side?reason:f.type);later(.9,feed)}else award(fault?1-f.side:f.side,reason)}
function shot(type,x,z,side){let T=type==='スマッシュ'?.48:type==='クリア'?1.85:1.20;let from={...ball};if(type==='ドロップ'&&from.y<1.2)T+=.32;launch(from,x,z,T,side,type);tone(type==='スマッシュ');if(side)enemySwing=.28;else swing=.28}
const unit=()=>Math.min(innerWidth,innerHeight,820);
function strike(dx,dy,ms){if(phase!=='fly'||flight.side!==1)return;let guided=mode==='lesson'||mode==='practice';if(!ready){if(guided)miss(ball.z<1||ball.y>3?'早かった':'届かない');else $('hint').textContent='届かない';return}
let u=unit(),down=dy>u*.045,high=ball.y>=1.85,smash=down&&high&&dy/ms>.10;let type=smash?'スマッシュ':-dy>u*.155?'クリア':'ドロップ';if(guided&&(desired()!==type||Math.hypot(dx,dy)<u*.028||(!down&&dy>=0))){miss(down&&!high?'球が低い':desired()==='スマッシュ'?'鋭く振り下ろす':desired()==='クリア'?'短すぎた':'短く払う');return}
let x=clamp(dx/u*8,-3.5,3.5),z=smash?-3.8:type==='クリア'?-4.4-Math.max(0,-dy/u)*5:-.72-Math.max(0,-dy/u)*4;
if(mode==='lesson'){x=clamp(x,-1.8,1.8);z=clamp(z,-6.2,-1.15)}underhand=ball.y<1.35;aim={x,z};shot(type,x,z,0);$('hint').textContent=type}
canvas.onpointerdown=e=>{if(gesture)return;try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume()}catch{}gesture={x:e.clientX,y:e.clientY,t:performance.now(),id:e.pointerId};canvas.setPointerCapture(e.pointerId)};
canvas.onpointerup=e=>{if(gesture?.id!==e.pointerId)return;let g=gesture;gesture=null;strike(e.clientX-g.x,e.clientY-g.y,Math.max(1,performance.now()-g.t))};canvas.onpointercancel=()=>gesture=null;
function update(dt){clock+=dt;swing=Math.max(0,swing-dt);enemySwing=Math.max(0,enemySwing-dt);if(mode==='intro'){introTime+=dt;let t=introTime;if(t<1.25){ball={x:0,z:4-10*t/1.25,y:1+3*Math.sin(Math.PI*t/1.25)};move(cpu,0,-6,3,dt)}else if(t<1.95){let k=(t-1.25)/.7;ball={x:0,z:-6+10*k,y:1+2*Math.sin(Math.PI*k)};enemySwing=.20*(1-k)}else{let k=Math.min(1,(t-1.95)/.85);ball={x:1.5*k,z:4-5*k,y:1.6*(1-k)+1.4*Math.sin(Math.PI*k)}}if(t>2.95)boot();return}
if(phase==='wait'){wait-=dt;if(wait<=0)after();return}if(phase!=='fly')return;
let old=ball;let slow=(mode==='lesson'&&ready) ? .035 : smashPracticeCue() ? .12 : 1;elapsed+=dt*slow;ball=position(Math.min(elapsed,flight.T));trail.push({...ball});if(trail.length>7)trail.shift();
let incoming=flight.side===1;
if(incoming){move(p,clamp(flight.x,-2.8,2.8),clamp(flight.z-.25,.35,6.5),4.4,dt);if(mode!=='lesson'||step!==2)move(cpu,Math.sin(clock)*.4,-2.5-deep*2.8,1.2,dt)}
else{anticipation+=dt;if(anticipation>[.32,.23,.15][difficulty]){let look=[.13,.22,.32][difficulty],vx=(ball.x-old.x)/(dt||1),vz=(ball.z-old.z)/(dt||1);move(cpu,clamp(ball.x+vx*look,-2.8,2.8),clamp(ball.z+vz*look,-6.55,-.4),[2.7,3.6,4.6][difficulty],dt)}
if(!['lesson','practice'].includes(mode)&&ball.z<-.25&&ball.y>.35&&ball.y<2.65&&Math.hypot(cpu.x-ball.x,cpu.z-ball.z)<.95){deep=.72*deep+.28*(Math.abs(ball.z)/6.7);let type=ball.y>2&&Math.random()<.32?'スマッシュ':Math.random()<.53?'クリア':'ドロップ';shot(type,rand(-2.75,2.75),type==='クリア'?rand(4.8,6.9):type==='ドロップ'?rand(.8,2.1):rand(2,5),1);return}}
ready=incoming&&ball.y>.28&&ball.y<2.85&&Math.hypot(p.x-ball.x,p.z-ball.z)<1.3&&ball.z>.1;
if(old.z*ball.z<=0&&old.z!==ball.z&&old.y+(ball.y-old.y)*(-old.z/(ball.z-old.z))<1.52){ball.z=0;landing(true)}else if(elapsed>=flight.T)landing(false)}
let W,H,S;
function proj(x,y,z){let d=18-z;return [W/2+x*S/d,H*.21+(z+7)*H*.039*13/d-y*S/d*.91]}
function line(a,b,color,width){ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.stroke()}
function poly(ps,color){ctx.beginPath();ps.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=color;ctx.fill()}
function oval(x,y,rx,ry,c,stroke=false){ctx.beginPath();ctx.ellipse(x,y,Math.max(.2,rx),Math.max(.2,ry),0,0,Math.PI*2);if(stroke){ctx.strokeStyle=c;ctx.lineWidth=2;ctx.stroke()}else{ctx.fillStyle=c;ctx.fill()}}
function ground(x,z,X,Z,c,w=1){line(proj(x,0,z),proj(X,0,Z),c,w)}
function player(a,color,backhand){let {x,z}=a,k=S/(18-z),at=(dx,y,dz=0)=>proj(x+dx,y,z+dz),sw=backhand?swing:enemySwing,walk=Math.sin(clock*9)*.07;
oval(...at(0,0),k*.37,k*.10,'#052a344d');for(let dir of [-1,1]){line(at(dir*.12,.8),at(dir*.20,.39,dir*walk), '#21384a',k*.17);line(at(dir*.20,.39,dir*walk),at(dir*.23,.08,dir*walk),'#c98b64',k*.12);line(at(dir*.23,.065),at(dir*.30,.065),'#f3f4df',k*.14)}
poly([at(-.25,1.38),at(.25,1.38),at(.18,.74),at(-.17,.74)],color);line(at(-.24,1.30),at(-.35,.92),'#d69f76',k*.12);let hand=at(.46,backhand&&underhand&&sw>0?.65+(.28-sw)*2:1.12+sw*2);line(at(.21,1.31),hand,'#d69f76',k*.13);let head=at(.68-sw*2,backhand&&underhand&&sw>0?.58+(.28-sw)*4:1.55+sw*2);line(hand,head,'#e6dcbf',k*.045);oval(...head,k*.13,k*.21,'#c2fff761');oval(...head,k*.13,k*.21,'#c7f891',true);oval(...at(0,1.59),k*.16,k*.19,'#e3ae83');oval(...at(0,1.70),k*.17,k*.12,'#242b38')}
function draw(){W=canvas.clientWidth;H=canvas.clientHeight;S=Math.min(W*1.50,H*1.22);let d=Math.min(devicePixelRatio,2);if(canvas.width!==Math.round(W*d)||canvas.height!==Math.round(H*d)){canvas.width=Math.round(W*d);canvas.height=Math.round(H*d)}ctx.setTransform(d,0,0,d,0,0);
let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#102431');g.addColorStop(.24,'#264c57');g.addColorStop(.25,'#bb8860');g.addColorStop(1,'#e0ba83');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
for(let i=0;i<12;i++){let x=W*i/11;line([x,0],[x-W*.06,H*.18],'#385764',3);line([x,H*.07],[x+W*.05,H*.07],'#fff0c7',4);ground((i-6)*1.5,-7,(i-6)*1.5,8,'#ab845e')}
poly([proj(-3.15,0,-7.3),proj(3.15,0,-7.3),proj(3.15,0,7.3),proj(-3.15,0,7.3)],'#16776e');for(let z of [-6.7,-1.98,1.98,6.7])ground(-2.59,z,2.59,z,'#f2f4dc',2);for(let x of [-2.59,2.59])ground(x,-6.7,x,6.7,'#f2f4dc',2);ground(0,-6.7,0,-1.98,'#eff3d8',2);ground(0,1.98,0,6.7,'#eff3d8',2);
function mark(a,c,ring){if(a)oval(...proj(a.x,.015,a.z),S/(18-a.z)*.22,S/(18-a.z)*.08,c,ring)}
if(mode==='practice'){for(let m of marks){mark(m.aim,'#72ecff',true);mark(m.actual,'#ffcf58',false)}mark(aim,'#72ecff',true);mark(actual,'#ffcf58',false)}
if(ball&&phase==='fly')mark({x:flight.x,z:flight.z},'#bff777',true);
player(cpu,'#ff885b',false);
if(mode==='lesson'||mode==='practice'){let m=(x,y,z)=>proj(x,y,-4+z);for(let x of [-.32,.32]){line(m(x,0,0),m(x,.85,0),'#1b2933',5);oval(...m(x,.08,0),5,5,'#17222b')}poly([m(-.40,.72,0),m(.40,.72,0),m(.33,1.36,0),m(-.33,1.36,0)],'#ffb35e');line(m(0,1.23,0),m(0,1.6,.18),'#223844',10);oval(...m(0,1.6,.18),5,3,'#0d1921')}

for(let y=.80;y<1.52;y+=.105)line(proj(-2.9,y,0),proj(2.9,y,0),'#0c263d80',1);
for(let x=-2.9;x<=2.9;x+=.15)line(proj(x,.8,0),proj(x,1.52,0),'#14354975',1);
line(proj(-2.9,1.52,0),proj(2.9,1.52,0),'#f9f7e5',3);for(let x of [-2.9,2.9])line(proj(x,0,0),proj(x,1.55,0),'#182e42',4);
player(p,'#b5ee59',true);if(ball){let [x,y]=proj(ball.x,ball.y,ball.z),r=Math.max(3,S/(18-ball.z)*.085);oval(...proj(ball.x,0,ball.z),r*1.4,r*.48,'#12292796');if(flight?.type==='スマッシュ'&&phase==='fly')trail.forEach((v,i)=>oval(...proj(v.x,v.y,v.z),r,r*.75,'rgba(255,226,145,'+(i/18)+')'));poly([[x-r*.45,y],[x-r,y-r*2.5],[x+r,y-r*2.1],[x+r*.45,y]],'#fffefa');oval(x,y,r*.53,r*.62,'#f9ddae');if(ready&&phase==='fly'&&(!smashPractice()||smashPracticeCue()))oval(x,y,r*2.8+2,r*2.8+2,'#ddff83',true)}
if(mode==='lesson'&&phase==='fly'&&flight.side===1){let len=unit()*(step===1?.23:step===3?.15:.095),dir=step===3?1:-1,x=W*.72,y=H*.64,end=y+dir*len;line([x,y],[x,end],'#effbbf',7);poly([[x-13,end-dir*15],[x,end+dir*4],[x+13,end-dir*15]],'#effbbf');let t=(clock%1.3)/1.3;oval(x,y+dir*len*t,10,13,'#fff8df');oval(x,y+dir*len*t,14,17,'#d5ff7f',true)}}
let last=performance.now();function frame(now){let dt=Math.min(.045,(now-last)/1000);last=now;update(dt);draw();requestAnimationFrame(frame)}$('hint').textContent='奥へクリア → 手前へドロップ';$('back').textContent='すぐ始める';status();requestAnimationFrame(frame);
