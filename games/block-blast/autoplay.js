"use strict";

const blastAuto = (() => {
 const storageKey = "blockBlastAutoRun.v1";
 const speeds = {turbo:{width:24, delay:5}, strong:{width:48, delay:220}, normal:{width:20, delay:80}, fast:{width:10, delay:20}};
 const history = [];
 let running = false, worker = null, timer = null, watchdog = null;
 let authRevision = 0, turns = 0, rewinds = 0;
 let localSearch = false;

 const status = text => $("autoStatus").textContent = text;
 const speed = () => speeds[$("autoSpeed").value] || speeds.strong;

 function snapshot() {
  return {
   board:state.board.map(row => row.slice()), gems:state.gems.map(row => row.slice()),
   hand:state.hand.slice(), holds:state.holds.slice(), score:state.score,
   mode:currentMode, stage, collectedGems, gemGoal
  };
 }

 function restore(saved) {
  currentMode = saved.mode;
  stage = saved.stage;
  collectedGems = saved.collectedGems;
  gemGoal = saved.gemGoal;
  state = {board:saved.board, gems:saved.gems, hand:saved.hand, holds:saved.holds,
   score:saved.score, busy:false, over:false};
  selected = null;
  render();
 }

 function saveTab() {
  if (!running || state.busy || state.over) return;
  try {
   sessionStorage.setItem(storageKey, JSON.stringify({position:snapshot(), speed:$("autoSpeed").value, turns, rewinds}));
  } catch {}
 }

 function cancelAuth() {
  authRevision++;
  $("autoAuthForm").hidden = true;
  $("autoPassword").value = "";
  $("autoSubmit").disabled = false;
  if (!running) status("停止中");
 }

 function controls() {
  $("autoStart").disabled = running;
  $("autoStop").disabled = !running;
  $("restartButton").disabled = running;
  $("menuButton").disabled = running;
  render();
 }

 function schedule() {
  if (!running || state.busy || timer !== null) return;
  timer = setTimeout(() => {
   timer = null;
   think();
  }, speed().delay);
 }

 function afterTurn() {
  if (!running) return;
  saveTab();
  schedule();
 }

 function play(move) {
  if (move.type === "store") {
   const piece = state.hand[move.index];
   if (!piece || move.slot >= maxSlots() || state.holds[move.slot]) return false;
   putInHold(piece, move.slot, {type:"hand", index:move.index});
   // Storing in an empty slot draws a replacement immediately.
   finishTurn();
   return true;
  }
  return place(move.r, move.c, move);
 }

 function recover() {
  while (history.length) {
   const frame = history.pop();
   const alternative = frame.remaining.shift();
   // Restore a fresh copy so trying one alternative cannot modify the next.
   restore(JSON.parse(frame.position));
   if (frame.remaining.length) history.push(frame);
   if (play(alternative)) {
    turns++;
    rewinds++;
    status("別の置き方で再挑戦中（巻き戻し " + rewinds + " 回）");
    return;
   }
  }
  startMode(currentMode);
  status("新しい盤面で自動プレイを継続中");
  afterTurn();
 }

 function apply(result) {
  if (!running) return;
  const [move, ...remaining] = result.moves;
  if (!move) { recover(); return; }
  if (remaining.length) {
   history.push({position:JSON.stringify(snapshot()), remaining});
   if (history.length > 40) history.shift();
  }
  turns++;
  $("autoThinking").textContent = result.depth + "手先まで比較 ／ " + result.nodes.toLocaleString() + " 通りの配置を探索";
  status("自動プレイ中（" + turns.toLocaleString() + " 手）");
  if (!play(move)) recover();
 }

 function stopWorker() {
  if (worker) worker.terminate();
  worker = null;
  clearTimeout(watchdog);
  watchdog = null;
 }

 function think() {
  if (!running || state.busy) return;
  if (state.over) { recover(); return; }
  const position = {board:state.board, gems:currentMode === "gems" ? state.gems : null,
   hand:state.hand, holds:state.holds.slice(0, maxSlots())};
  function fallback() {
   stopWorker();
   localSearch = true;
   if (running) apply(BlockBlastSolver.choose(position, 2));
  }
  if (localSearch) { fallback(); return; }
  try {
   if (!worker) worker = new Worker("solver.js");
   const active = worker;
   active.onmessage = ({data}) => {
    if (worker !== active) return;
    clearTimeout(watchdog);
    watchdog = null;
    apply(data);
   };
   active.onerror = () => { if (worker === active) fallback(); };
   let width = speed().width;
   if ($("autoSpeed").value === "turbo") {
    const filled = state.board.reduce((total, row) => total + row.filter(Boolean).length, 0);
    width = filled >= 32 ? 64 : filled >= 18 ? 32 : 16;
   }
   active.postMessage({position, width});
   watchdog = setTimeout(fallback, 5000);
  } catch { fallback(); }
 }

 function begin() {
  cancelAuth();
  running = true;
  history.length = 0;
  localSearch = false;
  selected = drag = null;
  ghost.hidden = true;
  controls();
  status("自動プレイ中");
  if (state.over) recover();
  else afterTurn();
 }

 function stop() {
  running = false;
  clearTimeout(timer);
  timer = null;
  stopWorker();
  history.length = 0;
  try { sessionStorage.removeItem(storageKey); } catch {}
  controls();
  $("autoThinking").textContent = "";
  status("停止中（" + turns.toLocaleString() + " 手）");
 }

 $("autoStart").addEventListener("click", () => {
  if (!window.crypto?.subtle) {
   status("認証するにはHTTPSでゲームを開いてね。");
   return;
  }
  $("autoAuthForm").hidden = false;
  $("autoPassword").focus();
  status("パスワードを入力してね。");
 });
 $("autoCancel").addEventListener("click", cancelAuth);
 $("autoAuthForm").addEventListener("submit", async event => {
  event.preventDefault();
  if (running || $("autoAuthForm").hidden || $("autoSubmit").disabled) return;
  const attempt = ++authRevision;
  const password = $("autoPassword").value;
  $("autoPassword").value = "";
  $("autoSubmit").disabled = true;
  status("認証中…");
  try {
   const matched = await verifyAutoplayPassword(password);
   if (attempt !== authRevision) return;
   if (matched) {
    turns = rewinds = 0;
    begin();
   } else {
    status("パスワードが違います。");
    $("autoPassword").focus();
   }
  } catch {
   if (attempt === authRevision) status("認証できなかったよ。もう一度試してね。");
  } finally {
   if (attempt === authRevision) $("autoSubmit").disabled = false;
  }
 });
 $("autoStop").addEventListener("click", stop);
 $("autoSpeed").addEventListener("change", () => { if (running) saveTab(); });

 function resume() {
  try {
   const saved = JSON.parse(sessionStorage.getItem(storageKey));
   if (!saved || !["classic", "gems"].includes(saved.position?.mode)) return;
   startMode(saved.position.mode);
   restore(saved.position);
   if (Object.hasOwn(speeds, saved.speed)) $("autoSpeed").value = saved.speed;
   turns = saved.turns;
   rewinds = saved.rewinds;
   begin();
  } catch {
   try { sessionStorage.removeItem(storageKey); } catch {}
   if (state) showModeMenu();
  }
 }

 return {afterTurn, cancelAuth, resume, get running() { return running; },
  get fast() { return running && ["fast", "turbo"].includes($("autoSpeed").value); }};
})();
blastAuto.resume();
