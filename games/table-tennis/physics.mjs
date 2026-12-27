// Shared by the normal browser game and the authoritative online server.
export const PHYSICS_VERSION=12;
// Local offline edition only: keep online and other deployments identical.
const igClubOffline=globalThis.location?.hostname==='hibiki-mini-games-lite.onrender.com';
const igClubLocalPlay=()=>igClubOffline&&globalThis.document?.getElementById('modeLabel')?.textContent!=='オンライン対戦';
const igElement=id=>globalThis.document?.getElementById(id);
 // Tap-only serve assistance is an input aid, not a score or collision shortcut.
 // It performs one gentle court swipe through the game's normal input and
 // swept-racket contact path. Any real second touch or swing takes priority.
const ASSIST_POINTER=2147481001;
let assistCourt=null,assistPhase='idle',assistBall=null,assistLastStep=-Infinity,assistTap=null,assistRun=null;
function assistScreenActive(){
 return igClubLocalPlay()&&igElement('menu')?.hidden===true&&
  igElement('pauseNotice')?.hidden!==false&&igElement('result')?.hidden!==false&&
  igElement('tutorialUI')?.hidden!==false&&igElement('replayControls')?.hidden!==false&&
  !globalThis.document?.hidden;
}
function dispatchAssistPointer(type,run,x=run.x,y=run.y){
 if(!assistCourt||typeof globalThis.PointerEvent!=='function')return;
 assistCourt.dispatchEvent(new globalThis.PointerEvent(type,{
  bubbles:true,cancelable:true,pointerId:ASSIST_POINTER,isPrimary:true,pointerType:'touch',
  button:type==='pointermove'?-1:0,buttons:type==='pointerup'?0:1,
  pressure:type==='pointerup'?0:.5,clientX:x,clientY:y
 }));
}
function endAssistGesture(){
 const run=assistRun;assistRun=null;
 if(run)dispatchAssistPointer('pointerup',run,run.x,run.lastY??run.y);
}
function realServeDown(event){
 if(!event.isTrusted||!event.isPrimary||event.button!==0)return;
 // Let real input interrupt a synthetic touch before the game sees it.
 if(assistRun)endAssistGesture();
 const waiting=assistPhase==='toss'&&waitingRetoss?.p===assistBall&&waitingRetoss?.v.y===0;
 if(!assistScreenActive()||performance.now()-assistLastStep>260||
    (assistPhase!=='ready'&&!waiting)){
  assistTap=null;return;
 }
 assistTap={id:event.pointerId,x:event.clientX,y:event.clientY,at:performance.now(),released:false};
}
function realServeMove(event){
 if(!event.isTrusted||!assistTap||assistTap.released||event.pointerId!==assistTap.id)return;
 if(Math.hypot(event.clientX-assistTap.x,event.clientY-assistTap.y)>7)assistTap=null;
}
function realServeUp(event){
 if(!event.isTrusted||!assistTap||event.pointerId!==assistTap.id)return;
 if(event.type==='pointercancel'||performance.now()-assistTap.at>450||
    Math.hypot(event.clientX-assistTap.x,event.clientY-assistTap.y)>7){assistTap=null;return;}
 assistTap.released=true;
}
function installTapServeAssist(){
 if(!igClubOffline||typeof globalThis.PointerEvent!=='function'||typeof globalThis.addEventListener!=='function')return;
 const court=igElement('court');if(!court||court===assistCourt)return;
 if(assistCourt)assistCourt.removeEventListener('pointerdown',realServeDown,true);
 assistCourt=court;
 court.addEventListener('pointerdown',realServeDown,{capture:true,passive:true});
 globalThis.addEventListener('pointermove',realServeMove,{capture:true,passive:true});
 globalThis.addEventListener('pointerup',realServeUp,{capture:true,passive:true});
 globalThis.addEventListener('pointercancel',realServeUp,{capture:true,passive:true});
 globalThis.addEventListener('blur',()=>{assistTap=null;endAssistGesture()});
}
function updateTapServeAssist(bat,target,p,v,phase){
 if(!igClubOffline)return;
 if(!assistCourt)installTapServeAssist();
 if(!assistCourt)return;
 const was=assistPhase;assistPhase=phase;assistBall=p;assistLastStep=performance.now();
 if(!assistScreenActive()){
  assistTap=null;endAssistGesture();return;
 }
 if(phase!=='toss'){
  endAssistGesture();
  if(phase!=='ready'||was==='toss')assistTap=null;
  return;
 }
 if(v.y===0&&waitingRetoss?.p===p){
  if(assistRun){endAssistGesture();assistTap=null;}
  return;
 }
 if(!assistRun&&assistTap?.released&&v.y<0&&p.y<=.68&&p.y>.40){
  const r=assistCourt.getBoundingClientRect();
  if(r.width<1||r.height<1){assistTap=null;return;}
  const run={ball:p,x:r.left+r.width*.5,y:r.top+r.height*.58,
   distance:clamp(r.height*.065,20,48),lastY:r.top+r.height*.58,lastMove:-Infinity,at:assistLastStep,hit:false};
  assistRun=run;assistTap=null;
  target.set(p.x,.43,p.z+.105);
  dispatchAssistPointer('pointerdown',run);
 }
 const run=assistRun;
 if(!run)return;
 if(run.ball!==p||run.hit||p.y<.20||assistLastStep-run.at>800){
  endAssistGesture();return;
 }
 // Move the real paddle through a short, controlled stroke. Keep the face
 // behind the descending ball until the normal colliding portion of the swing.
 const progress=clamp((.68-p.y)/.23,0,1),y=run.y-run.distance*progress;
 if(assistLastStep-run.lastMove>=5&&Math.abs(y-run.lastY)>=1.0){
  dispatchAssistPointer('pointermove',run,run.x,y);run.lastY=y;run.lastMove=assistLastStep;
 }
 const swingPhase=smooth01((.56-p.y)/.15);
 target.set(p.x,.43,p.z+lerp(.105,.025,swingPhase));
}
function useTapAssistShot(p,v,spin,serve){
 if(!serve||!assistRun||assistRun.ball!==p||assistRun.hit||!igClubLocalPlay())return false;
 assistRun.hit=true;
 // Use the ordinary legal two-bounce solver with zero spin and low power,
 // and leave all point, sound, rally and record handling to the game's hit().
 spin.set(0,0,0);serveShot(p,v,spin,0,null,3.35,0,true);
 return true;
}

// The assist is deliberately silent. Only the toss action is labelled.
function simplifyTossGuide(){
 const guide=igElement('serveGuide');
 if(!guide)return;
 const action=guide.querySelector?.('strong'),subtitle=guide.querySelector?.('div>span'),heading=guide.querySelector?.('small');
 if(action)action.textContent='タップでトス';
 if(subtitle){subtitle.textContent='';subtitle.hidden=true;}
 if(heading){heading.textContent='';heading.hidden=true;}
}
const specialPracticeTypes=Object.freeze({igEdge:'エッジボール',igNetIn:'ネットイン',igMix:'変化球ミックス'});
function installSpecialPracticeOptions(){
 if(!igClubOffline)return;
 const select=igElement('feed'),d=globalThis.document;
 if(!select||!d?.createElement)return;
 for(const [value,label] of Object.entries(specialPracticeTypes)){
  if([...select.options].some(o=>o.value===value))continue;
  const option=d.createElement('option');option.value=value;option.textContent=label;select.appendChild(option);
 }
}
if(igClubOffline&&globalThis.document){
 const setup=()=>{simplifyTossGuide();installSpecialPracticeOptions();};
 if(globalThis.document.readyState==='loading'&&typeof globalThis.document.addEventListener==='function')globalThis.document.addEventListener('DOMContentLoaded',setup,{once:true});
 else setup();
}
function selectedSpecialPractice(dir,chance,playerControl){
 if(dir!==1||chance||playerControl||!igClubLocalPlay())return null;
 const mode=igElement('mode')?.value,kind=igElement('feed')?.value;
 if(!['machine','rally','serve'].includes(mode)||igElement('menu')?.hidden!==true||igElement('tutorialUI')?.hidden===false)return null;
 return Object.hasOwn(specialPracticeTypes,kind)?kind:null;
}


// One-time venue presentation: enlarge the actual point board mesh, not the HUD.
// The point canvas remains owned by the match and is updated exactly as before.
const enhancedScoreScenes=new WeakSet();
export function enhanceIgArenaPointBoard(T,bat){
 if(!igClubOffline)return false;
 const root=bat?.parent;
 if(!root?.isScene||enhancedScoreScenes.has(root)||!igClubLocalPlay())return false;
 let board=null;
 root.traverse(node=>{
  if(board||!node.isMesh||!node.material?.map)return;
  const size=node.geometry?.parameters,image=node.material.map.image;
  // The 2048x320 point canvas at the far wall is distinct from the speed,
  // sponsor, venue and photo textures. Never resize those other objects.
  if(size&&Math.abs(size.width-3)<.001&&Math.abs(size.height-.46)<.001&&
     image?.width===2048&&image?.height===320&&Math.abs(node.position.z+4.894)<.5&&
     Math.abs(node.position.x)<.1)board=node;
 });
 enhancedScoreScenes.add(root);
 if(!board)return false;
 const previous=board.geometry;
 // Keep it within the normal camera's upper edge in landscape and portrait.
 // Change geometry rather than scale.x, which the game's resize handler owns.
 board.geometry=new T.PlaneGeometry(5.10,.72);
 previous.dispose();
 board.position.y=.245;
 board.name='arena-point-scoreboard';
 board.material.fog=false;
 board.material.toneMapped=false;
 board.material.needsUpdate=true;
 // A quiet, matte surround separates the live digits from busy spectators
 // and banners. Just one additional static plane; no per-frame rendering work.
 const backplate=new T.Mesh(new T.PlaneGeometry(5.46,.82),
  new T.MeshBasicMaterial({color:0x07111c,fog:false,toneMapped:false}));
 backplate.name='arena-point-scoreboard-surround';
 backplate.position.set(0,0,-.025);
 board.add(backplate);
 return true;
}
// Rendered dimensions in metres; shared by both clients and the referee.
export const BLADE_RADIUS=.18,BLADE_HALF_THICKNESS=.011,BALL_RADIUS=.035;
export const TABLE_RESTITUTION=.75, PLAYER_NEAR_NET=.13;
export const PLAYER_AIM_EDGE=.750, PLAYER_AIM_END=1.325;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>(1-t)*a+t*b;
export function frontStance(z){return clamp((1.20-z)/.90,0,1)}
export function bladeHeight(z){return .32-.12*frontStance(z)}
// Preserve the ordinary depth gesture; the remaining bottom strip controls
// height, once the rear limit is reached. Values are table-relative metres.
export const PLAYER_LOWEST=-.46;
export function paddlePointerHeight(depth,rawY,rearY){
 const fraction=clamp((rearY-rawY)/Math.max(.035,rearY+.94),0,1);
 return lerp(bladeHeight(depth),PLAYER_LOWEST,fraction);
}

