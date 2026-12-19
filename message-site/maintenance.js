/* Public, read-only maintenance gate. No administrator credentials are sent. */
(()=>{'use strict';
 const current=document.currentScript,site=current?.dataset.site;if(!site)return;
 if(window.SiteMaintenance)return;
 const API='https://link-library-admin.onrender.com/site-status';
 let state=null,pending=false,timer,dialog=null;
 const selectors='#onlineMatch,#waitingNotices,#netOpen,#openOnline2048,#openOnlineTetris,#modeOnline';
 function apply(next){
  state=next;
  document.documentElement.toggleAttribute('data-online-maintenance',next.onlinePaused||next.paused);
  if(next.paused){
   if(!dialog){
    dialog=document.createElement('dialog');dialog.setAttribute('aria-labelledby','maintenance-heading');
    dialog.style.cssText='position:fixed;inset:0;margin:0;width:100%;max-width:none;height:100%;max-height:none;border:0;padding:24px;background:linear-gradient(145deg,#e9eff9,#f9fafc);color:#192940;font:16px system-ui;box-sizing:border-box;z-index:2147483647;text-align:center';
    const box=document.createElement('div');box.style.cssText='max-width:620px;margin:auto;min-height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px';
    const h=document.createElement('h1');h.id='maintenance-heading';h.textContent='ただいま一時停止中です';h.style.cssText='font-size:clamp(24px,5vw,36px);margin:0';
    const p=document.createElement('p');p.id='maintenance-message';p.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.7;margin:0';
    const b=document.createElement('button');b.type='button';b.textContent='運用状況を確認';b.style.cssText='padding:14px 24px;background:#1b4d86;color:#fff;border:0;border-radius:14px;font:inherit;min-height:44px';b.onclick=refresh;
    box.append(h,p,b);dialog.append(box);dialog.addEventListener('cancel',e=>e.preventDefault());document.body.append(dialog);dialog.showModal();
   }
   dialog.querySelector('#maintenance-message').textContent=next.message||'再開までしばらくお待ちください。';
  }else if(dialog){dialog.close();dialog.remove();dialog=null;}
 }
 const css=document.createElement('style');css.textContent='html[data-online-maintenance] :is('+selectors+'){display:none!important}';document.head.append(css);
 window.SiteMaintenance={get onlinePaused(){return Boolean(state?.onlinePaused||state?.paused)},get paused(){return Boolean(state?.paused)},refresh};
 async function refresh(){
  if(pending)return;pending=true;
  try{const r=await fetch(API+'?site='+encodeURIComponent(site),{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('status');const n=await r.json();if(n.site!==site||typeof n.paused!=='boolean'||typeof n.onlinePaused!=='boolean'||typeof n.message!=='string')throw Error('invalid');apply(n);}
  catch{}finally{pending=false;clearTimeout(timer);timer=setTimeout(refresh,20000)}
 }
 function start(){refresh();document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});window.addEventListener('pageshow',refresh)}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
