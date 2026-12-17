// Refresh the collection itself without clearing progress, rankings or saves.
(() => {
  'use strict';
  const button = document.getElementById('site-refresh');
  const label = document.getElementById('site-refresh-label');
  if (!button || !label) return;
  const parameter = '_site_refresh';
  let busy = false, labelTimer;
  function reset(){
    clearTimeout(labelTimer);
    busy = false;
    button.disabled = false;
    button.removeAttribute('aria-busy');
    label.textContent = '再読み込み';
  }
  // Remove the one-time cache buster from the address bar; keep the selected folder.
  const initial = new URL(location.href);
  if (initial.searchParams.has(parameter)) {
    initial.searchParams.delete(parameter);
    try { history.replaceState(history.state, '', initial.href); } catch {}
  }
  addEventListener('pageshow', reset);
  function backgroundAutoplay(){
    for (const frame of document.querySelectorAll('#stage iframe[data-game-id="2048"]')) {
      try {
        const check = frame.contentWindow?.is2048AutoRunning;
        if (typeof check === 'function' && check()) return true;
      } catch {}
    }
    try { return sessionStorage.getItem('2048_autoplay_active_v1') === '1'; } catch { return false; }
  }
  async function updateWorker(){
    if (!navigator.serviceWorker) return;
    let timer;
    try {
      const update = navigator.serviceWorker.getRegistration().then(registration => registration?.update());
      await Promise.race([update, new Promise(resolve => { timer = setTimeout(resolve, 1500); })]);
    } catch {} finally { clearTimeout(timer); }
  }
  button.addEventListener('click', async () => {
    if (busy) return;
    if (navigator.onLine === false) {
      label.textContent = 'オフラインです';
      clearTimeout(labelTimer);
      labelTimer = setTimeout(reset, 2200);
      return;
    }
    if (backgroundAutoplay() && !confirm('2048の自動プレイ中です。サイトを再読み込みするとプレイが一時中断されます。再読み込みしますか？')) return;
    busy = true;
    button.disabled = true;
    button.setAttribute('aria-busy','true');
    label.textContent = '読み込み中…';
    await updateWorker();
    // Native reload revalidates page assets. A unique navigation URL also
    // avoids reusing a stale cached HTML response in PWA/home-screen mode.
    try {
      const next = new URL(location.href);
      next.searchParams.set(parameter, String(Date.now()));
      history.replaceState(history.state, '', next.href);
    } catch {}
    location.reload();
  });
})();
