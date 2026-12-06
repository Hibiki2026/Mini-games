/* Ground navigation for the slower cleaning crew. No render or DOM dependency. */
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const segmentBox=(a,b,box,r=0)=>{
  let lo=0,hi=1;
  for(const [axis,half] of [['x',box.wx+r],['z',box.dz+r]]){
    const d=b[axis]-a[axis],min=box[axis]-half,max=box[axis]+half;
    if(Math.abs(d)<1e-9){if(a[axis]<=min||a[axis]>=max)return false;continue;}
    let enter=(min-a[axis])/d,leave=(max-a[axis])/d;if(enter>leave)[enter,leave]=[leave,enter];lo=Math.max(lo,enter);hi=Math.min(hi,leave);if(lo>=hi)return false;
  }
  return hi>1e-5&&lo<1-1e-5;
};
class Heap{
  constructor(){this.values=[];}
  push(n){const a=this.values;let i=a.length;a.push(n);while(i){const p=(i-1)>>1;if(a[p].f<=n.f)break;a[i]=a[p];i=p;}a[i]=n;}
  pop(){const a=this.values,first=a[0],last=a.pop();if(a.length){let i=0;while(true){let c=i*2+1;if(c>=a.length)break;if(c+1<a.length&&a[c+1].f<a[c].f)c++;if(a[c].f>=last.f)break;a[i]=a[c];i=c;}a[i]=last;}return first;}
  get length(){return this.values.length;}
}

