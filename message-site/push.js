// Service worker runs at the Render origin, not inside the Apps Script iframe.
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const button=$('pushSettings'),dialog=$('pushDialog'),description=$('pushDescription'),status=$('pushStatus'),enable=$('pushEnable'),foreground=$('pushForeground'),disable=$('pushDisable'),close=$('pushClose');
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const supported='serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window&&(!ios||standalone);
let key='',owner='',reg=null,sub=null,enabled=false,busy=false,epoch=0,wantOffer=false,initError='',checking=false,postedPending=false;
const waiters=new Map(),storeKey='lb-push-registration-v1';
function record(){try{return JSON.parse(localStorage.getItem(storeKey)||'null')}catch{return null}}
function setRecord(v){try{if(v)localStorage.setItem(storeKey,JSON.stringify(v));else localStorage.removeItem(storeKey)}catch{}}
function setStatus(v){status.textContent=v;}
function rpc(type,fields){
 return new Promise((resolve,reject)=>{
  const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
  const timer=setTimeout(()=>{waiters.delete(id);reject(Error('通信がタイムアウトしました。再試行してください。'))},30000);
  waiters.set(id,{resolve,reject,timer});
  if(!window.LBBridge?.send(type,{...fields,id})){clearTimeout(timer);waiters.delete(id);reject(Error('接続を確認してください。'))}
 });
}
function render(){
 button.hidden=!key;button.textContent=enabled?'返信通知：ON':'返信通知';
 const denied=supported&&Notification.permission==='denied';
 description.textContent=ios&&!standalone?'Safariでこのページを開いている間は画面内に返信通知が表示されます。画面内通知には端末の許可は不要です。端末通知はこのメッセージサイト自体をホーム画面に追加した場合のみ利用できます（別サイトのLink Baseから開いている場合は画面内通知になります）。':!supported?'このブラウザでは端末通知を利用できませんが、ページを表示中は画面内通知を受け取れます。':denied?'端末通知は利用できない状態です。画面内通知は許可なしで使えます。':enabled?'この端末に返信のお知らせが届きます。通知に返信本文は表示されません。':'管理者が返信したとき、サイトを閉じていてもお知らせします。通知はいつでも停止できます。';
 enable.hidden=!supported||denied||enabled;enable.disabled=busy||checking||!reg||!owner||!key;
 foreground.hidden=enabled;foreground.disabled=busy;
 disable.hidden=!supported||(!enabled&&!sub);disable.disabled=busy||checking;
 close.textContent=enabled?'閉じる':'あとで';
 if(initError&&!busy)setStatus(initError);
}
function open(){render();if(!dialog.open)dialog.showModal();}
async function confirmSent(){
 if(!postedPending||!enabled||!reg)return;postedPending=false;
 try{await reg.showNotification('メッセージを送信しました',{body:'管理者の返信をお待ちください。',icon:'./icon-192.png',badge:'./icon-192.png',data:{url:'./?history=1'}});}
 catch{setStatus('投稿と通知登録は完了しました。送信確認の端末通知だけ表示できませんでした。');}
}
function offer(){if(!wantOffer||!key||checking||busy)return;wantOffer=false;if(enabled)confirmSent();else if(!dialog.open)open();}
async function sync(){
 if(!reg||!owner||!key||busy||checking){render();return}
 checking=true;const v=epoch;render();
 try{
  sub=await reg.pushManager.getSubscription();if(v!==epoch)return;
  const saved=record();
  // Never reuse another account's subscription after recovery-code changes.
  if(sub&&(!saved||saved.owner!==owner||saved.key!==key)){await sub.unsubscribe();sub=null;setRecord(null);}
  enabled=!!sub&&!!saved&&saved.endpoint===sub.endpoint&&saved.owner===owner&&Notification.permission==='granted';
  if(!enabled)setRecord(null);
 }catch(e){setStatus('通知設定を確認できませんでした。');enabled=false;}
 finally{checking=false;render();if(v!==epoch)queueMicrotask(sync);else offer();}
}
window.LBPush={
 owner(v){if(owner!==v){owner=v;epoch++;enabled=false;postedPending=false;sync();}else render();},
 message(d){
  if(d.type==='push-ready'||d.type==='push-offer'){
   if(typeof d.key!=='string'||!/^B[A-Za-z0-9_-]{86}$/.test(d.key))return;
   if(key!==d.key){key=d.key;epoch++;enabled=false;}
   if(d.type==='push-offer'){wantOffer=true;postedPending=true;}
   sync();offer();
  }else if(d.type==='push-result'&&waiters.has(d.id)){
   const p=waiters.get(d.id);waiters.delete(d.id);clearTimeout(p.timer);d.ok?p.resolve():p.reject(Error(d.error||'利用者コードが変更されました。'));
  }
 }
};
try{owner=localStorage.getItem('lb-message-token-v1')||'';}catch{}
button.onclick=open;
foreground.onclick=()=>{const posted=postedPending;postedPending=false;window.LBBridge?.send('history');setStatus(posted?'メッセージを送信しました。ページを表示中は返信通知が画面に表示されます。':'ページを表示中は返信通知が画面に表示されます。');close.textContent='閉じる';};
close.onclick=()=>{postedPending=false;dialog.close();};
dialog.addEventListener('cancel',()=>{postedPending=false;});
enable.onclick=async()=>{
 if(busy||checking||!reg||!owner||!key)return;
 busy=true;const v=epoch,who=owner;setStatus('通知を設定しています…');render();
 try{
  const bytes=Uint8Array.from(atob(key.replace(/-/g,'+').replace(/_/g,'/')+'='),c=>c.charCodeAt(0));
  // Called directly inside the tap handler, so iPadOS can display its native permission dialog.
  sub=sub||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes});
  if(v!==epoch)throw Error('利用者コードが変わりました。再設定してください。');
  await rpc('push-register',{endpoint:sub.endpoint});
  if(v!==epoch)throw Error('利用者コードが変わりました。再設定してください。');
  setRecord({owner:who,key,endpoint:sub.endpoint});enabled=true;setStatus('通知を有効にしました。');await confirmSent();
 }catch(e){
  if(sub){try{await sub.unsubscribe()}catch{}sub=null;}
  setRecord(null);enabled=false;if(Notification.permission==='denied')postedPending=false;setStatus(Notification.permission==='denied'?'通知は許可されませんでした。投稿は保存済みです。':(e.message||'通知設定に失敗しました。')+' 投稿は保存済みです。');
 }finally{busy=false;render();if(v!==epoch)sync();}
};
disable.onclick=async()=>{
 if(busy||checking)return;
 busy=true;render();
 try{if(sub){const endpoint=sub.endpoint;await sub.unsubscribe();sub=null;enabled=false;setRecord(null);try{await rpc('push-remove',{endpoint})}catch{}}setStatus('この端末の通知を停止しました。');}
 catch(e){setStatus('通知を停止できませんでした。端末の通知設定から停止してください。');}
 finally{busy=false;render();sync();}
};
if(supported){
 navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(r=>{reg=r;sync();render();}).catch(()=>{initError='通知の準備に失敗しました。ページを再読み込みしてください。';render();});
 navigator.serviceWorker.addEventListener('message',e=>{if(e.data?.type==='open-replies'){if(!window.LBBridge?.send('history'))location.href='./?history=1';}});
}
render();
})();
