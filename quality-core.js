(function(root){'use strict';
const ranks=['初級','中級','上級','達人','伝説','神級'],steps=[1,5,20,75,250,1000];
const themes={
 'table-tennis':[['rally','ラリー職人'],['spin','回転の魔術師'],['smash','スマッシュ名人'],['champion','大会王者']],
 'homerun-sign':[['homerun','ホームラン打者'],['grandSlam','満塁の英雄'],['perfect','完全試合'],['comeback','逆転の主役'],['champion','大会優勝の英雄']],
 'pin-bowling':[['strike','ストライカー'],['success','レーンの達人']],
 'block-blast':[['lines','ライン職人'],['combo','連鎖の匠']],
 'sway-fruit':[['merge','合体航海士'],['watermelon','スイカ船長']],
 'suika':[['merge','果物合体の達人'],['fruit','大きな果物職人']],
 'crane-game':[['prize','景品コレクター'],['bridge','橋渡し名人'],['sweet','お菓子の達人']],
 'quarry-rush':[['race','サーキット王'],['escape','逃走の達人'],['mission','ミッション職人']],
 'demolition-master':[['collapse','連鎖解体師'],['salvage','回収の達人'],['building','解体王']],
 'miniature-city':[['building','街の設計者'],['house','住宅の設計者']],
 'smart-ball':[['hole','入賞の達人'],['gate','金の扉'],['combo','連続入賞王']],
 'collapse-tower':[['floor','天空の建築家'],['perfect','完璧な積み手']],
 'badminton':[['smash','スマッシュ名人'],['success','シャトルの達人']],
 'block-nuki-volley':[['smash','アタッカー'],['edge','ブロックアウト職人']],
 'tricky-free-kick':[['goal','ゴール職人'],['postIn','ポストイン名人'],['curve','曲線の魔術師']],
 '2048':[['merge','合体の匠'],['tile','大きなタイル']],
 'board-games':[['victory','盤上の達人'],['level','CPU攻略者']],
 'floppy-bird':[['pipe','すり抜けの達人'],['success','空の挑戦者']], 'floppy2048':[['merge','空の合体職人'],['success','数字の飛行士']],
 'tetris':[['lines','ライン消去職人'],['success','積み上げの達人']],
 'pacman':[['power','パワーの収集者'],['ghost','ゴーストハンター']], 'garden-gnome':[['boost','きのこジャンパー'],['success','遠投の達人']],
 'giri-slide':[['success','ギリギリの名手']], 'rope-rush':[['success','スイングの達人'],['hook','フック職人']],
 'eight-ball':[['pocket','ポケットの達人']], 'deep-clean':[['success','片付け名人']],
 'scrap-works':[['process','加工職人'],['order','依頼の達人']],
 'pitagora-factory':[['success','玉の帰還を導く者']],
 'deep-1000':[['mineral','地下の採掘者']], 'domino-workshop':[['success','完走の設計者'],['domino','ドミノ職人']],
 'gashan':[['process','リサイクル職人'],['order','注文の達人']]

};
function definitions(game,stats={}){
 const special=themes[game]||[['success','成功の達人']];
 const metrics=[['plays','挑戦者'],['moves','操作の達人'],...special];
 const out=[];
 for(const [metric,name] of metrics)for(let i=0;i<6;i++){
  const thresholds={tile:[32,128,512,2048,8192,32768],fruit:[2,4,6,8,10,11],level:[1,4,8,12,16,20],combo:[2,5,10,20,40,80]};const target=thresholds[metric]?.[i]??steps[i]*(metric==='moves'?20:1);
  out.push({id:metric+':'+i,metric,target,name:ranks[i]+'・'+name,hidden:false});
 }
 // The next cumulative title always opens after the previous one; it never ends at a fixed cap.
 for(const metric of ['plays','moves',...special.map(x=>x[0]).filter(k=>!['tile','fruit','level','combo'].includes(k))]){
  let target=metric==='moves'?40000:2000,stage=1;
  while(target<=(stats[metric]||0)&&Number.isSafeInteger(target*2)){out.push({id:metric+':endless:'+stage,metric,target,name:'無限'+stage+'・'+(metrics.find(x=>x[0]===metric)?.[1]||metric),hidden:false});target*=2;stage++;}
  out.push({id:metric+':endless:'+stage,metric,target,name:'無限'+stage+'・'+(metrics.find(x=>x[0]===metric)?.[1]||metric),hidden:false});
 }
 for(const [metric,name] of special)for(const [i,target] of [3,7,25].entries())out.push({id:'secret:'+metric+':'+i,metric,target,name:'秘伝'+(i+1)+'・'+name,hidden:true});
 return out;
}
const number=x=>Number.isSafeInteger(x)&&x>=0&&x<=Number.MAX_SAFE_INTEGER;
function parse(raw){
 if(raw===null||raw===undefined)return {version:1,stats:{},earned:{},favorite:null};
 const d=typeof raw==='string'?JSON.parse(raw):raw;
 if(!d||d.version!==1||!d.stats||!d.earned||Array.isArray(d.stats)||Array.isArray(d.earned))throw Error('称号セーブの形式が不正です');
 const stats=Object.create(null);for(const [k,v] of Object.entries(d.stats)){if(!/^[A-Za-z][\w-]{0,40}$/.test(k)||!number(v))throw Error('称号の記録値が不正です');stats[k]=v;}
 const earned=Object.create(null);for(const [k,v] of Object.entries(d.earned)){if(k.length>100||!number(v))throw Error('称号の獲得記録が不正です');earned[k]=v;}
 return {version:1,stats,earned,favorite:typeof d.favorite==='string'&&Object.hasOwn(earned,d.favorite)?d.favorite:null};
}
function create(game,data){let d=parse(data),allowed=false,started=false,checkpoint=null;const unlocks=[];
 function scan(){for(const title of definitions(game,d.stats))if((d.stats[title.metric]||0)>=title.target&&d.earned[title.id]===undefined){d.earned[title.id]=Date.now();unlocks.push(title);}}
 function add(metric,value,maximum=false){if(!allowed||!number(value)||!/^[A-Za-z][\w-]{0,40}$/.test(metric))return false;d.stats[metric]=maximum?Math.max(d.stats[metric]||0,value):Math.min(Number.MAX_SAFE_INTEGER,(d.stats[metric]||0)+value);scan();return true;}
 return {start(options={}){checkpoint=null;allowed=!options.ai&&!options.tutorial&&!options.assisted;started=allowed;if(allowed){checkpoint=parse(d);add('plays',1);}},block(){if(checkpoint){const favorite=d.favorite;d=parse(checkpoint);if(favorite&&Object.hasOwn(d.earned,favorite))d.favorite=favorite;checkpoint=null;unlocks.length=0;}allowed=started=false;},stop(){allowed=started=false;checkpoint=null;},get eligible(){return allowed&&started;},add,max:(metric,value)=>add(metric,value,true),finish(score,won){if(!allowed)return;add('score',Math.round(Math.max(0,score||0)),true);if(won){add('wins',1);add('streak',1);d.stats.bestStreak=Math.max(d.stats.bestStreak||0,d.stats.streak);}else d.stats.streak=0;allowed=started=false;checkpoint=null;},titles:()=>definitions(game,d.stats),drain:()=>unlocks.splice(0),favorite(id){if(id!==null&&!Object.hasOwn(d.earned,id))return false;d.favorite=id;return true;},snapshot:()=>parse(d),get stats(){return {...d.stats};}};
}
const api={create,parse,definitions};if(typeof module==='object'&&module.exports)module.exports=api;else root.MiniQualityCore=Object.freeze(api);
})(globalThis);
