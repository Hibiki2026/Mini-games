'use strict';
const $=id=>document.getElementById(id), canvas=$('court'),ctx=canvas.getContext('2d');
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),rand=(a,b)=>a+Math.random()*(b-a);
const jumpHeight=2.38,smashHeight=1.85;
const key='badminton.lesson.v1';
const lessons=[
  {type:'ドロップ',swipe:-.095,hint:'タップか短い上払いで手前へ'},
  {type:'クリア',swipe:-.23,hint:'長く上へ払って奥へ'},
  {type:'ドロップ',swipe:-.095,hint:'空いた手前へ短く'},
  {type:'ドロップ',swipe:-.095,hint:'右斜め上へ短く、または右→上',course:true},
  {type:'スマッシュ',swipe:.15,hint:'通常スマッシュ｜青い輪まで待って下へ'},
  {type:'スマッシュ',swipe:.15,hint:'ジャンプ｜金の二重丸で早めに下へ',jump:true},
  {type:'スマッシュ',swipe:.07,dx:0,zone:[0,-2.45,1.08,.78],hint:'手前へ｜短く下に払う'},
  {type:'スマッシュ',swipe:.32,dx:0,zone:[0,-5.85,1.08,.85],hint:'奥へ｜長く下に払う'},
  {type:'スマッシュ',swipe:.15,dx:-.18,zone:[-1.95,-3.8,.64,1.46],hint:'左へ｜左斜め下に払う'},
  {type:'スマッシュ',swipe:.15,dx:.18,zone:[1.95,-3.8,.64,1.46],hint:'右へ｜右斜め下に払う'},
  {type:'クリア',swipe:-.23,hint:'水色の輪に合わせて長く上へ。少し早めでもOK',receive:true}
];
function lessonGuide(){
  if(mode!=='lesson'||phase!=='fly'||flight.side!==1)return false;
  return ready||(lessons[step].receive&&ball.z>-.9);
}
let mode='menu',phase='',step=0,points=[0,0],games=[0,0],difficulty=1,ball,flight,elapsed=0,clock=0,wait=0,after,gesture,deep=.5,aim,trail=[],audio,marks=[];
const form=GameForm.create(),competitive=()=>['quick','match','cup','space','online'].includes(mode);
const p={x:0,z:3.6},cpu={x:0,z:-3.5};
let rallyHits=0, rallyTime=0, stadiumBoard=null, stadiumCaption="", scorePulse=null;
function resetAthlete(a,full=false){
  a.gait=0;a.run=0;a.vx=0;a.vz=0;a.dx=0;a.dz=0;
  if(full){a.exertion=0;a.sweat=0;a.sweatStart=-Infinity}
}
function athleteMotion(dt){
  if(!dt)return;
  const active=competitive()&&(phase==='fly'||phase==='leap');
  if(active)rallyTime+=dt;
  for(const a of [p,cpu]){
    const speed=Math.hypot(a.dx||0,a.dz||0)/dt;
    const blend=1-Math.exp(-dt*17);
    a.vx=(a.vx||0)+((a.dx||0)/dt-(a.vx||0))*blend;
    a.vz=(a.vz||0)+((a.dz||0)/dt-(a.vz||0))*blend;
    a.run=(a.run||0)+(clamp(speed/4.2,0,1)-(a.run||0))*blend;
    // A full stride is proportional to distance travelled, not screen refresh rate.
    a.gait=(a.gait||0)+Math.hypot(a.dx||0,a.dz||0)*Math.PI*2/1.12;
    a.dx=a.dz=0;
    if(active){
      a.exertion=(a.exertion||0)+dt*(.45+Math.min(6,speed)*.28);
      const threshold=a===p?5.4:7.1;
      const elapsedThreshold=a===p?10:14;
      const target=clamp(Math.max((a.exertion-threshold)/7,(rallyTime-elapsedThreshold)/12),0,1);
      const other=a===p?cpu:p;
      // Even if both happen to cross their thresholds on one frame, stagger onset.
      if(target>.025&&(a.sweat||0)<=.025){
        if(clock-(other.sweatStart??-Infinity)>=1.3){a.sweatStart=clock;a.sweat=target}
      }else a.sweat=Math.max(a.sweat||0,target);
    }else if(competitive()){
      a.exertion=Math.max(0,(a.exertion||0)-dt*.55);
      a.sweat=Math.max(0,(a.sweat||0)-dt*.09);
    }
  }
}
let swing=0,enemySwing=0,ready=false,anticipation=0,underhand=false;
function tone(smash){if(!audio)return;let o=audio.createOscillator(),g=audio.createGain();o.type=smash?'sawtooth':'triangle';o.frequency.setValueAtTime(smash?610:400,audio.currentTime);o.frequency.exponentialRampToValueAtTime(80,audio.currentTime+.085);g.gain.setValueAtTime(.11,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.09);o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+.1)}
let messageUntil=0;
function notice(main='',sub=''){messageUntil=0;$('result').classList.remove('msScore','msFinal','lineJudge','lineReversal');$('result').style.color=main.startsWith('あなた')?'#ffdf7a':main.startsWith('相手')?'#ff9a81':'white';$('result').textContent=main;if(sub){let s=document.createElement('small');s.textContent=sub;$('result').append(s)}}
const practiceDialog=$('practiceDialog');
const pauseDialog=$('paused');
// Keep only the most recent impact and the in-flight samples from this rally.
const review=document.createElement('dialog'),reviewButton=document.createElement('button');
review.id='lineReview';reviewButton.id='reviewButton';
reviewButton.textContent='🎥 ビデオ判定';reviewButton.hidden=true;
review.innerHTML=`<canvas aria-label="着地のスロー再生"></canvas>
<header><b>LINE REVIEW</b><span></span></header>
<output aria-live="polite"></output>
<footer><input aria-label="再生位置" type="range" min="0" max="4000" value="0">
<div><button>もう一度</button><button>着地点</button><button>戻る</button></div></footer>`;
document.body.append(reviewButton,review);
const reviewCSS=document.createElement('style');
reviewCSS.textContent=`
#reviewButton{position:fixed;right:max(12px,env(safe-area-inset-right));top:calc(max(12px,env(safe-area-inset-top)) + 58px);z-index:20;background:linear-gradient(125deg,#123e63f7,#07182ff7 65%,#163b55f7);color:#f3ffff;border:2px solid #9effed;border-radius:14px;min-height:49px;font:1000 14px system-ui;padding:8px 16px;box-shadow:0 0 0 3px #07152b99,0 5px 20px #001c3688,inset 0 1px #fff5;letter-spacing:.035em;text-shadow:0 2px 4px #00152b;backdrop-filter:blur(8px)}
#reviewButton:before{content:'▶';display:inline-grid;place-items:center;width:22px;height:22px;margin-right:7px;border-radius:50%;background:#a2ffe0;color:#05283a;font-size:10px;vertical-align:middle}#reviewButton:after{content:'SLOW / IN-OUT';display:block;font:800 8px/1.1 system-ui;letter-spacing:.14em;color:#9cefe2;margin-top:2px}
#reviewButton[data-armed]:before{content:'●';color:#ffcb60}
#reviewButton[data-challenge]{background:#906015;color:#fff9d9;border:2px solid #ffe378;box-shadow:0 0 16px #ffe37899}
#reviewButton[data-challenge]:before{content:'⚑';color:#ffe378}
#result.lineJudge:not(:empty){top:36%;font-style:normal;letter-spacing:0;font-size:clamp(26px,6vmin,48px);color:#fff!important;background:linear-gradient(90deg,transparent,#06142af5 20% 80%,transparent);text-shadow:0 3px 8px #041326}
#result.lineJudge[data-line='IN']{border-block:2px solid #7aefb1}#result.lineJudge[data-line='OUT']{border-block:2px solid #ff9586}
#result .lineVerdict{display:block;font:800 clamp(13px,2.6vmin,20px)/1.25 system-ui;color:#fff;margin:0 auto 4px;padding:3px 12px;width:fit-content;border-radius:8px;background:#263e59}
#result .lineVerdict[data-line='IN']{background:#126b49}#result .lineVerdict[data-line='OUT']{background:#a64242}
#result.lineReversal:not(:empty){border-block:3px solid #ffd76c;background:linear-gradient(105deg,transparent,#6e4b0eeb 22%,#102440fb 78%,transparent)!important;color:#fff5b4!important;font-size:clamp(24px,5.7vmin,65px)!important}
#result.lineReversal .lineVerdict{background:#ad731a;color:#fff4c5}
#lineReview output .reviewChange{display:block;color:#ffe27e;font:1000 clamp(21px,4.5vmin,52px)/1.2 system-ui;margin-bottom:6px}
#lineReview output .reviewPair{display:block;font:1000 clamp(30px,7vmin,72px)/1.1 system-ui}
#lineReview output .reviewOriginal{color:#aabbcf;text-decoration:line-through}
#lineReview output .reviewFinal{color:#fff6ca}
#lineReview output{max-width:92vw;box-sizing:border-box}
#lineReview[open]{position:fixed;inset:0;width:100%;height:100%;max-height:none;max-width:none;margin:0;border:0;border-radius:0;padding:0;overflow:hidden;background:radial-gradient(ellipse at 50% 38%,#176c68 0%,#073b42 42%,#031522 100%);color:white;font:800 14px system-ui}#lineReview:before{content:'OFFICIAL CHALLENGE';position:absolute;z-index:2;top:50%;left:50%;transform:translate(-50%,-50%);font:1000 clamp(34px,8vw,110px)/1 system-ui;letter-spacing:.12em;color:#d9fff0;opacity:.055;white-space:nowrap;pointer-events:none}#lineReview header{border-bottom:1px solid #a6fff044;backdrop-filter:blur(12px);padding-bottom:30px}#lineReview header b{font-size:clamp(17px,3vmin,28px);text-shadow:0 0 18px #65ffe0aa}#lineReview header span{font-size:12px;color:#c4fff1;letter-spacing:.08em}#lineReview output{border:1px solid #9cffe3a0;box-shadow:0 12px 45px #00121dcc,0 0 28px #5dffe522;backdrop-filter:blur(10px)}#lineReview footer{border-top:1px solid #a6fff044;backdrop-filter:blur(12px)}#lineReview footer div{display:flex;justify-content:center;gap:8px;flex-wrap:wrap}#lineReview button{border-radius:12px!important;background:linear-gradient(#1d5660,#102b42)!important;border:1px solid #8cebdc!important;box-shadow:0 4px 12px #00111b99,inset 0 1px #fff3!important}#lineReview button:last-child{background:linear-gradient(#c5ffe9,#65d9c0)!important;color:#062033!important;border-color:#e1fff4!important}
#lineReview canvas{width:100%;height:100%}
#lineReview header,#lineReview footer,#lineReview output{position:absolute;left:0;right:0;text-align:center}
#lineReview header{top:0;padding:max(16px,env(safe-area-inset-top)) 4vw 24px;display:flex;justify-content:space-between;background:linear-gradient(#03111cec,transparent)}
#lineReview b{letter-spacing:.13em;color:#a7fff1}
#lineReview output{top:max(44px,10%);width:fit-content;margin:auto;background:#031b2bee;padding:8px 20px;border-radius:14px;font:1000 clamp(32px,7vmin,80px)/1 system-ui;text-shadow:0 3px 9px #041122}
#lineReview output:empty{display:none}
#lineReview output small{display:block;font:800 clamp(13px,2vmin,20px) system-ui;color:white;margin-top:6px}
#lineReview footer{bottom:0;padding:20px 0 max(10px,env(safe-area-inset-bottom));background:linear-gradient(transparent,#031321ed 55%)}
#lineReview input{width:min(88vw,620px);height:26px;accent-color:#72ffcf;margin:0;touch-action:none}
#lineReview button,#paused .recheck,#onlineResult .recheck,#cupView .recheck{width:auto;min-height:42px;background:#16394a;color:white;border:1px solid #86b9ce88;font:800 14px system-ui;padding:7px 13px;margin:3px}
#lineReview button:last-child{background:#9affdc;color:#062033}
@media(max-height:480px){#lineReview output{top:15%;font-size:27px}#lineReview footer{padding-bottom:2px}#lineReview button{min-height:35px}}
`;
reviewCSS.textContent += '#hint:empty{display:none}#score.stadium-score{opacity:0;pointer-events:none}';
document.head.append(reviewCSS);
const screenMS=review.querySelector('canvas'),rc=screenMS.getContext('2d'),seek=review.querySelector('input'),callMS=review.querySelector('output');
const [restartMS,impactMS,exitMS]=review.querySelectorAll('button');
let lastImpact=null,armed=false,clip=null,videoTime=0,playing=false,pausedNetwork=false;
function reviewControl(){
  reviewButton.hidden=!competitive()&&mode!=='practice'&&!(mode==='menu'&&lastImpact);
  reviewButton.toggleAttribute('data-armed',armed);
  const pending=!!lastImpact?.call?.pending&&!lastImpact.call.final;
  reviewButton.toggleAttribute('data-challenge',pending);
  reviewButton.textContent=pending?'⚑ チャレンジ':armed?'● 次の着地で再生':mode==='menu'?'🎥 直前の判定':'🎥 ビデオ判定';
}
function reviewShortcut(parent){
  if(!parent||parent.querySelector('.recheck'))return;
  const b=document.createElement('button');b.className='recheck';b.textContent='ビデオ判定';
  b.onclick=()=>{if(!lastImpact&&pauseDialog.open)resumeGame();openReview()};
  parent.append(b);
}
function openReview(requester){
  requester=typeof requester==='string'?requester:'あなた';
  if(review.open)return;
  if(!lastImpact){armed=!armed;reviewControl();return}
  // A replay requested before the line judge speaks is not a challenge.
  if(competitive()&&lastImpact.call&&!lastImpact.call.pending&&!lastImpact.call.final){
    lastImpact.call.autoReplay=!lastImpact.call.autoReplay;armed=lastImpact.call.autoReplay;reviewControl();return;
  }
  gesture=null;clip=lastImpact;
  const c=clip.call;
  if(requester!=='再生'&&c?.pending&&!c.final){
    c.requester=requester;
    c.reviewed=true;
  }
  review.querySelector('header b').textContent=c?.requester?c.requester+'の判定要求':'着地のスロー再生';
  exitMS.textContent=c?.pending&&c.reviewed&&!c.final?'判定を確定':'戻る';
  pausedNetwork=mode==='online'&&!pauseDialog.open;
  if(pausedNetwork)badmintonNet.pause(true);
  review.showModal();
  restartMS.onclick();
}
function closeReview(){
  if(!review.open)return;
  if(clip.call?.pending&&clip.call.reviewed&&!clip.call.final&&videoTime<3350){impactMS.onclick();return}
  review.close();gesture=null;last=performance.now();
  if(pausedNetwork)badmintonNet.pause(false);
  pausedNetwork=playing=false;
  if(clip.call?.pending&&clip.call.reviewed&&!clip.call.final)finishCall(clip);
}
reviewButton.onclick=openReview;
review.oncancel=e=>{e.preventDefault();closeReview()};
exitMS.onclick=closeReview;
restartMS.onclick=()=>{videoTime=0;playing=true;renderReview()};
impactMS.onclick=()=>{videoTime=4000;playing=false;renderReview()};
seek.oninput=()=>{videoTime=+seek.value;playing=false;renderReview()};
function captureImpact(){
  if(!competitive()&&mode!=='practice')return;
  const {x,z}=flight.ground;
  const frames=flight.record||[];
  const contactTime=flight.contactTime??clock;
  frames.push({x,y:0,z,t:contactTime});
  lastImpact={x,z,frames,time:contactTime,net:!!flight.net,body:flight.collision==='body',tilt:flight.tilt,side:flight.side};
  if(mode!=='online'&&competitive()&&!flight.net&&!flight.collision){
    const gap=Math.abs(Math.max(Math.abs(x)-2.615,Math.abs(z)-6.725));
    if(gap<=.12){
      const actual=outside(x,z);
      // More genuine close calls; mistakes drop off sharply away from the line.
      const initial=Math.random()<.68*(1-(gap/.12)**1.5)?!actual:actual;
      lastImpact.call={initial,actual,gap};
    }
  }
  if(armed){armed=false;reviewControl();if(lastImpact.call)lastImpact.call.autoReplay=true;else openReview('再生')}
}
let reviewW=0,reviewH=0,reviewDone=false;
function renderReview(){
  reviewW=screenMS.clientWidth;reviewH=screenMS.clientHeight;
  const {x,z,frames,time,net,body,tilt,side}=clip;
  const w=screenMS.clientWidth,h=screenMS.clientHeight,d=Math.min(2,devicePixelRatio);
  if(!w||!h)return;
  if(screenMS.width!==Math.round(w*d)||screenMS.height!==Math.round(h*d)){
    screenMS.width=Math.round(w*d);screenMS.height=Math.round(h*d);
  }
  rc.setTransform(d,0,0,d,0,0);
  seek.value=videoTime;
  if(clip.call?.pending&&clip.call.reviewed&&!clip.call.final)exitMS.textContent=videoTime<3350?"結果を見る":"判定を確定";
  const smooth=v=>(v=clamp(v,0,1),v*v*(3-2*v));
  const sec=videoTime/1000,zoom=smooth((sec-1.98)/1.74);
  const dt=sec<1.5?(sec-1.5)*.23-.05:(sec-2)*.10;
  function sample(t){
    if(t>=0){
      const v=clamp(t/.27,0,1);
      return [x+tilt*.038*v,.42*v*(1-v),z+(side?-1:1)*(net?1:-1)*.095*v];
    }
    const at=time+t,idx=frames.findIndex(f=>f.t>=at);
    if(idx<=0){const f=frames[idx===0?0:frames.length-1];return [f.x,f.y,f.z]}
    const a=frames[idx-1],b=frames[idx],s=clamp((at-a.t)/Math.max(.00001,b.t-a.t),0,1);
    return ['x','y','z'].map(k=>a[k]+(b[k]-a[k])*s);
  }
  const [sx,sy,sz]=sample(dt);
  const dx=2.615-Math.abs(x),dz=6.725-Math.abs(z),gap=Math.min(dx,dz);
  const out=outside(x,z),lateral=dx<dz;
  const nearX=(Math.sign(x)||1)*2.6025,nearZ=(Math.sign(z)||1)*6.7125;
  const ax=lateral||Math.abs(dx)<.14?nearX:x,az=!lateral||Math.abs(dz)<.14?nearZ:z;
  const focusX=x+(sx-x)*.85*(1-zoom)+(ax-x)*zoom*.46;
  const focusZ=z+(sz-z)*.85*(1-zoom)+(az-z)*zoom*.46;
  const pitch=.34+zoom*(Math.PI/2-.34),co=Math.cos(pitch),si=Math.sin(pitch);
  const yaw=(side?-.64:2.5)*(1-zoom),ca=Math.cos(yaw),sa=Math.sin(yaw);
  const close=Math.max(.19,Math.abs(gap)*1.62+.11);
  const span=(1-zoom)*(.78+sy*1.4+Math.hypot(sx-x,sz-z)*.66)+close*zoom;
  const scale=Math.min(w*.85,h*.55)/span;
  function view(X,Y,Z){
    const u=X-focusX,v=Z-focusZ,depth=u*sa+v*ca;
    return [w/2+(u*ca-v*sa)*scale,h*.48+(depth*si-Y*co)*scale];
  }
  function shape(points,color,stroke=0){
    rc.beginPath();points.forEach((v,i)=>i?rc.lineTo(...v):rc.moveTo(...v));
    if(stroke){rc.lineWidth=stroke;rc.strokeStyle=color;rc.stroke()}
    else{rc.closePath();rc.fillStyle=color;rc.fill()}
  }
  const floor=(x0,z0,x1,z1,c)=>shape([[x0,z0],[x1,z0],[x1,z1],[x0,z1]].map(([u,v])=>view(u,0,v)),c);
  const bg=rc.createLinearGradient(0,0,w,h);bg.addColorStop(0,'#07474d');bg.addColorStop(.58,'#128a77');bg.addColorStop(1,'#06413e');
  rc.fillStyle=bg;rc.fillRect(0,0,w,h);
  floor(-2.6025,-6.7125,2.6025,6.7125,'#176f68');
  for(const sign of [-1,1]){
    floor(sign*2.5625,-6.7125,sign*2.6025,6.7125,'#f5fcf1');
    floor(-2.6025,sign*6.6725,2.6025,sign*6.7125,'#f5fcf1');
    floor(-2.59,sign*1.96,2.59,sign*2,'#f5fcf1');
    floor(-.025,sign*1.98,.025,sign*6.7,'#f5fcf1');
  }
  // A clearly visible net and tape keep the landing replay anchored to the court.
  shape([view(-2.9,.8,0),view(2.9,.8,0),view(2.9,1.52,0),view(-2.9,1.52,0)],'#071426');
  for(let yy=.86;yy<1.5;yy+=.12)shape([view(-2.9,yy,0),view(2.9,yy,0)],'#e7f7ff',1.1);
  for(let xx=-2.9;xx<=2.9;xx+=.18)shape([view(xx,.8,0),view(xx,1.52,0)],'#c8e2f3',.9);
  shape([view(-2.9,1.52,0),view(2.9,1.52,0)],'#fffdf3',4);
  // Fine, stationary stippling on the mat and painted lines.
  const step=span<.6?.012:.06;
  for(let j=-26;j<27;j++)for(let k=-24;k<25;k++){
    const a=j+Math.floor(focusX/step),b=k+Math.floor(focusZ/step);
    const r=Math.sin(a*26.13+b*79.74)*8536.7,t=r-Math.floor(r);
    const [u,v]=view((a+t)*step,0,(b+Math.abs(Math.sin(r)))*step);
    rc.fillStyle=t>.5?'#f4fff91a':'#04232c1a';rc.fillRect(u,v,1+t,1);
  }
  const dot=(pt,rx,ry,c)=>{rc.beginPath();rc.ellipse(...pt,rx,ry,0,0,Math.PI*2);rc.fillStyle=c;rc.fill()};
  const mark=view(x,0,z);
  if(dt>=0){
    const radius=.0125*scale;
    dot(mark,Math.max(2,radius),Math.max(1.2,radius*si),'#090f15');
    for(let j=0;j<49;j++){
      const a=j*2.4,r=radius*Math.sqrt(j/50);
      dot([mark[0]+r*Math.cos(a),mark[1]+r*Math.sin(a)*si],radius*.04,radius*.04,'#53595380');
    }
  }
  if(zoom<.72){
    rc.save();rc.globalAlpha=1-smooth((zoom-.22)/.5);
    const past=sample(Math.min(-.001,dt)-.025),next=sample(Math.min(0,dt));
    const vx=past[0]-next[0],vz=past[2]-next[2],vy=Math.max(.005,past[1]-next[1]);
    const angle=Math.atan2(vz,vx),slant=Math.atan2(Math.hypot(vx,vz),vy)+Math.max(0,dt)*3.9;
    const cx=Math.cos(angle),cz=Math.sin(angle),sn=Math.sin(slant),cs=Math.cos(slant);
    const base=view(sx,.0125+sy,sz);
    dot(view(sx,0,sz),scale*(.022+sy*.016),scale*.012*si,'#04132265');
    function ring(len,r,a){
      const A=r*Math.sin(a),B=r*Math.cos(a),D=len*sn+cs*A;
      return view(sx+cx*D-cz*B,sy+.0125+cs*len-sn*A,sz+cz*D+cx*B);
    }
    const turn=dt*13;
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8+turn;
      shape([ring(.011,.011,a),ring(.062,.027,a-.18),ring(.074,.033,a-.14),ring(.078,.034,a+.1),ring(.059,.027,a+.22)],i%3?'#f6f9f7':'#c2d4db');
      shape([ring(.01,.011,a),ring(.075,.033,a)],'#90aabb',.8);
    }
    for(const l of [.026,.041])shape(Array.from({length:33},(_,i)=>ring(l,.011+(l-.011)*.36,i*Math.PI/16)),'#eefbff',1.3);
    const R=.0125*scale,g=rc.createRadialGradient(base[0]-R*.3,base[1]-R*.45,0,...base,R);
    g.addColorStop(0,'#fff');g.addColorStop(.75,'#f2e6c6');g.addColorStop(1,'#ab8e64');
    dot(base,R,R,g);shape([ring(.007,0,0),ring(.014,0,0)],'#162535',R*1.9);
    rc.restore();
  }
  const label=review.querySelector('header span');
  label.textContent=(side?'相手':'あなた')+'の打球　'+(zoom>.86?'接地拡大':sec<1.5?'×0.23':'×0.10');
  if(zoom>.62){
    const rad=Math.max(16,.0125*scale+9);
    rc.strokeStyle='#ffee8d';rc.lineWidth=2;rc.beginPath();rc.arc(...mark,rad,0,2*Math.PI);rc.stroke();
    const title=body?'身体に接触':net?'ネット':out?'OUT':'IN';
    const mm=Math.abs(gap)*1000;
    const detail=body||net?'ライン判定の対象外':(lateral?'サイドライン':'バックライン')+'　'+(mm<.0001?'ライン上':(out?'外へ ':'内へ ')+(mm<1?'1 mm未満':mm<100?mm.toFixed(1)+' mm':(mm/10).toFixed(1)+' cm'));
    const c=clip.call;
    const changed=c?.reviewed&&c.initial!==out;
    const reviewed=c?.reviewed;
    const locked=c?.final&&!reviewed;
    const verdict=changed?'<span class="reviewPair"><span class="reviewOriginal">'+(c.initial?'OUT':'IN')+'</span> → <span class="reviewFinal">'+title+'</span></span>':title;
    const html=verdict+'<small>'+(locked&&c.initial!==out?(c.initial?'OUT':'IN')+'で確定済み':detail)+'</small>';
    if(callMS.innerHTML!==html)callMS.innerHTML=html;
    callMS.style.color=out||net||body?'#ffab8f':'#adffb5';
  }else callMS.textContent='';
}

