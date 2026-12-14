// Lightweight launch illustrations; no game state, assets, or storage.
const tau=2*Math.PI;
const clamp=x=>Math.max(0,Math.min(1,x));
const step=(x,a,b)=>clamp((x-a)/(b-a));
const ease=u=>1-(1-u)**3;
const soft=u=>u*u*(3-2*u);
const lerp=(a,b,u)=>a+(b-a)*u;
const rgba=(r,g,b,a)=>'rgba('+r+','+g+','+b+','+clamp(a)+')';
function shape(c,points,fill,stroke,width=1){
  c.beginPath(); c.moveTo(...points[0]);
  for(const p of points.slice(1))c.lineTo(...p);
  if(fill){c.closePath();c.fillStyle=fill;c.fill();}
  if(stroke){c.lineJoin='round';c.lineCap='round';c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}
function disc(c,x,y,r,fill){
  if(r<=0)return;
  c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill();
}
function gradient(c,x,y,r,inside,outside){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,inside);g.addColorStop(1,outside);return g;
}
function rect(c,x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h);}
function vertical(c,y,h,a,b){
  const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);return g;
}
function ellipse(c,x,y,rx,ry,fill){
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fillStyle=fill;c.fill();
}
function cut(c,x,y,r,w,h){
  if(r<=0)return;
  // A soft opening in the Canvas itself exposes the live iframe, not a still image.
  c.globalCompositeOperation='destination-out';
  const g=c.createRadialGradient(x,y,Math.max(0,r-22),x,y,r);
  g.addColorStop(0,'#000');g.addColorStop(1,'#0000');
  rect(c,0,0,w,h,g);c.globalCompositeOperation='source-over';
}
// Keep startup work bounded even on Retina screens and when the iframe is busy.
function launch({lobby,layer,signal},draw,ms=1080){
  if(signal.aborted)return Promise.resolve();
  const canvas=document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  canvas.style.cssText='display:block;width:100%;height:100%;pointer-events:none';
  const c=canvas.getContext('2d');
  const w=layer.clientWidth,h=layer.clientHeight;
  if(!c || !w || !h)return Promise.resolve();
  const d=Math.min(window.devicePixelRatio||1,Math.sqrt(860000/(w*h)),1380/Math.max(w,h));
  canvas.width=Math.max(1,Math.floor(w*d));canvas.height=Math.max(1,Math.floor(h*d));
  c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
  if(ms<1000)canvas.style.background='radial-gradient(ellipse at 48% 50%,#245163,#0c1c2b 76%)';
  layer.append(canvas);
  const old=lobby.style.opacity;
  return new Promise(resolve=>{
    const start=performance.now();
    let id=0,hidden=false,ended=false;
    function clear(){
      if(ended)return;
      ended=true;cancelAnimationFrame(id);
      canvas.remove();lobby.style.opacity=old;
      resolve();
    }
    signal.addEventListener('abort',clear,{once:true});
    function tick(now){
      if(signal.aborted||document.hidden)return clear();
      const t=clamp((now-start)/ms);
      if(t>=1)return resolve();
      // Skip the expensive interior of the background once the canvas covers it.
      if(!hidden && t>=.16){lobby.style.opacity='0';hidden=true;}
      c.clearRect(0,0,w,h);
      c.save();
      try{draw(c,t,w,h);}
      catch(e){clear();console.warn('Workshop illustration skipped:',e);return;}
      finally{c.restore();}
      id=requestAnimationFrame(tick);
    }
    if(ms<1000)canvas.animate([{opacity:0},{offset:.13,opacity:1},{offset:.76,opacity:1},{opacity:0}],{duration:ms,fill:'both'});
    id=requestAnimationFrame(tick);
  });
}

