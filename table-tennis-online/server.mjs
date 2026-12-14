import http from 'node:http';
import {EventEmitter} from 'node:events';
import {randomUUID,randomInt} from 'node:crypto';
import {WebSocketServer,WebSocket} from 'ws';
import * as T from 'three';
import * as P from '../games/table-tennis/physics.mjs';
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
else if(m.type==='input'&&p.room){const room=rooms.get(p.room),v=m.input;if(!room||!v||![v.x,v.z].every(Number.isFinite))return;const i=room.players.indexOf(p);if(i<0)return;const g=room.game;if(Number.isInteger(v.pointId)&&v.pointId!==g.pointId)return;const t=g.input[i];
 t.target.set(clamp(v.x,-2.35,2.35),clamp(Number.isFinite(v.y)?v.y:.32,.16,.72),clamp(v.z,.13,2.45));t.swing.set(clamp(Number.isFinite(v.sx)?v.sx:0,-100,100),clamp(Number.isFinite(v.sy)?v.sy:0,-4,4),clamp(Number.isFinite(v.sz)?v.sz:0,-100,100));t.at=now;t.held=v.held===true;t.serveSwing=v.serveSwing===true;
}
});}
setInterval(()=>{for(const ws of httpSessions.values()){if(Date.now()-ws.lastSeen>35000)ws.close();else if(ws.stream&&!ws.stream.destroyed)ws.stream.write(': keepalive\n\n');}},5000).unref();
setInterval(()=>{for(const [ws,p] of clients){if(ws instanceof HttpPeer)continue;if(!p.alive){ws.terminate();continue;}p.alive=false;ws.ping();}},25000).unref();

