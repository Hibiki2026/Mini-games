import { drawA } from './scenes-a.js?v=1';
import { drawB } from './scenes-b.js?v=1';
import { playShowcase } from './showcase-intro.js?v=1';

const groupA=new Set(['shogi','othello','chess','suika','sway-fruit','garden-gnome']);
const groupB=new Set(['2048','block-blast','tetris','pacman','floppy-bird','floppy2048']);
const duration=920;

// Stays above the game canvas, but never covers Back, Restart or Full screen.
// No iframe changes, navigation timers or storage writes are performed here.
export function playEntrance(id,stage,name){
  if(!groupA.has(id)&&!groupB.has(id))return playShowcase(id,stage,name);
  const layer=document.createElement('canvas');
  layer.className='arcade-entrance';
  layer.dataset.gameId=id;
  layer.setAttribute('aria-hidden','true');
  layer.style.cssText='position:absolute;inset:0;display:block;width:100%;height:100%;z-index:1;touch-action:none';
  const ctx=layer.getContext('2d');
  if(!ctx)return ()=>{};
  const paint=groupA.has(id)?drawA:drawB;
  let animation=0,timer=0,last=null,elapsed=0,active=true;
  function stop(){
    if(!active)return;
    active=false;
    cancelAnimationFrame(animation);
    clearTimeout(timer);
    layer.remove();
  }
  function tick(now){
    if(!active||!layer.isConnected||document.hidden||stage.closest('[hidden]')){
      stop();
      return;
    }
    // A slow game loading underneath must not skip straight to the reveal.
    if(last!==null)elapsed+=Math.min(64,now-last);
    last=now;
    try{
      const w=layer.clientWidth,h=layer.clientHeight;
      const dpr=Math.min(window.devicePixelRatio||1,1.75);
      if(w<1||h<1){stop();return;}
      const pw=Math.round(w*dpr),ph=Math.round(h*dpr);
      if(layer.width!==pw||layer.height!==ph){
        layer.width=pw;
        layer.height=ph;
      }
      ctx.setTransform(pw/w,0,0,ph/h,0,0);
      ctx.clearRect(0,0,w,h);
      ctx.save();
      try{paint(id,ctx,Math.min(1,elapsed/duration),w,h);}
      finally{ctx.restore();}
    }catch(error){stop();return;}
    if(elapsed>=duration)stop();
    else animation=requestAnimationFrame(tick);
  }
  stage.append(layer);
  timer=setTimeout(stop,1350);
  animation=requestAnimationFrame(tick);
  return stop;
}
