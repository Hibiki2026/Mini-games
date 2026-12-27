(function(root){'use strict';
const ranks=[512,256,128,64,32,16,8,2,1];
const bosses=[
 {name:'回転星人・スピラ',planet:'渦巻銀河',power:'spin',title:'超回転サーブ',tip:'虹色の実球が大きく曲がる。着台後の横移動を追おう。',color:0x98efc5},
 {name:'重力星人・グラヴィ',planet:'重力惑星',power:'gravity',title:'重力反転',tip:'球が浮いてから急降下。早く振らず、落ちてくる球を待とう。',color:0xb4b7ff},
 {name:'分裂星人・ミラージュ',planet:'鏡像星雲',power:'split',title:'三重分裂球',tip:'金色の輪が付いた白い球だけが本物。半透明の球は幻。',color:0x66d7ff},
 {name:'瞬間移動星人・ポータル',planet:'亜空間ゲート',power:'warp',title:'ワープ球',tip:'表示された方向へ着台後に一度ワープ。移動先に合わせよう。',color:0xe980ff},
 {name:'加速星人・アクセル',planet:'光速ステーション',power:'boost',title:'超加速球',tip:'バウンドすると加速。後方に余裕を持って構えよう。',color:0xffac64},
 {name:'変則星人・ジグザ',planet:'混沌小惑星帯',power:'zigzag',title:'ジグザグ球',tip:'着台後、横方向を2回変える。球の現在位置を追おう。',color:0xff82ac},
 {name:'模倣星人・コピーX',planet:'記憶の衛星',power:'copy',title:'ミラーショット',tip:'あなたが実際に打った得意な回転・速度を模倣する。球種を変えよう。',color:0x9dfb77},
 {name:'宇宙皇帝・オメガ',planet:'銀河中央宮殿',power:'all',title:'全能力解放',tip:'7つの必殺技を次々に使う。打球前の予告と本物の輪を見よう。',color:0xffdf8a}
];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const variedLocal=root.location?.hostname==='hibiki-mini-games-lite.onrender.com';
const powerDecks=new WeakMap();
function variedPower(d,sequence,random){
 let deck=powerDecks.get(d);if(!deck||sequence<=deck.sequence){deck={queue:[],last:null,sequence};powerDecks.set(d,deck);}
 if(!deck.queue.length){deck.queue=bosses.slice(0,7).map(b=>b.power);for(let i=deck.queue.length-1;i>0;i--){const j=Math.min(i,Math.floor(random()*(i+1)));[deck.queue[i],deck.queue[j]]=[deck.queue[j],deck.queue[i]];}if(deck.queue[0]===deck.last)[deck.queue[0],deck.queue[1]]=[deck.queue[1],deck.queue[0]];}
 deck.sequence=sequence;return deck.last=deck.queue.shift();
}
const fresh=()=>({version:1,cleared:0,standing:512,wins:0,losses:0,streak:0,bestStreak:0,defenses:0,reigns:0,dimension:0,seasonWins:0,crownHolder:7,match:null});
function load(raw){const d=fresh();if(!raw||raw.version!==1)return d;for(const key of ['cleared','wins','losses','streak','bestStreak','defenses','reigns','dimension','seasonWins','crownHolder'])if(Number.isSafeInteger(raw[key])&&raw[key]>=0)d[key]=raw[key];d.cleared=clamp(d.cleared,0,8);d.crownHolder=clamp(d.crownHolder,0,7);d.dimension=Math.floor(d.defenses/4);d.seasonWins=d.defenses%4;d.standing=d.cleared===8?(raw.standing===2?2:1):ranks[d.cleared];const m=raw.match,pair=a=>Array.isArray(a)&&a.length===2&&a.every(x=>Number.isSafeInteger(x)&&x>=0&&x<=100000);if(m&&m.cleared===d.cleared&&m.standing===d.standing&&m.round===d.wins+d.losses&&pair(m.points)&&pair(m.games)&&m.games.every(x=>x<goal(d))&&m.gameIndex===m.games[0]+m.games[1])d.match=JSON.parse(JSON.stringify(m));return d;}
function unlocked(career){return !!career&&(career.bestRank===1||career.honors?.firstMatches>0||career.honors?.legacyChampion===true);}
function boss(d){if(d.cleared<8)return bosses[d.cleared];if(d.standing===2)return bosses[d.crownHolder];return bosses[(d.defenses+d.losses+3)%8];}
function league(d){return d.cleared===8?'第'+(d.dimension+1)+'次元リーグ':'宇宙大会';}
function goal(d){return d.cleared>=7?2:1;}
function label(d){return d.standing===1?'宇宙王者':d.standing<=8?'銀河王者':d.standing<=32?'銀河トップ選手':'地球代表';}
function match(d,points,games,gameIndex){d.match={cleared:d.cleared,standing:d.standing,round:d.wins+d.losses,points:points.slice(),games:games.slice(),gameIndex};}
function submit(d,won){const old=d.standing,opponent=bosses.indexOf(boss(d));d.match=null;if(won){d.wins++;d.streak++;d.bestStreak=Math.max(d.bestStreak,d.streak);if(d.cleared<8){d.cleared++;d.standing=ranks[d.cleared];if(d.standing===1)d.reigns++;}else if(d.standing===2){d.standing=1;d.reigns++;}else {d.defenses++;d.dimension=Math.floor(d.defenses/4);d.seasonWins=d.defenses%4;}}else{d.losses++;d.streak=0;if(d.cleared===8){d.standing=2;d.crownHolder=opponent;}}return {old,rank:d.standing,cleared:d.cleared,champion:old!==1&&d.standing===1,defended:old===1&&won,newDimension:old===1&&won&&d.seasonWins===0};}
function standings(d){
 const order=d.cleared===8&&d.standing===2?[d.crownHolder,...[7,6,5,4,3,2,1,0].filter(i=>i!==d.crownHolder)]:[7,6,5,4,3,2,1,0];
 const named=new Map([1,2,8,16,32,64,128,256].map((rank,i)=>[rank,bosses[order[i]].name]));
 const names=['ネブラ','ルクス','ケプラ','オービ','ヴェガ','イオン','ゼノ','コスモ','ノヴァ','フォトン','アストラ','パルサー'];
 const rows=[];let index=1;
 for(let rank=1;rank<=512;rank++){if(rank===d.standing){rows.push({rank,name:'あなた（地球代表）',self:true});continue;}rows.push({rank,name:named.get(index)||names[(index*7)%names.length]+'・'+String(index).padStart(3,'0')});index++;}
 return rows;
}
function profile(d){const g=Math.min(1.2,d.cleared/8+Math.min(.2,d.dimension*.035)),s=Math.min(.995,.77+.20*g);return {strength:s,styleId:[3,1,2,5,0,4,6,0][bosses.indexOf(boss(d))],attack:.72+g*.25,moveSpeed:12.6+g*5.5,depthSpeed:14.8+g*6,reactionDelay:.040-.022*g,visionLag:.023-.012*g,visionError:.009-.004*g,visionHz:132+32*g,goal:goal(d)};}
function remember(history,stroke){if(!stroke||![stroke.sx,stroke.sy,stroke.speed].every(Number.isFinite))return;history.push({sx:stroke.sx,sy:stroke.sy,speed:stroke.speed});if(history.length>8)history.shift();}
function learned(history){if(!history.length)return {sx:22,sy:0,speed:5,label:'上回転'};let groups={top:[],back:[],side:[],drive:[],flat:[]};for(const h of history){const k=h.speed>=8?'drive':Math.abs(h.sy)>Math.max(8,Math.abs(h.sx))?'side':h.sx< -8?'back':h.sx>8?'top':'flat';groups[k].push(h);}const [kind,items]=Object.entries(groups).sort((a,b)=>b[1].length-a[1].length)[0];let h=items[items.length-1];return {sx:clamp(h.sx,-130,155),sy:clamp(h.sy,-140,140),speed:clamp(h.speed,3.3,8.8),label:{top:'上回転',back:'下回転',side:'横回転',drive:'高速ドライブ',flat:'フラット'}[kind]};}
function arm(d,sequence,history,random=Math.random){
 const b=boss(d),mixed=b.power==='all'||(d.cleared===8&&(sequence+d.dimension)%2===1);
 const power=mixed?(variedLocal?variedPower(d,sequence,random):bosses[((sequence+d.dimension*3)%7+7)%7].power):b.power;
 const meta=bosses.find(k=>k.power===power),sign=random()<.5?-1:1;
 const a={power,title:meta.title,tip:meta.tip,color:meta.color,sign,copy:power==='copy'?learned(history):null,age:0,flight:null,warped:false};
 // Vary the rhythm and sideways travel slightly while preserving the
 // existing legal-first-bounce and the boss's recognizable special attack.
 if(variedLocal)a.variation={pace:.94+random()*.15,height:.94+random()*.12,side:.85+random()*.22};
 return a;
}
// Every special shot first makes a normal legal landing; a bounded,
// deterministic receiving arc starts only after that observed landing.
function bounce(a,p,v,spin,d){if(!a||a.flight)return false;const z=clamp(p.z,.075,1.36),x=clamp(p.x,-.76,.76),sign=a.power==='warp'?(x> .26?-1:x<-.26?1:a.sign):(x> .46?-1:x<-.46?1:a.sign),g=d.cleared/8;const end=1.85+g*.11,duration=a.power==='boost'?.76-g*.13:a.power==='gravity'?.94-g*.09:.83-g*.11;const height=a.power==='gravity'?.39:a.power==='boost'?.32:.34+g*.035;a.sign=sign;a.flight={x,z,end,duration:duration*(a.variation?.pace??1),height:height*(a.variation?.height??1),t:0,prevU:0};if(a.power==='spin'){spin.set(205*sign,sign*(255+35*g),0);}else if(a.power==='copy'){spin.set(a.copy.sx,a.copy.sy,0);}else{spin.set(0,0,0);}v.set(0,4*a.flight.height/a.flight.duration,(end-z)/a.flight.duration);return true;}
function sample(a,u){const f=a.flight,s=a.sign,p=a.power,h=f.height,t=clamp(u,0,1),base=f.x;let x=base,y=.035+4*h*t*(1-t),z=f.z+(f.end-f.z)*t;
 if(p==='spin')x+=s*.57*(a.variation?.side??1)*t*t;
 if(p==='gravity')y=.035+h*Math.sin(Math.PI*t**1.65);
 if(p==='warp')x+=s*(t>=.23?.43:0);
 if(p==='boost')z=f.z+(f.end-f.z)*(.34*t+.66*t*t);
 if(p==='zigzag')x+=s*.31*(a.variation?.side??1)*Math.sin(3*Math.PI*t);
 if(p==='copy'){const c=a.copy;if(Math.abs(c.sy)>Math.max(8,Math.abs(c.sx)))x+=Math.sign(c.sy)*.43*t*t;else if(c.sx< -8){y=.035+4*(h*.80)*t*(1-t);z=f.z+(f.end-f.z)*(.78*t+.22*t*t);}else{const speed=clamp((c.speed-3.3)/5.5,0,1);z=f.z+(f.end-f.z)*((1-speed*.40)*t+speed*.40*t*t);}}
 return [clamp(x,-1.13,1.13),y,z];}
function step(a,p,v,dt){if(!a?.flight)return {handled:false,jump:false};const f=a.flight;if(f.t>=f.duration){a.flight=null;a.expired=true;return {handled:false,jump:false};}const u=Math.min(1,(f.t+dt)/f.duration),prev=f.prevU,from=sample(a,prev),to=sample(a,u),jump=a.power==='warp'&&prev<.23&&u>=.23;f.t+=dt;f.prevU=u;if(jump)a.warped=true;p.set(...to);v.set(jump?0:(to[0]-from[0])/dt,(to[1]-from[1])/dt,(to[2]-from[2])/dt);return {handled:true,jump};}
// Private convenience entry for local testing. Never grants a ranked win,
// unlocks a real career, or writes the selected opponent into the real save.
const localEdition=root.location?.hostname==='hibiki-mini-games-lite.onrender.com'&&!!root.document;
const element=id=>root.document?.getElementById(id);
let test=null,loaded=null,passed=false,dialog=null;
const testOverrides=()=>({cleared:test.level,standing:ranks[test.level],dimension:test.dimension,match:null});
function browserLoad(raw){
 const real=load(raw);
 if(!localEdition)return real;
 const proxy=new Proxy(real,{
  get(target,key,receiver){
   // The ordinary save() always serializes the real career, never the view.
   if(key==='toJSON')return ()=>target;
   if(test&&loaded===receiver){const view=testOverrides();if(Object.hasOwn(view,key))return view[key];}
   return Reflect.get(target,key,receiver);
  }
 });
 loaded=proxy;return proxy;
}
function inTest(d){return !!test&&d===loaded;}
function browserUnlocked(career){return localEdition&&!!test||unlocked(career);}
const metaKeys=['tt.match.last.v1','tt.venue.space','tt.player.stats.v1'];
function saveTestMetadata(){
 if(!test||test.meta)return;
 try{test.meta=metaKeys.map(key=>[key,root.localStorage.getItem(key)]);}catch{test.meta=[];}
}
function restoreTestMetadata(session=test){
 if(!session?.meta)return;
 try{
  for(const [key,value] of session.meta){
   const current=root.localStorage.getItem(key);
   // Restore the resume pointer, venue and player-card practice statistics overwritten by the existing
   // space match lifecycle, leaving the actual career and other saves alone.
   if(current===value)continue;
   if(key==='tt.match.last.v1'&&current!=='"space"'&&current!=='null')continue;
   if(value===null)root.localStorage.removeItem(key);else root.localStorage.setItem(key,value);
  }
 }catch{}
}
function browserMatch(d,points,games,gameIndex){
 if(!inTest(d))return match(d,points,games,gameIndex);
 const session=test;
 queueMicrotask(()=>restoreTestMetadata(session));
}
function browserSubmit(d,won){
 if(!inTest(d))return submit(d,won);
 const session=test;
 // No submit(), no wins, no unlocks, no crown or defenses earned here.
 queueMicrotask(()=>{
  restoreTestMetadata(session);
  if(test!==session)return;
  const box=element('careerResult'),result=element('result'),detail=element('resultDetail'),title=element('resultTitle'),next=element('resultNext');
  if(box){box.replaceChildren();box.hidden=true;}
  if(result){delete result.dataset.career;delete result.dataset.champion;}
  if(title)title.textContent=won?'テスト勝利':'テスト敗北';
  if(detail)detail.textContent=detail.textContent.replace(/\s*｜\s*🏆 \+1（合計 \d+）\s*$/u,'');
  if(next)next.textContent='再戦';
 });
 return {old:d.standing,rank:d.standing,cleared:d.cleared,champion:false,defended:false,newDimension:false};
}
function finishTesting(){
 if(!test)return;
 restoreTestMetadata();test=null;
 const mode=element('mode');
 if(mode&&element('menu')?.hidden!==true){
  mode.value='match';
  mode.dispatchEvent(new Event('change'));
 }
}
function ui(tag,label,style){
 const el=root.document.createElement(tag);if(label!==undefined)el.textContent=label;
 if(style)el.style.cssText=style;return el;
}
function showTestDialog(){
 if(!localEdition||element('menu')?.hidden!==false||element('menu')?.dataset.view!=='home'||dialog)return;
 const d=root.document;
 dialog=ui('dialog',undefined,'width:min(430px,90vw);max-height:88vh;overflow:auto;border:1px solid #5b7896;border-radius:16px;padding:20px;background:#14283e;color:#fff;box-sizing:border-box;');
 const panel=ui('div',undefined,'display:grid;gap:12px');
 dialog.append(panel);d.body.append(dialog);
 const close=()=>{const old=dialog;dialog=null;old?.remove();};
 dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
 const head=ui('h2','テスト設定','margin:0;font-size:21px;');
 function button(label,fn){const b=ui('button',label,'min-height:44px;padding:10px;border-radius:9px;');b.type='button';b.onclick=fn;return b;}
 function choose(){
  const stage=ui('select',undefined,'width:100%;min-height:45px;border-radius:8px;padding:8px;color:#fff;background:#253e56;font-size:16px;');
  bosses.forEach((b,i)=>{const o=ui('option',(i+1)+'　'+b.name+' ／ '+b.planet);o.value=String(i);stage.append(o);});
  const random=ui('option','おまかせ');random.value='random';stage.append(random);
  const dim=ui('input',undefined,'width:100%;min-height:42px;padding:8px;box-sizing:border-box;color:#fff;background:#253e56;border:1px solid #5b7896;border-radius:8px;font-size:16px;');
  dim.type='number';dim.min='1';dim.max='999';dim.step='1';dim.value='1';
  const l=ui('label','相手・ステージ');l.append(stage);
  const n=ui('label','次元');n.append(dim);
  panel.replaceChildren(head,l,n,button('選択して進む',()=>{
   if(test||!loaded)return;
   const i=stage.value==='random'?Math.floor(Math.random()*bosses.length):Number(stage.value);
   const dimension=Number.isFinite(dim.valueAsNumber)?clamp(Math.floor(dim.valueAsNumber)-1,0,998):0;
   test={level:clamp(i,0,7),dimension,meta:null,running:false};
   close();
   const open=element('spaceOpen');if(!open){finishTesting();return;}
   open.click();
   if(element('mode')?.value!=='space'||element('menu')?.dataset.view!=='settings'){finishTesting();return;}
   decorateTestMenu();
  }),button('閉じる',close));
 }
 function password(){
  const input=ui('input',undefined,'width:100%;min-height:45px;padding:8px 12px;box-sizing:border-box;color:#fff;background:#253e56;border:1px solid #5b7896;border-radius:8px;font-size:16px;');
  input.type='password';input.autocomplete='off';input.spellcheck=false;input.placeholder='パスワード';input.setAttribute('aria-label','テスト用パスワード');
  const msg=ui('small','','color:#ffbbba;min-height:1em;');
  let busy=false;
  async function unlock(){
   if(busy)return;
   busy=true;const value=input.value;input.value='';
   try{
    const digest=await root.crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
    const hex=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
    if(!dialog||!input.isConnected)return;
    if(hex==='100c090509349db82e3b92265ec8739e78adcf27cc66ffe706dad73af7904b82'){passed=true;choose();}
    else{msg.textContent='パスワードが違います';input.focus();}
   }catch{msg.textContent='解除できません';}finally{busy=false;}
  }
  input.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();unlock();}});
  panel.replaceChildren(head,input,msg,button('解除',unlock),button('閉じる',close));
 }
 if(passed)choose();else password();
 dialog.showModal();
}
function decorateTestMenu(){
 if(!test||element('mode')?.value!=='space'||element('menu')?.hidden===true)return;
 const box=element('spacePanel'),heading=element('menuHeading'),start=element('start');
 if(heading)heading.textContent='宇宙大会・テスト';
 if(start)start.textContent='テスト開始';
 if(!box)return;
 const b=bosses[test.level];
 if(box.dataset.freeTest!==String(test.level)+':'+test.dimension||!box.querySelector('[data-test-note]')){
  box.dataset.freeTest=String(test.level)+':'+test.dimension;
  const name=ui('h2',b.name),planet=ui('p',b.planet+' ｜ 第'+(test.dimension+1)+'次元');
  const note=ui('small','記録に反映しない対戦');note.dataset.testNote='1';
  box.replaceChildren(name,planet,note);
 }
}
function installTestEntry(){
 if(!localEdition)return;
 const h=element('menuHeading'),menu=element('menu');
 if(!h||!menu)return;
 h.style.userSelect='none';h.style.webkitUserSelect='none';h.style.webkitTouchCallout='none';h.style.touchAction='manipulation';
 let timer=null,down=null,activated=false;
 const cancel=()=>{clearTimeout(timer);timer=null;down=null;};
 h.addEventListener('pointerdown',e=>{
  if(e.button!==0||menu.hidden||menu.dataset.view!=='home')return;
  cancel();activated=false;down={x:e.clientX,y:e.clientY,id:e.pointerId};
  timer=setTimeout(()=>{timer=null;activated=true;showTestDialog();},1400);
 });
 h.addEventListener('pointermove',e=>{if(down&&(down.id!==e.pointerId||Math.hypot(e.clientX-down.x,e.clientY-down.y)>14))cancel();});
 for(const type of ['pointerup','pointercancel','pointerleave'])h.addEventListener(type,cancel);
 h.addEventListener('contextmenu',e=>{if(down||activated)e.preventDefault();});
 root.addEventListener('keydown',e=>{
  if(e.altKey&&e.shiftKey&&e.code==='KeyT'&&!e.repeat&&menu.hidden===false&&menu.dataset.view==='home'){e.preventDefault();showTestDialog();}
 });
 element('start')?.addEventListener('click',()=>{
  if(test&&element('mode')?.value==='space'&&!element('start').disabled){saveTestMetadata();test.running=true;}
 },true);
 // The game's original exit handler first saves the current point. Leave
 // the test view in place until it has returned; then restore the real UI.
 for(const id of ['back','pauseMenu','resultBack','menuBack'])element(id)?.addEventListener('click',()=>{
  if(test&&menu.hidden===false&&menu.dataset.view==='home')finishTesting();
 });
 // Refresh only the private settings view if a career-load update rebuilt it.
 if(typeof MutationObserver==='function'){
  const box=element('spacePanel');
  if(box)new MutationObserver(()=>{if(test&&menu.hidden===false&&menu.dataset.view==='settings')decorateTestMenu();}).observe(box,{childList:true});
 }
 root.addEventListener('pagehide',()=>restoreTestMetadata());
}
if(localEdition){
 if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',installTestEntry,{once:true});
 else installTestEntry();
}

const api={ranks,bosses,fresh,load:browserLoad,unlocked:browserUnlocked,boss,goal,label,match:browserMatch,submit:browserSubmit,standings,profile,league,remember,learned,arm,bounce,sample,step};if(typeof module==='object'&&module.exports)module.exports=api;else root.SpaceTour=Object.freeze(api);
})(globalThis);
