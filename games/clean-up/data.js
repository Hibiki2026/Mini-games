'use strict';
// Data for the 3-D cleaning simulator. Each room is an independently generated, persistent work area.
window.CLEAN_DATA=(()=>{
const tools=[
{id:'hand',icon:'✋',name:'手・分別',hint:'ゴミや散らかった物をクリックして持ち上げ、正しい回収ボックスに運ぶ。',price:0},
{id:'vac',icon:'◉',name:'掃除機',hint:'ホコリや砂を吸う。ボタンを押しながら動かそう。',price:110},
{id:'mop',icon:'▤',name:'モップ',hint:'泥や足跡を何度か往復して拭き取る。',price:130},
{id:'brush',icon:'▥',name:'ブラシ',hint:'頑固なシミをこすって落とす。',price:160},
{id:'cloth',icon:'▧',name:'雑巾',hint:'棚や机、カウンターの上を拭く。',price:120}
];
const categories=[
{id:'trash',name:'ゴミ分別',tool:'hand',value:4,color:'#e8b771'},
{id:'clutter',name:'片付け',tool:'hand',value:5,color:'#83c7f0'},
{id:'dust',name:'ホコリ・砂',tool:'vac',value:2,color:'#c9c2b2'},
{id:'mud',name:'泥・足跡',tool:'mop',value:3,color:'#ad8167'},
{id:'stain',name:'頑固なシミ',tool:'brush',value:5,color:'#dfa44d'},
{id:'surface',name:'家具の拭き掃除',tool:'cloth',value:4,color:'#aed9e2'}
];
const bins=[
{id:'burn',name:'燃えるゴミ',color:0xc66c47,short:'紙・生ゴミ'},
{id:'recycle',name:'資源ゴミ',color:0x398db5,short:'缶・瓶'},
{id:'plastic',name:'プラゴミ',color:0xd6ac39,short:'ペットボトル・袋'},
{id:'storage',name:'片付け棚',color:0x639b78,short:'本・衣類・工具'}
];
const items=[
{name:'丸めた紙',bin:'burn',shape:'paper',color:0xe4dfd3},
{name:'紙コップ',bin:'burn',shape:'cup',color:0xe2cda0},
{name:'ティッシュ',bin:'burn',shape:'paper',color:0xf2eae2},
{name:'空き缶',bin:'recycle',shape:'can',color:0x5799b4},
{name:'空き瓶',bin:'recycle',shape:'bottle',color:0x6a9174},
{name:'ジュース缶',bin:'recycle',shape:'can',color:0xc45142},
{name:'ペットボトル',bin:'plastic',shape:'bottle',color:0x85b1ca},
{name:'ビニール袋',bin:'plastic',shape:'bag',color:0xddc98a},
{name:'食品トレー',bin:'plastic',shape:'tray',color:0xdfdfdf},
{name:'段ボール',bin:'recycle',shape:'box',color:0xba8e57}
];
const clutter=[
{name:'本',bin:'storage',shape:'book',color:0x566eaa},{name:'服',bin:'storage',shape:'cloth',color:0xa7648f},
{name:'工具',bin:'storage',shape:'tool',color:0x899ba7},{name:'おもちゃ',bin:'storage',shape:'toy',color:0xde9e55},
{name:'書類',bin:'storage',shape:'book',color:0xe4d7b4},{name:'靴',bin:'storage',shape:'shoe',color:0x493f38}
];
// Room furniture entries: [model, x fraction, z fraction, width, depth, optional rotation].
const rooms={
bed:{name:'寝室',floor:'wood',tone:0xc0a789,f:[['bed',.17,.22,2.2,3],['desk',.78,.13,2.1,1],['shelf',.86,.52,.85,2],['rug',.48,.55,3,2.6]]},
living:{name:'リビング',floor:'wood',tone:0xbba88b,f:[['sofa',.28,.16,3.5,1.2],['table',.49,.53,1.7,1.25],['shelf',.86,.18,1,2],['rug',.5,.51,3.8,3.1],['plant',.12,.81,.7,.7]]},
kitchen:{name:'キッチン',floor:'tile',tone:0xc8c6b9,f:[['counter',.31,.11,4.1,.95],['counter',.1,.34,.9,2.3],['fridge',.87,.15,1.2,1.2],['table',.67,.62,2.1,1.5]]},
bath:{name:'洗面・浴室',floor:'tile',tone:0xb7c6c8,f:[['tub',.23,.2,2.8,1.6],['counter',.77,.12,2.1,.9],['shelf',.88,.57,.85,1.5],['rug',.47,.52,2.1,1.3]]},
storage:{name:'物置',floor:'concrete',tone:0x9d9b93,f:[['shelf',.15,.15,2.1,1.1],['shelf',.85,.18,1.1,2.7],['crate',.2,.65,1.45,1.25],['crate',.8,.76,1.7,1.3]]},
office:{name:'事務室',floor:'carpet',tone:0x889a9b,f:[['desk',.24,.22,2.3,1.1],['desk',.75,.22,2.3,1.1],['desk',.26,.7,2.2,1.1],['shelf',.88,.65,.9,2]]},
garage:{name:'ガレージ',floor:'concrete',tone:0x929c9d,f:[['bench',.24,.13,3.5,1],['shelf',.88,.26,1.05,2.9],['crate',.16,.74,1.7,1.3],['car',.56,.56,2.1,3.9]]},
cafe:{name:'客席',floor:'wood',tone:0xad9279,f:[['counter',.32,.12,4.2,1.15],['table',.22,.57,1.5,1.5],['table',.74,.57,1.5,1.5],['plant',.88,.13,.65,.65]]},
hall:{name:'玄関・廊下',floor:'tile',tone:0xb8b9a8,f:[['bench',.23,.12,2.7,.9],['shelf',.87,.3,.9,2.4],['rug',.49,.52,2.9,3.5],['plant',.12,.75,.65,.65]]},
gym:{name:'トレーニング室',floor:'rubber',tone:0x788789,f:[['bench',.25,.22,2.3,1.1],['bench',.76,.21,2.3,1.1],['crate',.17,.72,1.6,1.2],['rug',.72,.68,2.3,2.8]]},
lab:{name:'実験・作業室',floor:'tile',tone:0xb7bfc0,f:[['counter',.25,.12,3.5,1.1],['counter',.76,.12,2.7,1.1],['table',.25,.65,2.3,1.5],['shelf',.85,.64,1.1,2.2]]},
library:{name:'書庫',floor:'carpet',tone:0xa7a18e,f:[['shelf',.15,.16,1,2.3],['shelf',.85,.16,1,2.3],['shelf',.15,.72,1,2.3],['table',.63,.65,2.1,1.4]]},
classroom:{name:'教室',floor:'wood',tone:0xc5b591,f:[['desk',.26,.23,1.8,.9],['desk',.72,.23,1.8,.9],['desk',.26,.69,1.8,.9],['desk',.72,.69,1.8,.9]]},
workshop:{name:'工房',floor:'concrete',tone:0xa39d91,f:[['bench',.25,.15,3.5,1.1],['bench',.75,.15,2.8,1.1],['crate',.15,.72,1.6,1.5],['table',.71,.66,2.2,1.4]]},
garden:{name:'テラス',floor:'stone',tone:0xa4b09b,f:[['plant',.15,.16,1.2,1.2],['plant',.86,.15,1.15,1.15],['table',.6,.53,1.8,1.5],['bench',.23,.8,2.5,1]]},
hotel:{name:'客室',floor:'carpet',tone:0xa99d94,f:[['bed',.24,.25,2.5,3.1],['desk',.76,.14,2.2,1],['shelf',.86,.65,.9,1.9],['rug',.48,.63,2.5,2.2]]}
};
const stages=[
['一軒家の年末大掃除','HOUSE / 01',['hall','living','bed','kitchen'],1,180,'年末の一軒家。床、家具、散らかった生活用品を全部片付ける。'],
['引っ越し前のアパート','APARTMENT / 02',['hall','living','bed','kitchen','bath','storage'],1.08,290,'荷物を仕分け、空室にできるくらい徹底清掃。'],
['雨のあとに汚れた別荘','VILLA / 03',['hall','garden','living','bed','bath','kitchen'],1.15,360,'泥と足跡が多く、テラスまで清掃する。'],
['閉店後のカフェ','CAFE / 04',['hall','cafe','cafe','kitchen','storage','bath'],1.22,440,'客席の食べこぼし、厨房のシミ、倉庫まで。'],
['古いガレージと工房','GARAGE / 05',['garage','workshop','storage','garage','hall','office'],1.30,540,'油汚れ、砂、工具の散乱をきれいにする。'],
['放置された事務所','OFFICE / 06',['hall','office','office','library','bath','storage'],1.38,660,'机や書類、ホコリのたまった事務室。'],
['放課後の学校','SCHOOL / 07',['hall','classroom','classroom','library','lab','gym','bath','storage'],1.32,800,'教室と体育施設、理科室をまとめて担当する。'],
['スポーツセンター','SPORTS / 08',['hall','gym','gym','bath','storage','office','gym','hall'],1.42,960,'汗汚れや足跡を掃除し、用具を戻す。'],
['大きなレストラン','RESTAURANT / 09',['hall','cafe','cafe','kitchen','kitchen','storage','bath','office'],1.52,1150,'広い客席と厨房のしつこい汚れ。'],
['ホテルの客室フロア','HOTEL / 10',['hall','hotel','hotel','hotel','bath','hotel','storage','office','hall'],1.53,1350,'複数の客室と共有スペースを清掃。'],
['研究施設の定期清掃','RESEARCH / 11',['hall','lab','lab','office','storage','lab','bath','library','workshop'],1.64,1550,'机や棚の拭き掃除が多い大型施設。'],
['古い図書館の復旧','LIBRARY / 12',['hall','library','library','office','library','storage','bath','library','hall'],1.72,1800,'大量の本と積もったホコリを取り除く。'],
['大型住宅の丸ごと清掃','MANSION / 13',['hall','living','garden','bed','bed','kitchen','bath','storage','office'],1.82,2100,'全9区画の豪邸を隅々まで掃除。'],
['営業終了後の複合施設','COMPLEX / 14',['hall','cafe','office','gym','storage','bath','lab','workshop','library','garden','kitchen','hall'],1.75,2500,'12区画を清掃する長時間の仕事。'],
['廃屋再生プロジェクト','RESTORE / 15',['hall','garage','storage','bed','bath','kitchen','workshop','living','garden','office','library','hall'],1.95,3000,'大量のゴミと汚れを除去して建物を復活させる。'],
['街の大掃除センター','MASTER / 16',['hall','classroom','gym','cafe','office','garage','hotel','library','lab','workshop','kitchen','garden'],2.15,3800,'最終現場。12区画、全種類の掃除をやり切ろう。']
].map((s,i)=>({id:i,name:s[0],label:s[1],rooms:s[2],density:s[3],reward:s[4],description:s[5]}));
function random(seed){let x=seed>>>0;return()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}}
return{tools,categories,bins,items,clutter,rooms,stages,random};
})();
