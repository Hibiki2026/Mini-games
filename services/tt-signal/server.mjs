// Short-lived opaque WebRTC signaling envelopes only. No game or identity data.
import http from 'node:http';
const rooms=new Map(),rates=new Map();
setInterval(()=>{
 const now=Date.now();
 for(const [id,r] of rooms)if(r.until<=now)rooms.delete(id);
 rates.clear();
},10000).unref();
http.createServer(async(req,res)=>{
 res.setHeader('Access-Control-Allow-Origin','*');
 res.setHeader('Cache-Control','no-store');
 res.setHeader('Content-Type','application/json');
 const reply=(status,data={})=>{res.writeHead(status);res.end(JSON.stringify(data))};
 if(req.method==='GET'&&req.url==='/healthz')return reply(200,{ok:true});
 if(req.method!=='POST'||req.url!=='/signal')return reply(404);
 const ip=String(req.headers['x-forwarded-for']||req.socket.remoteAddress).split(',').at(-1).trim();
 const n=(rates.get(ip)||0)+1;rates.set(ip,n);
 if(n>500||rates.size>10000)return reply(429);
 try{
  let body='';
  for await(const chunk of req){body+=chunk;if(body.length>24000)return reply(413)}
  const {room,side,box}=JSON.parse(body);
  if(typeof room!=='string'||!/^[a-f0-9]{64}$/.test(room)||![0,1].includes(side)||
    box!==null&&(typeof box!=='string'||!/^[-A-Za-z0-9+/=]{40,22000}$/.test(box)))return reply(400);
  let r=rooms.get(room);
  if(!r){
   if(rooms.size>=1000)return reply(503);
   r={until:Date.now()+100000,boxes:[null,null]};rooms.set(room,r);
  }
  if(box)r.boxes[side]=box;
  reply(200,{box:r.boxes[1-side]});
 }catch{if(!res.headersSent)reply(400)}
}).listen(Number(process.env.PORT||9099),'0.0.0.0');