export function createNavigator(plan,collidersOrGetter,options={}){
  const radius=options.radius??.3,step=options.step??.45,eyeHeight=options.eyeHeight??1.55;
  let source=collidersOrGetter;
  const bounds={minX:-plan.w/2+radius+.06,maxX:plan.w/2-radius-.06,minZ:-plan.d/2+radius+.06,maxZ:plan.d/2-radius-.06};
  const cols=Math.ceil((bounds.maxX-bounds.minX)/step)+1,rows=Math.ceil((bounds.maxZ-bounds.minZ)/step)+1,count=cols*rows;
  const at=(ix,iz)=>({x:bounds.minX+ix*step,z:bounds.minZ+iz*step});
  const current=()=>typeof source==='function'?source():source;
  const collisionList=ignoreTaskId=>(current()||[]).filter(c=>ignoreTaskId===undefined||c.id!==ignoreTaskId);
  const walkable=(x,z,list)=>x>=bounds.minX&&x<=bounds.maxX&&z>=bounds.minZ&&z<=bounds.maxZ&&!list.some(c=>Math.abs(x-c.x)<c.wx+radius&&Math.abs(z-c.z)<c.dz+radius);
  const clearLine=(a,b,list)=>walkable(a.x,a.z,list)&&walkable(b.x,b.z,list)&&!list.some(c=>segmentBox(a,b,c,radius));
  const isWalkable=(x,z,ignoreTaskId)=>walkable(x,z,collisionList(ignoreTaskId));
  function nearestWalkable(point,maxDistance=3){
    const list=collisionList();if(walkable(point.x,point.z,list))return{x:point.x,z:point.z};
    for(let r=step/2;r<=maxDistance;r+=step/2)for(let i=0;i<32;i++){
      const x=point.x+Math.cos(i*Math.PI/16)*r,z=point.z+Math.sin(i*Math.PI/16)*r;if(walkable(x,z,list))return{x,z};
    }
    return null;
  }
  function findPath(start,goal,opts={}){
    if(!start||!goal||![start.x,start.z,goal.x,goal.z].every(Number.isFinite))return null;
    const list=collisionList(opts.ignoreTaskId),stop=Math.max(0,opts.stopDistance||0);
    if(!walkable(start.x,start.z,list))return null;
    if(stop>0&&distance(start,goal)<=stop)return[];
    if(clearLine(start,goal,list)){
      if(stop>0){const d=distance(start,goal),ratio=Math.max(0,(d-stop*.82)/d);return[{x:start.x+(goal.x-start.x)*ratio,z:start.z+(goal.z-start.z)*ratio}];}
      return[{x:goal.x,z:goal.z}];
    }
    const startCandidates=[];
    const xi=Math.round((start.x-bounds.minX)/step),zi=Math.round((start.z-bounds.minZ)/step);
    for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){
      const x=xi+dx,z=zi+dz;if(x<0||x>=cols||z<0||z>=rows)continue;const p=at(x,z);if(clearLine(start,p,list))startCandidates.push({id:z*cols+x,p,d:distance(start,p)});
    }
    if(!startCandidates.length)return null;startCandidates.sort((a,b)=>a.d-b.d);
    const startNode=startCandidates[0],g=new Float64Array(count);g.fill(Infinity);g[startNode.id]=startNode.d;
    const parents=new Int32Array(count);parents.fill(-1);const closed=new Uint8Array(count),cache=new Int8Array(count),heap=new Heap();
    const heuristic=p=>Math.max(0,distance(p,goal)-stop);
    heap.push({id:startNode.id,f:startNode.d+heuristic(startNode.p)});
    const gridFree=id=>{if(!cache[id]){const p=at(id%cols,Math.floor(id/cols));cache[id]=walkable(p.x,p.z,list)?1:-1;}return cache[id]===1;};
    let end=-1,iterations=0;
    while(heap.length&&iterations++<count*2){
      const{id}=heap.pop();if(closed[id])continue;closed[id]=1;
      const ix=id%cols,iz=Math.floor(id/cols),p=at(ix,iz);
      if((stop>0&&distance(p,goal)<=stop)||(distance(p,goal)<=step*1.6&&clearLine(p,goal,list))){end=id;break;}
      for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
        if(!dx&&!dz)continue;const nx=ix+dx,nz=iz+dz;if(nx<0||nx>=cols||nz<0||nz>=rows)continue;const next=nz*cols+nx;if(closed[next]||!gridFree(next))continue;
        if(dx&&dz&&(!gridFree(iz*cols+nx)||!gridFree(nz*cols+ix)))continue;
        const np=at(nx,nz);if(list.some(c=>segmentBox(p,np,c,radius)))continue;
        const cost=g[id]+step*(dx&&dz?Math.SQRT2:1);if(cost>=g[next])continue;g[next]=cost;parents[next]=id;heap.push({id:next,f:cost+heuristic(np)});
      }
    }
    if(end<0)return null;
    const points=[];for(let id=end;id!==-1;id=parents[id])points.push(at(id%cols,Math.floor(id/cols)));points.reverse();
    if(stop===0&&clearLine(points[points.length-1],goal,list))points.push({x:goal.x,z:goal.z});
    const smooth=[];let anchor=start,i=0;
    while(i<points.length){let far=i;for(let j=i+1;j<points.length;j++){if(clearLine(anchor,points[j],list))far=j;else break;}smooth.push(points[far]);anchor=points[far];i=far+1;}
    return smooth.filter((p,i)=>distance(i?smooth[i-1]:start,p)>.015);
  }
  function targetVisible(point,target,list){
    const targetY=Number.isFinite(target.y)?target.y:.65;
    for(const box of list){
      if(box.id!==undefined&&box.id===target.id)continue;
      if(typeof target.id==='string'&&Math.abs(box.x-target.x)<.001&&Math.abs(box.z-target.z)<.001)continue;
      if(!segmentBox(point,target,box,0))continue;
      const fixture=plan.fixtures.find(f=>Math.abs(f.x-box.x)<.001&&Math.abs(f.z-box.z)<.001);
      const height=box.h??fixture?.h??(box.id!==undefined?1.12:1.48);
      // A downward reach can see a flat top above its supporting cabinet.
      if(fixture&&targetY>=fixture.h+.005)continue;
      const dx=target.x-point.x,dz=target.z-point.z;let enter=0,leave=1;
      for(const [axis,diff,half]of[['x',dx,box.wx],['z',dz,box.dz]]){
        if(Math.abs(diff)<1e-9)continue;let a=(box[axis]-half-point[axis])/diff,b=(box[axis]+half-point[axis])/diff;if(a>b)[a,b]=[b,a];enter=Math.max(enter,a);leave=Math.min(leave,b);
      }
      const high=Math.max(eyeHeight+(targetY-eyeHeight)*enter,eyeHeight+(targetY-eyeHeight)*leave);
      const low=Math.min(eyeHeight+(targetY-eyeHeight)*enter,eyeHeight+(targetY-eyeHeight)*leave);
      if(low<height-.02&&high>0)return false;
    }
    return true;
  }
  function findApproach(target,opts={}){
    if(!target||!Number.isFinite(target.x)||!Number.isFinite(target.z))return null;
    const from=opts.from||{x:0,z:plan.d/2-3.35},reach=Math.max(.4,opts.reach??2.2),list=collisionList(opts.ignoreTaskId);
    const y=Number.isFinite(target.y)?target.y:.65;
    const horizontal=Math.sqrt(Math.max(.16,reach*reach-(eyeHeight-y)**2));
    const candidates=[];const add=p=>{if(!walkable(p.x,p.z,list)||!targetVisible(p,target,list))return;if(opts.canSee&&!opts.canSee(p,target))return;const range=distance(p,target);if(range>horizontal+.001)return;candidates.push({...p,score:distance(from,p)+range*.05});};
    if(distance(from,target)<=horizontal)add(from);
    const angle=Math.atan2(from.z-target.z,from.x-target.x);
    for(const fraction of [.52,.72,.9])for(let i=0;i<32;i++){
      const a=angle+(i%2?-1:1)*Math.ceil(i/2)*Math.PI/16,r=Math.max(.5,horizontal*fraction);add({x:target.x+Math.cos(a)*r,z:target.z+Math.sin(a)*r});
    }
    candidates.sort((a,b)=>a.score-b.score);
    let best=null;
    for(const point of candidates.slice(0,18)){
      if(best&&point.score>best.cost+1.2)break;
      const path=findPath(from,point,{ignoreTaskId:opts.ignoreTaskId});if(path===null)continue;
      let cost=0,prev=from;for(const p of path){cost+=distance(prev,p);prev=p;}
      if(!best||cost<best.cost)best={point:{x:point.x,z:point.z},path,cost};
    }
    return best;
  }
  return{findPath,findApproach,isWalkable,nearestWalkable,updateColliders:c=>{source=c;},segmentClear:(a,b,ignoreTaskId)=>clearLine(a,b,collisionList(ignoreTaskId)),radius,step};
}
export function findPath(plan,colliders,start,goal,options={}){return createNavigator(plan,colliders,options).findPath(start,goal,options);}
