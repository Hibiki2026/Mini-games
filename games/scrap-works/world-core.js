'use strict';
/* SCRAP WORKS — deterministic workshop simulation. No backend required. */
const $=id=>document.getElementById(id), clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), num=n=>Math.floor(n).toLocaleString('ja-JP'), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MAT={
 steel:{name:'鉄',color:'#879b9f',price:9},aluminum:{name:'アルミ',color:'#c3cdd0',price:15},copper:{name:'銅',color:'#cb8759',price:31},plastic:{name:'樹脂',color:'#73a59b',price:6},glass:{name:'ガラス',color:'#7cbcc9',price:8},circuit:{name:'電子部品',color:'#4e9f70',price:39},battery:{name:'電池',color:'#b2a666',price:23},rubber:{name:'ゴム',color:'#707c80',price:7},alloy:{name:'希少合金',color:'#c5a8da',price:85},clean:{name:'精製金属',color:'#d7e5df',price:23},granule:{name:'再生樹脂',color:'#a2d5b5',price:15},gold:{name:'回収貴金属',color:'#e9c16d',price:145}
};
const RAW=Object.keys(MAT).slice(0,9);
const TOOLS={hand:{name:'手',desc:'つまんで引き抜く',kind:'pull',color:'#d0ae8c'},driver:{name:'ドライバー',desc:'小さなネジを回す',kind:'turn',color:'#e3ae53'},wrench:{name:'レンチ',desc:'大きなボルトを回す',kind:'turn',color:'#aebec0'},cutter:{name:'ニッパー',desc:'配線や結束材を切る',kind:'cut',color:'#dd8268'},pliers:{name:'ペンチ',desc:'固い部品を引き抜く',kind:'pull',color:'#80b7aa'},hammer:{name:'ハンマー',desc:'サビで固着した部品を叩く',kind:'hammer',color:'#a3adb0'}};
const Z=(name,shape,cover,parts,bolts=4,frame='steel',heavy=false)=>({name,shape,cover,parts,bolts,frame,heavy});
const P=(name,mat,kind='pull',qty=1,art='')=>({name,mat,kind,qty,art});
const D=[
 {name:'空き缶・容器',level:1,fee:0,shape:'can',desc:'まずは小さな廃品から。',zones:[Z('容器','can','プルタブ',[P('ラベル','plastic','pull',1,'sheet'),P('缶のふた','aluminum','pull',1,'disc')],0,'aluminum')]},
 {name:'古いおもちゃ',level:2,fee:15,shape:'toy',desc:'ネジと小さな機構が詰まったおもちゃ。',zones:[Z('本体','toy','外装カバー',[P('結束線','copper','cut',1,'wire'),P('小型モーター','steel','grip',2,'motor'),P('歯車セット','plastic','pull',2,'gear'),P('単三電池','battery','pull',1,'cell')],3,'plastic')]},
 {name:'スマートフォン',level:3,fee:45,shape:'phone',desc:'繊細な電子部品を傷つけず取り出す。',zones:[Z('背面と内部','phone','背面パネル',[P('フレキ配線','copper','cut',2,'wire'),P('リチウム電池','battery','pull',2,'cell'),P('メイン基板','circuit','grip',2,'board'),P('カメラユニット','alloy','pull',1,'lens'),P('ディスプレイ','glass','pull',2,'sheet')],4,'aluminum')]},
 {name:'デスクトップPC',level:5,fee:100,shape:'pc',desc:'大型の基板・冷却機構・電源を回収。',zones:[Z('マザーボード側','pc','サイドパネル',[P('電源ケーブル','copper','cut',3,'wire'),P('マザーボード','circuit','grip',4,'board'),P('CPU','alloy','grip',1,'chip'),P('冷却ファン','plastic','pull',2,'fan'),P('メモリ','circuit','pull',3,'chip')],4,'steel'),Z('ドライブ側','pc','ドライブカバー',[P('SATA配線','copper','cut',2,'wire'),P('HDD','aluminum','grip',3,'disc'),P('電源トランス','copper','grip',3,'motor'),P('光学ドライブ','steel','pull',3,'sheet')],4,'steel')]},
 {name:'洗濯機',level:7,fee:155,shape:'washer',desc:'大型家電を解体。重いドラムと駆動系。',zones:[Z('前面','washer','前面パネル',[P('ドアガラス','glass','pull',4,'lens'),P('給排水ホース','rubber','cut',3,'wire'),P('ステンレス槽','steel','grip',7,'disc'),P('パッキン','rubber','pull',2,'gear')],5,'steel',true),Z('駆動部','washer','背面パネル',[P('ハーネス','copper','cut',4,'wire'),P('駆動モーター','copper','grip',5,'motor'),P('制御基板','circuit','pull',3,'board'),P('ポンプ','plastic','grip',3,'fan')],5,'steel',true)]},
 {name:'オートバイ',level:10,fee:220,shape:'bike',desc:'外装、エンジン、タイヤを部位ごとに回収。',zones:[Z('外装・足回り','bike','外装カウル',[P('前輪','rubber','grip',5,'wheel'),P('後輪','rubber','grip',5,'wheel'),P('ライト','glass','pull',3,'lens'),P('シート','plastic','pull',3,'sheet')],5,'aluminum',true),Z('エンジン','bike','エンジンカバー',[P('点火配線','copper','cut',4,'wire'),P('シリンダー','aluminum','grip',6,'motor'),P('ピストン','alloy','grip',2,'chip'),P('バッテリー','battery','pull',3,'cell'),P('排気管','steel','grip',5,'tube')],6,'steel',true)]},
 {name:'自動車',level:14,fee:400,shape:'car',desc:'大きな車体の三つの区画を完全解体。',zones:[Z('車体前部','car','ボンネット',[P('配線束','copper','cut',6,'wire'),P('ラジエーター','aluminum','grip',8,'board'),P('エンジンブロック','steel','grip',12,'motor'),P('ECU','circuit','pull',4,'chip'),P('バッテリー','battery','pull',5,'cell')],6,'steel',true),Z('客室','car','内装パネル',[P('内装ハーネス','copper','cut',5,'wire'),P('座席','plastic','grip',6,'sheet'),P('窓ガラス','glass','pull',8,'sheet'),P('計器盤','circuit','pull',4,'board')],6,'aluminum',true),Z('足回り','car','床下ガード',[P('左タイヤ','rubber','grip',8,'wheel'),P('右タイヤ','rubber','grip',8,'wheel'),P('ブレーキローター','steel','grip',8,'disc'),P('触媒','alloy','grip',4,'tube'),P('変速機','aluminum','grip',9,'motor')],6,'steel',true)]},
 {name:'大型トラック',level:18,fee:650,shape:'truck',desc:'重量級の駆動系と荷台。',zones:[Z('運転席','truck','キャビンパネル',[P('配線束','copper','cut',8,'wire'),P('窓','glass','pull',9,'sheet'),P('計器','circuit','pull',6,'board'),P('座席','plastic','grip',9,'sheet')],6,'steel',true),Z('エンジン','truck','エンジンカバー',[P('燃料ホース','rubber','cut',6,'wire'),P('大型エンジン','steel','grip',18,'motor'),P('ターボ','alloy','grip',5,'fan'),P('ラジエーター','aluminum','grip',12,'board'),P('始動電池','battery','pull',7,'cell')],6,'steel',true),Z('荷台・車軸','truck','荷台カバー',[P('荷台床','aluminum','grip',15,'sheet'),P('左車輪','rubber','grip',13,'wheel'),P('右車輪','rubber','grip',13,'wheel'),P('車軸','steel','grip',15,'tube'),P('制動部品','alloy','grip',3,'disc')],6,'steel',true)]},
 {name:'電車',level:24,fee:950,shape:'train',desc:'制御機器・台車・車内設備の解体。',zones:[Z('運転台','train','運転台パネル',[P('制御配線','copper','cut',12,'wire'),P('制御盤','circuit','grip',10,'board'),P('窓ガラス','glass','pull',12,'sheet'),P('計器','alloy','pull',4,'chip')],6,'aluminum',true),Z('台車','train','台車カバー',[P('駆動配線','copper','cut',12,'wire'),P('主電動機','copper','grip',18,'motor'),P('車輪A','steel','grip',20,'wheel'),P('車輪B','steel','grip',20,'wheel'),P('ブレーキ','alloy','grip',6,'disc')],6,'steel',true),Z('客室','train','客室パネル',[P('照明配線','copper','cut',9,'wire'),P('座席','plastic','grip',18,'sheet'),P('車窓','glass','pull',16,'sheet'),P('空調機','aluminum','grip',15,'fan')],6,'steel',true)]},
 {name:'航空機',level:31,fee:1500,shape:'plane',desc:'軽量合金と精密機器。四区画の大仕事。',zones:[Z('操縦室','plane','計器カバー',[P('配線ハーネス','copper','cut',15,'wire'),P('航法基板','circuit','grip',13,'board'),P('計器','alloy','pull',8,'chip'),P('風防','glass','pull',15,'sheet')],6,'aluminum',true),Z('主翼','plane','翼外板',[P('作動配管','copper','cut',14,'tube'),P('翼桁','alloy','grip',12,'sheet'),P('作動機','aluminum','grip',22,'motor'),P('翼端灯','glass','pull',8,'lens')],6,'aluminum',true),Z('エンジン','plane','ナセル',[P('制御配線','copper','cut',15,'wire'),P('タービン','alloy','grip',15,'fan'),P('燃焼室','steel','grip',24,'motor'),P('圧縮機','alloy','grip',10,'disc')],6,'alloy',true),Z('客室・降着装置','plane','床面パネル',[P('座席','plastic','grip',25,'sheet'),P('主脚','steel','grip',25,'tube'),P('タイヤ','rubber','grip',20,'wheel'),P('補助電源','battery','pull',13,'cell')],6,'aluminum',true)]},
 {name:'大型船舶',level:40,fee:2400,shape:'ship',desc:'巨大な船体と機関室を解体。',zones:[Z('船橋','ship','船橋パネル',[P('通信配線','copper','cut',20,'wire'),P('レーダー','circuit','grip',18,'disc'),P('操舵盤','alloy','grip',10,'board'),P('窓','glass','pull',20,'sheet')],6,'steel',true),Z('機関室','ship','機関室カバー',[P('配管','copper','cut',20,'tube'),P('主機','steel','grip',35,'motor'),P('発電機','copper','grip',25,'motor'),P('推進軸','alloy','grip',14,'tube')],6,'steel',true),Z('貨物区画','ship','ハッチ',[P('クレーン部品','steel','grip',35,'gear'),P('甲板材','aluminum','grip',30,'sheet'),P('防振材','rubber','pull',22,'sheet'),P('制御器','circuit','pull',17,'board')],6,'steel',true),Z('船尾','ship','船尾カバー',[P('操舵配線','copper','cut',20,'wire'),P('プロペラ','alloy','grip',20,'fan'),P('舵','steel','grip',35,'sheet'),P('非常電源','battery','pull',18,'cell')],6,'steel',true)]},
 {name:'巨大工場',level:50,fee:3800,shape:'factory',desc:'最終級。設備一式を完全に資源へ戻す。',zones:[Z('制御室','factory','制御盤外装',[P('光通信線','copper','cut',25,'wire'),P('制御基板','circuit','grip',25,'board'),P('サーバー','alloy','grip',16,'chip'),P('監視画面','glass','pull',25,'sheet')],6,'steel',true),Z('加工ライン','factory','保護カバー',[P('電源線','copper','cut',28,'wire'),P('産業ロボット','alloy','grip',20,'motor'),P('コンベア','rubber','grip',35,'gear'),P('プレス機','steel','grip',50,'disc')],6,'steel',true),Z('動力設備','factory','動力盤',[P('高圧配線','copper','cut',32,'wire'),P('大型モーター','copper','grip',36,'motor'),P('冷却機','aluminum','grip',40,'fan'),P('蓄電装置','battery','pull',28,'cell')],6,'steel',true),Z('出荷場','factory','出荷設備カバー',[P('クレーン','steel','grip',55,'gear'),P('搬送設備','aluminum','grip',40,'tube'),P('センサー','circuit','pull',25,'chip'),P('レール','alloy','grip',20,'sheet')],6,'steel',true),Z('最終構造','factory','構造パネル',[P('電線束','copper','cut',35,'wire'),P('鉄骨','steel','grip',65,'tube'),P('外壁','aluminum','grip',45,'sheet'),P('断熱材','plastic','pull',40,'sheet')],6,'steel',true)]}
];
const RECIPE=[
 {name:'鉄の洗浄・精製',input:'steel',n:4,out:'clean',m:4,steps:4,level:1,desc:'泥や塗装を落として高値で売る。'},
 {name:'アルミの圧縮・精製',input:'aluminum',n:3,out:'clean',m:4,steps:5,level:3,desc:'圧縮して金属ブロックに。'},
 {name:'樹脂の粉砕',input:'plastic',n:4,out:'granule',m:4,steps:4,level:2,desc:'樹脂を洗浄して再生ペレットに。'},
 {name:'基板から貴金属を回収',input:'circuit',n:5,out:'gold',m:2,steps:7,level:7,desc:'基板を分別して貴重な素材を回収。'},
 {name:'合金の精製',input:'alloy',n:5,out:'gold',m:4,steps:8,level:14,desc:'希少な金属を高品質の原料へ。'}
];
const KEY='scrap-works-save-v1';

