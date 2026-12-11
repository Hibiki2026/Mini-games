'use strict';
const SwingPhysics = (function engine(){
const DT=1/120,G=970,R=17,MIN=58,MAX=485;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function rng(n){let a=(n>>>0)||1;return()=>{a=(a+0x6D2B79F5)>>>0;let t=Math.imul(a^(a>>>15),1|a);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296}}
function layout(n,variant=0,easy=false){
 const rand=rng((Math.imul(n|0,747796405)^Math.imul(Math.floor(n/4294967296)|0,1597334677)^Math.imul(variant+1,2891336453))>>>0), d=easy?0:Math.min(1,Math.log2(n+1)/9), count=5+Math.floor(rand()*4)+Math.floor(5*d);
 const anchors=[],pads=[],walls=[];let x=260;for(let i=0;i<count;i++){let y=easy?128+rand()*45:105+rand()*(90+70*d);anchors.push({x:Math.round(x),y:Math.round(y)});if(i>0){let prev=anchors[i-1],mid=(prev.x+x)/2; if(easy||rand()>.15+.25*d)pads.push({x:Math.round(mid-(easy?210:100+rand()*35)),y:550+Math.round(rand()*28),w:easy?420:Math.round(210+rand()*110),h:22});if(!easy&&n>4&&i%3===1&&rand()<.35+d*.4)walls.push({x:Math.round(mid-25),y:0,w:50,h:Math.round(65+rand()*85)});if(!easy&&n>9&&i%4===2&&rand()<.45)walls.push({x:Math.round(mid-24),y:540+Math.round(rand()*40),w:48,h:180});}x+=easy?320+rand()*55:300+rand()*(100+90*d);}
 pads.unshift({x:0,y:555,w:easy?360:260,h:22});pads.push({x:anchors[count-1].x+45,y:555,w:330,h:22});
 return {n,variant,anchors,pads,walls,goal:Math.round(anchors[count-1].x+310),name:easy?'リズム回廊':['空中回廊','スカイライン','バウンド峡谷','流星トンネル','フックの森','風の谷'][Math.floor(rand()*6)],hue:Math.floor(rand()*360)};
}
function spawn(){return {x:70,y:365,vx:330,vy:-150,hook:-1,length:0,held:false,last:-1,age:0,t:0,peak:0,hits:0,links:0,done:false,dead:false,event:'',cool:0}}
function target(p,s){let best=-1,score=Infinity;for(let i=0;i<s.anchors.length;i++){const a=s.anchors[i],dx=a.x-p.x,dy=a.y-p.y,d=Math.hypot(dx,dy);if(d<MIN||d>MAX||dy>25||i===p.last||dx< -125)continue;const v=d+Math.max(0,-dx)*2.6+Math.max(0,35-dx)*1.1;if(v<score){score=v;best=i}}return best}
function input(p,s,hold){if(hold===p.held)return;p.held=hold;if(!hold&&p.hook>=0){p.last=p.hook;p.hook=-1;p.event='release';p.cool=.055;}if(!hold&&p.hook<0)p.cool=Math.max(p.cool,.055);}
function attach(p,s){const i=target(p,s);if(i<0)return;const a=s.anchors[i];p.hook=i;p.length=Math.hypot(p.x-a.x,p.y-a.y);p.age=0;p.links++;p.event='hook';}
function step(p,s,dt=DT,fast=false){
 if(p.done||p.dead)return;p.t+=dt;p.event='';p.cool=Math.max(0,p.cool-dt);if(p.held&&p.hook<0&&p.cool<=0)attach(p,s);
 const ox=p.x,oy=p.y;p.vy+=G*dt;
 if(p.hook>=0){const a=s.anchors[p.hook],dx=p.x-a.x,dy=p.y-a.y,l=Math.hypot(dx,dy)||1; // mild forward swing assist only along the tangent
 const tx=dy/l,ty=-dx/l; const push=(fast?300:180)*Math.max(0,tx);p.vx+=tx*push*dt;p.vy+=ty*push*dt;p.age+=dt;}
 const limit=fast?1650:1180,v=Math.hypot(p.vx,p.vy);if(v>limit){p.vx*=limit/v;p.vy*=limit/v;}
 p.x+=p.vx*dt;p.y+=p.vy*dt;
 if(p.hook>=0){const a=s.anchors[p.hook],dx=p.x-a.x,dy=p.y-a.y,l=Math.hypot(dx,dy)||1;if(l>p.length){const nx=dx/l,ny=dy/l;p.x=a.x+nx*p.length;p.y=a.y+ny*p.length;const radial=p.vx*nx+p.vy*ny;if(radial>0){p.vx-=radial*nx;p.vy-=radial*ny}}}
 if(p.y<R){p.y=R;p.vy=Math.abs(p.vy)*.68;}if(p.x<R){p.x=R;p.vx=Math.abs(p.vx)*.8;}
 for(const b of s.pads){if(oy+R<=b.y+1&&p.y+R>=b.y&&p.vy>0&&p.x+R>b.x&&p.x-R<b.x+b.w){p.y=b.y-R;p.vy=-Math.min(1000,Math.max(680,Math.abs(p.vy)*1.12));p.vx=Math.max(p.vx,245);p.hits++;p.event='bounce';if(p.hook>=0){p.last=p.hook;p.hook=-1;p.cool=.1;}p.last=-1;break}}
 for(const b of s.walls){const nx=clamp(p.x,b.x,b.x+b.w),ny=clamp(p.y,b.y,b.y+b.h),dx=p.x-nx,dy=p.y-ny,l=Math.hypot(dx,dy);if(l<R){let ax,ay,depth;if(l>.0001){ax=dx/l;ay=dy/l;depth=R-l;}else{const d=[p.x-b.x,b.x+b.w-p.x,p.y-b.y,b.y+b.h-p.y],k=d.indexOf(Math.min(...d));[ax,ay]=[[-1,0],[1,0],[0,-1],[0,1]][k];depth=R+d[k];}p.x+=ax*(depth+.01);p.y+=ay*(depth+.01);const speed=p.vx*ax+p.vy*ay;if(speed<0){p.vx-=1.65*speed*ax;p.vy-=1.65*speed*ay}if(p.hook>=0){p.last=p.hook;p.hook=-1;p.cool=.12;}p.event='wall';}}
 if(p.last>=0&&Math.abs(p.x-s.anchors[p.last].x)>MAX)p.last=-1;
 p.peak=Math.max(p.peak,Math.hypot(p.vx,p.vy));
 if(p.x>=s.goal&&p.y<650)p.done=true;if(p.y>755||p.t>180||!Number.isFinite(p.x))p.dead=true;
}
function pilot(p,s,style=0){if(p.hook>=0){const a=s.anchors[p.hook];return !((p.x>a.x+([30,65,110,-15,150][style%5])&&p.vy< -35&&p.vx>120)||(p.age>1.55&&p.vx<120)||(p.x>a.x&&p.vx<35));}if(p.held)return false;let i=target(p,s);if(i<0)return false;const a=s.anchors[i],dx=a.x-p.x;return dx> (style===3? -30:40) && (p.y>a.y+45||p.vy>40);}
function solve(s,fast=false){for(let style=0;style<5;style++){let p=spawn();for(let k=0;k<3600&&!p.done&&!p.dead;k++){input(p,s,pilot(p,s,style));step(p,s,DT,fast);}if(p.done)return {style,time:p.t,links:p.links,hits:p.hits};}return null}
function generate(n,fast=false){n=clamp(Math.floor(Number(n)||1),1,Number.MAX_SAFE_INTEGER);for(let i=0;i<12;i++){const s=layout(n,i);const solution=solve(s,fast);if(solution){s.solution=solution;return s}}for(let i=0;i<48;i++){const s=layout(n,i,true);const solution=solve(s,fast);if(solution){s.solution=solution;return s}}for(let i=0;i<64;i++){const s=layout(n>100?n-i-1:n+i+1,i,true);const solution=solve(s,fast);if(solution){s.n=n;s.solution=solution;return s}}throw new Error('No validated stage '+n)}
return {DT,G,R,MAX,clamp,layout,spawn,target,input,step,pilot,solve,generate}
})();
