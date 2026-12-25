"use strict";

const {
  Engine,
  Bodies,
  Body,
  Composite,
  Events
} = Matter;

const engine = Engine.create({
  positionIterations: 10,
  velocityIterations: 8
});

const byId = id => document.getElementById(id);

const game = byId("game");
const canvas = byId("physicsCanvas");
const ctx = canvas.getContext("2d");
const spillCanvas=document.createElement('canvas');
spillCanvas.id='spillCanvas';spillCanvas.setAttribute('aria-hidden','true');
spillCanvas.hidden=true;document.body.append(spillCanvas);
const spillCtx=spillCanvas.getContext('2d');
const picker = byId("picker");
let mode = 'normal';
let round = freshRound();
let settling = false, settleMs = 0, quietMs = 0;
const saveInput = byId("saveInput");
const message = byId("message");
const dropButton = byId("dropFruit");

const WIDTH = 420;
const HEIGHT = 500;
const CENTER = WIDTH / 2;
const RIM = 35;
const FLOOR = HEIGHT - 25;
const SPAWN = RIM - 20;
const WALL = 12;
const STEP = 1000 / 60;
const DROP_DELAY = 350;
const ESCAPE_DELAY = 150;

const FRUITS = [
  "🍒",
  "🍓",
  "🍇",
  "🍊",
  "🍋",
  "🍑",
  "🍍",
  "🥥",
  "🍈",
  "🍉"
];

// A single radius table controls both collision bodies and drawing.
// The narrowest inner width is 238: two watermelons occupy 236.
// The final merge increases radius by only 59/51 (about 16%).
const RADII = [12, 15, 19, 23, 28, 33, 39, 45, 51, 59];
const FRUIT_NAMES = [
  "さくらんぼ", "いちご", "ぶどう", "みかん", "レモン",
  "もも", "パイナップル", "ココナッツ", "メロン", "スイカ"
];

const NORMAL = {
  restitution: .03,
  friction: .14,
  frictionStatic: .5,
  frictionAir: .018
};

const SLIPPERY = {
  restitution: .2,
  friction: .001,
  frictionStatic: .001,
  frictionAir: .0001
};

const bowlPath = [];

for (let index = 0; index <= 12; index++) {
  const progress = index / 12;
  const inset = 50 * progress ** 1.65;

  bowlPath.push({
    x: CENTER - 175 + inset,
    y: RIM + (FLOOR - RIM) * progress
  });
}

bowlPath.push(
  ...bowlPath
    .slice()
    .reverse()
    .map(point => ({
      x: WIDTH - point.x,
      y: point.y
    }))
);

const walls = bowlPath.slice(1).map((end, index) => {
  const start = bowlPath[index];
  const dx = end.x - start.x;
  const dy = end.y - start.y;

  return Bodies.rectangle(
    (start.x + end.x) / 2,
    (start.y + end.y) / 2,
    Math.hypot(dx, dy) + WALL,
    WALL,
    {
      isStatic: true,
      angle: Math.atan2(dy, dx),
      friction: .8,
      restitution: .05
    }
  );
});

Composite.add(engine.world, walls);

const fruits = new Set();
const pendingMerges = [];
const spilledFruits = [];

let score = 0;
let best = readCounter("suikaBest");
let plays = readCounter("suikaPlays");
let counted = false;

let currentLevel = randomLevel();
let nextLevel = randomLevel();
let currentX = CENTER;

let cooldown = 0, manualCooldown = 0;
let gameOver = false;
let issuedCode = "";

let lastFrame;
let accumulator = 0;

const autoSpeed=document.createElement('input');autoSpeed.type='range';autoSpeed.id='suikaAutoSpeed';autoSpeed.min='1';autoSpeed.max='20';autoSpeed.step='1';autoSpeed.setAttribute('aria-label','AIの速度');
const autoSpeedLabel=document.createElement('label');autoSpeedLabel.htmlFor=autoSpeed.id;autoSpeedLabel.className='suika-speed-label';autoSpeedLabel.textContent='AIの速度';
const speedReadout=document.createElement('output');speedReadout.setAttribute('for',autoSpeed.id);speedReadout.id='suikaSpeedValue';autoSpeedLabel.append(speedReadout);
const speedScale=document.createElement('div');speedScale.id='suikaSpeedScale';speedScale.setAttribute('aria-hidden','true');
for(const n of [1,5,10,15,20]){const tick=document.createElement('span');tick.textContent=n;tick.style.left=((n-1)/19*100)+'%';speedScale.append(tick)}
autoSpeed.value='7';
try{autoSpeed.value=String(SuikaAutoplay.normalizeSpeed(localStorage.getItem('suika.ai.speed.v2')??localStorage.getItem('suika.ai.speed.v1')))}catch{}
function displayAutoSpeed(save=false){
  const n=SuikaAutoplay.normalizeSpeed(autoSpeed.value);
  const caption=n>=16?'超高速':n===15?'従来の最速':n>=11?'高速':n>=6?'標準':'ゆっくり';
  speedReadout.textContent=n+' / 20　'+caption;
  autoSpeed.setAttribute('aria-valuetext',n+'段階、'+caption);
  autoSpeed.style.setProperty('--speed-fill',((n-1)/19*100)+'%');
  if(save){try{localStorage.setItem('suika.ai.speed.v2',String(n))}catch{}}
}
autoSpeed.addEventListener('input',()=>displayAutoSpeed(true));displayAutoSpeed();
const speedEnds=document.createElement('div');speedEnds.className='suika-speed-ends';speedEnds.innerHTML='<span>ゆっくり</span><span>超高速</span>';
byId('suikaAutoStart').before(autoSpeedLabel,autoSpeed,speedScale,speedEnds);
const autoSpeedTip=document.createElement('small');autoSpeedTip.textContent='16以上はAI専用の高速落下。手動の速度と物理演算は変わらないよ。';speedEnds.after(autoSpeedTip);
const autoplay = SuikaAutoplay.create({
  startButton: byId("suikaAutoStart"),
  stopButton: byId("suikaAutoStop"),
  status: byId("suikaAutoStatus"),
  getSpeed:()=>autoSpeed.value,
  onStop:()=>{cooldown=Math.max(cooldown,manualCooldown)},
  bounds: {
    left: bowlPath[0].x, right: bowlPath.at(-1).x,
    floorInset: bowlPath[12].x - bowlPath[0].x,
    rim: RIM, floor: FLOOR, wall: WALL, radii: RADII
  },
  getState: () => ({
    over: gameOver || settling, cooldown, current: currentLevel, next: nextLevel,
    fruits: Array.from(fruits, fruit => ({
      x: fruit.position.x, y: fruit.position.y,
      speed: fruit.speed, level: fruit.level
    }))
  }),
  aim: setAim,
  drop: dropFruit
});

function readCounter(key) {
  try {
    const value = Number(localStorage.getItem(key));

    return Number.isSafeInteger(value) && value >= 0
      ? value
      : 0;
  } catch {
    return 0;
  }
}

function saveCounters() {
  try {
    localStorage.setItem(
      highKey(),
      String(Math.max(best, readCounter(highKey())))
    );

    localStorage.setItem(
      "suikaPlays",
      String(Math.max(plays, readCounter("suikaPlays")))
    );
  } catch {
    // 保存が制限された環境でもゲームとコード発行は継続します。
  }
}

function updateStats() {
  byId("score").textContent = score.toLocaleString('ja-JP');
  byId("best").textContent = best.toLocaleString('ja-JP');
  byId("plays").textContent = plays;
  byId("current").textContent = nextDrop().map(f=>FRUIT_NAMES[f.level]).join('・');
  byId("next").replaceChildren(icon(nextLevel));
  if(mode==='twin')byId("next").append(icon(round.twinNext));
  updateProgress();
  updateEvolution();
}

// The wheel follows the live game's level order. Leave a gap between the final
// and first fruit: a watermelon never turns back into a cherry.
const wheelDialog = byId('wheelDialog');
const wheelSteps = [];
const wheelChoices = [];

function placeOnRing(node, degrees) {
  const angle = degrees * Math.PI / 180;
  node.style.left = (50 + Math.cos(angle) * 38) + '%';
  node.style.top = (50 + Math.sin(angle) * 38) + '%';
}

function createWheel(container, interactive) {
  // Allow more room for the larger fruit towards the end.
  const weights = RADII.map(radius => 1 + radius / 145);
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let angle = -90;
  FRUIT_NAMES.forEach((name, level) => {
    const arc = 360 * weights[level] / total;
    const step = document.createElement(interactive ? 'button' : 'span');
    step.className = 'ring-step';
    step.style.width = (12.2 + 5.6 * level / (FRUITS.length - 1)) + '%';
    placeOnRing(step, angle + arc / 2);
    step.append(icon(level));
    if (interactive) {
      step.type = 'button';
      step.setAttribute('aria-label', name);
      step.onclick = () => inspectFruit(level);
      wheelChoices.push(step);
    } else {
      wheelSteps.push(step);
    }
    container.append(step);
    angle += arc;
    if (level === FRUITS.length - 1) return;
    const arrow = document.createElement('span');
    arrow.className = 'ring-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.style.transform = 'translate(-50%,-50%) rotate(' + (angle + 45) + 'deg)';
    placeOnRing(arrow, angle);
    container.append(arrow);
  });
}

function inspectFruit(level) {
  const name = FRUIT_NAMES[level];
  const next = FRUIT_NAMES[level + 1];
  wheelChoices.forEach((choice, i) => choice.setAttribute('aria-pressed', String(level === i)));
  const recipe = byId('wheelRecipe');
  if (next) {
    recipe.replaceChildren(icon(level), '×2', '→', icon(level + 1));
  } else {
    recipe.replaceChildren(icon(level), mode === 'festival' ? '×2' : '');
  }
  byId('wheelFrom').textContent = name;
  byId('wheelTo').textContent = next || (mode === 'festival' ? '＋1,000点' : '最終進化');
  byId('wheelTo').setAttribute('aria-label', next ? name + 'を2つ合わせると' + next : byId('lastFruit').textContent);
}

function openWheel() {
  if (wheelDialog.open || gameOver) return;
  inspectFruit(currentLevel);
  wheelDialog.showModal();
  wheelDialog.scrollTop = 0;
}

function initWheel() {
  createWheel(byId('ringPreview'), false);
  createWheel(byId('ringDetail'), true);
  byId('wheelDock').onclick = openWheel;
  byId('wheelSmall').onclick = openWheel;
  byId('closeWheel').onclick = () => wheelDialog.close();
}

