(() => {
  'use strict';
  const dialog = document.getElementById('updates-dialog');
  const button = document.getElementById('updates-open');
  const list = dialog.querySelector('ol');
  const status = dialog.querySelector('[role=status]');
  const close = dialog.querySelector('.updates-close');
  const older = dialog.querySelector('.updates-older');
  const site = dialog.dataset.site;
  let loading = false;
  let lastGood = 0;
  let groups = [], nextGroup = 0;
  let gameNames = Object.create(null);
  const PAGE = 20;
  const jst = new Intl.DateTimeFormat('ja-JP',{
    timeZone: 'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'
  });
  const day = new Intl.DateTimeFormat('ja-JP',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'});
  const clock = new Intl.DateTimeFormat('ja-JP',{timeZone:'Asia/Tokyo',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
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
        typeof row.detail === 'string' && row.detail.trim() && typeof row.date === 'string' && Number.isFinite(Date.parse(row.date)));
      if (!rows.length) throw Error('Empty history');
      return {rows,gameNames:data.gameNames};
    } finally { clearTimeout(timeout); }
  }
  function stamp(row, format) {
    const time = document.createElement('time');
    time.dateTime = row.date;
    time.textContent = format.format(new Date(row.date));
    return time;
  }
  function renderMeta(row, first) {
    const meta = document.createElement('div');
    meta.className = 'updates-meta';
    const link = document.createElement('a');
    link.href = repo + row.sha;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'Ver. ' + row.sha.slice(0,7);
    meta.append(link);
    if (!first) meta.append(stamp(row,jst));
    else {
      const range = document.createElement('span');
      const sameDay = day.format(new Date(first.date)) === day.format(new Date(row.date));
      range.title = jst.format(new Date(first.date))+'〜'+jst.format(new Date(row.date))+'（日本時間）';
      range.append(stamp(first,jst),'〜',stamp(row,sameDay?clock:jst));
      meta.append(range);
    }
    return meta;
  }
  function paragraph(text) {
    const p = document.createElement('p');
    p.textContent = text.trim().slice(0,380);
    return p;
  }
  function addGroup(notes) {
    const li = document.createElement('li');
    const [latest] = notes;
    if (notes.length === 1) {
      li.append(renderMeta(latest), paragraph(latest.detail));
      return li;
    }
    li.append(renderMeta(latest,notes[notes.length-1]));
    const name = gameNames[latest.game];
    const title = document.createElement('strong');
    title.className = 'updates-game';
    title.textContent = name;
    li.append(title);
    const items = [...new Set(notes.map(row=>row.detail.trim().replace(/^[^：:]+[：:]/,part=>part.slice(0,-1).trim()===name?'' : part).trim())
      .filter(text=>text && !/^軽微な修正[。.]?$/.test(text)))];
    const selection = items.length > 3 ? [items[0],items[1],items[items.length-1]] : items;
    if (selection.length) {
      const list = document.createElement('ul');
      list.className = 'updates-summary';
      for (const text of selection) {
        const item = document.createElement('li');
        item.textContent = text;
        list.append(item);
      }
      li.append(list);
    } else li.append(paragraph('軽微な修正'));
    const group = document.createElement('details');
    group.className = 'updates-group';
    const summary = document.createElement('summary');
    summary.textContent = 'もっと見る（全'+notes.length+'件）';
    const earlier = document.createElement('ul');
    for (const row of notes) {
      const item = document.createElement('li');
      item.append(renderMeta(row),paragraph(row.detail));
      earlier.append(item);
    }
    group.append(summary,earlier);
    li.append(group);
    return li;
  }
  function appendPage() {
    const fragment = document.createDocumentFragment();
    const end = Math.min(groups.length,nextGroup+PAGE);
    for (;nextGroup < end;nextGroup++) fragment.append(addGroup(groups[nextGroup]));
    list.append(fragment);
    older.hidden = nextGroup >= groups.length;
  }
  older.addEventListener('click',appendPage);
  function render(data) {
    gameNames = Object.assign(Object.create(null),data.gameNames||{});
    groups = [];
    for (const row of data.rows) {
      const game = typeof row.game==='string' && row.game;
      const current = groups[groups.length-1];
      if (game && typeof gameNames[game]==='string' && game===current?.[0].game) current.push(row);
      else groups.push([row]);
    }
    nextGroup=0;
    list.replaceChildren();
    appendPage();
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