const TRANSPORT={foot:{name:'徒歩',bonus:0,speed:1,level:1,price:0},cart:{name:'手押し台車',bonus:4,speed:.95,level:3,price:280},forklift:{name:'フォークリフト',bonus:12,speed:1.25,level:10,price:1800}};
const BAYS=[{x:0,z:-6},{x:10,z:-6},{x:0,z:7},{x:10,z:7},{x:-5,z:0},{x:5,z:0}];
const BASE_LAYOUT={bench:0,storage:1,process:2,shipping:3,belt:5};
const BELT_PRICE=520,BELT_LEVEL=5,BELT_LIMIT=8;
function transportBonus(s){return TRANSPORT[s.transport?.mode]?.bonus||0}
function validateExpansion(o,s,ints){
 if(o.transport){
  const t=o.transport;if(!Object.hasOwn(TRANSPORT,t.mode)||typeof t.cart!=='boolean'||typeof t.forklift!=='boolean'||(t.mode!=='foot'&&!t[t.mode]))throw Error('運搬設備データが不正です');
  s.transport={mode:t.mode,cart:t.cart,forklift:t.forklift}
 }
 if(o.layout){
  const l={};for(const k of Object.keys(BASE_LAYOUT)){if(!ints(o.layout[k],BAYS.length-1))throw Error('工場配置が不正です');l[k]=o.layout[k]}
  if(new Set(Object.values(l)).size!==Object.keys(BASE_LAYOUT).length)throw Error('工場配置が重複しています');s.layout=l
 }
 if(o.beltOwned!==undefined&&typeof o.beltOwned!=='boolean')throw Error('搬送設備データが不正です');
 s.beltOwned=!!o.beltOwned;
 if(o.beltQueue!==undefined){
  if(!Array.isArray(o.beltQueue)||o.beltQueue.length>BELT_LIMIT||(!s.beltOwned&&o.beltQueue.length))throw Error('搬送中の部品データが不正です');
  s.beltQueue=o.beltQueue.map(t=>{if(!t||typeof t.id!=='string'||t.id.length>80||typeof t.name!=='string'||t.name.length>80||!RAW.includes(t.mat)||!ints(t.qty,100000)||t.qty<1||!Number.isFinite(t.remaining)||!Number.isFinite(t.total)||t.total<=0||t.total>30||t.remaining<0||t.remaining>t.total)throw Error('搬送データが不正です');return {id:t.id,name:t.name,mat:t.mat,qty:t.qty,rare:!!t.rare,remaining:t.remaining,total:t.total}});
  if(new Set(s.beltQueue.map(t=>t.id)).size!==s.beltQueue.length)throw Error('搬送IDが重複しています')
 }
}