export function solveServe(x,y,z,sx,sy,side,wantedSpeed=null,destination=null,lowCut=false){
 const dir=side===0?-1:1,dt=1/240,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));let best=null;
 for(let speed=2.6;speed<=(wantedSpeed===null?5.4:9.4);speed+=.12)for(let vy=(wantedSpeed===null?-3.4:-6.2);vy<=1.3;vy+=.12){
 const travel=(Math.abs(z)+(side===1?.70:.58))/speed;
 // Compensate the expected sideways curve and the first bounce's spin kick.
 // Without a requested lane, keep the CPU's previous zero horizontal velocity.
 const vx=destination===null?0:clamp((destination-x)/Math.max(.15,travel)-.45*sy*dir*speed*.022*travel-sy*dir*.008,-4,4);
 let X=x,Y=y,Z=z,U=vx,V=vy,W=dir*speed,A=sx,B=sy,n=0,first=0,netY=0,landing=0,apex=0,postFirstPeak=0;
 for(let i=0;i<440;i++){
 const oldY=Y,oldZ=Z;const fx=B*W*.022,fy=-A*W*.022,fz=(A*V-B*U)*.022;
 U+=fx*dt;V+=(fy-9.8)*dt;W+=fz*dt;X+=U*dt;Y+=V*dt;Z+=W*dt;A*=Math.exp(-dt*.12);B*=Math.exp(-dt*.12);
 if(n===1)postFirstPeak=Math.max(postFirstPeak,Y);
 if(oldZ*Z<=0&&oldZ!==Z){netY=oldY+(Y-oldY)*oldZ/(oldZ-Z);if(netY<.225)break}
 if(oldY>=.035&&Y<.035){if(Math.abs(X)>(destination===null?.68:.74)||Math.abs(Z)>1.30||Math.sign(Z)!==(n===0?-dir:dir))break;n++;if(n===1)first=Z;else landing=Z;Y=.035;V=-V*.75;W+=Math.sign(W)*clamp(A*Math.sign(W)*.022,-.65,.65);U+=B*Math.sign(W)*.012;if(n===2){apex=.035+V*V/19.6;const target=side===1?.70:.58;if(netY>(lowCut?.243:.225)&&apex>=(lowCut?.12:.17)&&apex<=.55){const ordinaryCost=Math.abs(Math.abs(landing)-target)*2+Math.abs(Math.abs(first)-.62)*.6+Math.abs(apex-.29)*3+(destination===null?Math.abs(X)*.8:Math.abs(X-destination)*13)+(wantedSpeed===null?Math.abs(speed-3.5)*.12:(Math.abs(Math.hypot(speed,vy,vx)-wantedSpeed)*4+Math.abs(speed-wantedSpeed*.80)*1.2));const cost=lowCut?Math.abs(Math.abs(landing)-target)*1.5+Math.abs(Math.abs(first)-.62)*.5+Math.abs(apex-.21)*6+(destination===null?Math.abs(X)*.8:Math.abs(X-destination)*13)+Math.abs(netY-.26)*28+Math.max(0,postFirstPeak-.34)*24+(wantedSpeed===null?0:Math.abs(speed-wantedSpeed*.80)*1.3):ordinaryCost;if(!best||cost<best.cost)best=destination===null?{speed,vy,cost,landing,apex,netY}:{speed,vy,vx,cost,landing,apex,netY,landingX:X}}break}}
 if(Y<-.3||Math.abs(Z)>2.3)break;
 }
 }return best;
}
// A shuffled set of receiving challenges, not a harder CPU setting.
// Move through every lane and pace before repeating any card.
let mixDeck=[],mixLast=null;
const mixCards=['shortLeft','shortRight','deepLeft','deepRight','fastLeft','fastRight','center','igEdge','igNetIn'];
function nextMixCard(){
 if(!mixDeck.length){
  mixDeck=mixCards.slice();
  for(let i=mixDeck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[mixDeck[i],mixDeck[j]]=[mixDeck[j],mixDeck[i]];}
  if(mixDeck[0]===mixLast)[mixDeck[0],mixDeck[1]]=[mixDeck[1],mixDeck[0]];
 }
 return mixLast=mixDeck.shift();
}
export function solveReturn(x,y,z,sx,sy,dir,destX,depth,wantedSpeed,chance=false,playerControl=false,netBand=null,lowCut=false){
 // The space planner is armed by the actual CPU hit only. Do not alter
 // serving, the player's shots, practice, regular matches or online play.
 const space=dir===1&&!chance&&!playerControl&&!netBand&&z<-.075&&igClubLocalPlay()&&igElement('mode')?.value==='space'&&igElement('menu')?.hidden===true&&igElement('spaceAlert')?.hidden===false?globalThis.SpaceTour:null;
 const plan=space?.incomingPlan?.();
 if(plan){
  const aimed=solveOrdinaryReturn(x,y,z,sx,sy,dir,plan.dest,plan.depth,plan.speed,false,false,null,plan.short);
  if(aimed){space.consumeIncomingPlan?.();return aimed;}
 }
 const special=selectedSpecialPractice(dir,chance,playerControl);
 if(special&&z<-.12&&!netBand){
  const card=special==='igMix'?nextMixCard():special;
  if(card==='igEdge'||card==='igNetIn'){
   const result=solveSpecialPracticeReturn(card,x,y,z,sx,sy,destX,wantedSpeed);
   if(result)return result;
  }else{
   const side=card.endsWith('Left')?-1:card.endsWith('Right')?1:0;
   const short=card.startsWith('short'),fast=card.startsWith('fast');
   const tx=side*(.43+Math.random()*.17),tz=short?.32+Math.random()*.14:card==='center'?.66:.96+Math.random()*.23;
   const speed=short?3.4:fast?6.8:card==='center'?3.7:4.8;
   const varied=solveOrdinaryReturn(x,y,z,sx,sy,dir,tx,tz,speed,false,false,null,short);
   if(varied)return varied;
  }
 }
 const ordinary=solveOrdinaryReturn(x,y,z,sx,sy,dir,destX,depth,wantedSpeed,chance,playerControl,netBand,lowCut);
 if(ordinary&&plan)space.consumeIncomingPlan?.();
 return ordinary;
}
function solveOrdinaryReturn(x,y,z,sx,sy,dir,destX,depth,wantedSpeed,chance=false,playerControl=false,netBand=null,lowCut=false){
 const dt=1/(240*Math.max(1,Math.min(8,Math.ceil(wantedSpeed/6)))),decay=Math.exp(-dt*.12);
 // A low ball behind or beside the table can legitimately be lifted back
 // above it. Never validate a trajectory that cuts through the table edge.
 const lowOrigin=y<.035&&(Math.abs(x)>.782||Math.abs(z)>1.39);
 function advance(q,u,n,gravity,record=false){
  let A=sx,B=sy,net=NaN,peak=q[1];
  for(let i=0;i<n;i++){
   const ux=u[0],uy=u[1],uz=u[2],oldZ=q[2],oldY=q[1];
   u[0]+=B*uz*.022*dt;u[1]+=(-A*uz*.022-gravity)*dt;u[2]+=(A*uy-B*ux)*.022*dt;
   q[0]+=u[0]*dt;q[1]+=u[1]*dt;q[2]+=u[2]*dt;
   A*=decay;B*=decay;
   if(record){peak=Math.max(peak,q[1]);if(oldZ*q[2]<=0&&oldZ!==q[2])net=oldY+(q[1]-oldY)*oldZ/(oldZ-q[2]);if(i<n-1&&q[1]<.035&&(!lowOrigin||(Math.abs(q[0])<=.782&&Math.abs(q[2])<=1.39)||q[1]<-.70))return null;}
  }return {q,u,net,peak};
 }
 function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
 function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
 let best=null;
 const factor=1/(240*dt),ideal=(Math.abs(z)+depth)/(Math.max(.65,wantedSpeed)*dt);const candidates=new Set();for(let n=18;n<=(lowOrigin?312:264);n+=3)candidates.add(Math.round(n*factor));if(wantedSpeed>10){for(let k=-12;k<=40;k++)candidates.add(Math.max(1,Math.round(ideal+k*Math.max(1,ideal*.025))));for(let n=6;n<18;n++)candidates.add(Math.round(n*factor))}if(playerControl&&wantedSpeed>10){for(let n=12;n<=78;n++)candidates.add(Math.round(n*factor));}const response=new Map();{let prev=0;const g=[x,y,z],gu=[0,0,0],cols=[[0,0,0],[0,0,0],[0,0,0]],us=[[1,0,0],[0,1,0],[0,0,1]];let A=sx,B=sy;for(const n of [...candidates].sort((a,b)=>a-b)){for(;prev<n;prev++){for(let j=-1;j<3;j++){const q=j<0?g:cols[j],u=j<0?gu:us[j],ux=u[0],uy=u[1],uz=u[2];u[0]+=B*uz*.022*dt;u[1]+=(-A*uz*.022-(j<0?9.8:0))*dt;u[2]+=(A*uy-B*ux)*.022*dt;q[0]+=u[0]*dt;q[1]+=u[1]*dt;q[2]+=u[2]*dt;}A*=decay;B*=decay;}response.set(n,{g:g.slice(),cols:cols.map(q=>q.slice())});}}for(const n of candidates){
  const {g,cols}=response.get(n);
  const rhs=[destX-g[0],.035-g[1],dir*depth-g[2]],det=dot(cols[0],cross(cols[1],cols[2]));if(Math.abs(det)<1e-8)continue;
  const u=[dot(rhs,cross(cols[1],cols[2]))/det,dot(cols[0],cross(rhs,cols[2]))/det,dot(cols[0],cross(cols[1],rhs))/det];
  if(u[2]*dir<.65||Math.abs(u[0])>Math.max(5,wantedSpeed*.8)||u[1]>(lowOrigin?6.5:4.8))continue;
  const trial=advance([x,y,z],u.slice(),n,9.8,true);if(!trial||!Number.isFinite(trial.net)||(netBand?trial.net<netBand[0]||trial.net>netBand[1]:trial.net<.245)||trial.u[1]>=0)continue;
  const apex=.035+Math.pow(trial.u[1]*.75,2)/19.6;
  if(chance&&(apex<.43||apex>.66))continue;const ordinaryCost=(playerControl?Math.abs(Math.hypot(...u)-wantedSpeed)*3.0:Math.abs(Math.abs(u[2])-wantedSpeed)*.65)+Math.abs(trial.net-(netBand?(netBand[0]+netBand[1])*.5:.31))*(netBand?35:2)+(chance?Math.abs(apex-.53)*12:Math.max(0,apex-.48)*(playerControl?2:5)+Math.max(0,trial.peak-.65)*(playerControl?2:4));
  // For a chop, horizontal pace—not upward velocity—matches the swipe.
  const cost=lowCut?Math.abs(Math.abs(u[2])-wantedSpeed)*2.2+Math.abs(trial.net-.267)*28+Math.max(0,trial.peak-Math.max(y,.32))*27+Math.max(0,apex-.25)*18:ordinaryCost;
  if(!best||cost<best.cost)best={u,cost,net:trial.net,apex,peak:trial.peak,landing:trial.q,verticalAcceleration:-sx*u[2]*.022-9.8};
 }return best;
}

 // Validate each special feed against the same real collision functions used
 // in a rally. A nominal endpoint at the edge/net is not sufficient.
