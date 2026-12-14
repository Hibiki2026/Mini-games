import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const root=process.cwd(),file='games/table-tennis/index.html';
const raw=fs.readFileSync(file,'utf8');
const inject=`globalThis.__ttTest={get state(){return {active,onlineActive,phase,player:player.position.toArray(),target:target.toArray(),cpu:cpu.position.toArray(),visible:[player.visible,cpu.visible],frame:renderer.info.render.frame,projection:player.position.clone().project(camera).toArray(),size:[court.clientWidth,court.clientHeight],log:document.getElementById('shotLog').getBoundingClientRect().toJSON(),replaying}},pixels(){const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;const result=[];for(const bat of [player,cpu]){const q=bat.position.clone().project(camera),x=Math.max(0,Math.min(w-1,Math.round((q.x+1)*w/2))),y=Math.max(0,Math.min(h-1,Math.round((q.y+1)*h/2))),left=Math.max(0,x-45),bottom=Math.max(0,y-45),width=Math.min(w-left,91),height=Math.min(h-bottom,91),a=new Uint8Array(width*height*4),b=new Uint8Array(a.length);renderer.render(scene,camera);gl.readPixels(left,bottom,width,height,gl.RGBA,gl.UNSIGNED_BYTE,a);bat.visible=false;renderer.render(scene,camera);gl.readPixels(left,bottom,width,height,gl.RGBA,gl.UNSIGNED_BYTE,b);bat.visible=true;let changed=0;for(let k=0;k<a.length;k+=4)if(Math.abs(a[k]-b[k])+Math.abs(a[k+1]-b[k+1])+Math.abs(a[k+2]-b[k+2])>30)changed++;result.push(changed);}renderer.render(scene,camera);return result},begin(side){onlineWaiting=true;onlineSocket.onmessage({data:JSON.stringify({type:'matched',side,opponent:'test'})});},message(s){onlineSocket.onmessage({data:JSON.stringify(s)})},normal(){document.querySelector('#menuModes [data-mode="match"]').click()},menu(){returnToMenu()},setTarget(x,y,z){target.set(x,y,z)}};`;
const source=raw.replace("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js","/node_modules/three/build/three.module.js").replace('requestAnimationFrame(frame);\n</script>',inject+'requestAnimationFrame(frame);\n</script>');
if(!source.includes('__ttTest'))throw Error('inject failed');
const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost');let p=path.join(root,url.pathname);if(url.pathname.endsWith('/'))p=path.join(p,'index.html');if(!p.startsWith(root)){res.writeHead(403);res.end();return}if(p===path.join(root,file)){res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(source)}if(!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404);return res.end()}res.setHeader('Content-Type',/\.m?js$/.test(p)?'application/javascript':/\.html$/.test(p)?'text/html; charset=utf-8':'application/octet-stream');fs.createReadStream(p).pipe(res)});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
for(const side of [0,1]){
const page=await browser.newPage({viewport:{width:1194,height:834},deviceScaleFactor:1,hasTouch:true,isMobile:true});
const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log('PAGE_ERROR',e.stack)});page.on('console',m=>{if(m.type()==='error')console.log('CONSOLE',m.text())});
await page.route('https://hibiki-table-tennis-online.onrender.com/**',async route=>{
const url=new URL(route.request().url());if(url.pathname==='/api/connect')await route.fulfill({json:{ok:true,token:'test',events:[{type:'presence',online:2}]},headers:{'access-control-allow-origin':'*'}});else if(url.pathname==='/api/stream')await route.abort();else await route.fulfill({json:{ok:true,events:[]},headers:{'access-control-allow-origin':'*'}});
});
await page.route('https://script.google.com/**',r=>r.abort());
await page.goto('http://127.0.0.1:'+server.address().port+'/games/table-tennis/');await page.waitForFunction(()=>!!globalThis.__ttTest);
await page.waitForTimeout(300);
await page.evaluate(()=>__ttTest.normal());await page.waitForTimeout(350);const normal=await page.evaluate(()=>({state:__ttTest.state,pixels:__ttTest.pixels()}));console.log('NORMAL',JSON.stringify(normal));if(Math.abs(normal.state.player[0]+.24)>.02||Math.abs(normal.state.player[2]-1.29)>.02||Math.abs(normal.state.player[1]-.4)>.03||normal.pixels.some(n=>n<30))throw Error('Normal paddle mismatch or invisible: '+JSON.stringify(normal));await page.screenshot({path:'/tmp/tt-normal-'+side+'.png'});
await page.evaluate(()=>__ttTest.menu());
await page.evaluate(side=>__ttTest.begin(side),side);
const base={type:'state',physics:5,pointId:1,shotId:0,motionId:1,stamp:100,phase:'toss',server:0,score:[0,0],bats:[{x:-.24,y:.4,z:1.29,q:[0,0,0,1]},{x:0,y:.32,z:1.52,q:[0,0,0,1]}]};
await page.evaluate(s=>__ttTest.message(s),base);await page.waitForTimeout(450);const state=await page.evaluate(()=>__ttTest.state);const pixels=await page.evaluate(()=>__ttTest.pixels());console.log('ONLINE',side,JSON.stringify({state,pixels}));if(pixels.some(n=>n<30)||Math.abs(state.player[0]-(side===0?-.24:0))>.03||Math.abs(state.player[2]-(side===0?1.29:1.52))>.03)throw Error('Online paddle mismatch or invisible');await page.screenshot({path:'/tmp/tt-online-'+side+'.png'});
await page.evaluate(()=>__ttTest.setTarget(.45,.32,1.6));await page.waitForTimeout(400);const moved=await page.evaluate(()=>({state:__ttTest.state,pixels:__ttTest.pixels()}));console.log('MOVED',JSON.stringify(moved));if(Math.abs(moved.state.player[0]-.45)>.03||Math.abs(moved.state.player[2]-1.6)>.03||moved.pixels.some(n=>n<30))throw Error('Racket does not follow target or is invisible: '+JSON.stringify(moved));await page.screenshot({path:'/tmp/tt-moved-'+side+'.png'});
if(errors.length)throw Error(errors.join('; '));
if(!state.active||!state.onlineActive||state.frame<2||!state.visible.every(Boolean)||!state.player.every(Number.isFinite)||Math.abs(state.projection[0])>1||Math.abs(state.projection[1])>1)throw Error('Racket state invalid');
await page.close();
}
console.log('BROWSER_SMOKE_PASS');
}finally{await browser.close();server.close()}