const strata=['#685037','#544034','#43322c','#37323a','#2a2b3e','#383452','#2a3149'];
function gem(c,x,y,s,colors,tilt){
  c.save();c.translate(x,y);c.rotate(tilt);c.scale(s,s);
  shape(c,[[0,-16],[7,-6],[5,10],[0,14],[-7,8],[-7,-5]],colors[0]);
  shape(c,[[0,-16],[1,5],[-7,8],[-7,-5]],colors[1]);
  shape(c,[[0,-16],[7,-6],[1,5],[0,14]],colors[2]);
  shape(c,[[-4,-5],[0,-12],[2,-7]],'#ffffffaf');
  c.restore();
}
export function mineShaft(options){return launch(options,(c,t,w,h)=>{
  const p=step(t,.02,.76),alpha=ease(step(t,0,.14)),u=soft(step(t,.73,1));
  c.globalAlpha=alpha;
  const top=lerp(h*.34,-h*.8,ease(step(p,0,.55)));
  rect(c,0,0,w,h,vertical(c,0,h,'#223748','#111523'));
  const cx=w*.5, shaft=Math.min(w*.29,220),band=h*.23;
  const offset=band*(p*8.5),y0=top-offset;
  for(let i=0;i<18;i++){
    const y=y0+i*band;if(y+band+16<0||y>h)continue;
    const color=strata[Math.min(Math.floor(i/2),strata.length-1)];
    const edge=y+band;
    shape(c,[[0,y-12],[w*.18,y+3],[w*.36,y-7],[w*.55,y+9],[w*.8,y-4],[w,y+3],[w,edge+15],[0,edge+15]],color);
    for(let j=0;j<12;j++){
      const x=(j/11)*w;
      const by=y+(j*47+i*13)%Math.max(1,band);
      shape(c,[[x-15,by+4],[x+8,by],[x+19,by+4]],null,'#ffffff16',1.4);
      if((i+j)%5===0&&Math.abs(x-cx)>shaft*.65)
        gem(c,x,by,Math.min(w/28,17)/14,i>4?['#a37eee','#d4b7ff','#714fce']:['#d18b4b','#faac70','#9c502b'],(j%3-1)*.35);
    }
  }
  if(top>0){rect(c,0,top-8,w,8,'#78874b');rect(c,0,top-3,w,6,'#303e2b');}
  const mouth=Math.max(0,top);
  shape(c,[[cx-shaft,mouth],[cx+shaft,mouth],[cx+shaft*.50,h],[cx-shaft*.50,h]],'#10131d');
  shape(c,[[cx-shaft,mouth],[cx-shaft*.50,h]],null,'#b4876568',4);
  shape(c,[[cx+shaft,mouth],[cx+shaft*.50,h]],null,'#b4876568',4);
  const rail=shaft*.41;
  shape(c,[[cx-rail,mouth],[cx-rail*.7,h]],null,'#958b81',3);
  shape(c,[[cx+rail,mouth],[cx+rail*.7,h]],null,'#958b81',3);
  for(let j=0;j<14;j++){
    const y=mouth+((j/13*h*1.07+offset*.52)%(h*1.07));
    const s=lerp(1,.7,y/h);
    shape(c,[[cx-rail*s-8,y],[cx+rail*s+8,y]],null,'#61524e',Math.max(1,4*s));
  }
  const ly=h*.57+Math.sin(p*6)*h*.08,lx=cx+Math.sin(p*3)*shaft*.19;
  rect(c,0,0,w,h,gradient(c,lx,ly,Math.min(w*.71,h*.72),'#fecc7b56','#ffb45b00'));
  // Cage lamp, moving depth marks and passing shaft braces.
  const r=Math.max(13,shaft*.135);
  c.save();c.translate(lx,ly);
  c.rotate(.06*Math.sin(p*10));
  shape(c,[[-r*.65,-r],[0,-h],[r*.65,-r]],null,'#bbd4d275',2);
  rect(c,-r,-r,r*2,r*1.9,'#eda843');
  rect(c,-r*.85,-r*.76,r*1.7,r*.98,'#162939');
  for(let i=-1;i<=1;i++)rect(c,i*r*.52-1,-r*.82,2,r*1.12,'#da903c');
  rect(c,-r*1.1,r*.75,r*2.2,r*.23,'#423844');
  for(const k of [-1,1])disc(c,k*r*.59,r*.58,r*.15,'#fff3ae');
  c.restore();
  c.fillStyle='#ffe5a8';c.font='800 '+Math.max(14,r*.84)+'px system-ui';
  c.textAlign='center';c.fillText('−'+Math.round(1000*p)+' m',cx,ly+r*2.3);
  const max=Math.hypot(Math.max(lx,w-lx),Math.max(ly,h-ly))+22;
  c.globalAlpha=1;
  cut(c,lx,ly,max*u,w,h);
});}

