(function(root){
  'use strict';
  // Used by both the gesture fitter and the real ball. Weather is deterministic.
  function advance(p,v,spin,dt,weather={}){
    const turn=spin*Math.min(1,Math.max(0,-v.z)/8)*dt,x=v.x,z=v.z;
    v.x=x*Math.cos(turn)-z*Math.sin(turn)+(weather.wind||0)*dt;
    v.z=x*Math.sin(turn)+z*Math.cos(turn);v.y-=9.81*dt;
    const drag=Math.exp(-(weather.rain ? .145:.12)*dt);
    v.x*=drag;v.y*=drag;v.z*=drag;
    p.x+=v.x*dt;p.y+=v.y*dt;p.z+=v.z*dt;
    if(p.y<.11){p.y=.11;v.y=v.y<-.8?-v.y*(weather.rain ? .23:.33):0;
      const friction=Math.exp(-(weather.rain ? .42:.65)*dt);v.x*=friction;v.z*=friction;}
  }
  function createNet(width,height,cols=31,rows=11){
    let accumulator=0;
    const nodes=Array.from({length:cols*rows},(_,i)=>({x:-width/2+i%cols*width/(cols-1),y:Math.floor(i/cols)*height/(rows-1),z:0,v:0}));
    const anchored=i=>i%cols===0||i%cols===cols-1||i<cols||i>=cols*(rows-1);
    const forces=new Float64Array(nodes.length);
    return {nodes,
      impact(x,y,speed){nodes.forEach((n,i)=>{if(anchored(i))return;const d=Math.hypot(n.x-x,n.y-y);if(d<1.4)n.v-=Math.min(4,Math.abs(speed)*.32)*Math.exp(-d*d*4);});},
      step(dt){accumulator+=Math.max(0,Math.min(.05,dt));while(accumulator>=1/120){accumulator-=1/120;
        nodes.forEach((n,i)=>{forces[i]=anchored(i)?0:-95*n.z-8*n.v+45*(nodes[i-1].z+nodes[i+1].z+nodes[i-cols].z+nodes[i+cols].z-4*n.z);});
        nodes.forEach((n,i)=>{if(anchored(i)){n.z=n.v=0;return;}n.v+=forces[i]/120;n.z=Math.max(-.7,Math.min(.2,n.z+n.v/120));});
      }}
    };
  }
  if(typeof module==='object'&&module.exports)module.exports={advance,createNet};else root.KickPhysics=Object.freeze({advance,createNet});
})(globalThis);
