'use strict';
const Table = ((R)=>{
  const {counts,closed,waits,shanten,score,kinds,dora,allTiles,shapes}=R;
  const sort=a=>a.sort((x,y)=>x-y);
  const unique=a=>[...new Set(a)];
  const players=[0,1,2,3];
  const seat=(g,i)=>27+(i-g.dealer+4)%4;
  const round=g=>27+Math.floor(g.round/4);
  const value=(g,i,t)=>t>=31||t===seat(g,i)||t===round(g);
  const indicators=(g,ura=false)=>Array.from({length:g.kans+1},(_,i)=>g.dead[4+i*2+Number(ura)]);
  const rank=g=>players.slice().sort((a,b)=>g.points[b]-g.points[a]||(a-g.start+4)%4-(b-g.start+4)%4);
  const without=(hand,t)=>{const a=hand.slice();a.splice(a.indexOf(t),1);return a;};
  const after=(g,i)=>players.slice(1).map(n=>(i+n)%4);
  function start(length=4,level=1,first=Math.floor(Math.random()*4)){
    return deal({length,level,start:first,round:0,honba:0,pot:0,points:[25000,25000,25000,25000]});
  }
  function deal(g){
    const deck=kinds.flatMap(t=>[t,t,t,t]);
    for(let i=135;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [deck[i],deck[j]]=[deck[j],deck[i]];
    }
    const p=players.map(()=>({hand:sort(deck.splice(0,13)),melds:[],river:[],reach:0,ippatsu:false,passed:false}));
    Object.assign(g,{p,dealer:(g.start+g.round)%4,dead:deck.splice(0,14),wall:deck,kans:0,
      before:g.points.slice(),end:null,last:null,kanDraw:false,interrupted:false,log:null});
    draw(g,g.dealer);
    return g;
  }
  function draw(g,i,kan=false){
    if(kan){
      const k=g.kans++;
      g.drawn=g.dead[k];g.dead[k]=g.wall.shift();
    }else g.drawn=g.wall.pop();
    g.p[i].hand.push(g.drawn);
    if(!g.p[i].reach)g.p[i].passed=false;
    Object.assign(g,{turn:i,phase:'act',kanDraw:kan,banned:[]});
  }
  function evaluate(g,i,t,tsumo,rob=false){
    const p=g.p[i],h=tsumo?p.hand:p.hand.concat(t);
    if(!tsumo && (p.passed || !shapes(h,p.melds.length).length))return null;
    if(!tsumo && furiten(p))return null;
    return score(h,p.melds,t,{seat:seat(g,i),round:round(g),tsumo,reach:p.reach,ippatsu:p.ippatsu,
      last:!g.wall.length,rinshan:tsumo&&g.kanDraw,rob,first:!g.interrupted&&!p.river.length,
      indicators:indicators(g),ura:indicators(g,true)});
  }
  function furiten(p,tiles=waits(p.hand,p.melds)){
    return p.passed||p.river.some(r=>tiles.includes(r.t));
  }
  const canKan=g=>g.kans<4&&g.wall.length>0;
  function acts(g){
    const i=g.turn,p=g.p[i],h=p.hand,drawn=g.drawn;
    const list=[], c=counts(h);
    if(drawn!==null){
      const win=evaluate(g,i,drawn,true);
      if(win)list.push({type:'tsumo',win});
      if(canKan(g)&&!p.reach){
        for(const t of kinds)if(c[t]===4)list.push({type:'ankan',t});
        for(const m of p.melds)if(m.type==='pon'&&c[m.t])list.push({type:'kakan',t:m.t});
      }
    }
    const reach=!p.reach&&closed(p.melds)&&g.points[i]>=1000&&g.wall.length>=4;
    for(const t of p.reach?[drawn]:unique(h)){
      if(g.banned.includes(t))continue;
      list.push({type:'discard',t});
      if(reach){
        const a=without(h,t);
        if(shanten(a,p.melds.length)===0){
          const w=waits(a,p.melds);
          if(w.length)list.push({type:'reach',t,w});
        }
      }
    }
    return list;
  }
  function replies(g,i){
    const {t,from,rob}=g.last,p=g.p[i],list=[];
    if(i===from)return list;
    const win=evaluate(g,i,t,false,rob);
    if(win)list.push({type:'ron',win});
    if(rob||p.reach||!g.wall.length)return list;
    const c=counts(p.hand);
    if(c[t]>=2)list.push({type:'pon',t,use:[t,t],ban:[t]});
    if(c[t]===3&&canKan(g))list.push({type:'kan',t,use:[t,t,t],ban:[]});
    if(i===(from+1)%4&&t<27){
      for(let b=t-2;b<=t;b++){
        if(b<0||b%9>6||Math.floor(b/9)!==Math.floor(t/9))continue;
        const use=[b,b+1,b+2].filter(x=>x!==t);
        if(!use.every(x=>c[x]))continue;
        const ban=[t];
        if(t===b&&b%9<6)ban.push(b+3);
        if(t===b+2&&b%9>0)ban.push(b-1);
        if(use.reduce(without,p.hand).some(x=>!ban.includes(x)))list.push({type:'chi',t:b,use,ban});
      }
    }
    return list;
  }
  // Do not ask for a lower-priority call when another player has already won.
  function prompt(g,calls=true){
    if(g.last.from===0)return [];
    const mine=replies(g,0);
    if(!mine.length)return [];
    const ron=mine.filter(a=>a.type==='ron');
    for(const i of after(g,g.last.from)){
      if(i===0){if(ron.length)break;continue;}
      if(replies(g,i).some(a=>a.type==='ron'))return [];
    }
    return calls?mine:ron;
  }
  function interrupt(g){
    g.interrupted=true;g.p.forEach(p=>p.ippatsu=false);
  }
  function act(g,a){
    const {type,t,win}=a,from=g.turn,p=g.p[from];
    if(type==='tsumo')return finish(g,from,null,win,g.drawn);
    if(type==='ankan'){
      interrupt(g);p.hand=p.hand.filter(x=>x!==t);
      p.melds.push({type,t,tiles:[t,t,t,t]});
      g.last=null;g.log={i:from,type};sort(p.hand);draw(g,from,true);return;
    }
    p.hand=sort(without(p.hand,t));g.drawn=null;
    const reach=type==='reach'?(!p.river.length&&!g.interrupted?2:1):0;
    const rob=type==='kakan';
    p.ippatsu=false;
    if(!rob)p.river.push({t,reach});
    g.phase='reply';g.last={t,from,reach,rob};g.log={i:from,type};
  }
  function reply(g,choice=null){
    const {t,from,reach,rob}=g.last,dis=g.p[from], order=after(g,from);
    const opts=order.map(i=>replies(g,i));
    // Single winner by seat order. No stick is taken if the declaration tile loses.
    for(const [n,i] of order.entries()){
      const ron=opts[n].find(a=>a.type==='ron');
      if(!ron)continue;
      if(i||choice?.type==='ron')return finish(g,i,from,ron.win,t);
      g.p[i].passed=true;
    }
    if(rob){
      interrupt(g);
      const m=dis.melds.find(m=>m.type==='pon'&&m.t===t);
      m.type='kakan';m.tiles.push(t);g.last=null;draw(g,from,true);return;
    }
    if(reach){
      dis.reach=reach;dis.ippatsu=true;g.points[from]-=1000;g.pot++;
    }
    if(!g.wall.length)return finish(g);
    const claims=order.map((i,n)=>({i,a:i?cpuCall(g,i,opts[n]):choice})).filter(c=>c.a&&c.a.use);
    const claim=claims.find(c=>c.a.type!=='chi')||claims[0];
    if(!claim){draw(g,(from+1)%4);return;}
    const {i,a}=claim,p=g.p[i];
    interrupt(g);
    dis.river.at(-1).taken=true;
    p.hand=a.use.reduce(without,p.hand);
    p.melds.push({type:a.type,t:a.t,tiles:sort(a.use.concat(t)),from,got:t});
    g.log={i,type:a.type};g.last=null;
    if(a.type==='kan')draw(g,i,true);
    else Object.assign(g,{phase:'act',turn:i,drawn:null,banned:a.ban,kanDraw:false});
  }

  const round100=n=>Math.ceil(n/100)*100;
  function finish(g,i=null,from=null,win=null,t=null){
    const ready=g.p.map(p=>!win&&waits(p.hand,p.melds).length>0);
    const n=ready.filter(Boolean).length;
    let paid=0,sticks=0;
    if(win){
      for(const j of players){
        if(j===i||from!==null&&j!==from)continue;
        const mult=from!==null?(i===g.dealer?6:4):(i===g.dealer||j===g.dealer?2:1);
        const cost=round100(win.base*mult)+g.honba*(from!==null?300:100);
        paid+=cost;g.points[j]-=cost;
      }
      sticks=g.pot*1000;g.points[i]+=paid+sticks;g.pot=0;
    }else if(n&&n<4){
      for(const j of players)g.points[j]+=ready[j]?3000/n:-3000/(4-n);
    }
    const repeat=win?i===g.dealer:ready[g.dealer];
    const done=g.length===1||g.points.some(x=>x<0)||
      (g.round+1>=g.length&&(!repeat||rank(g)[0]===g.dealer));
    const leftover=done?g.pot*1000:0;
    if(leftover){g.points[rank(g)[0]]+=leftover;g.pot=0;}
    g.end={i,from,t,ready,repeat,done,win,paid,sticks,leftover,delta:g.points.map((v,j)=>v-g.before[j])};
    g.phase='result';
  }
  function next(g){
    if(!g.end||g.end.done)return;
    if(!g.end.repeat)g.round++;
    g.honba=g.end.repeat||!g.end.win?g.honba+1:0;
    deal(g);
  }
  // Decisions use the player's hand and exposed tiles only.
  function visible(g,i){
    return counts(g.p[i].hand.concat(indicators(g),...g.p.map(p=>
      p.river.filter(r=>!r.taken).map(r=>r.t).concat(...p.melds.map(m=>m.tiles)))));
  }
  function cpuCall(g,i,opts){
    if(!opts.length)return null;
    const p=g.p[i],h=p.hand,c=counts(h),before=shanten(h,p.melds.length);
    const yakuhai=p.melds.some(m=>value(g,i,m.t))||kinds.some(t=>value(g,i,t)&&c[t]>=3);
    if(!g.level&&Math.random()<.6)return null;
    let pick=null,lowest=before;
    for(const a of opts){
      if(!a.use)continue;
      const keep=a.use.reduce(without,h),kan=a.type==='kan';
      const good=value(g,i,a.t);
      if(!good&&!yakuhai&&!allTiles(h.concat(g.last.t),p.melds).every(t=>!R.edge(t)))continue;
      const min=kan?shanten(keep,p.melds.length+1):Math.min(...unique(keep)
        .filter(t=>!a.ban.includes(t)).map(t=>shanten(without(keep,t),p.melds.length+1)));
      if(min<lowest||kan&&min===lowest||good&&before>1&&!pick&&min===before){
        lowest=min;pick=a;
      }
    }
    return pick;
  }
  function choices(g,level=2){
    const i=g.turn,p=g.p[i],h=p.hand,n=p.melds.length,c=counts(h);
    const seen=visible(g,i),bonus=indicators(g).map(dora);
    const threat=g.p.filter((q,j)=>j!==i&&q.reach);
    return unique(h).filter(t=>!g.banned.includes(t)).map(t=>{
      const a=without(h,t),s=shanten(a,n);
      let cost=value(g,i,t)?2:0;
      cost+=bonus.filter(x=>x===t).length*4;
      if(c[t]>1)cost+=(4-seen[t])*2+1;
      if(t<27){
        cost+=R.edge(t)?0:1;
        for(const d of [-2,-1,1,2])if(Math.floor((t+d)/9)===Math.floor(t/9)&&c[t+d])cost+=Math.abs(d)===1?3:1.5;
      }else cost-=seen[t]*1.5;
      if(level===2)for(const q of threat){
        if(q.river.some(r=>r.t===t))cost-=s>1?37:s===1?11:4;
        else if(t>=27)cost-=seen[t]*1.2;
      }
      const w=s===0?waits(a,p.melds):[];
      const live=w.reduce((v,x)=>v+4-seen[x],0);
      if(s===0)cost=-live*2+(furiten(p,w)||w.includes(t)?10:0)+(bonus.includes(t)?2:0);
      return {t,s,w,live,weight:s*30+cost};
    }).sort((a,b)=>a.weight-b.weight);
  }
  function cpu(g,options=acts(g)){
    const win=options.find(a=>a.type==='tsumo');
    if(win)return win;
    const p=g.p[g.turn];
    if(p.reach)return options[0];
    const kan=options.find(a=>a.type==='kakan'||a.type==='ankan'&&
      shanten(p.hand.filter(t=>t!==a.t),p.melds.length+1)<=shanten(p.hand,p.melds.length));
    if(kan)return kan;
    const list=choices(g,g.level);
    const pick=list[g.level===0&&Math.random()<.23?Math.floor(Math.random()*list.length):0];
    return options.find(a=>a.type==='reach'&&a.t===pick.t&&pick.live>0)||
      options.find(a=>a.type==='discard'&&a.t===pick.t);
  }
  return {start,acts,prompt,replies,act,reply,cpu,next,seat,round,rank,indicators,choices,visible,furiten,without};
})(typeof module!=='undefined'?require('./rules.js'):Riichi);
if(typeof module!=='undefined')module.exports=Table;
