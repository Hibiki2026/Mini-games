const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../Index.html'),'utf8');
const code=html.slice(html.indexOf('async function hideAdmin('),html.indexOf('async function openAdmin('));
let resolve,reject;const calls=[],failures=[];
const ctx={adminToken:'token',adminEpoch:1,pendingHides:new Map(),hideRevision:0,adminItems:[{id:'a',read:false},{id:'b',read:false}],activeId:'',swipeId:'a',gestureEntry:null,replyDrafts:new Map(),renderAdmin(){},clearDetail(){},refreshAdmin(){},status(){},adminError(e){failures.push(e.message)},rpc(name,t,id){calls.push(id);return new Promise((a,b)=>{resolve=a;reject=b})}};
vm.createContext(ctx);vm.runInContext(code,ctx);
(async()=>{
const button={};const first=ctx.hideAdmin('a',button);
assert.deepEqual(Array.from(ctx.adminItems,m=>m.id),['b']);
assert.equal(ctx.pendingHides.has('a'),true);assert.equal(button.disabled,true);
assert.equal(ctx.hideRevision,1);resolve(true);await first;
assert.equal(ctx.pendingHides.has('a'),false);assert.equal(ctx.hideRevision,2);
const second=ctx.hideAdmin('b',{});assert.equal(ctx.adminItems.length,0);reject(new Error('network'));await second;
assert.deepEqual(Array.from(ctx.adminItems,m=>m.id),['b']);assert.equal(ctx.pendingHides.size,0);assert.match(failures[0],/戻しました/);
assert.deepEqual(calls,['a','b']);assert.match(html,/revision!==hideRevision/);assert.match(html,/items\.filter\(m=>!pendingHides\.has\(m\.id\)\)/);
console.log('Immediate deletion, rollback, pending state and stale refresh guard passed');
})().catch(e=>{console.error(e);process.exitCode=1});
