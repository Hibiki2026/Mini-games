/* Deep Clean — campaign and deterministic work orders. */
(function(g){
'use strict';
const K={
  trash:{name:'ゴミ分別',tool:'hand',value:4,color:'#e5b05d'},
  tidy:{name:'整理整頓',tool:'hand',value:7,color:'#65a9ef'},
  dust:{name:'ホコリ・小さなゴミ',tool:'vac',value:3,color:'#b6bbc1'},
  wipe:{name:'拭き掃除',tool:'cloth',value:5,color:'#b58e60'},
  mop:{name:'床の水汚れ',tool:'mop',value:6,color:'#63b6c5'},
  wash:{name:'頑固な汚れ',tool:'wash',value:9,color:'#8e715b'},
  shift:{name:'障害物の撤去',tool:'move',value:12,color:'#dca16a'}
};
const TOOLS=[
  {id:'hand',name:'手',icon:'✋',desc:'拾う・分別・収納',price:0},
  {id:'vac',name:'掃除機',icon:'◉',desc:'ホコリや破片を吸う',price:180},
  {id:'cloth',name:'雑巾',icon:'▧',desc:'壁・家具・シミを拭く',price:160},
  {id:'mop',name:'モップ',icon:'╱',desc:'水汚れを拭き取る',price:190},
  {id:'wash',name:'高圧洗浄機',icon:'≋',desc:'頑固な黒ずみを落とす',price:260},
  {id:'move',name:'運搬台車',icon:'▣',desc:'重い物を移動する',price:220}
];
const BINS=[{id:'burn',name:'可燃ごみ',color:0xc27f46},{id:'plastic',name:'プラスチック',color:0x4c92b5},{id:'can',name:'金属・缶',color:0x9bafbd},{id:'paper',name:'紙・段ボール',color:0xa69b53},{id:'shelf',name:'収納棚',color:0x59a18a}];
const HELPERS=[
 {id:'cleaner',name:'清掃スタッフ',description:'ホコリ・シミ・水汚れ・頑固な汚れをゆっくり清掃',price:450,speed:.28,max:3,color:0x79b9a4},
 {id:'sorter',name:'分別スタッフ',description:'ゴミや小物を拾って対応する箱へ運ぶ',price:380,speed:.28,max:3,color:0xd8ad6d},
 {id:'porter',name:'運搬スタッフ',description:'重い荷物を搬出置き場へ運ぶ',price:520,speed:.28,max:3,color:0x80a5cc}
];
const PRECISION_KINDS=new Set(['dust','wipe','mop','wash']);
const precisionCount=task=>PRECISION_KINDS.has(task?.kind)?18+task.id%9:0;
const ITEMS=[
  {name:'丸めた紙',bin:'paper',shape:'paper',color:0xe6d9c0},
  {name:'空き缶',bin:'can',shape:'can',color:0xb4c7ce},
  {name:'ペットボトル',bin:'plastic',shape:'bottle',color:0x8bc9dc},
  {name:'スナック袋',bin:'plastic',shape:'bag',color:0xc7684c},
  {name:'ティッシュ',bin:'burn',shape:'paper',color:0xe8e4db},
  {name:'紙箱',bin:'paper',shape:'box',color:0xb88b59},
  {name:'古い布',bin:'burn',shape:'bag',color:0xb39d9c},
  {name:'空き容器',bin:'plastic',shape:'can',color:0x82a896},
  {name:'アルミ容器',bin:'can',shape:'box',color:0x9cabb2}
];
const TIDY=[
  {name:'本',bin:'shelf',shape:'book',color:0x658cac},
  {name:'ケース',bin:'shelf',shape:'box',color:0x7fb3a1},
  {name:'折りたたんだ衣類',bin:'shelf',shape:'bag',color:0xc8b697},
  {name:'ノート',bin:'shelf',shape:'book',color:0xbd7878},
  {name:'小物入れ',bin:'shelf',shape:'box',color:0x92a8c6}
];
const PROFILES={
 bedroom:{floor:'wood',wall:0xe4dcc7,wood:0xad8660,accent:0x658d9c,props:['bed','desk','wardrobe','bookcase','dresser','chair'],mix:[31,18,37,33,15,12,6]},
 living:{floor:'wood',wall:0xe7e2d3,wood:0xa78564,accent:0x749584,props:['sofa','table','tv','bookcase','chair','plant','cabinet'],mix:[32,23,40,30,16,15,7]},
 storage:{floor:'concrete',wall:0xb6c0c3,wood:0x9a8266,accent:0x8095ad,props:['rack','pallet','cabinet','crate','workbench','rack','crate','locker'],mix:[58,30,54,31,12,27,12]},
 kitchen:{floor:'tile',wall:0xe2e7df,wood:0xcbbba1,accent:0x86aab0,props:['counter','sink','fridge','stove','table','cabinet','counter'],mix:[28,15,25,65,35,36,5]},
 bath:{floor:'tile',wall:0xd7e1e3,wood:0xb8c8c9,accent:0x6698a7,props:['bath','sink','toilet','cabinet','shower','laundry'],mix:[17,12,22,65,48,45,5]},
 office:{floor:'carpet',wall:0xd4dce0,wood:0xa9a59c,accent:0x657b9b,props:['desk','desk','locker','bookcase','desk','chair','cabinet','table'],mix:[38,36,55,35,18,12,6]},
 class:{floor:'wood',wall:0xe4dfc8,wood:0xb69d75,accent:0x6a8879,props:['schooldesk','schooldesk','schooldesk','schooldesk','schooldesk','schooldesk','board','locker','bookcase','desk'],mix:[49,35,55,40,16,18,7]},
 hall:{floor:'tile',wall:0xe6ded0,wood:0xb6a58d,accent:0x8d9ca8,props:['bench','locker','plant','locker','bench','cabinet'],mix:[37,17,60,38,35,25,5]},
 gym:{floor:'wood',wall:0xc8d4d6,wood:0xb19465,accent:0x5b7794,props:['bleachers','rack','bench','crate','bleachers','rack'],mix:[53,24,70,41,38,35,9]},
 shop:{floor:'tile',wall:0xd7e1d4,wood:0xb3b6a6,accent:0x509b84,props:['shoprack','shoprack','shoprack','shoprack','fridge','counter','pallet','cabinet'],mix:[45,46,43,41,27,22,6]},
 restaurant:{floor:'tile',wall:0xd9cec0,wood:0x996e50,accent:0x8c665e,props:['table','booth','table','booth','table','counter','chair','cabinet'],mix:[47,26,32,55,45,29,7]},
 industrial:{floor:'concrete',wall:0xa8b6b6,wood:0x8c8f88,accent:0x6e8796,props:['workbench','rack','machine','pallet','crate','locker','machine','rack'],mix:[59,26,65,35,22,60,13]},
 hotel:{floor:'carpet',wall:0xe6d9bf,wood:0x9e7f60,accent:0x748e99,props:['bed','dresser','desk','chair','wardrobe','tv','plant'],mix:[30,33,46,42,20,19,6]},
 lobby:{floor:'tile',wall:0xe5e2d9,wood:0x9d8d77,accent:0x6892a2,props:['sofa','sofa','counter','table','plant','bench','cabinet','plant'],mix:[38,25,48,51,37,24,6]},
 mall:{floor:'tile',wall:0xdde6e8,wood:0xb5bab4,accent:0x6998b0,props:['shoprack','bench','planter','counter','shoprack','planter','bench','cabinet'],mix:[54,37,61,44,43,34,9]},
 outside:{floor:'concrete',wall:0x9cabaf,wood:0x9a8f78,accent:0x78957f,props:['bench','planter','crate','rack','pallet','planter'],mix:[54,13,65,32,36,48,9]}
};
const STAGES=[
 {name:'散らかった自室',subtitle:'生活空間を取り戻す',reward:700,zones:[
 ['寝室','bedroom',18,16,1.12],['勉強部屋','office',17,16,1.05],['リビング','living',22,19,1.18],['押し入れ・納戸','storage',18,17,0.95]]},
 {name:'ゴミ屋敷',subtitle:'山積みの物を分別して床を取り戻す',reward:1100,zones:[
 ['玄関と廊下','hall',22,17,1.25],['積み上がった居間','storage',25,22,1.4],['物置','storage',22,20,1.5],['汚れた寝室','bedroom',22,20,1.45],['台所','kitchen',20,18,1.25]]},
 {name:'キッチン大改造',subtitle:'油汚れと食器・収納を徹底清掃',reward:1400,zones:[
 ['家庭用キッチン','kitchen',22,18,1.15],['食器棚の部屋','storage',19,18,1.1],['調理場','kitchen',26,21,1.3],['ダイニング','restaurant',25,20,1.25],['食品庫','storage',23,19,1.2]]},
 {name:'浴室と洗面所',subtitle:'水垢・カビ・黒ずみと戦う',reward:1700,zones:[
 ['洗面所','bath',18,17,1.15],['浴室','bath',20,18,1.35],['洗濯室','bath',22,20,1.25],['脱衣場','hall',22,19,1.18],['共同浴場','bath',28,23,1.45]]},
 {name:'一軒家まるごと',subtitle:'家の隅々まで一日がかりの清掃',reward:2300,zones:[
 ['玄関','hall',21,18,1.15],['居間','living',25,22,1.3],['寝室','bedroom',22,19,1.25],['子供部屋','bedroom',22,20,1.35],['台所','kitchen',25,20,1.3],['浴室','bath',20,18,1.25],['ガレージ','industrial',26,22,1.4]]},
 {name:'学校の大掃除',subtitle:'机の下から体育館まで',reward:3000,zones:[
 ['一年生教室','class',27,23,1.25],['二年生教室','class',27,23,1.4],['職員室','office',26,22,1.3],['図書室','office',28,23,1.4],['長い廊下','hall',32,18,1.3],['体育館','gym',34,28,1.45],['用具庫','storage',24,21,1.35]]},
 {name:'コンビニ深夜清掃',subtitle:'棚を整理して売り場を磨く',reward:3600,zones:[
 ['入口とレジ','shop',24,20,1.25],['飲料コーナー','shop',28,22,1.4],['お菓子・日用品','shop',28,23,1.45],['バックヤード','storage',25,22,1.35],['トイレ','bath',20,18,1.3],['駐車場','outside',32,27,1.4]]},
 {name:'飲食店の閉店作業',subtitle:'厨房の油汚れと客席を完全清掃',reward:4200,zones:[
 ['ホール','restaurant',29,24,1.45],['個室席','restaurant',25,22,1.4],['厨房','kitchen',28,23,1.55],['食器洗い場','kitchen',24,21,1.5],['倉庫','storage',25,22,1.4],['洗面・従業員室','bath',22,20,1.3]]},
 {name:'廃墟の再生',subtitle:'何年分もの汚れと残置物を撤去',reward:5100,zones:[
 ['入口','hall',28,24,1.5],['荒れた居室','storage',29,25,1.6],['旧厨房','kitchen',28,23,1.5],['旧浴場','bath',28,24,1.55],['作業場','industrial',32,27,1.65],['中庭','outside',34,28,1.6]]},
 {name:'巨大物流倉庫',subtitle:'山ほどの段ボールと作業場を整理',reward:6200,zones:[
 ['搬入口','industrial',35,28,1.55],['Aブロック','storage',36,28,1.65],['Bブロック','storage',36,29,1.7],['仕分け場','industrial',34,28,1.65],['事務室','office',28,23,1.4],['整備場','industrial',35,28,1.7],['屋外ヤード','outside',38,30,1.6]]},
 {name:'大型ホテル',subtitle:'客室と共用部をホテル品質に',reward:7600,zones:[
 ['ロビー','lobby',33,27,1.5],['ツイン客室','hotel',24,21,1.45],['スイート客室','hotel',28,24,1.55],['客室フロア','hall',34,22,1.5],['大浴場','bath',32,26,1.65],['レストラン','restaurant',32,26,1.6],['リネン庫','storage',28,23,1.45],['スタッフエリア','office',29,24,1.5]]},
 {name:'ショッピングモール',subtitle:'最終仕事・全館をピカピカにする',reward:10000,zones:[
 ['メインエントランス','mall',36,30,1.65],['中央広場','lobby',39,31,1.7],['フードコート','restaurant',36,30,1.75],['スーパーマーケット','shop',38,30,1.8],['雑貨店','shop',32,26,1.65],['共用廊下','hall',39,25,1.65],['トイレ','bath',29,25,1.65],['バックヤード','industrial',37,30,1.8],['駐車場','outside',40,32,1.8]]}
];
const DIMS={bed:[2.3,1.0,3.1],desk:[2.0,1.05,1.0],wardrobe:[1.8,2.6,.85],bookcase:[1.9,2.45,.75],dresser:[1.7,1.0,.85],chair:[.85,1.0,.85],sofa:[3.15,1.05,1.35],table:[2.0,.85,1.4],tv:[2.2,1.5,.6],plant:[.85,1.7,.85],cabinet:[1.85,1.8,.85],rack:[2.5,2.5,1.15],pallet:[2.1,.85,1.7],crate:[1.65,1.45,1.45],workbench:[2.5,1.1,1.25],locker:[2.1,2.55,.75],counter:[3.2,1.0,1.1],sink:[2.0,1.0,1.05],fridge:[1.25,2.45,1.1],stove:[1.9,1.0,1.1],bath:[2.65,.75,1.5],toilet:[1.05,1.15,1.35],shower:[1.8,2.45,1.8],laundry:[1.6,1.2,1.15],schooldesk:[2.2,1.0,1.55],board:[3.3,2.3,.55],bench:[2.8,.65,.8],bleachers:[4.1,1.8,2.2],shoprack:[3.2,2.1,1.4],booth:[2.9,1.15,1.8],machine:[2.5,1.65,1.5],planter:[2.5,1.25,.85]};
const rand=(seed)=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// Dirt placed on furniture must sit on a modeled flat surface, not on a plant,
// chair back, television, bathtub opening, or a sofa's invisible bounding box.
const TOP_SURFACES=new Set(['desk','table','dresser','cabinet','counter','workbench','crate','pallet','laundry','machine','schooldesk','bench']);
const THEMES={
 bedroom:{dirt:'生活汚れ',heavy:'こびりついたシミ',brief:'散らかった本と衣類を収納し、机・床・壁を磨こう。'},
 living:{dirt:'飲み物のシミ',heavy:'乾いた泥汚れ',brief:'空き容器を分別し、家具の周りと荷物の下まで清掃。'},
 kitchen:{dirt:'調理中の油はね',heavy:'こびりついた油汚れ',brief:'食品のゴミを分別し、調理台の油汚れと床の水を取り除こう。'},
 bath:{dirt:'石けんの残り',heavy:'水垢・黒ずみ',brief:'備品を整理し、洗面台・床・壁の水垢を落とそう。'},
 industrial:{dirt:'作業場の汚れ',heavy:'固まった機械油',brief:'資材を運び、障害物の下に隠れた油汚れまで洗い流そう。'},
 outside:{dirt:'砂ぼこり',heavy:'雨だれ・泥汚れ',brief:'屋外のゴミを回収し、地面と外壁の泥を洗浄。'},
 class:{dirt:'えんぴつの跡',heavy:'靴底の黒ずみ',brief:'教材を戻し、机の上と広い床を隅まで清掃。'},
 shop:{dirt:'売り場のシミ',heavy:'台車の黒ずみ',brief:'商品と備品を収納し、売り場・レジ周りを磨こう。'},
 restaurant:{dirt:'食べこぼしのシミ',heavy:'乾いたソース汚れ',brief:'空き容器を分別し、テーブルと客席の床を清掃。'}
};
const cache=new Map();
function plan(s,z){
 const key=s+':'+z;if(cache.has(key))return cache.get(key);
 const [name,type,w,d,density]=STAGES[s].zones[z],p=PROFILES[type],r=rand(98231+s*9719+z*11939);
 const theme=THEMES[type]||{dirt:'床・家具のシミ',heavy:'頑固な黒ずみ',brief:'荷物を整理し、ホコリと汚れを一つずつ取り除こう。'};
 const zone={key,s,z,name,type,w,d,density,profile:p,brief:theme.brief,variant:(s*3+z)%4,fixtures:[],bins:[],tasks:[],haulDestination:{id:'bulk',name:'大型荷物の搬出置き場',x:6.3,y:1.55,z:d/2-.16,markerZ:d/2-1.4}};
 const occupied=[];
 const reserve=(x,z,wx,dz)=>occupied.push({x,z,wx,dz});
 const free=(x,z,pad=.45)=>Math.abs(x)<w/2-pad-0.4&&Math.abs(z)<d/2-pad-0.4&&!occupied.some(o=>Math.abs(x-o.x)<o.wx+pad&&Math.abs(z-o.z)<o.dz+pad);
 const cols=p.props.length>8?4:3;
 p.props.forEach((type,i)=>{
   const [fw,fh,fd]=DIMS[type],row=Math.floor(i/cols),col=i%cols;
   let x=(col-(cols-1)/2)*(w-4)/cols+(r()-.5)*.45;
   let z=-d*.32+row*Math.min(5.0,(d-5)/3)+(r()-.5)*.4;
   zone.fixtures.push({type,x,z,w:fw,h:fh,d:fd});reserve(x,z,fw/2,fd/2);
 });
 BINS.forEach((b,i)=>{const x=(i-2)*2.0,z=d/2-1.05;zone.bins.push({...b,x,z});reserve(x,z,.68,.75)});
 reserve(0,d/2-3.35,.65,.75);
 const seen=[];
 const position=(gap=.34)=>{
   for(let a=0;a<120;a++){
     let x=(r()-.5)*(w-1.4),z=(r()-.5)*(d-1.4);
     if(free(x,z,.35)&&!seen.some(v=>(x-v.x)**2+(z-v.z)**2<gap*gap)){seen.push({x,z});return {x,z};}
   }
   for(let z=-d/2+1;z<d/2-1;z+=.65)for(let x=-w/2+1;x<w/2-1;x+=.65)if(free(x,z,.35)&&!seen.some(v=>(x-v.x)**2+(z-v.z)**2<gap*gap)){seen.push({x,z});return {x,z};}
   return null;
 };
 const add=(kind,x,y,z,extra={})=>{
   const id=zone.tasks.length;
   const task={id,kind,x,y,z,rot:r()*Math.PI*2,size:.55+r()*.55,time:kind==='shift'?1.4:kind==='wash'?1.8+r()*1.7:kind==='wipe'?.7+r()*1.35:kind==='mop'?.7+r()*1.1:.32+r()*.7,...extra};
   zone.tasks.push(task);return task;
 };
 const counts=p.mix.map(x=>Math.round(x*density));
 // Create movable piles first so other work never lands inside them.
 for(let i=0;i<counts[6];i++){
   const q=position(1.05);if(!q)break;
   reserve(q.x,q.z,.7,.7);
   const t=add('shift',q.x,.48,q.z,{name:['積まれた段ボール','重い荷物','古いケース'][i%3]});
   add(i%2?'wash':'wipe',q.x,.016,q.z,{hiddenBy:t.id,face:'floor',size:.9, name:'荷物の下の隠れた汚れ'});
 }
 for(let i=0;i<counts[0];i++){const q=position();if(!q)break;const it=ITEMS[Math.floor(r()*ITEMS.length)];add('trash',q.x,.18,q.z,it);}
 for(let i=0;i<counts[1];i++){const q=position();if(!q)break;const it=TIDY[Math.floor(r()*TIDY.length)];add('tidy',q.x,.16,q.z,it);}
 for(let i=0;i<counts[2];i++){const q=position(.23);if(!q)break;add('dust',q.x,.016,q.z,{face:'floor',name:'ホコリのかたまり',size:.5+r()*.6});}
 for(const [kind,num] of [['wipe',counts[3]],['mop',counts[4]],['wash',counts[5]]]){
   for(let i=0;i<num;i++){
    if(kind!=='mop'&&i%5===0&&zone.fixtures.length){
      const surfaceFixture=Math.floor(r()*zone.fixtures.length),f=zone.fixtures[surfaceFixture];
      const size=.36+r()*.25;
      const fx=f.x+(r()-.5)*Math.max(.05,f.w-size-.14),fz=f.z+(r()-.5)*Math.max(.05,f.d-size-.14);
      // Flat tops are at their declared height; inset the whole decal from edges.
      if(f.h<1.55&&TOP_SURFACES.has(f.type)){add(kind,fx,f.h+.018,fz,{face:'floor',surfaceFixture,name:kind==='wash'?theme.heavy:theme.dirt,size});continue;}
    }
    if(kind!=='mop'&&i%5===1){
      let side=i%3, x=(r()-.5)*(w-2), zz=(r()-.5)*(d-3),y=.65+r()*1.7;
      if(side===0)add(kind,x,y,-d/2+.02,{face:'back',name:'壁の汚れ'});
      else add(kind,(side===1?-w/2:w/2)+(side===1?.02:-.02),y,zz,{face:side===1?'left':'right',name:'壁の汚れ'});
      continue;
    }
    const q=position(.28);if(!q)break;
    add(kind,q.x,.016,q.z,{face:'floor',name:kind==='mop'?'床に広がった水':kind==='wash'?theme.heavy:theme.dirt});
   }
 }
 zone.tasks.forEach(t=>t.name=t.name||K[t.kind].name);
 cache.set(key,zone);return zone;
}
const stageTotals=STAGES.map((s,i)=>s.zones.reduce((n,_,z)=>n+plan(i,z).tasks.length,0));
function fresh(){return {version:1,coins:0,stage:0,zone:0,seconds:0,upgrades:Object.fromEntries(TOOLS.map(t=>[t.id,1])),helpers:Object.fromEntries(HELPERS.map(h=>[h.id,0])),helpersEnabled:true,records:{},paidStages:[],sound:true,quality:'auto',sensitivity:1,headbob:true,tutorial:false,pose:null};}
function record(state,s,z){const key=s+':'+z;return state.records[key]||(state.records[key]={done:[],work:{},precision:{},carry:[],cart:[],helperCargo:{},seconds:0,paid:false});}
function progress(state,s,z){const p=plan(s,z),rec=state.records[p.key];return {done:rec?rec.done.length:0,total:p.tasks.length};}
function stageProgress(state,s){return {done:STAGES[s].zones.reduce((n,_,z)=>n+progress(state,s,z).done,0),total:stageTotals[s]};}
function unlocked(state,s){return Number.isInteger(s)&&!!STAGES[s]&&(s===0||stageProgress(state,s-1).done===stageTotals[s-1]);}
const finite=(value,fallback=0)=>{const n=Number(value);return Number.isFinite(n)?n:fallback;};
const plainObject=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
function sanitize(raw){
 if(!plainObject(raw)||raw.version!==1||!plainObject(raw.records))throw Error('保存データの形式が違います');
 const st=fresh();st.coins=Math.floor(clamp(finite(raw.coins),0,1e9));st.seconds=clamp(finite(raw.seconds),0,1e10);
 st.sound=raw.sound!==false;st.quality=['auto','low','high'].includes(raw.quality)?raw.quality:'auto';
 st.sensitivity=clamp(finite(raw.sensitivity,1),.35,2);st.headbob=raw.headbob!==false;st.tutorial=raw.tutorial===true;
 for(const tool of TOOLS)st.upgrades[tool.id]=Math.floor(clamp(finite(raw.upgrades?.[tool.id],1),1,12));
 st.helpersEnabled=raw.helpersEnabled!==false;
 for(const helper of HELPERS)st.helpers[helper.id]=Math.floor(clamp(finite(raw.helpers?.[helper.id]),0,helper.max));
 for(const [key,rec] of Object.entries(raw.records)){
  // Reject noncanonical keys such as 00:01. Otherwise legitimate progress could
  // become invisible to the runtime and claimed completion could exceed totals.
  if(!/^(0|[1-9]\d*):(0|[1-9]\d*)$/.test(key)||!plainObject(rec))continue;
  const [s,z]=key.split(':').map(Number);if(!STAGES[s]?.zones[z])continue;
  const p=plan(s,z),valid=id=>Number.isInteger(id)&&id>=0&&id<p.tasks.length;
  let done=Array.from(new Set(Array.isArray(rec.done)?rec.done.filter(valid):[]));
  const initiallyDone=new Set(done);
  const carry=Array.from(new Set(Array.isArray(rec.carry)?rec.carry.filter(id=>valid(id)&&!initiallyDone.has(id)&&['trash','tidy'].includes(p.tasks[id].kind)):[])).slice(0,4+st.upgrades.hand-1);
  // Retain all valid loaded boxes after merging two devices. Capacity limits new
  // loading, but must never silently throw away already loaded cargo on import.
  const cart=Array.from(new Set(Array.isArray(rec.cart)?rec.cart.filter(id=>valid(id)&&!initiallyDone.has(id)&&p.tasks[id].kind==='shift'):[]));
  const occupied=new Set([...carry,...cart]),helperCargo={};
  if(plainObject(rec.helperCargo))for(const [worker,id]of Object.entries(rec.helperCargo)){
   const match=/^(sorter|porter):(0|1|2)$/.exec(worker);
   if(!match||+match[2]>=st.helpers[match[1]]||!valid(id)||initiallyDone.has(id)||occupied.has(id))continue;
   const t=p.tasks[id];if(match[1]==='porter'?t.kind!=='shift':!['trash','tidy'].includes(t.kind))continue;
   helperCargo[worker]=id;occupied.add(id);
  }
  const exposed=new Set([...initiallyDone,...cart,...Object.values(helperCargo)]);
  done=done.filter(id=>p.tasks[id].hiddenBy===undefined||exposed.has(p.tasks[id].hiddenBy));
  const doneSet=new Set(done),work={},precision={};
  if(plainObject(rec.work))for(const [id,n] of Object.entries(rec.work)){
   if(!/^(0|[1-9]\d*)$/.test(id)||!valid(+id)||doneSet.has(+id)||occupied.has(+id)||!Number.isFinite(n))continue;
   const t=p.tasks[+id];if(t.hiddenBy!==undefined&&!exposed.has(t.hiddenBy))continue;
   work[id]=clamp(n,0,.999);
  }
  if(plainObject(rec.precision))for(const [id,values]of Object.entries(rec.precision)){
   if(!/^(0|[1-9]\d*)$/.test(id)||!valid(+id)||doneSet.has(+id)||occupied.has(+id))continue;
   const t=p.tasks[+id],count=precisionCount(t);if(!count||!Array.isArray(values)||values.length!==count||(t.hiddenBy!==undefined&&!exposed.has(t.hiddenBy)))continue;
   precision[id]=values.map(v=>clamp(Number.isFinite(v)?v:0,0,1));
   work[id]=Math.min(.999,Math.round(precision[id].reduce((n,v)=>n+v,0)/count*1e9)/1e9);
  }
  // Version 1 saves had only one progress number per stain. Uniformly seed the
  // new mask with that value, preserving all previously completed work.
  for(const [id,value]of Object.entries(work)){
   const count=precisionCount(p.tasks[+id]);if(count&&!precision[id])precision[id]=Array(count).fill(value);
  }
  st.records[key]={done,work,precision,carry,cart,helperCargo,seconds:clamp(finite(rec.seconds),0,1e9),paid:rec.paid===true&&done.length===p.tasks.length};
 }
 st.paidStages=Array.from(new Set(Array.isArray(raw.paidStages)?raw.paidStages.filter(s=>Number.isInteger(s)&&STAGES[s]&&stageProgress(st,s).done===stageTotals[s]):[]));
 st.stage=Math.floor(clamp(finite(raw.stage),0,STAGES.length-1));if(!unlocked(st,st.stage))st.stage=0;
 st.zone=Math.floor(clamp(finite(raw.zone),0,STAGES[st.stage].zones.length-1));
 if(plainObject(raw.pose)&&raw.pose.key===st.stage+':'+st.zone&&['x','z','yaw','pitch'].every(k=>Number.isFinite(raw.pose[k]))){
  const p=plan(st.stage,st.zone);
  st.pose={key:p.key,x:clamp(raw.pose.x,-p.w/2+.4,p.w/2-.4),z:clamp(raw.pose.z,-p.d/2+.4,p.d/2-.4),yaw:raw.pose.yaw%(Math.PI*2),pitch:clamp(raw.pose.pitch,-1.5,1.5)};
 }
 return st;
}
g.CleanWorld={K,TOOLS,BINS,HELPERS,precisionCount,STAGES,PROFILES,DIMS,plan,stageTotals,fresh,record,progress,stageProgress,unlocked,sanitize,rand,clamp};
})(globalThis);
