'use strict';
(()=>{
const W=600,H=820,R=11,DT=1/240,GRAV=560,MAX=1800,LANE=563;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), hypot=Math.hypot;
const colors=['#f5c659','#78d6ac','#71c9f2','#f28b97','#bca4f2','#e8a86b','#f7e6b5','#9ac9d4','#a8d47a'];
const families=['縁日','銀行ショット','からくり','上級'];
const names=['扇の縁日','寄せ道','金の大当たり','格子ビンゴ','斜め返し','S字の川','二段バンク','外壁の奥穴','回転扉','時の門','ゆらゆら橋','切替レバー','連続ゲート','深い谷','釘の迷宮','決勝大会'];
const desc=['扇形の釘で広がる','左右の道を使う','中央の高得点を狙う','縦横斜めをそろえる','斜め板に当てて曲がる','S字の壁を抜ける','二段の反射を読む','外壁を回って奥へ','回る仕切りを読む','門が開く瞬間を狙う','玉の重さで橋が動く','当てて道を切り替える','狭いゲートを連続突破','谷が左右に分岐','多数の釘をかわす','複数の狙い道で勝負'];
const rules=[['点取り','10球の合計点','点'],['ビンゴ','3×3の縦・横・斜め','ライン'],['光る穴','指定の穴を順番に','成功'],['全種類制覇','違う色の穴を集める','種類'],['釘コンボ','別々の釘×入球で加点','点'],['ぴったり得点','目標点との差を小さく','点差'],['タイムアタック','時間内に何球でも発射','点'],['連鎖入賞','鍵の穴→6秒だけ開く金の穴・連続入球で倍率UP','点']];
const supported=[[0,3,4],[0,2,5],[0,4,5],[0,1,3],[0,4,5],[0,4,5],[0,4,5],[0,2,3],[0,2,4],[0,2,5],[0,3,4],[0,2,3],[0,4,5],[0,4,5],[0,4,5],[0,1,2,3,4,5]];
for(const modes of supported)modes.push(7);
const unlock=[0,0,1,0,0,1,2,3,0,2,3,4,1,3,5,6];
const holesGrid=()=>[0,1,2].flatMap(row=>[0,1,2].map(col=>[128+col*136,275+row*190,([10,20,10,30,50,30,10,20,10])[row*3+col]]));
function makeBoard(id){let p=[],w=[],holes=[],m=[];const peg=(x,y,r=6)=>p.push({x,y,r,id:p.length});const wall=(x,y,X,Y,th=6)=>w.push({x,y,X,Y,th});const row=(y,xs,r=6)=>xs.forEach(x=>peg(x,y,r));const grid=(ys,xs)=>ys.forEach((y,i)=>row(y,xs.map(x=>x+(i%2?24:0)).filter(x=>x<505)));const hole=(x,y,value,r)=>holes.push({x,y,value,r:r??(value>=50?22:value>=30?25:value>=20?28:34),id:holes.length,color:colors[holes.length%9]});
// The launch lane and curved crown are physical capsule walls, not a scripted transfer.
wall(536,150,536,806,7);wall(28,36,28,790,8);wall(587,98,587,808,8);wall(28,36,456,25,8);wall(456,25,520,38,8);wall(520,38,563,66,8);wall(563,66,587,98,8);
if(id===-1){peg(170,150,13);hole(300,560,10,90);hole(120,710,10,48);hole(470,710,10,48);return {id,p,w,holes,m,theme:0,goal:100};}
const common=()=>{hole(105,340,20);hole(445,340,20);hole(275,460,50);hole(100,645,10);hole(275,690,30);hole(455,645,10);};
switch(id){case 0:for(let i=0;i<5;i++)row(175+i*79,Array.from({length:i+3},(_,k)=>275+(k-(i+2)/2)*(95-i*6)));common();break;
case 1:row(180,[145,275,405]);row(350,[180,365]);row(510,[120,275,430]);wall(60,240,185,315);wall(490,240,365,315);wall(180,410,70,505);wall(365,410,480,505);hole(190,160,20);hole(465,365,20);hole(275,290,50);hole(125,650,10);hole(425,650,10);hole(275,725,30);break;
case 2:row(165,[100,175,275,375,450]);row(285,[140,240,310,410]);row(510,[110,210,340,440]);wall(80,350,220,415);wall(470,350,330,415);hole(275,430,80,21);hole(110,430,20);hole(440,430,20);hole(145,690,10);hole(275,690,30);hole(405,690,10);break;
case 3:[220,470,720].forEach((y,row)=>[135,275,415].forEach((x,col)=>hole(x,y,([10,20,10,30,50,30,10,20,10])[row*3+col])));peg(275,180);peg(75,375);peg(475,375);peg(275,565);break;
case 4:wall(45,220,275,315);wall(500,340,295,410);wall(60,530,245,595);row(170,[150,350,455]);row(470,[110,250,430]);hole(430,260,30);hole(125,390,20);hole(190,160,50);hole(365,335,10);hole(280,720,20);hole(455,710,10);break;
case 5:wall(45,180,365,240);wall(365,240,435,300);wall(505,380,195,440);wall(195,440,115,500);wall(45,595,350,650);row(140,[200,400]);row(520,[250,420]);hole(455,205,30);hole(100,320,20);hole(285,370,50);hole(465,335,30);hole(265,160,10);hole(365,185,10);break;
case 6:wall(55,240,250,330);wall(500,240,320,330);wall(90,495,220,420);wall(460,495,325,420);row(155,[110,275,435]);row(360,[120,275,440]);row(580,[140,275,410]);hole(275,370,50);hole(80,420,30);hole(470,420,30);hole(140,690,10);hole(275,710,20);hole(410,690,10);break;
case 7:wall(105,190,430,190);wall(105,190,145,350);wall(430,190,395,350);wall(145,350,265,430);wall(395,350,285,430);row(110,[160,275,395]);row(545,[105,210,340,445]);hole(275,145,70,24);hole(75,435,20);hole(475,435,20);hole(150,690,10);hole(90,310,30);hole(400,690,10);break;
case 8:row(160,[110,220,330,440]);m.push({type:'spin',x:275,y:355,len:130,angle:.3});row(535,[100,215,335,450]);common();break;
case 9:wall(40,285,165,285);wall(385,285,520,285);m.push({type:'gate',x:275,y:285,len:108,angle:0});row(180,[100,260,440]);row(490,[105,215,335,445]);hole(275,395,50);hole(95,365,20);hole(455,365,20);hole(125,680,10);hole(275,710,30);hole(425,680,10);break;
case 10:row(170,[100,210,340,450]);m.push({type:'bridge',x:275,y:365,len:158,angle:0,omega:0});row(535,[105,220,330,445]);hole(90,440,20);hole(460,440,20);hole(275,505,50);hole(120,690,10);hole(275,710,30);hole(430,690,10);break;
case 11:row(165,[95,210,340,455]);m.push({type:'lever',x:275,y:320,len:130,angle:.55,state:0});wall(55,430,180,500);wall(495,430,370,500);row(565,[105,275,445]);hole(110,390,20);hole(440,390,20);hole(275,465,50);hole(125,685,10);hole(275,710,30);hole(425,685,10);break;
case 12:wall(40,215,238,215);wall(306,215,520,215);wall(40,405,108,405);wall(172,405,520,405);wall(40,585,388,585);wall(453,585,520,585);row(140,[110,275,440]);row(310,[80,220,370,470]);row(500,[120,275,430]);hole(275,285,50);hole(140,465,30);hole(420,660,50);hole(165,160,10);hole(315,360,20);break;
case 13:wall(50,225,235,385);wall(500,225,315,385);wall(275,390,175,560);wall(275,390,375,560);row(175,[110,220,330,440]);row(480,[105,445]);row(650,[220,330]);hole(115,600,30);hole(435,600,30);hole(290,335,50);hole(80,735,10);hole(140,210,20);hole(470,735,10);break;
case 14:grid([150,220,290,360,430,500,570,640,710],[66,148,230,312,394,476]);hole(115,315,30,23);hole(410,385,30,23);hole(275,525,70,21);hole(100,755,10);hole(275,755,20);hole(450,755,10);break;
case 15:holesGrid().forEach(v=>hole(...v));grid([165,350,535,720],[65,195,335,465]);wall(35,235,83,270);wall(515,425,472,465);wall(35,615,83,650);m.push({type:'spin',x:275,y:370,len:54,angle:.4});break;
}
// Keep hole mouths clear of pegs; preserve peg ids across the run.
p=p.filter(q=>holes.every(h=>hypot(q.x-h.x,q.y-h.y)>h.r+q.r+R*.65));return {id,p,w,holes,m,theme:Math.floor(id/4),goal:100+id%4*20};}
function dynamic(m,t){const x=m.x,y=m.y;if(m.type==='spin')m.angle=.3+t*.55;if(m.type==='gate'){const gap=clamp((Math.sin(t*1.65)+.24)*1.25,0,1)*m.len;return [{x:x-m.len,y,X:x-gap,Y:y,th:7,m},{x:x+gap,y,X:x+m.len,Y:y,th:7,m}].filter(s=>Math.abs(s.X-s.x)>3);}if(m.type==='bridge'){m.omega+=(-5*m.angle-2.7*m.omega)*DT;m.angle=clamp(m.angle+m.omega*DT,-.58,.58);return [];}if(m.type==='lever')m.angle+=((m.state?-.55:.55)-m.angle)*Math.min(1,DT*9);const dx=Math.cos(m.angle)*m.len,dy=Math.sin(m.angle)*m.len;return [{x:x-dx,y:y-dy,X:x+dx,Y:y+dy,th:7,m}];}
const TIMES=[30,60,120],LIVE_LIMIT=18;
function createRun(id,mode,duration=60){const board=makeBoard(id);if(mode===1&&id===3){for(const h of board.holes)h.r=35;board.p=board.p.filter(q=>board.holes.every(h=>hypot(q.x-h.x,q.y-h.y)>h.r+q.r+R*.65));}const limit=mode===6?(TIMES.includes(duration)?duration:60):0;return {board,mode,duration:limit,remaining:limit,started:false,aim:null,n:0,sum:0,target:0,filled:new Set(),log:[],balls:[],get ball(){return this.balls[0]??null;},t:0,phase:'ready',result:null,nextId:0,chain:0,lastHit:-Infinity,maxChain:0,gateUntil:0};}
// Reserve each launched ball until its outcome. Weak returns release the reservation.
function canFire(s){return (s.duration?s.remaining>0&&s.balls.length<LIVE_LIMIT:s.n+s.balls.length<10)&&(s.board.id!==-1||!s.balls.length)&&!s.balls.some(b=>!b.hole&&b.x>525&&b.y>680);}
function syncPhase(s){s.phase=(s.duration?s.started&&s.remaining<=0:s.n===10)&&s.balls.length===0?'done':canFire(s)?'ready':'rolling';}
function advanceClock(s,dt){if(s.duration&&s.started&&s.remaining>0){s.remaining=Math.max(0,s.remaining-Math.max(0,dt));if(s.remaining<1e-7)s.remaining=0;syncPhase(s);}}
function fire(s,power){if(!canFire(s))return false;const p=clamp(power,0,1);if(p<.015)return false;s.started=true;s.balls.push({id:++s.nextId,x:LANE,y:758,vx:0,vy:-(290+1510*p),entered:false,age:0,still:0,hit:new Set(),power:p,drop:0,hole:null});syncPhase(s);return true;}
function bounce(b,x,y,r,e){let dx=b.x-x,dy=b.y-y,d=hypot(dx,dy);if(d>=r)return 0;if(d<.00001){dx=1;dy=0;d=1;}const nx=dx/d,ny=dy/d,over=r-d+.05;b.x+=nx*over;b.y+=ny*over;const vn=b.vx*nx+b.vy*ny;if(vn>=0)return 0;b.vx-=(1+e)*vn*nx;b.vy-=(1+e)*vn*ny;return -vn;}
function wallHit(b,s){const dx=s.X-s.x,dy=s.Y-s.y,len=dx*dx+dy*dy;const u=len?clamp(((b.x-s.x)*dx+(b.y-s.y)*dy)/len,0,1):0;return bounce(b,s.x+dx*u,s.y+dy*u,R+s.th,.72);}
const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const bingo=s=>lines.filter(a=>a.every(i=>s.filled.has(i))).length;
const gateId=s=>s.board.holes.length-1;
const gateOpen=s=>s.mode!==7||s.t<s.gateUntil;
const chainMultiplier=s=>Math.min(5,1+Math.floor(s.chain/2));
function finish(s,b,h,emit){const i=s.balls.indexOf(b);if(i<0)return;s.balls.splice(i,1);if(!b.entered){syncPhase(s);emit('weak',b);return;}s.n++;let value=0;if(h){value=h.value;if(s.mode===4)value+=b.hit.size*5;s.filled.add(h.id);if(s.mode===2&&h.id===targetId(s))s.target++;s.chain=s.t-s.lastHit<=3.2?s.chain+1:1;s.lastHit=s.t;s.maxChain=Math.max(s.maxChain,s.chain);if(s.mode===7){value*=chainMultiplier(s);if(h.id===gateId(s)){value*=2;s.gateUntil=0;}if(h.id===0){s.gateUntil=s.t+6;emit('gate',b,h);}}s.sum+=value;}else{s.chain=0;s.lastHit=-Infinity;}s.log.push({hole:h?h.id:-1,value,hits:b.hit.size,id:b.id});syncPhase(s);emit(h?'hit':'miss',b,h,value);}
const targetId=s=>s.target%s.board.holes.length;
function metric(s){return s.mode===1?bingo(s):s.mode===2?s.target:s.mode===3?s.filled.size:s.mode===5?Math.abs(s.board.goal-s.sum):s.sum;}
function collideBalls(a,b,emit){const dx=b.x-a.x,dy=b.y-a.y,d=hypot(dx,dy);if(d>=2*R)return;const nx=d>1e-6?dx/d:1,ny=d>1e-6?dy/d:0,push=(2*R-d+.02)*.5;a.x-=nx*push;a.y-=ny*push;b.x+=nx*push;b.y+=ny*push;const vn=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(vn<0){const j=-vn*.91;a.vx-=j*nx;a.vy-=j*ny;b.vx+=j*nx;b.vy+=j*ny;if(-vn>70)emit('collision',a,b);}}
function step(s,emit=()=>{},clockDt=DT){advanceClock(s,clockDt);s.t+=DT;const dyn=s.board.m.flatMap(m=>dynamic(m,s.t));if(!s.balls.length)return;
for(const b of s.balls.slice()){if(b.hole){b.drop+=DT;b.x+=(b.hole.x-b.x)*DT*6;b.y+=(b.hole.y-b.y)*DT*6;if(b.drop>=.31)finish(s,b,b.hole,emit);continue;}
b.age+=DT;b.vy+=GRAV*DT;for(const m of s.board.m)if(m.type==='bridge'&&Math.abs(b.x-m.x)<m.len&&Math.abs(b.y-m.y)<36){m.omega=clamp(m.omega+(b.x-m.x)*.065*DT,-1.9,1.9);b.vx+=Math.sin(m.angle)*960*DT;}const drag=Math.exp(-.24*DT);b.vx*=drag;b.vy*=drag;const v=hypot(b.vx,b.vy);if(v>MAX){b.vx*=MAX/v;b.vy*=MAX/v;}b.x+=b.vx*DT;b.y+=b.vy*DT;
for(const a of s.board.w)if(wallHit(b,a)>80)emit('clack');for(const a of dyn){const impact=wallHit(b,a);if(impact>35){emit('clack');const m=a.m;if(m.type==='lever'&&s.t-(m.last??-10)>.45){m.last=s.t;m.state=1-m.state;}}}
for(const q of s.board.p){const impact=bounce(b,q.x,q.y,R+q.r,.73);if(impact>8){const fresh=!b.hit.has(q.id);b.hit.add(q.id);q.flash=s.t+.16;if(fresh)emit('peg',b,q);else if(impact>60)emit('clack');}}
}
for(let i=0;i<s.balls.length;i++)for(let j=i+1;j<s.balls.length;j++){const a=s.balls[i],b=s.balls[j];if(!a.hole&&!b.hole)collideBalls(a,b,emit);}
for(const b of s.balls.slice()){if(b.hole)continue;
if(!b.entered&&b.x<522&&b.y<151){b.entered=true;emit('entered',b);}if(!b.entered&&b.y>=780&&b.vy>0){finish(s,b,null,emit);continue;}
if(b.entered){for(const h of s.board.holes){if(s.mode===7&&h.id===gateId(s)&&!gateOpen(s)){if(bounce(b,h.x,h.y,h.r+R,.55)>60)emit('clack');continue;}const d=hypot(b.x-h.x,b.y-h.y);if(d<h.r-R*.58&&hypot(b.vx,b.vy)<1050){b.hole=h;b.drop=0;emit('fall',b,h);break;}}if(b.hole)continue;if(b.y>800||b.x<7||b.x>595||b.y<0){finish(s,b,null,emit);continue;}}
b.still=hypot(b.vx,b.vy)<22?b.still+DT:0;if(b.age>22||b.still>2.5)finish(s,b,null,emit);
}syncPhase(s);
}
// Reference ranges calibrated offline by launching real simulated marbles.
const aimTable={"0:0":[[61.5,74.5,68],[46,46,46],[47.5,48,48],[85,85.5,85.5],[49.5,49.5,49.5],[55.5,55.5,55.5]],"1:0":[[64.5,92.5,78.5],[48,48,48],[46.5,47.5,47],[46,46,46],[57.5,57.5,57.5],[62.6,62.7,62.7]],"2:0":[[46.5,48,47.5],[58.5,58.5,58.5],[69.5,69.5,69.5],[56,56,56],[55,55,55],[96,96.5,96.5]],"3:0":[[55.5,57,56.5],[51,52,51.5],[47,48,47.5],[52.5,52.5,52.5],[81.5,91,86.5],[46,46,46],[50,50.5,50.5],[61.5,65.5,63.5],[77.5,81,79.5]],"3:1":[[55,57,56],[51,52.5,52],[47,48,47.5],[58,58.5,58.5],[77.5,96,87],[46,46.5,46.5],[50,50.5,50.5],[59,67,63],[54.5,54.5,54.5]],"4:0":[[46.5,47,47],[52.5,52.5,52.5],[68,92.5,80.5],[58.5,65.5,62],[49.2,49.2,49.2],[47.5,47.5,47.5]],"5:0":[[46.5,47,47],null,[47.5,47.5,47.5],[45.5,46,46],[51,55,53],[67,67.5,67.5]],"6:0":[[64,66.5,65.5],[62.5,62.5,62.5],[46.5,46.5,46.5],[61.5,62,62],[56.8,56.8,56.8],[51.5,52,52]],"7:0":[[71,74,72.5],[91.5,92,92],[56.5,57,57],[68.5,69,69],[61,64,62.5],[45.5,46,46]],"8:0":[[63,74.5,69],[45.5,46,46],[83.5,93.5,88.5],[58.5,59,59],[55.5,55.5,55.5],[94,99,96.5]],"9:0":[[90,91.5,91],[58.9,58.9,58.9],[79.3,79.5,79.4],[70.5,71.5,71],[50,51,50.5],[79.5,80,80]],"10:0":[[53,54,53.5],[45.5,45.5,45.5],[77,83.5,80.5],[55,55.5,55.5],[47.5,48,48],[50.5,50.5,50.5]],"11:0":[[57.5,58.5,58],[48,48.5,48.5],[83.5,92.5,88],[71.5,71.5,71.5],[66,66.5,66.5],[64,64.5,64.5]],"12:0":[[53.5,54,54],[50,50,50],[45.5,45.5,45.5],[62,93,77.5],[52,53,52.5]],"13:0":[[52,52.5,52.5],[45.5,46,46],[73.5,75.5,74.5],[49.9,49.9,49.9],[90,100,95],[53,53,53]],"14:0":[[70.5,71.5,71],[63,63.5,63.5],[56,56.5,56.5],[53.5,53.5,53.5],[49.5,50,50],[79.5,80,80]],"15:0":[[90,100,95],[62.5,69,66],[47,48,47.5],[52,52.5,52.5],[54,54,54],[46.5,46.5,46.5],[53.5,53.5,53.5],[56.5,56.5,56.5],[45.5,46,46]]};
function hintFor(s,id){return aimTable[s.board.id+':'+(s.mode===1&&s.board.id===3?1:0)]?.[id]??null;}
function aimFor(s){if(s.board.id<0)return null;if(s.mode===2)return s.board.holes[targetId(s)];if(s.aim!==null)return s.board.holes[s.aim]??null;let hs=s.board.holes.filter(h=>(s.mode!==7||h.id!==gateId(s)||gateOpen(s))&&(s.mode!==1&&s.mode!==3||!s.filled.has(h.id)));if(!hs.length)hs=s.board.holes;const score=h=>{const a=hintFor(s,h.id),reach=a?40+Math.min(20,(a[1]-a[0])*7):-100;let v=h.value;if(s.mode===1)v=lines.filter(l=>l.includes(h.id)).reduce((n,l)=>n+Math.pow(l.filter(i=>s.filled.has(i)).length+1,2)*8,0);if(s.mode===3)v=0;if(s.mode===5)v=70-Math.abs(s.board.goal-s.sum-h.value);return v+reach;};return hs.slice().sort((a,b)=>score(b)-score(a))[0];}
function bestKey(s){return s.board.id+':'+s.mode+(s.duration?':'+s.duration:'');}
// Expose the pure physics to the regression runner, not the player's controls.
if(typeof document==='undefined'){module.exports={makeBoard,createRun,fire,step,metric,bingo,unlock,supported,targetId,DT,canFire,collideBalls,advanceClock,hintFor,aimFor,bestKey,LIVE_LIMIT,gateOpen,gateId,chainMultiplier};return;}
const $=x=>document.getElementById(x),storeKey='smart-ball:v1';
const defaults=()=>({plays:0,best:{},trained:false,seen:{},sound:true});
const isRecord=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
function readSave(){
 const stored=JSON.parse(localStorage.getItem(storeKey)||'null');
 if(stored===null)return defaults();
 if(!isRecord(stored))throw Error('Invalid Smart Ball save');
 const data={...defaults(),...stored};
 data.best=isRecord(data.best)?data.best:{};
 data.seen=isRecord(data.seen)?data.seen:{};
 return data;
}
let saved=defaults();
function refreshSave(){try{saved=readSave();}catch{}}
function paintSound(){$('sound').textContent='音 '+(saved.sound?'ON':'OFF');}
function updateSave(change){
 try{
  saved=readSave();const next={...saved,best:{...saved.best},seen:{...saved.seen}};
  change(next);localStorage.setItem(storeKey,JSON.stringify(next));saved=next;return true;
 }catch{return false;}
}
refreshSave();
const board=$('board'),ctx=board.getContext('2d',{alpha:false});let active=null,family=0,selected=0,training=-1,trainingStage=0,guideMode=false,drag=null,power=0,scale=1,offX=0,offY=0,last=performance.now(),acc=0,noticeUntil=0,audio=null,lastSound=0,visible='menu',effects=[],nextBeat=0,beat=0,lastHud=-1;const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches??false;
const palette=[['#e1ad69','#783e27','#b83932','#ffda83'],['#61aaa8','#185667','#257a8c','#baffec'],['#a995cf','#473565','#7650a3','#f6ceff'],['#80ad72','#325642','#49794d','#f1ec98']];
function P(x,y,z=0){const k=.77+.24*y/H;return [350+(x-300)*k,53+y*.82-z*(.83+.12*y/H)];}
function poly(c,pts,fill,stroke,width=1){c.beginPath();pts.forEach((v,i)=>{const [x,y]=P(...v);i?c.lineTo(x,y):c.moveTo(x,y);});c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}}
function circle(c,x,y,r,z,fill,stroke,width=1){let q=P(x,y,z),k=.77+.24*y/H;c.beginPath();c.ellipse(q[0],q[1],r*k,r*.82,0,0,Math.PI*2);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}}
function label(c,x,y,z,t,col,size=15){const a=P(x,y,z);c.font='bold '+size+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillStyle=col;c.fillText(t,...a);}
function segment(c,s,theme){const {x,y,X,Y,th}=s,d=hypot(X-x,Y-y)||1,nx=-(Y-y)/d*th,ny=(X-x)/d*th,h=s.m?20:25;const a=[x+nx,y+ny],b=[X+nx,Y+ny],d1=[X-nx,Y-ny],e=[x-nx,y-ny];poly(c,[[...a,0],[...b,0],[...b,h],[...a,h]],theme[1]);poly(c,[[...b,0],[...d1,0],[...d1,h],[...b,h]],theme[2]);poly(c,[[...a,h],[...b,h],[...d1,h],[...e,h]],s.m?'#e0c081':theme[2],theme[3],1.2);}
function marble(c,x,y,z=R,alpha=1,shrink=1){const a=P(x,y,z),r=R*(.77+.24*y/H)*shrink;c.save();c.globalAlpha=alpha;circle(c,x+3,y+5,R*1.05,0,'#10100b66');const g=c.createRadialGradient(a[0]-r*.35,a[1]-r*.42,1,a[0],a[1],r);g.addColorStop(0,'#fff');g.addColorStop(.37,'#f8f8ed');g.addColorStop(.73,'#afcbd0');g.addColorStop(1,'#5a757e');c.beginPath();c.arc(...a,r,0,Math.PI*2);c.fillStyle=g;c.fill();c.restore();}
function spring(c,p){let q=P(LANE,766+p*42,13);const top=P(LANE,776+p*21,13),bottom=P(LANE,809+p*22,13);c.strokeStyle='#312619';c.lineWidth=9;c.beginPath();c.moveTo(...top);c.lineTo(...bottom);c.stroke();c.strokeStyle='#f7d59a';c.lineWidth=2.6;c.beginPath();for(let i=0;i<17;i++){let y=776+p*21+i*(32+p)/16;let v=P(LANE+(i%2?9:-9),y,13);i?c.lineTo(...v):c.moveTo(...v);}c.stroke();circle(c,LANE,804+p*20,16,15,'#d8ae62','#ffedb3',2);circle(c,LANE,804+p*20,9,18,'#a96935');return q;}
function render(c,s,mini=false){const b=s.board,t=s.t,theme=palette[b.theme];c.fillStyle='#0b2024';c.fillRect(0,0,700,780);const g=c.createLinearGradient(0,0,0,780);g.addColorStop(0,'#3d777c');g.addColorStop(.48,'#1d4f5d');g.addColorStop(1,'#153141');c.fillStyle=g;c.fillRect(0,0,700,780);poly(c,[[12,20,-20],[594,20,-20],[594,831,-20],[12,831,-20]],'#0009');poly(c,[[12,17,0],[594,17,0],[594,826,0],[12,826,0]],theme[1],theme[3],3);poly(c,[[24,29,1],[581,29,1],[581,814,1],[24,814,1]],theme[0],theme[3],2);for(let i=0;i<23;i++){let x=28+i*24;poly(c,[[x,34,1.2],[x+5,34,1.2],[x+5,809,1.2],[x,809,1.2]],i%3?'#ffffff08':'#23180c13');}poly(c,[[539,145,2],[579,145,2],[579,810,2],[539,810,2]],'#553f2869',theme[3]);for(let i=0;i<18;i++){const yy=64+i*42;for(const xx of [17,594]){const bright=mini?.78:.72+.22*Math.sin(i*.7-t*3);const hue=(i*28+(s.chain>=3?t*40:0))%360;c.save();c.globalAlpha=bright;circle(c,xx,yy,7,5,'hsl('+hue+' 95% 70%)','#fff6c8',1);c.restore();}}label(c,285,89,1,b.id<0?'練 習':names[b.id],'#fff5d1',27);label(c,285,119,1,(s.duration?'TIME ATTACK  ·  ':'TEN BALL  ·  ')+(b.id<0?'TRAINING':'No. '+String(b.id+1).padStart(2,'0')),'#ffeed4a0',12);
const aim=mini?null:aimFor(s);
for(const h of b.holes){const selected=aim?.id===h.id||(!mini&&b.id===-1&&trainingStage===2&&h.id===0);const filled=s.filled.has(h.id)&&(s.mode===1||s.mode===3);const lastIn=!mini&&s.log.length&&s.log[s.log.length-1].hole===h.id&&t-s.lastHit<.95;
if(selected||lastIn){const glow=selected?.65+.2*Math.sin(t*4):.55; c.save();c.globalAlpha=glow;circle(c,h.x,h.y,h.r+10,1,'#fff4a0');c.restore();circle(c,h.x,h.y,h.r+6,1,'#fff0a3',selected?'#fffdf0':h.color,2);}
circle(c,h.x,h.y,h.r+3,1,theme[1],h.color,4);circle(c,h.x,h.y,h.r,1,'#12212c',h.color,2);circle(c,h.x,h.y+4,h.r*.76,1,'#08111d');if(filled)circle(c,h.x,h.y,h.r*.65,2,'#96efa3');label(c,h.x,h.y,2,filled?'✓':s.mode===1?String(h.id+1):String(h.value),filled?'#183c2a':'#fffdf1',Math.max(17,Math.min(34,h.r*.82)));
if(s.mode===7){if(h.id===0)label(c,h.x,h.y-h.r-14,2,'鍵 → 金の穴','#fff0a3',12);if(h.id===gateId(s)){if(!gateOpen(s))poly(c,[[h.x-h.r,h.y-6,3],[h.x+h.r,h.y-6,3],[h.x+h.r,h.y+6,3],[h.x-h.r,h.y+6,3]],'#bca789','#fff1c4',2);label(c,h.x,h.y-h.r-15,2,gateOpen(s)?'OPEN '+Math.ceil(s.gateUntil-s.t)+'秒・2倍':'鍵で開く','#ffe198',12);}}
if(selected&&!mini){const p=P(h.x,h.y-h.r-13,1);c.font='950 13px system-ui';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#513719';c.strokeText('▼ 狙い',...p);c.fillStyle='#fff4a1';c.fillText('▼ 狙い',...p);}
}
const objects=b.w.map(s=>({y:Math.max(s.y,s.Y),draw:()=>segment(c,s,theme)}));for(const m of b.m){let ds;if(m.type==='bridge'){const l=m.len,z=20,k=Math.sin(m.angle)*.32,zz=x=>z-(x-m.x)*k;const a=m.x-l,f=m.x+l,y=m.y;objects.push({y:y+36,draw:()=>{poly(c,[[a,y-36,0],[f,y-36,0],[f,y+36,0],[a,y+36,0]],'#0005');poly(c,[[a,y-36,zz(a)],[f,y-36,zz(f)],[f,y+36,zz(f)],[a,y+36,zz(a)]],'#d2a764','#fff0ba',2);poly(c,[[a,y+36,zz(a)-8],[f,y+36,zz(f)-8],[f,y+36,zz(f)],[a,y+36,zz(a)]],'#694a28');for(let x=a+25;x<f;x+=25){poly(c,[[x,y-34,zz(x)+.3],[x+2,y-34,zz(x)+.3],[x+2,y+34,zz(x)+.3],[x,y+34,zz(x)+.3]],'#734c32');}circle(c,m.x,y+44,8,8,'#d1b589','#ffe5a0');}});continue;}if(m.type==='gate'){const gap=clamp((Math.sin(t*1.65)+.24)*1.25,0,1)*m.len;ds=[{x:m.x-m.len,y:m.y,X:m.x-gap,Y:m.y,th:7,m},{x:m.x+gap,y:m.y,X:m.x+m.len,Y:m.y,th:7,m}].filter(a=>Math.abs(a.X-a.x)>3);}else{const dx=Math.cos(m.angle)*m.len,dy=Math.sin(m.angle)*m.len;ds=[{x:m.x-dx,y:m.y-dy,X:m.x+dx,Y:m.y+dy,th:7,m}];}for(const a of ds)objects.push({y:Math.max(a.y,a.Y),draw:()=>segment(c,a,theme)});}
for(const q of b.p)objects.push({y:q.y,draw:()=>{circle(c,q.x+3,q.y+6,q.r*1.4,0,'#0005');const a=P(q.x,q.y,0),d=P(q.x,q.y,20),r=q.r*(.77+.24*q.y/H);const g=c.createLinearGradient(d[0]-r,0,d[0]+r,0);g.addColorStop(0,'#70491d');g.addColorStop(.38,'#f9d78b');g.addColorStop(.72,'#bd8439');g.addColorStop(1,'#6b451e');c.fillStyle=g;c.fillRect(d[0]-r,d[1],r*2,a[1]-d[1]);circle(c,q.x,q.y,q.r,20,q.flash>t||!mini&&guideMode&&s.mode===4&&s.n===0?'#fffbe2':'#f3d28b','#9b642b',1);}});
for(const a of s.balls){const bridge=b.m.find(m=>m.type==='bridge'&&Math.abs(a.x-m.x)<m.len&&Math.abs(a.y-m.y)<36),lift=bridge?Math.max(0,20-(a.x-bridge.x)*Math.sin(bridge.angle)*.32)*clamp((36-Math.abs(a.y-bridge.y))/12,0,1):0;objects.push({y:bridge?bridge.y+37:a.y,draw:()=>marble(c,a.x,a.y,a.hole?R*(1-a.drop/.31):R+lift,a.hole?1-a.drop/.4:1,a.hole?Math.max(.15,1-a.drop/.38):1)});}objects.sort((a,b)=>a.y-b.y).forEach(o=>o.draw());spring(c,mini?0:power);if(canFire(s))marble(c,LANE,758+(mini?0:power*18));label(c,563,700,3,canFire(s)?'PULL':'WAIT',canFire(s)?'#ffedba':'#c1b6a0',10);if(!mini)drawEffects(c,s);if(!mini&&training>=0&&s.phase==='ready'&&!drag){const a=P(LANE,799,20);c.save();c.globalAlpha=.55+.25*Math.sin(performance.now()/180);c.strokeStyle='#fff1a1';c.lineWidth=4;c.beginPath();c.arc(a[0],a[1],27,0,7);c.stroke();c.fillStyle='#fff1a1';c.font='26px system-ui';c.textAlign='center';c.fillText('☟',a[0]-29,a[1]-13+14*Math.sin(performance.now()/230));c.fillText('↓',a[0]-29,a[1]+24);c.restore();}}
function burst(s,x,y,color,value=0,kind='peg'){if(reduced)return;effects.push({x,y,color,value,kind,t:s.t});if(effects.length>64)effects.splice(0,effects.length-64);}
function drawEffects(c,s){effects=effects.filter(e=>s.t-e.t<(e.kind==='hit'?.95:.28));for(const e of effects){const a=s.t-e.t,l=e.kind==='hit'?.95:.28,k=a/l,pt=P(e.x,e.y,20);c.save();c.globalAlpha=Math.max(0,1-k);c.strokeStyle=e.color;c.lineWidth=e.kind==='hit'?5:2;c.beginPath();c.arc(pt[0],pt[1],(e.kind==='hit'?13:5)+k*(e.kind==='hit'?49:16),0,Math.PI*2);c.stroke();const n=e.kind==='hit'?Math.min(30,18+Math.floor(e.value/10)):5;for(let i=0;i<n;i++){const ang=i*Math.PI*2/n+e.x*.03,dist=8+k*(e.kind==='hit'?62:19);c.fillStyle=e.color;c.beginPath();c.arc(pt[0]+Math.cos(ang)*dist,pt[1]+Math.sin(ang)*dist-15*k,Math.max(1,(e.kind==='hit'?3.5:2)*(1-k)),0,Math.PI*2);c.fill();}if(e.kind==='hit'){c.globalAlpha=Math.min(1,(1-k)*2);c.font='950 36px system-ui';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#14211e';c.strokeText('+'+e.value,pt[0],pt[1]-25-42*k);c.fillStyle='#fff2b0';c.fillText('+'+e.value,pt[0],pt[1]-25-42*k);}c.restore();}}
function reward(title,detail){const el=$('reward');$('rewardTitle').textContent=title;$('rewardDetail').textContent=detail;el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop');}
function resize(){const r=board.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,1.7);if(!r.width||!r.height)return;board.width=Math.round(r.width*dpr);board.height=Math.round(r.height*dpr);scale=Math.min(board.width/700,board.height/780);offX=(board.width-700*scale)/2;offY=(board.height-780*scale)/2;}
function draw(){if(!active||visible!=='play')return;ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#20485a';ctx.fillRect(0,0,board.width,board.height);ctx.setTransform(scale,0,0,scale,offX,offY);render(ctx,active);}
function show(which){visible=which;for(const k of ['menu','rules','result','play'])$(k).hidden=k!==which;drag=null;power=0;effects=[];nextBeat=0;beat=0;lastHud=-1;$('reward').classList.remove('pop');$('boardWrap').classList.remove('celebrate');updateMeter();if(which==='play')requestAnimationFrame(resize);}
function aimDisplay(){if(!active||training>=0){$('aimBar').hidden=true;$('aimMark').hidden=true;return;}const h=aimFor(active),a=h?hintFor(active,h.id):null;$('aimBar').hidden=false;$('aimName').textContent=h?(active.mode===1?'マス '+(h.id+1):h.value+'点の穴'):'自由に狙う';$('aimName').style.color=h?.color??'#fff';$('aimPower').textContent=a?'目安 '+(a[0]===a[1]?a[2]+'%':a[0]+'〜'+a[1]+'%'):'強さを調整';$('aimTip').textContent=active.mode===2?'指定の穴を狙う':active.board.m.length?'可動部のタイミングにも注意':'穴をタップして変更';$('aimMark').hidden=!a;if(a)$('aimMark').style.left=a[2]+'%';}
function updateMeter(){const pct=power*100;$('power').style.width=pct+'%';const display=Math.round(pct*10)/10;$('pct').textContent=display+'%';const target=active&&training<0?aimFor(active):null,ref=target?hintFor(active,target.id):null;const near=!!drag&&!!ref&&pct>=ref[0]-.25&&pct<=ref[1]+.25;$('meter').classList.toggle('aimNear',near);$('aimStatus').textContent=near?'狙いの強さ！':'引く強さ';}
function note(t,sec=1.5){$('notice').textContent=t;noticeUntil=performance.now()+sec*1000;}
function tone(f,end,when,len,volume,type='sine'){if(!audio)return;const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(f,when);o.frequency.exponentialRampToValueAtTime(end,when+len*.8);g.gain.setValueAtTime(.001,when);g.gain.exponentialRampToValueAtTime(volume,when+.008);g.gain.exponentialRampToValueAtTime(.001,when+len);o.connect(g);g.connect(audio.destination);o.start(when);o.stop(when+len+.015);}
function playSound(kind,count=1){if(!saved.sound||!audio)return;const now=audio.currentTime;if((kind==='clack'||kind==='peg')&&now-lastSound<.045)return;if(kind==='clack'||kind==='peg')lastSound=now;if(['hit','big','best','fever','end'].includes(kind)){const base=kind==='best'?523.25:392*Math.pow(2,Math.min(count-1,7)/12);const notes=kind==='fever'?[1,1.25,1.5,2,1.5,2,2.5]:kind==='big'||kind==='best'?[1,1.25,1.5,2,2.5]:[1,1.25,1.5];notes.forEach((v,i)=>tone(base*v,base*v*.99,now+i*.06,.23,.065));tone(180,82,now,.16,.06,'triangle');}else if(kind==='launch'){tone(320,140,now,.12,.065,'triangle');tone(720,410,now+.025,.08,.025);}else if(kind==='tick'){tone(660,660,now,.09,.045,'triangle');}else{const f=kind==='peg'?760*Math.pow(2,Math.min(count,12)/12):880;tone(f,f*.68,now,.085,.05,'triangle');}}
const musicNotes=[0,4,7,9,7,4,2,7,5,9,12,9,7,4,2,7];
function music(){if(!saved.sound||!audio||audio.state!=='running'||visible!=='play'||training>=0||!active?.started||active.phase==='done'||document.hidden){nextBeat=0;return;}const now=audio.currentTime;if(!nextBeat||nextBeat<now-.15)nextBeat=now+.02;const gap=active.duration&&active.remaining<10?.145:.19;let n=0;while(nextBeat<now+.10&&n++<3){const i=beat++%musicNotes.length,f=261.63*Math.pow(2,musicNotes[i]/12);tone(f,f*.99,nextBeat,.12,.026,'triangle');if(i%2===0)tone(i%8<4?130.81:164.81,90,nextBeat,.10,.032,'sine');nextBeat+=gap;}}
function unlockAudio(){if(!saved.sound)return;try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{});}catch{}}
function objective(s){if(training>=0)return ['① 弱く引いて離す','② 強く引いて盤面へ','③ 光る穴に入れる'][trainingStage];if(s.mode===7)return '入賞 ×'+chainMultiplier(s)+' · '+(gateOpen(s)?'金の穴 OPEN '+Math.ceil(s.gateUntil-s.t)+'秒':'鍵の穴で金の穴が開く');if(s.mode===6)return '時間内に入球！';if(s.mode===1)return 'ビンゴ · '+bingo(s)+'ライン / '+s.filled.size+'マス';if(s.mode===2)return '光る穴 → '+(s.board.holes[targetId(s)]?.value??'')+'点';if(s.mode===3)return s.filled.size+' / '+s.board.holes.length+'種類';if(s.mode===4)return '釘コンボ · '+Math.max(0,...s.balls.map(b=>b.hit.size))+'本';if(s.mode===5)return '目標 '+s.board.goal+'点 · 合計 '+s.sum;return '10球で高得点';}
function hud(){if(!active)return;const s=active,available=10-s.n-s.balls.length;$('left').textContent=training>=0||s.duration?'∞':available;$('dots').textContent=training>=0?'':s.duration?s.nextId+'球発射':('●'.repeat(available)+'◉'.repeat(s.balls.length)+'○'.repeat(s.n));$('inFlight').textContent=training>=0?'練習球':s.balls.length?'転がり中 '+s.balls.length+'球':'発射できる球';$('objective').textContent=objective(s);$('scoreLabel').textContent=training>=0?'練習':rules[s.mode][2];$('score').textContent=training>=0?trainingStage+1:metric(s);$('timer').hidden=!s.duration;aimDisplay();clockHud();}
function clockHud(){const s=active;if(!s?.duration)return;const n=Math.ceil(s.remaining*10),sec=Math.floor(n/10),display=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0')+'.'+n%10;if($('clock').textContent!==display)$('clock').textContent=display;$('timeFill').style.width=(s.remaining/s.duration*100)+'%';$('timer').classList.toggle('urgent',s.remaining<=10);if(lastHud!==Math.ceil(s.remaining)){lastHud=Math.ceil(s.remaining);if(s.started&&lastHud>0&&lastHud<=5)playSound('tick');}}
function menu(){refreshSave();paintSound();active=null;training=-1;show('menu');$('tabs').replaceChildren();families.forEach((f,i)=>{const b=document.createElement('button');b.textContent=f;b.className=i===family?'on':'';b.onclick=()=>{family=i;menu();};$('tabs').append(b);});$('cards').replaceChildren();for(let i=family*4;i<family*4+4;i++){const lock=saved.plays<unlock[i],b=document.createElement('button');b.className='tile'+(lock?' lock':'');b.disabled=lock;const c=document.createElement('canvas');c.width=300;c.height=180;const k=c.getContext('2d');k.setTransform(.225,0,0,.225,71,2);render(k,createRun(i,0),true);b.append(c);const d=document.createElement('div');d.innerHTML='<b>'+names[i]+'</b><small>'+(['初級','中級','中級','上級'][Math.floor(i/4)])+'</small><em>'+ (lock?'🔒 本番 '+unlock[i]+'回で解放':desc[i])+'</em>';b.append(d);b.onclick=()=>chooseRules(i);$('cards').append(b);}$('progress').textContent='解放 '+unlock.filter(n=>n<=saved.plays).length+'/16台 · 本番 '+saved.plays+'回';}
function chooseRules(id){refreshSave();paintSound();selected=id;show('rules');$('boardName').textContent=names[id];$('boardDesc').textContent=desc[id]+' · 10球勝負／無限球タイムアタック';$('ruleList').replaceChildren();for(const mode of supported[id]){const b=document.createElement('button');b.className='rule';const key=id+':'+mode;let goal=mode===5?'目標 '+makeBoard(id).goal+'点':rules[mode][1];b.innerHTML='<b>'+rules[mode][0]+'</b><small>'+goal+'</small><small>自己ベスト '+(saved.best[key]??'—')+'</small>';b.onclick=()=>start(id,mode);$('ruleList').append(b);}for(const duration of TIMES){const b=document.createElement('button');b.className='rule timeRule';b.innerHTML='<b>⚡ '+duration+'秒タイムアタック</b><small>無限球 · 発射し放題</small><small>自己ベスト '+(saved.best[id+':6:'+duration]??'—')+'</small>';b.onclick=()=>start(id,6,duration);$('ruleList').append(b);}}
function start(id,mode,duration=60){window.MiniQuality?.start({restart:true});active=createRun(id,mode,duration);selected=id;training=-1;guideMode=!saved.seen[mode];updateSave(next=>{guideMode=!next.seen[mode];next.seen[mode]=true;});paintSound();show('play');$('skip').hidden=true;$('hint').textContent='次の玉を待たずに連射！ バネを引いて離す';note(active.duration?'最初の発射で計測開始！':'バネを引いてスタート',2);hud();}
function train(){training=0;trainingStage=0;guideMode=false;active=createRun(-1,0);show('play');$('skip').hidden=false;trainHint();hud();}
function trainHint(){window.GameTutorial?.cue(['右下のバネを少し下に引いて離そう。','今度はバネを下まで引いて離そう。','メーターが7割になったら離そう。'][trainingStage],trainingStage+1,3);const t=['少しだけ引く（弱打）','大きく引く（強打）','70%くらいで光る穴を狙う'][trainingStage];$('hint').textContent=t;note(t,8);}
function endTrain(){if(window.GameTutorial?.training){window.GameTutorial.finish();return}updateSave(next=>{next.trained=true;});menu();}
function result(){
 const s=active;if(!s||s.resultShown)return;s.resultShown=true;
 const key=bestKey(s),score=metric(s);let improved=false;
 const persisted=updateSave(next=>{
  const prev=next.best[key];improved=prev==null||(s.mode===5?score<prev:score>prev);
  if(improved)next.best[key]=score;
  next.plays=(Number.isSafeInteger(Number(next.plays))&&Number(next.plays)>=0?Number(next.plays):0)+1;
 });
 const best=persisted&&improved;paintSound();
 $('resultTitle').textContent=names[s.board.id]+' · '+(s.duration?s.duration+'秒タイムアタック':rules[s.mode][0]);$('resultHead').textContent=best?'自己ベスト！':s.duration?'TIME UP！':'10球終了！';$('resultScore').textContent=score+' '+rules[s.mode][2];$('resultText').textContent=(s.duration?'発射 '+s.nextId+'球 · ':'10球中 ')+s.log.filter(x=>x.hole>=0).length+'球入球 · 合計 '+s.sum+'点 · ベスト '+(saved.best[key]??'—')+' · 最大連続入球 '+s.maxChain+(persisted?'':' · 記録を保存できませんでした');$('history').replaceChildren();s.log.slice(s.duration?-24:0).forEach((v,i)=>{const el=document.createElement('span');el.textContent=(s.duration?v.id:i+1)+'：'+(v.hole<0?'外れ':'+'+v.value);$('history').append(el);});show('result');if(best)playSound('best');}
function scheduleResult(){if(active?.phase!=='done'||active.result)return;const finished=active;finished.result=true;setTimeout(()=>{if(active===finished&&visible==='play')result();},650);}
function event(kind,b,h,value){if(kind==='gate'){window.MiniQuality?.event('gate',1);note('金の穴 OPEN！ 6秒',1.2);playSound('big');return;}if(kind==='clack'||kind==='collision'){playSound('clack');return;}if(kind==='peg'){playSound('peg',b.hit.size);if(training<0){burst(active,h.x,h.y,'#fff0aa');if(b.hit.size>=3&&b.hit.size%3===0)note('釘 '+b.hit.size+' HIT！',.6);}return;}if(kind==='entered'){if(training>=0)note('転がり中…',1);return;}if(kind==='fall'){if(training>=0)note('落下中…',.4);return;}if(kind==='hit'&&training<0){window.MiniQuality?.event('hole',1,{tier:active.chain>=3?3:1});window.MiniQuality?.event('combo',active.chain,{max:true});}if(kind==='hit')playSound(active.chain>=3?'fever':value>=50?'big':'hit',active.chain||1);if(training>=0){if(trainingStage===0&&kind==='weak'&&b.power<.42){trainingStage=1;}else if(trainingStage===1&&b.entered&&b.power>=.4){trainingStage=2;}else if(trainingStage===2&&kind==='hit'&&h.id===0&&b.hit.size){endTrain();return;}active=createRun(-1,0);trainHint();hud();return;}if(kind!=='weak')guideMode=false;if(kind==='hit'&&active.aim===h.id&&(active.mode===1||active.mode===3))active.aim=null;hud();if(kind==='weak')note('弱打 · 球が戻りました');else if(kind==='hit'){burst(active,h.x,h.y,h.color,value,'hit');const combo=active.chain;reward(combo>=3?'FEVER！ '+combo+'連続入球':combo>=2?combo+'連続入球！':value>=50?'大当たり！':'NICE IN！','+'+value+'点'+(b.hit.size?' · 釘 '+b.hit.size+' HIT':''));note('+'+value+'点',1);if(!reduced&&(combo>=3||value>=50)){const w=$('boardWrap');w.classList.remove('celebrate');void w.offsetWidth;w.classList.add('celebrate');}if(!reduced)$('score').animate?.([{transform:'scale(1.25)',color:'#fff'},{transform:'scale(1)'}],{duration:260});}else note('外れ',.65);scheduleResult();}
const exitDialog=$('exitConfirm');
function resetFrameClock(){last=performance.now();acc=0;nextBeat=0;}
let tutorialDialog=null,tutorialPaused=false;
const tutorialObserver=new MutationObserver(syncTutorial);
function syncTutorial(){
  const dialog=$('tutorial-room');
  if(dialog!==tutorialDialog){
    tutorialObserver.disconnect();
    tutorialDialog=dialog;
    if(dialog)tutorialObserver.observe(dialog,{attributes:true,attributeFilter:['open']});
  }
  const paused=!!dialog?.open;
  if(paused===tutorialPaused)return;
  tutorialPaused=paused;
  if(paused)cancelPull();
  resetFrameClock();
}
new MutationObserver(syncTutorial).observe(document.body,{childList:true});
syncTutorial();
function closeExit(leave){if(!exitDialog?.open)return;exitDialog.close();resetFrameClock();if(leave)menu();}
function requestMenu(){
  if(exitDialog?.open)return;
  if(visible==='play'&&training<0&&active?.phase==='done'){result();return;}
  if(visible!=='play'||training>=0||!active?.started){menu();return;}
  cancelPull();
  if(typeof exitDialog?.showModal==='function'){exitDialog.showModal();return;}
  const leave=window.confirm('台選びに戻る？ 今のプレイは記録には残らないよ。');
  resetFrameClock();
  if(leave)menu();
}
$('exitStay')?.addEventListener('click',()=>closeExit(false));
$('exitGo')?.addEventListener('click',()=>closeExit(true));
exitDialog?.addEventListener('cancel',e=>{e.preventDefault();closeExit(false);});
function frame(now){const delta=Math.max(0,(now-last)/1000),elapsed=Math.min(.05,delta);last=now;if(active&&visible==='play'&&!document.hidden&&!exitDialog?.open&&!tutorialPaused){const s=active;advanceClock(s,delta);acc+=elapsed;while(acc>=DT){if(active&&visible==='play')step(active,event,0);acc-=DT;}if(active){if(active.mode===4&&active.balls.length)hud();clockHud();music();if(now>noticeUntil)$('notice').textContent=training>=0?'右下のバネを引いて離す':active.duration&&active.started&&active.remaining===0?(active.balls.length?'TIME UP！ 残りの玉を集計中':'TIME UP！'):canFire(active)?'次の球を発射！':active.balls.length?'転がり中…':'10球終了！';scheduleResult();draw();}}else{acc=0;nextBeat=0;}requestAnimationFrame(frame);}
function cancelPull(){if(drag)release({pointerId:drag.id},true);}
addEventListener('blur',cancelPull);
document.addEventListener('visibilitychange',()=>{cancelPull();last=performance.now();acc=0;nextBeat=0;});
function coords(e){const r=board.getBoundingClientRect();return [(e.clientX-r.left)*board.width/r.width,(e.clientY-r.top)*board.height/r.height];}
function down(e){if(visible!=='play'||!active||drag||exitDialog?.open||tutorialPaused||e.button>0)return;const [x,y]=coords(e),q=P(LANE,791,12),px=(x-offX)/scale,py=(y-offY)/scale;if(hypot(px-q[0],py-q[1])>85){if(training<0&&active.mode!==2&&active.phase!=='done'){const hit=active.board.holes.find(h=>{const p=P(h.x,h.y,2);return hypot(px-p[0],py-p[1])<Math.max(23,h.r*.85+7);});if(hit){e.preventDefault();active.aim=active.aim===hit.id?null:hit.id;aimDisplay();}}return;}if(!canFire(active))return;e.preventDefault();unlockAudio();drag={id:e.pointerId,y:e.clientY,scale:scale/(board.width/board.getBoundingClientRect().width)};board.setPointerCapture(e.pointerId);power=0;updateMeter();}
function move(e){if(!drag||drag.id!==e.pointerId)return;e.preventDefault();power=clamp((e.clientY-drag.y)/(76*drag.scale),0,1);updateMeter();}
function release(e,cancel=false){if(!drag||drag.id!==e.pointerId)return;if(!cancel)move(e);const p=power;drag=null;power=0;updateMeter();if(!cancel&&active&&fire(active,p)){note('発射！',.35);playSound('launch');hud();}if(board.hasPointerCapture(e.pointerId))board.releasePointerCapture(e.pointerId);}
board.addEventListener('pointerdown',down);board.addEventListener('pointermove',move);board.addEventListener('pointerup',release);board.addEventListener('pointercancel',e=>release(e,true));board.addEventListener('lostpointercapture',e=>release(e,true));board.addEventListener('contextmenu',e=>e.preventDefault());addEventListener('resize',resize);new ResizeObserver(resize).observe($('boardWrap'));
if(window.GameTutorial?.training)window.GameTutorial.follow(()=>{
  if(!active||training<0||!scale||!canFire(active))return;
  const [x,y]=P(LANE,791,12),from=(offY+y*scale)/board.height;
  const to=from+[.31,1,.7][trainingStage]*76*scale/board.height;
  const lane=(offX+x*scale)/board.width;
  return [board,[lane,from,lane,to],'drag','pull'+trainingStage];
});
$('home').onclick=requestMenu;$('backRules').onclick=menu;$('practice').onclick=train;$('skip').onclick=window.GameTutorial?.training?window.GameTutorial.leave:endTrain;$('choose').onclick=menu;$('otherRule').onclick=()=>chooseRules(selected);$('again').onclick=()=>{if(active)start(selected,active.mode,active.duration||60);};$('sound').onclick=()=>{const sound=!saved.sound;if(!updateSave(next=>{next.sound=sound;}))saved={...saved,sound};paintSound();unlockAudio();};paintSound();
addEventListener('storage',event=>{
 if(event.storageArea!==localStorage||(event.key!==storeKey&&event.key!==null))return;
 const previous=saved;refreshSave();paintSound();
 if(visible==='menu'&&saved.plays!==previous.plays)menu();
 else if(visible==='rules'&&JSON.stringify(saved.best)!==JSON.stringify(previous.best))chooseRules(selected);
});setTimeout(()=>$('intro').hidden=true,2820);menu();if(window.GameTutorial?.training){$('intro').style.display='none';train()};requestAnimationFrame(frame);
})();
