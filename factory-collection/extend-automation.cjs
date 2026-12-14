'use strict';
const fs=require('node:fs'),path=require('node:path');const root=process.argv[2];if(!root)throw Error('Gashan output path required');
function edit(file,pairs){const p=path.join(root,file);let s=fs.readFileSync(p,'utf8');for(const [a,b] of pairs){if(!s.includes(a))throw Error('Pinned Gashan source changed: '+file+' '+a.slice(0,45));s=s.replace(a,b);}fs.writeFileSync(p,s);}
edit('game.js',[["storageKey = 'gashan.recycle.yard.v1'","storageKey = new URLSearchParams(location.search).has('sandbox')?'gashan.recycle.sandbox.v1':'gashan.recycle.yard.v1'"],["if(!restore())seedStarterCans(state);",`if(!restore())seedStarterCans(state);
if(new URLSearchParams(location.search).has('sandbox')){
 const m=industrySnapshot();m.rep=Math.max(100,m.rep);for(const k of Object.keys(industryRules.research))m.research[k]=true;
 state.coins=Math.max(1000000,state.coins);state.orders.stock=Math.max(100000,state.orders.stock);
 for(const k of Object.keys(beltRules.types)){state.beltStock[k]??=[];while(state.beltStock[k].length<999)state.beltStock[k].push(0);}
 for(const k of Object.keys(industryRules.items))if(k!=='plate')m.stock[k]=Math.max(10000,m.stock[k]||0);
 document.title='ガシャン！ 自由建設';window.MiniQuality?.block();
}`]]);
edit('industry-rules.js',[["  const capacity=(m,k)=>k==='plate'?Infinity:m.research.warehouse?240:60;", "  const capacity=(m,k)=>typeof location!=='undefined'&&new URLSearchParams(location.search).has('sandbox')?Infinity:k==='plate'?Infinity:m.research.warehouse?240:60;"],["    const capacity=(m.research.grid?17:9)+", "    const capacity=(typeof location!=='undefined'&&new URLSearchParams(location.search).has('sandbox')?100000:m.research.grid?17:9)+"],["    m.clock+=dt;", "    if(typeof location!=='undefined'&&new URLSearchParams(location.search).has('sandbox'))for(const v of m.machines)v.wear=0;\n    m.clock+=dt;"]]);
edit('index.html',[["</body>",`<script>addEventListener('DOMContentLoaded',()=>{const dialog=document.getElementById('industry');if(!dialog)return;const row=document.createElement('p'),link=document.createElement('a');link.textContent=new URLSearchParams(location.search).has('sandbox')?'通常進行へ（別セーブ）':'自由建設へ（別セーブ）';link.href=new URLSearchParams(location.search).has('sandbox')?'./':'?sandbox=1';link.style.cssText='display:inline-block;padding:10px;color:#acebdd';row.append(link);dialog.prepend(row);});</script></body>`]]);

edit('industry-rules.js',[["m.stats.cycles++;", "m.stats.cycles++;globalThis.MiniQuality?.event('process',1,{tier:1});"],["m.stats.contracts++;", "m.stats.contracts++;globalThis.MiniQuality?.event('order',1,{tier:2});"]]);
