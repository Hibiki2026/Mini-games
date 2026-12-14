(function(){
'use strict';
const plain=window.miniArcadeEntrance;
if(!plain)return;
const S=(asset,size,frames,label)=>({asset,size,frames,label});
const K=(at,x,y,s=1,r=0,o=1)=>[at,x,y,s,r,o];
const I=(tag,caption,color,hit,objects)=>({tag,caption,color,hit,objects});
const scenes={
  'homerun-sign':I('BASEBALL','強打が、スタンドへ。','#ffcc72',[.54,70,24],[
    S('bat',36,[K(0,14,80,.85,-98,0),K(.12,19,77,1,-76),K(.32,31,64,1,-16),K(.45,48,52,1,41),K(.68,52,60,.93,102,0)]),
    S('baseball',16,[K(0,69,44,.25,0,0),K(.10,64,45,.30,55),K(.34,45,59,.77,170),K(.40,46,60,.82,220),K(.54,70,24,.42,405),K(.68,83,20,.13,526,0)])]),
  'tricky-free-kick':I('FREE KICK','壁の外から、逆サイドへ。','#72ffd6',[.59,78,23],[
    S('football',25,[K(0,19,78,.88,0,0),K(.14,23,74,.85,25),K(.33,57,60,.66,125),K(.48,84,41,.48,248),K(.59,78,23,.32,375),K(.71,76,25,.20,435,0)])]),
  'block-nuki-volley':I('VOLLEYBALL','ブロックの上から叩く。','#ff9bce',[.58,78,70],[
    S('volleyball',20,[K(0,17,72,.55,-20,0),K(.13,22,63,.78,0),K(.32,44,19,.94,66),K(.41,53,24,1,110),K(.58,78,70,.72,229),K(.62,83,65,.55,274),K(.73,88,59,.35,312,0)])]),
  'table-tennis':I('TABLE TENNIS','跳ねた瞬間、打ち返す。','#9ae8ff',[.52,65,44],[
    S('paddle',32,[K(0,20,78,1,-36,0),K(.14,23,74,1,-32),K(.24,34,61,1,16),K(.45,45,71,.88,55,0)]),
    S('pingpong',12,[K(0,29,63,.8,0,0),K(.20,35,59,.88,0),K(.36,50,54,.78,0),K(.43,57,66,.73,0),K(.52,65,44,.58,0),K(.66,86,48,.37,0,0)])]),
  'giri-slide':I('PERFECT STOP','最後のひと滑り。','#c0f4ff',[.62,54,54],[
    S('puck',28,[K(0,11,85,1.12,-19,0),K(.13,17,83,1.08,-11),K(.32,42,69,.92,-4),K(.48,52,57,.82,-2),K(.62,54,54,.8,0),K(.8,54,54,.8,0,0)])]),
  'quarry-rush':I('QUARRY RUSH','踏み込んで、横に流す。','#ffb775',[.55,66,62],[
    S('rally-car',60,[K(0,-24,80,.78,22,0),K(.15,10,76,1.07,16),K(.37,47,66,1.11,-16),K(.55,66,62,.96,-27),K(.72,117,40,.91,-14,0)])]),
  'crane-game':I('CRANE GAME','狙って、つかんで、持ち上げる。','#ffbcf5',[.48,51,63],[
    S('plush',27,[K(0,51,69,.92,-7,0),K(.12,51,69,.92,-7),K(.48,51,69,.92,-6),K(.58,51,58,.94,1),K(.75,51,33,.84,7,0)]),
    S('crane-claw',32,[K(0,28,5,.95,0,0),K(.14,31,13,.95,0),K(.29,51,10,.96,4),K(.48,51,45,.97,0),K(.56,51,41,.95,-4),K(.75,51,16,.84,2,0)])]),
  shogi:I('SHOGI','その一手を、盤上へ。','#fed68b',[.56,53,60],[
    S('shogi',30,[K(0,29,32,1.2,-44,0),K(.15,35,29,1.16,-20),K(.43,52,56,1.01,9),K(.56,53,60,.95,0),K(.75,53,60,.95,0,0)])]),
  othello:I('OTHELLO','一枚ずつ、色がひっくり返る。','#87f5c8',[.58,66,56],[
    ...[32,49,66].map((x,n)=>S('reversi',24,[K(.07+n*.075,x,56,.83,0,0),K(.19+n*.075,x,56,.9,0),K(.32+n*.075,x,51,1,90),K(.43+n*.075,x,56,.95,180),K(.77,x,56,.95,180,0)],'flip'))]),
  chess:I('CHESS','ナイトが盤を飛び越える。','#b2d3ff',[.55,65,67],[
    S('knight',31,[K(0,28,74,.93,-9,0),K(.13,30,70,.96,-7),K(.33,47,27,1.13,10),K(.66,65,67,.91,0),K(.78,65,67,.91,0,0)])]),
  suika:I('SUIKA','最後は、大きなスイカ。','#ffa99b',[.52,50,62],[
    S('apple',19,[K(0,34,21,.9,-22,0),K(.12,35,30,.9,-10),K(.44,49,59,.75,32),K(.53,50,62,.55,35,0)]),
    S('apple',19,[K(0,66,17,.9,27,0),K(.12,65,27,.9,16),K(.44,51,59,.75,-21),K(.53,50,62,.55,-26,0)]),
    S('watermelon',42,[K(.43,50,62,.28,0,0),K(.55,50,61,1.07,9),K(.64,50,58,.97,-2),K(.84,50,58,1.02,0,0)])]),
  'collapse-tower':I('TOWER STACK','積んだ瞬間、タワーが揺れる。','#ffbd8a',[.56,50,52],[
    ...[75,64].map((y,n)=>S('tower-block',37,[K(.01+n*.05,49+n*2,y,1,-2+n*3,0),K(.16+n*.05,49+n*2,y,1,-2+n*3),K(.63,50+n*2,y-1,1,4),K(.76,49+n*2,y,1,-2,0)])),
    S('tower-block',37,[K(0,30,13,1,-12,0),K(.14,35,15,1,-9),K(.48,50,53,1,3),K(.56,50,49,1,-4),K(.63,50,52,1,5),K(.76,50,53,1,-1,0)])]),
  'sway-fruit':I('SWAY FRUIT','船が傾く。フルーツが転がる。','#77e8ee',[.56,64,57],[
    S('apple',21,[K(0,28,47,.93,-23,0),K(.11,29,47,.93,-17),K(.38,48,52,1,77),K(.56,62,57,.98,150),K(.74,70,56,.93,180,0)]),
    S('watermelon',31,[K(0,61,65,.9,-15,0),K(.12,61,65,.9,-15),K(.46,65,59,.91,19),K(.59,67,62,.95,32),K(.76,68,59,.89,44,0)])]),
  'garden-gnome':I('GARDEN GNOME','風を切って、庭の向こうへ。','#ffe099',[.52,65,30],[
    S('gnome',52,[K(0,-23,78,.84,-21,0),K(.14,15,62,1,-25),K(.31,42,34,1.04,-11),K(.52,65,30,.93,7),K(.72,116,52,.74,17,0)])]),
  pacman:I('PACMAN','追いかけっこが始まる。','#ffe65a',[.51,64,48],[
    ...[38,50,64].map((x,n)=>S('pellet',6.8,[K(0,x,48,.84,0,0),K(.10,x,48,1,0),K(.31+n*.09,x,48,1,0),K(.34+n*.09,x,48,.3,0,0)])),
    S('maze-hero',24,[K(0,9,48,.92,0,0),K(.12,20,48,.93,0),K(.51,66,48,.92,0),K(.74,87,47,.82,0,0)]),
    S('maze-ghost',19,[K(.12,-10,49,1,0,0),K(.25,14,49,1,0),K(.67,62,49,.98,0),K(.76,73,49,.9,0,0)])]),
  floppy2048:I('FLOPPY 2048','空中で、数字を合わせる。','#d8abff',[.54,57,46],[
    S('wing-tile',35,[K(0,16,68,.74,-13,0),K(.12,24,60,.88,-10),K(.36,42,34,1,7),K(.52,56,46,.8,6),K(.56,57,46,.5,0,0)],'2'),
    S('wing-tile',35,[K(0,88,35,.74,13,0),K(.12,85,37,.86,10),K(.35,70,41,.9,-8),K(.52,58,46,.82,-5),K(.56,57,46,.5,0,0)],'2'),
    S('wing-tile',41,[K(.47,57,46,.32,0,0),K(.57,57,44,1.17,5),K(.68,60,39,.93,-2),K(.79,65,35,.86,0,0)],'4')]),
  'floppy-bird':I('FLOPPY BIRD','すき間の先へ、もう一羽ばたき。','#ebf9a0',[.52,68,47],[
    S('bird',29,[K(0,3,60,.87,16,0),K(.13,22,49,.94,-21),K(.26,43,58,.96,21),K(.43,60,41,.93,-19),K(.52,68,47,.92,11),K(.73,105,45,.82,-6,0)])]),
  tetris:I('TETRIS','隙間に落として、一列を消す。','#bba4ff',[.61,54,68],[
    S('tetromino',40,[K(0,46,-9,1.02,-90,0),K(.14,46,17,1.02,-90),K(.38,54,42,.97,0),K(.54,54,67,.86,0),K(.61,54,68,.88,0),K(.77,54,68,.88,0,0)])]),
  'block-blast':I('BLOCK BLAST','ピタッとはめて、まとめて消す。','#ffacd0',[.58,56,54],[
    S('blast-block',37,[K(0,84,78,1.05,19,0),K(.13,80,72,1.02,12),K(.35,61,48,1,4),K(.54,56,54,.88,0),K(.62,56,54,.98,0),K(.76,56,54,.92,0,0)])]),
  '2048':I('2048','ふたつの1024が、ひとつになる。','#ffd197',[.56,50,50],[
    S('number-tile',31,[K(0,0,50,.91,0,0),K(.13,19,50,1,0),K(.35,33,50,1,0),K(.53,50,50,.92,0),K(.57,50,50,.5,0,0)],'1024'),
    S('number-tile',31,[K(0,100,50,.91,0,0),K(.13,81,50,1,0),K(.35,67,50,1,0),K(.53,50,50,.92,0),K(.57,50,50,.5,0,0)],'1024'),
    S('number-tile',36,[K(.5,50,50,.28,0,0),K(.60,50,50,1.17,0),K(.70,50,50,1,0),K(.86,50,50,1.04,0,0)],'2048')]),
  'pin-bowling':I('BOWLING','一投で、ピンを連鎖させる。','#91caff',[.55,56,42],[
    S('bowling-ball',25,[K(0,30,86,1.1,0,0),K(.12,33,83,1,16),K(.39,45,62,.73,115),K(.55,56,42,.46,229),K(.69,62,37,.23,330,0)]),
    ...[47,55,63].map((x,n)=>S('bowling-pin',11,[K(0,x,39,.98,0,0),K(.16,x,39,.98,0),K(.52,x,39,.98,0),K(.72,x+(n-1)*22,30,.82,(n-1)*115,0)]))])
};
const curvedShots=new Set(['homerun-sign','tricky-free-kick','quarry-rush','garden-gnome','floppy-bird','floppy2048']);
function tweenPath(keys,id){
  if(!curvedShots.has(id))return keys;
  const mix=(a,b,t)=>a+(b-a)*t;
  const cr=(a,b,c,d,t)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
  const out=[keys[0]];
  for(let i=0;i+1<keys.length;i++){
    const a=keys[i-1]||keys[i],b=keys[i],c=keys[i+1],d=keys[i+2]||c;
    for(let s=1;s<=4;s++){
      const t=s/4;
      out.push([mix(b[0],c[0],t),cr(a[1],b[1],c[1],d[1],t),cr(a[2],b[2],c[2],d[2],t),mix(b[3],c[3],t),mix(b[4],c[4],t),mix(b[5],c[5],t)]);
    }
  }
  return out;
}
// Keep the trail on the prop's authored path. Rasterize it once, then fade it.
function ribbon(set,points,hit,color,animate){
  const path=points.filter(p=>p[0]<=hit+.001);
  if(path.length<2)return;
  const last=path.at(-1),first=path[0];
  if(Math.hypot(last[1]-first[1],last[2]-first[2])<18)return;
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
  const pts=path.map(([,x,y])=>[Math.round(x*10),Math.round(y*5.625)]);
  const xs=pts.map(q=>q[0]),ys=pts.map(q=>q[1]);
  const x=Math.min(...xs)-15,y=Math.min(...ys)-15,w=Math.max(...xs)-x+15,h=Math.max(...ys)-y+15;
  svg.setAttribute('viewBox',[x,y,w,h].join(' '));
  svg.style.cssText='position:absolute;left:'+x/10+'%;top:'+y/5.625+'%;width:'+w/10+'%;height:'+h/5.625+'%;opacity:0';
  // A tapered strip with a fine, bright edge. No frame-by-frame path mutations.
  const edge=pts.map(([x,y],i)=>{
    const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];
    const dx=b[0]-a[0],dy=b[1]-a[1],k=(i/(pts.length-1))**2*13/(Math.hypot(dx,dy)||1);
    return [Math.round(x+dy*k),Math.round(y-dx*k)];
  });
  const strip=document.createElementNS(ns,'polygon'),stroke=document.createElementNS(ns,'polyline');
  strip.setAttribute('points',pts.concat(edge.reverse()).join(' '));
  strip.setAttribute('fill',color);strip.setAttribute('opacity','.54');
  stroke.setAttribute('points',pts.join(' '));stroke.setAttribute('fill','none');
  stroke.setAttribute('stroke','#fff');stroke.setAttribute('stroke-width','2');
  svg.append(strip,stroke);set.prepend(svg);
  animate(svg,[{opacity:0,offset:hit-.095},{opacity:.87,offset:hit},{opacity:0,offset:hit+.14}]);
}
function impact(id,set,scene,animate){
  const [hit,x,y]=scene.hit;
  const board=['shogi','chess','othello','collapse-tower','giri-slide'].includes(id);
  const pop=['suika','sway-fruit','crane-game'].includes(id);
  const burst=document.createElement('div');
  burst.style.cssText='position:absolute;left:'+x+'%;top:'+y+'%;width:26%;aspect-ratio:1;opacity:0;color:'+scene.color;
  // One small composited layer for the entire hit, with different silhouettes.
  const marks=Array.from({length:12},(_,i)=>{
    const angle='rotate('+i*30+' 80 80)';
    if(pop)return '<circle transform="'+angle+'" cx="80" cy="'+(i%2?24:12)+'" r="'+(i%3+2)+'"/>';
    if(board)return '<path transform="'+angle+'" d="M79 9h2v11h-2z"/>';
    return '<path transform="'+angle+'" d="M80 '+(i%2?17:2)+' 83 39 79 52 77 37Z"/>';
  });
  burst.innerHTML='<svg viewBox="0 0 160 160" width="100%" height="100%" fill="currentColor"><circle cx="80" cy="80" r="49" stroke="currentColor" stroke-width="1.6" fill="none"/><circle cx="80" cy="80" r="55" stroke="white" stroke-width="1" stroke-dasharray="36 9" fill="none"/>'+marks.join('')+'</svg>';
  set.append(burst);
  const pulse=(offset,scale,opacity)=>({offset,opacity,transform:'translate(-50%,-50%) scale('+scale+')'});
  animate(burst,[pulse(0,.2,0),pulse(hit-.02,.2,0),pulse(hit+.035,.85,1),pulse(hit+.20,1.46,0),pulse(1,1.46,0)]);
}
const duration=2530;
const root='assets/entrance-props/';
const artRoot='assets/entrance-art/';
let bundle=null;
function prepare(id){
  const scene=scenes[id];
  if(!scene)return null;
  if(bundle?.id===id)return bundle;
  const images=new Map();
  for(const key of new Set(['@art',...scene.objects.map(o=>o.asset)])){
    const im=new Image();
    im.decoding='async';
    im.src=key==='@art'?artRoot+id+'.webp?v='+(id==='homerun-sign'?'2':'1'):root+key+'.webp?v=1';
    images.set(key,im);
  }
  bundle={id,images};
  return bundle;
}
function preloadEntrance(id){
  if(!prepare(id))plain.preloadEntrance(id);
}
function playEntrance(id,stage,name,gentle=false){
  if(gentle || document.hidden)return null;
  const scene=scenes[id];
  const deck=prepare(id);
  if(!scene||!deck||typeof stage.animate!=='function')return plain.playEntrance(id,stage,name,gentle);
  bundle=null;
  const scale=Math.min(stage.clientWidth/100,stage.clientHeight/56.25);
  if(!scale||scale<.4)return plain.playEntrance(id,stage,name,gentle);
  const layer=document.createElement('div');
  layer.className='arcade-entrance arcade-cinema';layer.dataset.gameId=id;layer.setAttribute('aria-hidden','true');
  layer.style.cssText='position:absolute;inset:0;z-index:1;pointer-events:none;overflow:hidden;contain:layout paint;isolation:isolate;background:#070d1b';
  const art=deck.images.get('@art');art.alt='';art.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:'+(stage.clientWidth/stage.clientHeight<1.2?'contain':'cover')+';opacity:.6';
  const curtain=document.createElement('div');curtain.style.cssText='position:absolute;inset:0;background:radial-gradient(ellipse at 53% 46%,#111b4000,#070a16de 100%),linear-gradient(0deg,#030714e8,transparent 63%)';
  const set=document.createElement('div');set.style.cssText='position:absolute;left:50%;top:50%;width:'+scale*100+'px;height:'+scale*56.25+'px;transform:translate(-50%,-50%)';
  const title=document.createElement('div');
  title.style.cssText='position:absolute;bottom:7%;left:5%;right:4%;color:white;font:950 clamp(21px,min(5.2vw,8vh),72px)/1.12 system-ui;text-shadow:0 3px 8px #080c14;opacity:0;letter-spacing:-.035em;text-wrap:balance';
  const tag=document.createElement('div');tag.style.cssText='color:'+scene.color+';font:900 clamp(10px,1.55vw,17px)/1 system-ui;letter-spacing:.32em;margin-bottom:9px';tag.textContent=scene.tag;
  const cap=document.createElement('div');cap.style.cssText='color:#fff9;font:650 clamp(10px,1.7vw,18px)/1.5 system-ui;margin-top:7px';cap.textContent=scene.caption;
  const rail=document.createElement('span');
  rail.style.cssText='display:inline-block;vertical-align:middle;height:.68em;margin-right:1em;width:4.7em;transform-origin:left;transform:skew(-24deg);background:linear-gradient(90deg,currentColor 66%,transparent 66% 72%,currentColor 72% 84%,transparent 84% 90%,currentColor 90%)';
  tag.prepend(rail);
  title.append(tag,document.createTextNode(name||''),cap);
  layer.append(art,curtain,set,title);stage.append(layer);
  let dead=false,timer=0,frame=0,sceneTime=duration;
  const list=[];
  const at=performance.now();
  function animate(el,frames,opts={}){
    const anim=el.animate(frames,{duration:sceneTime,fill:'both',...opts});list.push(anim);return anim;
  }
  function stop(){
    if(dead)return;
    dead=true;cancelAnimationFrame(frame);clearTimeout(timer);
    for(const a of list)a.cancel();
    list.length=0;
    layer.remove();
  }
  function begin(){
    if(dead||!layer.isConnected)return;
    const wait=performance.now()-at;
    // A slow asset must never extend the launch or trigger a second intro.
    if(wait<150 && ![...deck.images.values()].every(im=>im.complete)){
      frame=requestAnimationFrame(begin);return;
    }
    try{
      sceneTime=Math.max(1800,duration-wait);
      layer.dataset.cinemaReady='true';
      const fade=animate(layer,[{opacity:1,offset:0},{opacity:1,offset:.80},{opacity:0,offset:1}]);
      animate(art,[{opacity:.40,transform:'scale(1.045)'},{opacity:.78,transform:'scale(1)',offset:.56},{opacity:.89,transform:'scale(1.018)'}]);
      animate(title,[{opacity:0,transform:'translate3d(-28px,0,0)',offset:0},{opacity:0,transform:'translate3d(-28px,0,0)',offset:.14,easing:'cubic-bezier(.14,.84,.28,1)'},{opacity:1,transform:'translate3d(0,0,0)',offset:.36},{opacity:1,transform:'translate3d(0,0,0)',offset:1}]);
      animate(rail,[{transform:'skew(-24deg) scaleX(0)',offset:.18},{transform:'skew(-24deg) scaleX(1)',offset:.49}]);
      for(const item of scene.objects){
        const sprite=document.createElement('div');
        const px=scale*item.size;
        sprite.className='cinema-prop';sprite.dataset.prop=item.asset;
        sprite.style.cssText='position:absolute;left:50%;top:50%;width:'+px+'px;height:'+px+'px;display:grid;place-items:center;margin:'+(-px/2)+'px 0 0 '+(-px/2)+'px;opacity:0';
        const im=deck.images.get(item.asset).cloneNode();im.alt='';im.draggable=false;im.style.cssText='grid-area:1/1;width:100%;height:100%;object-fit:contain';
        sprite.append(im);
        const isFlip=item.label==='flip';
        if(item.label&&!isFlip){
          const n=document.createElement('b');n.style.cssText='grid-area:1/1;z-index:1;font:950 '+Math.max(14,px*(item.asset==='wing-tile'?.22:.30))+'px/1 system-ui;color:#522b1b;text-shadow:0 1px 1px #fff8';n.textContent=item.label;sprite.append(n);
        }
        set.append(sprite);
        const route=tweenPath(item.frames,id);
        if(item.asset!=='bat' && item.asset!=='paddle' && item.asset!=='bowling-pin' && item.asset!=='tower-block')
          ribbon(set,route,scene.hit[0],scene.color,animate);
        const keys=route.map(([offset,x,y,s=1,r=0,opacity=1])=>({offset,opacity,transform:'translate3d('+((x-50)*scale)+'px,'+((y-50)*scale*.5625)+'px,0) '+(isFlip?'rotateY(':'rotate(')+r+'deg) scale('+s+')'}));
        const start=keys[0],end=keys[keys.length-1];
        if(start.offset>0)keys.unshift({...start,offset:0,opacity:0});
        if(end.offset<1)keys.push({...end,offset:1,opacity:0});
        if(isFlip){
          animate(im,[{filter:'brightness(.27)',offset:0},{filter:'brightness(.39)',offset:.32},{filter:'brightness(1)',offset:.49},{filter:'brightness(1)',offset:1}]);
        }
        animate(sprite,keys);
      }
      impact(id,set,scene,animate);
      if(id==='sway-fruit'){
        animate(set,[{transform:'translate(-50%,-50%) rotate(-5deg)',offset:0},{transform:'translate(-50%,-50%) rotate(7deg)',offset:.43},{transform:'translate(-50%,-50%) rotate(-1deg)',offset:.75},{transform:'translate(-50%,-50%) rotate(0)',offset:1}]);
      }
      fade.addEventListener('finish',stop,{once:true});
      timer=setTimeout(stop,sceneTime+120);
    }catch(error){stop();}
  }
  begin();
  return stop;
}
window.miniArcadeEntrance={preloadEntrance,playEntrance};
})();
// The original opening art is retained for Pacman and the five cards after it.
(function(){
'use strict';
const live=window.miniArcadeEntrance;
if(!live)return;
const originals=new Set(['eight-ball','pacman','floppy2048','floppy-bird','tetris','block-blast','2048']);
// Six short, self-contained opening scenes. The lobby owns timing and accessibility.
const TAU = Math.PI * 2;
const clamp = t => Math.max(0, Math.min(1,t));
const prog = (t,a,b) => clamp((t-a)/(b-a));
const smooth = t => t*t*(3-2*t);
const out = t => 1-(1-t)**3;
const mix = (a,b,x) => a+(b-a)*x;

function rect(g,x,y,w,h,r=0) {
  g.beginPath();
  if (r) { r=Math.min(r,w/2,h/2);g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath(); }
  else g.rect(x,y,w,h);
}
function box(g,x,y,w,h,r,c) { rect(g,x,y,w,h,r);g.fillStyle=c;g.fill(); }
function dot(g,x,y,r,c) { if(r<=0)return;g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=c;g.fill(); }
function path(g,pts,c,width,cap='round') {
  g.beginPath();g.moveTo(...pts[0]);for(const pt of pts.slice(1))g.lineTo(...pt);
  g.strokeStyle=c;g.lineWidth=width;g.lineCap=cap;g.lineJoin='round';g.stroke();
}
function polygon(g,pts,c) {
  g.beginPath();g.moveTo(...pts[0]);for(const pt of pts.slice(1))g.lineTo(...pt);
  g.closePath();g.fillStyle=c;g.fill();
}
function label(g,v,x,y,size,color) {
  g.textAlign='center';g.textBaseline='middle';g.font='800 '+size+'px system-ui,sans-serif';g.fillStyle=color;g.fillText(v,x,y);
}
function glitter(g,x,y,t,col,count=14) {
  if(t<=0 || t>=1)return;
  g.save();g.globalAlpha*=(1-t)**2;
  for(let i=0;i<count;i++) {
    const a=i*TAU/count, d=(35+(i*17)%54)*out(t);
    const px=x+Math.cos(a)*d,py=y+Math.sin(a)*d*.68;
    g.save();g.translate(px,py);g.rotate(a+t*2.3);box(g,-2,-3,4,6,1,col);g.restore();
  }
  g.restore();
}
function tile(g,x,y,s,v,face,ink,rotation=0) {
  const r=Math.min(10,s*.15);
  g.save();g.translate(x,y);g.rotate(rotation);
  box(g,-s/2,-s/2+5,s,s,r,'#110d1b55');
  const a=g.createLinearGradient(0,-s/2,0,s/2);a.addColorStop(0,'#ffffff54');a.addColorStop(1,'#180c1629');
  box(g,-s/2,-s/2,s,s,r,face);box(g,-s/2,-s/2,s,s,r,a);
  path(g,[[-s*.32,-s*.36],[s*.32,-s*.36]],'#ffffff40',1.4);
  label(g,v,0,1,s*(String(v).length>3?.31:.42),ink);
  g.restore();
}
function gem(g,x,y,s,col) {
  box(g,x+1,y+3,s-2,s-1,4,'#00050d8c');
  box(g,x+1,y+1,s-2,s-2,4,col);
  polygon(g,[[x+4,y+4],[x+s-4,y+4],[x+s-9,y+9],[x+8,y+9],[x+8,y+s-7],[x+4,y+s-4]],'#ffffff54');
  polygon(g,[[x+s-5,y+5],[x+s-5,y+s-5],[x+5,y+s-5],[x+9,y+s-9],[x+s-9,y+s-9]],'#200a394d');
}
function scene2048(g,t) {
  const ox=-130,oy=-113, s=58, gap=5;
  box(g,ox-6,oy-6,4*(s+gap)+7,4*(s+gap)+7,15,'#584047a6');
  for(let y=0;y<4;y++)for(let x=0;x<4;x++)box(g,ox+x*(s+gap),oy+y*(s+gap),s,s,9,'#f8d8ba25');
  for(const [c,r,v,k] of [[0,0,2,'#fff1d5'],[2,0,16,'#eeac75'],[3,0,32,'#e67e64'],[3,1,8,'#f8cca1'],[0,2,8,'#f8cca1'],[1,2,256,'#c87a54'],[3,3,4,'#f7dfb4']])
    tile(g,ox+s/2+c*(s+gap),oy+s/2+r*(s+gap),s*.87,v,k,'#573c46');
  const slide=smooth(prog(t,.04,.40)), swap=prog(t,.40,.58);
  if (t<.4) for(const dir of [-1,1])tile(g,-11+dir*mix(132,21,slide),-13,mix(65,61,slide),1024,'#ffd378','#503441',dir*.13*(1-slide));
  else {
    const pop=Math.sin(swap*Math.PI)*(1-swap);
    tile(g,-11,-13,86+pop*43,2048,'#ffc653','#4d3042');
    glitter(g,-11,-13,prog(t,.4,.91),'#ffe0a1',20);
  }
}
function sceneBlast(g,t) {
  const cell=30,n=8, ox=-120,oy=-117;
  box(g,ox-8,oy-8,256,256,16,'#121936');
  for(let r=0;r<n;r++) for(let c=0;c<n;c++) box(g,ox+c*cell+2,oy+r*cell+2,26,26,4,'#7983bb2b');
  const fixed=[[0,4,0],[1,4,0],[0,5,0],[2,5,1],[3,5,1],[2,6,1],[4,6,2],[5,7,2],[6,7,3],[7,7,3],[0,7,0],[1,7,0],[6,6,3],[7,6,3]];
  const colors=['#f28f57','#b283eb','#32d0b0','#55aaf0'];
  const clear=prog(t,.53,.75);
  for(const [c,r,k] of fixed){
    g.save();if(r===7){g.globalAlpha*=1-clear;g.translate((c-3.5)*clear*24,clear*15);}
    gem(g,ox+c*cell,oy+r*cell,cell,colors[k]);g.restore();
  }
  const q=out(prog(t,.08,.51));
  g.save();g.translate(mix(56,0,q),mix(-170,0,q));g.globalAlpha*=1-clear;
  for(const [c,r] of [[2,7],[3,7],[4,7],[3,6]])gem(g,ox+c*cell,oy+r*cell,cell,'#f4d064');
  g.restore();
  if(clear>0 && clear<1){
    g.save();g.globalAlpha*=Math.sin(clear*Math.PI);box(g,-125,103,250,16,8,'#d5ffff');g.restore();
    for(let i=0;i<3;i++)glitter(g,-64+i*65,109,clear,'#80f1ff',9);
  }
}
function sceneTetris(g,t) {
  const s=24, xx=-120, yy=-139;
  box(g,xx-9,yy-9,258,294,13,'#100c28');
  for(let r=0;r<12;r++)for(let c=0;c<10;c++)box(g,xx+c*s+1,yy+r*s+1,s-2,s-2,2,'#c8aeff14');
  const c=['#736cec','#dc67a2','#e9bc56','#4fb8da','#f78562'];
  const matrix=[[0,0,1,1,-1,-1,2,2,3,3],[0,0,4,-1,-1,-1,2,1,3,3],[4,4,4,4,-1,2,2,1,1,1]];
  const flash=prog(t,.61,.84),easeDrop=x=>out(prog(x,.40,1));
  for(let row=0;row<3;row++)for(let col=0;col<10;col++) {
    const k=matrix[row][col];if(k<0)continue;
    g.save();if(row===2){g.globalAlpha*=1-flash;g.translate(0,flash*13);}else{g.translate(0,s*easeDrop(flash));}
    gem(g,xx+col*s,yy+(9+row)*s,s,c[k]);g.restore();
  }
  const a=smooth(prog(t,0,.59));
  const cx=xx+4.5*s+mix(2*s,0,a),cy=yy+10.5*s+mix(-280,0,a);
  g.save();g.translate(cx,cy);g.rotate((1-smooth(prog(t,.13,.43)))*Math.PI/2);
  for(const [x,y] of [[-1,0],[0,0],[1,0],[0,1]]) {
    g.save();
    if(y===1){g.globalAlpha*=1-flash;g.translate(0,flash*13);}
    else g.translate(0,s*easeDrop(flash));
    gem(g,x*s-s/2,y*s-s/2,s,'#c47cff');g.restore();
  }
  g.restore();
  if(flash>0&&flash<1){
    g.save();g.globalAlpha*=Math.sin(flash*Math.PI);box(g,xx-5,yy+11*s+9,250,6,3,'#fff6ed');g.restore();
    glitter(g,-42,yy+11*s,flash,'#ffafdd',12);
  }
}
function scenePacman(g,t) {
  const p=smooth(prog(t,.01,.86)), x=mix(-209,207,p), y=9;
  const walls=[
    [[-225,-25],[-226,-104],[-167,-104],[-167,-124],[-101,-124],[-101,-88],[-41,-88],[-41,-113],[41,-113],[41,-88],[101,-88],[101,-124],[167,-124],[167,-104],[226,-104],[226,-25]],
    [[-225,42],[-225,114],[-137,114],[-137,82],[-72,82],[-72,115],[72,115],[72,82],[137,82],[137,114],[225,114],[225,42]],
    [[-195,-52],[-195,-82],[-134,-82],[-134,-51],[-85,-51]],
    [[195,-52],[195,-82],[134,-82],[134,-51],[85,-51]],
    [[-192,55],[-160,55],[-160,73],[-113,73],[-113,50],[113,50],[113,73],[160,73],[160,55],[192,55]],
    [[-51,-50],[51,-50]]
  ];
  for(const points of walls){path(g,points,'#182b807b',10);path(g,points,'#638dfc9a',3);}
  for(let q=-202;q<221;q+=26) if(q>x+6)dot(g,q,y,q>162?6:3.1,'#fff0a7');
  dot(g,x-9,y,25,'#ffe56d27');
  const mouth=.30+.34*Math.abs(Math.sin(t*29));
  g.beginPath();g.moveTo(x,y);g.arc(x,y,21,mouth,TAU-mouth);g.closePath();
  g.fillStyle='#ffd254';g.fill();dot(g,x+1,y-11,2.35,'#55311f');
  if(t>.41) {
    const u=prog(t,.41,.83),gx=mix(-234,68,u),gy=y+Math.sin(t*24)*2;
    g.save();g.translate(gx,gy);g.globalAlpha*=out(u);
    g.beginPath();g.moveTo(-17,15);g.lineTo(-17,0);g.arc(0,0,17,Math.PI,TAU);
    g.lineTo(17,15);g.lineTo(10,9);g.lineTo(4,15);g.lineTo(-3,9);g.lineTo(-10,15);g.lineTo(-14,9);g.closePath();g.fillStyle='#f47eaa';g.fill();
    dot(g,-6,-1,4.2,'#fff2ee');dot(g,6,-1,4.2,'#fff2ee');dot(g,-4,-1,2,'#262347');dot(g,8,-1,2,'#262347');g.restore();
  }
}
function clouds(g,t) {
  for(const [cx,y,s] of [[-178,-108,1],[14,-94,.7],[167,-51,1.2],[-121,42,.85],[252,64,.95]]) {
    g.save();g.translate(cx-29*t,y);g.scale(s,s);
    for(const [x,k,r] of [[-30,8,17],[-12,-2,22],[9,1,21],[27,8,15]])dot(g,x,k,r,'#edffffb5');
    box(g,-45,7,86,17,8,'#edffffb5');g.restore();
  }
}
function gates(g,t,colors) {
  const d=mix(302,-306,smooth(prog(t,.04,.88)));
  for(const [i,x,y] of [[0,d,-18],[1,d+307,9]]) {
    const w=58, top=y-56, bot=y+56;
    for(const [y1,y2] of [[-370,top],[bot,376]]) {
      const gr=g.createLinearGradient(x,0,x+w,0);
      gr.addColorStop(0,colors[i%colors.length]);gr.addColorStop(.27,'#efffd87a');gr.addColorStop(1,colors[i%colors.length]);
      box(g,x,y1,w,y2-y1,4,colors[i%colors.length]);box(g,x,y1,w,y2-y1,4,gr);
      const e=y2===top?top-16:bot;
      box(g,x-6,e,w+12,16,4,colors[i%colors.length]);
      path(g,[[x-1,e+3],[x+w+1,e+3]],'#fcffe692',2);
    }
  }
}
function sceneBird(g,t) {
  clouds(g,t);
  g.save();g.globalAlpha*=.52;
  polygon(g,[[-360,194],[-360,156],[-319,122],[-270,150],[-224,113],[-148,148],[-58,121],[27,167],[96,119],[156,150],[240,127],[350,178],[350,194]],'#2fbaa6');g.restore();
  gates(g,t,['#459e57','#318e51']);
  const x=mix(-155,126,smooth(prog(t,.02,.86))), y=7+16*Math.sin(t*13);
  g.save();g.translate(x,y);g.rotate(.12*Math.sin(t*13));
  box(g,-33,-17,52,33,12,'#b9603a');box(g,-32,-19,50,29,12,'#ffd76f');
  box(g,-34,-2,24,14,6,'#ffba57');
  box(g,0,-15,16,17,6,'#fff6e3');box(g,9,-12,4,8,2,'#332942');
  polygon(g,[[14,-4],[34,1],[15,10]],'#f36d4d');
  box(g,-25,-1,18,12,5,'#fff397');
  g.restore();
  for(let i=0;i<9;i++){
    const px=x-43-i*10,py=y+((i*7)%19)-9;
    path(g,[[px-6,py],[px+5,py]],'#f1ffef8a',1.5);
  }
}
function sceneFloppy2048(g,t) {
  for(let i=0;i<36;i++){
    const x=((i*91+123)%670)-335-20*t,y=((i*37+23)%406)-203;
    const a=.30+.25*Math.sin(i+t*8);
    dot(g,x,y,1+(i%3)*.32,'rgba(219,209,255,'+a+')');
  }
  const d=mix(190,-322,smooth(prog(t,.03,.86)));
  for(const k of [0,1]) {
    const x=d+k*246;
    for(const [y,v] of [[-104,32],[97,64]]) {
      tile(g,x,y,81,v,k?'#5764a5':'#7561ab','#e4dafe',0);
      path(g,[[x-32,y<0?-59:54],[x+32,y<0?-59:54]],'#c198ff93',2);
    }
  }
  const x=mix(-109,120,smooth(prog(t,0,.88))), y=14+14*Math.sin(t*13.2);
  const bump=Math.sin(prog(t,.48,.70)*Math.PI);
  for(let i=5;i>0;i--){
    g.save();g.globalAlpha*=.12*(6-i)/5;dot(g,x-i*18,y-Math.sin(t*10-i*.35)*10,12-i,'#df8dff');g.restore();
  }
  tile(g,x,y,62+bump*11,t<.54?64:128,'#daa6ff','#382456',Math.sin(t*13.2)*.12);
  glitter(g,x,y,prog(t,.48,.87),'#f0b7ff',12);
}

function sceneEightBall(g,t){
  const strike=.38, travel=prog(t,.20,strike), scatter=out(prog(t,strike,.83));
  const wood=g.createLinearGradient(0,-126,0,126);wood.addColorStop(0,'#d6a36b');wood.addColorStop(.48,'#684127');wood.addColorStop(1,'#a56d3c');
  box(g,-246,-119,492,248,22,'#0008');box(g,-246,-126,492,248,22,wood);
  box(g,-231,-111,462,218,12,'#103b31');const felt=g.createRadialGradient(0,-20,10,0,0,255);felt.addColorStop(0,'#25866c');felt.addColorStop(1,'#105040');box(g,-220,-100,440,196,8,felt);
  for(const x of [-220,0,220])for(const y of [-100,96]){dot(g,x,y,14,'#071411');dot(g,x,y,10,'#030809')}
  for(let i=-3;i<=3;i++)for(const y of [-114,110])polygon(g,[[i*60-3,y],[i*60,y-3],[i*60+3,y],[i*60,y+3]],'#f5d9a0');
  function ball(x,y,n,c,angle=0,scale=1){g.save();g.translate(x,y);g.scale(scale,scale);dot(g,2,3,12,'#0005');let shade=g.createRadialGradient(-4,-5,1,0,0,12);shade.addColorStop(0,'#fff');shade.addColorStop(.25,c);shade.addColorStop(1,'#142221');dot(g,0,0,12,shade);g.rotate(angle);if(n){dot(g,0,0,6.4,'#fff4df');label(g,n,0,0,9,'#16191b')}else dot(g,3,1,1.8,'#b84b43');g.restore()}
  const cx=mix(-139,31,travel), pull=22*Math.sin(prog(t,0,.20)*Math.PI), cueX=t<.20?-139-pull:mix(-139,31,travel);
  if(t<strike){path(g,[[cueX-137,0],[cueX-14,0]],'#ddbb7e',7);path(g,[[cueX-137,-2],[cueX-14,-2]],'#fff0b9',2)}
  const rack=[1,10,2,11,8,3,4,12,5,13,14,6,9,15,7],cols=['#f1d457','#2477c8','#db493b','#784db3','#e78b36','#369b65','#933f36','#151a20'];
  let k=0;for(let row=0;row<5;row++)for(let j=0;j<=row;j++){const n=rack[k++],x=55+row*21,y=(j-row/2)*24,dx=n===8?165:35+((n*29)%93),dy=n===8?-100:(y===0?(n%2?1:-1)*25:y*.9);let px=x+dx*scatter,py=y+dy*scatter;if(n===8){px=mix(x,220,scatter);py=mix(y,-100,scatter)}else{px=clamp((px+208)/416)*416-208;py=clamp((py+87)/174)*174-87}const drop=n===8?1-prog(t,.77,.88):1;if(drop>0)ball(px,py,n,cols[(n>8?n-9:n-1)],scatter*dx/12,drop)}
  ball(t<strike?cx:31-18*scatter,scatter*25,0,'#f5f0da',travel*14);
  glitter(g,43,0,prog(t,strike,.64),'#ffdf9a',12);
  if(t>.78){g.save();g.globalAlpha=Math.sin(prog(t,.78,1)*Math.PI);dot(g,220,-100,22,'#f5d17944');label(g,'8 BALL IN!',0,-150,22,'#ffe3a0');g.restore()}
}
const scenes={
  'eight-ball':[sceneEightBall,'#081714','#34584a',.38,'#f6d390'],
  '2048':[scene2048,'#211725','#8e565b',.40,'#ffd57d'],
  'block-blast':[sceneBlast,'#090c26','#263560',.53,'#ffcc8c'],
  tetris:[sceneTetris,'#150a25','#4e245f',.60,'#ccacff'],
  pacman:[scenePacman,'#060a1a','#14234b',.52,'#ffe473'],
  'floppy-bird':[sceneBird,'#5dbee8','#b5e8dd',.51,'#fcfeab'],
  floppy2048:[sceneFloppy2048,'#130d2a','#514074',.49,'#ffc2fa']
};

function drawB(id,g,t,w,h) {
  const scene=scenes[id];
  if(!scene || w<=0 || h<=0 || t>=1)return;
  g.save();
  try {
    const [draw,,,hit]=scene;
    // Settle into the playfield, then accent the merge, clear or pass.
    const strike=prog(t,hit,hit+.23);
    const s=Math.min(w/510,h/410,2.25)*(.90+.10*out(prog(t,0,.34))+.048*Math.sin(strike*Math.PI));
    g.translate(w*.5,h*.48);g.scale(s,s);
    draw(g,clamp(t));
  } finally { g.restore(); }
}


const duration=2120;

// Stays above the game canvas, but never covers Back, Restart or Full screen.
// No iframe changes, navigation timers or storage writes are performed here.
function playRetro(id,stage,name){
  const layer=document.createElement('div');
  const canvas=document.createElement('canvas');
  const [_,from,to,hit,tint]=scenes[id];
  layer.className='arcade-entrance';
  layer.dataset.gameId=id;
  layer.setAttribute('aria-hidden','true');
  layer.style.cssText='position:absolute;inset:0;display:block;width:100%;height:100%;z-index:1;pointer-events:none';
  // The static light and fine grid are painted once, outside the moving canvas.
  layer.style.background='linear-gradient(#fff1 1px,transparent 1px) center/6.25vmin 6.25vmin,linear-gradient(90deg,#fff1 1px,transparent 1px) center/6.25vmin 6.25vmin,radial-gradient(ellipse at 50% 48%,'+to+','+from+' 78%)';
  layer.style.overflow='hidden';
  canvas.style.cssText='display:block;width:100%;height:100%;transform:translateZ(0)';
  const title=document.createElement('strong');
  title.style.cssText='position:absolute;bottom:3%;left:0;right:0;text-align:center;color:white;text-shadow:0 2px 3px #050613;letter-spacing:.06em;font:900 clamp(14px,3.4vmin,38px)/1.2 system-ui';
  title.textContent=name;
  const dash=document.createElement('i');
  dash.style.cssText='display:block;width:4em;height:.12em;background:'+tint+';margin:0 auto .26em;box-shadow:0 0 9px '+tint;
  title.prepend(dash);
  layer.append(canvas,title);
  const ctx=canvas.getContext('2d');
  if(!ctx)return ()=>{};
  const paint=drawB;
  let lastDraw=-Infinity,animation=0,timer=0,start=performance.now(),active=true;
  const w=stage.clientWidth,h=stage.clientHeight;
  if(!w||!h)return ()=>{};
  // Most of the frame is empty for board games. Restrict the canvas to the
  // board and the maximum reach of its effects while leaving the grid full size.
  const size=Math.min(w/510,h/410,2.25);
  const span=id==='2048'?416:id==='block-blast'?444:0;
  const visibleW=span?Math.min(w,Math.ceil(span*size)):w;
  if(visibleW<w){
    canvas.style.width=visibleW+'px';
    canvas.style.margin='auto';
  }
  const ratio=Math.min(devicePixelRatio||1,Math.sqrt(960000/(w*h)),1440/Math.max(w,h));
  canvas.width=Math.max(1,Math.floor(visibleW*ratio));canvas.height=Math.max(1,Math.floor(h*ratio));
  ctx.setTransform(canvas.width/visibleW,0,0,canvas.height/h,(visibleW-w)*canvas.width/(2*visibleW),0);
  function stop(){
    if(!active)return;
    active=false;
    cancelAnimationFrame(animation);
    clearTimeout(timer);
    canvas.width=0;
    layer.remove();
  }
  function tick(now){
    if(!active||!layer.isConnected||document.hidden||stage.closest('[hidden]')){
      stop();
      return;
    }
    const elapsed=now-start;
    if(elapsed>=duration){stop();return;}
    if(now-lastDraw<22){animation=requestAnimationFrame(tick);return;}
    lastDraw=now;
    try{
      ctx.clearRect(0,0,w,h);
      paint(id,ctx,clamp(elapsed/duration),w,h);
    }catch(error){stop();return;}
    animation=requestAnimationFrame(tick);
  }
  stage.append(layer);
  layer.animate?.([{opacity:1},{opacity:1,offset:.82},{opacity:0}],{duration,fill:'forwards'});
  title.animate?.([{opacity:0,transform:'translateY(15px)'},{opacity:1,transform:'translateY(0)'}],{duration:480,easing:'ease-out'});
  dash.animate?.([{transform:'scaleX(.12)'},{transform:'scaleX(1)'}],{duration:duration*hit,easing:'ease-out'});
  timer=setTimeout(stop,duration+90);
  animation=requestAnimationFrame(tick);
  return stop;
}

window.miniArcadeEntrance={
  preloadEntrance(id){if(!originals.has(id))return live.preloadEntrance(id);},
  playEntrance(id,stage,name,gentle){return originals.has(id)&&!gentle?playRetro(id,stage,name):live.playEntrance(id,stage,name,gentle);}
};
})();
