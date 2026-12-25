(() => {
  "use strict";
  if (window.GameTutorial?.training) return;

  const by = id => document.getElementById(id);
  const prefix = 'suika.rank.pending.';
  const nameKey = 'suika.rank.nickname';
  const pending = new Map();
  const sending = new Set();
  let name = '', playing = false, latest = null;
  let send, refresh;

  function boardMode(board){
    if(typeof board!=='string'||!board.startsWith('suika:'))return null;
    const value=board.slice(6).replace(/:items$/,'');
    return Object.hasOwn(SuikaModes,value)?value:null;
  }
  function boardName(board){
    const mode=boardMode(board);
    return mode?SuikaModes[mode].name+(board.endsWith(':items')?'（アイテムあり）':''):'スイカ';
  }
  function normalize(value) {
    return typeof value === 'string' ? value.normalize('NFC').trim() : '';
  }
  function errorFor(value) {
    if (!value || Array.from(value).length > 24 || /[\p{Cc}\p{Cf}\u2028\u2029]/u.test(value))
      return 'ニックネームは1〜24文字で入力してね。';
    if (value.normalize('NFKC').trim().toLowerCase() === 'bot')
      return '「bot」は自動プレイ専用です。別の名前にしてね。';
    return '';
  }
  function showName() {
    if (playing || by('playerDialog').open) return;
    let saved = '';
    try { saved = normalize(localStorage.getItem(nameKey)); } catch {}
    by('playerName').value = name || (errorFor(saved) ? '' : saved);
    by('playerError').textContent = '';
    by('playerTitle').textContent = name ? 'ニックネームを変更' : 'ニックネームを決めよう';
    by('confirmName').textContent = name ? '変更する' : 'この名前で遊ぶ';
    by('cancelName').hidden = !name;
    by('playerDialog').showModal();
  }
  function setPlaying(value) {
    playing = value;
    const edit = by('editPlayer'), player = by('rankPlayer');
    if (edit) {
      edit.hidden = !name || playing;
      edit.textContent = name + '　名前を変更';
    }
    if (player) {
      player.disabled = playing;
      player.textContent = name ? name + (playing ? '　プレイ中' : '　名前を変更') : 'ニックネーム設定';
    }
  }
  function begin() {
    const dialog = by('playerDialog');
    by('playerForm').addEventListener('submit', event => {
      event.preventDefault();
      const value = normalize(by('playerName').value);
      const error = errorFor(value);
      by('playerError').textContent = error;
      if (error) { by('playerName').focus(); return; }
      name = value;
      try { localStorage.setItem(nameKey, name); } catch {}
      setPlaying(false);
      dialog.close();
    });
    dialog.addEventListener('cancel', event => { if (!name) event.preventDefault(); });
    by('cancelName').onclick = () => { if (name) dialog.close(); };
    by('editPlayer').onclick = showName;
    by('retryResult').onclick = () => { if (latest) retry(latest.board); };
    showName();
  }

  // Only snapshots from completed, eligible rounds enter this queue.
  // Never infer a submission from a personal best or an imported save.
  function restore() {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key?.startsWith(prefix)) continue;
        try {
          const p = JSON.parse(localStorage.getItem(key));
          if (p?.action !== 'submit' || !/^[a-f0-9]{32}$/.test(p.id) || key !== prefix + p.id ||
              typeof p.board !== 'string' || !p.board.startsWith('suika:') ||
              !boardMode(p.board) ||
              !Number.isSafeInteger(p.score) || p.score < 0 ||
              normalize(p.name) !== p.name || errorFor(p.name)) continue;
          pending.set(p.id, {action:'submit',id:p.id,board:p.board,name:p.name,score:p.score});
        } catch {}
      }
    } catch {}
  }
  function status() {
    const result = by('rankResult');
    by('retryResult').hidden = true;
    if (latest) {
      const {id, name, board} = latest;
      const waiting = pending.has(id), busy = sending.has(board);
      const title = name + '　・　' + boardName(board);
      result.dataset.state = !waiting ? 'done' : busy ? 'sending' : 'pending';
      result.textContent = title + '\n' + (!waiting ? 'ランキングに登録しました！' :
        busy ? 'ランキングに登録中…' : '送信待ちです。接続後に再送できます。');
      by('retryResult').hidden = !waiting || busy;
    }
    if (by('rankPending')) {
      const count = pending.size;
      by('rankPending').textContent = count ? (sending.size ? 'ランキングに送信中' : '未送信の記録') + '　' + count + '件' : '';
      by('rankRetry').hidden = !count || !!sending.size;
    }
  }
  async function retry(board) {
    if (!send || sending.has(board) || navigator.onLine === false) { status(); return; }
    sending.add(board);
    status();
    let changed = false;
    try {
      for (const [id, payload] of pending) {
        if (payload.board !== board) continue;
        if (!await send(payload)) break;
        pending.delete(id);
        try { localStorage.removeItem(prefix + id); } catch {}
        changed = true;
      }
    } catch {
      // Keep the original receipt ID, including when only the confirmation was lost.
    } finally {
      sending.delete(board);
      status();
      if (changed) refresh(board);
    }
  }
  function retryAll() {
    for (const board of new Set([...pending.values()].map(p => p.board))) retry(board);
    status();
  }
  function attach(options) {
    send = options.send;
    refresh = options.refresh;
    by('rankPlayer').onclick = showName;
    by('rankRetry').onclick = retryAll;
    setPlaying(playing);
    restore();
    window.addEventListener('online', retryAll);
    retryAll();
  }
  function finish(round, score, randomId) {
    const result = by('rankResult');
    result.hidden = false;
    latest = null;
    if (!round.eligible || !name || !Number.isSafeInteger(score) || score < 0) {
      result.dataset.state = 'excluded';
      result.textContent = round.blocked ? '引き継ぎプレイはランキング対象外です。' :
        round.automated ? 'AIを使用した回はランキング対象外です。' : 'この回はランキング対象外です。';
      status();
      return;
    }
    latest = {action:'submit', board:round.board, name, score, id:randomId()};
    pending.set(latest.id, latest);
    try { localStorage.setItem(prefix + latest.id, JSON.stringify(latest)); } catch {}
    if(latest.board.endsWith(':items'))refresh?.(latest.board);
    retry(latest.board);
  }

  function localEntries(board){
    if(!boardMode(board)||!board.endsWith(':items'))return [];
    return [...pending.values()].filter(p=>p.board===board).sort((a,b)=>b.score-a.score).slice(0,20).map(({name,score})=>({name,score}));
  }
  window.SuikaRanking = Object.freeze({
    get ready() { return !!name; },
    get nickname() { return name; },
    begin, attach, finish, setPlaying, retryAll, localEntries
  });
})();
