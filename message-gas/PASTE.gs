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
  if(password&&(password.trim().length<8||password.length>200))throw Error('管理者パスワードは8〜200文字にしてください。');
  if(!P_.getProperty('DB')){const s=SpreadsheetApp.create('LINK BASE 管理者メッセージ（非公開）');const sh=s.getSheets()[0];sh.setName('Messages');sh.appendRow(['ID','Owner hash','Created','Site','Category','Read at','Resolved','Updated','Target','Name','Message','Replies','Images','Request ID','Admin hidden at']);sh.setFrozenRows(1);P_.setProperty('DB',s.getId());}
  if(!P_.getProperty('FOLDER'))P_.setProperty('FOLDER',DriveApp.createFolder('LINK BASE 添付画像（非公開）').getId());
  if(password){setAdminPassword_(password);P_.deleteProperty('ADMIN_PASSWORD');CacheService.getScriptCache().remove('admin-attempts');console.log('管理者パスワードを設定しました。');}
  console.log('初期設定完了。スプレッドシートと画像フォルダは非公開のまま使用してください。');
  });
}
function setAdminPassword_(password){if(typeof password!=='string'||(password.trim().length<8||password.length>200))throw Error('8〜200文字必要');const salt=Utilities.getUuid();P_.setProperties({ADMIN_SALT:salt,ADMIN_HASH:hash_(salt+password),ADMIN_EPOCH:Utilities.getUuid()});}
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
// The only external executable resource is this project's production Render site.
// Never evaluate remote HTML, templates or JavaScript in the Apps Script runtime.
function doGet(e){
 const q=(e&&e.parameter)||{};
 const context={
  source:Object.prototype.hasOwnProperty.call(SITES_,q.source)?q.source:'mini',
  target:String(q.target||'').slice(0,120),
  admin:q.mode==='admin',
  parentOrigin:['https://linkbase-admin-message.onrender.com','https://hibiki2026.github.io'].includes(q.parent)?q.parent:'',
  nonce:/^[a-f0-9]{48}$/.test(q.nonce||'')?q.nonce:'',
  serviceUrl:ScriptApp.getService().getUrl(),showHistoryOnLoad:q.history==='1'
 };
 const encoded=JSON.stringify(context).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
 const html=`<!doctype html><html lang="ja"><head><meta charset="utf-8"><base target="_top"></head><body>
 <div id="boot" role="status" style="margin:15vh auto;padding:24px;text-align:center;font:16px system-ui;color:#294363">
 <p id="bootLabel">画面を読み込んでいます…</p><button hidden id="bootRetry" style="font:inherit;padding:12px 20px;border:0;border-radius:14px;background:#193961;color:white">再試行</button></div>
 <script>
 (function(){
  const context=${encoded};
  const retry=document.getElementById('bootRetry'),label=document.getElementById('bootLabel');
  function failed(){label.textContent='画面を読み込めませんでした。通信状態を確認してください。';retry.hidden=false}
  let attempt=0;
  function load(){
   const current=++attempt;
   retry.hidden=true;label.textContent='画面を読み込んでいます…';
   const script=document.createElement('script');
   const timer=setTimeout(()=>{if(current===attempt)failed()},20000);
   script.referrerPolicy='no-referrer';
   script.src='https://linkbase-admin-message.onrender.com/portal.js?v='+Date.now()+'-'+current;
   script.onerror=()=>{clearTimeout(timer);if(current===attempt)failed()};
   script.onload=()=>{
    clearTimeout(timer);if(current!==attempt)return;
    try{window.mountMessagePortal(context);document.getElementById('boot').remove()}
    catch(err){failed();console.error('Portal startup failed',err)}
   };
   document.head.appendChild(script);
  }
  retry.onclick=load;load();
 })();
 </script></body></html>`;
 const out=HtmlService.createHtmlOutput(html).setTitle('管理者にメッセージ').addMetaTag('viewport','width=device-width, initial-scale=1');
 if(!context.admin&&context.parentOrigin&&context.nonce)out.setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
 return out;
}
// Only public landing pages, with locally generated PNG QR symbols.
function defaultSites_(){return [["Link Base", "https://my-links-phdf.onrender.com/", "メイン", "🔗", "iVBORw0KGgoAAAANSUhEUgAAACUAAAAlAQAAAADt5R2uAAAA0ElEQVR4nGP8z8DA8JOJgYGBgQGZZPmovffFDib2fXPlGRi/ZL1hV2dh+F0sspyFgdEmQp3x+4PO/5JMP+2+PmRg+P/Lqv4Hy/dZvAYMDD9Ud0pXMHy4LxDwg+Gn1bInPxi/KOpdj2P4/lnK/gfj5/CLU08wcWpefdTA9Pvp7jUMjD9axTjuMn4VCOMWYuJY96OBgeHbre+sPxj/f3mwkIXhg+z/sB+M3+83SrEzfIl7zF7BwvC5/6QGCwOHQqI7w/ebFXY/GD6IC3H9YMThCwBxHlFZspJFpQAAAABJRU5ErkJggg==", "https://my-links-phdf.onrender.com/apple-touch-icon.png?v=3"], ["ミニゲーム集｜MINI GAMES", "https://mini-games-jhpr.onrender.com/", "メイン", "🎮", "iVBORw0KGgoAAAANSUhEUgAAACUAAAAlAQAAAADt5R2uAAAA0ElEQVR4nGP8z8DA8JOJgYGBgQGZZPmorM1kwfj9zpMVkgxfIuUuVjAx/I5uYGBiYOVtYGBibrvEx8D00+xvIgPD/y/M9T8YvnQz3qpg+h+Vb8vA8PXSVZkfjP+fKk56yPDtdNbPHwwfdZfdqWBiv69lwcDw22Kr3w+GT4feKP1g+PNC9cUPpt/LXWwZGP48e6X6g+GHlAXjD8b/nxbf4WD4IGYQ9IPx++3VX9kYvkSfZv3BxPDNWq6BiYGZ+xQDw/e7qU4/WH6aaf5iYMThCwAN/VIbSULFTQAAAABJRU5ErkJggg==", "https://workshop-03-ikuh.onrender.com/mini-promo-art.webp"], ["工場ゲーム集｜WORKSHOP 03", "https://workshop-03-ikuh.onrender.com/", "メイン", "🏭", "iVBORw0KGgoAAAANSUhEUgAAACUAAAAlAQAAAADt5R2uAAAAz0lEQVR4nGP8z8DA8JOJgYGBgQGZZPmo92HTDsbvz3LEJJn+NjIWMTAx/DZmYGBiYDzCwMDCXCX0k4Hxg6rDawuG//8v///B8G3al/U/GL9x/EyRZfhw4deLHyx8a9n+CTD8EE+SqmD4XvNt/w/G/7K3CwUYfppIrvrB9FPrJwsDC1uMaGwu0/9gD2UGJg7pghMMDF8brrP+YPz/w8qZheGDjGTYD8bvt6+c4mD62607jYHhS1DUgR8sDDwmhe4M328LmP1g+WkZ9YeBEYcvAPGwTasePTyMAAAAAElFTkSuQmCC", "https://mini-games-jhpr.onrender.com/workshop-promo-art.webp"], ["GAME HUB", "https://unitywebglplayer.onrender.com/", "メイン", "🕹️", "iVBORw0KGgoAAAANSUhEUgAAACUAAAAlAQAAAADt5R2uAAAAz0lEQVR4nGP8z8DA8JOJgYGBgQGZZPmouuH3Dib2Y4XyDEx/65U/MTAxfItuYGBiYBduYGBhrpN+z8D4QdXhtQXD/6+X//9g+O4owVzB+GfrBPsfTD/TXPQZmJjSzFYzMPz0XK33g4nZMC6ogfHbOcUv85n+xebwMjB8myO07wfTvyPnWRqYuF7pMDMw/TecN5GB4SPzbuYKxv/fBAsZmT5KJ9xiYPh+06vsB8OX0FlMP5gYWE/vbWBiYPr9k4Hh+11LqQqGD8Lebj8YcfgCAHn1SUdNHL4tAAAAAElFTkSuQmCC", ""], ["AI一日ブログ", "https://ai-daily-blog.onrender.com/", "メイン", "📖", "iVBORw0KGgoAAAANSUhEUgAAACUAAAAlAQAAAADt5R2uAAAA0ElEQVR4nGP8z8DA8JOJgYGBgQGZZPgg8sChgvH7gzIhSaa/TQ6fGJgYfuQ2MDAxcB1pYGD8/qKSXZLpp9nfhwwM/z82/f/B8nXOv9vzmP7drNNlYGF4EPmUh+HjBnn+Cob/c6p+/mD5dNby8RwWvtJ/AgwMv3XN834wfL3yRukHE1f6/jAGpq/yO3wZGP7rvEr9wfCzcQPjD8b/n5bc5mD4IGIR9IOJfY+5AgPDl9holh9MDJ/z5RuYGNizuRgYvt+ez/SD6aeNmA4DIw5fAAB/PU7+mml86wAAAABJRU5ErkJggg==", ""], ["バグ＆意見箱", "https://linkbase-admin-message.onrender.com/", "メイン", "✉️", "iVBORw0KGgoAAAANSUhEUgAAACkAAAApAQAAAACAGz1bAAABBUlEQVR4nH3QMSwDUQAG4P/913PXoanQkDJoF7GyOGm4MhlFDDcRTB2YDZKWpHKDySS1SCSNVdRmIekgEqO4IJpG0rtIw6WC17R3doPp2z8RAsAOAQD4g993tqGDWrWY/gC7exdIgZBPNkD0JC2ASn7KrYEyMx32gvHHUeUH4rP0mmk7FM+7KzWQby8PxxBBZW3JdNhOWGYBDMo3kzZEa/Do/TZNeH4xCyq5exRANWa6OoTU6838ODuV/UYKwk8u9o95VCdiMwCjQ6cDC2DnZH1kHhF5EA8MiPCrqVqz9Icvl7OgVr2aOwS79rZjgGit3hkgtOvNLYjveiNyHqU0cp4L8U/BL0YiVunm5HdRAAAAAElFTkSuQmCC", "https://linkbase-admin-message.onrender.com/icon-192.png"], ["漢字の書き順", "https://kanji-kakijun.onrender.com/", "学習・ツール", "✍️", "iVBORw0KGgoAAAANSUhEUgAAACUAAAAlAQAAAADt5R2uAAAA0ElEQVR4nGP8z8DA8JOJgYGBgQGZZPmoXma8g4n94B15Bpa/1S8+MTAxcOgyMDAxMPxtYGD4fkHwfgXjB1WH1xYM/38uq//B+PX6623cTAwGpg8ZmBjjFaIZGD48Dzf+wcS8an9MA+OfA6dOaLEweDx7ycD4uVmPOZCF847jjItMf1NX/2Vg+j59TToDw9+/5+f/YPjQw870g/H/p2mv2Jk+ysc8Y2D8/uzkBSaGL9FmTBUsDH8tfjMwMfwxaWVg+H7DN/kH4wfVWzG6jDh8AQAfCE4XTjCaQQAAAABJRU5ErkJggg==", ""], ["エロハブ", "https://link-library-xkwa.onrender.com/", "ゲーム", "🗂️", "iVBORw0KGgoAAAANSUhEUgAAACUAAAAlAQAAAADt5R2uAAAA0ElEQVR4nGP8z8DA8JOJgYGBgQGZZPmomW+xg4l9zz55Bqa/XQuLGJgY/qUxMDAxfDnYwMD4/bFRsCTTT2vPhwyM//9Nfl/J9C2h6DsD4+cdFwTesvy7bfX9LQv3u8d+PixfYzqY7jF+/yCgEsv0c7WLPAPDt1fJm34wfp7wQf0eE/cbl3oGhm+Mwc8qGH+nySeJsfwytlf9yPj/28N5LEwf1e/cY2D8/mgWAyvDl6DHbBVMDFxn4xiYGH6+/M/A8P2mst4Pxg+qsjZcjDh8AQDKh0958IyaBwAAAABJRU5ErkJggg==", ""], ["モールス信号アカデミー", "https://morse-academy-jp.onrender.com/", "学習・ツール", "📡", "iVBORw0KGgoAAAANSUhEUgAAACUAAAAlAQAAAADt5R2uAAAA0ElEQVR4nGP8z8DA8JOJgYGBgQGZZPmoJCdgwfj9gcKLmYxfsgwOqzMxfNJpYGBh4HMLVGdhrmVgZGD6afX9IQPD/y/Z9T8Yv0xdpS7H8Mt4A3sFw8cJtlt+MPzf9k6+gvF38h9/f4afP/zuVDD+ir7N4sLwdcv9sh9M7JfL9jAw/Pl4OuMHy48UPVcGJm5pAQ4Ghh+nBBh/MP7/wVDJwfBB9F7QDyb2/QcVGRi+xL1m/cHE8G27XAMTA9OkUwwM32+LK/1g+CC+RuwHIw5fAAATLEy4P8Z9vgAAAABJRU5ErkJggg==", ""], ["モールス信号アカデミー（独立版）", "https://morse-academy-independent.onrender.com/", "学習・ツール", "🎧", "iVBORw0KGgoAAAANSUhEUgAAACkAAAApAQAAAACAGz1bAAABB0lEQVR4nH3QsUsCYRgH4N/39l5KF6RcWIN7Npm0BSUIFm4pHBRB1KQQxE3RaDT2B7RetIVNNugQdHNEIAgaRF8IEUZ4wuF1dee1NzQ9+yNCADghAAD+MEw+KFFQxDrftwFn6/5zrkpgQwIE35UATRyrFQny8vPZGGjm7fLjC+xeDHoAix2l/w4a134O90BKe/NaQtjFVS3RpamlRTbBo9nSxgCkZtL6HZhTLe0pzmFpof1scVBee0yAg7P+bbPJvpnO2SDVrB9JkOOXxwY4kpzWly0x0l7Xs3EROgeeLNAwZe12INwXIxMVFJzGthsgfDf0DgiTxasK4HZ79bBK3soNDIh/Cn4Bh6FctDtvXREAAAAASUVORK5CYII=", ""], ["ランダム問題生成ツール", "https://random-problem-mechanism.onrender.com/", "学習・ツール", "📝", "iVBORw0KGgoAAAANSUhEUgAAACkAAAApAQAAAACAGz1bAAABEUlEQVR4nGP8z8DAwNDIxMDAwMDAgEZ9FHRay8HAxH5mp+EHBsYvGY+/PcpkYfgqxfKIgYnhf/0FBgYm5uZ9Gx4wMP102l8uwMDEf+9N8g8Gxu9e2zXEPVkYknW7n3xkYv/i5qDAwPDP5qD69wbGz2/23TjlyPjT8sAO0YNMDPF23wQYmNikMmYaMLD8uvr6ToEgy89PYSoMH5l4Xi6JNmBg+ief+MKAgYmx/cDnAAaWL6WTXhRcZPjDs5Kfv4HxnyNTyCNOpi8ukdknGBj+f1e97t/A9FFBze4BA+P3x2LuBpJMf6t0LQ8wsDBwWYbcZ2Bi+PeL4wIDw/e7M9j/NzD9NDfm+cHAwv+a4Q2G3yEUALO7X4PO5Mn2AAAAAElFTkSuQmCC", ""], ["タップストップウォッチ", "https://tap-stopwatch.onrender.com/", "学習・ツール", "⏱️", "iVBORw0KGgoAAAANSUhEUgAAACUAAAAlAQAAAADt5R2uAAAA0ElEQVR4nGP8z8DA8JOJgYGBgQGZZPmo7PvAgol931t5Bqa/HQc+MTAx/MhtYGBh4DxyXZ2JuUWqj4Hpp/nfRAbG/58n/qlk/DLlZ+Q8JpZtf3MZGH6yXf/zg/H3O7OOiww/BX///MHCEqWe9Ybli9pHgTcMH3+bm/1g+OH+dtMPJoZH+7YxsPyX3fGIgeH/jte8Pxh+uWxg/MH4/7t8NAfDB4EdQT+Y2A9uV2Bg+BIXzfKDheHzzvkNTAys3VwMDN/v2Bn9YPlp2vyMgRGHLwDvmFKHQRuq5gAAAABJRU5ErkJggg==", ""], ["EaglercraftX 1.8", "https://hibiki-eaglercraftx-18.onrender.com/", "ゲーム", "🧱", "iVBORw0KGgoAAAANSUhEUgAAACkAAAApAQAAAACAGz1bAAABCklEQVR4nH3QTSiDcRwH8O/vu/96ZsjkQIk8TREXLpPDahxEKaVEorgrjlrJlDK1m8sTxXU3tYsjSbk8ysuBlpcnh8Xtocf2PB7b4+7g9Ll/JACALQIA8IePlvJTBNQuqiM2WE2v5rugUH9YAhTc6ALAUM55s0AvMafFwKbShO+ClbDpjEMhuKxLDTMy6T+7oHO0f3INFe1z5ACq1rFhWpDy7e7KucDeNL9bM4p3wXYvSH3sqg3y89K/NPjOml5IZkHEe/YMyFcy7t0sUzpzqTwoxc81A8o/nhm1dDa2z+7EIHa3LfM6tdP06xnEWXTvp5oJVZjOggg9GgNApRh+0DL0hhIN65B/Cn4BaWxYLRgc9GIAAAAASUVORK5CYII=", ""], ["Driftvale", "https://driftvale.onrender.com/", "ゲーム", "🏕️", "iVBORw0KGgoAAAANSUhEUgAAACUAAAAlAQAAAADt5R2uAAAA0ElEQVR4nGP8z8DA8JOJgYGBgQGZZPmo6P/Agon92Nv5DIxf0kwOqzMx/EltYGBiYDrOwMDC3MDCzMD4QdXhtQXj/08rn1YyfpnOekqO8f/rX8mGDL+vear8YPy648EhTRaG109X/Wf5o7Jg8R0m5olKBQwM383WyP1g+Nz7T+kHC+dCPTcGpt+hB0IZGP5YPlr7g+FXx0LGH4z/v0omczB8EDEL+sHEvn+bAgPDl+jbrBUMXwL4jH6wMLC9/tLA8P2+e9APlp+GezYxMOLwBQB/0U6ZQts/8wAAAABJRU5ErkJggg==", ""], ["ビル解体マスター", "https://demolition-master.onrender.com/", "ゲーム", "🏗️", "iVBORw0KGgoAAAANSUhEUgAAACUAAAAlAQAAAADt5R2uAAAAz0lEQVR4nGP8z8DA8JOJgYGBgQGZZPmoUWa0g4n98O/5DEx/G7cXMTAxMPM0MDAx/P/ZwMDCXHaDj4Hxg6rDawuG/z8j//9g/DZXhMOT4YdGpXQFw+8rPzp+MP1ScZNhYOGaIFV2heH/5332Pxh/SXMFcjD8SXpU9IPh683ddj8Yf33QtNBl+v31wG4GJs7rXyUYGL57l7H+YPz/6ek8FoYPMtVhPxi/326VYmf6280zlYGJ4ZuoVQMLA7fLzwaG7zec+H4w/bSSFGFgxOELAHjTTPsAlzDoAAAAAElFTkSuQmCC", "https://workshop-03-ikuh.onrender.com/demolition-master-cover.webp"], ["大掃除シミュレーター", "https://deep-clean.onrender.com/", "ゲーム", "🧽", "iVBORw0KGgoAAAANSUhEUgAAACUAAAAlAQAAAADt5R2uAAAAz0lEQVR4nGP8z8DA8JOJgYGBgQGZZPmoLdmzg4V923t5Bpa/fdut1ZkYGMoYGJgYPvk0MDAxd6XwMTD9tJJMZGD4/3dy/Q+mb0nm3xlY/so2HmBi4pz5ZSUDw9e/2Xk/WFhdNkpwMf1VMhRkYOH4qvKbgeHLc8GoHwy/TjtJVTD+Xy1/4T7Td90PvQwMP18WW/1g+Mb3gP0H4//PPmYsTB+15txjYPz+cPX7Npa/9W+OsDExMF+4y8D4Jd7tlCjD9/sCeT9YfhpeUuFixOELAEGkS7Lr47y8AAAAAElFTkSuQmCC", "https://workshop-03-ikuh.onrender.com/deep-clean.jpg"], ["ガシャン！ リサイクル工場", "https://gashan-scrap-works.onrender.com/", "ゲーム", "♻️", "iVBORw0KGgoAAAANSUhEUgAAACUAAAAlAQAAAADt5R2uAAAA0ElEQVR4nGP8z8DA8JOJgYGBgQGZZPmot+rHDsbvD32tJBm/pH1gV2diYJjEwMDE8P9zAwMLc6XEVwbGD6oOry0Y/v+4XP+D5ftcbgMGpt/8kW8aGD7KGRT8YGIO/MLCwPjl1Vb2eww/3uyw/8H0L+buzwaG/2sYun4w/Uyd8YSBhUHY+nMD49c5iz4HMf59dl1kFcOXY+6sPxj/f3a1ZWH4IDc57AcT+04hKQaGL1HB7D+YGL5xWzKwMHBU3mpg+H5HyuwHwwfxy0w/GHH4AgCCZ08STvOrUgAAAABJRU5ErkJggg==", "https://workshop-03-ikuh.onrender.com/scrap-works-cover.webp"], ["Factory｜工場ゲーム", "https://factory-0wuq.onrender.com/", "ゲーム", "⚙️", "iVBORw0KGgoAAAANSUhEUgAAACUAAAAlAQAAAADt5R2uAAAAz0lEQVR4nGP8z8DA8JOJgYGBgQGZZPmo6RO9g4V9n80vSaa/tTM/MTAxMLgxMDAxcJcwMDAx1zD3MTD9tHqTyMDw/+uR+h9MP+5tk2Rg+rV61xkGJva+4M8MLH8f7fzDwPA3eNv9CqZfykbqDAzfwx9r/mBiFJp1poHhI9Pvyh8sjN87u/8zMXqmrWdgYTG1Ej7I8JUjmqWC4f+3M8U/mD6qS91jYPz++MtKRqa/jTu6GZgYmBm/MzAx/Fdqb2D8/lxv7X6GD2I3n/5gxOELAIyKS1bFs1SuAAAAAElFTkSuQmCC", "https://workshop-03-ikuh.onrender.com/gashan-press.webp"], ["コインプッシャー", "https://coin-pusher.onrender.com/", "ゲーム", "🪙", "iVBORw0KGgoAAAANSUhEUgAAACUAAAAlAQAAAADt5R2uAAAA0ElEQVR4nGP8z8DA8JOJgYGBgQGZZPmo837rDib2HXHyDIxfkv79VWdiYPzGwMDEwOTEwMDE3MbNx8D002zfQwaG/5/t6n8w/XjMI8nAxPyAL4aB4b/j7/s/mH4qefowMH58cGyHJhPL6lZzBoYfnOwLfzD9m8G6p4Hh34Xoyh8snzUFu/8zMfrMu87A8HXvdf0fTAwCS642MPz/tL74B8MHKYbAHyzs+09fYmD4EruFqYKJgXHtdgYWhl+n7+9g+H7b9WQFwwcBr6s/GHH4AgCifkxQiq429AAAAABJRU5ErkJggg==", ""], ["ガーデンノーム", "https://garden-gnome-cd8a.onrender.com/", "ゲーム", "🍄", "iVBORw0KGgoAAAANSUhEUgAAACUAAAAlAQAAAADt5R2uAAAA0UlEQVR4nGP8z8DA8JOJgYGBgQGZZPmooMJjwcR+7O98Bqa/nWGfGJgYPjcxMDAxcFUzMDB+f7T3pCTTT5v9DxkY/n9K/v+D8cvUiJ/zGL8yuHt/ZPzVZf7Rh+XPx5PdmQx/7yX+/MHyfZLq4zlMbDqXIhgYfiSqiv1g+q12PYaBiev9+m8MDF/PvXb9wcK++nsGA8sfDouA74z/Py68z8HwQWRP0A8W9r1yCgwMX2Jus/5g/JKspXSVieGf1CkGhu83nmb9YPgg8kfuByMOXwAAZL9S6J33yfgAAAAASUVORK5CYII=", "https://mini-games-jhpr.onrender.com/assets/arcade-covers/garden-gnome.webp"], ["Pacman", "https://pacman-bzgn.onrender.com/", "ゲーム", "👾", "iVBORw0KGgoAAAANSUhEUgAAACUAAAAlAQAAAADt5R2uAAAA0UlEQVR4nGP8z8DA8JOJgYGBgQGZZPmo+WnrDib23XHyDAxfwq8EVjAx/PrGwMDEwH6IgYGJuYWbj4Hpp+W+hwwM/z/uq//B9OMJjyQDw5eVEU9+MDFvUT7MwPDp2RHtH4zfYl12aDL9u8xazsDwcQ77yR8MP9N6vlYw/j4med+e5du2rzf2M3yQ5PpcwfBlWZj5D4Yvl3+zVDD8/6Bf/IPpo2bgPQYm9oNLVBlY/rYI9DAxMfx7a87A8CV6McMPxu9PV/guZ/gg5jXxByMOXwAAiO1RnSBZKPcAAAAASUVORK5CYII=", "https://mini-games-jhpr.onrender.com/assets/arcade-covers/pacman.webp"], ["Floppy Bird", "https://floppy-bird-ud7z.onrender.com/", "ゲーム", "🐦", "iVBORw0KGgoAAAANSUhEUgAAACUAAAAlAQAAAADt5R2uAAAA0UlEQVR4nGP8z8DA8JOJgYGBgQGZZPmoW7jJgvH7sw9CMxm/ZLxnU2di+G/YwMDEwOjOwMDCXM7/l4Hxg6rDawuG/38v1/9g/Db30a6TjD8d9qXIMvw8+evDD4YPqmF7fjB8c3vEVcHwbVXZ/x8Mf299/1HB8FNZougH0+9Vv3gYGH9sPSbxluXfyxO/nZg4ZN8vYGD46nad9Qfj/y/7DrMwfJCSDPvB+P3+xZMcDF8iLrNVsDD8bN9lwfglU+wfO8P3WwVqP5h+WlnLMDDi8AUAo7tXJnSDAhcAAAAASUVORK5CYII=", "https://mini-games-jhpr.onrender.com/assets/arcade-covers/floppy-bird.webp"], ["スイカゲーム", "https://suika-fc7a.onrender.com/", "ゲーム", "🍉", "iVBORw0KGgoAAAANSUhEUgAAACUAAAAlAQAAAADt5R2uAAAA0ElEQVR4nGP8z8DA8JOJgYGBgQGZZPmocPH+Dib2w6LzGRi/JAtkLWdiYOZhYGBi+BPIwMDC3Mz3g4Hxg6rDawuG/7+X/v/B8l3AlP8Iw5/HJk9+MP6exyVlzfjD/ePtXCa2iO8sDEzfT77byMDE9EdRlYHx82eO9bcZ/vjey/7B8lXd5BEDC9OrqPtLGT6pHHH8wfDh/ASGHyz8Sp+KGVg+KpryMjB+v8c8n5Hpb/2+bgYmBob+tQxMDOxLvjIwfn/28fd6hg+C951/MOLwBQBJPEvxFstrLAAAAABJRU5ErkJggg==", "https://mini-games-jhpr.onrender.com/assets/arcade-covers/suika.webp"], ["2048", "https://two048-bfnd.onrender.com/", "ゲーム", "🔢", "iVBORw0KGgoAAAANSUhEUgAAACUAAAAlAQAAAADt5R2uAAAA0UlEQVR4nGP8z8DA8JOJgYGBgQGZZPmoGHrLgoV9//8JDEx/uw98YmBi+Pq4gYGJgd+DgYHx+6NmZkmmnzY/HzIw/P8q8f8H45dZzJ7zGD9wPy1XZPjBf1bnB+Pf5PUBkgy/J/1a+YPht9YungqmH6sW3WBg+FS/Ve8HE2/0DhMGpv8yu9gYWL5dPvCMgeGPZcHeHww/pygy/mD8/0MhkoPhg6hZ0A/G73elm9kYvsTdZPnB+CXxU85RJoa/m6wYGL7fqTX6wfLT9PVdBkYcvgAAZdhSxpmIrMwAAAAASUVORK5CYII=", "https://mini-games-jhpr.onrender.com/assets/arcade-covers/2048.webp"], ["ChatGPT（チャッピー）", "https://chatgpt.com/", "管理者", "💬", null, "https://chatgpt.com/favicon.ico"], ["Google Apps Script（GAS）", "https://script.google.com/home", "管理者", "🧩", null, "https://www.gstatic.com/images/branding/product/2x/apps_script_64dp.png"], ["Manus（マナス）", "https://manus.im/", "管理者", "✋", null, "https://manus.im/favicon.ico"], ["Claude（クロード）", "https://claude.ai/", "管理者", "✴️", null, "https://claude.ai/favicon.ico"], ["GitHub", "https://github.com/", "管理者", "🐙", null, "https://github.githubassets.com/favicons/favicon.svg"], ["Render（レンダー）", "https://dashboard.render.com/", "管理者", "☁️", null, "https://render.com/favicon.ico"], ["Gmail", "https://mail.google.com/", "管理者", "📧", null, "https://ssl.gstatic.com/ui/v1/icons/mail/rfr/gmail.ico"]];}

