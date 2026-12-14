import http from 'node:http';
import {EventEmitter} from 'node:events';
import {randomUUID,randomInt} from 'node:crypto';
import {WebSocketServer,WebSocket} from 'ws';
const origins=new Set(['https://mini-games-jhpr.onrender.com','https://hibiki2026.github.io','https://hibiki-table-tennis-online.onrender.com','null']);
const clients=new Map();
const rooms=new Map(),codes=new Map(),httpSessions=new Map();
const send=(ws,data)=>{if(ws.readyState===WebSocket.OPEN&&ws.bufferedAmount<65536)ws.send(JSON.stringify(data))};
function presenceSnapshot(){const now=Date.now(),live=[...clients.values()].filter(p=>p.ws.readyState===WebSocket.OPEN&&(!(p.ws instanceof HttpPeer)||now-p.ws.lastSeen<=35000));return {type:'presence',online:new Set(live.map(p=>p.visitor||p.id)).size,waiting:live.filter(p=>p.waiting&&!p.room).length};}
function status(){const snapshot=presenceSnapshot();for(const [ws] of clients)send(ws,snapshot);}
// Anonymous HTTP fallback for networks where WebSocket upgrades are unavailable.
class HttpPeer extends EventEmitter {
 constructor(){super();this.readyState=WebSocket.OPEN;this.bufferedAmount=0;this.events=[];this.latestState=null;this.stream=null;this.streamAt=0;this.presence=null;this.lastPresenceAt=0;this.lastSeen=Date.now();this.token=randomUUID();}
 send(raw){const m=JSON.parse(raw);if(m.type==='state'){this.latestState=m;if(this.stream&&Date.now()-this.streamAt>=25){this.streamAt=Date.now();this.writeStream(raw);}}else if(m.type==='presence')this.presence=m;else if(this.events.length<32)this.events.push(m);}
 writeStream(raw){const s=this.stream;if(!s||s.destroyed)return;if(s.writableLength>32768){s.end();this.stream=null;return;}s.write('data: '+raw+'\n\n');}
 drain(includeState=!this.stream){const a=this.events.splice(0),now=Date.now();if(this.presence||now-this.lastPresenceAt>=9500){a.push(presenceSnapshot());this.presence=null;this.lastPresenceAt=now;}if(this.latestState&&includeState){a.push(this.latestState);this.latestState=null;}return a;}
 close(){if(this.readyState!==WebSocket.OPEN)return;this.readyState=WebSocket.CLOSED;if(this.stream){this.stream.end();this.stream=null;}httpSessions.delete(this.token);this.emit('close');}
 terminate(){this.close();}
 ping(){}
}
const json=(res,status,data)=>{res.statusCode=status;res.end(JSON.stringify(data));};
async function body(req){let size=0,raw='';for await(const chunk of req){size+=chunk.length;if(size>8192)throw Error('too large');raw+=chunk;}return JSON.parse(raw||'{}');}
const server=http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type');
 const pathname=new URL(req.url,'http://localhost').pathname.replace(/\/+$/,'')||'/';
 if(req.method==='OPTIONS'){res.statusCode=204;return res.end();}
 if(req.method==='GET'&&pathname==='/api/stream'){const token=new URL(req.url,'http://localhost').searchParams.get('token'),peer=httpSessions.get(token);if(!peer)return json(res,410,{ok:false,error:'expired'});if(peer.stream)peer.stream.end();res.setHeader('Content-Type','text/event-stream');res.setHeader('X-Accel-Buffering','no');res.setHeader('Cache-Control','no-cache, no-transform');res.flushHeaders();peer.stream=res;peer.lastSeen=Date.now();peer.writeStream(JSON.stringify({type:'stream_ready'}));if(peer.latestState)peer.writeStream(JSON.stringify(peer.latestState));res.on('close',()=>{if(peer.stream===res)peer.stream=null;});return;}
 if(req.method==='GET'&&['/','/health','/presence'].includes(pathname)){const {online,waiting}=presenceSnapshot();return json(res,200,{ok:true,protocol:2,online,waiting});}
 if(req.method!=='POST'||!['/api/connect','/api/exchange','/api/close'].includes(pathname))return json(res,404,{ok:false,error:'not_found',path:pathname});
 try{const data=await body(req);
 if(pathname==='/api/connect'){
  if(clients.size>=500)return json(res,503,{ok:false,error:'full'});
  const peer=new HttpPeer();httpSessions.set(peer.token,peer);connectPeer(peer);console.log('HTTP fallback connected');return json(res,200,{ok:true,token:peer.token,events:peer.drain()});
 }
 const peer=httpSessions.get(data.token);
 if(!peer)return json(res,410,{ok:false,error:'expired'});
 peer.lastSeen=Date.now();
 if(pathname==='/api/close'){peer.close();return json(res,200,{ok:true});}
 if(Array.isArray(data.messages))for(const m of data.messages.slice(0,20)){if(m&&typeof m==='object')peer.emit('message',JSON.stringify(m));}
 return json(res,200,{ok:true,events:peer.drain(data.stream!==true||!peer.stream)});
 }catch{if(!res.headersSent)json(res,400,{ok:false,error:'bad_request'});else res.end();}
});
const wss=new WebSocketServer({noServer:true,maxPayload:4096});
server.on('upgrade',(req,socket,head)=>{if(new URL(req.url,'http://localhost').pathname.replace(/\/+$/,'')!=='/ws'||!origins.has(req.headers.origin)||clients.size>=500){console.log('upgrade rejected',JSON.stringify({path:req.url,origin:req.headers.origin||'(none)',count:clients.size}));socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');socket.destroy();return;}wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws));});
function leave(p){if(p.code){codes.delete(p.code);p.code=null;}p.waiting=false;if(!p.room)return;const room=rooms.get(p.room);rooms.delete(p.room);p.room=null;if(room)for(const q of room.players)if(q!==p){q.room=null;send(q.ws,{type:'opponent_left'});}}
function pair(a,b){if(a.code)codes.delete(a.code);if(b.code)codes.delete(b.code);a.code=b.code=null;const id=randomUUID();a.waiting=b.waiting=false;a.room=b.room=id;rooms.set(id,{players:[a,b],game:game()});send(a.ws,{type:'matched',room:id,side:0,opponent:b.name});send(b.ws,{type:'matched',room:id,side:1,opponent:a.name});}
wss.on('connection',ws=>{console.log('WebSocket connected');connectPeer(ws);});
function connectPeer(ws){const p={id:randomUUID(),ws,name:'ゲスト',visitor:null,waiting:false,room:null,alive:true,window:Date.now(),messages:0};clients.set(ws,p);ws.on('pong',()=>p.alive=true);ws.on('error',()=>{});ws.on('close',()=>{leave(p);clients.delete(ws);status()});send(ws,{type:'hello',id:p.id,protocol:1});status();ws.on('message',raw=>{const now=Date.now();if(now-p.window>=1000){p.window=now;p.messages=0;}if(++p.messages>90){ws.close(1008,'rate');return;}let m;try{m=JSON.parse(raw)}catch{return}if(!m||typeof m!=='object')return;
if(m.type==='hello'){if(typeof m.visitor==='string'&&/^[a-zA-Z0-9_-]{8,80}$/.test(m.visitor))p.visitor=m.visitor;if(typeof m.name==='string')p.name=m.name.trim().slice(0,24)||'ゲスト';status();}
else if(m.type==='create_code'){if(p.room)return;leave(p);let code;do{code=String(randomInt(100000,1000000));}while(codes.has(code));p.code=code;codes.set(code,p);send(ws,{type:'room_code',code});status();}
else if(m.type==='join_code'){if(p.room)return;const code=String(m.code||'');const host=codes.get(code);if(!host||host===p||host.room||host.ws.readyState!==WebSocket.OPEN){send(ws,{type:'room_error',message:'部屋が見つかりません。コードを確認してください。'});return;}leave(p);pair(host,p);status();}
else if(m.type==='queue'){if(p.room)return;if(p.code)leave(p);p.waiting=true;const other=[...clients.values()].find(q=>q!==p&&q.waiting&&!q.room&&q.ws.readyState===WebSocket.OPEN);if(other)pair(other,p);else send(ws,{type:'queued'});status();}
else if(m.type==='leave'){leave(p);status();}
else if(m.type==='input'&&p.room){const room=rooms.get(p.room);if(!room)return;const v=m.input;if(!v||![v.x,v.z].every(Number.isFinite))return;const i=room.players.indexOf(p);if(i<0)return;room.game.input[i]={x:clamp(v.x,-2.35,2.35),z:clamp(v.z,.25,2.45),y:clamp(Number.isFinite(v.y)?v.y:.32,.16,.72),sx:clamp(Number.isFinite(v.sx)?v.sx:0,-10,10),sy:clamp(Number.isFinite(v.sy)?v.sy:0,-4,4),sz:clamp(Number.isFinite(v.sz)?v.sz:0,-10,10)};const input=room.game.input[i],old=room.game.stroke[i],power=Math.hypot(input.sx,input.sz);if(power>.10){room.game.stroke[i]={sx:input.sx,sy:input.sy,sz:input.sz,at:now,power};}else if(old&&now-old.at>160)room.game.stroke[i]=null;}
});}
setInterval(()=>{for(const ws of httpSessions.values()){if(Date.now()-ws.lastSeen>35000)ws.close();else if(ws.stream&&!ws.stream.destroyed)ws.stream.write(': keepalive\n\n');}},5000).unref();
setInterval(()=>{for(const [ws,p] of clients){if(ws instanceof HttpPeer)continue;if(!p.alive){ws.terminate();continue;}p.alive=false;ws.ping();}},25000).unref();

// Authoritative two-player simulation; each player sees their own end of the table.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function solveReturn(x,y,z,sx,sy,dir,destX,depth,wantedSpeed,chance=false){
 const dt=1/(240*Math.max(1,Math.min(8,Math.ceil(wantedSpeed/6)))),decay=Math.exp(-dt*.12);
 function advance(q,u,n,gravity,record=false){
  let A=sx,B=sy,net=NaN,peak=q[1];
  for(let i=0;i<n;i++){
   const ux=u[0],uy=u[1],uz=u[2],oldZ=q[2],oldY=q[1];
   u[0]+=B*uz*.022*dt;u[1]+=(-A*uz*.022-gravity)*dt;u[2]+=(A*uy-B*ux)*.022*dt;
   q[0]+=u[0]*dt;q[1]+=u[1]*dt;q[2]+=u[2]*dt;
   A*=decay;B*=decay;
   if(record){peak=Math.max(peak,q[1]);if(oldZ*q[2]<=0&&oldZ!==q[2])net=oldY+(q[1]-oldY)*oldZ/(oldZ-q[2]);if(i<n-1&&q[1]<.035)return null;}
  }return {q,u,net,peak};
 }
 function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
 function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
 let best=null;
 const factor=1/(240*dt),ideal=(Math.abs(z)+depth)/(Math.max(.65,wantedSpeed)*dt);const candidates=new Set();for(let n=18;n<=264;n+=3)candidates.add(Math.round(n*factor));if(wantedSpeed>10){for(let k=-12;k<=40;k++)candidates.add(Math.max(1,Math.round(ideal+k*Math.max(1,ideal*.025))));for(let n=6;n<18;n++)candidates.add(Math.round(n*factor))}const response=new Map();{let prev=0;const g=[x,y,z],gu=[0,0,0],cols=[[0,0,0],[0,0,0],[0,0,0]],us=[[1,0,0],[0,1,0],[0,0,1]];let A=sx,B=sy;for(const n of [...candidates].sort((a,b)=>a-b)){for(;prev<n;prev++){for(let j=-1;j<3;j++){const q=j<0?g:cols[j],u=j<0?gu:us[j],ux=u[0],uy=u[1],uz=u[2];u[0]+=B*uz*.022*dt;u[1]+=(-A*uz*.022-(j<0?9.8:0))*dt;u[2]+=(A*uy-B*ux)*.022*dt;q[0]+=u[0]*dt;q[1]+=u[1]*dt;q[2]+=u[2]*dt;}A*=decay;B*=decay;}response.set(n,{g:g.slice(),cols:cols.map(q=>q.slice())});}}for(const n of candidates){
  const {g,cols}=response.get(n);
  const rhs=[destX-g[0],.035-g[1],dir*depth-g[2]],det=dot(cols[0],cross(cols[1],cols[2]));if(Math.abs(det)<1e-8)continue;
  const u=[dot(rhs,cross(cols[1],cols[2]))/det,dot(cols[0],cross(rhs,cols[2]))/det,dot(cols[0],cross(cols[1],rhs))/det];
  if(u[2]*dir<.65||Math.abs(u[0])>Math.max(5,wantedSpeed*.8)||u[1]>4.8)continue;
  const trial=advance([x,y,z],u.slice(),n,9.8,true);if(!trial||!Number.isFinite(trial.net)||trial.net<.245||trial.u[1]>=0)continue;
  const apex=.035+Math.pow(trial.u[1]*.75,2)/19.6;
  if(chance&&(apex<.43||apex>.66))continue;const cost=Math.abs(Math.abs(u[2])-wantedSpeed)*.65+Math.abs(trial.net-.31)*2+(chance?Math.abs(apex-.53)*12:Math.max(0,apex-.48)*5+Math.max(0,trial.peak-.65)*4);
  if(!best||cost<best.cost)best={u,cost,net:trial.net,apex,landing:trial.q,verticalAcceleration:-sx*u[2]*.022-9.8};
 }return best;
}

function solveServe(x,y,z,sx,sy,side){
 const dir=side===0?-1:1,dt=1/240,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));let best=null;
 for(let speed=2.6;speed<=5.4;speed+=.12)for(let vy=-3.4;vy<=1.3;vy+=.12){
 let X=x,Y=y,Z=z,U=0,V=vy,W=dir*speed,A=sx,B=sy,n=0,first=0,netY=0,landing=0,apex=0;
 for(let i=0;i<440;i++){
 const oldY=Y,oldZ=Z;const fx=B*W*.022,fy=-A*W*.022,fz=(A*V-B*U)*.022;
 U+=fx*dt;V+=(fy-9.8)*dt;W+=fz*dt;X+=U*dt;Y+=V*dt;Z+=W*dt;A*=Math.exp(-dt*.12);B*=Math.exp(-dt*.12);
 if(oldZ*Z<=0&&oldZ!==Z){netY=oldY+(Y-oldY)*oldZ/(oldZ-Z);if(netY<.225)break}
 if(oldY>=.035&&Y<.035){if(Math.abs(X)>.68||Math.abs(Z)>1.30||Math.sign(Z)!==(n===0?-dir:dir))break;n++;if(n===1)first=Z;else landing=Z;Y=.035;V=-V*.75;W+=Math.sign(W)*clamp(A*Math.sign(W)*.022,-.65,.65);U+=B*Math.sign(W)*.012;if(n===2){apex=.035+V*V/19.6;const target=side===1?.70:.58;if(netY>.225&&apex>=.17&&apex<=.55){const cost=Math.abs(Math.abs(landing)-target)*2+Math.abs(Math.abs(first)-.62)*.6+Math.abs(apex-.29)*3+Math.abs(X)*.8+Math.abs(speed-3.5)*.12;if(!best||cost<best.cost)best={speed,vy,cost,landing,apex,netY}}break}}
 if(Y<-.3||Math.abs(Z)>2.3)break;
 }
 }return best;
}

