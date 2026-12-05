(() => {
  "use strict";

  const game = document.currentScript?.dataset.game;
  const boardsByGame = {
    "2048": [["2048","2048"]],
    "block-blast": [["block-blast:classic","通常"],["block-blast:gems","宝石集め"]],
    "board-games": [["shogi","将棋"],["othello","オセロ"],["chess","チェス"]],
    "suika": [["suika:normal","通常"],["suika:slippery","よく滑る"]],
    "garden-gnome": [["garden-gnome","Garden Gnome"]],
    "pacman": [["pacman","Pacman"]],
    "floppy2048": [["floppy2048:easy","簡単"],["floppy2048:normal","普通"],["floppy2048:hard","難しい"],["floppy2048:extreme","ゲキムズ"]],
    "floppy-bird": [["floppy-bird","Floppy Bird"]],
    "tetris": [["tetris:normal","通常"],["tetris:sand","砂テトリス"]]
  };
  const boards = boardsByGame[game];
  if (!boards) return;
  const boardSet = new Set(boards.map(([board]) => board));
  const supportsBot = ["2048","block-blast","suika","garden-gnome","pacman","floppy2048"].includes(game);
  const SCORE_KEY = "mini-games.manual-ranking.v1.";
  const fmt = new Intl.NumberFormat("ja-JP");
  const metric = game === "board-games" ? "倒したCPUのレベル" : game === "garden-gnome" ? "飛距離" : "スコア";
  const formatScore = score => game === "board-games" ? "Lv. " + fmt.format(score) :
    fmt.format(score) + (game === "garden-gnome" ? " m" : "");
  let endpoint;
  const configured = globalThis.MINI_GAMES_RANKING_ENDPOINT;
  if (typeof configured === "string" && /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(configured.trim())) endpoint = configured.trim();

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
  const validScore = score => Number.isSafeInteger(score) && score > 0 && (game !== "board-games" || score <= 20);
  let round = null;
  let preferred = boards[0][0];
  let reflect = () => {};
  globalThis.MiniRank = Object.freeze({
    start(board) {
      if (!boardSet.has(board)) return;
      round = {board,eligible:true,automated:false,blocked:false};
      preferred = board;
    },
    clear() { round = null; },
    eligible(board) { return round?.board === board && round.eligible === true; },
    moveMode(board) { if (round && boardSet.has(board)) { round.board = board; preferred = board; } },
    assist() { if (round) {round.eligible=false;round.blocked=true;} },
    auto() { if (round && supportsBot) {round.eligible=false;round.automated=true;} },
    botCheckpoint(score) {
      if (!round?.automated || round.blocked || !validScore(score)) return;
      const key = "bot-best."+round.board;
      const previous = read(key);
      if (!validScore(previous) || score > previous) write(key,score);
      reflect();
    },
    select(board) { if (boardSet.has(board)) preferred = board; },
    finish(score) {
      const last = round;
      this.botCheckpoint(score);
      round = null;
      if (!last?.eligible || !validScore(score)) return;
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
      const url = new URL(endpoint);
      url.search = new URLSearchParams({...params,callback:cb,_:token});
      let done = false;
      const timer = setTimeout(() => finish(false),timeoutMs);
      function finish(ok,value) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        window.removeEventListener("message",receive);
        frame.remove();
        if (ok) resolve(value); else reject(new Error("ランキングに接続できませんでした。"));
      }
      function receive(event) {
        if (event.source !== frame.contentWindow || event.origin !== "null" || event.data?.token !== token) return;
        const value = event.data.value;
        if (value?.ok !== true || value.board !== params.board) {
          finish(false); return;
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
      await fetch(endpoint,{method:"POST",mode:"no-cors",credentials:"omit",referrerPolicy:"no-referrer",
        signal:controller.signal,headers:{"Content-Type":"text/plain;charset=UTF-8"},body:JSON.stringify(payload)});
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
      } catch {
        if (navigator.onLine === false) return false;
      }
    }
    return false;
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
      .mini-rank-dialog button:disabled { opacity:.55;cursor:default }
      .mini-rank-dialog:not([open]) { display:none }
    `);
    document.head.append(css);
    const d=element("dialog"); d.className="mini-rank-dialog"; d.setAttribute("aria-label","みんなのランキング");
    const row=element("div"); row.className="mini-rank-row";
    const heading=element("h2","🏆 みんなのランキング");
    const close=element("button","閉じる");close.type="button";close.className="mini-rank-btn";
    row.append(heading,close);
    const mode=element("select");mode.setAttribute("aria-label","ランキングの種目");
    for(const [board,label] of boards){const opt=element("option",label);opt.value=board;mode.append(opt);}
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
    const submit=element("button","この記録を登録");submit.className="mini-rank-btn";submit.type="submit";
    const privacy=element("small","登録するとニックネームと記録が公開されるよ。本名や個人情報は入れないでね。");
    const sentStatus=element("p");sentStatus.setAttribute("role","status");
    const owner = element("details");
    const botForm = element("form");
    const botKey = element("input");
    botKey.type="password";botKey.maxLength=64;botKey.autocomplete="off";
    botKey.placeholder="bot登録専用コード";botKey.setAttribute("aria-label","bot登録専用コード");
    botKey.required=true;
    const botRecord=element("p");
    const botSubmit=element("button","botとして登録");botSubmit.type="submit";botSubmit.className="mini-rank-btn";
    const botStatus=element("p");botStatus.setAttribute("role","status");
    botForm.append(botRecord,botKey,botSubmit,botStatus);
    owner.append(element("summary","管理者：AIの記録を登録"),botForm);
    form.append(nick,submit);
    d.append(row,mode,guide,refresh,mainStatus,list,record,form,privacy,sentStatus);
    if(supportsBot)d.append(owner);
    document.body.append(d);
    for(const type of ["keydown","keyup","pointerdown","pointerup","click","touchstart","touchend"]) {
      d.addEventListener(type,e=>e.stopPropagation());
    }
    close.addEventListener("click",()=>d.close());
    let reading=0,busy=false,opener;
    d.addEventListener("close",()=>{reading++;botKey.value="";owner.open=false;opener?.focus({preventScroll:true});});
    function renderRecord(){
      const score=read(mode.value);
      record.textContent=validScore(score)?"登録できる手動の自己ベスト："+formatScore(score):
        (game==="board-games"?"手動でCPUに勝つと記録を登録できるよ。":"手動で1回遊び終えると記録を登録できるよ。");
      submit.disabled=busy||!endpoint||!validScore(score);
      const botScore=read("bot-best."+mode.value);
      botRecord.textContent=validScore(botScore)?"AIの自己ベスト："+formatScore(botScore):
        (game==="2048"?"新しいゲームでAIを使い、ストップすると記録が出るよ。":"新しいゲームでAIを使って遊び終えると記録が出るよ。");
      botSubmit.disabled=busy||!endpoint||!validScore(botScore);
      refresh.disabled=!endpoint;
      mode.disabled=busy;
    }
    reflect=()=>{if(d.open)renderRecord();};
    async function load(){
      const turn=++reading, board=mode.value;
      list.replaceChildren();
      mainStatus.textContent=endpoint?"ランキングを読み込み中…":"共有ランキングはまだ接続されていません。";
      if(!endpoint)return;
      try{
        const reply=await jsonp({action:"list",board});
        if(turn!==reading)return;
        if(!Array.isArray(reply.entries))throw new Error();
        const entries=reply.entries.slice(0,50).filter(x=>typeof x?.name==="string"&&validScore(x?.score)&&Number.isSafeInteger(x?.rank)&&x.rank>0);
        mainStatus.textContent=entries.length?"":"まだ登録された記録がないよ。";
        for(const entry of entries){
          const li=element("li");
          li.append(element("span",String(entry.rank)+"位"),element("span",entry.name),element("b",formatScore(entry.score)));
          list.append(li);
        }
      }catch{
        if(turn===reading)mainStatus.textContent="ランキングを読み込めなかったよ。ネット接続を確かめて更新してね。";
      }
    }
    mode.addEventListener("change",()=>{sentStatus.textContent="";renderRecord();load();});
    refresh.addEventListener("click",load);
    form.addEventListener("submit",async e=>{
      e.preventDefault();
      const board=mode.value, score=read(board), name=nick.value.normalize("NFC").trim();
      if(!endpoint||busy||!validScore(score))return;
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
          if(d.open&&mode.value===board)load();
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
      if(!supportsBot||!endpoint||busy||!validScore(score)||!/^[0-9a-f]{64}$/.test(key)){
        botStatus.textContent="bot登録専用コードを確認してね。";return;
      }
      const storageKey="bot-submission."+board, prior=read(storageKey);
      if(prior?.score===score&&prior?.done){botStatus.textContent="この記録は登録済みだよ。";return;}
      const id=prior?.score===score&&/^[a-f0-9]{32}$/.test(prior?.id)?prior.id:randomId();
      const payload={action:"submitBot",board,id,name:"bot",score,key};
      write(storageKey,{id,score});
      busy=true;renderRecord();botStatus.textContent="登録を確認中…";
      try{
        await fireSubmission(payload);
        if(await verifyReceipt(payload)){
          write(storageKey,{id,score,done:true});
          botStatus.textContent="名前「bot」で登録したよ。";
          if(d.open&&mode.value===board)load();
        }else botStatus.textContent="登録を確認できなかったよ。専用コードとネット接続を確認してね。";
      }finally{busy=false;renderRecord();}
    });
    const slots=document.querySelectorAll("[data-mini-rank-slot]");
    for(const slot of slots){
      const button=element("button","🏆 ランキング");button.className="mini-rank-btn";button.type="button";
      button.setAttribute("aria-haspopup","dialog");
      button.addEventListener("click",e=>{
        e.stopPropagation();
        if(d.open)return;
        opener=button;
        if(!busy)mode.value=boardSet.has(slot.dataset.miniRankSlot)?slot.dataset.miniRankSlot:preferred;
        if(!busy)sentStatus.textContent="";
        renderRecord();d.showModal();load();
      });
      slot.append(button);
    }
    window.addEventListener("storage",e=>{if(e.key?.startsWith(SCORE_KEY))reflect();});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount,{once:true});else mount();
})();
