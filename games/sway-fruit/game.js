function bootSwayFruit(){
  'use strict';
  const m=createSwayFruit(),$=id=>document.getElementById(id),cv=$('game'),ctx=cv.getContext('2d');
  const {W,H,CX,CY,HALF,SEA,SPAWN,DT}=m;
  const board=l=>'sway-fruit:'+l, fmt=n=>n.toLocaleString('ja-JP');
  let activePointer=null,finishSent=false,last=0,acc=0,notice='',noticeUntil=0,imported=false;
  let splash=null,splashTime=0;
  const buttons=[...document.querySelectorAll('[data-level]')];
  const levelSelect=$('levelSelect'),score=$('score'),best=$('best'),next=$('next'),tilt=$('tilt'),status=$('status'),overlay=$('end');
  for(const [id,cfg] of Object.entries(m.levels)){
    if(![...levelSelect.options].some(o=>o.value===id)){
      const option=document.createElement('option');option.value=id;option.textContent=cfg.label+'（特殊）';levelSelect.append(option);
    }
  }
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
    window.MiniQuality?.start({restart:true});m.reset(level,(Date.now()^Math.floor(Math.random()*4294967296))>>>0);finishSent=false;imported=false;
    activePointer=null;notice='';noticeUntil=0;acc=0;splash=null;
    globalThis.MiniRank?.start(board(level));sync();
  }
  globalThis.MiniTransfer=Object.freeze({
    export:()=>m.exportState(),
    import(data){
      window.MiniQuality?.block();m.importState(data);activePointer=null;finishSent=false;imported=true;acc=0;splash=null;
      globalThis.MiniRank?.start(board(m.state.level));(globalThis.MiniQuality?.block(),globalThis.MiniRank?.assist());sync();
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
    ctx.save();ctx.lineCap='round';for(let i=0;i<44;i++){const x=(i*103+t*32)%(W+70)-35,y=m.waterY(x)+16+i%9*13,len=10+i%7*5;ctx.strokeStyle='rgba(182,240,243,'+(.08+i%4*.035)+')';ctx.lineWidth=1+i%3*.6;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+len*.5,y-2,x+len,y);ctx.stroke();}ctx.restore();
    ctx.lineCap='round';
    for(let i=0;i<29;i++){
      const x=((i*89+t*(32+cfg.wave*.9))%(W+100))-50;
      const offset=5+(i%4)*6,y=m.waterY(x)+offset,len=14+(i%5)*7;
      ctx.strokeStyle='rgba(232,255,255,'+(.22+(i%4)*.13)+')';ctx.lineWidth=1.8+(i%3)*.85;
      ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+len*.5,y-3,x+len,m.waterY(x+len)+offset);ctx.stroke();
    }
    // Continuous spray where the moving water meets the hull.
    for(const side of [-1,1]){
      const p=m.world(side*(HALF+53),side===1?12:25),water=m.waterY(p.x);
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
  const fruitImages=new Map();
  function fruitImage(level){
    if(fruitImages.has(level))return fruitImages.get(level);
    const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
    const q=canvas.getContext('2d');q.translate(128,128);q.scale(111,111);
    const colors=[['#ff9e96','#d94158','#811632'],['#c8b2ff','#8053bc','#392366'],['#ffb59f','#f05257','#a62043'],['#ffe9a1','#f4a333','#ba551a'],['#ffc2a2','#e24b46','#941f32'],['#f7f0a0','#adca58','#617b36'],['#ffe7bf','#f6a296','#bf536f'],['#ffe4a2','#d5a03d','#915d27'],['#edf4b7','#adc974','#4b7b4a'],['#a2e0a1','#42a568','#164e3b']];
    const pal=colors[level];
    function shade(x,y,r){const z=q.createRadialGradient(x-r*.37,y-r*.45,r*.02,x,y,r*1.12);z.addColorStop(0,pal[0]);z.addColorStop(.4,pal[1]);z.addColorStop(.84,pal[1]);z.addColorStop(1,pal[2]);return z;}
    function ball(x,y,r){q.beginPath();q.arc(x,y,r,0,Math.PI*2);q.fillStyle=shade(x,y,r);q.fill();q.strokeStyle='rgba(22,32,38,.2)';q.lineWidth=.018;q.stroke();}
    function leaf(x,y,angle,size=.32){q.save();q.translate(x,y);q.rotate(angle);q.scale(size,size);const gr=q.createLinearGradient(0,-.6,0,.5);gr.addColorStop(0,'#c1dc80');gr.addColorStop(.45,'#649e4e');gr.addColorStop(1,'#28583e');q.fillStyle=gr;q.beginPath();q.moveTo(0,0);q.quadraticCurveTo(.65,-.8,1.6,-.1);q.quadraticCurveTo(.7,.7,0,0);q.fill();q.strokeStyle='#c9e199';q.lineWidth=.04;q.beginPath();q.moveTo(.1,0);q.lineTo(1.4,-.1);q.stroke();q.restore();}
    function outline(){q.beginPath();if(level===2){q.moveTo(0,-.88);q.bezierCurveTo(-.96,-1,-1.03,-.35,-.69,.29);q.bezierCurveTo(-.43,.78,-.15,.94,0,.98);q.bezierCurveTo(.26,.92,.71,.49,.86,.02);q.bezierCurveTo(1.08,-.7,.61,-.98,0,-.88);}
    else if(level===4||level===6){q.moveTo(0,-.68);q.bezierCurveTo(-.57,-1.03,-1,-.69,-.99,-.1);q.bezierCurveTo(-.96,.6,-.56,1,0,.88);q.bezierCurveTo(.58,1,.96,.55,.99,-.1);q.bezierCurveTo(1,-.69,.57,-1.03,0,-.68);}
    else if(level===5){q.moveTo(0,-.98);q.bezierCurveTo(-.45,-.9,-.36,-.32,-.72,-.15);q.bezierCurveTo(-1.18,.43,-.82,1,0,.96);q.bezierCurveTo(.82,1,1.18,.43,.72,-.15);q.bezierCurveTo(.36,-.32,.45,-.9,0,-.98);}
    else q.ellipse(0,level===7?.12:.035,level===7?.78:.96,level===7?.82:.93,0,0,Math.PI*2);q.closePath();}
    if(level===0){q.strokeStyle='#507642';q.lineCap='round';q.lineWidth=.07;q.beginPath();q.moveTo(-.43,.02);q.quadraticCurveTo(-.28,-.64,.16,-.88);q.quadraticCurveTo(.36,-.56,.48,.02);q.stroke();leaf(.15,-.86,-.3);ball(-.43,.29,.51);ball(.48,.24,.48);}
    else if(level===1){leaf(-.1,-.78,-2.65);leaf(.02,-.82,-.32);for(const [x,y,r] of [[-.45,-.4,.38],[.02,-.48,.39],[.48,-.35,.36],[-.57,.05,.37],[.52,.08,.39],[-.12,.09,.4],[.19,.39,.39],[-.33,.48,.33],[.02,.7,.27]])ball(x,y,r);}
    else{
      outline();q.fillStyle=shade(0,0,1);q.fill();q.strokeStyle='rgba(20,35,44,.24)';q.lineWidth=.024;q.stroke();
      q.save();outline();q.clip();
      if([2,3,5].includes(level)){for(let i=0;i<156;i++){const y=-.92+(i%13)*.15,x=-.93+Math.floor(i/13)*.17+(i%2)*.04;q.fillStyle=level===2?'rgba(123,30,48,.43)':'rgba(92,65,32,.15)';q.beginPath();q.ellipse(x,y,level===2?.019:.012,level===2?.033:.014,-.2,0,Math.PI*2);q.fill();if(level===2){q.fillStyle='#ffe4a3';q.beginPath();q.ellipse(x-.004,y-.008,.009,.019,-.2,0,Math.PI*2);q.fill();}}}
      if(level===9){for(let i=-3;i<=3;i++){const x=i*.30;q.fillStyle=i%2===0?'rgba(8,74,44,.58)':'rgba(207,231,131,.18)';q.beginPath();q.moveTo(x*.43,-1.1);q.bezierCurveTo(x-.12,-.52,x+.1,.23,x*.43,1.1);q.lineTo(x*.43+.13,1.1);q.bezierCurveTo(x+.27,.23,x+.04,-.52,x*.43+.1,-1.1);q.closePath();q.fill();}}
      if(level===7||level===8){q.strokeStyle=level===7?'rgba(132,82,26,.46)':'rgba(247,247,204,.65)';q.lineWidth=level===7?.025:.017;for(let i=-10;i<=10;i++){const v=i*.23;q.beginPath();q.moveTo(-1.2,v-1.2);q.lineTo(1.2,v+1.2);q.moveTo(-1.2,v+1.2);q.lineTo(1.2,v-1.2);q.stroke();}}
      if(level===6){q.strokeStyle='rgba(145,47,69,.44)';q.lineWidth=.029;q.beginPath();q.moveTo(.02,-.7);q.bezierCurveTo(.32,-.3,.25,.39,.01,.88);q.stroke();}
      const overlay=q.createLinearGradient(-.8,-.8,.8,.9);overlay.addColorStop(0,'rgba(255,255,255,.25)');overlay.addColorStop(.45,'rgba(255,255,255,0)');overlay.addColorStop(1,'rgba(5,22,34,.14)');q.fillStyle=overlay;q.fillRect(-1,-1,2,2);q.restore();
      if(level===2||level===7){for(let i=0;i<5;i++)leaf(0,level===2?-.77:-.57,-2.8+i*.65,level===2?.32:.38);}
      else{q.strokeStyle='#805639';q.lineWidth=.06;q.lineCap='round';q.beginPath();q.moveTo(0,-.72);q.quadraticCurveTo(.01,-.86,.09,-.99);q.stroke();leaf(.03,-.85,-.37);}
    }
    q.save();q.globalAlpha=.23;q.fillStyle='#fff';q.rotate(-.46);q.beginPath();q.ellipse(-.36,-.34,.2,.088,0,0,Math.PI*2);q.fill();q.restore();
    fruitImages.set(level,canvas);return canvas;
  }
  function drawFruit(b,ghost=false){
    const r=m.fruits[b.level].r,stretch=b.squash||0;
    ctx.save();ctx.translate(b.x,b.y);ctx.rotate((b.spin||0)*.45);ctx.scale(1+stretch*.55,1-stretch*.55);
    ctx.shadowColor='rgba(12,31,43,.23)';ctx.shadowBlur=ghost?7:4;ctx.shadowOffsetY=2;
    if(ghost)ctx.globalAlpha=.94;
    ctx.drawImage(fruitImage(b.level),-r*1.153,-r*1.153,r*2.306,r*2.306);ctx.restore();
  }
  // Draw the boat in its local rotating coordinate system. The open cargo
  // deck remains exactly the same size as the physical floor and side walls.
  function shape(points,fill,stroke,width=1){
    ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);
    for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);
    ctx.closePath();ctx.fillStyle=fill;ctx.fill();
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
  }
  function roundBox(x,y,w,h,r,fill,stroke){
    ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);
    ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
    ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);
    ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();
    ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke();}
  }
  function hullOutline(){
    ctx.beginPath();ctx.moveTo(-313,-9);
    ctx.quadraticCurveTo(-304,-19,-267,-14);ctx.lineTo(246,-14);
    ctx.quadraticCurveTo(280,-16,321,-42);
    ctx.quadraticCurveTo(316,15,279,54);
    ctx.quadraticCurveTo(250,83,203,87);
    ctx.lineTo(-220,87);ctx.quadraticCurveTo(-295,78,-313,-9);
    ctx.closePath();
  }
  function drawShip(t,cfg){
    // Curved bow, rounded stern, deep hull and contrasting waterline.
    ctx.save();ctx.lineJoin='round';
    const hull=ctx.createLinearGradient(0,-15,0,90);
    hull.addColorStop(0,'#446d85');hull.addColorStop(.22,'#284e70');
    hull.addColorStop(.67,'#173654');hull.addColorStop(1,'#112a43');
    hullOutline();ctx.fillStyle=hull;ctx.fill();ctx.strokeStyle='#132d46';ctx.lineWidth=4;ctx.stroke();
    ctx.save();hullOutline();ctx.clip();
    const red=ctx.createLinearGradient(0,44,0,90);red.addColorStop(0,'#c45a48');red.addColorStop(1,'#773d42');
    ctx.fillStyle=red;ctx.fillRect(-330,44,670,52);
    ctx.fillStyle='#f7e7c5';ctx.fillRect(-330,9,670,8);
    ctx.fillStyle='rgba(255,255,255,.14)';ctx.fillRect(-330,18,670,2);
    ctx.strokeStyle='rgba(5,24,42,.26)';ctx.lineWidth=1;
    for(let x=-288;x<310;x+=43){ctx.beginPath();ctx.moveTo(x,19);ctx.lineTo(x-8,84);ctx.stroke();}
    ctx.restore();
    // The front deck cap and rear landing are clearly separate from the playable hold.
    shape([[-315,-10],[-270,-22],[236,-22],[319,-42],[309,-15],[272,0],[-286,0]],'#e6c391','#704a39',2);
    shape([[-282,-3],[283,-3],[264,10],[-273,10]],'#8d5d39','#67412d',2);
    ctx.fillStyle='#f7d5a0';ctx.fillRect(-HALF,-4,HALF*2,7);
    ctx.strokeStyle='rgba(108,65,36,.45)';ctx.lineWidth=1.2;
    for(let x=-HALF+18;x<HALF;x+=27){ctx.beginPath();ctx.moveTo(x,-4);ctx.lineTo(x+4,3);ctx.stroke();}
    // Wheelhouse and bridge sit aft, outside the cargo area.
    const cabin=ctx.createLinearGradient(-313,0,-242,0);
    cabin.addColorStop(0,'#c0d6db');cabin.addColorStop(.45,'#fff8e7');cabin.addColorStop(1,'#d9e5e4');
    roundBox(-308,-95,68,83,6,cabin,'#385567');
    roundBox(-314,-102,78,12,4,'#273e59','#193249');
    roundBox(-300,-82,24,23,3,'#2a5972','#668394');
    roundBox(-270,-82,23,23,3,'#2a5972','#668394');
    ctx.strokeStyle='rgba(218,250,255,.7)';ctx.lineWidth=2;
    for(const x of [-298,-268]){ctx.beginPath();ctx.moveTo(x,-65);ctx.lineTo(x+14,-79);ctx.stroke();}
    roundBox(-292,-45,22,33,3,'#86a5ad','#607f87');
    ctx.fillStyle='#dcc28a';ctx.fillRect(-275,-29,3,4);
    roundBox(-300,-131,23,29,3,'#d6634f','#563f42');
    ctx.fillStyle='#253d51';ctx.fillRect(-300,-129,23,8);
    // Small antenna, mast, pennant and navigation light.
    ctx.strokeStyle='#e1e6df';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-255,-102);ctx.lineTo(-255,-164);ctx.stroke();
    ctx.strokeStyle='#6a8391';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-269,-153);ctx.lineTo(-240,-153);ctx.stroke();
    const f=Math.sin(t*4)*3;
    shape([[-253,-163],[-221,-158+f],[-237,-150],[-253,-145]],'#ef6e53','#a4443e');
    ctx.fillStyle='#fff0ac';ctx.beginPath();ctx.arc(-255,-164,3.5,0,Math.PI*2);ctx.fill();
    // A short raised bow with a mooring cleat, not an extra cargo wall.
    ctx.strokeStyle='#d5dfdb';ctx.lineWidth=3;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(244,-17);ctx.lineTo(252,-31);ctx.lineTo(287,-42);ctx.lineTo(307,-47);ctx.stroke();
    for(const x of [255,279,303]){ctx.beginPath();ctx.moveTo(x,-31-(x-255)*.32);ctx.lineTo(x,-18-(x-255)*.32);ctx.stroke();}
    ctx.strokeStyle='#30465b';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(265,-15);ctx.lineTo(286,-21);ctx.stroke();
    // Portholes with glass highlights and brass rims.
    for(const x of [-207,-171,171,207]){
      ctx.fillStyle='#e6cb97';ctx.beginPath();ctx.arc(x,32,9,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#12334b';ctx.beginPath();ctx.arc(x,32,6.3,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#8dccdb';ctx.beginPath();ctx.ellipse(x-1.8,30.5,2.5,1.4,-.6,0,Math.PI*2);ctx.fill();
    }
    // Lifebuoys flank the ship's name.
    for(const x of [-113,113]){
      ctx.lineWidth=5;ctx.strokeStyle='#f2ece0';ctx.beginPath();ctx.arc(x,31,11,0,Math.PI*2);ctx.stroke();
      ctx.strokeStyle='#ec7658';ctx.lineWidth=5;
      for(let n=0;n<4;n++){ctx.beginPath();ctx.arc(x,31,11,n*Math.PI/2-.28,n*Math.PI/2+.28);ctx.stroke();}
    }
    ctx.fillStyle='#f7eac9';ctx.font='800 19px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('FRUIT CARGO',0,30);
    ctx.font='700 10px system-ui,sans-serif';ctx.fillStyle='#bdd8e4';ctx.fillText('FC - 012',0,47);
    // Anchor and hawsehole at the bow.
    ctx.strokeStyle='#e7d4aa';ctx.lineWidth=2.7;ctx.lineCap='round';
    ctx.beginPath();ctx.arc(267,5,3,0,Math.PI*2);ctx.moveTo(267,8);ctx.lineTo(267,29);ctx.moveTo(261,14);ctx.lineTo(273,14);
    ctx.moveTo(256,22);ctx.quadraticCurveTo(256,30,267,32);ctx.quadraticCurveTo(278,30,278,22);ctx.stroke();
    ctx.restore();
    // Faint cargo hold backdrop; keeps fruit and aiming guide readable.
    const hold=ctx.createLinearGradient(0,-cfg.wall,0,0);
    hold.addColorStop(0,'rgba(235,231,210,.035)');hold.addColorStop(1,'rgba(119,81,43,.15)');
    ctx.fillStyle=hold;ctx.fillRect(-HALF,-cfg.wall,HALF*2,cfg.wall);
  }
  function drawCargoRails(cfg){
    if(cfg.half||cfg.hold){
      const points=m.holdPoints(cfg);
      ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
      for(const [width,color] of [[10,'#805535'],[5,'#f4d49e']]){
        ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();
        points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();
      }
      ctx.restore();return;
    }
    ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
    // These inner edges align with the physical sidewalls and the floor.
    for(const side of [-1,1]){
      const x=side*HALF,top=-cfg.wall;
      ctx.fillStyle='#9a673f';ctx.fillRect(x-5,top,10,cfg.wall);
      ctx.fillStyle='#f1cc92';ctx.fillRect(x-3,top+4,5,cfg.wall-4);
      ctx.fillStyle='#304b5c';
      for(let y=top+18;y<-8;y+=28){ctx.beginPath();ctx.arc(x,y,2,0,Math.PI*2);ctx.fill();}
      roundBox(x-9,top-5,18,9,3,'#f4d7a6','#835c42');
    }
    ctx.fillStyle='#a56d43';ctx.fillRect(-HALF-7,0,HALF*2+14,8);
    ctx.fillStyle='#f4d49e';ctx.fillRect(-HALF-7,0,HALF*2+14,3);
    ctx.strokeStyle='rgba(110,69,40,.48)';ctx.lineWidth=1;
    for(let x=-HALF+26;x<HALF;x+=33){ctx.beginPath();ctx.moveTo(x,1);ctx.lineTo(x+3,7);ctx.stroke();}
    ctx.restore();
  }
  function scenery(t,storm,ocean){
    if(!storm){const glow=ctx.createRadialGradient(635,80,5,635,80,190);glow.addColorStop(0,'rgba(255,246,198,.73)');glow.addColorStop(1,'rgba(255,245,198,0)');ctx.fillStyle=glow;ctx.fillRect(435,0,325,277);}
    for(let i=0;i<6;i++){const x=((i*173-t*(storm?6:2))%(W+240)+W+240)%(W+240)-120,y=35+(i*67)%133;const cloud=ctx.createRadialGradient(x,y,4,x,y,85);cloud.addColorStop(0,storm?'rgba(39,57,78,.48)':'rgba(255,255,255,.75)');cloud.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=cloud;ctx.fillRect(x-90,y-85,180,170);}
    function ridge(base,color,k){ctx.beginPath();ctx.moveTo(0,288);for(let x=0;x<=W;x+=10)ctx.lineTo(x,base-k*(.48+.22*Math.sin(x*.025)+.19*Math.sin(x*.063+1)+.11*Math.sin(x*.11)));ctx.lineTo(W,288);ctx.closePath();ctx.fillStyle=color;ctx.fill();}
    if(!ocean){ridge(282,storm?'#7d91a1':'#b5c8b9',48);ridge(288,storm?'#4d7881':'#7e9c88',26);}
    if(!storm&&!ocean){
      for(let i=0;i<9;i++){const x=12+i*19,y=273-(i*13)%18;ctx.fillStyle=['#c8b89a','#f0d9af','#a8bec0'][i%3];ctx.fillRect(x,y,17,289-y);shape([[x-2,y],[x+8,y-7],[x+19,y]],'#8d6e65');ctx.fillStyle='#7395a0';ctx.fillRect(x+5,y+6,4,6);}
      shape([[674,279],[682,225],[696,225],[704,279]],'#f8e9d5','#809b9b',1);ctx.fillStyle='#c36b58';ctx.fillRect(679,240,20,9);roundBox(680,216,18,13,2,'#e2d4a2','#79858b');shape([[676,216],[689,207],[702,216]],'#a64e43');ctx.fillStyle='#9b9b89';ctx.fillRect(630,279,130,9);
    }else if(ocean){const x=60+(t*7)%90;shape([[x,281],[x+44,281],[x+36,288],[x+7,288]],'#668f9c');shape([[x+20,246],[x+20,278],[x-1,278]],'#eef0de');shape([[x+23,254],[x+38,278],[x+23,278]],'#b6d7d6');}
    if(!storm){ctx.lineWidth=1.6;ctx.strokeStyle='#577b89';for(let i=0;i<4;i++){const x=(120+i*42+t*10)%W,y=151+(i*31)%42,wing=4+Math.sin(t*4+i)*3;ctx.beginPath();ctx.moveTo(x-9,y-wing);ctx.quadraticCurveTo(x-4,y-wing,x,y);ctx.quadraticCurveTo(x+4,y-wing,x+9,y-wing);ctx.stroke();}}
  }
  function seaReflections(t,cfg){
    ctx.save();ctx.lineCap='round';
    for(let i=0;i<85;i++){const v=(i*29%103)/103,x=(i*137+t*(10+v*24))%(W+90)-45,y=296+v*174+Math.sin(x*.019-t*.9+i)*cfg.wave*.12,len=5+v*32+i%7*2;ctx.strokeStyle='rgba(224,248,247,'+(.08+v*.20+i%4*.035)+')';ctx.lineWidth=.7+v*1.5;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+len*.55,y-1.5,x+len,y);ctx.stroke();}
    ctx.restore();
  }
  function shipFinish(t){
    ctx.save();ctx.lineCap='round';
    const deck=ctx.createLinearGradient(0,-14,0,8);deck.addColorStop(0,'#fff0c8');deck.addColorStop(.42,'#d6a671');deck.addColorStop(1,'#795337');ctx.fillStyle=deck;ctx.fillRect(-HALF,-8,HALF*2,8);ctx.strokeStyle='rgba(86,50,29,.48)';ctx.lineWidth=.9;
    for(let i=0;i<23;i++){const x=-HALF+i*20;ctx.beginPath();ctx.moveTo(x,-8);ctx.lineTo(x+5,-1);ctx.stroke();}
    ctx.strokeStyle='#8d9b9e';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(-255,-154);ctx.lineTo(-306,-103);ctx.moveTo(-255,-154);ctx.lineTo(-240,-102);ctx.stroke();roundBox(-306,-96,64,5,2,'#f5f1d9');
    ctx.strokeStyle='rgba(25,54,72,.4)';ctx.beginPath();ctx.moveTo(-288,-81);ctx.lineTo(-288,-60);ctx.moveTo(-259,-81);ctx.lineTo(-259,-60);ctx.stroke();
    for(let i=0;i<5;i++){const u=(t*.42+i*.2)%1,x=-289-u*29,y=-137-u*48,r=4+u*10;ctx.fillStyle='rgba(230,239,236,'+((1-u)*.16)+')';ctx.beginPath();ctx.ellipse(x,y,r,r*.65,0,0,Math.PI*2);ctx.fill();}
    ctx.strokeStyle='rgba(222,239,240,.27)';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(-282,21);ctx.lineTo(283,21);ctx.stroke();
    for(let i=0;i<28;i++){const x=-270+i*20;ctx.fillStyle='rgba(8,28,45,.50)';ctx.beginPath();ctx.arc(x,21,1.45,0,Math.PI*2);ctx.fill();ctx.fillStyle='rgba(240,246,239,.30)';ctx.beginPath();ctx.arc(x-.5,20.5,.7,0,Math.PI*2);ctx.fill();}
    ctx.strokeStyle='#f0e3cd';ctx.lineWidth=1.1;ctx.font='7px system-ui';ctx.fillStyle='#e9dec7';ctx.textAlign='left';
    for(let i=0;i<5;i++){const y=27+i*6;ctx.beginPath();ctx.moveTo(245,y);ctx.lineTo(252+i%2*3,y);ctx.stroke();if(i%2===0)ctx.fillText(String(5-i),256,y+2);}
    ctx.restore();
  }
  function draw(t){
    const s=m.state,cfg=m.levels[s.level];
    ctx.clearRect(0,0,W,H);
    const storm=s.level==='storm'||(cfg.weather&&Math.sin(t*.11-Math.PI/2)>.35),ocean=s.level==='ocean'||cfg.weather;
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
    scenery(t,storm,ocean);
    const far=ctx.createLinearGradient(0,282,0,SEA);
    far.addColorStop(0,storm?'#5b879b':'#7dbdd5');far.addColorStop(1,storm?'#285e8d':'#42a3ca');
    drawWave(288,3,far,t*.27,1);
    drawWave(333,cfg.wave*.16,storm?'#527e9b':'#66b6d5',t*.46,2.1);
    drawWave(382,cfg.wave*.34,storm?'#336e97':'#55afcf',t*.74,.7);
    drawWave(430,cfg.wave*.55,storm?'#255b87':'#369dc5',t*.96,1.8);
    seaReflections(t,cfg);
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
    ctx.save();ctx.scale(m.half()/HALF,1);drawShip(t,cfg);shipFinish(t);ctx.restore();
    if(!s.over&&s.cool<=0){
      const f=m.fruits[s.current];
      ctx.save();ctx.strokeStyle='rgba(36,75,93,.40)';ctx.lineWidth=1.8;ctx.setLineDash([6,8]);ctx.beginPath();ctx.moveTo(s.aim,SPAWN+f.r);ctx.lineTo(s.aim+Math.tan(s.angle)*(-SPAWN-f.r),-2);ctx.stroke();ctx.restore();
      drawFruit({level:s.current,x:s.aim,y:SPAWN},true);
    }
    for(const b of s.fruits)drawFruit(b);
    drawCargoRails(cfg);
    ctx.restore();
    drawOcean(t,cfg);
  }
  function updateAim(ev){
    const r=cv.getBoundingClientRect(),wx=(ev.clientX-r.left)*W/r.width;
    m.aim((wx-CX+SPAWN*Math.sin(m.state.angle))/Math.cos(m.state.angle));
  }
  function release(){
    if(m.state.over)return;
    if(!imported && globalThis.MiniRank?.ensureName(release)===false)return;
    if(!m.drop())announce(m.state.cool>0?'次の果物を準備中…':'少し待って、別の場所に落とそう');
    else window.FirstPlay?.hit(m.state.aim<0?'left':m.state.aim>0?'right':'center');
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
      const fallen=m.state.fruits.filter(b=>Math.abs(b.x)>m.half()||b.y>m.fruits[b.level].r).map(b=>m.world(b.x,b.y)).sort((a,b)=>b.y-a.y)[0];
      if(fallen){const x=Math.max(0,Math.min(W,fallen.x));splash={x,y:m.waterY(x)};splashTime=now;}
      globalThis.MiniRank?.finish(m.state.score);
    }
    draw(m.state.elapsed);sync();requestAnimationFrame(frame);
  }
  start('harbor',false);requestAnimationFrame(frame);
}
bootSwayFruit();
