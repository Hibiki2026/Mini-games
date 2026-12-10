// All positions are metres. The opponent plays on negative Z.
export const STEP = 1 / 120;
export const NET = 2.32;
export const RADIUS = .115;
export const HALF_WIDTH = 4.5;
const G = 10.6;
const PREP = .48;
const REACH_TIME = 1.19;
const JUMP_TIME = .94;
const PASS_TIME = 116 * STEP;
const SET_TIME = 122 * STEP;
const COUNTER_JUMP = .92;
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const mix = (a, b, u) => a + (b - a) * u;
const point = (x, y, z) => ({x, y, z});
const arc = u => u > 0 && u < 1 ? 4 * u * (1 - u) : 0;
const ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

export const plays = [
  {name:'正面を締める', wall:[0], early:0, guards:[[-2.9,-5.7],[2.6,-4.6]]},
  {name:'外を締める', wall:[-.9], early:-.21, guards:[[-2.1,-6.5],[2.4,-5.8]]},
  {name:'2枚ブロック', wall:[-.34,.77], early:-.04, guards:[[.5,-6.4]]},
  {name:'前を拾う', wall:[.83], early:-.10, guards:[[-1.8,-2.0],[2.4,-6.2]]}
];

export function newRally(pattern, lane = -1.63, hang = 0) {
  const play = plays[pattern];
  const duration = REACH_TIME + hang;
  const tossVelocity = (3.23-2.09)/duration + G*duration/2;
  const floorTime = (tossVelocity + Math.sqrt(tossVelocity*tossVelocity + 2*G*(2.09-RADIUS)))/G;
  const landingGuide = point(mix(.55,lane,floorTime/duration),0,mix(1.16,1.40,floorTime/duration));
  return {pattern, lane, hang, tossVelocity, landingGuide, t:0, ideal:PREP + REACH_TIME + hang, phase:'toss',
    jumpAt:null, swungAt:null, shot:null, last:'setter', ball:point(.55,2.09,1.16),
    vel:point(0,0,0), result:null, event:null, netHit:false,
    blockers:play.wall.map((offset,i) => ({x:lane+offset+(.98-i*.25), start:lane+offset+(.98-i*.25),
      target:lane+offset, z:-.26-i*.11, lift:0, takeoff:null, planned:PREP+REACH_TIME-.38+play.early+i*.05})),
    guards:play.guards.map(([x,z]) => ({x,z,homeX:x,homeZ:z,lean:0})),
    counter:null, impact:null, bounceAt:null};
}

export function hitter(r) {
  const approach = ease((r.t-.1)/1.1);
  const lift = r.jumpAt === null ? 0 : 1.13 * arc((r.t-r.jumpAt)/JUMP_TIME);
  const x = r.lane-.32 - .70*(1-approach);
  const z = 1.78 + 1.90*(1-approach);
  const reach = clamp(lift/.62,0,1);
  return {x,z,lift,hand:point(x+.32,1.19+.94*reach+lift,z-.11-.27*reach)};
}
export const jumpCue = r => r.ideal-.47;
export function jump(r) {
  if (r.phase !== 'toss' || r.jumpAt !== null) return false;
  r.jumpAt = r.t;
  return true;
}

export function palm(b, side) {
  const raised = clamp(b.lift/.50, 0, 1);
  return point(b.x+side*(.21+.025*raised), 1.73+.48*raised+b.lift, b.z+.08);
}
function toss(r) {
  const t = Math.max(0, r.t-PREP), duration = REACH_TIME+r.hang;
  const u = t/duration;
  return point(mix(.55,r.lane,u),2.09+r.tossVelocity*t-G*t*t/2,mix(1.16,1.40,u));
}
function finish(r, won, reason) {
  if (!r.result) r.result = {won, reason, at:r.t};
}
export function swing(r, across, speed, length) {
  if (r.phase !== 'toss' || r.jumpAt === null || r.swungAt !== null) return false;
  r.swungAt = r.t;
  const h = hitter(r), b = r.ball;
  const gap = Math.hypot((b.x-h.hand.x)*1.18,b.y-h.hand.y,(b.z-h.hand.z)*1.22);
  if (!h.lift || gap > .53) {
    finish(r,false,r.t < r.ideal ? '早い' : '遅い');
    r.phase = 'miss';
    return false;
  }
  const quality = clamp(1-Math.max(0,gap-.15)/.42, .13, 1);
  const strong = speed > 445 && length > 26;
  r.shot = quality < .43 ? '弱い返球' : strong ? 'スマッシュ' : 'フェイント';
  const power = clamp((speed-445)/900, 0, 1);
  const dx = clamp(across,-1.4,1.4);
  const endX = clamp(b.x + (strong ? .42 : .30) + dx*(strong?5.9:4.1),-5.65,5.65);
  const depth = strong ? mix(2.7,6.35+power*.95,quality) : mix(1.18,1.95,quality)+Math.min(.72,length*.006);
  const time = strong ? mix(.76,.58-power*.10,quality) : mix(.69,1.02,quality);
  r.vel = point((endX-b.x)/time,(RADIUS-b.y)/time+G*time/2,(-depth-b.z)/time);
  r.last='hitter'; r.phase='flight'; r.event='hit'; r.impact={...b};
  return true;
}