const seedRnd=(seed,i)=>{let x=(seed+Math.imul(i+1,0x9e3779b1))>>>0;x^=x>>>16;x=Math.imul(x,0x21f0aaad);x^=x>>>15;return (x>>>0)/4294967296};
const newSeed=()=>Math.floor(Math.random()*2147483647)+1;
const toolFor=k=>k==='screw'?'driver':k==='bolt'?'wrench':k==='cut'?'cutter':k==='grip'?'pliers':'hand';
function partsFor(job,zi){
 const z=D[job.type].zones[zi], prefix=zi+'-';const parts=[];
 const boltPos=[[198,76],[562,76],[198,335],[562,335],[380,76],[380,335]];
 for(let i=0;i<z.bolts;i++)parts.push({id:prefix+'b'+i,name:(z.heavy?'固定ボルト':'固定ネジ')+' '+(i+1),mat:'steel',qty:1,kind:z.heavy?'bolt':'screw',x:boltPos[i][0],y:boltPos[i][1],art:'bolt',deps:[]});
 const bolts=parts.map(p=>p.id);
 parts.push({id:prefix+'cover',name:z.cover,mat:z.shape==='phone'?'glass':z.shape==='toy'?'plastic':z.shape==='can'?'aluminum':z.frame,qty:Math.max(1,Math.floor(1+job.type*.9)),kind:'pull',x:380,y:207,art:'cover',deps:bolts});
 const cable=z.parts.findIndex(p=>p.kind==='cut');
 const coords=z.parts.length<=4?[[285,157],[475,157],[285,267],[475,267]]:[[255,157],[380,157],[505,157],[318,270],[445,270],[570,270]];
 z.parts.forEach((p,i)=>{
   const rare=seedRnd(job.seed,zi*31+i)>(job.condition===2?.83:.94);
   const q=Math.max(1,Math.round(p.qty*(.85+seedRnd(job.seed,zi*37+i+10)*.33)));
   parts.push({...p,id:prefix+'p'+i,x:coords[i][0],y:coords[i][1],qty:rare?q+Math.max(1,Math.floor(q*.25)):q,rare,deps:[prefix+'cover',...(cable>=0&&p.kind!=='cut'&&p.kind==='grip'?[prefix+'p'+cable]:[])]});
 });
 parts.push({id:prefix+'frame',name:z.shape==='can'?'缶本体':'残りのフレーム',mat:z.frame,qty:Math.max(2,2+job.type*2),kind:z.heavy?'grip':'pull',x:380,y:378,art:'frame',deps:parts.map(p=>p.id)});
 return parts;
}
const allParts=j=>D[j.type].zones.flatMap((_,i)=>partsFor(j,i));
const needXP=lv=>40+lv*12;
function makeOrders(cycle,lv){
 const m=RAW.filter((_,i)=>i<4||lv>=4&&i<8||lv>=14);
 const a=m[(cycle*3+1)%m.length],b=m[(cycle*5+2)%m.length];
 const count=3+Math.floor(lv*.6);
 return [{id:'a',kind:'mat',mat:a,n:count,reward:Math.ceil(MAT[a].price*count*1.65),xp:12+lv*2},{id:'b',kind:'mat',mat:b,n:count+2,reward:Math.ceil(MAT[b].price*(count+2)*1.5),xp:15+lv*2},{id:'c',kind:'jobs',n:1+Math.floor(lv/18),reward:45+lv*22,xp:20+lv*3}];
}
function fresh(){
 return {v:1,money:160,lv:1,xp:0,totalXP:0,job:null,carryJob:null,position:{x:400,y:270},worldPos:{x:-7,z:-2.7},speed:1,lift:1,rack:1,dispatch:1,transport:{mode:'foot',cart:false,forklift:false},layout:{...BASE_LAYOUT},beltOwned:false,beltQueue:[],contract:null,contractCount:0,batch:null,tray:[],stock:Object.fromEntries(Object.keys(MAT).map(k=>[k,0])),tools:Object.fromEntries(Object.keys(TOOLS).map(k=>[k,{lv:1,wear:100}])),capacity:1,station:1,market:1,stats:{parts:0,sorted:0,jobs:0,earned:0,processed:0,rare:0},catalog:{},orders:{cycle:0,base:0,level:1,claimed:[]},process:{},sound:true,updated:Date.now(),last:null};
}
function validSave(o){
 if(!o||o.v!==1||!o.tools||!o.stats||!o.stock||!o.orders||!Array.isArray(o.tray)||!o.catalog||!o.process)throw Error('形式が違う引き継ぎコードです');
 const s=fresh(), ints=(v,max=1e12)=>Number.isSafeInteger(v)&&v>=0&&v<=max;
 for(const k of ['money','lv','xp','totalXP','capacity','station','market','updated']){
  if(!ints(o[k],k==='updated'?Number.MAX_SAFE_INTEGER:1e12)||(k==='lv'&&(o[k]<1||o[k]>10000))||(['capacity','station','market'].includes(k)&&(o[k]<1||o[k]>20)))throw Error('不正なデータ: '+k);s[k]=o[k];
 }
 if(o.speed!==undefined){if(!ints(o.speed,20)||o.speed<1)throw Error('移動能力が不正です');s.speed=o.speed}
 if(o.position&&Number.isFinite(o.position.x)&&Number.isFinite(o.position.y))s.position={x:clamp(o.position.x,36,764),y:clamp(o.position.y,165,375)};
 if(o.worldPos&&Number.isFinite(o.worldPos.x)&&Number.isFinite(o.worldPos.z))s.worldPos={x:clamp(o.worldPos.x,-15.3,15.3),z:clamp(o.worldPos.z,-11.3,11.3)};
 for(const k of ['lift','rack','dispatch'])if(o[k]!==undefined){if(!ints(o[k],12)||o[k]<1)throw Error('工場設備データが不正です');s[k]=o[k]}
 if(o.contractCount!==undefined){if(!ints(o.contractCount))throw Error('受注数が不正です');s.contractCount=o.contractCount}
 validateExpansion(o,s,ints);
 if(s.xp>=needXP(s.lv))throw Error('経験値が不正です');
 for(const k of Object.keys(MAT)){if(!ints(o.stock[k]))throw Error('素材データが不正です');s.stock[k]=o.stock[k]}
 for(const k of Object.keys(TOOLS)){const t=o.tools[k]||(k==='hammer'?{lv:1,wear:100}:null);if(!t||!ints(t.lv,20)||t.lv<1||!ints(t.wear,100))throw Error('工具データが不正です');s.tools[k]={lv:t.lv,wear:t.wear}}
 for(const k of Object.keys(s.stats)){if(!ints(o.stats[k]))throw Error('統計が不正です');s.stats[k]=o.stats[k]}
 for(let i=0;i<D.length;i++){const n=o.catalog[i]||0;if(!ints(n))throw Error('図鑑が不正です');s.catalog[i]=n}
 if(o.tray.length>Math.max(12+(s.capacity-1)*6,s.capacity+transportBonus(s)))throw Error('トレイ容量を超えています');
 s.tray=o.tray.map(t=>{if(!t||typeof t.id!=='string'||t.id.length>80||typeof t.name!=='string'||t.name.length>80||!RAW.includes(t.mat)||!ints(t.qty,100000)||t.qty<1)throw Error('部品データが不正です');return {id:t.id,name:t.name,mat:t.mat,qty:t.qty,rare:!!t.rare}});
 if(s.tray.some(t=>s.beltQueue.some(b=>b.id===t.id)))throw Error('部品IDが重複しています');
 if(new Set(s.tray.map(t=>t.id)).size!==s.tray.length)throw Error('部品IDが重複しています');
 if(o.job){const j=o.job;if(!ints(j.type,D.length-1)||D[j.type].level>s.lv||!ints(j.seed,2147483647)||!Array.isArray(j.done)||!ints(j.zone,D[j.type].zones.length-1))throw Error('作業データが不正です');const ids=new Set(allParts(j).map(p=>p.id));if(j.condition!==undefined&&!ints(j.condition,2))throw Error('廃品状態が不正です');if(j.done.some(id=>!ids.has(id))||new Set(j.done).size!==j.done.length)throw Error('解体データが不正です');s.job={type:j.type,seed:j.seed,done:[...j.done],zone:j.zone,condition:j.condition||0}}else s.job=null;
 if(o.carryJob){const j=o.carryJob;if(s.job||!ints(j.type,D.length-1)||D[j.type].level>s.lv||!ints(j.seed,2147483647)||!ints(j.condition||0,2))throw Error('運搬中の廃品が不正です');s.carryJob={type:j.type,seed:j.seed,condition:j.condition||0}}
 const q=o.orders;if(!ints(q.cycle)||!ints(q.base)||!ints(q.level,10000)||q.level<1||!Array.isArray(q.claimed)||q.claimed.some(k=>!['a','b','c'].includes(k)))throw Error('依頼データが不正です');s.orders={cycle:q.cycle,base:q.base,level:q.level,claimed:[...new Set(q.claimed)]};
 s.process={};for(let i=0;i<RECIPE.length;i++){const p=o.process[i]||0;if(!ints(p,RECIPE[i].steps-1))throw Error('加工データが不正です');s.process[i]=p}
 if(o.contract){const c=o.contract;if(!ints(c.type,D.length-1)||!ints(c.condition,2)||D[c.type].level>s.lv||!ints(c.reward,1e9)||c.reward<1)throw Error('特別受注データが不正です');s.contract={type:c.type,condition:c.condition,reward:c.reward}}
 if(o.batch){const b=o.batch,r=RECIPE[b.i];if(!ints(b.i,RECIPE.length-1)||!r||!Number.isFinite(b.remaining)||b.remaining<0||b.remaining>120||!Number.isFinite(b.total)||b.total<=0||b.total>120||b.remaining>b.total)throw Error('加工データが不正です');if(s.stock[r.input]>=r.n)s.batch={i:b.i,remaining:b.remaining,total:b.total}}
 s.sound=!!o.sound;s.last=null;if(o.last&&ints(o.last.type,D.length-1)&&ints(o.last.reward)&&ints(o.last.parts))s.last={type:o.last.type,reward:o.last.reward,parts:o.last.parts};return s;
}
let S,saveWarning=false;
try{const raw=localStorage.getItem(KEY);S=raw?validSave(JSON.parse(raw)):fresh()}catch(e){try{const old=localStorage.getItem(KEY);if(old)localStorage.setItem(KEY+'-recovery',old)}catch(_){}S=fresh();saveWarning=true}

