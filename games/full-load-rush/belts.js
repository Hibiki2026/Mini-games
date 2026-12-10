import { Vector2 } from '../deep-clean/vendor/three.module.js';
import { beltMesh } from './yard.js?v=2';

const limit = 75;
const maxRoutes = 48;
const snapRange = .74;
const withinYard = p => p.x >= -9.4 && p.x <= 9.4 && p.y >= -9 && p.y <= 9;
const coords = p => new Vector2(p[0],p[1]);

function segmentDistance(p,a,b){
  const x=b.x-a.x, y=b.y-a.y;
  const along=Math.max(0,Math.min(1,((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1)));
  return Math.hypot(p.x-a.x-x*along,p.y-a.y-y*along);
}

export function beltNetwork(scene, lanes, feeder, onChange, supplyMesh){
  let paths=[], draft=null, ghost=null, selected=null;
  const history=[];
  const ends = () => [feeder,...lanes.filter(l=>l.mark.visible).map(l=>l.inlet)];
  const nearest = (p,origin) => {
    let hit=null,distance=snapRange;
    for(const q of [...ends(),...paths.flatMap(path=>[path.points[0],path.points.at(-1)])]){
      const d=p.distanceTo(q);
      if(d<distance&&q!==origin){hit=q;distance=d;}
    }
    return hit;
  };

  function validSections(points, start, end){
    const obstacles=paths.flatMap(path=>path.points.slice(1).map((q,k)=>[path.points[k],q]));
    return points.slice(1).map((b,i)=>{
      const a=points[i];
      if(paths.length>=maxRoutes||!withinYard(a)||!withinYard(b))return false;
      const samples=Math.max(1,Math.ceil(a.distanceTo(b)/.3));
      for(let j=0;j<=samples;j++){
        const p=a.clone().lerp(b,j/samples);
        if(lanes.some(l=>l.mark.visible&&Math.abs(p.x-l.x)<1.97&&p.y<l.inlet.y+.35&&p.y>l.inlet.y-7.4&&p.distanceTo(l.inlet)>.68))
          return false;
        if(p.distanceTo(feeder)<.59&&start!==feeder&&end!==feeder)return false;
        const join=(start&&p.distanceTo(start)<.86)||(end&&p.distanceTo(end)<.86);
        if(!join&&obstacles.some(([a,b])=>
          p.x>Math.min(a.x,b.x)-.62&&p.x<Math.max(a.x,b.x)+.62&&
          p.y>Math.min(a.y,b.y)-.62&&p.y<Math.max(a.y,b.y)+.62&&segmentDistance(p,a,b)<.62))return false;
        for(let k=0;k<i-3;k++){
          if(p.distanceTo(points[k+1])<.54 && segmentDistance(p,points[k],points[k+1])<.48)return false;
        }
      }
      return true;
    });
  }

  function removeMesh(mesh){
    if(!mesh)return;
    scene.remove(mesh);
    mesh.traverse(object=>{
      if(object.isMesh){object.geometry.dispose();object.material.dispose();}
    });
  }
  function paint(path){
    removeMesh(path.mesh);
    path.mesh=beltMesh(path.points,path===selected?0x536963:0x31443f,true);
    scene.add(path.mesh);
  }

  function preview(p){
    if(!draft)return null;
    const points=draft.points.slice();
    const endpoint=nearest(p,draft.start);
    const tip=endpoint||p;
    const last=points.at(-1);
    if(last.distanceTo(tip)>.03)points.push(tip);
    else if(endpoint&&points.length>1)points[points.length-1]=endpoint;
    const flags=validSections(points,draft.start,endpoint);
    return {points,flags};
  }

  function drawGhost(result){
    if(ghost){
      for(const piece of ghost) removeMesh(piece);
    }
    ghost=[];
    if(!result)return;
    const {points,flags}=result;
    let first=0;
    for(let i=1;i<=flags.length;i++){
      if(flags[i]===flags[first])continue;
      const mesh=beltMesh(points.slice(first,i+1),flags[first]?0x53f4a1:0xff565c,false);
      mesh.position.y=.025;
      scene.add(mesh);
      ghost.push(mesh);
      first=i;
    }
  }

  function updateSelection(path){
    const old=selected;
    selected=path;
    if(old&&paths.includes(old)&&old!==selected)paint(old);
    if(selected)paint(selected);
  }

  function routesToTrucks(){
    const result=[];
    for(const lane of lanes.filter(l=>l.mark.visible)){
      const seen=new Set();
      const queue=[{point:feeder,points:[feeder]}];
      for(let i=0;i<queue.length;i++){
        const step=queue[i];
        if(step.point.distanceTo(lane.inlet)<.025){
          result.push({lane,points:step.points});
          break;
        }
        for(const path of paths){
          if(seen.has(path)||step.point.distanceTo(path.points[0])>.025)continue;
          seen.add(path);
          queue.push({point:path.points.at(-1),points:[...step.points,...path.points.slice(1)]});
        }
      }
    }
    return result;
  }

  return {
    get count(){return paths.length;},
    get canUndo(){return history.length>0;},
    get selected(){return selected;},
    routesToTrucks,
    start(p){
      const start=nearest(p);
      draft={start,points:[start||p],origin:p};
    },
    move(p){
      if(!draft)return;
      const last=draft.points.at(-1);
      const near=nearest(p,draft.start);
      if(!near&&last.distanceTo(p)>.47&&draft.points.length<limit)draft.points.push(p);
      drawGhost(preview(p));
    },
    cancel(){
      draft=null;
      drawGhost(null);
    },
    finish(p){
      if(!draft)return null;
      const short=p.distanceTo(draft.origin)<.32&&draft.points.length<2;
      const result=preview(p);
      this.cancel();
      if(short){
        let nearestPath=null;
        let distance=.65;
        for(const path of paths)for(let k=1;k<path.points.length;k++){
          const d=segmentDistance(p,path.points[k-1],path.points[k]);
          if(d<distance){distance=d;nearestPath=path;}
        }
        if(nearestPath){updateSelection(nearestPath);onChange(false);}
        return null;
      }
      const {points,flags}=result;
      if(!flags.length||flags.includes(false)||points[0].distanceTo(points.at(-1))<.85)return false;
      const path={points};
      paths.push(path);
      history.push({path,kind:'place'});
      updateSelection(path);
      onChange(true);
      return true;
    },
    reverse(){
      if(!selected)return;
      selected.points.reverse();
      history.push({path:selected,kind:'reverse'});
      paint(selected);
      onChange(true);
    },
    undo(){
      const last=history.pop();
      if(!last)return;
      if(last.kind==='reverse'){
        last.path.points.reverse();
        updateSelection(last.path);
      }else{
        paths=paths.filter(path=>path!==last.path);
        removeMesh(last.path.mesh);
        updateSelection(paths.at(-1)||null);
      }
      onChange(true);
    },
    restore(saved){
      if(!Array.isArray(saved))return;
      for(const data of saved.slice(0,maxRoutes)){
        if(!Array.isArray(data)||data.length<2||data.length>limit+1||!data.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&withinYard(coords(p))))continue;
        const path={points:data.map(coords)};
        paths.push(path);
        history.push({path,kind:'place'});
        paint(path);
      }
      updateSelection(paths.at(-1)||null);
    },
    serialize(){return paths.map(path=>path.points.map(p=>[p.x,p.y]));},
    setActive(active){supplyMesh.visible=active||paths.length>0;}
  };
}
