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
 constructor(){super();this.readyState=WebSocket.OPEN;this.bufferedAmount=0;this.events=[];this.latestState=null;this.presence=null;this.lastPresenceAt=0;this.lastSeen=Date.now();this.token=randomUUID();}
 send(raw){const m=JSON.parse(raw);if(m.type==='state')this.latestState=m;else if(m.type==='presence')this.presence=m;else if(this.events.length<32)this.events.push(m);}
 drain(){const a=this.events.splice(0),now=Date.now();if(this.presence||now-this.lastPresenceAt>=9500){a.push(presenceSnapshot());this.presence=null;this.lastPresenceAt=now;}if(this.latestState){a.push(this.latestState);this.latestState=null;}return a;}
 close(){if(this.readyState!==WebSocket.OPEN)return;this.readyState=WebSocket.CLOSED;httpSessions.delete(this.token);this.emit('close');}
 terminate(){this.close();}
 ping(){}
}
const json=(res,status,data)=>{res.statusCode=status;res.end(JSON.stringify(data));};
async function body(req){let size=0,raw='';for await(const chunk of req){size+=chunk.length;if(size>8192)throw Error('too large');raw+=chunk;}return JSON.parse(raw||'{}');}
const server=http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type');
 const pathname=new URL(req.url,'http://localhost').pathname.replace(/\/+$/,'')||'/';
 if(req.method==='OPTIONS'){res.statusCode=204;return res.end();}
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
 return json(res,200,{ok:true,events:peer.drain()});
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
else if(m.type==='input'&&p.room){const room=rooms.get(p.room);if(!room)return;const v=m.input;if(!v||![v.x,v.z].every(Number.isFinite))return;const i=room.players.indexOf(p);if(i<0)return;room.game.input[i]={x:clamp(v.x,-2.35,2.35),z:clamp(v.z,.25,2.45),y:clamp(Number.isFinite(v.y)?v.y:.32,.16,.72),sx:clamp(Number.isFinite(v.sx)?v.sx:0,-10,10),sz:clamp(Number.isFinite(v.sz)?v.sz:0,-10,10)};}
});}
setInterval(()=>{for(const ws of httpSessions.values())if(Date.now()-ws.lastSeen>35000)ws.close();},5000).unref();
setInterval(()=>{for(const [ws,p] of clients){if(ws instanceof HttpPeer)continue;if(!p.alive){ws.terminate();continue;}p.alive=false;ws.ping();}},25000).unref();