let toastTimer=null,audio=null;
const cap=()=>S.capacity+transportBonus(S);
const used=()=>S.tray.length+(S.carryJob?1:0);
const walkingSpeed=()=>5.5*(1+(S.speed-1)*.18)*TRANSPORT[S.transport.mode].speed;
const CONDITIONS=[{name:'標準品',speed:1,reward:1},{name:'固着・サビあり',speed:.72,reward:1.38},{name:'状態良好',speed:1.22,reward:1.08}];
const condition=j=>CONDITIONS[j.condition||0];
const FACILITIES={lift:{name:'高性能解体台',price:140,desc:'全工具の解体速度を25%ずつアップ'},rack:{name:'整理棚の拡張',price:110,desc:'保管する部品ごとに3コインの作業手当を追加'},dispatch:{name:'大型出荷設備',price:220,desc:'出荷収益を12%ずつアップ'}};
const facilityPrice=k=>Math.round(FACILITIES[k].price*Math.pow(1.6,S[k]-1));
const liftFactor=()=>1+(S.lift-1)*.25;
const shippingFactor=()=>1+(S.dispatch-1)*.12;
function save(){S.updated=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S));saveWarning=false}catch(e){saveWarning=true}}
function toast(s){$('toast').textContent=s;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2400)}
function sound(kind='tap'){if(!S.sound)return;try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();const t=audio.currentTime,osc=audio.createOscillator(),g=audio.createGain();osc.type=kind==='good'?'sine':'triangle';osc.frequency.setValueAtTime(kind==='good'?660:kind==='bad'?145:250,t);osc.frequency.exponentialRampToValueAtTime(kind==='good'?1040:kind==='bad'?90:130,t+.11);g.gain.setValueAtTime(.055,t);g.gain.exponentialRampToValueAtTime(.001,t+.13);osc.connect(g);g.connect(audio.destination);osc.start();osc.stop(t+.14)}catch(e){}}
function xp(n){S.xp+=n;S.totalXP+=n;let advanced=0;while(S.xp>=needXP(S.lv)){S.xp-=needXP(S.lv);S.lv++;advanced++}if(advanced){const names=D.filter(d=>d.level>S.lv-advanced&&d.level<=S.lv).map(d=>d.name);toast('レベル '+S.lv+'！'+(names.length?' 解放：'+names.join('・'):''));sound('good')}}
function credit(n){S.money+=n;S.stats.earned+=n}
function marketPrice(k){return Math.max(1,Math.round(MAT[k].price*(.87+seedRnd(S.orders.cycle+79,Object.keys(MAT).indexOf(k))*.28)*(1+(S.market-1)*.045)*shippingFactor()))}
function upgradePrice(k){return Math.round(80*Math.pow(1.62,S.tools[k].lv-1))}
function repairPrice(k){return Math.ceil((100-S.tools[k].wear)*(.7+S.tools[k].lv*.22))}
function encode(){const b=new TextEncoder().encode(JSON.stringify(S));let str='';for(const c of b)str+=String.fromCharCode(c);return 'SW1.'+btoa(str)}
function decode(t){t=t.trim();if(!t.startsWith('SW1.')||t.length>300000)throw Error('SCRAP WORKS のコードではありません');return validSave(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(t.slice(4)),c=>c.charCodeAt(0)))))}
function abilityPrice(k){return Math.round((k==='capacity'?90:65)*Math.pow(k==='capacity'?1.62:1.48,S[k]-1))}
const ACH=[['初めての解体','parts',1],['解体の職人','parts',100],['千の部品','parts',1000],['解体マスター','parts',10000],['整理整頓','sorted',100],['仕事人','jobs',10],['百台の伝説','jobs',100],['リサイクラー','processed',25],['レア部品ハンター','rare',10],['資産形成','earned',10000],['資源王','earned',1000000]];

