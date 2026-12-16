const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync(require('node:path').join(__dirname,'../Index.html'),'utf8');
let swipeId='',editInbox=false;
const events={};
const entry={classList:{add(){},remove(){}},style:{setProperty(){},removeProperty(){}}};
const row={addEventListener(n,fn){events[n]=fn},setPointerCapture(){}};
const frames=new Map();let frameId=0;
const ctx={requestAnimationFrame(fn){frames.set(++frameId,fn);return frameId},cancelAnimationFrame(id){frames.delete(id)},adminMutation:false,editInbox,swipeId,gestureEntry:null,DELETE_WIDTH:92,syncSwipe(){},row,entry};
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
function touch(x,y,n=1){const t={clientX:x,clientY:y,identifier:7};return {touches:n?[t]:[],changedTouches:[t],cancelable:true,preventDefault(){this.prevented=true}}}
events.touchstart(touch(100,100));const swipe=touch(74,106);events.touchmove(swipe);assert.equal(swipe.prevented,true);events.touchend(touch(74,106,0));assert.equal(ctx.swipeId,'msg');
events.touchstart(touch(50,100));events.touchmove(touch(78,101));events.touchend(touch(78,101,0));assert.equal(ctx.swipeId,'');
events.touchstart(touch(100,100));const vertical=touch(98,130);events.touchmove(vertical);assert.equal(vertical.prevented,undefined);events.touchend(touch(98,130,0));assert.equal(ctx.swipeId,'');
console.log('Short iPad-style touch swipe, native vertical scroll and close gesture passed');
function stroke(points,expected){
 const [first,...rest]=points,last=rest.pop();
 events.touchstart(touch(...first));for(const pt of rest)events.touchmove(touch(...pt));
 events.touchend(touch(...last,0));assert.equal(ctx.swipeId,expected);
}
stroke([[100,100],[99,106],[87,109],[87,109]],'msg');
stroke([[80,100],[94,100]],'');
stroke([[100,100],[91,101]],'msg');
stroke([[80,100],[95,100]],'');
stroke([[100,100],[81,100],[90,100]],'msg');
stroke([[60,100],[77,101]],'');
stroke([[100,100],[97,103],[99,104]],'');
stroke([[100,100],[96,122],[72,148]],'');
assert.equal(ctx.swipeOutcome(-9,false,9,400),false);
assert.equal(ctx.swipeOutcome(-12,false,12,400),true);
console.log('Wobble, fast flick without move, lift drift, tap and scroll checks passed');

let offset;entry.style.setProperty=(key,value)=>offset=value;
events.touchstart(touch(100,100));events.touchmove(touch(90,100));events.touchmove(touch(78,100));
assert.equal(frames.size,1);const paint=[...frames.values()][0];frames.clear();paint();assert.equal(offset,'-22px');
events.touchmove(touch(60,100));events.touchend(touch(60,100,0));assert.equal(frames.size,0);
