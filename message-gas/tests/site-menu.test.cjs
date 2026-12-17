const vm=require('node:vm'),assert=require('node:assert/strict'),fs=require('node:fs');
const read=f=>fs.readFileSync(__dirname+'/../'+f,'utf8');
const ctx=vm.createContext({PropertiesService:{getScriptProperties:()=>({})}});
vm.runInContext(read('Code.gs'),ctx);
vm.runInContext("admin_=t=>{if(t!=='admin')throw Error('auth')}",ctx);
assert.throws(()=>ctx.adminSites('guest'),/auth/);
const data=ctx.adminSites('admin');
assert.equal(new Set(data.map(x=>x[1])).size,24);
for(const [name,url,group,mark,png] of data){
 assert.match(url,/^https:\/\/[a-z0-9-]+\.onrender\.com\/$/);assert(!url.includes('link-library-admin'));
 assert.equal(Buffer.from(png,'base64').toString('ascii',1,4),'PNG');
}
const html=read('Index.html'),ids=Array.from(html.matchAll(/ id="([^"]+)"/g),m=>m[1]);
assert.equal(ids.length,new Set(ids).size);
const node=()=>({style:{setProperty(){}},setAttribute(){},append(){},replaceChildren(...items){this.items=items},showModal(){this.open=true}});
const dom=Object.fromEntries(ids.map(id=>[id,node()]));
Object.assign(ctx,{$:id=>dom[id],el:node,btn:node,data});
vm.runInContext(html.slice(html.indexOf('let directory='),html.indexOf('function resetAdmin('))+';directory=data;',ctx);
dom.siteSearch.value='';ctx.drawDirectory();assert.equal(dom.siteCards.items.length,6);
dom.siteSearch.value='漢字';ctx.drawDirectory();assert.equal(dom.siteCards.items.length,1);
ctx.showQR(data[0][0],data[0][1],data[0][4]);assert.equal(dom.qrUrl.href,data[0][1]);assert(dom.siteQR.open);
assert.equal(JSON.parse(read('PASTE.gs').split('const INDEX_HTML_ = ').pop().trim().slice(0,-1)),html);
