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

let score = 0;
let best = readCounter("suikaBest");
let plays = readCounter("suikaPlays");
let counted = false;

let currentLevel = randomLevel();
let nextLevel = randomLevel();
let currentX = CENTER;

let cooldown = 0;
let gameOver = false;
let issuedCode = "";

let lastFrame;
let accumulator = 0;

const autoplay = SuikaAutoplay.create({
  startButton: byId("suikaAutoStart"),
  stopButton: byId("suikaAutoStop"),
  status: byId("suikaAutoStatus"),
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
  if(used)byId('rankResult').textContent='道具を使ったため、今回は共有ランキング対象外です。';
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
  currentX = CENTER;

  if(mode==='twin'){
    round.twin=round.twinNext;
    round.twinNext=randomLevel();
  }
  cooldown = mode==='rush'?190:DROP_DELAY;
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

  settling=false;
  settleMs=quietMs=0;
  effects.length=0;
  pointer=null;
  gameOver = false;
  cooldown = 0;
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
    accumulator+=Math.min(dt,STEP*5);
    while(accumulator>=STEP && !gameOver){
      cooldown=Math.max(0,cooldown-STEP);
      toolStep();Engine.update(engine,STEP);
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
  cooldown = data.cooldown;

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
function readBag(strict=false){
  const starter=()=>({coins:40,items:{shake:1,delete:1}});
  let raw;
  try{
    const saved=localStorage.getItem(walletKey);
    if(saved===null)return starter();
    raw=JSON.parse(saved);
    if(!raw||!Number.isSafeInteger(raw.coins)||raw.coins<0)throw new Error('Invalid wallet');
  }catch(e){if(strict)throw e;return starter()}
  const items={};
  for(const [id] of goods)if(Number.isSafeInteger(raw.items?.[id])&&raw.items[id]>0)items[id]=raw.items[id];
  return {coins:raw.coins,items};
}
let bag=readBag(), earned=0, used=false, imported=false, shield=false, target='', sway=0, wind=0, magnet=null, starting=true;
const shop=byId('gardenShop');
const quick=document.createElement('div');quick.id='ownedTools';quick.setAttribute('aria-label','所持アイテム');
byId('toolRow').append(quick);
byId('bagOpen').replaceChildren(document.createTextNode('🧺 ショップ '),byId('purse'));
const quickStyle=document.createElement('style');quickStyle.textContent=`
#ownedTools{display:flex;flex-wrap:wrap;gap:4px;justify-content:center;width:auto;max-width:100%;align-items:center}
#ownedTools[hidden]{display:none}
#ownedTools button{min-height:36px;padding:4px 8px;background:#fff5d6;color:#20574a;border:1px solid #d9b776;border-radius:10px;font-size:12px;line-height:1.15;white-space:nowrap}
#ownedTools button{min-width:36px}
#ownedTools.compact button{min-width:34px;padding:4px 3px;font-size:12px}
#ownedTools button:focus-visible{outline:2px solid #137a68;outline-offset:2px}
#ownedTools .empty{font-size:12px;color:#546a52}
#toolFlag[role=status]{overflow-wrap:anywhere}
#dropFruit[data-holding]{filter:brightness(.88)}
#toolRow[hidden],#targetBar[hidden]{display:none!important}
`;document.head.append(quickStyle);
byId('toolFlag').setAttribute('role','status');
let quickSnapshot='';
function renderOwned(){
  const snapshot=goods.map(([id])=>bag.items[id]||0).join(',');
  if(snapshot===quickSnapshot)return;
  quickSnapshot=snapshot;quick.replaceChildren();
  const compact=goods.filter(([id])=>bag.items[id]>0).length>4;quick.classList.toggle("compact",compact);
  for(const [id,emoji,name] of goods){
    const count=bag.items[id]||0;if(!count)continue;
    const btn=document.createElement('button');btn.type='button';btn.textContent=emoji+' '+(compact?'':name+' ')+'×'+count;btn.title=name+'を使う';
    btn.dataset.tool=id;btn.setAttribute('aria-label',name+' '+count+'個、使う');
    btn.onclick=()=>{stopDropHold();applyTool(id)};quick.append(btn);
  }
  if(!quick.childElementCount){const note=document.createElement('small');note.className='empty';note.textContent='所持アイテムなし';quick.append(note);}
}
function toolNotice(note){if(shop.open)renderShop(note);else{refreshBag();wallet();byId('toolFlag').textContent=note}}

function wallet(){
  byId('purse').textContent='🪙 '+bag.coins;
  byId('shopTotal').textContent='🪙 '+bag.coins;
  byId('startStore').textContent='ショップ　🪙 '+bag.coins;
  byId('toolFlag').textContent=(shield?'🛟 ':'')+(used?'道具使用中・共有対象外':'合体でコイン獲得');renderOwned();
}
function refreshBag(){
  try{bag=readBag(true);byId('storeWarn').hidden=true;return true}
  catch{byId('storeWarn').hidden=false;return false}
}
// Never persist a wallet snapshot from an earlier page visit.
function mutateBag(change){
  if(!refreshBag())return false;
  const next={coins:bag.coins,items:{...bag.items}};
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
function renderShop(note=''){
  refreshBag();wallet();
  byId('shopNote').textContent=note||'合体で1〜3枚、スイカ同士の大収穫で8枚、連鎖で最大＋1枚。所持品はこのブラウザに保存。';
  const list=byId('stock');list.replaceChildren();
  for(const [id,emoji,name,price,desc] of goods){
    const count=bag.items[id]||0;
    const card=document.createElement('article');
    card.innerHTML='<strong>'+emoji+' '+name+'</strong><small>所持 '+count+'</small><p>'+desc+'</p>';
    const buy=document.createElement('button'), use=document.createElement('button');
    buy.textContent='🪙 '+price+' 購入';buy.disabled=bag.coins<price;
    buy.onclick=()=>{
      const bought=mutateBag(next=>{
        if(next.coins<price)return false;
        next.coins-=price;next.items[id]=(next.items[id]||0)+1;return true;
      });
      renderShop(bought?name+'を購入！　残り '+bag.coins+' 枚':'購入できなかったよ。コインや保存状態を確認してね。');
    };
    use.textContent='使う';use.disabled=!count||picker.open||gameOver||settling;
    use.onclick=()=>applyTool(id);
    card.append(buy,use);list.append(card);
  }
}
function openStore(){
  if(window.GameTutorial?.training)return;
  stopDropHold();pointer=null;renderShop();shop.showModal();shop.scrollTop=0;
}
function consume(id){
  if(!mutateBag(next=>{
    if(!(next.items[id]>0))return false;
    next.items[id]--;return true;
  }))return false;
  used=true;globalThis.MiniRank?.assist();wallet();return true;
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
  if(id==='shake')sway=66;
  if(id==='windL'||id==='windR')wind=id==='windL'?-32:32;
  if(id==='swapNext')[currentLevel,nextLevel]=[nextLevel,currentLevel];
  if(id==='clean')all.filter(f=>f.level<2).forEach(removeFruit);
  wallet();finishTool();
}
function selectFruit(e){
  const r=canvas.getBoundingClientRect();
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
    if(sway){sway--;game.style.translate=(Math.sin(sway*Math.PI/11)*Math.min(7,sway))+'px 0'}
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
byId('exitShop').onclick=()=>shop.close();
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
