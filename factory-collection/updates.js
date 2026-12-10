(() => {
  'use strict';
  const dialog = document.getElementById('updates-dialog');
  const button = document.getElementById('updates-open');
  const list = dialog.querySelector('ol');
  const status = dialog.querySelector('[role=status]');
  const close = dialog.querySelector('.updates-close');
  const site = dialog.dataset.site;
  let loading = false;
  let lastGood = 0;
  const jst = new Intl.DateTimeFormat('ja-JP',{
    timeZone: 'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'
  });
  const repo = 'https://github.com/Hibiki2026/Mini-games/commit/';
  async function load(url) {
    const ctrl = new AbortController();
    const timeout = setTimeout(()=>ctrl.abort(),5000);
    try {
      const result = await fetch(url,{cache:'no-cache',signal:ctrl.signal});
      if (!result.ok) throw Error('HTTP '+result.status);
      const data = await result.json();
      if (data.site !== site || !Array.isArray(data.history)) throw Error('Invalid history');
      const rows = data.history.filter(row => row && /^[0-9a-f]{40}$/.test(row.sha) &&
        typeof row.detail === 'string' && row.detail.trim() && typeof row.date === 'string' && Number.isFinite(Date.parse(row.date))).slice(0,40);
      if (!rows.length) throw Error('Empty history');
      return rows;
    } finally { clearTimeout(timeout); }
  }
  function renderMeta(row) {
    const meta = document.createElement('div');
    meta.className = 'updates-meta';
    const link = document.createElement('a');
    link.href = repo + row.sha;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'Ver. ' + row.sha.slice(0,7);
    const time = document.createElement('time');
    time.dateTime = row.date;
    time.textContent = jst.format(new Date(row.date));
    meta.append(link,time);
    return meta;
  }
  function render(rows) {
    const frag = document.createDocumentFragment();
    for (let start = 0; start < rows.length;) {
      const first = rows[start];
      const headline = first.detail.trim().slice(0,380);
      let end = start + 1;
      while (end < rows.length && rows[end].detail.trim().slice(0,380) === headline) end++;
      const li = document.createElement('li');
      const detail = document.createElement('p');
      detail.textContent = headline;
      li.append(renderMeta(first),detail);
      if (end - start > 1) {
        const group = document.createElement('details');
        group.className = 'updates-group';
        const summary = document.createElement('summary');
        summary.textContent = 'もっと見る（あと' + (end - start - 1) + '件）';
        const earlier = document.createElement('ul');
        for (let i = start + 1; i < end; i++) {
          const item = document.createElement('li');
          item.append(renderMeta(rows[i]));
          earlier.append(item);
        }
        group.append(summary,earlier);
        li.append(group);
      }
      frag.append(li);
      start = end;
    }
    list.replaceChildren(frag);
  }
  async function refresh() {
    if (loading || Date.now() - lastGood < 60_000) return;
    loading = true;
    if (!list.children.length) status.textContent = '履歴を読み込み中…';
    const isMainRender = site === 'mini' && location.hostname === 'mini-games-jhpr.onrender.com';
    const live = isMainRender ? 'https://hibiki2026.github.io/Mini-games/update-history.json' : './update-history.json';
    try {
      render(await load(live));
      status.textContent = '';
      lastGood = Date.now();
    } catch {
      try {
        render(await load('./update-history-backup.json'));
        status.textContent = '最新の履歴を読み込めなかったため、保存済みの履歴を表示中。';
      } catch {
        status.textContent = list.children.length ? '最新の履歴を読み込めなかったよ。' : '履歴を読み込めなかったよ。閉じてからもう一度開いてみて。';
      }
    } finally { loading = false; }
  }
  button.addEventListener('click', () => {
    if (dialog.open) return;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else { dialog.setAttribute('open',''); close.focus(); }
    refresh();
  });
  close.addEventListener('click', () => {
    if (typeof dialog.close === 'function') dialog.close();
    else { dialog.removeAttribute('open'); button.focus(); }
  });
  dialog.addEventListener('close', () => button.focus());
  dialog.addEventListener('click',event => {
    if (event.target !== dialog || typeof dialog.close !== 'function') return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  });
})();
