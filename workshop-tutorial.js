// Keep the native worksite markers. The practice toolbar, outside the game
// viewport, owns the instructions and exit control for every job.
(() => {
  'use strict';
  const mode=window.GameTutorial;
  if(!mode?.training)return;
  const root=document.documentElement;
  const marker='data-workshop-tutorial-target';
  const visible=selector=>selector&&Array.from(document.querySelectorAll(selector)).find(el=>
    el.getClientRects().length&&!el.closest('[hidden],[inert]')&&getComputedStyle(el).visibility!=='hidden');
  const tracks={
    road:[.36,.46,.55,.45],
    draw:[.23,.45,.71,.55],turn:[.41,.54,.65,.54]
  };
  const beacons={'first-dig':'.mine-practice-beacon','practice-broken':'.demolition-practice-beacon'};
  // Follow the existing world-space markers as the camera moves.
  function showStep(event,next,track){
    const show=(el,path,kind)=>mode.guide(el,path,kind,event);
    if(track){
      const path=track();
      return show(path&&visible('#view canvas'),path);
    }
    if(tracks[event])return show(visible('#view canvas'),tracks[event]);
    if(beacons[event])return show(visible(beacons[event]),[.5,.5],event==='first-dig'?'hold':'tap');
    if(event==='produce-plate'||event==='collect-plate'){
      const dot=visible('.gashan-guide-dot');
      return show(dot,[.5,1.34]);
    }
    if(event?.startsWith('scrap-')&&!next){
      const goal=document.querySelector('#goal-direction')?.textContent.split('へ')[0]||'';
      const d=(positive,negative)=>goal.includes(positive)?.34:goal.includes(negative)?-.34:0;
      const x=d('右','左'),y=d('下','上');
      if(x||y)return show(visible('#stick'),[.5,.5,.5+x,.5+y]);
    }
    if((event==='pick'||event==='deposit')&&!visible('#reticle.target')){
      const stick=visible('#joystick');
      if(stick)return show(stick,[.5,.5,.5,.14]);
    }
    show(next,null,event==='scrap-worked'?'hold':'tap');
  }
  let startTimer;
  if(document.querySelector('script[data-game="deep-clean"]')){
    startTimer=setInterval(()=>mode.guide(visible('#startBtn'),null,'tap','start'),250);
  }
  const help={
    'produce-plate':'「この缶」を拾って、「入れる場所」のプレス台に入れよう。',
    'collect-plate':'プレス台から出た「この板」に近づいて、拾おう。',
    'pick':'ゴミに近づいて、画面中央の照準を合わせて「作業」を押そう。',
    'deposit':'光る分別箱まで歩いて、もう一度「作業」を押そう。',
    'first-dig':'地面の光る印を押し続けよう。土がバッグに入れば成功！',
    'practice-broken':'小屋の光る部分をタップしよう。次の印も追って、全部崩そう。',
    'roadTool':'下の「道路」を選ぼう。練習用の資金で建てられるよ。',
    'road':'緑の丸から矢印までなぞろう。道路の線が緑になったら離すよ。',
    'house':'道路にぴったり接する空き地をタップしよう。',
    'draw':'画面中央の床を左から右へ大きくなぞってから、指を離そう。'
  };
  let lesson;
  function register(options){
    if(lesson)return lesson;
    clearInterval(startTimer);
    const {steps}=options;
    let index=0,marked=null,timer=0;
    function mark() {
      const selector=steps[index]?.target;
      const next=visible(selector);
      showStep(steps[index]?.event,next,steps[index]?.track);
      if(next===marked)return;
      marked?.removeAttribute(marker);
      marked=next;
      marked?.setAttribute(marker,'');
    }
    function paint(){
      const step=steps[index];
      root.dataset.workshopTutorialStep=step.event;
      root.setAttribute('data-workshop-tutorial-active','');
      mode.cue(help[step.event]||step.text,index+1,steps.length);
      clearInterval(timer);
      mark();
      timer=setInterval(mark,220);
    }
    function restart(){
      const event=options.startEvent?.();
      index=Math.max(0,steps.findIndex(step=>step.event===event));
      paint();
    }
    lesson={
      isStep:event=>steps[index]?.event===event,
      restart,
      signal(event){
        if(!lesson.isStep(event))return false;
        if(++index<steps.length)paint();
        else{
          clearInterval(timer);
          mark();
          mode.finish();
        }
        return true;
      }
    };
    restart();
    return lesson;
  }
  window.WorkshopTutorial=Object.freeze({register});
})();
