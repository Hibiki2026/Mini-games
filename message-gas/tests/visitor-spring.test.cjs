const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'Index.html'),'utf8'),outer=fs.readFileSync(path.join(root,'../message-site/index.html'),'utf8');
const marker='/* Link Base elastic feedback:',script=html.slice(html.indexOf(marker),html.indexOf('setInterval(()=>{if(!document.hidden){if(ADMIN&&adminToken)',html.indexOf(marker)));
assert(outer.includes(script),'wrapper and portal must use the same spring');
assert.match(html,/if\(!ADMIN\)\/\* Link Base elastic feedback/);
const handlers={},winHandlers={},motion={matches:false,addEventListener(_,cb){this.change=cb}},classes=new Set();
const body={classList:{contains:x=>classes.has(x),toggle(x,on){if(on)classes.add(x);else classes.delete(x)}}};
const animations=[];
class Element{
 constructor(w=200,h=44){this.w=w;this.h=h;this.disabled=false;this.isConnected=true;this.current='1';}
 closest(selector){return selector.startsWith('button')?this:null}
 matches(){return this.disabled}
 getBoundingClientRect(){return {width:this.w,height:this.h,left:0,top:0}}
 animate(frames,options){const a={frames,options,cancelled:false,cancel(){this.cancelled=true}};animations.push(a);return a}
}
const document={body,hidden:false,addEventListener(name,cb,options){handlers[name]=cb;if(name.startsWith('pointer'))assert.equal(options.passive,true)}};
vm.runInNewContext(script,{document,Element,CSS:{supports:()=>true},matchMedia:()=>motion,getComputedStyle:el=>({scale:el.current}),window:{addEventListener(name,cb){winHandlers[name]=cb}},Math,Map,Array,Number});
assert(classes.has('visitor-spring-ready'));
const button=new Element(),pointer=(type,more={})=>handlers[type]({target:button,pointerId:1,isPrimary:true,button:0,clientX:5,clientY:22,pointerType:'touch',...more});
pointer('pointerdown');assert.equal(animations.at(-1).frames.at(-1).scale,'0.955 0.86');assert.equal(animations.at(-1).options.fill,'forwards');assert.equal(animations.at(-1).frames[0].transformOrigin,'2.5% 50%');
const press=animations.at(-1);pointer('pointerup');assert(press.cancelled);
const quick=animations.at(-1);assert.equal(quick.frames[0].scale,'1 1');assert.equal(quick.frames[1].scale,'0.9550 0.8600');
assert(quick.frames.some(f=>Number(f.scale.split(' ')[1])>1.04),'there must be visible overshoot');
assert.equal(quick.frames.at(-1).scale,'1');quick.onfinish();assert(quick.cancelled);
pointer('pointerdown');button.current='0.955 0.86';pointer('pointerup');assert.equal(animations.at(-1).frames.length,49,'held press should not jump');
pointer('pointerdown');const drag=animations.at(-1);pointer('pointermove',{clientY:50});assert(drag.cancelled);const n=animations.length;pointer('pointerup');assert.equal(animations.length,n,'scroll must not trigger spring');
pointer('pointerdown');const cancel=animations.at(-1);pointer('pointercancel');assert(cancel.cancelled);
button.disabled=true;pointer('pointerdown');assert.equal(animations.at(-1),cancel);button.disabled=false;
handlers.keydown({target:button,key:'Enter',repeat:false});const key=animations.at(-1);handlers.keyup({key:'Enter'});assert(key.cancelled);assert(animations.at(-1).frames.length>=49);
motion.matches=true;motion.change();assert(!classes.has('visitor-spring-ready'));const reduced=animations.length;pointer('pointerdown');assert.equal(animations.length,reduced);
motion.matches=false;motion.change();pointer('pointerdown');winHandlers.blur();assert(animations.at(-1).cancelled);
console.log('Link Base spring: quick tap, held tap, overshoot, edge anchor, scrolling, cancellation, keyboard and reduced motion passed');
