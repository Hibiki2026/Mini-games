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
  if(!P_.getProperty('DB')){const s=SpreadsheetApp.create('LINK BASE 管理者メッセージ（非公開）');const sh=s.getSheets()[0];sh.setName('Messages');sh.appendRow(['ID','Owner hash','Created','Site','Category','Read at','Resolved','Updated','Target','Name','Message','Replies','Images','Request ID']);sh.setFrozenRows(1);P_.setProperty('DB',s.getId());}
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
function locate_(sh,id){if(typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id))throw Error('メッセージが見つかりません。');const n=sh.getLastRow()-1;if(n<1)throw Error('メッセージが見つかりません。');const cell=sh.getRange(2,1,n,1).createTextFinder(id).matchEntireCell(true).findNext();if(!cell)throw Error('メッセージが見つかりません。');return {n:cell.getRow(),r:sh.getRange(cell.getRow(),1,1,14).getValues()[0]};}
function allowed_(auth,r){if(auth&&auth.admin){admin_(auth.token);return;}if(!auth||!secureEq_(token_(auth.token),r[1]))throw Error('メッセージが見つかりません。');}
function imageBytes_(s){if(typeof s!=='string'||s.length>280000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(s))throw Error('画像は圧縮したJPEGにしてください。');const b=Utilities.base64Decode(s.split(',')[1]);if(b.length>204800||b.length<4||(b[0]&255)!==255||(b[1]&255)!==216||(b[b.length-2]&255)!==255||(b[b.length-1]&255)!==217)throw Error('画像の形式または容量が不正です。');return b;}
function sendMessage(token,d){need_();const owner=token_(token);if(!d||!Object.prototype.hasOwnProperty.call(SITES_,d.site)||TYPES_.indexOf(d.category)<0)throw Error('サイトと種類を選んでください。');const name=str_(d.name||'',40,false)||'匿名',target=str_(d.target||'',120,false),message=str_(d.message,3000,true),req=str_(d.requestId,80,true);if(!/^[a-f0-9-]{20,80}$/.test(req))throw Error('送信IDが不正です。');const imgs=d.images||[];if(!Array.isArray(imgs)||imgs.length>3)throw Error('画像は3枚までです。');const bytes=imgs.map(imageBytes_);
return lock_(()=>{const sh=sheet_(),rs=rows_(sh),now=Date.now(),mine=rs.filter(r=>r[1]===owner);const prior=mine.find(r=>r[13]===req);if(prior)return item_(prior);if(mine.some(r=>now-Date.parse(r[2])<30000))throw Error('連続送信は30秒空けてください。');if(mine.filter(r=>now-Date.parse(r[2])<86400000).length>=10)throw Error('1日10件まで送信できます。');if(rs.filter(r=>now-Date.parse(r[2])<86400000).length>=200)throw Error('本日の受付上限です。明日再試行してください。');if(rs.length>=10000)throw Error('現在受付を停止しています。');const id=Utilities.getUuid(),ts=date_(),files=[];try{if(bytes.length){const folder=DriveApp.getFolderById(P_.getProperty('FOLDER'));bytes.forEach((b,i)=>files.push(folder.createFile(Utilities.newBlob(b,'image/jpeg',id+'-'+i+'.jpg')).getId()));}const r=[id,owner,ts,d.site,d.category,'',false,ts,safe_(target),safe_(name),safe_(message),'[]',JSON.stringify(files),req];sh.appendRow(r);SpreadsheetApp.flush();return item_(sh.getRange(sh.getLastRow(),1,1,14).getValues()[0]);}catch(e){files.forEach(f=>{try{DriveApp.getFileById(f).setTrashed(true);}catch(_){}});throw e;}});
}
function userList(token){const owner=token_(token),sh=sheet_();return rows_(sh).filter(r=>secureEq_(r[1],owner)).reverse().map(item_);}
// Lightweight foreground notification poll. Only this user's unread reply IDs leave the server.
function userReplyStatus(token){
  const owner=token_(token),sh=sheet_(),n=sh.getLastRow()-1;
  if(n<1)return [];
  // One snapshot prevents row deletions from mixing identities and replies.
  const snapshot=sh.getRange(2,1,n,12).getValues(),unread=[];
  for(const r of snapshot){
    if(!secureEq_(r[1],owner))continue;
    const list=JSON.parse(r[11]||'[]');
    list.forEach((reply,index)=>{if(!reply.readAt)unread.push(String(r[0])+':'+index);});
  }
  return unread;
}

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
function adminList(t){admin_(t);return rows_(sheet_()).reverse().map(r=>{const x=item_(r);return {id:x.id,created:x.created,site:x.site,category:x.category,read:x.read,resolved:x.resolved,updated:x.updated,target:x.target,name:x.name,preview:x.message.slice(0,100),replyCount:x.replies.length,replyReads:x.replies.map(reply=>reply.readAt||'')};});}
function adminOpen(t,id){admin_(t);return lock_(()=>{const sh=sheet_(),x=locate_(sh,id);if(!x.r[5]){x.r[5]=date_();x.r[7]=x.r[5];sh.getRange(x.n,6).setValue(x.r[5]);sh.getRange(x.n,8).setValue(x.r[7]);SpreadsheetApp.flush();}return item_(x.r);});}
function adminReply(t,id,message){admin_(t);message=str_(message,3000,true);let owner;const item=lock_(()=>{const sh=sheet_(),x=locate_(sh,id),replies=JSON.parse(x.r[11]||'[]');if(replies.length>=30)throw Error('返信は30件までです。');owner=x.r[1];replies.push({text:message,time:date_()});const json=JSON.stringify(replies);if(JSON.stringify(replies.map(({text,time})=>({text,time}))).length>45000)throw Error('返信の合計文字数上限です。');x.r[11]=json;x.r[7]=date_();sh.getRange(x.n,12).setValue(json);sh.getRange(x.n,8).setValue(x.r[7]);SpreadsheetApp.flush();return item_(x.r);});try{item.push=pushNotify_(owner);}catch(e){item.push={accepted:0,failed:1};}return item;}
function adminResolve(t,id,resolved){admin_(t);return lock_(()=>{const sh=sheet_(),x=locate_(sh,id);sh.getRange(x.n,7,1,2).setValues([[resolved===true,date_()]]);return true;});}
function adminUnread(t,id){admin_(t);return lock_(()=>{const sh=sheet_(),x=locate_(sh,id);sh.getRange(x.n,6).clearContent();sh.getRange(x.n,8).setValue(date_());return true;});}
function adminDelete(t,id){admin_(t);return lock_(()=>{const sh=sheet_(),x=locate_(sh,id);JSON.parse(x.r[12]||'[]').forEach(f=>DriveApp.getFileById(f).setTrashed(true));sh.deleteRow(x.n);return true;});}
function getImage(auth,id,index){const sh=sheet_(),x=locate_(sh,id);allowed_(auth,x.r);const fs=JSON.parse(x.r[12]||'[]');if(!Number.isInteger(index)||index<0||index>=fs.length)throw Error('画像がありません。');const b=DriveApp.getFileById(fs[index]).getBlob();return 'data:image/jpeg;base64,'+Utilities.base64Encode(b.getBytes());}
function doGet(e){const q=(e&&e.parameter)||{},t=HtmlService.createTemplateFromFile('Index');t.source=Object.prototype.hasOwnProperty.call(SITES_,q.source)?q.source:'mini';t.target=String(q.target||'').slice(0,120);t.admin=q.mode==='admin';t.parentOrigin=q.parent==='https://linkbase-admin-message.onrender.com'||q.parent==='https://hibiki2026.github.io'?q.parent:'';t.nonce=/^[a-f0-9]{48}$/.test(q.nonce||'')?q.nonce:'';const out=t.evaluate().setTitle('管理者にメッセージ').addMetaTag('viewport','width=device-width, initial-scale=1');if(!t.admin&&t.parentOrigin&&t.nonce)out.setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);return out;}


