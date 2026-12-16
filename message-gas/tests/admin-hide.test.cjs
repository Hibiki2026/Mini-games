const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),code=fs.readFileSync(path.join(root,'message-gas/Code.gs'),'utf8'),html=fs.readFileSync(path.join(root,'message-gas/Index.html'),'utf8'),wrapper=fs.readFileSync(path.join(root,'message-site/index.html'),'utf8');
const id='11111111-1111-1111-1111-111111111111',other='22222222-2222-2222-2222-222222222222';
const rows=[Array(14).fill('header'),[id,'owner','2026-12-16','mini','感想','',false,'date','','前の名前','本文','[]','[]','req'],[other,'other','2026-12-16','mini','感想','',false,'date','','別の人','別の本文','[]','[]','req2']];
let cols=14;
const sh={getLastRow:()=>rows.length,getMaxColumns:()=>cols,insertColumnsAfter:(c,n)=>{cols+=n},getRange:(r,c,n=1,w=1)=>({
getValue:()=>rows[r-1][c-1]??'',setValue:v=>{rows[r-1][c-1]=v},
getValues:()=>Array.from({length:n},(_,i)=>Array.from({length:w},(_,j)=>rows[r-1+i][c-1+j]??'')),
createTextFinder:value=>({matchEntireCell:()=>({findNext:()=>{const i=rows.findIndex(x=>x[0]===value);return i<1?null:{getRow:()=>i+1}}})})
})};
const ctx=vm.createContext({PropertiesService:{getScriptProperties:()=>({})},SpreadsheetApp:{flush:()=>{}},sh});
vm.runInContext(code,ctx);vm.runInContext('admin_=t=>{if(t!=="admin")throw Error("auth")};token_=v=>v;sheet_=()=>sh;lock_=fn=>fn();',ctx);
const run=s=>vm.runInContext(s,ctx);
assert.equal(run('adminList("admin").length'),2);assert.equal(run('userLastNickname("owner")'),'前の名前');assert.equal(run('userLastNickname("unknown")'),null);
assert.throws(()=>run('adminHide("bad","'+id+'")'),/auth/);
assert.equal(run('adminHide("admin","'+id+'")'),true);assert.equal(cols,15);assert.equal(rows[0][14],'Admin hidden at');assert(rows[1][14]);
assert.equal(run('adminList("admin").length'),1);assert.equal(run('adminList("admin").filter(m=>!m.read).length'),1);
assert.equal(run('userList("owner").length'),1);assert.equal(run('userList("owner")[0].message'),'本文');assert.equal(run('userLastNickname("owner")'),'前の名前');
assert.throws(()=>run('adminOpen("admin","'+id+'")'),/非表示/);
assert.throws(()=>run('adminReply("admin","'+id+'","返信")'),/非表示/);
assert.equal(run('adminHide("admin","'+id+'")'),true);
assert.match(html,/inbox-unread-label/);assert.match(html,/saveNickname\(sentName\)/);assert.match(wrapper,/save-nickname/);
console.log('Admin-only hide, old-sheet migration, unread totals, owner history, prior nickname and permission tests passed');