const model=[];
for(let row=0;row<5;row++)for(let col=0;col<4;col++)model.push([row,col]);
function brick(c,x,y,w,h,s,kind){
  const side=10*s, rise=6*s;
  shape(c,[[x,y],[x+side,y-rise],[x+w+side,y-rise],[x+w,y]],kind?'#ead5a5':'#e5b577');
  shape(c,[[x+w,y],[x+w+side,y-rise],[x+w+side,y+h-rise],[x+w,y+h]],'#926644');
  rect(c,x,y,w,h,kind?'#c6a27d':'#d9a570');
  if(kind){
    rect(c,x+w*.25,y+h*.24,w*.5,h*.44,'#405154');
    rect(c,x+w*.24,y+h*.23,w*.54,1.6*s,'#f3d5ac');
  }else{
    shape(c,[[x+2*s,y+h*.58],[x+w*.55,y+h*.58],[x+w*.55,y+h]],null,'#ac7648',1*s);
  }
}
export function modelCollapse(options){return launch(options,(c,t,w,h)=>{
  const floor=h*.70,cx=w*.46,s=Math.min(w/354,h/312,2.8),fall=step(t,.17,.56),burst=step(t,.53,.91);
  const reveal=soft(step(t,.66,1)),opacity=ease(step(t,0,.13));
  c.globalAlpha=opacity;
  rect(c,0,0,w,h,vertical(c,0,h,'#142833','#5d5b52'));
  shape(c,[[0,floor],[w,floor],[w,h],[0,h]],'#343a37');
  for(let i=-9;i<=9;i++)
    shape(c,[[cx+i*20*s,floor],[cx+i*100*s,h]],null,'#dfc29326');
  for(let i=0;i<5;i++){
    const y=floor+(h-floor)*((i+1)/5)**1.4;
    shape(c,[[0,y],[w,y]],null,'#dfc29326');
  }
  ellipse(c,cx,floor+5*s,106*s,12*s,'#111b1d79');
  c.save();c.translate(cx,floor);c.scale(s,s);
  for(const [row,col] of model){
    const phase=step(t,.53+(4-row)*.011,.97);
    const broken=phase>0;
    const sway=Math.sin(step(t,.13,.28)*Math.PI)*.024;
    const angle=fall**1.6*1.42+sway;
    c.save();c.globalAlpha=opacity*(1-soft(step(phase,.55,1)));
    c.translate(56,0);c.rotate(angle);
    const j=row*4+col;
    const dx=broken?(j%4-1.5)*36*ease(phase):0;
    const dy=broken?-Math.sin(phase*Math.PI)*(14+j%7*6)+35*phase:0;
    c.translate(-131+col*33+dx,-22-row*24+dy);
    if(broken)c.rotate((j%2?1:-1)*phase*(1.15+j%5*.3));
    brick(c,0,0,31,21,1,row%3===1);
    c.restore();
  }
  c.restore();
  if(burst>0){
    const wave=ease(burst);
    c.strokeStyle=rgba(255,203,124,1-wave);c.lineWidth=4;
    c.beginPath();c.ellipse(cx+54*s,floor,w*.48*wave,34*s*wave,0,0,tau);c.stroke();
    for(let i=0;i<12;i++){
      const x=cx+51*s+(i%2?-1:1)*(26+i*12)*s*wave;
      const y=floor-(18+i%4*16)*s*4*burst*(1-burst);
      c.save();c.translate(x,y);c.rotate(i+burst*6);rect(c,-3*s,-1.5*s,6*s,3*s,i%2?'#ffdd94':'#bc8455');c.restore();
    }
  }
  if(burst>0)for(let i=0;i<12;i++){
    const distance=w*(.07+(i*13%35)*.012)*ease(burst);
    const x=cx+distance*(i%2?-1:1);
    const y=floor-(i*27%83)*s*burst*.73;
    const radius=(12+i%6*4)*s+(1.3+Math.sin(i))*burst*30;
    disc(c,x,y,radius,gradient(c,x,y,radius,rgba(225,182,121,(1-burst)*.43),'#d0a07600'));
  }
  c.globalAlpha=1;
  cut(c,cx,floor,Math.hypot(Math.max(cx,w-cx),floor)*reveal+23*reveal,w,h);
});}