const openingServe=solveServe(0,.43,1.23,0,0,0)||{speed:3.3,vy:-.355};
function resetPoint(g){g.pointId=(g.pointId||0)+1;g.motionId=(g.motionId||0)+1;const total=g.score[0]+g.score[1],s=(g.score.every(x=>x>=10)?total-20:Math.floor(total/2))%2,d=s===0?1:-1;g.ball={x:0,y:.43,z:1.23*d,vx:0,vy:0,vz:0,sx:0,sy:0};g.shotLabel='';g.stroke=[null,null];g.last=s;g.bounces=0;g.serve=true;g.ready=Date.now()+1800;g.message='サーブ';g.running=false;}
function game(){const g={score:[0,0],bats:[{x:0,z:1.52,y:.32},{x:0,z:1.52,y:.32}],input:[{x:0,z:1.52,y:.32,sx:0,sz:0},{x:0,z:1.52,y:.32,sx:0,sz:0}],done:false};resetPoint(g);return g;}
function point(g,w,msg){g.score[w]++;if(g.score[w]>=11&&g.score[w]-g.score[1-w]>=2){g.done=true;g.message='試合終了';g.winner=w;return}resetPoint(g);g.message=msg;}
function tick(g,dt){if(g.done)return;for(let i=0;i<2;i++){const b=g.bats[i],t=g.input[i];for(const k of ['x','y','z'])b[k]+=(t[k]-b[k])*Math.min(1,dt*65);}const b=g.ball;if(!g.running){if(Date.now()<g.ready)return;const d=g.last===0?1:-1;b.vz=-d*openingServe.speed;b.vy=openingServe.vy;g.running=true;g.motionId++;g.message='';}
const ox=b.x,oy=b.y,oz=b.z;const vx=b.vx,vy=b.vy,vz=b.vz;b.vx+=b.sy*vz*.022*dt;b.vy+=(-b.sx*vz*.022-9.8)*dt;b.vz+=(b.sx*vy-b.sy*vx)*.022*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;const decay=Math.exp(-dt*.12);b.sx*=decay;b.sy*=decay;
if(oz*b.z<0&&b.y<.19&&Math.abs(b.x)<.82){point(g,1-g.last,'ネット');return}
if(oy>=.035&&b.y<.035&&Math.abs(b.x)<.782&&Math.abs(b.z)<1.39){const side=b.z>0?0:1,expected=g.serve&&g.bounces===0?g.last:1-g.last;if(g.bounces>=(g.serve?2:1)){point(g,g.last,'2バウンド');return}if(side!==expected){point(g,1-g.last,'アウト');return}g.bounces++;g.motionId++;b.y=.035;b.vy=-b.vy*.75;b.vz+=Math.sign(b.vz)*clamp(b.sx*Math.sign(b.vz)*.022,-.65,.65);b.vx+=b.sy*Math.sign(b.vz)*.012;}
const receiver=1-g.last,dir=receiver===0?1:-1,bat=g.bats[receiver],inp=g.input[receiver];if(g.bounces>=(g.serve?2:1)&&b.vz*dir>0){const px=bat.x*dir,pz=bat.z*dir;const u=clamp((pz-oz)/(b.z-oz||1e-9),0,1),x=ox+(b.x-ox)*u,y=oy+(b.y-oy)*u,z=oz+(b.z-oz)*u;
 // Match the normal game: a reachable high/low ball adjusts the actual blade height.
 const aimY=clamp(y,.16,.70);if(Math.abs(x-px)<.32&&Math.abs(z-pz)<.30)bat.y+=(aimY-bat.y)*Math.min(1,dt*85);
 if(Math.hypot(x-px,y-bat.y)<.21&&Math.abs(z-pz)<.10){
 const stroke=g.stroke[receiver],s=stroke&&Date.now()-stroke.at<160?stroke:inp,dx=clamp(s.sx,-4,4),dy=clamp(s.sy||-s.sz*.85,-4,4),forward=Math.max(0,-s.sz),effort=clamp((forward+Math.abs(dx)*.12)/4,0,1),topspin=dy>.12&&forward>.15&&Math.abs(dx)<=forward*1.25,dominantSide=!topspin&&Math.abs(dx)>Math.abs(dy)*.85&&Math.abs(dx)>.08,top=dominantSide?dy*.18:dy,lateral=topspin?0:dominantSide?dx:dx*.45;
 const brush=!topspin?clamp((Math.abs(dx)-.12)/.95,0,1)*clamp(1-Math.abs(s.sz)*.7/(Math.abs(dx)+.25),0,1):0;
 const power=Math.max(.55,forward,Math.abs(dy)/.85,Math.abs(dx)),dest=clamp(dx/power*.85,-.61,.61)*dir;let speed=clamp(2.25+forward*2.25+Math.abs(dx)*.13,1.8,13),depth=.30+(.74*effort)*(1-brush);
 speed=speed*(1-brush)+2.8*brush;if(top<-.12){speed*=1-.28*clamp(-top/2,0,1);depth=Math.max(.32,depth-.18*clamp(-top/2,0,1));}
 let A=clamp(top*27,-45,45)*-dir,B=clamp(lateral*38,-70,70);if(forward>2.5&&topspin)A=-dir*Math.max(Math.abs(A),35+forward*7);
 b.z-=dir*.07;b.y=Math.max(.04,b.y);let solution=null;
 for(const scale of [1,.85,.6,.35,0]){solution=solveReturn(b.x,b.y,b.z,A*scale,B*scale,-dir,dest,depth,speed);if(solution){A*=scale;B*=scale;break}}
 if(solution){[b.vx,b.vy,b.vz]=solution.u;}else{const t=Math.max(.45,(Math.abs(b.z)+.8)/3);b.vx=(dest-b.x)/t;b.vy=(.035-b.y+4.9*t*t)/t;b.vz=-dir*(Math.abs(b.z)+.8)/t;A=B=0;}
 b.sx=A;b.sy=B;g.shotLabel=Math.abs(B)>Math.max(4,Math.abs(A))?(B>0?'右横回転':'左横回転'):A*-dir>4?'上回転':A*-dir< -4?'下回転':'フラット';g.last=receiver;g.motionId++;g.bounces=0;g.serve=false;g.stroke[receiver]=null;return}}
if(b.y<-.22||Math.abs(b.z)>3.5||Math.abs(b.x)>3){point(g,g.bounces>=(g.serve?2:1)?g.last:1-g.last,'アウト');}}
// Advance simulation with measured elapsed time; send compact snapshots at 30 Hz.
const round3=n=>Math.round(n*1000)/1000;
const position=b=>({x:round3(b.x),y:round3(b.y),z:round3(b.z)});
let previousTick=performance.now(),simAccumulator=0;
setInterval(()=>{const now=performance.now();simAccumulator+=Math.min(.1,Math.max(0,(now-previousTick)/1000));previousTick=now;const steps=Math.min(24,Math.floor(simAccumulator*240));simAccumulator-=steps/240;
 for(const room of rooms.values()){const g=room.game;if(!g)continue;for(let i=0;i<steps;i++)tick(g,1/240);const b=g.ball;
 const state={type:'state',ball:{...position(b),vx:round3(b.vx),vy:round3(b.vy),vz:round3(b.vz),sx:round3(b.sx||0),sy:round3(b.sy||0)},bats:g.bats.map(position),score:g.score,done:g.done,winner:g.winner,message:g.message,pointId:g.pointId,motionId:g.motionId,running:g.running,stamp:Date.now(),last:g.last,bounces:g.bounces,serve:g.serve,shot:g.shotLabel};
 for(const p of room.players)send(p.ws,state);
 }},1000/30).unref();

