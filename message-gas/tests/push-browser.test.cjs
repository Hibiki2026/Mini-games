const {readFileSync}=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{webcrypto}=require('node:crypto');
const path=require('node:path'),source=readFileSync(path.join(__dirname,'../../message-site/push.js'),'utf8');
const tick=()=>new Promise(r=>setImmediate(r));
async function test(allow,ipadSafari=false){
 const elems={},store=new Map([['lb-message-token-v1','a'.repeat(64)]]),notices=[],events=[];
 const el=id=>elems[id]??={hidden:false,open:false,showModal(){this.open=true},close(){this.open=false},addEventListener(){}};
 let sub=null;
 const permission={permission:'default'};
 const reg={showNotification:async(title)=>notices.push(title),pushManager:{
  getSubscription:async()=>sub,subscribe:async()=>{if(!allow){permission.permission='denied';throw Error('denied')};permission.permission='granted';sub={endpoint:'https://fcm.googleapis.com/fcm/send/test',unsubscribe:async()=>{sub=null;return true}};return sub}
 }};
 const global={document:{getElementById:el},navigator:{userAgent:ipadSafari?'iPad':'test',serviceWorker:{register:async()=>reg,ready:Promise.resolve(reg),addEventListener(){}}},Notification:permission,crypto:webcrypto,localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},matchMedia:()=>({matches:!ipadSafari}),atob,queueMicrotask,setTimeout,clearTimeout};
 global.window=global;global.PushManager=function(){};
 global.LBBridge={send(type,d){events.push(type);if(d?.id)queueMicrotask(()=>global.LBPush.message({type:'push-result',id:d.id,ok:true}));return true}};
 vm.runInNewContext(source,global);await tick();
 global.LBPush.message({type:'push-ready',key:'B'+'A'.repeat(86)});await tick();
 assert.equal(el('pushDialog').open,false);
 global.LBPush.message({type:'push-offer',key:'B'+'A'.repeat(86)});await tick();
 assert.equal(el('pushDialog').open,true);
 if(ipadSafari){assert.equal(el('pushEnable').hidden,true);assert.equal(el('pushForeground').hidden,false);el('pushForeground').onclick();assert.match(el('pushStatus').textContent,/メッセージを送信しました/);assert.deepEqual(events,['history']);assert.deepEqual(notices,[]);return;}
 await el('pushEnable').onclick();
 if(allow){assert.deepEqual(notices,['メッセージを送信しました']);assert.deepEqual(events,['push-register']);assert.equal(el('pushSettings').textContent,'返信通知：ON');await el('pushDisable').onclick();assert.equal(sub,null);}
 else {assert.deepEqual(notices,[]);assert.deepEqual(events,[]);assert.match(el('pushStatus').textContent,/投稿は保存済み/);}
}
(async()=>{await test(true);await test(false);await test(false,true);console.log('Post-success prompt / allow / confirmation notification / deny / disable tests passed')})().catch(e=>{console.error(e);process.exitCode=1;});