function practiceVector(x,y,z){
 return {x,y,z,set(a,b,c){this.x=a;this.y=b;this.z=c;return this},
  addScaledVector(o,n){return this.set(this.x+o.x*n,this.y+o.y*n,this.z+o.z*n)},
  multiplyScalar(n){return this.set(this.x*n,this.y*n,this.z*n)},length(){return Math.hypot(this.x,this.y,this.z)}};
}
function validateSpecialPractice(kind,x,y,z,sx,sy,u){
 const p=practiceVector(x,y,z),v=practiceVector(...u),spin=practiceVector(sx,sy,0);
 let didNetIn=false;
 for(let frame=0;frame<720;frame++){
  const n=substepCount(v),dt=1/(240*n);
  for(let k=0;k<n;k++){
   const old={x:p.x,y:p.y,z:p.z};advanceFlight(p,v,spin,dt);
   const net=netImpact(old,p,v,spin);
   if(net==='fall')return false;
   if(net==='in')didNetIn=true;
   const bounce=tableImpact(old,p,v);
   if(bounce)return bounce.z>0&&(kind==='igEdge'?bounce.kind==='edge'&&!didNetIn:didNetIn&&bounce.kind==='face');
   if(outOfBounds(p))return false;
  }
 }
 return false;
}
export function solveSpecialPracticeReturn(kind,x,y,z,sx,sy,destX,wantedSpeed){
 if(kind!=='igEdge'&&kind!=='igNetIn')return null;
 const side=destX<0?-1:1,pace=clamp(wantedSpeed,3.1,5.8);
 if(kind==='igEdge'){
  for(const depth of [.68,.46,.91,1.12]){
   for(const offset of [.014,.009,.020,.026]){
    const q=solveOrdinaryReturn(x,y,z,sx,sy,1,side*(.7625+offset),depth,pace,false,false);
    if(q&&validateSpecialPractice(kind,x,y,z,sx,sy,q.u))return q;
   }
  }
 }else{
  const lane=clamp(destX,-.38,.38);
  for(const depth of [.66,.90,.47,1.10,.34]){
   for(const band of [[.176,.1845],[.1735,.186]]){
    const q=solveOrdinaryReturn(x,y,z,sx,sy,1,lane,depth,pace,false,false,band);
    if(q&&validateSpecialPractice(kind,x,y,z,sx,sy,q.u))return q;
   }
  }
 }
 return null;
}
export function wideBrush(dx,dz){const strength=Math.max(0,Math.min(1,(Math.abs(dx)-.16)/1.3));const lateral=Math.abs(dx)/(Math.abs(dx)+Math.abs(dz)*1.15+.04);return strength*Math.max(0,Math.min(1,(lateral-.48)/.32))}
// Course is an angle, independent of stroke speed and camera perspective.
export function swipeCourse(dx,dy){
 if(!Number.isFinite(dx)||!Number.isFinite(dy)||Math.hypot(dx,dy)<2)return 0;
 const angle=Math.atan2(Math.abs(dx),Math.abs(dy));
 const fraction=clamp((angle-.045)/(.80-.045),0,1);
 return Math.sign(dx)*Math.pow(fraction,.9);
}
// Convert the screen line to a world-space horizontal direction.  Reference
// samples are projected at table height at z=-1; both have the same y.
export function projectedSwipeSlope(dx,dy,aspect,originX,originY,refX,refY,unitX,hitX,hitZ){
 if(![dx,dy,aspect,originX,originY,refX,refY,unitX,hitX,hitZ].every(Number.isFinite)||Math.hypot(dx,dy)<2)return null;
 const ratio=clamp(dx/Math.max(.001,Math.abs(dy))/Math.max(.01,aspect),-12,12);
 const scale=unitX-refX;
 if(Math.abs(scale)<1e-6||hitZ<=-1)return null;
 const xAtReference=(originX+(refY-originY)*ratio-refX)/scale;
 return clamp((xAtReference-hitX)/(hitZ+1),-5,5);
}
export function playerShotDirection(dx,dy,forward){const topspin=dy>.12&&forward>.15&&Math.abs(dx)<=forward*1.25;const power=Math.max(.55,forward,Math.abs(dy)/.85,Math.abs(dx));return {topspin,destination:Math.abs(dx)<.06?0:Math.max(-.61,Math.min(.61,dx/power*.85))}}
// Test the swept ball against the entire circular rubber face, on either side.
// The small contact skin absorbs frame/input quantization without making the grip solid.
export function contact(T,a,b,old,now,rotation,side=0,serve=false,previousRotation=rotation){
 const R=BLADE_RADIUS,H=BLADE_HALF_THICKNESS,B=BALL_RADIUS+.010,B2=B*B;
 const extent=Math.hypot(R,R,H)+B+.001;
 if(Math.min(a.x,b.x)-Math.max(old.x,now.x)>extent||Math.min(old.x,now.x)-Math.max(a.x,b.x)>extent||
    Math.min(a.y,b.y)-Math.max(old.y,now.y)>extent||Math.min(old.y,now.y)-Math.max(a.y,b.y)>extent||
    Math.min(a.z,b.z)-Math.max(old.z,now.z)>extent||Math.min(old.z,now.z)-Math.max(a.z,b.z)>extent)return false;
 const rel0=a.clone().sub(old),rel1=b.clone().sub(now),q=new T.Vector3(),rot=new T.Quaternion();
 // Distance to the rectangular paddle face, excluding the handle.
 function distance(t){
  rot.copy(previousRotation).slerp(rotation,t).invert();
  q.copy(rel0).lerp(rel1,t).applyQuaternion(rot);
  const dx=Math.max(0,Math.abs(q.x)-R),dy=Math.max(0,Math.abs(q.y)-R),axial=Math.max(0,Math.abs(q.z)-H);
  return dx*dx+dy*dy+axial*axial;
 }
 if(distance(0)<=B2||distance(1)<=B2)return true;
 const travel=rel0.distanceTo(rel1)+previousRotation.angleTo(rotation)*Math.hypot(R,R,H);
 if(travel<1e-8)return false;
 // Sweep the whole interval, not just the final paddle position. A Lipschitz
 // bound discards intervals that cannot touch, including fast edge grazes.
 const d0=Math.sqrt(distance(0)),d1=Math.sqrt(distance(1));
 function sweep(lo,hi,dl,dh,depth){
  const span=travel*(hi-lo);
  if(Math.min(dl,dh)-span*.5>B)return false;
  const mid=(lo+hi)*.5,dm=Math.sqrt(distance(mid));
  if(dm<=B)return true;
  if(depth>=12||span<.0005)return false;
  return sweep(lo,mid,dl,dm,depth+1)||sweep(mid,hi,dm,dh,depth+1);
 }
 return sweep(0,1,d0,d1,0);
}
// Once a legal bounce has happened, return on the receiving half even if spin
// makes the ball travel sideways or back towards the net.
export function canReceive(p,side,bounces,serving){
 return bounces>=(serving?2:1)&&(side===0?p.z>0:p.z<0);
}

