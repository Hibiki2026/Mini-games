// Loaded by the game and its ranking sidebar. Only the two original boards exist on GAS.
const SuikaModes = {
  normal:    {name:'通常', icon:9, rule:'同じ果物を合わせてスイカを作ろう'},
  slippery:  {name:'よく滑る',icon:8,rule:'つるつるの床で転がして合体'},
  rush:      {name:'90秒ラッシュ',icon:3,rule:'最初の1投から90秒。連続で落とせるよ',time:90},
  moves:     {name:'30手勝負',icon:1,rule:'30回の落下でハイスコアを狙おう',limit:30},
  fever:     {name:'連鎖フィーバー',icon:2,rule:'2.5秒以内に続けて合体すると最大5倍'},
  order:     {name:'フルーツ注文',icon:5,rule:'50手で注文の果物を作ろう。1個＋300点',limit:50},
  moon:      {name:'月面ジャンプ',icon:4,rule:'重力は地上の約3分の1。弾み方に注意'},
  twin:      {name:'ツインドロップ',icon:0,rule:'「交換」で左右を決めて2個同時に落とす'},
  daily:     {name:'きょうの40手',icon:7,rule:'毎日0時に更新。全員が同じ順番で挑戦',limit:40},
  festival:  {name:'スイカ祭り',icon:6,rule:'大玉で開始。スイカ2個で＋1000点'}
};