// First contact of a swept sphere with a translating, expanded box.
function boxTime(a,b,c0,c1,extent) {
  let enter=0, exit=1;
  for (const k of ['x','y','z']) {
    const start=a[k]-c0[k], delta=b[k]-c1[k]-start, e=extent[k]+RADIUS;
    if (Math.abs(delta)<1e-9) { if (Math.abs(start)>e) return Infinity; continue; }
    const t0=(-e-start)/delta, t1=(e-start)/delta;
    enter=Math.max(enter,Math.min(t0,t1)); exit=Math.min(exit,Math.max(t0,t1));
    if (enter>exit) return Infinity;
  }
  return enter;
}
function launchTo(r,target,time) {
  const p=r.ball;
  r.vel=point((target.x-p.x)/time,(target.y-p.y)/time+G*time/2,(target.z-p.z)/time);
}
function beginCounter(r,receiver) {
  // Each formation already has three opponents. Use three different players for the three touches.
  const attacker=r.blockers[0];
  const setter=r.guards.find(g=>g!==receiver) || r.blockers[1];
  const side=setter.x>attacker.x?-1:1;
  const setSpot=point(setter.x+clamp((attacker.x-setter.x)*.18,-.6,.6),0,
    setter===r.blockers[1]?-1.18:Math.min(-1.8,setter.z+.90));
  const hitSpot=point(clamp(attacker.x+side*.85,-3.1,2.7),0,-1.10);
  r.counter={receiver,setter,attacker,setSpot,hitSpot,
    windup:point(hitSpot.x-side*.54,0,-1.94),receivedAt:r.t,setAt:r.t+PASS_TIME,hitAt:r.t+PASS_TIME+SET_TIME,
    receivePoint:{...r.ball}};
  r.last='guard';r.phase='counter-pass';r.event='dig';
  launchTo(r,point(setSpot.x,2.08,setSpot.z+.22),PASS_TIME);
}
function runTo(player,spot,dt) {
  const dx=spot.x-player.x,dz=spot.z-player.z,dist=Math.hypot(dx,dz);
  if(dist<.001)return;
  const u=Math.min(1,3.9*dt/dist);
  player.x+=dx*u;player.z+=dz*u;
}
function moveCounterTeam(r,dt) {
  const c=r.counter, jumpAt=c.hitAt-COUNTER_JUMP/2;
  if (!c.setter.lift) runTo(c.setter,c.setSpot,dt);
  if (r.t<jumpAt) {
    if(c.attacker.lift===0)runTo(c.attacker,r.t<c.setAt?c.windup:c.hitSpot,dt);
  } else {
    c.attacker.lift=1.12*arc((r.t-jumpAt)/COUNTER_JUMP);
  }
}
function passOrSet(r,dt) {
  const b=r.ball,v=r.vel,c=r.counter;
  b.x+=v.x*dt;b.y+=v.y*dt-G*dt*dt/2;b.z+=v.z*dt;v.y-=G*dt;
  if(r.phase==='counter-pass' && r.t+1e-7>=c.setAt){
    r.phase='counter-set';r.last='away-setter';r.event='set';
    launchTo(r,point(c.hitSpot.x+.31,3.28,c.hitSpot.z+.33),SET_TIME);
  } else if(r.phase==='counter-set' && r.t+1e-7>=c.hitAt){
    r.phase='counter-spike';r.last='away-hitter';r.event='fire';r.netHit=false;
    const floor=point(c.hitSpot.x<0?1.15:-1.45,RADIUS,2.74);
    launchTo(r,floor,.41);
  }
}
function moveTeam(r,dt) {
  const observed = r.t > PREP+.14;
  for (const b of r.blockers) {
    if (observed && b.takeoff === null) {
      b.x += clamp(b.target-b.x,-2.05*dt,2.05*dt);
      // Commit to a jump after seeing the approach. No lateral motion in the air.
      const cue = r.jumpAt === null ? b.planned+.09 : Math.max(b.planned-.06,Math.min(b.planned+.09,r.jumpAt+.20));
      if (r.t>=cue) b.takeoff=r.t;
    }
    b.lift=b.takeoff===null?0:1.07*arc((r.t-b.takeoff)/1.07);
  }
  if (r.counter) {moveCounterTeam(r,dt);return;}
  if (r.phase!=='flight' || r.last!=='hitter' || r.t-r.swungAt<.22) return;
  for (const g of r.guards) {
    const b=r.ball, v=r.vel;
    const look=.16, dx=clamp(b.x+v.x*look,-4.65,4.65)-g.x, dz=clamp(b.z+v.z*look,-8.7,-.85)-g.z;
    const dist=Math.hypot(dx,dz), stride=Math.min(dist,2.65*dt);
    if (dist>.02) {g.x+=dx/dist*stride; g.z+=dz/dist*stride;}
    g.lean=clamp(g.lean+dt*3,0,1);
  }
}
function fly(r,dt,oldHands,oldGuards) {
  const a=r.ball, v=r.vel;
  const b=point(a.x+v.x*dt,a.y+v.y*dt-G*dt*dt/2,a.z+v.z*dt);
  v.y-=G*dt;
  let first=Infinity, collision=null, body=null;
  const test=(t,type,who)=>{if(t>=0 && t<=1 && t<first){first=t;collision=type;body=who;}};
  if (r.phase==='flight' && r.last==='hitter') {
    let idx=0;
    for (const blocker of r.blockers) for (const side of [-1,1]) {
      const hand=palm(blocker,side), old=oldHands[idx++];
      test(boxTime(a,b,old,hand,point(.136,.16,.095)),'hand',{blocker,side,hand});
      const forearm=p=>point(p.x,p.y-.25,p.z-.045);
      test(boxTime(a,b,forearm(old),forearm(hand),point(.074,.14,.066)),'hand',{blocker,side,hand});
    }
    if (a.z<-.55 && v.y<0) r.guards.forEach((g,i)=>{
      const receive=p=>point(p.x,.69,p.z+.14);
      test(boxTime(a,b,receive(oldGuards[i]),receive(g),point(.42,.43,.39)),'dig',g);
    });
  }
  if ((r.phase==='flight'||r.phase==='counter-spike') && !r.netHit) {
    const center=point(0,NET/2,0);
    test(boxTime(a,b,center,center,point(4.75,NET/2,.025)),'net');
  }
  if (b.y<=RADIUS && v.y<0) test((a.y-RADIUS)/Math.max(1e-8,a.y-b.y),'floor');
  if (!collision) {r.ball=b; return;}
  r.ball=point(mix(a.x,b.x,first),mix(a.y,b.y,first),mix(a.z,b.z,first));
  const p=r.ball;
  if (collision==='hand') {
    const offset=p.x-body.hand.x;
    const edge=offset*body.side>.092;
    if (edge) {
      v.x=body.side*(4.0+Math.abs(v.z)*.41)+v.x*.32;
      v.z=-Math.max(1.8,Math.abs(v.z)*.23); v.y=2.35;
    } else {
      v.x=v.x*.22+offset*3; v.z=Math.max(3.9,Math.abs(v.z)*.48); v.y=-2.75;
    }
    r.last='block'; r.event='block'; r.deflect=edge?'edge':'face';
  } else if(collision==='net') {
    r.netHit=true; v.z*= -.14; v.x*=.40; v.y=Math.min(-.6,v.y*.35); r.event='net';
  } else if(collision==='dig') {
    beginCounter(r,body);
  } else {
    const out=Math.abs(p.x)>HALF_WIDTH+RADIUS || Math.abs(p.z)>9+RADIUS;
    if (!r.result) {
      if (out) finish(r,r.last==='block',r.last==='block'?'ブロックアウト':'アウト');
      else if (p.z<0) finish(r,true,r.last==='block'?'ワンタッチ':r.shot);
      else if(r.last==='away-hitter') finish(r,false,'レシーブ');
      else finish(r,false,r.last==='block'?'ブロック':r.netHit?'ネット':'空振り');
    }
    p.y=RADIUS+.001; v.y=Math.abs(v.y)*(r.counter ? .55 : r.shot==='フェイント' ? .31 : .48); v.x*=.64; v.z*=.64;
    if (v.y<.50) {v.y=0;v.x=0;v.z=0;r.phase='rest';} else r.phase='done';
    if(r.bounceAt===null){r.bounceAt=r.t;r.landing={...p};r.event='floor';}
  }
}
export function step(r,dt=STEP) {
  const oldHands=r.blockers.flatMap(b=>[-1,1].map(s=>palm(b,s)));
  const oldGuards=r.guards.map(g=>({x:g.x,z:g.z}));
  r.t+=dt; moveTeam(r,dt);
  if (r.phase==='toss'||r.phase==='miss') {
    r.ball=toss(r);
    if (r.ball.y<=RADIUS) {
      r.ball.y=RADIUS+.001;
      finish(r,false,r.jumpAt===null?'見送り':r.jumpAt<jumpCue(r)-.24?'早い':'空振り');
      r.vel=point(-.9,2.7,.12); r.phase='done';r.bounceAt=r.t; r.event='floor';
    }
  } else if(r.phase==='counter-pass' || r.phase==='counter-set'){
    passOrSet(r,dt);
  } else if (r.phase!=='rest') fly(r,dt,oldHands,oldGuards);
}
