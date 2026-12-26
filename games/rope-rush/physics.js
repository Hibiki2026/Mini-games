'use strict';
const SwingPhysics = (function engine(){
const DT=1/120,G=970,R=17,MIN=58,MAX=485;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function rng(n){let a=(n>>>0)||1;return()=>{a=(a+0x6D2B79F5)>>>0;let t=Math.imul(a^(a>>>15),1|a);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296}}
function originalLayout(n,variant=0,easy=false){
 const rand=rng((Math.imul(n|0,747796405)^Math.imul(Math.floor(n/4294967296)|0,1597334677)^Math.imul(variant+1,2891336453))>>>0), d=easy?0:Math.min(1,Math.log2(n+1)/9), count=5+Math.floor(rand()*4)+Math.floor(5*d);
 const anchors=[],pads=[],walls=[];let x=260;for(let i=0;i<count;i++){let y=easy?128+rand()*45:105+rand()*(90+70*d);anchors.push({x:Math.round(x),y:Math.round(y)});if(i>0){let prev=anchors[i-1],mid=(prev.x+x)/2; if(easy||rand()>.15+.25*d)pads.push({x:Math.round(mid-(easy?210:100+rand()*35)),y:550+Math.round(rand()*28),w:easy?420:Math.round(210+rand()*110),h:22});if(!easy&&n>4&&i%3===1&&rand()<.35+d*.4)walls.push({x:Math.round(mid-25),y:0,w:50,h:Math.round(65+rand()*85)});if(!easy&&n>9&&i%4===2&&rand()<.45)walls.push({x:Math.round(mid-24),y:540+Math.round(rand()*40),w:48,h:180});}x+=easy?320+rand()*55:300+rand()*(100+90*d);}
 pads.unshift({x:0,y:555,w:easy?360:260,h:22});pads.push({x:anchors[count-1].x+45,y:555,w:330,h:22});
 return {n,variant,anchors,pads,walls,goal:Math.round(anchors[count-1].x+310),name:easy?'リズム回廊':['空中回廊','スカイライン','バウンド峡谷','流星トンネル','フックの森','風の谷'][Math.floor(rand()*6)],hue:Math.floor(rand()*360)};
}
// Distinct course families deliberately differ in elevation, rhythm, pads and obstacle patterns.
// Each stage is seeded and every accepted layout is cleared by the real simulation.
const worlds=[
 {key:'sky',name:'雲上スカイブリッジ',desc:'広い空・等間隔の練習コース',gap:[310,370],height:[125,165],pad:[530,570],platform:300},
 {key:'canyon',name:'赤岩の大峡谷',desc:'高低差を越える谷底の足場',gap:[315,400],height:[55,255,90,245],pad:[580,445,610,490],platform:185},
 {key:'metro',name:'深夜の高架線',desc:'高架橋の短い連続フック',gap:[245,285,410],height:[115,115,195],pad:[505,505,560],platform:240},
 {key:'ice',name:'氷河の断崖',desc:'低いフックから急上昇',gap:[300,350,410],height:[260,205,145,80,50],pad:[620,585,540,480,435],platform:180},
 {key:'forest',name:'巨大樹の森',desc:'高い枝と低い枝を交互に',gap:[260,350,395],height:[70,250,110,235],pad:[550,475,590],platform:230},
 {key:'factory',name:'鋼鉄工場',desc:'上下の鉄壁をすり抜ける',gap:[295,340,365],height:[150,95,210,115],pad:[535,580,480,565],platform:190},
 {key:'ocean',name:'海上列島',desc:'長い海峡と孤立した島',gap:[365,415,300],height:[125,70,225],pad:[595,615,495],platform:155},
 {key:'temple',name:'古代遺跡',desc:'柱を避けて段々の足場へ',gap:[280,355,320],height:[90,185,245,105],pad:[480,540,605,480],platform:205},
 {key:'space',name:'軌道ステーション',desc:'遠近差のある宇宙回廊',gap:[425,260,325],height:[65,180,115,255],pad:[620,515,575],platform:235},
 {key:'volcano',name:'火山の溶岩谷',desc:'狭い足場を渡る難所',gap:[305,375,410],height:[230,165,95,65,180],pad:[570,475,565,610],platform:175},
 {key:'neon',name:'ネオン・メガトンネル',desc:'連続した上下ゲート',gap:[250,280,390,320],height:[95,215,85,185],pad:[520,605,465,580],platform:215},
 {key:'desert',name:'砂漠の浮遊神殿',desc:'広い間隔と大きな上り下り',gap:[395,345,270],height:[250,175,90,50,145],pad:[600,545,465,535],platform:225}
];
function layout(n,variant=0,easy=false){
 const idx=(n-1)%worlds.length,w=worlds[idx];
 const rand=rng((Math.imul(n|0,747796405)^Math.imul(Math.floor(n/4294967296)|0,1597334677)^Math.imul(variant+1,2891336453))>>>0),d=Math.min(1,Math.log2(n+1)/12);
 const count=6+Math.floor(rand()*3)+Math.floor(4*d),anchors=[],pads=[],walls=[];
 const soften=easy?.30:Math.max(.48,1-variant*.055),jitter=(r,amt)=>r+(rand()-.5)*amt;
 let x=260;
 for(let i=0;i<count;i++){
  const ry=w.height[i%w.height.length],y=Math.round(150+(ry-150)*soften+jitter(0,18+18*d));
  anchors.push({x:Math.round(x),y});
  if(i>0){
   const prev=anchors[i-1],mid=(x+prev.x)/2,py=w.pad[(i-1)%w.pad.length];
   const width=Math.round((easy?365:w.platform+Math.max(0,variant-1)*11)+(rand()-.5)*22);
   const padY=Math.round(550+(py-550)*soften);
   const variants={sky:[0,0,-7,8],canyon:[-22,25,-32,18],metro:[0,12,-14,0],ice:[-13,-20,-25,15],forest:[-29,20,-15,30],factory:[-22,25,0,-17],ocean:[-18,0,14,-22],temple:[25,-25,18,-32],space:[-30,30,-18,24],volcano:[-18,32,-32,20],neon:[-25,25,-25,25],desert:[-18,-25,20,30]};
   const angle=(variants[w.key][(i-1)%4]||0)*Math.PI/180*(easy?.42:Math.max(.52,1-variant*.035));
   pads.push({x:Math.round(mid-width*Math.cos(angle)/2),y:Math.round(padY-width*Math.sin(angle)/2),w:width,h:22,angle});
   if(!easy&&i>1&&i<count-1){
    const top=(w.key==='factory'||w.key==='neon'||w.key==='temple'||w.key==='metro')&&i%3===2;
    const bottom=(w.key==='canyon'||w.key==='factory'||w.key==='volcano'||w.key==='temple'||w.key==='neon')&&i%3===1;
    if(top)walls.push({x:Math.round(mid-23),y:0,w:46,h:Math.round((42+d*55)*soften)});
    if(bottom){const yy=Math.round(Math.max(475,padY-25));walls.push({x:Math.round(mid+width/2+19),y:yy,w:35,h:720-yy});}
   }
  }
  const delta=w.gap[i%w.gap.length];x+=Math.round(345+(delta-345)*soften+jitter(0,38+34*d));
 }
 pads.unshift({x:0,y:555,w:easy?360:260,h:22});pads.push({x:anchors[count-1].x+45,y:555,w:330,h:22});
 return {n,variant,anchors,pads,walls,goal:Math.round(anchors[count-1].x+310),name:w.name,theme:w.key,desc:w.desc,hue:Math.floor(rand()*360),softened:easy};
}
function spawn(){return {x:70,y:365,vx:330,vy:-150,hook:-1,length:0,held:false,last:-1,age:0,t:0,peak:0,hits:0,links:0,done:false,dead:false,event:'',cool:0,padLast:-1,padCool:0}}
function target(p,s){let best=-1,score=Infinity;for(let i=0;i<s.anchors.length;i++){const a=s.anchors[i],dx=a.x-p.x,dy=a.y-p.y,d=Math.hypot(dx,dy);if(d<MIN||d>MAX||dy>25||i===p.last||dx< -125)continue;const v=d+Math.max(0,-dx)*2.6+Math.max(0,35-dx)*1.1;if(v<score){score=v;best=i}}return best}
function input(p,s,hold){if(hold===p.held)return;p.held=hold;if(!hold&&p.hook>=0){p.last=p.hook;p.hook=-1;p.event='release';p.cool=.055;}if(!hold&&p.hook<0)p.cool=Math.max(p.cool,.055);}
function attach(p,s){const i=target(p,s);if(i<0)return;const a=s.anchors[i];p.hook=i;p.length=Math.hypot(p.x-a.x,p.y-a.y);p.age=0;p.links++;p.event='hook';}
function reflect(vx,vy,nx,ny){const dot=vx*nx+vy*ny;return {vx:vx-2*dot*nx,vy:vy-2*dot*ny};}
function cut(p){if(p.hook>=0){p.last=p.hook;p.hook=-1;p.cool=Math.max(p.cool,.10);}}
function padCollision(p,b,ox,oy,index){
 const a=b.angle||0,tx=Math.cos(a),ty=Math.sin(a),nx=ty,ny=-tx;
 const before=(ox-b.x)*nx+(oy-b.y)*ny,after=(p.x-b.x)*nx+(p.y-b.y)*ny,dot=p.vx*nx+p.vy*ny;
 if(p.padLast===index&&p.padCool>0||before<R-.75||after>R||dot>=0)return false;
 const fraction=clamp((before-R)/(before-after||1),0,1),cx=ox+(p.x-ox)*fraction,cy=oy+(p.y-oy)*fraction;
 const along=(cx-b.x)*tx+(cy-b.y)*ty;if(along<0||along>b.w)return false;
 const hit=reflect(p.vx,p.vy,nx,ny),speed=Math.hypot(hit.vx,hit.vy),scale=Math.min(1120,Math.max(650,speed*1.08))/Math.max(1,speed);
 p.x=b.x+tx*along+nx*(R+.1);p.y=b.y+ty*along+ny*(R+.1);p.vx=hit.vx*scale;p.vy=hit.vy*scale;
 cut(p);p.last=-1;p.padLast=index;p.padCool=.105;p.hits++;p.event='bounce';return true;
}
function step(p,s,dt=DT,fast=false){
 if(p.done||p.dead)return;p.t+=dt;p.event='';p.cool=Math.max(0,p.cool-dt);p.padCool=Math.max(0,p.padCool-dt);if(p.held&&p.hook<0&&p.cool<=0)attach(p,s);
 const ox=p.x,oy=p.y;p.vy+=G*dt;
 if(p.hook>=0){const a=s.anchors[p.hook],dx=p.x-a.x,dy=p.y-a.y,l=Math.hypot(dx,dy)||1; // mild forward swing assist only along the tangent
 const tx=dy/l,ty=-dx/l; const push=(fast?300:180)*Math.max(0,tx);p.vx+=tx*push*dt;p.vy+=ty*push*dt;p.age+=dt;}
 const limit=fast?1650:1180,v=Math.hypot(p.vx,p.vy);if(v>limit){p.vx*=limit/v;p.vy*=limit/v;}
 p.x+=p.vx*dt;p.y+=p.vy*dt;
 if(p.hook>=0){const a=s.anchors[p.hook],dx=p.x-a.x,dy=p.y-a.y,l=Math.hypot(dx,dy)||1;{const nx=dx/l,ny=dy/l;p.x=a.x+nx*p.length;p.y=a.y+ny*p.length;const radial=p.vx*nx+p.vy*ny;p.vx-=radial*nx;p.vy-=radial*ny}}
 if(p.y<R){cut(p);p.y=R;p.vy=Math.abs(p.vy)*.68;}if(p.x<R){cut(p);p.x=R;p.vx=Math.abs(p.vx)*.8;}
 for(let i=0;i<s.pads.length;i++){if(padCollision(p,s.pads[i],ox,oy,i))break;}
 for(const b of s.walls){const nx=clamp(p.x,b.x,b.x+b.w),ny=clamp(p.y,b.y,b.y+b.h),dx=p.x-nx,dy=p.y-ny,l=Math.hypot(dx,dy);if(l<R){let ax,ay,depth;if(l>.0001){ax=dx/l;ay=dy/l;depth=R-l;}else{const d=[p.x-b.x,b.x+b.w-p.x,p.y-b.y,b.y+b.h-p.y],k=d.indexOf(Math.min(...d));[ax,ay]=[[-1,0],[1,0],[0,-1],[0,1]][k];depth=R+d[k];}p.x+=ax*(depth+.01);p.y+=ay*(depth+.01);const speed=p.vx*ax+p.vy*ay;if(speed<0){p.vx-=1.65*speed*ax;p.vy-=1.65*speed*ay}if(p.hook>=0){p.last=p.hook;p.hook=-1;p.cool=.12;}p.event='wall';}}
 if(p.last>=0&&Math.abs(p.x-s.anchors[p.last].x)>MAX)p.last=-1;
 p.peak=Math.max(p.peak,Math.hypot(p.vx,p.vy));
 if(p.x>=s.goal&&p.y<650)p.done=true;if(p.y>755||p.t>180||!Number.isFinite(p.x))p.dead=true;
}
function pilot(p,s,style=0){if(p.hook>=0){const a=s.anchors[p.hook];return !((p.x>a.x+([30,65,110,-15,150][style%5])&&p.vy< -35&&p.vx>120)||(p.age>1.55&&p.vx<120)||(p.x>a.x&&p.vx<35));}if(p.held)return false;let i=target(p,s);if(i<0)return false;const a=s.anchors[i],dx=a.x-p.x;return dx> (style===3? -30:40) && (p.y>a.y+45||p.vy>40);}
function solve(s,fast=false){for(let style=0;style<5;style++){let p=spawn();for(let k=0;k<3600&&!p.done&&!p.dead;k++){input(p,s,pilot(p,s,style));step(p,s,DT,fast);}if(p.done)return {style,time:p.t,links:p.links,hits:p.hits};}return null}
function generate(n,fast=false){n=clamp(Math.floor(Number(n)||1),1,Number.MAX_SAFE_INTEGER);for(let i=0;i<12;i++){const s=layout(n,i);const solution=solve(s,fast);if(solution){s.solution=solution;return s}}for(let i=0;i<48;i++){const s=layout(n,i,true);const solution=solve(s,fast);if(solution){s.solution=solution;return s}}for(let i=0;i<64;i++){const s=originalLayout(n>100?n-i-1:n+i+1,i,true);const solution=solve(s,fast);if(solution){const w=worlds[(n-1)%worlds.length];s.n=n;s.solution=solution;s.name=w.name;s.theme=w.key;s.desc='安全な練習ルート';s.softened=true;return s}}throw new Error('No validated stage '+n)}
return {DT,G,R,MAX,clamp,layout,spawn,target,input,step,pilot,solve,generate,reflect,padCollision}
})();
