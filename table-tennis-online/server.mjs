import http from 'node:http';
import {EventEmitter} from 'node:events';
import {randomUUID,randomInt} from 'node:crypto';
import {WebSocketServer,WebSocket} from 'ws';
import * as T from 'three';
import * as P from '../games/table-tennis/physics.mjs';
const origins=new Set(['https://mini-games-jhpr.onrender.com','https://hibiki2026.github.io','https://hibiki-table-tennis-online.onrender.com','null']);
const clients=new Map();
const puzzleGames=new Set(['2048','tetris']);
const puzzleEvents=new Set(['ping','game_ready','start','move','finish','board','out','result']);
const rooms=new Map(),codes=new Map(),httpSessions=new Map(),invites=new Map();
const send=(ws,data)=>{if(ws.readyState===WebSocket.OPEN&&ws.bufferedAmount<65536)ws.send(JSON.stringify(data))};
function presenceSnapshot(){const now=Date.now(),live=[...clients.values()].filter(p=>p.ws.readyState===WebSocket.OPEN&&(!(p.ws instanceof HttpPeer)||now-p.ws.lastSeen<=35000));return {type:'presence',online:new Set(live.map(p=>p.visitor||p.id)).size,waiting:live.filter(p=>p.waiting&&!p.room).length};}
function status(){const snapshot=presenceSnapshot();for(const [ws] of clients)send(ws,snapshot);publishLobby();}
// Anonymous HTTP fallback for networks where WebSocket upgrades are unavailable.
class HttpPeer extends EventEmitter {
 constructor(){super();this.readyState=WebSocket.OPEN;this.bufferedAmount=0;this.events=[];this.latestState=null;this.latestLobby=null;this.stream=null;this.streamAt=0;this.presence=null;this.lastPresenceAt=0;this.lastSeen=Date.now();this.token=randomUUID();}
 send(raw){const m=JSON.parse(raw);if(m.type==='state'){this.latestState=m;if(this.stream&&Date.now()-this.streamAt>=25){this.streamAt=Date.now();this.writeStream(raw);}}else if(m.type==='presence')this.presence=m;else if(m.type==='lobby_list')this.latestLobby=m;else if(this.events.length<32){this.events.push(m);if(this.stream&&m.type==='hit_rejected')this.writeStream(raw);}}
 writeStream(raw){const s=this.stream;if(!s||s.destroyed)return;if(s.writableLength>32768){s.end();this.stream=null;return;}s.write('data: '+raw+'\n\n');}
 drain(includeState=!this.stream){const a=this.events.splice(0),now=Date.now();if(this.presence||now-this.lastPresenceAt>=9500){a.push(presenceSnapshot());this.presence=null;this.lastPresenceAt=now;}if(this.latestLobby){a.push(this.latestLobby);this.latestLobby=null;}if(this.latestState&&includeState){a.push(this.latestState);this.latestState=null;}return a;}
 close(){if(this.readyState!==WebSocket.OPEN)return;this.readyState=WebSocket.CLOSED;if(this.stream){this.stream.end();this.stream=null;}httpSessions.delete(this.token);this.emit('close');}
 terminate(){this.close();}
 ping(){}
}
const json=(res,status,data)=>{res.statusCode=status;res.end(JSON.stringify(data));};
async function body(req,max=8192){let size=0,raw='';for await(const chunk of req){size+=chunk.length;if(size>max)throw Error('too large');raw+=chunk;}return JSON.parse(raw||'{}');}
const server=http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type');
 const pathname=new URL(req.url,'http://localhost').pathname.replace(/\/+$/,'')||'/';
 if(req.method==='OPTIONS'){res.statusCode=204;return res.end();}
 if(req.method==='GET'&&pathname==='/api/stream'){const token=new URL(req.url,'http://localhost').searchParams.get('token'),peer=httpSessions.get(token);if(!peer)return json(res,410,{ok:false,error:'expired'});if(peer.stream)peer.stream.end();res.setHeader('Content-Type','text/event-stream');res.setHeader('X-Accel-Buffering','no');res.setHeader('Cache-Control','no-cache, no-transform');res.flushHeaders();peer.stream=res;peer.lastSeen=Date.now();peer.writeStream(JSON.stringify({type:'stream_ready'}));if(peer.latestState)peer.writeStream(JSON.stringify(peer.latestState));res.on('close',()=>{if(peer.stream===res)peer.stream=null;});return;}
 if(req.method==='GET'&&pathname==='/api/table-tennis/waiting'){if(maintenancePaused)return json(res,200,{players:[]});return json(res,200,{players:[...clients.values()].filter(p=>p.lobby&&p.sport==='table-tennis'&&!p.room&&!p.invite&&p.ws.readyState===WebSocket.OPEN&&(!(p.ws instanceof HttpPeer)||Date.now()-p.ws.lastSeen<=35000)).slice(0,30).map(p=>({id:p.id,name:p.name}))});}
 if(req.method==='GET'&&['/','/health','/presence'].includes(pathname)){const {online,waiting}=presenceSnapshot();return json(res,200,{ok:true,protocol:2,lobby:1,signal:1,puzzles:1,online,waiting});}
 if(req.method!=='POST'||!['/api/connect','/api/exchange','/api/signal','/api/close'].includes(pathname))return json(res,404,{ok:false,error:'not_found',path:pathname});
 try{const data=await body(req,pathname==='/api/signal'?24576:8192);
 if(pathname==='/api/connect'){
  if(maintenancePaused)return json(res,503,{ok:false,error:'maintenance'});
  if(clients.size>=500)return json(res,503,{ok:false,error:'full'});
  const peer=new HttpPeer();httpSessions.set(peer.token,peer);connectPeer(peer);console.log('HTTP fallback connected');return json(res,200,{ok:true,token:peer.token,events:peer.drain()});
 }
 const peer=httpSessions.get(data.token);
 if(!peer)return json(res,410,{ok:false,error:'expired'});
 peer.lastSeen=Date.now();
 if(pathname==='/api/signal'){
  const player=clients.get(peer),room=rooms.get(player?.room);
  const side=room?.players.indexOf(player);
  if(!room||side<0||player.room!==data.room)return json(res,409,{ok:false,error:'unmatched'});
  const box=data.box;
  if(box!==null&&(typeof box!=='string'||!(/^[A-Za-z0-9+/=]{40,22000}$/).test(box)))return json(res,400,{ok:false});
  const signal=room.signal??={boxes:[null,null],until:Date.now()+95000};
  if(Date.now()>signal.until)return json(res,410,{ok:false,error:'expired'});
  if(box)signal.boxes[side]=box;
  return json(res,200,{ok:true,box:signal.boxes[1-side]});
 }
 if(pathname==='/api/close'){peer.close();return json(res,200,{ok:true});}
 if(Array.isArray(data.messages))for(const m of data.messages.slice(0,20)){if(m&&typeof m==='object')peer.emit('message',JSON.stringify(m));}
 return json(res,200,{ok:true,events:peer.drain(data.stream!==true||!peer.stream)});
 }catch{if(!res.headersSent)json(res,400,{ok:false,error:'bad_request'});else res.end();}
});
const wss=new WebSocketServer({noServer:true,maxPayload:4096});
server.on('upgrade',(req,socket,head)=>{if(new URL(req.url,'http://localhost').pathname.replace(/\/+$/,'')!=='/ws'||!origins.has(req.headers.origin)||clients.size>=500){console.log('upgrade rejected',JSON.stringify({path:req.url,origin:req.headers.origin||'(none)',count:clients.size}));socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');socket.destroy();return;}wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws));});
const lobbyName=value=>typeof value==='string'?Array.from(value.trim().replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,'')).slice(0,16).join('').trim():'';
function publishLobby(){
 const members=[...clients.values()].filter(p=>p.lobby&&p.ws.readyState===WebSocket.OPEN);
 for(const p of members){
  if(p.room)continue;
  const others=members.filter(q=>q!==p&&q.sport===p.sport).slice(0,100).map(q=>({id:q.id,name:q.name,state:q.room?'playing':q.invite?'invited':'available'}));
  const packet={type:'lobby_list',players:others},key=JSON.stringify(packet);
  if(p.lastLobby!==key){p.lastLobby=key;send(p.ws,packet);}
 }
}
function closeInvite(inv,reason){
 if(!inv||!invites.delete(inv.id))return;
 for(const p of [inv.from,inv.to]){if(p.invite===inv.id)p.invite=null;send(p.ws,{type:'invite_closed',id:inv.id,message:reason});}
}
function cancelPlayerInvite(p,reason){if(p.invite)closeInvite(invites.get(p.invite),reason);}
// Only reject new matchmaking; do not close active rooms or their transports.
let maintenancePaused=false,maintenanceChecking=false;
async function refreshMaintenance(){
 if(maintenanceChecking)return;maintenanceChecking=true;
 try{
  const response=await fetch('https://link-library-admin.onrender.com/site-status?site=mini',{signal:AbortSignal.timeout(10000)});
  if(!response.ok)return;const status=await response.json();
  if(status.site!=='mini'||typeof status.paused!=='boolean'||typeof status.onlinePaused!=='boolean')return;
  const paused=status.paused||status.onlinePaused;
  if(paused&&!maintenancePaused){
   maintenancePaused=true;
   for(const p of clients.values())if(!p.room){leave(p);send(p.ws,{type:'lobby_error',message:'オンライン対戦は一時停止中です。'});}
   publishLobby();
  }else maintenancePaused=paused;
 }catch{}finally{maintenanceChecking=false}
}
setInterval(refreshMaintenance,15000).unref();
refreshMaintenance();
const newMatchTypes=new Set(['badminton_join','puzzle_join','lobby_join','lobby_invite','lobby_reply','create_code','join_code','queue']);

function lobbyMessage(p,m){
 if(m.type==='lobby_join'||m.type==='badminton_join'||m.type==='puzzle_join'){
  if(p.room||p.invite)return;
  if(m.type==='puzzle_join'&&!puzzleGames.has(m.game)){send(p.ws,{type:'lobby_error',message:'ゲームを確認してください。'});return;}
  const name=lobbyName(m.name);if(!name){send(p.ws,{type:'lobby_error',message:'ニックネームを入力してください。'});return;}
  p.sport=m.type==='badminton_join'?'badminton':m.type==='puzzle_join'?m.game:'table-tennis';
  if(p.code){codes.delete(p.code);p.code=null;}p.waiting=false;p.lobby=true;p.name=name;p.lastLobby=null;
  send(p.ws,{type:'lobby_ready',name});status();return;
 }
 if(!p.lobby||p.room)return;
 if(m.type==='lobby_invite'){
  const q=[...clients.values()].find(q=>q.id===m.target&&q!==p&&q.sport===p.sport&&q.lobby&&q.ws.readyState===WebSocket.OPEN);
  if(!q||q.room||q.invite||p.invite){send(p.ws,{type:'lobby_error',message:'相手は現在対戦できません。'});publishLobby();return;}
  const inv={id:randomUUID(),from:p,to:q,expires:Date.now()+30000};invites.set(inv.id,inv);p.invite=q.invite=inv.id;
  send(p.ws,{type:'invite_sent',id:inv.id,name:q.name});send(q.ws,{type:'invite_received',id:inv.id,name:p.name});publishLobby();return;
 }
 const inv=invites.get(p.invite);
 if(!inv||m.id!==inv.id||(inv.from!==p&&inv.to!==p)){send(p.ws,{type:'lobby_error',message:'招待の有効期限が切れました。'});return;}
 if(m.type==='lobby_cancel'){closeInvite(inv,'対戦の招待が取り消されました。');publishLobby();return;}
 if(m.type==='lobby_reply'&&inv.to===p){
  if(m.accept!==true||Date.now()>=inv.expires||inv.from.room||inv.to.room||inv.from.ws.readyState!==WebSocket.OPEN||inv.to.ws.readyState!==WebSocket.OPEN){
   closeInvite(inv,m.accept===true?'招待の有効期限が切れました。':'対戦の招待が辞退されました。');publishLobby();return;
  }
  invites.delete(inv.id);inv.from.invite=inv.to.invite=null;pair(inv.from,inv.to);status();
 }
}
function leave(p){cancelPlayerInvite(p,'相手がオンラインを退出しました。');p.lobby=false;p.lastLobby=null;if(p.code){codes.delete(p.code);p.code=null;}p.waiting=false;if(!p.room)return;const room=rooms.get(p.room);rooms.delete(p.room);p.room=null;if(room)for(const q of room.players)if(q!==p){q.room=null;send(q.ws,{type:'opponent_left'});}}
function pair(a,b){if(maintenancePaused){leave(a);leave(b);for(const p of [a,b])send(p.ws,{type:'lobby_error',message:'オンライン対戦は一時停止中です。'});return;}if(a.code)codes.delete(a.code);if(b.code)codes.delete(b.code);a.code=b.code=null;const id=randomUUID();a.waiting=b.waiting=false;a.room=b.room=id;const badminton=a.lobby&&b.lobby&&a.sport==='badminton'&&b.sport==='badminton';
const puzzle=a.lobby&&b.lobby&&a.sport===b.sport&&puzzleGames.has(a.sport);
rooms.set(id,{players:[a,b],game:badminton||puzzle?null:game(),badminton,puzzle});send(a.ws,{type:'matched',signal:1,room:id,side:0,opponent:b.name});send(b.ws,{type:'matched',signal:1,room:id,side:1,opponent:a.name});}
wss.on('connection',ws=>{console.log('WebSocket connected');connectPeer(ws);});
function connectPeer(ws){const p={id:randomUUID(),ws,name:'ゲスト',visitor:null,waiting:false,room:null,lobby:false,invite:null,lastLobby:null,alive:true,window:Date.now(),messages:0};clients.set(ws,p);ws.on('pong',()=>p.alive=true);ws.on('error',()=>{});ws.on('close',()=>{leave(p);clients.delete(ws);status()});send(ws,{type:'hello',id:p.id,protocol:1});status();ws.on('message',raw=>{const now=Date.now();if(now-p.window>=1000){p.window=now;p.messages=0;}if(++p.messages>90){ws.close(1008,'rate');return;}let m;try{m=JSON.parse(raw)}catch{return}if(!m||typeof m!=='object')return;
if(maintenancePaused&&!p.room&&newMatchTypes.has(m.type)){send(ws,{type:['create_code','join_code'].includes(m.type)?'room_error':'lobby_error',message:'オンライン対戦は一時停止中です。'});return;}
if(m.type==='hello'){if(typeof m.visitor==='string'&&/^[a-zA-Z0-9_-]{8,80}$/.test(m.visitor))p.visitor=m.visitor;if(typeof m.name==='string')p.name=m.name.trim().slice(0,24)||'ゲスト';status();}
else if(['badminton_join','puzzle_join','lobby_join','lobby_invite','lobby_reply','lobby_cancel'].includes(m.type)){lobbyMessage(p,m);}
else if(m.type==='create_code'){if(p.room)return;leave(p);let code;do{code=String(randomInt(100000,1000000));}while(codes.has(code));p.code=code;codes.set(code,p);send(ws,{type:'room_code',code});status();}
else if(m.type==='join_code'){if(p.room)return;const code=String(m.code||'');const host=codes.get(code);if(!host||host===p||host.room||host.ws.readyState!==WebSocket.OPEN){send(ws,{type:'room_error',message:'部屋が見つかりません。コードを確認してください。'});return;}leave(p);pair(host,p);status();}
else if(m.type==='queue'){if(p.room)return;if(p.code||p.lobby)leave(p);p.waiting=true;const other=[...clients.values()].find(q=>q!==p&&q.waiting&&!q.room&&q.ws.readyState===WebSocket.OPEN);if(other)pair(other,p);else send(ws,{type:'queued'});status();}
else if(m.type==='leave'){leave(p);status();}
else if(p.room){const room=rooms.get(p.room);if(!room)return;const i=room.players.indexOf(p);if(i<0)return;
 if(room.badminton||room.puzzle){
  const prefix=room.badminton?'badminton':'puzzle';
  if(m.type===prefix+'_path'&&!room.path){
   const votes=room.votes??=[null,null];
   votes[i]=m.direct===true;
   if(votes.every(v=>v!==null)){
    room.path=votes.every(Boolean)?'direct':'relay';
    for(const member of room.players)send(member.ws,{type:prefix+'_path',path:room.path});
   }
  }else if(room.path==='relay'&&m.type===prefix+'_event'&&raw.length<1024&&
     (room.badminton?['return','land','next','pause','ping'].includes(m.data?.type):puzzleEvents.has(m.data?.type))){
    send(room.players[1-i].ws,{type:prefix+'_event',data:m.data});
  }
  return;
 }
 const g=room.game;
 if(m.type==='input'){const v=m.input;if(!v||v.pointId!==g.pointId)return;const pose=readPose(v.pose,v.q);if(pose){g.bats[i].position.copy(pose.position);g.bats[i].quaternion.copy(pose.quaternion);}}
 else if(m.type==='hit'){if(!acceptHit(g,i,m,now)){send(ws,{type:'hit_rejected',pointId:g.pointId,shotId:g.shotId,base:m.shotId});}else broadcast(room);}
 else if(m.type==='flight_end'&&m.pointId===g.pointId&&m.shotId===g.shotId&&g.phase==='flight'&&i===1-g.anchor.last){const t=g.trace.terminal;if(now-g.startedAt>=t.time/.72*1000-350){finish(g,t.winner,t.reason,t.letPoint,now);broadcast(room);}}
}
});}
setInterval(()=>{let changed=false;for(const inv of invites.values())if(Date.now()>=inv.expires){closeInvite(inv,'招待の有効期限が切れました。');changed=true;}if(changed)publishLobby();},1000).unref();
setInterval(()=>{for(const ws of httpSessions.values()){if(Date.now()-ws.lastSeen>35000)ws.close();else if(ws.stream&&!ws.stream.destroyed)ws.stream.write(': keepalive\n\n');}},5000).unref();
setInterval(()=>{for(const [ws,p] of clients){if(ws instanceof HttpPeer)continue;if(!p.alive){ws.terminate();continue;}p.alive=false;ws.ping();}},25000).unref();

// The receiver plays the original physics locally, and the server independently
// traces and verifies every contact, shot, and point. No per-frame ball corrections.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const vec=(a)=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite)?new T.Vector3(...a):null;
function readPose(a,q){const position=vec(a);if(!position||Math.abs(position.x)>2.45||position.y<.035||position.y>.85||position.z<.07||position.z>2.55||!Array.isArray(q)||q.length!==4||!q.every(Number.isFinite))return null;const quaternion=new T.Quaternion(...q);if(Math.abs(quaternion.length()-1)>.03)return null;quaternion.normalize();return {position,quaternion};}
const mirror=(out,v,i)=>{const d=i===0?1:-1;return out.set(v.x*d,v.y,v.z*d);};
function paddle(){return {position:new T.Vector3(0,.32,1.52),quaternion:new T.Quaternion()};}
function resetPoint(g){
 g.pointId++;g.motionId++;const total=g.score[0]+g.score[1],s=(g.score.every(x=>x>=10)?total-20:Math.floor(total/2))%2;
 g.server=s;g.phase='toss';g.anchor=null;g.trace=null;g.message='';g.end=null;g.startedAt=Date.now();g.attempts=0;
 g.bats[s].position.set(-.24,.40,1.29);g.bats[s].quaternion.identity();
}
function game(){const g={score:[0,0],bats:[paddle(),paddle()],done:false,pointId:0,motionId:0,shotId:0};resetPoint(g);return g;}
function finish(g,w,msg,letPoint=false,now=Date.now()){
 if(g.phase==='pause'||g.phase==='done')return;g.message=msg;g.motionId++;g.end={winner:w,reason:msg,letPoint};
 if(!letPoint)g.score[w]++;
 if(g.score[w]>=11&&g.score[w]-g.score[1-w]>=2){g.done=true;g.phase='done';g.winner=w;return;}
 g.phase='pause';g.nextAt=now+1181;
}
function acceptHit(g,i,m,now){
 if(g.done||m.pointId!==g.pointId||m.shotId!==g.shotId||!['toss','flight'].includes(g.phase))return false;
 const serve=g.phase==='toss';if(i!==(serve?g.server:1-g.anchor.last)||g.attempts>=8)return false;g.attempts++;
 const p=vec(m.p),v=vec(m.v),spin=vec(m.spin),old=vec(m.old),swing=vec(m.swing),a=readPose(m.batOld,m.qOld),b=readPose(m.bat,m.q);
 if(!p||!v||!spin||!old||!swing||!a||!b||Math.abs(swing.x)>250||Math.abs(swing.z)>250||Math.abs(swing.y)>4.001||a.position.distanceTo(b.position)>.55||a.quaternion.angleTo(b.quaternion)>.6)return false;
 if(serve){
  if(p.distanceTo(new T.Vector3(0,.40,1.24))>.002||old.distanceTo(p)>.002||v.length()>.002||spin.length()>.002||m.held!==true||m.serveSwing!==true)return false;
 }else{
  if(!Number.isFinite(m.elapsed)||m.elapsed<0||m.elapsed>8.01||m.elapsed/.72*1000>now-g.startedAt+450||p.z<=0)return false;
  const d=i===0?1:-1,required=g.anchor.serve?2:1;
  const gp=new T.Vector3(p.x*d,p.y,p.z*d),go=new T.Vector3(old.x*d,old.y,old.z*d),gv=new T.Vector3(v.x*d,v.y,v.z*d),gs=new T.Vector3(spin.x*d,spin.y,spin.z*d);
  const near=(a,b,e)=>(a[0]-b.x)**2+(a[1]-b.y)**2+(a[2]-b.z)**2<=e*e;
  // Quantization/partial substep tolerance, not a larger paddle or a different stroke.
  const valid=g.trace.samples.some(s=>Math.abs(s.time-m.elapsed)<.055&&s.bounces>=required&&near(s.p,gp,.045)&&near(s.old,go,.045)&&near(s.v,gv,.40)&&near(s.spin,gs,.8));
  if(!valid)return false;
 }
 if(!P.contact(T,old,p,a.position,b.position,b.quaternion,0,serve,a.quaternion))return false;
 if(!serve)P.pushOffPaddle(T,p,b);
 const rising=!serve&&p.z<1.05&&v.y>0&&p.y<.27;
 const shot=P.playerStroke(p,v,spin,swing,serve,false);
 if(![...p.toArray(),...v.toArray(),...spin.toArray()].every(Number.isFinite))return false;
 const label=serve?'サーブ':shot.smash?'スマッシュ':Math.abs(v.z)>8?'高速ドライブ':shot.escape>.45?'外に逃げる横回転':rising?'ライジング':shot.dominantSide?(shot.dx>0?'右横回転':'左横回転'):shot.dy>.12?'上回転':shot.dy<-.12?'下回転':'フラット';
 g.anchor={p:mirror(new T.Vector3(),p,i).toArray(),v:mirror(new T.Vector3(),v,i).toArray(),spin:mirror(new T.Vector3(),spin,i).toArray(),last:i,serve,shot:label,escape:shot.escape,smash:shot.smash};
 g.trace=P.traceFlight(T,g.anchor);g.phase='flight';g.shotId++;g.motionId++;g.startedAt=now;g.attempts=0;g.message='';g.end=null;
 g.bats[i].position.copy(b.position);g.bats[i].quaternion.copy(b.quaternion);return true;
}
const r3=n=>Math.round(n*1000)/1000;
function snapshot(g){return {type:'state',physics:P.PHYSICS_VERSION,anchor:g.anchor,bats:g.bats.map(b=>({x:r3(b.position.x),y:r3(b.position.y),z:r3(b.position.z),q:b.quaternion.toArray().map(r3)})),score:g.score.slice(),done:g.done,winner:g.winner,message:g.message,pointId:g.pointId,motionId:g.motionId,shotId:g.shotId,phase:g.phase,server:g.server,end:g.end,stamp:Date.now()};}
function broadcast(room){const state=snapshot(room.game);for(const p of room.players)send(p.ws,state);}
setInterval(()=>{const now=Date.now();for(const room of rooms.values()){if(room.badminton||room.puzzle)continue;const g=room.game;
 if(g.phase==='flight'&&g.trace){const t=g.trace.terminal;if(now-g.startedAt>t.time/.55*1000+2500)finish(g,t.winner,t.reason,t.letPoint,now);}
 else if(g.phase==='pause'&&now>=g.nextAt)resetPoint(g);
 broadcast(room);
}},1000/30).unref();

server.listen(Number(process.env.PORT)||10000,'0.0.0.0',async()=>{
 const base='http://127.0.0.1:'+server.address().port;
 const post=async(path,data)=>{const r=await fetch(base+path,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify(data)});if(!r.ok)throw Error(path+' '+r.status);return r.json();};
 let a,b;try{const h=await fetch(base+'/health').then(r=>r.json());if(!h.ok||h.protocol!==2)throw Error('health');
 a=(await post('/api/connect',{})).token;b=(await post('/api/connect',{})).token;
 const host=await post('/api/exchange',{token:a,messages:[{type:'hello',visitor:'test_browser_a'},{type:'queue'}]});if(!host.events.some(m=>m.type==='queued'))throw Error('queue');
 const guest=await post('/api/exchange',{token:b,messages:[{type:'hello',visitor:'test_browser_b'},{type:'queue'}]});
 const host2=await post('/api/exchange',{token:a,messages:[]});if(!guest.events.some(m=>m.type==='matched')||!host2.events.some(m=>m.type==='matched'))throw Error('match');if(!guest.events.some(m=>m.type==='presence'&&m.online>=2))throw Error('presence count');
 await new Promise(r=>setTimeout(r,100));const snap=await post('/api/exchange',{token:b,messages:[]});const state=snap.events.find(m=>m.type==='state');if(!state||state.physics!==P.PHYSICS_VERSION||state.phase!=='toss')throw Error('state');
 const stream=await fetch(base+'/api/stream?token='+encodeURIComponent(a));const reader=stream.body.getReader();const first=await reader.read();await reader.cancel();if(!stream.ok||!new TextDecoder().decode(first.value).includes('stream_ready'))throw Error('HTTPS stream');
 const proof={type:'hit',pointId:state.pointId,shotId:state.shotId,elapsed:0,p:[0,.40,1.24],old:[0,.40,1.24],v:[0,0,0],spin:[0,0,0],batOld:[0,.40,1.275],bat:[0,.40,1.275],qOld:[0,0,0,1],q:[0,0,0,1],swing:[0,2,-3],held:true,serveSwing:true};
 const served=await post('/api/exchange',{token:a,messages:[proof]});const s=served.events.find(m=>m.type==='state');if(!s||s.shotId!==state.shotId+1||s.phase!=='flight'||s.anchor.v[2]>=0)throw Error('manual local serve');
 const trace=P.traceFlight(T,s.anchor);const hit=trace.samples.find(q=>q.bounces===2&&q.p[2]<-.35&&q.p[2]>-2.35&&q.p[1]>.16&&q.p[1]<.66&&q.v[2]<0);
 if(!hit)throw Error('legal receiving sample');
 const d=-1,lp=[hit.p[0]*d,hit.p[1],hit.p[2]*d],lo=[hit.old[0]*d,hit.old[1],hit.old[2]*d],lv=[hit.v[0]*d,hit.v[1],hit.v[2]*d],ls=[hit.spin[0]*d,hit.spin[1],hit.spin[2]*d],bat=[lp[0],lp[1],lp[2]+.04];
 const resultProof={type:'hit',pointId:s.pointId,shotId:s.shotId,elapsed:hit.time,p:lp,old:lo,v:lv,spin:ls,batOld:bat,bat,qOld:[0,0,0,1],q:[0,0,0,1],swing:[3,0,0],held:true,serveSwing:false};
 const expectedP=new T.Vector3(...lp),expectedV=new T.Vector3(...lv),expectedSpin=new T.Vector3(...ls);
 P.pushOffPaddle(T,expectedP,{position:new T.Vector3(...bat),quaternion:new T.Quaternion()});P.playerStroke(expectedP,expectedV,expectedSpin,new T.Vector3(3,0,0),false,false);
 await new Promise(r=>setTimeout(r,Math.ceil(hit.time/.72*1000)));
 const returned=await post('/api/exchange',{token:b,messages:[resultProof]});const ret=returned.events.find(m=>m.type==='state');if(!ret||ret.shotId!==s.shotId+1||ret.anchor.last!==1||mirror(new T.Vector3(),new T.Vector3(...ret.anchor.v),1).distanceTo(expectedV)>1e-10||mirror(new T.Vector3(),new T.Vector3(...ret.anchor.spin),1).distanceTo(expectedSpin)>1e-10)throw Error('local contact/side-spin parity');
 const bad=game();if(acceptHit(bad,1,{...proof,pointId:bad.pointId,shotId:bad.shotId},Date.now()))throw Error('wrong turn accepted');
 console.log('ONLINE_SELF_TEST PASS: original local contact, instant shot anchor, mirrored side-spin parity, manual serve, HTTPS and referee');
 }catch(e){console.error('ONLINE_SELF_TEST FAIL:',e.message);}finally{for(const token of [a,b])if(token)await post('/api/close',{token}).catch(()=>{});}
});


