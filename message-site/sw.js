// Retirement of the previous reply-notification worker. No push messages are handled.
'use strict';
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 try{const sub=await self.registration.pushManager.getSubscription();if(sub)await sub.unsubscribe();}catch{}
 await self.registration.unregister();
})()));
