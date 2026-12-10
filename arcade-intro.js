(function(){
'use strict';
const scenes=new Map([["2048",{"tag":"ONE MORE MERGE","color":"#ffca96","x":0,"y":0,"scale":1.13,"path":"M318 369 Q355 369 399 371 M483 371 Q442 371 399 371","glow":[399,371]}],["homerun-sign",{"tag":"PLAY BALL","color":"#ffd68b","x":-3,"y":3,"scale":1.09,"path":"M151 320 Q385 55 656 149","glow":[665,152]}],["tricky-free-kick",{"tag":"CURVE SHOT","color":"#65f4bb","x":-3,"y":0,"scale":1.1,"path":"M175 347 C475 400 755 224 644 91","glow":[644,91]}],["block-nuki-volley",{"tag":"SPIKE THROUGH","color":"#ff9cc3","x":0,"y":4,"scale":1.12,"path":"M286 218 Q345 42 452 59 Q534 64 675 304","glow":[675,304]}],["table-tennis",{"tag":"RALLY ON","color":"#81dfff","x":-2,"y":-1,"scale":1.07,"path":"M174 244 Q316 114 437 235 Q541 127 661 164","glow":[437,235]}],["giri-slide",{"tag":"PERFECT STOP","color":"#bbf6ff","x":0,"y":-3,"scale":1.14,"path":"M156 334 C263 332 363 296 414 245","glow":[414,245]}],["quarry-rush",{"tag":"DRIFT START","color":"#ffd68b","x":-4,"y":1,"scale":1.12,"path":"M87 336 C269 406 449 347 601 251 M105 364 C286 432 465 376 618 275","glow":[529,248]}],["crane-game",{"tag":"PRIZE DROP","color":"#f9abfa","x":0,"y":-4,"scale":1.1,"path":"M397 74 V236 M345 265 Q398 302 453 265","glow":[397,236]}],["shogi",{"tag":"YOUR MOVE","color":"#ffe1a6","x":2,"y":1,"scale":1.08,"path":"M460 359 L442 255 L417 209","glow":[417,209]}],["othello",{"tag":"TURN THE BOARD","color":"#78f4b9","x":-2,"y":1.5,"scale":1.075,"path":"M278 290 Q399 83 493 207","glow":[493,207]}],["chess",{"tag":"CHECKMATE","color":"#a4ccf7","x":3,"y":-1,"scale":1.1,"path":"M274 329 L273 222 L444 215","glow":[444,215]}],["suika",{"tag":"FRUIT MERGE","color":"#ffbd9d","x":0,"y":-3,"scale":1.12,"path":"M263 105 Q289 242 388 239 M550 93 Q519 208 412 239","glow":[400,244]}],["collapse-tower",{"tag":"BALANCE TEST","color":"#ffbd8a","x":1,"y":-4,"scale":1.12,"path":"M473 76 Q490 191 578 302","glow":[449,243]}],["sway-fruit",{"tag":"RIDE THE WAVES","color":"#7deedb","x":-3,"y":2,"scale":1.085,"path":"M107 315 Q200 266 285 328 T474 335 T690 291","glow":[564,269]}],["garden-gnome",{"tag":"PERFECT FLIGHT","color":"#ffdd98","x":3,"y":1,"scale":1.105,"path":"M104 306 Q235 96 580 103","glow":[580,103]}],["pacman",{"tag":"CHASE THE HIGH SCORE","color":"#ffe373","x":2.5,"y":-1.5,"scale":1.07,"path":"M224 337 H513 V230 H623","glow":[620,230]}],["floppy2048",{"tag":"FLY & MERGE","color":"#dcb2ff","x":2,"y":2,"scale":1.115,"path":"M203 321 Q303 134 409 209 M671 322 Q551 166 409 209","glow":[410,210]}],["floppy-bird",{"tag":"THREAD THE GAP","color":"#dbffa1","x":-3,"y":0,"scale":1.075,"path":"M179 270 Q309 264 397 198 T619 196","glow":[410,202]}],["tetris",{"tag":"CLEAR THE LINE","color":"#b5a4ff","x":0,"y":-3,"scale":1.105,"path":"M396 67 V287 M232 333 H575","glow":[398,333]}],["block-blast",{"tag":"MAKE IT FIT","color":"#ffaecc","x":2,"y":-2,"scale":1.095,"path":"M531 164 H432 V280 H347 V334 H243","glow":[432,280]}]]);
const fallback={tag:'READY TO PLAY',color:'#85f8d6',x:0,y:1,scale:1.08};
const imageUrl=id=>'assets/entrance-art/'+(scenes.has(id)?id:'default')+'.webp?v='+(id==='homerun-sign'?'2':'1');
let prepared=null;
function preloadEntrance(id){
  if(prepared?.id===id)return prepared.img;
  const img=new Image();
  img.decoding='async';
  img.src=imageUrl(id);
  prepared={id,img};
  return img;
}
function playEntrance(id,stage,name,gentle=false){
  const scene=scenes.get(id)||fallback;
  const layer=document.createElement('div');
  const canAnimate=typeof layer.animate==='function';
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
  const picture=document.createElement('div');
  picture.style.cssText='position:absolute;inset:0;overflow:hidden';
  picture.append(img);
  let streak=null,glint=null,stroke=null;
  if(scene.path&&!gentle&&canAnimate){
    const fx=document.createElement('div');
    fx.style.cssText='position:absolute;inset:0;opacity:0';
    const [px,py]=scene.glow;
    // These are lighting cues over the intact image; no moving image cut-outs.
    fx.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="arcade-scene-light"><stop stop-color="'+scene.color+'" stop-opacity=".53"/><stop offset="1" stop-color="'+scene.color+'" stop-opacity="0"/></radialGradient></defs><circle cx="'+px+'" cy="'+py+'" r="95" fill="url(#arcade-scene-light)"/><path d="'+scene.path+'" fill="none" stroke="'+scene.color+'" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity=".64"/></svg>';
    streak=fx;glint=fx.querySelector('circle');stroke=fx.querySelector('path');picture.append(fx);
  }
  layer.append(picture,shade,title);stage.append(layer);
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
  function reveal(){
    if(stopped||!layer.isConnected||!img.naturalWidth||performance.now()-start>690)return;
    if(!canAnimate){img.style.opacity='1';return;}
    animate(img,[{opacity:0},{opacity:1}],{duration:125,easing:'ease-out'});
    if(streak&&stroke&&glint){
      const length=stroke.getTotalLength();
      stroke.style.strokeDasharray=String(length);
      animate(streak,[{opacity:0},{opacity:.78,offset:.43},{opacity:0}],{duration:625,easing:'ease-out'});
      animate(stroke,[{strokeDashoffset:length},{strokeDashoffset:0}],{duration:450,easing:'cubic-bezier(.4,0,.25,1)'});
      animate(glint,[{opacity:0,offset:0},{opacity:0,offset:.52},{opacity:.9,offset:.8},{opacity:0,offset:1}],{duration:650});
    }
  }
  try{
    if(!canAnimate){
      if(img.complete&&img.naturalWidth)reveal();
      else img.addEventListener('load',reveal,{once:true});
      layer.style.transition='opacity 170ms ease-out';
      setTimeout(()=>{if(!stopped)layer.style.opacity='0';},560);
      timer=setTimeout(stop,760);
      return stop;
    }
    const entrance=animate(layer,[{opacity:0,offset:0},{opacity:1,offset:.11},{opacity:1,offset:.68},{opacity:0,offset:1}],{duration:920});
    if(!gentle)animate(picture,[{transform:'translate('+scene.x+'%,'+scene.y+'%) scale('+scene.scale+')'},{transform:'translate(0,0) scale(1.01)'}],{duration:920,easing:'cubic-bezier(.22,.65,.31,1)'});
    if(!gentle)animate(title,[{opacity:0,transform:'translateY(13px)'},{opacity:1,transform:'translateY(0)'}],{duration:240,delay:75,easing:'cubic-bezier(.18,.8,.24,1)'});
    if(!gentle)animate(bar,[{transform:'scaleX(.16)'},{transform:'scaleX(1)'}],{duration:380,delay:90,easing:'ease-out'});
    if(img.complete&&img.naturalWidth)reveal();
    else img.addEventListener('load',reveal,{once:true});
    entrance.addEventListener('finish',stop,{once:true});
    timer=setTimeout(stop,1050);
  }catch(error){stop();}
  return stop;
}

window.miniArcadeEntrance={preloadEntrance,playEntrance};
})();
