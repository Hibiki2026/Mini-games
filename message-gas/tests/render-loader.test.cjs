const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const url='https://script.google.com/macros/s/demo/exec';
const gas=vm.createContext({PropertiesService:{getScriptProperties:()=>({})},ScriptApp:{getService:()=>({getUrl:()=>url})},
HtmlService:{XFrameOptionsMode:{ALLOWALL:'all'},createHtmlOutput(html){return {html,setTitle(){return this},addMetaTag(){return this},setXFrameOptionsMode(mode){this.mode=mode}}}}});
vm.runInContext(read('PASTE.gs'),gas);
const js=read('../message-site/portal.js'),target='</script><script>bad()</script>【朝】';
assert.equal(gas.doGet({parameter:{parent:'https://evil.example',nonce:'b'.repeat(48)}}).mode,undefined);
for(const mode of ['admin','user','direct']){
 const embedded=mode!=='direct';
 const r=gas.doGet({parameter:{target,mode,source:'mini',parent:embedded?'https://linkbase-admin-message.onrender.com':'',nonce:'b'.repeat(48)}});
 assert.equal(r.mode,mode==='user'?'all':undefined);assert(!r.html.includes(target));
 const nodes={},scripts=[],messages=[],errors=[];
 const make=()=>({style:{},classList:{add(){},remove(){}},querySelector:s=>get(s.slice(1)),addEventListener(){},appendChild(x){if(x.src)scripts.push(x)},remove(){this.removed=true}});
 function get(id){return nodes[id]??=make()}
 const document={getElementById:get,createElement:make,body:make(),head:make(),addEventListener(){}};
 const sandbox={document,console:{error:(...args)=>errors.push(String(args[1]))},URL,setTimeout(){},clearTimeout(){},setInterval(){},addEventListener(){},localStorage:{getItem:k=>k.includes('nickname')?'name':'a'.repeat(64),setItem(){}}};
 sandbox.window=sandbox;sandbox.top=embedded?{postMessage:d=>messages.push(d)}:sandbox;
 const ctx=vm.createContext(sandbox);
 vm.runInContext(r.html.split('<script>')[1].split('</script>')[0],ctx);
 assert.match(scripts[0].src,/^https:\/\/linkbase-admin-message\.onrender\.com\/portal\.js\?v=\d+-1$/);
 scripts[0].onerror();assert.equal(get('bootRetry').hidden,false);get('bootRetry').onclick();assert.notEqual(scripts[0].src,scripts[1].src);
 vm.runInContext(js,ctx);scripts[0].onload();assert(!get('boot').removed);scripts[1].onload();
 assert.deepEqual(errors,[]);assert(get('boot').removed);assert.equal(get('reloadSite').href,url);
 if(mode==='admin')assert.equal(get('admin').hidden,false);
 if(mode==='user')assert.equal(messages[0].type,'ready');
 if(mode==='direct')assert.equal(get('target').value,target);
}
