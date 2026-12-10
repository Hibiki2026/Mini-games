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
const duration=1580;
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
  const scene=scenes[id];
  const deck=prepare(id);
  if(!scene||gentle||!deck||typeof stage.animate!=='function')return plain.playEntrance(id,stage,name,gentle);
  bundle=null;
  const scale=Math.min(stage.clientWidth/100,stage.clientHeight/56.25);
  if(!scale||scale<.4)return plain.playEntrance(id,stage,name,gentle);
  const layer=document.createElement('div');
  layer.className='arcade-entrance arcade-cinema';layer.dataset.gameId=id;layer.setAttribute('aria-hidden','true');
  layer.style.cssText='position:absolute;inset:0;z-index:1;pointer-events:none;overflow:hidden;contain:layout paint;isolation:isolate;background:#070d1b';
  const art=deck.images.get('@art');art.alt='';art.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:'+(stage.clientWidth/stage.clientHeight<1.2?'contain':'cover')+';opacity:.6';
  const curtain=document.createElement('div');curtain.style.cssText='position:absolute;inset:0;background:radial-gradient(ellipse at 53% 46%,#111b4000,#070a16de 100%),linear-gradient(0deg,#030714e8,transparent 63%)';
  const set=document.createElement('div');set.style.cssText='position:absolute;left:50%;top:50%;width:'+scale*100+'px;height:'+scale*56.25+'px;transform:translate(-50%,-50%)';
  const title=document.createElement('div');title.style.cssText='position:absolute;bottom:8%;left:6%;right:6%;color:white;font:900 clamp(24px,6.4vw,78px)/1 system-ui;text-shadow:0 2px 16px #080c14;opacity:0';
  const tag=document.createElement('div');tag.style.cssText='color:'+scene.color+';font:900 clamp(10px,1.55vw,17px)/1 system-ui;letter-spacing:.32em;margin-bottom:9px';tag.textContent=scene.tag;
  const cap=document.createElement('div');cap.style.cssText='color:#fff9;font:650 clamp(10px,1.7vw,18px)/1.5 system-ui;margin-top:7px';cap.textContent=scene.caption;
  title.append(tag,document.createTextNode(name||''),cap);
  layer.append(art,curtain,set,title);stage.append(layer);
  let dead=false,timer=0,frame=0,fallbackStop=null,sceneTime=duration;
  const list=[];
  const at=performance.now();
  function animate(el,frames,opts={}){
    const anim=el.animate(frames,{duration:sceneTime,fill:'both',...opts});list.push(anim);return anim;
  }
  function stop(){
    if(dead)return;
    dead=true;cancelAnimationFrame(frame);clearTimeout(timer);
    for(const a of list)a.cancel();
    if(fallbackStop)fallbackStop();
    layer.remove();
  }
  function ready(){
    return [...deck.images.values()].every(img=>img.complete&&img.naturalWidth);
  }
  function begin(){
    if(dead||!layer.isConnected)return;
    if(!ready()&&performance.now()-at<760){frame=requestAnimationFrame(begin);return;}
    if(!ready()){
      layer.remove();
      fallbackStop=plain.playEntrance(id,stage,name,gentle);
      return;
    }
    try{
      sceneTime=Math.max(1190,Math.min(duration,1950-(performance.now()-at)));
      layer.dataset.cinemaReady='true';
      const fade=animate(layer,[{opacity:0,offset:0},{opacity:1,offset:.09},{opacity:1,offset:.82},{opacity:0,offset:1}]);
      animate(art,[{opacity:.52,transform:'scale(1.07)',offset:0},{opacity:.67,transform:'scale(1.035)',offset:.45},{opacity:1,transform:'scale(1)',offset:1}]);
      animate(title,[{opacity:0,transform:'translateY(15px)',offset:0},{opacity:0,transform:'translateY(12px)',offset:.46},{opacity:1,transform:'translateY(0)',offset:.67},{opacity:1,transform:'translateY(0)',offset:1}]);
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
        const keys=tweenPath(item.frames,id).map(([offset,x,y,s=1,r=0,opacity=1])=>({offset,opacity,transform:'translate3d('+((x-50)*scale)+'px,'+((y-50)*scale*.5625)+'px,0) '+(isFlip?'rotateY(':'rotate(')+r+'deg) scale('+s+')'}));
        const start=keys[0],end=keys[keys.length-1];
        if(start.offset>0)keys.unshift({...start,offset:0,opacity:0});
        if(end.offset<1)keys.push({...end,offset:1,opacity:0});
        if(isFlip){
          animate(im,[{filter:'brightness(.27)',offset:0},{filter:'brightness(.39)',offset:.32},{filter:'brightness(1)',offset:.49},{filter:'brightness(1)',offset:1}]);
        }
        animate(sprite,keys);
      }
      const [hit,x,y]=scene.hit;
      const glow=document.createElement('div');
      glow.style.cssText='position:absolute;width:34%;aspect-ratio:1;left:'+x+'%;top:'+y+'%;border-radius:50%;background:radial-gradient(circle,'+scene.color+'9c,transparent 68%);opacity:0';
      set.prepend(glow);
      animate(glow,[{opacity:0,transform:'translate(-50%,-50%) scale(.25)',offset:0},{opacity:0,transform:'translate(-50%,-50%) scale(.25)',offset:Math.max(.05,hit-.035)},{opacity:.94,transform:'translate(-50%,-50%) scale(.86)',offset:hit},{opacity:0,transform:'translate(-50%,-50%) scale(1.52)',offset:Math.min(.94,hit+.19)},{opacity:0,transform:'translate(-50%,-50%) scale(1.52)',offset:1}]);
      const accents=document.createElement('div');
      accents.style.cssText='position:absolute;left:'+x+'%;top:'+y+'%;width:4px;height:4px;border-radius:50%;color:'+scene.color+';opacity:0;box-shadow:-19px -12px 4px 1px currentColor,21px -17px 3px 1px currentColor,28px 8px 4px currentColor,-26px 7px 3px currentColor,5px -29px 4px currentColor,2px 21px 3px currentColor';
      set.append(accents);
      animate(accents,[{opacity:0,transform:'scale(.15)',offset:0},{opacity:0,transform:'scale(.15)',offset:Math.max(.05,hit-.026)},{opacity:.75,transform:'scale(1.1)',offset:hit},{opacity:0,transform:'scale(2.35)',offset:Math.min(.93,hit+.19)},{opacity:0,transform:'scale(2.35)',offset:1}]);
      if(id==='sway-fruit'){
        animate(set,[{transform:'translate(-50%,-50%) rotate(-5deg)',offset:0},{transform:'translate(-50%,-50%) rotate(7deg)',offset:.43},{transform:'translate(-50%,-50%) rotate(-1deg)',offset:.75},{transform:'translate(-50%,-50%) rotate(0)',offset:1}]);
      }
      if(id==='tetris'||id==='block-blast'){
        const line=document.createElement('div');
        line.style.cssText='position:absolute;left:25%;top:68%;width:50%;height:3px;background:'+scene.color+';box-shadow:0 0 18px '+scene.color+';opacity:0';
        set.append(line);
        animate(line,[{opacity:0,transform:'scaleX(.2)',offset:0},{opacity:0,transform:'scaleX(.2)',offset:.58},{opacity:.85,transform:'scaleX(1.03)',offset:.63},{opacity:0,transform:'scaleX(1.15)',offset:.76},{opacity:0,transform:'scaleX(1.15)',offset:1}]);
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