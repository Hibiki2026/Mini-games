const vm=require('node:vm'),assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync(__dirname+'/../Index.html','utf8');
const node=()=>({setAttribute(k,v){this[k]=v},addEventListener(k,v){this[k]=v},classList:{toggle(k,v){this[k]=v}},focus(){}});
const rows=['a','b'].map(id=>{const parts={'.minus':node(),'.inbox-hide':node(),'.inbox-row':node()};return {...node(),dataset:{id},querySelector:k=>parts[k]}});
const dom={adminList:{children:rows},editInbox:node(),reloadSite:{...node(),href:'https://script.google.com/macros/s/test/exec'},prepare:node()};
const ctx=vm.createContext({$:k=>dom[k],swipeId:'',editInbox:false,gestureEntry:null,URL,ADMIN:true,busy:false,siteSaving:false,adminMutation:false,pendingHides:new Map(),replyDrafts:new Map(),adminToken:'test',confirm:()=>true});
vm.runInContext(html.slice(html.indexOf('function syncSwipe'),html.indexOf('function attachSwipe')),ctx);
const click=html.match(/const minus=btn\('',(\(\)=>\{.*?\}),'minus'/)[1];
dom.editInbox.onclick();
for(const row of rows){assert.equal(row.querySelector('.minus').hidden,false);assert.equal(row.classList['swipe-open'],false)}
for(const row of rows){ctx.m=row.dataset;ctx.hide=row.querySelector('.inbox-hide');vm.runInContext('('+click+')()',ctx);assert.equal(rows.filter(x=>x.classList['swipe-open']).length,1);assert(row.classList['swipe-open'])}
dom.editInbox.onclick();for(const row of rows){assert(row.querySelector('.minus').hidden);assert(!row.classList['swipe-open'])}
vm.runInContext(html.slice(html.indexOf('const reloadLink='),html.indexOf('if(ADMIN){document.body')),ctx);
dom.reloadSite.click({});assert.match(dom.reloadSite.href,/mode=admin&_reload=\d+/);
ctx.confirm=()=>false;let blocked=false;dom.reloadSite.click({preventDefault(){blocked=true}});assert(blocked);
new vm.Script(html.split('<script>')[1].split('</script>')[0].replace(/<\?!=.*?\?>/g,'null'));
console.log('Edit, single-row action, done, reload and cancellation passed');
