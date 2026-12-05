function bootSwayFruit(){
  'use strict';
  const m=createSwayFruit(),$=id=>document.getElementById(id),cv=$('game'),ctx=cv.getContext('2d');
  const {W,H,CX,CY,HALF,SEA,SPAWN,DT}=m;
  const board=l=>'sway-fruit:'+l, fmt=n=>n.toLocaleString('ja-JP');
  let activePointer=null,finishSent=false,last=0,acc=0,notice='',noticeUntil=0,imported=false;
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
    status.textContent=s.over?'海に落ちた！':s.won?'🍉 スイカ完成！ さらに高得点を目指そう':s.combo>=2&&s.chainTime>0?s.combo+'連鎖！':performance.now()<noticeUntil?notice:imported?'引き継ぎプレイ・共有ランキング対象外':'落とす場所を選んで離そう';
    overlay.hidden=!s.over;
    if(s.over){$('finalScore').textContent=fmt(s.score);$('finalCombo').textContent='最大連鎖 '+s.maxCombo+' ／ '+(s.won?'スイカ完成！':'次はスイカを目指そう');}
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.level===s.level)));
  }
  function start(level,ask=true){
    const s=m.state;
    if(ask&&!s.over&&s.drops>0&&!confirm('今のプレイを終了して、新しく始める？')){levelSelect.value=s.level;return;}
    m.reset(level,(Date.now()^Math.floor(Math.random()*4294967296))>>>0);finishSent=false;imported=false;
    activePointer=null;notice='';noticeUntil=0;acc=0;
    globalThis.MiniRank?.start(board(level));sync();
  }
  globalThis.MiniTransfer=Object.freeze({
    export:()=>m.exportState(),
    import(data){
      m.importState(data);activePointer=null;finishSent=false;imported=true;acc=0;
      globalThis.MiniRank?.start(board(m.state.level));globalThis.MiniRank?.assist();sync();
    }
  });
  function drawWave(y,amp,color,t,phase){
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,H);
    for(let x=0;x<=W+8;x+=8)ctx.lineTo(x,y+Math.sin(x/58+t*.7+phase)*amp+Math.sin(x/25-t*.45)*amp*.25);
    ctx.lineTo(W,H);ctx.closePath();ctx.fill();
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
    const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,s.level==='storm'?'#7e9db8':'#b9e9fb');sky.addColorStop(.72,'#f7f4ce');sky.addColorStop(1,'#7cceda');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    ctx.fillStyle='rgba(255,255,235,.9)';ctx.beginPath();ctx.arc(635,80,37,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.55)';
    for(const [x,y,k] of [[100,75,1],[300,112,.65],[560,145,.82]]){ctx.beginPath();ctx.ellipse(x,y,62*k,13*k,0,0,Math.PI*2);ctx.ellipse(x+5,y-10*k,29*k,21*k,0,0,Math.PI*2);ctx.fill();}
    drawWave(SEA-8,5,'#6cbcd0',t,1);
    ctx.save();ctx.translate(CX,CY);ctx.rotate(s.angle);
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
    drawWave(SEA+12,5,'rgba(29,133,169,.73)',t,2.9);drawWave(SEA+32,4,'rgba(35,151,187,.65)',t,.4);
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
    if(m.state.over&&!finishSent){finishSent=true;globalThis.MiniRank?.finish(m.state.score);}
    draw(now/1000);sync();requestAnimationFrame(frame);
  }
  start('harbor',false);requestAnimationFrame(frame);
}
bootSwayFruit();