server.listen(Number(process.env.PORT)||10000,'0.0.0.0',async()=>{
 const base='http://127.0.0.1:'+server.address().port;
 const post=async(path,data)=>{const r=await fetch(base+path,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify(data)});if(!r.ok)throw Error(path+' '+r.status);return r.json();};
 let a,b;try{const h=await fetch(base+'/health').then(r=>r.json());if(!h.ok||h.protocol!==2)throw Error('health');
 a=(await post('/api/connect',{})).token;b=(await post('/api/connect',{})).token;
 const host=await post('/api/exchange',{token:a,messages:[{type:'hello',visitor:'test_browser_a'},{type:'queue'}]});if(!host.events.some(m=>m.type==='queued'))throw Error('queue');
 const guest=await post('/api/exchange',{token:b,messages:[{type:'hello',visitor:'test_browser_b'},{type:'queue'}]});
 const host2=await post('/api/exchange',{token:a,messages:[]});if(!guest.events.some(m=>m.type==='matched')||!host2.events.some(m=>m.type==='matched'))throw Error('match');if(!guest.events.some(m=>m.type==='presence'&&m.online>=2))throw Error('presence count');
 await new Promise(r=>setTimeout(r,150));const snap=await post('/api/exchange',{token:b,messages:[{type:'input',input:{x:.2,z:1.5,y:.32}}]});if(!snap.events.some(m=>m.type==='state'&&m.score?.length===2&&Number.isFinite(m.ball.vz)&&Number.isFinite(m.stamp)&&Number.isInteger(m.pointId)))throw Error('state');
 const shot=solveReturn(0,.28,1.5,-45,35,-1,.2,.85,7);if(!shot||shot.net<.245)throw Error('spin trajectory');const test=game();test.ball={x:0,y:.30,z:.5,vx:0,vy:0,vz:4,sx:25,sy:50};test.running=true;test.serve=false;test.last=1;test.bounces=0;tick(test,1/240);if(test.ball.vx<=0||test.ball.sx>=25)throw Error('Magnus spin');
 const stream=await fetch(base+'/api/stream?token='+encodeURIComponent(a));const reader=stream.body.getReader();const first=await reader.read();await reader.cancel();if(!stream.ok||!new TextDecoder().decode(first.value).includes('stream_ready'))throw Error('HTTPS stream');
 for(const [stroke,label] of [[{sx:0,sy:3,sz:-4},'上回転'],[{sx:0,sy:-3,sz:3},'下回転'],[{sx:3,sy:0,sz:0},'右横回転']]){const t=game();t.running=true;t.serve=false;t.last=1;t.bounces=1;t.ball={x:0,y:.32,z:1.515,vx:0,vy:0,vz:3,sx:0,sy:0};t.stroke[0]={...stroke,at:Date.now()};tick(t,1/240);if(t.last!==0||t.shotLabel!==label||Math.hypot(t.ball.sx,t.ball.sy)<4)throw Error('stroke '+label+' '+t.shotLabel);}
 console.log('ONLINE_SELF_TEST PASS: code-free matchmaking, presence, HTTPS stream, spin trajectory and Magnus physics');
 }catch(e){console.error('ONLINE_SELF_TEST FAIL:',e.message);}finally{for(const token of [a,b])if(token)await post('/api/close',{token}).catch(()=>{});}
});
