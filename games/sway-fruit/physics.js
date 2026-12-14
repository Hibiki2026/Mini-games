function createSwayFruit(){
  'use strict';
  const fruits=[
    {name:'さくらんぼ',icon:'🍒',r:15,color:'#ed506c'},
    {name:'ぶどう',icon:'🍇',r:21,color:'#9a70dd'},
    {name:'いちご',icon:'🍓',r:27,color:'#ff6b78'},
    {name:'みかん',icon:'🍊',r:34,color:'#ff9e36'},
    {name:'りんご',icon:'🍎',r:42,color:'#f05052'},
    {name:'なし',icon:'🍐',r:50,color:'#b2d763'},
    {name:'もも',icon:'🍑',r:58,color:'#ffad94'},
    {name:'パイナップル',icon:'🍍',r:67,color:'#ffd05a'},
    {name:'メロン',icon:'🍈',r:77,color:'#82cc83'},
    {name:'すいか',icon:'🍉',r:91,color:'#4dbd70'}
  ];
  const levels={
    harbor:{label:'穏やかな港',desc:'高い縁・小さなさざ波',wall:136,limit:.30,spring:9,damping:4.4,torque:5.7,wave:9,period:5.8},
    ocean:{label:'揺れる外海',desc:'低めの縁・押し寄せる波',wall:108,limit:.43,spring:7.2,damping:3.5,torque:7.5,wave:23,period:4.6},
    storm:{label:'荒波の海',desc:'低い縁・大波と激しい横揺れ',wall:78,limit:.55,spring:5.8,damping:2.8,torque:9.3,wave:39,period:3.7},
    barge:{label:'大型貨物船',desc:'広い荷台・重い船体・穏やかな海',half:266,wall:140,limit:.24,spring:12,damping:5.5,torque:3.5,wave:8,period:6.8},
    skiff:{label:'細身の小舟',desc:'狭い荷台・軽い船体・左右の重さが鍵',half:158,wall:120,limit:.40,spring:8,damping:3.8,torque:8.7,wave:12,period:5.7},
    deep:{label:'深い船倉',desc:'高い壁で積める・重心の偏りに注意',half:205,wall:210,limit:.34,spring:8.8,damping:4.8,torque:6.1,wave:15,period:5.6},
    hopper:{label:'すり鉢の船',desc:'斜めの底で中央へ転がる・連鎖を狙う',half:230,wall:155,hold:'hopper',limit:.35,spring:8.5,damping:4.3,torque:6.5,wave:15,period:5.4},
    twin:{label:'ふた山の荷台',desc:'中央の山で左右に分かれる・均等に積もう',half:230,wall:138,hold:'twin',limit:.36,spring:8,damping:4.1,torque:7,wave:12,period:5.8},
    weather:{label:'移り変わる海',desc:'波がゆっくり強まり、また静まる海',half:230,wall:120,limit:.40,spring:8,damping:4.2,torque:6.5,wave:28,period:5.4,weather:true}
  };
  const W=760,H=620,CX=380,CY=425,HALF=230,SEA=480,SPAWN=-315,DT=1/120;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const radius=b=>fruits[b.level].r;
  const mass=b=>(radius(b)/25)**2;
  const validLevel=l=>Object.prototype.hasOwnProperty.call(levels,l);
  let s;
  function random(){
    let x=s.rng>>>0;
    x^=x<<13;x^=x>>>17;x^=x<<5;
    s.rng=x>>>0||1;
    return s.rng/4294967296;
  }
  function randomFruit(){const x=random();return x<.26?0:x<.50?1:x<.72?2:x<.89?3:4;}
  function reset(level='harbor',seed=Date.now()){
    if(!validLevel(level))throw Error('不明なレベルです。');
    s={level,rng:seed>>>0||1,angle:0,av:0,aim:0,score:0,drops:0,combo:0,maxCombo:0,chainTime:0,cool:0,elapsed:0,current:0,next:0,won:false,over:false,fruits:[]};
    s.current=randomFruit();s.next=randomFruit();
    return s;
  }
  const half=()=>levels[s.level].half||HALF;
  function holdPoints(cfg=levels[s.level]){
    const h=cfg.half||HALF;
    if(cfg.hold==='hopper')return [[-h,-cfg.wall],[-h,-65],[-140,0],[140,0],[h,-65],[h,-cfg.wall]];
    if(cfg.hold==='twin')return [[-h,-cfg.wall],[-h,0],[-48,0],[0,-42],[48,0],[h,0],[h,-cfg.wall]];
    return [[-h,-cfg.wall],[-h,0],[h,0],[h,-cfg.wall]];
  }
  function aim(x){s.aim=clamp(x,-half()+fruits[s.current].r+3,half()-fruits[s.current].r-3);}
  function body(level,x,y,vx=0,vy=0){return {level,x,y,vx,vy,spin:0,squash:0};}
  function drop(){
    if(s.over||s.cool>0)return false;
    const r=fruits[s.current].r;
    let y=SPAWN;
    // Spawn above a tall stack instead of intersecting it.
    for(const b of s.fruits){
      if(Math.abs(b.x-s.aim)<r+radius(b)&&b.y-radius(b)-r-6<y)y=b.y-radius(b)-r-6;
    }
    if(y<-540||s.fruits.length>=180)return false;
    s.fruits.push(body(s.current,s.aim,y,0,12));
    s.current=s.next;s.next=randomFruit();s.drops++;
    s.combo=0;s.chainTime=0;s.cool=.32;aim(s.aim);
    return true;
  }
  // The rendered sea, ship buoyancy and water contact share the same wave phase.
  const K=2*Math.PI/690;
  function waveParts(x,t=s.elapsed){
    const cfg=levels[s.level],w=2*Math.PI/cfg.period;
    const amp=cfg.wave*(cfg.weather ? .55+.35*Math.sin(t*.11-Math.PI/2) : 1);
    return [amp*Math.sin(K*(x-CX)-w*t),
      amp*.34*Math.sin(2.25*K*(x-CX)+w*1.38*t+.8)];
  }
  function waterY(x,t=s.elapsed){
    const [a,b]=waveParts(x,t);return SEA+a+b;
  }
  function seaMotion(t=s.elapsed){
    const cfg=levels[s.level],w=2*Math.PI/cfg.period;
    const l=waveParts(CX-145,t),r=waveParts(CX+145,t),c=waveParts(CX,t);
    const a=(l[0]+r[0]+2*c[0])/4,b=(l[1]+r[1]+2*c[1])/4;
    return {heave:(a+b)*.82,accel:-(a*w*w+b*(w*1.38)**2)*.82,
      roll:Math.atan2(r[0]+r[1]-l[0]-l[1],290)};
  }
  function world(x,y){
    const c=Math.cos(s.angle),n=Math.sin(s.angle);
    return {x:CX+x*c-y*n,y:CY+seaMotion().heave+x*n+y*c};
  }
  function contactLoad(cfg){
    const arr=s.fruits.slice().sort((a,b)=>b.y-a.y), supported=[];
    let torque=0,total=0;
    const width=cfg.half||HALF,points=holdPoints(cfg);
    for(const b of arr){
      const r=radius(b);
      if(b.y>10||Math.abs(b.x)>width+r+2)continue;
      const floor=b.y+r>=-3&&Math.abs(b.x)<=width+2;
      const wall=b.y>=-cfg.wall-r*.45&&b.y<=0&&Math.abs(Math.abs(b.x)-width)<=r+3;
      const onFruit=supported.some(a=>a.y>=b.y-2&&Math.hypot(a.x-b.x,a.y-b.y)<=radius(a)+r+3);
      const onHull=cfg.hold&&points.slice(1).some((p,i)=>{
        const a=points[i],dx=p[0]-a[0],dy=p[1]-a[1],t=clamp(((b.x-a[0])*dx+(b.y-a[1])*dy)/(dx*dx+dy*dy),0,1);
        return Math.hypot(b.x-a[0]-t*dx,b.y-a[1]-t*dy)<=r+3;
      });
      if((cfg.hold?onHull:floor||wall)||onFruit){
        supported.push(b);
        const m=mass(b);
        total+=m;torque+=m*clamp(b.x/half(),-1,1);
      }
    }
    return torque/(2.6+total);
  }
  function segment(b,ax,ay,bx,by,fx,fy,impact){
    const dx=bx-ax,dy=by-ay,t=clamp(((b.x-ax)*dx+(b.y-ay)*dy)/(dx*dx+dy*dy),0,1);
    const px=ax+dx*t,py=ay+dy*t;
    let nx=b.x-px,ny=b.y-py,d=Math.hypot(nx,ny);
    const r=radius(b);
    if(d>=r)return;
    if(d<.00001){nx=fx;ny=fy;d=0;}else{nx/=d;ny/=d;}
    const depth=r-d;
    b.x+=nx*(depth+.02);b.y+=ny*(depth+.02);
    const vn=b.vx*nx+b.vy*ny;
    if(vn<0){
      const bounce=vn<-65?.16:0;
      b.vx-=(1+bounce)*vn*nx;b.vy-=(1+bounce)*vn*ny;
      const tangent=b.vx*(-ny)+b.vy*nx;
      b.vx+=ny*tangent*.009;b.vy-=nx*tangent*.009;
      if(vn<-55){
        b.squash=Math.max(b.squash,clamp(-vn/800,.04,.24));
        if(impact&&ny<-.5)s.av+=clamp(-vn*mass(b)*b.x/half()*.0007,-.3,.3);
      }
    }
  }
  function merge(a,b,i,j){
    const level=a.level+1;
    const f=body(level,(a.x+b.x)/2,(a.y+b.y)/2,(a.vx+b.vx)*.42,(a.vy+b.vy)*.42-16);
    f.squash=.25;
    s.fruits.splice(j,1);s.fruits.splice(i,1,f);
    if(typeof window!=='undefined'){window.MiniQuality?.event('merge',1,{tier:s.combo>=3?3:1});if(level===fruits.length-1)window.MiniQuality?.event('watermelon',1,{tier:3});}
    s.combo=s.chainTime>0?s.combo+1:1;s.chainTime=1.45;
    s.maxCombo=Math.max(s.maxCombo,s.combo);
    s.score+=10*level*(level+1)/2*Math.min(8,s.combo);
    if(level===fruits.length-1)s.won=true;
  }
  function resolvePairs(){
    const a=s.fruits;
    for(let i=0;i<a.length;i++){
      for(let j=i+1;j<a.length;j++){
        const b=a[i],c=a[j],rr=radius(b)+radius(c);
        let dx=c.x-b.x,dy=c.y-b.y,dist=Math.hypot(dx,dy);
        if(dist>rr+.08)continue;
        if(b.level===c.level&&b.level<fruits.length-1){merge(b,c,i,j);i--;break;}
        if(dist<.001){dx=1;dy=0;dist=1;}
        const nx=dx/dist,ny=dy/dist,im1=1/mass(b),im2=1/mass(c),sum=im1+im2;
        const overlap=Math.max(0,rr-dist+.015)/sum;
        b.x-=nx*overlap*im1;b.y-=ny*overlap*im1;c.x+=nx*overlap*im2;c.y+=ny*overlap*im2;
        const rel=(c.vx-b.vx)*nx+(c.vy-b.vy)*ny;
        if(rel<0){
          const impulse=-rel*(rel<-65?1.10:1)/sum;
          b.vx-=impulse*nx*im1;b.vy-=impulse*ny*im1;c.vx+=impulse*nx*im2;c.vy+=impulse*ny*im2;
          if(rel<-80){b.squash=Math.max(b.squash,.08);c.squash=Math.max(c.squash,.08);}
        }
      }
    }
  }
  function step(){
    if(s.over)return;
    const cfg=levels[s.level];
    s.elapsed+=DT;s.cool=Math.max(0,s.cool-DT);s.chainTime=Math.max(0,s.chainTime-DT);
    const sea=seaMotion();
    const alpha=clamp(cfg.torque*contactLoad(cfg)+cfg.spring*(sea.roll*.95-s.angle)-cfg.damping*s.av,-12,12);
    s.av=clamp(s.av+alpha*DT,-1.6,1.6);
    s.angle+=s.av*DT;
    if(Math.abs(s.angle)>cfg.limit){s.angle=clamp(s.angle,-cfg.limit,cfg.limit);s.av*=-.16;}
    const g=690-sea.accel, gx=g*Math.sin(s.angle),gy=g*Math.cos(s.angle);
    for(const b of s.fruits){
      b.vx=clamp((b.vx+(gx+2*s.av*b.vy+alpha*b.y+s.av*s.av*b.x)*DT)*.998,-950,950);
      b.vy=clamp((b.vy+(gy-2*s.av*b.vx-alpha*b.x+s.av*s.av*b.y)*DT)*.999,-950,950);
      b.x+=b.vx*DT;b.y+=b.vy*DT;
      b.spin=(b.spin+b.vx/radius(b)*DT*.65)%(Math.PI*2);
      b.squash*=.94;
    }
    const points=holdPoints(cfg);
    for(let pass=0;pass<4;pass++){
      resolvePairs();
      for(const b of s.fruits){
        if(!cfg.hold){
          const h=half();
          segment(b,-h,0,h,0,0,-1,pass===0);
          segment(b,-h,-cfg.wall,-h,0,1,0,false);
          segment(b,h,-cfg.wall,h,0,-1,0,false);
        }else for(let i=1;i<points.length;i++){
          const a=points[i-1],p=points[i],dx=p[0]-a[0],dy=p[1]-a[1],len=Math.hypot(dx,dy);
          segment(b,...a,...p,dy/len,-dx/len,pass===0&&dx>0);
        }
      }
    }
    for(const b of s.fruits){
      const p=world(b.x,b.y),outside=Math.abs(b.x)>half()||b.y>radius(b);
      if((outside&&p.y+radius(b)*.65>=waterY(p.x))||b.y>200||Math.abs(b.x)>1000){s.over=true;break;}
    }
  }
  function exportState(){if(s.over)throw Error('ゲーム終了後は自己記録を保存してね。');return JSON.parse(JSON.stringify(s));}
  function importState(d){
    const num=(v,lo,hi)=>typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi;
    const int=(v,lo,hi)=>Number.isSafeInteger(v)&&v>=lo&&v<=hi;
    if(!d||!validLevel(d.level)||!int(d.rng,1,4294967295)||!num(d.angle,-levels[d.level].limit-.001,levels[d.level].limit+.001)||!num(d.av,-3,3)||!num(d.aim,-HALF,HALF)||!int(d.score,0,1e12)||!int(d.drops,0,1e8)||!int(d.combo,0,180)||!int(d.maxCombo,d.combo,180)||!num(d.chainTime,0,1.45)||!num(d.cool,0,.32)||!num(d.elapsed,0,1e9)||!int(d.current,0,4)||!int(d.next,0,4)||typeof d.won!=='boolean'||d.over!==false||!Array.isArray(d.fruits)||d.fruits.length>180)throw Error('引き継ぎデータが正しくありません。');
    const bs=d.fruits.map(b=>{
      if(!b||!int(b.level,0,fruits.length-1)||!num(b.x,-1100,1100)||!num(b.y,-650,220)||!num(b.vx,-1000,1000)||!num(b.vy,-1000,1000)||!num(b.spin,-7,7)||!num(b.squash,0,.3))throw Error('果物の引き継ぎデータが正しくありません。');
      return {level:b.level,x:b.x,y:b.y,vx:b.vx,vy:b.vy,spin:b.spin,squash:b.squash};
    });
    s={level:d.level,rng:d.rng,angle:d.angle,av:d.av,aim:d.aim,score:d.score,drops:d.drops,combo:d.combo,maxCombo:d.maxCombo,chainTime:d.chainTime,cool:d.cool,elapsed:d.elapsed,current:d.current,next:d.next,won:d.won,over:false,fruits:bs};
    aim(s.aim);return s;
  }
  reset();
  return {fruits,levels,W,H,CX,CY,HALF,SEA,SPAWN,DT,get state(){return s;},half,holdPoints,reset,aim,drop,step,world,waterY,seaMotion,exportState,importState};
}
if(typeof module==='object'&&module.exports)module.exports=createSwayFruit;
