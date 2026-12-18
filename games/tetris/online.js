'use strict';
onlineTetris = (window.GameTutorial?.training || typeof window.openPuzzleOnline!=='function') ? null : (() => {
  const by=id=>document.getElementById(id);
  let match=null,countdown,lastSnapshot=0;
  const boardPattern=new RegExp('^[0-8]{'+(W*H)+'}$');
  const net=openPuzzleOnline('tetris',{match:prepare,message,disconnect:reason=>result(null,reason)});
  function prepare(connection){
    match={...connection,phase:'ready'};
    lastSnapshot=0;
    startGame('normal');
    paused=true;
    running=false;
    if(animationId)cancelAnimationFrame(animationId);
    document.body.classList.add('online-tetris');
    by('onlineOpponent').textContent=connection.opponent;
    by('cpuBoard').setAttribute('aria-label','相手の盤面');
    battleStatus('対戦準備中…');
    connection.send({type:'game_ready'});
  }
  function start(){
    if(match.phase!=='ready')return;
    match.phase='countdown';
    const limit=performance.now()+3000;
    function tick(){
      const left=Math.ceil((limit-performance.now())/1000);
      if(left>0){battleStatus(left+' 秒後にスタート');countdown=setTimeout(tick,150);return;}
      match.phase='running';
      battleStatus('対戦開始！ 2ライン以上でおじゃまを送れます');
      paused=false;
      running=true;
      lastTime=performance.now();
      animationId=requestAnimationFrame(loop);
      focusBoard();
      publish(true);
    }
    tick();
  }
  function random(){
    match.randomState=(Math.imul(match.randomState??match.seed,1664525)+1013904223)>>>0;
    return match.randomState/4294967296;
  }
  function publish(force=false,attack=0){
    if(match?.phase!=='running'||!battle)return;
    const now=performance.now();
    if(!force&&now-lastSnapshot<200)return;
    lastSnapshot=now;
    const tile=piece?[piece.color,piece.x,piece.y,piece.shape.map(r=>r.map(Number).join('')).join('/')]:null;
    match.send({type:'board',cells:board.flat().join(''),tile,lines,attack,waiting:Math.min(999,battle.pending[0])});
  }
  function snapshot(m){
    if(typeof m.cells!=='string'||!boardPattern.test(m.cells)||
      !Number.isSafeInteger(m.lines)||m.lines<battle.cpuLines||m.lines>100000||
      !Number.isSafeInteger(m.waiting)||m.waiting<0||m.waiting>999||
      ![0,1,2,4].includes(m.attack))return;
    const delta=m.lines-battle.cpuLines;
    if(m.attack>([0,0,1,2,4][Math.min(4,delta)]||0))return;
    battle.cpuBoard=Array.from({length:H},(_,r)=>[...m.cells.slice(r*W,(r+1)*W)].map(Number));
    battle.cpuLines=m.lines;
    battle.pending[1]=m.waiting;
    battle.pending[0]=Math.min(100,battle.pending[0]+m.attack);
    battle.cpuPiece=null;
    if(Array.isArray(m.tile)){
      const [color,x,y,mask]=m.tile;
      if(Number.isInteger(color)&&color>=1&&color<=7&&Number.isInteger(x)&&x>=-3&&x<W&&
         Number.isInteger(y)&&y>=-4&&y<H&&typeof mask==='string'&&/^[01]{1,4}(\/[01]{1,4}){0,3}$/.test(mask)){
        battle.cpuPiece={color,x,y,shape:mask.split('/').map(row=>[...row].map(Number))};
      }
    }
    updateBattleStats();
    draw();
  }
  function decide(winner){
    if(!match||match.side!==0||match.phase!=='running')return;
    match.send({type:'result',winner});
    result(winner);
  }
  function out(){
    if(match?.phase!=='running'||match.out)return;
    match.out=true;
    running=false;
    if(match.side===0)decide(1);
    else {
      battleStatus('あなたの盤面が埋まりました。結果を待っています…');
      match.send({type:'out'});
    }
  }
  function result(winner,reason){
    if(!match||match.phase==='ended')return;
    match.phase='ended';
    clearTimeout(countdown);
    running=false;
    gameOver=true;
    const label=winner===null?'対戦中断':winner===match.side?'勝ち！':'負け';
    battleStatus(reason||label);
    by('overlayTitle').textContent=label;
    by('overlayResume').textContent='メニューへ';
    by('overlayResume').onclick=backToMenu;
    by('overlayRestart').hidden=true;
    by('overlay').classList.add('show');
    draw();
  }
  function message(m){
    if(!match)return;
    if(m.type==='game_ready'&&match.side===0&&match.phase==='ready'){match.send({type:'start'});start();}
    else if(m.type==='start'&&match.side===1)start();
    else if(match.phase==='running'){
      if(m.type==='board')snapshot(m);
      else if(m.type==='out')decide(0);
      else if(m.type==='result'&&match.side===1&&[0,1].includes(m.winner))result(m.winner);
    }
  }
  function leave(){
    const phase=match?.phase;
    if((phase==='running'||phase==='countdown')&&!confirm('対戦を終了しますか？'))return false;
    match=null;
    clearTimeout(countdown);
    net.close();
    document.body.classList.remove('online-tetris');
    by('cpuBoard').setAttribute('aria-label','AIの盤面');
    return true;
  }
  by('openOnlineTetris').onclick=net.open;
  return {get active(){return !!match;},get playable(){return match?.phase==='running'&&!match.out;},publish,random,out,leave};
})();
