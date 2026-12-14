import http from 'node:http';
import {randomUUID} from 'node:crypto';
import {WebSocketServer,WebSocket} from 'ws';
const origins=new Set(['https://mini-games-jhpr.onrender.com','https://hibiki2026.github.io']);
const clients=new Map();
const rooms=new Map();
const send=(ws,data)=>{if(ws.readyState===WebSocket.OPEN&&ws.bufferedAmount<65536)ws.send(JSON.stringify(data))};
function status(){const unique=new Set([...clients.values()].map(p=>p.visitor||p.id));for(const [ws] of clients)send(ws,{type:'presence',online:unique.size,waiting:[...clients.values()].filter(p=>p.waiting&&!p.room).length});}
const server=http.createServer((req,res)=>{res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json');const origin=req.headers.origin;if(origins.has(origin))res.setHeader('Access-Control-Allow-Origin',origin);if(req.method==='GET'&&['/','/health','/presence'].includes(req.url)){res.end(JSON.stringify({ok:true,online:new Set([...clients.values()].map(p=>p.visitor||p.id)).size,waiting:[...clients.values()].filter(p=>p.waiting&&!p.room).length}));}else{res.statusCode=404;res.end('{}');}});
const wss=new WebSocketServer({noServer:true,maxPayload:4096});
server.on('upgrade',(req,socket,head)=>{if(req.url!=='/ws'||!origins.has(req.headers.origin)||clients.size>=500){socket.destroy();return;}wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws));});
function leave(p){p.waiting=false;if(!p.room)return;const room=rooms.get(p.room);rooms.delete(p.room);p.room=null;if(room)for(const q of room.players)if(q!==p){q.room=null;send(q.ws,{type:'opponent_left'});}}
function pair(a,b){const id=randomUUID();a.waiting=b.waiting=false;a.room=b.room=id;rooms.set(id,{players:[a,b]});send(a.ws,{type:'matched',room:id,side:0,opponent:b.name});send(b.ws,{type:'matched',room:id,side:1,opponent:a.name});}
wss.on('connection',ws=>{const p={id:randomUUID(),ws,name:'ゲスト',visitor:null,waiting:false,room:null,alive:true,window:Date.now(),messages:0};clients.set(ws,p);ws.on('pong',()=>p.alive=true);ws.on('error',()=>{});ws.on('close',()=>{leave(p);clients.delete(ws);status()});send(ws,{type:'hello',id:p.id,protocol:1});status();ws.on('message',raw=>{const now=Date.now();if(now-p.window>=1000){p.window=now;p.messages=0;}if(++p.messages>90){ws.close(1008,'rate');return;}let m;try{m=JSON.parse(raw)}catch{return}if(!m||typeof m!=='object')return;
if(m.type==='hello'){if(typeof m.visitor==='string'&&/^[a-zA-Z0-9_-]{8,80}$/.test(m.visitor))p.visitor=m.visitor;if(typeof m.name==='string')p.name=m.name.trim().slice(0,24)||'ゲスト';status();}
else if(m.type==='queue'){if(p.room)return;p.waiting=true;const other=[...clients.values()].find(q=>q!==p&&q.waiting&&!q.room&&(!p.visitor||q.visitor!==p.visitor));if(other)pair(other,p);else send(ws,{type:'queued'});status();}
else if(m.type==='leave'){leave(p);status();}
else if(m.type==='input'&&p.room){const room=rooms.get(p.room);if(!room)return;const v=m.input;if(!v||![v.x,v.z].every(Number.isFinite))return;const input={x:Math.max(-2.5,Math.min(2.5,v.x)),z:Math.max(.1,Math.min(2.5,v.z))};for(const q of room.players)if(q!==p)send(q.ws,{type:'peer_input',input});}
});});
setInterval(()=>{for(const [ws,p] of clients){if(!p.alive){ws.terminate();continue;}p.alive=false;ws.ping();}},25000).unref();
server.listen(Number(process.env.PORT)||10000,'0.0.0.0');
