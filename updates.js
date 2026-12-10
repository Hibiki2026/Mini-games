(() => {
  'use strict';
  const dialog = document.getElementById('updates-dialog');
  const button = document.getElementById('updates-open');
  const list = dialog.querySelector('ol');
  const status = dialog.querySelector('[role=status]');
  const close = dialog.querySelector('.updates-close');
  const site = dialog.dataset.site;
  const older = document.createElement('button');
  older.type = 'button';
  older.className = 'updates-older';
  older.textContent = '古い履歴を表示';
  older.hidden = true;
  list.after(older);
  const batchSize = 25;
  let groups = [];
  let nextGroup = 0;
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
      if (data.site !== site || (site === 'mini' && (data.language !== 'ja' || data.format !== 4)) || !Array.isArray(data.history)) throw Error('Invalid history');
      const rows = data.history.filter(row => row && /^[0-9a-f]{40}$/.test(row.sha) &&
        typeof row.detail === 'string' && row.detail.trim() && typeof row.date === 'string' && Number.isFinite(Date.parse(row.date)));
      if (!rows.length) throw Error('Empty history');
      return rows;
    } finally { clearTimeout(timeout); }
  }
  const day = new Intl.DateTimeFormat('ja-JP',{
    timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'
  });
  const clock = new Intl.DateTimeFormat('ja-JP',{
    timeZone:'Asia/Tokyo',hour:'2-digit',minute:'2-digit',hourCycle:'h23'
  });
  const displayDetail = row => row.detail.trim().slice(0,380);
  function versionLink(row) {
    const link = document.createElement('a');
    link.href = repo + row.sha;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'Ver. ' + row.sha.slice(0,7);
    return link;
  }
  function timeNode(row, label) {
    const time = document.createElement('time');
    time.dateTime = row.date;
    time.textContent = label || jst.format(new Date(row.date));
    return time;
  }
  function updateEntry(row, expanded = false) {
    const li = document.createElement('li');
    const meta = document.createElement('div');
    meta.className = 'updates-meta';
    meta.append(versionLink(row),timeNode(row));
    const detail = document.createElement('p');
    detail.textContent = expanded && typeof row.fullDetail === 'string' && row.fullDetail.trim() ? row.fullDetail.trim().slice(0,380) : displayDetail(row);
    li.append(meta,detail);
    return li;
  }
  function summaryFor(rows) {
    const notes = [];
    for (const row of rows) {
      const note = displayDetail(row).replace(/^[^：:]{1,30}[：:]\s*/u,'').trim().replace(/。$/u,'');
      if (note && note !== '軽微な修正' && !notes.includes(note)) notes.push(note);
    }
    if (!notes.length) return '軽微な修正。';
    const selected = notes.length > 3 ? [notes[0], notes[Math.floor(notes.length/2)], notes[notes.length-1]] : notes;
    return selected.map(note=>note.length > 62 ? note.slice(0,61)+'…' : note).join('。')+'。';
  }
  function groupEntry(rows) {
    if (rows.length === 1) return updateEntry(rows[0]);
    const newest = rows[0];
    const oldest = rows[rows.length-1];
    const start = new Date(oldest.date);
    const end = new Date(newest.date);
    const li = document.createElement('li');
    const meta = document.createElement('div');
    meta.className = 'updates-meta';
    const title = document.createElement('strong');
    title.className = 'updates-group-name';
    title.textContent = newest.gameName;
    const range = document.createElement('span');
    range.className = 'updates-range';
    if (oldest.date === newest.date) range.append(timeNode(newest));
    else if (day.format(start) === day.format(end)) {
      range.append(day.format(start)+' ',timeNode(oldest,clock.format(start)), '〜', timeNode(newest,clock.format(end)));
    } else range.append(timeNode(oldest),'〜',timeNode(newest));
    meta.append(title,range,versionLink(newest));
    const detail = document.createElement('p');
    detail.textContent = summaryFor(rows);

    const group = document.createElement('details');
    group.className = 'updates-group';
    const toggle = document.createElement('summary');
    const more = document.createElement('span');
    more.className = 'updates-more';
    more.textContent = 'もっと見る（全' + rows.length + '件）';
    const less = document.createElement('span');
    less.className = 'updates-less';
    less.textContent = '閉じる';
    toggle.append(more,less);
    const rest = document.createElement('ol');
    rest.setAttribute('aria-label',newest.gameName+'の更新');
    group.addEventListener('toggle',()=>{
      if (!group.open || rest.children.length) return;
      const entries = document.createDocumentFragment();
      for (const row of rows) entries.append(updateEntry(row,true));
      rest.append(entries);
    });
    group.append(toggle,rest);
    li.append(meta,detail,group);
    return li;
  }
  function appendOlder(focusNew) {
    const frag = document.createDocumentFragment();
    let first = null;
    const end = Math.min(groups.length,nextGroup+batchSize);
    for (; nextGroup < end; nextGroup++) {
      const item = groupEntry(groups[nextGroup]);
      if (!first) first = item;
      frag.append(item);
    }
    list.append(frag);
    older.hidden = nextGroup === groups.length;
    if (focusNew && first) first.querySelector('a').focus();
  }
  older.addEventListener('click',()=>appendOlder(true));
  function render(rows) {
    groups = [];
    for (const row of rows) {
      const prior = groups[groups.length-1];
      const knownGame = typeof row.game === 'string' && /^[a-z0-9-]+$/.test(row.game) &&
        typeof row.gameName === 'string' && row.gameName.trim();
      if (knownGame && prior && row.game === prior[0].game && row.gameName === prior[0].gameName) prior.push(row);
      else groups.push([row]);
    }
    nextGroup = 0;
    list.replaceChildren();
    appendOlder(false);
  }
  async function refresh() {
    if (loading || Date.now() - lastGood < 60_000) return;
    loading = true;
    if (!list.children.length) status.textContent = '履歴を読み込み中…';
    const live = site === 'mini' ? 'https://raw.githubusercontent.com/Hibiki2026/Mini-games/refs/heads/update-history-public/update-history.json' : './update-history.json';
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
