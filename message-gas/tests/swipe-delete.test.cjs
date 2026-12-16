const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync(require('node:path').join(__dirname,'../Index.html'),'utf8');
let swipeId='',editInbox=false;
const events={};
const entry={classList:{add(){},remove(){}},style:{setProperty(){},removeProperty(){}}};
const row={addEventListener(n,fn){events[n]=fn},setPointerCapture(){}};
const ctx={adminMutation:false,editInbox,swipeId,gestureEntry:null,DELETE_WIDTH:88,syncSwipe(){},row,entry};
vm.createContext(ctx);
const code=html.slice(html.indexOf('function swipeOutcome'),html.indexOf('function syncSwipe'))+
 html.slice(html.indexOf('function attachSwipe'),html.indexOf("const chip="));
vm.runInContext(code+';attachSwipe(entry,row,"msg");',ctx);
function event(x,y){return {isPrimary:true,button:0,pointerId:1,clientX:x,clientY:y,cancelable:true,preventDefault(){this.prevented=true},stopImmediatePropagation(){this.stopped=true},detail:1}}
events.pointerdown(event(100,100));events.pointermove(event(35,101));events.pointerup(event(35,101));
assert.equal(ctx.swipeId,'msg');
const click=event(35,101);events.click(click);assert.equal(click.stopped,true);assert.equal(ctx.swipeId,'msg');
events.pointerdown(event(50,100));events.pointermove(event(110,101));events.pointerup(event(110,101));assert.equal(ctx.swipeId,'');
events.pointerdown(event(100,100));events.pointermove(event(97,160));events.pointerup(event(97,160));assert.equal(ctx.swipeId,'');assert.equal(ctx.gestureEntry,null);
events.pointerdown(event(100,100));events.pointermove(event(30,100));events.pointercancel(event(30,100));assert.equal(ctx.swipeId,'');
assert.match(html,/id="editInbox"/);
assert.match(html,/rpc\('adminHide',t,id\)/);
console.log('Left swipe reveal, right swipe close, vertical scroll, click suppression and cancellation passed');
