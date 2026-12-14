'use strict';
/* SCRAP WORKS — deterministic workshop simulation. No backend required. */
const $=id=>document.getElementById(id), clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), num=n=>Math.floor(n).toLocaleString('ja-JP'), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MAT={
 steel:{name:'鉄',color:'#879b9f',price:9},aluminum:{name:'アルミ',color:'#c3cdd0',price:15},copper:{name:'銅',color:'#cb8759',price:31},plastic:{name:'樹脂',color:'#73a59b',price:6},glass:{name:'ガラス',color:'#7cbcc9',price:8},circuit:{name:'電子部品',color:'#4e9f70',price:39},battery:{name:'電池',color:'#b2a666',price:23},rubber:{name:'ゴム',color:'#707c80',price:7},alloy:{name:'希少合金',color:'#c5a8da',price:85},clean:{name:'精製金属',color:'#d7e5df',price:23},granule:{name:'再生樹脂',color:'#a2d5b5',price:15},gold:{name:'回収貴金属',color:'#e9c16d',price:145}
};
const RAW=Object.keys(MAT).slice(0,9);
const TOOLS={hand:{name:'手',desc:'つまんで引き抜く',kind:'pull',color:'#d0ae8c'},driver:{name:'ドライバー',desc:'小さなネジを回す',kind:'turn',color:'#e3ae53'},wrench:{name:'レンチ',desc:'大きなボルトを回す',kind:'turn',color:'#aebec0'},cutter:{name:'ニッパー',desc:'配線や結束材を切る',kind:'cut',color:'#dd8268'},pliers:{name:'ペンチ',desc:'固い部品を引き抜く',kind:'pull',color:'#80b7aa'}};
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
 return {v:1,money:160,lv:1,xp:0,totalXP:0,job:null,carryJob:null,position:{x:400,y:270},worldPos:{x:-7,z:-2.7},speed:1,lift:1,rack:1,dispatch:1,transport:{mode:'foot',cart:false,forklift:false},layout:{...BASE_LAYOUT},beltOwned:false,beltQueue:[],contract:null,contractCount:0,batch:null,tray:[],stock:Object.fromEntries(Object.keys(MAT).map(k=>[k,0])),tools:Object.fromEntries(Object.keys(TOOLS).map(k=>[k,{lv:1,wear:100}])),capacity:1,station:1,market:1,stats:{parts:0,sorted:0,jobs:0,earned:0,processed:0,rare:0},catalog:{},orders:{cycle:0,base:0,level:1,claimed:[]},process:{},sound:false,updated:Date.now(),last:null};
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
 for(const k of ['lift','rack','dispatch'])if(o[k]!==undefined){if(!ints(o[k],12)||o[k]<1)throw Error('設備データが不正です');s[k]=o[k]}
 if(o.contractCount!==undefined){if(!ints(o.contractCount))throw Error('受注データが不正です');s.contractCount=o.contractCount}
 validateExpansion(o,s,ints);
 if(s.xp>=needXP(s.lv))throw Error('経験値が不正です');
 for(const k of Object.keys(MAT)){if(!ints(o.stock[k]))throw Error('素材データが不正です');s.stock[k]=o.stock[k]}
 for(const k of Object.keys(TOOLS)){const t=o.tools[k];if(!t||!ints(t.lv,20)||t.lv<1||!ints(t.wear,100))throw Error('工具データが不正です');s.tools[k]={lv:t.lv,wear:t.wear}}
 if(o.tools.hammer&&ints(o.tools.hammer.lv,20)&&o.tools.hammer.lv>0&&ints(o.tools.hammer.wear,100))s.tools.hammer={...o.tools.hammer};
 for(const k of Object.keys(s.stats)){if(!ints(o.stats[k]))throw Error('統計が不正です');s.stats[k]=o.stats[k]}
 for(let i=0;i<D.length;i++){const n=o.catalog[i]||0;if(!ints(n))throw Error('図鑑が不正です');s.catalog[i]=n}
 if(o.tray.length>Math.max(12+(s.capacity-1)*6,s.capacity+transportBonus(s)))throw Error('トレイ容量を超えています');
 s.tray=o.tray.map(t=>{if(!t||typeof t.id!=='string'||t.id.length>80||typeof t.name!=='string'||t.name.length>80||!RAW.includes(t.mat)||!ints(t.qty,100000)||t.qty<1)throw Error('部品データが不正です');return {id:t.id,name:t.name,mat:t.mat,qty:t.qty,rare:!!t.rare}});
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
let page='factory',selected=null,tool='hand',selectedItem=null,progress=0,gesture=null,holdTimer=null,toastTimer=null,audio=null,drag=null,focusRestore=false,assist=true,beltFlash=null,beltTimer=null;
const cap=()=>S.capacity+transportBonus(S);
const used=()=>S.tray.length+(S.carryJob?1:0);
const walkingSpeed=()=>155*(1+(S.speed-1)*.15);
const CONDITIONS=[{name:'標準品',speed:1,reward:1},{name:'固着・サビあり',speed:.72,reward:1.38},{name:'状態良好',speed:1.22,reward:1.08}];
const condition=j=>CONDITIONS[j.condition||0];
function save(){S.updated=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S));saveWarning=false}catch(e){saveWarning=true}}
function toast(s){$('toast').textContent=s;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2400)}
function sound(kind='tap'){if(!S.sound)return;try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();const t=audio.currentTime,osc=audio.createOscillator(),g=audio.createGain();osc.type=kind==='good'?'sine':'triangle';osc.frequency.setValueAtTime(kind==='good'?660:kind==='bad'?145:250,t);osc.frequency.exponentialRampToValueAtTime(kind==='good'?1040:kind==='bad'?90:130,t+.11);g.gain.setValueAtTime(.055,t);g.gain.exponentialRampToValueAtTime(.001,t+.13);osc.connect(g);g.connect(audio.destination);osc.start();osc.stop(t+.14)}catch(e){}}
function xp(n){S.xp+=n;S.totalXP+=n;let advanced=0;while(S.xp>=needXP(S.lv)){S.xp-=needXP(S.lv);S.lv++;advanced++}if(advanced){const names=D.filter(d=>d.level>S.lv-advanced&&d.level<=S.lv).map(d=>d.name);toast('レベル '+S.lv+'！'+(names.length?' 解放：'+names.join('・'):''));sound('good')}}
function credit(n){S.money+=n;S.stats.earned+=n}
function icon(k){return '<span class="material-icon" style="background:'+MAT[k].color+'"></span>'}
function toolArt(k){const c=TOOLS[k].color;let body={hand:'<path d="M12 32L8 19Q7 15 10 14Q13 13 16 21V7Q16 3 19 3Q22 3 22 7V17V4Q25 0 28 4V18V9Q31 5 34 9V21Q37 17 40 20V29Q40 39 30 44H21Z" fill="'+c+'" stroke="#f5d5af" stroke-width="1.3"/>',driver:'<rect x="19" y="2" width="8" height="22" rx="2" fill="#b9cccd"/><path d="M19 2H27L25 0H21Z" fill="#d9e0dc"/><rect x="15" y="22" width="16" height="24" rx="6" fill="'+c+'"/><path d="M20 26V41M26 26V41" stroke="#785934" stroke-width="2"/>',wrench:'<path d="M17 43L14 39L26 20Q13 16 17 5L22 10L29 9L32 3Q42 12 35 20L23 43Z" fill="'+c+'" stroke="#e7eeee" stroke-width="1.2"/>',cutter:'<path d="M24 19L16 4L11 2L15 15L21 24M25 19L33 4L38 2L34 15L28 24" fill="#b6c5c5" stroke="#dbe4df" stroke-width="2"/><path d="M21 23L10 43M28 23L39 43" stroke="'+c+'" stroke-width="8" stroke-linecap="round"/><circle cx="24" cy="21" r="4" fill="#58676a"/>',pliers:'<path d="M24 23L16 4L18 1L24 12L29 1L32 4L27 23" fill="#aebfc0" stroke="#deebe7" stroke-width="1.5"/><path d="M21 23L13 43M28 23L36 43" stroke="'+c+'" stroke-width="8" stroke-linecap="round"/><circle cx="24" cy="21" r="4" fill="#52676a"/>'}[k];return '<svg viewBox="0 0 48 48" aria-hidden="true">'+body+'</svg>'}
function renderStats(){
 $('stats').innerHTML='<div class="stat"><small>残高 / COINS</small><strong class="money">◈ '+num(S.money)+'</strong></div><div class="stat"><small>職人レベル</small><strong>Lv. '+S.lv+'</strong><div class="levelbar" title="'+S.xp+' / '+needXP(S.lv)+' XP"><i style="width:'+(S.xp/needXP(S.lv)*100)+'%"></i></div></div><div class="stat"><small>解体済み</small><strong>'+num(S.stats.jobs)+'<small style="display:inline"> 台</small></strong></div><div class="stat"><small>持ち物</small><strong class="'+(used()>=cap()?'warn':'')+'">'+used()+' / '+cap()+'<small style="display:inline"> 枠</small></strong></div>';
 $('sound').textContent='効果音 '+(S.sound?'ON':'OFF');
}
function shapePath(shape){
 return {can:'M280 102Q280 74 380 74Q480 74 480 102V311Q480 339 380 339Q280 339 280 311Z',toy:'M216 125Q216 100 250 100H505Q544 100 544 125V270Q544 310 508 310H250Q216 310 216 270Z',phone:'M222 87Q222 68 244 68H516Q538 68 538 87V328Q538 348 516 348H244Q222 348 222 328Z',pc:'M174 87H586V325H174Z',washer:'M184 82Q184 71 198 71H562Q576 71 576 82V330Q576 342 562 342H198Q184 342 184 330Z',bike:'M176 227L225 125L328 105L417 125L476 94L563 145L589 235L541 302H237Z',car:'M191 127L258 84H504L570 127L601 165V256L565 303L503 332H257L191 292L161 253V165Z',truck:'M175 87H575L606 139V283L575 329H175L153 286V130Z',train:'M175 90Q152 108 152 150V270Q152 310 175 330H585Q608 310 608 270V150Q608 108 585 90Z',plane:'M380 65L420 101L447 137L604 215V257L444 224L432 285L495 323V342L380 320L265 342V323L328 285L316 224L156 257V215L313 137L340 101Z',ship:'M380 58Q430 81 563 149L585 251L529 335H231L175 251L197 149Q330 81 380 58Z',factory:'M166 86H594V330H166Z'}[shape]||'M174 87H586V325H174Z';
}
function bodyArt(shape,cover=false){
 const d=shapePath(shape);const base='<path d="'+d+'" fill="url(#metal)" stroke="#9badad" stroke-width="3"/><path d="'+d+'" fill="none" stroke="#132123" stroke-width="9" opacity=".6"/>';
 let accents='';
 if(shape==='can')accents='<ellipse cx="380" cy="105" rx="94" ry="23" fill="#6a8588" stroke="#c4d2d1" stroke-width="2"/><path d="M283 154H477V267H283Z" fill="#bd8752" opacity=".55"/><ellipse cx="380" cy="309" rx="94" ry="21" fill="none" stroke="#c4d2d1" stroke-width="2"/>';
 if(shape==='phone')accents='<rect x="244" y="90" width="272" height="231" rx="15" fill="#233a3e" stroke="#a0b9b7"/><rect x="259" y="105" width="242" height="200" rx="10" fill="#172c30" opacity=".8"/><circle cx="380" cy="95" r="4" fill="#9caeaa"/><path d="M355 325H405" stroke="#91a6a6" stroke-width="4" stroke-linecap="round"/>';
 if(shape==='pc'||shape==='factory')accents='<rect x="204" y="110" width="352" height="190" rx="6" fill="#273b3e" stroke="#9baba8"/><g stroke="#879f9b" opacity=".65">'+Array.from({length:9},(_,i)=>'<path d="M225 '+(124+i*18)+'H285M475 '+(124+i*18)+'H535"/>').join('')+'</g><rect x="311" y="140" width="138" height="132" rx="9" fill="#1a2729" stroke="#617e7b"/>';
 if(shape==='washer')accents='<circle cx="380" cy="209" r="105" fill="#293d40" stroke="#a5bdba" stroke-width="8"/><circle cx="380" cy="209" r="83" fill="#43616a" stroke="#688a91" stroke-width="3"/><rect x="209" y="91" width="342" height="28" rx="5" fill="#a6b5b4"/><circle cx="518" cy="105" r="9" fill="#364e50"/>';
 if(['car','truck','train','bike'].includes(shape))accents='<rect x="166" y="121" width="38" height="70" rx="10" fill="#131a1c"/><rect x="556" y="121" width="38" height="70" rx="10" fill="#131a1c"/><rect x="166" y="246" width="38" height="70" rx="10" fill="#131a1c"/><rect x="556" y="246" width="38" height="70" rx="10" fill="#131a1c"/><path d="M267 127H493L519 165H241Z" fill="#52767d" stroke="#a5bfbb"/><path d="M241 255H519L493 294H267Z" fill="#52767d" stroke="#a5bfbb"/><path d="M380 167V253M250 207H510" stroke="#9caeaa" opacity=".5"/>';
 if(shape==='plane')accents='<path d="M380 83V315" stroke="#c6d9d5" stroke-width="3"/><path d="M349 128L380 105L411 128L400 147H360Z" fill="#456e77" stroke="#b0c9c5"/><path d="M195 224L317 180M565 224L443 180" stroke="#718b8b" stroke-width="5"/>';
 if(shape==='ship')accents='<rect x="285" y="136" width="190" height="68" rx="8" fill="#293f42" stroke="#a7c0bd"/><rect x="304" y="150" width="152" height="18" rx="3" fill="#65929a"/><path d="M380 75V324M205 248H555M246 303H514" stroke="#819a96" stroke-width="3"/>';
 if(shape==='toy')accents='<circle cx="285" cy="185" r="34" fill="#ad7f4d" stroke="#d5b77e" stroke-width="4"/><circle cx="475" cy="185" r="34" fill="#ad7f4d" stroke="#d5b77e" stroke-width="4"/><rect x="322" y="225" width="116" height="44" rx="8" fill="#294342"/>';
 return cover?base+accents:base+'<path d="'+d+'" fill="#152528" opacity=".86" stroke="#69817f" stroke-width="2"/><rect x="218" y="116" width="324" height="188" rx="18" fill="#243738" stroke="#4a6262" stroke-dasharray="5 4"/>';
}
function defs(){return '<defs><linearGradient id="metal" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#7f9494"/><stop offset=".45" stop-color="#52696b"/><stop offset="1" stop-color="#304447"/></linearGradient><linearGradient id="shine" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffffff" stop-opacity=".25"/><stop offset="1" stop-color="#000000" stop-opacity=".22"/></linearGradient><filter id="shadow"><feDropShadow dx="0" dy="5" stdDeviation="5" flood-opacity=".45"/></filter></defs>'}
function partArt(p){
 const c=MAT[p.mat].color;
 if(p.art==='bolt')return '<g transform="rotate(18)"><polygon points="-13,-7 0,-15 13,-7 13,7 0,15 -13,7" fill="#96a9ac" stroke="#d0e0de" stroke-width="2"/><circle r="9" fill="#6b8083" stroke="#bfd0ce"/><path d="M-6 0H6M0 -6V6" stroke="#26383b" stroke-width="3" stroke-linecap="round"/></g>';
 if(p.art==='frame')return '<rect x="-103" y="-16" width="206" height="32" rx="7" fill="'+c+'" stroke="#e1e9e4" stroke-width="1.5"/><rect x="-96" y="-10" width="192" height="20" rx="4" fill="url(#shine)"/>';
 const type=p.art||'sheet';
 if(type==='wire'||type==='tube'){return '<path d="M-42 -14C-21 -43 -15 28 6 2S28 -30 42 -10M-42 1C-21 -28 -15 43 6 17S28 -15 42 5" fill="none" stroke="#182628" stroke-width="12" stroke-linecap="round"/><path d="M-42 -14C-21 -43 -15 28 6 2S28 -30 42 -10M-42 1C-21 -28 -15 43 6 17S28 -15 42 5" fill="none" stroke="'+c+'" stroke-width="7" stroke-linecap="round"/><path d="M-43 -19V6M43 -15V10" stroke="#c8d6d1" stroke-width="5"/>'}
 if(type==='board'||type==='chip')return '<rect x="-44" y="-28" width="88" height="56" rx="5" fill="'+c+'" stroke="#d0e3b8" stroke-width="1.3"/><g stroke="#d4c987" stroke-width="2" fill="none"><path d="M-36 -15H-10V-6H28V-17H36M-36 8H-15V18H20V7H36M-29 -23V24M29 -23V24"/></g><rect x="-15" y="-16" width="30" height="32" rx="3" fill="#1f3336" stroke="#b5c7be"/><g stroke="#d0bf8c" stroke-width="2">'+Array.from({length:5},(_,i)=>'<path d="M-20 '+(-12+i*6)+'H-15M15 '+(-12+i*6)+'H20"/>').join('')+'</g><circle cx="-36" cy="-21" r="3" fill="#263a39"/><circle cx="36" cy="21" r="3" fill="#263a39"/>';
 if(type==='cell')return '<rect x="-42" y="-26" width="84" height="52" rx="7" fill="'+c+'" stroke="#e5ddbc" stroke-width="1.5"/><rect x="-37" y="-20" width="74" height="40" rx="4" fill="#383e37"/><rect x="-12" y="-30" width="24" height="5" rx="1" fill="#d9c999"/><path d="M-27 -5H-15M-21 -11V1M15 -5H27" stroke="#d6c991" stroke-width="2"/><path d="M5 -12L-4 2H3L-2 14L13 -2H5Z" fill="#d7c477"/>';
 if(type==='motor')return '<rect x="-34" y="-24" width="67" height="48" rx="13" fill="'+c+'" stroke="#d1dfdc"/><ellipse cx="-34" cy="0" rx="12" ry="22" fill="#607779" stroke="#bbc9c6"/><ellipse cx="34" cy="0" rx="10" ry="21" fill="#4e6467" stroke="#b7cac6"/><path d="M-45 0H-55M44 0H52" stroke="#b7c7c7" stroke-width="8"/><g stroke="#263d3e" stroke-width="3" opacity=".65"><path d="M-18 -22V22M-7 -22V22M4 -22V22M15 -22V22M26 -22V22"/></g>';
 if(['wheel','fan','gear','disc','lens'].includes(type)){const fan=type==='fan',wheel=type==='wheel';return '<circle r="32" fill="'+(wheel?'#252e30':c)+'" stroke="#b9cfcb" stroke-width="2"/><circle r="23" fill="'+(type==='lens'?'#476f79':'#40595a')+'" stroke="'+c+'" stroke-width="3"/>'+Array.from({length:fan?7:6},(_,i)=>'<g transform="rotate('+i*(fan?360/7:60)+')"><path d="'+(fan?'M0 -5Q8 -30 19 -22Q23 -16 8 0Z':wheel?'M-5 -21H5L3 -7H-3Z':'M-4 -21H4V-10H-4Z')+'" fill="'+c+'"/></g>').join('')+'<circle r="8" fill="#98ada8" stroke="#24383b" stroke-width="2"/>'+(type==='lens'?'<ellipse cx="-8" cy="-9" rx="7" ry="4" fill="#d5f3ef" opacity=".6"/>':'')}
 return '<rect x="-45" y="-28" width="90" height="56" rx="6" fill="'+c+'" stroke="#d6e4df" stroke-width="1.3"/><rect x="-39" y="-22" width="78" height="44" rx="3" fill="url(#shine)"/><path d="M-33 -16H33M-33 16H33" stroke="#e0eae5" opacity=".35"/>';
}
function boardSvg(j){
 const z=D[j.type].zones[j.zone],parts=partsFor(j,j.zone),done=new Set(j.done),cover=parts.find(p=>p.art==='cover'),closed=!done.has(cover.id);
 const active=parts.filter(p=>!done.has(p.id)&&((closed&&(p.art==='cover'||p.art==='bolt'))||(!closed&&p.art!=='cover'&&p.art!=='bolt')));
 let body=done.has(j.zone+'-frame')?'<text x="380" y="204" text-anchor="middle" fill="#9bcdb4" font-size="24">区画の解体完了</text><path d="M350 228L370 246L412 214" fill="none" stroke="#7dccad" stroke-width="7" stroke-linecap="round"/>':bodyArt(z.shape,closed);
 let groups='';
 for(const p of active.sort((a,b)=>(a.art==='cover'?-1:b.art==='cover'?1:0))){
  const ready=p.deps.every(x=>done.has(x)),cl='part '+(ready?'ready':'blocked')+(selected===p.id?' selected':'');
  const label=esc(p.name)+(p.rare?' ★':'');
  if(p.art==='cover'){
   groups+='<g class="'+cl+'" data-part="'+p.id+'" tabindex="0" role="button" aria-label="'+label+'"><path class="hit" d="'+shapePath(z.shape)+'"/><rect x="287" y="190" width="186" height="32" rx="5" fill="#18292ce8" stroke="'+(ready?'#e7bb69':'#738783')+'"/><text x="380" y="210" text-anchor="middle" class="partlabel" font-size="13">'+label+(ready?'':' ・ 固定中')+'</text></g>';continue;
  }
  const w=p.art==='bolt'?54:p.art==='frame'?232:116,h=p.art==='bolt'?54:p.art==='frame'?47:89;
  groups+='<g transform="translate('+p.x+' '+p.y+')" class="'+cl+'" data-part="'+p.id+'" tabindex="0" role="button" aria-label="'+label+'"><rect class="hit" x="'+(-w/2)+'" y="'+(-h/2)+'" width="'+w+'" height="'+h+'" rx="6"/><g class="piece" filter="url(#shadow)">'+partArt(p)+'</g>'+(p.art==='bolt'?'':p.art==='frame'?'<text class="partlabel" text-anchor="middle" y="4">'+label+'</text>':'<text class="partlabel" text-anchor="middle" y="41">'+label+'</text>')+'</g>';
 }
 return '<svg id="worksvg" viewBox="0 0 760 420" role="group" aria-label="解体作業台">'+defs()+'<g opacity=".45" stroke="#9db3ab" fill="none"><path d="M100 50H135M100 50V85M660 50H625M660 50V85M100 356H135M100 356V321M660 356H625M660 356V321"/><path d="M118 365H642" stroke-dasharray="2 8"/></g><g id="workbody" filter="url(#shadow)">'+body+'</g>'+groups+'</svg>';
}
function preview(d){return '<svg viewBox="130 50 500 305" aria-hidden="true">'+defs()+bodyArt(d.shape,true)+'</svg>'}
function marketPrice(k){return Math.max(1,Math.round(MAT[k].price*(.87+seedRnd(S.orders.cycle+79,Object.keys(MAT).indexOf(k))*.28)*(1+(S.market-1)*.045)))}
function selectedPart(){return S.job&&selected?partsFor(S.job,S.job.zone).find(p=>p.id===selected&&!S.job.done.includes(p.id)):null}
function workGuide(){
 if(!S.job)return ['解体台は空いています','搬入口から廃品を持ってきて、解体台に置こう。'];
 if(used()>=cap())return ['持ち物がいっぱい！','置き場まで歩いて部品を保管しよう。空き枠ができるまで解体できない。'];
 const j=S.job,p=selectedPart(),parts=partsFor(j,j.zone),done=new Set(j.done);
 if(p){if(!p.deps.every(x=>done.has(x)))return ['固定されている部品','先にネジ・カバー・配線を取り外そう。'];if(tool!==toolFor(p.kind))return [TOOLS[toolFor(p.kind)].name+' を選択','この部品に合った工具を選ぼう。'];return [p.name+' を取り外す',p.kind==='screw'||p.kind==='bolt'?'ネジを円を描くようにドラッグ。長押しでもOK。':p.kind==='cut'?'配線を横にスワイプ。長押しでもOK。':'部品を引っ張るか、作業ボタンを長押し。取り外すと持ち物が1枠埋まる。']}
 if(parts.every(p=>done.has(p.id)))return ['区画完了','次の区画を解体しよう。'];
 return ['部品を選択','光っている部品を取り外そう。'];
}
function setProgress(v){progress=clamp(v,0,1);const b=$('actionProgress');if(b)b.style.width=progress*100+'%';const label=$('progressLabel');if(label)label.textContent=Math.round(progress*100)+'%';const p=selectedPart();if(p){if(p.art==='cover'){const body=$('workbody');if(body){body.setAttribute('transform','translate(0 '+(-progress*26)+')');body.setAttribute('opacity',String(1-progress*.48))}}const el=document.querySelector('[data-part="'+p.id+'"] .piece');if(el){if(p.art==='bolt')el.setAttribute('transform','rotate('+(progress*720)+')');else if(p.kind==='cut')el.setAttribute('transform','scale('+(1+progress*.14)+' '+(1-progress*.35)+')');else el.setAttribute('transform','translate(0 '+(-progress*34)+') scale('+(1+progress*.11)+')');el.setAttribute('opacity',String(1-progress*.35))}}}
function work(){
 if(!S.job){const last=S.last;$('main').innerHTML='<div class="head"><div><div class="eyebrow">WORKSHOP / 解体場</div><h1>次の仕事へ</h1></div></div><div class="finish"><div class="eyebrow">JOB COMPLETE</div><h2>'+(last?D[last.type].name+' 解体完了':'作業台は空です')+'</h2>'+(last?'<p>'+last.parts+' 部品を解体</p><strong>完了報酬 ◈ '+num(last.reward)+'</strong>':'')+'<p>回収した素材は分別・加工して利益にしよう。</p><button class="primary" data-goto="storage">部品を置き場へ運ぶ →</button> <button data-goto="factory">工場へ戻る</button></div>'+trayHTML();return}
 const j=S.job,d=D[j.type],parts=allParts(j),p=selectedPart(),guide=workGuide(),ready=p&&p.deps.every(x=>j.done.includes(x))&&tool===toolFor(p.kind)&&used()<cap();
 $('main').innerHTML='<div class="head"><div><div class="eyebrow">工場 / ② 解体台</div><h1>解体作業台</h1></div><button class="quiet" data-assist>工具自動選択 '+(assist?'ON':'OFF')+'</button></div><div class="workbench"><div class="workhead"><div><small>JOB #'+String(S.stats.jobs+1).padStart(4,'0')+' ・ '+(d.zones[j.zone].name)+' ・ '+condition(j).name+'</small><h2>'+d.name+'</h2></div><div style="min-width:105px"><small>解体進捗 '+j.done.length+' / '+parts.length+'</small><div class="progress"><i style="width:'+j.done.length/parts.length*100+'%"></i></div></div></div><div class="zones">'+d.zones.map((z,i)=>{const ps=partsFor(j,i),n=ps.filter(p=>j.done.includes(p.id)).length;return '<button data-zone="'+i+'" class="'+(j.zone===i?'active ':'')+(n===ps.length?'done':'')+'">'+(n===ps.length?'✓ ':'')+z.name+' '+n+'/'+ps.length+'</button>'}).join('')+'</div><div class="board"><div class="board-label">BENCH / '+String(j.zone+1).padStart(2,'0')+'</div>'+boardSvg(j)+'<div class="board-note">光る部品をドラッグ、または下のボタンを長押し</div></div><div class="toolstrip">'+Object.keys(TOOLS).map(k=>'<button class="tool '+(tool===k?'active':'')+'" data-tool="'+k+'">'+toolArt(k)+'<b>'+TOOLS[k].name+' Lv.'+S.tools[k].lv+'</b><span class="wear">'+(k==='hand'?'耐久無限':'耐久 '+S.tools[k].wear+'%')+'</span></button>').join('')+'</div><div class="workcontrols"><div><b>次は：'+guide[0]+'</b><small>'+guide[1]+(p&&p.rare?' ★ 良質部品！':'')+'</small></div><button id="action" class="primary action" '+(ready?'':'disabled')+'>'+(!p?'部品を選択':p.kind==='screw'||p.kind==='bolt'?'回す（長押し）':p.kind==='cut'?'切断（長押し）':'外す（長押し）')+'</button><div class="row" style="grid-column:1/-1"><small>作業進捗</small><small id="progressLabel">'+Math.round(progress*100)+'%</small></div><div class="progress"><i id="actionProgress" style="width:'+progress*100+'%"></i></div></div></div>'+trayHTML()+(used()>=cap()?'<div class="carry-warning"><b>持ち物がいっぱい</b><p>これ以上は部品を外せない。置き場まで運んで保管しよう。</p><button class="primary" data-goto="storage">置き場まで歩く →</button><button data-goto="factory">自分で歩く</button></div>':'<div class="carry-warning compact"><button data-goto="storage" '+(!S.tray.length?'disabled':'')+'>部品を置き場に運ぶ →</button><button data-goto="factory">工場に戻る</button></div>');
}
function trayHTML(){
 const items=(S.carryJob?[{name:D[S.carryJob.type].name,job:true}]:[]).concat(S.tray);
 return '<div class="panel tray player-inventory"><div class="head"><div><div class="eyebrow">INVENTORY</div><h3 style="margin:4px 0">持ち物</h3><small>廃品も取り外した部品も、1つにつき1枠を使う。</small></div><span class="tag '+(used()>=cap()?'gold':'')+'">'+used()+' / '+cap()+' 枠</span></div><div class="inventory-grid">'+items.map(t=>t.job?'<div class="inventory-slot filled"><span class="slot-junk">▣</span><b>'+esc(t.name)+'</b><small>未解体の廃品</small></div>':'<button class="inventory-slot item filled '+(selectedItem===t.id?'selected':'')+'" data-item="'+esc(t.id)+'">'+icon(t.mat)+'<b>'+esc(t.name)+(t.rare?' ★':'')+'</b><small>'+MAT[t.mat].name+' ×'+t.qty+'</small></button>').join('')+Array.from({length:Math.max(0,cap()-items.length)},()=>'<div class="inventory-slot vacant"><span>＋</span><small>空き枠</small></div>').join('')+'</div>'+(used()>cap()?'<p class="warn">旧データの持ち物を保持中。置き場へ運んで空き枠を作ろう。</p>':'')+'</div>';
}
function yard(){
 const blocked=!!S.job||!!S.carryJob||used()>=cap();
 $('main').innerHTML='<div class="head"><div><div class="eyebrow">工場 / ① 搬入口</div><h1>廃品を取りに来た</h1><p class="muted">廃品を選ぶと持ち物に入る。解体台まで運んで置こう。</p></div><button data-goto="factory">← 工場へ戻る</button></div>'+(blocked?'<div class="panel"><b>'+(S.job?'解体中の廃品があります':S.carryJob?'すでに廃品を持っています':'持ち物がいっぱいです')+'</b><p class="muted">先に工場に戻って作業を続けよう。</p><button data-goto="'+(S.carryJob||S.job?'work':'storage')+'">次の場所へ歩く →</button></div>':'')+'<div class="grid">'+D.map((d,i)=>{const lock=S.lv<d.level,off=lock||blocked||S.money<d.fee;return '<article class="card '+(lock?'locked':'')+'"><div class="preview">'+preview(d)+'</div><span class="tag '+(lock?'lock':'')+'">'+(lock?'Lv.'+d.level+' で解放':'Lv.'+d.level+' ・ 解体済 '+(S.catalog[i]||0))+'</span><h3>'+d.name+'</h3><p>'+d.desc+'</p><p>'+d.zones.length+' 区画・'+allParts({type:i,seed:1}).length+' 部品</p><div class="price">'+(d.fee?'◈ '+num(d.fee):'無料')+'</div><button class="primary" data-job="'+i+'" '+(off?'disabled':'')+'>'+(lock?'未解放':blocked?'持ち運べません':S.money<d.fee?'残高不足':'持ち上げる')+'</button>'+(lock||blocked?'':'<button data-job="'+i+':1" '+(off?'disabled':'')+'>固着品（報酬＋38%）</button><button data-job="'+i+':2" '+(off?'disabled':'')+'>良品（レア率UP）</button>')+'</article>'}).join('')+'</div>';
}
function processPage(){
 $('main').innerHTML='<div class="head"><div><div class="eyebrow">工場 / ④ 加工機</div><h1>素材を加工する</h1><p class="muted">素材が足りたら機械の作業ボタンを押す。最後の工程で加工品が倉庫に入り、出荷できる。</p></div><button data-goto="factory">← 工場へ</button></div><div class="grid">'+RECIPE.map((r,i)=>{const p=S.process[i]||0,steps=r.steps,ok=S.lv>=r.level&&S.stock[r.input]>=r.n;return '<article class="card recipe"><div class="machine-illustration">'+stationArt('process').replaceAll('facmetal-process','facmetal-process-detail-'+i)+'</div><span class="tag '+(S.lv<r.level?'lock':'')+'">Lv.'+r.level+'</span><h3>'+r.name+'</h3><p>'+r.desc+'</p><p>'+icon(r.input)+MAT[r.input].name+' ×'+r.n+' → '+icon(r.out)+MAT[r.out].name+' ×'+r.m+'</p><p>在庫：'+S.stock[r.input]+' / 必要 '+r.n+'</p><div class="progress"><i style="width:'+p/steps*100+'%"></i></div><small>'+p+' / '+steps+' 工程 ・ '+(S.lv<r.level?'未解放':S.stock[r.input]>=r.n?'素材あり':'素材不足')+'</small><button class="primary" data-process="'+i+'" '+(!ok?'disabled':'')+'>'+(p===0?'機械を動かす':p+S.station>=steps?'仕上げる':'次の工程を行う')+'</button></article>'}).join('')+'</div><div class="panel section row"><span>加工品は出荷口で売却できます。</span><button data-goto="shipping">出荷口へ →</button></div>';
}
function upgradePrice(k){return Math.round(80*Math.pow(1.62,S.tools[k].lv-1))}
function repairPrice(k){return Math.ceil((100-S.tools[k].wear)*(.7+S.tools[k].lv*.22))}
function shop(){
 $('main').innerHTML='<div class="head"><div><div class="eyebrow">TOOL SUPPLY / 工具店</div><h1>能力・工具店</h1><p class="muted">自分の能力・工具・工場設備を強化しよう。</p></div><button data-goto="factory">← 工場へ戻る</button></div>'+abilityShop()+'<div class="section"><h2>工具の強化・修理</h2></div><div class="grid">'+Object.keys(TOOLS).map(k=>{const t=S.tools[k],price=upgradePrice(k),repair=repairPrice(k);return '<article class="card"><div class="shopicon">'+toolArt(k)+'<div><h3>'+TOOLS[k].name+'</h3><span class="tag">Lv. '+t.lv+'</span></div></div><p>'+TOOLS[k].desc+'</p><p>作業効率 '+Math.round((1+(t.lv-1)*.28)*100)+'% ・ '+(k==='hand'?'摩耗なし':'耐久 '+t.wear+'%')+'</p><button class="primary" data-upgrade="'+k+'" '+(t.lv>=20||S.money<price?'disabled':'')+'>'+(t.lv>=20?'最大レベル':'強化 ◈ '+num(price))+'</button>'+(k==='hand'?'':'<button data-repair="'+k+'" '+(t.wear===100||S.money<repair?'disabled':'')+'>修理 ◈ '+num(repair)+'</button>')+'</article>'}).join('')+'</div><div class="section"><div class="head"><h2>作業場の設備</h2></div><div class="grid">'+[['station','加工機の改良','1回で '+S.station+' → '+(S.station+1)+' 工程進む',240],['market','出荷ルートの開拓','買取価格 +'+Math.round((S.market-1)*4.5)+'% → +'+Math.round(S.market*4.5)+'%',310]].map(([k,name,desc,c])=>{const price=Math.round(c*Math.pow(1.75,S[k]-1));return '<article class="card"><span class="tag">Lv. '+S[k]+'</span><h3>'+name+'</h3><p>'+desc+'</p><button class="primary" data-facility="'+k+'" '+(S[k]>=20||S.money<price?'disabled':'')+'>'+(S[k]>=20?'最大':'購入 ◈ '+num(price))+'</button></article>'}).join('')+'</div></div>';
}
const ACH=[['初めての解体','parts',1],['解体の職人','parts',100],['千の部品','parts',1000],['解体マスター','parts',10000],['整理整頓','sorted',100],['仕事人','jobs',10],['百台の伝説','jobs',100],['リサイクラー','processed',25],['レア部品ハンター','rare',10],['資産形成','earned',10000],['資源王','earned',1000000]];
function ordersPage(){
 const qs=makeOrders(S.orders.cycle,S.orders.level);
 $('main').innerHTML='<div class="head"><div><div class="eyebrow">CONTRACTS / 依頼・実績</div><h1>仕事を積み上げる</h1><p class="muted">依頼を達成して追加報酬を獲得。納品した素材は倉庫から消費される。</p></div></div><div class="panel"><div class="row"><h3>依頼セット #'+(S.orders.cycle+1)+'</h3><span class="tag">'+S.orders.claimed.length+' / 3</span></div>'+qs.map(q=>{const n=q.kind==='mat'?S.stock[q.mat]:Math.max(0,S.stats.jobs-S.orders.base),claimed=S.orders.claimed.includes(q.id);return '<div class="listrow"><div><b>'+(q.kind==='mat'?MAT[q.mat].name+' を '+q.n+' 個納品':'廃品を '+q.n+' 台解体')+'</b><p>報酬 ◈ '+num(q.reward)+' + '+q.xp+' XP</p></div><button class="primary" data-order="'+q.id+'" '+(claimed||n<q.n?'disabled':'')+'>'+(claimed?'達成済み':'受け取る')+'</button><div class="progress"><i style="width:'+(claimed?100:Math.min(100,n/q.n*100))+'%"></i></div><small>'+Math.min(n,q.n)+' / '+q.n+'</small></div>'}).join('')+'<button data-renew '+(S.orders.claimed.length<3?'disabled':'')+'>次の依頼セットへ</button></div><div class="section panel"><h3>実績・作業記録</h3>'+ACH.map(([name,key,n])=>'<div class="listrow"><div><b>'+name+'</b><p>'+num(Math.min(S.stats[key],n))+' / '+num(n)+'</p></div><span class="tag '+(S.stats[key]<n?'lock':'')+'">'+(S.stats[key]>=n?'達成':'未達成')+'</span><div class="progress"><i style="width:'+Math.min(100,S.stats[key]/n*100)+'%"></i></div></div>').join('')+'</div><div class="section panel"><h3>解体図鑑</h3><div class="grid">'+D.map((d,i)=>'<div class="card '+(!S.catalog[i]?'locked':'')+'"><div class="preview">'+preview(d)+'</div><b>'+d.name+'</b><small>解体回数 '+(S.catalog[i]||0)+'</small></div>').join('')+'</div></div>';
}
function encode(){const b=new TextEncoder().encode(JSON.stringify(S));let str='';for(const c of b)str+=String.fromCharCode(c);return 'SW1.'+btoa(str)}
function decode(t){t=t.trim();if(!t.startsWith('SW1.')||t.length>300000)throw Error('SCRAP WORKS のコードではありません');return validSave(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(t.slice(4)),c=>c.charCodeAt(0)))))}
function savePage(){$('main').innerHTML='<div class="head"><div><div class="eyebrow">DATA / 設定・引き継ぎ</div><h1>作業データ</h1></div></div><div class="panel"><h3>自動セーブ</h3><p class="'+(saveWarning?'warn':'success')+'">'+(saveWarning?'保存できていません。コードを控えてください。':'各作業後にこの端末へ自動保存されます。')+'</p><p class="muted">最終保存: '+new Date(S.updated).toLocaleString('ja-JP')+'</p><h3>引き継ぎコード</h3><textarea id="export" readonly aria-label="現在の引き継ぎコード">'+encode()+'</textarea><div class="save-actions"><button class="primary" data-copy>コピー</button><button data-download>ファイルに保存</button></div><div class="divider"></div><h3>別の端末から引き継ぐ</h3><p class="muted">今より進行度が低いコードは上書きしません。</p><textarea id="import" placeholder="SW1. から始まるコードを貼る"></textarea><button data-import>データを引き継ぐ</button><div class="divider"></div><button class="danger" data-reset>ゲームを最初からやり直す</button></div>'}
function side(){
 const g=page==='work'?{title:workGuide()[0],desc:workGuide()[1]}:factoryGuide(),next=D.find(d=>d.level>S.lv);
 $('side').innerHTML='<div class="panel"><div class="eyebrow">今やること</div><div class="guide"><b>'+g.title+'</b><p>'+g.desc+'</p></div><button data-goto="factory" style="width:100%">工場に戻る</button>'+(page==='work'&&S.tray.length?'<button class="primary" data-goto="storage" style="width:100%;margin-top:8px">置き場まで歩く →</button>':'')+'</div><div class="panel"><h3>持ち物 '+used()+' / '+cap()+' 枠</h3><p class="subtext">置き場に保管するまで持ち物は減りません。</p><div class="progress"><i style="width:'+Math.min(100,used()/cap()*100)+'%"></i></div><p class="subtext">移動速度 Lv.'+S.speed+' ・ 収納 Lv.'+S.capacity+'</p></div><div class="panel"><h3>次の解放</h3><b>'+(next?next.name+' / Lv.'+next.level:'全廃品を解放')+'</b><p class="subtext">経験値 '+S.xp+' / '+needXP(S.lv)+'</p><div class="progress"><i style="width:'+S.xp/needXP(S.lv)*100+'%"></i></div></div>'+(saveWarning?'<div class="panel warn">自動保存できていません。引き継ぎコードを控えてね。</div>':'');
}

