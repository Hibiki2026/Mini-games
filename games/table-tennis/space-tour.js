(function(root){'use strict';
const legacyRanks=[512,256,128,64,32,16,8,2,1];
const legacyBosses=[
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
const expandedRanks=[512,480,448,416,384,352,320,288,256,224,192,160,128,112,96,80,64,56,48,40,32,28,24,20,16,14,12,10,8,6,4,2,1];
const make=(name,planet,power,title,tip,color,style,variant,combo=null,pace=1)=>({name,planet,power,title,tip,color,style,variant,combo,pace});
const expandedBosses=[
 {...legacyBosses[0],style:3,variant:'curve'},
 make('電磁星人・プラズマ','電離嵐の回廊','spin','放電カーブ','外へ急に伸びる横回転。',0x46e7ff,3,'snap',null,.96),
 make('氷星人・フロスト','凍結リング','boost','氷上滑走','低い軌道で着台後に伸びる。',0x8ddaf9,2,'slide',null,.95),
 make('影星人・ノクス','暗黒星雲','split','シャドウ分裂','金色の輪が本物。左右に惑わされないように。',0xa794ff,5,'bend'),
 make('爆発星人・ノヴァ','超新星の中心','boost','爆発加速','バウンド後半に鋭く加速する。',0xff764d,0,'burst',null,.94),
 make('雷星人・アーク','雷雲ステーション','zigzag','稲妻スイング','左右にリズムを変えながら伸びる。',0xf9df57,4,'snap'),
 make('潮汐星人・タイダル','潮汐の惑星','gravity','潮汐急降下','高く浮く球と沈む球を打ち分ける。',0x4ff4a7,1,'dip'),
 make('反射星人・リフレクス','反射衛星群','copy','反射ドライブ','得意な打球をまねて返してくる。',0xb4ff6b,6,'bend'),
 {...legacyBosses[1],style:1,variant:'dip'},
 make('極光星人・オーロラ','極光の海','zigzag','オーロラ蛇行','大きな左右の揺れを見極める。',0x68ffd0,4,'wave'),
 make('位相星人・フェイズ','位相境界','warp','遅延ワープ','遅めのワープに備える。',0xff77db,5,'late'),
 make('双星人・ジェミニ','双子星の軌道','split','双星トリック','本物の球が外側へ曲がる。',0x8fa9ff,2,'bend'),
 {...legacyBosses[2],style:2,variant:'bend'},
 make('砂嵐星人・ダスト','赤色砂塵惑星','spin','砂塵カッター','低く曲がる球を待ち構える。',0xffb472,1,'slide'),
 make('磁極星人・マグナ','磁極フィールド','zigzag','磁極反転','後半で横方向を大きく切り替える。',0xff7caf,3,'late'),
 make('暗黒星人・イクリプス','皆既日食リング','warp','日食転移','着台後の瞬間移動と短い球に注意。',0xa28bff,5,'short',null,.95),
 {...legacyBosses[3],style:5,variant:'late'},
 make('彗星人・コメット','彗星の航路','boost','彗星ストライク','深い球が着台直後から伸びる。',0x75ddff,0,'burst',null,.93),
 make('深海星人・アビス','深海重力圏','gravity','深海沈下','低い急降下と短い球を混ぜる。',0x496eff,1,'short'),
 make('時空星人・クロノ','時間の分岐点','warp','時間差転移','ワープと加速の両方を使う。',0xcba1ff,5,'late',['warp','boost'],.96),
 {...legacyBosses[4],style:0,variant:'burst'},
 make('恒星人・ソラリス','灼熱の恒星炉','spin','恒星フレア','回転と高速ドライブを交互に使う。',0xff9861,0,'snap',['spin','boost'],.94),
 make('反物質星人・アンチ','反物質格納庫','zigzag','反物質乱流','大きな左右変化と分裂を使う。',0xfd88cf,4,'wave',['zigzag','split']),
 make('真空星人・ゼロ','真空の断層','gravity','真空ドロップ','短い落とし球と遅延転移。',0xb0c9fd,5,'short',['gravity','warp']),
 {...legacyBosses[5],style:4,variant:'wave'},
 make('結晶星人・プリズム','結晶の銀河','split','屈折分裂','分裂と強い横回転を使う。',0x74ffec,3,'bend',['split','spin'],.95),
 make('超音速星人・マッハ','衝撃波アリーナ','boost','衝撃波加速','低い高速球と変則軌道。',0xffd76f,0,'burst',['boost','zigzag'],.91),
 make('鏡王・リベリオン','鏡の迷宮','copy','完全模倣','得意球をまねながら空いたコースへ返す。',0xaafb8e,6,'bend',['copy','warp'],.95),
 {...legacyBosses[6],style:6,variant:'bend'},
 make('銀河将軍・ヴォイド','虚空要塞','all','虚空連撃','加速・転移・分裂・回転を混ぜる。',0x9b7dff,4,'snap',['boost','warp','split','spin'],.95),
 make('超銀河王・クエーサー','クエーサー中枢','all','超銀河変則連撃','7つの能力を高速に切り替える。',0x7cf3ff,5,'burst',null,.94),
 {...legacyBosses[7],style:0,variant:'burst',pace:.91}
];
const ranks=variedLocal?expandedRanks:legacyRanks,bosses=variedLocal?expandedBosses:legacyBosses,N=bosses.length;
const LEGACY_COUNT=legacyBosses.length,version=variedLocal?2:1;
const legacyStage=index=>index>=LEGACY_COUNT?N:variedLocal?expandedRanks.indexOf(legacyRanks[index]):index;
const legacyStyle=[3,1,2,5,0,4,6,0];
const allPowers=legacyBosses.slice(0,7).map(b=>b.power);
const powerDecks=new WeakMap();
function variedPower(d,sequence,random,pool){
 const key=pool.join('|');let deck=powerDecks.get(d);
 if(!deck||sequence<=deck.sequence||deck.key!==key){deck={queue:[],last:null,sequence,key};powerDecks.set(d,deck);}
 if(!deck.queue.length){
  deck.queue=pool.slice();
  for(let i=deck.queue.length-1;i>0;i--){const j=clamp(Math.floor(random()*(i+1)),0,i);[deck.queue[i],deck.queue[j]]=[deck.queue[j],deck.queue[i]];}
  if(deck.queue.length>1&&deck.queue[0]===deck.last)[deck.queue[0],deck.queue[1]]=[deck.queue[1],deck.queue[0]];
 }
 deck.sequence=sequence;return deck.last=deck.queue.shift();
}
const fresh=()=>({version,cleared:0,standing:512,wins:0,losses:0,streak:0,bestStreak:0,defenses:0,reigns:0,dimension:0,seasonWins:0,crownHolder:N-1,match:null});
function baseGoal(d){
 if(!variedLocal)return d.cleared>=7?2:1;
 return d.cleared<12?1:d.cleared<27?2:3;
}
function goal(d){return variedLocal&&Number.isSafeInteger(d.match?.goal)&&d.match.goal>=1&&d.match.goal<=3?d.match.goal:baseGoal(d);}
function load(raw){
 const d=fresh();
 if(!raw||raw.version!==version&&!(variedLocal&&raw.version===1))return d;
 const legacy=variedLocal&&raw.version===1;
 for(const key of ['cleared','wins','losses','streak','bestStreak','defenses','reigns','dimension','seasonWins','crownHolder'])if(Number.isSafeInteger(raw[key])&&raw[key]>=0)d[key]=raw[key];
 const oldStage=clamp(d.cleared,0,legacy?LEGACY_COUNT:N),oldStanding=oldStage===(legacy?LEGACY_COUNT:N)?(raw.standing===2?2:1):(legacy?legacyRanks:ranks)[oldStage];
 d.cleared=legacy?legacyStage(oldStage):oldStage;
 d.crownHolder=legacy?legacyStage(Number.isSafeInteger(raw.crownHolder)?clamp(raw.crownHolder,0,7):7):clamp(d.crownHolder,0,N-1);
 d.dimension=Math.floor(d.defenses/4);d.seasonWins=d.defenses%4;
 d.standing=d.cleared===N?(raw.standing===2?2:1):ranks[d.cleared];
 const m=raw.match,pair=a=>Array.isArray(a)&&a.length===2&&a.every(x=>Number.isSafeInteger(x)&&x>=0&&x<=100000);
 const savedGoal=legacy?(oldStage>=7?2:1):Number.isSafeInteger(m?.goal)&&m.goal>=1&&m.goal<=3?m.goal:baseGoal(d);
 if(m&&m.cleared===oldStage&&m.standing===oldStanding&&m.round===d.wins+d.losses&&pair(m.points)&&pair(m.games)&&m.games.every(x=>x<savedGoal)&&m.gameIndex===m.games[0]+m.games[1]){
  d.match={...JSON.parse(JSON.stringify(m)),cleared:d.cleared,standing:d.standing};
  if(variedLocal)d.match.goal=savedGoal;
 }
 return d;
}
function unlocked(career){return !!career&&(career.bestRank===1||career.honors?.firstMatches>0||career.honors?.legacyChampion===true);}
function boss(d){
 if(d.cleared<N)return bosses[clamp(d.cleared,0,N-1)];
 if(d.standing===2)return bosses[clamp(d.crownHolder,0,N-1)];
 // A dimension is four matches, with progressively larger opponent variety.
 return bosses[(d.defenses+d.losses+3+(variedLocal?d.dimension*5:0))%N];
}
function league(d){return d.cleared>=N?'第'+(d.dimension+1)+'次元リーグ':'宇宙大会';}
function label(d){return d.standing===1?'宇宙王者':d.standing<=8?'銀河王者':d.standing<=32?'銀河トップ選手':'地球代表';}
function match(d,points,games,gameIndex){
 const g=goal(d);d.match={cleared:d.cleared,standing:d.standing,round:d.wins+d.losses,points:points.slice(),games:games.slice(),gameIndex};if(variedLocal)d.match.goal=g;
}
function submit(d,won){
 const old=d.standing,opponent=bosses.indexOf(boss(d));d.match=null;
 if(won){
  d.wins++;d.streak++;d.bestStreak=Math.max(d.bestStreak,d.streak);
  if(d.cleared<N){d.cleared++;d.standing=ranks[d.cleared];if(d.standing===1)d.reigns++;}
  else if(d.standing===2){d.standing=1;d.reigns++;}
  else{d.defenses++;d.dimension=Math.floor(d.defenses/4);d.seasonWins=d.defenses%4;}
 }else{d.losses++;d.streak=0;if(d.cleared===N){d.standing=2;d.crownHolder=opponent;}}
 return {old,rank:d.standing,cleared:d.cleared,champion:old!==1&&d.standing===1,defended:old===1&&won,newDimension:old===1&&won&&d.seasonWins===0};
}
function standings(d){
 let named;
 if(!variedLocal){
  const order=d.cleared===8&&d.standing===2?[d.crownHolder,...[7,6,5,4,3,2,1,0].filter(i=>i!==d.crownHolder)]:[7,6,5,4,3,2,1,0];
  named=new Map([1,2,8,16,32,64,128,256].map((rank,i)=>[rank,bosses[order[i]].name]));
 }else{
  named=new Map(ranks.slice(1).map((rank,i)=>[rank,bosses[i].name]));
  if(d.cleared===N&&d.standing===2){const holderRank=ranks[d.crownHolder+1],old=named.get(1);named.set(1,bosses[d.crownHolder].name);named.set(holderRank,old);}
 }
 const names=['ネブラ','ルクス','ケプラ','オービ','ヴェガ','イオン','ゼノ','コスモ','ノヴァ','フォトン','アストラ','パルサー'],rows=[];
 let index=1;
 for(let rank=1;rank<=512;rank++){
  if(rank===d.standing){rows.push({rank,name:'あなた（地球代表）',self:true});continue;}
  rows.push({rank,name:named.get(variedLocal?rank:index)||names[(index*7)%names.length]+'・'+String(index).padStart(3,'0')});index++;
 }
 return rows;
}
function progress(d){return clamp(d.cleared/Math.max(1,N-1)+Math.min(.35,d.dimension*.025),0,1.35);}
function profile(d){
 if(!variedLocal){const g=Math.min(1.2,d.cleared/8+Math.min(.2,d.dimension*.035)),s=Math.min(.995,.77+.20*g);return {strength:s,styleId:legacyStyle[bosses.indexOf(boss(d))],attack:.72+g*.25,moveSpeed:12.6+g*5.5,depthSpeed:14.8+g*6,reactionDelay:.040-.022*g,visionLag:.023-.012*g,visionError:.009-.004*g,visionHz:132+32*g,goal:goal(d)};}
 const g=progress(d),b=boss(d);
 return {strength:Math.min(.999,.89+.12*g),styleId:b.style??0,attack:Math.min(1,.86+.13*g),moveSpeed:18+7.8*g+(b.style===2?1.5:0),depthSpeed:21+7.5*g,reactionDelay:Math.max(.010,.026-.013*g),visionLag:Math.max(.004,.013-.0065*g),visionError:Math.max(.001,.0045-.0025*g),visionHz:Math.min(260,180+60*g),goal:goal(d)};
}
function remember(history,stroke){if(!stroke||![stroke.sx,stroke.sy,stroke.speed].every(Number.isFinite))return;history.push({sx:stroke.sx,sy:stroke.sy,speed:stroke.speed});if(history.length>8)history.shift();}
function learned(history){if(!history.length)return {sx:22,sy:0,speed:5,label:'上回転'};let groups={top:[],back:[],side:[],drive:[],flat:[]};for(const h of history){const k=h.speed>=8?'drive':Math.abs(h.sy)>Math.max(8,Math.abs(h.sx))?'side':h.sx< -8?'back':h.sx>8?'top':'flat';groups[k].push(h);}const [kind,items]=Object.entries(groups).sort((a,b)=>b[1].length-a[1].length)[0];let h=items[items.length-1];return {sx:clamp(h.sx,-130,155),sy:clamp(h.sy,-140,140),speed:clamp(h.speed,3.3,8.8),label:{top:'上回転',back:'下回転',side:'横回転',drive:'高速ドライブ',flat:'フラット'}[kind]};}
// The main game calls arm() immediately before a legitimate special shot.
// The optional planner below affects that shot only, never a player stroke,
// normal CPU return or the online referee.
let pendingAttack=null,seenPlayer={x:0,z:1.55},lastLane=0;
function observeReceiver(x,z){
 if(!variedLocal||!Number.isFinite(x)||!Number.isFinite(z))return;
 seenPlayer.x=clamp(x,-2.45,2.45);seenPlayer.z=clamp(z,.13,2.45);
}
function arm(d,sequence,history,random=Math.random){
 const b=boss(d),mixed=b.power==='all'||!!b.combo||(d.cleared===N&&(sequence+d.dimension)%2===1);
 let pool=b.combo||allPowers;
 if(d.cleared===N&&(sequence+d.dimension)%2===1)pool=allPowers;
 const power=mixed?(variedLocal?variedPower(d,sequence,random,pool):allPowers[((sequence+d.dimension*3)%7+7)%7]):b.power;
 const meta=legacyBosses.find(k=>k.power===power),sign=random()<.5?-1:1;
 const a={power,title:variedLocal&&!mixed?b.title:meta.title,tip:variedLocal&&!mixed?b.tip:meta.tip,color:mixed?meta.color:b.color,sign,copy:power==='copy'?learned(history):null,age:0,flight:null,warped:false};
 if(variedLocal){
  const g=progress(d);
  // Real receiving tactics: exploit the currently open side, vary the
  // depth and pace, and avoid the repetitive centre-shot rhythm.
  const lane=Math.abs(seenPlayer.x)>.24&&random()<.76+.12*Math.min(1,g)?-Math.sign(seenPlayer.x):lastLane&&random()<.68?-lastLane:sign;
  lastLane=lane;
  const short=(b.variant==='short'&&random()<.64)||(g>.28&&seenPlayer.z>1.57&&random()<.30+.13*g);
  const deep=!short&&(seenPlayer.z<1.05||random()<.66);
  const reach=.47+.17*Math.min(1,g);
  const dest=lane*(reach-.08+random()*.09);
  const depth=short?.28+random()*.15:deep?1.04+random()*.19:.58+random()*.24;
  const speed=short?4.1+g*.9:5.8+g*3.9+random()*(1.25+g*.65);
  a.variation={pace:(.94+random()*.10)*(b.pace??1),height:.92+random()*.12,side:.90+random()*.17,variant:b.variant??'bend',g,short};
  a.plan={dest,depth,speed,short};
  if(power==='warp')a.sign=lane; // the existing on-screen arrow is truthful
  pendingAttack=a;
 }
 return a;
}
function incomingPlan(){
 if(!variedLocal||!pendingAttack?.plan||pendingAttack.flight||pendingAttack.expired)return null;
 return pendingAttack.plan;
}
function consumeIncomingPlan(){pendingAttack=null;}
function bounce(a,p,v,spin,d){
 if(!a||a.flight)return false;
 // Keep the original physics on other deployments.
 if(!variedLocal){
  const z=clamp(p.z,.075,1.36),x=clamp(p.x,-.76,.76),sign=a.power==='warp'?(x>.26?-1:x<-.26?1:a.sign):(x>.46?-1:x<-.46?1:a.sign),g=d.cleared/8;
  const end=1.85+g*.11,duration=a.power==='boost'?.76-g*.13:a.power==='gravity'?.94-g*.09:.83-g*.11,height=a.power==='gravity'?.39:a.power==='boost'?.32:.34+g*.035;
  a.sign=sign;a.flight={x,z,end,duration,height,t:0,prevU:0};
  if(a.power==='spin')spin.set(205*sign,sign*(255+35*g),0);else if(a.power==='copy')spin.set(a.copy.sx,a.copy.sy,0);else spin.set(0,0,0);
  v.set(0,4*height/duration,(end-z)/duration);return true;
 }
 const g=progress(d),power=a.power,variant=a.variation?.variant||'bend';
 const x=clamp(p.x,-.78,.78),z=clamp(p.z,.075,1.36),sign=power==='warp'?a.sign:(Math.abs(x)>.50?Math.sign(x):a.sign);
 // Short and long balls preserve the real landing coordinate. Even a
 // signature special remains visible and has a real reachable racket hit.
 const short=!!a.variation?.short&&z<.72;
 const end=short?Math.max(z+.51,1.04):Math.max(z+.37,1.80+.30*Math.min(1,g));
 const base=power==='gravity'?.72:power==='boost'?.51:power==='warp'?.63:.62;
 const duration=Math.max(.30,(base-.145*g)*(a.variation?.pace??1)*(short?.96:1));
 const height=Math.max(.17,(power==='gravity'?.35:power==='boost'?.23:variant==='slide'?.21:.29)*(a.variation?.height??1)*(1-.13*Math.min(1,g)));
 const warpAt=variant==='late'?.39:variant==='short'?.26:.23;
 a.sign=sign;a.flight={x,z,end,duration,height,t:0,prevU:0,g,warpAt};
 if(power==='spin')spin.set(205*sign,sign*(255+35*g),0);
 else if(power==='copy')spin.set(a.copy.sx,a.copy.sy,0);
 else spin.set(0,0,0);
 v.set(0,4*height/duration,(end-z)/duration);
 if(pendingAttack===a)pendingAttack=null;
 return true;
}
function sample(a,u){
 const f=a.flight,s=a.sign,p=a.power,h=f.height,t=clamp(u,0,1),base=f.x;
 let x=base,y=.035+4*h*t*(1-t),z=f.z+(f.end-f.z)*t;
 if(!variedLocal){
  if(p==='spin')x+=s*.57*t*t;
  if(p==='gravity')y=.035+h*Math.sin(Math.PI*t**1.65);
  if(p==='warp')x+=s*(t>=.23?.43:0);
  if(p==='boost')z=f.z+(f.end-f.z)*(.34*t+.66*t*t);
  if(p==='zigzag')x+=s*.31*Math.sin(3*Math.PI*t);
  if(p==='copy'){const c=a.copy;if(Math.abs(c.sy)>Math.max(8,Math.abs(c.sx)))x+=Math.sign(c.sy)*.43*t*t;else if(c.sx< -8){y=.035+4*(h*.80)*t*(1-t);z=f.z+(f.end-f.z)*(.78*t+.22*t*t);}else{const speed=clamp((c.speed-3.3)/5.5,0,1);z=f.z+(f.end-f.z)*((1-speed*.40)*t+speed*.40*t*t);}}
  return [clamp(x,-1.13,1.13),y,z];
 }
 const g=f.g??0,variant=a.variation?.variant||'bend',amp=(a.variation?.side??1);
 if(p==='spin')x+=s*(.55+.25*g)*amp*t**(variant==='snap'?2.7:variant==='slide'?1.35:2);
 if(p==='gravity'){y=.035+h*Math.sin(Math.PI*t**(variant==='dip'?1.82:1.48));x+=s*.20*t*t;}
 if(p==='split')x+=s*(.20+.22*g)*Math.sin(Math.PI*t*.68);
 if(p==='warp')x+=s*(t>=(f.warpAt??.23)?.54+.13*g:0);
 if(p==='boost')z=f.z+(f.end-f.z)*(variant==='slide'?.72*t+.28*t*t:variant==='burst'?.18*t+.82*t*t*t:.34*t+.66*t*t);
 if(p==='zigzag')x+=s*(.28+.16*g)*amp*Math.sin((variant==='wave'?4:3)*Math.PI*t);
 if(p==='copy'){
  const c=a.copy;if(Math.abs(c.sy)>Math.max(8,Math.abs(c.sx)))x+=Math.sign(c.sy)*(.43+.22*g)*t*t;
  else if(c.sx< -8){y=.035+4*(h*.77)*t*(1-t);z=f.z+(f.end-f.z)*(.78*t+.22*t*t);}
  else{const speed=clamp((c.speed-3.3)/5.5,0,1);z=f.z+(f.end-f.z)*((1-speed*.48)*t+speed*.48*t*t);}
 }
 return [clamp(x,-1.42,1.42),y,z];
}
function step(a,p,v,dt){
 if(!a?.flight)return {handled:false,jump:false};
 const f=a.flight;if(f.t>=f.duration){a.flight=null;a.expired=true;return {handled:false,jump:false};}
 const u=Math.min(1,(f.t+dt)/f.duration),prev=f.prevU,from=sample(a,prev),to=sample(a,u),warpAt=f.warpAt??.23,jump=a.power==='warp'&&prev<warpAt&&u>=warpAt;
 f.t+=dt;f.prevU=u;if(jump)a.warped=true;
 p.set(...to);v.set(jump?0:(to[0]-from[0])/dt,(to[1]-from[1])/dt,(to[2]-from[2])/dt);
 return {handled:true,jump};
}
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
   test={level:clamp(i,0,N-1),dimension,meta:null,running:false};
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
let cachedTheme=null;
function arenaTheme(){
 if(!localEdition||!loaded)return null;
 const b=boss(loaded),index=bosses.indexOf(b),dimension=loaded.dimension;
 if(cachedTheme?.index===index&&cachedTheme.dimension===dimension)return cachedTheme;
 return cachedTheme={index,dimension,color:b.color,variant:b.variant??'bend',key:index+':'+dimension};
}
function decorateExpandedMenu(){
 if(!variedLocal||test||!loaded||element('mode')?.value!=='space'||element('menu')?.hidden===true)return;
 const box=element('spacePanel');if(!box||box.hidden)return;
 const stage=box.children[2],steps=box.querySelector('.spaceSteps'),record=box.querySelector('.spaceRecord');
 if(!stage||!steps||steps.dataset.expanded==='1')return;
 const b=boss(loaded);
 stage.textContent=b.planet+' ｜ '+(loaded.cleared<N?(loaded.cleared+1)+' / '+N+' 戦':loaded.standing===1?league(loaded)+'・防衛戦 '+(loaded.seasonWins+1)+'/4':'王座奪還戦');
 steps.dataset.expanded='1';steps.style.display='grid';steps.style.gridTemplateColumns='repeat(16,minmax(0,1fr))';steps.style.gap='4px';
 const dots=[];for(let i=0;i<N;i++){const dot=ui('i');dot.className=i<loaded.cleared?'won':i===loaded.cleared?'current':'';dot.style.minWidth='0';dots.push(dot);}
 steps.replaceChildren(...dots);
 if(record)record.textContent='勝利 '+loaded.wins+' ｜ 敗北 '+loaded.losses+' ｜ 最高連勝 '+loaded.bestStreak+(loaded.cleared>=N?' ｜ 防衛 '+loaded.defenses+'回':'');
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
  if(box)new MutationObserver(()=>{if(menu.hidden===false&&menu.dataset.view==='settings'){if(test)decorateTestMenu();else decorateExpandedMenu();}}).observe(box,{childList:true});
 }
 root.addEventListener('pagehide',()=>restoreTestMetadata());
}
if(localEdition){
 if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',installTestEntry,{once:true});
 else installTestEntry();
}

const api={ranks,bosses,fresh,load:browserLoad,unlocked:browserUnlocked,boss,goal,label,match:browserMatch,submit:browserSubmit,standings,profile,league,remember,learned,arm,bounce,sample,step,observeReceiver,incomingPlan,consumeIncomingPlan,arenaTheme};if(typeof module==='object'&&module.exports)module.exports=api;else root.SpaceTour=Object.freeze(api);
})(globalThis);
