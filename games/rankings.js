(() => {
  "use strict";

  if (window.GameTutorial?.training) return;
  const game = document.currentScript?.dataset.game;
  const suika = game === "suika" ? globalThis.SuikaRanking : null;
  // 既存の共有ランキングを終了時の自動登録にそろえる。スイカは専用実装を維持。
  const firstNameAutoGame = ["2048","board-games","garden-gnome","pacman","floppy2048","floppy-bird","tetris"].includes(game);
  const autoGame = firstNameAutoGame || ["sway-fruit","table-tennis","collapse-tower","block-blast"].includes(game);
  const towerModes = [["normal","ノーマル"],["easy","ビギナー"],["hard","エキスパート"],["challenge","30階チャレンジ"]];
  const boardsByGame = {
    "2048": [["2048","2048"]],
    "block-blast": [["block-blast:classic:combo-v2","コンボ・通常"],["block-blast:gems:combo-v2","コンボ・宝石"],["block-blast:classic","旧ルール・通常"],["block-blast:gems","旧ルール・宝石"]],
    "board-games": [["shogi","将棋"],["othello","オセロ"],["chess","チェス"]],
    "suika": [["suika:normal","通常"],["suika:slippery","よく滑る"],
      ...Object.entries(typeof SuikaModes==='undefined'?{}:SuikaModes)
        .filter(([id])=>!['normal','slippery'].includes(id))
        .map(([id,rule])=>['suika:'+id,rule.name+(suika?'':'（端末内）')])],
    "sway-fruit": [["sway-fruit:harbor","穏やかな港"],["sway-fruit:ocean","揺れる外海"],["sway-fruit:storm","荒波の海"],...[ ["barge","大型貨物船"],["skiff","細身の小舟"],["deep","深い船倉"],["hopper","すり鉢の船"],["twin","ふた山の荷台"],["weather","移り変わる海"] ].map(([id,label])=>["sway-fruit:"+id,label])],
    "garden-gnome": [["garden-gnome","Garden Gnome"]],
    "pacman": [["pacman","Pacman"]],
    "floppy2048": [["floppy2048:easy","簡単"],["floppy2048:normal","普通"],["floppy2048:hard","難しい"],["floppy2048:extreme","ゲキムズ"]],
    "floppy-bird": [["floppy-bird","Floppy Bird"]],
    "tetris": [["tetris:normal","通常"],["tetris:sand","砂テトリス"]],
    "collapse-tower": towerModes.flatMap(([id,label])=>[
      ["collapse-tower:"+id+":floor",label+"・最高階数"],
      ["collapse-tower:"+id+":score",label+"・最高スコア"]
    ]),
    "table-tennis": [["table-tennis:smash","スマッシュ速度"],["table-tennis:drive","ドライブ速度"],["table-tennis:spin","最大回転数"],["table-tennis:champion","世界王者・最短到達"],["table-tennis:champion-defense","世界王者・連続防衛"]]
  };
  const boards = boardsByGame[game];
  if (!boards) return;
  const itemBoard=board=>game==='suika'&&typeof board==='string'&&board.endsWith(':items');
  if(suika)boards.push(...boards.map(([id,label])=>[id+':items',label+'（アイテムあり）']));
  const boardSet = new Set(boards.map(([board]) => board));
  const localOnly = board => game==='suika' && !suika && !['suika:normal','suika:slippery'].includes(board);
  const autoBoard = board => autoGame && boardSet.has(board) &&
    (game !== "block-blast" || board.endsWith(":combo-v2"));
  const supportsBot = ["2048","block-blast","suika","garden-gnome","pacman","floppy2048"].includes(game);
  const SCORE_KEY = "mini-games.manual-ranking.v1.";
  const fmt = new Intl.NumberFormat("ja-JP");
  const metric = game === "board-games" ? "倒したCPUのレベル" : game === "garden-gnome" ? "飛距離" : game === "table-tennis" ? "成功した打球の速度・回転数" : "スコア";
  const careerBoard=board=>board==="table-tennis:champion"||board==="table-tennis:champion-defense";
  const formatScore = (score, board) => board==="table-tennis:champion" ? fmt.format(1000000-score)+" 試合" : board==="table-tennis:champion-defense" ? fmt.format(score)+" 連続防衛" : game === "board-games" ? "Lv. " + fmt.format(score) :
    fmt.format(score) + (game === "garden-gnome" ? " m" : game === "table-tennis" ? (board==="table-tennis:spin"?" rpm":" km/h") : board?.endsWith(":floor") ? " 階" : game==="suika" ? " 点" : "");
  let endpoint;
  const configured = globalThis.MINI_GAMES_RANKING_ENDPOINT;
  if (typeof configured === "string" && /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(configured.trim())) endpoint = configured.trim();

  const extraEndpoint = globalThis.MINI_GAMES_TABLE_TENNIS_EXTRA_ENDPOINT;
  const sharedTT = typeof extraEndpoint==="string" && /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(extraEndpoint.trim()) ? extraEndpoint.trim() : undefined;
  const endpointFor = board => game==="table-tennis" && (board==="table-tennis:drive"||board==="table-tennis:spin"||careerBoard(board)) ? sharedTT : endpoint;
  const memory = new Map();
  function read(key) {
    try {
      const value = localStorage.getItem(SCORE_KEY + key);
      return value === null ? memory.get(key) : JSON.parse(value);
    } catch { return memory.get(key); }
  }
  function write(key, value) {
    memory.set(key, value);
    try { localStorage.setItem(SCORE_KEY + key, JSON.stringify(value)); } catch {}
  }
  const validScore = score => Number.isSafeInteger(score) && (score > 0 || (!!suika && score === 0)) && (game !== "board-games" || score <= 20);
  const profileKey = "auto-nickname."+game;
  const queueKey = "auto-pending."+game+".";
  const sentKey = "auto-sent."+game+".";
  const queue = new Map();
  let player = "", nameDialog, nameInput, requestName = () => {};
  let sending = false, queueChanged = false, refreshQueued = () => {};
  function cleanName(raw) {
    const name = typeof raw === "string" ? raw.normalize("NFC").trim() : "";
    if (!name || Array.from(name).length > 24 || /[\p{Cc}\p{Cf}\u2028\u2029]/u.test(name) ||
        name.normalize("NFKC").toLowerCase()==="bot") return "";
    return name;
  }
  let round = null;
  let preferred = boards[0][0];
  let reflect = () => {}, syncMode = () => {}, openRanking = () => {};
  globalThis.MiniRank = Object.freeze({
    nickname(){return player;},
    open(board){if(boardSet.has(board)){preferred=board;openRanking(board);}},
    recordCareer(board,score){
      if(game!=="table-tennis"||!careerBoard(board)||!validScore(score)||(board==="table-tennis:champion"&&score>=1000000))return;
      if(score>(read(board)||0))write(board,score);
      if(player)enqueue(board,score,player);
      reflect();
    },
    personalBest(board) { const score=read(board); return boardSet.has(board)&&validScore(score)?score:0; },
    ensureName(resume) {
      if (!autoGame) return true;
      if (!player) {requestName(resume);return false;}
      if (round?.eligible && !round.name) round.name=player;
      return true;
    },
    start(board, options = {}) {
      if (!boardSet.has(board)) return;
      round = {board,eligible:true,automated:false,blocked:false,name:player};
      if (options.quality !== false) globalThis.MiniQuality?.start({restart:true});
      preferred = board;syncMode();
    },
    clear() { round = null; },
    eligible(board) { return round?.board === board && round.eligible === true; },
    moveMode(board) { if (round && boardSet.has(board)) { round.board = board; preferred = board; syncMode(); } },
    assist() { globalThis.MiniQuality?.block();if (round) {round.eligible=false;round.blocked=true;} },
    itemAssist() {
      globalThis.MiniQuality?.block();
      if (!round) return;
      if(game!=="suika"||!suika){round.eligible=false;round.blocked=true;return;}
      round.eligible=false;round.items=true;
    },
    auto() { if (round && supportsBot) {globalThis.MiniQuality?.block();round.eligible=false;round.automated=true;} },
    botCheckpoint(score) {
      if (!round?.automated || round.blocked || round.items || !validScore(score)) return;
      const key = "bot-best."+round.board;
      const previous = read(key);
      if (!validScore(previous) || score > previous) write(key,score);
      reflect();
    },
    select(board) { if (boardSet.has(board)) {preferred = board;syncMode();} },
    finish(score, towerScore) {
      const last = round;
      this.botCheckpoint(score);
      round = null;
      if(suika && last) {
        const assisted=!!last.items&&!last.blocked&&!last.automated;
        const entry=assisted?{...last,board:last.board+":items",eligible:true}:last;
        if(assisted&&boardSet.has(entry.board)&&validScore(score)){
          const prior=read(entry.board);
          if(!validScore(prior)||score>prior)write(entry.board,score);
        }
        preferred=entry.board;
        syncMode();
        suika.finish(entry, score, randomId);
        if(assisted)reflect();
      }
      if(!last?.eligible)return;
      if (autoBoard(last.board) && last.name && validScore(score)) {
        enqueue(last.board, score, last.name);
      }
      if (game==="collapse-tower" && last.board.endsWith(":floor") && validScore(towerScore)) {
        const scoreBoard=last.board.replace(/:floor$/,":score");
        if (towerScore > (read(scoreBoard)||0)) write(scoreBoard,towerScore);
        if (last.name) enqueue(scoreBoard,towerScore,last.name);
      }
      if(!validScore(score) || score===0){
        if(suika && score===0 && !validScore(read(last.board))) {
          write(last.board,0);
          reflect();
        }
        if(score===0&&['2048','floppy-bird','floppy2048','pacman','suika','tetris','board-games'].includes(game))globalThis.MiniQuality?.finish(0,false);
        return;
      }
      if(game==='board-games'){globalThis.MiniQuality?.event('victory',1,{tier:score>=15?3:2});globalThis.MiniQuality?.event('level',score,{max:true});}
      if(['2048','floppy-bird','floppy2048','pacman','suika','tetris','board-games'].includes(game)){globalThis.MiniQuality?.event('success',1,{tier:score>=1000?3:2});globalThis.MiniQuality?.finish(score,game==='board-games');}
      const previous = read(last.board);
      if (!validScore(previous) || score > previous) write(last.board, score);
      reflect();
    }
  });

  const randomId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2,"0")).join("");
  function jsonp(params, timeoutMs=7000) {
    return new Promise((resolve,reject) => {
      const token = randomId(), cb = "miniRank_" + token;
      const frame = document.createElement("iframe");
      frame.setAttribute("sandbox","allow-scripts");
      frame.referrerPolicy = "no-referrer";
      frame.hidden = true;
      frame.tabIndex = -1;
      frame.setAttribute("aria-hidden","true");
      const url = new URL(endpointFor(params.board));
      url.search = new URLSearchParams({...params,callback:cb,_:token});
      let done = false;
      const timer = setTimeout(() => finish(false),timeoutMs);
      function finish(ok,value) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        window.removeEventListener("message",receive);
        frame.remove();
        if (ok) resolve(value); else reject(Object.assign(new Error("ランキングに接続できませんでした。"),{code:value}));
      }
      function receive(event) {
        if (event.source !== frame.contentWindow || event.origin !== "null" || event.data?.token !== token) return;
        const value = event.data.value;
        if (value?.ok !== true || value.board !== params.board) {
          finish(false,value?.error); return;
        }
        finish(true,value);
      }
      const value = JSON.stringify(url.href).replace(/</g,"\\u003c");
      const tokenLiteral=JSON.stringify(token);
      const csp="default-src 'none'; script-src 'unsafe-inline' https://script.google.com https://script.googleusercontent.com; base-uri 'none'; form-action 'none'";
      frame.srcdoc = `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"><script>
        self[${JSON.stringify(cb)}]=value=>parent.postMessage({token:${tokenLiteral},value},"*");
        const script=document.createElement("script");
        script.referrerPolicy="no-referrer";
        script.src=${value};
        script.onerror=()=>parent.postMessage({token:${tokenLiteral},value:null},"*");
        document.head.append(script);
        <\/script>`;
      window.addEventListener("message",receive);
      document.body.append(frame);
    });
  }
  async function fireSubmission(payload) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(),7500);
    try {
      await fetch(endpointFor(payload.board),{method:"POST",mode:"no-cors",credentials:"omit",referrerPolicy:"no-referrer",
        signal:controller.signal,keepalive:!!suika||autoGame,headers:{"Content-Type":"text/plain;charset=UTF-8"},body:JSON.stringify(payload)});
    } catch {} finally { clearTimeout(timer); }
  }
  const sleep = ms => new Promise(resolve => setTimeout(resolve,ms));
  async function verifyReceipt(payload) {
    for (const delay of [0,350,900,1800]) {
      if (delay) await sleep(delay);
      try {
        const receipt = await jsonp({action:"receipt",board:payload.board,id:payload.id},3500);
        if (receipt.id === payload.id && receipt.found) {
          if (receipt.entry?.name === payload.name && receipt.entry?.score === payload.score) return true;
          throw new Error("別の記録が登録されています。");
        }
      } catch (error) {
        if (navigator.onLine === false || error.code === "BAD_BOARD") return false;
      }
    }
    return false;
  }
  async function verifyBotReceipt(payload) {
    for (const delay of [0,350,900,1800]) {
      if(delay) await sleep(delay);
      try {
        const receipt=await jsonp({action:"receipt",board:payload.board,id:payload.id,attempt:payload.attempt},3500);
        if(receipt.id!==payload.id)continue;
        if(receipt.botError==="BOT_MISMATCH"&&receipt.attempt===payload.attempt)return "incorrect";
        if(receipt.found&&receipt.entry?.name==="bot"&&receipt.entry?.score===payload.score)return "saved";
      }catch(error){
        if(navigator.onLine===false||error.code==="BAD_BOARD")return "unconfirmed";
      }
    }
    return "unconfirmed";
  }
  function pendingFor(key) {
    const payload=read(queueKey+key);
    return payload?.action==="submit" && autoBoard(payload.board) &&
      validScore(payload.score) && cleanName(payload.name)===payload.name &&
      /^[a-f0-9]{32}$/.test(payload.id) && key===JSON.stringify([payload.board,payload.name]) ? payload : null;
  }
  function enqueue(board, score, name) {
    const key = JSON.stringify([board,name]);
    const sent = read(sentKey+key);
    const manual = read("submission."+board);
    if (sent >= score || (manual?.name===name && manual.state==="done" && manual.score>=score)) return;
    // 他のタブが保存した未送信の最高記録を優先する。
    const pending=pendingFor(key);
    if (pending && pending.score>=score) {
      queue.set(key,pending);
      if (!sending) flushQueue();
      return;
    }
    const payload={action:"submit",board,id:randomId(),name,score};
    if (manual?.name===name && manual.score===score && manual.state==="pending" && /^[a-f0-9]{32}$/.test(manual.id)) {
      payload.id=manual.id;
    }
    queue.set(key,payload);
    write(queueKey+key,payload);
    if (sending) queueChanged=true;
    else flushQueue();
  }
  function restoreQueue() {
    try {
      for (let i=0;i<localStorage.length;i++) {
        const storageKey=localStorage.key(i);
        const prefix=SCORE_KEY+queueKey;
        if (!storageKey?.startsWith(prefix)) continue;
        const key=storageKey.slice(prefix.length);
        const payload=pendingFor(key);
        if (payload) queue.set(key,payload);
        else queue.delete(key);
      }
    } catch {}
  }
  async function flushQueue() {
    if (!sending) restoreQueue();
    if (sending || !queue.size || navigator.onLine===false) {
      refreshQueued();
      return;
    }
    sending=true;
    queueChanged=false;
    refreshQueued();
    try {
      for (const [key] of [...queue]) {
        const payload=pendingFor(key);
        if (!payload) { queue.delete(key); continue; }
        queue.set(key,payload);
        if (!endpointFor(payload.board)) continue;
        if ((read(sentKey+key)||0)>=payload.score) {
          if (pendingFor(key)?.id===payload.id) write(queueKey+key,null);
          queue.delete(key);
          continue;
        }
        await fireSubmission(payload);
        if (!await verifyReceipt(payload)) continue;
        write(sentKey+key,Math.max(read(sentKey+key)||0,payload.score));
        // 古い送信の完了通知で別タブの新しい記録を消さない。
        const current=pendingFor(key);
        if (current?.id===payload.id) {
          queue.delete(key);
          write(queueKey+key,null);
        } else if (current) {
          queue.set(key,current);
          queueChanged=true;
        } else queue.delete(key);
        refreshQueued(payload.board);
      }
    } finally {
      sending=false;
      refreshQueued();
      if (queueChanged) flushQueue();
    }
  }
  function mount() {
    const element = (tag,text) => {
      const node=document.createElement(tag);
      if (text !== undefined) node.textContent=text;
      return node;
    };
    const css=element("style",`
      .mini-rank-btn { display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;background:#26385c;color:#fff;border:1px solid #597093;border-radius:.65rem;padding:.45rem .75rem;font:700 14px/1.25 system-ui;cursor:pointer;margin:.2rem;touch-action:manipulation;vertical-align:middle }
      .mini-rank-btn:focus-visible,.mini-rank-dialog :focus-visible { outline:2px solid #ffbe52;outline-offset:2px }
      dialog.mini-rank-dialog { position:fixed;inset:0;margin:auto;width:min(34rem,calc(100% - 2rem));max-height:85dvh;overflow:auto;box-sizing:border-box;background:#111d33;color:#fff;border:1px solid #64789b;border-radius:1rem;padding:1rem;text-align:left;font:16px/1.45 system-ui;z-index:9999;touch-action:manipulation }
      dialog.mini-rank-dialog::backdrop { background:rgba(1,5,16,.78) }
      .mini-rank-dialog form,.mini-rank-dialog .mini-rank-row { display:flex;align-items:center;flex-wrap:wrap;gap:.65rem }
      .mini-rank-dialog h2 { margin:0;font-size:1.2rem;flex:1 }
      .mini-rank-dialog input,.mini-rank-dialog select { min-width:0;max-width:100%;color:#fff;background:#182a49;border:1px solid #64789b;border-radius:.5rem;padding:.55rem;font:inherit }
      .mini-rank-dialog input { flex:1 }
      .mini-rank-dialog ol { display:grid;gap:.35rem;padding:0;list-style:none;margin:.55rem 0;max-height:40dvh;overflow:auto }
      .mini-rank-dialog li { display:grid;grid-template-columns:2.2rem minmax(0,1fr) auto;align-items:center;gap:.5rem;padding:.4rem .55rem;background:#192a47;border-radius:.45rem }
      .mini-rank-dialog li span { overflow-wrap:anywhere }
      .mini-rank-dialog li b { white-space:nowrap }
      .mini-rank-dialog small { display:block;color:#c6d5f2;margin:.35rem 0 }
      .mini-rank-dialog p { margin:.55rem 0;font-size:.9rem }
      .mini-rank-dialog [hidden] {display:none!important}
      .mini-rank-dialog button:disabled { opacity:.55;cursor:default }
      dialog.mini-rank-dialog:not([open]) { display:none }
    `);
    document.head.append(css);
    const side=document.getElementById("miniGameSidebar");
    const d=element(side?"section":"dialog"); d.className="mini-rank-dialog"; d.setAttribute("aria-label","みんなのランキング");
    const row=element("div"); row.className="mini-rank-row";
    const heading=element("h2","🏆 みんなのランキング");
    const close=element("button","閉じる");close.type="button";close.className="mini-rank-btn";
    row.append(heading);if(!side)row.append(close);
    const mode=element("select");mode.setAttribute("aria-label","ランキングの種目");
    if(suika){
      for(const [assisted,title] of [[false,"アイテムなし"],[true,"アイテムあり"]]){
        const group=element("optgroup");group.label=title;
        for(const [board,label] of boards.filter(([id])=>itemBoard(id)===assisted)){
          const opt=element("option",label);opt.value=board;group.append(opt);
        }
        mode.append(group);
      }
    }else for(const [board,label] of boards){const opt=element("option",label);opt.value=board;mode.append(opt);}
    mode.hidden=boards.length===1;
    const guide=element("small","順位の基準："+metric+"。通常のランキング登録は手動プレイのみ。引き継ぎコードから始めた回は対象外だよ。");
    const mainStatus=element("p");mainStatus.setAttribute("role","status");
    const refresh=element("button","ランキングを更新");refresh.type="button";refresh.className="mini-rank-btn";
    const list=element("ol");list.setAttribute("aria-label","上位の記録");
    const record=element("p");
    const form=element("form");
    const nick=element("input");nick.type="text";nick.required=true;nick.maxLength=48;nick.autocomplete="nickname";
    nick.setAttribute("aria-label","ニックネーム");nick.placeholder="ニックネーム（24文字まで）";
    nick.value=typeof read("nickname")==="string" ? read("nickname") : "";
    if(game==="table-tennis"){nick.addEventListener("change",()=>{const name=nick.value.normalize("NFC").trim();if(name&&Array.from(name).length<=24&&!/[\p{Cc}\p{Cf}]/u.test(name)&&name.normalize("NFKC").toLowerCase()!=="bot")write("nickname",name);});}
    const submit=element("button","この記録を登録");submit.className="mini-rank-btn";submit.type="submit";
    const privacy=element("small","登録するとニックネームと記録が公開されるよ。本名や個人情報は入れないでね。");
    const sentStatus=element("p");sentStatus.setAttribute("role","status");
    const owner = element("details");
    const botForm = element("form");
    const botKey = element("input");
    botKey.type="password";botKey.maxLength=128;botKey.autocomplete="off";
    botKey.placeholder="bot登録専用コード";botKey.setAttribute("aria-label","bot登録専用コード");
    botKey.required=true;
    const botRecord=element("p");
    const botSubmit=element("button","botとして登録");botSubmit.type="submit";botSubmit.className="mini-rank-btn";
    const botStatus=element("p");botStatus.setAttribute("role","status");
    botForm.append(botRecord,botKey,botSubmit,botStatus);
    owner.append(element("summary","管理者：AIの記録を登録"),botForm);
    form.append(nick,submit);
    if (suika) {
      guide.textContent="プレイ終了時に自動登録。アイテムあり・なしは別のランキング。AI・練習・引き継ぎは対象外です。";
      const player=element("button"), pending=element("p"), retry=element("button","未送信の記録を再送");
      player.id="rankPlayer";player.type="button";player.setAttribute("aria-haspopup","dialog");
      pending.id="rankPending";pending.setAttribute("role","status");
      retry.id="rankRetry";retry.type="button";retry.hidden=true;
      d.append(row,mode,player,guide,pending,retry,refresh,mainStatus,list,record);
    } else d.append(row,mode,guide,refresh,mainStatus,list,record,form,privacy,sentStatus);
    if(supportsBot){
      if(game==="floppy2048"&&side){
        // Keep administrator registration before the potentially long leaderboard.
        owner.className="floppy-bot-panel";
        owner.querySelector("summary").textContent="🤖 Bot登録（管理者）";
        d.insertBefore(owner,guide);
        owner.addEventListener("toggle",()=>{
          if(owner.open&&!owner.hidden)requestAnimationFrame(()=>botSubmit.scrollIntoView({block:"nearest",inline:"nearest"}));
        });
      }else d.append(owner);
    }
    const autoName=element("button"), queueStatus=element("p"), retryAuto=element("button","未送信の記録を再送");
    if (autoGame) {
      const saved=cleanName(read(profileKey));
      player=saved;
      // 2048など、DOMの準備前に復元・開始した手動プレイにも保存済みの登録名を適用する。
      if (player && round?.eligible && !round.name) round.name=player;
      autoName.type="button";autoName.className="mini-rank-btn";
      autoName.setAttribute("aria-haspopup","dialog");
      retryAuto.type="button";retryAuto.className="mini-rank-btn";
      queueStatus.setAttribute("role","status");
      nameDialog=element("dialog");nameDialog.className="mini-rank-dialog";
      nameDialog.setAttribute("aria-label","ランキングのニックネーム");
      const nameForm=element("form");
      const label=element("label","ニックネーム");
      nameInput=element("input");nameInput.id="miniRankNickname";label.htmlFor=nameInput.id;
      nameInput.type="text";nameInput.required=true;nameInput.maxLength=48;nameInput.autocomplete="nickname";
      const help=element("p",firstNameAutoGame
        ? "最初に名前を登録すると、手動で遊んだ記録が終了時に自動で共有ランキングへ登録されます。本名や個人情報は入れないでね。登録せずに遊ぶこともできます。"
        : "記録とニックネームを公開します。本名や個人情報は入れないでね。");
      const error=element("p");error.setAttribute("role","alert");
      const cancel=element("button",firstNameAutoGame?"登録せず遊ぶ":"戻る"),save=element("button","この名前で続ける");
      cancel.type="button";save.type="submit";cancel.className=save.className="mini-rank-btn";
      nameForm.append(label,nameInput,save,cancel);
      nameDialog.append(element("h2","ランキングのニックネーム"),help,nameForm,error);
      document.body.append(nameDialog);
      let onSave;
      requestName=(resume)=>{
        if (nameDialog.open) return;
        onSave=resume;
        nameInput.value=player||cleanName(read("nickname"));
        error.textContent="";
        nameDialog.showModal();
        nameInput.focus();
      };
      cancel.onclick=()=>nameDialog.close();
      autoName.onclick=()=>requestName(()=>{if(careerBoard(mode.value))for(const [board] of boards)if(careerBoard(board)&&validScore(read(board)))enqueue(board,read(board),player);});
      nameForm.onsubmit=event=>{
        event.preventDefault();
        const name=cleanName(nameInput.value);
        if (!name) {error.textContent="1〜24文字で入力してね。「bot」は使えません。";return;}
        player=name;
        write(profileKey,name);
        if (round?.eligible && !round.name) round.name=name;
        nameDialog.close();
        renderRecord();
        onSave?.();
      };
      for (const type of ["keydown","keyup","pointerdown","pointerup","click"]) {
        nameDialog.addEventListener(type,event=>event.stopPropagation());
      }
      retryAuto.onclick=()=>flushQueue();
      form.before(autoName,queueStatus,retryAuto);
    }
    let showRanking=null;
    if(side)showRanking=mountSidebar(side,d,element);else document.body.append(d);
    for(const type of ["keydown","keyup","pointerdown","pointerup","click","touchstart","touchend"]) {
      d.addEventListener(type,e=>e.stopPropagation());
    }
    if(!side)close.addEventListener("click",()=>d.close());
    let reading=0,busy=false,opener;
    d.addEventListener("close",()=>{reading++;botKey.value="";owner.open=false;opener?.focus({preventScroll:true});});
    function renderRecord(){
      if(game==='suika' && !suika){
        const local=localOnly(mode.value);
        for(const node of [guide,refresh,list,form,privacy,sentStatus,owner])node.hidden=local;
        heading.textContent=local?'自己記録':'🏆 みんなのランキング';
      }
      const board=mode.value;
      const score=read(board);
      const automatic=autoBoard(board);
      if (autoGame) {
        for (const node of [form,privacy,sentStatus]) node.hidden=automatic;
        // 既存の管理者専用bot記録登録は、今回自動化するゲームでも残す。
        owner.hidden=automatic&&!(firstNameAutoGame&&supportsBot);
        autoName.hidden=!automatic;
        autoName.textContent=player ? "ニックネームを変更（"+player+"）" : "ニックネームを設定";
        guide.textContent=automatic ? (game==="table-tennis"
          ? "記録チャレンジで相手コートに入った打球の記録を自動登録します。"
          : "新しい手動プレイの終了時に自動登録します。AI・練習・引き継ぎは対象外です。")
          : "旧ルールの共有ランキングです。";
      }
      record.textContent=validScore(score)?(localOnly(mode.value)?"手動の自己ベスト（端末内）：":"登録できる手動の自己ベスト：")+formatScore(score,board):
        (game==="board-games"?"手動でCPUに勝つと記録を登録できるよ。":"手動で1回遊び終えると記録を登録できるよ。");
      if(automatic)record.textContent=validScore(score)?"この端末の自己ベスト　"+formatScore(score,board):"";
      if(careerBoard(board)){
        heading.textContent="🏆 世界王者・殿堂";
        guide.textContent=board==="table-tennis:champion"?"初めて世界1位になるまでの試合数（勝敗合計）が少ない順。":"王座防衛戦での最高連勝数が多い順。";
        if(!validScore(score))record.textContent="王者になって記録を残そう。";
      }else if(game==="table-tennis")heading.textContent="🏆 みんなのランキング";
      submit.disabled=busy||!endpoint||localOnly(mode.value)||!validScore(score);
      if(game==='suika'&&localOnly(mode.value)&&!validScore(score))record.textContent='手動で遊び終えると自己ベストを保存します。';
      if(suika){
        const assisted=itemBoard(board);
        heading.textContent=assisted?"🏆 アイテムありランキング":"🏆 みんなのランキング";
        guide.textContent=assisted?"アイテムを使った手動プレイの記録。AI・練習・引き継ぎは対象外。":"アイテムを使わない手動プレイの記録。AI・練習・引き継ぎは対象外。";
        record.textContent=validScore(score)?(assisted?"アイテムあり":"アイテムなし")+"の自己ベスト（端末内） "+formatScore(score,board):"";
        owner.hidden=assisted;
      }
      const botScore=read("bot-best."+mode.value);
      botRecord.textContent=validScore(botScore)?"AIの自己ベスト："+formatScore(botScore):
        (game==="2048"?"新しいゲームでAIを使い、ストップすると記録が出るよ。":"新しいゲームでAIを使って遊び終えると記録が出るよ。");
      botSubmit.disabled=busy||!endpoint||localOnly(mode.value)||itemBoard(mode.value)||!validScore(botScore);
      refresh.disabled=!endpointFor(board)||localOnly(mode.value);
      mode.disabled=busy;
    }
    const rankingVisible=()=>side?!d.hidden:d.open;
    refreshQueued=board=>{
      if (!autoGame) return;
      queueStatus.textContent=queue.size ? (sending?"送信中　":"送信待ち　")+queue.size+"件" : "";
      retryAuto.hidden=!queue.size||sending;
      if (board && rankingVisible()&&mode.value===board) load();
    };
    reflect=()=>{if(rankingVisible())renderRecord();};
    function renderPendingItems(board,message){
      list.replaceChildren();
      const entries=suika?.localEntries?.(board)||[];
      mainStatus.textContent=message+(entries.length?" 端末内の未送信記録：":" 端末内の未送信記録はまだありません。");
      for(let i=0;i<entries.length;i++){
        const entry=entries[i],li=element("li");
        li.append(element("span",String(i+1)+"位"),element("span",entry.name),element("b",formatScore(entry.score,board)));
        list.append(li);
      }
    }
    async function load(){
      const turn=++reading, board=mode.value;
      list.replaceChildren();
      if(localOnly(board)){
        mainStatus.textContent="この種目は端末内の別記録です。既存種目の共有ランキングは種目から見られます。";
        return;
      }
      mainStatus.textContent=endpointFor(board)?"ランキングを読み込み中…":"共有ランキングはまだ接続されていません。";
      if(!endpointFor(board)){
        if(itemBoard(board))renderPendingItems(board,"共有ランキングはまだ接続されていません。");
        return;
      }
      try{
        const reply=await jsonp({action:"list",board});
        if(turn!==reading)return;
        if(!Array.isArray(reply.entries))throw new Error();
        const entries=reply.entries.slice(0,50).filter(x=>typeof x?.name==="string"&&validScore(x?.score)&&Number.isSafeInteger(x?.rank)&&x.rank>0&&(!careerBoard(board)||board!=="table-tennis:champion"||x.score<1000000));
        mainStatus.textContent=entries.length?"":"まだ登録された記録がないよ。";
        for(const entry of entries){
          const li=element("li");
          if (suika && entry.name===suika.nickname) li.className="rank-mine";
          li.append(element("span",String(entry.rank)+"位"),element("span",entry.name),element("b",formatScore(entry.score,board)));
          list.append(li);
        }
      }catch(error){
        if(turn===reading){
          const unavailable=["BAD_BOARD","SETUP_REQUIRED","UNAVAILABLE"].includes(error.code);
          if(itemBoard(board))renderPendingItems(board,unavailable?"アイテムありの共有ランキングは準備中です。":"共有ランキングに接続できません。");
          else mainStatus.textContent=(suika || autoGame)&&unavailable
            ?"共有ランキングは準備中です。公開後にゲームを開き直すと再送します。"
            :"ランキングを読み込めなかったよ。ネット接続を確かめて更新してね。";
        }
      }
    }
    mode.addEventListener("change",()=>{sentStatus.textContent="";if(game==="floppy2048"&&side)side.scrollTop=0;renderRecord();load();});
    refresh.addEventListener("click",()=>{suika?.retryAll();if(autoGame)flushQueue();load();});
    const automaticSubmissionBlocked=board=>localOnly(board)||autoBoard(board);
    form.addEventListener("submit",async e=>{
      e.preventDefault();
      const board=mode.value, score=read(board), name=nick.value.normalize("NFC").trim();
      if(!endpoint||busy||automaticSubmissionBlocked(board)||!validScore(score))return;
      if(name.normalize("NFKC").toLowerCase()==="bot"){
        sentStatus.textContent="「bot」は管理者の自動プレイ専用だよ。";return;
      }
      if(!name||Array.from(name).length>24||/[\p{Cc}\p{Cf}]/u.test(name)){
        sentStatus.textContent="ニックネームは1〜24文字で入力してね。";
        nick.focus();return;
      }
      const key="submission."+board, prior=read(key);
      if(prior?.name===name&&prior?.score===score&&prior?.state==="done"){
        sentStatus.textContent="この記録は登録済みだよ。";return;
      }
      const id=prior?.name===name&&prior?.score===score&&/^[a-f0-9]{32}$/.test(prior?.id) ? prior.id : randomId();
      const payload={action:"submit",board,id,name,score};
      const updating=prior?.id===id && prior?.state==="pending";
      write(key,{id,name,score,state:"pending"});
      write("nickname",name);
      busy=true;renderRecord();sentStatus.textContent="登録を確認中…";
      try{
        let accepted=false;
        if(updating){
          try{
            const receipt=await jsonp({action:"receipt",board,id},2500);
            accepted=receipt.id===id && receipt.found && receipt.entry?.name===name && receipt.entry?.score===score;
          }catch{}
        }
        if(!accepted){
          await fireSubmission(payload);
          accepted=await verifyReceipt(payload);
        }
        if(accepted){
          write(key,{id,name,score,state:"done"});
          sentStatus.textContent="ランキングに登録したよ。";
          if(rankingVisible()&&mode.value===board)load();
        }else{
          sentStatus.textContent="登録を確認できなかったよ。同じ名前で押し直せば二重登録せずに再確認するよ。";
        }
      }finally{busy=false;renderRecord();}
    });

    botForm.addEventListener("submit",async e=>{
      e.preventDefault();
      const board=mode.value, score=read("bot-best."+board);
      const key=botKey.value.trim();
      botKey.value="";
      if(busy)return;
      if(!supportsBot||!endpoint||localOnly(board)||itemBoard(board)||!validScore(score)){
        botStatus.textContent="登録できるAI記録がありません。";return;
      }
      if(!key){botStatus.textContent="ボットコードを入力してね。";return;}
      if(!/^[\x21-\x7e]{8,128}$/.test(key)){botStatus.textContent="ボットコードが違います。";return;}
      const storageKey="bot-submission."+board, prior=read(storageKey);
      if(prior?.score===score&&prior?.done){botStatus.textContent="この記録は登録済みだよ。";return;}
      const id=prior?.score===score&&/^[a-f0-9]{32}$/.test(prior?.id)?prior.id:randomId();
      const payload={action:"submitBot",board,id,name:"bot",score,key,attempt:randomId()};
      write(storageKey,{id,score});
      busy=true;renderRecord();botStatus.textContent="登録を確認中…";
      try{
        await fireSubmission(payload);
        const result=await verifyBotReceipt(payload);
        if(result==="saved"){
          write(storageKey,{id,score,done:true});
          botStatus.textContent="名前「bot」で登録したよ。";
          if(rankingVisible()&&mode.value===board)load();
        }else if(result==="incorrect")botStatus.textContent="ボットコードが違います。";
        else botStatus.textContent="登録の確認ができませんでした。通信状態を確認してもう一度試してね。";
      }finally{busy=false;renderRecord();}
    });
    syncMode=()=>{
      if(!side||busy||mode.value===preferred)return;
      mode.value=preferred;sentStatus.textContent="";if(game==="floppy2048"&&side&&rankingVisible())side.scrollTop=0;renderRecord();if(rankingVisible())load();
    };
    if(side){
      side.addEventListener("mini-ranking-shown",()=>{renderRecord();load();});
      const requested=new URLSearchParams(location.search).get("game");
      mode.value=boardSet.has(requested)?requested:preferred;
      preferred=mode.value;renderRecord();load();
      suika?.attach({
        async send(payload) {
          if (!endpoint || !boardSet.has(payload.board)) return false;
          if(itemBoard(payload.board)){
            // Read-only capability check; do not POST before GAS knows this board.
            try{
              const receipt=await jsonp({action:"receipt",board:payload.board,id:payload.id},3500);
              if(receipt.found)return receipt.id===payload.id&&receipt.entry?.name===payload.name&&receipt.entry?.score===payload.score;
            }catch{return false}
          }
          await fireSubmission(payload);
          return verifyReceipt(payload);
        },
        refresh(board) { if(rankingVisible() && mode.value===board)load(); }
      });
    }
    openRanking=board=>{
      if(busy)return;opener=document.activeElement;mode.value=board;sentStatus.textContent="";
      renderRecord();if(side){showRanking();side.scrollIntoView({block:"nearest"});}else if(!d.open)d.showModal();load();
    };
    const slots=document.querySelectorAll("[data-mini-rank-slot]");
    for(const slot of slots){
      if(side&&!slot.dataset.miniRankSlot){slot.hidden=true;continue;}
      const button=element("button",game==="table-tennis"?"記録ランキング":"🏆 ランキング");button.className="mini-rank-btn";button.type="button";
      if(!side)button.setAttribute("aria-haspopup","dialog");else button.setAttribute("aria-controls","miniGameSidebar");
      button.addEventListener("click",e=>{
        e.stopPropagation();
        if(!side&&d.open)return;
        opener=button;
        if(!busy)mode.value=boardSet.has(slot.dataset.miniRankSlot)?slot.dataset.miniRankSlot:preferred;
        if(!busy)sentStatus.textContent="";
        renderRecord();if(side){showRanking();side.scrollIntoView({block:"nearest"});}else{d.showModal();load();}
      });
      slot.append(button);
    }
    if (autoGame) {
      restoreQueue();
      if(game==="table-tennis"&&player)for(const [board] of boards)if(careerBoard(board)&&validScore(read(board)))enqueue(board,read(board),player);
      flushQueue();
      window.addEventListener("online",flushQueue);
      // 初回だけ明示的なニックネーム登録を案内。キャンセルしてもゲーム自体は遊べる。
      if(firstNameAutoGame&&!player)requestName();
    }
    window.addEventListener("storage",e=>{if(e.key?.startsWith(SCORE_KEY))reflect();});
  }

  // A separate personal-record namespace cannot submit imported records to the ranking service.
  function mountSidebar(side,ranking,el){
    const history=side.querySelector("#historyPanel");
    const existing=side.querySelector("[data-mini-transfer]")||document.querySelector("[data-mini-transfer]");
    const aiSource=side.querySelector("[data-mini-ai]");
    const guideSource=side.querySelector("[data-mini-guide]");
    const tabs=el("div");tabs.className="mini-side-tabs";tabs.setAttribute("role","tablist");
    const transfer=el("section");transfer.className="mini-transfer-box";
    const views=[["ranking","ランキング",ranking],["transfer","引き継ぎ",transfer]];
    if(history)views.splice(1,0,["history","自己記録",history]);
    if(aiSource){const panel=el("section");panel.className="mini-side-extra";panel.append(aiSource);views.push(["ai","AI",panel]);}
    if(guideSource){const panel=el("section");panel.className="mini-side-extra";panel.append(guideSource);views.push(["guide","合体順",panel]);}
    const buttons=[];
    function activate(id,notify=true){
      for(let i=0;i<views.length;i++){
        const [key,,panel]=views[i],active=key===id;
        panel.hidden=!active;buttons[i].setAttribute("aria-selected",String(active));buttons[i].tabIndex=active?0:-1;
      }
      // Do not keep the administrator code in the sidebar when switching tabs.
      if(id!=="ranking")ranking.querySelectorAll('input[type="password"]').forEach(input=>{input.value="";});
      if(id==="ranking"&&notify)side.dispatchEvent(new Event("mini-ranking-shown"));
    }
    for(const [id,label,panel] of views){
      const button=el("button",label);button.type="button";button.id="mini-side-tab-"+id;
      button.setAttribute("role","tab");button.setAttribute("aria-controls","mini-side-"+id);
      panel.id=id==="history"?panel.id:"mini-side-"+id;
      button.setAttribute("aria-controls",panel.id);panel.setAttribute("role","tabpanel");panel.setAttribute("aria-labelledby",button.id);
      button.addEventListener("click",()=>activate(id));buttons.push(button);tabs.append(button);
    }
    tabs.addEventListener("keydown",event=>{
      if(!["ArrowLeft","ArrowRight","Home","End"].includes(event.key))return;
      const i=buttons.indexOf(document.activeElement);if(i<0)return;event.preventDefault();
      const next=event.key==="Home"?0:event.key==="End"?buttons.length-1:(i+(event.key==="ArrowRight"?1:-1)+buttons.length)%buttons.length;
      activate(views[next][0]);buttons[next].focus();
    });
    side.prepend(tabs);for(const [, ,panel] of views)side.append(panel);
    if(aiSource){
      const stop=aiSource.querySelector("#autoStop,#suikaAutoStop,#ai-toggle");
      if(stop){
        const quick=el("button","■ AIを停止");quick.type="button";quick.className="mini-side-action mini-ai-quick-stop";
        const toggle=stop.id==="ai-toggle";
        const sync=()=>{quick.hidden=toggle?stop.getAttribute("aria-pressed")!=="true":stop.disabled;};
        quick.addEventListener("click",()=>{if(!quick.hidden)stop.click();sync();});
        side.insertBefore(quick,tabs.nextSibling);
        new MutationObserver(sync).observe(stop,{attributes:true,attributeFilter:["disabled","aria-pressed"]});sync();
      }
    }
    if(existing){existing.classList.add("mini-transfer-box");transfer.append(existing);}
    const recordKeys={
      "2048":["2048_game_best_v3"],"block-blast":["blockBlastBest"],"floppy-bird":["floppyBest","floppyViews"],
      "floppy2048":["floppy2048_best","floppy2048_plays"],"garden-gnome":["gnomeBest","gnomePlays"],"pacman":[],
      "suika":["suikaBest","suikaPlays",...(game==='suika'?boards.slice(1).filter(([b])=>!itemBoard(b)).map(([b])=>'suikaBest.'+b.slice(6)):[])],"tetris":["rainbowTetrisBest"],"board-games":[]
    }[game]||[];
    const recordNamespace="mini-games.transferred-personal.v1.";
    const integer=v=>Number.isSafeInteger(v)&&v>=0&&v<=1e14;
    const getNumber=key=>{try{const v=Number(localStorage.getItem(key));return integer(v)?v:0;}catch{return 0;}};
    function readPersonal(board){return Math.max(getNumber(recordNamespace+board),read(board)||0);}
    function collectRecords(){
      const local=Object.fromEntries(recordKeys.map(k=>[k,getNumber(k)]));
      const personal=Object.fromEntries(boards.map(([b])=>[b,readPersonal(b)]));
      return {local,personal};
    }
    function validateRecords(data){
      if(!data||!data.local||!data.personal||Array.isArray(data.local)||Array.isArray(data.personal))throw Error("記録の形式が正しくありません。");
      if(Object.entries(data.local).some(([k,v])=>!recordKeys.includes(k)||!integer(v))||Object.entries(data.personal).some(([k,v])=>!boardSet.has(k)||!integer(v)||(game==="board-games"&&v>20)))throw Error("別のゲームの記録か、不正な値が含まれています。");
      return data;
    }
    function applyRecords(data){
      const changes=[...Object.entries(data.local),...Object.entries(data.personal).map(([k,v])=>[recordNamespace+k,v])];
      const before=[];
      try{for(const [k,v] of changes){before.push([k,localStorage.getItem(k)]);localStorage.setItem(k,String(Math.max(getNumber(k),v)));}}
      catch(e){for(const [k,v] of before){try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);}catch{}}throw Error("記録を保存できませんでした。");}
    }
    const title=el("h2",existing?"自己記録のバックアップ":"引き継ぎ");transfer.append(title);
    const note=el("p");note.className="mini-transfer-note";transfer.append(note);
    const summary=el("p");summary.className="mini-transfer-note";transfer.append(summary);
    const code=el("textarea");code.rows=4;code.placeholder="引き継ぎコードをここに貼り付け";code.setAttribute("aria-label","引き継ぎコード");code.spellcheck=false;code.autocapitalize="off";code.autocomplete="off";
    const status=el("p");status.setAttribute("role","status");
    const actions=el("div");actions.className="mini-transfer-actions";
    function action(label,fn){const b=el("button",label);b.type="button";b.className="mini-side-action";b.addEventListener("click",fn);actions.append(b);return b;}
    function updateSummary(){
      summary.textContent=boards.map(([b,label])=>label+"： "+(readPersonal(b)>0?formatScore(readPersonal(b),b):"記録なし")).join(" / ");
    }
    function encode(kind,data){return JSON.stringify({format:"mini-games-transfer",version:1,game,kind,data});}
    function decode(){
      if(code.value.length>4000000)throw Error("コードが大きすぎます。");
      let d;try{d=JSON.parse(code.value);}catch{throw Error("コードを正しく貼り付けてね。");}
      if(d?.format!=="mini-games-transfer"||d.version!==1||d.game!==game)throw Error("このゲームの引き継ぎコードではありません。");
      return d;
    }
    const adapter=globalThis.MiniTransfer;
    note.textContent=adapter?"途中のプレイをコードで保存・再開できます。読み込んだプレイは共有ランキング対象外です。自己記録も別に保存できます。":existing?"上のコードで途中から再開できます。こちらは自己記録のバックアップ専用で、共有ランキングには登録されません。":"このゲームは自己記録の引き継ぎに対応しています。プレイ途中の状態は保存できません。共有ランキングには登録されません。";
    if(adapter)action("途中コード発行",()=>{try{code.value=encode("progress",adapter.export());status.textContent="途中データのコードを発行しました。";}catch(e){status.textContent=e.message;}});
    action("記録コード発行",()=>{try{code.value=encode("records",collectRecords());status.textContent="自己記録のコードを発行しました。";}catch(e){status.textContent=e.message;}});
    action("コピー",async()=>{if(!code.value){status.textContent="先にコードを発行してね。";return;}try{await navigator.clipboard.writeText(code.value);status.textContent="コピーしました。";}catch{code.focus();code.select();status.textContent="コードを選択しました。手動でコピーしてね。";}});
    action("読み込む",()=>{
      try{
        const d=decode();
        if(d.kind==="progress"&&adapter){if(!confirm("現在のプレイを引き継ぎデータで置き換えますか？"))return;adapter.import(d.data);status.textContent="途中データを読み込みました。";return;}
        if(d.kind!=="records")throw Error("このゲームではその形式を読み込めません。");
        const data=validateRecords(d.data);
        if(!confirm("自己記録を引き継ぎますか？ 現在の高い記録は残ります。ゲーム画面への反映には開き直しが必要な場合があります。"))return;
        applyRecords(data);updateSummary();status.textContent="自己記録を読み込みました。共有ランキングには反映されません。";
      }catch(e){status.textContent=e.message;}
    });
    transfer.append(code,actions,status);updateSummary();
    for(const type of ["keydown","keyup","pointerdown","pointerup","click","touchstart","touchend"]){side.addEventListener(type,e=>e.stopPropagation());}
    buttons[views.findIndex(v=>v[0]==="transfer")].addEventListener("click",updateSummary);
    activate("ranking",false);
    return ()=>activate("ranking");
  }

  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount,{once:true});else mount();
})();