function createEvolution() {
  initWheel();
  const list = byId("evolution");
  FRUITS.forEach((emoji, level) => {
    const item = document.createElement("li");
    for (const [className, text] of [
      ["evolution-number", String(level + 1)],
      ["evolution-fruit", emoji],
      ["evolution-name", FRUIT_NAMES[level]],
      ["evolution-state", ""]
    ]) {
      const label = document.createElement("span");
      label.className = className;
      if(className==="evolution-fruit")setSprite(label,level);else label.textContent = text;
      item.append(label);
    }
    list.append(item);
  });
}

function updateEvolution() {
  [...byId("evolution").children].forEach((item, level) => {
    const isCurrent = level === currentLevel || (mode==='twin' && level===round.twin);
    const isNext = level === nextLevel || (mode==='twin' && level===round.twinNext);
    wheelSteps[level].classList.toggle('is-current', isCurrent);
    wheelSteps[level].classList.toggle('is-next', isNext);
    item.classList.toggle("is-current", isCurrent);
    item.classList.toggle("is-next", isNext);
    item.querySelector(".evolution-state").textContent =
      isCurrent && isNext ? "今・次" : isCurrent ? "今" : isNext ? "次" : "";
  });
}

function dayInJapan(){
  return new Date(Date.now()+9*3600000).toISOString().slice(0,10).replaceAll('-','');
}

function freshRound(){
  const day=dayInJapan();
  return {drops:0, elapsed:0, merges:0, largest:0, chain:0, chainLeft:0,
    peak:0, orders:0, pairs:0, day, seed:Number(day), twin:0, twinNext:0};
}

function randomLevel(){
  if(mode==='festival') return 3+Math.floor(Math.random()*4);
  if(mode==='daily'){
    round.seed=(Math.imul(1664525,round.seed)+1013904223)>>>0;
    return Math.floor(round.seed*5/4294967296);
  }
  return Math.floor(Math.random()*5);
}

const orders = [3,4,5,4,6,3,5,6,7];
function wanted(){ return orders[round.orders%orders.length]; }
function highKey(){
  return mode==='normal'?'suikaBest':'suikaBest.'+mode;
}
function material(){
  if(mode==='slippery')return SLIPPERY;
  if(mode==='moon')return {...NORMAL,restitution:.65,frictionAir:.006};
  return NORMAL;
}

function setSprite(node,level){
  node.classList.add('fruit');
  node.style.setProperty('--x',((level%5)*25)+'%');
  node.style.setProperty('--y',level<5?'0%':'100%');
  node.setAttribute('role','img');
  node.setAttribute('aria-label',FRUIT_NAMES[level]);
}
function icon(level){
  const i=document.createElement('i');
  setSprite(i,level);
  return i;
}

function resetMode(id){
  mode=id;
  document.body.dataset.mode=mode;
  byId('modeName').textContent=SuikaModes[mode].name;
  byId('swap').hidden=mode!=='twin';
  byId('lastFruit').textContent=mode==='festival'
    ? 'スイカ同士で＋1000点！ 2個とも消えて場所が空くよ。'
    : 'スイカが最後です。スイカ同士は合体しません。';
  engine.gravity.y = mode === 'moon' ? .34 : 1;
  round=freshRound();
  if(mode==='twin'){
    round.twin=randomLevel();
    round.twinNext=randomLevel();
  }
  best=readCounter(highKey());
  globalThis.MiniRank?.start('suika:'+mode);
  globalThis.SuikaRanking?.setPlaying(false);
}

function updateProgress(){
  const rule=SuikaModes[mode];
  const remaining=(rule.limit??Infinity)-round.drops;
  let label=rule.rule, urgent=false;
  if(settling)label='最後の合体を集計中…';
  else if(mode==='rush'){
    const secs=Math.ceil(Math.max(0,rule.time-round.elapsed/1000));
    label=counted?'残り '+Math.floor(secs/60)+'分'+String(secs%60).padStart(2,'0')+'秒':'最初の1投でスタート';
    urgent=secs<=10;
  }else if(mode==='order'){
    label='注文：'+FRUIT_NAMES[wanted()]+' ＋300点　残り'+remaining+'手';
  }else if(mode==='daily'){
    label=round.day.slice(4,6)+'/'+round.day.slice(6)+'　残り'+remaining+'手';
  }else if(rule.limit){
    label='残り '+remaining+' 手';
  }else if(mode==='fever'&&round.chainLeft>0){
    label=round.chain+'連鎖　次は×'+Math.min(5,round.chain+1)+'　'+(Math.ceil(round.chainLeft/100)/10).toFixed(1)+'秒';
    urgent=true;
  }else if(mode==='twin')label='「交換」で左右を入れ替え';
  else if(mode==='festival')label='スイカ2個で＋1000点　達成 '+round.pairs+'回';
  const status=byId('progress');
  if(status.textContent!==label)status.textContent=label;
  status.classList.toggle('urgent',urgent||remaining<=5);
}

function award(level,x,y,pair){
  round.merges++;
  round.largest=Math.max(level,round.largest);
  round.chain=round.chainLeft>0?round.chain+1:1;
  round.peak=Math.max(round.peak,round.chain);
  round.chainLeft=mode==='fever'?2500:1250;
  const multiplier=mode==='fever'?Math.min(5,round.chain):1;
  let points=pair?1000:(level+1)*10*multiplier;
  let caption=round.chain>1?round.chain+'連鎖':'';
  if(mode==='order'&&level===wanted()){
    points+=300;round.orders++;caption='注文達成！';
  }
  if(pair){round.pairs++;caption='大収穫！';}
  else if(level===9)caption='スイカ完成！';
  score+=points;earn(level,pair);
  burst(x,y,level,points,caption);
}

function finishRound(title){
  if(gameOver)return;
  stopDropHold();
  gameOver=true;
  autoplay.stop();
  globalThis.MiniRank?.finish(score);
  if(used&&!globalThis.MiniRank?.itemAssist)byId('rankResult').textContent='道具を使った回のランキングは準備中です。';
  globalThis.SuikaRanking?.setPlaying(false);
  byId('gameOverTitle').textContent=title;
  byId('finalScore').textContent=score.toLocaleString('ja-JP')+' 点　🪙 +'+earned;
  const detail=mode==='order'?'　注文 '+round.orders+'件':mode==='festival'?'　大収穫 '+round.pairs+'回':'';
  byId('summary').textContent=SuikaModes[mode].name+'　'+round.drops+'手\n合体 '+round.merges+'回　最大 '+round.peak+'連鎖'+detail;
  setSprite(byId('biggest'),round.largest);
  message.showModal();
}

// After the last permitted drop let falling fruit and chain reactions settle.
function tickRules(dt){
  if(!counted||gameOver)return;
  const rules=SuikaModes[mode];
  if(!settling){
    round.elapsed+=dt;
    if((rules.limit && round.drops>=rules.limit)||(rules.time && round.elapsed>=rules.time*1000)){
      settling=true;
      autoplay.stop();
      dropButton.disabled=true;
    }
  }
  if(settling){
    settleMs+=dt;
    const moving=[...fruits].some(f=>f.speed>.45);
    quietMs=moving?0:quietMs+dt;
    if((settleMs>1100&&quietMs>450)||settleMs>=6000){
      finishRound(rules.time?'タイムアップ！':rules.limit+'手終了！');
    }
  }
  round.chainLeft=Math.max(0,round.chainLeft-dt);
  if(mode==='rush'||mode==='fever'||settling)updateProgress();
}

function canBeginDrop(){return !target && !starting && globalThis.SuikaRanking?.ready !== false && !gameOver && !settling && !document.hidden && !document.querySelector('dialog[open]');}
function canAct(){return canBeginDrop()&&cooldown===0;}
function openPicker(){
  stopTarget();
  if(message.open)message.close();
  byId('options').hidden=false;
  byId('confirmMode').hidden=true;
  for(const b of byId('options').children)b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
  picker.showModal();
  picker.scrollTop=0;
}
function chooseMode(id){
  picker.close();
  restart(id);
  if(starting){starting=false;byId("back").hidden=false;globalThis.SuikaRanking?.begin()}
}
function setupModes(){
  let chosen;
  for(const [id,item] of Object.entries(SuikaModes)){
    const button=document.createElement('button');
    button.dataset.mode=id;
    const label=document.createElement('span'),name=document.createElement('b'),desc=document.createElement('small');
    name.textContent=item.name;desc.textContent=item.rule;
    label.append(name,desc);button.append(icon(item.icon),label);
    button.onclick=()=>{
      if(!gameOver && (counted||fruits.size||autoplay.active)){
        chosen=id;
        byId('options').hidden=true;
        byId('confirmMode').hidden=false;
        byId('confirmTitle').textContent=item.name+(id===mode?'をやり直す':'に変更');
        byId('keep').focus({preventScroll:true});
        picker.scrollTop=0;
      }else chooseMode(id);
    };
    byId('options').append(button);
  }
  byId('keep').onclick=()=>{byId('confirmMode').hidden=true;byId('options').hidden=false;};
  byId('go').onclick=()=>chooseMode(chosen);
  byId('back').onclick=()=>picker.close();
  byId('choose').onclick=openPicker;
  byId('other').onclick=openPicker;
  picker.onclose=()=>{if(gameOver&&!message.open)message.showModal();};
  byId('swap').onclick=()=>{
    if(!canAct()||autoplay.active||mode!=='twin')return;
    [currentLevel,round.twin]=[round.twin,currentLevel];
    setAim(currentX);
    updateStats();
  };
}

function readRound(data){
  const r=freshRound();
  if(!data.round){
    if(!['normal','slippery'].includes(data.mode))throw Error('Missing round');
    return r;
  }
  for(const key of ['drops','merges','chain','peak','orders','pairs'])r[key]=numberIn(data.round[key],0,1e9,true);
  r.largest=numberIn(data.round.largest,0,9,true);
  r.elapsed=numberIn(data.round.elapsed,0,1e12);
  r.chainLeft=numberIn(data.round.chainLeft,0,2500);
  r.seed=numberIn(data.round.seed,0,4294967295,true);
  r.twin=numberIn(data.round.twin,0,4,true);
  r.twinNext=numberIn(data.round.twinNext,0,4,true);
  if(typeof data.round.day!=='string'||!/^\d{8}$/.test(data.round.day))throw Error('Invalid day');
  r.day=data.round.day;
  if(r.drops>SuikaModes[data.mode].limit||r.elapsed>=(SuikaModes[data.mode].time||Infinity)*1000)throw Error('Round ended');
  return r;
}

