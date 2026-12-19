(function(root){'use strict';
const styles=['攻撃型','カットマン','守備型','回転特化型','速攻型','戦術型','オールラウンド型'];
const countries=['日本','中国','韓国','台湾','ドイツ','スウェーデン','フランス','ブラジル','インド','エジプト','米国','カナダ'];
const first=['蒼','蓮','悠','凛','Alex','Chen','Kim','Lin','Erik','Noah','Ravi','Luca'],last=['Aoki','Sato','Lee','Wang','Lind','Martin','Silva','Singh','Ali','Meyer','Park','Lin'];
const calendar=Array.from({length:13},(_,i)=>({id:i,week:1+i*4,name:i===12?'世界選手権':i%4===3?'国際オープン':i%4===2?'全国選手権':i%4===1?'国内オープン':'地方チャレンジ',tier:i===12?3:i%4===3?2:i%4===2?1:0,points:[120,300,800,1800][i===12?3:i%4===3?2:i%4===2?1:0]}));
const jpSurnames=['佐藤','鈴木','高橋','田中','伊藤','渡辺','山本','中村','小林','加藤','吉田','山田','松本','井上','木村','林','清水','山口','森','池田','橋本','石川','前田','藤田'];const jpGiven=['悠真','蓮','颯太','大翔','湊','蒼空','樹','陽斗','陸','健太','直樹','拓海','海斗','翔太','亮','優斗','陽向','悠人','航','駿','大輝','瑛太','律','和真'];function roster(){return Array.from({length:300},(_,i)=>({id:i,name:i===0?'あなた':countries[i%12]==='日本'?jpSurnames[(i/12-1)%24]+' '+jpGiven[((i/12-1)*7)%24]:first[i%12]+' '+last[Math.floor(i/12)%12]+' '+i,country:i===0?'日本':countries[i%12],style:i%7,skill:i===0?48:38+(i*37%60),reaction:.10+(i*13%16)/100,weak:i%3-1,tech:i%4,rival:i===0?1:((i+16)%299)+1,elo:i===0?1000:950+(i*41%650),wins:0,losses:0,titles:0,results:[]}));}
const milestones=[[1,"世界王者"],[3,"王座挑戦者"],[10,"世界トップ10"],[50,"世界の強豪"],[100,"国際選手"],[200,"注目選手"],[300,"新人"]];
const titleFor=rank=>milestones.find(([limit])=>rank<=limit)?.[1]||"新人";
const nextMilestone=rank=>milestones.filter(([limit])=>limit<rank).at(-1)||null;
const honorsDefault=()=>({firstMatches:0,firstSeason:0,firstWeek:0,bestDefense:0,defenseStreak:0,totalDefenses:0,reigns:0,legacyChampion:false});
function fresh(){return {version:3,season:1,week:1,rng:39273,players:roster(),event:null,match:null,history:[],meetings:[],bestRank:276,champions:[],honors:honorsDefault()};}
function load(raw){if(!raw)return fresh();const d=typeof raw==='string'?JSON.parse(raw):raw;if(d.version!==3||!Number.isSafeInteger(d.season)||d.season<1||!Number.isSafeInteger(d.week)||d.week<1||!Array.isArray(d.players)||d.players.length!==300||!Number.isSafeInteger(d.rng))throw Error('ツアー保存形式');for(let i=0;i<300;i++){const p=d.players[i];if(p.id!==i||!Number.isFinite(p.elo)||!Array.isArray(p.results)||p.results.length>100||p.results.some(x=>!Number.isFinite(x.points)||x.points<0||!Number.isSafeInteger(x.week)))throw Error('ランキング保存値');}if(!Array.isArray(d.history)||d.history.length>120||!Array.isArray(d.meetings)||d.meetings.length>200||!Array.isArray(d.champions)||d.champions.length>100)throw Error('ツアー履歴');if(d.event){const e=d.event;if(!['groups','knockout','repechage','title','defense'].includes(e.phase)||!Number.isInteger(e.opponent)||e.opponent<1||e.opponent>299||!Array.isArray(e.groups)||e.groups.length!==4||e.groups.some(g=>!Array.isArray(g)||g.length!==4||g.some(id=>!Number.isInteger(id)||id<0||id>299))||!Array.isArray(e.bracket)||!Array.isArray(e.played))throw Error('大会保存値');}const saved=JSON.parse(JSON.stringify(d));const h=honorsDefault();for(const key of Object.keys(h)){const n=saved.honors?.[key];if(key==='legacyChampion')h[key]=n===true||(!saved.honors&&saved.bestRank===1);else if(Number.isSafeInteger(n)&&n>=0)h[key]=n;}saved.honors=h;return saved;}
function create(raw){let s=load(raw);
const random=()=>{let x=s.rng|0;x^=x<<13;x^=x>>>17;x^=x<<5;s.rng=x>>>0;return s.rng/4294967296;};
const points=p=>p.results.filter(x=>s.week-x.week<52).reduce((a,b)=>a+b.points,0);
const ranking=()=>s.players.slice().sort((a,b)=>b.elo-a.elo||points(b)-points(a)||a.id-b.id);
const rank=()=>ranking().findIndex(p=>p.id===0)+1;
function award(id,n){if(n>0)s.players[id].results.push({week:s.week,points:Math.round(n)});s.players[id].results=s.players[id].results.filter(x=>s.week-x.week<52).slice(-60);}
function result(a,b,winner){const p=s.players[a],q=s.players[b],won=winner===a;p.wins+=won?1:0;p.losses+=won?0:1;q.wins+=won?0:1;q.losses+=won?1:0;const expected=1/(1+10**((q.elo-p.elo)/400)),delta=18*((won?1:0)-expected);p.elo+=delta;q.elo-=delta;return winner;}
function cpu(a,b){const p=s.players[a],q=s.players[b],strength=(p.skill-q.skill)/65+(p.elo-q.elo)/650+(p.style===(q.style+1)%7?.13:0);return result(a,b,random()<1/(1+Math.exp(-strength))?a:b);}
function shuffle(values){for(let i=values.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[values[i],values[j]]=[values[j],values[i]];}return values;}
function background(){
 const entrants=shuffle(s.players.slice(1).map(p=>p.id));
 for(let at=0;at<entrants.length;at+=16){let field=entrants.slice(at,at+16),round=0;while(field.length>1){const next=[];for(let i=0;i<field.length;i+=2){if(field[i+1]===undefined){next.push(field[i]);continue;}const winner=cpu(field[i],field[i+1]);award(winner,15*(round+1));next.push(winner);}field=next;round++;}if(field.length){award(field[0],60);s.players[field[0]].titles++;}}
 for(const p of s.players)p.results=p.results.filter(x=>s.week-x.week<52);
}
function advance(week){const old=Math.floor((s.week-1)/52);s.week=week;const season=Math.floor((week-1)/52);if(season>old){const champion=ranking()[0];s.champions.push({season:old+1,id:champion.id,name:champion.name});s.champions=s.champions.slice(-100);}s.season=season+1;}
function nextEvent(){const pos=(s.week-1)%52;return calendar.find(e=>e.week>=pos+1)||calendar[0];}
function eligible(e){return e.tier<2||rank()<=(e.tier===3?10:100);}
function choose(id){if(s.event)return s.event;const order=ranking(),currentRank=rank();if(currentRank<=3){const defense=currentRank===1,opponent=defense?order[1+Math.floor(random()*4)].id:order[0].id;s.event={id:-1,name:defense?'世界王座防衛戦':'世界王座挑戦戦',tier:3,points:1800,phase:defense?'defense':'title',groups:[[0,opponent,1,2],[1,2,3,4],[5,6,7,8],[9,10,11,12]],groupWins:{},played:[],round:0,wins:0,losses:0,bracket:[],opponent,rival:opponent};return s.event;}let e=calendar.find(e=>e.id===id)||nextEvent();if(!eligible(e))return null;const cycle=Math.floor((s.week-1)/52),date=cycle*52+e.week;advance(date<s.week?date+52:date);
 // Seed each new tournament near the player's current rank, with a stronger
 // field in higher-tier events. The saved field of an in-progress event is unchanged.
 const orderedOpponents=ranking().filter(p=>p.id!==0),poolSize=[58,54,44,36][e.tier];
 const center=rank()-[0,18,36,64][e.tier],start=Math.max(0,Math.min(orderedOpponents.length-poolSize,Math.round(center-1-poolSize/2)));
 const rival=orderedOpponents[Math.max(0,currentRank-2)].id;const pool=currentRank<=10?orderedOpponents.slice(0,24):orderedOpponents.slice(start,start+poolSize);const field=[0,rival,...shuffle(pool.filter(p=>p.id!==rival)).slice(0,14).map(p=>p.id)];
 // Four seeded groups, and only results from actual played/simulated matches determine qualification.
 const positions=new Map(ranking().map((p,i)=>[p.id,i]));
 const ordered=field.slice().sort((a,b)=>positions.get(a)-positions.get(b));
 const groups=Array.from({length:4},()=>[]);ordered.forEach((id,i)=>{const row=Math.floor(i/4),g=row%2?3-i%4:i%4;groups[g].push(id);});
 const playerGroup=groups.findIndex(g=>g.includes(0));[groups[0],groups[playerGroup]]=[groups[playerGroup],groups[0]];
 if(!groups[0].includes(rival)){const gi=groups.findIndex(g=>g.includes(rival)),ri=groups[gi].indexOf(rival),pi=groups[0].findIndex(id=>id!==0);[groups[gi][ri],groups[0][pi]]=[groups[0][pi],groups[gi][ri]];}
 groups[0]=[0,rival,...groups[0].filter(id=>id!==0&&id!==rival)];
 s.event={rival,id:e.id,name:e.name,tier:e.tier,points:e.points,phase:'groups',groups,groupWins:Object.fromEntries(field.map(id=>[id,0])),played:[],round:0,wins:0,losses:0,bracket:[],opponent:groups[0].find(id=>id!==0),seeded:rank()<=8};return s.event;
}
function close(won){const e=s.event;if(!e)return;const reward=won?e.points:Math.round(e.points*Math.min(.35,.06*e.wins));award(0,reward);if(won)s.players[0].titles++;
 s.history.push({season:s.season,week:s.week,event:e.name,won,wins:e.wins,losses:e.losses,points:reward});s.history=s.history.slice(-120);
 advance(s.week+4);background();
 s.event=null;s.match=null;
}
function playoff(bracket){const e=s.event;e.phase='knockout';e.bracket=bracket;e.round=0;const at=bracket.indexOf(0);if(at<0){close(false);return;}if(at%2){[bracket[at],bracket[at-1]]=[bracket[at-1],bracket[at]];}e.opponent=bracket[bracket.indexOf(0)^1];}
function qualify(){const e=s.event;
 for(let g=0;g<4;g++){const group=e.groups[g];for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)if(group[i]!==0&&group[j]!==0)e.groupWins[cpu(group[i],group[j])]++;}
 const sorted=e.groups.map(g=>g.slice().sort((a,b)=>e.groupWins[b]-e.groupWins[a]||s.players[b].elo-s.players[a].elo));const place=sorted[0].indexOf(0);
 if(place===3){close(false);return;}
 // Group winners receive a seeded bye. Seconds and thirds earn their quarterfinal place on court.
 const pairs=sorted.map((g,i)=>[g[1],sorted[(i+1)%4][2]]),revival=[];let rival=null;
 for(const pair of pairs){if(pair.includes(0)){rival=pair.find(id=>id!==0);revival.push(0);}else revival.push(cpu(...pair));}
 const bracket=sorted.flatMap((g,i)=>[g[0],revival[i]]);
 if(place===0)playoff(bracket);else{e.phase='repechage';e.bracket=bracket;e.opponent=rival;}

}
function submit(won){const e=s.event;if(!e)return false;const oldRank=rank(),oldPhase=e.phase;const opponent=e.opponent;result(0,opponent,won?0:opponent);e.wins+=won?1:0;e.losses+=won?0:1;
 s.meetings.push({season:s.season,week:s.week,opponent,won});s.meetings=s.meetings.slice(-200);s.match=null;
 if(oldPhase==='title'||oldPhase==='defense'){close(won);const top=Math.max(...s.players.slice(1).map(p=>p.elo));if(won)s.players[0].elo=Math.max(s.players[0].elo,top+.1);else if(oldPhase==='defense')s.players[opponent].elo=Math.max(s.players[opponent].elo,top,s.players[0].elo)+.1;}
 else if(e.phase==='groups'){e.groupWins[won?0:opponent]++;e.played.push(opponent);const next=e.groups[0].find(id=>id!==0&&!e.played.includes(id));if(next!==undefined)e.opponent=next;else qualify();}
 else if(e.phase==='repechage'){if(won)playoff(e.bracket);else close(false);}
 else if(!won)close(false);
 else {const winners=[];for(let i=0;i<e.bracket.length;i+=2){const a=e.bracket[i],b=e.bracket[i+1];winners.push(a===0||b===0?0:cpu(a,b));}if(winners.length===1)close(true);else {e.bracket=winners;e.round++;e.opponent=winners[winners.indexOf(0)^1];}}
 // A reigning champion who wins must remain #1, even when a legacy
 // tournament closes and the background simulation updates every CPU.
 if(oldRank===1&&won){const top=Math.max(...s.players.slice(1).map(p=>p.elo));s.players[0].elo=Math.max(s.players[0].elo,top+.1);}
 const h=s.honors;let newRank=rank();
 // Only the real title match awards a new world crown.
 if(newRank===1&&oldRank!==1&&!(oldPhase==='title'&&won)){s.players[0].elo=Math.max(...s.players.slice(1).map(p=>p.elo))-.01;newRank=rank();}
 if(newRank===1&&won&&(oldPhase==='title'||oldPhase==='defense'||oldRank===1)){
  if(!h.firstMatches){h.firstMatches=s.players[0].wins+s.players[0].losses;h.firstSeason=s.season;h.firstWeek=s.week;}
  if(oldPhase==='title'){h.reigns++;h.defenseStreak=0;}
  else if(oldPhase==='defense'){h.totalDefenses++;h.defenseStreak++;h.bestDefense=Math.max(h.bestDefense,h.defenseStreak);}
 }
 if(newRank!==1)h.defenseStreak=0;
 s.bestRank=Math.min(s.bestRank,newRank);
 return true;
}
function ensure(){if(!s.event){let e=nextEvent();if(!eligible(e)){const pos=(s.week-1)%52;e=calendar.find(c=>c.week>=pos+1&&eligible(c))||calendar.find(eligible);}choose(e.id);}return s.event;}
function profile(){
 const e=ensure(),p=s.players[e.opponent],orders=ranking(),playerRank=orders.findIndex(q=>q.id===0)+1,opponentRank=orders.findIndex(q=>q.id===p.id)+1;
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n)),playerProgress=(300-playerRank)/299,opponentProgress=(300-opponentRank)/299;
 // Continuous, rank-weighted progression; skill/style add modest differences
 // without making early matches randomly jump to world-champion difficulty.
 const strength=clamp(.12+.62*playerProgress+.22*opponentProgress+.035*clamp((p.skill-38)/59,0,1)+e.tier*.012,.12,1);
 const level=strength<.39?0:strength<.72?1:2;
 return {id:p.id,name:p.name,opponent:p.name,city:p.country,style:styles[p.style],styleId:p.style,level,goal:e.tier>=2?3:e.tier===1?2:1,rank:opponentRank,playerRank,strength,
  move:1,react:1,moveSpeed:9.4+10.9*strength,depthSpeed:11.9+11.5*strength,reactionDelay:.075-.061*strength,visionLag:.034-.028*strength,
  visionError:.019-.017*strength,visionHz:100+80*strength,
  attack:[.90,.20,.18,.65,.88,.55,.60][p.style],speed:6.1+7.1*strength,weak:p.weak,tech:p.tech};
}
return {get state(){return s},ranking,rank,points,choose,ensure,submit,profile,eligible,calendar,checkpoint(d){s.match=d?JSON.parse(JSON.stringify(d)):null;},snapshot:()=>load(s)};
}
// This brain accepts delayed, post-impact observations only. No player input or hidden future path.
function brain(profile){let seen=0,last=null,repeat=0;return {observe(observation){if(!observation||![observation.x,observation.vx,observation.spin].every(Number.isFinite))return;const lane=observation.x<-.23?-1:observation.x>.23?1:0;repeat=last===lane?Math.min(8,repeat+1):0;last=lane;seen++;},aimBias(){return seen>=3?last*.035*repeat:0;},accuracy(x,pressure){return .025+pressure*.22+(Math.abs(x-profile.weak*.45)<.25?.09:0)-Math.min(.04,repeat*.006);},get observations(){return seen;}};}
function solveWorldServe(sx,sy,pace=0,side=1){
 const dir=side===0?-1:1,dt=1/240,decay=Math.exp(-dt*.12),targetX=sy===0?0:Math.sign(sy)*.20;
 let best=null;
 const bias=-sy*dir*.022*1.08;
 for(let speed=2.7;speed<=6.5;speed+=.20)for(let vy=-3.5;vy<=1.5;vy+=.20){
  for(const offset of sy===0?[0]:[-.65,-.24,.17,.58]){
   const vx=bias+offset;
   let X=0,Y=.43,Z=-dir*1.48,U=vx,V=vy,W=dir*speed,A=sx,B=sy,n=0,first=0,netY=0,peak=.43;
   for(let i=0;i<400;i++){
    const oldY=Y,oldZ=Z,ax=B*W*.022,ay=-A*W*.022,az=(A*V-B*U)*.022;
    U+=ax*dt;V+=(ay-9.8)*dt;W+=az*dt;X+=U*dt;Y+=V*dt;Z+=W*dt;A*=decay;B*=decay;peak=Math.max(peak,Y);
    if(oldZ*Z<=0&&oldZ!==Z){netY=oldY+(Y-oldY)*oldZ/(oldZ-Z);if(netY<.225||netY>.80||Math.abs(X)>.78)break;}
    if(oldY>=.035&&Y<.035){
     if(Math.abs(X)>.69||Math.abs(Z)>1.29||Math.sign(Z)!==(n===0?-dir:dir))break;
     n++;if(n===1)first=Z;
     Y=.035;V=-V*.75;W+=Math.sign(W)*Math.max(-.65,Math.min(.65,A*Math.sign(W)*.022));U+=B*Math.sign(W)*.012;
     if(n===2){const apex=.035+V*V/19.6;if(netY>=.225&&apex>=.12&&apex<=.63){
      const cost=Math.abs(Math.abs(Z)-(.85+.12*pace))*2+Math.abs(Math.abs(first)-.65)*.65+Math.abs(apex-.28)*2.0+Math.abs(X-targetX)*1.75+Math.abs(netY-.30)*3.6+Math.max(0,peak-.65)*2+Math.abs(speed-(5.1+1.15*pace))*.60;
      if(!best||cost<best.cost)best={u:[vx,vy,dir*speed],cost,first,landing:Z,x:X,apex,netY,peak};
     }break;}
    }
    if(Y<-.28||Math.abs(Z)>2.3||Math.abs(X)>1.35)break;
   }
  }
 }
 return best;
}