function carriage(c,x,y,s,color,power){
  c.save();c.translate(x,y);c.scale(s,s);
  const ww=power?140:121;
  ellipse(c,ww/2,38,ww*.61,12,'#11221d76');
  for(const x of [24,ww-24]){
    disc(c,x,33,10,'#142622');disc(c,x,33,5,'#759591');
  }
  shape(c,[[0,2],[14,-11],[ww-14,-11],[ww,2]],'#f4e5b3');
  shape(c,[[0,2],[ww,2],[ww,26],[ww-5,34],[6,34],[0,26]],color);
  rect(c,0,26,ww,4,'#f6cc6a');
  for(let i=0;i<(power?6:5);i++){
    const xx=12+i*19;
    shape(c,[[xx,5],[xx+14,5],[xx+14,16],[xx,16]],'#193841');
    shape(c,[[xx,5],[xx+8,5],[xx,13]],'#baf5f080');
  }
  if(power){disc(c,ww-3,23,4,'#fff9ce');disc(c,ww+1,23,16,gradient(c,ww+1,23,16,'#ffeea65e','#ffeea600'));}
  c.restore();
}
export function railwayLaunch(options){return launch(options,(c,t,w,h)=>{
  const a=ease(step(t,0,.13)),horizon=h*.34,trackY=h*.60;
  const build=soft(step(t,.05,.51)),flight=step(t,.39,.90);
  const reveal=soft(step(t,.60,1)),s=Math.min(w/405,h/354,1.75);
  c.globalAlpha=a;
  rect(c,0,0,w,h,vertical(c,0,h,'#1a4055','#8ac7b4'));
  shape(c,[[0,horizon+37],[w*.16,horizon-34],[w*.37,horizon+20],[w*.61,horizon-58],[w*.79,horizon+5],[w,horizon-30],[w,h],[0,h]],'#658e75');
  shape(c,[[0,horizon+62],[w*.2,horizon+8],[w*.43,horizon+58],[w*.72,horizon+2],[w,horizon+43],[w,h],[0,h]],'#91a778');
  const stationX=w*.68, stationY=trackY-38*s;
  c.save();c.translate(stationX,stationY);c.scale(s,s);
  shape(c,[[-51,4],[57,4],[76,15],[-64,15]],'#bcc29b');
  rect(c,-44,-39,92,45,'#e7c98b');rect(c,-34,-24,16,17,'#34585a');rect(c,-10,-26,28,32,'#465a54');rect(c,27,-24,13,17,'#34585a');
  shape(c,[[-57,-38],[-27,-62],[31,-62],[62,-38]],'#9f5549');
  shape(c,[[-27,-62],[31,-62],[62,-38]],'#c66649');
  c.restore();
  const delta=lerp(-26,w+25,build),gap=Math.max(10,w/35);
  shape(c,[[0,trackY-3*s],[delta,trackY-3*s],[delta+6,trackY+33*s],[0,trackY+33*s]],'#615a47');
  for(let x=-gap;x<=delta;x+=gap){
    const shown=ease(step(delta,x,x+gap*2));
    c.globalAlpha=a*shown;
    shape(c,[[x,trackY+1*s],[x+gap*.62,trackY+.3*s],[x+gap*1.05,trackY+30*s],[x+gap*.43,trackY+30*s]],'#a98559');
  }
  c.globalAlpha=a;
  for(const y of [trackY+6*s,trackY+23*s]){
    shape(c,[[0,y],[Math.max(0,delta),y]],null,'#233838',6*s);
    shape(c,[[0,y-1.2*s],[Math.max(0,delta),y-1.2*s]],null,'#d6e8dc',2*s);
  }
  const nose=lerp(-145*s,w+418*s,flight**.86),bodyY=trackY-14*s;
  c.globalAlpha=1;
  if(reveal>0){
    // Keep the train in front as the view opens from behind the last car.
    const left=Math.min(w+29,w*reveal*1.17),right=left+28;
    const fade=c.createLinearGradient(left-18,0,right,0);
    fade.addColorStop(0,'#000');fade.addColorStop(1,'#0000');
    c.globalCompositeOperation='destination-out';
    rect(c,0,0,Math.max(0,right),h,fade);
    c.globalCompositeOperation='source-over';
  }
  c.globalAlpha=a;
  if(flight>0){
    for(let i=2;i>=0;i--)carriage(c,nose-(141+i*127)*s,bodyY,s,i===0?'#d2773e':'#487b6b',i===0);
  }
});}