function addFruit(x, y, level) {
  const fruit = Bodies.circle(
    x,
    y,
    RADII[level],
    {
      ...material(),
      density: .0015
    },
    48
  );

  fruit.level = level;
  fruit.escapedFor = 0;

  fruits.add(fruit);
  Composite.add(engine.world, fruit);

  return fruit;
}

function removeFruit(fruit) {
  fruits.delete(fruit);
  Composite.remove(engine.world, fruit);
}

function nextDrop(){
  if(mode!=='twin')return [{x:currentX,level:currentLevel}];
  const delta=(RADII[currentLevel]+RADII[round.twin]+4)/2;
  return [{x:currentX-delta,level:currentLevel},{x:currentX+delta,level:round.twin}];
}

function setAim(x){
  const pair=mode==='twin';
  const gap=pair?(RADII[currentLevel]+RADII[round.twin]+4)/2:0;
  const left=35+WALL/2+RADII[currentLevel]+gap;
  const right=385-WALL/2-RADII[pair?round.twin:currentLevel]-gap;
  currentX=Math.min(right,Math.max(left,x));
}

function move(direction) {
  if (canAct()) {
    setAim(currentX + direction * 24);
  }
}

function dropFruit() {
  if (!canAct()) {
    return;
  }

  for(const {x,level} of nextDrop()){
    addFruit(x,SPAWN,level);
    round.largest=Math.max(round.largest,level);
  }
  round.drops++;
  if(!autoplay.active)window.FirstPlay?.hit(currentX<CENTER?'left':currentX>CENTER?'right':'center');

  if (!counted) {
    globalThis.SuikaRanking?.setPlaying(true);
    counted = true;
    plays = Math.max(
      plays,
      readCounter("suikaPlays")
    ) + 1;

    saveCounters();
  }

  currentLevel = nextLevel;
  nextLevel = randomLevel();

  if(mode==='twin'){
    round.twin=round.twinNext;
    round.twinNext=randomLevel();
  }
  setAim(currentX); // Preserve the horizontal aim, clamped for the new fruit(s).
  manualCooldown=mode==='rush'?190:DROP_DELAY;
  cooldown=autoplay.active?SuikaAutoplay.dropDelay(manualCooldown,autoSpeed.value):manualCooldown;
  dropButton.disabled = false;
  byId('swap').disabled=true;

  updateStats();
}

Events.on(engine, "collisionStart", event => {
  for (const { bodyA, bodyB } of event.pairs) {
    if (
      fruits.has(bodyA) &&
      fruits.has(bodyB) &&
      bodyA.level === bodyB.level &&
      (bodyA.level < FRUITS.length - 1 || mode==="festival")
    ) {
      pendingMerges.push([bodyA, bodyB]);
    }
  }
});

function mergeFruits() {
  for (const [first, second] of pendingMerges) {
    if (
      !fruits.has(first) ||
      !fruits.has(second)
    ) {
      continue;
    }

    const pair=first.level===9;
    const level=pair?9:first.level+1;
    window.MiniQuality?.event('merge',1,{tier:level>=9?3:round.chainLeft>0?2:1});
    window.MiniQuality?.event('fruit',level,{max:true});

    const x = (
      first.position.x +
      second.position.x
    ) / 2;

    const y = (
      first.position.y +
      second.position.y
    ) / 2;

    const velocity = {
      x: (
        first.velocity.x +
        second.velocity.x
      ) / 2,

      y: (
        first.velocity.y +
        second.velocity.y
      ) / 2
    };

    removeFruit(first);
    removeFruit(second);

    if(!pair){
      const result=addFruit(x,y,level);
      Body.setVelocity(result,velocity);
      result.pop=230;
      result.shakeGrace=Math.max(first.shakeGrace||0,second.shakeGrace||0);
    }
    award(level,x,y,pair);
    quietMs=0;
  }

  if (pendingMerges.length) {
    best = Math.max(
      best,
      score,
      readCounter(highKey())
    );

    saveCounters();
    updateStats();

    pendingMerges.length = 0;
  }
}

// Only fruit present during a basket shake (and its merged descendants)
 // receives temporary protection. Once completely outside, it is no longer a
 // playable body: no merges, points, coins, or ranking events can follow.
function spillFruit(fruit){
  const {x,y}=fruit.position;
  const side=x<CENTER?-1:1;
  spilledFruits.push({x,y,level:fruit.level,angle:fruit.angle,
    vx:side*Math.max(.35,Math.min(1.05,Math.abs(fruit.velocity.x)*.18)),
    vy:Math.max(0,fruit.velocity.y),spin:side*Math.max(.045,Math.abs(fruit.angularVelocity)),age:0});
  removeFruit(fruit);
}
let spillPlatforms=[];
function measureSpillPlatforms(){
  if(!spilledFruits.length){spillPlatforms=[];return}
  const r=game.getBoundingClientRect(),scale=WIDTH/r.width;
  if(!Number.isFinite(scale)){spillPlatforms=[];return}
  spillPlatforms=[...byId('controls').querySelectorAll('button:not([hidden])')].map(btn=>btn.getBoundingClientRect()).filter(b=>b.width&&b.height).map(b=>({left:(b.left-r.left)*scale,right:(b.right-r.left)*scale,top:(b.top-r.top)*scale-30}));
}
function stepSpills(){
  for(let i=spilledFruits.length-1;i>=0;i--){
    const f=spilledFruits[i];
    f.age+=STEP; f.vy+=.26*engine.gravity.y;
    const priorY=f.y;f.x+=f.vx;f.y+=f.vy;f.angle+=f.spin;
    // A little bounce on the visual ground, then rolling off the scene.
    const radius=RADII[f.level];
    let ground=FLOOR+65-radius,hitButton=false;
    if(f.vy>=0){
      for(const b of spillPlatforms){
        const top=b.top-radius;
        if(f.x+radius*.65<b.left||f.x-radius*.65>b.right||priorY>top+.7||f.y<top)continue;
        if(top<ground){ground=top;hitButton=true}
      }
    }
    if(priorY<=ground+.7&&f.y>=ground&&f.vy>=0){
      f.y=ground;f.vy=-f.vy*(hitButton?.38:.28);f.vx=Math.sign(f.vx)*Math.max(hitButton?2.05:1.8,Math.abs(f.vx)*.91);
      if(hitButton)f.buttonBounces=(f.buttonBounces||0)+1;
      if(Math.abs(f.vy)<.5)f.vy=0;
      f.spin=f.vx/RADII[f.level];
    }
    if(f.age>1800||f.y>FLOOR+190||f.x<-180||f.x>WIDTH+180)spilledFruits.splice(i,1);
  }
}
function checkShakenSpills(){
  for(const f of fruits){
    if(!(f.shakeGrace>0))continue;
    const {x,y}=f.position,r=RADII[f.level];
    // The curved outside edge of the basket narrows toward its base.
    const t=Math.max(0,Math.min(1,(y-RIM)/(FLOOR-RIM)));
    const edge=35+50*t**1.65-WALL/2;
    const exterior=y>=RIM&&((x+r<edge)||(x-r>WIDTH-edge));
    if(exterior||y>FLOOR+WALL+8||x+r<-10||x-r>WIDTH+10)spillFruit(f);
    else if(f.shakeGrace>1)f.shakeGrace--;
    // At the end of the grace period an airborne fruit near the rim/wall
    // keeps protection until safely inside, settled, or fully spilled.
    else if((y>=RIM&&x>edge+WALL&&x<WIDTH-edge-WALL&&f.speed<.25)||(y>=RIM+r&&x-r>=edge+WALL&&x+r<=WIDTH-edge-WALL))f.shakeGrace=0;
  }
}
function checkEscaped() {
  for (const fruit of fruits) {
    const { x, y } = fruit.position;
    const radius = RADII[fruit.level];

    const outside =
      x + radius < -10 ||
      x - radius > WIDTH + 10 ||
      y > FLOOR + WALL + 8;

    fruit.escapedFor = outside
      ? fruit.escapedFor + STEP
      : 0;

    if (fruit.escapedFor >= ESCAPE_DELAY) {
      if(fruit.shakeGrace>0){spillFruit(fruit);continue}
      if(shield){removeFruit(fruit);shield=false;wallet();continue}
      finishRound('ゲームオーバー！');
      return;
    }
  }
}

function clearBoard() {
  stopDropHold();
  resetTools();game.style.translate="";
  autoplay.stop();
  for (const fruit of fruits) {
    removeFruit(fruit);
  }

  pendingMerges.length = 0;
  spilledFruits.length=0;

  settling=false;
  settleMs=quietMs=0;
  effects.length=0;
  pointer=null;
  gameOver = false;
  cooldown = manualCooldown = 0;
  accumulator = 0;
  issuedCode = "";

  dropButton.disabled = false;
  byId('swap').disabled=false;

  if (message.open) {
    message.close();
  }
}

function restart(id=mode) {
  clearBoard();
  resetMode(id);
  score = 0;
  counted = false;
  currentLevel = randomLevel();
  nextLevel = randomLevel();
  currentX = CENTER;

  updateStats();

  dropButton.focus({
    preventScroll: true
  });
}

function frame(time) {
  const paused=!!target || document.hidden || !!document.querySelector('dialog[open]');
  const dt=paused||gameOver?0:Math.max(0,time-(lastFrame??time));
  lastFrame=time;
  if(!paused && !gameOver){
    measureSpillPlatforms();
    accumulator+=Math.min(dt,STEP*5);
    while(accumulator>=STEP && !gameOver){
      cooldown=Math.max(0,cooldown-STEP);
      manualCooldown=Math.max(0,manualCooldown-STEP);
      toolStep();Engine.update(engine,STEP);
      checkShakenSpills();stepSpills();
      mergeFruits();
      checkEscaped();
      accumulator-=STEP;
    }
    tickRules(dt);
    const locked=cooldown>0||settling;
    if(dropHold!==null&&(!canBeginDrop()||autoplay.active))stopDropHold();
    if(dropHold!==null&&time>=dropHold.next&&canAct()&&!autoplay.active){
      repeatDrop(time);
    }
    const dropLocked=settling;
    if(dropButton.disabled!==dropLocked)dropButton.disabled=dropLocked;
    if(byId('swap').disabled!==locked)byId('swap').disabled=locked;
    if(!settling&&!gameOver)autoplay.tick(time);
  }
  if(!paused && !gameOver)draw(dt);
  requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange',()=>{lastFrame=undefined;pointer=null;stopDropHold();});
new MutationObserver(()=>{lastFrame=undefined;pointer=null;stopDropHold();}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});

function notifySave(text, error = false) {
  const status = byId("saveStatus");

  status.toggleAttribute(
    "data-error",
    error
  );

  status.textContent = text;
}

