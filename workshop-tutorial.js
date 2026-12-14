// Keep the native worksite markers. The practice toolbar, outside the game
// viewport, owns the instructions and exit control for every job.
(() => {
  'use strict';
  const mode=window.GameTutorial;
  if(!mode?.training)return;
  const root=document.documentElement;
  const marker='data-workshop-tutorial-target';
  const style=document.createElement('style');
  style.textContent=`
    [${marker}]{outline:3px solid #bcff84!important;outline-offset:2px!important;box-shadow:0 0 0 6px #32e79877!important}
    @media(prefers-reduced-motion:no-preference){[${marker}]{animation:practice-mark .94s ease-in-out infinite alternate}@keyframes practice-mark{to{outline-color:#ffed83;box-shadow:0 0 0 5px #89ff4820}}}
  `;
  document.head.append(style);
  const help={
    'produce-plate':'「この缶」を拾って、「入れる場所」のプレス台に入れよう。',
    'collect-plate':'プレス台から出た「この板」に近づいて、拾おう。',
    'pick':'ゴミに近づいて、画面中央の照準を合わせて「作業」を押そう。',
    'deposit':'光る分別箱まで歩いて、もう一度「作業」を押そう。',
    'first-dig':'地面の光る印を押し続けよう。土がバッグに入れば成功！',
    'practice-broken':'小屋の光る部分をタップしよう。次の印も追って、全部崩そう。',
    'roadTool':'下の「道路」を選ぼう。練習用の資金で建てられるよ。',
    'road':'道路の端から空き地まで短く指を動かそう。緑の線になったら離すよ。',
    'house':'道路にぴったり接する空き地をタップしよう。',
    'draw':'画面中央の床を左から右へ大きくなぞってから、指を離そう。'
  };
  let lesson;
  function register(options){
    if(lesson)return lesson;
    const {steps}=options;
    let index=0,marked=null,timer=0;
    function mark() {
      const selector=steps[index]?.target;
      const next=selector && Array.from(document.querySelectorAll(selector)).find(el=>
        el.getClientRects().length && !el.closest('[hidden],[inert]') && getComputedStyle(el).visibility!=='hidden');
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
      if(step.target)timer=setInterval(mark,300);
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
