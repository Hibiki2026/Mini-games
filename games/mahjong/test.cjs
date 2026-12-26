// Run with node games/mahjong/test.cjs
const assert=require('node:assert/strict');
const R=require('./rules.js'),T=require('./table.js');
const tiles=s=>Array.from(s.matchAll(/(\d+)([mpsz])/g)).flatMap(([,v,s])=>[...v].map(n=>'mpsz'.indexOf(s)*9+Number(n)-1));
const points=(str,ctx={},m=[])=>{const h=tiles(str);return R.score(h,m,h.at(-1),ctx);};
assert.deepEqual([8,17,26,30,33].map(R.dora),[0,9,18,27,31]);
assert.deepEqual(R.waits(tiles('19m19p19s1234567z')),[0,8,9,17,18,26,27,28,29,30,31,32,33]);
assert.equal(points('19m19p19s12345677z').limit,'役満');
assert.equal(points('1122m3344p5566s77z').fu,25);
assert.equal(points('123456m789p55s34s5s').fu,30);
assert.equal(points('123456m789p55s34s5s',{tsumo:true}).fu,20);
assert.equal(points('123456m789p55s12s3s',{indicators:[20]}),null);
assert.equal(points('123456m789p55s12s3s',{reach:1,ura:[18]}).han,2);
assert.equal(points('123456m789p55s11z1z').han,2);
assert.equal(points('123456m789p55s11z1z',{seat:28,round:28}),null);
assert.equal(points('111222333m444p55s').limit,'役満');
assert.equal(points('11123456789995m').limit,'役満');
assert.equal(points('11223344556677m').han,10);
assert.equal(points('234m234p234s55p',{},[{type:'chi',tiles:[2,3,4],t:2}]).han,2);
assert.equal(points('123m123p123s55z',{tsumo:true},[{type:'ankan',tiles:[27,27,27,27],t:27}]).fu,60);
assert(R.shapes(tiles('111123m111123s33z')).length);
assert(!R.shapes(tiles('189m123p123s12344z')).length);
assert.equal(R.shanten(tiles('123456m789p55s34s')),0);
assert.equal(R.shanten(tiles('19m19p19s1234567z')),0);
// The prompt must pause only for legal actions and respect seat order.
function scenario(str,from,t){
  const g=T.start(4,1,0);g.dead[4]=31;
  for(const p of g.p)p.hand=tiles('147m147p147s1234z');
  g.p[0].hand=tiles(str);
  g.p[from].hand.push(t);
  g.turn=from;g.drawn=t;
  T.act(g,{type:'discard',t});return g;
}
const ready='123456m789p55s34s';
{
  const g=scenario(ready,3,22);
  assert.equal(T.prompt(g,false)[0].type,'ron');
  g.p[0].river.push({t:19});
  assert(!T.prompt(g,false).length);
  g.p[0].river.length=0;
  T.reply(g,T.prompt(g)[0]);
  assert.equal(g.end.paid,1500);
  assert.deepEqual(g.points,[26500,25000,25000,23500]);
}
{
  const g=scenario(ready,1,22);
  g.p[2].hand=tiles(ready);
  assert.deepEqual(T.prompt(g),[]);
  T.reply(g);assert.equal(g.end.i,2);
}
{
  const g=scenario(ready,1,22);
  T.reply(g);
  assert.equal(g.p[0].passed,true);
  assert.equal(g.turn,2);
}
{
  const h='23456m123p234s11z';
  const g=scenario(h,3,3);
  assert.equal(T.prompt(g).filter(o=>o.type==='chi').length,3);
  assert.equal(T.prompt(g,false).length,0);
  assert.equal(T.prompt(scenario(h,2,3)).length,0);
  const chi=T.prompt(g).find(o=>o.t===1);
  T.reply(g,chi);
  assert(g.p[3].river[0].taken);
  assert(!T.acts(g).some(o=>o.t===3));
}
{
  const g=scenario('56789m123p234s11z',3,3);
  g.level=2;
  g.p[1].hand=tiles('44m777z123p123s15z');
  T.reply(g,T.prompt(g).find(o=>o.type==='chi'));
  assert.equal(g.turn,1);
  assert.equal(g.p[1].melds[0].type,'pon');
}
{
  const g=scenario('333m123p234s1167z',2,2);
  const kan=T.prompt(g).find(o=>o.type==='kan');
  assert(kan);T.reply(g,kan);
  assert.equal(g.kans,1);assert.equal(g.wall.length,68);
  assert.equal(g.p[0].hand.length,11);assert(g.kanDraw);
  assert.equal(T.indicators(g).length,2);
}
{
  const g=scenario(ready,2,22);
  g.p[2].reach=0;g.last.reach=1;
  T.reply(g,T.prompt(g)[0]);
  assert.equal(g.pot,0);assert.equal(g.points[2],23500);
}
{
  const g=scenario(ready,1,8);
  g.wall=[];T.reply(g);
  assert.equal(g.end.win,null);assert.equal(g.end.repeat,true);
  assert.deepEqual(g.points,[28000,24000,24000,24000]);
  T.next(g);assert.equal(g.honba,1);assert.equal(g.round,0);
}

let seed=4577;
Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
const tally={};
for(let match=0;match<Number(process.argv[2]||18);match++){
  const g=T.start([1,4,8][match%3],match%3);
  for(let k=0;;k++){
    assert(k<7000);
    assert.equal(g.points.reduce((a,b)=>a+b)+1000*g.pot,100000);
    if(g.phase==='result'){
      const key=g.end.win?(g.end.from===null?'tsumo':'ron'):'draw';
      tally[key]=(tally[key]||0)+1;
      if(g.end.done)break;
      T.next(g);continue;
    }
    const deck=g.wall.concat(g.dead);
    g.p.forEach((p,i)=>{
      assert.equal(p.hand.length+p.melds.length*3,g.phase==='act'&&i===g.turn?14:13);
      deck.push(...R.allTiles(p.hand,p.melds),...p.river.filter(r=>!r.taken).map(r=>r.t));
      if(p.reach&&p.hand.length%3===1)assert(R.waits(p.hand,p.melds).length);
    });
    if(g.phase==='reply'&&g.last.rob)deck.push(g.last.t);
    assert(R.counts(deck).every(n=>n===4));
    if(g.phase==='act'){
      const options=T.acts(g);
      const a=T.cpu(g,options);assert(options.includes(a));
      if(a.type!=='tsumo')tally[a.type]=(tally[a.type]||0)+1;
      T.act(g,a);
    }else{
      const options=T.replies(g,0);
      T.reply(g,options.find(a=>a.type==='ron')||options.at(-1));
    }
  }
}
console.log('Passed',tally);
