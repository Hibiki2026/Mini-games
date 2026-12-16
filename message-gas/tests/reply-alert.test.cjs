const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../Code.gs'),'utf8');
const server=vm.createContext({PropertiesService:{getScriptProperties:()=>({})}});
vm.runInContext(code,server);
vm.runInContext(`token_=v=>v;sheet_=()=>({getLastRow:()=>4,getRange:()=>({getValues:()=>[
 ['m1','owner',...Array(9).fill(''),JSON.stringify([{text:'hey'},{text:'read',readAt:'time'},{text:'new'}])],
 ['m2','other',...Array(9).fill(''),JSON.stringify([{text:'private'}])],
 ['m3','owner',...Array(9).fill(''),'[]']
]})})`,server);
assert.deepEqual(Array.from(vm.runInContext('userReplyStatus("owner")',server)),['m1:0','m1:2']);
assert.deepEqual(Array.from(vm.runInContext('userReplyStatus("other")',server)),['m2:0']);
assert.deepEqual(Array.from(vm.runInContext('userReplyStatus("none")',server)),[]);
const html=fs.readFileSync(path.join(__dirname,'../Index.html'),'utf8');
const snippet=html.slice(html.indexOf('let replyAlertSeen='),html.indexOf('function showCompose()'));
const elements=Object.fromEntries(['replyAlert','historyTab','replyAlertCount','history','replyAlertOpen','replyAlertClose'].map(k=>[k,{hidden:true,textContent:''}]));
let ids=[],refreshes=0,opens=0,calls=0;
const ctx=vm.createContext({ADMIN:false,started:true,token:'owner',document:{hidden:false},$:k=>elements[k],rpc:async(name,t)=>{assert.equal(name,'userReplyStatus');assert.equal(t,ctx.token);calls++;return ids},refreshUser:()=>refreshes++,showHistory:()=>opens++});
vm.runInContext(snippet,ctx);
(async()=>{
 const poll=()=>vm.runInContext('pollReplyAlerts()',ctx);
 await poll();assert.equal(elements.replyAlert.hidden,true);
 ids=['m1:0'];await poll();assert.equal(elements.replyAlert.hidden,false);assert.match(elements.historyTab.textContent,/1/);
 elements.replyAlertClose.onclick();await poll();assert.equal(elements.replyAlert.hidden,true);
 ids=['m1:0','m1:1'];elements.history.hidden=false;await poll();assert.equal(elements.replyAlert.hidden,false);assert.equal(refreshes,1);
 elements.replyAlertOpen.onclick();assert.equal(opens,1);
 ctx.document.hidden=true;const previous=calls;await poll();assert.equal(calls,previous);
 ctx.document.hidden=false;ids=[];await poll();assert.equal(elements.replyAlert.hidden,true);assert.equal(elements.historyTab.textContent,'返信を確認');
 console.log('Owner isolation, new-reply alerts, dismiss, reopen, hidden-tab pause, unread badge tests passed');
})().catch(e=>{console.error(e);process.exitCode=1});