export function serveShot(p,v,spin,side,desiredSpin=null,wantedSpeed=null,destination=null,lowCut=false){
 const dir=side===0?-1:1;let sx=desiredSpin?desiredSpin.x:0,sy=desiredSpin?desiredSpin.y:0,best=null;
 for(const scale of [1,.65,.3,0]){best=solveServe(p.x,p.y,p.z,sx*scale,sy*scale,side,wantedSpeed,destination,lowCut);if(best){spin.set(sx*scale,sy*scale,0);break}}
 if(best)v.set(best.vx||0,best.vy,dir*best.speed);else{v.set(0,-.3,dir*3.5);spin.set(0,0,0)}
}
// Gesture speed decides the launch energy. Moving across the rubber brushes
// the ball rather than striking it squarely, but is never a fixed-speed shot.
export function playerStroke(p,v,spin,velocity,serve=false,chanceBall=false,courseAim=null){
 // A real player stroke ends the incoming special-ball slow immediately.
 momentSlow.delete(p);
 if(useTapAssistShot(p,v,spin,serve))return {dx:0,dy:0,dominantSide:false,escape:0,smash:false,destination:0};
 const dir=-1,forward=clamp(-velocity.z,0,22),sideSpeed=clamp(Math.abs(velocity.x),0,22),back=clamp(velocity.z,0,22);
 let smash=!serve&&(chanceBall?p.y>=.30&&forward>=1.8:p.y>=.40&&forward>3.5);
 const dx=clamp(velocity.x,-4,4),dy=clamp(velocity.y,-4,4),effort=clamp((forward+sideSpeed*.12)/5,0,1);
 const base=Math.max(1.9,Math.hypot(clamp((Math.abs(p.z)+.18)/.72,1.2,3.8),1.05));
 const escape=!serve?wideBrush(velocity.x,velocity.z):0,direction=playerShotDirection(velocity.x,dy,forward);
 if(escape>.08)direction.topspin=false;
 const projectedCourse=courseAim&&typeof courseAim==='object'&&Number.isFinite(courseAim.slope);
 const explicitCourse=Number.isFinite(courseAim)||projectedCourse;
 // Bad contacts are forgiven unless a player also hits extremely hard.
 // Risk is deterministic: very wide, low or far-behind contact plus force.
 const positionRisk=Math.max(smooth01((Math.abs(p.x)-1.05)/.65),smooth01((-.035-p.y)/.27),.8*smooth01((p.z-2.15)/.3));
 const shotRisk=positionRisk*smooth01((forward-6)/9);
 const extra=smooth01((shotRisk-.48)/.52)*.30;
 const requestedAt=d=>projectedCourse?p.x+courseAim.slope*(p.z+d):Number.isFinite(courseAim)?clamp(courseAim,-1,1)*PLAYER_AIM_EDGE:direction.destination;
 const courseAt=(d,allowRisk=true)=>clamp(requestedAt(d),-PLAYER_AIM_EDGE-(allowRisk?extra:0),PLAYER_AIM_EDGE+(allowRisk?extra:0));
 let destination=explicitCourse?courseAt(1):direction.destination;
 const brush=!serve&&!direction.topspin?clamp((sideSpeed-.12)/.95,0,1)*clamp(1-Math.abs(velocity.z)*.7/(sideSpeed+.25),0,1):0;
 // Forward, side and backward swings each contribute continuously. Side
 // brushes put proportionally more energy into spin, not the forward speed.
 // A deliberately wider dynamic range: a gentle stroke adds very little
 // energy, while a fast stroke accelerates sharply, then approaches a cap.
 const heightPower=.72+.28*smooth01((p.y-.10)/.22);
 const drive=50*(1-Math.exp(-Math.pow(forward/9.5,1.8)))*heightPower;
 const sideDrive=8.0*(1-Math.exp(-Math.pow(sideSpeed/9,1.65)));
 const cutDrive=4.8*(1-Math.exp(-Math.pow(back/8,1.55)));
 let speed=clamp(base+drive*(1-.25*brush-.10*escape)+sideDrive+cutDrive,base,54);
 if(escape>0&&!explicitCourse)destination=lerp(destination,Math.sign(velocity.x)*.69,escape);
 const dominantSide=!direction.topspin&&Math.abs(dx)>Math.abs(dy)*.85&&Math.abs(dx)>.08,top=dominantSide?dy*.18:dy,lateral=direction.topspin?0:dominantSide?dx:dx*.45;
 const isLowCut=igClubLocalPlay()&&top<-.12&&escape<.25;
 if(isLowCut)smash=false;
 spin.set(clamp(top*27,-45,45)*dir,clamp(lateral*38,-70,70),0);
 // Brush strength stays continuous instead of every medium/hard chop having
 // the same saturated rotation. Stronger backspin checks the ball on landing.
 if(isLowCut&&!serve)spin.x=clamp(70*(1-Math.exp(-Math.max(0,-top)*.38-back*.045)),4,70);
 if(!isLowCut&&!serve&&!smash&&escape<.25&&forward>2.5)spin.x=dir*Math.max(Math.abs(spin.x),35+forward*7);
 if(escape>0){spin.x*=1-escape*.85;spin.y=lerp(spin.y,-Math.sign(velocity.x)*(78+Math.max(0,sideSpeed-2)*2.2),escape)}
 if(serve){
  spin.multiplyScalar(.55);
  const servePower=forward+sideSpeed*.35+back*.28;const serveSpeed=clamp(3.15+3.8*(1-Math.exp(-Math.pow(servePower/3.8,1.65))),3.15,6.95);
  if(explicitCourse)destination=clamp(requestedAt(.58),-.70,.70);
  serveShot(p,v,spin,0,spin.clone(),serveSpeed,explicitCourse?destination:null,isLowCut);
 }else{
  let depth=clamp(lerp(lerp(.18,1.04,effort),.24,brush),.18,1.12);
  if(escape>0)depth=lerp(depth,.64,escape);
  // Backspin slows the ball slightly; no fixed target speed overrides the gesture.
  if(top<-.12&&escape<.25){speed-=drive*.14*clamp(-top/2,0,1);depth=Math.max(.32,depth-.18*clamp(-top/2,0,1))}
  if(top>.12&&escape<.25)speed+=.25*clamp(top/2,0,1);
  if(!isLowCut&&speed>8&&forward>4&&escape<.25){depth=Math.max(depth,lerp(1.17,PLAYER_AIM_END,smooth01((forward-4)/12)));spin.x=dir*Math.max(Math.abs(spin.x),45+forward*8);}
  // Recalculate aim at EACH candidate depth so its projected direction
  // stays aligned with the actual swipe, including difficult recoveries.
  const aimAt=d=>explicitCourse?courseAt(d):destination;
  // A physically intercepted edge can be scooped back from table height.
  // Try the player's direction first; a same-side safe lane is the fallback
  // if crossing the near sidewall before gaining height would be impossible.
  if(igClubLocalPlay()&&edgeRecovery.has(p)&&p.y<.16){
   let lift=null;
   for(const d of [clamp(depth,.45,1.08),.82,1.14]){
    const requested=clamp(aimAt(d),-.72,.72),nearSide=Math.sign(p.x||1)*.68;
    for(const lane of [requested,lerp(requested,nearSide,.55),nearSide]){
     const q=solveOrdinaryReturn(p.x,p.y,p.z,0,0,-1,lane,d,clamp(speed,3.0,5.2),false,true);
     if(q){lift={q,lane};break;}
    }
    if(lift)break;
   }
   if(lift){spin.set(0,0,0);v.set(...lift.q.u);edgeRecovery.delete(p);momentSlow.delete(p);return {dx,dy,dominantSide,escape:0,smash:false,destination:lift.lane};}
  }
  if(isLowCut){
   // A stronger cut can travel deeper instead of gaining a tall, near-vertical arc.
   // Try a few legal depths with a low net window while preserving swipe direction.
   const cutEffort=smooth01((Math.max(back,-top*1.25,forward*.55)-.15)/12);
   const rotation=clamp(spin.x/70,0,1);
   // Soft touch = short, hard stroke = deeper. At the same power, a
   // heavier brush keeps the placement a little shorter.
   const cutDepth=clamp(.27+.96*cutEffort-.14*rotation,.20,1.12);
   const cutSpeed=clamp(base+cutDrive+Math.min(2.8,drive*.16)+sideDrive*.30,base,7.6);
   const cutAimAt=d=>clamp(aimAt(d),-.735,.735);
   const depths=[cutDepth,clamp(cutDepth-.10,.20,1.20),clamp(cutDepth+.10,.20,1.20),clamp(cutDepth+.19,.20,1.20)];
   let cut=null;
   for(const scale of [1,.80,.55]){
    for(const d of new Set(depths)){
     const q=solveReturn(p.x,p.y,p.z,spin.x*scale,spin.y*scale,dir,cutAimAt(d),d,cutSpeed,false,true,[.245,.33],true);
     if(!q)continue;
     // Keep the chosen length first; do not send every shot to the far line
     // just to shave a few centimetres from its arc.
     const score=q.cost+Math.abs(d-cutDepth)*26+(1-scale)*4;
     if(!cut||score<cut.score)cut={q,d,scale,score};
    }
    if(cut)break;
   }
   // Difficult low/wide contacts can use a slightly higher legal clearance,
   // but still attempt the requested short/middle/deep placement.
   if(!cut){
    for(const d of new Set([cutDepth,clamp(cutDepth+.16,.20,1.20),.82])){
     const q=solveReturn(p.x,p.y,p.z,spin.x*.45,spin.y*.45,dir,cutAimAt(d),d,Math.min(cutSpeed,5),false,true,[.235,.39],true);
     if(!q)continue;const score=q.cost+Math.abs(d-cutDepth)*26;
     if(!cut||score<cut.score)cut={q,d,scale:.45,score};
    }
   }
   if(cut){
    spin.multiplyScalar(cut.scale);
    destination=cutAimAt(cut.d);v.set(...cut.q.u);
    return {dx,dy,dominantSide,escape,smash,destination};
   }
   // An unusually low or wide contact may need extra lift; keep the ordinary
   // legal-return solver as the fallback rather than inventing a point loss.
  }
  const solve=(sx,sy,d=depth)=>solveReturn(p.x,p.y,p.z,sx,sy,dir,aimAt(d),d,speed,false,true);
  const preferredX=spin.x,preferredY=spin.y;
  let result=solve(preferredX,preferredY),chosenX=preferredX,chosenY=preferredY,chosenDepth=depth;
  const actual=q=>q?Math.hypot(...q.u):0;
  const error=q=>q?Math.abs(actual(q)-speed):Infinity;
  const tried=new Set([preferredX+','+preferredY+','+depth]);
  function consider(sx,sy,d=depth){
   const key=sx+','+sy+','+d;if(tried.has(key))return;tried.add(key);
   const q=solve(sx,sy,d);
   if(q&&error(q)<error(result)){result=q;chosenX=sx;chosenY=sy;chosenDepth=d;}
  }
  // Human swing specifies desired speed, NOT an extra velocity multiplier.
  // First solve for that speed; if the contact is low or wide, find a
  // physically legal combination of topspin, arc and depth near that speed.
  if(!isLowCut&&forward>3&&escape<.25&&(!result||actual(result)<speed*.94)){
   const estimate=clamp(Math.round(Math.min(speed*8,100+Math.max(0,p.y-.08)*700)/15)*15,60,270);
   const magnitudes=[estimate,estimate-30,estimate+30,90,120,150,180,210,240,270,60,45]
     .filter(x=>x>=45&&x<=270);
   for(const magnitude of magnitudes){
    consider(dir*magnitude,preferredY);
    if(error(result)<speed*.035)break;
   }
   // Use the back white-line area when more depth permits a legal fast drive.
   if(error(result)>speed*.09){
    const deep=Math.max(depth,PLAYER_AIM_END);
    if(deep!==depth){
     const bestMagnitude=Math.abs(chosenX);
     for(const magnitude of [bestMagnitude,bestMagnitude-15,bestMagnitude+15,estimate]){
      if(magnitude>=0&&magnitude<=270)consider(dir*magnitude,preferredY,deep);
      if(error(result)<speed*.035)break;
     }
    }
   }
  }
  // Only an extreme position AND a hard swing that could not be fit to the
  // table may retain enough power to fly past the end.  It is a real flight
  // outside the table, never a random point loss or post-solve velocity boost.
  if(result&&shotRisk>.82&&escape<.25&&actual(result)<speed*.68){
   const longDepth=1.395+.16*smooth01((shotRisk-.82)/.18);
   consider(chosenX,chosenY,longDepth);
  }
  // Roll back excessive spin only when no physically valid arc exists.
  if(!result){for(const scale of [.7,.4,0]){consider(preferredX*scale,preferredY*scale,Math.min(depth,.85));if(result)break}}
  if(result){
   // Never rescale a solved launch: doing so changes the landing point.
   destination=aimAt(chosenDepth);spin.set(chosenX,chosenY,0);v.set(...result.u);
  }else if(p.y<.035&&(Math.abs(p.x)>.782||Math.abs(p.z)>1.39)){
   const lift=solveReturn(p.x,p.y,p.z,0,0,dir,clamp(aimAt(.77),-PLAYER_AIM_EDGE,PLAYER_AIM_EDGE),.77,Math.min(speed,5),false,true);
   spin.set(0,0,0);
   if(lift){destination=clamp(aimAt(.77),-PLAYER_AIM_EDGE,PLAYER_AIM_EDGE);v.set(...lift.u);}
   else v.set(0,1.0,.8);
   }else{
   const safe=solveReturn(p.x,p.y,p.z,0,0,dir,clamp(aimAt(.92),-PLAYER_AIM_EDGE,PLAYER_AIM_EDGE),.92,Math.min(speed,9),false,true);
   spin.set(0,0,0);
   if(safe){destination=clamp(aimAt(.92),-PLAYER_AIM_EDGE,PLAYER_AIM_EDGE);v.set(...safe.u);}
   else{const t=Math.max(.45,(Math.abs(p.z)+depth)/3);v.set((destination-p.x)/t,(.035-p.y+4.9*t*t)/t,dir*(Math.abs(p.z)+depth)/t)}
  }
 }
 return {dx,dy,dominantSide,escape,smash,destination};
}
export const TOSS_START_HEIGHT=.40,TOSS_START_Z=1.48,TOSS_VELOCITY=3.10;
// Ig-club offline edition: a missed toss is caught and waits for a new tap.
// Keep the original serve, CPU, online referee and other deployments untouched.
const offlineManualRetoss=igClubOffline;
const tossRecoveries=new WeakMap(),retossFlightCues=new WeakSet();
const TOSS_CATCH_HEIGHT=.14,TOSS_RETURN_TIME=.26;
let waitingRetoss=null,retossCourt=null;
const retossElement=id=>globalThis.document?.getElementById(id);
function canManualRetoss(p){
 return offlineManualRetoss&&p.z>0&&retossElement('modeLabel')?.textContent!=='オンライン対戦';
}
function showRetossHint(text){
 const hint=retossElement('hint');
 if(hint&&hint.textContent!==text)hint.textContent=text;
}
function retossTap(event){
 const retry=waitingRetoss;
 // Only a fresh primary tap on the court can launch the waiting ball.
 // Ignore taps behind an overlay and queued input from an inactive game.
 if(!retry||event.isPrimary!==true||event.button!==0||
    globalThis.document?.hidden||retossElement('menu')?.hidden===false||
    retossElement('pauseNotice')?.hidden===false||retossElement('result')?.hidden===false||
    performance.now()-retry.lastStep>220||retry.v.y!==0||
    Math.abs(retry.p.y-retry.y)>1e-8||!canManualRetoss(retry.p))return;
 retry.requested=true;
}
function bindRetossInput(){
 const court=retossElement('court');
 if(!court||court===retossCourt)return;
 retossCourt?.removeEventListener('pointerdown',retossTap);
 retossCourt=court;
 court.addEventListener('pointerdown',retossTap,{passive:true});
}
function clearRetoss(p,retry){
 tossRecoveries.delete(p);
 if(waitingRetoss===retry)waitingRetoss=null;
}
export function advanceToss(p,v,dt){
 const retry=tossRecoveries.get(p);
 if(retry){
  if(canManualRetoss(p)&&Math.abs(p.y-retry.y)<1e-8&&v.y===0){
   retry.lastStep=performance.now();
   retry.elapsed=Math.min(TOSS_RETURN_TIME,retry.elapsed+dt);
   const t=retry.elapsed/TOSS_RETURN_TIME,ease=t*t*(3-2*t);
   p.y=retry.y=lerp(TOSS_CATCH_HEIGHT,TOSS_START_HEIGHT,ease);
   // Keep the ball at the ready height until the player taps.
   // No downward velocity means the waiting ball cannot be struck or faulted.
   if(retry.requested&&retry.elapsed>=TOSS_RETURN_TIME){
    clearRetoss(p,retry);
    v.y=TOSS_VELOCITY;
    retossFlightCues.add(p);
    showRetossHint('トス上昇中… 落ちてきたら振る');
   }else if(retry.lastStep>=retry.nextHintAt){
    showRetossHint('タップでトス');
    retry.nextHintAt=retry.lastStep+150;
   }
   return;
  }
  // A fresh point or CPU serve can reuse the same vectors.
  clearRetoss(p,retry);
 }
 v.y-=9.8*dt;p.y+=v.y*dt;
 if(retossFlightCues.has(p)){
  if(!canManualRetoss(p))retossFlightCues.delete(p);
  else if(v.y<=0){
   retossFlightCues.delete(p);
   showRetossHint('落ちてきた球をスワイプ！');
  }
 }
 if(v.y<0&&p.y<.13&&canManualRetoss(p)){
  p.y=TOSS_CATCH_HEIGHT;v.y=0;
  const now=performance.now(),state={p,v,elapsed:0,y:p.y,lastStep:now,nextHintAt:now+150,requested:false};
  tossRecoveries.set(p,state);
  waitingRetoss=state;
  bindRetossInput();
  showRetossHint('タップでトス');
 }
}
// Shared contact slow motion for every local mode, including SpaceTour.
// Only incoming live balls remain slowed until the player stroke or point end.
// No on-screen announcement.
// Preserve the actual velocity, spin, rules and normal paddle input.
const momentSlow=new WeakMap(),liveFlightDirection=new WeakMap(),edgeRecovery=new WeakMap();
const SPECIAL_SLOW_DURATION=.50,SPECIAL_SLOW_FACTOR=.34;
const PLAYER_EDGE_SLOW_DURATION=.64,PLAYER_EDGE_SLOW_FACTOR=.25;
function startMomentSlow(p,playerEdge=false){
 if(!igClubLocalPlay())return;
 const incoming=liveFlightDirection.get(p);
 // The player's own shots must never trigger the live slow effect.
 if(incoming===false){momentSlow.delete(p);return;}
 // A ball that has entered humanPaddleStep is the actual match/practice
 // ball. Its rally state, not a timer or distance travelled, ends the slow.
 // Isolated trajectory planning/referee test vectors retain a bounded step
 // window and never hold a live game's presentation state.
 const live=typeof incoming==='boolean';
 const previous=momentSlow.get(p),factor=playerEdge?PLAYER_EDGE_SLOW_FACTOR:SPECIAL_SLOW_FACTOR;
 momentSlow.set(p,{live,remaining:playerEdge?PLAYER_EDGE_SLOW_DURATION:SPECIAL_SLOW_DURATION,
  factor:previous?.live&&previous.incoming===incoming?Math.min(previous.factor,factor):factor,
  x:p.x,y:p.y,z:p.z,incoming});
}
function observeMomentFlight(p,phase,incoming){
 if(!igClubOffline)return;
 if(phase!=='flight'||!igClubLocalPlay()){
  momentSlow.delete(p);edgeRecovery.delete(p);liveFlightDirection.delete(p);return;
 }
 const moment=momentSlow.get(p);
 // A returned ball/new point must never inherit the previous contact effect.
 if(!incoming||moment&&moment.incoming!==undefined&&moment.incoming!==incoming)momentSlow.delete(p);
 if(!incoming)edgeRecovery.delete(p);
 liveFlightDirection.set(p,incoming);
}
function momentStep(p,dt){
 const moment=momentSlow.get(p);
 if(!moment)return dt;
 if(!igClubLocalPlay()){
  momentSlow.delete(p);return dt;
 }
 if(moment.live)return dt*moment.factor;
 if(Math.hypot(p.x-moment.x,p.y-moment.y,p.z-moment.z)>.38){
  momentSlow.delete(p);return dt;
 }
 const slowed=Math.min(dt,moment.remaining);
 moment.remaining-=slowed;
 if(moment.remaining<=1e-9)momentSlow.delete(p);
 return dt-slowed*(1-moment.factor);
}
function rememberMomentPosition(p){
 const moment=momentSlow.get(p);
 if(moment){moment.x=p.x;moment.y=p.y;moment.z=p.z;}
}
// The space tournament has its own analytic flight after a legal bounce.
// Adapt that public trajectory API as well, without changing its powers,
// path geometry or ordinary flight fallback. The classic script is loaded
// before this ES module; its frozen API is copied, not mutated.
function installSpaceMomentSlow(){
 if(!igClubOffline)return;
 const api=globalThis.SpaceTour;
 if(typeof api?.step!=='function')return;
 const normalStep=api.step;
 globalThis.SpaceTour=Object.freeze({...api,step(a,p,v,dt){
  // An expired custom flight returns to advanceFlight in the same step.
  // Only consume the effect if this special trajectory really handles it.
  if(!a?.flight||a.flight.t>=a.flight.duration)return normalStep(a,p,v,dt);
  const result=normalStep(a,p,v,momentStep(p,dt));
  if(result?.handled)rememberMomentPosition(p);
  return result;
 }});
}
installSpaceMomentSlow();
export function advanceFlight(p,v,spin,dt){
 dt=momentStep(p,dt);
 const retained=activePracticeBall.get(p),oldX=p.x,oldY=p.y,oldZ=p.z;
 // Same arithmetic, order and decay as the original normal game.
 const x=spin.y*v.z-spin.z*v.y,y=spin.z*v.x-spin.x*v.z,z=spin.x*v.y-spin.y*v.x;
 v.x+=x*.022*dt;v.y+=y*.022*dt;v.z+=z*.022*dt;v.y-=9.8*dt;p.addScaledVector(v,dt);spin.multiplyScalar(Math.exp(-dt*.12));
 if(retained)retainedCollision(retained,p,v,oldX,oldY,oldZ,dt);
 rememberMomentPosition(p);
}
export function bounceVelocity(v,spin){
 v.y=-v.y*TABLE_RESTITUTION;v.z+=Math.sign(v.z)*clamp(spin.x*Math.sign(v.z)*.022,-.65,.65);v.x+=spin.y*Math.sign(v.z)*.012;
}
// The visual tabletop is 1.525 x 2.74 m. Sweep against the actual upper
// edge (the ball's sphere rounds the edge); a side-wall hit below the
// tabletop never counts as a legal bounce.
export function tableImpact(old,p,v){
 const R=BALL_RADIUS,W=.7625,L=1.37;
 if(v.y>=0||old.y<0||p.y>R||old.y<p.y||Math.min(old.x,p.x)>W+R||Math.max(old.x,p.x)<-W-R||Math.min(old.z,p.z)>L+R||Math.max(old.z,p.z)<-L-R)return null;
 const dx=p.x-old.x,dy=p.y-old.y,dz=p.z-old.z;
 const a=clamp((R-old.y)/dy,0,1),b=clamp(-old.y/dy,0,1);
 if(b<a||Math.abs(dy)<1e-10)return null;
 function coords(t){const x=old.x+dx*t,y=old.y+dy*t,z=old.z+dz*t;const ex=x-clamp(x,-W,W),ez=z-clamp(z,-L,L);return {x,y,z,ex,ez,d:ex*ex+y*y+ez*ez};}
 // On the broad flat top this is the fast path.
 const c=coords(a);if(old.y>=R&&c.ex===0&&c.ez===0)return {kind:'face',x:c.x,y:R,z:c.z,nx:0,ny:1,nz:0};
 // Outside the outline, find the earliest point on the sphere-edge envelope.
 // Squared distance to the rectangular top is convex along the linear sweep.
 const rr=R*R;let l=a,h=b;
 for(let i=0;i<12;i++){const m=l+(h-l)/3,n=h-(h-l)/3;if(coords(m).d<coords(n).d)h=n;else l=m;}
 let closest=(l+h)*.5;const end=coords(b);if(end.d<coords(closest).d)closest=b;
 if(coords(closest).d>rr+1e-10)return null;
 l=a;h=closest;for(let i=0;i<13;i++){const m=(l+h)*.5;if(coords(m).d<=rr)h=m;else l=m;}
 const q=coords(h),length=Math.hypot(q.ex,q.y,q.ez);if(length<1e-8||q.y<=.001)return null;
 const nx=q.ex/length,ny=q.y/length,nz=q.ez/length;const approach=v.x*nx+v.y*ny+v.z*nz;
 if(approach>=-.005)return null;
 // An inside center at an already-overlapping position is not a second bounce.
 if(Math.hypot(q.ex,q.ez)<1e-5)return null;
 return {kind:'edge',x:q.x,y:q.y,z:q.z,nx,ny,nz};
}
export function tableContact(old,p,v){return tableImpact(old,p,v)!==null;}
export function resolveTableImpact(p,v,spin,impact){
 p.set(impact.x,impact.y,impact.z);
 if(impact.kind==='face'){p.y=BALL_RADIUS;bounceVelocity(v,spin);return;}
 const {nx,ny,nz}=impact,d=v.x*nx+v.y*ny+v.z*nz;
 if(d<0){const impulse=-1.56*d;v.x=(v.x+impulse*nx)*.90;v.y=(v.y+impulse*ny)*.90;v.z=(v.z+impulse*nz)*.90;}
 // Move just outside the solid top edge, not up onto the flat face.
 p.x+=nx*.001;p.y+=ny*.001;p.z+=nz*.001;spin.multiplyScalar(.78);
 const playerEdge=igClubLocalPlay()&&impact.z>0&&liveFlightDirection.get(p)===true;
 if(playerEdge){
  // A sharp edge still drops and escapes outwards, but dissipates enough
  // energy at contact to leave the receiving player a genuine chance.
  v.x=clamp(v.x,-2.8,2.8);v.y=Math.max(v.y,-.75);v.z=clamp(v.z,-3.0,5.4);
  edgeRecovery.set(p,{nx,nz,engaged:false});
 }
 startMomentSlow(p,playerEdge);
}

