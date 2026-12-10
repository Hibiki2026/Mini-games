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
    const timeout = setTimeout(()=>ctrl.abort(),12000);
    try {
      const result = await fetch(url,{cache:'no-cache',signal:ctrl.signal});
      if (!result.ok) throw Error('HTTP '+result.status);
      const data = await result.json();
      if (data.site !== site || (site === 'mini' && (data.language !== 'ja' || data.format !== 2)) || !Array.isArray(data.history)) throw Error('Invalid history');
      const rows = data.history.filter(row => row && /^[0-9a-f]{40}$/.test(row.sha) &&
        typeof row.detail === 'string' && row.detail.trim() && typeof row.date === 'string' && Number.isFinite(Date.parse(row.date))).slice(0,40);
      if (!rows.length) throw Error('Empty history');
      return rows;
    } finally { clearTimeout(timeout); }
  }
  const displayDetail = row => row.detail.trim().slice(0,380);
  function updateEntry(row) {
    const li = document.createElement('li');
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
    const detail = document.createElement('p');
    detail.textContent = displayDetail(row);
    meta.append(link,time);
    li.append(meta,detail);
    return li;
  }
  function render(rows) {
    const frag = document.createDocumentFragment();
    for (let i = 0; i < rows.length;) {
      const row = rows[i++];
      const item = updateEntry(row);
      const start = i;
      while (i < rows.length && displayDetail(rows[i]) === displayDetail(row)) i++;
      if (i > start) {
        const group = document.createElement('details');
        group.className = 'updates-group';
        const toggle = document.createElement('summary');
        const more = document.createElement('span');
        more.className = 'updates-more';
        more.textContent = 'もっと見る（ほか' + (i - start) + '件）';
        const less = document.createElement('span');
        less.className = 'updates-less';
        less.textContent = '閉じる';
        toggle.append(more,less);
        const rest = document.createElement('ol');
        rest.setAttribute('aria-label','同じ内容の更新');
        for (let j = start; j < i; j++) rest.append(updateEntry(rows[j]));
        group.append(toggle,rest);
        item.append(group);
      }
      frag.append(item);
    }
    list.replaceChildren(frag);
  }
  async function refresh() {
    if (loading || Date.now() - lastGood < 60_000) return;
    loading = true;
    if (!list.children.length) status.textContent = '履歴を読み込み中…';
    const live = site === 'mini' ? 'https://raw.githubusercontent.com/Hibiki2026/Mini-games/update-history-public/update-history.json' : './update-history.json';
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