function pauseGame(){
  if(review.open)return;
  if($('pause').hidden||pauseDialog.open||practiceDialog.open)return;
  gesture=null;
  if(competitive()||mode==='practice')reviewShortcut(pauseDialog);
  if(pauseDialog.querySelector('.recheck'))pauseDialog.querySelector('.recheck').hidden=mode==='lesson';
  pauseDialog.showModal();
  if(mode==='online')badmintonNet.pause(true);
}
function resumeGame(){
  gesture=null;
  last=performance.now();
  pauseDialog.close();
  if(mode==='online')badmintonNet.pause(false);
}
// A touch directly after a swipe may end without a synthesized click.
$('pause').onpointerup=e=>{
  if(e.pointerType==='touch'&&document.elementFromPoint(e.clientX,e.clientY)===$('pause'))pauseGame();
};
$('pause').onclick=pauseGame;
$('resume').onclick=resumeGame;
$('exitPause').onclick=()=>{
  resumeGame();
  if(mode==='lesson')finishLesson();
  else menu();
};
pauseDialog.oncancel=e=>{e.preventDefault();resumeGame()};
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)pauseGame();
});
document.addEventListener('keydown',e=>{
  if(review.open||e.code!=='KeyP'||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
  if(pauseDialog.open)resumeGame();
  else pauseGame();
});
const options=$('practiceOptions');
let settingsBeforeEdit, feedIndex=0;
let spot={x:0,z:3.6};
const courseMap=$('map');
const controls=Array.from(options.querySelectorAll('select,input'));
function locationName(){
  if($('course').value!=='point')return $('course').selectedOptions[0].text;
  const across=spot.x<-.8?'左':spot.x>.8?'右':'中央';
  return across+(spot.z<2.3?'前':spot.z>4.5?'奥':'');
}
function showSelection(){
  courseMap.replaceChildren();
  function dot(x,z){
    const pin=document.createElement('i');
    pin.style.left=(x/5.18+.5)*100+'%';
    pin.style.top=z/6.7*100+'%';
    courseMap.append(pin);
  }
  switch($('course').value){
    case 'sides':dot(-1.95,3.6);dot(1.95,3.6);break;
    case 'depth':dot(0,1.55);dot(0,5.95);break;
    case 'random':dot(-1.6,1.4);dot(1.7,2.8);dot(-.7,5.5);break;
    default:dot(spot.x,spot.z);
  }
  $('location').textContent=locationName()+'でいい？';
  $('speedLabel').textContent=Number($('speed').value).toFixed(1)+'倍';
}
function place(x,z){
  spot={x:clamp(x,-2.28,2.28),z:clamp(z,.85,6.25)};
  $('course').value='point';
  showSelection();
}
function pointAt(e){
  const rect=courseMap.getBoundingClientRect();
  place(((e.clientX-rect.left)/rect.width-.5)*5.18,(e.clientY-rect.top)/rect.height*6.7);
}
courseMap.onpointerdown=e=>{
  if(!e.isPrimary)return;
  courseMap.setPointerCapture(e.pointerId);
  pointAt(e);
};
courseMap.onpointermove=e=>{
  if(courseMap.hasPointerCapture(e.pointerId))pointAt(e);
};
courseMap.onkeydown=e=>{
  const delta={ArrowLeft:[-.35,0],ArrowRight:[.35,0],ArrowUp:[0,-.4],ArrowDown:[0,.4]}[e.key];
  if(delta){e.preventDefault();place(spot.x+delta[0],spot.z+delta[1])}
};
$('course').onchange=showSelection;
$('speed').oninput=()=>{$('speedLabel').textContent=Number($('speed').value).toFixed(1)+'倍'};
function openSettings(){
  gesture=null;
  settingsBeforeEdit={spot,values:controls.map(c=>c.value)};
  $('apply').textContent=mode==='practice'?'ここで再開':'ここで開始';
  showSelection();
  practiceDialog.showModal();
}
$('settings').onclick=openSettings;
$('practice').onclick=openSettings;
function closeSettings(apply){
  if(!apply){
    controls.forEach((c,i)=>c.value=settingsBeforeEdit.values[i]);
    spot=settingsBeforeEdit.spot;
  }
  practiceDialog.close();
  if(!apply)return;
  if(mode!=='practice'){start('practice');return}
  feedIndex=0;
  // Let an outgoing shuttle finish its flight before changing the feed.
  if(phase==='drop'||phase==='settle'||(phase==='fly'&&flight.side===0))return;
  swing=0;
  feed();
}
$('cancel').onclick=()=>closeSettings(false);
$('apply').onclick=()=>closeSettings(true);
practiceDialog.oncancel=e=>{e.preventDefault();closeSettings(false)};
function practiceCourse(){
  const odd=feedIndex++%2;
  switch($('course').value){
    case 'sides':return [odd?1.95:-1.95,3.6];
    case 'depth':return [0,odd?5.95:1.55];
    case 'random':return [rand(-2.2,2.2),rand(1.15,6.1)];
    default:return [spot.x,spot.z];
  }
}
function practiceTarget(type=desired()){
  const lane=$('target').value;
  if(lane==='free')return null;
  const depth={'ドロップ':-1.1,'クリア':-5.6,'スマッシュ':-3.8};
  return {x:Number(lane),z:depth[type]??-3.4};
}
// Men's singles snapshot https://badmintonapi.com/rankings (14 Dec 2026).
const rosterMS=[null, "Anders Antonsen|DEN", "Kunlavut Vitidsarn|THA", "Victor Lai|CAN", "Alex Lanier|FRA", "Christo Popov|FRA", "Chou Tien-chen|TPE", "Alwi Farhan|INA", "Jonatan Christie|INA", "Lakshya Sen|IND", "Kodai Naraoka|JPN", "Shi Yuqi|CHN", "Loh Kean Yew|SIN", "Toma Junior Popov|FRA", "Lin Chun-yi|TPE", "Koki Watanabe|JPN", "Yushi Tanaka|JPN", "Panitchaphon Teeraratsakul|THA", "Lee Cheuk Yiu|HKG", "Zaki Ubaidillah|INA", "Yudai Okimoto|JPN", "Jason Gunawan|HKG", "Li Shifeng|CHN", "Ayush Shetty|IND", "Chi Yu-jen|TPE", "Hu Zhe'an|CHN", "Rasmus Gemke|DEN", "Ng Ka Long|HKG", "Nhat Nguyen|IRL", "Weng Hongyang|CHN", "Srikanth Kidambi|IND", "Leong Jun Hao|MAS", "Teh J H|MAS", "Zhu Xuanchen|CHN", "Yoo Tae-bin|KOR", "Kenta Nishimoto|JPN", "Arnaud Merklé|FRA", "Lu Guangzu|CHN", "Brian Yang|CAN", "Dong Tianyao|CHN", "Wang Po-wei|TPE", "Lee Zii Jia|MAS", "Richie Duta Richardo|INA", "Su Li-yang|TPE", "Lee Chia-hao|TPE", "Wang Tzu-wei|TPE", "Prannoy H. S.|IND", "Justin Hoh|MAS", "Jeon Hyeok-jin|KOR", "D Dubovenko|ISR", "Rounak Chouhan|IND", "Prahdiska Bagas Shujiwo|INA", "Cheam June Wei|MAS", "Julien Carraggi|BEL", "Anthony Sinisuka Ginting|INA", "Aria Dinata|CRO", "Minoru Koga|JPN", "Tharun Mannepalli|IND", "Eogene Ewe|MAS", "Harry Huang|ENG", "Joakim Oldorff|FIN", "Jonathan Matias|BRA", "Wu Zhe-ying|TPE", "Sun Chao|CHN", "Magnus Johannesen|DEN", "Park Sang-yong|KOR", "Shogo Ogawa|JPN", "Wang Y-k|TPE", "Ditlev Jæger Holm|DEN", "G Tan|USA", "Chico Aura Dwi Wardoyo|INA", "W Bøgebjerg|DEN", "Aidil Sholeh|MAS", "Kiran George|IND", "Kalle Koljonen|FIN", "Misha Zilberman|ISR", "Liao Jhuo-fu|TPE", "Kantaphon Wangcharoen|THA", "Riku Hatano|JPN", "G Sonna|IND", "Riki Takei|JPN", "V Ø Kauffmann|DEN", "M S Alcala|USA", "Nguyễn Hải Đăng|VIE", "Ade Resky Dwicahyo|AZE", "Tushar Suveer|IND", "Giovanni Toti|ITA", "Wang Zhengxing|CHN", "Dominik Kwinta|POL", "Muhamad Yusuf|INA", "J Nguyen|CAN", "Ting Y-c|TPE", "Kevin Cordón|GUA", "Kuo Kuan-lin|TPE", "S Dayanand|IND", "Enogat Roy|FRA", "Dumindu Abeywickrama", "Matthias Kicklitz|GER", "Huang Y|TPE", "S S M Subramanian|IND", "Chiang Tzu-chieh|TPE", "Uriel Canjura|ESA", "Lim M H|MAS", "Pranay Shettigar|IND", "D Oliveira|BRA", "Dmitriy Panarin|KAZ", "Viren Nettasinghe|SRI", "Huang Ping-hsien|TPE", "Choi Ji-hoon|KOR", "S Dalal|IND", "Fabio Caponio|ITA", "Kim Hae-deun|KOR", "Cho Hyeon-woo|KOR", "H Lalthazuala|IND", "Rei Miyashita|JPN", "H Htut|MYA", "L Sharma|IND", "Huan K H|MAS", "Cheng J-s|TPE", "Deivid Silva|BRA", "Tobias Künzi|SUI", "A Viale|PER", "Dendi Triansyah|INA", "Sathish Karunakaran|IND", "Collins Valentine Filimon|AUT", "K R Rajarajan|DEN", "Bismo Raya Oktora|INA", "Wang Zijun|CHN", "Kok Jing Hong|MAS", "Koo Takahashi|JPN", "A Leal|ESP", "Enrico Asuncion|USA", "Kim Byung-jae|KOR", "W Koh|SIN", "D D Pangestu|AZE", "C Vittoriani|DEN", "C Villaflor|PHI", "J Chung|FIJ", "M Lau|SIN", "Gustav Bjorkler|SWE", "Meiraba Maisnam|IND", "B Raghav|IND", "M Szymanowski|POL", "Cholan Kayan|ENG", "M R Akbar|INA", "J Scheiwiller|SUI", "T G D Talasila|IND", "Mithun Manjunath|IND", "N Haase|NED", "Tan J J|MAS", "S Lee|MAS", "Solgaard Mathias", "Mads Christophersen|DEN", "Rithvik Sanjeevi|IND", "A Mishra|IND", "D Negi|IND", "M R Ferary|AUS", "Adham Hatem Elgamal|EGY", "W Wongsup-in|THA", "S Leveque|FRA", "K Niederhuber|AUT", "Shrey Dhand|AUS", "Karono Karono", "S Gullaiya|CAN", "Priyanshu Rajawat|IND", "Tang K-w|TPE", "J Yang|USA", "Wakhevitsch Arthur", "B Latheesh|UAE", "A Negi|IND", "Ephraim Stephen Sam|AUS", "Lievre Amaury", "P Katta|IND", "N Shaik|IND", "S Gupta|IND", "O Chaliha|IND", "Manr Singh|IND", "Munnangi Shashaank Sai", "Cho Geon-yeop|KOR", "Tsai Cheng-han|TPE", "K T Kavin|IND", "Xiaodong Sheng|CAN", "Patcharakit Apiratchataset|THA", "Christian Adinata|INA", "Mady Sow|FRA", "Karthikeyan Priya Adith", "Oei K-y|GER", "K Masumoto|JPN", "A Hayati|IRI", "Jakob Houe|DEN", "Dominik Kopřiva|CZE", "A R Chamakura|USA", "Mueller Nicolas A.", "Dimitar Yanakiev|BUL", "Y del Cid|GUA", "L R Kalagotla|IND", "H Takano|JPN", "Markus Barth|NOR", "Sanjeevi Vasudevan|GER", "R Hendahewa|SRI", "R Razeeq Danial|MAS", "J Zhang|USA", "Kong W X|MAS", "Lam K T|HKG", "Matthew Abela|MLT", "Su W-c|TPE", "P Nagalingam|IND", "Edward Lau|NZL", "Lê Đức Phát|VIE", "K Laotrakul|THA", "E Rose|ENG", "Jérôme Pauquet|LUX", "Samarveer|IND", "Ong Z Y|MAS", "Kai Chen Teoh|AUS", "Ayu Fu Sheng|MAS", "H W Kho|INA", "Timothy Lock|CAN", "B Carvalho|POR", "Iliyan Stoynov|BUL", "Sanskar Saraswat|IND", "Gnedt Wolfgang", "Kristensen David Kim", "J Bruun|DEN", "M Haziq|MAS", "Chen Y-c|TPE", "I Yang|USA", "J Alas|ESA", "L Hubert|FRA", "E M Hajibeigy|MAS", "Lucas Douce|MRI", "Ken Richardson|AUS", "Mateusz Golas|POL", "Hanada Akira", "V Uraiwong|THA", "O Titov|UKR", "N Rostampourlagaldani", "Adel Hamek|ALG", "Luis Montoya|MEX", "Zbinden Patrick", "Choi P-g|KOR", "Chardain Arthur", "D Vishnu|UAE", "Liu Yi|CHN", "A Tandon|IND", "Langemark Mikkel", "A Tripathi|IND", "Yang C-d|TPE", "L Pongratz|GER", "Y van Delsen|BEL", "K A Walter|USA", "Caden Kakora|RSA", "R Malhan|UAE", "I A Walter|IND", "Nguyễn Tiến Minh|VIE", "A Bedi|CAN", "Wang Yanqing", "Liu Yuxuan|CHN", "M Choudhary|IND", "Pablo Abián|ESP", "Ringbaek Alexander", "Job Castillo|MEX", "L Zhou|ITA", "A Bhivpathaki|IND", "NG Remus", "D Pujari|IND", "Raghu Mariswamy|IND", "Yih C-h|TPE", "Baroni Enrico", "D Chew|MAS", "N Raj|IND", "Danielak Maksymilian", "Chua M H|SIN", "M Shaikh|KSA", "Harsheel Dani|IND", "S Piccinin|ITA", "Lu Chia-hung|TPE", "U Awan|HKG", "Balasubramaniyam Nithin Raghavendar", "Rushdan Mohamad Haris Sufian", "U Ruaysap|THA", "G Balyan|IND", "Huang J-k|TPE", "Anandas Raj Kumar A R Rohan Kumar", "A J J Ooi|AUS", "Kong Z S|MAS", "Kee Is Qian", "R M Nsubuga|UGA", "Tanawat Yimjit|THA", "S Subash|USA", "Wong H L|CAN", "M Mesterházy|HUN", "Kruse Marcus", "Jewel Angelo Albo|PHI", "Lei C-f|TPE", "Pui P F|MAC", "M Lubega|UGA", "Tan Z-r|AUS", "L Seiwald|AUT", "Kasra Muh Azahbru"];
const portraitsMS={"1": ["Anders Antonsen (cr.ploybuster).jpg", "Pp2704", "by-sa/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9c/Anders_Antonsen_(cr.ploybuster).jpg/500px-Anders_Antonsen_(cr.ploybuster).jpg"], "2": ["Kunlavut Vitidsarn Indonesia Masters 2025.jpg", "Jurnal Bulutangkis", "by/3.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c0/Kunlavut_Vitidsarn_Indonesia_Masters_2025.jpg/500px-Kunlavut_Vitidsarn_Indonesia_Masters_2025.jpg"], "3": ["Victor Lai - Indonesia Open 2026 (cropped).jpg", "Griff88", "by-sa/4.0", "https://upload.wikimedia.org/wikipedia/commons/a/a0/Victor_Lai_-_Indonesia_Open_2026_(cropped).jpg"], "4": ["Alex Lanier.jpg", "De Reinal", "by/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c5/Alex_Lanier.jpg/500px-Alex_Lanier.jpg"], "5": ["Christo Popov podium Arena Grand Paris 25 octobre 2026.jpg", "Chris93", "by/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7a/Christo_Popov_podium_Arena_Grand_Paris_25_octobre_2026.jpg/500px-Christo_Popov_podium_Arena_Grand_Paris_25_octobre_2026.jpg"], "6": ["Chou Tien-Chen in 2022 Taipei Open.jpg", "臺北市政府體育局", "", "https://upload.wikimedia.org/wikipedia/commons/thumb/6/68/Chou_Tien-Chen_in_2022_Taipei_Open.jpg/500px-Chou_Tien-Chen_in_2022_Taipei_Open.jpg"], "7": ["印尼Alwi Farhan.jpg", "Tony2803.tw", "by/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/7/77/%E5%8D%B0%E5%B0%BCAlwi_Farhan.jpg/500px-%E5%8D%B0%E5%B0%BCAlwi_Farhan.jpg"], "8": ["2017 Sea Games Badminton - Jonatan Christie .jpg", "WIL", "by/2.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a8/2017_Sea_Games_Badminton_-_Jonatan_Christie_.jpg/500px-2017_Sea_Games_Badminton_-_Jonatan_Christie_.jpg"], "9": ["Lakshya Sen in 2018.jpg", "Sandro Halank / Wikimedia Commons", "by-sa/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/9/94/Lakshya_Sen_in_2018.jpg/500px-Lakshya_Sen_in_2018.jpg"], "10": ["Kodai Naraoka (JAP) 2018.jpg", "Sandro Halank / Wikimedia Commons", "by-sa/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4b/Kodai_Naraoka_(JAP)_2018.jpg/500px-Kodai_Naraoka_(JAP)_2018.jpg"], "11": ["Shi Yuqi - Indonesia Open 2018.jpg", "Fauzi Ananta", "by/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6a/Shi_Yuqi_-_Indonesia_Open_2018.jpg/500px-Shi_Yuqi_-_Indonesia_Open_2018.jpg"], "12": ["Loh Kean Yew.jpg", "Nardisoero", "by-sa/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6c/Loh_Kean_Yew.jpg/500px-Loh_Kean_Yew.jpg"], "13": ["Toma Junior Popov (FRA).jpg", "Nardisoero", "by-sa/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/0/03/Toma_Junior_Popov_(FRA).jpg/500px-Toma_Junior_Popov_(FRA).jpg"], "14": ["Lin Chun-Yi (Cropped).jpg", "Taipei Economic and Cultural Office, Sydney", "", "https://upload.wikimedia.org/wikipedia/commons/f/f3/Lin_Chun-Yi_(Cropped).jpg"], "15": ["Koki Watanabe - Indonesia Open 2026.jpg", "Griff88", "by-sa/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6e/Koki_Watanabe_-_Indonesia_Open_2026.jpg/500px-Koki_Watanabe_-_Indonesia_Open_2026.jpg"], "16": ["Yushi Tanaka (Cropped2).jpg", "高雄市政府", "", "https://upload.wikimedia.org/wikipedia/commons/0/0c/Yushi_Tanaka_(Cropped2).jpg"], "20": ["Okimoto Yudai沖本優大.jpg", "Tony2803.tw", "by/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/3/37/Okimoto_Yudai%E6%B2%96%E6%9C%AC%E5%84%AA%E5%A4%A7.jpg/500px-Okimoto_Yudai%E6%B2%96%E6%9C%AC%E5%84%AA%E5%A4%A7.jpg"], "22": ["Li Shifeng (cropped).jpg", "BugWarp", "by-sa/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/6/63/Li_Shifeng_(cropped).jpg/500px-Li_Shifeng_(cropped).jpg"], "26": ["Rasmus Gemke - 2018 European Men's and Women's Team Badminton Championships.jpg", "Министерство спорта Республики Татарстан", "by/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4b/Rasmus_Gemke_-_2018_European_Men%27s_and_Women%27s_Team_Badminton_Championships.jpg/500px-Rasmus_Gemke_-_2018_European_Men%27s_and_Women%27s_Team_Badminton_Championships.jpg"], "27": ["Angus Ng Ka-long.jpg", "Exploringlife", "by-sa/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e1/Angus_Ng_Ka-long.jpg/500px-Angus_Ng_Ka-long.jpg"], "29": ["Weng Hongyang Badminton Player.jpg", "Hihi reny", "by-sa/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b4/Weng_Hongyang_Badminton_Player.jpg/500px-Weng_Hongyang_Badminton_Player.jpg"], "38": ["Brian Yang (portrait).jpg", "Sandro Halank", "by-sa/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/4/45/Brian_Yang_(portrait).jpg/500px-Brian_Yang_(portrait).jpg"], "40": ["王柏崴摘下2025高雄羽球大師賽男單冠軍.jpg", "Tony2803.tw", "by/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/%E7%8E%8B%E6%9F%8F%E5%B4%B4%E6%91%98%E4%B8%8B2025%E9%AB%98%E9%9B%84%E7%BE%BD%E7%90%83%E5%A4%A7%E5%B8%AB%E8%B3%BD%E7%94%B7%E5%96%AE%E5%86%A0%E8%BB%8D.jpg/500px-%E7%8E%8B%E6%9F%8F%E5%B4%B4%E6%91%98%E4%B8%8B2025%E9%AB%98%E9%9B%84%E7%BE%BD%E7%90%83%E5%A4%A7%E5%B8%AB%E8%B3%BD%E7%94%B7%E5%96%AE%E5%86%A0%E8%BB%8D.jpg"], "44": ["Lee Chia Hao (Cropped).jpg", "Taipei Economic and Cultural Office, Melbourne", "", "https://upload.wikimedia.org/wikipedia/commons/1/1f/Lee_Chia_Hao_(Cropped).jpg"], "45": ["2017 taipei summer universiade - Wang Tzu Wei 01.jpg", "Chartlin", "by-sa/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b6/2017_taipei_summer_universiade_-_Wang_Tzu_Wei_01.jpg/500px-2017_taipei_summer_universiade_-_Wang_Tzu_Wei_01.jpg"], "47": ["Justin Hoh 2024高雄羽球大師賽.jpg", "Tony2803.tw", "", "https://upload.wikimedia.org/wikipedia/commons/thumb/6/63/Justin_Hoh_2024%E9%AB%98%E9%9B%84%E7%BE%BD%E7%90%83%E5%A4%A7%E5%B8%AB%E8%B3%BD.jpg/500px-Justin_Hoh_2024%E9%AB%98%E9%9B%84%E7%BE%BD%E7%90%83%E5%A4%A7%E5%B8%AB%E8%B3%BD.jpg"], "52": ["Cheam June Wei (Cropped).jpg", "Taipei Economic and Cultural Office in Malaysia", "", "https://upload.wikimedia.org/wikipedia/commons/e/eb/Cheam_June_Wei_(Cropped).jpg"], "53": ["Julien Carraggi (cropped).jpg", "BugWarp", "by-sa/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/8/83/Julien_Carraggi_(cropped).jpg/500px-Julien_Carraggi_(cropped).jpg"], "54": ["Anthony Sinisuka Ginting.jpg", "Tony2803.tw", "by/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/0/08/Anthony_Sinisuka_Ginting.jpg/500px-Anthony_Sinisuka_Ginting.jpg"], "60": ["Joakim Oldorff.jpg", "Jenkken", "by-sa/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/6/67/Joakim_Oldorff.jpg/500px-Joakim_Oldorff.jpg"], "76": ["廖倬甫2023高雄羽球大師賽.jpg", "Tony2803.tw", "", "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b2/%E5%BB%96%E5%80%AC%E7%94%AB2023%E9%AB%98%E9%9B%84%E7%BE%BD%E7%90%83%E5%A4%A7%E5%B8%AB%E8%B3%BD.jpg/500px-%E5%BB%96%E5%80%AC%E7%94%AB2023%E9%AB%98%E9%9B%84%E7%BE%BD%E7%90%83%E5%A4%A7%E5%B8%AB%E8%B3%BD.jpg"], "84": ["Ade Resky Dwicahyo.jpg", "Lanthan2003", "by/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/Ade_Resky_Dwicahyo.jpg/500px-Ade_Resky_Dwicahyo.jpg"], "92": ["Kevin Cordón (Marzo 2024).jpg", "Gobierno de Guatemala", "", "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7b/Kevin_Cord%C3%B3n_(Marzo_2024).jpg/500px-Kevin_Cord%C3%B3n_(Marzo_2024).jpg"], "208": ["Lê Đức Phát2023高雄羽球大師賽.jpg", "Tony2803.tw", "by/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c6/L%C3%AA_%C4%90%E1%BB%A9c_Ph%C3%A1t2023%E9%AB%98%E9%9B%84%E7%BE%BD%E7%90%83%E5%A4%A7%E5%B8%AB%E8%B3%BD.jpg/500px-L%C3%AA_%C4%90%E1%BB%A9c_Ph%C3%A1t2023%E9%AB%98%E9%9B%84%E7%BE%BD%E7%90%83%E5%A4%A7%E5%B8%AB%E8%B3%BD.jpg"], "237": ["Adel hamek winning silver medal in badminton solo arab games algeria 2023 (cropped).jpg", "RAMZY CHIBANE", "by-sa/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/8/84/Adel_hamek_winning_silver_medal_in_badminton_solo_arab_games_algeria_2023_(cropped).jpg/500px-Adel_hamek_winning_silver_medal_in_badminton_solo_arab_games_algeria_2023_(cropped).jpg"], "254": ["Nguyen Tien Minh US Open Badminton 2011.jpg", "Sunny Wan / Wongpong", "by/2.0", "https://upload.wikimedia.org/wikipedia/commons/9/93/Nguyen_Tien_Minh_US_Open_Badminton_2011.jpg"], "259": ["Pablo Abián (ESP) 2016.jpg", "André Motta", "by/3.0/br", "https://upload.wikimedia.org/wikipedia/commons/f/f4/Pablo_Abi%C3%A1n_(ESP)_2016.jpg"], "276": ["呂家弘2024高雄羽球大師賽.jpg", "Tony2803.tw", "by/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/3/32/%E5%91%82%E5%AE%B6%E5%BC%982024%E9%AB%98%E9%9B%84%E7%BE%BD%E7%90%83%E5%A4%A7%E5%B8%AB%E8%B3%BD.jpg/500px-%E5%91%82%E5%AE%B6%E5%BC%982024%E9%AB%98%E9%9B%84%E7%BE%BD%E7%90%83%E5%A4%A7%E5%B8%AB%E8%B3%BD.jpg"], "17": ["帕尼查蓬·提拉薩庫爾榮獲2023高雄羽球大師賽男單亞軍.jpg", "Tony2803.tw", "by/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/8/88/%E5%B8%95%E5%B0%BC%E6%9F%A5%E8%93%AC%C2%B7%E6%8F%90%E6%8B%89%E8%96%A9%E5%BA%AB%E7%88%BE%E6%A6%AE%E7%8D%B22023%E9%AB%98%E9%9B%84%E7%BE%BD%E7%90%83%E5%A4%A7%E5%B8%AB%E8%B3%BD%E7%94%B7%E5%96%AE%E4%BA%9E%E8%BB%8D.jpg/500px-%E5%B8%95%E5%B0%BC%E6%9F%A5%E8%93%AC%C2%B7%E6%8F%90%E6%8B%89%E8%96%A9%E5%BA%AB%E7%88%BE%E6%A6%AE%E7%8D%B22023%E9%AB%98%E9%9B%84%E7%BE%BD%E7%90%83%E5%A4%A7%E5%B8%AB%E8%B3%BD%E7%94%B7%E5%96%AE%E4%BA%9E%E8%BB%8D.jpg"], "24": ["戚又仁參加2024高雄羽球大師賽.jpg", "Tony2803.tw", "by-sa/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/e/ea/%E6%88%9A%E5%8F%88%E4%BB%81%E5%8F%83%E5%8A%A02024%E9%AB%98%E9%9B%84%E7%BE%BD%E7%90%83%E5%A4%A7%E5%B8%AB%E8%B3%BD.jpg/500px-%E6%88%9A%E5%8F%88%E4%BB%81%E5%8F%83%E5%8A%A02024%E9%AB%98%E9%9B%84%E7%BE%BD%E7%90%83%E5%A4%A7%E5%B8%AB%E8%B3%BD.jpg"], "30": ["K Srikanth.jpg", "B20180", "by-sa/3.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1c/K_Srikanth.jpg/500px-K_Srikanth.jpg"], "35": ["Kenta Nishimoto (JAP) 2019.jpg", "Nardisoero", "by-sa/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/5/57/Kenta_Nishimoto_(JAP)_2019.jpg/500px-Kenta_Nishimoto_(JAP)_2019.jpg"], "43": ["蘇力揚於2024高雄大師賽.jpg", "Tony2803.tw", "by-sa/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/2/21/%E8%98%87%E5%8A%9B%E6%8F%9A%E6%96%BC2024%E9%AB%98%E9%9B%84%E5%A4%A7%E5%B8%AB%E8%B3%BD.jpg/500px-%E8%98%87%E5%8A%9B%E6%8F%9A%E6%96%BC2024%E9%AB%98%E9%9B%84%E5%A4%A7%E5%B8%AB%E8%B3%BD.jpg"], "46": ["Prannoy H.S. Kumar.jpg", "Nardisoero", "by-sa/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a4/Prannoy_H.S._Kumar.jpg/500px-Prannoy_H.S._Kumar.jpg"], "48": ["Jeon Hyeok Jin 2015.jpg", "Donaldinyongin", "by-sa/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/1/16/Jeon_Hyeok_Jin_2015.jpg/500px-Jeon_Hyeok_Jin_2015.jpg"], "72": ["Aidil Sholeh.jpg", "Tony2803.tw", "by/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/Aidil_Sholeh.jpg/500px-Aidil_Sholeh.jpg"], "74": ["Kalle Koljonen.JPG", "Ppntori", "by-sa/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2b/Kalle_Koljonen.JPG/500px-Kalle_Koljonen.JPG"], "75": ["Misha Zilberman (ISR).jpg", "sportbwf", "", "https://upload.wikimedia.org/wikipedia/commons/4/4a/Misha_Zilberman_(ISR).jpg"], "93": ["郭冠麟2023高雄羽球大師賽.jpg", "Tony2803.tw", "by/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e1/%E9%83%AD%E5%86%A0%E9%BA%9F2023%E9%AB%98%E9%9B%84%E7%BE%BD%E7%90%83%E5%A4%A7%E5%B8%AB%E8%B3%BD.jpg/500px-%E9%83%AD%E5%86%A0%E9%BA%9F2023%E9%AB%98%E9%9B%84%E7%BE%BD%E7%90%83%E5%A4%A7%E5%B8%AB%E8%B3%BD.jpg"], "95": ["Enogat Roy 2025 Summer Universiade.jpg", "教育部體育署", "", "https://upload.wikimedia.org/wikipedia/commons/1/1d/Enogat_Roy_2025_Summer_Universiade.jpg"], "107": ["Badminton at 2023 National Games of Taiwan - Men's Single Bronze Medalist - Huang Ping-hsien.jpg", "112年全國運動會", "", "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2e/Badminton_at_2023_National_Games_of_Taiwan_-_Men%27s_Single_Bronze_Medalist_-_Huang_Ping-hsien.jpg/500px-Badminton_at_2023_National_Games_of_Taiwan_-_Men%27s_Single_Bronze_Medalist_-_Huang_Ping-hsien.jpg"], "129": ["Takahashi Koo(JPN).jpg", "Tony2803.tw", "by/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/e/ea/Takahashi_Koo(JPN).jpg/500px-Takahashi_Koo(JPN).jpg"], "274": ["Harsheel Dani 2023高雄羽球大師賽.jpg", "Tony2803.tw", "by/4.0", "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2d/Harsheel_Dani_2023%E9%AB%98%E9%9B%84%E7%BE%BD%E7%90%83%E5%A4%A7%E5%B8%AB%E8%B3%BD.jpg/500px-Harsheel_Dani_2023%E9%AB%98%E9%9B%84%E7%BE%BD%E7%90%83%E5%A4%A7%E5%B8%AB%E8%B3%BD.jpg"]};
const seedMS=new Map();
function rosterForTour(career){
  if(!seedMS.size){
    const order=TableCareer.create().ranking().filter(p=>p.id);
    // Feature three photographed opponents in the opening pool. Preserve original Elo and IDs.
    for(const [x,y] of [[275,259],[267,254],[296,276]])[order[x-1],order[y-1]]=[order[y-1],order[x-1]];
    order.forEach((p,i)=>seedMS.set(p.id,i+1));
  }
  for(const p of career.state.players)if(p.id){
    const [name,country='']=rosterMS[seedMS.get(p.id)].split('|');
    p.name=name;p.country=country;
  }
}
const badgeMS=i=>i===263?300:i;
const duelStyle=document.createElement('style');
duelStyle.textContent=`
#score span{overflow-wrap:anywhere;max-width:min(35vw,220px)}
#duelMS{padding:0;width:100vw;max-width:100vw;height:100dvh;max-height:100dvh;border:none;background:#071638;color:white;text-align:center;overflow:auto;font-family:system-ui,sans-serif}
#duelMS[open]{display:grid;grid-template-rows:auto 1fr auto}
#duelMS header{padding:3vh 0;font-weight:950;font-size:clamp(16px,3.6vmin,34px);letter-spacing:.11em}
#duelMS section{position:relative;display:flex;align-items:stretch;isolation:isolate;border-block:5px solid #020a1d;background:linear-gradient(105deg,#164ebe,#08a1ed 49.5%,#ffce49 49.6% 50.3%,#ee4251 50.4%,#880d54)}
#duelMS section:before{content:'';position:absolute;inset:0;background:repeating-conic-gradient(from 0deg,#fff1 0deg 4deg,transparent 4deg 12deg);z-index:-1}
#duelMS article{width:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.4vh;font-weight:1000;text-shadow:0 3px 0 #07132f}
#duelMS strong{font-size:clamp(16px,4.7vmin,56px);max-width:86%;line-height:1.08;overflow-wrap:anywhere}
#duelMS b{background:#071431;color:#ffde58;font-size:clamp(13px,2.8vmin,30px);padding:.28em .7em;transform:skew(-6deg);box-shadow:0 3px #0006}
#duelMS figure{position:relative;margin:0;height:min(34vh,35vw);aspect-ratio: .88;display:grid;place-items:center;background:linear-gradient(135deg,#152748,#081431);font-size:clamp(30px,10vmin,100px);border:4px solid white;box-shadow:0 6px #081431;border-radius:14%;overflow:hidden}
#duelMS img{position:absolute;width:100%;height:100%;object-fit:cover;object-position:50% 25%;inset:0}
#duelMS i{position:absolute;top:48%;left:50%;transform:translate(-50%,-50%) rotate(-9deg);color:#ffe651;font:italic 1000 12vmin/1 Arial;paint-order:stroke fill;-webkit-text-stroke:.09em #071431;text-shadow:0 .09em #071431;animation:checkMS .34s ease-out}
#duelMS footer{padding:2vh 0 max(2vh,env(safe-area-inset-bottom));font-size:clamp(10px,1.7vmin,15px)}
#duelMS a{color:#cbe7ff}#duelMS button{display:block;margin:1vh auto 0;background:linear-gradient(#fff076,#ffa911);color:#28172b;font-size:clamp(18px,3vmin,30px);font-weight:1000;width:min(320px,70%);padding:.42em;border:3px solid #081431;border-radius:12px;box-shadow:0 4px #b75300}
#result.msScore:not(:empty){top:42%;transform:translateY(-50%);background:linear-gradient(106deg,transparent 2%,var(--side) 24%,#07152afb 76%,transparent 98%);padding:1.5vh 0;color:white;font:1000 clamp(27px,6.5vmin,72px)/1.2 system-ui;letter-spacing:0;animation:checkMS .23s ease-out;z-index:5}
#result.msScore small{font:bold clamp(16px,3.5vmin,40px)/1.4 system-ui;letter-spacing:.05em}
#result.msFinal:not(:empty){top:50%;padding:6vh 0;font-size:clamp(32px,8.3vmin,94px);border-block:3px solid currentColor;background:radial-gradient(ellipse at 50% 100%,var(--side),#06122cfa 72%);box-shadow:0 0 0 100vh #02071e80}
#result.msFinal:before{display:block;content:attr(data-label);font:900 3vmin system-ui;letter-spacing:.18em;color:white;margin-bottom:1vh}
#duelMS[open]{position:fixed!important;inset:0!important;box-sizing:border-box;margin:0!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr);justify-items:stretch;align-items:stretch;background:#040c26;overflow:hidden;isolation:isolate}
#duelMS header,#duelMS footer{position:absolute;inset:0 0 auto;z-index:2;background:linear-gradient(#031332e8,transparent);padding: max(2vh,env(safe-area-inset-top)) 0 5vh;pointer-events:none}
#duelMS footer{inset:auto 0 0;padding:4vh 0 max(2vh,env(safe-area-inset-bottom));background:linear-gradient(transparent,#04102b 50%);pointer-events:auto}
#duelMS section{width:100%;max-width:none;height:100%;border:0;border-radius:0;padding:0;margin:0}
#duelMS article{position:relative;overflow:hidden;justify-content:flex-start;padding-top:12dvh}
#duelMS figure{position:absolute;inset:0;width:100%;height:100%;border:none;border-radius:0;box-shadow:none;background:transparent;font:italic 1000 min(27vw,39vh) Arial;color:#ffffff61;text-shadow:0 8px 0 #0d1b4659}
#duelMS figure:after{content:'';position:absolute;inset:0;background:linear-gradient(transparent 32%,#07113852 48%,#020924f2 74%);pointer-events:none}
#duelMS img{object-position:50% 22%;height:82%;mask-image:linear-gradient(black 60%,transparent)}
#duelMS article+article figure{clip-path:polygon(12% 0,100% 0,100% 100%,0 100%)}
#duelMS strong,#duelMS span,#duelMS b{position:relative;z-index:1}
#duelMS strong{position:absolute;bottom:32%;font:italic 1000 clamp(17px,min(4vw,6vh),74px)/1 system-ui;max-width:88%;text-shadow:0 4px #02071c,0 0 14px #02071c;paint-order:stroke fill;-webkit-text-stroke:.09em #02071c}
#duelMS span{position:absolute;top:70%;letter-spacing:.06em;font-size:clamp(11px,2.4vmin,26px);color:#ffdf69}
#duelMS b{border:2px solid #fff6ac;box-shadow:0 5px #02071c;animation:rankIn .48s ease-out}
#duelMS i{top:37%;z-index:2;isolation:isolate}
#duelMS i:before{position:absolute;content:'';inset:-35%;z-index:-1;background:repeating-conic-gradient(#ffbf17 0deg 7deg,#ff7623 8deg 15deg);clip-path:polygon(50% 0,59% 25%,84% 5%,76% 33%,100% 30%,83% 53%,100% 72%,73% 70%,80% 98%,53% 81%,34% 100%,28% 75%,0 85%,17% 54%,0 35%,26% 33%,22% 6%,42% 23%)}
#duelMS svg{width:92%;max-height:70%;margin-top:-23vh;filter:drop-shadow(0 6px 0 #031943)}
#duelMS section:after{content:'';position:absolute;inset:0;background:linear-gradient(96deg,transparent 49.45%,#fffcd2 49.65% 50.2%,#ffc02e 50.25% 50.6%,transparent 50.75%);pointer-events:none;animation:flair .55s ease-out}
@keyframes rankIn{from{opacity:0;translate:0 -8vh}to{opacity:1;translate:0 0}}
@keyframes flair{from{opacity:0;scale:2}to{opacity:1;scale:1}}
@media(max-height:500px){#duelMS footer{padding:0 0 1vh}#duelMS footer div{display:inline}#duelMS button{padding:.16em}#duelMS header{padding:1vh 0}#duelMS strong{bottom:33%}#duelMS span{top:68%}}

#duelMS article{padding:0;display:grid;grid-template-rows:9% 8% 40% 13% 5% 25%;grid-template-columns:100%;justify-items:center;gap:0}
#duelMS article b{grid-row:2;align-self:center;font-size:clamp(11px,2.8vmin,30px);line-height:1.1;padding:.24em .8em;animation:none}
#duelMS article figure{grid-row:3;position:relative;inset:auto;height:94%;width:100%;aspect-ratio:auto;overflow:hidden;align-self:end}
#duelMS article figure img{height:100%;object-fit:contain;object-position:center;mask-image:none}
#duelMS article figure:after{background:linear-gradient(transparent 90%,#02092466)}
#duelMS article svg{margin:0;height:100%;max-height:100%;position:absolute}
#duelMS article strong,#duelMS article span{position:static;align-self:center;text-align:center}
#duelMS article strong{grid-row:4;font-size:min(4vw,4.9vh);line-height:1.06;text-wrap:balance}
#duelMS article span{grid-row:5;font-size:min(2.7vw,2.4vh)}
#duelMS article+article figure{clip-path:none}
#duelMS article+article figure img{width:82%;left:10%;filter:drop-shadow(0 5px 12px #31052180)}
#duelMS .credits{min-height:1.4em}
@keyframes checkMS{from{opacity:.1;scale:.74}70%{scale:1.06}to{scale:1}}
`;
document.head.append(duelStyle);
const cacheMS=new Map();
let extraPhotos;
async function photoMS(i,attempt=0){
  if(attempt<2){
    if(!attempt&&portraitsMS[i])return portraitsMS[i];
    // Download the directory once, and only request this opponent's picture.
    try{
      extraPhotos??=fetch('./singles-photos.json?v=2').then(r=>r.json());
      const entry=(await extraPhotos)[i];
      if(entry){
        const [image,source]=entry.slice(attempt*2);
        if(image?.startsWith('https://')&&source?.startsWith('https://'))
          return ['',image.startsWith('https://extranet.bwf.sport/')?'BWF / Le Badiste':new URL(source).hostname.replace(/^www\./,''),'',image,source,attempt+1];
      }
    }catch{extraPhotos=null}
  }

  if(cacheMS.has(i))return cacheMS.get(i);
  const name=rosterMS[i].split('|')[0];
  if(/^\w /.test(name))return;
  // Accept only a player article with a documented free lead image.
  const json=async url=>(await fetch(url,{referrerPolicy:'no-referrer'})).json();
  try{
    const variants=[name,name+' (badminton)',name+' (badminton player)',name.split(' ').reverse().join(' ')];
    const wiki=await json('https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&prop=pageimages%7Cextracts&piprop=name&pilicense=free&exintro=1&explaintext=1&exlimit=4&titles='+encodeURIComponent(variants.join('|')));
    const page=Object.values(wiki.query.pages).find(p=>p.pageimage&&/badminton (player|athlete|competitor)|shuttler/i.test(p.extract||''));
    if(!page)return;
    const file=page.pageimage;
    const meta=await json('https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=url%7Cextmetadata&iiurlwidth=500&titles=File:'+encodeURIComponent(file));
    const info=Object.values(meta.query.pages)[0].imageinfo[0],m=info.extmetadata;
    const by=m.Artist.value.replace(/<[^>]*>/g,'').trim(),lic=m.LicenseUrl.value;
    if(!by||!/^https:\/\/creativecommons.org\//.test(lic)||!info.thumburl.startsWith('https://upload.wikimedia.org/'))return;
    const data=[file,by,lic,info.thumburl];cacheMS.set(i,data);return data;
  }catch{return}
}
let nextMS;
const photosReady=new Map();
function prepareMS(i){
  if(photosReady.has(i))return photosReady.get(i);
  const promise=(async()=>{
    let data=await photoMS(i);
    while(data){
      const url=data[3],urls=[url];
      if(url.includes('/commons/thumb/'))urls.push(url.replace('/commons/thumb/','/commons/').split('/').slice(0,-1).join('/'));
      for(const src of urls){
        const img=new Image();
        img.referrerPolicy='no-referrer';img.fetchPriority='high';
        const ok=await new Promise(resolve=>{
          img.onload=()=>resolve(true);img.onerror=()=>resolve(false);
          img.src=src;
        });
        if(ok){try{await img.decode()}catch{}return {img,data}}
      }
      if(!data[4])break;
      data=await photoMS(i,data[5]);
    }
  })().catch(()=>null);
  photosReady.set(i,promise);
  if(photosReady.size>5)photosReady.delete(photosReady.keys().next().value);
  promise.then(result=>{if(!result&&photosReady.get(i)===promise)photosReady.delete(i)});
  return promise;
}
function pickMS(){
  const pools=[[259,276,237,208,274,129,107,95,187,216,251,268,271,287,296,299],[254,92,84,60,53,54,75,72,74,93,68,79,81,90,96,98,104,117,131,141,150,163,170],[10,15,16,20,26,38,35,43,46,48,30],[3,4,6,8,11,12,13,14,17,22,24],[1,2,5,7,9]];
  const pool=pools[$('level').selectedIndex];
  nextMS={level:$('level').selectedIndex,i:pool[Math.floor(Math.random()*pool.length)]};
  prepareMS(nextMS.i);
}
$('level').addEventListener('change',pickMS);
function introMS(m){
  const world=m==='cup',rival=world?tour.profile():null;
  if(!world&&nextMS?.level!==$('level').selectedIndex)pickMS();
  const i=world?seedMS.get(rival.id):nextMS.i;
  if(!world)nextMS=null;
  const [name,country='']=rosterMS[i].split('|');
  const dlg=document.createElement('dialog');dlg.id='duelMS';
  dlg.innerHTML=`<header></header><section><article><b></b><figure><svg viewBox="0 0 320 330" aria-hidden="true"><g stroke="#071537" stroke-width="8" stroke-linejoin="round"><path fill="#10d7ff" d="M14 325l23-87 85-44h74l83 46 28 85"/><path fill="#fff" d="M48 240l109 47 119-49-73-39h-86z"/><path fill="#ed945a" d="M123 175v48l36 29 38-32v-53"/><path fill="#ffbd7e" d="M74 85l18 95 59 42h23l55-50 9-90Z"/><path fill="#112853" d="M85 146L47 69l34 6-9-35 67 5 56-36-3 29 63-9-15 38 28 4-39 72-20-56-97 12Z"/><path fill="#57faff" d="M72 96l166-10-1 24-158 10Z"/><path fill="white" d="M104 136l43 9-29 12zm104-5-38 14 29 8Z"/><path fill="none" d="M143 184l40-5"/></g><text x="136" y="317" font-size="46" fill="#fff">7</text></svg></figure><strong>あなた</strong><span>PLAYER 01</span></article><article><b></b><figure></figure><strong></strong><span></span></article><i>VS</i></section><footer><div>男子シングルス ｜ 2026.12.14 基準</div><div class="credits"></div><button>試合開始</button></footer>`;
  const [me,them]=dlg.querySelectorAll('article');
  dlg.querySelector('header').textContent=world?'ワールドカップ　'+stageName(tour.state.event):m==='quick'?'7点先取':'21点制';
  me.querySelector('b').textContent=world?'大会 '+tour.rank()+'位':'挑戦者';
  them.querySelector('b').textContent=world?'大会 '+rival.rank+'位':'世界 '+badgeMS(i)+'位';
  them.querySelector('strong').textContent=name;
  them.querySelector('span').textContent=[country,world?'世界 '+badgeMS(i)+'位':$('level').selectedOptions[0].textContent].filter(Boolean).join(' ／ ');
  const face=them.querySelector('figure');face.textContent=name.split(' ').map(x=>x[0]).slice(0,2).join('');
  document.body.append(dlg);dlg.showModal();
  prepareMS(i).then(result=>{
      if(!dlg.open||!result)return;
      const {img,data:[file,by,license,url,source]}=result;
      img.alt=name;
      face.replaceChildren(img);
      const credits=dlg.querySelector('.credits');
      function link(label,href){const a=document.createElement('a');a.href=href;a.textContent=label;a.target='_blank';a.rel='noopener noreferrer';credits.append(a)}
      if(source)link('写真掲載元　'+by,source);else link('写真 © '+by+'（トリミング）','https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(file));
      if(license)link(license.startsWith('https:')?' 利用条件':' CC '+license.toUpperCase().replaceAll('/',' '),license.startsWith('https:')?license:'https://creativecommons.org/licenses/'+license+'/');
  });
  dlg.onclose=()=>dlg.remove();
  dlg.querySelector('button').onclick=()=>{dlg.close();start(m);if(!world){cupRival=name;cpu.look=competitorLook(name);status()}};
}
function flashMS(winner,final=false,end=false){
  const el=$('result'),win=winner===0;
  const title=final?(end?(win?'🏆 あなたの勝利！':'あなたの敗北'):(win?'ゲーム獲得！':'相手がゲーム獲得')):(win?'あなたの得点':'相手の得点');
  const tally=final&&mode==='match'&&$('sets').selectedIndex?'　ゲーム '+games.join(' – '):'';
  notice(title,final?points.join(' – ')+tally:'');
  if(!final)messageUntil=clock+.78;
  el.classList.add('msScore');el.classList.toggle('msFinal',final);
  el.dataset.label=end?(win?'VICTORY':'DEFEAT'):'GAME';
  el.style.setProperty('--side',win?(final?'#996412':'#005fb7'):'#ab2541');
  el.style.color=win?(final?'#ffe567':'#baffff'):'#ffb8b3';
}

const cupKey='badminton.tour.v2';
let cup,cupStored,cupSaveFailed=false,cupConflict=false;
const cupConflictText='別のタブの新しい記録を残しました。このタブの進行は保存されていません。';
const cupNote=document.createElement('small');
cupNote.style.cssText='display:block;color:#fff4c2;font-size:12px;line-height:1.4';
const cupLabel=document.createElement('span');
cupLabel.textContent='ワールドカップ';
cupLabel.append(cupNote);
$('cupOpen').replaceChildren(cupLabel);
const planets=[
 ['月面','ルナ','低重力クリア','高く浮いた羽が落ちてから打とう','#83e5ff'],
 ['火星','イグニス','流星ダッシュ','途中から加速。早めに構えよう','#ff9667'],
 ['金星','ヴェール','陽炎カーブ','横に膨らんで戻る軌道を見よう','#ffd678'],
 ['海王星','ミスト','分身シャトル','半透明の羽は幻。白い羽を追おう','#739dff'],
 ['土星','リング','輪っか軌道','左右に揺れながら落ちてくる','#ffc888'],
 ['木星','タイタン','重力落下','急降下する前の高い打点を狙おう','#ff817c'],
 ['天王星','フロスト','時間凍結','一瞬だけ減速。光の輪を待とう','#59ffdc'],
 ['銀河核','ノヴァ','超新星','カーブと加速が同時に来る','#e4a1ff']
];
let planet=0,spaceTurn=0;
const spaceMode=()=>mode==='space';
const spaceButton=document.createElement('button');
spaceButton.hidden=true;spaceButton.id='spaceOpen';spaceButton.textContent='🪐 宇宙大会';
spaceButton.style.background='linear-gradient(115deg,#492580,#254a97)';
$('cupOpen').after(spaceButton);
const rankBox=document.createElement('div');
$('cupTitle').before(rankBox);
const titleEl=$('cupView').querySelector('h2');
const cupSaveNotice=document.createElement('p');
cupSaveNotice.setAttribute('role','status');
cupSaveNotice.style.color='#fff4c2';
cupSaveNotice.hidden=true;
$('cupTitle').after(cupSaveNotice);
function showCupNotice(message){
  cupSaveNotice.textContent=message;
  cupSaveNotice.hidden=!message;
}
function orbit(){
  return cup.orbit??={stage:0,score:[0,0],titles:0,defenses:0};
}
function spacePoint(winner){
  const o=orbit();o.score=points.slice();
  if(points[winner]>=7&&points[winner]-points[1-winner]>=2){
    const defense=o.stage===8;
    o.last=(winner?'敗北':'勝利')+'　'+planets[planet][1]+' 戦　'+points.join(' – ');
    if(!winner){
      if(defense)o.defenses++;
      else if(++o.stage===8)o.titles++;
    }else if(defense){o.stage=7;o.defenses=0}
    o.score=[0,0];
  }
  saveCup();
}
function showSpace(){
  if(!unlocked())return;
  const o=orbit(),stage=o.stage===8?o.defenses%8:o.stage;
  const [place,name,power,tip,color]=planets[stage];
  $('cupView').dataset.tour='space';
  titleEl.textContent='🪐 宇宙大会';
  rankBox.textContent='宇宙 '+[512,256,128,64,32,16,8,2,1][o.stage]+'位　'+(o.stage===8?'王座防衛 '+o.defenses+'回':'第 '+(stage+1)+' / 8 戦');
  $('cupTitle').textContent=o.last||'7点先取（6-6以降は2点差） ／ 負けても同じ相手に再挑戦';
  $('cupPath').replaceChildren();
  const card=document.createElement('section');
  card.style.cssText='display:block;width:100%;padding:18px;border-radius:15px;background:radial-gradient(circle at 95% 0%,'+color+'55,transparent 58%),#0d1030;border:1px solid '+color;
  card.innerHTML='<small>'+place+'</small><h2 style="color:'+color+'">'+name+'</h2><strong>'+power+'</strong><p>'+tip+'</p>';
  const track=document.createElement('footer');
  track.style.cssText='display:flex;gap:5px';
  planets.forEach((v,i)=>{
    const dot=document.createElement('b');
    dot.style.cssText='flex:1;border-radius:6px;height:7px;background:'+(i<o.stage?v[4]:i===stage?'white':'#414567');
    track.append(dot);
  });
  card.append(track);$('cupPath').append(card);
  if($('cupStorage'))$('cupStorage').hidden=true;
  $('cupPlay').textContent=o.score.some(Boolean)?'続きから　'+o.score.join(' – '):o.stage===8?'王座を守る':'対戦する';
  showCupNotice(cupConflict?cupConflictText:cupSaveFailed?'このブラウザに保存できません':'');
  if(lastImpact)reviewShortcut($('cupView'));
  $('cupView').showModal();
}
spaceButton.onclick=()=>{if(!readLatestCup())return;refreshCupLabel();showSpace()};
function spaceSky(random){
  const color=planets[planet][4];
  ctx.fillStyle=gradient(0,H,'#020419','#161033','#06091e');ctx.fillRect(0,0,W,H);
  glow(W*.23,H*.34,W*.56,color+'42');
  glow(W*.94,H*.4,W*.5,venues[venue][2]+'99');
  for(let i=0;i<480;i++){
    const x=random()*W,y=random()*H;
    oval(x,y,random()*1.2+.2,1,i%3?'#cddfff88':'white');
    if(i%25===0)glow(x,y,9,color);
  }
  const r=Math.min(W,H)*.112;
  ctx.save();ctx.translate(W*(venue%2?.81:.19),H*.137);ctx.rotate(-.28);
  glow(0,0,r*1.6,color+'aa');
  const g=ctx.createRadialGradient(-r*.52,-r*.52,0,0,0,r);
  g.addColorStop(0,'#fff');g.addColorStop(.38,color);g.addColorStop(1,'#100d32');
  oval(0,0,r,r,g);
  for(let i=0;i<4;i++){
    ctx.beginPath();ctx.ellipse(0,0,r*(1.45+i*.08),r*.24,0,-.88,Math.PI+.88);
    ctx.strokeStyle=i%2?color+'70':'#ffffffa8';ctx.lineWidth=2;ctx.stroke();
  }
  ctx.restore();
  lettering(planets[planet][0],W*.5,H*.145,Math.min(W*.04,21),color);
}
// Keep the badminton save independent from table tennis, sharing only the tour rules.
let tour,playerStyle='',cupStage='';
const badmintonStyles=['速攻型','前後に揺さぶる型','守備型','速攻型','守備型','前後に揺さぶる型','万能型'];
function unlocked(){
  return !!tour&&(tour.rank()===1||tour.state.bestRank===1||tour.state.honors.legacyChampion||tour.state.honors.firstMatches>0);
}
function migrateCup(old){
  const career=TableCareer.create();
  const s=career.state,me=s.players[0];
  const record=old?.career;
  me.wins=record?.wins??old?.history?.filter(r=>r.score?.[0]===7).length??0;
  me.titles=record?.titles??(old?.ended&&old.score?.[0]===7?1:0);
  me.losses=old?.ended&&old.score?.[1]===7?1:0;
  // The strongest CPU in the previous 16-country ranking had a rating of 1234.
  if(record?.rating>=1234){
    me.elo=Math.max(...s.players.map(p=>p.elo))+1;
    s.honors.legacyChampion=true;
  }else if(Number.isFinite(record?.rating)){
    me.elo=clamp(record.rating,900,1233);
    if(record.before===1)s.honors.legacyChampion=true;
  }
  s.bestRank=career.rank();
  if(s.honors.legacyChampion)s.bestRank=1;
  const next={state:s,orbit:old?.orbit,score:[0,0]};
  if(old&&!old.ended&&old.teams?.[1]&&(old.started||old.history?.length||old.score?.some(Boolean))){
    const e=career.ensure();
    s.players[e.opponent].country=old.teams[1];
    next.score=old.score.slice();
    next.started=true;
  }
  return next;
}
function restoreTour(){
  if(tour)return true;
  if(!window.TableCareer)return false;
  let raw;
  try{raw=localStorage.getItem(cupKey)}catch{cupSaveFailed=true}
  try{
    cup=raw?JSON.parse(raw):migrateCup(JSON.parse(localStorage.getItem('badminton.cup.v1')));
    tour=TableCareer.create(cup.state);
    cup.state=tour.state;
  }catch{
    if(raw)return false;
    cup=migrateCup();tour=TableCareer.create(cup.state);cup.state=tour.state;
  }
  rosterForTour(tour);cupStored=raw;
  return true;
}
// Only adopt updates when opening or confirming the tournament menu, never mid-match.
function readLatestCup(){
  if(!restoreTour())return false;
  try{
    const raw=localStorage.getItem(cupKey);
    if(raw===cupStored&&!cupConflict)return 'same';
    const next=raw?JSON.parse(raw):migrateCup(JSON.parse(localStorage.getItem('badminton.cup.v1')));
    const latest=TableCareer.create(next.state);
    rosterForTour(latest);next.state=latest.state;
    cup=next;tour=latest;cupStored=raw;cupConflict=cupSaveFailed=false;
    return 'updated';
  }catch{cupSaveFailed=true;return false}
}
function refreshCupLabel(){
  spaceButton.hidden=true;
  if(!restoreTour()){cupNote.textContent='順位を読み込めません';return}
  spaceButton.hidden=!unlocked();
  spaceButton.textContent='🪐 宇宙大会'+(cup.orbit?' ／ '+(cup.orbit.stage===8?'王座防衛':(cup.orbit.stage+1)+'戦目'):'');
  cupNote.textContent=cupConflict?'別のタブの記録を優先しました':cupSaveFailed?'保存できませんでした':'世界 '+tour.rank()+'位'+(cup.started?'　続きから '+cup.score.join(' – '):'');
}
function saveCup(){
  if(cupConflict)return false;
  try{
    const latest=localStorage.getItem(cupKey);
    // The initial read may have failed (e.g. storage blocked); never write over it.
    if(cupStored===undefined||latest!==cupStored){
      cupConflict=cupStored!==undefined;
      cupSaveFailed=true;
      return false;
    }
    const raw=JSON.stringify(cup);
    localStorage.setItem(cupKey,raw);cupStored=raw;cupSaveFailed=false;
    return true;
  }catch{cupSaveFailed=true;return false}
}
function stageName(e){
  if(e.phase==='groups')return '予選 '+(e.played.length+1)+' / 3';
  if(e.phase==='repechage')return '敗者復活戦';
  if(e.phase==='knockout')return ['準々決勝','準決勝','決勝'][e.round];
  return e.phase==='title'?'王座挑戦戦':'王座防衛戦';
}
function recordCupPoint(winner){
  cup.score=points.slice();
  if(points[winner]>=7&&points[winner]-points[1-winner]>=2){
    const before=tour.rank(),me=tour.state.players[0],rating=me.elo;
    const wasOpen=unlocked();
    tour.submit(winner===0);
    cup.last={before,after:tour.rank(),delta:Math.round(me.elo-rating),score:points.slice(),
      opened:!wasOpen&&unlocked(),won:winner===0,champion:!tour.state.event&&!winner};
    cup.started=false;cup.score=[0,0];
  }
  saveCup();
}
function animateRanking(list,from,to){
  const me=list.children[to-1],first=list.firstElementChild;
  const y=i=>list.children[i-1].offsetTop-first.offsetTop;
  const center=i=>clamp(y(i)-(list.clientHeight-me.offsetHeight)/2,0,list.scrollHeight-list.clientHeight);
  const start=center(from),end=center(to),offset=y(from)-y(to);
  me.style.position='relative';me.style.zIndex=1;
  const number=me.firstElementChild;
  const moved=[];
  for(let i=Math.min(from,to);i<=Math.max(from,to);i++){
    if(i!==to)moved.push([list.children[i-1],Math.sign(to-from)*me.offsetHeight]);
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const begin=performance.now();
  let skip=reduced;
  list.addEventListener('pointerdown',()=>skip=true,{once:true});
  list.addEventListener('wheel',()=>skip=true,{once:true});
  function frame(now){
    if(!list.isConnected)return;
    if(!list.closest('details').open)skip=true;
    const ms=now-begin;
    const ease=x=>x*x*(3-2*x);
    const pan=ease(clamp(ms/450,0,1));
    const t=skip?1:ease(clamp((ms-660)/850,0,1));
    if(!skip||reduced)list.scrollTop=start*pan+(end-start)*t;
    me.style.transform='translateY('+offset*(1-t)+'px)';
    for(const [row,d] of moved)row.style.transform='translateY('+d*(1-t)+'px)';
    number.textContent=Math.round(from+(to-from)*t)+'位';
    me.style.background=from===to?'#106c72':to<from?'#087550':'#943d45';
    if(t<1)requestAnimationFrame(frame);
    else if(!skip)me.animate([{boxShadow:'inset 0 0 0 2px #ffe794'},{boxShadow:'none'}],{duration:850});
  }
  frame(begin);
}
function showRank(profile,animate){
  const s=tour.state,me=s.players[0],rank=tour.rank();
  rankBox.innerHTML=`<div style="padding:13px;background:linear-gradient(120deg,#113e63,#141933);border-radius:14px">
    <small>シーズン ${s.season}　世界ランキング ／ 300人</small>
    <div style="color:#ffdf82;font-size:25px;font-weight:900">世界 ${rank}位　<small style="font-size:14px">${TableCareer.titleFor(rank)}</small></div>
    <small>最高 ${s.bestRank}位　${me.wins}勝 ${me.losses}敗　🏆 ${me.titles}回　レート ${Math.round(me.elo)}</small>
    <details style="margin-top:8px"><summary style="padding:8px 0;color:#8de7ff;cursor:pointer">全選手の順位を見る</summary>
    <ol style="max-height:29vh;overflow:auto;overscroll-behavior:contain;list-style:none;margin:0;padding:0;font-size:13px"></ol></details></div>`;
  const details=rankBox.querySelector('details'),list=details.querySelector('ol');
  details.ontoggle=()=>{
    if(!details.open||list.childElementCount)return;
    tour.ranking().forEach((p,i)=>{
      const row=document.createElement('li');
      row.style.cssText='display:grid;grid-template-columns:48px 1fr auto;gap:4px;padding:9px 4px;border-bottom:1px solid #ffffff1a';
      if(!p.id)row.style.background='#106c72';
      if(p.id===profile.id)row.style.color='#ffd481';
      for(const value of [(i+1)+'位',[p.name,p.country].filter(Boolean).join(' ／ '),Math.round(p.elo)]){
        const cell=document.createElement('span');cell.textContent=value;row.append(cell)
      }
      list.append(row);
    });
    if(animate&&cup.last){
      animateRanking(list,cup.last.before,rank);
      return;
    }
    list.scrollTop=list.children[rank-1].offsetTop-list.firstChild.offsetTop-list.clientHeight*.42;
  };
  if(animate)details.open=true;
  const result=cup.last;
  if(result&&!cup.started){
    const change=document.createElement('p');
    change.style.cssText='margin:9px 0;color:'+(result.won?'#92ffda':'#ffb5a2');
    change.textContent=(result.champion?'🏆 優勝':result.won?'勝利':'敗北')+' '+result.score.join(' – ')+'　'+result.before+'位 → '+result.after+'位　'+(result.delta>0?'+':'')+result.delta;
    if(result.opened)change.textContent+='　🪐 宇宙大会 解放！';
    rankBox.append(change);
  }
}
function showCup(animate=false){
  const e=tour.ensure(),profile=tour.profile();
  prepareMS(seedMS.get(profile.id));
  $('cupView').dataset.tour='world';titleEl.textContent='ワールドカップ';showRank(profile,animate);
  $('cupTitle').textContent=e.name+'　'+(e.id===-1?'':stageName(e)+'　')+e.wins+'勝 '+e.losses+'敗';
  const path=$('cupPath');path.replaceChildren();
  const row=document.createElement('div');row.className='current';
  for(const v of ['世界'+profile.rank+'位',[profile.name,profile.city].filter(Boolean).join(' ／ '),badmintonStyles[profile.styleId]]){
    const cell=document.createElement('span');cell.textContent=v;row.append(cell);
  }
  path.append(row);
  const info=document.createElement('p');
  info.style.margin='9px 0';
  info.textContent=cupSaveFailed?'保存できません。閉じると進捗が失われます':unlocked()?'🪐 宇宙大会 解放済み　連続防衛 '+tour.state.honors.defenseStreak+'回':'上位3人で王座に挑戦。世界1位で宇宙大会を解放！';
  path.append(info);
  $('cupPlay').textContent=cup.started?'続きから　'+cup.score.join(' – '):'次の試合へ ／ 7点先取（6-6以降は2点差）';
  if(lastImpact)reviewShortcut($('cupView'));
  $('cupView').showModal();
  showCupNotice(cupConflict?cupConflictText:'');
  if(animate)$('cupView').scrollTop=0;
}
$('cupOpen').onclick=()=>{if(readLatestCup())showCup();else cupNote.textContent='順位を読み込めません'};
$('cupClose').onclick=()=>$('cupView').close();
$('cupPlay').onclick=()=>{
  const space=$('cupView').dataset.tour==='space';
  const latest=readLatestCup();
  if(!latest){
    showCupNotice('記録を読み込めません。ページを開き直してから試してください。');
    return;
  }
  if(latest==='updated'){
    if(space&&unlocked())showSpace();else showCup();
    showCupNotice('別のタブの最新記録を読み込みました。表示を確認して、もう一度押してください。');
    return;
  }
  if(space&&!unlocked())return;
  const wasStarted=cup.started;
  if(!space)cup.started=true;
  if(!saveCup()){
    if(!space)cup.started=wasStarted;
    showCupNotice(cupConflict?cupConflictText:'記録を保存できません。もう一度試してください。');
    return;
  }
  $('cupView').close();
  if(space)start('space');else introMS('cup');
};
const opponents=[
  // 序盤からコースを読んで動き、左右への打ち分けだけで簡単に抜かれない守備力にする。
  {delay:.23,pace:3.65,look:.24,smash:.11,accuracy:.48,tempo:1.07},
  {delay:.20,pace:3.95,look:.27,smash:.22,accuracy:.63,tempo:1.01},
  {delay:.17,pace:4.28,look:.30,smash:.33,accuracy:.73,tempo:.98},
  {delay:.135,pace:4.68,look:.33,smash:.44,accuracy:.83,tempo:.94},
  {delay:.10,pace:5.12,look:.37,smash:.62,accuracy:.94,tempo:.88}
];
// Remember only shots seen from the court. A change of pace opens the back court.
let pressure=0,guardX=0,cpuRun=0,trickIntroUsed=false,trickShotCount=0;
function attackChance(skill,style){
  return Math.min(.94,skill.smash+(style==='速攻型'?.12:0)+
    (cpuRun ? .43-Math.min(.24,(cpuRun-1)*.08) : .12));
}
// Choose the target before launch. Leave contact, net and line calls to physics.
function lineAttempt(type,x,z,skill){
  const matchCall=competitive()&&mode!=='online';
  const base=matchCall?(type==='クリア'?.43:type==='ドロップ'?.23:.18):(type==='クリア'?.32:type==='ドロップ'?.16:.13);
  if(Math.random()>base*(.5+skill.accuracy*.7))return [x,z];
  const offset=(Math.random()<(matchCall?.22:.21)-.1*skill.accuracy?1:-1)*rand(.002,matchCall?.070:.046);
  if(type==='クリア'&&Math.random()<.76)return [clamp(x,-2.55,2.55),6.725+offset];
  return [(x<0?-1:1)*(2.615+offset),Math.min(z,6.61)];
}
function chaseShuttle(old,dt){
  const skill=opponents[difficulty];
  const style=mode==='cup'?playerStyle:'';
  anticipation+=dt;
  if(anticipation<=skill.delay*(1-pressure*.35))return;
  if(competitive()&&!flight.observed&&dt>0){
    flight.observed=true;
    const vy=(ball.y-old.y)/dt-5*dt;
    const vz=(ball.z-old.z)/dt;
    flight.driven=vy<-.9&&vz< -4;
    if(flight.driven){
      pressure=Math.min(1,pressure+.38);
      guardX=clamp(ball.x+(ball.x-old.x)*.09/dt,-2.25,2.25);
    }else pressure*=.28;
  }
  if(competitive()&&(flight.leave||readsOut(old,dt,skill))){
    const {x,z}=flight.estimate;
    const sign=x>=0?1:-1;
    move(cpu,clamp(x-sign*.79,-2.8,2.8),clamp(z+.28,-6.6,-.55),skill.pace,dt);
    if(ball.z<-.22){flight.leave=true;flight.call??=quip("leave");flight.taunt??=clock}
    return;
  }
  // On fast drives, meet the shuttle at the current depth instead of chasing past it.
  const vz=(ball.z-old.z)/Math.max(.001,dt);
  const intercept=(cpu.z-ball.z)/vz;
  const lead=difficulty>=1&&vz< -7&&intercept>=0
    ?Math.min(skill.look,intercept):skill.look;
  const look=(flight.driven?Math.min(.23,Math.max(0,intercept)):lead)/Math.max(.001,dt);
  move(cpu,clamp(ball.x+(ball.x-old.x)*look,-2.8,2.8),
    clamp(ball.z+(ball.z-old.z)*look,-6.55,-.4),skill.pace*(style==='守備型'?1.08:1),dt);
  if(!competitive()||ball.z>=-.25||ball.y<=.35||ball.y>=2.65||
     !canReach(cpu,ball,1.02))return;
  deep=.72*deep+.28*Math.abs(ball.z)/6.7;
  // Cushion a fast descending shot instead of always lifting it back.
  if(flight.driven&&ball.y<1.85&&ball.z<-.85&&
      Math.random()<.13+.28*skill.accuracy+.62*pressure){
    const lane=(p.x>0?-1:1)*rand(.28,.85+skill.accuracy);
    shot('ドロップ',lane,rand(1.48,2.18),1,true);
    return;
  }
  const attack=ball.y>(cpuRun?1.98:2.08)&&Math.random()<attackChance(skill,style);
  const progress=clamp(Math.max(...points)/(mode==='match'?20:6)+.12*(games[0]+games[1]),0,1);
  const danger=clamp(.12*difficulty+progress*(.45+.06*difficulty)+Math.min(.15,.03*cpuRun),0,1);
  const open=Math.abs(p.x)<.16?(Math.random()<.5?-1:1):-Math.sign(p.x);
  const aimAway=Math.random()<skill.accuracy*(.58+.42*danger);
  const clear=style==='前後に揺さぶる型'?p.z<3.5:aimAway?p.z<3.4:Math.random()<.5;
  const type=clear?'クリア':'ドロップ';
  const x=aimAway?open*rand(.72+danger,1.64+.91*danger):rand(-2.9,2.9);
  const z=clear?rand(4.85+danger,aimAway?6.55:7.1):rand(1.33-.52*danger,2.18-.6*danger);
  const spread=.19+.49*(1-skill.accuracy)+.18*Math.hypot(cpu.x-ball.x,cpu.z-ball.z);
  const [tx,tz]=lineAttempt(type,clamp(x+rand(-spread,spread),-3.5,3.5),z+rand(-spread,spread),skill);
  // Only show off when the shuttle is comfortably reachable; high incoming lobs are a good chance to do it.
  const comfortable=Math.hypot(cpu.x-ball.x,cpu.z-ball.z)<1.65&&ball.y>.92;
  const earlyBonus=difficulty<=1?.24:0;
  const lobBonus=ball.y>1.75?.30:0;
  // Trick shots stay frequent when the CPU is clearly in control, but do not replace its real attack game.
  const showboat=(rallyHits>=2&&comfortable&&Math.random()<Math.min(.94,([.72,.62,.50,.38,.28][difficulty]??.28)+earlyBonus+lobBonus));
  if(showboat){
    trickShotCount++;
    const trickKind=['spin-frontback','spin-frontback','fake-smash','behind-back','high-lob'][Math.floor(Math.random()*5)];
    cpu.trick={kind:trickKind,start:clock};
    if(trickKind==='high-lob'){
      shot('クリア',clamp(tx*.55,-2.2,2.2),7.35,1);
      flight.T=2.48;
    }else if(trickKind==='spin-frontback'){
      shot('クリア',clamp(-tx,-3.1,3.1),clamp(tz,4.9,6.8),1);
    }else{
      shot('ドロップ',clamp(tx*.72,-2.35,2.35),clamp(tz,1.35,2.75),1);
    }
    flight.trickMove=trickKind;
    flight.trickStart=clock;
    flight.jibe=trickKind==='high-lob'?'上いくで〜！めっちゃ高くな！':trickKind==='spin-frontback'?['はい後ろ〜！ほら、まえ〜！','後ろ！前！まだ逆いくで〜！','そっちちゃうで、後ろや〜！','前向いた！と思ったら後ろ〜！'][Math.floor(Math.random()*4)]:quip('trick');
    return;
  }
  if(attack) {
    const farSide=p.x>0?-1:p.x<0?1:(Math.random()<.5?-1:1);
    const farLane=farSide*rand(1.55,2.38);
    const centerLane=rand(-.58,.58);
    const nearLane=clamp(p.x+rand(-.48,.48),-2.35,2.35);
    const farChance=[.42,.49,.56,.64,.72][difficulty]??.56;
    const centerChance=[.20,.20,.19,.18,.16][difficulty]??.19;
    const roll=Math.random();
    let x=roll<farChance?farLane:roll<farChance+centerChance?centerLane:nearLane;
    const laneError=[.34,.29,.24,.18,.13][difficulty]??.24;
    x=clamp(x+rand(-laneError,laneError),-2.55,2.55);
    const deepChance=clamp(.50+(p.z-3.6)*.15+(difficulty-2)*.045,.16,.84);
    const deepShot=Math.random()<deepChance;
    const z=deepShot?rand(4.85,6.48):rand(1.85,3.65);
    shot('スマッシュ',x,clamp(z,1.75,6.55),1);
  }else shot(type,tx,tz,1);
  // Early opponents also show off with a taunt after the rally.
  if(difficulty<=1&&points[0]+points[1]<=2&&rallyHits>=2&&!trickIntroUsed&&Math.random()<.72){
    trickIntroUsed=true;flight.trickIntro=true;flight.pose=4+Math.floor(Math.random()*4);
    flight.speaker=1;flight.taunt=clock;flight.jibe=quip('trick');
  }
}

function status(){
  reviewControl();
  $('result').classList.toggle('matchPoint',competitive());
  $('pause').hidden=mode==='menu';
  $('settings').hidden=mode!=='practice';
  const board=$('score');
  board.classList.toggle('stadium-score',competitive());
  if(competitive()){
    const target=spaceMode()?planets[planet][0]+' ／ 7点先取':mode==='cup'?cupStage+' ／ 世界'+tour.rank()+'位':
      mode==='online'?'オンライン ／ 7点先取（6-6以降は2点差）':
      mode==='quick'?'7点先取（6-6以降は2点差） ／ Lv.'+(difficulty+1):'21点制　ゲーム '+games.join(' – ');
    const tense=mode==='match'&&Math.min(...points)>=20;
    const caption=tense&&points[0]===points[1]?'デュース':target;stadiumCaption=caption;
    board.innerHTML='<small>'+caption+'</small>'+
      ['あなた','相手'].map((name,i)=>'<div><span>'+name+(form.hot(i,clock)?' 🔥':'')+'</span><b>'+points[i]+'</b></div>').join('');
    board.querySelectorAll('span')[1].textContent=mode==='online'?badmintonNet.opponent:cupRival;
  }else{
    board.textContent=mode==='lesson'?'操作練習　'+(step+1)+' / '+lessons.length:mode==='practice'?$('drill').value+' ／ '+locationName():'BADMINTON　／　SINGLES';
  }
}
let cupRival='';
function menu(){
  pickMS();
  armed=false;if(review.open)closeReview();
  refreshCupLabel();
  if(mode==='online')badmintonNet.close();
  retrieval=null;burst=null;mode='menu';phase='';gesture=null;ball=null;notice();$('hint').hidden=true;$('panel').hidden=false;$('back').hidden=true;status()}
function finishLesson(){wait=Infinity;if(window.GameTutorial?.training){step===lessons.length?window.GameTutorial.finish():window.GameTutorial.leave();return}try{localStorage.setItem(key,'1')}catch{}menu()}
function start(m,room){lastImpact=null;armed=false;cupRival='相手';pressure=guardX=0;trickIntroUsed=false;if(m==='space'&&!unlocked())return;window.MiniQuality?.start({restart:true,tutorial:m==='lesson'||m==='practice'});form.reset();changeVenue(room);mode=m;step=0;rallyHits=rallyTime=0;scorePulse=null;resetAthlete(p,true);resetAthlete(cpu,true);points=[0,0];games=[0,0];deep=.5;feedIndex=0;marks=[];arena=null;cpu.x=p.x=0;cpu.z=-3.5;p.z=3.6;difficulty=$('level').selectedIndex;
if(m==='space'){
  const o=orbit();planet=o.stage===8?o.defenses%8:o.stage;spaceTurn=0;
  difficulty=o.stage===8?4:Math.min(4,2+Math.floor(planet/3));
  cupRival=planets[planet][1];points=o.score.slice();
}
if(m==='cup'){
  const profile=tour.profile();
  cupStage=stageName(tour.state.event);
  cupRival=profile.name;
  playerStyle=badmintonStyles[profile.styleId];
  difficulty=profile.strength<.39?1:profile.strength<.64?2:profile.strength<.86?3:4;
  points=cup.score.slice();
}
cpu.look=competitorLook(m==='online'?String(badmintonNet.opponent):cupRival);
$('panel').hidden=true;$('back').hidden=false;$('back').textContent=m==='lesson'?'スキップ':'メニュー';$('hint').hidden=m==='practice';feed()}
$('back').onclick=()=>mode==='lesson'?finishLesson():menu();
for(const [id,m] of [['again','lesson'],['quick','quick'],['match','match']])$(id).onclick=()=>m==='lesson'?start(m):introMS(m);
function boot(){if(window.GameTutorial?.training)start('lesson');else menu()}
function later(seconds,fn){phase='wait';wait=seconds;after=fn}
function desired(){return mode==='lesson'?lessons[step].type:$('drill').value}
// Keep the smash practice cue open long enough to finish the swipe it teaches.
function freePractice(){
  return mode==='practice'&&desired()==='自由に打つ';
}
function smashPractice(){return mode==='practice'&&desired()==='スマッシュ'}
function smashPracticeCue(){return smashPractice()&&ready&&ball.y>=2.15}
function launch(from,x,z,T,side,type){
  if(competitive()){
    if(type==='feed'){rallyHits=1;rallyTime=0;resetAthlete(p);resetAthlete(cpu)}
    else {rallyHits++;const hitter=side?cpu:p;hitter.exertion=(hitter.exertion||0)+(type==='スマッシュ'?.65:.24)}
  }
  ball={...from};flight={from:{...from},x,z,T,side,type};
  elapsed=0;trail=[];phase='fly';ready=false;anticipation=0;
  if(type==='スマッシュ'&&from.y>=jumpHeight){
    const hitter=side?cpu:p;
    hitter.takeoff=clock;
    flight.jump=true;
    phase='leap';
  }
}
function liftOf(a){
  const t=(clock-(a.takeoff??-10))/.51;
  return t>=0&&t<1?2.48*t*(1-t):0;
}
function defendSmash(){
  return phase==='fly'&&flight.side===1&&flight.type==='スマッシュ';
}
function position(t){
  const f=flight,u=t/f.T,power=f.power;
  let k=(1-Math.exp(-1.45*t))/(1-Math.exp(-1.45*f.T));
  if(power===1||power===7)k=.42*k+.58*u*u;
  let x=f.from.x+(f.x-f.from.x)*k;
  if(power===2||power===7)x+=(f.x>0?-1:1)*1.25*Math.sin(Math.PI*u);
  if(power===4)x+=.69*Math.sin(2*Math.PI*u);
  if(f.block){
    // Meet the tape just above net height, then fall quickly on the far side.
    const v=u<f.cross?1-u/f.cross:(u-f.cross)/(1-f.cross);
    const y=f.peak+(u<f.cross?f.from.y-f.peak:-f.peak)*v*v;
    return {x,z:f.from.z+(f.z-f.from.z)*k,y};
  }
  const lift=power===0?6.6:power===5?5.2+2.2*u:5;
  return {x,z:f.from.z+(f.z-f.from.z)*k,y:f.from.y*(1-u)+lift*t*(f.T-t)};
}
// Match the net-crossing time to the same horizontal drag used by position().
function keepLow(){
  const {from,z,T}=flight;
  flight.block=true;
  flight.cross=-Math.log(1+from.z/(z-from.z)*(1-Math.exp(-1.45*T)))/(1.45*T);
  flight.peak=rand(1.61,1.74);
  $('hint').textContent='低い球は上へ';
}
function feed(){
  cpuRun=0;
  p.takeoff=cpu.takeoff=undefined;p.lastRun=undefined;
  retrieval=null;
  burst=null;
  notice();
  aim=null;
  status();
  if(mode==='online'){badmintonNet.serve();return}
  if(mode==='practice'){
    const [x,z]=practiceCourse();
    aim=practiceTarget();
    // Allow a full diagonal recovery between successive corners.
    const duration=smashPractice()?2.05:freePractice()?1.85:1.65;
    const travel=Math.hypot(x-p.x,z-.25-p.z);
    launch({x:0,z:-7.08,y:1.6},x,z,duration,1,'feed');
    flight.rate=Number($('speed').value);
    flight.footSpeed=Math.max(4.4,travel*flight.rate/(duration-.42));
    return;
  }
  if(mode==='lesson'){
    const drill=lessons[step];
    window.GameTutorial?.cue(drill.hint,step+1,lessons.length);
    $('hint').textContent=drill.zone?drill.hint:drill.course?'指をつけたまま、黄色の的に合わせよう':drill.receive?'相手のジャンプスマッシュを返そう':
      drill.jump?'同じ下払いで、羽が高いうちに打つ':
      drill.type==='スマッシュ'?'羽が下がってから地上で打つ':drill.hint;
    if(drill.receive){
      cpu.x=0;cpu.z=-3.5;p.x=.49;p.z=3.6;
      cpu.contact={x:0,z:cpu.z,y:2.62};
      launch(cpu.contact,0,4.4,.48,1,'スマッシュ');
    }else{
      launch({x:0,z:-4,y:1.6},0,3.6,drill.jump?2.05:1.65,1,'feed');
    }
    return;
  }
  $('hint').textContent=competitive()?'':'光の輪でスワイプ';
  cpu.x=guardX*pressure*.52;cpu.z=-3.5+pressure*.8;
  if(pressure>.54&&Math.random()<Math.min(.93,.38+.46*pressure+.035*difficulty)){
    launch({x:cpu.x,z:cpu.z,y:1.12},rand(-1.35,1.35),rand(2.2,2.9),1.32,1,'feed');
    keepLow();
    pressure*=.96;
    return;
  }
  launch({x:cpu.x,z:cpu.z,y:1.6},rand(-1.6,1.6),rand(2.8,5),1.65,1,'feed');
}
function move(person,x,z,speed,dt){let dx=x-person.x,dz=z-person.z,r=Math.hypot(dx,dz),f=Math.min(1,speed*dt/(r||1));if(person===p&&r*f>dt*1.2)p.lastRun=clock;person.x+=dx*f;person.z+=dz*f;person.dx=(person.dx||0)+dx*f;person.dz=(person.dz||0)+dz*f}
function miss(msg){
  gesture=null;
  ready=false;
  if(mode==='practice')return;
  if(msg)notice(msg);
  later(.8,feed);
}
function showOnlineResult(winner){
  const won=winner===0;
  const accent=won?'#ffdd75':'#ff9e94';
  const dialog=document.createElement('dialog');
  dialog.className='competition';
  dialog.id='onlineResult';
  dialog.setAttribute('aria-labelledby','onlineOutcome');
  dialog.style.cssText='text-align:center;border-color:'+accent+';padding:clamp(12px,3vh,26px);box-shadow:0 16px 64px #0009';
  dialog.innerHTML=`
    <div style="font-size:13px;color:#c4d7f2;letter-spacing:.13em">オンライン対戦 ／ 試合終了</div>
    <h2 id="onlineOutcome" style="margin:1.5vh 0;color:${accent};font-size:clamp(26px,6vmin,40px)">${won?'あなたの勝利！':'あなたの敗北'}</h2>
    <div style="display:grid;grid-template-columns:1fr auto 1fr;align-items:center;padding:10px;background:#040d22aa;border-radius:12px;overflow-wrap:anywhere">
      <strong>あなた</strong><span></span><strong dir="auto" data-rival></strong>
      <b style="font-size:clamp(36px,9vmin,60px);color:#6beaff">${points[0]}</b>
      <span>–</span><b style="font-size:clamp(36px,9vmin,60px);color:#ffac96">${points[1]}</b>
    </div>
    <button type="button" style="background:#165891;font-weight:bold;min-height:48px">メニューへ戻る</button>`;
  dialog.querySelector('[data-rival]').textContent=badmintonNet.opponent;
  document.body.append(dialog);
  dialog.querySelector('button').onclick=()=>dialog.close();
  dialog.onclose=()=>{dialog.remove();menu()};
  notice();
  wait=Infinity;
  if(lastImpact)reviewShortcut(dialog);
  dialog.showModal();
}
const quips={
  boast:['はい、いただき！','今のはもらったな','見た？ この一球！','線審も味方やで','もう点入れとこか','何回見ても同じやろ','決まったな〜！','勝負あったな！','先にガッツポーズしとこ','今の返せると思った？','余裕ありすぎて困るわ','まだウォーミングアップやで','そこ空いてるの見えてたで','一歩遅かったな〜','拍手の準備しといて！'],
  humbled:['うそやろー！','さっきの忘れて…','もう一回見よ？','喜んで損した…','何ミリやねん！','今の顔、見た？','黙っとけばよかった…','穴があったら入りたい','え、今の入ってるん？','ガッツポーズ早すぎた','ちょっと待って今のなし！','静かにリプレイ見よか','今のは計算外やって！'],
  comeback:['さっき何て言うた？','もう一回煽ってみ？','そのポーズ、もう一回！','点、こっちやで〜','喜ぶの早すぎやろ','急に静かやな？','ビデオもっかい見る？','その笑顔どこいった？','線、正直やな〜','さっきの元気は？','今度はこっちが拍手やな','口よりラケット動かそか','さっきの自信どこ行った？','次のポイントもその調子で！'],
  chain:['まだ一発目やと思った？','おかわりどうぞ！','上げたらまた打つで','次も上げてくれる？','連打、止まらへんわ','何発目で見えた？','ナイストス、もう一本！','休憩ほしかった？','まだまだ続くで！','左右じゃなく前後もあるで','一球で終わると思った？','次はもっと高くいくで'],
  paint:['線、踏んどいたで','拡大してみる？','そこまでコートやで','ギリギリがうまいやろ','白線も味方やな','今の何ミリやろ？','見送ったらあかんで','線の上、予約済み！','そこ狙ってたんよ','判定画面で確認しよか'],
  wide:['あと数ミリやったな','惜しいに点はないで','線、ちょい足りん？','拡大しても外やで','今のは迷ったわ','ビデオで見る？','今のは外まで届いたな','コートもう一歩広かったらな'],
  jump:['上にもおるで！','着地より先に決着！','見上げてたん？','空中から失礼！','上、警戒しときや','まだ飛べるで！','高いところからこんにちは','そこまで届くと思った？'],
  net:['網に好かれすぎやろ','高さ測っとく？','そっちに戻ったで','通行止めやな','ネットも守備うまいな','あと網一枚！','そこに壁あった？','ネットにパス？','もうちょい上！','網とラリー中？','ネット越える高さやった？'],
  out:['場外まで何点？','コート広げよか？','どこまで飛ばすん','隣も予約したん？','隣の試合に参加？','客席にプレゼント？','そこもコートなん？','宇宙大会はまだやで','飛距離は優勝！','線、引き直そか？','ホームラン！','遠くまでサービスやな'],
  smash:['今の追えた？','ラケット起きてる？','瞬きしたやろ','足元注意やで','今の見えた？','残像に振ってるで','床のほうが速かった','音だけ聞こえた？','今のリプレイいる？','反応、来週？','今のスピード見えた？','構える時間あった？'],
  drop:['取りに来てや〜','前までおいで！','奥が好きなん？','急ブレーキ苦手？','前、空いてたで','後ろで何してんの？','一歩足りへんな〜','そっと置いといた','ダッシュお疲れ！','優しくしたのに！','前においでって言うたやん','そこから届くかな？'],
  clear:['後ろもあるで〜','振り向いてみ？','奥まで配達完了','背中、がら空き！','後ろ忘れてるで','前で待ち合わせ？','走る練習しとこ！','逆やったな！','あっちやで〜','見送ってくれた？','はい後ろ〜！次はまえ〜！','前に来たら後ろやで','後ろに下がって〜！'],
  leave:['それ見届けるわ','手ぇ出さんでええ','止まらんやろ〜','線越えてくで！','見送るわ〜','はい、アウト！','触らんでええな','線の外やろ？','バイバーイ！','追わんで正解やったな'],
  regret:['今の聞いてないよな？','振っとけばよかった…','誰やアウト言うたん','口閉じとくわ…','えっ、入ってる!?','今のナシ！','先に言いすぎた…','線そこやったん!?','うそやん…','今の見なかったことに…','さっきの煽り撤回します','判定出るまで黙っとこ'],
  trick:['え、今の見てた？','まだ本気ちゃうで','そっちに打つと思った？','目線に引っかかったな','逆を取ったで！','フェイント成功！','今のはサービスやで','ついてこれる？','はい後ろ〜！ほら、まえ〜！','後ろ向いたと思った？','上いくで〜！めっちゃ高くな！','まだ落ちてけえへんで！','上ばっか見ててええん？','前！後ろ！ついてきてみ！','はい前〜！……やっぱ後ろ〜！','後ろ見て！次は前やで！','前に走ったら後ろに落とすで','振り向いた瞬間、反対や！','くるっと回って、はい逆方向！','まだ後ろちゃうで、もっと後ろ！','上見てる間に前へ落とすで','前後前後、ついてこれる？','そっちちゃうそっちちゃう！','一回フェイク、もう一回フェイク！']
};
const decks={};
function quip(kind){
  const d=decks[kind]??=[];
  if(!d.length){
    d.push(...quips[kind]);
    for(let i=d.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[d[i],d[j]]=[d[j],d[i]]}
    if(d.at(-1)===d.last)[d[0],d[d.length-1]]=[d.at(-1),d[0]];
  }
  return d.last=d.pop();
}
function banter(winner){
  if(!competitive()||mode==='online')return;
  if(flight.reversed){
    flight.speaker=winner;
    flight.taunt=clock;
    flight.oops=quip('humbled');
    flight.jibe=quip('comeback');
    flight.pose=Math.random()<.5?2:3;
    return;
  }
  if(flight.regret!==undefined){flight.taunt=clock;flight.oops=quip('regret');return}
  flight.speaker=winner;flight.taunt=clock;
  flight.pose=Math.floor(Math.random()*8);
  const g=flight.ground;
  if(g&&!flight.net&&!flight.collision&&Math.abs(Math.max(Math.abs(g.x)-2.615,Math.abs(g.z)-6.725))<.05){
    flight.jibe=quip(winner!==flight.side?'wide':'paint');
    return;
  }
  if(winner===flight.side&&!flight.net&&flight.type==='スマッシュ'){
    flight.jibe=quip(winner===1&&cpuRun>=2?'chain':flight.jump&&Math.random()<.65?'jump':'smash');
    return;
  }
  flight.jibe=quip(flight.net?'net':winner!==flight.side?'out':flight.type==='スマッシュ'?'smash':flight.type==='ドロップ'?'drop':'clear');
}

function award(winner,reason,quiet=false){if(competitive()){$('hint').textContent='';form.point(winner,clock);if(winner===0)window.MiniQuality?.event('success',1,{tier:flight.type==='スマッシュ'?2:1});}if(!quiet)celebrate(winner);let guided=mode==='lesson';if(!guided){points[winner]++;scorePulse={winner,at:clock}}status();
if(mode==='online'&&flight.ground)captureImpact();
banter(winner);
if(quiet)$('score').querySelectorAll('b')[winner]?.classList.add('scored');
if(competitive())flashMS(winner);else if(!quiet)notice(winner?'相手の得点':'あなたの得点',reason);
if(guided){later(1.35,()=>++step===lessons.length?finishLesson():feed());return}
dispatchAttendant({x:ball.x,z:ball.z,angle:flight.tilt},winner);
const delay=Math.max(flight.reversed?3.43:1.75,retrieval.duration);
const a=points[winner],b=points[1-winner];
const won=mode!=='match'?(a>=7&&a-b>=2):(a>=21&&(a-b>=2||a>=30));
if(mode==='cup')recordCupPoint(winner);else if(spaceMode())spacePoint(winner);
if(won){
  games[winner]++;
  if(mode==='online'){
    $('pause').hidden=$('back').hidden=$('hint').hidden=true;
    later(delay,()=>showOnlineResult(winner));
    return;
  }
  const end=mode!=='match'||games[winner]>=$('sets').selectedIndex+1;
  later(delay,()=>{
    flashMS(winner,true,end);
    later(end?2.8:1.8,()=>{
      if(mode==='cup'){menu();showCup(true)}else if(spaceMode()){menu();showSpace()}
      else if(end)menu();
      else{points=[0,0];changeVenue();feed()}
    });
  });
}else later(delay,mode==='online'?badmintonNet.next:feed);
}
// Resolve a fault once, after the cork reaches the floor and tips over.
const outside=(x,z)=>Math.abs(x)>2.615||Math.abs(z)>6.725;
// Estimate remaining airtime and horizontal travel from two observed samples.
function readsOut(old,dt,skill){
  if(dt<=0)return false;
  const vy=(ball.y-old.y)/dt-5*dt;
  const remaining=(vy+Math.sqrt(vy*vy+20*ball.y))/10;
  const ratio=-Math.expm1(-1.45*remaining)/Math.expm1(1.45*dt);
  const x=ball.x+(ball.x-old.x)*ratio,z=ball.z+(ball.z-old.z)*ratio;
  flight.estimate={x,z};
  const edge=Math.max(Math.abs(x)-2.615,Math.abs(z)-6.725);
  const roll=flight.judgment??=Math.random();
  if(edge>0)return edge>.07||roll>.1;
  return edge>-.115&&roll<(.23-.14*skill.accuracy)*(1+edge/.115);
}
// A lunge and shoulder rotation bring the racket face to the cork in 3D.
function racketFace(a,b,r){
  // Clamp the racket centre to the reach of the extended arm. Test the
  // remaining offset against the oval strings and the cork radius.
  const x=clamp(b.x,a.x-.16,a.x+.16),y=clamp(b.y,1.04,1.82);
  const dx=b.x-x,dy=b.y-y,dz=b.z-a.z;
  const f=Math.min(1,(r-.09)/(Math.hypot(dx,dy,dz)||1));
  return {x:x+f*dx,y:y+f*dy,z:a.z+f*dz};
}
function canReach(a,b,r){
  if(b.y<=.24||b.y>=2.85)return false;
  const face=racketFace(a,b,r);
  return Math.hypot((face.x-b.x)/.154,(face.y-b.y)/.196,(face.z-b.z)/.056)<=1;
}
// Sweep the cork through each solid, retaining the earliest contact.
function obstacle(old){
  let first=Infinity,kind;
  function box(name,x,y,z,w,h,d){
    let lo=0,hi=1;
    function axis(a,b,c,r){
      r+=.026;
      if(a===b)return Math.abs(a-c)<=r;
      const m=(c-a)/(b-a),span=r/Math.abs(b-a);
      lo=Math.max(lo,m-span);hi=Math.min(hi,m+span);
      return lo<=hi;
    }
    if(axis(old.x,ball.x,x,w)&&axis(old.y,ball.y,y,h)&&axis(old.z,ball.z,z,d)&&lo<first){
      first=lo;kind=name;
    }
  }
  box('net',0,1.16,0,2.9,.36,.012);
  for(const sign of [-1,1]){
    box('post',sign*2.9,.785,0,.053,.785,.053);
    box('base',sign*2.9,.04,0,.19,.04,.15);
    box('rail',sign*4.6,.36,0,.05,.36,7.4);
    box('stands',sign*5.5,1.5,0,.48,1.5,8);
    if(competitive()){
      box('staff',3.67,.72,sign*3.25,.2,.72,.16);
      box('basket',4.1,.27,sign*3.25+.38,.24,.27,.22);
    }
  }
  box('wall',0,1.7,-9.55,5,1.7,.08);
  if(competitive()){
    box('chair',-3.64,.85,0,.4,.85,.33);
    box('umpire',-3.64,2.1,0,.24,.49,.21);
  }
  if(mode==='practice'&&!flight.side){
    box('feeder',0,1.6,-7.08,.45,.22,.23);
    box('tube',0,2.2,-7.08,.13,.4,.13);
    box('tripod',0,.93,-7.08,.06,.48,.06);
    for(let j=0;j<5;j++)for(const d of [-1,0,1])
      box('leg',d*.09*j,.54-j*.12,-7.08,.07,.08,.05);
  }
  const a=flight.side?p:cpu;
  const lift=liftOf(a);
  if((flight.side||competitive())&&(mode!=='online'||flight.side)&&mode!=='lesson'){
    box('body',a.x,lift+1.11,a.z,.195,.34,.125);
    box('body',a.x,lift+1.62,a.z,.145,.175,.135);
    for(const d of [-1,1]){
      box('body',a.x+d*.16,lift+.56,a.z,.087,.22,.088);
      box('body',a.x+d*.225,lift+.19,a.z,.069,.19,.092);
      box('body',a.x+d*.27,lift+1.24,a.z,.07,.12,.093);
    }
  }
  if(!kind)return false;
  for(const key of ['x','y','z'])ball[key]=old[key]+(ball[key]-old[key])*first;
  missedBuffer();
  flight.collision=kind;
  flight.net=kind!=='body';
  flight.hitHeight=ball.y;flight.impactZ=ball.z;
  elapsed=0;phase='drop';ready=false;
  return true;
}
function missedBuffer(){
  if(!flight.buffer)return;
  const {dx,dy,ms,lane}=flight.buffer;
  flight.buffer=null;
  ready=false;
  strike(dx,dy,ms,true,lane);
}
function touchFloor(){
  missedBuffer();
  phase='settle';
  ready=false;
  elapsed=0;
  ball.y=0;
  if(!flight.crossed)flight.net=true;
  flight.ground={x:ball.x,z:ball.z};flight.contactTime=clock;
  flight.tilt=(ball.x<0?-1:1)*rand(1.1,1.55);
  if(mode!=='online')captureImpact();
}
function settle(dt){
  elapsed+=dt;
  const dir=flight.side?-1:1;
  if(phase==='drop'){
    ball.z=flight.impactZ+dir*.26*(1-Math.exp(-5*elapsed));
    ball.y=flight.hitHeight-4.9*elapsed*elapsed;
    if(ball.y<=0)touchFloor();
    return;
  }
  const t=Math.min(1,elapsed/.27);
  ball.y=.105*4*t*(1-t);
  ball.z=flight.ground.z+(flight.net?dir:-dir)*.095*t;
  ball.x=flight.ground.x+flight.tilt*.038*t;
  if(t===1){
    if(!competitive()){
      const resting={x:ball.x,z:ball.z,angle:flight.tilt};
      marks.push(resting);
      if(arena)paintResting(arena.getContext('2d'),resting);
    }
    landing();
  }
}
// Keep both the score and tournament save untouched until the call is final.
function finishCall(impact){
  const c=impact.call;
  if(c.final||impact!==lastImpact)return;
  c.final=true;armed=false;
  reviewControl();
  notice();
  flight.reversed=c.reviewed&&c.initial!==c.actual;
  scoreLanding(c.reviewed?c.actual:c.initial);
  // A queued replay is read-only after the unchallenged score is settled.
  if(c.autoReplay&&!c.reviewed)openReview('再生');
}
function awaitChallenge(impact){
  const c=impact.call;
  c.pending=true;armed=false;$('hint').textContent='';
  if(c.reviewed)return finishCall(impact);
  const cpuLost=(c.initial?1-impact.side:impact.side)===0;
  flight.speaker=cpuLost?0:1;
  flight.taunt=clock;
  flight.pose=Math.floor(Math.random()*8);
  flight.jibe=quip('boast');
  flight.lineSignal={out:c.initial,initial:c.initial,at:clock};
  const challenge=cpuLost&&Math.random()<.79-.48*(c.gap/.12);
  notice(c.initial?'OUT':'IN');
  messageUntil=clock+.62;
  $('result').classList.add('lineJudge');$('result').dataset.line=c.initial?'OUT':'IN';
  reviewControl();
  later(challenge?1.45:cpuLost?1.5:3.6,()=>{
    if(c.final||impact!==lastImpact)return;
    if(challenge)openReview('相手');
    else finishCall(impact);
  });
}
function smashZone(){
  return mode==='lesson'&&lessons[step]?.zone;
}
function landing(){
  if(mode==='online'){badmintonNet.landed();return}
  const {x,z}=flight.ground;
  const fault=flight.collision!=='body'&&(flight.net||outside(x,z));
  if(mode==='practice'){
    later(Number($('interval').value),feed);
    return;
  }
  if(mode==='lesson'){
    if(fault)return miss(flight.net?'ネット':'アウト');
    if(flight.side)return miss('遅かった');
    if(smashZone()){
      const [cx,cz,rx,rz]=smashZone();
      if(flight.type!=='スマッシュ')return miss('下に払おう');
      if(Math.abs(x-cx)>rx)return miss(cx===0?'まっすぐ下へ':x<cx?'もう少し右へ':'もう少し左へ');
      if(Math.abs(z-cz)>rz)return miss(z<cz?'もう少し短く':'もう少し長く');
      later(.7,()=>{step++;feed()});
      return;
    }
    if(step===1){step++;later(.35,feed);return}
  }
  if(competitive()&&lastImpact?.call)return awaitChallenge(lastImpact);
  scoreLanding(fault);
}
function scoreLanding(fault){
  if(flight.leave&&!fault)flight.regret=clock;
  if(competitive()&&mode!=='online'&&!flight.net&&!flight.collision){
    flight.lineSignal={out:fault,initial:lastImpact?.call?.initial??fault,at:clock};
  }
  const winner=fault?1-flight.side:flight.side;
  award(winner,flight.side?'あなたが拾えず':'相手が拾えず',fault);
}
function shot(type,x,z,side,block=false){const hitter=side?cpu:p;hitter.contact=racketFace(hitter,ball,side?1.02:1.36);let T=type==='スマッシュ'?(ball.y>=jumpHeight?.45:.51):type==='クリア'?1.85:1.20;// A smash from the back line must travel farther to reach the same target.
if(type==='スマッシュ'&&(mode==='practice'||ball.y>=jumpHeight))T+=Math.max(0,Math.abs(ball.z)-3.6)*.077;
if(type==='スマッシュ'&&competitive()){if(side===0)window.MiniQuality?.event('smash',1);form.skill(side,clock);T/=form.power(side,clock);status();}let from={...ball};if(type==='ドロップ'&&from.y<1.2)T+=.32;if(side&&competitive()&&mode!=='online')T*=opponents[difficulty].tempo;
// A short downward stroke from deep court needs a shallower descent to clear the tape.
if(!side&&type==='スマッシュ'&&(mode!=='lesson'||smashZone())){
  const fraction=from.z/(from.z-z);
  while(T<.86){
    const t=-Math.log1p(fraction*Math.expm1(-1.45*T))/1.45;
    if(from.y*(1-t/T)+5*t*(T-t)>=1.59)break;
    T+=.016;
  }
}
if(block)T=clamp(1.05+.065*Math.abs(from.z),1.1,1.36);
if(side&&competitive()&&mode!=='online')cpuRun=type==='スマッシュ'?cpuRun+1:0;
launch(from,x,z,T,side,type);
if(block){
  keepLow();
}else if(spaceMode()&&side&&spaceTurn++%2===0){
  flight.power=planet;
  $('hint').textContent='✦ '+planets[planet][2];
}
if(mode==='online'&&!side)badmintonNet.hit();
if(flight.jump){if(side)enemySwing=0;else swing=0}
else {tone(type==='スマッシュ');if(side)enemySwing=.28;else swing=.28}
}
const unit=()=>Math.min(innerWidth,innerHeight,820);
const clearDistance=()=>Math.min(94,unit()*.138);
const cutDistance=()=>unit()*.039;
function swipeType(dy,ms){
  if(dy>cutDistance())return ball.y>=smashHeight&&dy/ms>.065?'スマッシュ':null;
  return -dy>clearDistance()?'クリア':'ドロップ';
}
function strike(dx,dy,ms,buffered=false,lane=null){
if((mode==='online'&&badmintonNet.paused)||pauseDialog.open||practiceDialog.open||
  mode==='menu'||$('onlineResult')||Math.hypot(dx,dy)<6)return;
const guided=mode==='lesson'||mode==='practice';
if(mode==='lesson'&&phase==='leap'&&flight.side===1)return miss('早かった');
if(phase!=='fly'||flight.side!==1||!ready||!canReach(p,ball,1.36)){
  if(!buffered&&phase==='fly'&&flight.side===1&&ball.z>(defendSmash()?-2.1:-.35)){
    flight.buffer={dx,dy,ms,lane,until:clock+(defendSmash()?.34:.27)};
    return;
  }
  p.contact={miss:true,dir:dx<0?-1:1,y:dy>0?2.1:1.05};
  swing=.28;
  if(mode==='online')badmintonNet.whiff?.(p.contact);
  if(mode==='lesson'&&phase==='fly'&&flight.side===1)miss(ball.z<1||ball.y>3?'早かった':'届かない');
  return;
}
const u=unit(),down=dy>cutDistance(),high=ball.y>=smashHeight,type=swipeType(dy,ms),smash=type==='スマッシュ';
if(mode==='lesson'&&lessons[step].jump&&smash&&ball.y<jumpHeight)return miss('もう少し早く');
// A downward cut below the contact band must not become a perfect drop.
if(down&&!smash){
  p.contact={miss:true,dir:dx<0?-1:1,y:2.1};swing=.28;
  const hint=high?'鋭く下へ':'低い球は上へ';
  if(mode==='online')badmintonNet.whiff?.(p.contact);
  if(mode==='lesson')miss(hint);else $('hint').textContent=hint;
  return;
}
if(guided&&!freePractice()&&desired()!==type){p.contact={miss:true,dir:dx<0?-1:1,y:down?2.1:1};swing=.28;miss(down&&!high?'球が低い':desired()==='スマッシュ'?'鋭く振り下ろす':desired()==='クリア'?'短すぎた':'短く払う');return}
let x=aimX(dx,dy,lane),z=shotDepth(dy);
if(mode==='lesson'&&lessons[step].course){
  if((lane??x)<.68)return miss('もう少し右へ');
  if((lane??x)>3.1)return miss('右に行きすぎ');
}
if(lane!==null){
  const spread=aimSpread(x)*(smash?.46:1);
  x=clamp(x+(Math.random()-Math.random())*spread,-3.5,3.5);
}
if(freePractice()){
  aim=practiceTarget(type);
  $('score').textContent=type+' ／ '+locationName();
}
if(mode==='online')z=Math.max(-7.15,z);
if(mode==='lesson'&&!smashZone()){x=lessons[step].course?1.8:clamp(x,-1.8,1.8);z=clamp(z,-6.2,-1.15)}underhand=ball.y<1.35;shot(type,x,z,0);$('hint').textContent=competitive()?'':flight.jump?'ジャンプスマッシュ！':type==='スマッシュ'?'通常スマッシュ':type}
// Keep direct diagonal swipes on the original path. Only a horizontal
// approach followed by a distinct turn locks the lateral target.
function trackCourse(g,x,y,now){
  if(g.locked||g.direct)return;
  const u=unit(),dx=x-g.x,dy=y-g.y;
  if(!g.aiming){
    if(Math.abs(dy)>u*.025&&Math.abs(dy)>.52*Math.abs(dx)){g.direct=true;return}
    if(Math.abs(dx)<u*.04||Math.abs(dy)>.50*Math.abs(dx))return;
    g.aiming=true;
  }else{
    const turn=Math.abs(y-g.ay);
    if(turn>u*.012&&turn>Math.abs(x-g.ax)*.62){
      g.locked=true;
      g.strokeStartY=g.y;
      g.strokeTime=Math.max(g.at,now-85);
      return;
    }
    if(Math.abs(x-g.ax)<Math.abs(y-g.ay))return;
  }
  g.ax=x;g.ay=y;g.at=now;
}
function courseX(g){return clamp((g.ax-g.x)/unit()*9,-3.3,3.3)}
function aimSpread(x){
  if(mode==='lesson')return 0;
  const run=clamp((clock-(p.lastRun??-10))/.24,0,1);
  return .035+.21*(1-run)+.14*clamp((Math.abs(x)-2.1)/.5,0,1);
}
function aimX(dx,dy,lane){
  const raw=lane??dx/unit()*8;
  if(dy<=cutDistance()||(mode==='lesson'&&!smashZone()))return clamp(raw,-3.5,3.5);
  const a=Math.abs(raw);
  return Math.sign(raw)*Math.min(3.5,a<1.68?a*1.42:2.3856+(a-1.68)*.24);
}
function shotDepth(dy){
  const length=Math.max(0,-dy/unit());
  if(dy>cutDistance()){
    if(mode==='lesson'&&!smashZone())return -3.8;
    const d=dy/unit();
    return -clamp(3.8+(d-.15)*(d<.15?16:14),2.1,7.05);
  }
  const z=-dy>clearDistance()?-4.4-Math.max(.155,length)*5:-.72-length*4;
  return z< -6.7?-6.7-2.1*Math.tanh((-z-6.7)/2.1):z;
}
function resolveStroke(g,x,y,now){
  // Vertical movement alone chooses shot height/type/depth; horizontal movement only selects the court lane.
  const dy=y-g.y,elapsed=now-g.t,lane=courseX(g);
  if(Math.abs(dy)<Math.max(12,unit()*.024)&&elapsed<310){
    return [0,-unit()*.065,elapsed,false,lane];
  }
  if(g.locked){
    return [0,y-(g.strokeStartY??g.ay),Math.max(1,now-g.strokeTime),false,lane];
  }
  return [0,dy,Math.max(1,elapsed),false,lane];
}
function showCourse(){
  const g=gesture,lesson=mode==='lesson'&&lessons[step]?.course;
  if(phase!=='fly'||!flight.side||(!g&&!lesson))return;
  if(lesson){
    const [tx,ty]=proj(1.8,0,-1.15);
    oval(tx,ty,24,10,'#ffe26c65');oval(tx,ty,24,10,'#fff17f',true);
  }
  if(!g)return;
  const [dx,dy,ms,,lane]=resolveStroke(g,g.cx,g.cy,performance.now());
  const x=aimX(dx,dy,lane);
  const z=lesson?-1.15:shotDepth(dy);
  const [cx,cy]=proj(x,0,z),r=10+(aimSpread(x)+.065)*S/(18-z);
  const color=outside(x,z)?'#ff8070':g.locked?'#ffdf67':'#77fff1';
  ctx.save();
  line(proj(x,.01,-6.7),proj(x,.01,-.25),color+'70',2);
  oval(cx,cy,r,r*.48,'#071f38a8');
  oval(cx,cy,r,r*.48,color,true);
  line([cx-r-4,cy],[cx+r+4,cy],color,1.5);
  line([cx,cy-r*.63],[cx,cy+r*.63],color,1.5);
  oval(cx,cy,3,3,'#fff');
  const label=swipeType(dy,ms)??(ball.y<smashHeight?'上へ':'速く下へ');
  ctx.font='bold 14px sans-serif';ctx.textAlign='center';
  ctx.lineWidth=4;ctx.strokeStyle='#08233b';ctx.strokeText(label,cx,cy-18);
  ctx.fillStyle=color;ctx.fillText(label,cx,cy-18);ctx.restore();
}
function drawSmashZone(){
  const [x,z,w,d]=smashZone(),at=(a,b)=>proj(x+a,.012,z+b);
  const corners=[at(-w,-d),at(w,-d),at(w,d),at(-w,d)];
  const hit=!flight.side&&flight.ground&&!flight.net&&Math.abs(flight.ground.x-x)<=w&&Math.abs(flight.ground.z-z)<=d;
  const color=hit?'#6dffbf':'#ffe55e';
  poly(corners,color+'45');
  corners.forEach((a,i)=>line(a,corners[(i+1)%4],color,2.5));
  oval(...at(0,0),6,3,color);
}
function smashGuide(){
  const drill=lessons[step],u=unit(),dx=drill.dx*u,dy=drill.swipe*u;
  const x=W*(dx<0?.36:.64),y=Math.min(.54*H,H-dy-65);
  const end=[x+dx,y+dy],t=clamp((clock%1.5-.14)/.8,0,1);
  line([x,y],end,'#03182fcc',12);line([x,y],end,'#ffec65',6);
  ctx.save();ctx.translate(...end);ctx.rotate(Math.atan2(dy,dx));
  poly([[7,0],[-10,11],[-10,-11]],'#ffec65');ctx.restore();
  const fx=x+dx*t,fy=y+dy*t;
  oval(fx,fy,15,15,'#ffffff60');oval(fx,fy,15,15,'#fff',true);
  line([fx,fy],[fx+9,fy+24],'#ffdbb3',12);oval(fx+15,fy+27,14,13,'#ffdbb3');
}
function courseGuide(){
  const u=unit(),x=W*.51,y=H*.68,end=x+u*.20,top=y-u*.095;
  const points=[[x,y],[end,y],[end,top]];
  for(const [color,width] of [['#061834ce',11],['#f6ff8a',5]]){
    line(points[0],points[1],color,width);line(points[1],points[2],color,width);
  }
  poly([[end-12,top+10],[end,top-6],[end+12,top+10]],'#f6ff8a');
  const t=clock%1.85;
  const fx=x+(end-x)*clamp((t-.2)/.88,0,1),fy=y+(top-y)*clamp((t-1.18)/.38,0,1);
  oval(fx,fy,17,17,'#a3ffe862');oval(fx,fy,16,16,'#fff',true);
  line([fx,fy],[fx+9,fy+24],'#ffdbb3',12);
  oval(fx+15,fy+27,14,13,'#ffdbb3');
}
canvas.onpointerdown=e=>{
  if(gesture||practiceDialog.open||pauseDialog.open)return;
  try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume()}catch{}
  gesture={x:e.clientX,y:e.clientY,cx:e.clientX,cy:e.clientY,t:performance.now(),id:e.pointerId};
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove=e=>{
  const g=gesture;if(g?.id!==e.pointerId)return;
  trackCourse(g,g.cx=e.clientX,g.cy=e.clientY,performance.now());
};
canvas.onpointerup=e=>{
  const g=gesture;if(g?.id!==e.pointerId)return;
  gesture=null;
  const now=performance.now();
  trackCourse(g,e.clientX,e.clientY,now);
  strike(...resolveStroke(g,e.clientX,e.clientY,now));
};
canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(gesture?.id===e.pointerId)gesture=null};
addEventListener('blur',()=>gesture=null);
function update(dt){clock+=dt;
if(messageUntil&&clock>=messageUntil)notice();
swing=Math.max(0,swing-dt);enemySwing=Math.max(0,enemySwing-dt);
if(phase==='leap'){
  elapsed+=dt;
  const t=Math.min(1,elapsed/.21);
  ball.y=flight.from.y+.075*Math.sin(Math.PI*t);
  if(t===1){
    phase='fly';elapsed=0;tone(true);
    if(flight.side)enemySwing=.28;else swing=.28;
  }
  return;
}
if(phase==='drop'||phase==='settle'){settle(dt);return}
if(phase==='wait'){wait-=dt;if(wait<=0)after();return}if(phase!=='fly')return;
let old=ball;let slow=(mode==='lesson'&&ready) ? ((lessons[step].course||smashZone())?.021:.035) : smashPracticeCue() ? .12 : freePractice()&&ready&&ball.y>=smashHeight ? .32 : 1;if(flight.power===6&&elapsed/flight.T>.4&&elapsed/flight.T<.52)slow=.32;if(defendSmash()&&ball.z>0&&Math.hypot(ball.x-p.x,ball.z-p.z)<2.1)slow*=.43;
// Give the two height bands enough time to read on a touch screen.
if(competitive()&&ready&&!defendSmash()&&ball.y>=smashHeight&&slow===1)slow=ball.y>=jumpHeight?.35:.47;
if(competitive()&&ready&&slow===1)slow=.68;
elapsed+=dt*slow*(flight.rate||1);ball=position(Math.min(elapsed,flight.T));trail.push({...ball});if(trail.length>7)trail.shift();
if(obstacle(old))return;
// Crossing beneath the mesh is also a fault.
if(old.z*ball.z<=0&&old.z!==ball.z){
  flight.crossed=true;
  if(old.y+(ball.y-old.y)*(-old.z/(ball.z-old.z))<.8){flight.net=true;flight.impactZ=0;flight.hitHeight=ball.y;phase='drop';elapsed=0;ready=false;return}
}
let incoming=flight.side===1;
if(incoming){move(p,clamp(flight.x+(flight.x>0?-.49:.49),-2.8,2.8),clamp(flight.z-.25,.35,6.5),flight.footSpeed||(defendSmash()?6.25:4.4),dt);if((competitive()&&mode!=='online')||(mode==='lesson'&&step!==2))move(cpu,mode==='lesson'&&step===1?1.25:Math.sin(clock)*.4*(1-pressure)+guardX*pressure*.74,
    (-2.5-deep*2.8)*(1-pressure)-2.53*pressure,1.2+pressure*.9,dt)}
else if(mode==='online'){
  move(cpu,clamp(flight.x+(flight.x>0?-.49:.49),-2.8,2.8),clamp(flight.z+.25,-6.5,-.35),4.4,dt);
}else if(mode!=='practice'){
  chaseShuttle(old,dt);
}
ready=incoming&&ball.z>.1&&canReach(p,ball,1.36);
if(mode==='lesson'&&incoming){
  const drill=lessons[step];
  if(drill.type==='スマッシュ'&&!drill.jump&&ball.y>2.27)ready=false;
  if(drill.jump&&!gesture&&elapsed>flight.T/2&&ball.y<jumpHeight)return miss('もう少し早く');
  if(drill.receive&&ready)$('hint').textContent='長く上へ払う';
}
if(incoming&&flight.buffer){
  const {dx,dy,ms,lane,until}=flight.buffer;
  if(clock>=until){missedBuffer();if(phase!=='fly')return}else if(ready){
    flight.buffer=null;
    strike(dx,dy,ms,true,lane);
    if(phase!=='fly'||!flight.side)return;
  }
}
if(elapsed>=flight.T)touchFloor();
}
let W,H,S;
function proj(x,y,z){let d=18-z;return [W/2+x*S/d,H*.25+(z+7)*H*.037*13/d-y*Math.min(S,H*1.32)/d*.91]}
function line(a,b,color,width){ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.stroke()}
function poly(ps,color){ctx.beginPath();ps.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=color;ctx.fill()}
function oval(x,y,rx,ry,c,stroke=false){ctx.beginPath();ctx.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),0,0,Math.PI*2);if(stroke){ctx.strokeStyle=c;ctx.lineWidth=2;ctx.stroke()}else{ctx.fillStyle=c;ctx.fill()}}
function ground(x,z,X,Z,c,w=1){line(proj(x,0,z),proj(X,0,Z),c,w)}
// Cache the stands, lighting and floor at the canvas resolution.
let arena, burst=null, menuDrawn=false;
function gradient(y1,y2,...colors){
  const g=ctx.createLinearGradient(0,y1,0,y2);
  colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));
  return g;
}
function glow(x,y,r,color){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);
  g.addColorStop(1,'transparent');
  ctx.fillStyle=g;
  ctx.fillRect(x-r,y-r,2*r,2*r);
}
function lettering(text,x,y,size,color){
  ctx.fillStyle=color;
  ctx.font='italic 900 '+size+'px system-ui,sans-serif';
  ctx.textAlign='center';
  ctx.fillText(text,x,y);
}
// Name, sky, horizon, house lights, court, outer deck.
const venues=[
 ['NEON  TOKYO','100d37','e348a6','42faff','12668d','21194d'],
 ['KYOTO  BLOOM','361543','ff9485','ffbfd8','126d65','511c44'],
 ['POLAR  LIGHTS','031837','3cbbaf','67ffbf','215da0','0d3253'],
 ['GOLDEN  DUNES','641942','ffb849','ffe28a','096f72','743329'],
 ['ABYSS  DOME','040931','086bbb','71faff','2352a0','101c55'],
 ['ALPINE  OPEN','194180','abd9ff','bdfaff','1a7188','263d69'],
 ['ROYAL  PIER','330852','fd586f','ffcb45','713683','501548'],
 ['SUNSET  BAY','51246c','ff9947','ffed92','047a78','61315a'],
 ['CROWN  KEEP','170b42','8856df','ffcd58','3a4494','352250'],
 ['MAGMA  RIFT','210f2a','ff6532','ff9b45','8b3040','441827'],
 ['EMERALD  WOODS','072636','75d986','d6ff79','116543','123c39'],
 ['HARBOUR  NIGHT','041739','cb6187','ff97bf','2356a3','172c57']
].map(([name,...c])=>[name,...c.map(v=>'#'+v)]);
let venue=Math.floor(Math.random()*venues.length),venueBag=[];
function changeVenue(room){
  if(room!=null){
    let n=0;
    for(const ch of String(room))n=(Math.imul(n,31)+ch.charCodeAt(0))>>>0;
    venue=n%venues.length;
  }else{
    if(!venueBag.length)venueBag=venues.map((_,i)=>i);
    let j=Math.floor(Math.random()*venueBag.length);
    if(venueBag[j]===venue&&venueBag.length>1)j=(j+1)%venueBag.length;
    venue=venueBag.splice(j,1)[0];
  }
  arena=null;
}
function panorama(random,h){
  const [,sky,horizon,lit]=venues[venue],ink='#08132a';
  ctx.save();ctx.beginPath();ctx.rect(0,0,W,h);ctx.clip();
  const box=(x,y,w,t,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,t)};
  box(0,0,W,h,gradient(0,h,sky,horizon));
  for(let i=0;i<120;i++)oval(random()*W,random()*h,random()*1.2,.85,'#fff9');
  const sun=W*.19;
  glow(sun,h*.48,h*.82,lit+'88');
  oval(sun,h*.48,h*.245,h*.245,'#fff4c8');
  const ridge=(y,amp,c)=>{
    const pts=[[0,h]];
    for(let j=0;j<=44;j++)pts.push([W*j/44,h*(y-random()*amp)]);
    poly([...pts,[W,h]],c);
  };
  if(venue===2){
    for(let i=0;i<W;i+=2){
      const y=h*(.36+.15*Math.sin(i/W*14)+.08*Math.sin(i/W*25));
      box(i,0,2,y,gradient(0,y,'#59ffd400','#96ffab97','#41ffed22'));
    }
  }
  if([2,5,9,10].includes(venue))ridge(.85,.42,sky+'99');
  if([0,11].includes(venue)){
    for(let i=0;i<W;){
      const w=h*(.07+random()*.17),y=h*(.18+random()*.58);
      box(i,y,w,h,ink);box(i,y,w,2,lit);
      for(let a=i+3;a<i+w-3;a+=5)for(let b=y+5;b<h;b+=6)if(random()<.45)box(a,b,2,3,random()<.6?lit:'#ffcf6c');
      i+=w+2;
    }
  }
  for(const d of [-1,1]){
    ctx.save();ctx.translate(W*(.5+d*.36),h*.92);ctx.scale(h,h);
    const gold='#ffe082';
    switch(venue){
      case 0:
        for(const k of [-1,1])line([k*.16,0],[0,-.91],'#ff5684',.028);
        for(let j=1;j<8;j++)line([-.18+j*.02,-j*.1],[.18-j*.02,-j*.1],gold,.015);
        box(-.12,-.6,.24,.065,lit);break;
      case 1:
        box(-.014,-.92,.028,.9,gold);
        for(let j=0;j<4;j++){
          const y=-j*.17,w=.42-j*.055;
          box(-w*.55,y-.16,w*1.1,.2,'#941635');
          for(let k=-2;k<=2;k++)box(k*w*.2-.02,y-.105,.04,.08,gold);
          poly([[-w,y-.2],[-w*.76,y-.17],[0,y-.34],[w*.76,y-.17],[w,y-.2],[w*.78,y-.105],[-w*.78,y-.105]],ink);
        }break;
      case 2:case 5:case 9:
        for(const x of [-.52,.44,0]){
          const y=x?-.44:-.78;
          poly([[x-.65,.04],[x,y],[x+.66,.04]],ink);
          poly([[x,y],[x+.66,.04],[x+.12,-.03]],sky);
          poly([[x-.22,y*.66],[x,y],[x+.23,y*.66],[x+.04,y*.76],[x-.04,y*.59],[x-.1,y*.77]],venue===9?'#ff5525':'#ebfaff');
          if(venue===9){glow(x,y,.42,'#ff4818ba');line([x,y],[x-.09,-.05],gold,.022)}
        }break;
      case 3:
        for(const x of [.55,-.52,0]){
          const y=x?-.4:-.74;
          poly([[x-.58,0],[x,y],[x+.62,0]],'#66303a');
          poly([[x-.58,0],[x,y],[x+.14,0]],'#eda354');
          poly([[x-.07,y*.88],[x,y],[x+.07,y*.88]],gold);
        }break;
      case 4:
        for(const x of [-.34,0,.38]){
          const y=x?-.35:-.66;
          glow(x,y,.48,'#80fffdbc');
          for(let i=-2;i<=2;i++)for(let j=0;j<12;j++){
            const tip=t=>[x+i*.048+.036*Math.sin(t*.65+i),y+t*.035];
            line(tip(j),tip(j+1),'#a6ffffad',.012);
          }
          oval(x,y,.18,.13,'#83f3ffce');oval(x,y+.04,.16,.047,'#875ce5');
        }break;
      case 6:
        for(const k of [-1,1])line([0,-.44],[k*.21,.04],ink,.043);
        ctx.beginPath();ctx.arc(0,-.44,.39,0,2*Math.PI);ctx.strokeStyle=gold;ctx.lineWidth=.014;ctx.stroke();
        for(let j=0;j<18;j++){
          const a=j*Math.PI/9,x=.39*Math.cos(a),y=-.44+.39*Math.sin(a);
          line([0,-.44],[x,y],'#fff9',.009);oval(x,y,.036,.04,j%2?lit:'#f8afff');
        }break;
      case 7:case 10:
        for(let i=-2;i<=2;i++){
          const x=i*.27,y=-.42-random()*.42;
          line([x,0],[x+.09,y],ink,.042);
          if(venue===10)for(let j=0;j<4;j++)poly([[x-.21,y+.25+j*.12],[x+.09,y-.13+j*.12],[x+.31,y+.25+j*.12]],ink);
          else for(let k=-3;k<=3;k++){
            const a=k*.68;
            poly([[x+.09,y],[x+.09+.24*Math.sin(a),y-.16*Math.cos(a)],[x+.09+.39*Math.sin(a),y+.08-.18*Math.cos(a)]],ink);
          }
        }break;
      case 8:
        for(let i=-2;i<=2;i++){
          const x=i*.19,y=-.64+Math.abs(i)*.14;
          box(x-.096,y,.192,-y,ink);poly([[x-.14,y],[x,y-.27],[x+.14,y]],'#351461');
          box(x-.023,y+.05,.046,.12,gold);box(x,y-.27,.13,.065,lit);
        }break;
      case 11:
        box(-.9,-.16,1.8,.065,ink);box(-.035,-.79,.07,.8,'#fa556e');
        for(let i=-20;i<=20;i++){
          const x=i*.04,y=-.74+.52*Math.sin(Math.abs(x)*2);
          line([x,y],[x,-.16],'#ffccbe99',.009);oval(x,y,.014,.014,'#fff7b4');
        }
    }
    ctx.restore();
  }
  ctx.restore();
}
function arenaLights(){
  const accent=venues[venue][3];
  ctx.save();
  for(const d of [-1,1]){
    const x=d<0?0:W;
    for(let j=0;j<2;j++){
      const u=x-d*W*(.04+j*.13),v=H*.017;
      const end=u-d*W*(.07+.085*Math.sin(clock*.64+j*2));
      poly([[u-3,v],[u+3,v],[end+W*.058,H*.26],[end-W*.058,H*.26]],gradient(v,H*.26,accent+'50',accent+'00'));
    }
    for(let i=0;i<24;i++){
      const t=(i*.618+clock*(.04+.01*(i%3)))%1;
      const a=x-d*W*(.009+.088*(.5+.5*Math.sin(i*47+clock*.7)));
      ctx.globalAlpha=.65*Math.sin(Math.PI*t);
      oval(a,H*(.88-.68*t),1+i%3,1.5,accent);
    }
    ctx.globalAlpha=1;
  }
  ctx.restore();
}
function stadium(){
  const [name,sky,horizon,lit,matColor,deck]=venues[venue];
  let seed=132+venue*371;
  function random(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  ctx.fillStyle=gradient(0,H*.24,'#030717','#162552','#073357');
  ctx.fillRect(0,0,W,H);
  const crowd=[lit,horizon,'#1b6696','#24325d','#e1ad90','#7d96ba','#a05163','#266faa'];
  const edge=proj(0,0,-10.5)[1];
  if(spaceMode())spaceSky(random);else{
  const top=edge-H*.032;
  panorama(random,top);
  for(let j=0;j<2;j++){
    let y=H*(.134+j*.014), spacing=H*(.008+j*.0014);
    line([0,y+spacing*.45],[W,y+spacing*.45],'#0a1337',spacing*.75);
    for(let x=(j%2)*spacing/2;x<W;x+=spacing){
      if((x/W*7)%1<.075||random()<.08)continue;
      let py=y+random()*spacing*.35;
      oval(x,py,spacing*.46,spacing*.45,crowd[Math.floor(random()*crowd.length)]);
      oval(x,py-spacing*.4,spacing*.24,spacing*.28,random()>.72?'#af887d':'#121b34');
      if(random()<.045)line([x,py],[x+spacing*.25,py-spacing*.7],'#75e7fc',1.3);
    }
  }
  for(let i=0;i<7;i++){
    const x=W*(i+.5)/7;
    line([x-W*.07,H*.015],[x+W*.07,H*.015],'#24375d',H*.014);
    poly([[x-9,H*.04],[x+9,H*.04],[x+W*.14,H*.23],[x-W*.15,H*.23]],gradient(H*.04,H*.23,lit+'14','#5cabff00'));
    glow(x,H*.02,H*.115,lit+'60');
    for(let l=-2;l<=2;l++){
      oval(x+l*W*.011,H*.02,W*.004,H*.005,'#efffff');
    }
  }

  ctx.fillStyle=gradient(top,edge,'#173670','#0e2045');
  ctx.fillRect(0,top,W,edge-top+2);
  line([0,top],[W,top],lit,2);
  for(let i=0;i<5;i++)lettering(i%2?'◆  S I N G L E S  ◆':name,(i+.5)*W/5,edge-H*.01,Math.min(W*.016,H*.014),i%2?'#ffde85':'#bdecff');
  ctx.fillStyle=gradient(edge,H,deck,sky,'#090d23');
  ctx.fillRect(0,edge,W,H-edge);
  for(let i=-9;i<=9;i++)ground(i,-10.5,i,9,'#99ccff12');
  for(const dir of [-1,1]){
    const x=W*.5+dir*W*.34;
    glow(x,H*.5,H*.44,lit+'45');
    // Tiered seating is baked into the background, including the rail lights.
    const accent=dir<0?lit:horizon;
    for(let row=0;row<9;row++){
      const offset=5.35+row*.68;
      const seat=(z,h=0)=>proj(dir*offset,h,z);
      if(dir*(seat(-7)[0]-W/2)>W*.5)break;
      poly([seat(-7),seat(8),proj(dir*(offset+.65),0,8),proj(dir*(offset+.65),0,-7)],row%2?sky:deck);
      line(seat(-7),seat(8),'#436599',2);
      for(let i=0;i<21;i++){
        const z=-6.5+i*.69+row%2*.3;
        if(i===7||i===14)continue;
        const [u,v]=seat(z);
        if(u<-60||u>W+60)break;
        ctx.save();ctx.translate(u,v);ctx.scale(-dir*S/(18-z),S/(18-z));
        const shirt=random()<.16?accent:crowd[Math.floor(random()*crowd.length)];
        const skin=['#ecae83','#ffd4aa','#bb7967'][Math.floor(random()*3)];
        oval(-.06,-.22,.28,.24,'#081730');
        oval(-.04,-.26,.22,.19,shirt);
        line([-.2,-.16],[-.2,.01],'#254580',.12);
        const wave=random()<.25;
        line([.04,-.29],[.25,wave?-.54:-.19],shirt,.086);
        oval(.25,wave?-.54:-.19,.052,.05,skin);
        if(wave)line([.25,-.54],[.32,-.78],accent,.045);
        oval(.057,-.49,.138,.145,skin);
        oval(.014,-.55,.151,.117,random()<.72?'#111e3c':'#693e48');
        if(random()<.2)line([-.1,-.55],[.205,-.55],shirt,.056);
        ctx.restore();
      }
    }
    const railEdge=proj(dir*5.04,0,8);
    const outer=dir<0?0:W;
    poly([[outer,edge], [proj(dir*5.04,0,-7)[0],edge],railEdge,[outer,railEdge[1]]],gradient(edge,H,'#05173955','#06184390'));
    for(let z=-7;z<7;z+=1.75){
      const rail=(a,h)=>proj(dir*5.06,h,a);
      line(rail(z,0),rail(z,.55),'#071935',4);
      line(rail(z,.55),rail(z+1.75,.55),'#7189af',2);
      line(rail(z,.04),rail(z+1.55,.04),accent,2);
    }
    // Inlaid lanes frame the court without encroaching on the playing surface.
    ground(dir*3.34,-7,dir*3.34,7,'#94caff57',1.6);
    for(let z of [-4.7,3.25]){
      const [u,v]=proj(dir*3.9,0,z);
      const size=S/(18-z);
      ctx.save();ctx.translate(u,v);ctx.scale(size,size*.64);
      ctx.rotate(dir*Math.PI/2);
      for(let a of [-.28,0,.28])poly([[a-.18,-.3],[a+.06,0],[a-.18,.3],[a,.3],[a+.24,0],[a,-.3]],accent+'66');
      ctx.restore();
    }
    // Foil venue crest on each apron, under officials and player shadows.
    const [cx,cy]=proj(dir*3.86,0,5.7),r=S/12.3*.45;
    ctx.save();ctx.translate(cx,cy);ctx.scale(r,r*.76);
    glow(0,0,1.55,lit+'5a');
    ctx.lineWidth=.027;ctx.strokeStyle=lit;
    for(let i=0;i<12;i++){
      ctx.beginPath();ctx.arc(0,0,.94,i*Math.PI/6,i*Math.PI/6+.42);ctx.stroke();
    }
    const rays=[4,5,8,3,6,6,9,12,5,3,7,4][venue];
    const emblem=Array.from({length:rays*2},(_,i)=>{
      const angle=i*Math.PI/rays,rad=i%2?.38:.81;
      return [Math.sin(angle)*rad,-Math.cos(angle)*rad];
    });
    poly(emblem,lit);oval(0,0,.245,.245,deck);oval(0,0,.14,.14,'#fff6ce');
    ctx.restore();
    for(let i=0;i<4;i++){
      let z=-6.98+i*3.7, end=z+3.55;
      let board=(a,y)=>proj(dir*4.6,y,a);
      poly([board(z,0),board(end,0),board(end,.71),board(z,.71)],i%2?deck:sky);
      line(board(z,.71),board(end,.71),i%2?'#ffcc69':lit,2.5);
      for(let j=0;j<4;j++){
        let a=z+1+j*.35;
        line(board(a,.17),board(a+.23,.53),i%2?'#ffe697':lit,3);
      }
    }
  }
  }
  ctx.fillStyle='#050e284d';ctx.fillRect(0,0,W,H);
  const mat=(x,z)=>proj(x,0,z);
  const corners=[mat(-3.21,-7.36),mat(3.21,-7.36),mat(3.21,7.36),mat(-3.21,7.36)];
  ctx.save();
  ctx.shadowColor='#000a23';ctx.shadowBlur=30;
  poly(corners,gradient(edge,H*.92,matColor,matColor,'#071832'));
  ctx.shadowColor=lit;ctx.shadowBlur=10;
  corners.forEach((a,i)=>line(a,corners[(i+1)%4],lit,2));
  ctx.restore();
  ctx.save();
  ctx.beginPath();corners.forEach(([x,y])=>ctx.lineTo(x,y));ctx.clip();
  glow(W/2,H*.51,H*.44,lit+'29');
  for(let z=-7;z<7.3;z+=.86){
    poly([mat(-3.3,z),mat(3.3,z),mat(3.3,z+.43),mat(-3.3,z+.43)],'#ffffff05');
  }
  for(let i=0;i<4000;i++){
    ctx.fillStyle='#edfffb13';
    ctx.fillRect(W*.5+S*(random()-.5)*.6,edge+random()*H*.67,1,1);
  }
  ctx.restore();
  for(let z of [-6.7,-1.98,1.98,6.7])ground(-2.59,z,2.59,z,'#e6fff9',clamp(S*.04/(18-z),1.4,3.2));
  for(let x of [-2.59,2.59])ground(x,-6.7,x,6.7,'#edfff7',2.5);
  for(let dir of [-1,1])ground(0,dir*1.98,0,dir*6.7,'#e7fff4',2);
  lettering('◆   '+name+'   ◆',W/2,mat(0,7.14)[1],Math.min(S*.014,14),'#acf7e0a6');
  arena=document.createElement('canvas');
  arena.width=canvas.width;arena.height=canvas.height;
  arena.getContext('2d').drawImage(canvas,0,0);
}
// Match shuttles stay separate from the practice floor until the attendant takes them.
let retrieval=null;
function dispatchAttendant(item,winner){
  const half=item.z<0?-1:1;
  const stop=item.x+.39*.84*Math.min(1,H*1.32/S);
  const run=.26+Math.hypot(3.67-stop,half*3.25-item.z)*.063;
  retrieval={item,winner,half,stop,run,start:clock,duration:2*run+.64};
}
function drawUmpire(){
  const [x,y]=proj(-3.64,0,0),k=S/18;
  const signal=retrieval&&clock-retrieval.start<1;
  ctx.save();
  ctx.translate(x,y);ctx.scale(k,k);
  oval(0,0,.6,.13,'#03133275');
  for(const d of [-1,1]){
    line([d*.4,0],[d*.22,-1.56],'#0a1834',.104);
    line([d*.4,0],[d*.22,-1.56],'#9cbad5',.047);
    line([d*.46,0],[d*.34,0],'#0b1530',.09);
  }
  for(let i=1;i<=5;i++){
    const w=.4-i*.029;
    line([-w,-i*.24],[w,-i*.24],'#809cba',.048);
  }
  line([-.27,-1.53],[.39,-1.53],'#ffc454',.14);
  line([-.28,-1.52],[-.35,-2.05],'#254780',.14);
  for(const d of [-1,1]){
    const knee=.37+d*.08;
    line([0,-1.57],[knee,-1.5],'#13233e',.18);
    line([knee,-1.5],[knee-.03,-1.04],'#152544',.136);
    line([knee-.04,-1.04],[knee+.07,-1.04],'#f5fafb',.1);
  }
  poly([[-.24,-2.15],[.18,-2.16],[.21,-1.65],[-.19,-1.6]],'#eaf7fa');
  poly([[-.2,-2.12],[-.08,-1.77],[.15,-2.13],[.07,-2.18],[-.01,-2.04]],'#193354');
  line([-.17,-2.04],[-.1,-1.8],'#96bfd4',.13);
  line([-.1,-1.8],[.27,-1.77],'#e4a378',.09);
  line([.12,-2.06],[.31,-1.99],'#fcffff',.13);
  const call=flight?.lineSignal,calling=!!call&&phase==='wait'&&clock-call.at<(flight.reversed?2.65:3.65);
  const raise=signal?(retrieval.winner===0?-1.75:-2.36):-1.83;
  if(calling&&call.out){
    // OUT: both arms visibly stretched sideways.
    line([.31,-1.99],[.8,-1.99],'#ffc79d',.103);
    line([-.23,-1.99],[-.78,-1.99],'#ffc79d',.103);
  }else if(calling){
    // IN: point down towards the court and line.
    line([.31,-1.99],[.69,-1.52],'#ffc79d',.103);
  }else line([.31,-1.99],[signal?.76:.44,raise],'#ffc79d',.103);
  oval(.005,-2.34,.173,.197,'#f4b889');
  oval(-.035,-2.44,.186,.13,'#111a32');
  line([-.18,-2.43],[.21,-2.43],'#1a3457',.068);
  line([.045,-2.35],[.177,-2.35],'#182638',.058);
  line([.12,-2.25],[.16,-2.25],'#743b35',.021);
  ctx.restore();
}
function drawAttendant(half){
  // One station per half keeps both routes clear of the net.
  const homeZ=half*3.25,homeX=3.67;
  const [bx,by]=proj(homeX+.43,0,homeZ+.38);
  const unit=S/(18-homeZ-.38);
  ctx.save();ctx.translate(bx,by);ctx.scale(unit,unit);
  oval(0,0,.278,.063,'#00122c6b');
  poly([[-.236,-.49],[.236,-.49],[.183,0],[-.183,0]],gradient(-.49,0,'#416489','#132845'));
  for(let i=-2;i<=2;i++)line([i*.081,-.43],[i*.066,-.06],'#708ba5',.023);
  oval(0,-.48,.24,.052,'#0c192d');
  for(const dx of [-.115,.015,.114]){
    poly([[dx,-.454],[dx-.083,-.61],[dx+.045,-.625]],'#fcf7e9');
  }
  line([-.235,-.46],[.235,-.46],'#ffc15d',.044);
  ctx.restore();
  const active=retrieval&&retrieval.half===half;
  const {item,stop,run,start}=active?retrieval:{item:{z:homeZ},stop:homeX,run:1,start:clock};
  const local=clock-start-.055,pickup=.28;
  const back=local>run+pickup;
  const progress=clamp((back?local-run-pickup:run-local)/run,0,1);
  const distance=progress*progress*(3-2*progress);
  const arrival=local-2*run-pickup;
  const carrying=active&&local>=run+pickup/2&&arrival<.24;
  const deposit=back?clamp((arrival+.15)/.17,0,1):0;
  const idle=carrying?0:clamp((progress-.78)/.22,0,1);
  if(active&&local<run+pickup/2)paintResting(ctx,item);
  const bend=Math.sin(Math.PI*clamp((local-run)/pickup,0,1));
  const x=stop+(homeX-stop)*distance;
  const z=item.z+(homeZ-item.z)*distance;
  const [u,v]=proj(x,0,z);
  const k=Math.min(S,H*1.32)*.84/(18-z);
  const stride=Math.sin(local*25)*Math.min(1,progress*10,(1-progress)*10);
  ctx.save();
  ctx.translate(u,v);
  ctx.scale((back&&(progress<1||carrying)?1:-1)*k,k);
  oval(0,0,.41,.09,'#03153366');
  const hip=-.78+.38*bend-.055*Math.abs(stride);
  const skin='#ffcca9',hair='#402137',pink='#fa497f';
  for(const d of [-1,1]){
    const step=d*stride;
    const knee=[.09+.19*step+.16*bend+.065*d,hip+.34-.13*Math.max(step,0)-.17*bend];
    const foot=[.37*step+.115*d-.08*bend,-.068-.24*Math.max(-step,0)];
    line([0,hip],knee,skin,.136);
    line(knee,foot,'#edab88',.115);
    line([foot[0]*.65+knee[0]*.35,foot[1]*.65+knee[1]*.35],foot,'#fcfaff',.122);
    line(foot,[foot[0]+.135,foot[1]],'#fff',.115);
    line([foot[0]-.025,foot[1]+.05],[foot[0]+.16,foot[1]+.05],pink,.04);
  }
  const shoulderX=.12+.23*bend-.09*idle+.12*deposit*(1-idle),shoulderY=hip-.48+.22*bend;
  const faceX=shoulderX+.048,faceY=shoulderY-.28;
  // Swing the ponytail from its tie, then layer the bow over the crown.
  const ink='#291933',rose='#ff4277',pearl='#fff7ee';
  function shape(path,fill){
    ctx.fillStyle=fill;ctx.fill(new Path2D(path));
  }
  ctx.save();ctx.translate(faceX-.14,faceY-.09);
  ctx.scale(.76,.76);ctx.rotate(.28*stride-.49*bend);
  shape('M0 0 Q-.16 -.19 -.32 .02 T-.62 .16 Q-.42 .36 -.22 .17 Q-.1 .044 0 .09Z',gradient(-.1,.24,'#87445c',hair,ink));
  shape('M-.1 -.02 Q-.27 -.04 -.4 .17 Q-.24 .04 -.1 .04Z','#cb7080');
  ctx.restore();
  const swing=.31*stride;
  const farElbow=[shoulderX+.18+swing-.06*idle,shoulderY+.21];
  line([shoulderX,shoulderY],farElbow,'#bd275a',.128);
  line(farElbow,[farElbow[0]+.14-.14*idle,farElbow[1]-.15+.21*bend+.38*idle],'#e8a17b',.097);
  line([shoulderX,shoulderY],[faceX,faceY+.14],skin,.14);
  const left=shoulderX-.163,right=shoulderX+.15;
  poly([[left,shoulderY],[right,shoulderY],[.143,hip],[-.154,hip]],gradient(shoulderY,hip,'#ff93ad',rose,'#a91c54'));
  poly([[left,shoulderY],[right,shoulderY],[shoulderX+.045,shoulderY+.14]],pearl);
  poly([[left+.055,shoulderY],[right-.055,shoulderY],[shoulderX+.04,shoulderY+.076]],'#eeae89');
  oval(shoulderX+.097,shoulderY+.155,.034,.034,'#ffe39a');
  ctx.save();ctx.translate(0,hip);
  shape('M-.17 -.08 L.16 -.08 L.263 .114 Q.01 .186 -.27 .096Z',gradient(-.08,.14,'#202047','#514182','#141b46'));
  for(let j=-2;j<=2;j++)line([j*.06,-.036],[j*.088,.098],'#7466ad',.018);
  line([-.16,-.065],[.157,-.065],pearl,.042);
  shape('M-.258 .068 Q0 .142 .249 .084 L.259 .109 Q0 .171 -.268 .094Z',rose);
  ctx.restore();
  const elbow=[shoulderX-.15-swing*(1-bend)+.155*bend,shoulderY+.194+.104*bend];
  const hand=[.17+.22*bend-.24*stride,(shoulderY+.27+.185*stride)*(1-bend)-.047*bend];
  if(idle){
    hand[0]-=.29*idle;hand[1]+=.22*idle;
  }else if(deposit){
    elbow[0]+=.22*deposit;
    hand[0]+=.36*deposit;hand[1]+=.18*deposit;
  }
  const pivot=[left+.03,shoulderY+.052];
  line(pivot,elbow,'#ea9c79',.107);
  line(pivot,[pivot[0]*.4+elbow[0]*.6,pivot[1]*.4+elbow[1]*.6],rose,.147);
  line(elbow,hand,skin,.102);
  line([hand[0]*.76+elbow[0]*.24,hand[1]*.76+elbow[1]*.24],[hand[0]*.85+elbow[0]*.15,hand[1]*.85+elbow[1]*.15],pearl,.119);
  oval(...hand,.064,.066,skin);
  if(carrying){
    ctx.save();
    const drop=clamp((arrival-.02)/.22,0,1);
    ctx.translate(drop*((bx-u)/k-hand[0]),drop*drop*((by-v-.49*unit)/k-hand[1]));
    poly([[hand[0],hand[1]],[hand[0]+.135,hand[1]-.17],[hand[0]+.21,hand[1]-.04]],'#fff');
    oval(...hand,.047,.047,'#ffce67');ctx.restore();
  }
  ctx.translate(faceX,faceY+.043);ctx.scale(.76,.76);ctx.rotate(.42*bend+.045*stride);
  oval(-.029,-.04,.275,.282,ink);
  oval(-.03,-.067,.26,.253,gradient(-.33,.15,'#924960','#47233b',ink));
  oval(-.183,.057,.069,.067,'#f5a67f');
  oval(.033,.004,.214,.218,gradient(-.2,.23,'#ec9d7d','#ffe4c5','#ffceb0'));
  for(const dx of [-.041,.154]){
    oval(dx,.016,.043,.063,ink);
    oval(dx,.035,.031,.035,'#9c5361');
    oval(dx+.008,.008,.028,.04,'#261933');
    oval(dx-.01,-.009,.016,.019,'white');
    oval(dx+.016,.042,.009,.008,'#ffdb95');
    line([dx-.045,-.036],[dx+.018,-.046],ink,.019);
    oval(dx,.099,.045,.023,'#ff9891');
  }
  shape('M.016 .108 Q.063 .128 .11 .1 Q.073 .211 .016 .108','#ae4258');
  shape('M-.219 -.116 Q-.09 -.31 .197 -.184 L.238 -.038 Q.14 -.08 .099 -.143 Q.07 -.069 -.05 -.058 L-.018 -.121 Q-.14 -.074 -.157 .128 Q-.24 .087 -.219 -.116',hair);
  shape('M-.245 -.155 Q-.041 -.29 .201 -.182 L.234 -.118 Q-.05 -.203 -.227 -.083Z',rose);
  shape('M-.057 -.152 Q.22 -.202 .35 -.104 Q.23 -.067 -.057 -.152Z',pearl);
  shape('M-.229 -.179 Q-.42 -.335 -.35 -.1 L-.228 -.139 Q-.106 -.259 -.209 -.309Z',rose);
  oval(-.236,-.165,.049,.049,'#ffdf84');
  ctx.restore();
}
function drawFeeder(){
  const z=mode==='practice'?-7.08:-4;
  const [x,y]=proj(0,1.6,z);
  const k=S/(18-z),floor=(proj(0,0,z)[1]-y)/k;
  const kick=phase==='fly'&&flight.side===1?clamp(1-elapsed/.14,0,1):0;
  ctx.save();ctx.translate(x,y);ctx.scale(k,k);
  function box(a,b,w,h,r,c){
    ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(a,b,w,h,r);ctx.fill();
  }
  const steel='#a0acb6',black='#1c222b',white='#f6f5ec';
  oval(0,floor,.57,.09,'#00102870');
  // Folding tripod, locking collar and rubber feet.
  for(const d of [0,-1,1]){
    const foot=[d*.45,floor-(d?.02:.14)];
    line([0,floor-.61],foot,black,.072);
    line([0,floor-.6],[foot[0],foot[1]-.045],steel,.035);
    line([0,floor-.18],[d*.32,floor-.215],'#535860',.035);
    box(foot[0]-.064,foot[1]-.052,.128,.088,.024,black);
  }
  line([0,.14],[0,floor-.16],black,.11);
  line([-.009,.18],[-.009,floor-.25],steel,.065);
  line([-.025,.18],[-.025,floor-.31],white,.016);
  box(-.087,floor-.65,.174,.13,.02,black);
  box(.065,floor-.63,.086,.055,.01,'#c04227');
  // Transparent vertical magazine with nested corks.
  box(-.126,-.97,.252,.89,.025,'#17293b');
  box(-.104,-.95,.208,.79,.014,'#90aabb');
  for(let i=0;i<7;i++){
    const a=-.28-i*.087;
    oval(0,a,.042,.047,'#e3be87');
    poly([[-.043,a],[.043,a],[.093,a-.138],[-.093,a-.138]],white);
    line([-.045,a-.015],[.045,a-.015],'#506479',.018);
  }
  box(-.09,-.95,.036,.71,.01,'#ffffff85');
  box(-.14,-.999,.28,.065,.014,black);
  box(-.156,-.303,.312,.117,.021,'#363c41');
  box(-.29,.15,.58,.154,.035,black);
  ctx.translate(0,kick*.033);
  box(-.452,-.214,.904,.437,.075,'#151d27');
  box(-.43,-.206,.86,.39,.065,gradient(-.21,.19,'#fffef6','#dae0df','#8b969e'));
  box(-.414,-.156,.828,.043,.012,'#cd4028');
  box(-.209,-.17,.418,.335,.054,'#111923');
  for(const d of [-1,1]){
    box(d*.145-.048,-.133,.096,.265,.032,'#525761');
    for(let i=0;i<5;i++)line([d*.114,-.097+i*.047],[d*.173,-.097+i*.047],black,.019);
    for(let i=0;i<3;i++)box(d*.312-.067,-.054+i*.044,.134,.02,.009,'#38434c');
    oval(d*.35,.114,.018,.018,'#5b6367');
  }
  box(-.138,.213,.276,.064,.01,'#464d53');
  oval(.085,.244,.021,.021,kick?'#ffae47':'#97e888');
  ctx.restore();
}
function net(){
  // Solid dark mesh with bright, high-contrast cords; never translucent during smashes.
  poly([proj(-2.9,.8,0),proj(2.9,.8,0),proj(2.9,1.52,0),proj(-2.9,1.52,0)],'#071426');
  for(let y=.80;y<1.52;y+=.094)line(proj(-2.9,y,0),proj(2.9,y,0),'#d9edf9',1.25);
  for(let x=-2.9;x<=2.9;x+=.095)line(proj(x,.8,0),proj(x,1.52,0),'#c8e2f3',1.15);
  line(proj(-2.9,1.52,0),proj(2.9,1.52,0),'#fffdf3',4.8);
  line(proj(-2.9,.8,0),proj(2.9,.8,0),'#d7e5ef',1.8);
  for(let x of [-2.9,2.9]){
    oval(...proj(x,0,0),S*.011,4,'#0c1e39');
    line(proj(x,0,0),proj(x,1.57,0),'#0a214a',7);
    line(proj(x,.1,0),proj(x,1.57,0),'#ffb747',3);
  }
}
let bubble=null;
function drawSpeech(){
  if(competitive()&&$('result').textContent)return;
  if(!bubble)return;
  const {u,v,k,near,words,regret}=bubble;
  const size=clamp(k*.25,13,19),pad=size*.75,h=size*2.12;
  ctx.save();ctx.font='900 '+size+'px system-ui,sans-serif';
  const w=Math.min(W-18,Math.ceil(ctx.measureText(words).width)+pad*2);
  const blocks=[$('score'),$('controls'),$('hint'),reviewButton,$('result')].filter(el=>el&&!el.hidden&&el.textContent&&!el.classList.contains('stadium-score')).map(el=>el.getBoundingClientRect());
  if(stadiumBoard)blocks.push(stadiumBoard);
  for(const a of [cpu,p]){
    const [x,y]=proj(a.x,1.98+liftOf(a),a.z),feet=proj(a.x,0,a.z);
    const r=S/(18-a.z)*.75;
    blocks.push({left:x-r,right:x+r,top:y-7,bottom:feet[1]+6});
  }
  if(ball&&phase!=='wait'){
    const [x,y]=proj(ball.x,ball.y,ball.z);
    blocks.push({left:x-30,right:x+30,top:y-36,bottom:y+24});
  }
  const gap=k*.8+w/2+12;
  const candidates=[[u,v-h*.76],[u+gap,v+h*.55],[u-gap,v+h*.55],[u+gap,v-h*.6],[u-gap,v-h*.6],[u,v+2.25*k+h*.55],[W*.5,near?H*.72:H*.22]];
  for(let y=10+h/2;y<H-h/2;y+=h*.6)for(const x of [w/2+10,W-w/2-10,u])candidates.push([x,y]);
  let best=Infinity,bx,by;
  for(const [X,Y] of candidates){
    const x=clamp(X,w/2+8,W-w/2-8),y=clamp(Y,h/2+8,H-h/2-8);
    let cost=Math.hypot(x-u,y-v);
    for(const b of blocks){
      const a=Math.min(x+w/2+6,b.right)-Math.max(x-w/2-6,b.left);
      const d=Math.min(y+h/2+6,b.bottom)-Math.max(y-h/2-6,b.top);
      if(a>0&&d>0)cost+=3000+a*d;
    }
    if(cost<best){best=cost;bx=x;by=y}
  }
  const bg=regret?'#972742':near?'#92faff':'#ffe78a';
  const dx=u-bx,dy=v+.26*k-by;
  const edge=1/Math.max(.001,Math.abs(dx)/(w*.5),Math.abs(dy)/(h*.5));
  const x=bx+dx*edge*.92,y=by+dy*edge*.92;
  const r=Math.hypot(dx,dy)||1;
  ctx.fillStyle=bg;ctx.strokeStyle='#04162c';ctx.lineWidth=2.5;
  ctx.beginPath();ctx.roundRect(bx-w/2,by-h/2,w,h,11);ctx.fill();ctx.stroke();
  if(edge<1)poly([[x-6*dy/r,y+6*dx/r],[x+6*dy/r,y-6*dx/r],[x+dx/r*13,y+dy/r*13]],bg);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=regret?'white':'#071a30';
  ctx.fillText(words,bx,by,w-pad);ctx.restore();
}

// Both players react to a reversal, but only one speaks at a time.
function pointReaction(near){
  if(!competitive()||mode==='online'||!(flight?.leave||flight?.jibe))return;
  const age=clock-flight.taunt-(flight.reversed?.78:0),own=(flight.speaker??1)===(near?0:1);
  if(flight.reversed){
    if(age<0||age>=2.65)return;
    if(!own)return {regret:true,words:age<1.05?flight.oops:null};
    if(age>=1.05)return {regret:false,words:flight.jibe};
    return;
  }
  if(!own||age>=1.85)return;
  const regret=flight.regret!==undefined;
  return {regret,words:regret?flight.oops:flight.jibe||flight.call};
}
const kits=[
  ['#ff6446','#9f1635','#ffdf73'],['#ffd339','#c96010','#211835'],
  ['#bef04a','#248158','#132e40'],['#cd9aff','#5720aa','#ffeb95'],
  ['#ff87ae','#ac195d','#fff0db'],['#25304d','#080f1e','#ffe047'],
  ['#ffecb9','#cc7437','#9a182a'],['#54edab','#086656','#ffe481'],
  ['#ff8038','#b8320c','#251736'],['#e5ecff','#586087','#c32244']
];
function competitorLook(name){
  let n=17;
  for(const ch of name)n=(Math.imul(n,131)+ch.codePointAt(0))>>>0;
  const pick=count=>{const i=n%count;n=Math.floor(n/count);return i};
  const [shirt,base,trim]=kits[pick(kits.length)];
  return {shirt,base,trim,cut:pick(6),style:pick(6),hair:['#171626','#422523','#241714','#804832','#313045'][pick(5)],
    skin:['#ecae80','#a35b38','#d28b58','#ffca96','#75422e'][pick(5)],
    jaw:.139+.009*pick(5),eyes:.055+.006*pick(4),brow:pick(4),beard:pick(5)===1};
}
function rivalHair(look,body,k,limb){
  const {hair,style,trim}=look;
  const tuft=(x,y,w,h)=>oval(...body(x,y),k*w,k*h,hair);
  tuft(0,1.736,look.jaw+.013,style===0?.057:.087);
  if(style===1)for(let j=-2;j<=2;j++)tuft(.068*j,1.759+.036*(2-Math.abs(j)),.064,.081);
  if(style===2)tuft(.015,1.858,.084,.084);
  if(style===3)for(let j=-2;j<=2;j++)poly([body(j*.06-.05,1.75),body(j*.06+.055,1.9-.034*Math.abs(j)),body(j*.06+.06,1.76)],hair);
  if(style===4)poly([body(-.18,1.67),body(-.14,1.81),body(.15,1.85),body(.095,1.78)],hair);
  if(style===5){tuft(-.08,1.736,.113,.083);tuft(.095,1.744,.09,.072)}
  if(style===2||style===3)limb(body(-look.jaw,1.698),body(look.jaw,1.698),.047,trim);
  if(look.beard)poly([body(-.13,1.56),body(-.056,1.504),body(.055,1.504),body(.13,1.56),body(.085,1.46),body(0,1.421),body(-.085,1.46)],hair);
}
function rivalKit(look,body,limb){
  const {cut,trim,base}=look;
  const stripe=(x,y,u,v,t=.048)=>limb(body(x,y),body(u,v),t,trim);
  switch(cut){
    case 0: stripe(-.17,1.03,.18,1.31,.09);stripe(-.17,.92,.17,1.19,.024);break;
    case 1: for(const d of [-1,1])stripe(d*.19,1.28,0,1.11,.077);break;
    case 2: for(const x of [-.11,0,.11])stripe(x,1.32,x,.9);break;
    case 3: poly([body(-.2,1.32),body(0,1.4),body(0,.85),body(-.18,.85)],base);stripe(0,1.34,0,.88,.028);break;
    case 4: for(let i=0;i<3;i++)stripe(-.17,1.2-i*.12,.17,1.2-i*.12);break;
    case 5: for(const d of [-1,1])stripe(d*.19,1.29,d*.13,.9,.072);break;
  }
  poly([body(-.104,1.417),body(0,1.306),body(.104,1.417)],'#182035');
}
function player(a,near){
  ctx.save();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  const {x,z}=a, k=S/(18-z), sw=near?swing:enemySwing;
  const run=clamp(a.run||0,0,1),gait=a.gait||0;
  const velocity=Math.hypot(a.vx||0,a.vz||0)||1;
  const mx=(a.vx||0)/velocity,mz=(a.vz||0)/velocity;
  const reaction=pointReaction(near);
  const teasing=!!reaction,regret=!!reaction?.regret;
  const poseID=flight?.pose??0;
  const wave=teasing?Math.sin((clock-flight.taunt)*15):0;
  const walk=Math.sin(gait)*run;
  const bend=.075*run+.042*Math.cos(gait*2)*run+(regret?.18+.07*wave:0);
  const lift=liftOf(a),jump=lift/.62;
  const at=(dx,y,dz=0)=>proj(x+dx,y+lift,z+dz);
  const look=near?null:(a.look??=competitorLook('opening'));
  const trickAge=!near&&a.trick?(clock-a.trick.start):-1;
  const trickActive=trickAge>=0&&trickAge<1.24;
  const turnedAway=trickActive&&((a.trick.kind==='fake-smash'&&trickAge<.58)||(a.trick.kind==='behind-back'&&trickAge<.86)||(a.trick.kind==='spin-frontback'&&trickAge<.88));
  const shirt=near?'#43e0f9':look.shirt,skin=near?'#e2a073':look.skin,side=near?1:-1;
  const limb=(from,to,width,color)=>line(from,to,color,width*k);
  oval(...proj(x,.01,z),k*(.52-.1*jump),k*.115,'#02243d4d');
  oval(...proj(x,0,z),k*.31,k*.076,'#00193773');
  if(jump>0){
    const [gx,gy]=proj(x,0,z);
    const age=(clock-a.takeoff)/.51;
    ctx.save();ctx.globalAlpha=Math.min(1,jump*1.6);
    oval(gx,gy,k*(.36+age*.54),k*(.08+age*.11),'#ffcf52',true);
    for(const d of [-1,1])for(let i=0;i<3;i++){
      const xx=gx+d*k*(.33+i*.09);
      line([xx,gy-k*.04],[xx+d*k*.035,gy-k*jump*(.31+i*.14)],i===1?'#fff5be':'#ffba33',k*.029);
    }
    ctx.restore();
  }
  for(const dir of [-1,1]){
    // Opposing planting and recovery phases. Lateral chasse and forward/back steps
    // follow the actual path, with a bent knee during the airborne recovery.
    const travel=dir*walk*.38*(1-jump),rise=Math.max(0,-dir*Math.cos(gait))*run*.20*(1-jump);
    const fx=dir*(.22-.10*jump)+mx*travel, fz=mz*travel+side*jump*.27;
    const foot=at(fx,.07+rise+jump*(dir===side?.22:.1),fz);
    const knee=at(dir*.16+mx*travel*.52,.42-bend+rise*.62+jump*.12,fz*.52-side*.08);
    limb(at(dir*.12,.77-bend),knee,.16,skin);
    limb(knee,foot,.113,near?'#c98960':skin);
    limb(at(dir*.12,.8-bend),at(dir*.17,.6-bend),.205,'#0d2141');
    limb(foot,[foot[0],foot[1]-.16*k],.115,'#e9f2ff');
    limb([foot[0]+dir*.085*k,foot[1]],foot,.115,'#f6faff');
    limb([foot[0]+dir*.105*k,foot[1]+k*.054],[foot[0]-dir*.04*k,foot[1]+k*.054],.034,shirt);
  }
  const loadUp=phase==='leap'&&flight.side===(near?0:1);
  const windup=loadUp?Math.sin(Math.PI*elapsed/.21):sw>0?sw/.28:0;
  const lean=teasing?(regret?-.12:.075*wave):sw>0&&a.contact&&!a.contact.miss?clamp(a.contact.x-x,-.37,.37)*windup:loadUp?side*.095*windup:mx*run*.12;
  // Keep the torso geometry stable during the back-facing pose; only the back-view details change.
  const body=(dx,y)=>at(dx+lean*clamp((y-.78)/.75,0,1),y-bend);
  // Fill the pelvis and the moving waist behind the separate leg and jersey shapes.
  poly([body(-.19,.91),body(.19,.91),body(.24,.61),body(.06,.61),body(0,.68),body(-.06,.61),body(-.24,.61)],'#0d2141');
  poly([body(-.185,.96),body(.185,.96),body(.19,.79),body(-.19,.79)],'#0d2141');
  limb(body(-.13,.82),body(.13,.82),.195,'#0c1b35');
  limb(body(0,1.34),body(0,1.51),.16,skin);
  const jersey=gradient(body(0,1.4)[1],body(0,.8)[1],shirt,near?'#197bca':look.base);
  poly([body(-.25,1.37),body(0,1.44),body(.25,1.37),body(.18,.85),body(-.18,.85)],jersey);
  if(!near)rivalKit(look,body,limb);
  else poly([body(-.21,1.2),body(.19,1.04),body(.18,.94),body(-.2,1.11)],'#ffffff35');
  if(near)lettering('7',...body(0,1.055),k*.24,'white');
  const head=body(0,1.61);
  oval(...head,k*(near?.152:look.jaw),k*.176,skin);
  if(near){
    oval(...body(0,1.65),k*.17,k*.15,'#151a2d');
    limb(body(-.147,1.69),body(.147,1.69),.039,shirt);
  }else if(turnedAway){
    // Back-facing head: no eyes or mouth, with a clear hair silhouette and jersey back.
    oval(...body(0,1.615),k*.158,k*.18,look.hair);
    oval(...body(0,1.60),k*.135,k*.15,skin);
    oval(...body(0,1.685),k*.158,k*.095,look.hair);
    // Force an opaque, full-size back panel over the torso throughout the turned-away animation.
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
    poly([body(-.265,1.40),body(0,1.46),body(.265,1.40),body(.215,.81),body(-.215,.81)],look.base);
    poly([body(-.225,1.31),body(0,1.36),body(.225,1.31),body(.19,1.22),body(-.19,1.22)],look.shirt);
    lettering('01',...body(0,1.09),k*.105,'#fff4d2');
  }else{
    // Ears, shaped hair, brows, sclera, iris, nose and a changing mouth.
    for(const d of [-1,1]){
      oval(...body(d*look.jaw,1.605),k*.032,k*.052,'#bd7958');
      oval(...body(d*look.jaw,1.613),k*.019,k*.035,skin);
      limb(body(d*.104,1.645+look.brow*.008),body(d*.033,1.648-(regret?.026:0)),.017+look.brow*.003,look.hair);
      oval(...body(d*look.eyes,1.612),k*.041,k*.026,'#fff4e4');
      const gaze=clamp(((ball?.x??x)-x)*.018,-.012,.012);
      oval(...body(d*look.eyes+gaze,1.611),k*.020,k*.023,'#362b31');
      oval(...body(d*look.eyes+gaze-.008,1.622),k*.009,k*.009,'#fff');
    }
    poly([body(0,1.613),body(-.026,1.568),body(.028,1.563)],'#c5825e');
    limb(body(-.024,1.562),body(.023,1.562),.009,'#a76654');
    if(regret||run>.6||(a.sweat||0)>.35)oval(...body(0,1.526),k*.038,k*.019,'#753a39');
    else limb(body(-.042,1.527),body(.043,1.526),.014,'#82453f');
    rivalHair(look,body,k,limb);
  }
  // Each athlete's sweat is driven by their own accumulated movement and hits.
  // Unequal thresholds, cycle rates and offsets avoid synchronized droplets.
  if(competitive()&&(a.sweat||0)>.025){
    const energy=a.sweat,tempo=near?1.19:.89,offset=near?.11:.63;
    ctx.save();
    const count=energy>.65?4:energy>.28?3:2;
    for(let j=0;j<count;j++){
      const t=(clock*tempo+offset+j*.37)%1,d=j%2?1:-1;
      const [u,v]=body(d*(.176+(.08+run*.15)*Math.sin(t*2.5)),1.77+.14*t-.62*t*t);
      const r=clamp(k*(.03+.018*energy),1.8,4.4);
      ctx.globalAlpha=(.64+.36*energy)*Math.min(1,t*9,(1-t)*4);
      ctx.save();ctx.translate(u,v);ctx.rotate(-d*(.18+.4*run)*(1-t));
      ctx.beginPath();ctx.moveTo(0,-r*2.5);
      ctx.bezierCurveTo(r*.46,-r,r*1.23,-r*.28,r,.35*r);
      ctx.bezierCurveTo(r*.72,r*1.65,-r*.88,r*1.58,-r,0);
      ctx.closePath();ctx.strokeStyle='#07365c';ctx.lineWidth=1.65;ctx.stroke();
      ctx.fillStyle='#41dcff';ctx.fill();oval(-r*.24,-r*.2,r*.31,r*.53,'white');
      ctx.restore();
    }
    ctx.restore();
  }
  if(!near&&spaceMode()){
    oval(...body(0,1.64),k*.25,k*.25,'#b7faff28');
    oval(...body(0,1.64),k*.25,k*.25,planets[planet][4],true);
  }
  if(regret){
    if(!near)for(const d of [-1,1])limb(body(d*.035,1.642),body(d*.105,1.616),.022,'#351424');
    const drop=body(.22,1.72-.16*((clock-flight.taunt)*2%1));
    oval(...drop,k*.036,k*.061,'#70eaff');
  }
  if(reaction?.words){
    const [u,v]=body(0,1.98);
    bubble={u,v,k,near,regret,words:reaction.words};
  }
  // Swing in court coordinates, with a fixed grip-to-string distance.
  const shoulder=body(side*.21,1.32);
  const rest=[side*.66,1.62+.045*Math.sin(clock*3),-side*.38];
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
  const world=q=>proj(x+q[0],q[1]+lift-bend,z+q[2]);
  const anchor=[side*.21+lean*.72,1.32,0];
  const local=c=>[c.x-x,c.y-lift+bend,c.z-z];
  const missed=a.contact?.miss;
  const drive=flight?.type==='スマッシュ'&&!missed;
  const backhand=missed?a.contact.dir*side<0:(a.contact?.x-x)*side<-.14;
  const dir=backhand?-side:side;
  const low=a.contact?.y<1.35;
  const contact=missed?[dir*.71,low?.76:2.15,-side*.48]:a.contact?local(a.contact):rest;
  function arc(t){
    if(t<0)return mix(rest,[dir*.94,low?.55:2.2,side*.32],smooth(t+1));
    const f=Math.min(1,t/.63),ease=1-(1-f)**2;
    const end=low?[dir*.48,1.91,-side*.56]:[-dir*.52,drive?.68:1.02,-side*.47];
    const q=mix(contact,end,ease);
    q[0]+=dir*.30*Math.sin(Math.PI*ease);
    q[1]+=(low?-.19:.16)*Math.sin(Math.PI*ease);
    q[2]-=side*.50*Math.sin(Math.PI*ease);
    if(t>.63){
      const r=smooth((t-.63)/.37);
      const recovered=mix(end,rest,r);
      recovered[1]-=.23*Math.sin(r*Math.PI);
      return recovered;
    }
    return q;
  }
  let q=rest;
  if(trickActive){
    const t=trickAge;
    if(a.trick.kind==='fake-smash'){
      // Big overhead wind-up, a deliberate empty swing, then a tiny underhand scoop.
      if(t<.34)q=mix(rest,[side*.88,2.34,side*.34],smooth(t/.34));
      else if(t<.58)q=mix([side*.88,2.34,side*.34],[side*.98,.82,-side*.18],smooth((t-.34)/.24));
      else if(t<.88)q=mix([side*.98,.82,-side*.18],[side*.58,1.02,-side*.56],smooth((t-.58)/.30));
      else q=mix([side*.58,1.02,-side*.56],rest,smooth((t-.88)/.36));
    }else if(a.trick.kind==='spin-frontback'){
      // Turn away, swing the racket across the body, then snap back to face the opponent.
      if(t<.38)q=mix(rest,[-side*.82,1.52,-side*.72],smooth(t/.38));
      else if(t<.76)q=mix([-side*.82,1.52,-side*.72],[side*.86,1.85,side*.52],smooth((t-.38)/.38));
      else q=mix([side*.86,1.85,side*.52],rest,smooth((t-.76)/.48));
    }else{
      // A quick shoulder turn and a concealed behind-the-back flick.
      if(t<.52)q=mix(rest,[-side*.78,1.12,-side*.62],smooth(t/.52));
      else if(t<.86)q=mix([-side*.78,1.12,-side*.62],[side*.32,.78,-side*.72],smooth((t-.52)/.34));
      else q=mix([side*.32,.78,-side*.72],rest,smooth((t-.86)/.38));
    }
  }else if(teasing)q=bodyPose();
  else if(sw>0&&a.contact){
    const t=1-sw/.28;
    const path=t=>missed&&t<.26?mix(arc(t/.26-1),contact,smooth(t/.26)):arc(missed?(t-.26)/.74:t);
    q=path(t);
    if(t<.66)for(let j=1;j<=6&&t>j*.023;j++)
      line(world(path(t-j*.023)),world(path(t-(j-1)*.023)),drive?'#ffe09b99':'#bdfaff72',k*(7-j)*.009);
  }else if(phase==='leap'&&flight.side===(near?0:1)){
    const t=elapsed/.21;
    const wind=[side*.78,2.24,side*.42];
    q=t<.6?mix(rest,wind,smooth(t/.6)):mix(wind,local(ball),smooth((t-.6)/.4));
  }else if(phase==='fly'&&flight.side===(near?1:0)){
    const r=clamp(1-Math.hypot(ball.x-x,ball.z-z)/2.8,0,1);
    const d=ball.x<x-.18?-1:ball.x>x+.18?1:side;
    const high=smooth((ball.y-1.05)/.85);
    q=mix(rest,[d*.77,.65+high*1.54,side*.23],smooth(r*1.7));
    if(r>.48){
      const v=local(ball).map((n,i)=>n-anchor[i]);
      const f=Math.min(1,1.16/(Math.hypot(...v)||1));
      q=mix(q,anchor.map((n,i)=>n+v[i]*f),.75*smooth((r-.48)/.39));
    }
  }
  function bodyPose(){
    if(regret)return [side*.18,.48,-side*.25];
    const dance=clock-flight.taunt;
    if(poseID===4)return [side*(.82+.12*Math.sin(dance*9)),1.48+.12*Math.sin(dance*15),-side*.28];
    if(poseID===5)return [side*.18,2.24+.10*Math.sin(dance*12),-side*.22];
    if(poseID===6)return [side*(.56+.22*Math.sin(dance*11)),1.28+.18*Math.sin(dance*17),-side*.4];
    if(poseID===7)return [side*.22,.82+.06*Math.sin(dance*8),-side*.18];
    return [side*(.73+.13*wave),poseID===2?2.18:1.08,-side*.25];
  }
  const delta=q.map((v,i)=>v-anchor[i]),dist=Math.hypot(...delta)||.001;
  const axis=delta.map(v=>v/dist);
  // Bend the wrist toward the hitting side, then solve a two-link elbow.
  const lateral=Math.hypot(axis[0],axis[1])||1;
  const normal=[-axis[1]/lateral,axis[0]/lateral,0];
  const wristBend=clamp((1.21-dist)*1.32,0,1.04)*side;
  const grip=q.map((v,i)=>v-.55*(axis[i]*Math.cos(wristBend)+normal[i]*Math.sin(wristBend)));
  const reach=Math.hypot(...grip.map((v,i)=>v-anchor[i]));
  const mid=mix(anchor,grip,.5);
  const flex=Math.sqrt(Math.max(.002,.335**2-reach**2/4));
  const elbow=world([mid[0]+side*flex*.78,mid[1]-flex*.64,mid[2]+side*.08]);
  const hand=world(grip),tip=world(q);
  const freeElbow=trickActive?body(-side*(trickAge<.55?.62:.18),trickAge<.55?1.72:1.02):teasing?body(-side*(poseID===5?.72:.5),regret?1.38:poseID===1?1.07:poseID===5?1.72:poseID===7?1.12:1.46):body(-side*(.38+.19*windup),1.06+.25*windup);
  const palm=trickActive?body(-side*(trickAge<.55?.54:.30),trickAge<.55?1.72:1.30):teasing?(regret?body(-side*.11,1.8):poseID===1?body(-side*.2,1.03):poseID===2?body(-side*.69,1.95+.13*wave):poseID===3?body(-side*.82,1.4+.08*wave):poseID===4?body(-side*.88,1.72+.12*wave):poseID===5?body(-side*.10,2.02+.10*wave):poseID===6?body(-side*(.52+.2*wave),1.48+.22*Math.sin(wave*2)):poseID===7?body(-side*.16,1.02):body(-side*(.49+.19*wave),1.82)):body(-side*(.44+.32*windup),1.02+walk*.17+.5*windup);
  limb(body(-side*.22,1.33),freeElbow,.106,skin);
  limb(freeElbow,palm,.09,skin);
  oval(...palm,k*.063,k*.069,skin);
  limb(shoulder,elbow,.117,skin);oval(...elbow,k*.058,k*.058,skin);limb(elbow,hand,.091,skin);
  for(let d of [-1,1])limb(body(.2*d,1.32),body(.272*d,1.235),.155,shirt);
  limb(hand,mix(hand,tip,.72),.029,'#142444');
  limb(mix(hand,tip,-.14),mix(hand,tip,.19),.056,'#112140');
  oval(...hand,k*.069,k*.068,skin);
  ctx.save();ctx.translate(...tip);ctx.rotate(Math.atan2(tip[1]-hand[1],tip[0]-hand[0])+Math.PI/2);
  oval(0,0,k*.128,k*.17,'#9ed8ed60');
  oval(0,0,k*.128,k*.17,'#f3ffc5',true);
  for(let i=-2;i<=2;i++){
    line([i*k*.037,-k*.12],[i*k*.037,k*.12],'#f3feff90',.65);
    line([-k*.098,i*k*.047],[k*.098,i*k*.047],'#f3feff90',.65);
  }
  ctx.restore();ctx.restore();
}
function celebrate(winner){
  burst={start:clock,winner,impact:flight.type==='スマッシュ'&&winner===flight.side};
  if(!audio||audio.state!=='running')return;
  const tones=winner?[370,277]:[523,659,784];
  tones.forEach((hz,i)=>{
    const o=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime+.085*i;
    o.frequency.value=hz;
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(.045,t+.01);
    gain.gain.exponentialRampToValueAtTime(.0001,t+.38);
    o.connect(gain).connect(audio.destination);o.start(t);o.stop(t+.4);
  });
}
function effects(){
  if(!burst||!ball)return;
  const age=clock-burst.start;
  if(age>1.3)return;
  const [x,y]=proj(ball.x,ball.y,ball.z);
  const color=burst.winner?'#ff876d':'#ffdf74';
  ctx.save();
  if(burst.impact&&age<.55){
    ctx.globalAlpha=1-age/.55;
    oval(x,y,age*S*.26,age*S*.11,color,true);
    glow(x,y,45,'#fff0bfb0');
    for(let i=0;i<20;i++){
      const angle=i*2.4,dist=(40+17*(i%6))*age*2;
      line([x+dist*Math.cos(angle),y+dist*Math.sin(angle)*.6],[x+(dist+9)*Math.cos(angle),y+(dist+9)*Math.sin(angle)*.6],color,2);
    }
  }
  if(!burst.winner){
    ctx.globalAlpha=Math.min(1,(1.3-age)*2);
    for(let i=0;i<52;i++){
      const left=i%2,dx=W*(.08+(i%13)*.024)*age;
      ctx.save();
      ctx.translate(left?dx:W-dx,H*(.7+age*age*.94-age*(1.14+i%9*.1)));
      ctx.rotate(i+age*7);
      ctx.fillStyle=['#ffda68','#60efff','#fff8c5'][i%3];
      ctx.fillRect(-2,-4,4,9);ctx.restore();
    }
  }
  ctx.restore();
}
// Stamp settled shuttles into the arena once. Replay their positions on resize.
function paintResting(surface,item){
  const [x,y]=proj(item.x,0,item.z);
  const r=Math.max(3,S/(18-item.z)*.08);
  surface.save();
  if(surface!==ctx)surface.scale(arena.width/W,arena.height/H);
  surface.translate(x,y);
  surface.fillStyle='#03163766';
  surface.beginPath();
  surface.ellipse(0,0,r*2,r*.65,0,0,Math.PI*2);
  surface.fill();
  surface.rotate(item.angle);
  surface.beginPath();
  surface.moveTo(-r*.43,0);
  surface.lineTo(-r,-2.25*r);
  surface.lineTo(r,-2.25*r);
  surface.lineTo(r*.43,0);
  surface.fillStyle='#e5f0f6';
  surface.fill();
  surface.fillStyle='#12375b';
  surface.fillRect(-.54*r,-.7*r,1.08*r,.35*r);
  surface.fillStyle='#ffe2ac';
  surface.beginPath();
  surface.arc(0,0,.55*r,0,Math.PI*2);
  surface.fill();
  surface.restore();
}
function shuttle(){
  const [x,y]=proj(ball.x,ball.y,ball.z),r=Math.max(4,S/(18-ball.z)*.092);
  if(spaceMode()&&flight?.power!==undefined&&phase==='fly'){
    const tint=planets[planet][4];
    glow(x,y,r*4,tint+'77');
    if(flight.power===3)for(const d of [-1,1]){
      const ox=x+d*r*6*Math.sin(Math.PI*elapsed/flight.T);
      oval(ox,y,r*.59,r,tint+'77');
      poly([[ox,y],[ox-r,y-r*2],[ox+r,y-r*2]],'#dbffff70');
    }
  }
  const smash=flight?.type==='スマッシュ'&&phase==='fly';

  if(smash){
    const hot=competitive()&&form.hot(flight.side,clock);
    trail.slice(1).forEach((v,i)=>{
      const prev=trail[i];
      const a=proj(prev.x,prev.y,prev.z),b=proj(v.x,v.y,v.z);
      line(a,b,'rgba(255,105,18,'+(i+1)*(hot?.15:.09)+')',r*(.8+i*.46)*(hot?1.15:1));
      line(a,b,'rgba(255,247,161,'+(i+1)*.153+')',r*(.2+i*.18));
    });
    if(hot)glow(x,y,r*3.5,'#ff9a3855');
  }
  const visible=ready&&phase==='fly';
  if(visible){
    const radius=r*3+5+Math.sin(clock*9)*1.8;
    const attack=ball.y>=smashHeight&&!defendSmash()&&
      (mode!=='lesson'||lessons[step].type==='スマッシュ')&&
      (mode!=='practice'||smashPractice()||freePractice());
    const high=attack&&ball.y>=jumpHeight;
    const color=high?'#ffd344':attack?'#58bdff':defendSmash()?'#70ffed':'#edff84';
    glow(x,y,radius*1.65,color+'73');
    oval(x,y,radius,radius,'#10213b',true);
    oval(x,y,radius-1,radius-1,color,true);
    if(high)oval(x,y,radius+5,radius+5,color,true);
    if(attack){
      const label=high?'ジャンプ ↓':'通常 ↓';
      const size=clamp(unit()*.025,14,19);
      ctx.save();
      ctx.font='900 '+size+'px system-ui,sans-serif';
      const width=ctx.measureText(label).width+22;
      const cx=clamp(x,width/2+5,W-width/2-5),cy=y-radius-10-size*.82;
      ctx.fillStyle='#051329';ctx.strokeStyle=color;ctx.lineWidth=2;
      ctx.beginPath();ctx.roundRect(cx-width/2,cy-size*.8,width,size*1.6,9);
      ctx.fill();ctx.stroke();
      ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(label,cx,cy+1);ctx.restore();
    }
  }
  ctx.save();ctx.translate(x,y);
  if(phase==='settle')ctx.rotate(flight.tilt*elapsed/.27);
  if(phase==='drop')ctx.rotate(Math.sin(elapsed*10)*.35);
  if(phase==='fly'&&trail.length>=2){
    let prev=trail[trail.length-2],a=proj(prev.x,prev.y,prev.z);
    ctx.rotate(Math.atan2(y-a[1],x-a[0])-Math.PI/2);
  }
  ctx.shadowColor='#052340';ctx.shadowBlur=3;
  poly([[-r*.43,0],[-r*1.05,-r*2.25],[r*1.05,-r*2.25],[r*.43,0]],'#fff');
  ctx.shadowBlur=0;
  for(let i of [-1,0,1])line([i*r*.23,-r*.4],[i*r*.58,-r*2.1],'#adcae1',.7);
  oval(0,0,r*.62,r*.69,'#fff0c3');
  line([-r*.54,-r*.4],[r*.54,-r*.4],'#15284d',1.4);
  ctx.restore();
}
function drawStadiumBoard(){
  stadiumBoard=null;
  if(!competitive())return;
  const compact=W<680||H<490;
  const width=Math.min(compact?Math.min(W*.55,290):W*.43,430);
  const height=clamp(H*.14,75,107);
  const x=compact?9:(W-width)/2,y=Math.max(7,H*.026);
  stadiumBoard={left:x,right:x+width,top:y,bottom:y+height};
  ctx.save();
  // Suspended LED panel, fixed to the arena wall rather than blocking the court.
  for(const px of [x+width*.1,x+width*.9])line([px,0],[px,y+5],'#37445b',3);
  ctx.fillStyle='#243b56';ctx.beginPath();ctx.roundRect(x-3,y-3,width+6,height+6,5);ctx.fill();
  ctx.fillStyle='#050b15';ctx.beginPath();ctx.roundRect(x,y,width,height,3);ctx.fill();
  const captions=['あなた',mode==='online'?badmintonNet.opponent:cupRival||'相手'];
  const labelSize=clamp(height*.13,10,15),digitSize=height*(rallyHits>=5?.36:.43),scoreY=y+height*(rallyHits>=5?.51:.635);
  const center=x+width*.5;
  ctx.textAlign='center';ctx.textBaseline='middle';
  const label=(value,px,py,size,color,max=width*.42)=>{
    ctx.font='800 '+size+'px system-ui,sans-serif';ctx.fillStyle=color;ctx.fillText(value,px,py,max);
  };
  for(let i=0;i<2;i++){
    const px=x+width*(i?.75:.25),color=i?'#ff9b84':'#7fe7ff';
    if(scorePulse?.winner===i&&clock-scorePulse.at<.8){
      ctx.fillStyle=i?'#ff9b8422':'#7fe7ff22';ctx.fillRect(x+width*i*.5+4,y+height*.18,width*.5-8,height*(rallyHits>=5?.51:.77));
    }
    label(captions[i]+(form.hot(i,clock)?' 🔥':''),px,y+height*.27,labelSize,color);
    label(String(points[i]),px,scoreY,digitSize,color);
  }
  label(stadiumCaption,center,y+height*.09,Math.max(9,height*.115),'#b1c7db',width-10);
  label('–',center,scoreY,height*.25,'#91a4ba',width*.12);
  if(rallyHits>=5)line([x+5,y+height*.70],[x+width-5,y+height*.70],'#394657',1);
  if(rallyHits>=5)label('ラリー '+rallyHits+' 回',center,y+height*.855,Math.max(12,height*.18),rallyHits>=12?'#ffdd73':'#f0f7ff',width-12);
  ctx.restore();
}
function draw(){
  const d=Math.min(devicePixelRatio,2);
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const resized=!arena||w!==W||h!==H||canvas.width!==Math.round(w*d);
  if(!resized&&mode==='menu'&&menuDrawn)return;
  menuDrawn=mode==='menu';
  if(resized){
    W=w;H=h;S=Math.min(W*1.63,H*1.53);
    canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
    ctx.setTransform(d,0,0,d,0,0);
    stadium();
    for(const item of marks)paintResting(arena.getContext('2d'),item);
    ctx.drawImage(arena,0,0,W,H);
  }else ctx.drawImage(arena,0,0,W,H);
  if(mode==='menu')return;
  if(phase!=='fly')arenaLights();
  drawStadiumBoard();
  function mark(a,c,ring){
    if(a)oval(...proj(a.x,.015,a.z),S/(18-a.z)*.22,S/(18-a.z)*.08,c,ring);
  }
  if(mode==='practice'){
    if(aim){
      const [tx,ty]=proj(aim.x,.015,aim.z);
      const r=S*.65/(18-aim.z);
      oval(tx,ty,r,r*.42,'#34edff4d');
      oval(tx,ty,r,r*.42,'#8cfcff',true);
      oval(tx,ty,r*.45,r*.19,'#8cfcff',true);
    }
  }
  if(ball&&phase==='fly'&&(mode!=='practice'||flight.side===1))mark(flight,'#bff777',true);
  bubble=null;
  if(ball&&phase!=='wait'){
    const r=Math.max(4,S/(18-ball.z)*.092);
    oval(...proj(ball.x,0,ball.z),r*1.5,r*.56,'#001126b0');
  }
  if(smashZone())drawSmashZone();
  showCourse();
  if(competitive()||(mode==='lesson'&&(step===1||step===2||lessons[step]?.receive)))player(cpu,false);
  if(burst&&clock-burst.start<1){
    for(let i=0;i<10;i++){
      const age=clock-burst.start-i*.065;
      if(age<0||age>.13)continue;
      const x=W*((i*.618+.27)%1),y=H*(.075+.012*(i%5));
      glow(x,y,16,'#9ae8ffb0');
      oval(x,y,2.5,2.5,'#fff');
    }
  }
  if(mode==='practice'||(mode==='lesson'&&flight.side===1&&!lessons[step]?.receive&&!smashZone()))drawFeeder();
  if(competitive())drawAttendant(-1);
  net();
  if(competitive())drawUmpire();
  const behind=ball&&ball.z<p.z-.14&&!ready;
  if(ball&&phase!=='wait'&&behind)shuttle();
  if(competitive()&&p.z>=3.25)drawAttendant(1);
  player(p,true);
  if(competitive()&&p.z<3.25)drawAttendant(1);
  if(ball&&phase!=='wait'&&!behind)shuttle();
  // The net is drawn behind the near-side player so the racket never appears to pass behind the net.
  effects();
  drawSpeech();
  if(lessonGuide()&&smashZone()){if(!gesture)smashGuide()}
  else if(lessonGuide()&&lessons[step].course)courseGuide();
  else if(!window.GameTutorial?.training&&lessonGuide()){
    const len=unit()*Math.abs(lessons[step].swipe),dir=Math.sign(lessons[step].swipe);
    const x=W*.77,y=H*.64,end=y+dir*len;
    line([x,y],[x,end],'#10244280',13);
    line([x,y],[x,end],'#edff84',6);
    poly([[x-13,end-dir*15],[x,end+dir*4],[x+13,end-dir*15]],'#edff84');
    const t=(clock%1.3)/1.3,tip=y+dir*len*t;
    oval(x,tip,16,16,'#efffd454');
    oval(x,tip,16,16,'#edff84',true);
    line([x,tip],[x+6,tip+18],'#ffdfbf',10);
    oval(x+12,tip+21,12,11,'#ffdfbf');
  }
}
let last=performance.now();
function frame(now){
  const dt=Math.min(.045,(now-last)/1000);
  last=now;
  if(review.open){
    if(playing){
      videoTime=Math.min(4000,videoTime+dt*1000);
      if(videoTime>=4000)playing=false;
    }
    if(playing||videoTime===4000||screenMS.clientWidth!==reviewW||screenMS.clientHeight!==reviewH){
      if(playing||!reviewDone||screenMS.clientWidth!==reviewW||screenMS.clientHeight!==reviewH)renderReview();
      reviewDone=!playing;
    }
  }else if(!practiceDialog.open&&!pauseDialog.open&&!(mode==='online'&&badmintonNet.paused)){
    update(dt);athleteMotion(dt);
    if((competitive()||mode==='practice')&&ball&&(phase==='fly'||phase==='drop')){
      const history=flight.record??=[];
      history.push({x:ball.x,y:ball.y,z:ball.z,t:clock});
      while(history.length>2&&history[1].t<clock-.48)history.shift();
    }
    draw();
  }
  requestAnimationFrame(frame);
}

if(window.GameTutorial?.training)window.GameTutorial.follow(()=>{
  if(!lessonGuide()||!H||lessons[step].course||smashZone())return;
  const dy=unit()*lessons[step].swipe/H;
  return [canvas,[.77,.64,.77,.64+dy],'drag','shot'+step];
});
boot();requestAnimationFrame(frame);