function makeSave() {
  if(gameOver||settling){notifySave('プレイ中に発行してね。',true);return;}
  const data = {
    score,
    best,
    plays,
    counted,
    currentLevel,
    nextLevel,
    currentX,
    cooldown,
    mode,round,

    fruits: [...fruits].map(fruit => ({
      x: fruit.position.x,
      y: fruit.position.y,
      vx: fruit.velocity.x,
      vy: fruit.velocity.y,
      angle: fruit.angle,
      spin: fruit.angularVelocity,
      level: fruit.level,
      escapedFor: fruit.escapedFor
    }))
  };

  issuedCode =
    "SUIKA7-" +
    btoa(JSON.stringify(data));

  saveInput.value = issuedCode;

  notifySave("セーブコードを発行しました。");
}

async function copySave() {
  if (!issuedCode) {
    makeSave();
    if(!issuedCode)return;
  }

  saveInput.value = issuedCode;

  const code = issuedCode;

  try {
    await navigator.clipboard.writeText(code);
  } catch {
    if (saveInput.value !== code) {
      return;
    }

    saveInput.focus({
      preventScroll: true
    });

    saveInput.select();

    let copied = false;

    try {
      copied = document.execCommand("copy");
    } catch {
      // 選択された入力欄から手動でコピーできます。
    }

    if (!copied) {
      notifySave(
        "自動コピーできませんでした。選択したコードを手動でコピーしてください。",
        true
      );

      return;
    }
  }

  if (saveInput.value === code) {
    notifySave("コピーしました。");
  }
}

function numberIn(
  value,
  min,
  max,
  integer = false
) {
  if (
    !Number.isFinite(value) ||
    value < min ||
    value > max ||
    (
      integer &&
      !Number.isSafeInteger(value)
    )
  ) {
    throw new Error("Invalid save value");
  }

  return value;
}

function parseSave(code) {
  const legacy = code.startsWith("SUIKA5-");

  if (
    (
      !legacy &&
      !code.startsWith("SUIKA6-") && !code.startsWith("SUIKA7-")
    ) ||
    code.length > 160000
  ) {
    throw new Error("Unknown save format");
  }

  const data = JSON.parse(
    atob(code.slice(7))
  );

  if (
    !Array.isArray(data.fruits) ||
    data.fruits.length > 500 ||
    typeof data.mode!=="string" || !Object.hasOwn(SuikaModes,data.mode) ||
    (!code.startsWith("SUIKA7-")&&!["normal","slippery"].includes(data.mode)) ||
    (
      !legacy &&
      typeof data.counted !== "boolean"
    )
  ) {
    throw new Error("Invalid save data");
  }

  // 旧形式は保存元の画面サイズとスクロール位置を記録していません。
  const rect = game.getBoundingClientRect();

  const offsetX = legacy
    ? rect.left
    : 0;

  const offsetY = legacy
    ? rect.top + window.scrollY
    : 0;

  const readLevel = value => numberIn(
    value,
    0,
    FRUITS.length - 1,
    true
  );

  const readPosition = value => numberIn(
    value,
    -20000,
    20000
  );

  return {
    score: numberIn(
      data.score,
      0,
      Number.MAX_SAFE_INTEGER - 100,
      true
    ),

    best: numberIn(
      data.best,
      0,
      Number.MAX_SAFE_INTEGER - 100,
      true
    ),

    plays: numberIn(
      data.plays,
      0,
      Number.MAX_SAFE_INTEGER - 100,
      true
    ),

    counted: legacy
      ? data.fruits.length > 0 || data.score > 0
      : data.counted,

    currentLevel: readLevel(data.currentLevel),
    nextLevel: readLevel(data.nextLevel),

    currentX:
      readPosition(data.currentX) -
      offsetX,

    cooldown: legacy
      ? 0
      : numberIn(
          data.cooldown,
          0,
          DROP_DELAY
        ),

    mode: data.mode,
    round:readRound(data),

    fruits: data.fruits.map(fruit => ({
      x: readPosition(fruit.x) - offsetX,
      y: readPosition(fruit.y) - offsetY,

      vx: numberIn(
        fruit.vx,
        -1000,
        1000
      ),

      vy: numberIn(
        fruit.vy,
        -1000,
        1000
      ),

      angle: numberIn(
        fruit.angle,
        -1e9,
        1e9
      ),

      spin: legacy
        ? 0
        : numberIn(
            fruit.spin,
            -1000,
            1000
          ),

      escapedFor: legacy
        ? 0
        : numberIn(
            fruit.escapedFor,
            0,
            ESCAPE_DELAY
          ),

      level: readLevel(fruit.level)
    }))
  };
}

function loadSave() {
  let data;

  try {
    data = parseSave(
      saveInput.value.trim()
    );
  } catch {
    notifySave(
      "セーブコードが正しくありません。",
      true
    );

    return;
  }

  clearBoard();

  resetMode(data.mode);
  imported=true;round=data.round;
  score = data.score;
  (globalThis.MiniQuality?.block(),globalThis.MiniRank?.assist());

  best = Math.max(
    best,
    score,
    data.best,
    readCounter(highKey())
  );

  plays = Math.max(
    plays,
    data.plays,
    readCounter("suikaPlays")
  );

  counted = data.counted;
  globalThis.SuikaRanking?.setPlaying(counted);
  currentLevel = data.currentLevel;
  nextLevel = data.nextLevel;
  cooldown = manualCooldown = data.cooldown;

  dropButton.disabled = false;
  byId('swap').disabled=cooldown>0;

  setAim(data.currentX);



  for (const saved of data.fruits) {
    const fruit = addFruit(
      saved.x,
      saved.y,
      saved.level
    );

    Body.setVelocity(fruit, {
      x: saved.vx,
      y: saved.vy
    });

    Body.setAngle(
      fruit,
      saved.angle
    );

    Body.setAngularVelocity(
      fruit,
      saved.spin
    );

    fruit.escapedFor = saved.escapedFor;
  }

  saveCounters();
  updateStats();

  notifySave("読み込みました。");
}

byId("moveLeft").addEventListener(
  "click",
  () => { if (!autoplay.active) move(-1); }
);

byId("moveRight").addEventListener(
  "click",
  () => { if (!autoplay.active) move(1); }
);

// All falling gestures share one owner and the existing cooldown.
// Board drags remain aim-only until stationary (or released).
const HOLD_DELAY=330;
let dropHold=null,lastDropPointer=-Infinity;
function stopDropHold(e){
  const held=dropHold;if(!held)return;
  if(e&&'pointerId'in e&&e.pointerId!==held.pointerId)return;
  if(e&&e.type==='keyup'&&held.key!==e.code&&held.key!==e.key)return;
  dropHold=null;dropButton.removeAttribute('data-holding');
  if(held.source==='button')lastDropPointer=performance.now();
  if(held.source==='board')pointer=null;
  if(held.element&&held.pointerId!==undefined){
    try{if(held.element.hasPointerCapture(held.pointerId))held.element.releasePointerCapture(held.pointerId)}catch{}
  }
}
function repeatDrop(time){
  if(!dropHold||!canAct()||autoplay.active)return;
  if(dropHold.source==='board')setAim(dropHold.aim);
  dropFruit();dropHold.dropped=true;dropHold.next=time+130;
}
function beginDropHold(source,{pointerId,key,element,aim,x,y}={}){
  if(dropHold||autoplay.active||!canBeginDrop())return false;
  const now=performance.now();
  dropHold={source,pointerId,key,element,aim,x,y,dropped:false,next:now+HOLD_DELAY};
  if(element&&pointerId!==undefined){try{element.setPointerCapture(pointerId)}catch{}}
  dropButton.setAttribute('data-holding','');
  if(source!=='board'&&canAct()){
    repeatDrop(now);dropHold.next=now+HOLD_DELAY;
  }
  return true;
}
dropButton.style.touchAction='none';
dropButton.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return;
  if(beginDropHold('button',{pointerId:e.pointerId,element:dropButton})){
    e.preventDefault();lastDropPointer=performance.now();
  }
});
window.addEventListener('pointerup',e=>{
  if(dropHold?.source==='button'&&e.pointerId===dropHold.pointerId)stopDropHold(e);
},true);
window.addEventListener('pointercancel',stopDropHold,true);
dropButton.addEventListener('lostpointercapture',stopDropHold);
window.addEventListener('blur',()=>stopDropHold());
document.addEventListener('focusin',e=>{
  const held=dropHold;if(!held||held.source!=='key')return;
  if(e.target instanceof Element&&(e.target.closest('input,select,textarea,[contenteditable],aside,dialog')||
     (held.key!=='ArrowDown'&&e.target!==dropButton)))stopDropHold();
});
dropButton.addEventListener('click',e=>{
  // Pointer/physical keyboard gestures are already handled. Programmatic or
  // assistive-technology activation remains an ordinary single drop.
  if(e.detail>0&&performance.now()-lastDropPointer<900)return;
  if(!dropHold&&!autoplay.active)dropFruit();
});

byId("makeSave").addEventListener(
  "click",
  makeSave
);

byId("copySave").addEventListener(
  "click",
  copySave
);

byId("loadSave").addEventListener(
  "click",
  loadSave
);

byId("restart").addEventListener(
  "click",
  () => restart()
);

message.addEventListener(
  "cancel",
  event => event.preventDefault()
);

function aimFromPointer(event) {
  const rect = game.getBoundingClientRect();

  setAim(
    (
      event.clientX -
      rect.left
    ) * WIDTH / rect.width
  );
}

let pointer=null;
function boardAim(event){
  const rect=game.getBoundingClientRect();
  return (event.clientX-rect.left)*WIDTH/rect.width;
}
game.addEventListener('pointerdown',event=>{
  if(target){event.preventDefault();if(event.isPrimary)selectFruit(event);return}
  if(!event.isPrimary||event.button!==0)return;
  const aim=boardAim(event);
  if(!beginDropHold('board',{pointerId:event.pointerId,element:game,aim,x:event.clientX,y:event.clientY}))return;
  event.preventDefault();pointer=event.pointerId;setAim(aim);
});
game.addEventListener('pointermove',event=>{
  if(autoplay.active)return;
  const held=dropHold;
  if(held?.source==='board'&&event.pointerId===held.pointerId){
    held.aim=boardAim(event);setAim(held.aim);
    if(Math.hypot(event.clientX-held.x,event.clientY-held.y)>6){
      held.x=event.clientX;held.y=event.clientY;
      held.next=performance.now()+HOLD_DELAY;
    }
    return;
  }
  if(!held&&event.pointerType==='mouse'&&canAct())aimFromPointer(event);
});
game.addEventListener('pointerup',event=>{
  const held=dropHold;
  if(held?.source!=='board'||event.pointerId!==held.pointerId)return;
  const short=!held.dropped;
  if(short&&canAct()&&!autoplay.active){setAim(boardAim(event));dropFruit()}
  stopDropHold(event);
});
game.addEventListener('lostpointercapture',stopDropHold);