/* A physical world: the same save and dismantling recipes as the old game. */
const WORLD_STATIONS={bench:{x:0,z:-6,name:'解体台'},storage:{x:10,z:-6,name:'部品置き場'},shop:{x:-10,z:7,name:'能力・工具店'},process:{x:0,z:7,name:'加工機'},shipping:{x:10,z:7,name:'出荷口'}};
function refreshWorldStations(){
 for(const k of ['bench','storage','process','shipping'])Object.assign(WORLD_STATIONS[k],BAYS[S.layout[k]]);
 if(S.beltOwned)WORLD_STATIONS.belt={...BAYS[S.layout.belt],name:'搬送コンベア'};else delete WORLD_STATIONS.belt
}
refreshWorldStations();
const junkPosition=i=>i===0?{x:-7.5,z:-3.9}:({x:-13.2+(i%3)*2.15,z:-9.3+Math.floor(i/3)*1.85});
const worldDistance=(p,x,z)=>Math.hypot(p.x-x,p.z-z);
const nearWorld=k=>{const a=WORLD_STATIONS[k];return a&&worldDistance(S.worldPos,a.x,a.z)<=3.5};
const nearJunk=i=>{const a=junkPosition(i);return worldDistance(S.worldPos,a.x,a.z)<=2.35};
let worldProgress=0,worldPartId=null,worldChanged=()=>{};
function notify(msg,kind='good'){save();worldChanged();if(msg)toast(msg);sound(kind)}
function worldPosition(x,z){S.worldPos={x:clamp(x,-15.3,15.3),z:clamp(z,-11.3,11.3)}}
function nextWorldPart(){
 if(!S.job)return null;
 const j=S.job,done=new Set(j.done);
 let p=partsFor(j,j.zone).find(p=>!done.has(p.id)&&p.deps.every(id=>done.has(id)));
 if(p)return p;
 const n=D[j.type].zones.findIndex((_,i)=>partsFor(j,i).some(p=>!done.has(p.id)&&p.deps.every(id=>done.has(id))));
 if(n>=0){j.zone=n;p=partsFor(j,n).find(p=>!done.has(p.id)&&p.deps.every(id=>done.has(id)));return p}
 return null;
}
function worldPickup(i,c=0){
 const d=D[i];
 if(!d||![0,1,2].includes(c)||!nearJunk(i)||S.job||S.carryJob||used()>=cap()||S.lv<d.level||S.money<d.fee)return false;
 S.money-=d.fee;if(S.contract&&S.contract.type===i)c=S.contract.condition;S.carryJob={type:i,seed:newSeed(),condition:c};S.last=null;notify(d.name+' を拾った！ 解体台へ運ぼう');return true
}
function worldInstall(){
 if(!nearWorld('bench')||S.job||!S.carryJob)return false;
 S.job={...S.carryJob,done:[],zone:0};S.carryJob=null;worldProgress=0;worldPartId=null;notify('解体台に置いた！ 分解を始めよう');return true
}