// A floating neighbourhood. Project the lots, windows and roads in the same basis.
const lots=[
  [-2,-2,46],[-1,-2,83],[-2,-1,60],[-1,-1,101],[1,-2,56],[2,-2,43],
  [-2,1,23],[-2,2,39],[1,-1,65],[2,-1,29],[-1,1,44],[-1,2,19],
  [1,1,27],[1,2,21],[2,1,40],[2,2,12]
].sort(([i,j],[a,b])=>i+j-a-b);

export function cityRise(options){
  return launch(options,(c,t,w,h)=>{
    const s=Math.min(w/345,h/300)*(.94+.06*ease(step(t,0,.63)));
    c.translate(w*.5,h*.51+36*s*(1-ease(step(t,0,.27))));c.scale(s,s);
    const iso=(a,b,z=0)=>[(a-b)*30,(a+b)*14-z];
    const face=(a,b,m,n,z,col)=>shape(c,[iso(a,b,z),iso(m,b,z),iso(m,n,z),iso(a,n,z)],col);
    for(let i=-5;i<=5;i++){
      shape(c,[iso(i,-6),iso(i,6)],null,'#80fbe817',.65);
      shape(c,[iso(-6,i),iso(6,i)],null,'#80fbe817',.65);
    }
    ellipse(c,0,24,140,64,'#03172785');
    for(let z=-12;z<=0;z+=3)face(-2.62,-2.62,2.62,2.62,z,z===0?'#82c3a2':z===-9?'#e4b773':'#266979');
    for(const r of [0,1]){
      c.save();if(r)c.scale(-1,1);
      face(-2.6,-.41,2.6,.41,0,'#c8ddc2');
      face(-2.6,-.33,2.6,.33,0,'#273948');
      for(let i=-2.4;i<2.5;i+=.44)face(i,-.025,i+.23,.025,.15,'#e9c977');
      const a=lerp(-2.4,2.22,step(t,r?.31:.14,r?.92:.73));
      face(a,-.24,a+.29,-.08,2,'#182439');
      face(a,-.24,a+.29,-.08,5,r?'#ff7768':'#ffe085');
      face(a+.09,-.22,a+.2,-.1,6,'#f6faff');
      c.restore();
    }
    for(const [a,b,height] of lots){
      const phase=step(t,.045+(a+b+4)*.046,.35+(a+b+4)*.046);
      if(!phase)continue;
      const z=height*ease(phase)+2.2*Math.sin(phase*Math.PI);
      const warm=height<42;
      const [x,y]=iso(a,b);c.save();c.translate(x,y);
      shape(c,[[-20,0],[0,9.5],[0,9.5-z],[-20,-z]],warm?'#f9c985':'#b9e8da');
      shape(c,[[0,9.5],[20,0],[20,-z],[0,9.5-z]],warm?'#a35448':'#397e91');
      shape(c,[[-20,-z],[0,-9.5-z],[20,-z],[0,9.5-z]],warm?'#ff8465':'#fdffdc');
      for(let k=4;k<z-2;k+=8){
        shape(c,[[-17,2-k],[-3,8.2-k]],null,'#477e87',2.8);
        shape(c,[[3,8.2-k],[17,2-k]],null,k%3?'#24516a':'#ffeaaa',2.8);
      }
      if(z>50){
        shape(c,[[-10,-z],[0,-z-5],[10,-z],[0,-z+5]],'#7eb7bc');
        rect(c,-.6,-z-13,1.2,13,'#f8d2a1');disc(c,0,-z-13,1.6,'#ff6855');
      }
      c.restore();
    }
  },880);
}