export function netImpact(old,p,v,spin){
 if(old.z*p.z<=0&&old.z!==p.z){let t=old.z/(old.z-p.z),y=old.y+(p.y-old.y)*t,x=old.x+(p.x-old.x)*t;if(Math.abs(x)<.86&&y<.187&&y>-.04){
 const dir=Math.sign(v.z),speed=Math.abs(v.z),clearance=y+Math.max(0,v.y)*.012+Math.min(.008,speed*.0015);
 if(clearance>=.177&&y>=.172){p.set(x,Math.max(.188,y),dir*.043);v.z=dir*clamp(speed*.25,.28,1.45);v.y=clamp(v.y*.28,-.15,.48);v.x*=.45;spin.multiplyScalar(.45);startMomentSlow(p);return 'in';}
 p.set(x,Math.max(.045,y),-dir*.045);v.set(v.x*.18,Math.max(0,v.y*.12),-dir*clamp(speed*.13,.18,.75));spin.multiplyScalar(.15);return 'fall';
 }}return null;
}
export function netFall(p,v,dt,state){
 dt=momentStep(p,dt);
 state.netRecovery+=dt;let done=false;
 if(state.netRoll>0){
  p.y=.035;p.x+=v.x*dt;p.z+=v.z*dt;v.multiplyScalar(Math.exp(-dt*4.5));state.netRoll+=dt;
  done=state.netRoll>.65||Math.abs(p.x)>.76||Math.abs(p.z)>1.37;
 }else{
  v.y-=9.8*dt;p.addScaledVector(v,dt);
  if(p.y<=.035){p.y=.035;v.y=0;v.x*=.55;v.z*=.55;state.netRoll=dt;}
 }
 done=done||state.netRecovery>1.5;
 if(done){momentSlow.delete(p);edgeRecovery.delete(p);}
 else rememberMomentPosition(p);
 return done;
}
export function outOfBounds(p){return p.y<-.75||Math.abs(p.z)>3.8||Math.abs(p.x)>3;}
export function substepCount(v){return Math.max(1,Math.min(128,Math.ceil(v.length()/(240*.025))));}
export function timeScale(phase,incoming,vz){return phase==='flight'&&incoming&&Math.abs(vz)>6.5?.55:.72;}
export function pushOffPaddle(T,p,bat,side=0){const normal=new T.Vector3(0,0,side===0?-1:1).applyQuaternion(bat.quaternion);const gap=p.clone().sub(bat.position).dot(normal),clearance=BLADE_HALF_THICKNESS+BALL_RADIUS+.001;if(gap<clearance)p.addScaledVector(normal,clearance-gap);}
export function keepPaddleAboveTable(g,bounds){if(Math.abs(g.position.x)>1.12||Math.abs(g.position.z)>1.72||g.position.y>.34)return;g.updateMatrixWorld(true);bounds.setFromObject(g);if(bounds.min.x<.7625&&bounds.max.x>-.7625&&bounds.min.z<1.37&&bounds.max.z> -1.37&&bounds.min.y<.012){g.position.y+=.012-bounds.min.y;g.updateMatrixWorld(true)}}
// The pointer determines the base height; receiving assistance is independent.
const smooth01=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
export function receiveHeight(target,p,v,incoming,bounces,serving,spin=null){
 const normal=bladeHeight(target.z),base=clamp(Number.isFinite(target.y)?target.y:normal,PLAYER_LOWEST,normal);
 // The lowest position is available outside the table, never through the
 // tabletop. Manual height can be requested at the rear; the mesh guard below
 // handles overlap with the actual table continuously.
 const outside=target.z>1.58||Math.abs(target.x)>1.00;
 const minHeight=outside?PLAYER_LOWEST:Math.min(normal,.194);
 const manual=base<normal-.015;
 const manualLow=smooth01((normal-base)/.31);
 if(manual)return {height:Math.max(base,minHeight),low:manualLow};
 if(!incoming||v.z<=.05||bounces<(serving?2:1)||p.z<=0)return {height:normal,low:0};
 const t=(target.z-.035-p.z)/v.z;
 if(t<-.040||t>.43)return {height:normal,low:0};
 const time=Math.max(0,t),ax=(spin?.y||0)*v.z*.022,ay=-9.8-(spin?.x||0)*v.z*.022;
 const x=p.x+v.x*time+.5*ax*time*time,y=p.y+v.y*time+.5*ay*time*time;
 if(y<(outside?-.62:.015))return {height:normal,low:0};
 const align=1-smooth01((Math.abs(x-target.x)-.16)/.27);
 const approach=(1-smooth01((t-.27)/.16))*smooth01((t+.040)/.040);
 const weight=align*approach;
 const up=clamp(y-normal-.09,0,.27)*weight;
 const low=smooth01((normal-.12-y)/.10)*weight;
 // At the edge, follow an already legal low ball below table level.
 const down=outside?clamp(normal-y-.045,0,normal-PLAYER_LOWEST)*weight:Math.min(Math.max(0,normal-.194),.12)*low;
 return {height:clamp(normal+up-down,minHeight,normal+.27),low};
}
// Only an observed legal incoming edge can enable the pickup aid. The
// player still has to steer towards its real position; no automatic hit or
// extra hitbox. A low paddle is moved outside the solid table before lowering.
function edgePickup(target,p,v,incoming,bounces,serving,recent){
 const edge=edgeRecovery.get(p);
 if(!edge||!igClubLocalPlay()||!incoming||bounces<(serving?2:1)||p.z<=0)return null;
 if(p.y<-.68||Math.abs(p.x)>2.45||p.z>2.65){edgeRecovery.delete(p);return null;}
 const lead=.008,px=p.x+v.x*lead,py=p.y+v.y*lead-4.9*lead*lead,pz=p.z+v.z*lead;
 const side=Math.sign(edge.nx||px),sideEdge=Math.abs(edge.nx)>.15;
 const dx=Math.abs(px-target.x),dz=Math.abs(pz-target.z);
 // A portrait screen restricts lateral drag. A clear move to the correct
 // side counts as aiming; pointing at the middle/wrong side does not.
 const sideIntent=sideEdge&&target.x*side>.22&&dx<1.02;
 const aiming=(dx<.43||sideIntent)&&dz<(edge.engaged ? .94 : .78);
 if(!aiming){edge.engaged=false;return null;}
 if(!recent&&!edge.engaged&&!(dx<.27&&dz<.36))return null;
 edge.engaged=true;
 let x=clamp(px,target.x-.88,target.x+.88),z=clamp(pz+.022,target.z-.78,target.z+.78);
 if(py<.15){
  const canSide=sideEdge&&Math.abs(px)>.74,canEnd=pz>1.33;
  // The centre is far enough outside for the real .18 m blade to clear the
  // tabletop, while its inner edge can still meet a glancing ball.
  if(canSide)x=side*Math.max(.955,Math.abs(x));
  else if(canEnd)z=Math.max(1.58,z);
 }
 return {x:clamp(x,-2.45,2.45),z:clamp(z,PLAYER_NEAR_NET,2.45),height:clamp(py,-.46,.39),low:0};
}
// Practice-only retained-ball physics. Use the existing instanced mesh;
// only tabletop/near-table balls enter a small 2D spatial grid. Floor balls
// are never included in the collision broad phase.
const retainedScenes=new WeakMap(),activePracticeBall=new WeakMap();
const onPracticeTable=q=>Math.abs(q.x)<=.797&&Math.abs(q.z)<=1.405&&q.y>=.022&&q.y<=.16;
const nearPracticeTable=q=>Math.abs(q.x)<1.10&&Math.abs(q.z)<1.68&&q.y>=-.035&&q.y<.44;
const RET_DIAM=2*BALL_RADIUS,RET_CELL=.14,RET_NX=18,RET_NZ=26,RET_X0=-1.26,RET_Z0=-1.82;
// Add to the existing contact-guide group instead of creating a setting or
// a second guide system. A single dynamic line buffer draws the real sphere
// outlines for all collision-enabled retained balls, only while ON.
const RET_GUIDE_RING=16,RET_GUIDE_VERTICES=RET_GUIDE_RING*3*2;
function retainedPracticeEnabled(){
 return igClubLocalPlay()&&['machine','rally','serve','challenge'].includes(igElement('mode')?.value);
}
function hideRetainedGuide(state){
 if(!state)return;
 state.guideWriting=false;
 if(state.guide){state.guide.visible=false;state.guide.geometry.setDrawRange(0,0);}
}
function beginRetainedGuide(state){
 state.guideWriting=false;state.guideCount=0;
 const toggle=igElement('hitDisplay');
 if(!toggle||toggle.hidden||toggle.getAttribute?.('aria-pressed')!=='true'){
  hideRetainedGuide(state);return;
 }
 const group=state.guideGroup||state.root.getObjectByName?.('collision-guides');
 if(!group?.visible){hideRetainedGuide(state);return;}
 if(!state.guide){
  const T=state.T;
  if(!T.BufferGeometry||!T.BufferAttribute||!T.LineSegments||!T.LineBasicMaterial)return;
  const template=new Float32Array(RET_GUIDE_VERTICES*3);let k=0;
  function point(i,plane){
   const a=i/RET_GUIDE_RING*Math.PI*2,x=Math.cos(a)*BALL_RADIUS,y=Math.sin(a)*BALL_RADIUS;
   if(plane===0){template[k++]=x;template[k++]=y;template[k++]=0;}
   else if(plane===1){template[k++]=x;template[k++]=0;template[k++]=y;}
   else{template[k++]=0;template[k++]=x;template[k++]=y;}
  }
  for(let plane=0;plane<3;plane++)for(let i=0;i<RET_GUIDE_RING;i++){point(i,plane);point(i+1,plane);}
  const positions=new Float32Array(600*template.length),geometry=new T.BufferGeometry(),attr=new T.BufferAttribute(positions,3);
  if(T.DynamicDrawUsage!==undefined)attr.setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',attr);geometry.setDrawRange(0,0);
  const wire=new T.LineSegments(geometry,new T.LineBasicMaterial({color:0xffed86,depthTest:false,depthWrite:false,transparent:true,opacity:.9}));
  wire.name='retained-ball-contact-guides';wire.frustumCulled=false;wire.renderOrder=80;wire.visible=false;
  // A reset can clear the source mesh before drawLoose writes any instances.
  // Never render stale lines in that case, even in a paused practice frame.
  wire.onBeforeRender=()=>{if(state.mesh.count===0||!retainedPracticeEnabled())hideRetainedGuide(state);};
  group.add(wire);state.guide=wire;state.guideGroup=group;state.guideOffsets=template;state.guidePositions=positions;state.guideAttr=attr;
 }
 state.guideWriting=true;
}
function appendRetainedGuide(state,item){
 if(!state.guideWriting||state.guideCount>=600||!nearPracticeTable(item.q))return;
 // The exact centres used by retainedCollision/solveRetainedPair and drawn
 // by the instanced mesh. Ordinary floor decorations have no collision wire.
 if(!item.owned&&!onPracticeTable(item.q))return;
 const o=state.guideOffsets,a=state.guidePositions,q=item.q,base=state.guideCount*o.length;
 for(let i=0;i<o.length;i+=3){a[base+i]=o[i]+q.x;a[base+i+1]=o[i+1]+q.y;a[base+i+2]=o[i+2]+q.z;}
 state.guideCount++;
}
function finishRetainedGuide(state){
 if(!state.guideWriting||!state.guide)return;
 const count=state.guideCount,attr=state.guideAttr,wire=state.guide;
 wire.geometry.setDrawRange(0,count*RET_GUIDE_VERTICES);wire.visible=count>0;
 if(count){
  // Limit the GPU upload to the used prefix when supported by Three.js.
  if(attr.clearUpdateRanges&&attr.addUpdateRange){attr.clearUpdateRanges();attr.addUpdateRange(0,count*RET_GUIDE_VERTICES*3);}
  attr.needsUpdate=true;
 }
}
function clearRetainedState(state){
 state.tracks.length=0;state.table.length=0;state.moving.clear();state.lastCount=0;state.sinceDraw=0;
 state.tableEpoch++;state.gridDirty=true;hideRetainedGuide(state);
}
function capRetainedVelocity(u){
 const speed=Math.hypot(u.x,u.y,u.z);if(speed>8.5)u.multiplyScalar(8.5/speed);
}
function addRetainedTable(state,item){
 if(item.tableEpoch===state.tableEpoch)return;
 item.tableEpoch=state.tableEpoch;state.table.push(item);state.gridDirty=true;
}
function rebuildRetainedGrid(state){
 if(!state.gridDirty)return;
 for(const i of state.usedCells)state.cells[i].length=0;
 state.usedCells.length=0;
 for(const item of state.table){
  const q=item.q;if(!nearPracticeTable(q))continue;
  const ix=Math.floor((q.x-RET_X0)/RET_CELL),iz=Math.floor((q.z-RET_Z0)/RET_CELL);
  if(ix<0||ix>=RET_NX||iz<0||iz>=RET_NZ)continue;
  const index=ix+iz*RET_NX,bucket=state.cells[index];
  if(!bucket.length)state.usedCells.push(index);bucket.push(item);
 }
 state.gridDirty=false;
}
function queryRetained(state,minX,maxX,minZ,maxZ,fn){
 if(maxX<RET_X0||minX>RET_X0+RET_NX*RET_CELL||maxZ<RET_Z0||minZ>RET_Z0+RET_NZ*RET_CELL)return;
 rebuildRetainedGrid(state);
 const x0=clamp(Math.floor((minX-RET_X0)/RET_CELL),0,RET_NX-1),x1=clamp(Math.floor((maxX-RET_X0)/RET_CELL),0,RET_NX-1);
 const z0=clamp(Math.floor((minZ-RET_Z0)/RET_CELL),0,RET_NZ-1),z1=clamp(Math.floor((maxZ-RET_Z0)/RET_CELL),0,RET_NZ-1);
 for(let iz=z0;iz<=z1;iz++)for(let ix=x0;ix<=x1;ix++){
  const bucket=state.cells[ix+iz*RET_NX];
  for(let i=0;i<bucket.length;i++)if(fn(bucket[i])===true)return;
 }
}
function findRetainedState(T,bat,p){
 if(!retainedPracticeEnabled())return null;
 const root=bat?.parent;if(!root?.isScene||!T?.Matrix4||!T?.Vector3)return null;
 if(retainedScenes.has(root))return retainedScenes.get(root);
 let mesh=null;
 root.traverse(node=>{
  const size=node.geometry?.parameters;
  if(!mesh&&node.isInstancedMesh&&size?.radius===BALL_RADIUS&&size.widthSegments===12&&size.heightSegments===8&&node.instanceMatrix?.array?.length===600*16)mesh=node;
 });
 if(!mesh)return null;
 const state={mesh,root,tracks:[],table:[],moving:new Set(),lastCount:0,sinceDraw:0,drawDt:0,
  tableEpoch:0,serial:0,stepStamp:0,pairStamp:0,pairCursor:0,gridDirty:true,
  cells:Array.from({length:RET_NX*RET_NZ},()=>[]),usedCells:[],pairActive:[],
  scratch:new T.Matrix4(),previous:new T.Vector3(),previousRotation:new T.Quaternion(),T};
 const write=mesh.setMatrixAt.bind(mesh);
 mesh.setMatrixAt=function(index,matrix){
  const e=matrix.elements,x=e[12],y=e[13],z=e[14];
  if(index===0){
   state.drawPractice=retainedPracticeEnabled();
   if(!state.drawPractice){clearRetainedState(state);write(index,matrix);return;}

   if(mesh.count<state.lastCount)clearRetainedState(state);
   // At the 600-ball cap, the source discards its first ball. Preserve IDs
   // when the remaining source positions demonstrate that shift.
   if(mesh.count===600&&state.lastCount===600&&state.tracks[0]&&state.tracks[1]){
    const a=state.tracks[0].raw,b=state.tracks[1].raw;
    if(Math.hypot(x-a.x,y-a.y,z-a.z)>.10&&Math.hypot(x-b.x,y-b.y,z-b.z)<.025){
     const removed=state.tracks.shift();state.moving.delete(removed);
    }
   }
   state.table.length=0;state.tableEpoch++;state.gridDirty=true;
   state.drawDt=state.sinceDraw;state.sinceDraw=0;beginRetainedGuide(state);
  }
  if(!state.drawPractice){write(index,matrix);return;}
  let item=state.tracks[index];
  if(!item){item={raw:new T.Vector3(x,y,z),q:new T.Vector3(x,y,z),u:new T.Vector3(),
   id:++state.serial,samples:0,tableEpoch:-1,owned:false,above:false,integrated:-1,pairTag:-1};state.tracks[index]=item;}
  if(!item.owned){
   const dx=x-item.raw.x,dy=y-item.raw.y,dz=z-item.raw.z,travel=Math.hypot(dx,dy,dz);
   if(state.drawDt>.001&&travel<.32){item.u.set(dx/state.drawDt,dy/state.drawDt,dz/state.drawDt);capRetainedVelocity(item.u);}
   else if(travel>=.32)item.u.set(0,0,0);
   item.q.set(x,y,z);
  }
  item.raw.set(x,y,z);item.samples++;
  // Take over all retained tabletop balls once two source samples reveal
  // their momentum, not only balls hit by the player. This allows untouched
  // rolling balls to collide with each other as well.
  if(!item.owned&&item.samples>=2&&onPracticeTable(item.q))wakeRetained(state,item);
  if(item.owned){
   const out=state.scratch.copy(matrix);out.elements[12]=item.q.x;out.elements[13]=item.q.y;out.elements[14]=item.q.z;write(index,out);
  }else write(index,matrix);
  if(item.owned?nearPracticeTable(item.q):onPracticeTable(item.q)){addRetainedTable(state,item);appendRetainedGuide(state,item);}
  if(index===mesh.count-1){state.tracks.length=mesh.count;state.lastCount=mesh.count;finishRetainedGuide(state);}
 };
 retainedScenes.set(root,state);
 return state;
}
function wakeRetained(state,item){
 if(!item.owned){item.owned=true;item.above=item.q.y>=.022;}
 state.moving.add(item);
 if(nearPracticeTable(item.q))addRetainedTable(state,item);
}
function sphereTime(x,y,z,dx,dy,dz){
 const aa=dx*dx+dy*dy+dz*dz,bb=x*dx+y*dy+z*dz,c=x*x+y*y+z*z-RET_DIAM*RET_DIAM;
 if(bb>=0||aa<1e-14)return null;
 if(c<=0)return 0;
 const disc=bb*bb-aa*c;if(disc<0)return null;
 const t=(-bb-Math.sqrt(disc))/aa;return t>=0&&t<=1?t:null;
}
function sweptSphereTime(ax,ay,az,bx,by,bz,item){
 return sphereTime(ax-item.q.x,ay-item.q.y,az-item.q.z,bx-ax,by-ay,bz-az);
}
// Active flight versus nearby retained balls; continuous collision so a fast
// smash cannot pass through a sphere even between fixed physics steps.
function retainedCollision(state,p,v,ax,ay,az,dt,exclude=null){
 if(!state?.table.length||Math.min(ay,p.y)>.53||Math.max(ay,p.y)<-.12)return false;
 let best=null,time=2;
 const pad=RET_DIAM+.012;
 queryRetained(state,Math.min(ax,p.x)-pad,Math.max(ax,p.x)+pad,Math.min(az,p.z)-pad,Math.max(az,p.z)+pad,item=>{
  if(item===exclude||!nearPracticeTable(item.q))return;
  const t=sweptSphereTime(ax,ay,az,p.x,p.y,p.z,item);
  if(t!==null&&t<time){best=item;time=t;}
 });
 if(!best)return false;
 const x=lerp(ax,p.x,time),y=lerp(ay,p.y,time),z=lerp(az,p.z,time);
 let nx=x-best.q.x,ny=y-best.q.y,nz=z-best.q.z;
 const n=Math.hypot(nx,ny,nz);if(n<1e-8)return false;
 nx/=n;ny/=n;nz/=n;
 const u=best.u,relative=(v.x-u.x)*nx+(v.y-u.y)*ny+(v.z-u.z)*nz;
 if(relative>=-.001)return false;
 wakeRetained(state,best);
 const impulse=-.86*relative;
 v.x+=nx*impulse;v.y+=ny*impulse;v.z+=nz*impulse;
 u.x-=nx*impulse;u.y-=ny*impulse;u.z-=nz*impulse;capRetainedVelocity(u);
 if(best.q.y<=BALL_RADIUS+.002&&u.y<0)u.y=0;
 p.set(best.q.x+nx*(RET_DIAM+.001),best.q.y+ny*(RET_DIAM+.001),best.q.z+nz*(RET_DIAM+.001));
 p.addScaledVector(v,dt*(1-time));
 return true;
}
function retainedFloor(q){return Math.abs(q.x)<3.4&&Math.abs(q.z)<4.6?-.731:-.755;}
function constrainRetained(item,dt,drag=true){
 const q=item.q,u=item.u;
 const atTable=item.above&&Math.abs(q.x)<=.782&&Math.abs(q.z)<=1.39;
 const floor=atTable?BALL_RADIUS:retainedFloor(q);
 if(!atTable&&q.y<BALL_RADIUS)item.above=false;
 if(q.y<=floor){
  q.y=floor;
  if(u.y<-.55)u.y=-u.y*(atTable ? .55 : .40);
  else if(u.y<0)u.y=0;
  if(drag){const f=Math.exp(-dt*(atTable?2.4:4.0));u.x*=f;u.z*=f;}
 }
 return floor;
}
// Symmetric equal-mass sphere collision. Both bodies receive the impulse;
// 3D separation prevents balls from remaining buried in a dense group.
// A swept relative test also catches high-speed glancing collisions.
function solveRetainedPair(state,a,b,dt,allowSweep){
 const q=a.q,r=b.q,u=a.u,w=b.u;
 let dx=q.x-r.x,dy=q.y-r.y,dz=q.z-r.z,dist=Math.hypot(dx,dy,dz),sweep=null;
 if(dist>RET_DIAM+.00025){
  if(!allowSweep||a.ccdStamp===state.stepStamp||b.ccdStamp===state.stepStamp)return false;
  const ax=a.integrated===state.stepStamp?a.oldX:q.x,ay=a.integrated===state.stepStamp?a.oldY:q.y,az=a.integrated===state.stepStamp?a.oldZ:q.z;
  const bx=b.integrated===state.stepStamp?b.oldX:r.x,by=b.integrated===state.stepStamp?b.oldY:r.y,bz=b.integrated===state.stepStamp?b.oldZ:r.z;
  const t=sphereTime(ax-bx,ay-by,az-bz,(q.x-ax)-(r.x-bx),(q.y-ay)-(r.y-by),(q.z-az)-(r.z-bz));
  if(t===null)return false;
  const x=lerp(ax,q.x,t),y=lerp(ay,q.y,t),z=lerp(az,q.z,t),xx=lerp(bx,r.x,t),yy=lerp(by,r.y,t),zz=lerp(bz,r.z,t);
  dx=x-xx;dy=y-yy;dz=z-zz;dist=Math.hypot(dx,dy,dz);
  sweep={x,y,z,xx,yy,zz,t};
 }
 let nx,ny,nz;
 if(dist<1e-7){
  // Deterministic horizontal separation for exactly coincident centres.
  const angle=((a.id*97+b.id*173)%360)*Math.PI/180;nx=Math.cos(angle);ny=0;nz=Math.sin(angle);
 }else{nx=dx/dist;ny=dy/dist;nz=dz/dist;}
 const relative=(u.x-w.x)*nx+(u.y-w.y)*ny+(u.z-w.z)*nz;
 const penetration=RET_DIAM-dist;
 if(relative>=-.001&&penetration<.00035)return false;
 if(sweep&&relative>=-.001)return false;
 wakeRetained(state,a);wakeRetained(state,b);
 if(sweep){
  q.set(sweep.x,sweep.y,sweep.z);r.set(sweep.xx,sweep.yy,sweep.zz);
 }
 if(relative<-.001){
  const j=-.86*relative;u.x+=nx*j;u.y+=ny*j;u.z+=nz*j;w.x-=nx*j;w.y-=ny*j;w.z-=nz*j;
  capRetainedVelocity(u);capRetainedVelocity(w);
 }
 if(penetration>.00025){
  const move=(penetration-.00015)*.5;
  q.x+=nx*move;q.y+=ny*move;q.z+=nz*move;r.x-=nx*move;r.y-=ny*move;r.z-=nz*move;
  if(penetration>.0015){a.needsSeparation=true;b.needsSeparation=true;}
 }
 if(sweep){
  const left=dt*(1-sweep.t);
  q.addScaledVector(u,left);r.addScaledVector(w,left);
 }
 constrainRetained(a,0,false);constrainRetained(b,0,false);
 a.ccdStamp=state.stepStamp;b.ccdStamp=state.stepStamp;
 return true;
}
function solveRetainedContacts(state,dt){
 if(!state.table.length||!state.moving.size)return;
 let budget=Math.min(7800,Math.max(900,state.table.length*30));
 // Only moving/new or disturbed balls query adjacent cells. Sleeping balls
 // enter a chain when a neighbour hits them. At most three local passes.
 for(let pass=0;pass<3;pass++){
  rebuildRetainedGrid(state);
  const active=state.pairActive;active.length=0;const tag=++state.pairStamp;
  for(const item of state.moving)if(nearPracticeTable(item.q)){item.pairTag=tag;active.push(item);}
  if(!active.length)break;
  let changed=false;
  const start=state.pairCursor%active.length;let processed=0;
  for(let k=0;k<active.length&&budget>0;k++){
   const a=active[(start+k)%active.length];processed++;
   const q=a.q,pad=RET_DIAM+.065;
   queryRetained(state,q.x-pad,q.x+pad,q.z-pad,q.z+pad,b=>{
    if(--budget<0)return true;
    if(a===b||!nearPracticeTable(b.q)||(b.pairTag===tag&&b.id<a.id))return;
    if(solveRetainedPair(state,a,b,dt,pass===0))changed=true;
   });
  }
  state.pairCursor=start+processed+1;
  if(changed)state.gridDirty=true;
  if(!changed||budget<=0)break;
 }
}
function stepRetained(state,dt){
 if(!state)return;
 state.sinceDraw+=dt;
 if(state.mesh.count===0){if(state.lastCount)clearRetainedState(state);return;}
 state.stepStamp++;
 for(const item of state.moving){
  const q=item.q,u=item.u,near=nearPracticeTable(q);
  item.oldX=q.x;item.oldY=q.y;item.oldZ=q.z;item.integrated=state.stepStamp;item.needsSeparation=false;
  u.y-=9.8*dt;q.addScaledVector(u,dt);
  // Reuse the same arena barrier dimensions for balls swept off the table.
  if(q.y>-.77&&q.y<-.065){
   if(Math.abs(q.z)<4.48&&Math.abs(q.x)>3.58&&Math.abs(item.oldX)<=3.58){
    const side=Math.sign(q.x);q.x=side*3.58;u.x=-side*Math.abs(u.x)*.52;u.z*=.84;
   }
   if(Math.abs(q.x)<3.62&&item.oldZ>=-4.88&&q.z< -4.88){q.z=-4.88;u.z=Math.abs(u.z)*.52;u.x*=.84;}
  }
  if(Math.abs(q.x)>8.75){const side=Math.sign(q.x);q.x=side*8.75;if(side*u.x>0)u.x*=-.48;}
  if(Math.abs(q.z)>10.64){const side=Math.sign(q.z);q.z=side*10.64;if(side*u.z>0)u.z*=-.48;}
  constrainRetained(item,dt);
  if(near||nearPracticeTable(q))state.gridDirty=true;
 }
 solveRetainedContacts(state,dt);
 for(const item of state.moving){
  const q=item.q,u=item.u;
  const floor=item.above&&Math.abs(q.x)<=.782&&Math.abs(q.z)<=1.39?BALL_RADIUS:retainedFloor(q);
  if(!item.needsSeparation&&q.y<=floor+.0004&&Math.abs(u.y)<.025&&Math.hypot(u.x,u.z)<.022){u.set(0,0,0);state.moving.delete(item);}
 }
}
function practiceRetainedBegin(T,bat,p,phase,dt){
 const state=findRetainedState(T,bat,p);
 if(!state){activePracticeBall.delete(p);hideRetainedGuide(retainedScenes.get(bat?.parent));return null;}
 stepRetained(state,dt);
 if(phase==='flight')activePracticeBall.set(p,state);else activePracticeBall.delete(p);
 state.previous.copy(bat.position);state.previousRotation.copy(bat.quaternion);
 return state;
}
// Ordinary racket contact only: the physical blade can bump a nearby ball,
// but it does not auto-lower, rotate to sweep, or gain clearing power.
function practiceRetainedPaddle(state,bat,dt){
 if(!state?.table.length)return;
 const a=state.previous,b=bat.position,dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,movement=Math.hypot(dx,dy,dz);
 if(movement<.0007)return;
 const speed=Math.min(5.5,movement/Math.max(dt,.001)),k=speed/movement;
 queryRetained(state,Math.min(a.x,b.x)-.32,Math.max(a.x,b.x)+.32,Math.min(a.z,b.z)-.32,Math.max(a.z,b.z)+.32,item=>{
  if(!nearPracticeTable(item.q)||Math.abs(item.q.y-b.y)>.37+Math.abs(dy))return;
  if(!contact(state.T,a,b,item.q,item.q,bat.quaternion,0,false,state.previousRotation))return;
  wakeRetained(state,item);
  item.u.x=dx*k*.8;item.u.z=dz*k*.8;
  item.u.y=clamp(Math.max(0,dy*k*.55)+.08,0,1.6);
  capRetainedVelocity(item.u);
 });
}
// Redraw the existing single backdrop canvas when a planet changes.
// No additional scene meshes, textures, lights or animations per frame.
const spaceScenery=new WeakMap();
function paintSpaceBackdrop(canvas,theme){
 const g=canvas?.getContext?.('2d');if(!g)return false;
 const w=canvas.width,h=canvas.height;if(w<100||h<100)return false;
 const accent='#'+(theme.color>>>0).toString(16).padStart(6,'0').slice(-6);
 let seed=(Math.imul(theme.index+17,2654435761)+Math.imul(theme.dimension+3,2246822519))>>>0;
 const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const bg=g.createLinearGradient(0,0,w,h);bg.addColorStop(0,'#020514');bg.addColorStop(.55,'#0a1733');bg.addColorStop(1,'#130a28');g.fillStyle=bg;g.fillRect(0,0,w,h);
 for(let i=0;i<4;i++){
  const x=rnd()*w,y=rnd()*h,r=(.23+rnd()*.40)*w,nebula=g.createRadialGradient(x,y,0,x,y,r);
  nebula.addColorStop(0,accent+(i===0?'72':'30'));nebula.addColorStop(.3,accent+'24');nebula.addColorStop(1,accent+'00');g.fillStyle=nebula;g.fillRect(0,0,w,h);
 }
 for(let i=0;i<420;i++){const x=rnd()*w,y=rnd()*h,r=.40+rnd()*1.45;g.globalAlpha=.24+.73*rnd();g.fillStyle=i%9===0?accent:'#e6efff';g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();if(i%47===0){g.fillRect(x-r*3,y-.5,r*6,1);g.fillRect(x-.5,y-r*3,1,r*6);}}
 g.globalAlpha=1;
 const family=theme.index%8,px=(family%2?.28:.73)*w,py=(.30+.10*(family%3))*h,pr=(.16+.035*(family%4))*h;
 const ring=family===0||family===3||family===6,tilt=-.20+.19*(family%4);
 function ringPath(front){g.save();g.translate(px,py);g.rotate(tilt);g.beginPath();g.ellipse(0,0,pr*1.65,pr*.38,0,0,front?Math.PI:Math.PI*2);g.strokeStyle=accent+(front?'b0':'5a');g.lineWidth=Math.max(3,pr*.073);g.stroke();g.restore();}
 if(ring)ringPath(false);
 const halo=g.createRadialGradient(px,py,pr*.82,px,py,pr*1.18);halo.addColorStop(0,accent+'00');halo.addColorStop(.55,accent+'65');halo.addColorStop(1,accent+'00');g.fillStyle=halo;g.fillRect(px-pr*1.25,py-pr*1.25,pr*2.5,pr*2.5);
 const surface=g.createRadialGradient(px-pr*.38,py-pr*.45,pr*.045,px,py,pr);surface.addColorStop(0,'#ecfaff');surface.addColorStop(.22,accent);surface.addColorStop(.70,accent+'90');surface.addColorStop(1,'#0b142e');
 g.fillStyle=surface;g.beginPath();g.arc(px,py,pr,0,Math.PI*2);g.fill();g.save();g.beginPath();g.arc(px,py,pr,0,Math.PI*2);g.clip();
 if(family===1||family===5){
  for(let i=0;i<42;i++){const x=px+(rnd()-.5)*2*pr,y=py+(rnd()-.5)*2*pr,r=(.035+.13*rnd())*pr;g.fillStyle=i%3?'#06102438':'#e8fbff38';g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();}
 }else if(family===2||family===7){
  for(let i=0;i<15;i++){g.strokeStyle=i%2?'#dfffff32':'#090e2b45';g.lineWidth=pr*(.025+rnd()*.05);g.beginPath();g.moveTo(px-pr,py-pr+i*pr*.14);g.bezierCurveTo(px-pr*.1,py-pr+i*pr*.14+pr*.22,px+pr*.2,py-pr+i*pr*.14-pr*.17,px+pr,py-pr+i*pr*.14);g.stroke();}
 }else{
  for(let i=0;i<12;i++){g.strokeStyle=i%2?'#fff6d932':'#23143b42';g.lineWidth=pr*(.035+(i%4)*.013);g.beginPath();g.ellipse(px,py-pr*.85+i*pr*.16,pr*1.18,pr*.18,tilt*.7,0,Math.PI*2);g.stroke();}
 }
 g.restore();if(ring)ringPath(true);
 const companions=family===4?3:family===6?2:1;
 for(let k=0;k<companions;k++){const x=(family%2?.72:.26)*w+(rnd()-.5)*w*.14,y=(.19+.17*k)*h,r=(.045+.035*rnd())*h;const q=g.createRadialGradient(x-r*.35,y-r*.35,0,x,y,r);q.addColorStop(0,'#d5ebff');q.addColorStop(.5,accent);q.addColorStop(1,'#16203e');g.fillStyle=q;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();}
 return true;
}
function updateSpaceScenery(bat,phase){
 if(!igClubLocalPlay()||igElement('mode')?.value!=='space'||igElement('menu')?.hidden!==true)return;
 const tour=globalThis.SpaceTour;
 tour?.observeReceiver?.(bat.position.x,bat.position.z);
 const root=bat?.parent,theme=tour?.arenaTheme?.();if(!root?.isScene||!theme||spaceScenery.get(root)===theme.key)return;
 let backdrop=null,alien=null;
 root.traverse(node=>{
  if(!backdrop&&node.isMesh&&node.geometry?.parameters?.width===48&&node.geometry?.parameters?.height===24&&Math.abs(node.position.z+17)<.1&&node.parent?.visible!==false)backdrop=node;
  if(!alien&&node.userData?.skin&&node.userData?.glow&&node.parent?.visible!==false)alien=node;
 });
 if(!backdrop)return;
 const texture=backdrop.material?.map;
 let painted=false;try{painted=paintSpaceBackdrop(texture?.image,theme);}catch{/* The original backdrop remains usable. */}
 if(painted){
  texture.needsUpdate=true;spaceScenery.set(root,theme.key);
  if(alien?.scale?.set){const family=theme.index%6;alien.scale.set(.87+family*.052,.92+(family%3)*.12,1);}
 }else spaceScenery.set(root,theme.key);
}
export function humanPaddleStep(T,bat,target,p,v,phase,incoming,bounces,serving,swing,recent,dt,bounds,spin=null){
 // The player paddle is already attached to the arena scene at this point.
 if(igClubOffline){enhanceIgArenaPointBoard(T,bat);updateSpaceScenery(bat,phase);}
 if(igClubOffline){observeMomentFlight(p,phase,incoming);updateTapServeAssist(bat,target,p,v,phase);}
 const retained=practiceRetainedBegin(T,bat,p,phase,dt);
 const flight=phase==='flight';
 if(flight){target.z=clamp(target.z,PLAYER_NEAR_NET,2.45);target.y=clamp(Number.isFinite(target.y)?target.y:bladeHeight(target.z),PLAYER_LOWEST,bladeHeight(target.z));}
 const pickup=flight?edgePickup(target,p,v,incoming,bounces,serving,recent):null;
 const receive=pickup||(flight?receiveHeight(target,p,v,incoming,bounces,serving,spin):{height:target.y,low:0});
 const follow=1-Math.exp(-dt*(pickup?155:130));
 bat.position.x=lerp(bat.position.x,pickup?pickup.x:target.x,follow);bat.position.z=lerp(bat.position.z,pickup?pickup.z:target.z,follow);
 if(phase==='toss')bat.position.y=lerp(bat.position.y,target.y,follow);
 else {const yDelta=(receive.height-bat.position.y)*(1-Math.exp(-dt*(pickup?52:24)));const speed=pickup?7.0:receive.height<.12||bat.position.y<.12?4.0:2.2;bat.position.y+=clamp(yDelta,-speed*dt,speed*dt);}
 const low=receive.low;
 const yaw=clamp(recent?swing.x*.10:0,-.42,.42)*(1-low*.65)*(pickup ? .25 : 1),pitch=clamp(recent?swing.y*.07:0,-.28,.28)*(1-low*.85)*(pickup ? .25 : 1);
 bat.rotation.y+=(yaw-bat.rotation.y)*Math.min(1,dt*22);
 bat.rotation.x+=(pitch-bat.rotation.x)*Math.min(1,dt*22);
 const crouch=flight&&!pickup?Math.max(frontStance(bat.position.z),low):0;
 bat.rotation.z+=(1.56*crouch-bat.rotation.z)*Math.min(1,dt*(pickup?85:flight?45:85));
 keepPaddleAboveTable(bat,bounds);
 if(flight&&bat.position.z<.45){bounds.setFromObject(bat);if(bounds.min.z<.025){bat.position.z+=.025-bounds.min.z;bat.updateMatrixWorld(true)}}
 practiceRetainedPaddle(retained,bat,dt);
}