function workOperation(p,j=S.job){
 if(!p)return null;
 if(j?.condition===1&&(p.kind==='bolt'||p.kind==='grip'||(p.kind==='screw'&&seedRnd(j.seed,p.x+p.y)>.55)))return {kind:'hammer',tool:'hammer',name:'ハンマー',instruction:'光る部品を3回以上タップして叩く',duration:1.1};
 if(p.kind==='screw'||p.kind==='bolt'){const tool=toolFor(p.kind);return {kind:'turn',tool,name:S.tools[tool].lv>=4?'電動'+(tool==='driver'?'ドライバー':'レンチ'):TOOLS[tool].name,instruction:'ネジを中心に反時計回りに回す',duration:p.kind==='bolt'?1.45:1.05}}
 if(p.kind==='cut')return {kind:'cut',tool:'cutter',name:'ニッパー',instruction:'光る配線を横にスワイプして切る',duration:.8};
 if(p.kind==='grip'&&S.lift>=4&&j?.type>=4)return {kind:'pull',tool:'pliers',name:'油圧引き抜き機',instruction:'部品を上へ引き抜く',duration:1.15};
 return {kind:'pull',tool:toolFor(p.kind),name:TOOLS[toolFor(p.kind)].name,instruction:'光る部品を上へドラッグして外す',duration:p.kind==='grip'?1.15:.65}
}
function worldGesture(kind,amount,id){
 const p=nextWorldPart(),op=workOperation(p);
 if(!nearWorld('bench')||!p||!op||p.id!==id||op.kind!==kind||!Number.isFinite(amount)||amount<=0||amount>1||used()>=cap())return false;
 return worldWork(op.duration*amount)
}
function worldVehicle(k){
 if(!nearWorld('shop')||!Object.hasOwn(TRANSPORT,k))return false;
 const t=TRANSPORT[k],owned=k==='foot'||S.transport[k],newCap=S.capacity+t.bonus;
 if(!owned&&(S.lv<t.level||S.money<t.price))return false;
 if(used()>newCap)return false;
 if(!owned){S.money-=t.price;S.transport[k]=true}
 S.transport.mode=k;notify(t.name+' に切り替えた');return true
}
function worldRelocate(k,bay){
 if(!nearWorld('shop')||!Object.hasOwn(BASE_LAYOUT,k)||!Number.isInteger(bay)||!BAYS[bay]||(k==='belt'&&!S.beltOwned)||S.job||S.carryJob||S.batch||S.beltQueue.length)return false;
 if(S.layout[k]===bay)return true;
 const prev=S.layout[k],other=Object.keys(S.layout).find(n=>n!==k&&S.layout[n]===bay);
 if(other)S.layout[other]=prev;
 S.layout[k]=bay;refreshWorldStations();notify('工場の配置を変更した');return true
}
function worldBuyBelt(){
 if(!nearWorld('shop')||S.beltOwned||S.lv<BELT_LEVEL||S.money<BELT_PRICE)return false;
 S.money-=BELT_PRICE;S.beltOwned=true;refreshWorldStations();notify('搬送コンベアを設置した！');return true
}
function storePart(t){
 S.stock[t.mat]+=t.qty;S.stats.sorted++;xp(2+(t.rare?3:0));const bonus=(S.rack-1)*3;if(bonus)credit(bonus);return bonus
}
function worldBeltDeposit(id=null){
 if(!S.beltOwned||!nearWorld('belt')||S.beltQueue.length>=BELT_LIMIT||!S.tray.length)return false;
 const items=(id?S.tray.filter(t=>t.id===id):S.tray.slice()).slice(0,BELT_LIMIT-S.beltQueue.length);if(!items.length)return false;
 let delay=S.beltQueue.reduce((n,t)=>Math.max(n,t.remaining),0);
 const base=2.4+worldDistance(WORLD_STATIONS.belt,WORLD_STATIONS.storage.x,WORLD_STATIONS.storage.z)*.075;
 for(const t of items){delay=Math.max(base,delay+.45);S.beltQueue.push({...t,remaining:delay,total:delay})}
 const ids=new Set(items.map(t=>t.id));S.tray=S.tray.filter(t=>!ids.has(t.id));notify(items.length+' 部品をコンベアに載せた');return true
}
function tickBelt(dt){
 if(!S.beltQueue.length||!Number.isFinite(dt)||dt<=0)return false;
 const ready=[];for(const t of S.beltQueue){t.remaining=Math.max(0,t.remaining-Math.min(dt,.25));if(t.remaining<=0)ready.push(t)}
 if(!ready.length)return false;
 const ids=new Set(ready.map(t=>t.id));S.beltQueue=S.beltQueue.filter(t=>!ids.has(t.id));for(const t of ready)storePart(t);
 notify('コンベアから '+ready.length+' 部品を保管','tap');return true
}