/* Factory floor. Stations are functional, not a decorative navigation menu. */
function prepareNext(){
 if(!S.job||!assist||selectedPart())return;
 const j=S.job,done=new Set(j.done);
 let ready=partsFor(j,j.zone).find(p=>!done.has(p.id)&&p.deps.every(id=>done.has(id)));
 if(!ready){
   const next=D[j.type].zones.findIndex((_,z)=>partsFor(j,z).some(p=>!done.has(p.id)&&p.deps.every(id=>done.has(id))));
   if(next>=0){j.zone=next;ready=partsFor(j,next).find(p=>!done.has(p.id)&&p.deps.every(id=>done.has(id)));save()}
 }
 if(ready){selected=ready.id;tool=toolFor(ready.kind);progress=0}
}
function updateBinFocus(){
 const item=S.tray.find(t=>t.id===selectedItem);
 document.querySelectorAll('.bin').forEach(el=>{el.classList.toggle('drop',!!item);el.classList.toggle('match',!!item&&el.dataset.bin===item.mat)});
}
function factoryGuide(){
 const total=Object.values(S.stock).reduce((a,b)=>a+b,0);
 if(S.carryJob)return {step:2,where:'work',title:D[S.carryJob.type].name+' を解体台へ運ぼう',desc:'解体台の前まで歩く。到着すると持っている廃品を台に置ける。',action:'解体台へ歩く',attr:'data-goto="work"'};
 if(S.tray.length&&(used()>=cap()||!S.job))return {step:3,where:'storage',title:'部品を置き場まで運ぼう',desc:'持ち物 '+used()+'/'+cap()+' 枠。置き場に着いたら部品を保管し、空き枠を作ろう。',action:'置き場へ歩く',attr:'data-goto="storage"'};
 if(S.job)return {step:2,where:'work',title:D[S.job.type].name+' を解体しよう',desc:'解体台に近づいて作業する。取り外した部品は持ち物に入る。',action:'解体台へ歩く',attr:'data-goto="work"'};
 if(total)return {step:5,where:'shipping',title:'保管した資源を出荷しよう',desc:'出荷口まで歩いて素材を売る。稼いだコインで収納と移動速度を強化しよう。',action:'出荷口へ歩く',attr:'data-goto="shipping"'};
 if(S.stats.jobs>0&&S.capacity===1&&S.money>=abilityPrice('capacity'))return {step:6,where:'shop',title:'持ち物を増やそう！',desc:'能力・工具店で持ち物を2枠にすると、運ぶ回数が減るよ。',action:'能力店へ歩く',attr:'data-goto="shop"'};
 return {step:1,where:'yard',title:'搬入口へ廃品を取りに行こう',desc:'WASD・矢印キー・ジョイスティックで移動。設備を押すとそこまで歩く。空き缶は無料。',action:'搬入口へ歩く',attr:'data-goto="yard"'};
}
function stationArt(k){
 const frame='<defs><linearGradient id="facmetal-'+k+'" x2="0" y2="1"><stop stop-color="#829895"/><stop offset="1" stop-color="#3d5555"/></linearGradient></defs>';
 const floor='<path d="M12 75H248" stroke="#142321" stroke-width="6" opacity=".65"/>';
 const a={
 dock:'<path d="M20 12H240V68H20Z" fill="#536767" stroke="#a3b4ab" stroke-width="3"/><rect x="30" y="18" width="220" height="48" fill="#202c2e"/><g stroke="#647875" stroke-width="2"><path d="M33 26H238M33 35H238M33 44H238M33 53H238"/></g><path d="M14 71H246" stroke="#d3ad60" stroke-width="5" stroke-dasharray="12 7"/><g transform="translate(62 37)"><rect x="0" y="0" width="105" height="37" rx="5" fill="#7f8d70" stroke="#b9c2a1"/><rect x="105" y="9" width="37" height="28" rx="4" fill="#d1af68"/><rect x="115" y="12" width="19" height="12" rx="2" fill="#426772"/><circle cx="22" cy="36" r="8" fill="#182526"/><circle cx="86" cy="36" r="8" fill="#182526"/><circle cx="125" cy="36" r="8" fill="#182526"/></g>',
 bench:'<rect x="27" y="16" width="206" height="60" rx="5" fill="#111e20" opacity=".6"/><rect x="27" y="11" width="206" height="54" rx="5" fill="url(#facmetal-bench)" stroke="#bac8bd" stroke-width="2"/><rect x="40" y="20" width="180" height="35" rx="3" fill="#4b6061" stroke="#a3b7a9" stroke-dasharray="3 3"/><rect x="38" y="65" width="10" height="12" fill="#82918a"/><rect x="213" y="65" width="10" height="12" fill="#82918a"/><g transform="translate(180 33) rotate(24)"><rect x="-4" y="-18" width="8" height="23" rx="2" fill="#c4c9bd"/><rect x="-8" y="1" width="16" height="23" rx="4" fill="#d9aa55"/></g><rect x="83" y="26" width="60" height="24" rx="6" fill="#354744" stroke="#a6bcaf"/><g stroke="#b6c1a8"><path d="M93 32H133M93 40H133"/></g>',
 shop:'<rect x="38" y="9" width="185" height="65" rx="4" fill="#57666a" stroke="#a3b1ad" stroke-width="2"/><rect x="45" y="15" width="171" height="20" rx="3" fill="#2e3c3c"/><path d="M50 40H211M50 59H211" stroke="#b0bcb1" stroke-width="3"/><g fill="#ca9b50"><rect x="55" y="20" width="33" height="10" rx="2"/><rect x="95" y="20" width="28" height="10" rx="2"/><rect x="132" y="20" width="52" height="10" rx="2"/></g><g fill="#718b81"><rect x="52" y="45" width="42" height="10" rx="2"/><rect x="102" y="45" width="42" height="10" rx="2"/><rect x="152" y="45" width="56" height="10" rx="2"/></g><path d="M107 66H153" stroke="#d2bb7e" stroke-width="4" stroke-linecap="round"/>',
 process:'<path d="M20 57H240V75H20Z" fill="#192729" stroke="#738784" stroke-width="2"/><path d="M24 65H236" stroke="#738784" stroke-width="6" stroke-dasharray="3 7"/><rect x="45" y="7" width="170" height="56" rx="7" fill="url(#facmetal-process)" stroke="#a4b4ac" stroke-width="2"/><rect x="62" y="15" width="112" height="40" rx="3" fill="#192a2c"/><g fill="#75928c" stroke="#b2c0ab"><circle cx="95" cy="35" r="13"/><circle cx="140" cy="35" r="13"/></g><g stroke="#324746" stroke-width="3"><path d="M86 35H104M95 26V44M131 35H149M140 26V44"/></g><rect x="184" y="17" width="20" height="18" rx="2" fill="#243837"/><circle cx="190" cy="24" r="3" fill="#99d3a1"/><circle cx="198" cy="24" r="3" fill="#d9a462"/><rect x="184" y="42" width="19" height="10" rx="2" fill="#d8ad65"/>',
 shipping:'<path d="M17 69H243" stroke="#d4b46e" stroke-width="5" stroke-dasharray="10 8"/><g fill="#8b7650" stroke="#d1b587" stroke-width="2"><rect x="26" y="29" width="52" height="34" rx="3"/><rect x="84" y="16" width="49" height="47" rx="3"/><path d="M27 43H78M85 34H133"/></g><path d="M145 24H205V62H145Z" fill="#81968f" stroke="#bcc9b7" stroke-width="2"/><path d="M205 37H230L241 49V62H205Z" fill="#b8a76e" stroke="#ddc892" stroke-width="2"/><path d="M210 40H226L235 49H210Z" fill="#4b6e77"/><circle cx="160" cy="63" r="8" fill="#172426" stroke="#87958a"/><circle cx="220" cy="63" r="8" fill="#172426" stroke="#87958a"/>'
 }[k]||'';
 return '<svg class="station-art" viewBox="0 0 260 84" aria-hidden="true">'+frame+floor+a+'</svg>';
}
function factoryFloor(){
 const g=factoryGuide(),j=S.job,total=Object.values(S.stock).reduce((a,b)=>a+b,0),value=Object.keys(MAT).reduce((a,k)=>a+S.stock[k]*marketPrice(k),0);
 const next=D.find(d=>d.level>S.lv),n=j?allParts(j).length:0;
 const labels={yard:'廃品を拾う',work:j?D[j.type].name+' '+j.done.length+'/'+n:S.carryJob?'廃品を置ける':'空き台',storage:'持ち物を保管 ・ '+num(total)+'個在庫',shop:'収納 Lv.'+S.capacity+' ・ 速度 Lv.'+S.speed,process:'素材を加工する',shipping:'売却額 ◈ '+num(value)};
 const arts={yard:'dock',work:'bench',shop:'shop',process:'process',shipping:'shipping'};
 const room=Object.entries(WALK_STATIONS).map(([k,st])=>{
 const bins='<div class="map-crates">'+RAW.slice(0,6).map(m=>'<i style="--mat:'+MAT[m].color+'"></i>').join('')+'</div>';
 return '<button class="map-station '+(g.where===k?'target-station':'')+'" data-station="'+k+'" style="left:'+(st.x/8)+'%;top:'+(st.top/5.4)+'%;width:29%;height:24%"><div class="map-station-title"><span>'+st.badge+'</span><b>'+st.name+'</b></div><div class="map-station-art">'+(k==='storage'?bins:stationArt(arts[k]))+(k==='work'&&j?'<div class="map-bench-object">'+preview(D[j.type])+'</div>':'')+'</div><small>'+esc(labels[k])+'</small></button>';
 }).join('');
 $('main').innerHTML='<div class="factory-title"><div><div class="eyebrow">SCRAP WORKS / 工場</div><h1>解体リサイクル工場</h1><p>プレイヤーを動かし、設備の前で作業する。</p></div><span class="factory-open"><i></i> 稼働中</span></div>'+
 '<div class="factory-goal"><div class="goal-number">'+g.step+'</div><div><small>今やること</small><strong>'+g.title+'</strong><p>'+g.desc+'</p></div><button class="primary" '+g.attr+'>'+g.action+' →</button></div>'+
 '<div class="walking-layout"><div id="walkmap" class="walk-map" aria-label="歩き回れる工場マップ"><div class="map-wall"></div><div class="map-aisle"><span>WORKSHOP · 通路</span></div><div class="map-lines"></div>'+room+'<svg id="walk-route" viewBox="0 0 800 540" preserveAspectRatio="none" aria-hidden="true"><path id="walk-line" stroke="#f3cf77" stroke-width="3" stroke-dasharray="5 9" fill="none" opacity=".65"/><circle id="walk-marker" r="12" fill="none" stroke="#f3cf77" stroke-width="2" opacity="0"/></svg><div id="walker" class="walker" aria-label="プレイヤー"><div class="walker-shadow"></div><div class="walker-leg left"></div><div class="walker-leg right"></div><div class="walker-body"></div><div class="walker-arm left"></div><div class="walker-arm right"></div><div class="walker-head"></div><div class="walker-helmet"></div><div class="walker-face"></div><div class="walker-bag '+(used()?'loaded':'')+'"></div><span class="walker-name">YOU</span></div></div>'+
 '<div class="walk-controls"><div class="walk-control-left"><div id="walkpad" class="walkpad" aria-label="移動ジョイスティック"><span class="pad-up">▲</span><span class="pad-down">▼</span><span class="pad-left">◀</span><span class="pad-right">▶</span><i id="walkthumb"></i></div><div class="walk-hints"><b>移動</b><span>WASD / 矢印キー</span><span>床をタップして移動</span></div></div><div class="walk-control-right"><span id="walk-status">設備に近づこう</span><button class="primary" data-interact id="interact-button" disabled>作業する (E)</button></div></div></div>'+
 trayHTML()+'<div class="factory-summary"><div><small>移動速度</small><b>Lv.'+S.speed+' ・ '+Math.round(walkingSpeed()/155*100)+'%</b></div><div><small>次の解放</small><b>'+(next?next.name+' / Lv.'+next.level:'すべて解放')+'</b></div><div><small>素材の在庫</small><b>'+num(total)+' 個</b></div><button data-goto="shop">能力・工具店へ歩く →</button></div>';
 drawWalker();
}
function shippingPage(){
 const value=Object.keys(MAT).reduce((a,k)=>a+S.stock[k]*marketPrice(k),0);
 $('main').innerHTML='<div class="head"><div><div class="eyebrow">工場 / ⑤ 出荷口</div><h1>資源を出荷する</h1><p class="muted">仕分けた資源を売ってコインを獲得。加工や依頼に使いたい素材は残しておける。</p></div><button data-goto="factory">← 工場へ</button></div><div class="dispatch-hero">'+stationArt('shipping')+'<div><small>現在の在庫の買取合計</small><strong>◈ '+num(value)+'</strong><button class="primary" data-sellall '+(!value?'disabled':'')+'>すべて出荷する</button></div></div><div class="panel section"><h3>出荷する素材を選ぶ</h3>'+Object.keys(MAT).map(k=>'<div class="row materialrow"><div>'+icon(k)+'<b>'+MAT[k].name+'</b><small>　◈ '+marketPrice(k)+' / 個</small></div><div class="row"><strong>'+num(S.stock[k])+' 個</strong><button data-sell="'+k+':1" '+(!S.stock[k]?'disabled':'')+'>1個売る</button><button data-sell="'+k+':all" '+(!S.stock[k]?'disabled':'')+'>全売却</button></div></div>').join('')+'</div>';
}


