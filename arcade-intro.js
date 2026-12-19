(function(){
'use strict';
const scenes=new Map([["2048",{"tag":"ONE MORE MERGE","color":"#ffca96","x":0,"y":0,"scale":1.13,"path":"M318 369 Q355 369 399 371 M483 371 Q442 371 399 371","glow":[399,371]}],["homerun-sign",{"tag":"PLAY BALL","color":"#ffd68b","x":-3,"y":3,"scale":1.09,"path":"M151 320 Q385 55 656 149","glow":[665,152]}],["tricky-free-kick",{"tag":"CURVE SHOT","color":"#65f4bb","x":-3,"y":0,"scale":1.1,"path":"M175 347 C475 400 755 224 644 91","glow":[644,91]}],["block-nuki-volley",{"tag":"SPIKE THROUGH","color":"#ff9cc3","x":0,"y":4,"scale":1.12,"path":"M286 218 Q345 42 452 59 Q534 64 675 304","glow":[675,304]}],["table-tennis",{"tag":"RALLY ON","color":"#81dfff","x":-2,"y":-1,"scale":1.07,"path":"M174 244 Q316 114 437 235 Q541 127 661 164","glow":[437,235]}],["giri-slide",{"tag":"PERFECT STOP","color":"#bbf6ff","x":0,"y":-3,"scale":1.14,"path":"M156 334 C263 332 363 296 414 245","glow":[414,245]}],["quarry-rush",{"tag":"DRIFT START","color":"#ffd68b","x":-4,"y":1,"scale":1.12,"path":"M87 336 C269 406 449 347 601 251 M105 364 C286 432 465 376 618 275","glow":[529,248]}],["crane-game",{"tag":"PRIZE DROP","color":"#f9abfa","x":0,"y":-4,"scale":1.1,"path":"M397 74 V236 M345 265 Q398 302 453 265","glow":[397,236]}],["shogi",{"tag":"YOUR MOVE","color":"#ffe1a6","x":2,"y":1,"scale":1.08,"path":"M460 359 L442 255 L417 209","glow":[417,209]}],["othello",{"tag":"TURN THE BOARD","color":"#78f4b9","x":-2,"y":1.5,"scale":1.075,"path":"M278 290 Q399 83 493 207","glow":[493,207]}],["chess",{"tag":"CHECKMATE","color":"#a4ccf7","x":3,"y":-1,"scale":1.1,"path":"M274 329 L273 222 L444 215","glow":[444,215]}],["suika",{"tag":"FRUIT MERGE","color":"#ffbd9d","x":0,"y":-3,"scale":1.12,"path":"M263 105 Q289 242 388 239 M550 93 Q519 208 412 239","glow":[400,244]}],["collapse-tower",{"tag":"BALANCE TEST","color":"#ffbd8a","x":1,"y":-4,"scale":1.12,"path":"M473 76 Q490 191 578 302","glow":[449,243]}],["sway-fruit",{"tag":"RIDE THE WAVES","color":"#7deedb","x":-3,"y":2,"scale":1.085,"path":"M107 315 Q200 266 285 328 T474 335 T690 291","glow":[564,269]}],["garden-gnome",{"tag":"PERFECT FLIGHT","color":"#ffdd98","x":3,"y":1,"scale":1.105,"path":"M104 306 Q235 96 580 103","glow":[580,103]}],["pacman",{"tag":"CHASE THE HIGH SCORE","color":"#ffe373","x":2.5,"y":-1.5,"scale":1.07,"path":"M224 337 H513 V230 H623","glow":[620,230]}],["floppy2048",{"tag":"FLY & MERGE","color":"#dcb2ff","x":2,"y":2,"scale":1.115,"path":"M203 321 Q303 134 409 209 M671 322 Q551 166 409 209","glow":[410,210]}],["floppy-bird",{"tag":"THREAD THE GAP","color":"#dbffa1","x":-3,"y":0,"scale":1.075,"path":"M179 270 Q309 264 397 198 T619 196","glow":[410,202]}],["tetris",{"tag":"CLEAR THE LINE","color":"#b5a4ff","x":0,"y":-3,"scale":1.105,"path":"M396 67 V287 M232 333 H575","glow":[398,333]}],["block-blast",{"tag":"MAKE IT FIT","color":"#ffaecc","x":2,"y":-2,"scale":1.095,"path":"M531 164 H432 V280 H347 V334 H243","glow":[432,280]}]]);
const fallback={tag:'READY TO PLAY',color:'#85f8d6',x:0,y:1,scale:1.08};
scenes.set('rope-rush',{tag:'SWING / RELEASE',color:'#66fff2',x:0,y:0,scale:1.055});
const imageUrl=id=>id==='rope-rush'?'assets/arcade-covers/rope-rush.webp':'assets/entrance-art/'+(scenes.has(id)?id:'default')+'.webp?v='+(id==='homerun-sign'?'2':'1');
let prepared=null;
function preloadEntrance(id){
  if(id==='hib-brawl')return null;
  if(prepared?.id===id)return prepared.img;
  const img=new Image();
  img.decoding='async';
  img.src=imageUrl(id);
  prepared={id,img};
  return img;
}
scenes.set('pin-bowling',{tag:'STRIKE THE PINS',color:'#73efff',x:0,y:0,scale:1.08,path:'M400 405 L400 174',glow:[400,174]});
function playBowlingEntrance(stage,name){
  const layer=document.createElement('div');
  layer.className='arcade-entrance arcade-art-entrance';layer.dataset.gameId='pin-bowling';layer.setAttribute('aria-hidden','true');layer.style.cssText='position:absolute;inset:0;z-index:1;overflow:hidden;pointer-events:none;background:#071321;contain:layout paint';
  const art=preloadEntrance('pin-bowling');prepared=null;art.alt='';art.draggable=false;art.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0';
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 800 450');svg.setAttribute('preserveAspectRatio','xMidYMid slice');svg.style.cssText='position:absolute;inset:0;width:100%;height:100%';
  svg.innerHTML='<defs><linearGradient id="bowling-wood" x2="0" y2="1"><stop stop-color="#c78f48"/><stop offset=".45" stop-color="#eab971"/><stop offset="1" stop-color="#a96628"/></linearGradient><radialGradient id="bowling-ball" cx=".28" cy=".22"><stop stop-color="#bdffff"/><stop offset=".19" stop-color="#36baff"/><stop offset=".56" stop-color="#1466bd"/><stop offset="1" stop-color="#041a48"/></radialGradient><linearGradient id="bowling-pin"><stop stop-color="#c8d7e3"/><stop offset=".42" stop-color="#fff8e8"/><stop offset="1" stop-color="#7897ae"/></linearGradient><radialGradient id="bowling-burst"><stop stop-color="#fff8b7"/><stop offset=".3" stop-color="#5bdcff" stop-opacity=".9"/><stop offset="1" stop-color="#24aaff" stop-opacity="0"/></radialGradient></defs><rect width="800" height="450" fill="#081421"/><path d="M120 450 338 121H462L680 450Z" fill="#162b41" stroke="#259fbd" stroke-width="3"/><path d="M182 450 348 121H452L618 450Z" fill="url(#bowling-wood)"/><g id="bowling-lines" stroke="#ffdfa3" opacity=".4"></g><path d="M348 121V85H452V121" fill="#0b223b" stroke="#29d6ee" stroke-width="3"/><g id="bowling-pins"></g><circle id="bowling-burst" cx="400" cy="163" r="112" fill="url(#bowling-burst)" opacity="0"/><g id="bowling-moving-ball"><circle r="48" fill="url(#bowling-ball)"/><circle cx="-9" cy="-18" r="5" fill="#071c3e"/><circle cx="9" cy="-19" r="5" fill="#071c3e"/><circle cy="-7" r="5" fill="#071c3e"/></g>';
  const lines=svg.querySelector('#bowling-lines');for(let i=1;i<14;i++){let line=document.createElementNS(ns,'path');line.setAttribute('d','M'+(182+i*436/14)+' 450L'+(348+i*104/14)+' 121');lines.append(line)}
  const pins=[],pool=svg.querySelector('#bowling-pins');for(let r=3;r>=0;r--)for(let i=0;i<=r;i++){const g=document.createElementNS(ns,'g'),x=400+(i-r/2)*22,y=185-r*13;g.innerHTML='<path d="M-7 0Q-13-7-11-18Q-8-30-4-38Q-2-42-6-49Q-7-57 0-59Q7-57 6-49Q2-42 4-38Q8-30 11-18Q13-7 7 0Z" fill="url(#bowling-pin)" stroke="#b2c7d2" stroke-width=".6"/><path d="M-4-42H4M-5-37H5" stroke="#d7213b" stroke-width="3"/>';g.setAttribute('transform',`translate(${x} ${y}) scale(.78)`);pool.append(g);pins.push({g,x,y,r,i});}
  const ball=svg.querySelector('#bowling-moving-ball'),burst=svg.querySelector('circle[id="bowling-burst"]');
  const label=document.createElement('div');label.style.cssText='position:absolute;left:6%;bottom:8%;color:white;font:950 clamp(22px,5.5vw,64px)/1.07 system-ui;text-shadow:0 4px 22px #000';const tag=document.createElement('small');tag.style.cssText='display:block;font:800 clamp(10px,1.4vw,16px) system-ui;letter-spacing:.24em;color:#73efff;margin-bottom:8px';tag.textContent='STRIKE THE PINS';label.append(tag,document.createTextNode(name));
  layer.append(art,svg,label);stage.append(layer);let frame=0,timer=0,stopped=false;const start=performance.now();const sat=n=>Math.min(1,Math.max(0,n));
  function stop(){if(stopped)return;stopped=true;cancelAnimationFrame(frame);clearTimeout(timer);layer.remove();}
  function tick(now){if(stopped||!layer.isConnected)return;const t=(now-start)/1000,u=sat(t/.43),q=u*u*(3-2*u),k=1-.68*q;ball.setAttribute('transform',`translate(400 ${405-231*q}) scale(${k}) rotate(${u*360})`);ball.setAttribute('opacity',String(1-sat((t-.46)/.17)));for(const {g,x,y,r,i} of pins){let a=sat((t-.39-r*.035)/.28),side=i-r/2||((r%2)?-1:1),d=a*(2-a);g.setAttribute('transform',`translate(${x+side*(65+r*9)*d} ${y-30*d+27*a*a}) rotate(${side*75*d}) scale(${.78-.20*a})`);g.setAttribute('opacity',String(1-sat((t-.73)/.13)));}burst.setAttribute('opacity',String(Math.max(0,1-Math.abs(t-.53)/.12)));if(art.complete&&art.naturalWidth){art.style.opacity=String(sat((t-.53)/.16));svg.style.opacity=String(1-sat((t-.59)/.16));}label.style.opacity=String(sat((t-.36)/.19));layer.style.opacity=String(1-sat((t-.81)/.19));if(t<1.02)frame=requestAnimationFrame(tick);else stop();}
  frame=requestAnimationFrame(tick);timer=setTimeout(stop,1100);return stop;
}

function playHibBrawlEntrance(stage,name){
  const layer=document.createElement('div'),video=document.createElement('video');
  if(!video.canPlayType('video/mp4'))return ()=>{};
  layer.dataset.gameId='hib-brawl';
  layer.setAttribute('aria-hidden','true');
  layer.style.cssText='position:absolute;inset:0;z-index:1;display:grid;place-items:center;overflow:hidden;contain:layout paint;opacity:0;pointer-events:none;background:radial-gradient(ellipse at 51% 42%,#5836a8,#171034 77%)';
  video.setAttribute('playsinline','');video.setAttribute('webkit-playsinline','');
  video.muted=video.defaultMuted=true;video.playsInline=true;video.disablePictureInPicture=true;video.preload='auto';
  video.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none';
  const shade=document.createElement('div');
  shade.style.cssText='position:absolute;inset:0;background:linear-gradient(0deg,#170b33f5,transparent 41%),linear-gradient(90deg,#170b3399,transparent 36%);pointer-events:none';
  const title=document.createElement('div');
  title.style.cssText='position:absolute;left:max(6%,env(safe-area-inset-left));bottom:max(6%,env(safe-area-inset-bottom));color:#fff;text-shadow:0 3px #201449,0 6px 20px #160d30;font:900 clamp(27px,6vmin,70px)/1.08 system-ui';
  const tag=document.createElement('small');
  tag.style.cssText='display:table;padding:.3em .65em;margin-bottom:.5em;border-radius:.4em;background:#5733be;color:#fff3ba;letter-spacing:.1em;font:800 clamp(11px,2.15vmin,20px)/1.2 system-ui';
  tag.textContent='サッカーバトル';
  title.append(tag,document.createTextNode(name||'Hibブロスタ'));
  const goal=document.createElement('strong');
  goal.style.cssText='opacity:0;transform:rotate(-8deg) scale(.82);color:#fff08c;text-shadow:0 .07em #452074,0 .12em #291853,0 .15em .42em #2d165eaa;font:1000 italic clamp(37px,10vmin,110px)/1 system-ui;pointer-events:none';
  goal.textContent='ゴール！';
  if(stage.clientWidth<stage.clientHeight*.83){
    video.style.transform='translateY(-7%) scale(1.19)';
    title.style.left='0';title.style.right='0';title.style.bottom='max(15%,env(safe-area-inset-bottom))';title.style.textAlign='center';
    tag.style.marginInline='auto';
    goal.style.translate='0 -10%';
  }
  layer.append(video,shade,title,goal);
  let stopped=false,started=false,popped=false,fading=false,watchdog=0,frame=0;
  function stop(){
    if(stopped)return;
    stopped=true;clearTimeout(watchdog);
    if(frame&&typeof video.cancelVideoFrameCallback==='function')video.cancelVideoFrameCallback(frame);
    stage.removeEventListener('pointerdown',skipPending);
    video.pause();video.removeAttribute('src');video.load();layer.remove();
  }
  function skipPending(){if(!started)stop();}
  function cue(t){
    if(stopped||!started)return;
    if(!popped&&t>=.56){
      popped=true;goal.style.opacity='1';goal.style.transform='rotate(-8deg)';
      goal.animate?.([{opacity:0,transform:'rotate(-12deg) scale(.65)'},{opacity:1,transform:'rotate(-8deg) scale(1.12)',offset:.45},{opacity:1,transform:'rotate(-8deg) scale(1)'}],{duration:285,easing:'cubic-bezier(.12,.78,.27,1)'});
      tag.textContent='先制ゴール';
      tag.style.background='#f7d85b';tag.style.color='#2c1e51';
    }
    if(!fading&&t>=1.17){
      fading=true;layer.style.transition='opacity 180ms ease-out';layer.style.opacity='0';
    }
  }
  function nextFrame(_,meta){
    cue(meta.mediaTime);
    if(!stopped)frame=video.requestVideoFrameCallback(nextFrame);
  }
  video.addEventListener('playing',()=>{
    if(stopped||document.hidden||stage.closest('[hidden]'))return stop();
    started=true;clearTimeout(watchdog);watchdog=setTimeout(stop,1640);
    layer.className='arcade-entrance arcade-brawl-entrance';
    layer.style.pointerEvents='auto';layer.style.touchAction='manipulation';layer.style.opacity='1';
    if(typeof video.requestVideoFrameCallback==='function')frame=video.requestVideoFrameCallback(nextFrame);
    else video.addEventListener('timeupdate',()=>cue(video.currentTime));
  },{once:true});
  video.addEventListener('ended',stop,{once:true});
  video.addEventListener('error',stop,{once:true});
  layer.addEventListener('click',stop,{once:true});
  stage.addEventListener('pointerdown',skipPending);
  stage.append(layer);
  // Never shield gameplay if the clip is unsupported, blocked or slow to arrive.
  watchdog=setTimeout(stop,480);
  video.src='assets/entrance-art/hib-brawl-goal.mp4?v=1';
  try{video.play()?.catch(stop);}catch(error){stop();}
  return stop;
}

function playEntrance(id,stage,name,gentle=false){
  if(id==='hib-brawl')return gentle?()=>{}:playHibBrawlEntrance(stage,name);
  if(id==='pin-bowling'&&!gentle)return playBowlingEntrance(stage,name);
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
      animate(streak,[{opacity:0},{opacity:.78,offset:.43},{opacity:0}],{duration:1370,easing:'ease-out'});
      animate(stroke,[{strokeDashoffset:length},{strokeDashoffset:0}],{duration:990,easing:'cubic-bezier(.4,0,.25,1)'});
      animate(glint,[{opacity:0,offset:0},{opacity:0,offset:.52},{opacity:.9,offset:.8},{opacity:0,offset:1}],{duration:1430});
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
    if(id==='rope-rush'&&!gentle){
      // Two stages: swing under tension, then carry the tangent into free flight.
      const arm=document.createElement('div'),spark=document.createElement('i');
      arm.style.cssText='position:absolute;top:13%;left:66%;width:3px;height:43%;background:linear-gradient(#85ffff69,#dfffff);transform-origin:top;box-shadow:0 0 9px #35ffff';
      spark.style.cssText='position:absolute;left:0;bottom:0;width:3.2vmin;height:3.2vmin;border-radius:50%;background:#fff;box-shadow:0 0 0 .6vmin #fc478d,0 0 2vmin 1vmin #ff227b;translate:-50% 50%';
      arm.append(spark);picture.append(arm);
      animate(arm,[
        {opacity:0,transform:'rotate(65deg)'},{offset:.15,opacity:1,transform:'rotate(54deg)'},
        {offset:.54,transform:'rotate(-20deg)',opacity:1},{offset:.57,transform:'rotate(-23deg)',opacity:1},
        {offset:.70,transform:'rotate(-23deg)',opacity:0},{transform:'rotate(-23deg)',opacity:0}
      ],{duration:1890});
      animate(spark,[{offset:.54,transform:'translate(0,0)'},{offset:.75,transform:'translate(29vmin,-5vmin)'}],{duration:1890});
    }
    const entrance=animate(layer,[{opacity:0,offset:0},{opacity:1,offset:.11},{opacity:1,offset:.79},{opacity:0,offset:1}],{duration:2210});
    if(!gentle)animate(picture,[{transform:'translate('+scene.x+'%,'+scene.y+'%) scale('+scene.scale+')'},{transform:'translate(0,0) scale(1.01)'}],{duration:2210,easing:'cubic-bezier(.22,.65,.31,1)'});
    if(!gentle)animate(title,[{opacity:0,transform:'translateY(13px)'},{opacity:1,transform:'translateY(0)'}],{duration:510,delay:160,easing:'cubic-bezier(.18,.8,.24,1)'});
    if(!gentle)animate(bar,[{transform:'scaleX(.16)'},{transform:'scaleX(1)'}],{duration:870,delay:185,easing:'ease-out'});
    if(img.complete&&img.naturalWidth)reveal();
    else img.addEventListener('load',reveal,{once:true});
    entrance.addEventListener('finish',stop,{once:true});
    timer=setTimeout(stop,2440);
  }catch(error){stop();}
  return stop;
}

window.miniArcadeEntrance={preloadEntrance,playEntrance};
})();