function ignoreGameKey(event){
  return event.isComposing||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||
    (event.target instanceof Element&&event.target.closest('input,select,textarea,[contenteditable],aside,dialog'));
}
window.addEventListener('keydown',event=>{
  if(ignoreGameKey(event))return;
  const key=event.code||event.key;
  const isDrop=event.key==='ArrowDown'||(event.target===dropButton&&(key==='Space'||event.key===' '||event.key==='Enter'));
  if(isDrop){
    if(!canBeginDrop()||autoplay.active)return;
    event.preventDefault();
    if(!event.repeat)beginDropHold('key',{key});
    return;
  }
  if(!canAct()||autoplay.active)return;
  if(event.key==='ArrowLeft')move(-1);
  else if(event.key==='ArrowRight')move(1);
  else return;
  event.preventDefault();
});
window.addEventListener('keyup',event=>{
  if(dropHold?.source==='key'&&(dropHold.key===event.code||dropHold.key===event.key)){
    event.preventDefault();stopDropHold(event);
  }
},true);


// Inventory is device-local and deliberately separate from shareable board codes.
const walletKey='suika.garden.bag.v1';
const goods=[
 ['shake','🧺','かごゆらし',12,'左右に3回揺らして、すき間を詰める'],
 ['delete','🪄','ひとつ消し',22,'タップした果物を1個消す'],
 ['shrink','🫧','ミニサイズ',14,'選んだ果物を1段階小さくする'],
 ['pair','🧲','なかま磁石',18,'一番近い同じ種類の2個を引き寄せる'],
 ['windL','🌬️','左の風',8,'かごの中をまとめて左へ寄せる'],
 ['windR','🍃','右の風',8,'かごの中をまとめて右へ寄せる'],
 ['copy','🪞','まねっこ',20,'手元の果物を、選んだ果物と同じにする（ももまで）'],
 ['swapNext','🔄','先取り',6,'手元と「つぎ」を入れ替える'],
 ['rescue','🛟','お助け浮き輪',25,'この回で次にかごの外に落ちた1個を自動で回収'],
 ['clean','🧹','小粒そうじ',32,'さくらんぼといちごをまとめて消す']
];
// Hand-authored fallback illustrations. The raster image-generation service
// is currently unavailable; the illustrations are intentionally replaceable.
const itemArt={
 shake:'<path d="M28 59Q64 37 100 59L92 101H36Z" fill="url(#gold)" stroke="#704a1a" stroke-width="4"/><path d="M43 59Q42 21 65 21Q88 21 86 59" fill="none" stroke="#bd8234" stroke-width="8"/><path d="M34 72H94M37 84H91M45 60L47 100M58 60L59 100M72 60L71 100M85 60L82 100" stroke="#986424" stroke-width="3"/><path d="M19 42Q7 60 19 79M109 42Q121 60 109 79" fill="none" stroke="#efa745" stroke-width="5" stroke-linecap="round"/>',
 delete:'<path d="M29 101L79 43" stroke="#563b86" stroke-width="15" stroke-linecap="round"/><path d="M29 101L79 43" stroke="#bca9fa" stroke-width="7" stroke-linecap="round"/><path d="M87 14L95 34L116 39L99 54L102 77L83 66L63 76L67 54L51 38L73 34Z" fill="url(#gold)" stroke="#c58820" stroke-width="3"/><circle cx="34" cy="37" r="6" fill="#eab9ff"/>',
 shrink:'<circle cx="64" cy="64" r="42" fill="#92dff0" fill-opacity=".6" stroke="#42a8cd" stroke-width="5"/><circle cx="64" cy="76" r="21" fill="url(#orange)"/><path d="M63 57Q68 44 80 51Q76 63 63 57" fill="#5aa854"/><path d="M31 51Q36 32 51 28" fill="none" stroke="white" stroke-width="7" stroke-linecap="round"/><circle cx="105" cy="23" r="8" fill="#b9f0f6" stroke="#64b6d3" stroke-width="2"/>',
 pair:'<path d="M24 36V69Q24 106 64 106Q104 106 104 69V36" fill="none" stroke="#773934" stroke-width="25"/><path d="M24 36V69Q24 106 64 106" stroke="#f25955" stroke-width="19" fill="none"/><path d="M64 106Q104 106 104 69V36" stroke="#358ac7" stroke-width="19" fill="none"/><path d="M13 29H35V49H13ZM93 29H115V49H93Z" fill="#eef0ef"/><path d="M52 34Q65 8 79 34" fill="none" stroke="#568444" stroke-width="4"/><circle cx="50" cy="39" r="13" fill="#e94b57"/><circle cx="78" cy="39" r="13" fill="#cb3642"/>',
 windL:'<path d="M109 42H39Q21 42 21 28Q21 16 35 16" fill="none" stroke="#55b7eb" stroke-width="10" stroke-linecap="round"/><path d="M116 65H22L38 50M22 65L38 80" fill="none" stroke="#358ac7" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M94 92H48Q35 92 35 106" stroke="#9cdaee" stroke-width="8" fill="none" stroke-linecap="round"/>',
 windR:'<path d="M20 43H88Q106 43 106 27Q106 17 92 17" fill="none" stroke="#92c66a" stroke-width="10" stroke-linecap="round"/><path d="M12 66H106L90 51M106 66L90 81" fill="none" stroke="#4caa5e" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M40 95Q64 70 82 96Q62 116 40 95" fill="#73bc5a" stroke="#377d42" stroke-width="3"/>',
 copy:'<path d="M64 80L54 114H74L64 80" fill="url(#gold)" stroke="#aa7933" stroke-width="4"/><ellipse cx="64" cy="46" rx="37" ry="39" fill="url(#gold)" stroke="#a4772f" stroke-width="4"/><ellipse cx="64" cy="46" rx="28" ry="30" fill="#aee3e9" stroke="#e3b75f" stroke-width="3"/><path d="M45 49Q50 29 63 25" stroke="#f7ffff" stroke-width="6" stroke-linecap="round" fill="none"/><circle cx="71" cy="54" r="10" fill="#fc9e42"/>',
 swapNext:'<circle cx="46" cy="65" r="20" fill="url(#orange)"/><circle cx="84" cy="65" r="19" fill="#8bc664" stroke="#4a9052" stroke-width="3"/><path d="M26 44Q50 2 95 31L106 40M106 40L90 42M106 40L102 23" fill="none" stroke="#459c66" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M102 86Q78 122 33 97L22 88M22 88L39 86M22 88L27 105" fill="none" stroke="#d59c32" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>',
 rescue:'<circle cx="64" cy="64" r="43" stroke="#d95e36" stroke-width="25" fill="none"/><circle cx="64" cy="64" r="43" stroke="#fff4de" stroke-width="23" stroke-dasharray="19 43" fill="none"/><path d="M28 28Q21 64 30 98M98 28Q110 64 98 98" fill="none" stroke="#a84d31" stroke-width="4" stroke-linecap="round"/>',
 clean:'<path d="M85 16L60 82" stroke="#955b31" stroke-width="10" stroke-linecap="round"/><path d="M43 57L75 69L80 114L19 90Z" fill="url(#gold)" stroke="#b98032" stroke-width="4"/><path d="M47 68L28 92M57 72L43 100M66 77L59 107" stroke="#a97931" stroke-width="3"/><circle cx="99" cy="98" r="11" fill="#e74e51"/><path d="M99 87L105 76" stroke="#52894d" stroke-width="4"/>'
};
function artUrl(id){
  const body=itemArt[id];if(!body)return '';
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><defs><linearGradient id="gold" x2="0" y2="1"><stop stop-color="#ffdc88"/><stop offset="1" stop-color="#c88b37"/></linearGradient><radialGradient id="orange" cx=".25" cy=".2" r=".85"><stop stop-color="#ffd289"/><stop offset="1" stop-color="#f28a2e"/></radialGradient></defs><ellipse cx="64" cy="117" rx="39" ry="6" fill="#604f3a" opacity=".14"/>${body}</svg>`;
  return 'data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(svg);
}
function artImage(id,className='item-art'){
  const img=document.createElement('img');img.className=className;img.src=artUrl(id);img.alt='';img.draggable=false;return img;
}
function validReceipt(raw){
  if(!raw||typeof raw.id!=='string'||!/^SG-[A-Z0-9-]{5,60}$/.test(raw.id)||!Number.isFinite(raw.at)||!Array.isArray(raw.lines)||raw.lines.length>10)return null;
  const lines=[];
  for(const row of raw.lines){
    const item=goods.find(g=>g[0]===row.id);
    if(!item||!Number.isSafeInteger(row.quantity)||row.quantity<1||row.quantity>99||row.price!==item[3])return null;
    lines.push({id:row.id,quantity:row.quantity,price:row.price});
  }
  const subtotal=lines.reduce((n,r)=>n+r.quantity*r.price,0);
  const quantity=lines.reduce((n,r)=>n+r.quantity,0),rate=quantity>=20?15:quantity>=10?10:quantity>=5?5:0;
  if(raw.rate!==rate||raw.discount!==Math.floor(subtotal*rate/100)||raw.subtotal!==subtotal||!Number.isSafeInteger(raw.discount)||raw.discount<0||raw.discount>subtotal||raw.total!==subtotal-raw.discount||!Number.isSafeInteger(raw.balance)||raw.balance<0)return null;
  return {id:raw.id,at:raw.at,lines,subtotal,discount:raw.discount,total:raw.total,balance:raw.balance,rate:raw.rate};
}
function readBag(strict=false){
  const starter=()=>({coins:40,items:{shake:1,delete:1},receipts:[]});
  let raw;
  try{
    const saved=localStorage.getItem(walletKey);
    if(saved===null)return starter();
    raw=JSON.parse(saved);
    if(!raw||!Number.isSafeInteger(raw.coins)||raw.coins<0)throw new Error('Invalid wallet');
  }catch(e){if(strict)throw e;return starter()}
  const items={};
  for(const [id] of goods)if(Number.isSafeInteger(raw.items?.[id])&&raw.items[id]>0)items[id]=raw.items[id];
  const receipts=Array.isArray(raw.receipts)?raw.receipts.map(validReceipt).filter(Boolean).slice(-12):[];
  return {coins:raw.coins,items,receipts};
}
let bag=readBag(), earned=0, used=false, imported=false, shield=false, target='', sway=0, wind=0, magnet=null, starting=true;
const shop=byId('gardenShop');
const quick=document.createElement('div');quick.id='ownedTools';quick.setAttribute('aria-label','所持アイテム');
const shelfNav=document.createElement('div');shelfNav.id='ownedToolsNav';shelfNav.hidden=true;
byId('toolRow').append(shelfNav,quick);
byId('bagOpen').replaceChildren(document.createTextNode('ショップ '),byId('purse'));
const quickStyle=document.createElement('style');quickStyle.textContent=`
#ownedTools{display:grid;grid-auto-flow:column;grid-auto-columns:calc((100% - 6px)/2);width:min(100%,510px);gap:6px;align-items:stretch;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;scrollbar-width:none;touch-action:pan-x;overscroll-behavior-x:contain}#ownedTools::-webkit-scrollbar{display:none}
#ownedTools[hidden]{display:none}
#ownedTools article{scroll-snap-align:start;min-width:0;display:grid;grid-template-columns:39px minmax(0,1fr) 44px;align-items:center;gap:3px;padding:3px;background:#fff6df;border:1px solid #e2c486;border-radius:13px}
#ownedTools .item-art{width:39px;height:39px;object-fit:contain}
#ownedTools button{min-height:44px;padding:5px 4px;border-radius:9px;font-size:12px;line-height:1.15;white-space:normal;box-shadow:none}
#ownedTools .use-tool{background:#186b51;color:white;font-weight:800;border:1px solid #114b38}
#ownedTools .detail-tool{background:#fff;color:#215346;border:1px solid #c6a96e}
#ownedTools .tool-count{display:block;font-size:12px}
#suikaAuto .suika-speed-label{display:flex;justify-content:space-between;align-items:center;gap:6px;margin:8px 0 0;font-weight:800;font-size:13px}
#suikaSpeedValue{color:#ffe58a;font-size:12px;text-align:right}
#suikaAutoSpeed{display:block;width:100%;height:42px;margin:0;padding:0;min-height:42px;accent-color:#f6cf60;touch-action:pan-y;cursor:pointer;box-sizing:border-box}
#suikaSpeedScale{position:relative;height:23px;margin:0 9px;font-size:10px;color:#e1f7ee}
#suikaSpeedScale span{position:absolute;transform:translateX(-50%);text-align:center;white-space:nowrap}
#suikaSpeedScale span::before{content:"";display:block;background:currentColor;width:1px;height:5px;margin:0 auto 2px}
.suika-speed-ends{display:flex;justify-content:space-between;font-size:10px;color:#bddbd1;margin:2px 0 6px}
#suikaAuto>small{display:block;margin:4px 0 8px}
#ownedToolsNav{display:flex;gap:4px;align-items:center;justify-content:center;font-size:12px;white-space:nowrap}
#ownedToolsNav[hidden]{display:none}#ownedToolsNav .swipe-hint{margin-left:2px;color:#52725d}@media(max-width:600px){#ownedToolsNav .swipe-hint{display:none}#ownedToolsNav{gap:2px}}
#ownedToolsNav button{min-height:34px;min-width:30px;padding:3px 5px;background:#fff;color:#215346}
#ownedTools .item-name{display:block;font-size:11px;font-weight:700;line-height:1.1;overflow-wrap:anywhere}
#ownedTools .empty{grid-column:1/-1;font-size:12px;color:#546a52}
#toolFlag[role=status]{overflow-wrap:anywhere}
#dropFruit[data-holding]{filter:brightness(.88)}
#toolRow[hidden],#targetBar[hidden]{display:none!important}
#gardenShop{width:min(92vw,800px);max-height:min(90dvh,760px)}
#stock article{display:grid;grid-template-columns:64px minmax(0,1fr);align-items:center}
#stock .item-art{width:64px;height:64px;grid-row:span 2}
#stock .shop-actions{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:5px;align-items:center}
#stock .quantity{display:inline-flex;align-items:center;gap:5px}
#stock .quantity button,.cart-lines button{min-width:44px;min-height:44px;padding:4px 8px}
#stock button,.shop-tabs button,.cart-lines button,.detail-card button{min-height:44px}
#stock .cart-add{background:#1b7056;color:white;flex:1;font-weight:800}
#stock .product-info{display:grid;gap:5px;min-width:0;text-align:left}
#stock .product-info p{grid-column:auto;font-size:13px;line-height:1.5;color:#435c49}
#stock .product-info .cart-count{display:inline-block;padding:4px 7px;background:#e6f3d8;border:1px solid #a6cc7b;border-radius:8px;color:#285b2a;font-weight:850;width:max-content;max-width:100%}
#stock .add-feedback{grid-column:1/-1;font-size:13px;color:#146340;font-weight:850;min-height:18px}
#stock article[data-cart-added],#openCart[data-cart-added]{animation:cart-confirm .45s ease-out}
@keyframes cart-confirm{0%{box-shadow:0 0 0 2px #39b36c}50%{box-shadow:0 0 0 5px #39b36c55}100%{box-shadow:none}}
@media(prefers-reduced-motion:reduce){#stock article[data-cart-added],#openCart[data-cart-added]{animation:none}}
.shop-tabs{display:flex;gap:7px;flex-wrap:wrap;padding:8px 0;justify-content:space-between}
.shop-tabs button{background:#1b7056;color:white}
#gardenShop .cart-panel[hidden],#gardenShop #stock[hidden]{display:none!important}
.cart-lines article{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:8px 0;border-bottom:1px solid #e4d7b5}
.cart-lines .item-art{width:42px;height:42px}
.cart-lines .line-total{margin-left:auto;font-weight:800}
.cart-summary{margin:12px 0;padding:12px;background:#fff5d9;border-radius:12px;display:grid;grid-template-columns:1fr auto;gap:7px}
.cart-summary b{text-align:right}.cart-summary .discount{color:#207c43}
.cart-total{font-size:20px;color:#176448}
#shopCheckout{min-height:50px;width:100%;background:#196d50;color:white;font-size:17px;font-weight:850}
.detail-card{width:min(88vw,420px);max-height:88dvh;overflow:auto;text-align:center}
.detail-card .item-art{width:140px;height:140px;background:#fff9e9;border-radius:24px;border:1px solid #e7d8b3;display:block;margin:8px auto}
.detail-card button{margin:5px}
.receipt-paper{background:#fffdf5;color:#332e25;max-width:340px;margin:10px auto;padding:18px;font:14px/1.55 ui-monospace,monospace;border:1px solid #ddd0b1;box-shadow:0 6px 15px #57482b24;text-align:left}
.receipt-paper h3,.receipt-paper .receipt-logo{text-align:center;margin:3px 0}
.receipt-paper .receipt-logo{font-size:22px;font-weight:800}
.receipt-paper hr{border:0;border-top:1px dashed #a18e68;margin:9px 0}
.receipt-paper .receipt-line{display:flex;justify-content:space-between;gap:8px}
.receipt-paper .receipt-line strong{text-align:right;white-space:nowrap}
.receipt-paper .receipt-discount{color:#197746}
.receipt-paper .receipt-end{text-align:center;margin:14px 0 0}
@media(max-width:430px){#ownedTools article{grid-template-columns:30px minmax(0,1fr) 40px}#ownedTools .item-art{width:30px;height:30px}#stock article{grid-template-columns:54px minmax(0,1fr)}#stock .item-art{width:54px;height:54px}}
`;document.head.append(quickStyle);
byId('toolFlag').setAttribute('role','status');
const detailDialog=document.createElement('dialog');detailDialog.id='itemDetail';detailDialog.className='basket detail-card';document.body.append(detailDialog);
let quickSnapshot='';
function syncShelfArrows(){
  const prev=shelfNav.querySelector('[data-dir="-1"]'),next=shelfNav.querySelector('[data-dir="1"]');
  if(!prev||!next)return;
  prev.disabled=quick.scrollLeft<2;
  next.disabled=quick.scrollLeft>=quick.scrollWidth-quick.clientWidth-2;
}
quick.addEventListener('scroll',syncShelfArrows,{passive:true});
window.addEventListener('resize',syncShelfArrows);
function renderOwned(force=false){
  const snapshot=goods.map(([id])=>bag.items[id]||0).join(',');
  if(!force&&snapshot===quickSnapshot)return;
  const retained=quick.scrollLeft;
  quickSnapshot=snapshot;quick.replaceChildren();shelfNav.replaceChildren();shelfNav.hidden=true;
  const owned=goods.filter(([id])=>bag.items[id]>0);
  for(const [id,,name] of owned){
    const count=bag.items[id];
    const card=document.createElement('article'),btn=document.createElement('button'),detail=document.createElement('button');
    btn.type=detail.type='button';btn.className='use-tool';btn.dataset.tool=id;btn.innerHTML='<span class="item-name">'+name+'</span><span class="tool-count">使う ×'+count+'</span>';btn.title=name+'を使う';
    btn.setAttribute('aria-label',name+' '+count+'個、使う');btn.onclick=()=>{stopDropHold();applyTool(id)};
    detail.className='detail-tool';detail.textContent='詳細';detail.setAttribute('aria-label',name+'の詳細');detail.onclick=()=>showItemDetail(id);
    card.title=name;card.append(artImage(id),btn,detail);quick.append(card);
  }
  if(owned.length>2){const nav=shelfNav;nav.className='shelf-nav';nav.hidden=false;
    const prev=document.createElement('button'),next=document.createElement('button'),label=document.createElement('span');
    prev.type=next.type='button';prev.textContent='◀';next.textContent='▶';prev.dataset.dir='-1';next.dataset.dir='1';
    prev.setAttribute('aria-label','前のアイテムへ');next.setAttribute('aria-label','次のアイテムへ');
    const move=direction=>quick.scrollBy({left:direction*(quick.firstElementChild?.getBoundingClientRect().width+6||quick.clientWidth/2),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
    prev.onclick=()=>move(-1);next.onclick=()=>move(1);
    label.textContent='所持'+owned.length+'種';label.setAttribute('aria-label','所持 '+owned.length+' 種類、横にスワイプ');const hint=document.createElement('small');hint.className='swipe-hint';hint.textContent='横スワイプ';label.append(hint);nav.append(prev,label,next);
    quick.scrollLeft=retained;requestAnimationFrame(syncShelfArrows);
  }
  if(!owned.length){const note=document.createElement('small');note.className='empty';note.textContent='所持アイテムなし';quick.append(note);}
}
function showItemDetail(id){
  const item=goods.find(g=>g[0]===id);if(!item)return;
  stopDropHold();pointer=null;refreshBag();wallet();
  const [, ,name,price,desc]=item;
  detailDialog.replaceChildren();const title=document.createElement('h2');title.textContent=name;
  const description=document.createElement('p');description.textContent=desc+'。';
  const info=document.createElement('p');info.textContent='価格：'+price+' コイン　／　所持：'+(bag.items[id]||0)+' 個';
  const hint=document.createElement('small');hint.textContent='使用した回は共有ランキング対象外となるよ。';
  const close=document.createElement('button');close.type='button';close.textContent='閉じる';close.onclick=()=>detailDialog.close();
  const use=document.createElement('button');use.type='button';use.textContent='使う';use.disabled=!(bag.items[id]>0)||starting||picker.open||gameOver||settling;
  use.onclick=()=>{detailDialog.close();applyTool(id)};
  detailDialog.append(title,artImage(id),description,info,hint,document.createElement('br'),close,use);
  if(!detailDialog.open)detailDialog.showModal();
}
function toolNotice(note){if(shop.open)renderShop(note);else{refreshBag();wallet();byId('toolFlag').textContent=note}}

function wallet(){
  byId('purse').textContent='🪙 '+bag.coins;
  byId('shopTotal').textContent='🪙 '+bag.coins;
  byId('startStore').textContent='ショップ　🪙 '+bag.coins;
  byId('toolFlag').textContent=(shield?'🛟 ':'')+(used?'アイテムありランキング':'合体でコイン獲得');renderOwned();
}
function refreshBag(){
  try{bag=readBag(true);byId('storeWarn').hidden=true;return true}
  catch{byId('storeWarn').hidden=false;return false}
}
// Never persist a wallet snapshot from an earlier page visit.
function mutateBag(change){
  if(!refreshBag())return false;
  const next={coins:bag.coins,items:{...bag.items},receipts:[...bag.receipts]};
  if(!change(next)){wallet();return false}
  try{localStorage.setItem(walletKey,JSON.stringify(next))}
  catch{byId('storeWarn').hidden=false;wallet();return false}
  bag=next;wallet();return true;
}
function earn(level,pair){
  if(imported||autoplay.active||window.GameTutorial?.training)return;
  const n=(pair?8:Math.max(1,Math.floor((level+1)/3)))+Math.min(1,Math.max(0,round.chain-1));
  if(mutateBag(next=>{next.coins+=n;return true}))earned+=n;
}
function stopTarget(){
  target='';byId('targetBar').hidden=true;byId('toolRow').hidden=false;
}
function resetTools(){
  earned=0;used=imported=shield=false;sway=wind=0;magnet=null;
  stopTarget();wallet();
}
// The cart changes no wallet data until a successful checkout. A checkout
// writes both the inventory and receipt in the same localStorage record.
const cart=new Map(),draftAmounts=new Map();
let cartBusy=false,shopView='catalog',shownReceipt=null,checkoutId=null;
const shopTabs=document.createElement('nav');shopTabs.className='shop-tabs';
const catalogButton=document.createElement('button'),cartButton=document.createElement('button'),lastReceiptButton=document.createElement('button');
catalogButton.type=cartButton.type=lastReceiptButton.type='button';
catalogButton.textContent='商品一覧';cartButton.id='openCart';lastReceiptButton.textContent='前回のレシート';
catalogButton.onclick=()=>{if(!cartBusy){shopView='catalog';renderShop()}};
cartButton.onclick=()=>{if(!cartBusy){shopView='cart';renderShop()}};
lastReceiptButton.onclick=()=>{if(!cartBusy&&refreshBag()&&bag.receipts.length){shownReceipt=bag.receipts.at(-1);shopView='receipt';renderShop()}};
shopTabs.append(catalogButton,cartButton,lastReceiptButton);
byId('stock').before(shopTabs);
const cartPanel=document.createElement('section');cartPanel.id='cartPanel';cartPanel.className='cart-panel';byId('stock').after(cartPanel);
function totals(rows=cart){
  const lines=goods.filter(g=>rows.get(g[0])>0).map(g=>({id:g[0],price:g[3],quantity:rows.get(g[0])}));
  const quantity=lines.reduce((n,r)=>n+r.quantity,0),subtotal=lines.reduce((n,r)=>n+r.price*r.quantity,0);
  const rate=quantity>=20?15:quantity>=10?10:quantity>=5?5:0;
  const discount=Math.floor(subtotal*rate/100);
  return {lines,quantity,subtotal,rate,discount,total:subtotal-discount};
}
function addCount(id,delta){
  if(cartBusy)return;
  const q=Math.min(99,Math.max(0,(cart.get(id)||0)+delta));
  if(q)cart.set(id,q);else cart.delete(id);
  checkoutId=null;renderShop();
}
function shopBtn(label,action){
  const btn=document.createElement('button');btn.type='button';btn.textContent=label;btn.disabled=cartBusy;btn.onclick=action;return btn;
}
function renderReceipt(receipt){
  const paper=document.createElement('article');paper.className='receipt-paper';
  const add=(tag,txt,className)=>{const el=document.createElement(tag);el.textContent=txt;if(className)el.className=className;paper.append(el);return el};
  const line=(label,value,cls)=>{const el=document.createElement('div');el.className='receipt-line '+(cls||'');const left=document.createElement('span'),right=document.createElement('strong');left.textContent=label;right.textContent=value;el.append(left,right);paper.append(el)};
  add('div','SUIKA GARDEN','receipt-logo');add('h3','お買い上げレシート');
  add('div','決済日時 '+new Date(receipt.at).toLocaleString('ja-JP',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'}));add('div','伝票番号 '+receipt.id);add('hr','');
  for(const r of receipt.lines){const item=goods.find(g=>g[0]===r.id);line(item[2]+' ×'+r.quantity,(r.price*r.quantity).toLocaleString('ja-JP')+' C');add('small','単価 '+r.price+' C')}
  add('hr','');line('小計',receipt.subtotal+' C');line('まとめ買い割引 '+receipt.rate+'%', '−'+receipt.discount+' C','receipt-discount');line('お支払い合計',receipt.total+' C');line('決済方法','ゲーム内コイン');line('お支払い後残高',receipt.balance+' C');add('hr','');add('p','お買い上げありがとうございます！','receipt-end');
  cartPanel.append(paper,shopBtn('商品一覧に戻る',()=>{shopView='catalog';renderShop()}));
}
function renderCart(){
  const heading=document.createElement('h3');heading.textContent='ショッピングカート';cartPanel.append(heading);
  const t=totals();const lines=document.createElement('div');lines.className='cart-lines';
  if(!t.quantity){const empty=document.createElement('p');empty.textContent='カートは空だよ。商品一覧から追加してね。';lines.append(empty)}
  for(const row of t.lines){
    const item=goods.find(g=>g[0]===row.id),line=document.createElement('article');
    const label=document.createElement('strong');label.textContent=item[2]+'　'+row.price+' C';
    const minus=shopBtn('−',()=>addCount(row.id,-1)),plus=shopBtn('＋',()=>addCount(row.id,1));plus.disabled=cartBusy||row.quantity>=99;
    const q=document.createElement('b');q.textContent=row.quantity+' 個';const del=shopBtn('削除',()=>addCount(row.id,-row.quantity));const price=document.createElement('span');price.className='line-total';price.textContent=row.price*row.quantity+' C';
    line.append(artImage(row.id),label,minus,q,plus,del,price);lines.append(line);
  }
  cartPanel.append(lines);
  const summary=document.createElement('div');summary.className='cart-summary';
  const add=(label,value,cls='')=>{const a=document.createElement('span'),b=document.createElement('b');a.textContent=label;b.textContent=value;a.className=b.className=cls;summary.append(a,b)};
  add('個数',t.quantity+' 個');add('小計',t.subtotal+' C');add('まとめ買い割引 '+t.rate+'%', '−'+t.discount+' C','discount');add('決済合計',t.total+' C','cart-total');add('現在の残高',bag.coins+' C');add('決済後の残高',Math.max(0,bag.coins-t.total)+' C');
  cartPanel.append(summary);const tier=document.createElement('p');tier.textContent='5個以上 5%OFF　10個以上 10%OFF　20個以上 15%OFF（全商品合計・端数切捨て）';cartPanel.append(tier);
  const checkout=shopBtn(cartBusy?'決済中…':'決済する',checkoutCart);checkout.id='shopCheckout';checkout.disabled=cartBusy||!t.quantity||bag.coins<t.total||!!window.GameTutorial?.training;cartPanel.append(checkout);
  if(bag.coins<t.total){const warn=document.createElement('p');warn.textContent='コインが '+(t.total-bag.coins)+' 枚足りないよ。';cartPanel.append(warn)}
}
let checkoutDb;
function checkoutLock(fn){
  // All tabs in this origin use the same exclusive checkout lock.
  if(navigator.locks?.request)return navigator.locks.request('suika.wallet.checkout.v1',{mode:'exclusive'},fn);
  // An older Safari can serialize checkouts with a single IndexedDB readwrite
  // transaction; no wallet is mutated if locking storage is unavailable.
  if(!window.indexedDB)return Promise.reject(new Error('決済ロックが使えない'));
  if(!checkoutDb)checkoutDb=new Promise((resolve,reject)=>{
    const req=indexedDB.open('suika-wallet-lock-v1',1);
    req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('lock'))req.result.createObjectStore('lock')};
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(new Error('決済ロックが開けない'));
  });
  return checkoutDb.then(db=>new Promise((resolve,reject)=>{
    const tx=db.transaction('lock','readwrite'),store=tx.objectStore('lock'),req=store.get('checkout');
    let result,done=false;
    req.onsuccess=()=>{try{result=fn();done=true;store.put(Date.now(),'checkout')}catch(e){try{tx.abort()}catch{}reject(e)}};
    req.onerror=()=>reject(req.error);
    tx.oncomplete=()=>resolve(result);
    tx.onabort=()=>{if(done)resolve(result);else reject(tx.error||new Error('決済中断'))};
  }));
}
async function checkoutCart(){
  if(cartBusy||window.GameTutorial?.training)return;
  const t=totals();if(!t.quantity)return;
  // Keep the ID for retries. The receipt lives in the same saved wallet as the
  // new balance and items, so the exact same transaction is never charged twice.
  checkoutId ||= 'SG-'+Date.now().toString(36).toUpperCase()+'-'+Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();
  const id=checkoutId;cartBusy=true;renderShop('残高を確認して決済中…');
  let note='';
  try{
    const receipt=await checkoutLock(()=>{
      if(!refreshBag())throw new Error('保存データを読み込めませんでした。');
      const previous=bag.receipts.find(r=>r.id===id);if(previous)return previous;
      if(bag.coins<t.total)throw new Error('コインが不足しました。残高を確認してね。');
      const receipt={id,at:Date.now(),lines:t.lines,subtotal:t.subtotal,rate:t.rate,discount:t.discount,total:t.total,balance:bag.coins-t.total};
      let committed=false;
      const ok=mutateBag(next=>{
        // Re-read within mutateBag, never reuse a stale wallet snapshot.
        const prior=next.receipts.find(r=>r.id===id);if(prior){receipt.balance=prior.balance;return false}
        if(next.coins<t.total)return false;
        if(t.lines.some(r=>!Number.isSafeInteger((next.items[r.id]||0)+r.quantity)))return false;
        next.coins-=t.total;receipt.balance=next.coins;
        for(const row of t.lines)next.items[row.id]=(next.items[row.id]||0)+row.quantity;
        next.receipts=[...next.receipts,receipt].slice(-12);committed=true;return true;
      });
      const stored=bag.receipts.find(r=>r.id===id);
      if(!ok&&!stored)throw new Error('残高または保存状態が変わりました。決済されていないことを確認してね。');
      if(!stored&&!committed)throw new Error('決済できませんでした。');
      return stored||receipt;
    });
    shownReceipt=receipt;cart.clear();draftAmounts.clear();checkoutId=null;shopView='receipt';note='決済が完了しました！';
  }catch(e){note=e?.message||'決済できませんでした。';}
  finally{cartBusy=false;renderShop(note);}
}
function cartLabel(){
  const t=totals();cartButton.textContent='カートの中を見る（'+t.quantity+'個）';
}
function pulseCart(element){
  element.removeAttribute('data-cart-added');void element.offsetWidth;element.setAttribute('data-cart-added','');
}
function renderShop(note=''){
  refreshBag();wallet();
  byId('shopNote').textContent=note||'まとめ買いでお得！ 5個で5%、10個で10%、20個で15%割引。コインは決済時だけ減るよ。';
  cartLabel();catalogButton.disabled=cartBusy;cartButton.disabled=cartBusy;lastReceiptButton.disabled=cartBusy||!bag.receipts.length;
  const list=byId('stock');list.hidden=shopView!=='catalog';cartPanel.hidden=shopView==='catalog';cartPanel.replaceChildren();
  if(shopView==='cart'){renderCart();return}
  if(shopView==='receipt'&&shownReceipt){renderReceipt(shownReceipt);return}
  list.replaceChildren();
  for(const [id,,name,price,desc] of goods){
    const count=bag.items[id]||0,q=draftAmounts.get(id)||1;
    const card=document.createElement('article');card.append(artImage(id));
    const title=document.createElement('strong');title.textContent=name+'　'+price+' C';const owned=document.createElement('small');owned.textContent='所持 '+count+' 個';
    const description=document.createElement('p');description.textContent=desc+'。';
    const info=document.createElement('div');info.className='product-info';
    const cartCount=document.createElement('span');cartCount.className='cart-count';cartCount.textContent='カート内 '+(cart.get(id)||0)+' 個';
    const feedback=document.createElement('div');feedback.className='add-feedback';feedback.setAttribute('role','status');
    info.append(title,description,owned,cartCount);
    const actions=document.createElement('div');actions.className='shop-actions';
    const qty=document.createElement('span');qty.className='quantity';
    const amount=document.createElement('b');amount.textContent=q+' 個';
    const update=delta=>{const n=Math.max(1,Math.min(99,(draftAmounts.get(id)||1)+delta));draftAmounts.set(id,n);amount.textContent=n+' 個';minus.disabled=n<=1;plus.disabled=n>=99};
    const minus=shopBtn('−',()=>update(-1)),plus=shopBtn('＋',()=>update(1));minus.disabled=q<=1;plus.disabled=q>=99;
    minus.setAttribute('aria-label',name+' の追加個数を減らす');plus.setAttribute('aria-label',name+' の追加個数を増やす');qty.append(minus,amount,plus);
    const add=shopBtn('カートに入れる',()=>{
      const n=draftAmounts.get(id)||1,total=(cart.get(id)||0)+n;
      if(cartBusy)return;
      if(total>99){feedback.textContent='同じ商品はカートに99個まで入れられるよ。';return}
      cart.set(id,total);checkoutId=null;cartLabel();
      cartCount.textContent='カート内 '+total+' 個';
      feedback.textContent='✓ '+n+'個追加しました！ カート内 '+total+'個';
      byId('shopNote').textContent=name+' を '+n+'個 カートに追加！';
      pulseCart(card);pulseCart(cartButton);
    });add.className='cart-add';
    const detail=shopBtn('詳細',()=>showItemDetail(id));
    const use=shopBtn('使う',()=>applyTool(id));use.disabled=!count||picker.open||gameOver||settling||starting;
    actions.append(qty,add,detail,use);card.append(info,actions,feedback);list.append(card);
  }
}
function openStore(){
  if(window.GameTutorial?.training)return;
  stopDropHold();pointer=null;shopView='catalog';renderShop();shop.showModal();shop.scrollTop=0;
}
function consume(id){
  if(!mutateBag(next=>{
    if(!(next.items[id]>0))return false;
    next.items[id]--;return true;
  }))return false;
  used=true;if(globalThis.MiniRank?.itemAssist)globalThis.MiniRank.itemAssist();else globalThis.MiniRank?.assist();wallet();return true;
}
function finishTool(){
  stopTarget();if(shop.open)shop.close();
  setAim(currentX);updateStats();draw(0);
}
function applyTool(id){
  if(window.GameTutorial?.training||gameOver||settling||starting||picker.open||target||(!shop.open&&document.querySelector('dialog[open]')))return;
  stopDropHold();
  if(!refreshBag()||!bag.items[id])return toolNotice('所持品を確認してね。');
  const all=[...fruits];
  if(!all.length&&!['swapNext','rescue'].includes(id))return toolNotice('まず果物を落としてね。');
  if(id==='rescue'&&shield)return toolNotice('浮き輪はすでにセット済みだよ。');
  if(id==='swapNext'&&currentLevel===nextLevel)return toolNotice('手元とつぎが同じ種類だよ。');
  if(id==='clean'&&!all.some(f=>f.level<2))return toolNotice('小粒の果物がないよ。');
  let found;
  if(id==='pair'){
    let bestDist=Infinity;
    all.forEach((a,i)=>all.slice(i+1).forEach(b=>{
      if(a.level!==b.level||(a.level===9&&mode!=='festival'))return;
      const d=Math.hypot(a.position.x-b.position.x,a.position.y-b.position.y);
      if(d<bestDist){found={a,b,left:65};bestDist=d}
    }));
    if(!found)return toolNotice('合体できるペアがないよ。');
  }
  if(['delete','shrink','copy'].includes(id)){
    autoplay.stop();target=id;pointer=null;if(shop.open)shop.close();
    byId('toolRow').hidden=true;byId('targetBar').hidden=false;
    byId('targetHint').textContent=goods.find(g=>g[0]===id)[2]+' ・ 果物をタップ';
    return;
  }
  if(!consume(id))return toolNotice('所持品が変わったか、保存できなかったよ。');
  autoplay.stop();
  if(found)magnet=found;
  if(id==='rescue')shield=true;
  if(id==='shake'){sway=66;for(const f of fruits){f.shakeGrace=156;f.escapedFor=0}}
  if(id==='windL'||id==='windR')wind=id==='windL'?-32:32;
  if(id==='swapNext')[currentLevel,nextLevel]=[nextLevel,currentLevel];
  if(id==='clean')all.filter(f=>f.level<2).forEach(removeFruit);
  wallet();finishTool();
}
function selectFruit(e){
  const r=game.getBoundingClientRect();
  const x=(e.clientX-r.left)*WIDTH/r.width,y=(e.clientY-r.top)*530/r.height-30;
  const f=[...fruits].find(a=>Math.hypot(x-a.position.x,y-a.position.y)<=RADII[a.level]+2);
  if(!f)return;
  if(target==='shrink'&&!f.level){byId('targetHint').textContent='これ以上小さくできないよ';return}
  if(target==='copy'&&(f.level>5||f.level===currentLevel)){byId('targetHint').textContent='違う種類のもも以下を選んでね';return}
  if(!consume(target)){
    stopTarget();return;
  }
  if(target==='copy')currentLevel=f.level;
  else{
    removeFruit(f);
    if(target==='shrink')addFruit(f.position.x,f.position.y,f.level-1);
  }
  finishTool();
}
function toolStep(){
  if(sway||wind){
    const force=(sway?Math.sin(sway*Math.PI/11)*1.75:0)+Math.sign(wind)*.64;
    for(const f of fruits)Body.setVelocity(f,{x:Math.max(-8,Math.min(8,f.velocity.x+force)),y:f.velocity.y});
    if(sway){sway--;game.style.translate=sway?(Math.sin(sway*Math.PI/11)*Math.min(7,sway))+'px 0':''}
    wind-=Math.sign(wind);
  }
  if(magnet){
    const {a,b}=magnet;
    if(!fruits.has(a)||!fruits.has(b)||!--magnet.left){magnet=null;return}
    for(const [f,g] of [[a,b],[b,a]]){
      const dx=g.position.x-f.position.x,dy=g.position.y-f.position.y;
      const d=Math.max(1,Math.hypot(dx,dy));
      Body.setVelocity(f,{x:f.velocity.x*.8+dx/d*1.6,y:f.velocity.y*.8+dy/d*1.6});
    }
  }
}
window.addEventListener('storage',e=>{
  if(e.key!==walletKey&&e.key!==null)return;
  if(shop.open)renderShop();else{refreshBag();wallet()}
});
byId('startStore').onclick=byId('bagOpen').onclick=openStore;
byId('exitShop').onclick=()=>{if(!cartBusy)shop.close()};
shop.addEventListener('cancel',e=>{if(cartBusy)e.preventDefault()});
byId('cancelTarget').onclick=stopTarget;
picker.addEventListener('cancel',e=>{if(starting)e.preventDefault()});
window.addEventListener('keydown',e=>{if(target&&e.key==='Escape')stopTarget()});

setupModes();
resetMode('normal');
byId('suikaAutoStart').addEventListener('click',()=>{if(autoplay.active)(globalThis.MiniQuality?.block(),globalThis.MiniRank?.auto());});
createEvolution();
updateStats();

draw(0);
wallet();
if(!window.GameTutorial?.training){byId('back').hidden=true;openPicker()}else starting=false;
requestAnimationFrame(frame);

