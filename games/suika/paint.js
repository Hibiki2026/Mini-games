'use strict';
const fruitArt=new Image();
fruitArt.src='fruit.webp';
const effects=[];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');

function burst(x,y,level,points,caption){
  if(effects.length===14)effects.shift();
  effects.push({x,y,level,points,caption,t:0});
}
function drawBursts(dt){
  for(let j=effects.length-1;j>=0;j--){
    const fx=effects[j];
    fx.t+=dt;
    const {x,y,level,points,caption}=fx, p=fx.t/(level>=9?1600:930);
    if(p>=1){effects.splice(j,1);continue;}
    ctx.save();
    ctx.globalAlpha=Math.min(1,(1-p)*3);
    if(!reduced.matches){
      const size=RADII[level];
      if(p<.4){
        ctx.strokeStyle='#fffceb';ctx.lineWidth=(.4-p)*9;
        ctx.beginPath();ctx.arc(x,y,size*(.8+p*2),0,Math.PI*2);ctx.stroke();
      }
      const n=level===9?42:caption?17:10;
      for(let i=0;i<n;i++){
        const angle=i*2.4, spread=(size+28+i%4*9)*(1-(1-p)**3);
        ctx.fillStyle=['#fffadc','#ffc63e','#fc8581','#a2fb9c'][i%4];
        ctx.save();
        ctx.translate(x+Math.cos(angle)*spread,y+Math.sin(angle)*spread-84*p+128*p*p);
        ctx.rotate(angle+p*4);
        const r=4*(1-p)+1;
        ctx.fillRect(-r,-r*.55,r*2,r*1.1);ctx.restore();
      }
    }
    const tx=Math.min(340,Math.max(80,x)),ty=Math.max(55,y-RADII[level]-(reduced.matches?5:p*55));
    ctx.font='1000 22px system-ui';ctx.textAlign='center';ctx.lineJoin='round';ctx.lineWidth=5;
    ctx.strokeStyle='#78331c';ctx.fillStyle='#fff3a2';
    const label='+'+points;
    ctx.strokeText(label,tx,ty);ctx.fillText(label,tx,ty);
    if(caption){
      ctx.fillStyle='#fff';ctx.strokeStyle='#c33234';ctx.font='1000 18px system-ui';
      ctx.strokeText(caption,tx,ty-24);ctx.fillText(caption,tx,ty-24);
    }
    ctx.restore();
  }
}

function drawFruit(x,y,level,angle=0,pop=0,context){
  const painter=context||ctx;
  const radius=RADII[level];
  painter.save();painter.translate(x,y);painter.rotate(angle);
  if(pop>0&&!reduced.matches){
    const s=1+.18*Math.sin(Math.PI*pop/230);painter.scale(s,s);
  }
  if(fruitArt.naturalWidth){
    painter.drawImage(fruitArt,192*(level%5),192*Math.floor(level/5),192,192,-radius*1.1,-radius*1.18,radius*2.2,radius*2.2);
  }else{
    painter.fillStyle='#ffefc8';painter.beginPath();painter.arc(0,0,radius,0,Math.PI*2);painter.fill();
    painter.font=radius*1.5+'px system-ui';painter.textAlign='center';painter.textBaseline='middle';painter.fillText(FRUITS[level],0,0);
  }
  painter.restore();
}

function drawGlass(){
  ctx.save();
  ctx.lineCap=ctx.lineJoin='round';
  ctx.beginPath();ctx.moveTo(bowlPath[0].x,RIM);
  for(const point of bowlPath.slice(1))ctx.lineTo(point.x,point.y);
  const fill=ctx.createLinearGradient(35,0,385,0);
  fill.addColorStop(0,'#f7fffbdf');fill.addColorStop(.22,'#fffeed93');fill.addColorStop(.77,'#e6faff95');fill.addColorStop(1,'#fbfffee5');
  ctx.fillStyle=fill;ctx.fill();
  ctx.lineWidth=17;ctx.strokeStyle='#187985cc';ctx.stroke();
  ctx.lineWidth=13;ctx.strokeStyle='#fffee9';ctx.stroke();
  ctx.lineWidth=6;ctx.strokeStyle='#99dfd6';ctx.stroke();
  ctx.lineWidth=2;ctx.strokeStyle='#ffffff';ctx.stroke();
  for(const x of [35,385]){
    ctx.beginPath();ctx.arc(x,RIM,10,0,Math.PI*2);ctx.fillStyle='#fff6cd';ctx.fill();ctx.strokeStyle='#397769';ctx.stroke();
    ctx.beginPath();ctx.arc(x,RIM,6,0,Math.PI*2);ctx.fillStyle='#ffa937';ctx.fill();
    ctx.beginPath();ctx.arc(x-2,RIM-2,2.5,0,Math.PI*2);ctx.fillStyle='#fffdcb';ctx.fill();
  }
  ctx.restore();
}

function draw(dt){
  const density=Math.min(devicePixelRatio||1,2),boardWidth=game.clientWidth;
  if(!boardWidth)return;
  const w=Math.round(canvas.clientWidth*density),h=Math.round(canvas.clientHeight*density);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  const s=boardWidth*density/WIDTH, margin=(canvas.clientWidth-boardWidth)*density/2;
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h);
  ctx.setTransform(s,0,0,s,margin,30*s);
  drawGlass();
  if(!gameOver && !settling && cooldown===0){
    for(const {x,level} of nextDrop()){
      ctx.save();
      ctx.strokeStyle='#26645297';ctx.lineWidth=2;
      ctx.setLineDash([4,7]);ctx.beginPath();ctx.moveTo(x,SPAWN+RADII[level]);
      const point=bowlPath.slice(0,13).find(p=>p.x>=Math.min(x,WIDTH-x));
      ctx.lineTo(x,point?.y||FLOOR);ctx.stroke();ctx.restore();
      drawFruit(x,SPAWN,level);
    }
  }
  for(const fruit of fruits){
    fruit.pop=Math.max(0,(fruit.pop||0)-dt);
    drawFruit(fruit.position.x,fruit.position.y,fruit.level,fruit.angle,fruit.pop);
  }
  drawBursts(dt);
  if(typeof spillCanvas!=='undefined'){
    spillCanvas.hidden=!spilledFruits.length;
    if(spillCanvas.hidden)return;
    // Independently positioned above the controls, even during basket shake.
    const rect=game.getBoundingClientRect(),extra=rect.width*.3;
    spillCanvas.style.left=(rect.left-extra)+'px';spillCanvas.style.top=rect.top+'px';
    spillCanvas.style.width=(rect.width+extra*2)+'px';spillCanvas.style.height=(rect.height+110)+'px';
    const sw=Math.round(spillCanvas.clientWidth*density),sh=Math.round(spillCanvas.clientHeight*density);
    if(spillCanvas.width!==sw||spillCanvas.height!==sh){spillCanvas.width=sw;spillCanvas.height=sh;}
    spillCtx.setTransform(1,0,0,1,0,0);spillCtx.clearRect(0,0,sw,sh);
    spillCtx.setTransform(s,0,0,s,(spillCanvas.clientWidth-boardWidth)*density/2,30*s);
    for(const f of spilledFruits){
      spillCtx.save();spillCtx.globalAlpha=Math.min(1,Math.max(0,(1800-f.age)/300));
      drawFruit(f.x,f.y,f.level,f.angle,0,spillCtx);spillCtx.restore();
    }
  }
}
