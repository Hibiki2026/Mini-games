'use strict';
if (!window.GameTutorial?.training && typeof window.openPuzzleOnline==='function') (() => {
  const by=id=>document.getElementById(id);
  const view=by('onlineRace'), status=by('raceStatus');
  const dirs=['left','right','up','down'];
  const keys={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'};
  const buttons=[...view.querySelectorAll('[data-race-dir]')];
  const boards=[by('raceMine'),by('raceOther')];
  const tiles=boards.map(board=>Array.from({length:16},()=>{
    const tile=document.createElement('div');
    tile.className='puzzle-race-tile';
    board.append(tile);
    return tile;
  }));
  let match=null,timer,swipe;
  const net=openPuzzleOnline('2048',{match:prepare,message,disconnect:reason=>result('対戦中断。'+reason)});
  function spawn(side,seed,turn){
    const empty=[];
    for(let i=0;i<16;i++)if(!side.board[i>>2][i&3])empty.push(i);
    if(!empty.length)return;
    const mix=n=>{n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);return (n^(n>>>16))>>>0;};
    const i=empty[Math.floor(mix(seed^Math.imul(turn+1,0x9e3779b9))/4294967296*empty.length)];
    side.board[i>>2][i&3]=mix(seed^Math.imul(turn+1,0x85ebca6b))%10===0?4:2;
  }
  function setup(seed){
    const side={board:Array.from({length:4},()=>[0,0,0,0]),score:0,moves:0,done:false};
    spawn(side,seed,0);
    spawn(side,seed,1);
    return side;
  }
  function paint(){
    match.players.forEach((side,index)=>{
      side.board.flat().forEach((value,i)=>{
        const tile=tiles[index][i];
        if(tile.dataset.value===String(value))return;
        tile.dataset.value=String(value);
        tile.textContent=value||'';
        tile.style.background=value?'hsl('+Math.max(15,195-Math.log2(value)*15)+' 62% 41%)':'';
      });
      by(index?'raceOtherScore':'raceMineScore').textContent=side.score.toLocaleString('ja-JP');
    });
  }
  function prepare(connection){
    if(auto.running)stopAuto('オンライン対戦のため停止しました。');
    by('modeSolo').click();
    by('soloView').hidden=true;
    view.hidden=false;
    document.body.classList.add('puzzle-race-active');
    by('raceOpponent').textContent=connection.opponent;
    by('racePath').textContent=connection.path==='direct'?'直接接続':'HTTPS中継';
    match={...connection,players:[setup(connection.seed),setup(connection.seed)],phase:'ready',deadline:0};
    status.textContent='対戦準備中…';
    by('raceTime').textContent='3:00';
    buttons.forEach(b=>b.disabled=true);
    paint();
    connection.send({type:'game_ready'});
  }
  function start(){
    if(match.phase!=='ready')return;
    match.phase='countdown';
    match.deadline=performance.now()+3000;
    timer=setInterval(tick,100);
    tick();
  }
  function tick(){
    const left=Math.max(0,match.deadline-performance.now());
    if(match.phase==='countdown'){
      if(left){status.textContent=Math.ceil(left/1000)+' 秒後にスタート';return;}
      match.phase='running';
      match.deadline+=180000;
      status.textContent='合体で得たスコアを競います';
      buttons.forEach(b=>b.disabled=false);
      boards[0].focus({preventScroll:true});
      return;
    }
    const sec=Math.ceil(left/1000);
    by('raceTime').textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
    if(left===0&&!match.players[0].done)finishLocal();
  }
  function apply(side,direction){
    const next=calculateMove(side.board,direction);
    if(!next.changed)return false;
    spawn({board:next.next},match.seed,side.moves+2);
    side.board=next.next;side.score+=next.gained;side.moves++;
    return true;
  }
  function play(direction){
    if(match?.phase!=='running'||performance.now()>=match.deadline)return;
    const mine=match.players[0];
    if(mine.done||!apply(mine,direction))return;
    match.send({type:'move',direction,turn:mine.moves});
    paint();
    if(!hasLegalMove(mine.board))finishLocal();
  }
  function finishLocal(){
    const mine=match.players[0];
    mine.done=true;
    match.send({type:'finish',turn:mine.moves});
    buttons.forEach(b=>b.disabled=true);
    status.textContent='あなたのプレイ終了。相手の結果を待っています…';
    compare();
  }
  function compare(){
    const [mine,other]=match.players;
    if(!mine.done||!other.done)return;
    const verdict=mine.score===other.score?'引き分け':mine.score>other.score?'勝利！':'敗北';
    result(verdict+'　'+mine.score.toLocaleString('ja-JP')+' 対 '+other.score.toLocaleString('ja-JP'));
  }
  function result(text){
    if(!match||match.phase==='ended')return;
    match.phase='ended';
    clearInterval(timer);
    buttons.forEach(b=>b.disabled=true);
    status.textContent=text;
  }
  function message(m){
    if(!match||match.phase==='ended')return;
    if(m.type==='game_ready'&&match.side===0&&match.phase==='ready'){
      match.send({type:'start'});
      start();
    }else if(m.type==='start'&&match.side===1){
      start();
    }else if(m.type==='move'&&['countdown','running'].includes(match.phase)&&dirs.includes(m.direction)){
      const other=match.players[1];
      if(!other.done&&m.turn===other.moves+1&&apply(other,m.direction))paint();
    }else if(m.type==='finish'&&match.phase==='running'&&m.turn===match.players[1].moves){
      match.players[1].done=true;
      compare();
    }
  }
  function leave(){
    if(match?.phase==='running'&&!confirm('対戦を終了しますか？'))return;
    clearInterval(timer);
    net.close();
    match=null;
    view.hidden=true;
    document.body.classList.remove('puzzle-race-active');
    by('soloView').hidden=false;
  }
  by('modeOnline').onclick=()=>{if(view.hidden)net.open();else view.scrollIntoView({block:'nearest'});};
  by('raceLeave').onclick=leave;
  for(const id of ['modeSolo','modeBattle']){
    by(id).addEventListener('click',event=>{if(match){event.stopImmediatePropagation();leave();}},true);
  }
  buttons.forEach(b=>b.onclick=()=>play(b.dataset.raceDir));
  window.addEventListener('keydown',event=>{
    if(!match||event.target.closest('dialog,input,textarea,select')||event.altKey||event.ctrlKey||event.metaKey)return;
    const direction=keys[event.key];
    if(!direction)return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if(!event.repeat)play(direction);
  },true);
  boards[0].onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    swipe=[e.pointerId,e.clientX,e.clientY];
    boards[0].setPointerCapture(e.pointerId);
  };
  boards[0].onpointercancel=()=>swipe=null;
  boards[0].onpointerup=e=>{
    if(!swipe||swipe[0]!==e.pointerId)return;
    const dx=e.clientX-swipe[1],dy=e.clientY-swipe[2];
    swipe=null;
    if(Math.max(Math.abs(dx),Math.abs(dy))<20)return;
    play(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up');
  };
})();
