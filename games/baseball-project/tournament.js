(function(root){'use strict';
const categories=[['少年野球',0],['中学野球',1],['高校野球',3],['大学野球',4],['プロ野球',6],['世界大会',7]].map(([name,level],id)=>({id,name,level}));
const trophyLoss=[7,9,11,13,15,18];
const ranks=[['ルーキー',0],['レギュラー',100],['主力',240],['オールスター',440],['エース',700],['レジェンド',1100]];
const stages=['地区予選','地区準決勝','地区決勝','全国1回戦','全国準々決勝','全国準決勝','全国決勝'];
const styles=[{name:'バランス型',desc:'球種と守備をバランスよく使う。',mods:{}},{name:'速球派',desc:'速球と高めのコースで勝負する。',mods:{speed:7,types:-1}},{name:'機動力型',desc:'足が速く、進塁が得意。',mods:{run:1.12,field:1.035}},{name:'変化球派',desc:'緩急と低めの変化球でタイミングを外す。',mods:{speed:-5,types:2}},{name:'守備型',desc:'捕球範囲と送球が強み。打力は控えめ。',mods:{field:1.09,arm:1.06,power:.94}},{name:'強打型',desc:'長打力が高いが、守備範囲はやや狭い。',mods:{power:1.10,field:.94}},{name:'総合型',desc:'カウントに応じて配球を変える強敵。',mods:{speed:3,power:1.035,field:1.035}}];
const missions=[{text:'2得点以上で勝つ',check:m=>m.runs>=2},{text:'1失点以内で勝つ',check:m=>m.against<=1},{text:'2点差以上で勝つ',check:m=>(m.finalRuns??m.runs)-(m.finalAgainst??m.against)>=2},{text:'3得点以上で勝つ',check:m=>m.runs>=3},{text:'無失点で勝つ',check:m=>m.against===0},{text:'ホームランを1本打って勝つ',check:m=>m.homeruns>=1},{text:'3得点以上で優勝する',check:m=>m.runs>=3}];
// Legacy scenarios remain only to account for old saved games; all new matches start at 0–0.
const situations=[
{id:'classic',name:'フルマッチ',desc:'1回表・0対0から開始。同点は延長戦。',inning:1,score:[0,0],outs:0,bases:[0,0,0],mission:0},
{id:'comeback',name:'逆転劇',desc:'2回表・2点ビハインド。逆転を狙え！',inning:2,score:[2,0],outs:0,bases:[0,0,0],mission:2},
{id:'loaded',name:'満塁の大チャンス',desc:'2回表・同点・1アウト満塁。走者をかえせ！',inning:2,score:[1,1],outs:1,bases:[1,1,1],mission:0},
{id:'clutch',name:'土壇場の一打',desc:'3回表・1点ビハインド・2アウト二塁。一本で追いつけ！',inning:3,score:[2,1],outs:2,bases:[0,1,0],mission:5},
{id:'defend',name:'逃げ切り勝負',desc:'3回表・2点リード。追加点を取り、リードを守れ！',inning:3,score:[1,3],outs:0,bases:[0,0,0],mission:1},
{id:'duel',name:'投手戦',desc:'2回表・0対0。最少失点で勝ち切れ！',inning:2,score:[0,0],outs:0,bases:[0,0,0],mission:4},
{id:'rally',name:'連打で逆転',desc:'2回表・1点ビハインド・無死一、二塁。つなぐ野球！',inning:2,score:[1,0],outs:0,bases:[1,1,0],mission:3},
{id:'pressure',name:'ヒリヒリ同点勝負',desc:'3回表・2対2・1アウト三塁。勝ち越しを狙え！',inning:3,score:[2,2],outs:1,bases:[0,0,1],mission:0},
{id:'fight',name:'最後の反撃',desc:'3回表・2点ビハインド・無死一塁。長打で流れを変えろ！',inning:3,score:[3,1],outs:0,bases:[1,0,0],mission:5},
{id:'extra',name:'延長級の緊張感',desc:'2回表・3対3。打ち合いを制して勝て！',inning:2,score:[3,3],outs:0,bases:[0,0,0],mission:3}
];
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const venueSlots=Array.from({length:9},(_,i)=>i);
function legacyVenueOrder(token){let seed=0;for(let c of String(token))seed=(Math.imul(seed,31)+c.charCodeAt(0))>>>0;return venueSlots.map(i=>(seed+(i*4))%9)}
function validVenueOrder(a){return Array.isArray(a)&&a.length===9&&new Set(a).size===9&&a.every(v=>Number.isInteger(v)&&v>=0&&v<9)}
function makePlan(category,legacyRound=-1){let styleOrder=shuffle(styles.map((_,i)=>i)),opponents=shuffle(Array.from({length:8},(_,i)=>i)),missionOrder=shuffle([0,1,2,3,4,5]);missionOrder.push(6);return stages.map((_,i)=>i<=legacyRound?{id:'classic',style:i,opponent:(i*3+category)%8,mission:i}:{id:'classic',style:styleOrder[i],opponent:opponents[i],mission:missionOrder[i]})}
function validPlan(p){return Array.isArray(p)&&p.length===7&&p.every(x=>x&&situations.some(s=>s.id===x.id)&&Number.isInteger(x.style)&&!!styles[x.style]&&Number.isInteger(x.opponent)&&x.opponent>=0&&x.opponent<8&&Number.isInteger(x.mission)&&!!missions[x.mission])}
const regions=['北海','青葉','東都','海風','中京','近畿','瀬戸','南海'];
function fresh(){return {version:1,current:null,champions:[],rating:0,peakRating:0,streak:0,bestStreak:0,records:categories.map(c=>({category:c.id,wins:0,losses:0,runs:0,homeruns:0,titles:0}))};}
function create(raw){let s=raw?(typeof raw==='string'?JSON.parse(raw):raw):fresh();if(s.version!==1||!Array.isArray(s.records)||s.records.length!==6||!Array.isArray(s.champions)||s.current&&(!Number.isInteger(s.current.category)||!categories[s.current.category]||!Number.isInteger(s.current.round)||s.current.round<0||s.current.round>6))throw Error('大会セーブ');for(let i=0;i<6;i++){const r=s.records[i];if(!r||r.category!==i||['wins','losses','runs','homeruns','titles'].some(k=>!Number.isSafeInteger(r[k])||r[k]<0))throw Error('大会記録値');}if(s.champions.length>100)throw Error('優勝履歴');s=JSON.parse(JSON.stringify(s));
const whole=v=>Number.isSafeInteger(v)&&v>=0?v:0;
if(!Number.isSafeInteger(s.rating)||s.rating<0)s.rating=Math.max(0,s.records.reduce((n,r)=>n+r.wins*18+r.titles*35-r.losses*7,0));s.peakRating=Math.max(whole(s.peakRating),s.rating);s.streak=whole(s.streak);s.bestStreak=Math.max(whole(s.bestStreak),s.streak);if(s.current){s.current.defeats=Math.min(3,whole(s.current.defeats));if(!validPlan(s.current.plan))s.current.plan=makePlan(s.current.category,s.current.round);if(!validVenueOrder(s.current.venueOrder))s.current.venueOrder=legacyVenueOrder(s.current.id);}
function rank(){let i=ranks.length-1;while(i>0&&s.rating<ranks[i][1])i--;let current=ranks[i],next=ranks[i+1];return {name:current[0],index:i,points:s.rating,trophies:s.rating,peak:s.peakRating,next:next?.[0]??null,needed:next?next[1]-s.rating:0,progress:next?(s.rating-current[1])/(next[1]-current[1]):1}}
return {get state(){return s;},rank,begin(category){if(!categories[category])throw Error('大会区分');s.current={category,round:0,id:Date.now().toString(36)+'-'+category,finished:false,defeats:0,plan:makePlan(category),venueOrder:shuffle(venueSlots)};},info(){const c=s.current;if(!c)return null;const spec=categories[c.category],p=c.plan[c.round],situation=situations[0];return {...spec,token:c.id,round:c.round,stage:c.round<3?'地方大会':'全国大会',label:c.round===6&&c.category===2?'甲子園決勝':stages[c.round],opponent:regions[p.opponent]+(c.category===0?'ジュニア':c.category===1?'中学':c.category===2?'高校':c.category===3?'大学':c.category===4?'クラブ':'代表'),remaining:7-c.round,venueSlot:c.venueOrder[Math.min(8,c.round+c.defeats)],defeats:c.defeats,lives:Math.max(0,3-c.defeats),style:styles[p.style],styleId:p.style,mission:missions[p.mission].text,situation,legacyScenarioId:p.id};},submit({won,runs,homeruns,against=0,scenarioId=null}){const c=s.current;if(!c||c.finished)return false;const r=s.records[c.category],before=s.rating,oldRankInfo=rank(),oldRank=oldRankInfo.name,round=c.round,plan=c.plan[round],scenario= scenarioId===plan.id?situations.find(s=>s.id===plan.id):situations[0],mission=missions[plan.mission],scored=Math.max(0,runs-scenario.score[1]),allowed=Math.max(0,against-scenario.score[0]),completed=!!won&&mission.check({runs:scored,homeruns,against:allowed,finalRuns:runs,finalAgainst:against});r.wins+=won?1:0;r.losses+=won?0:1;r.runs+=Math.max(0,scored|0);r.homeruns+=Math.max(0,homeruns|0);
if(won){s.streak++;s.bestStreak=Math.max(s.bestStreak,s.streak)}else{s.streak=0;c.defeats++}
let champion=won&&round===6,streakBonus=won?Math.min(10,Math.max(0,s.streak-1)*2):0,missionBonus=completed?8:0,titleBonus=champion?35:0,delta=won?18+streakBonus+missionBonus+titleBonus:-trophyLoss[oldRankInfo.index];
s.rating=Math.max(0,s.rating+delta);s.peakRating=Math.max(s.rating,s.peakRating);
if(!won){if(c.defeats>=3)c.finished=true;}else if(champion){r.titles++;s.champions.push({category:c.category,title:categories[c.category].name,at:Date.now()});s.champions=s.champions.slice(-100);c.finished=true;}else c.round++;
s.lastReward={before,points:s.rating,delta:s.rating-before,streak:s.streak,streakBonus,missionBonus,titleBonus,completed,mission:mission.text,oldRank,oldRankIndex:oldRankInfo.index,oldProgress:oldRankInfo.progress,rank:rank().name,rankIndex:rank().index,defeats:c.defeats,lives:Math.max(0,3-c.defeats),champion,finished:c.finished,round:c.round};return true;},snapshot:()=>JSON.parse(JSON.stringify(s))};}
const api={create,categories,stages};if(typeof module==='object'&&module.exports)module.exports=api;else root.BaseballTournament=Object.freeze(api);
})(globalThis);
