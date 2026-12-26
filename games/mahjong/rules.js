'use strict';
// 0..26 = 1-9m, 1-9p, 1-9s. 27..33 = East, South, West, North, white, green, red.
const Riichi = (() => {
  const kinds = Array.from({length:34}, (_,i)=>i);
  const winds = '東南西北白發中';
  const name = t => t>=27 ? winds[t-27] : (1+t%9)+'萬筒索'[Math.floor(t/9)];
  const edge = t => t>=27 || t%9===0 || t%9===8;
  const orphans = kinds.filter(edge);
  const dora = t => t>=31 ? 31+(t-30)%3 : t>=27 ? 27+(t-26)%4 : t%9===8 ? t-8 : t+1;
  const closed = melds => melds.every(m=>m.type==='ankan');
  const counts = tiles => {
    const c = Array(34).fill(0);
    for(const t of tiles)c[t]++;
    return c;
  };
  const allTiles = (hand,melds) => hand.concat(melds.flatMap(m=>m.tiles));

  // Enumerate each decomposition, retaining the position of the winning tile for fu.
  function shapes(hand,n=0){
    const c=counts(hand), out=[], groups=[];
    if(hand.length!==14-3*n || c.some(v=>v>4))return out;
    if(!n){
      if(c.filter(v=>v===2).length===7)out.push({special:'pairs'});
      if(orphans.every(t=>c[t]) && orphans.some(t=>c[t]===2))out.push({special:'orphans'});
    }
    function split(pair,t){
      while(t<34&&!c[t])t++;
      if(t===34){out.push({pair,groups:groups.slice()});return;}
      if(c[t]>=3){
        c[t]-=3; groups.push({t,seq:false}); split(pair,t); groups.pop(); c[t]+=3;
      }
      if(t<27 && t%9<7 && c[t+1] && c[t+2]){
        c[t]--;c[t+1]--;c[t+2]--; groups.push({t,seq:true});
        split(pair,t); groups.pop(); c[t]++;c[t+1]++;c[t+2]++;
      }
    }
    for(let t=0;t<34;t++)if(c[t]>=2){
      c[t]-=2;split(t,0);c[t]+=2;
    }
    return out;
  }
  function waits(hand,melds=[]){
    const seen=counts(allTiles(hand,melds));
    return kinds.filter(t=>seen[t]<4&&shapes(hand.concat(t),melds.length).length);
  }

  // All nondominated suit partitions: [complete sets, two-tile blocks, reserved pair].
  const cache=new Map();
  function parts(c,honors){
    const key=(honors?'z':'s')+c.join('');
    if(cache.has(key))return cache.get(key);
    const t=c.findIndex(Boolean);
    if(t<0)return [[0,0,0]];
    const best=new Map();
    function take(indices,m,b,p){
      for(const j of indices)c[j]--;
      for(const [x,y,z] of parts(c,honors)){
        if(p+z>1)continue;
        const k=(m+x)*2+p+z, old=best.get(k);
        if(!old||old[1]<b+y)best.set(k,[m+x,b+y,p+z]);
      }
      for(const j of indices)c[j]++;
    }
    take([t],0,0,0);
    if(c[t]>=3)take([t,t,t],1,0,0);
    if(c[t]>=2){take([t,t],0,1,0);take([t,t],0,0,1);}
    if(!honors){
      if(c[t+1]&&c[t+2])take([t,t+1,t+2],1,0,0);
      if(c[t+1])take([t,t+1],0,1,0);
      if(c[t+2])take([t,t+2],0,1,0);
    }
    if(cache.size>18000)cache.clear();
    const result=[...best.values()];
    cache.set(key,result);
    return result;
  }
  function shanten(hand,n=0){
    const c=counts(hand);
    let min=8;
    if(!n){
      min=Math.min(6-c.filter(v=>v>=2).length+Math.max(0,7-c.filter(Boolean).length),
        13-orphans.filter(t=>c[t]).length-Number(orphans.some(t=>c[t]>=2)));
    }
    const suits=[0,9,18,27].map(i=>parts(c.slice(i,i+9),i===27));
    function combine(i,m,b,p){
      if(i===4){min=Math.min(min,8-m*2-Math.min(4-m,b)-p);return;}
      for(const [x,y,z] of suits[i])if(p+z<=1)combine(i+1,m+x,b+y,p+z);
    }
    combine(0,n,0,0);
    return min;
  }
  function price(fu,han,yakuman=0){
    if(yakuman)return [8000*yakuman,(yakuman>1?yakuman+'倍':'')+'役満'];
    if(han>=13)return [8000,'数え役満'];
    if(han>=11)return [6000,'三倍満'];
    if(han>=8)return [4000,'倍満'];
    if(han>=6)return [3000,'跳満'];
    const base=fu*2**(han+2);
    return han>=5||base>=2000 ? [2000,'満貫'] : [base,''];
  }
  function score(hand,melds,win,ctx={}){
    const {seat=27,round=27,tsumo=false,reach=0,ippatsu=false,last=false,rinshan=false,
      rob=false,first=false,indicators=[],ura=[]}=ctx;
    const tiles=allTiles(hand,melds), c=counts(tiles), menzen=closed(melds);
    if(c.some(v=>v>4))return null;
    const value=t=>Number(t===seat)+Number(t===round)+Number(t>=31);
    const oneSuit=new Set(tiles.filter(t=>t<27).map(t=>Math.floor(t/9))).size===1;
    const honors=tiles.some(t=>t>=27);
    const fixed=melds.map(m=>({t:m.t,seq:m.type==='chi',open:m.type!=='ankan',kan:m.tiles.length===4}));
    let best=null;
    for(const {pair,groups=[],special} of shapes(hand,melds.length)){
      const positions=special||pair===win?[-1]:[];
      groups.forEach(({t,seq},i)=>{if(t===win||seq&&win>t&&win<=t+2)positions.push(i);});
      for(const pos of positions){
        const sets=groups.map((g,i)=>({...g,open:!tsumo&&i===pos})).concat(fixed);
        const seq=sets.filter(g=>g.seq).map(g=>g.t), trips=sets.filter(g=>!g.seq);
        const trip=trips.map(g=>g.t), hidden=trips.filter(g=>!g.open).length;
        const dragons=trip.filter(t=>t>=31).length, wind=trip.filter(t=>t>=27&&t<31).length;
        const kans=trips.filter(g=>g.kan).length;
        const max=[], y=[];
        let fu=20;
        if(first&&tsumo)max.push(seat===27?'天和':'地和');
        if(special==='orphans')max.push('国士無双');
        if(dragons===3)max.push('大三元');
        if(hidden===4)max.push('四暗刻');
        if(wind===4)max.push('大四喜');
        if(wind===3&&pair>=27&&pair<31)max.push('小四喜');
        if(kans===4)max.push('四槓子');
        if(tiles.every(t=>t>=27))max.push('字一色');
        if(tiles.every(t=>t<27&&edge(t)))max.push('清老頭');
        if(tiles.every(t=>[19,20,21,23,25,32].includes(t)))max.push('緑一色');
        if(!melds.length&&oneSuit&&!honors&&[0,9,18].some(b=>[3,1,1,1,1,1,1,1,3].every((v,i)=>c[b+i]>=v)))max.push('九蓮宝燈');
        const add=(label,n=1)=>y.push([label,n]);
        if(max.length){
          max.forEach(label=>add(label,13));fu=0;
        }else{
          if(menzen&&reach){add(reach===2?'ダブル立直':'立直',reach);if(ippatsu)add('一発');}
          if(menzen&&tsumo)add('門前清自摸和');
          if(rinshan)add('嶺上開花');
          if(rob)add('槍槓');
          if(last&&!rinshan&&!rob)add(tsumo?'海底摸月':'河底撈魚');
          if(tiles.every(t=>!edge(t)))add('断么九');
          if(oneSuit)add(honors?'混一色':'清一色',(honors?3:6)-(menzen?0:1));
          if(tiles.every(edge))add('混老頭',2);
          if(special==='pairs'){add('七対子',2);fu=25;}
          else{
            for(const t of trip){
              if(t>=31)add('役牌・'+name(t));
              if(t===seat)add('自風・'+name(t));
              if(t===round)add('場風・'+name(t));
            }
            if(!seq.length)add('対々和',2);
            if(hidden===3)add('三暗刻',2);
            if(kans===3)add('三槓子',2);
            if(dragons===2&&pair>=31)add('小三元',2);
            const same=arr=>arr.some(t=>t<9&&arr.includes(t+9)&&arr.includes(t+18));
            if(same(seq))add('三色同順',menzen?2:1);
            if(same(trip))add('三色同刻',2);
            if([0,9,18].some(t=>seq.includes(t)&&seq.includes(t+3)&&seq.includes(t+6)))add('一気通貫',menzen?2:1);
            if(seq.length&&edge(pair)&&trip.every(edge)&&seq.every(t=>t%9===0||t%9===6))
              add(honors?'混全帯么九':'純全帯么九',(honors?2:3)-(menzen?0:1));
            const doubles=counts(seq).reduce((a,b)=>a+Math.floor(b/2),0);
            if(menzen&&doubles)add(doubles===2?'二盃口':'一盃口',doubles===2?3:1);
            const g=groups[pos];
            const narrow=pos<0||g.seq&&(win===g.t+1||g.t%9===0&&win===g.t+2||g.t%9===6&&win===g.t);
            const pinfu=menzen&&seq.length===4&&!value(pair)&&!narrow;
            if(pinfu)add('平和');
            fu+=value(pair)*2+(narrow?2:0)+(tsumo?(pinfu?0:2):menzen?10:0);
            for(const m of trips)fu+=(m.open?2:4)*(edge(m.t)?2:1)*(m.kan?4:1);
            fu=fu===20&&!tsumo?30:Math.ceil(fu/10)*10;
          }
          if(!y.length)continue; // Dora cannot be the only yaku.
          const bonus=list=>list.reduce((sum,t)=>sum+c[dora(t)],0);
          if(bonus(indicators))add('ドラ',bonus(indicators));
          if(reach&&bonus(ura))add('裏ドラ',bonus(ura));
        }
        const han=y.reduce((a,b)=>a+b[1],0), [base,limit]=price(fu,han,max.length);
        if(!best||base>best.base||base===best.base&&han>best.han)best={y,han,fu,base,limit,yakuman:max.length};
      }
    }
    return best;
  }
  return {kinds,winds,edge,dora,closed,name,counts,allTiles,shapes,waits,shanten,score};
})();
if(typeof module!=='undefined')module.exports=Riichi;
