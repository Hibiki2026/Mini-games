'use strict';
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('push',event=>{
 event.waitUntil(self.registration.showNotification('管理者から返信が届きました',{
  body:'タップして返信を確認できます。',icon:'./icon-192.png',badge:'./icon-192.png',data:{url:'./?history=1'}
 }));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 event.waitUntil((async()=>{
  const url=new URL('./?history=1',self.registration.scope).href;
  const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  for(const client of clients){
   if(new URL(client.url).origin===self.location.origin&&!new URL(client.url).searchParams.has('mode')){
    try{await client.focus();client.postMessage({type:'open-replies'});return;}catch{}
   }
  }
  await self.clients.openWindow(url);
 })());
});