const WALK_STATIONS={
 yard:{x:140,top:22,y:174,name:'搬入口',badge:'01'},
 work:{x:400,top:22,y:174,name:'解体台',badge:'02'},
 storage:{x:660,top:22,y:174,name:'部品置き場',badge:'03'},
 shop:{x:140,top:385,y:366,name:'能力・工具店',badge:'UP'},
 process:{x:400,top:385,y:366,name:'加工機',badge:'04'},
 shipping:{x:660,top:385,y:366,name:'出荷口',badge:'05'}
};
let moveTarget=null,moveStation=null,walkKeys=new Set(),joystick={x:0,y:0,pid:null},lastFrame=0,walkMoving=false,face=0,wasMoving=false;
function atStation(k){const t=WALK_STATIONS[k];return !!t&&Math.hypot(S.position.x-t.x,S.position.y-t.y)<48}
function nearestStation(){return Object.keys(WALK_STATIONS).filter(atStation).sort((a,b)=>Math.hypot(S.position.x-WALK_STATIONS[a].x,S.position.y-WALK_STATIONS[a].y)-Math.hypot(S.position.x-WALK_STATIONS[b].x,S.position.y-WALK_STATIONS[b].y))[0]||null}
function stopWalk(){moveTarget=null;moveStation=null;walkKeys.clear();joystick={x:0,y:0,pid:null};walkMoving=false;wasMoving=false}
function beginTravel(key){
 const t=WALK_STATIONS[key];if(!t)return;
 if(atStation(key)){enterStation(key);return}
 if(page!=='factory'){stopHold();gesture=null;dragEnd(false);page='factory';selectedItem=null;render();window.scrollTo(0,0)}
 walkKeys.clear();joystick={x:0,y:0,pid:null};moveTarget={x:t.x,y:t.y};moveStation=key;drawWalker();
}
function enterStation(k){
 if(!atStation(k))return;
 stopWalk();stopHold();gesture=null;dragEnd(false);
 if(k==='work'&&S.carryJob&&!S.job){
  const j=S.carryJob;S.job={...j,done:[],zone:0};S.carryJob=null;selected=null;progress=0;tool='hand';save();toast('廃品を解体台に置いた！ 持ち物が1枠空いた');
 }
 if(k==='work'&&!S.job){toast('搬入口で廃品を拾ってきてね');drawWalker();return}
 page=k;selectedItem=k==='storage'&&S.tray.length?S.tray[0].id:null;save();render();window.scrollTo(0,0);
}
function moveToFloor(x,y){
 if(page!=='factory')return;moveStation=null;moveTarget={x:clamp(x,36,764),y:clamp(y,165,375)};walkKeys.clear();drawWalker();
}
function drawWalker(){
 if(page!=='factory')return;const el=$('walker');if(!el)return;
 el.style.left=S.position.x/8+'%';el.style.top=S.position.y/5.4+'%';el.classList.toggle('walking',walkMoving);
 el.style.setProperty('--facing',face+'deg');
 el.querySelector('.walker-bag')?.classList.toggle('loaded',used()>0);
 const near=nearestStation(),button=$('interact-button'),status=$('walk-status');
 if(button){button.disabled=!near;button.textContent=near?WALK_STATIONS[near].name+'で作業 (E)':'設備に近づく (E)'}
 if(status)status.textContent=moveStation?WALK_STATIONS[moveStation].name+'へ移動中…':near?WALK_STATIONS[near].name+'の前に到着':used()>=cap()?'持ち物がいっぱい':'通路を移動できる';
 const line=$('walk-line'),marker=$('walk-marker');
 if(line)line.setAttribute('d',moveTarget?'M'+S.position.x+' '+S.position.y+'L'+moveTarget.x+' '+moveTarget.y:'');
 if(marker){marker.setAttribute('opacity',moveTarget?'1':'0');if(moveTarget){marker.setAttribute('cx',moveTarget.x);marker.setAttribute('cy',moveTarget.y)}}
}
function walkStep(dt){
 if(page!=='factory')return;
 let x=(walkKeys.has('d')||walkKeys.has('arrowright')?1:0)-(walkKeys.has('a')||walkKeys.has('arrowleft')?1:0),y=(walkKeys.has('s')||walkKeys.has('arrowdown')?1:0)-(walkKeys.has('w')||walkKeys.has('arrowup')?1:0);
 x+=joystick.x;y+=joystick.y;
 let dist=0,manual=Math.hypot(x,y)>.08;
 if(manual){moveTarget=null;moveStation=null}
 else if(moveTarget){x=moveTarget.x-S.position.x;y=moveTarget.y-S.position.y;dist=Math.hypot(x,y)}
 const len=Math.hypot(x,y),travel=walkingSpeed()*dt;
 walkMoving=len>.08;
 if(walkMoving){const d=manual?travel*Math.min(1,len):Math.min(travel,dist);S.position.x=clamp(S.position.x+x/len*d,36,764);S.position.y=clamp(S.position.y+y/len*d,165,375);face=Math.atan2(y,x)*180/Math.PI+90}
 if(moveTarget&&!manual&&Math.hypot(moveTarget.x-S.position.x,moveTarget.y-S.position.y)<1.5){const k=moveStation;S.position.x=moveTarget.x;S.position.y=moveTarget.y;moveTarget=null;moveStation=null;walkMoving=false;save();if(k){enterStation(k);return}}
 if(wasMoving&&!walkMoving)save();wasMoving=walkMoving;drawWalker();
}
function walkLoop(t){const dt=lastFrame?Math.min(.05,(t-lastFrame)/1000):0;lastFrame=t;walkStep(dt);requestAnimationFrame(walkLoop)}
function joystickMove(e){const pad=$('walkpad');if(!pad)return;const r=pad.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/(r.width*.31),y=(e.clientY-r.top-r.height/2)/(r.height*.31);const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}joystick.x=x;joystick.y=y;const thumb=$('walkthumb');if(thumb)thumb.style.transform='translate(calc(-50% + '+x*27+'px),calc(-50% + '+y*27+'px))'}
function resetJoystick(){joystick={x:0,y:0,pid:null};const thumb=$('walkthumb');if(thumb)thumb.style.transform='translate(-50%,-50%)'}
function walkControls(){
 document.addEventListener('keydown',e=>{if(page!=='factory'||e.target.closest('textarea,input,dialog')||$('dialog').open)return;const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){e.preventDefault();walkKeys.add(k);moveTarget=null;moveStation=null}else if(k==='e'&&!e.repeat){e.preventDefault();const near=nearestStation();if(near)enterStation(near)}});
 document.addEventListener('keyup',e=>walkKeys.delete(e.key.toLowerCase()));
 document.addEventListener('pointerdown',e=>{if(page!=='factory'||e.button!==0)return;const pad=e.target.closest('#walkpad');if(pad){e.preventDefault();joystick.pid=e.pointerId;pad.setPointerCapture?.(e.pointerId);joystickMove(e);moveTarget=null;moveStation=null}});
 document.addEventListener('pointermove',e=>{if(e.pointerId===joystick.pid)joystickMove(e)});
 document.addEventListener('pointerup',e=>{if(e.pointerId===joystick.pid)resetJoystick()});
 document.addEventListener('pointercancel',e=>{if(e.pointerId===joystick.pid)resetJoystick()});
 window.addEventListener('blur',()=>{walkKeys.clear();resetJoystick()});
 document.addEventListener('click',e=>{if(page!=='factory')return;const map=e.target.closest('#walkmap');if(!map||e.target.closest('button'))return;const r=map.getBoundingClientRect();moveToFloor((e.clientX-r.left)/r.width*800,(e.clientY-r.top)/r.height*540)});
 requestAnimationFrame(walkLoop);
}
function abilityPrice(k){return Math.round((k==='capacity'?90:65)*Math.pow(k==='capacity'?1.62:1.48,S[k]-1))}
function abilityShop(){
 return '<div class="panel personal-shop"><div class="eyebrow">プレイヤーの能力</div><h2>自分をアップグレード</h2><p class="muted">運べる部品を増やし、工場を効率よく歩こう。</p><div class="ability-grid">'+[['capacity','持てる数','▣',cap()+' 枠',cap()+1+' 枠'],['speed','歩く速さ','➜',Math.round(walkingSpeed()/155*100)+'%',Math.round((1+S.speed*.15)*100)+'%']].map(([k,name,icon,now,next])=>{const price=abilityPrice(k);return '<article class="ability-card"><div class="ability-icon">'+icon+'</div><div><small>Lv.'+S[k]+'</small><h3>'+name+'</h3><p>'+now+' → '+(S[k]>=20?'MAX':next)+'</p></div><button class="primary" data-ability="'+k+'" '+(S[k]>=20||S.money<price?'disabled':'')+'>'+(S[k]>=20?'最大レベル':'強化 ◈ '+num(price))+'</button></article>'}).join('')+'</div></div>';
}
function storeAll(){
 if(page!=='storage'||!atStation('storage')||!S.tray.length)return;
 const count=S.tray.length;for(const t of S.tray){S.stock[t.mat]+=t.qty;S.stats.sorted++;xp(2+(t.rare?3:0))}
 S.tray=[];selectedItem=null;save();render();toast(count+' 部品を置き場に保管した！');sound('good');
}
function storagePage(){
 const n=S.tray.length;
 $('main').innerHTML='<div class="head"><div><div class="eyebrow">工場 / ③ 部品置き場</div><h1>持ってきた部品を保管する</h1><p class="muted">ここに来るまで持ち物は空かない。素材ごとの箱に入れて、解体台へ戻ろう。</p></div><button data-goto="factory">← 工場へ戻る</button></div><div class="storage-arrival"><div><small>持ち物</small><strong>'+used()+' / '+cap()+' 枠</strong></div><div><small>保管できる部品</small><strong>'+n+' 個</strong></div><button class="primary" data-storeall '+(!n?'disabled':'')+'>部品を全部置く ('+n+'個)</button></div>'+trayHTML()+'<div class="panel section storage-bins"><div class="head"><div><h3>素材ごとの置き場</h3><small>持ち物を選んで、光っている箱を押すかドラッグして置く。</small></div></div><div class="bins">'+RAW.map(k=>'<button class="bin factory-bin" data-bin="'+k+'"><span class="bin-lip" style="--material:'+MAT[k].color+'"><span style="background:'+MAT[k].color+'"></span></span><b>'+MAT[k].name+'</b><small>在庫 '+num(S.stock[k])+' 個</small></button>').join('')+'</div></div><div class="carry-warning compact">'+(S.job||S.carryJob?'<button class="primary" data-goto="work">解体台まで歩いて戻る →</button>':'<button class="primary" data-goto="shipping">出荷口まで歩く →</button>')+'<button data-goto="factory">自分で歩く</button></div>';
}