function worldWork(dt){
 if(!nearWorld('bench')||!S.job||used()>=cap())return false;
 const p=nextWorldPart();if(!p)return false;
 if(worldPartId!==p.id){worldPartId=p.id;worldProgress=0}
 const op=workOperation(p),k=op.tool,t=S.tools[k],wear=k==='hand'?1:t.wear===0?.45:.65+.35*t.wear/100;
 const speed=liftFactor()*(1+(t.lv-1)*.28)*wear*condition(S.job).speed*(p.kind==='bolt'?.75:p.kind==='grip'?.82:1);
 const duration=op.duration;
 worldProgress=Math.min(1,worldProgress+Math.max(0,dt)*speed/duration);
 if(worldProgress<1)return false;
 const j=S.job;j.done.push(p.id);S.tray.push({id:j.seed+'-'+p.id,name:p.name,mat:p.mat,qty:p.qty,rare:!!p.rare});S.stats.parts++;if(p.rare)S.stats.rare++;
 if(k!=='hand')t.wear=Math.max(0,t.wear-Math.max(1,Math.ceil(5/t.lv)));
 xp((p.art==='bolt'?3:p.art==='frame'?8:6)+Math.floor(j.type/2));worldProgress=0;worldPartId=null;
 const all=allParts(j);let msg=p.name+' を回収した';
 if(j.done.length===all.length){
  const first=!(S.catalog[j.type]>0),base=Math.round((40+Math.round(D[j.type].fee*.72)+all.length*3)*condition(j).reward);
  const discovery=first?60+j.type*45:0;
  const contract=S.contract&&S.contract.type===j.type&&S.contract.condition===j.condition?S.contract:null;
  const reward=base+discovery+(contract?contract.reward:0);
  credit(reward);S.stats.jobs++;S.catalog[j.type]=(S.catalog[j.type]||0)+1;
  if(contract){S.contract=null;S.contractCount++}
  S.last={type:j.type,reward,parts:all.length};S.job=null;xp(20+all.length+Math.floor(j.type*1.5)+(first?12+j.type*4:0));
  msg='解体完了！ ＋'+num(reward)+' コイン'+(contract?' · 特別受注達成':first?' · 初回ボーナス':'')
 }
 else if(used()>=cap())msg+=' · 持ち物がいっぱい！ 置き場へ';
 notify(msg);return true
}
function worldDeposit(id=null){
 if(!nearWorld('storage')||!S.tray.length)return false;
 const items=id?S.tray.filter(t=>t.id===id):S.tray.slice();if(!items.length)return false;
 let bonus=0;for(const t of items)bonus+=storePart(t);
 const ids=new Set(items.map(t=>t.id));S.tray=S.tray.filter(t=>!ids.has(t.id));notify(items.length+' 部品を保管'+(bonus?' · 作業手当 ＋'+num(bonus):''));return true
}
function worldSell(k=null){
 if(!nearWorld('shipping'))return false;
 const keys=k&&MAT[k]?[k]:Object.keys(MAT);let n=0;for(const key of keys){const qty=availableStock(key);n+=qty*marketPrice(key);S.stock[key]-=qty}if(!n)return false;credit(n);notify('出荷完了！ ◈ '+num(n));return true
}
function availableStock(k){const r=S.batch?RECIPE[S.batch.i]:null;return Math.max(0,S.stock[k]-(r?.input===k?r.n:0))}
function shippingValue(){return Object.keys(MAT).reduce((sum,k)=>sum+availableStock(k)*marketPrice(k),0)}
function worldProcess(i){
 if(!nearWorld('process')||S.batch)return false;const r=RECIPE[i];if(!r||S.lv<r.level||S.stock[r.input]<r.n)return false;
 const duration=Math.max(2,(r.steps-(S.process[i]||0))*1.6/S.station);
 S.batch={i,remaining:duration,total:duration};notify(r.name+' を開始。ほかの仕事をしてOK','tap');return true
}
function tickBatch(dt){
 if(!S.batch||dt<=0)return false;
 const b=S.batch,r=RECIPE[b.i];b.remaining=Math.max(0,b.remaining-Math.min(dt,.25));if(b.remaining>0)return false;
 S.batch=null;S.process[b.i]=0;if(S.stock[r.input]<r.n){notify('素材不足で加工を中止','bad');return false}
 S.stock[r.input]-=r.n;S.stock[r.out]+=r.m;S.stats.processed++;xp(8+r.level);notify('加工完了！ '+MAT[r.out].name+' ×'+r.m);return true
}
function contractOffers(){
 const unlocked=D.map((d,i)=>i).filter(i=>D[i].level<=S.lv);
 const top=unlocked[unlocked.length-1],mid=unlocked[Math.max(0,unlocked.length-2)];
 const specs=[[top,0],[mid,1],[top,2]];
 return specs.map(([type,condition],i)=>({id:i,type,condition,reward:Math.round((70+D[type].fee*.5+allParts({type,seed:1,condition}).length*3)*(condition===1?1.4:condition===2?1.15:1))}));
}
function worldAcceptContract(id){
 if(S.contract||S.job||S.carryJob)return false;
 const c=contractOffers().find(c=>c.id===id);if(!c)return false;
 S.contract={type:c.type,condition:c.condition,reward:c.reward};notify('特別受注：'+D[c.type].name+' ・ '+CONDITIONS[c.condition].name);return true
}
function worldCancelContract(){
 if(!S.contract||S.job||S.carryJob)return false;
 S.contract=null;notify('受注を取り消した','tap');return true
}
function worldUpgrade(k){
 if(!nearWorld('shop'))return false;
 let cost=0;
 if(FACILITIES[k]){cost=facilityPrice(k);if(S[k]>=12||S.money<cost)return false;S.money-=cost;S[k]++}
 else if(k==='capacity'||k==='speed'){cost=abilityPrice(k);if(S[k]>=20||S.money<cost)return false;S.money-=cost;S[k]++}
 else if(k==='station'||k==='market'){cost=Math.round((k==='station'?240:310)*Math.pow(1.75,S[k]-1));if(S[k]>=20||S.money<cost)return false;S.money-=cost;S[k]++}
 else if(TOOLS[k]){cost=upgradePrice(k);if(S.tools[k].lv>=20||S.money<cost)return false;S.money-=cost;S.tools[k].lv++;S.tools[k].wear=100}
 else return false;
 notify('アップグレード完了！');return true
}
function worldRepair(k){if(!nearWorld('shop')||!TOOLS[k]||S.tools[k].wear===100)return false;const cost=repairPrice(k);if(S.money<cost)return false;S.money-=cost;S.tools[k].wear=100;notify('修理完了！');return true}
function worldClaim(id){
 const q=makeOrders(S.orders.cycle,S.orders.level).find(x=>x.id===id);if(!q||S.orders.claimed.includes(id))return false;
 if(q.kind==='mat'){if(availableStock(q.mat)<q.n)return false;S.stock[q.mat]-=q.n}else if(S.stats.jobs-S.orders.base<q.n)return false;
 S.orders.claimed.push(id);credit(q.reward);xp(q.xp);notify('依頼達成！ ◈ '+num(q.reward));return true
}
function worldRenew(){if(S.orders.claimed.length!==3)return;S.orders={cycle:S.orders.cycle+1,base:S.stats.jobs,level:S.lv,claimed:[]};notify('新しい依頼が届いた')}
function worldImport(code){const incoming=decode(code);if(incoming.totalXP<S.totalXP||incoming.stats.parts<S.stats.parts||incoming.stats.jobs<S.stats.jobs)throw Error('現在より進行度が低いデータです');S=incoming;refreshWorldStations();worldProgress=0;worldPartId=null;notify('引き継ぎ完了')}
function worldReset(){S=fresh();refreshWorldStations();worldProgress=0;worldPartId=null;notify('最初から開始')}
function worldGoal(){
 if(S.carryJob)return {step:2,key:'bench',title:'廃品を解体台に置こう',detail:D[S.carryJob.type].name+' を運ぶ'};
 if(S.tray.length&&(used()>=cap()||!S.job)){
  const belt= S.beltOwned&&S.beltQueue.length<BELT_LIMIT&&worldDistance(S.worldPos,WORLD_STATIONS.belt.x,WORLD_STATIONS.belt.z)<worldDistance(S.worldPos,WORLD_STATIONS.storage.x,WORLD_STATIONS.storage.z);
  return {step:4,key:belt?'belt':'storage',title:belt?'部品をコンベアへ運ぼう':'部品を置き場へ運ぼう',detail:used()+'/'+cap()+' 枠使用中'}
 }
 if(S.job){const p=nextWorldPart();return {step:3,key:'bench',title:'解体台で分解しよう',detail:(p?p.name+' ・ '+workOperation(p).name+' ・ ':'')+S.job.done.length+'/'+allParts(S.job).length+' 部品'}}
 if(S.stats.jobs>0&&S.capacity<3&&S.money>=abilityPrice('capacity'))return {step:6,key:'shop',title:'持てる数を増やそう',detail:cap()+' 枠 → '+(cap()+1)+' 枠 ／ ◈ '+num(abilityPrice('capacity'))};
 if(shippingValue()>0)return {step:5,key:'shipping',title:'素材を出荷しよう',detail:'売却見込み ＋'+num(shippingValue())+' コイン'};
 const i=S.contract?S.contract.type:D.reduce((best,d,i)=>d.level<=S.lv&&d.fee<=S.money?i:best,0);
 return {step:1,key:'junk',type:i,title:'搬入口で廃品を拾おう',detail:D[i].name+(S.contract?' ・ 特別受注':' ・ '+(D[i].fee?'◈ '+num(D[i].fee):'無料'))};
}
