'use strict';
(()=>{
  const R=Riichi,T=Table,fx=window.MahjongMotion,{tile}=Faces;
  const root=document.getElementById('game'), sheet=document.getElementById('sheet');
  const key='mini.mahjong.v1.', names=['あなた','凪','楓','蓮'], modes={1:'一局戦',4:'東風戦',8:'半荘戦'};
  const levels=['やさしい','ふつう','強い'];
  const labels={chi:'チー',pon:'ポン',kan:'カン',ankan:'暗カン',kakan:'加カン',ron:'ロン',tsumo:'ツモ',reach:'リーチ'};
  const number=n=>n.toLocaleString('ja-JP');
  const read=(id,fallback)=>{try{return JSON.parse(localStorage.getItem(key+id))??fallback;}catch{return fallback;}};
  function save(id,data){try{localStorage.setItem(key+id,JSON.stringify(data));return true;}catch{return false;}}
  const pref={length:4,level:1,speed:1,effects:true,audio:true,hints:true,calls:true,...read('settings',{})};
  let g=null,resume=read('match',null),timer,chosen=-1,reach=false,options=[],hint=-1,analysis=[],audio;
  let reveal=null;
  let tutorial=0,failure=false,modal='',guard=0;
  const svg=path=>`<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
  const icons={
    settings:svg('M3 7h6m4 0h8M3 17h10m4 0h4M13 7a2 2 0 1 1-4 0a2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0a2 2 0 1 1 4 0'),
    go:svg('M5 12h14m-6-6 6 6-6 6'),book:svg('M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14'),
    play:svg('M6 4v16l13-8z'),pause:svg('M8 5v14M16 5v14'),close:svg('M5 5l14 14M5 19 19 5'),
    help:svg('M9 9a3 3 0 1 1 4 2.8q-1 .4-1 2.2m0 3v.2M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0')
  };
  const btn=(id,label,cls='',extra='')=>`<button type="button" data-do="${id}" class="${cls}" ${extra}>${label}</button>`;
  const tiles=a=>a.map(t=>tile(t)).join('');
  const wind=i=>R.name(T.seat(g,i));
  const roundName=m=>R.name(T.round(m))+['一','二','三','四'][m.round%4]+'局';
  const segment=(id,labels,keys,current)=>`<div class="segment">${labels.map((s,i)=>btn(id+'-'+keys[i],s,keys[i]===current?'on':'','aria-pressed="'+(keys[i]===current)+'"')).join('')}</div>`;
  function clickSound(heavy=false){
    if(!pref.audio)return;
    try{
      audio??=new (window.AudioContext||window.webkitAudioContext)();
      if(audio.state==='suspended')audio.resume();
      const length=heavy?.09:.042, buf=audio.createBuffer(1,Math.floor(audio.sampleRate*length),audio.sampleRate);
      const wave=buf.getChannelData(0);
      for(let i=0;i<wave.length;i++){
        const t=i/audio.sampleRate;
        wave[i]=(.16*Math.sin(t*(heavy?3700:7100))+.28*(Math.random()-.5))*Math.exp(-t*(heavy?62:135));
      }
      const tap=audio.createBufferSource();tap.buffer=buf;tap.connect(audio.destination);tap.start();
    }catch{}
  }
  function motion(){
    const active=!!fx?.enabled(pref);
    document.body.classList.toggle('quiet',!active);
    return active;
  }
  function home(){
    clearTimeout(timer);fx?.clear();motion();g=null;
    root.innerHTML=`<section class="lobby">
      <div class="scene"><img src="cover.svg" alt="四人リーチ麻雀"></div>
      <section class="menu">
        <div class="menuTop"><h1>対局設定</h1>${btn('settings',icons.settings+'設定','sub')}</div>
        <div><h3>対局の長さ</h3>${segment('length',Object.values(modes),[1,4,8],pref.length)}
        <p>${{1:'一局だけの短期決戦。流局でも終了します。',4:'東一局から東四局まで。親が一周します。',8:'東場と南場の二周。じっくり勝負できます。'}[pref.length]}</p></div>
        <div><h3>CPUの強さ</h3>${segment('level',levels,[0,1,2],pref.level)}</div>
        <div class="startBtns">
        ${resume?btn('resume','続きから　'+roundName(resume)+'　'+number(resume.points[0])+'点','primary'):''}
        ${btn('new',(resume?'新しく始める':'対局開始')+icons.go,resume?'outline':'primary')}
        </div>
        <div class="menuLinks">${btn('tutorial',icons.play+'練習する','link')}${btn('guide',icons.book+'遊び方・役','link')}</div>
      </section>
    </section>`;
  }
  function saveMatch(){
    resume=g.end?.done?null:g;
    failure=!save('match',resume);
  }
  function run(match,fresh=true){
    g=match;hint=-1;guard=0;step(fresh?{deal:true}:null);
  }
  // Capture geometry before the renderer replaces the previous turn's DOM.
  function advance(action,manual){
    const frame=motion()?fx.capture(g,action,chosen):null;
    if(g.phase==='act')T.act(g,action);else T.reply(g,action);
    if(manual||g.phase==='reply'||g.end||g.last===null)clickSound(true);
    step(frame);
  }
  function step(frame=null){
    chosen=-1;reach=false;hint=-1;analysis=[];
    saveMatch();options=[];
    if(g.phase==='act'&&g.turn===0){
      options=T.acts(g);
      if(!g.p[0].reach)analysis=T.choices(g,1);
    }else if(g.phase==='reply')options=T.prompt(g,pref.calls);
    if(!frame)fx?.clear();
    drawBoard();
    if(g.end){
      fx?.clear();
      const e=g.end;
      if(frame&&e.win&&motion()){
        const who=names[e.i],title=e.from===null?'ツモ':'ロン';
        celebrate({who,round:roundName(g),title,t:e.t,limit:e.win.limit,
          points:number(e.paid),big:e.win.han>=5||!!e.win.limit},result);
      }else result();
      return;
    }
    const hold=frame&&motion()?fx.play(frame,g,names,labels,roundName(g),pref):0;
    schedule(hold);
  }
  function auto(){
    if(g.phase==='reply')return !options.length;
    return g.turn!==0||g.p[0].reach&&options.length===1;
  }
  function schedule(hold=0){
    clearTimeout(timer);
    if(!g||g.end||sheet.open||document.hidden||!auto())return;
    const delay=(g.phase==='reply'?g.last.reach||g.last.rob?810:365:g.log?.type&&g.log.type!=='discard'?530:285);
    timer=setTimeout(()=>{
      if(!g||sheet.open||document.hidden)return;
      advance(g.phase==='act'?T.cpu(g):null,false);
    },Math.max(hold,delay/pref.speed));
  }
  function river(i){
    const r=g.p[i].river,rows=r.filter(v=>!v.taken);
    return `<div class="river r${i}">${rows.map(v=>tile(v.t,(v.reach?'declared ':'')+(v===r.at(-1)&&g.last?.from===i&&!g.last.rob?'recent':''))).join('')}</div>`;
  }
  function melds(p){
    return p.melds.map(m=>`<span class="set">${m.tiles.map((t,j)=>tile(m.type==='ankan'&&(j===0||j===3)?-1:t,m.got===t&&m.tiles.indexOf(t)===j?'taken':'')).join('')}</span>`).join('');
  }
  function tag(i){
    const p=g.p[i],active=i===g.turn&&!g.end;
    return `<div class="tag ${active?'active':''}"><b class="${i===g.dealer?'dealer':''}">${wind(i)}</b>
     <span>${names[i]}</span><strong>${number(g.points[i])}</strong>${p.reach?'<em>立直</em>':''}</div>`;
  }
  function enemy(i){
    const p=g.p[i],a=Array(p.hand.length).fill(-1);
    return `<section class="seat seat${i}"><div class="rack">${tiles(a)}${melds(p)}</div>${tag(i)}</section>`;
  }
  function drawBoard(){
    const turn=g.turn,log=g.log;
    const action=!motion()&&log&&labels[log.type]&&(g.phase==='reply'||!g.last);
    root.innerHTML=`<div class="table">
      <header class="toolbar">
        <span class="mode">${modes[g.length]}<small>${levels[g.level]}</small></span>
        <span class="dora">ドラ ${tiles(T.indicators(g).map(R.dora))}</span>
        <div class="tools">
        ${btn('calls',pref.calls?'鳴きあり':'鳴きなし',pref.calls?'':'muted')}
        ${btn('speed',pref.speed+'倍速')}
        ${btn('guide',icons.book,'','aria-label="遊び方と役"')}
        ${btn('pause',icons.pause,'','aria-label="一時停止"')}
        </div></header>
      <div class="felt">
        <div class="border"></div>
        ${[1,2,3].map(enemy).join('')}
        <div class="center t${turn}">
          <strong>${roundName(g)}</strong>
          <div>残り <b>${g.wall.length}</b> 枚</div>
          <small>${g.honba}本場　供託${g.pot}</small>
          ${g.p.map((p,i)=>p.reach?`<i class="stick stick${i}" aria-hidden="true"></i>`:'').join('')}
        </div>
        ${[0,1,2,3].map(river).join('')}
        <div class="self">${tag(0)}<div class="mysets">${melds(g.p[0])}</div></div>
        ${action?`<div class="callout">${names[log.i]}　${labels[log.type]}</div>`:''}
      </div>
      <div class="panel" id="panel"></div>
    </div>`;
    refreshPanel();
  }
  function refreshPanel(){
    const p=g.p[0],my=g.turn===0&&g.phase==='act'&&!g.end;
    const responding=g.phase==='reply'&&options.length;
    const allowed=options.filter(a=>a.type===(reach?'reach':'discard')).map(a=>a.t);
    const t=p.hand[chosen],canReach=options.some(a=>a.type==='reach');
    let help='',actions='';
    const pick=analysis.find(a=>a.t===t);
    if(responding){
      help=names[g.last.from]+(g.last.rob?'の加カン ':'の捨て牌 ')+tile(g.last.t);
      actions=options.map((o,k)=>btn('opt-'+k,labels[o.type]+(o.type==='chi'?tiles(o.use):''),o.win?'win':'claim')).join('')+btn('pass','パス');
    }else if(my&&!auto()){
      const waits=pick?.w;
      if(reach)help='光る牌を切ってリーチ';
      else if(p.reach)help='リーチ中';
      else if(pick)help=R.name(t)+' をもう一度タップで捨てる';
      else if(hint>=0)help='おすすめは '+R.name(hint)+' 切り';
      else help=g.drawn===null?'手牌を1枚捨てよう':'捨てる牌を選んでください';
      if(waits?.length){
        const blocked=T.furiten(p,waits)||waits.includes(t);
        help=(blocked?'フリテン':'待ち')+' '+(waits.length<=6?tiles(waits):waits.length+'種')+' '+pick.live+'枚';
      }else if(pref.hints&&pick)help=R.name(t)+' 切りで '+(pick.s===0?'待ちなし':pick.s+'シャンテン');
      if(reach)actions=btn('cancel','取消');
      else{
        actions=options.map((o,k)=>['discard','reach'].includes(o.type)?'':btn('opt-'+k,labels[o.type]+(o.win?'':tile(o.t)),o.win?'win':'claim')).join('');
        if(canReach)actions+=btn('reach','リーチ','win');
        if(pref.hints&&!p.reach)actions+=btn('hint','ヒント','hintbtn');
      }
      if(chosen>=0&&allowed.includes(t))actions+=btn('confirm',reach?'立直宣言':R.name(t)+'を切る','confirm');
    }else if(g.end)help='対局結果';
    else if(g.phase==='reply')help=names[g.last.from]+'　'+(g.last.rob?'加カン':'打')+' '+tile(g.last.t);
    else help=g.turn===0?'リーチ中　自動でツモ切り':names[g.turn]+' の番';
    if(!my&&!responding&&!g.end&&pref.hints){
      const s=R.shanten(p.hand,p.melds.length);
      if(!s){
        const w=R.waits(p.hand,p.melds);
        if(w.length)actions='<span class="status">'+(T.furiten(p,w)?'フリテン':'待ち')+' '+(w.length<=6?tiles(w):w.length+'種')+'</span>';
      }else if(s>0)actions='<span class="status">'+s+'シャンテン</span>';
    }
    document.getElementById('panel').innerHTML=`
      <div class="choice ${responding?'respond':''}"><span class="help" role="status">${help}</span><div class="actions">${actions}</div></div>
      <div class="hand">${p.hand.map((v,j)=>{
        const legal=my&&allowed.includes(v)&&!auto();
        const drawn=my&&g.drawn!==null&&j===p.hand.length-1;
        return btn('tile-'+j,tile(v),'piece'+(drawn?' drawn':'')+(j===chosen?' chosen':'')+
          ((v===hint||reach&&legal)?' suggest':'')+(!legal&&my?' dim':''),legal?'':'disabled');
      }).join('')}</div>`;
  }
  function discard(j,force=false){
    if(g.turn!==0||g.phase!=='act'||auto())return;
    const t=g.p[0].hand[j],o=options.find(a=>a.t===t&&a.type===(reach?'reach':'discard'));
    if(!o)return;
    if(chosen!==j&&!force){chosen=j;hint=-1;refreshPanel();return;}
    move(o);
  }
  function move(a){
    clearTimeout(timer);
    guard=performance.now()+230;
    advance(a,true);
  }
  function popup(id,title,content,locked=false){
    clearTimeout(timer);fx?.clear();modal=id;
    sheet.className=id;
    sheet.innerHTML=`<div class="sheetTop"><h2>${title}</h2>${locked?'':btn('close',icons.close,'close','aria-label="閉じる"')}</div>${content}`;
    if(!sheet.open)sheet.showModal();
    sheet.scrollTop=0;
  }
  function close(){
    sheet.close();modal='';schedule();
  }
  function settings(){
    const row=(label,id)=>`<div class="setting">${label}${btn('toggle-'+id,pref[id]?'オン':'オフ',pref[id]?'yes':'','aria-pressed="'+pref[id]+'"')}</div>`;
    popup('settings',g?'一時停止':'設定',`
    <div class="settingsList">${row('演出','effects')}${row('効果音','audio')}${row('手牌のヒント','hints')}${row('鳴きの確認','calls')}</div>
    <h3>対局の速さ</h3>${segment('rate',['ゆっくり','標準','高速'],[.5,1,2],pref.speed)}
    ${g?`<p>${failure?'このブラウザでは途中保存ができません。':'対局はこのブラウザに自動保存されます。'}</p>
       ${btn('close','対局を再開','primary')}${btn('leave',failure?'対局を終了':'保存してタイトルへ','outline')}`:btn('close','決定','primary')}`);
  }
  function guide(){
    popup('guide','遊び方・役',`
      <p>自分の番に1枚引いて、1枚捨てます。手牌をタップして選び、同じ牌をもう一度タップすると捨てられます。</p>
      <div class="example">${[[0,1,2],[13,13,13],[18,19,20],[23,24,25],[33,33]].map(a=>'<div>'+tiles(a)+'</div>').join('')}</div>
      <p>基本の完成形は「3枚組を4つ＋同じ牌を2枚」。3枚組は同じ種類の連番か同じ牌3枚です。東・南・西・北・白・發・中は連番にできません。上がるには役が1つ以上必要です。</p>
      <h3>まずはこの3つ</h3>
      <dl>
       <dt>リーチ</dt><dd>鳴かずに、あと1枚で完成する形になったら、1,000点を出して宣言。ボタンを押し、光る牌から1枚切ります。</dd>
       <dt>断么九</dt><dd>2〜8の数牌だけで作ります。チーやポンをしてもOK。</dd>
       <dt>役牌</dt><dd>白・發・中・場の風・自分の風のどれかを3枚以上そろえます。</dd>
      </dl>
      <details><summary>チー・ポン・カンと上がり方</summary>
        <p>左の人の捨て牌で連番を作るのがチー、誰かの捨て牌と自分の2枚で同じ牌3枚を作るのがポンです。4枚そろえるカンでは、ドラが増え、補充牌を1枚引きます。鳴くと暗カン以外はリーチできません。鳴きなしでもロンの確認は出ます。</p>
        <p>自分で引いて完成したらツモ、相手の捨て牌で完成したらロン。待ち牌のどれかを以前に捨てているとフリテンで、ツモでしか上がれません。ロンの見送り後も次の自分のツモまで、リーチ後はその局が終わるまでフリテンです。</p>
        <p>シャンテン数はテンパイまでの目安です。待ちの枚数は手牌と場に見えている牌から数えた最大残り枚数です。卓の上部には実際のドラを表示します。ドラだけでは上がれません。</p>
      </details>
      <details><summary>役一覧と翻数</summary>
        <p>☆は門前のみ。＊は鳴くと1翻下がります。</p>
        <dl>
        <dt>1翻</dt><dd>立直☆・一発☆・門前清自摸和☆・平和☆・一盃口☆・断么九・役牌・海底摸月・河底撈魚・嶺上開花・槍槓</dd>
        <dt>2翻</dt><dd>ダブル立直☆・七対子☆・対々和・三暗刻・三槓子・三色同刻・混老頭・小三元・三色同順＊・一気通貫＊・混全帯么九＊</dd>
        <dt>3翻</dt><dd>二盃口☆・混一色＊・純全帯么九＊</dd>
        <dt>6翻</dt><dd>清一色＊</dd>
        <dt>役満</dt><dd>天和・地和・国士無双・四暗刻・大三元・字一色・緑一色・清老頭・九蓮宝燈・四槓子・小四喜・大四喜</dd></dl>
      </details>
      <details><summary>この卓のルール</summary>
        <p>25,000点持ち。喰いタン・後付け・一発・裏ドラあり。赤牌なし。ロンは頭ハネ。カンドラは即時に増え、カンは合計4回まで。リーチ後のカン、途中流局、流し満貫、責任払いはありません。複合役満・数え役満あり。</p>
        <p>流局はノーテン罰符が合計3,000点。東風・半荘は親の上がりかテンパイで連荘、オーラスの親がトップなら終了。マイナス点で終了。終局時の供託は首位に渡し、同点の場合は起家に近い順です。</p>
      </details>
      ${btn('tutorial','手牌を使って練習','primary')}`);
  }
  const demo=[0,1,2,11,12,13,20,21,22,24,25,31,31,29];
  function train(n=0){
    tutorial=n;
    const instruction=[
      'あと1枚で完成する形にできます。「リーチ」を押しましょう。',
      '光っている「西」をタップして選びましょう。',
      '「西」をもう一度タップして捨てましょう。',
      '相手が待ち牌の「九索」を捨てました。「ロン」を押しましょう。',
      '上がり！　3枚組が4つと白のペアができました。'
    ];
    const h=n<3?demo:n===4?demo.slice(0,13).concat(26):demo.slice(0,13);
    popup('tutorial',n===4?'練習完了':'打牌とリーチの練習',`
      <div class="dots">${[0,1,2,3,4].map(j=>'<i class="'+(j<=n?'lit':'')+'"></i>').join('')}</div>
      <p class="instruction">${instruction[n]}</p>
      <div class="example practice">${h.map((t,j)=>j===13&&n>0&&n<3?btn('demo',tile(t),'piece suggest'+(n===2?' chosen':'')):tile(t,n===4&&j===13?'recent':'')).join('')}</div>
      ${n===0?'<p>「西」を切って、七索・八索に '+tile(23)+' 六索か '+tile(26)+' 九索が加われば完成です。</p>'+btn('demo','リーチ','win'):
        n<3?'<p>実戦でも、リーチを押すと捨てられる牌が光ります。</p>':
        n===3?'<p>相手の捨て牌　'+tile(26)+'</p>'+btn('demo','ロン','win'):
        btn('close',g?'対局に戻る':'タイトルへ','primary')}
      ${n<4?btn('close','スキップ','link'):''}`);
  }
  // Scores and the save are already settled. This interlude is presentation only.
  function celebrate(info,done){
    clearTimeout(timer);fx.clear();
    modal='finish';
    sheet.className='finish';
    sheet.innerHTML=fx.victory(info,pref);
    if(!sheet.open)sheet.showModal();
    sheet.scrollTop=0;
    sheet.querySelector('button').focus({preventScroll:true});
    reveal=done;
    timer=setTimeout(finishScene,fx.duration(info,pref));
  }
  function finishScene(){
    if(!reveal)return;
    clearTimeout(timer);
    const next=reveal;reveal=null;
    next();
    sheet.querySelector('button.primary,button.close')?.focus({preventScroll:true});
  }
  function result(){
    const {i,from,t,ready,repeat,done,win,paid,sticks,leftover,delta}=g.end;
    const p=g.p[i],order=T.rank(g);
    const hand=win?(from===null?T.without(p.hand,t):p.hand):[];
    const heading=win?(names[i]+'の'+(from===null?'ツモ':'ロン')):'流局';
    const info=win?`
      <div class="total"><span>${number(paid)}</span><small> 点${sticks?' ＋ 供託 '+number(sticks):''}</small></div>
      <div class="example resultHand">${tiles(hand)} ${tile(t,'recent')}${melds(p)}</div>
      <div class="yaku">${win.y.map(([s,n])=>'<span>'+s+(win.yakuman?'':' '+n+'翻')+'</span>').join('')}</div>
      <p>${win.yakuman?'':win.fu+'符 '+win.han+'翻 '}${win.limit}　${from===null?'ツモ和了':names[from]+'からロン'}</p>
      <div class="bonus">ドラ ${tiles(T.indicators(g).map(R.dora))}${p.reach?'　裏ドラ '+tiles(T.indicators(g,true).map(R.dora)):''}</div>`:
      '<p>テンパイ　'+(names.filter((_,j)=>ready[j]).join('・')||'なし')+'</p>';
    popup('result',roundName(g)+'　'+heading,`
      ${info}
      <h3>${done?'最終順位　あなたは '+(order.indexOf(0)+1)+'位':repeat?'親が連荘します':'次の親は '+names[(g.dealer+1)%4]}</h3>
      <ol>${order.map((j,k)=>`<li class="${j===0?'mine':''}"><b>${k+1}位</b><span>${names[j]}</span><strong>${number(g.points[j])}</strong>
        <em class="${delta[j]<0?'neg':''}">${delta[j]>0?'+':''}${number(delta[j])}</em></li>`).join('')}</ol>
      ${leftover?'<p>残りの供託 '+number(leftover)+'点は首位に加算しました。</p>':''}
      ${btn(done?'again':'next',done?'もう一度対局':'次の局へ','primary')}
      ${btn('leave',done?'タイトルへ':'保存してタイトルへ','link')}`,true);
    if(motion())fx.results(sheet,g,pref);
  }
  function dispatch(e){
    const b=e.target.closest('button[data-do]');
    if(!b||b.disabled)return;
    const [cmd,x]=b.dataset.do.split('-');
    if(performance.now()<guard&&['opt','pass','confirm','tile'].includes(cmd))return;
    clickSound();
    switch(cmd){
      case 'length':case 'level':pref[cmd]=Number(x);save('settings',pref);home();return;
      case 'settings':case 'pause':settings();return;
      case 'guide':guide();return;
      case 'tutorial':train();return;
      case 'skip':finishScene();return;
      case 'demo':
        if(tutorial===3&&motion())celebrate({who:names[0],round:'練習',title:'ロン',t:26},()=>train(4));
        else train(tutorial+1);
        return;
      case 'rate':case 'toggle':
        if(cmd==='rate')pref.speed=Number(x);else pref[x]=!pref[x];
        save('settings',pref);motion();settings();return;
      case 'calls':case 'speed':
        if(cmd==='calls')pref.calls=!pref.calls;
        else pref.speed=pref.speed===2?.5:pref.speed*2;
        save('settings',pref);chosen=-1;reach=false;step();return;
      case 'close':close();if(g&&!g.end)step();return;
      case 'new':
        if(resume){popup('verify','新しく始めますか？','<p>保存中の対局は、新しい対局で上書きされます。</p>'+btn('start','新しく始める','primary')+btn('close','キャンセル','link'));return;}
        run(T.start(pref.length,pref.level));return;
      case 'resume':run(resume,false);return;
      case 'start':close();run(T.start(pref.length,pref.level));return;
      case 'again':close();run(T.start(g.length,g.level));return;
      case 'next':close();T.next(g);step({deal:true});return;
      case 'leave':close();home();return;
      case 'pass':move(null);return;
      case 'opt':move(options[Number(x)]);return;
      case 'tile':discard(Number(x));return;
      case 'confirm':discard(chosen,true);return;
      case 'reach':case 'cancel':reach=cmd==='reach';chosen=-1;hint=-1;refreshPanel();return;
      case 'hint':hint=analysis[0]?.t??-1;chosen=-1;refreshPanel();return;
    }
  }
  root.addEventListener('click',dispatch);sheet.addEventListener('click',dispatch);
  sheet.addEventListener('cancel',e=>{
    e.preventDefault();
    if(reveal)finishScene();
    else if(modal!=='result'){close();if(g)step();}
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){clearTimeout(timer);fx?.clear();finishScene();}
    else schedule();
  });
  window.GameTutorial={open(){if(!reveal&&modal!=='result')train();}};
  home();
})();
