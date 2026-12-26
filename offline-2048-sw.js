'use strict';
// Cache only public static files. Saved games remain in browser storage.
const ROOT=self.registration.scope;
const PREFIX='mini-games-2048:'+ROOT+':';
const CACHE=PREFIX+'offline-v24-freshIntro2';
const required=['site-gate-v6.js?v=1','games/puzzle-fit.js?v=1','index.html','app.js?v=freshIntro1','fresh-intro.js?v=films26','app.js?v=launch3','app.js?v=volleyCopy1','app.js?v=garden1','app.js?v=hibBrawl1','app.js?v=returnReload1','app.js?v=unifiedCounts1','app.js?v=mahjong1','style.css?v=feedback2','style.css?v=siteRefresh1','site-refresh.js?v=1','game-report.js?v=feedback2','game-report.js?v=lesson2','tutorial-mode.js?v=3','first-play.js?v=3','games/2048/index.html','games/game-sidebar.css?v=2','games/rankings.js?v=lesson2','games/ranking-config.js?v=1','games/ranking-config.js?v=unified1','manifest.webmanifest'];
// Only the ad-free Lite site changes its thumbnail preload policy.
const liteCovers=new URL(ROOT).hostname==='hibiki-mini-games-lite.onrender.com';
// Keep the Lite lobby HTML and its exact versioned app script paired.
const liteRequired=liteCovers?required.filter(path=>!path.startsWith('app.js?v=')):required;
async function lobbyAppPath(response){
  if(!response)return null;
  const html=await response.clone().text();
  const match=html.match(/<script\b[^>]*\bsrc=["'](app\.js\?v=[a-zA-Z0-9_-]+)["']/i);
  return match?match[1]:null;
}
async function ensureLobbyApp(cache,response){
  const path=await lobbyAppPath(response);
  if(!path)throw new Error('Missing versioned lobby script');
  if(!await cache.match(absolute(path))){
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),3500);
    try{
      await cache.add(new Request(absolute(path),{cache:'reload',credentials:'same-origin',signal:controller.signal}));
    }finally{clearTimeout(timer);}
  }
}
const legacyCoverIds=['2048','floppy-bird','pacman','chess','suika','floppy2048','garden-gnome','shogi','block-blast','othello','tetris'];
const coverVersions={'floppy-bird':'?v=pip1',suika:'?v=garden1'};
const coverPairs=legacyCoverIds.map(id=>[
  'assets/arcade-covers/'+id+'.webp'+(coverVersions[id]||''),
  'assets/thumbnails/'+id+'.jpg'
]);
const optional=[
  'games/puzzle-online.css?v=1','games/puzzle-online.js?v=1','games/2048/online.js?v=1',
  ...['badminton','block-blast','rope-rush','chess','2048','smart-ball','pin-bowling'].map(id=>'assets/arcade-covers/'+id+'.webp'),
  'arcade-intro.js?v=launch3','cinematic-intro.js?v=launch3',
  'games/scrap-works/index.html','games/scrap-works/legacy.html','games/scrap-works/world-core.js?v=8','games/scrap-works/world.js?v=8','games/scrap-works/world.css?v=8','games/scrap-works/style.css?v=3','games/scrap-works/game.js?v=8','assets/thumbnails/scrap-works.svg',
  'assets/icons/favicon.svg','assets/icons/icon-32.png','assets/icons/icon-180.png','assets/icons/icon-192.png','assets/icons/icon-512.png',
  ...legacyCoverIds.map(id=>'assets/thumbnails/'+id+'.jpg')
];
const absolute=path=>new URL(path,ROOT).href;
const assets=new Set([...required,...optional,...(liteCovers?coverPairs.map(([primary])=>primary):[])].map(absolute));
function cacheKey(request){
  if(request.method!=='GET'||request.headers.has('Range'))return null;
  const url=new URL(request.url);
  if(url.origin!==new URL(ROOT).origin||!url.href.startsWith(ROOT))return null;
  if(request.mode==='navigate'){
    if(url.pathname===new URL(ROOT).pathname||url.pathname===new URL('index.html',ROOT).pathname)return absolute('index.html');
    if(url.pathname===new URL('games/2048/',ROOT).pathname||url.pathname===new URL('games/2048/index.html',ROOT).pathname)return absolute('games/2048/index.html');
    if(url.pathname===new URL('games/scrap-works/',ROOT).pathname||url.pathname===new URL('games/scrap-works/index.html',ROOT).pathname)return absolute('games/scrap-works/index.html');
    if(url.pathname===new URL('games/scrap-works/legacy.html',ROOT).pathname)return absolute('games/scrap-works/legacy.html');
    return null;
  }
  if(liteCovers&&url.pathname===new URL('app.js',ROOT).pathname&&/^\?v=[a-zA-Z0-9_-]+$/.test(url.search))return url.href;
  return assets.has(url.href)?url.href:null;
}
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    // The cache version is unchanged: previously prepared Lite browsers keep
    // their offline files. Only fill missing entries rather than download them again.
    const needed=liteCovers
      ? (await Promise.all(liteRequired.map(async path=>(await cache.match(absolute(path)))?null:path))).filter(Boolean)
      : required;
    if(needed.length)await cache.addAll(needed.map(path=>new Request(absolute(path),{cache:'reload',credentials:'same-origin'})));
    if(liteCovers)await ensureLobbyApp(cache,await cache.match(absolute('index.html')));
    const controller=new AbortController();
    const deadline=setTimeout(()=>controller.abort(),3000);
    try{
      const add=path=>cache.add(new Request(absolute(path),{
        cache:'reload',credentials:'same-origin',signal:controller.signal
      }));
      if(liteCovers){
        const covers=new Set(coverPairs.flat());
        const ensure=async path=>{
          if(!await cache.match(absolute(path)))await add(path);
        };
        await Promise.allSettled([
          ...optional.filter(path=>!covers.has(path)).map(ensure),
          ...coverPairs.map(async([primary,fallback])=>{
            if(await cache.match(absolute(primary))||await cache.match(absolute(fallback)))return;
            try{await add(primary);}
            catch(error){if(!controller.signal.aborted)await ensure(fallback);}
          })
        ]);
      }else{
        await Promise.allSettled(optional.map(add));
      }
    }finally{clearTimeout(deadline);}
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    await Promise.all((await caches.keys()).filter(key=>key.startsWith(PREFIX)&&key!==CACHE).map(key=>caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('message',event=>{
  if(event.data?.type!=='MINI2048_OFFLINE_CHECK'||!event.ports?.[0])return;
  event.waitUntil((async()=>{
    let ready=false;
    try{
      const cache=await caches.open(CACHE);
      ready=(await Promise.all(liteRequired.map(path=>cache.match(absolute(path))))).every(Boolean);
      if(ready&&liteCovers){
        const appPath=await lobbyAppPath(await cache.match(absolute('index.html')));
        ready=!!appPath&&!!await cache.match(absolute(appPath));
      }
    }catch(error){}
    event.ports[0].postMessage({ready});
  })());
});
async function networkOrCache(request,key){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),3500);
  let response=null;
  try{const refresh=new URL(request.url).searchParams.has('_site_refresh');response=await fetch(request,{signal:controller.signal,...(refresh?{cache:'reload'}:{})});}catch(error){}
  finally{clearTimeout(timer);}
  if(response&&response.ok){
    try{
      const canonical=cacheKey({url:response.url||request.url,method:'GET',mode:request.mode,headers:request.headers});
      if(canonical===key&&response.type!=='opaque'){
        const cache=await caches.open(CACHE);
        // Do not replace a usable offline lobby with HTML whose script is unavailable.
        if(liteCovers&&key===absolute('index.html'))await ensureLobbyApp(cache,response);
        await cache.put(key,response.clone());
      }
    }catch(error){}
    return response;
  }
  try{
    const cache=await caches.open(CACHE);
    const stored=await cache.match(key);
    if(stored)return stored;
  }catch(error){}
  if(response)return response;
  return new Response('Offline: open the game online once to prepare the offline cache.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
}
self.addEventListener('fetch',event=>{
  const key=cacheKey(event.request);
  if(key)event.respondWith(networkOrCache(event.request,key));
});
