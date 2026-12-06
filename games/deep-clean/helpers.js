import { createNavigator } from './navigation.js?v=1.1.0';

const W=globalThis.CleanWorld;
const types={
  cleaner:{name:'清掃',tool:'cloth',color:0x80aa91,kinds:['dust','wipe','mop','wash']},
  sorter:{name:'分別',tool:'hand',color:0x8cafd0,kinds:['trash','tidy']},
  porter:{name:'運搬',tool:'move',color:0xc6a06d,kinds:['shift']}
};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

/** Visible coworkers travel to work, then carry real cargo to the correct destination. */
export class HelperCrew {
  constructor({game,scene,onChange,onCargo}) {
    Object.assign(this,{game,scene,onChange,onCargo});
    this.workers=[];this.key=null;this.signature='';this.moveSpeed=1.2;this.pending=0;
    this.refresh(true);
  }
  refresh(reset=false) {
    const ids=this.game.helperIds(),signature=ids.join('|'),zoneChanged=this.key!==this.game.plan.key;
    if(!reset&&!zoneChanged&&signature===this.signature){this.syncCargo();return;}
    const old=new Map(this.workers.map(w=>[w.id,w]));
    this.navigator=createNavigator(this.game.plan,()=>this.scene.colliders,{radius:.28,step:.45,eyeHeight:1.5});
    this.key=this.game.plan.key;this.signature=signature;
    this.workers=ids.map((id,index)=>{
      if(!reset&&!zoneChanged&&old.has(id))return old.get(id);
      const type=id.split(':')[0],info=types[type];
      const spawn={x:(index%3-1)*.65,z:this.game.plan.d/2-3.45-Math.floor(index/3)*.65};
      const p=this.navigator.nearestWalkable(spawn,4)||{x:0,z:this.game.plan.d/2-3.35};
      return {id,type,name:info.name+'のヘルパー '+(+id.split(':')[1]+1),x:p.x,z:p.z,yaw:0,tool:info.tool,color:W.HELPERS.find(h=>h.id===type).color,taskId:null,phase:'idle',path:[],working:false,carrying:null,status:'作業を探している',wait:0,blocked:0};
    });
    this.syncCargo();this.render();
  }
  syncCargo() {
    for(const worker of this.workers){
      const id=this.game.helperCargo[worker.id];
      if(Number.isInteger(id)){
        if(worker.carrying!==id||!['delivering','unloading'].includes(worker.phase)){
          worker.carrying=id;worker.taskId=id;worker.phase='deliver-plan';worker.path=[];worker.wait=0;
        }
      }else if(worker.carrying!==null){
        worker.carrying=null;worker.taskId=null;worker.phase='idle';worker.path=[];
      }
    }
    this.render();
  }
  render() {
    this.scene.setHelpers(this.workers.map(w=>({
      ...w,carrying:this.game.helperCargo[w.id]??null,
      status:this.game.state.helpersEnabled===false?'休憩中':w.status,
      working:this.game.state.helpersEnabled!==false&&w.working
    })));
  }
  destination(task) {
    return task.kind==='shift'?this.game.plan.haulDestination:this.game.plan.bins.find(b=>b.id===task.bin);
  }
  planRoute(worker,target,reach=1.9) {
    const route=this.navigator.findApproach(target,{from:worker,reach});
    if(!route)return false;
    worker.path=route.path.slice();worker.approach=route.point;worker.blocked=0;return true;
  }
  choose(worker,excludedTaskId,reserved) {
    const candidates=this.game.plan.tasks.filter(t=>types[worker.type].kinds.includes(t.kind)&&t.id!==excludedTaskId&&!reserved.has(t.id)&&this.game.available(t));
    candidates.sort((a,b)=>distance(worker,a)-distance(worker,b));
    for(const task of candidates){
      if(!this.planRoute(worker,task,worker.type==='cleaner'?2:1.9))continue;
      worker.taskId=task.id;worker.tool=W.K[task.kind].tool;worker.phase='walking';worker.status=task.name+'へ移動';
      reserved.add(task.id);return true;
    }
    worker.taskId=null;worker.phase='idle';worker.status=candidates.length?'通れる道を探している':'担当の作業は完了';worker.wait=1.5;return false;
  }
  walk(worker,dt) {
    let budget=this.moveSpeed*dt;
    while(budget>0&&worker.path.length){
      const p=worker.path[0],d=distance(worker,p);
      if(d<.025){worker.x=p.x;worker.z=p.z;worker.path.shift();continue;}
      const step=Math.min(budget,d),nx=worker.x+(p.x-worker.x)*step/d,nz=worker.z+(p.z-worker.z)*step/d;
      if(!this.navigator.isWalkable(nx,nz)){worker.blocked+=dt;return false;}
      worker.yaw=Math.atan2(-(p.x-worker.x),-(p.z-worker.z));worker.x=nx;worker.z=nz;budget-=step;
      if(step>=d-.001)worker.path.shift();
    }
    return worker.path.length===0;
  }
  update(dt,excludedTaskId=null) {
    if(!Number.isFinite(dt)||dt<=0)return;
    dt=Math.min(.05,dt);
    if(this.game.state.helpersEnabled===false){for(const w of this.workers)w.working=false;this.render();return;}
    const reserved=new Set(this.workers.filter(w=>w.taskId!==null).map(w=>w.taskId));
    for(const worker of this.workers){
      worker.working=false;worker.wait=Math.max(0,worker.wait-dt);
      const cargo=this.game.helperCargo[worker.id];
      if(Number.isInteger(cargo)&&worker.carrying!==cargo){worker.carrying=cargo;worker.taskId=cargo;worker.phase='deliver-plan';worker.path=[];}
      const task=worker.taskId!==null?this.game.plan.tasks[worker.taskId]:null;
      if(!Number.isInteger(cargo)&&task&&(!this.game.available(task)||task.id===excludedTaskId)){
        reserved.delete(task.id);worker.taskId=null;worker.phase='idle';worker.path=[];worker.wait=.2;
      }
      if(worker.phase==='idle'){
        if(worker.wait<=0)this.choose(worker,excludedTaskId,reserved);
        continue;
      }
      if(worker.phase==='deliver-plan'){
        const carried=this.game.plan.tasks[this.game.helperCargo[worker.id]],destination=carried&&this.destination(carried);
        if(!destination){worker.phase='idle';continue;}
        if(worker.wait>0)continue;
        if(this.planRoute(worker,{...destination,y:destination.y??.8},1.9)){
          worker.destination=destination;worker.phase='delivering';worker.status=destination.name+'へ運搬';
        }else{worker.status='搬出する道を確認中';worker.wait=1;}
        continue;
      }
      if(worker.phase==='walking'||worker.phase==='delivering'){
        const arrived=this.walk(worker,dt);
        if(worker.blocked>.5){worker.phase=worker.carrying!==null?'deliver-plan':'idle';worker.path=[];worker.wait=.3;continue;}
        if(arrived){
          worker.phase=worker.carrying!==null?'unloading':'working';worker.wait=worker.carrying!==null?1.3:0;
          const t=this.game.plan.tasks[worker.taskId];
          if(t){worker.yaw=Math.atan2(-(t.x-worker.x),-(t.z-worker.z));worker.status=worker.carrying!==null?'荷下ろししている':(worker.type==='cleaner'?'丁寧に清掃中':'ゆっくり積み込み中');}
        }
        continue;
      }
      if(worker.phase==='unloading'){
        if(worker.wait>0)continue;
        // A worker cannot deliver from its old work position, even after a route reset.
        if(!worker.destination||distance(worker,worker.destination)>2.1){worker.phase='deliver-plan';continue;}
        const carried=this.game.helperCargo[worker.id],r=this.game.helperDeliver(worker.id,worker.destination.id);
        if(r.ok){
          this.scene.removeTask(carried);worker.carrying=null;worker.taskId=null;worker.phase='idle';worker.wait=.8;
          worker.status='運び終わった';this.onCargo?.();this.onChange?.(r,worker);
        }else{worker.phase='deliver-plan';worker.wait=1;}
        continue;
      }
      if(worker.phase==='working'){
        const t=this.game.plan.tasks[worker.taskId];if(!t){worker.phase='idle';continue;}
        if(distance(worker,t)>2.1){worker.phase='idle';continue;}
        worker.working=true;
        if(worker.type==='cleaner'){
          const r=this.game.helperWork(worker.id,t.id,dt);
          if(r.ok){
            this.scene.setTaskProgress(t.id,r.progress||0);
            this.pending+=dt;if(this.pending>.5){this.pending=0;this.onChange?.(r,worker);}
            if(r.completed){this.scene.removeTask(t.id);worker.taskId=null;worker.phase='idle';worker.wait=.8;worker.status='きれいになった';this.onChange?.(r,worker);}
          }else{worker.phase='idle';worker.wait=.4;}
        }else{
          const r=this.game.helperPick(worker.id,t.id,dt);
          if(r.ok){
            if(r.loaded){worker.carrying=t.id;worker.phase='deliver-plan';worker.working=false;this.onCargo?.();this.onChange?.(r,worker);}
          }else{worker.phase='idle';worker.wait=.5;}
        }
      }
    }
    this.render();
  }
}