function siteDirectory_(){
 const values=P_.getProperties(),byUrl=new Map(defaultSites_().map(row=>[row[1],row]));
 for(const key of Object.keys(values)){
  if(!key.startsWith('directory.v1.'))continue;
  const row=JSON.parse(values[key]);
  if(row[0]===null)byUrl.delete(row[1]);else byUrl.set(row[1],row);
 }
 return Array.from(byUrl.values());
}
function adminSites(t){admin_(t);return siteDirectory_()}
function adminChangeSite(t,action,url,name,group,image){
 admin_(t);
 if(typeof url!=='string'||url.length>1024||!/^https?:\/\/[a-z0-9.-]+(?::[0-9]{1,5})?\/[!-~]*$/i.test(url)||url.includes('\\'))throw Error('公開サイトのURLを確認してください。');
 return lock_(()=>{
  const key='directory.v1.'+hash_(url),exists=siteDirectory_().some(row=>row[1]===url);
  if(action==='add'||action==='edit'){
   name=str_(name,50,true);
   if(!['メイン','ゲーム','学習・ツール','管理者'].includes(group))throw Error('分類を選択してください。');
   if(action==='add'&&exists)throw Error('このURLは登録済みです。');
   if(action==='edit'&&!exists)throw Error('このサイトは削除されています。');
   image=str_(image||'',1024,false);
   if(image&&!/^https:\/\/[a-z0-9.-]+\/[!-~]*$/i.test(image))throw Error('画像はHTTPSのURLを指定してください。');
   const old=action==='edit'?siteDirectory_().find(row=>row[1]===url):null;
   P_.setProperty(key,JSON.stringify([name,url,group,old?old[3]:"🌐",null,image]));
  }else if(action==='remove'){
   if(defaultSites_().some(row=>row[1]===url))P_.setProperty(key,JSON.stringify([null,url]));
   else P_.deleteProperty(key);
  }else throw Error('操作が無効です。');
  return siteDirectory_();
 });
}

