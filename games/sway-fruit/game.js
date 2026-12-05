function bootSwayFruit(){
  'use strict';
  const m=createSwayFruit(),$=id=>document.getElementById(id),cv=$('game'),ctx=cv.getContext('2d');
  const {W,H,CX,CY,HALF,SEA,SPAWN,DT}=m;
  const board=l=>'sway-fruit:'+l, fmt=n=>n.toLocaleString('ja-JP');
  let activePointer=null,finishSent=false,last=0,acc=0,notice='',noticeUntil=0,imported=false;
  let splash=null,splashTime=0;
  const buttons=[...document.querySelectorAll('[data-level]')];
  const levelSelect=$('levelSelect'),score=$('score'),best=$('best'),next=$('next'),tilt=$('tilt'),status=$('status'),overlay=$('end');
  const bestFor=l=>{
    try{return Math.max(Number(JSON.parse(localStorage.getItem('mini-games.manual-ranking.v1.'+board(l))||'0'))||0,Number(localStorage.getItem('mini-games.transferred-personal.v1.'+board(l)))||0);}
    catch{return 0;}
  };
  function announce(t){notice=t;noticeUntil=performance.now()+2100;}
  function sync(){
    const s=m.state;
    levelSelect.value=s.level;
    score.textContent=fmt(s.score);best.textContent=fmt(bestFor(s.level));
    next.textContent=m.fruits[s.next].icon;next.setAttribute('aria-label',m.fruits[s.next].name);
    const degrees=Math.round(s.angle*180/Math.PI);
    tilt.textContent=degrees===0?'水平':(degrees<0?'左 ':'右 ')+Math.abs(degrees)+'°';
    $('tiltMarker').style.left=(50+s.angle/m.levels[s.level].limit*47)+'%';
    $('levelDesc').textContent=m.levels[s.level].desc;
    const roll=m.seaMotion().roll;
    $('waveStatus').textContent=Math.abs(roll)<.035?'波：穏やか':roll<0?'波：左へ ←':'波：右へ →';
    status.textContent=s.over?'海に落ちた！':s.won?'🍉 スイカ完成！ さらに高得点を目指そう':s.combo>=2&&s.chainTime>0?s.combo+'連鎖！':performance.now()<noticeUntil?notice:imported?'引き継ぎプレイ・共有ランキング対象外':'落とす場所を選んで離そう';
    overlay.hidden=!s.over||Boolean(splash&&performance.now()-splashTime<650);
    if(s.over){$('finalScore').textContent=fmt(s.score);$('finalCombo').textContent='最大連鎖 '+s.maxCombo+' ／ '+(s.won?'スイカ完成！':'次はスイカを目指そう');}
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.level===s.level)));
  }
  function start(level,ask=true){
    const s=m.state;
    if(ask&&!s.over&&s.drops>0&&!confirm('今のプレイを終了して、新しく始める？')){levelSelect.value=s.level;return;}
    m.reset(level,(Date.now()^Math.floor(Math.random()*4294967296))>>>0);finishSent=false;imported=false;
    activePointer=null;notice='';noticeUntil=0;acc=0;splash=null;
    globalThis.MiniRank?.start(board(level));sync();
  }
  globalThis.MiniTransfer=Object.freeze({
    export:()=>m.exportState(),
    import(data){
      m.importState(data);activePointer=null;finishSent=false;imported=true;acc=0;splash=null;
      globalThis.MiniRank?.start(board(m.state.level));globalThis.MiniRank?.assist();sync();
    }
  });
  function drawWave(y,amp,color,t,phase){
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,H);
    for(let x=0;x<=W+8;x+=8)ctx.lineTo(x,y+Math.sin(x/85-t*.95+phase)*amp+Math.sin(x/38+t*.8)*amp*.28);
    ctx.lineTo(W,H);ctx.closePath();ctx.fill();
  }
  function drawOcean(t,cfg){
    const depth=ctx.createLinearGradient(0,SEA-cfg.wave*1.4,0,H);
    depth.addColorStop(0,'rgba(77,201,224,.96)');depth.addColorStop(.3,'#269ac1');depth.addColorStop(1,'#114c86');
    ctx.fillStyle=depth;ctx.beginPath();ctx.moveTo(0,H);
    for(let x=0;x<=W;x+=4)ctx.lineTo(x,m.waterY(x));
    ctx.lineTo(W,H);ctx.closePath();ctx.fill();
    ctx.save();ctx.clip();
    drawWave(SEA+60,cfg.wave*.32,'rgba(135,233,243,.14)',t,1.1);
    drawWave(SEA+100,cfg.wave*.38,'rgba(5,70,145,.22)',t,2.4);
    ctx.restore();
    ctx.beginPath();
    for(let x=0;x<=W;x+=4){const y=m.waterY(x);if(x===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
    ctx.strokeStyle='rgba(230,255,255,.88)';ctx.lineWidth=cfg.wave>30?4:2.5;ctx.stroke();
    ctx.lineCap='round';
    for(let i=0;i<29;i++){
      const x=((i*89+t*(32+cfg.wave*.9))%(W+100))-50;
      const offset=5+(i%4)*6,y=m.waterY(x)+offset,len=14+(i%5)*7;
      ctx.strokeStyle='rgba(232,255,255,'+(.22+(i%4)*.13)+')';ctx.lineWidth=1.8+(i%3)*.85;
      ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+len*.5,y-3,x+len,m.waterY(x+len)+offset);ctx.stroke();
    }
    // Continuous spray where the moving water meets the hull.
    for(const side of [-1,1]){
      const p=m.world(side*(HALF-12),19),water=m.waterY(p.x);
      const wet=Math.max(0,Math.min(1,(p.y-water+26)/34));
      if(wet<=0)continue;
      for(let i=0;i<14;i++){
        const f=(t*(.85+cfg.wave*.015)+i*.137)%1;
        const x=p.x+side*(f*(18+cfg.wave*.65)+i%4*3);
        const y=m.waterY(x)-Math.sin(Math.PI*f)*(9+wet*(18+cfg.wave*.65));
        ctx.globalAlpha=(1-f)*wet*.85;ctx.fillStyle=i%3===0?'#fff':'#c5f8ff';
        ctx.beginPath();ctx.ellipse(x,y,2+i%3,1.6+i%2,side*f,0,Math.PI*2);ctx.fill();
      }
      ctx.globalAlpha=1;
    }
    // A separate splash burst at the fruit's entry point.
    if(splash){
      const age=Math.max(0,(performance.now()-splashTime)/1000);
      if(age<1.2){
        ctx.globalAlpha=1-age/1.2;ctx.fillStyle='#e0fbff';
        for(let i=0;i<34;i++){
          const dx=(i/33-.5)*220*age,dy=-(45+i%7*22)*age+155*age*age;
          ctx.beginPath();ctx.arc(splash.x+dx,splash.y+dy,2.5+i%4,0,Math.PI*2);ctx.fill();
        }
        ctx.strokeStyle='#d0fbff';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(splash.x,splash.y,8+age*100,3+age*15,0,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;
      }
    }
  }
  function drawFruit(b,ghost=false){
    const f=m.fruits[b.level],r=f.r,stretch=b.squash||0;
    ctx.save();ctx.translate(b.x,b.y);ctx.rotate((b.spin||0)*.45);
    ctx.scale(1+stretch*.55,1-stretch*.55);
    if(ghost)ctx.globalAlpha=.87;
    const g=ctx.createRadialGradient(-r*.35,-r*.4,r*.08,0,0,r);
    g.addColorStop(0,'#fff7db');g.addColorStop(.26,f.color);g.addColorStop(1,f.color);
    ctx.fillStyle=g;ctx.strokeStyle='rgba(41,43,63,.24)';ctx.lineWidth=2.3;
    ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.font=Math.round(r*1.48)+'px system-ui, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(f.icon,0,r*.06);
    ctx.restore();
  }
  function draw(t){
    const s=m.state,cfg=m.levels[s.level];
    ctx.clearRect(0,0,W,H);
    const storm=s.level==='storm',ocean=s.level==='ocean';
    const sky=ctx.createLinearGradient(0,0,0,H);
    sky.addColorStop(0,storm?'#3b5275':ocean?'#6eb2dd':'#a4dcfa');
    sky.addColorStop(.62,storm?'#9db5bd':ocean?'#c8e4ee':'#fff1ce');sky.addColorStop(1,'#6bbdd4');
    ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    if(!storm){ctx.fillStyle='rgba(255,255,235,.9)';ctx.beginPath();ctx.arc(635,80,37,0,Math.PI*2);ctx.fill();}
    ctx.fillStyle=storm?'rgba(64,79,101,.67)':'rgba(255,255,255,.66)';
    for(const [base,y,k] of [[100,75,1],[300,112,.65],[560,145,.82],[780,56,1.1]]){
      const x=((base-t*(storm?12:3)+120)%(W+240)+W+240)%(W+240)-120;
      ctx.beginPath();ctx.ellipse(x,y,72*k,17*k,0,0,Math.PI*2);ctx.ellipse(x+5,y-10*k,35*k,23*k,0,0,Math.PI*2);ctx.fill();
    }
    const far=ctx.createLinearGradient(0,282,0,SEA);
    far.addColorStop(0,storm?'#5b879b':'#7dbdd5');far.addColorStop(1,storm?'#285e8d':'#42a3ca');
    drawWave(288,3,far,t*.27,1);
    drawWave(333,cfg.wave*.16,storm?'#527e9b':'#66b6d5',t*.46,2.1);
    drawWave(382,cfg.wave*.34,storm?'#336e97':'#55afcf',t*.74,.7);
    drawWave(430,cfg.wave*.55,storm?'#255b87':'#369dc5',t*.96,1.8);
    ctx.save();ctx.globalAlpha=.55;ctx.strokeStyle='#d6f4fb';ctx.lineCap='round';ctx.lineWidth=1.7;
    for(let i=0;i<19;i++){
      const x=((i*131-t*(18+i%3*7))%(W+60)+W+60)%(W+60)-30;
      const y=305+(i%5)*31+Math.sin(x/75-t+i)*cfg.wave*.18;
      ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+13,y-2,x+27+i%4*5,y+1);ctx.stroke();
    }
    ctx.restore();
    if(storm){
      ctx.strokeStyle='rgba(211,232,246,.32)';ctx.lineWidth=1.2;ctx.beginPath();
      for(let i=0;i<65;i++){const x=((i*97-t*165)%(W+70)+W+70)%(W+70),y=(i*61+t*270)%(H+30)-30;ctx.moveTo(x,y);ctx.lineTo(x-11,y+25);}
      ctx.stroke();
    }
    ctx.save();ctx.translate(CX,CY+m.seaMotion().heave);ctx.rotate(s.angle);
    ctx.fillStyle='#253f60';ctx.strokeStyle='#1e334c';ctx.lineWidth=3;
    ctx.beginPath();ctx.moveTo(-HALF-13,0);ctx.lineTo(HALF+13,0);ctx.lineTo(HALF-45,55);ctx.quadraticCurveTo(0,77,-HALF+45,55);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle='#f7bc64';ctx.fillRect(-HALF-9,-7,HALF*2+18,13);
    ctx.fillStyle='rgba(255,223,155,.18)';ctx.fillRect(-HALF,-cfg.wall,HALF*2,cfg.wall);
    if(!s.over&&s.cool<=0){
      const f=m.fruits[s.current];
      ctx.save();ctx.strokeStyle='rgba(36,75,93,.40)';ctx.lineWidth=1.8;ctx.setLineDash([6,8]);ctx.beginPath();ctx.moveTo(s.aim,SPAWN+f.r);ctx.lineTo(s.aim+Math.tan(s.angle)*(-SPAWN-f.r),-2);ctx.stroke();ctx.restore();
      drawFruit({level:s.current,x:s.aim,y:SPAWN},true);
    }
    for(const b of s.fruits)drawFruit(b);
    ctx.lineCap='round';ctx.strokeStyle='#8a532e';ctx.lineWidth=13;ctx.beginPath();ctx.moveTo(-HALF,-cfg.wall);ctx.lineTo(-HALF,0);ctx.lineTo(HALF,0);ctx.lineTo(HALF,-cfg.wall);ctx.stroke();
    ctx.strokeStyle='#edb66b';ctx.lineWidth=7;ctx.stroke();
    ctx.strokeStyle='#ffe3a6';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-HALF-5,-cfg.wall);ctx.lineTo(-HALF+5,-cfg.wall);ctx.moveTo(HALF-5,-cfg.wall);ctx.lineTo(HALF+5,-cfg.wall);ctx.stroke();
    ctx.fillStyle='#f6d394';ctx.font='800 16px system-ui';ctx.textAlign='center';ctx.fillText('FRUIT  CARGO',0,35);
    ctx.restore();
    drawOcean(t,cfg);
  }
  function updateAim(ev){
    const r=cv.getBoundingClientRect(),wx=(ev.clientX-r.left)*W/r.width;
    m.aim((wx-CX+SPAWN*Math.sin(m.state.angle))/Math.cos(m.state.angle));
  }
  function release(){
    if(m.state.over)return;
    if(!m.drop())announce(m.state.cool>0?'次の果物を準備中…':'少し待って、別の場所に落とそう');
  }
  cv.addEventListener('pointerdown',e=>{
    if(activePointer!==null||m.state.over||e.button!==0)return;
    e.preventDefault();cv.focus({preventScroll:true});activePointer=e.pointerId;
    try{cv.setPointerCapture(e.pointerId);}catch{}
    updateAim(e);
  });
  cv.addEventListener('pointermove',e=>{
    if(e.pointerId===activePointer||(activePointer===null&&e.pointerType==='mouse'))updateAim(e);
  });
  cv.addEventListener('pointerup',e=>{
    if(e.pointerId!==activePointer)return;
    e.preventDefault();updateAim(e);activePointer=null;release();
  });
  cv.addEventListener('pointercancel',e=>{if(e.pointerId===activePointer)activePointer=null;});
  cv.addEventListener('lostpointercapture',e=>{if(e.pointerId===activePointer)activePointer=null;});
  cv.addEventListener('keydown',e=>{
    if(['ArrowLeft','ArrowRight',' ','Enter'].includes(e.key)){
      e.preventDefault();
      if(e.key==='ArrowLeft')m.aim(m.state.aim-18);else if(e.key==='ArrowRight')m.aim(m.state.aim+18);else if(!e.repeat)release();
    }
  });
  levelSelect.addEventListener('change',()=>start(levelSelect.value));
  buttons.forEach(b=>b.addEventListener('click',()=>start(b.dataset.level)));
  $('restart').addEventListener('click',()=>start(m.state.level));
  $('retry').addEventListener('click',()=>{start(m.state.level,false);cv.focus();});
  const guide=$('fruitGuide');
  m.fruits.forEach((f,i)=>{const li=document.createElement('li');li.textContent=(i+1)+'. '+f.icon+' '+f.name;guide.append(li);});
  function resize(){
    const r=cv.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1);
    const w=Math.max(1,Math.round(r.width*dpr)),h=Math.max(1,Math.round(r.height*dpr));
    if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}
    ctx.setTransform(w/W,0,0,h/H,0,0);
  }
  if(typeof ResizeObserver==='function')new ResizeObserver(resize).observe(cv);
  window.addEventListener('resize',resize);resize();
  document.addEventListener('visibilitychange',()=>{last=0;acc=0;activePointer=null;});
  function frame(now){
    if(!last)last=now;
    acc+=Math.min(.075,(now-last)/1000);last=now;
    while(acc>=DT){m.step();acc-=DT;}
    if(m.state.over&&!finishSent){
      finishSent=true;
      const fallen=m.state.fruits.filter(b=>Math.abs(b.x)>HALF||b.y>m.fruits[b.level].r).map(b=>m.world(b.x,b.y)).sort((a,b)=>b.y-a.y)[0];
      if(fallen){const x=Math.max(0,Math.min(W,fallen.x));splash={x,y:m.waterY(x)};splashTime=now;}
      globalThis.MiniRank?.finish(m.state.score);
    }
    draw(m.state.elapsed);sync();requestAnimationFrame(frame);
  }
  start('harbor',false);requestAnimationFrame(frame);
}
bootSwayFruit();
