export const LEVELS={easy:{speed:4.4,react:.72,shot:13,pass:.45,tackle:.68},normal:{speed:5.2,react:.46,shot:16,pass:.55,tackle:.45},hard:{speed:5.9,react:.29,shot:19,pass:.72,tackle:.30},expert:{speed:6.5,react:.17,shot:22,pass:.82,tackle:.18}};
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const unit=(x,z)=>{const l=Math.hypot(x,z);return l>.00001?{x:x/l,z:z/l}:{x:0,z:0}};
export class SoccerMatch{
 constructor({count=3,level='normal',duration=90,random=Math.random}={}){
  this.count=[3,5,7,11].includes(+count)?+count:3;this.level=LEVELS[level]||LEVELS.normal;this.duration=clamp(+duration||90,60,180);this.random=random;
  const dims={3:[42,28],5:[54,36],7:[66,42],11:[84,52]}[this.count];this.L=dims[0];this.W=dims[1];this.goalW=this.count===3?5.2:6.5;this.goalH=2.35;this.players=[];this.score=[0,0];this.remaining=this.duration;this.phase='playing';this.event=null;this.clock=0;this.kickoffs=0;this.input={x:0,z:0};this.ball={x:0,z:0,y:.14,vx:0,vz:0,vy:0,owner:-1,lock:0,last:-1,shot:false};this.control=1;
  for(let team=0;team<2;team++)for(let i=0;i<this.count;i++){const gk=i===0,dir=team===0?1:-1,idx=i-1,n=this.count-1;const row=n<=2?0:Math.floor(idx/(n<=4?2:Math.ceil(n/3)));const col=n<=2?idx:idx%(n<=4?2:Math.ceil(n/3)),cols=n<=2?n:n<=4?2:Math.ceil(n/3);const hx=gk?-dir*(this.L/2-1.45):dir*(-this.L*.30+row*this.L*.20);const hz=gk?0:(col-(cols-1)/2)*this.W*.31;this.players.push({id:this.players.length,team,gk,hx,hz,x:hx,z:hz,vx:0,vz:0,fx:dir,fz:0,cool:0,think:.25+random()*.2,tackle:0,anim:0});}
  this.kickoff(0);
 }
 kickoff(team){for(const p of this.players){p.x=p.hx;p.z=p.hz;p.vx=p.vz=0;p.cool=0;p.tackle=0;p.fx=p.team? -1:1;p.fz=0;p.think=.4}
  const starters=this.players.filter(p=>p.team===team&&!p.gk);const p=starters.reduce((a,b)=>Math.abs(a.hz)<Math.abs(b.hz)?a:b);p.x=team===0?-.9:.9;p.z=0;Object.assign(this.ball,{x:0,z:0,y:.14,vx:0,vz:0,vy:0,owner:p.id,lock:.32,last:p.id,shot:false});this.control=team===0?p.id:this.nearest(0,this.ball).id;this.phase='playing';this.event=null;this.kickoffs++;
 }
 nearest(team,target,exclude=-1){let best=null,d=Infinity;for(const p of this.players)if(p.team===team&&!p.gk&&p.id!==exclude){const k=dist(p,target);if(k<d){best=p;d=k}}return best}
 get player(){return this.players[this.control]}
 get owner(){return this.players[this.ball.owner]||null}
 setMove(x,z){const d=Math.max(1,Math.hypot(x,z));this.input.x=x/d;this.input.z=z/d}
 move(p,x,z,speed,dt){const d=unit(x,z),s=Math.min(1,Math.hypot(x,z));const a=Math.min(1,dt*13);p.vx+=(d.x*speed*s-p.vx)*a;p.vz+=(d.z*speed*s-p.vz)*a;p.x=clamp(p.x+p.vx*dt,-this.L/2+.45,this.L/2-.45);p.z=clamp(p.z+p.vz*dt,-this.W/2+.45,this.W/2-.45);
  if(Math.hypot(p.vx,p.vz)>.18){const f=unit(p.vx,p.vz);p.fx=f.x;p.fz=f.z;p.anim+=dt*Math.hypot(p.vx,p.vz)*2.8}
 }
 take(p){const b=this.ball;b.owner=p.id;b.last=p.id;b.vx=b.vz=b.vy=0;b.y=.14;b.lock=.20;b.shot=false;if(p.team===0&&!p.gk)this.control=p.id}
 kick(p,x,z,speed,lift,shot=false){const b=this.ball,d=unit(x,z);if(b.owner!==p.id||Math.hypot(d.x,d.z)<.1||p.cool>0)return false;
  b.owner=-1;b.x=p.x+d.x*.80;b.z=p.z+d.z*.80;b.y=.17;b.vx=d.x*speed;b.vz=d.z*speed;b.vy=lift;b.last=p.id;b.lock=.18;b.shot=shot;p.cool=.37;p.fx=d.x;p.fz=d.z;p.tackle=.22;return true}
 passTarget(p,x=0,z=0){let best=null,max=-Infinity;const aim=unit(x,z),dir=p.team===0?1:-1;for(const q of this.players){if(q.team!==p.team||q.id===p.id||q.gk)continue;const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);if(d<1.1)continue;const u=unit(dx,dz);const nearEnemy=Math.min(...this.players.filter(e=>e.team!==p.team).map(e=>dist(e,q)));const value=(Math.hypot(aim.x,aim.z)>.1?(u.x*aim.x+u.z*aim.z)*6:dx*dir*.16)+Math.min(nearEnemy,5)*.45-Math.abs(d-8)*.16;if(value>max){max=value;best=q}}return best}
 pass(p,x=0,z=0){const q=this.passTarget(p,x,z);if(!q)return false;const d=dist(p,q);return this.kick(p,q.x+q.vx*.18-p.x,q.z+q.vz*.18-p.z,clamp(d*1.7+4,10,19),.32,false)}
 shoot(x=0,z=0,power=1){if(this.phase!=='playing')return false;const p=this.player;if(this.ball.owner!==p.id)return this.userTackle(x,z);const dir=p.team===0?1:-1;let a=unit(x,z);if(Math.hypot(a.x,a.z)<.1){a=unit(dir*this.L/2-p.x,-p.z)}else if(a.x*dir>.25){const arrival=p.z+a.z*(dir*this.L/2-p.x)/a.x;if(Math.abs(arrival)<this.goalW*.95){const target=clamp(arrival,-this.goalW*.43,this.goalW*.43);a=unit(dir*this.L/2-p.x,target-p.z)}}
  return this.kick(p,a.x,a.z,16+clamp(power,.3,1)*9,2.4+power*1.15,true)}
 userPass(){if(this.phase!=='playing')return false;const p=this.player;if(this.ball.owner===p.id)return this.pass(p,this.input.x,this.input.z);if(this.owner?.team===0&&!this.owner.gk){this.control=this.owner.id;return this.pass(this.player,this.input.x,this.input.z)}this.control=this.nearest(0,this.owner||this.ball,this.control)?.id??this.control;return true}
 userTackle(x=0,z=0){const p=this.player,o=this.owner;if(p.cool>0)return false;p.cool=.55;p.tackle=.28;if(o&&o.team!==0&&dist(p,o)<2.3){this.take(p);return true}const d=unit(x,z);if(Math.hypot(d.x,d.z)>.1){p.vx=d.x*9;p.vz=d.z*9}return false}
 chooseController(){const o=this.owner;if(o&&o.team===0&&!o.gk){this.control=o.id;return}const target=o||this.ball,q=this.nearest(0,target),p=this.player;if(q&&(!p||p.gk||dist(q,target)+2.2<dist(p,target)))this.control=q.id}
 ai(p,dt){const b=this.ball,o=this.owner,dir=p.team===0?1:-1,cpu=p.team===1?this.level:LEVELS.normal,goalX=dir*this.L/2,ownX=-goalX;
  if(p.gk){const close=Math.abs(b.x-ownX)<this.L*.16;const tx=ownX+dir*(close?clamp(Math.abs(b.x-ownX)*.24,.75,3.1):1.1),tz=clamp(b.z*.7,-this.goalW*.52,this.goalW*.52);if(o===p){p.think-=dt;if(p.think<=0){this.pass(p)||this.kick(p,dir,0,17,1.6);p.think=.6}this.move(p,0,0,0,dt)}else this.move(p,(tx-p.x)*.9,(tz-p.z)*.9,cpu.speed*.9,dt);return}
  if(o===p){const goalDist=Math.abs(goalX-p.x);p.think-=dt;const rival=this.players.filter(q=>q.team!==p.team).reduce((m,q)=>Math.min(m,dist(p,q)),99);if(p.think<=0){p.think=cpu.react+this.random()*.23;
    if(goalDist<this.L*.31&&Math.abs(p.z)<this.W*.37){const target=(this.random()-.5)*this.goalW*.72;this.kick(p,goalX-p.x,target-p.z,cpu.shot+3,1.8+this.random()*1.2,true);return}
    if(rival<2.4&&this.random()<cpu.pass&&this.pass(p,dir,0))return;
   }const targetZ=clamp(-p.z*.22,-this.W*.15,this.W*.15);this.move(p,dir,(targetZ-p.z)*.13,cpu.speed*.91,dt);return}
  const chaser=this.nearest(p.team,o||b);const chase=chaser===p&&(o?.team!==p.team||!o);
  if(chase){const tx=(o?.x??b.x)+(!o?b.vx*.15:0),tz=(o?.z??b.z)+(!o?b.vz*.15:0);this.move(p,(tx-p.x)*.9,(tz-p.z)*.9,cpu.speed,dt);if(o&&o.team!==p.team&&dist(p,o)<1.13&&p.cool<=0&&b.lock<=0){p.cool=cpu.tackle+.20;p.tackle=.22;this.take(p)}return}
  const attack=o?.team===p.team?1:o?.team===1-p.team?-1:0;const tx=clamp(p.hx+b.x*.24+attack*dir*this.L*.12,-this.L/2+3,this.L/2-3),tz=clamp(p.hz+b.z*.17,-this.W/2+2,this.W/2-2);this.move(p,(tx-p.x)*.43,(tz-p.z)*.43,cpu.speed*.86,dt);
 }
 step(dt){if(this.phase!=='playing')return;dt=clamp(dt,0,.04);this.clock+=dt;this.remaining=Math.max(0,this.remaining-dt);if(this.remaining<=0){this.phase='end';this.event={type:'end'};return}const b=this.ball;b.lock=Math.max(0,b.lock-dt);this.chooseController();for(const p of this.players){p.cool=Math.max(0,p.cool-dt);p.tackle=Math.max(0,p.tackle-dt);if(p.id===this.control)this.move(p,this.input.x,this.input.z,6.4*(b.owner===p.id?.91:1),dt);else this.ai(p,dt)}
  // Player bodies repel rather than stack.
  for(let i=0;i<this.players.length;i++)for(let j=i+1;j<this.players.length;j++){const p=this.players[i],q=this.players[j],dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);if(d>.001&&d<.80){const f=(.80-d)*.5/d;p.x-=dx*f;p.z-=dz*f;q.x+=dx*f;q.z+=dz*f}}
  const o=this.owner;if(o){b.x=o.x+o.fx*.58;b.z=o.z+o.fz*.58;b.y=.14;b.vx=o.vx;b.vz=o.vz;return}
  const ox=b.x,oy=b.y,oz=b.z,dy=b.vy*dt;b.x+=b.vx*dt;b.z+=b.vz*dt;b.y+=dy;b.vy-=9.81*dt;if(b.y<.14){b.y=.14;b.vy=b.vy<-.9?-b.vy*.27:0;b.vx*=Math.exp(-1.12*dt);b.vz*=Math.exp(-1.12*dt)}else{b.vx*=Math.exp(-.08*dt);b.vz*=Math.exp(-.08*dt)}
  if(Math.abs(b.x)>this.L/2+.14){const side=b.x>0?1:-1,line=side*(this.L/2+.14),f=clamp((line-ox)/(b.x-ox||1),0,1),z=oz+(b.z-oz)*f,y=Math.max(.14,oy+dy*f);if(Math.abs(z)<this.goalW/2-.14&&y<this.goalH-.14){const winner=side===1?0:1;this.score[winner]++;this.phase='goal';this.event={type:'goal',team:winner};return}return this.restartOut(side===1?1:0,'ゴールキック')}
  if(Math.abs(b.z)>this.W/2+.14){const team=b.last>=0?1-this.players[b.last].team:0;return this.restartOut(team,'キックイン')}
  if(b.lock<=0&&b.y<1.7){let pick=null,bd=99;for(const p of this.players){const d=dist(p,b);const radius=p.gk?1.15:.69;if(p.cool>.02||d>radius||(!p.gk&&b.y>.75))continue;if(d<bd){pick=p;bd=d}}
   if(pick){const speed=Math.hypot(b.vx,b.vz);if(pick.gk&&speed>20&&this.random()<.40){b.vx*=-.38;b.vz+=(this.random()-.5)*7;b.vy=1.5;b.lock=.28;pick.cool=.3}else this.take(pick)}}
 }
 restartOut(team,label){const b=this.ball,p=this.nearest(team,b);p.x=clamp(b.x,-this.L/2+1.4,this.L/2-1.4);p.z=clamp(b.z,-this.W/2+1.1,this.W/2-1.1);p.cool=0;this.take(p);this.event={type:'out',label,team};if(team===1)p.think=.35}
 snapshot(){return {ball:[this.ball.x,this.ball.y,this.ball.z],players:this.players.map(p=>[p.x,p.z,p.fx,p.fz,p.anim,p.tackle])}}
}