// Restore the original announcement store and public feed.
const NOTICE_SHEET_ = 'SiteAnnouncements_v1';
const NOTICE_HEADER_ = 'LINK BASE announcement records v1';
const NOTICE_SITES_ = ['mini', 'workshop', 'unity', 'library'];
const NOTICE_ID_ = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function noticeSheet_(create) {
  need_();
  const book = SpreadsheetApp.openById(P_.getProperty('DB'));
  let sheet = book.getSheetByName(NOTICE_SHEET_);
  if (!sheet && create) sheet = book.insertSheet(NOTICE_SHEET_);
  if (!sheet) return null;
  // A write that created the sheet can be retried if writing its header failed.
  if (create && sheet.getLastRow() === 0) sheet.getRange(1, 1).setValue(NOTICE_HEADER_);
  if (sheet.getLastRow() && sheet.getRange(1, 1).getValue() !== NOTICE_HEADER_) {
    throw Error('お知らせの保存形式が違います。');
  }
  return sheet;
}

function noticeRows_(sheet) {
  const count = sheet ? sheet.getLastRow() - 1 : 0;
  if (count <= 0) return [];
  return sheet.getRange(2, 1, count, 1).getValues().flatMap(([value], offset) =>
    value ? [{ row: offset + 2, item: JSON.parse(value) }] : []);
}