// Authoritative two-player simulation; each player sees their own end of the table.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function resetPoint(g){g.pointId=(g.pointId||0)+1;g.motionId=(g.motionId||0)+1;const total=g.score[0]+g.score[1],s=(g.score.every(x=>x>=10)?total-20:Math.floor(total/2))%2,d=s===0?1:-1;g.ball={x:0,y:.43,z:1.23*d,vx:0,vy:0,vz:0};g.last=s;g.bounces=0;g.serve=true;g.ready=Date.now()+1800;g.message='サーブ';g.running=false;}
function game(){const g={score:[0,0],bats:[{x:0,z:1.52,y:.32},{x:0,z:1.52,y:.32}],input:[{x:0,z:1.52,y:.32,sx:0,sz:0},{x:0,z:1.52,y:.32,sx:0,sz:0}],done:false};resetPoint(g);return g;}
function point(g,w,msg){g.score[w]++;if(g.score[w]>=11&&g.score[w]-g.score[1-w]>=2){g.done=true;g.message='試合終了';g.winner=w;return}resetPoint(g);g.message=msg;}
function tick(g,dt){if(g.done)return;for(let i=0;i<2;i++){const b=g.bats[i],t=g.input[i];for(const k of ['x','y','z'])b[k]+=(t[k]-b[k])*Math.min(1,dt*65);}const b=g.ball;if(!g.running){if(Date.now()<g.ready)return;const d=g.last===0?1:-1;b.vz=-d*3.3;b.vy=-.355;g.running=true;g.motionId++;g.message='';}
const ox=b.x,oy=b.y,oz=b.z;b.vy-=9.8*dt;b.vx+=(b.spin||0)*b.vz*.02*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
if(oz*b.z<0&&b.y<.19&&Math.abs(b.x)<.82){point(g,1-g.last,'ネット');return}
if(oy>=.035&&b.y<.035&&Math.abs(b.x)<.782&&Math.abs(b.z)<1.39){const side=b.z>0?0:1,expected=g.serve&&g.bounces===0?g.last:1-g.last;if(g.bounces>=(g.serve?2:1)){point(g,g.last,'2バウンド');return}if(side!==expected){point(g,1-g.last,'アウト');return}g.bounces++;g.motionId++;b.y=.035;b.vy=-b.vy*.88;}
const receiver=1-g.last,dir=receiver===0?1:-1,bat=g.bats[receiver],inp=g.input[receiver];if(g.bounces>=(g.serve?2:1)&&b.vz*dir>0){const px=bat.x*dir,pz=bat.z*dir;const u=clamp((pz-oz)/(b.z-oz||1e-9),0,1),x=ox+(b.x-ox)*u,y=oy+(b.y-oy)*u,z=oz+(b.z-oz)*u;if(Math.hypot(x-px,y-bat.y)<.23&&Math.abs(z-pz)<.10){const speed=clamp(3.5+Math.max(0,-inp.sz)*1.1,3.5,10),dest=clamp(inp.sx*.13,-.67,.67)*dir,depth=.9;const netFraction=Math.abs(b.z)/(Math.abs(b.z)+depth),minTime=Math.sqrt(Math.max(0,(.22-b.y*(1-netFraction)-.035*netFraction)/(4.9*Math.max(.01,netFraction*(1-netFraction)))));const t=Math.max(.24,minTime,(Math.abs(b.z)+depth)/speed);b.vx=(dest-b.x)/t;b.vy=(.035-b.y+4.9*t*t)/t;b.vz=-dir*(Math.abs(b.z)+depth)/t;b.spin=clamp(inp.sx*5*dir,-40,40);b.z-=dir*.07;g.last=receiver;g.motionId++;g.bounces=0;g.serve=false;return}}
if(b.y<-.22||Math.abs(b.z)>3.5||Math.abs(b.x)>3){point(g,g.bounces>=(g.serve?2:1)?g.last:1-g.last,'アウト');}}
// Advance simulation with measured elapsed time; send compact snapshots at 30 Hz.
const round3=n=>Math.round(n*1000)/1000;
const position=b=>({x:round3(b.x),y:round3(b.y),z:round3(b.z)});
let previousTick=performance.now(),simAccumulator=0;
setInterval(()=>{const now=performance.now();simAccumulator+=Math.min(.1,Math.max(0,(now-previousTick)/1000));previousTick=now;const steps=Math.min(12,Math.floor(simAccumulator*120));simAccumulator-=steps/120;
 for(const room of rooms.values()){const g=room.game;if(!g)continue;for(let i=0;i<steps;i++)tick(g,1/120);const b=g.ball;
 const state={type:'state',ball:{...position(b),vx:round3(b.vx),vy:round3(b.vy),vz:round3(b.vz),spin:round3(b.spin||0)},bats:g.bats.map(position),score:g.score,done:g.done,winner:g.winner,message:g.message,pointId:g.pointId,motionId:g.motionId,running:g.running,stamp:Date.now()};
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
 console.log('ONLINE_SELF_TEST PASS: health, two HTTPS-compatible HTTP clients, code-free matchmaking, live presence count, timestamped compact game state');
 }catch(e){console.error('ONLINE_SELF_TEST FAIL:',e.message);}finally{for(const token of [a,b])if(token)await post('/api/close',{token}).catch(()=>{});}
});
