const vm=require('node:vm'),assert=require('node:assert/strict'),fs=require('node:fs');
const read=f=>fs.readFileSync(__dirname+'/../'+f,'utf8');
const ctx=vm.createContext({PropertiesService:{getScriptProperties:()=>({getProperties:()=>({})})}});
vm.runInContext(read('Code.gs'),ctx);
vm.runInContext("admin_=t=>{if(t!=='admin')throw Error('auth')}",ctx);
assert.throws(()=>ctx.adminSites('guest'),/auth/);
const data=ctx.adminSites('admin');
assert.equal(new Set(data.map(x=>x[1])).size,31);
for(const [name,url,group,mark,png] of data.slice(0,24)){
 assert.match(url,/^https:\/\/[a-z0-9-]+\.onrender\.com\/$/);assert(!url.includes('link-library-admin'));
 assert.equal(Buffer.from(png,'base64').toString('ascii',1,4),'PNG');
}
const html=read('Index.html'),ids=Array.from(html.matchAll(/ id="([^"]+)"/g),m=>m[1]);
assert.equal(ids.length,new Set(ids).size);
const node=()=>({style:{setProperty(){}},setAttribute(){},append(){},replaceChildren(...items){this.items=items},showModal(){this.open=true}});
const dom=Object.fromEntries(ids.map(id=>[id,node()]));
Object.assign(ctx,{URL,$:id=>dom[id],el:node,btn:node,data});
vm.runInContext(html.slice(html.indexOf('let directory='),html.indexOf('function resetAdmin('))+';directory=data;',ctx);
dom.siteSearch.value='';ctx.drawDirectory();assert.equal(dom.siteCards.items.length,4);
dom.siteSearch.value='漢字';ctx.drawDirectory();assert.equal(dom.siteCards.items.length,1);
ctx.showQR(data[0][0],data[0][1],data[0][4]);assert.equal(dom.qrUrl.href,data[0][1]);assert(dom.siteQR.open);
assert.equal(read('PASTE.gs'),read('Code.gs'));
const properties={};
Object.assign(ctx,{URL,props:{getProperties:()=>({...properties}),setProperty:(k,v)=>properties[k]=v,deleteProperty:k=>delete properties[k]}});
vm.runInContext("Object.assign(P_,props);lock_=fn=>fn();hash_=x=>x;",ctx);
const change=(act,url)=>ctx.adminChangeSite('admin',act,url,'新しいサイト','ゲーム');
assert.throws(()=>ctx.adminChangeSite('guest','remove',data[0][1]),/auth/);
assert.throws(()=>change('add','javascript:alert(1)'));
assert.throws(()=>ctx.normalizeSite('https://name:password@example.org'));
const url=ctx.normalizeSite('example.org/新着?x=1');
assert.equal(change('add',url).length,32);
assert.equal(ctx.adminSites('admin').at(-1)[1],url);
assert.throws(()=>change('add',url),/登録済み/);
assert.equal(change('remove',url).length,31);
assert.equal(change('remove',data[0][1]).length,30);
assert.equal(change('add',data[0][1]).length,31);
vm.runInContext(html.slice(html.indexOf('function siteMatrix('),html.indexOf('function sitePng(')),ctx);
assert(ctx.siteMatrix(url).length>=21);

assert.equal(data.filter(x=>x[2]==='管理者').length,7);
assert.equal(ctx.adminChangeSite('admin','edit',data[1][1],'改名','管理者','https://example.org/art.png').find(x=>x[1]===data[1][1])[5],'https://example.org/art.png');
assert.throws(()=>ctx.adminChangeSite('admin','edit',data[1][1],'改名','管理者','javascript:alert(1)'));
vm.runInContext('P_.setProperties=()=>{};Utilities={getUuid:()=>"uuid"}',ctx);
assert.throws(()=>ctx.setAdminPassword_('1234567'));
ctx.setAdminPassword_('12345678');
const visible=vm.runInContext("directory.filter(r=>!standaloneGames.has(r[1]))",ctx);
assert.equal(visible.length,19);
assert.equal(visible.filter(r=>r[2]==='メイン').length,6);
assert.equal(visible.filter(r=>r[2]==='管理者').length,7);
assert.equal(visible.filter(r=>r[2]==='ゲーム').length,1);
for(const row of data.slice(12,24)){
 dom.siteSearch.value=row[1];ctx.drawDirectory();
 assert.equal(dom.siteCards.items[0].open,undefined);
}