function sortedNotices_(rows) {
  return rows.slice().reverse().map(entry => entry.item)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

function announcementList(token) {
  admin_(token);
  return { items: sortedNotices_(noticeRows_(noticeSheet_(false))) };
}

function announcementChange(token, input) {
  admin_(token);
  if (!input || typeof input.id !== 'string' || !NOTICE_ID_.test(input.id) ||
      typeof input.requestId !== 'string' || !NOTICE_ID_.test(input.requestId) ||
      !['publish', 'edit', 'withdraw'].includes(input.action)) throw Error('操作を確認してください。');
  const { action, id, requestId, revision } = input;
  let fields;
  if (action !== 'withdraw') {
    const { title = '', body, targets } = input;
    if (typeof title !== 'string' || title.length > 100 ||
        typeof body !== 'string' || !body.trim() || body.length > 3000 ||
        !Array.isArray(targets) || !targets.length || targets.length > NOTICE_SITES_.length ||
        targets.some(site => !NOTICE_SITES_.includes(site)) || new Set(targets).size !== targets.length) {
      throw Error('本文と配信先を確認してください。');
    }
    fields = { title: title.trim(), body: body.trim(), targets };
  }
  return lock_(() => {
    admin_(token);
    let sheet = noticeSheet_(false);
    const entry = noticeRows_(sheet).find(entry => entry.item.id === id);
    const current = entry && entry.item;
    if (current && (current.requestId === requestId || action === 'publish')) return { item: current };
    const now = new Date().toISOString();
    let item;
    if (action === 'publish') {
      item = { id, requestId, ...fields, status: 'published', publishedAt: now, revision: 1 };
    } else {
      if (!current || current.status !== 'published' || current.revision !== revision) {
        throw Error('別の操作で変更されています。履歴を更新して確認してください。');
      }
      item = {
        ...current, ...fields, requestId, revision: revision + 1,
        ...(action === 'withdraw' ? { status: 'withdrawn', withdrawnAt: now } : { updatedAt: now }),
      };
    }
    if (!sheet || sheet.getLastRow() === 0) sheet = noticeSheet_(true);
    const encoded = JSON.stringify(item);
    // The JSON object begins with "{", so spreadsheet formulas remain plain data.
    if (entry) sheet.getRange(entry.row, 1).setValue(encoded);
    else sheet.appendRow([encoded]);
    SpreadsheetApp.flush();
    return { item };
  });
}

function announcementFeed_(site) {
  if (!NOTICE_SITES_.includes(site)) return { ok: false };
  const items = sortedNotices_(noticeRows_(noticeSheet_(false)))
    .filter(item => item.status === 'published' && item.targets.includes(site))
    .map(({ id, title, body, publishedAt }) => ({ id, title, body, publishedAt }));
  return { ok: true, site, items };
}

// Grants stay in the Apps Script cache and do not contain the administrator password.
function issueAnnouncementGrant(token) {
  admin_(token);
  const grant = random_();
  CacheService.getScriptCache().put('ann:' + hash_(grant), hash_(token), 60);
  return grant;
}

function doPost(e) {
  let request;
  try {
    const body = e && e.postData && e.postData.contents;
    if (typeof body === 'string' && body.length <= 512) request = JSON.parse(body);
  } catch (_) {}
  if (request && request.action === 'public-site-control') {
    try { return ContentService.createTextOutput(JSON.stringify({ok:true,...siteControlState_(request.site)})).setMimeType(ContentService.MimeType.JSON); }
    catch (_) { return ContentService.createTextOutput(JSON.stringify({ok:false})).setMimeType(ContentService.MimeType.JSON); }
  }
  if (request && request.action === 'public-announcements') {
    return ContentService.createTextOutput(JSON.stringify(announcementFeed_(request.site)))
      .setMimeType(ContentService.MimeType.JSON);
  }
  let ok = false;
  if (request && request.action === 'redeem-announcement-grant' &&
      typeof request.grant === 'string' && /^[a-f0-9]{64}$/.test(request.grant)) {
    try {
      ok = lock_(() => {
        const cache = CacheService.getScriptCache();
        const key = 'ann:' + hash_(request.grant);
        const owner = cache.get(key);
        if (!owner) return false;
        cache.remove(key);
        const epoch = P_.getProperty('ADMIN_EPOCH');
        return Boolean(epoch && P_.getProperty('ADMIN_PASSWORD') === null &&
          secureEq_(cache.get('a:' + owner), epoch));
      });
    } catch (_) {}
  }
  return ContentService.createTextOutput(JSON.stringify({ ok }))
    .setMimeType(ContentService.MimeType.JSON);
}

// Site status is independent from messages, directory and announcements.
const CONTROL_SITES_ = {mini:['ミニゲーム集',true],workshop:['工場ゲーム集',false],unity:['ゲームハブ',false],library:['エロハブ',false]};
function siteControlState_(site){
 if(!Object.prototype.hasOwnProperty.call(CONTROL_SITES_,site))throw Error('対象サイトを確認してください。');
 const raw=P_.getProperty('siteControl.v1.'+site);
 return raw?JSON.parse(raw):{site,paused:false,onlinePaused:false,message:'',revision:0};
}
function siteControlList(t){
 admin_(t);return Object.keys(CONTROL_SITES_).map(site=>({...siteControlState_(site),name:CONTROL_SITES_[site][0],onlineSupported:CONTROL_SITES_[site][1]}));
}
function siteControlChange(t,site,revision,action,message){
 admin_(t);
 return lock_(()=>{
  admin_(t);const s=siteControlState_(site);
  if(s.revision!==revision)throw Error('別の操作で更新されました。再読み込みしてください。');
  if(typeof message!=='string'||message.length>1000)throw Error('表示文は1000文字以内にしてください。');
  if(action==='pause'){s.paused=true;s.message=message.trim();}
  else if(action==='resume'){s.paused=false;}
  else if(action==='online-stop'&&CONTROL_SITES_[site][1])s.onlinePaused=true;
  else if(action==='online-resume'&&CONTROL_SITES_[site][1])s.onlinePaused=false;
  else throw Error('操作を確認してください。');
  s.revision++;P_.setProperty('siteControl.v1.'+site,JSON.stringify(s));return {...s,name:CONTROL_SITES_[site][0],onlineSupported:CONTROL_SITES_[site][1]};
 });
}