// Shared human-player physics; each player uses the exact normal game's local coordinates.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const faceGeo=new T.CylinderGeometry(.18,.18,.022,48),handleGeo=new T.BoxGeometry(.048,.13,.028),dummyMat=new T.MeshBasicMaterial();
function paddle(){const g=new T.Group(),face=new T.Mesh(faceGeo,dummyMat),handle=new T.Mesh(handleGeo,dummyMat);face.rotation.x=Math.PI/2;handle.position.y=-.235;g.add(face,handle);g.position.set(0,.32,1.52);return g;}
function input(){return {target:new T.Vector3(0,.32,1.52),swing:new T.Vector3(),at:0,held:false,serveSwing:false};}
function mirror(out,vec,i){const d=i===0?1:-1;return out.set(vec.x*d,vec.y,vec.z*d);}
function resetPoint(g){g.pointId++;g.motionId++;const total=g.score[0]+g.score[1],s=(g.score.every(x=>x>=10)?total-20:Math.floor(total/2))%2,d=s===0?1:-1;g.p.set(0,.40,1.24*d);g.v.set(0,0,0);g.spin.set(0,0,0);g.last=s;g.bounces=0;g.serve=true;g.netTouched=false;g.netRecovery=g.netRoll=0;g.phase='toss';g.message='';g.shotLabel='';g.input[s]=input();g.bats[s].position.set(-.24,.40,1.29);g.bats[s].rotation.set(0,0,0);P.keepPaddleAboveTable(g.bats[s],g.bounds);g.input[s].target.copy(g.bats[s].position);g.input[1-s].serveSwing=false;g.input[1-s].held=false;}
function game(){const g={score:[0,0],bats:[paddle(),paddle()],input:[input(),input()],p:new T.Vector3(),v:new T.Vector3(),spin:new T.Vector3(),bounds:new T.Box3(),oldPos:[new T.Vector3(),new T.Vector3()],oldRot:[new T.Quaternion(),new T.Quaternion()],localP:new T.Vector3(),localV:new T.Vector3(),localSpin:new T.Vector3(),localOld:new T.Vector3(),zero:new T.Vector3(),oldBall:new T.Vector3(),done:false,pointId:0,motionId:0,shotId:0,acc:0};resetPoint(g);return g;}
function finish(g,w,msg,letPoint=false){if(g.phase==='pause'||g.phase==='done')return;g.message=msg;g.motionId++;if(!letPoint)g.score[w]++;if(g.score[w]>=11&&g.score[w]-g.score[1-w]>=2){g.done=true;g.phase='done';g.message='試合終了';g.winner=w;return;}g.phase='pause';g.delay=.85;}
function stroke(g,i,velocity,serve){const lp=mirror(g.localP,g.p,i),lv=mirror(g.localV,g.v,i),ls=mirror(g.localSpin,g.spin,i);if(!serve)P.pushOffPaddle(T,lp,g.bats[i]);const rising=!serve&&lp.z<1.05&&lv.y>0&&lp.y<.27;const shot=P.playerStroke(lp,lv,ls,velocity,serve,false);mirror(g.p,lp,i);mirror(g.v,lv,i);mirror(g.spin,ls,i);g.last=i;g.bounces=0;g.serve=serve;g.netTouched=false;g.phase='flight';g.shotId++;g.motionId++;g.message='';g.shotLabel=serve?'サーブ':shot.smash?'スマッシュ':Math.abs(lv.z)>8?'高速ドライブ':shot.escape>.45?'外に逃げる横回転':rising?'ライジング':shot.dominantSide?(shot.dx>0?'右横回転':'左横回転'):shot.dy>.12?'上回転':shot.dy<-.12?'下回転':'フラット';g.input[i].serveSwing=false;}
function tick(g,dt){
 if(g.done)return;if(g.phase==='netfall'){if(P.netFall(g.p,g.v,dt,g))finish(g,1-g.last,'ネット');return}
 for(let i=0;i<2;i++){const bat=g.bats[i],t=g.input[i],recent=Date.now()-t.at<150;g.oldPos[i].copy(bat.position);g.oldRot[i].copy(bat.quaternion);P.humanPaddleStep(T,bat,t.target,mirror(g.localP,g.p,i),mirror(g.localV,g.v,i),g.phase==='toss'&&i!==g.last?'flight':g.phase,g.last!==i,g.bounces,g.serve,recent?t.swing:g.zero,recent,dt,g.bounds);}
 if(g.phase==='pause'){g.delay-=dt;if(g.delay<=0)resetPoint(g);return}
 const serving=g.phase==='toss';const i=serving?g.last:1-g.last,t=g.input[i],recent=Date.now()-t.at<150,old=g.oldBall.copy(g.p);
 if(!serving)P.advanceFlight(g.p,g.v,g.spin,dt);
 const lp=mirror(g.localP,g.p,i),lv=mirror(g.localV,g.v,i),lo=mirror(g.localOld,old,i);
 if((serving?recent&&t.held&&t.serveSwing:lv.z>0&&g.bounces>=(g.serve?2:1))&&P.contact(T,lo,lp,g.oldPos[i],g.bats[i].position,g.bats[i].quaternion,0,serving,g.oldRot[i])){stroke(g,i,recent?t.swing:g.zero,serving);return}
 if(serving)return;
 const impact=P.netImpact(old,g.p,g.v,g.spin);if(impact){g.netTouched=true;g.motionId++;if(impact==='fall'){g.phase='netfall';g.netRecovery=g.netRoll=0;return;}g.message=g.serve?'ネット接触':'ネットイン！';}
 if(P.tableContact(old,g.p,g.v)){const side=g.p.z>0?0:1,expected=g.serve&&g.bounces===0?g.last:1-g.last;if(g.bounces>=(g.serve?2:1)){finish(g,g.last,'2バウンド');return}if(side!==expected){finish(g,1-g.last,g.netTouched?'ネット':'アウト');return}g.bounces++;g.motionId++;g.p.y=.035;P.bounceVelocity(g.v,g.spin);if(g.serve&&g.bounces===2&&g.netTouched){finish(g,0,'レット・やり直し',true);return}}
 if(P.outOfBounds(g.p))finish(g,g.bounces>=(g.serve?2:1)?g.last:1-g.last,g.bounces>=(g.serve?2:1)?'返球ミス':'アウト');
}
const round3=n=>Math.round(n*1000)/1000,position=b=>({x:round3(b.x),y:round3(b.y),z:round3(b.z)});
let previousTick=performance.now();
setInterval(()=>{const now=performance.now(),elapsed=Math.min(.10,Math.max(0,(now-previousTick)/1000));previousTick=now;
 for(const room of rooms.values()){const g=room.game;if(!g)continue;const factor=P.timeScale(g.phase,true,g.v.z);g.acc+=elapsed*factor;let steps=0;
 while(g.acc>=1/240&&steps++<24){const n=P.substepCount(g.v);for(let k=0;k<n;k++)tick(g,1/(240*n));g.acc-=1/240;}
 const state={type:'state',physics:P.PHYSICS_VERSION,ball:{...position(g.p),vx:round3(g.v.x),vy:round3(g.v.y),vz:round3(g.v.z),sx:round3(g.spin.x),sy:round3(g.spin.y)},bats:g.bats.map(b=>({...position(b.position),rx:round3(b.rotation.x),ry:round3(b.rotation.y),rz:round3(b.rotation.z)})),score:g.score,done:g.done,winner:g.winner,message:g.message,pointId:g.pointId,motionId:g.motionId,shotId:g.shotId,phase:g.phase,running:g.phase==='flight'||g.phase==='netfall',factor,stamp:Date.now(),last:g.last,bounces:g.bounces,serve:g.serve,shot:g.shotLabel,netRecovery:round3(g.netRecovery),netRoll:round3(g.netRoll)};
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
 const stream=await fetch(base+'/api/stream?token='+encodeURIComponent(a));const reader=stream.body.getReader();const first=await reader.read();await reader.cancel();if(!stream.ok||!new TextDecoder().decode(first.value).includes('stream_ready'))throw Error('HTTPS stream');
 const strokes=[[0,3,-4],[0,-3,3],[3,0,0],[-3,0,0],[0,0,0],[.4,4,-9]];
 for(const xyz of strokes){const p=new T.Vector3(.12,.29,1.45),v=new T.Vector3(.05,-.3,4),spin=new T.Vector3(),velocity=new T.Vector3(...xyz);P.playerStroke(p,v,spin,velocity,false,false);
 for(let i=0;i<2;i++){const g=game();mirror(g.p,new T.Vector3(.12,.29,1.45),i);mirror(g.v,new T.Vector3(.05,-.3,4),i);g.bats[i].position.set(.12,.29,1.5);g.bats[i].rotation.set(0,0,0);const cp=new T.Vector3(.12,.29,1.45),cv=new T.Vector3(.05,-.3,4),cs=new T.Vector3();P.pushOffPaddle(T,cp,g.bats[i]);P.playerStroke(cp,cv,cs,velocity,false,false);stroke(g,i,velocity,false);if(mirror(new T.Vector3(),g.v,i).distanceTo(cv)>1e-10||mirror(new T.Vector3(),g.spin,i).distanceTo(cs)>1e-10)throw Error('human stroke parity '+xyz);}}
 const serve=game();if(serve.phase!=='toss')throw Error('manual serve');serve.bats[0].position.set(0,.40,1.24);serve.input[0].target.copy(serve.bats[0].position);serve.input[0].held=true;serve.input[0].serveSwing=true;serve.input[0].at=Date.now();serve.input[0].swing.set(0,2,-3);tick(serve,1/240);if(serve.phase!=='flight'||serve.v.z>=0)throw Error('serve contact');
 console.log('ONLINE_SELF_TEST PASS: shared normal-game physics v3, both sides stroke parity, manual serve and HTTPS stream');
 }catch(e){console.error('ONLINE_SELF_TEST FAIL:',e.message);}finally{for(const token of [a,b])if(token)await post('/api/close',{token}).catch(()=>{});}
});
