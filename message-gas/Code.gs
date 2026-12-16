// LINK BASE private message portal — Google Apps Script
// Set ADMIN_PASSWORD in Script Properties; run setup() in the editor, then deploy.
const SITES_={mini:'ミニゲーム集',workshop:'工場ゲーム集',blog:'AI一日ブログ'};
const URLS_={mini:'https://mini-games-jhpr.onrender.com/',workshop:'https://workshop-03-ikuh.onrender.com/',blog:'https://ai-daily-blog.onrender.com/'};
const TYPES_=['不具合','改善要望','新機能','新作ゲーム案','感想','その他'];
const P_=PropertiesService.getScriptProperties();
function setup(){
  const active=Session.getActiveUser().getEmail(), owner=Session.getEffectiveUser().getEmail();
  if(!active||!owner||active.toLowerCase()!==owner.toLowerCase())throw Error('初期設定はプロジェクト所有者のみ実行できます。');
  return lock_(()=>{
  const password=P_.getProperty('ADMIN_PASSWORD');
  if(!password&&!P_.getProperty('ADMIN_HASH'))throw Error('プロジェクトの設定 → スクリプト プロパティに ADMIN_PASSWORD を設定してください。');
  if(password&&(password.length<12||password.length>200))throw Error('管理者パスワードは12〜200文字にしてください。');
  if(!P_.getProperty('DB')){const s=SpreadsheetApp.create('LINK BASE 管理者メッセージ（非公開）');const sh=s.getSheets()[0];sh.setName('Messages');sh.appendRow(['ID','Owner hash','Created','Site','Category','Read at','Resolved','Updated','Target','Name','Message','Replies','Images','Request ID','Admin hidden at']);sh.setFrozenRows(1);P_.setProperty('DB',s.getId());}
  if(!P_.getProperty('FOLDER'))P_.setProperty('FOLDER',DriveApp.createFolder('LINK BASE 添付画像（非公開）').getId());
  if(password){setAdminPassword_(password);P_.deleteProperty('ADMIN_PASSWORD');CacheService.getScriptCache().remove('admin-attempts');console.log('管理者パスワードを設定しました。');}
  console.log('初期設定完了。スプレッドシートと画像フォルダは非公開のまま使用してください。');
  });
}
function setAdminPassword_(password){if(typeof password!=='string'||(password.length<12||password.length>200))throw Error('12〜200文字必要');const salt=Utilities.getUuid();P_.setProperties({ADMIN_SALT:salt,ADMIN_HASH:hash_(salt+password),ADMIN_EPOCH:Utilities.getUuid()});}
function hash_(s){return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,s,Utilities.Charset.UTF_8).map(b=>('0'+((b+256)%256).toString(16)).slice(-2)).join('');}
function secureEq_(a,b){a=String(a||'');b=String(b||'');let d=a.length^b.length;for(let i=0;i<Math.max(a.length,b.length);i++)d|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);return d===0;}
function random_(){return hash_(Utilities.getUuid()+Utilities.getUuid()+Utilities.getUuid());}
function need_(){if(!P_.getProperty('DB')||!P_.getProperty('ADMIN_HASH')||!P_.getProperty('FOLDER'))throw Error('管理者による初期設定が必要です。');}
function sheet_(){need_();return SpreadsheetApp.openById(P_.getProperty('DB')).getSheetByName('Messages');}
function lock_(fn){const l=LockService.getScriptLock();if(!l.tryLock(10000))throw Error('混み合っています。少し時間を空けて再試行してください。');try{return fn();}finally{l.releaseLock();}}
function token_(v){if(typeof v!=='string'||!/^[a-f0-9]{64}$/.test(v))throw Error('利用者コードが無効です。');return hash_(v);}
function admin_(v){need_();if(typeof v!=='string'||!/^[a-f0-9]{64}$/.test(v)||!secureEq_(CacheService.getScriptCache().get('a:'+hash_(v)),P_.getProperty('ADMIN_EPOCH')))throw Error('管理者として再ログインしてください。');}
function login(password){need_();return lock_(()=>{const c=CacheService.getScriptCache(),key='admin-attempts',n=Number(c.get(key)||0);if(n>=8)throw Error('ログイン試行が多すぎます。15分後に再試行してください。');c.put(key,String(n+1),900);if(typeof password!=='string'||password.length>200||!secureEq_(hash_(P_.getProperty('ADMIN_SALT')+password),P_.getProperty('ADMIN_HASH')))throw Error('パスワードが違います。');c.remove(key);const t=random_();c.put('a:'+hash_(t),P_.getProperty('ADMIN_EPOCH'),21600);return t;});}
function logout(t){if(typeof t==='string')CacheService.getScriptCache().remove('a:'+hash_(t));return true;}
function str_(v,max,required){if(typeof v!=='string'||v.length>max||(required&&!v.trim()))throw Error('入力内容を確認してください。');return v.trim();}
function safe_(v){return /^[=+\-@\t\r]/.test(v)?"'"+v:v;}
function date_(){return new Date().toISOString();}
function rows_(sh){const n=sh.getLastRow()-1;return n>0?sh.getRange(2,1,n,14).getValues():[];}
function item_(r){return {id:r[0],created:r[2],site:r[3],category:r[4],read:r[5]||'',resolved:r[6]===true,updated:r[7],target:r[8],name:r[9],message:r[10],replies:JSON.parse(r[11]||'[]'),images:JSON.parse(r[12]||'[]').map((x,i)=>({index:i,name:'画像 '+(i+1)}))};}
function locateRow_(sh,id){if(typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id))throw Error('メッセージが見つかりません。');const n=sh.getLastRow()-1;if(n<1)throw Error('メッセージが見つかりません。');const cell=sh.getRange(2,1,n,1).createTextFinder(id).matchEntireCell(true).findNext();if(!cell)throw Error('メッセージが見つかりません。');return cell.getRow();}
function locate_(sh,id){const n=locateRow_(sh,id);return {n,r:sh.getRange(n,1,1,14).getValues()[0]};}
function allowed_(auth,r){if(auth&&auth.admin){admin_(auth.token);return;}if(!auth||!secureEq_(token_(auth.token),r[1]))throw Error('メッセージが見つかりません。');}
function imageBytes_(s){if(typeof s!=='string'||s.length>280000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(s))throw Error('画像は圧縮したJPEGにしてください。');const b=Utilities.base64Decode(s.split(',')[1]);if(b.length>204800||b.length<4||(b[0]&255)!==255||(b[1]&255)!==216||(b[b.length-2]&255)!==255||(b[b.length-1]&255)!==217)throw Error('画像の形式または容量が不正です。');return b;}
function sendMessage(token,d){need_();const owner=token_(token);if(!d||!Object.prototype.hasOwnProperty.call(SITES_,d.site)||TYPES_.indexOf(d.category)<0)throw Error('サイトと種類を選んでください。');const name=str_(d.name||'',40,false)||'匿名',target=str_(d.target||'',120,false),message=str_(d.message,3000,true),req=str_(d.requestId,80,true);if(!/^[a-f0-9-]{20,80}$/.test(req))throw Error('送信IDが不正です。');const imgs=d.images||[];if(!Array.isArray(imgs)||imgs.length>3)throw Error('画像は3枚までです。');const bytes=imgs.map(imageBytes_);
return lock_(()=>{const sh=sheet_(),rs=rows_(sh),now=Date.now(),mine=rs.filter(r=>r[1]===owner);const prior=mine.find(r=>r[13]===req);if(prior)return item_(prior);if(mine.some(r=>now-Date.parse(r[2])<30000))throw Error('連続送信は30秒空けてください。');if(mine.filter(r=>now-Date.parse(r[2])<86400000).length>=10)throw Error('1日10件まで送信できます。');if(rs.filter(r=>now-Date.parse(r[2])<86400000).length>=200)throw Error('本日の受付上限です。明日再試行してください。');if(rs.length>=10000)throw Error('現在受付を停止しています。');const id=Utilities.getUuid(),ts=date_(),files=[];try{if(bytes.length){const folder=DriveApp.getFolderById(P_.getProperty('FOLDER'));bytes.forEach((b,i)=>files.push(folder.createFile(Utilities.newBlob(b,'image/jpeg',id+'-'+i+'.jpg')).getId()));}const r=[id,owner,ts,d.site,d.category,'',false,ts,safe_(target),safe_(name),safe_(message),'[]',JSON.stringify(files),req];sh.appendRow(r);SpreadsheetApp.flush();return item_(sh.getRange(sh.getLastRow(),1,1,14).getValues()[0]);}catch(e){files.forEach(f=>{try{DriveApp.getFileById(f).setTrashed(true);}catch(_){}});throw e;}});
}
function userList(token){const owner=token_(token),sh=sheet_();return rows_(sh).filter(r=>secureEq_(r[1],owner)).reverse().map(item_);}
function userLastNickname(token){const owner=token_(token),mine=rows_(sheet_()).filter(r=>secureEq_(r[1],owner));if(!mine.length)return null;const name=String(mine[mine.length-1][9]||'');return name==='匿名'?'':name.slice(0,40);}