// Trace an entire unobstructed flight from the same exact hit state used by the browser.
// Samples are pre-contact (before the net/table tests), just like step() in the game.
// The referee uses this path to validate the receiving player's real local hit.
export function traceFlight(T,origin){
 const p=new T.Vector3(...origin.p),v=new T.Vector3(...origin.v),spin=new T.Vector3(...origin.spin),old=new T.Vector3();
 let bounces=0,netTouched=false,phase='flight',time=0;
 const net={netRecovery:0,netRoll:0},samples=[];let terminal=null;
 for(let frame=0;frame<240*8&&!terminal;frame++){
  const n=substepCount(v),dt=1/(240*n);
  for(let k=0;k<n&&!terminal;k++){
   time+=dt;
   if(phase==='netfall'){if(netFall(p,v,dt,net))terminal={time,winner:1-origin.last,reason:'ネット',letPoint:false};continue}
   old.copy(p);advanceFlight(p,v,spin,dt);
   samples.push({time,p:p.toArray(),old:old.toArray(),v:v.toArray(),spin:spin.toArray(),bounces});
   const impact=netImpact(old,p,v,spin);
   if(impact){netTouched=true;if(impact==='fall'){phase='netfall';net.netRecovery=net.netRoll=0;continue}}
   const table=tableImpact(old,p,v);if(table){
    const side=table.z>0?0:1,expected=origin.serve&&bounces===0?origin.last:1-origin.last;
    if(bounces>=(origin.serve?2:1)){terminal={time,winner:origin.last,reason:'2バウンド',letPoint:false};break}
    if(side!==expected){terminal={time,winner:1-origin.last,reason:netTouched?'ネット':'アウト',letPoint:false};break}
    bounces++;resolveTableImpact(p,v,spin,table);
    if(origin.serve&&bounces===2&&netTouched){terminal={time,winner:0,reason:'レット・やり直し',letPoint:true};break}
   }
   if(outOfBounds(p)){const legal=bounces>=(origin.serve?2:1);terminal={time,winner:legal?origin.last:1-origin.last,reason:legal?'返球ミス':'アウト',letPoint:false};}
  }
 }
 return {samples,terminal:terminal||{time,winner:1-origin.last,reason:'アウト',letPoint:false}};
}