// Web Push (RFC 8030 / 8292): empty payload, no private content on lock screens.
// Private VAPID key never leaves Script Properties; subscriptions stay in the existing private DB.
function setupPush(){
  const a=Session.getActiveUser().getEmail(), b=Session.getEffectiveUser().getEmail();
  if(!a||!b||a.toLowerCase()!==b.toLowerCase())throw Error('所有者のみ設定できます。');
  need_();
  lock_(()=>{
    pushSheet_();
    if(!P_.getProperty('PUSH_PRIVATE')){
      const d=wpKeyScalar_(random_()), p=wpMul_(d);
      P_.setProperties({PUSH_PRIVATE:wpToHex_(d),PUSH_PUBLIC:wpB64_([4].concat(wpBytes_(p[0]),wpBytes_(p[1])))});
    }
    if(!P_.getProperty('PUSH_PUBLIC'))throw Error('通知鍵が不完全です。');
  });
  // Force authorization of UrlFetchApp without sending a notification.
  UrlFetchApp.getRequest('https://fcm.googleapis.com/',{method:'post'});
  console.log('Web Push 初期設定完了。鍵を削除・再生成しないでください。');
}
function pushKey(){return P_.getProperty('PUSH_PUBLIC')||'';}
function pushSheet_(){
  const db=SpreadsheetApp.openById(P_.getProperty('DB'));
  let s=db.getSheetByName('PushSubscriptions');
  if(!s){s=db.insertSheet('PushSubscriptions');s.appendRow(['Owner hash','Endpoint','Updated']);s.setFrozenRows(1);}
  return s;
}
function pushRows_(s){const n=s.getLastRow()-1;return n>0?s.getRange(2,1,n,3).getValues():[];}
function pushEndpoint_(v){
  if(typeof v!=='string'||v.length>2048||!/^https:\/\/([a-z0-9.-]+)\/[A-Za-z0-9._~!$&'()*+,;=:@%/?-]+$/.test(v))throw Error('通知先が不正です。');
  const host=v.split('/')[2];
  if(!/^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|(?:[a-z0-9-]+\.)*push\.apple\.com|(?:[a-z0-9-]+\.)+notify\.windows\.com)$/.test(host))throw Error('このブラウザの通知先は未対応です。');
  return 'https://'+host;
}
function pushRegister(token,endpoint){
  need_();if(!pushKey())throw Error('通知はまだ準備中です。');
  const owner=token_(token);pushEndpoint_(endpoint);
  return lock_(()=>{
    if(!rows_(sheet_()).some(r=>secureEq_(r[1],owner)))throw Error('メッセージを送信してから通知を設定してください。');
    const s=pushSheet_(),rs=pushRows_(s),i=rs.findIndex(r=>r[1]===endpoint);
    if(i>=0&&!secureEq_(rs[i][0],owner))throw Error('以前の利用者コードの通知です。通知を解除してから再登録してください。');
    if(i>=0){s.getRange(i+2,3).setValue(date_());return true;}
    const mine=rs.map((r,i)=>({r,i})).filter(x=>secureEq_(x.r[0],owner));
    if(mine.length>=5){mine.sort((a,b)=>String(a.r[2]).localeCompare(String(b.r[2])));s.deleteRow(mine[0].i+2);}
    s.appendRow([owner,endpoint,date_()]);return true;
  });
}
function pushRemove(token,endpoint){
  const owner=token_(token);pushEndpoint_(endpoint);
  return lock_(()=>{const s=pushSheet_(),rs=pushRows_(s);for(let i=rs.length-1;i>=0;i--)if(rs[i][1]===endpoint&&secureEq_(rs[i][0],owner))s.deleteRow(i+2);return true;});
}
function pushNotify_(owner){
  const result={accepted:0,failed:0};if(!pushKey())return result;
  const subs=lock_(()=>pushRows_(pushSheet_()).filter(r=>secureEq_(r[0],owner)));
  for(const r of subs){
    const endpoint=r[1];
    try{
      const aud=pushEndpoint_(endpoint), jwt=wpJwt_(aud);
      const response=UrlFetchApp.fetch(endpoint,{method:'post',headers:{Authorization:'vapid t='+jwt+', k='+pushKey(),TTL:'604800',Urgency:'high'},payload:'',followRedirects:false,muteHttpExceptions:true});
      const code=response.getResponseCode();
      if(code>=200&&code<300)result.accepted++;
      else {result.failed++;if(code===404||code===410)lock_(()=>{const s=pushSheet_(),rs=pushRows_(s);for(let i=rs.length-1;i>=0;i--)if(rs[i][1]===endpoint&&secureEq_(rs[i][0],owner)&&String(rs[i][2])===String(r[2]))s.deleteRow(i+2);});}
    }catch(e){result.failed++;}
  }
  return result;
}
// P-256 / ES256 with RFC 6979 deterministic nonce.
// Fixed-width 16-bit limbs + Montgomery multiplication; no BigInt runtime or literal syntax.
function wpHex_(s){
  s=String(s).replace(/^0x/i,'').padStart(64,'0');
  if(!/^[0-9a-f]{64}$/i.test(s))throw Error('Invalid scalar');
  const a=[];for(let i=64;i>0;i-=4)a.push(parseInt(s.slice(i-4,i),16));return a;
}
function wpToHex_(a){return a.slice().reverse().map(x=>x.toString(16).padStart(4,'0')).join('');}
function wpCmp_(a,b){for(let i=15;i>=0;i--)if(a[i]!==b[i])return a[i]>b[i]?1:-1;return 0;}
function wpZero_(a){return a.every(x=>x===0);}
function wpRawSub_(a,b){const r=[];let borrow=0;for(let i=0;i<16;i++){let v=a[i]-b[i]-borrow;borrow=v<0?1:0;r.push(v&65535);}return r;}
function wpRawAdd_(a,b){const r=[];let c=0;for(let i=0;i<16;i++){const v=a[i]+b[i]+c;r.push(v&65535);c=v>>>16;}return [r,c];}
function wpReduce_(a,m){return wpCmp_(a,m)>=0?wpRawSub_(a,m):a;}
function wpField_(m){
  const one=wpHex_('1'),zero=wpHex_('0'),e=wpRawSub_(m,wpHex_('2'));
  let w=1;for(let i=0;i<4;i++)w=(w*(2-m[0]*w))&65535;
  const n0=(-w)&65535;
  function add(a,b){const [r,c]=wpRawAdd_(a,b);return c||wpCmp_(r,m)>=0?wpRawSub_(r,m):r;}
  function sub(a,b){return wpCmp_(a,b)>=0?wpRawSub_(a,b):wpRawSub_(m,wpRawSub_(b,a));}
  function mul(a,b){
    const t=Array(34).fill(0);
    for(let i=0;i<16;i++){
      let c=0;
      for(let j=0;j<16;j++){const v=t[i+j]+a[i]*b[j]+c;t[i+j]=v&65535;c=Math.floor(v/65536);}
      let j=i+16;while(c){const v=t[j]+c;t[j++]=v&65535;c=v>>>16;}
    }
    for(let i=0;i<16;i++){
      const u=(t[i]*n0)&65535;let c=0;
      for(let j=0;j<16;j++){const v=t[i+j]+u*m[j]+c;t[i+j]=v&65535;c=Math.floor(v/65536);}
      let j=i+16;while(c){const v=t[j]+c;t[j++]=v&65535;c=v>>>16;}
    }
    const r=t.slice(16,32);return t[32]||wpCmp_(r,m)>=0?wpRawSub_(r,m):r;
  }
  // R-squared for conversion into Montgomery form, R = 2^256.
  let r2=one;for(let i=0;i<512;i++)r2=add(r2,r2);
  const enc=a=>mul(a,r2),dec=a=>mul(a,one),unit=enc(one),sq=a=>mul(a,a);
  function inv(a){
    if(wpZero_(a))throw Error('inverse');
    let v=unit;
    for(let i=255;i>=0;i--){v=sq(v);if((e[i>>>4]>>>(i&15))&1)v=mul(v,a);}
    return v;
  }
  return {add,sub,mul,sq,inv,enc,dec,unit,zero};
}
const WP_P_=wpHex_('ffffffff00000001000000000000000000000000ffffffffffffffffffffffff');
const WP_N_=wpHex_('ffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551');
const WP_HALF_N_=wpHex_('7fffffff800000007fffffffffffffffde737d56d38bcf4279dce5617e3192a8');
const WP_G_=[wpHex_('6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296'),wpHex_('4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5')];
let WP_FIELDS_=null;
function wpFields_(){if(!WP_FIELDS_)WP_FIELDS_={p:wpField_(WP_P_),n:wpField_(WP_N_)};return WP_FIELDS_;}
function wpKeyScalar_(hex){
  const n1=wpRawSub_(WP_N_,wpHex_('1'));
  return wpRawAdd_(wpReduce_(wpHex_(hex),n1),wpHex_('1'))[0];
}
function wpMul_(k){
  const f=wpFields_().p,{add,sub,mul,sq}=f;
  const gx=f.enc(WP_G_[0]),gy=f.enc(WP_G_[1]);
  const twice=a=>add(a,a),three=a=>add(twice(a),a),four=a=>twice(twice(a)),eight=a=>twice(four(a));
  function dbl(q){
    if(!q||wpZero_(q[1]))return null;
    const [x,y,z]=q,delta=sq(z),gamma=sq(y),beta=mul(x,gamma),alpha=three(mul(sub(x,delta),add(x,delta)));
    const X=sub(sq(alpha),eight(beta)),Z=sub(sub(sq(add(y,z)),gamma),delta),Y=sub(mul(alpha,sub(four(beta),X)),eight(sq(gamma)));
    return [X,Y,Z];
  }
  function plusG(q){
    if(!q)return [gx,gy,f.unit];
    const [x,y,z]=q,zz=sq(z),u=mul(gx,zz),s=mul(gy,mul(z,zz)),h=sub(u,x),r=sub(s,y);
    if(wpZero_(h))return wpZero_(r)?dbl(q):null;
    const hh=sq(h),hhh=mul(h,hh),v=mul(x,hh),X=sub(sub(sq(r),hhh),twice(v)),Y=sub(mul(r,sub(v,X)),mul(y,hhh)),Z=mul(z,h);
    return [X,Y,Z];
  }
  let q=null;
  for(let i=255;i>=0;i--){q=dbl(q);if((k[i>>>4]>>>(i&15))&1)q=plusG(q);}
  if(!q)throw Error('Invalid P-256 point');
  const iz=f.inv(q[2]),iz2=sq(iz);
  return [f.dec(mul(q[0],iz2)),f.dec(mul(q[1],mul(iz,iz2)))];
}
function wpBytes_(n){return wpToHex_(n).match(/../g).map(x=>parseInt(x,16));}
function wpInt_(b){return wpHex_(b.map(x=>(x&255).toString(16).padStart(2,'0')).join(''));}
function wpSigned_(a){return a.map(x=>((x&255)+128)%256-128);}
function wpB64_(a){return Utilities.base64EncodeWebSafe(wpSigned_(a)).replace(/=+$/,'');}
function wpHmac_(k,v){return Utilities.computeHmacSha256Signature(wpSigned_(v),wpSigned_(k)).map(x=>x&255);}
function wpSign_(d,h){
  const n=WP_N_,f=wpFields_().n,z=wpReduce_(wpInt_(h),n),seed=wpBytes_(d).concat(wpBytes_(z));
  let k=Array(32).fill(0),v=Array(32).fill(1);
  k=wpHmac_(k,v.concat([0],seed));v=wpHmac_(k,v);
  k=wpHmac_(k,v.concat([1],seed));v=wpHmac_(k,v);
  for(;;){
    v=wpHmac_(k,v);const q=wpInt_(v);
    if(!wpZero_(q)&&wpCmp_(q,n)<0){
      const r=wpReduce_(wpMul_(q)[0],n);
      const s=f.dec(f.mul(f.inv(f.enc(q)),f.add(f.enc(z),f.mul(f.enc(r),f.enc(d)))));
      if(!wpZero_(r)&&!wpZero_(s))return wpBytes_(r).concat(wpBytes_(wpCmp_(s,WP_HALF_N_)>0?wpRawSub_(n,s):s));
    }
    k=wpHmac_(k,v.concat([0]));v=wpHmac_(k,v);
  }
}
function wpJwt_(aud){
  const cache=CacheService.getScriptCache(),key='push-jwt:'+hash_(aud+pushKey()),prior=cache.get(key);if(prior)return prior;
  const ascii=s=>Array.from(s,c=>c.charCodeAt(0));
  const msg=wpB64_(ascii(JSON.stringify({typ:'JWT',alg:'ES256'})))+'.'+wpB64_(ascii(JSON.stringify({aud,exp:Math.floor(Date.now()/1000)+43200,sub:'https://linkbase-admin-message.onrender.com/'})));
  const h=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,msg,Utilities.Charset.UTF_8);
  const jwt=msg+'.'+wpB64_(wpSign_(wpHex_(P_.getProperty('PUSH_PRIVATE')),h));cache.put(key,jwt,21600);return jwt;
}