// Replies are append-only. An index points to the exact reply the owner opened.
function userReadReply(token,id,index){
  const owner=token_(token);
  return lock_(()=>{
    const sh=sheet_(),x=locate_(sh,id);
    if(!secureEq_(owner,x.r[1]))throw Error('メッセージが見つかりません。');
    const replies=JSON.parse(x.r[11]||'[]');
    if(!Number.isInteger(index)||index<0||index>=replies.length)throw Error('返信が見つかりません。');
    const reply=replies[index];
    if(!reply.readAt){
      reply.readAt=date_();
      sh.getRange(x.n,12).setValue(JSON.stringify(replies));
      SpreadsheetApp.flush();
    }
    return reply.readAt;
  });
}
// Column 15 is optional for existing sheets, and is initialized only on the first hide.
function adminRows_(sh){const n=sh.getLastRow()-1;if(n<=0)return [];return sh.getRange(2,1,n,sh.getMaxColumns()>=15?15:14).getValues().filter(r=>!r[14]);}
function adminVisible_(sh,x){if(sh.getMaxColumns()>=15&&sh.getRange(x.n,15).getValue())throw Error('このメッセージは非表示になっています。');}
function adminList(t){admin_(t);return adminRows_(sheet_()).reverse().map(r=>{const x=item_(r);return {id:x.id,created:x.created,site:x.site,category:x.category,read:x.read,resolved:x.resolved,updated:x.updated,target:x.target,name:x.name,preview:x.message.slice(0,100),replyCount:x.replies.length,replyReads:x.replies.map(reply=>reply.readAt||'')};});}
function adminOpen(t,id){admin_(t);return lock_(()=>{const sh=sheet_(),x=locate_(sh,id);adminVisible_(sh,x);if(!x.r[5]){x.r[5]=date_();x.r[7]=x.r[5];sh.getRange(x.n,6).setValue(x.r[5]);sh.getRange(x.n,8).setValue(x.r[7]);SpreadsheetApp.flush();}return item_(x.r);});}
function adminReply(t,id,message){admin_(t);message=str_(message,3000,true);return lock_(()=>{const sh=sheet_(),x=locate_(sh,id),replies=JSON.parse(x.r[11]||'[]');adminVisible_(sh,x);if(replies.length>=30)throw Error('返信は30件までです。');replies.push({text:message,time:date_()});const json=JSON.stringify(replies);if(JSON.stringify(replies.map(({text,time})=>({text,time}))).length>45000)throw Error('返信の合計文字数上限です。');x.r[11]=json;x.r[7]=date_();sh.getRange(x.n,12).setValue(json);sh.getRange(x.n,8).setValue(x.r[7]);SpreadsheetApp.flush();return item_(x.r);});}
function adminResolve(t,id,resolved){admin_(t);return lock_(()=>{const sh=sheet_(),x=locate_(sh,id);sh.getRange(x.n,7,1,2).setValues([[resolved===true,date_()]]);return true;});}
function adminUnread(t,id){admin_(t);return lock_(()=>{const sh=sheet_(),x=locate_(sh,id);sh.getRange(x.n,6).clearContent();sh.getRange(x.n,8).setValue(date_());return true;});}
function adminHide(t,id){admin_(t);return lock_(()=>{const sh=sheet_(),n=locateRow_(sh,id),cols=sh.getMaxColumns();if(cols<15)sh.insertColumnsAfter(cols,15-cols);const header=sh.getRange(1,15);if(!header.getValue())header.setValue('Admin hidden at');const cell=sh.getRange(n,15);if(!cell.getValue())cell.setValue(date_());SpreadsheetApp.flush();return true;});}
// Legacy deletion endpoint now uses the same safe admin-only hide behavior.
function adminDelete(t,id){return adminHide(t,id);}
function getImage(auth,id,index){const sh=sheet_(),x=locate_(sh,id);allowed_(auth,x.r);const fs=JSON.parse(x.r[12]||'[]');if(!Number.isInteger(index)||index<0||index>=fs.length)throw Error('画像がありません。');const b=DriveApp.getFileById(fs[index]).getBlob();return 'data:image/jpeg;base64,'+Utilities.base64Encode(b.getBytes());}
function doGet(e){const q=(e&&e.parameter)||{},t=HtmlService.createTemplateFromFile('Index');t.serviceUrl=ScriptApp.getService().getUrl();t.showHistoryOnLoad=q.history==='1';t.source=Object.prototype.hasOwnProperty.call(SITES_,q.source)?q.source:'mini';t.target=String(q.target||'').slice(0,120);t.admin=q.mode==='admin';t.parentOrigin=q.parent==='https://linkbase-admin-message.onrender.com'||q.parent==='https://hibiki2026.github.io'?q.parent:'';t.nonce=/^[a-f0-9]{48}$/.test(q.nonce||'')?q.nonce:'';const out=t.evaluate().setTitle('管理者にメッセージ').addMetaTag('viewport','width=device-width, initial-scale=1');if(!t.admin&&t.parentOrigin&&t.nonce)out.setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);return out;}
