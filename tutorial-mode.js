// Loaded before game scripts. The actual game runs in a disposable frame only
// after the player chooses to practise. Never swap or restore a real save.
(() => {
  'use strict';
  const frame = window.frameElement;
  const game = document.currentScript.dataset.game;
  const training = !!frame?.dataset.practiceFor && parent.GameTutorial?.frame === frame;
  // All coordinates refer to the fingertip, including when the hand is mirrored.
  const fingerArt = `<g stroke="#10293f" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
    <path fill="#fffdf2" d="M-4 24V5a4 4 0 0 1 8 0v12q5-4 8 1 6-3 8 2 7-1 7 6v5q0 6-5 12H2L-12 28q-4-6 1-7 3-1 7 3Z"/>
    <path fill="none" d="M4 16v6m8-4v6m8-4v6"/>
    <path fill="#53ebcf" d="M1 42h23v8H1Z"/><path stroke="#fff" d="M5 46h3"/>
  </g>`;
  function makeCoach(){
    const host=document.createElement('aside');
    host.id='first-play';
    host.setAttribute('aria-hidden','true');
    const shadow=host.attachShadow({mode:'open'});
    shadow.innerHTML=`<style>
      :host{all:initial!important;position:fixed!important;inset:0!important;z-index:2147483645!important;pointer-events:none!important;user-select:none!important}
      *{pointer-events:none}
      [hidden]{display:none!important}
      .focus{position:absolute;border-radius:13px;border:3px solid #ffda58;box-shadow:0 0 0 2px #183448,0 0 0 5px #ffcc475c,0 0 17px 4px #ffcf49a3;box-sizing:border-box}
      .focus:after,.contact:after{content:"";position:absolute;inset:-5px;border:3px solid #fff4aa;border-radius:inherit;animation:glow 2.35s ease-out infinite}
      .route{position:absolute;left:0;top:0;width:1px;height:1px;overflow:visible}
      .route path{fill:none;stroke-linecap:round;stroke-linejoin:round}
      .under{stroke:#07233ed4;stroke-width:8}
      .line{stroke:#81ffdf;stroke-width:4;stroke-dasharray:6 9}
      .contact{position:absolute;margin:-12px;width:18px;height:18px;border:3px solid white;border-radius:50%;background:#19cfa1;box-shadow:0 0 0 2px #102b44}
      .contact:after{border-color:#83ffdb;animation-duration:2s}
      .hand{position:absolute;width:0;height:0;opacity:1}
      .hand svg{position:absolute;left:-20px;top:0;width:56px;height:57px;transform-origin:20px 0;overflow:visible;filter:drop-shadow(1px 2px 2px #08213977)}
      @keyframes glow{0%,12%{opacity:1;transform:scale(1)}75%,100%{opacity:0;transform:scale(1.12,1.26)}}
      @media(prefers-reduced-motion:reduce){.focus:after,.contact:after{animation:none}}
      :host([data-input]) .hand,:host([data-input]) .contact{opacity:0!important}
      :host([data-input]) .route{opacity:.45}
    </style>
    <div class="focus" hidden></div>
    <svg class="route"><path class="under"/><path class="line"/><polygon stroke="#102b44" stroke-width="2" fill="#ffdb64" points="10,0 -9,-11 -6,0 -9,11"/></svg>
    <div class="contact" hidden></div>
    <div class="hand"><svg viewBox="-20 0 56 57">${fingerArt}</svg></div>`;
    const ring=shadow.querySelector('.focus'),hand=shadow.querySelector('.hand');
    const dot=shadow.querySelector('.contact'),tip=shadow.querySelector('polygon');
    const reduce=matchMedia('(prefers-reduced-motion:reduce)');
    let signature='',motion,previousTarget;
    function clear(){
      previousTarget=null;
      signature='';
      motion?.cancel();
      host.remove();
    }
    // Never synthesize a tap. Hide the demonstration while a player tries it.
    addEventListener('pointerdown',()=>host.setAttribute('data-input',''),true);
    for(const event of ['pointerup','pointercancel','blur'])addEventListener(event,()=>host.removeAttribute('data-input'),true);
    function show(target,path,kind='tap',step=''){
      const el=typeof target==='string'?document.querySelector(target):target;
      if(!el||el.closest('[hidden],[inert]')||el.disabled||document.hidden)return clear();
      let r=el.getBoundingClientRect();
      if(!r.width||!r.height||getComputedStyle(el).visibility==='hidden')return clear();
      if(el!==previousTarget){
        previousTarget=el;
        if((!path||el.matches('.piece')) && (r.bottom>innerHeight-6||r.top<6||r.right>innerWidth||r.left<0)){
          el.scrollIntoView({block:el.matches('.piece')?'nearest':'center',inline:'nearest',behavior:'instant'});
          r=el.getBoundingClientRect();
        }
      }
      const parent=document.querySelector('dialog[open]')||document.body;
      if(parent!==host.parentNode){parent.append(host);signature='';}
      // The origin can move when a game opens a modal dialog.
      const root=host.getBoundingClientRect();
      const [a,b,u=a,v=b,k=0]=path||[.5,.5];
      let x=r.left+a*r.width-root.left,y=r.top+b*r.height-root.top;
      const dx=(u-a)*r.width,dy=(v-b)*r.height,bend=k*r.width;
      if(![x,y,dx,dy,bend].every(Number.isFinite))return clear();
      const moving=Math.abs(dx)+Math.abs(dy)>1;
      const button=!path&&!el.matches('canvas,#board');
      const flipX=x+Math.max(dx,0)>root.width-40?-1:1;
      const flipY=y+Math.max(dy,0)>root.height-58?-1:1;
      if(button){
        x+=flipX*Math.min(r.width*.42,Math.max(0,r.width/2-9));
        y+=flipY*Math.max(0,r.height/2-7);
      }
      const next=[step,button,kind,reduce.matches,flipX,flipY,...[dx,dy,bend,r.width,r.height].map(Math.round)].join(':');
      const pos='left:'+x+'px;top:'+y+'px;';
      if(hand.style.left!==x+'px'||hand.style.top!==y+'px'){
        hand.style.cssText=dot.style.cssText=pos;
      }
      if(button){
        ring.style.left=r.left-root.left-4+'px';
        ring.style.top=r.top-root.top-4+'px';
      }
      // Follow moving objects without restarting the loop on every layout check.
      if(moving){
        const d='M'+x+' '+y+' q'+(dx/2+bend)+' '+dy/2+' '+dx+' '+dy;
        for(const p of shadow.querySelectorAll('.route path'))if(p.getAttribute('d')!==d)p.setAttribute('d',d);
        tip.setAttribute('transform','translate('+(x+dx)+' '+(y+dy)+') rotate('+Math.atan2(dy,dx-2*bend)*180/Math.PI+')');
      }
      if(signature===next)return;
      signature=next;
      host.dataset.step=step;
      host.dataset.action=moving?'drag':kind;
      motion?.cancel();
      ring.hidden=!button;
      ring.style.width=r.width+8+'px';ring.style.height=r.height+8+'px';
      if(!moving)for(const p of shadow.querySelectorAll('.route path'))p.removeAttribute('d');
      tip.style.display=moving?'':'none';
      dot.hidden=button;
      hand.firstElementChild.style.transform='scale('+flipX+','+flipY+') rotate(-16deg)';
      if(reduce.matches||!hand.animate)return;
      const hold=kind==='hold';
      const pose=(offset,t,scale=1,opacity=1,lift=0)=>({
        offset,opacity,transform:'translate3d('+(dx*t+2*t*(1-t)*bend)+'px,'+(dy*t-lift*flipY)+'px,0) scale('+scale+')'
      });
      const frames=[pose(0,0,1.14,0,10),pose(.10,0,1.1,1,6),pose(.19,0,.91)];
      if(moving){
        // Sample the same quadratic as the track. Pause before contact and release.
        for(let i=0;i<=16;i++){
          const p=i/16;
          frames.push(pose(.25+p*.47,p*p*(3-2*p),.94));
        }
      }
      const end=moving?.82:hold?.73:.47;
      frames.push(pose(end,1,.94),pose(end+.09,1,1.08,1,7),pose(.97,1,1.12,0,11),pose(1,1,1.12,0,11));
      motion=hand.animate(frames,{duration:moving?3800:hold?3300:2450,iterations:Infinity});
    }
    return {show,clear};
  }
  if (training) {
    // Each practice has its own empty store, shared only between the subpages
    // of that lesson (e.g. course selection and driving).
    const owner = parent.GameTutorial;
    for (const area of ['localStorage','sessionStorage']) {
      Object.defineProperty(window,area,{value:owner.store(area)});
    }
    const coach=makeCoach();
    let refresh;
    window.GameTutorial = {
      guide:coach.show,
      follow(read) {
        clearInterval(refresh);
        const update=()=>{
          if(document.hidden)return;
          const target=read();
          if(target)coach.show(...target);
          else coach.clear();
        };
        refresh=setInterval(update,220);
        update();
      },
      training:true,
      cue:(...args)=>owner.cue(...args),
      finish(){
        clearInterval(refresh);
        coach.clear();
        // Let WebKit finish dispatching the last touch before removing its iframe.
        setTimeout(()=>{if(owner.frame===frame)owner.finish();},140);
      },
      leave:()=>owner.close()
    };
    // The surrounding toolbar supplies one consistent skip control.
    const redundant={badminton:'#back','pin-bowling':'#skip','smart-ball':'#skip',
      'block-nuki-volley':'#trainingExit','table-tennis':'#tutorialSkip','homerun-sign':'#skipTutorial'};
    const selector=redundant[game];
    if(selector){
      const style=document.createElement('style');
      style.textContent=selector+'{display:none!important}';
      document.head.append(style);
    }
    document.documentElement.dataset.practice = 'on';
    return;
  }

  // [title, goal, three concrete actions, gesture]
  const catalog = {
    "badminton": ["逆を突け！バドミントン", "前と奥に打ち分けよう", "シャトルが光ったら短く上へ", "次は長く払って奥へ", "浮いた球でスマッシュ", "up"],
    "eight-ball": ["8 BALL / ビリヤード", "白球でカラーボールを狙おう", "白球から左へ引く", "点線が右を向いたら離す", "転がっている間に早送り", "left"],
    "rope-rush": ["ROPE RUSH / スイングフック", "ロープで次の輪へ飛ぼう", "画面を押し続ける", "前に振れたら離す", "もう一度押してつなぐ", "hold"],
    "smart-ball": ["十球スマートボール", "バネの強さを変えて穴を狙おう", "右下のバネを少し引く", "大きく引いて強くはじく", "光る穴を狙う", "down"],
    "pin-bowling": ["ピンで決めろ！ボウリング", "狙ったピンを倒そう", "ボールを奥に払う", "左右に動かして位置を決める", "カーブに挑戦", "up"],
    "homerun-sign": ["3D野球", "投げて、打ってみよう", "白い球から四角い枠へ線を引く", "速さと曲がり方を変える", "バットで打つ・バントする", "up"],
    "tricky-free-kick": ["フリーキック", "指で描いたコースに蹴ろう", "「練習」で基本・正面を選ぶ", "ボールからまっすぐ上へ", "弧を描いて曲げる", "curve"],
    "block-nuki-volley": ["ブロック抜きバレー", "ブロックを抜いて決めよう", "光ったらタップでジャンプ", "矢印をなぞって打つ", "フェイントとコースを練習", "up"],
    "table-tennis": ["卓球", "一球返して回転をかけよう", "球出しボタンを押す", "打てる位置で指を払う", "回転を変えてログを確認", "up"],
    "giri-slide": ["ギリ止めスライド", "わっかの真ん中で止めよう", "手前の物に触れる", "的の方向へ短く払う", "指を離して滑らせる", "up"],
    "quarry-rush": ["クォーリー・ラッシュ", "カーブを曲がって減速しよう", "走るコースを選ぶ", "加速したままハンドルを切る", "ブレーキで減速", "hold"],
    "crane-game": ["クレーンハブ", "狙った景品にアームを降ろそう", "「上から」で位置を見る", "矢印を長押しする", "景品の上で降ろす", "hold"],
    "shogi": ["将棋", "歩をひとマス進めよう", "先手で対局を始める", "自分の歩を選ぶ", "光ったマスをタップ", "tap"],
    "othello": ["オセロ", "相手の石をはさもう", "黒で対局を始める", "印のあるマスに置く", "次の番でもう一度はさむ", "tap"],
    "chess": ["チェス", "ポーンを前に動かそう", "白で対局を始める", "手前のポーンを選ぶ", "光ったマスをタップ", "tap"],
    "suika": ["Suika", "左右に果物を落とそう", "箱の左半分をタップ", "次の果物を待つ", "右側をタップ", "tap"],
    "collapse-tower": ["崩壊寸前タワー", "ブロックを2段重ねよう", "土台の真上まで待つ", "落とすボタンを押す", "次のブロックを重ねる", "tap"],
    "sway-fruit": ["横揺れフルーツ", "船の傾きを戻そう", "左へ動かして果物を落とす", "船の傾きを見る", "右にも落とす", "right"],
    "garden-gnome": ["Garden Gnome", "ノームを遠くへ飛ばそう", "下のボタンで振り始める", "緑の範囲で発射する", "空中でもう一度押す", "tap"],
    "pacman": ["Pacman", "迷路を進んで曲がろう", "START を押す", "進みたい方向へ払う", "曲がる方向へもう一度払う", "right"],
    "floppy2048": ["Floppy 2048", "タップで高さを合わせよう", "難易度を選ぶ", "タップで飛ぶ", "少し落ちてからもう一度", "tap"],
    "floppy-bird": ["Floppy Bird", "タップで高さを合わせよう", "スタートを押す", "すぐにタップして飛ぶ", "少し落ちてからもう一度", "tap"],
    "tetris": ["Tetris", "ブロックを狙って落とそう", "横に払って動かす", "タップで回す", "下に長く払って落とす", "down"],
    "block-blast": ["Block Blast", "ブロックを2つ置こう", "下のブロックを押さえる", "空いているマスへ運んで離す", "もう1つ置く", "up"],
    "2048": ["2048", "同じ数字を重ねよう", "盤面を上下左右に払う", "同じ数字を隣に並べる", "もう一度払って合体", "right"]
  };
  const isBoard = game==='board-games';
  let id = isBoard ? new URLSearchParams(location.search).get('game') : game;
  const embedded = frame?.closest('#stage,#hub-stage');
  const key = () => 'tutorial.hide.v2.'+id;
  function optedOut() {
    try {return localStorage.getItem(key())==='1';} catch {return false;}
  }
  function memory() {
    const values=new Map();
    const storage = {
      get length(){return values.size;},
      key(i){return Array.from(values.keys())[i]??null;},
      getItem(k){return values.get(String(k))??null;},
      setItem(k,v){values.set(String(k),String(v));},
      removeItem(k){values.delete(String(k));},
      clear(){values.clear();}
    };
    return new Proxy(storage,{
      get:(obj,k)=>k in obj ? obj[k] : values.get(k),
      set:(obj,k,v)=>{storage.setItem(k,v);return true;},
      deleteProperty:(obj,k)=>{storage.removeItem(k);return true;},
      ownKeys:()=>Array.from(values.keys()),
      getOwnPropertyDescriptor:(obj,k)=>values.has(k)?{enumerable:true,configurable:true,value:values.get(k)}:undefined
    });
  }
  let modal, panel, ui, sandbox, stores, previousFocus, timeout;
  let currentPhase = 'off';
  const node = key => ui.getElementById(key);
  const inputEvents=['click','pointerdown','pointerup','pointermove','touchstart','touchmove','touchend','mousedown','mouseup','keydown','keyup'];
  function build() {
    modal=document.createElement('dialog');
    modal.id='tutorial-room';
    modal.lang='ja';
    modal.setAttribute('aria-label','チュートリアルモード');
    const css=document.createElement('style');
    css.textContent=`
      #tutorial-room{all:initial!important;display:none!important}
      #tutorial-room[open]{display:block!important;position:fixed!important;inset:0!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;padding:0!important;margin:0!important;overflow:hidden!important;z-index:2147483647!important}
      #tutorial-room::backdrop{background:#050d19e0}
    `;
    document.head.append(css);
    panel=document.createElement('div');
    panel.style.cssText='all:initial;display:block;width:100%;height:100%';
    modal.append(panel);
    ui=panel.attachShadow({mode:'open'});
    ui.innerHTML=`
    <style>
      :host{color-scheme:dark}
      *{box-sizing:border-box}
      [hidden]{display:none!important}
      .room{--mint:#7af2cf;--line:#344960;--muted:#bfd0e1;position:relative;width:100%;height:100%;overflow:auto;overscroll-behavior:contain;display:flex;flex-direction:column;color:#f5faff;background:radial-gradient(ellipse at 50% 8%,#13516355,transparent 68%),#07121fe8;font:600 15px/1.45 system-ui,sans-serif;text-align:left;letter-spacing:normal;touch-action:pan-y}
      article{margin:auto;width:min(524px,100%);padding:18px 14px}
      .card{border:1px solid #425971;border-radius:24px;background:#101f32;overflow:hidden;box-shadow:0 16px 46px #0005}
      .head{display:flex;align-items:center;gap:10px;padding:22px 23px 19px;background:linear-gradient(115deg,#1a414b,#132b40)}
      .titles{flex:1;min-width:0}
      .eyebrow,.index{font-weight:850;color:var(--mint);font-size:13px;letter-spacing:.045em}
      .eyebrow::before{content:'';display:inline-block;width:8px;height:8px;background:currentColor;border-radius:50%;margin-right:7px}
      h2{font-size:clamp(20px,3.1vw,27px);line-height:1.27;letter-spacing:-.035em;margin:7px 0 0;text-wrap:balance}
      .name{font-size:13px;color:var(--muted);margin-top:6px}
      .body{padding:15px 23px 20px}
      ol{margin:0;padding:0;list-style:none;counter-reset:cue}
      li{display:flex;align-items:center;gap:13px;min-height:43px;border-bottom:1px solid #ffffff12;counter-increment:cue}
      li::before{content:counter(cue);color:#94ffe3;background:#1d3d49;font:bold 14px/26px system-ui;text-align:center;border-radius:9px;min-width:26px}
      .note{font-size:13px;color:#bed2ea;margin:12px 0 6px}
      .actions{display:flex;gap:10px}
      button,label{cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;min-height:44px}
      button{border-radius:12px;border:1px solid #4a647c;background:#21344a;color:#eff8ff;font:750 14px system-ui;padding:0 16px;white-space:nowrap}
      .actions button{min-height:51px;flex:2}
      .actions .primary{background:var(--mint);border-color:transparent;color:#072723;font-size:16px;flex:3}
      button:active{transform:scale(.98)}
      button:focus-visible,input:focus-visible{outline:3px solid #ffcb71;outline-offset:2px}
      label{display:flex;align-items:center;gap:9px;color:#ebf7ff;font-size:14px;margin:2px 0 9px}
      input{accent-color:#71f7d2;width:22px;height:22px;flex:none;margin:0}
      .error{color:#ffcf82;font-size:13px}
      .demo{width:78px;height:78px;background:#071d2c77;border-radius:20px;position:relative;flex-shrink:0;color:var(--mint);display:grid;place-items:center}
      svg{width:100%;height:100%}
      #gesture{fill:none;stroke:currentColor;stroke-width:3.5;stroke-dasharray:3 6;stroke-linecap:round}
      .demo svg{overflow:visible}
      #dot{transform-origin:0 0;animation:touch 3.8s infinite}
      #dot.pulse{animation-name:press}
      #dot circle{fill:#13ba9f;stroke:#fff;stroke-width:2}
      .primary{position:relative;box-shadow:0 0 14px #6fffd553}
      .primary:after{content:"";position:absolute;inset:-4px;border:2px solid #a4ffe5;border-radius:15px;animation:ready 2.6s ease-in-out infinite}
      @keyframes ready{0%,100%{opacity:.24}50%{opacity:1}}
      @keyframes touch{
        0%{opacity:0;transform:translateY(-4px)}
        12%,25%{opacity:1;transform:translate(0,0)}
        49%{transform:translate(var(--mx),var(--my));animation-timing-function:ease-out}
        72%,84%{opacity:1;transform:translate(var(--x),var(--y))}
        98%,100%{opacity:0;transform:translate(var(--x),calc(var(--y) - 4px))}
      }
      @keyframes press{0%,100%{transform:translateY(-8px) scale(1.08)}24%,56%{transform:scale(.89)}}
      @media(prefers-reduced-motion:reduce){#dot,.primary:after{animation:none}}
      @media(prefers-reduced-motion:no-preference){#progress{transition:width .55s ease}}
      .game{display:flex;flex-direction:column;flex:1;min-height:0;background:#07131f}
      .bar{flex:none;display:flex;align-items:center;gap:10px;padding:max(6px,env(safe-area-inset-top)) 12px 6px;border-bottom:1px solid var(--line);background:#112338}
      .solo .bar{padding-right:calc(105px + env(safe-area-inset-right))}
      .remember{margin:0 4px;gap:6px;font-size:12px;color:#d5e5ef}
      .remember input{width:19px;height:19px}
      @media(max-width:680px){.remember{display:none}}
      .prompt{flex:1;font-size:clamp(13px,1.6vw,16px);overflow-wrap:anywhere}
      .index{font-size:12px;display:block}
      .meter{height:3px;background:#193849}
      #progress{height:100%;background:var(--mint);width:0}
      #play{flex:1;min-height:0;position:relative}
      iframe{display:block;width:100%;height:100%;border:none;background:#07131f}
      #wait{position:absolute;left:0;top:0;right:0;bottom:0;display:grid;place-items:center;text-align:center;padding:14px;background:#091726;pointer-events:none}
      .solo article{padding-top:max(65px,env(safe-area-inset-top))}
      .done .demo svg,.done ol{display:none}
      .done .demo:after{content:'✓';font:bold 44px system-ui}
      @media(max-height:525px){.head{padding-block:12px}.body{padding-block:8px}.demo{width:58px;height:58px}li{min-height:32px}.note{margin:6px 0}.actions button{min-height:44px}label{margin:0}}
      @media(max-width:520px){.demo{width:58px;height:58px}.head,.body{padding-inline:15px}li{font-size:14px}.bar{padding-left:7px;gap:5px}.bar button{padding:0 8px;font-size:12px}.solo .bar{padding-right:98px}.index{font-size:10px}}
    </style>
    <div class="room">
      <article>
        <div class="card">
          <div class="head">
            <div class="titles"><div class="eyebrow">チュートリアルモード</div><h2></h2><div class="name"></div></div>
            <div class="demo" aria-hidden="true"><svg viewBox="0 0 78 78"><path id="gesture"/><path id="tip" fill="currentColor"/><g id="anchor"><g id="dot"><circle r="6"/><g transform="rotate(-18) scale(.58)">${fingerArt}</g></g></g></svg></div>
          </div>
          <div class="body">
            <ol><li></li><li></li><li></li></ol>
            <p class="note">練習中はセーブやランキングに影響しません。</p>
            <label><input id="hide" type="checkbox">次回から表示しない</label>
            <div class="error" role="status"></div>
            <div class="actions"><button id="skip" type="button">スキップ</button><button id="begin" class="primary" type="button">練習を始める</button></div>
          </div>
        </div>
      </article>
      <div class="game" hidden>
        <div class="bar"><div class="prompt" role="status" aria-live="polite" aria-atomic="true"><span class="index"></span><span id="hint"></span></div><label class="remember"><input type="checkbox" id="hidePlay">次回から表示しない</label><button id="leave" type="button">スキップ</button></div>
        <div class="meter"><div id="progress"></div></div>
        <div id="play"><div id="wait">練習を準備しています…</div></div>
      </div>
    </div>`;
    ui.querySelector('.room').classList.toggle('solo',!embedded);
    function preference(e) {
      node('hide').checked=node('hidePlay').checked=e.target.checked;
      try{
        if(node('hide').checked) localStorage.setItem(key(),'1');
        else localStorage.removeItem(key());
        ui.querySelector('.error').textContent='';
      } catch {
        node('hide').checked=node('hidePlay').checked=false;
        ui.querySelector('.error').textContent='このブラウザでは設定を保存できません。';
      }
    }
    node('hide').onchange=node('hidePlay').onchange=preference;
    node('begin').onclick=begin;
    node('leave').onclick=close;
    node('skip').onclick=close;
    modal.addEventListener('cancel',e=>{e.preventDefault();close();});
    for(const event of inputEvents) modal.addEventListener(event,e=>e.stopPropagation());
    document.body.append(modal);
  }
  function diagram(kind) {
    const [x,y,a,b,bend=0]=({left:[54,33,12,33],right:[12,33,54,33],up:[32,48,32,10],down:[32,10,32,48],curve:[23,49,28,10,41]})[kind]||[39,39,39,39];
    const dx=a-x,dy=b-y;
    const dot=node('dot');
    dot.classList.toggle('pulse',!dx&&!dy);
    dot.style.animationDuration=kind==='hold'?'3.5s':kind==='tap'?'2.45s':'3.8s';
    node('anchor').setAttribute('transform','translate('+x+' '+y+')');
    dot.style.setProperty('--x',dx+'px');dot.style.setProperty('--y',dy+'px');
    dot.style.setProperty('--mx',(dx+bend)/2+'px');dot.style.setProperty('--my',dy/2+'px');
    node('gesture').setAttribute('d',dx||dy?'M'+x+' '+y+'q'+(dx/2+bend)+' '+dy/2+' '+dx+' '+dy:'M39 19a20 20 0 1 1-.01 0');
    const tip=node('tip');
    tip.setAttribute('d',dx||dy?'M6 0L-7 -6V6Z':'');
    tip.setAttribute('transform','translate('+a+' '+b+') rotate('+Math.atan2(dy,dx-2*bend)*180/Math.PI+')');
  }
  function card(done) {
    const [name,goal,...actions]=catalog[id];
    ui.querySelector('.game').hidden=true;
    ui.querySelector('article').hidden=false;
    ui.querySelector('article').classList.toggle('done',done);
    ui.querySelector('.name').textContent=name;
    ui.querySelector('h2').textContent=done?'練習クリア！':goal;
    ui.querySelectorAll('li').forEach((li,i)=>li.textContent=actions[i]);
    diagram(actions[3]);
    node('skip').textContent=done?'もう一度':'スキップ';
    node('begin').textContent=done?'ゲームへ戻る':'練習を始める';
    node('skip').onclick=done?begin:close;
    node('begin').onclick=done?close:begin;
    ui.querySelector('.room').scrollTop=0;
    currentPhase=done?'complete':'intro';
  }
  function open(manual=true) {
    if(!Object.hasOwn(catalog,id)||!document.body||modal?.open)return;
    if(!manual && optedOut()) return;
    if(!modal)build();
    previousFocus=document.activeElement;
    node('hide').checked=node('hidePlay').checked=optedOut();
    card(false);
    if(document.pointerLockElement)document.exitPointerLock?.();
    modal.showModal();
    node('begin').focus({preventScroll:true});
  }
  // While the second game is visible, park only this game's draw callbacks.
  // Restore the original scheduler before releasing them. 2048 autoplay must
  // continue even when its board is behind a lesson or another game.
  let resume;
  function pauseRendering() {
    if(id==='2048' && window.is2048AutoRunning?.())return;
    const request=window.requestAnimationFrame,cancel=window.cancelAnimationFrame;
    const pending=new Map();
    let ticket=0;
    window.requestAnimationFrame=fn=>{pending.set(--ticket,fn);return ticket;};
    window.cancelAnimationFrame=n=>{if(!pending.delete(n))cancel.call(window,n);};
    resume=()=>{
      window.requestAnimationFrame=request;
      window.cancelAnimationFrame=cancel;
      for(const fn of pending.values())request.call(window,fn);
      pending.clear();
    };
  }
  function unload() {
    clearTimeout(timeout);
    const old=sandbox;
    sandbox=null;
    old?.remove();
    stores=null;
    resume?.();resume=null;
  }
  function close() {
    unload();
    currentPhase='off';
    if(!modal?.open)return;
    modal.close();
    if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});
    previousFocus=null;
  }
  function cue(text,index=0,total=0) {
    if(currentPhase!=='playing')return;
    const label=total?'練習　'+index+' / '+total:'チュートリアルモード';
    const counter=ui.querySelector('.index');
    if(counter.textContent!==label)counter.textContent=label;
    if(node('hint').textContent!==text)node('hint').textContent=text;
    const progress=total?Math.round((index-.5)/total*100)+'%':'0%';
    if(node('progress').style.width!==progress)node('progress').style.width=progress;
  }
  function finish() {
    if(currentPhase!=='playing')return;
    unload();
    card(true);
    node('begin').focus({preventScroll:true});
  }
  function begin() {
    if(sandbox)return;
    currentPhase='playing';
    pauseRendering();
    ui.querySelector('article').hidden=true;
    ui.querySelector('.game').hidden=false;
    node('wait').hidden=false;
    node('wait').textContent='練習を準備しています…';
    cue(catalog[id][2]);
    stores={localStorage:memory(),sessionStorage:memory()};
    const f=sandbox=document.createElement('iframe');
    f.dataset.practiceFor=id;
    f.title=catalog[id][0]+'の練習';
    const u=new URL(location.href);
    if(isBoard)u.searchParams.set('game',id);
    f.src=u.href;
    f.addEventListener('load',()=>{
      if(sandbox!==f)return;
      clearTimeout(timeout);
      if(!f.contentWindow.GameTutorial?.training){
        node('wait').textContent='練習を開けませんでした。スキップでゲームに戻れます。';
        return;
      }
      node('wait').hidden=true;
      f.focus({preventScroll:true});
    });
    timeout=setTimeout(()=>{node('wait').textContent='読み込みに時間がかかっています。スキップでゲームに戻れます。'},9000);
    node('play').append(f);
  }
  function selectBoard(next) {
    if(!isBoard||!Object.hasOwn(catalog,next)||next===id)return;
    close();id=next;
    open(false);
  }
  window.GameTutorial={training:false,open,close,selectBoard,cue,finish,get frame(){return sandbox;},store:area=>stores[area]};
  function ready() {
    if(isBoard&&!id) {
      const fallback=document.documentElement.dataset.reportGame;
      id=Object.keys(catalog).find(k=>catalog[k][0]===fallback);
    }
    // Existing practice buttons also enter the same isolated session.
    const manual={
      badminton:'#again','smart-ball':'#practice','pin-bowling':'[data-mode="tutorial"]',
      'block-nuki-volley':'#tutorialStart','table-tennis':'#tutorialOpen','homerun-sign':'#startTutorial',
      'deep-clean':'#showTutorial','demolition-master':'#practice-open'
    }[game];
    if(game==='demolition-master'){
      const hut=document.getElementById('practice-open');
      if(hut)hut.hidden=false;
    }
    if(manual)document.addEventListener('click',event=>{
      if(!event.target.closest(manual))return;
      event.stopImmediatePropagation();
      event.preventDefault();
      open();
    },true);
    // A race has a menu and several separate pages. Stay in the same visit.
    if(game==='quarry-rush' && document.referrer.startsWith(new URL('./',location.href).href))return;
    open(false);
  }
  addEventListener('DOMContentLoaded',ready,{once:true});
})();