// A domino pivots about its lower leading edge. Project its three visible faces.
const chain=Array.from({length:24},(_,i)=>({
  x:i*15-172.5,y:29*Math.sin(i*.31+.7),angle:Math.atan(.60*Math.cos(i*.31+.7))
}));
export function dominoWave(options){
  return launch(options,(c,t,w,h)=>{
    const s=Math.min(w/416,h/244);
    const front=step(t,.08,.85)*26;
    c.translate(w*.5+(t-.5)*-22*s,h*.49);c.scale(s,s);
    for(let i=-6;i<=6;i++){
      shape(c,[[-290,i*17],[290,i*17]],null,'#96e6d51c',.55);
      shape(c,[[i*42-40,-165],[i*42+40,165]],null,'#96e6d51c',.55);
    }
    for(const {x,y} of chain)ellipse(c,x+5,y+3,12,5,'#081c297a');
    for(let i=chain.length-1;i>=0;i--){
      const {x,y,angle}=chain[i];
      const phase=step(front-i,0,2.7);
      const tilt=1.24*phase**1.6;
      const dx=Math.cos(angle),dy=Math.sin(angle);
      const si=Math.sin(tilt),co=Math.cos(tilt);
      const at=(a,b,z)=>{
        const along=a*co+z*si;
        return [x+along*dx-b*dy,y+(along*dy+b*dx)*.51-(z*co-a*si)*.86];
      };
      const palette=i%6<2?['#f87d57','#a0443b']:i%6<4?['#43cabc','#1b717d']:['#ffcf6f','#bd803c'];
      const top=at(0,9,42),back=at(-6,9,42),far=at(-6,-9,42);
      shape(c,[at(0,9,0),at(-6,9,0),back,top],palette[1]);
      shape(c,[top,back,far,at(0,-9,42)],'#fff3d6');
      shape(c,[at(-6,9,0),at(-6,-9,0),far,back],palette[0],palette[1],.5);
      shape(c,[at(-6,7,21),at(-6,-7,21)],null,palette[1],.8);
      for(const z of [11,31])disc(c,...at(-6,0,z),1.7,'#fff5db');
      if(phase>0 && phase<1){
        const [px,py]=top;
        shape(c,[[px,py-3],[px+3,py-9]],null,'#ffefa7',1.7);
        shape(c,[[px-4,py-3],[px-7,py-8]],null,'#fff',1.2);
      }
    }
  },880);
}
