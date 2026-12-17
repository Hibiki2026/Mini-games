const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const code=fs.readFileSync(__dirname+'/../site-refresh.js','utf8');
function setup({online=true,active=false,confirm=true,worker=true,href='https://example.test/?option=1#folder/board'}={}){
 let reloads=0,updates=0,confirms=0,click,pageshow,storageChanges=0;
 const b={disabled:false,attrs:{},addEventListener(n,f){click=f},setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]}},label={textContent:'再読み込み'};
 const location={href,reload(){reloads++}},history={state:{folder:'board'},replaceState(state,t,url){assert.equal(state,this.state);location.href=url}};
 const navigator={onLine:online,...(worker?{serviceWorker:{async getRegistration(){return {async update(){updates++}}}}}:{})};
 vm.runInNewContext(code,{document:{getElementById:id=>id==='site-refresh'?b:label,querySelectorAll:()=>[]},location,history,navigator,sessionStorage:{getItem(){return active?'1':null},setItem(){storageChanges++},clear(){storageChanges++}},confirm(){confirms++;return confirm},URL,Date,Promise,setTimeout,clearTimeout,addEventListener(n,f){pageshow=f}});
 return {b,label,location,click,pageshow,stats:()=>({reloads,updates,confirms,storageChanges})};
}
(async()=>{
 let s=setup();await s.click();assert.equal(s.stats().reloads,1);assert.equal(s.stats().updates,1);assert.equal(new URL(s.location.href).hash,'#folder/board');assert.equal(new URL(s.location.href).searchParams.get('option'),'1');assert(new URL(s.location.href).searchParams.has('_site_refresh'));assert.equal(s.stats().storageChanges,0);await s.click();assert.equal(s.stats().reloads,1);
 s=setup({href:s.location.href});assert.equal(new URL(s.location.href).searchParams.has('_site_refresh'),false);assert.equal(new URL(s.location.href).hash,'#folder/board');
 s=setup({active:true,confirm:false});await s.click();assert.equal(s.stats().confirms,1);assert.equal(s.stats().reloads,0);
 s=setup({active:true,confirm:true,worker:false});await s.click();assert.equal(s.stats().reloads,1);
 s=setup({online:false});await s.click();assert.equal(s.stats().reloads,0);assert.equal(s.label.textContent,'オフラインです');s.pageshow();assert.equal(s.label.textContent,'再読み込み');
 console.log('PASS: reload, service-worker update, retained folder/settings, duplicate click protection, autoplay warning, offline, URL cleanup');
})().catch(e=>{console.error(e);process.exitCode=1});
