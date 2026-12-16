const vm=require('node:vm'),assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync(__dirname+'/../Index.html','utf8');
class Element{
 constructor(cls){this.className=cls;this.children=[];this.dataset={};this.offsetHeight=110}
 append(...nodes){this.children.push(...nodes)}
 querySelector(s){return this.children.find(x=>x.className.split(' ').includes(s.slice(1)))}
 getAttribute(k){return this[k]}setAttribute(k,v){this[k]=v}
 get firstElementChild(){return this.children[0]}
 get nextElementSibling(){return list.children[list.children.indexOf(this)+1]}
 remove(){list.children.splice(list.children.indexOf(this),1)}
 insertBefore(x,y){if(this.children.includes(x))x.remove();this.children.splice(y?this.children.indexOf(y):this.children.length,0,x)}
 animate(){this.animated=true}
}
const list=new Element(),dom={adminList:list,unreadCount:{},editionFilter:{value:'all'}};
const ctx=vm.createContext({$:id=>dom[id],el:(tag,t,c)=>new Element(c),btn:(t,f,c)=>new Element(c),chip:()=>new Element(),shortDate:()=>'',syncSwipe(){},attachSwipe(){},SITES:{},adminToken:'t',adminListVersion:'',activeId:'',gestureEntry:null,swipeId:'',pendingHides:new Map(),matchMedia:()=>({matches:false}),adminItems:['a','b','c'].map(id=>({id,created:'2026-01-01'}))});
vm.runInContext(html.slice(html.indexOf('function renderAdmin()'),html.indexOf('async function hideAdmin(')),ctx);
ctx.renderAdmin();const [a,b,c]=list.children;ctx.activeId='b';ctx.renderAdmin();
assert.equal(list.children[1],b);assert.equal(b.querySelector('.inbox-row')['aria-current'],'true');
ctx.adminItems[1].read=true;ctx.renderAdmin();assert.notEqual(list.children[1],b);assert.equal(list.children[0],a);assert.equal(list.children[2],c);
ctx.pendingHides.set('a',true);ctx.adminItems.shift();ctx.renderAdmin();assert.equal(list.children.length,2);assert.equal(list.children[1],c);assert(c.animated);
