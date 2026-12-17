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
dom.siteSearch.value='';ctx.drawDirectory();assert.equal(dom.siteTabs.items.length,3);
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
const visible=vm.runInContext("menuSites(directory)",ctx);
assert.equal(visible.length,19);
assert.equal(visible.filter(r=>r[2]==='メイン').length,7);
assert.equal(visible.filter(r=>r[2]==='管理者').length,7);
assert.equal(visible.filter(r=>r[2]==='ゲーム').length,0);
for(const row of data.slice(12,24)){
 dom.siteSearch.value=row[1];ctx.drawDirectory();
 assert.equal(dom.siteCards.items[0].open,undefined);
}
const hub=data.find(r=>r[0]==='エロハブ');
assert.equal(ctx.menuSites([hub])[0][2],'メイン');
for(const group of ['管理者','ゲーム','メイン']){
 const result=ctx.adminChangeSite('admin','edit',hub[1],'改名後',group,'');
 const moved=ctx.menuSites(result).find(r=>r[1]===hub[1]);
 assert.equal(moved[0],'改名後');assert.equal(moved[2],group);
}
const element=(tag,text,cls)=>({...node(),tag,text,cls,children:[],append(...items){this.children.push(...items)},setAttribute(k,v){this[k]=v}});
Object.assign(ctx,{el:element,btn:(label,click,cls)=>({...element('button',label,cls),click})});
dom.siteSearch.value='';
ctx.drawDirectory();
const cards=()=>dom.siteCards.items[0].children[1].children;
assert.equal(cards().length,7);
assert(dom.siteTabs.items.every(tab=>tab.children[0].cls==='folder-symbol'));
const editHub=cards().at(-1).children[1].children[0];
assert.equal(editHub['aria-label'],'エロハブを編集');
editHub.click();
assert.equal(dom.newGroup.value,'メイン');
assert.equal(dom.newName.value,'エロハブ');
dom.siteTabs.items[1].click();
assert.equal(cards().length,7);
assert(cards().every(card=>card.children[1].children[0].text==='編集'));
dom.siteSearch.value='エロハブ';ctx.drawDirectory();
assert(dom.siteTabs.hidden);assert.equal(cards().length,1);
assert.equal(cards()[0].children[0].children[0].children[0].cls,'artwork');
const positions=new Set();
for(const [,url,,,qr,art] of [...data.slice(0,12),...data.slice(24)]){
 const c=ctx.siteCover(url,art);
 assert.equal(c.custom,'');
 assert(fs.existsSync(__dirname+'/../../message-site/'+new URL(c.src).pathname.slice(1)));
 positions.add([c.src,c.x,c.y].join());
 assert.equal(ctx.siteCover(url,'https://example.com/custom.png').custom,'https://example.com/custom.png');
}
assert.equal(positions.size,19);
assert.equal(ctx.siteCover('https://example.com/','').y,3);
dom.siteSearch.value='';ctx.drawDirectory();
assert.equal(cards().length,7);
cards().forEach((card,i)=>{
 const logo=card.children[0].children[0].children[0];
 assert.equal(logo.cls,'service-logo');
 const [,url,,,,originalArt]=data[24+i];
 const isRender=url==='https://dashboard.render.com/';
 const expected=isRender?'https://linkbase-admin-message.onrender.com/render-mark.svg':originalArt;
 assert.equal(logo.children[0].src,expected);
 assert.equal(ctx.siteCover(url,'').logo,expected);
 if(isRender){
  assert.equal(ctx.siteCover(url,originalArt).custom,'');
  assert.equal(ctx.siteCover(url,'https://example.com/custom.png').custom,'https://example.com/custom.png');
  assert.match(read('../message-site/render-mark.svg'),/<svg[^>]*>.*<title>Render<\/title>/s);
 }
 logo.children[0].onerror();
 assert.match(logo.children[0].src,/favicons/);
});
for(const row of data.slice(0,12))assert.equal(ctx.siteCover(row[1],row[5]).logo,'');