function render(){
 renderStats();
 const layout=document.querySelector('.layout');layout.classList.toggle('floor-layout',page==='factory');layout.classList.toggle('station-layout',page!=='factory');
 $('locationLabel').textContent=({factory:'工場全体',work:'解体作業台',yard:'搬入口・廃品置き場',storage:'部品置き場',process:'加工機エリア',shipping:'出荷口',shop:'工具・設備店',orders:'依頼・実績',save:'設定・引き継ぎ'})[page]||'工場内';
 document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('active',b.dataset.page===page));
 if(page==='work')prepareNext();
 ({factory:factoryFloor,work,yard,storage:storagePage,process:processPage,shipping:shippingPage,shop,orders:ordersPage,save:savePage}[page]||factoryFloor)();
 if(page==='factory')$('side').innerHTML='';else side();
 if(page==='work'&&selectedPart())setProgress(progress);
 updateBinFocus();
}
function changePage(p){
 if(WALK_STATIONS[p]){beginTravel(p);return}
 stopWalk();stopHold();gesture=null;dragEnd(false);page=p;selectedItem=null;render();window.scrollTo(0,0);
}
function selectPart(id){if(!S.job)return;if(selected!==id){selected=id;progress=0}if(assist){const p=selectedPart();if(p&&p.deps.every(x=>S.job.done.includes(x)))tool=toolFor(p.kind)}render();sound()}
function eligible(p){return p&&S.job&&atStation('work')&&p.deps.every(x=>S.job.done.includes(x))&&tool===toolFor(p.kind)&&used()<cap()}
function rate(p){const t=S.tools[tool],wear=tool==='hand'?1:t.wear===0?.45:.65+.35*t.wear/100;return (1+(t.lv-1)*.28)*wear*condition(S.job).speed*(p.kind==='bolt'?.75:p.kind==='grip'?.82:1)}
function finishPart(){
 const p=selectedPart();if(!eligible(p))return;stopHold();gesture=null;const j=S.job;
 j.done.push(p.id);S.tray.push({id:j.seed+'-'+p.id,name:p.name,mat:p.mat,qty:p.qty,rare:!!p.rare});S.stats.parts++;if(p.rare)S.stats.rare++;
 if(tool!=='hand'){const t=S.tools[tool];t.wear=Math.max(0,t.wear-Math.max(1,Math.ceil(5/t.lv)))}
 xp((p.art==='bolt'?3:p.art==='frame'?8:6)+Math.floor(j.type/2));selected=null;progress=0;sound('good');toast((p.rare?'★ 良質部品：':'回収：')+p.name+' ×'+p.qty);
 const all=allParts(j);
 if(j.done.length===all.length){const reward=Math.round((40+Math.round(D[j.type].fee*.72)+all.length*2)*condition(j).reward);credit(reward);S.stats.jobs++;S.catalog[j.type]=(S.catalog[j.type]||0)+1;S.last={type:j.type,reward,parts:all.length};S.job=null;xp(20+all.length+Math.floor(j.type*1.5));toast('解体完了！ 完了報酬 ◈ '+num(reward));}
 else if(partsFor(j,j.zone).every(p=>j.done.includes(p.id))){toast('区画完了！ 次の区画を選ぼう。')}
 save();render();
}
function advance(amount){const p=selectedPart();if(!eligible(p))return;setProgress(progress+amount*rate(p));if(progress>=1)finishPart()}
function stopHold(){if(holdTimer!==null){clearInterval(holdTimer);holdTimer=null}}
function sortItem(k,id=selectedItem){
 if(page!=='storage'||!atStation('storage')){toast('置き場まで部品を運ぼう');return}if(!id){toast('先に持ち物から部品を選択');return}const i=S.tray.findIndex(x=>x.id===id);if(i<0)return;const t=S.tray[i];
 if(t.mat!==k){toast('違う素材の箱です。'+MAT[t.mat].name+' へ入れよう');sound('bad');return}
 S.stock[k]+=t.qty;S.tray.splice(i,1);S.stats.sorted++;selectedItem=null;xp(2+(t.rare?3:0));beltFlash={mat:k,qty:t.qty};clearTimeout(beltTimer);beltTimer=setTimeout(()=>{beltFlash=null;document.querySelectorAll('.belt-cargo').forEach(el=>el.remove())},1250);save();render();toast(MAT[k].name+' ＋'+t.qty);sound('good');
}
function startJob(i,c=0){
 const d=D[i];if(![0,1,2].includes(c)||!d||S.job||S.carryJob||used()>=cap()||!atStation('yard')||S.lv<d.level||S.money<d.fee)return;
 S.money-=d.fee;S.carryJob={type:i,seed:newSeed(),condition:c};S.last=null;selected=null;tool='hand';progress=0;save();changePage('factory');toast(d.name+' を持ち上げた！ 解体台まで運ぼう');
}
function sell(k,n){if(!MAT[k])return;n=n==='all'?S.stock[k]:Math.min(S.stock[k],Number(n));if(!Number.isInteger(n)||n<=0)return;S.stock[k]-=n;const value=n*marketPrice(k);credit(value);save();render();toast(MAT[k].name+' を売却：◈ '+num(value));sound('good')}
function doProcess(i){const r=RECIPE[i];if(!r||S.lv<r.level||S.stock[r.input]<r.n)return;const n=(S.process[i]||0)+S.station;if(n>=r.steps){S.stock[r.input]-=r.n;S.stock[r.out]+=r.m;S.process[i]=0;S.stats.processed++;window.MiniQuality?.event('process',1,{tier:1});xp(8+r.level);toast('加工完了：'+MAT[r.out].name+' ＋'+r.m);sound('good')}else{S.process[i]=n;sound()}save();render()}
function claim(id){const q=makeOrders(S.orders.cycle,S.orders.level).find(x=>x.id===id);if(!q||S.orders.claimed.includes(id))return;if(q.kind==='mat'){if(S.stock[q.mat]<q.n)return;S.stock[q.mat]-=q.n}else if(S.stats.jobs-S.orders.base<q.n)return;S.orders.claimed.push(id);window.MiniQuality?.event('order',1,{tier:2});credit(q.reward);xp(q.xp);save();render();toast('依頼達成！ ◈ '+num(q.reward));sound('good')}
function dialog(title,body,action){const d=$('dialog');d.innerHTML='<h2>'+esc(title)+'</h2><p>'+esc(body)+'</p><div class="save-actions"><button class="primary" id="confirmDialog">実行</button><button id="cancelDialog">キャンセル</button></div>';$('confirmDialog').onclick=()=>{d.close();action()};$('cancelDialog').onclick=()=>d.close();if(typeof d.showModal==='function')d.showModal();else if(confirm(title+'\n'+body))action()}
function dataClick(e){
 const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;
 if(d.page){changePage(d.page);return}if(d.goto){changePage(d.goto);return}
 if(d.station&&page==='factory'){beginTravel(d.station);return}
 if(d.interact!==undefined&&page==='factory'){const k=nearestStation();if(k)enterStation(k);return}
 if(d.storeall!==undefined){storeAll();return}
 if(d.ability){const k=d.ability;if(!['capacity','speed'].includes(k)||page!=='shop'||!atStation('shop'))return;const price=abilityPrice(k);if(S[k]<20&&S.money>=price){S.money-=price;S[k]++;save();render();toast(k==='capacity'?'持ち物が '+cap()+' 枠に増えた！':'移動速度 Lv.'+S.speed+' に強化！');sound('good')}return}
 if(b.id==='sound'){S.sound=!S.sound;save();renderStats();sound('good');return}
 if(d.zone!==undefined&&S.job){S.job.zone=Number(d.zone);selected=null;progress=0;save();render();return}
 if(d.tool){if(tool!==d.tool){tool=d.tool;progress=0}render();sound();return}
 if(d.assist!==undefined){assist=!assist;if(assist){selected=null;progress=0;prepareNext()}render();return}
 if(d.sortfocus!==undefined){beginTravel('storage');return}
 if(d.item){selectedItem=d.item;render();return}
 if(d.bin){sortItem(d.bin);return}
 if(d.job!==undefined){const [i,c]=d.job.split(':').map(Number);startJob(i,c||0);return}
 if(d.sell){const [k,n]=d.sell.split(':');sell(k,n);return}
 if(d.sellall!==undefined){let sum=Object.keys(MAT).reduce((n,k)=>n+S.stock[k]*marketPrice(k),0);if(!sum){toast('売れる素材がありません');return}dialog('全素材を売却','依頼用・加工用の素材もすべて売却します。収益 ◈ '+num(sum),()=>{for(const k of Object.keys(MAT))S.stock[k]=0;credit(sum);save();render();toast('全素材を出荷：◈ '+num(sum));sound('good')});return}
 if(d.process!==undefined){doProcess(Number(d.process));return}
 if(d.upgrade){const k=d.upgrade,t=S.tools[k],price=upgradePrice(k);if(t.lv<20&&S.money>=price){S.money-=price;t.lv++;t.wear=100;save();render();toast(TOOLS[k].name+' を Lv.'+t.lv+' に強化');sound('good')}return}
 if(d.repair){const k=d.repair,price=repairPrice(k);if(S.money>=price){S.money-=price;S.tools[k].wear=100;save();render();toast('修理完了');sound('good')}return}
 if(d.facility){const k=d.facility,base={capacity:160,station:240,market:310}[k],price=Math.round(base*Math.pow(1.75,S[k]-1));if(S[k]<20&&S.money>=price){S.money-=price;S[k]++;save();render();toast('設備を強化！');sound('good')}return}
 if(d.order){claim(d.order);return}
 if(d.renew!==undefined&&S.orders.claimed.length===3){S.orders={cycle:S.orders.cycle+1,base:S.stats.jobs,level:S.lv,claimed:[]};save();render();toast('新しい依頼が届きました');return}
 if(d.copy!==undefined){const t=$('export');if(navigator.clipboard&&isSecureContext)navigator.clipboard.writeText(t.value).then(()=>toast('引き継ぎコードをコピー')).catch(()=>{t.select();toast('選択したコードをコピーしてね')});else{t.select();try{document.execCommand('copy');toast('コピーしました')}catch(e){toast('選択したコードをコピーしてね')}}return}
 if(d.download!==undefined){const u=URL.createObjectURL(new Blob([encode()],{type:'text/plain'}));const a=document.createElement('a');a.href=u;a.download='scrap-works-save.txt';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);return}
 if(d.import!==undefined){try{const incoming=decode($('import').value);if(incoming.totalXP<S.totalXP||incoming.stats.parts<S.stats.parts||incoming.stats.jobs<S.stats.jobs)throw Error('現在より進行度が低いデータです');dialog('引き継ぎを実行','Lv.'+incoming.lv+'、解体済 '+incoming.stats.jobs+' 台のデータに切り替える？',()=>{S=incoming;selected=null;selectedItem=null;progress=0;save();changePage('factory');toast('引き継ぎ完了')})}catch(err){toast(err.message||'コードを読み込めません')}return}
 if(d.reset!==undefined){dialog('最初からやり直す','すべての進行とコインが消えます。引き継ぎコードを保存しておこう。',()=>{S=fresh();selected=null;tool='hand';selectedItem=null;progress=0;save();changePage('factory');toast('新しい作業を開始')});return}
 if(b.id==='action'&&e.detail===0){advance(.16);return}
}
document.addEventListener('click',dataClick);
function svgPoint(e){const svg=$('worksvg');if(!svg)return null;const m=svg.getScreenCTM();if(!m)return null;const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(m.inverse())}
document.addEventListener('pointerdown',e=>{
 if(e.button!==0)return;
 const item=e.target.closest('[data-item]');if(item){e.preventDefault();selectedItem=item.dataset.item;drag={id:selectedItem,pid:e.pointerId,x:e.clientX,y:e.clientY,moved:false,ghost:null};document.querySelectorAll('.item').forEach(el=>el.classList.toggle('selected',el.dataset.item===selectedItem));updateBinFocus();return}
 const hit=e.target.closest('[data-part]');if(hit&&page==='work'){e.preventDefault();const id=hit.dataset.part;selectPart(id);const p=selectedPart(),point=svgPoint(e);if(!eligible(p)||!point)return;gesture={pid:e.pointerId,last:point,start:point,angle:Math.atan2(point.y-p.y,point.x-p.x),radius:Math.hypot(point.x-p.x,point.y-p.y),distance:0};return}
 if(e.target.closest('#action')&&!e.target.closest('#action').disabled){e.preventDefault();stopHold();holdTimer=setInterval(()=>advance(.038),50);advance(.045)}
});
function dragEnd(commit,e){if(!drag)return;const d=drag;drag=null;if(d.ghost)d.ghost.remove();document.querySelectorAll('.bin.over').forEach(b=>b.classList.remove('over'));if(commit&&e&&d.moved){const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-bin]');if(target&&page==='storage'){sortItem(target.dataset.bin,d.id);return}}if((page==='work'||page==='factory'||page==='storage')&&commit){render()}}
document.addEventListener('pointermove',e=>{
 if(drag&&e.pointerId===drag.pid){if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5){drag.moved=true;if(!drag.ghost){drag.ghost=document.createElement('div');drag.ghost.className='ghost';drag.ghost.textContent=S.tray.find(t=>t.id===drag.id)?.name||'部品';document.body.append(drag.ghost)}drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';document.querySelectorAll('.bin').forEach(b=>b.classList.toggle('over',b===document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-bin]')))}return}
 if(!gesture||gesture.pid!==e.pointerId)return;const p=selectedPart(),pos=svgPoint(e);if(!eligible(p)||!pos){gesture=null;return}
 const g=gesture,dx=pos.x-g.last.x,dy=pos.y-g.last.y;
 if(p.kind==='screw'||p.kind==='bolt'){const a=Math.atan2(pos.y-p.y,pos.x-p.x),r=Math.hypot(pos.x-p.x,pos.y-p.y),delta=Math.atan2(Math.sin(a-g.angle),Math.cos(a-g.angle));if(r>7&&g.radius>7&&r<160)advance(Math.min(Math.abs(delta),1.1)/(Math.PI*3));g.angle=a;g.radius=r}
 else if(p.kind==='cut'){advance(Math.min(45,Math.abs(dx))/170)}
 else{const displacement=Math.hypot(pos.x-g.start.x,pos.y-g.start.y);if(displacement>g.distance){advance(Math.min(45,displacement-g.distance)/(p.kind==='grip'?180:135));g.distance=displacement}}
 g.last=pos;
});
document.addEventListener('pointerup',e=>{if(gesture&&e.pointerId===gesture.pid)gesture=null;if(drag&&e.pointerId===drag.pid)dragEnd(true,e);stopHold()});
document.addEventListener('pointercancel',e=>{gesture=null;stopHold();dragEnd(false,e)});
window.addEventListener('blur',()=>{gesture=null;stopHold();dragEnd(false)});
document.addEventListener('keydown',e=>{const p=e.target.closest('[data-part]');if(p&&(e.key==='Enter'||e.key===' ')){e.preventDefault();selectPart(p.dataset.part);$('action')?.focus()}});
window.addEventListener('pagehide',()=>{stopHold();save()});
render();walkControls();if(saveWarning)toast('保存データを確認できません。引き継ぎコードを利用できます。');else save();