// Spin ramp separate from defensive rank. The initial 276th-ranked player
// sees modest spin; top-ranked opponents can use genuinely heavy mixed spin.
function spinProgress(strength){return Math.pow(Math.max(0,Math.min(1,(strength-.12)/.88)),1.30);}
const spinKinds=['flat','top','back','side','topside','backside'];
function spinKind(style,random=Math.random,serving=false){
 const weights=serving?[.12,.19,.20,.19,.17,.13]:[.12,.26,.18,.15,.17,.12];
 const bias=[1,2,0,3,1,5,4][style];
 if(bias!==undefined)weights[bias]+=.23;
 if(style===1)weights[5]+=.13;
 if(style===3){weights[4]+=.16;weights[5]+=.13;}
 let x=random()*weights.reduce((a,b)=>a+b,0);
 for(let i=0;i<weights.length;i++){x-=weights[i];if(x<0)return spinKinds[i];}
 return 'backside';
}
function spinVector(kind,strength,sign=1,variation=1,serving=false){
 const g=spinProgress(strength),k=serving?1.12:1;
 const values=kind==='flat'?[2+3*g,0]:kind==='top'?[13+137*g,0]:kind==='back'?[-(14+108*g),0]:kind==='side'?[0,17+139*g]:kind==='topside'?[11+107*g,12+101*g]:[-(12+99*g),12+84*g];
 return [values[0]*k*variation,values[1]*k*variation*sign];
}
const worldServeCache=new Map();
function worldServe(profile,random=Math.random){
 const s=profile.strength,style=profile.styleId,sign=random()<.5?-1:1,kind=spinKind(style,random,true);
 const nominal=spinVector(kind,s,sign,1,true);
 // Reduce both components together so the selected rotation does not silently
 // turn into a completely different serve if a heavy mixed serve is unsafe.
 const candidates=[nominal,...[.85,.70,.55,.40,.25].map(f=>nominal.map(x=>x*f)),[0,0]];
 for(const raw of candidates){
  const sx=Math.round(raw[0]),sy=Math.round(raw[1]);
  const pace=Math.round(s*4)/4,key=sx+':'+Math.abs(sy)+':'+pace;let plan=worldServeCache.get(key);
  if(plan===undefined){plan=solveWorldServe(sx,Math.abs(sy),pace);worldServeCache.set(key,plan);if(worldServeCache.size>64)worldServeCache.delete(worldServeCache.keys().next().value);}
  if(plan)return {u:[plan.u[0]*(sy<0?-1:1),plan.u[1],plan.u[2]],sx,sy,kind};
 }
 return null;
}

const api={create,load,fresh,styles,calendar,milestones,titleFor,nextMilestone,brain,worldServe,spinProgress,spinKind,spinVector};if(typeof module==='object'&&module.exports)module.exports=api;else root.TableCareer=Object.freeze(api);
})(globalThis);
