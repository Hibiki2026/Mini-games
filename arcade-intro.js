const scenes=new Map([["homerun-sign",{"tag":"HOME RUN","color":"#ffd68b"}],["tricky-free-kick",{"tag":"CURVE SHOT","color":"#65f4bb"}],["block-nuki-volley",{"tag":"SPIKE THROUGH","color":"#ff9cc3"}],["table-tennis",{"tag":"RALLY ON","color":"#81dfff"}],["giri-slide",{"tag":"PERFECT STOP","color":"#bbf6ff"}],["quarry-rush",{"tag":"DRIFT START","color":"#ffd68b"}],["crane-game",{"tag":"PRIZE DROP","color":"#f9abfa"}],["shogi",{"tag":"YOUR MOVE","color":"#ffe1a6"}],["othello",{"tag":"TURN THE BOARD","color":"#78f4b9"}],["chess",{"tag":"CHECKMATE","color":"#a4ccf7"}],["suika",{"tag":"FRUIT MERGE","color":"#ffbd9d"}],["collapse-tower",{"tag":"BALANCE TEST","color":"#ffbd8a"}],["sway-fruit",{"tag":"RIDE THE WAVES","color":"#7deedb"}],["garden-gnome",{"tag":"PERFECT FLIGHT","color":"#ffdd98"}],["pacman",{"tag":"CHASE THE HIGH SCORE","color":"#ffe373"}],["floppy2048",{"tag":"FLY & MERGE","color":"#dcb2ff"}],["floppy-bird",{"tag":"THREAD THE GAP","color":"#dbffa1"}],["tetris",{"tag":"CLEAR THE LINE","color":"#b5a4ff"}],["block-blast",{"tag":"MAKE IT FIT","color":"#ffaecc"}],["2048",{"tag":"ONE MORE MERGE","color":"#ffca96"}]]);
const motifs={
  'homerun-sign':[54,19,8,14,'fly'],'tricky-free-kick':[79,18,10,15,'curve'],
  'block-nuki-volley':[59,2,11,18,'spike'],'table-tennis':[51,44,8,13,'bounce'],
  'giri-slide':[47,44,22,18,'slide'],'quarry-rush':[18,44,54,41,'drift'],
  'crane-game':[38,11,24,38,'drop'],shogi:[42,38,21,39,'flip'],
  othello:[46,31,22,28,'flip'],chess:[14,19,35,73,'flip'],
  suika:[38,31,29,53,'merge'],'collapse-tower':[71,44,17,32,'drop'],
  'sway-fruit':[39,30,29,43,'bounce'],'garden-gnome':[42,20,35,54,'fly'],
  pacman:[38,36,20,32,'slide'],floppy2048:[22,29,29,49,'bounce'],
  'floppy-bird':[45,43,23,31,'fly'],tetris:[35,17,25,31,'drop'],
  'block-blast':[40,24,24,34,'drop'],'2048':[35,74,17,20,'merge']
};
const moves={
  fly:[[-.77,.36,-34],[.08,-.32,68],[.73,-.49,135]],
  curve:[[-.76,.37,-30],[.08,-.03,45],[.74,-.48,145]],
  spike:[[-.65,.14,-25],[-.04,-.49,48],[.74,.37,125]],
  bounce:[[-.71,-.19,-19],[-.03,.20,48],[.42,-.21,95],[.73,.03,132]],
  slide:[[-.88,.34,-19],[-.20,.18,-6],[.47,.04,0]],
  drift:[[-.92,.37,13],[-.13,.18,-12],[.68,-.05,-3]],
  drop:[[.17,-.80,-15],[.08,-.34,3],[0,.26,0]],
  flip:[[-.52,.30,-22],[.04,-.36,18],[.48,.08,0]],
  merge:[[-.72,.10,0],[-.38,.1,0],[0,.1,0]]
};
const fallback={tag:'READY TO PLAY',color:'#85f8d6'};
const imageUrl=id=>'assets/entrance-art/'+(scenes.has(id)?id:'default')+'.webp?v=1';
let prepared=null;
export function preloadEntrance(id){
  if(prepared?.id===id)return prepared.img;
  const img=new Image();
  img.decoding='async';
  img.src=imageUrl(id);
  prepared={id,img};
  return img;
}
export function playEntrance(id,stage,name){
  const scene=scenes.get(id)||fallback;
  const layer=document.createElement('div');
  if(typeof layer.animate!=='function')return ()=>{};
  layer.className='arcade-entrance arcade-art-entrance';
  layer.dataset.gameId=id;
  layer.setAttribute('aria-hidden','true');
  layer.style.cssText='position:absolute;inset:0;z-index:1;display:grid;align-items:end;pointer-events:none;overflow:hidden;contain:layout paint;background:radial-gradient(ellipse at 63% 40%,'+scene.color+'44,#080f20 75%)';
  const img=preloadEntrance(id);
  prepared=null;
  img.alt='';img.draggable=false;
  img.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center;opacity:0';
  const shade=document.createElement('div');
  shade.style.cssText='position:absolute;inset:0;background:linear-gradient(0deg,#080f20f5 0%,#080f2075 32%,transparent 65%),linear-gradient(90deg,#080f2070,transparent 64%)';
  const title=document.createElement('div');
  title.style.cssText='position:relative;margin:0 6% min(10%,9vh);color:#fff;font:900 clamp(24px,6vw,78px)/1.04 system-ui;text-shadow:0 4px 20px #000;overflow-wrap:anywhere';
  const label=document.createElement('div');
  label.style.cssText='margin-bottom:8px;color:'+scene.color+';font:800 clamp(10px,1.5vw,16px)/1 system-ui;letter-spacing:.28em';
  label.textContent=scene.tag;
  const bar=document.createElement('div');
  bar.style.cssText='margin-bottom:12px;width:64px;height:3px;background:'+scene.color+';transform-origin:left';
  title.append(bar,label,document.createTextNode(name||''));
  layer.append(img,shade,title);stage.append(layer);
  const animations=[];
  let timer=0,stopped=false;
  const start=performance.now();
  function stop(){
    if(stopped)return;
    stopped=true;
    clearTimeout(timer);
    img.removeEventListener('load',reveal);
    for(const animation of animations)animation.cancel();
    layer.remove();
  }
  function animate(node,steps,options){
    const animation=node.animate(steps,{fill:'both',...options});
    animations.push(animation);
    return animation;
  }
  function animateMotif(){
    const motif=motifs[id];if(!motif)return;
    const [x,y,w,h,kind]=motif;
    const swing=Math.min(440,stage.clientWidth*.44),rise=Math.min(240,stage.clientHeight*.44);
    const tileWidth=Math.min(id==='quarry-rush'?238:145,Math.max(52,stage.clientWidth*(id==='quarry-rush'?.28:.16)));
    const twin=kind==='merge';
    for(let pair=0;pair<(twin?2:1);pair++){
      const tile=document.createElement('div');
      const round=['curve','spike','bounce','fly','slide','drift'].includes(kind)?'46%':'13%';
      tile.style.cssText='position:absolute;left:50%;top:46%;margin-left:'+(-tileWidth/2)+'px;margin-top:'+(-tileWidth/2)+'px;width:'+tileWidth+'px;height:'+(tileWidth*h*9/(w*16))+'px;background-image:url("'+img.src+'");background-repeat:no-repeat;background-size:'+(10000/w)+'% '+(10000/h)+'%;background-position:'+(100*x/(100-w))+'% '+(100*y/(100-h))+'%;border-radius:'+round+';box-shadow:0 0 0 1px '+scene.color+'88,0 6px 24px #0008;pointer-events:none';
      layer.insertBefore(tile,title);
      const keys=moves[kind].map(([dx,dy,r],i,a)=>({transform:'translate('+(dx*swing*(pair?-1:1))+'px,'+(dy*rise)+'px) rotate('+r+'deg) scale('+(i===a.length-1?(twin?1.2:.85):1)+')',opacity:i===0?0:1,offset:i/(a.length-1)*.84}));
      keys.push({...keys[keys.length-1],opacity:0,offset:1});
      animate(tile,keys,{duration:Math.max(220,680-(performance.now()-start)),easing:'cubic-bezier(.22,.67,.27,1)'});
    }
    if(twin){
      const burst=document.createElement('div');
      burst.style.cssText='position:absolute;top:46%;left:50%;transform:translate(-50%,-50%);color:'+scene.color+';font:900 clamp(26px,7vw,78px) system-ui;text-shadow:0 0 24px '+scene.color+',0 4px 12px #000;pointer-events:none';
      burst.textContent=id==='2048'?'2048':'+';
      layer.insertBefore(burst,title);
      animate(burst,[{opacity:0,offset:0},{opacity:0,offset:.58},{opacity:1,offset:.77},{opacity:0,offset:1}],{duration:690});
    }
  }
  function reveal(){
    if(stopped||!layer.isConnected||!img.naturalWidth||performance.now()-start>500)return;
    animate(img,[{opacity:0},{opacity:1}],{duration:130,easing:'ease-out'});
    animateMotif();
  }
  try{
    const entrance=animate(layer,[{opacity:0,offset:0},{opacity:1,offset:.11},{opacity:1,offset:.68},{opacity:0,offset:1}],{duration:920});
    animate(img,[{transform:'scale(1.067)'},{transform:'scale(1.005)'}],{duration:920,easing:'cubic-bezier(.22,.65,.31,1)'});
    animate(title,[{opacity:0,transform:'translateY(13px)'},{opacity:1,transform:'translateY(0)'}],{duration:240,delay:75,easing:'cubic-bezier(.18,.8,.24,1)'});
    animate(bar,[{transform:'scaleX(.16)'},{transform:'scaleX(1)'}],{duration:380,delay:90,easing:'ease-out'});
    if(img.complete&&img.naturalWidth)reveal();
    else img.addEventListener('load',reveal,{once:true});
    entrance.addEventListener('finish',stop,{once:true});
    timer=setTimeout(stop,1050);
  }catch(error){stop();}
  return stop;
}
