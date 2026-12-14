// Support follows actual solver contacts, never bounding-box proximity or angle correction.
(function(root){
  'use strict';
  function supportedBodies(engine,ground){
    const edges=new Map(),supported=new Set([ground]);
    const live=new Set(engine.world.bodies);
    for(const pair of engine.pairs.list){
      if(!pair.collision||Math.abs(pair.collision.normal.y)<.35)continue;
      const a=pair.bodyA.parent||pair.bodyA,b=pair.bodyB.parent||pair.bodyB;
      if(!live.has(a)||!live.has(b))continue;
      // Matter retains sleeping contacts as inactive pairs. Recheck their actual
      // geometry: a removed or moved support must not leave a floating sleeper.
      if(!pair.isActive){
        if(!(a.isSleeping||b.isSleeping))continue;
        const Matter=root.Matter;
        if(!Matter||!Matter.Collision.collides(a,b))continue;
      }
      const lower=a.position.y>b.position.y?a:b,upper=lower===a?b:a;
      if(!edges.has(lower))edges.set(lower,[]);
      edges.get(lower).push(upper);
    }
    const queue=[ground];
    for(let i=0;i<queue.length;i++)for(const body of edges.get(queue[i])||[]){
      if(!supported.has(body)){supported.add(body);queue.push(body);}
    }
    return supported;
  }
  const api={supportedBodies};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.TowerSupport=Object.freeze(api);
})(globalThis);
