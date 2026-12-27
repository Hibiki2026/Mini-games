'use strict';
// All effects are derived from a completed action. No timers advance the match here.
window.MahjongMotion=(()=>{
  const layer=document.getElementById('effects');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const enabled=p=>p.effects&&!reduce.matches&&!!layer&&!!Element.prototype.animate;
  const pace=p=>p.speed===2?.58:p.speed===.5?1.12:1;
  const one=s=>document.querySelector(s);
  const many=s=>[...document.querySelectorAll(s)];
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const clear=()=>layer.replaceChildren();
  const ease='cubic-bezier(.18,.78,.2,1)';
  function animate(el,frames,ms,delay=0,easing=ease){
    if(!el)return;
    return el.animate(frames,{duration:ms,delay,easing,fill:'backwards'});
  }
  function ephemeral(el,frames,ms,delay=0,easing){
    const a=animate(el,frames,ms,delay,easing);
    a.onfinish=a.oncancel=()=>el.remove();
  }
  function point(el){
    const r=el?.getBoundingClientRect();
    return r?.width?{x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}:null;
  }
  function put(el,p){
    el.style.left=p.x+'px';el.style.top=p.y+'px';
    layer.appendChild(el);
    return el;
  }
  function node(cls,html=''){
    const e=document.createElement('div');
    e.className=cls;e.innerHTML=html;return e;
  }
  function capture(g,a,chosen){
    const i=g.turn,reply=g.phase==='reply';
    const data={i,reply,kans:g.kans,reach:g.last?.reach&&reply,log:g.log};
    if(reply){
      data.added=g.last.t;
      data.source=point(one('.river .recent'));
    }else if(i){
      // Never infer an opponent's hand from the position of a discard.
      data.source=point(one('.seat'+i+' .rack>.tile.back'))||point(one('.seat'+i+' .tag'));
    }else{
      const hand=g.p[0].hand, pieces=many('.hand .tile');
      const idx=chosen>=0?chosen:hand.lastIndexOf(a.t);
      data.source=point(pieces[idx]);
      data.old=hand.map((t,j)=>({t,at:point(pieces[j])})).filter((_,j)=>j!==idx);
    }
    return data;
  }
  function settle(old,hand,rate){
    const pieces=many('.hand .tile');
    const moves=pieces.map((el,j)=>{
      const idx=old.findIndex(x=>x.t===hand[j]);
      if(idx<0)return;
      const before=old.splice(idx,1)[0].at,after=point(el);
      if(before&&after)return {el,x:before.x-after.x};
    });
    for(const m of moves)if(m&&Math.abs(m.x)>1)
      animate(m.el,[{transform:'translateX('+m.x+'px)'},{transform:'none'}],185*rate,38*rate);
  }
  function impact(p,d,rate,bright){
    const ring=put(node('impact'+(bright?' hot':'')),p);
    const size=Math.max(28,p.w*1.65);
    ring.style.width=size+'px';
    ephemeral(ring,[{transform:'scale(.52)',opacity:0},{opacity:1,offset:.13},
      {transform:'scale(1.65)',opacity:0}],265*rate,d);
    if(!bright&&rate<.8)return;
    for(let j=0;j<(bright?11:5);j++){
      const a=j*2.4, r=size*(.48+j%4*.17);
      const fleck=put(node('fleck'),p);
      ephemeral(fleck,[{transform:'scale(.3)',opacity:0},{opacity:1,offset:.12},
        {transform:`translate(${Math.cos(a)*r}px,${Math.sin(a)*r}px) rotate(200deg) scale(.22)`,opacity:0}],
        (235+j%4*41)*rate,d);
    }
  }
  function fly(source,target,rate,seat,strong=false,claim=false){
    const p=point(target);
    if(!source||!p)return;
    const dx=source.x-p.x,dy=source.y-p.y,dist=Math.hypot(dx,dy);
    const tilt=[-5,26,6,-26][seat];
    const size=claim?1:Math.min(seat?1.4:3,Math.max(.85,source.w/p.w));
    const width=Math.min(p.w,p.h),ms=(claim?245:strong?240:196)*rate;
    const ghost=put(node('flight',target.innerHTML),p);
    ghost.style.setProperty('--u',width+'px');
    ghost.classList.add('tile');
    const pose=(x,y,r,z,scale)=>`translate3d(${x}px,${y}px,0) perspective(460px) rotate(${z}deg) rotateX(${r}deg) scale(${scale})`;
    const end=claim&&p.w>p.h?(seat===1?-90:90):0;
    animate(target,[{opacity:0},{opacity:0}],ms);
    ephemeral(ghost,[
      {transform:pose(dx,dy,seat?65:-15,tilt,size),opacity:.48},
      {transform:pose(dx*.52,dy*.52-Math.min(dist*.19,53),-10,tilt*.36,Math.max(size*.9,1.38)),opacity:1,offset:.42},
      {transform:pose(0,0,0,end,1),opacity:1}
    ],ms,0,'cubic-bezier(.36,.04,.44,1)');
    impact(p,ms*.88,rate,strong||claim);
  }
  // One shared, irregular ink stroke for table calls and the final fanfare.
  function ink(){
    return `<svg class="ink" viewBox="0 0 800 200" preserveAspectRatio="none" aria-hidden="true">
      <path fill="currentColor" d="M5 109L101 64L55 69L186 37L150 35Q381 -1 693 26L647 29L771 51L712 49L797 75L748 77L787 98L706 89L791 118L765 121L799 138L708 133L755 151L691 144L717 163Q380 139 44 192L102 169L9 179L76 148L0 155L81 116L25 128L72 98Z"/>
      <path d="M33 99Q275 -13 759 45Q333 -1 33 99M50 183Q439 121 763 162Q451 114 50 183M10 86L138 39L61 73ZM678 39L799 66L754 61Z" fill="#ffdb86"/>
      <path d="M0 150L164 116L28 151ZM49 162L249 135L74 164ZM683 67L800 87L720 80ZM616 128L789 145L712 140ZM34 117L327 34L74 93Z" fill="#100908" opacity=".45"/>
      <path fill="#ffe9af" d="M110 48L316 19L174 39ZM659 153L482 147L596 155Z"/>
    </svg>`;
  }
  function announce(word,who,kind,i,rate){
    const p=point(one('.felt'));
    if(!p)return;
    layer.querySelector('.announce')?.remove();
    const deal=kind==='deal',reach=kind==='reach';
    const tag=put(node('announce '+kind,`${ink()}<b>${word}</b><small>${who}</small>`),p);
    tag.style.fontSize=Math.min(deal?66:56,p.w*.113,p.h*.215)+'px';
    const from=[0,1,0,-1][i]*.8;
    const duration=(deal?850:reach?860:635)*rate;
    ephemeral(tag,[
      {opacity:0,transform:`translate(${from}em,0) scale(.55) rotate(-10deg)`},
      {opacity:1,transform:'scale(1.1) rotate(-5deg)',offset:.19},
      {opacity:1,transform:'scale(1) rotate(-4deg)',offset:.33},
      {opacity:1,transform:'scale(1.025) rotate(-4deg)',offset:.74},
      {opacity:0,transform:'translateY(-.32em) scale(1.1) rotate(-3deg)'}
    ],duration,0,'ease-out');
    animate(tag.firstElementChild,[{transform:'scaleX(.12)'},{transform:'scaleX(1)'}],duration*.29);
    for(let n=0;n<10;n++){
      const x=(n%2?1:-1)*(.9+n*.19),y=Math.cos(n*3.9)*1.4;
      const el=tag.appendChild(node('spark'));
      ephemeral(el,[{opacity:0,transform:'scale(.1)'},{opacity:1,offset:.24},
        {opacity:0,transform:`translate(${x}em,${y}em) rotate(160deg) scale(.7)`}],duration*.76,n*7*rate);
    }
  }
  function flip(el,ms,delay=0,angle=66){
    animate(el,[{opacity:0,transform:`perspective(360px) translateY(-35%) rotateY(${angle}deg)`},
      {opacity:1,transform:'perspective(360px) translateY(4%) rotateY(-7deg)',offset:.74},
      {opacity:1,transform:'none'}],ms,delay,'cubic-bezier(.3,.05,.22,1)');
  }
  function play(prev,g,names,labels,round,pref){
    const rate=pace(pref);
    if(prev.deal){
      clear();
      many('.hand .tile').forEach((el,j)=>flip(el,300*rate,j*21*rate,90));
      many('.seat .rack').forEach((el,i)=>animate(el,[{opacity:0},{opacity:1}],260*rate,80*i*rate));
      announce(round,g.honba?g.honba+'本場':'開局','deal',0,rate);
      return 690*rate;
    }
    const {turn:i,log}=g;
    if(prev.old)settle(prev.old,g.p[0].hand,rate);
    if(g.phase==='reply'&&!g.last.rob)
      fly(prev.source,one('.river .recent'),rate,i,!!g.last.reach);
    if(g.phase==='act'&&g.drawn!==null){
      const el=i?many('.seat'+i+' .rack>.tile.back').at(-1):one('.hand .drawn .tile');
      if(i)animate(el,[{opacity:0,transform:'translateX(90%)'},{opacity:1,transform:'none'}],165*rate);
      else flip(el,232*rate);
    }
    if(prev.reach){
      const stick=one('.stick'+prev.i);
      const from=['0,48px','62px,0','0,-48px','-62px,0'][prev.i];
      animate(stick,[{opacity:0,transform:'translate('+from+') scale(2.1) rotate(-26deg)'},
        {opacity:1,transform:'scale(.94)',offset:.75},{opacity:1,transform:'none'}],240*rate);
    }
    if(g.kans>prev.kans)flip(one('.dora .tile:last-child'),345*rate);
    if(log&&log!==prev.log&&labels[log.type]){
      const type=log.type;
      if(type!=='reach'&&type!=='kakan'){
        const meld=one((i?'.seat'+i+' .rack':'.mysets')+' .set:last-child');
        if(meld){
          [...meld.children].forEach((el,j)=>{if(!el.classList.contains('taken'))flip(el,221*rate,j*36*rate);});
          fly(prev.source,meld.querySelector('.taken'),rate,i,true,true);
        }
      }
      announce(labels[type],names[log.i],type,log.i,rate);
    }
    if(prev.reply&&prev.log?.type==='kakan'&&!g.last){
      const sets=many(i?'.seat'+i+' .set':'.mysets .set');
      const n=g.p[i].melds.findIndex(m=>m.type==='kakan'&&m.t===prev.added);
      if(n>=0)flip(sets[n]?.lastElementChild,245*rate);
    }
    return 0;
  }

  // Layered scenery and hand-drawn lettering use the same tile symbols as the table.
  function landscape(){
    const flowers=[[42,114,1],[72,116,.75],[93,85,1],[140,85,.7],[161,44,1.23],[170,68,.65],
      [198,32,.8],[232,56,1.08],[240,128,.76],[201,144,1],[155,175,.85],[209,170,.5],
      [264,104,1.22],[296,104,.7],[325,36,1.1],[315,62,.66],[375,26,1.1],[108,110,.68]];
    return `<svg class="horizon" viewBox="0 0 1200 320" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <pattern id="foam" width="72" height="36" patternUnits="userSpaceOnUse">
          <path d="M0 36a36 36 0 0 1 72 0m-66 0a30 30 0 0 1 60 0m-54 0a24 24 0 0 1 48 0m-42 0a18 18 0 0 1 36 0m-30 0a12 12 0 0 1 24 0" stroke="#f7cf84" stroke-width="1.6" fill="none"/>
        </pattern>
        <g id="swell">
          <path d="M0 67Q71 148 197 173Q405 223 620 262V320H0Z" fill="#061c2a"/>
          <path d="M0 67Q71 148 197 173Q405 223 620 262V320H0Z" fill="url(#foam)" opacity=".23"/>
          <path d="M0 65Q71 146 197 171Q405 221 620 260Q182 195 80 147L98 149Q42 130 0 91Z" fill="#c29157"/>
          <path d="M0 101Q116 185 259 211Q70 184 0 118M0 54Q107 150 351 189Q91 155 0 59" fill="#ffdf9e"/>
        </g>
      </defs>
      <path fill="#fee4ad" opacity=".19" d="M0 67L130 27L229 88L307 72L391 126L514 60L635 136L766 93L885 143L1076 41L1200 95V320H0Z"/>
      <path fill="#0a1625" opacity=".56" d="M0 42L165 130L241 83L350 131L439 212L736 203L946 119L1004 138L1200 10V320H0Z"/>
      <use href="#swell"/><use href="#swell" transform="translate(1200 0) scale(-1 1)"/>
    </svg>
    <svg class="bough" viewBox="0 0 410 222" aria-hidden="true">
      <defs>
        <path id="sakura-petal" d="M0 0Q-13 -8 -4 -19L0 -16L4 -19Q14 -6 0 0"/>
        <g id="sakura-flower">${repeat(5,i=>`<use href="#sakura-petal" transform="rotate(${i*72})" fill="${i%2?'#ffb596':'#ffdfbb'}"/>`)}
          <circle r="6" stroke="#bc4430" stroke-width="3" stroke-dasharray="1 3" fill="#ff9051"/><circle r="2" fill="#ffefb3"/>
        </g>
      </defs>
      <path fill="#120f1a" stroke="#a77a48" d="M430 -40L353 12L280 33L202 83L140 93L33 126L122 86L183 77L235 45L155 46L72 33L164 40L222 34L278 27L365 -24ZM414 0L342 60L312 98L272 112L241 133L204 143L154 189L195 137L231 125L269 101L305 91L332 52L352 6Z"/>
      ${flowers.map(([x,y,s],j)=>`<use href="#sakura-flower" transform="translate(${x} ${y}) scale(${s}) rotate(${j*43})"/>`).join('')}
    </svg>`;
  }
  function lettering(ron){
    const strokes=ron?[
      'M21 41Q40 38 77 51L77 64L84 146L79 169L69 162L64 167L55 154Q49 93 27 58L35 62Z',
      'M52 53Q176 32 197 21Q220 26 239 49L223 61L190 131L207 144L201 151Q139 145 73 162L62 139L65 134L155 123L176 55Q134 59 80 74L65 70L57 77Z',
      'M262 22Q323 31 337 61L334 77L325 73L322 83L308 78Q292 53 262 35L277 36Z',
      'M248 142L274 151Q355 125 447 38L442 51L460 34Q437 98 350 154L285 190L266 185L255 164L254 171Z'
    ]:[
      'M25 57L41 60L35 52Q88 76 79 106L71 110L72 115L53 105Q46 82 25 57ZM88 22L106 28L103 20Q149 39 141 78L132 78L129 87L117 81Q108 59 88 22Z',
      'M166 19L189 19L213 31L224 46L213 52Q190 153 53 189L78 176L46 184Q137 135 165 72L175 40Z',
      'M274 43Q350 42 396 15L411 21L409 25L425 33L411 45Q365 61 356 57L351 92L412 82L437 73L459 91L451 99L462 104Q401 102 346 115L336 151Q368 157 418 139L442 151L436 157L447 160Q372 194 315 176L302 162L309 120L260 134L248 128L232 107L248 110L244 105L313 96L318 65L290 67Z'
    ];
    return `<svg class="brush" viewBox="0 0 480 208" aria-hidden="true">
      <defs>
        <linearGradient id="foil" x1="0" y1="0" x2=".16" y2="1">
          <stop stop-color="#ffda79"/><stop offset=".29" stop-color="#fffde6"/><stop offset=".57" stop-color="#fff0bc"/><stop offset=".85" stop-color="#efac4e"/><stop offset="1" stop-color="#ffdd88"/>
        </linearGradient>
      </defs>
      <g fill="url(#foil)" stroke="#fff2ae" stroke-linejoin="round" stroke-width="1.3">
        ${strokes.map(d=>`<path d="${d}"/>`).join('')}
      </g>
      <path fill="#ffe5a0" d="M13 35L29 51L23 38ZM86 171L125 161L109 163ZM344 177L411 129L392 145ZM223 26L234 44L233 34Z"/>
    </svg>`;
  }
  const duration=(info,p)=>(info.big?2200:1680)*pace(p);
  function victory({who,title,round,t,points,big,limit},pref){
    const ron=title==='ロン';
    return `<div class="theatre ${ron?'ron':'tsumo'} ${big?'major':''}" style="--beat:${pace(pref)}ms">
      ${landscape()}
      <div class="frameGold"></div>
      <div class="settingSun">
        <div class="rays"></div>
        ${big?`<svg class="salute" viewBox="-200 -200 400 400" aria-hidden="true">
          ${repeat(36,i=>`<path transform="rotate(${i*10}) translate(0 ${i%3*14})" d="M0 -187L1.5 -171L0 -138L-1.5 -171ZM0 -197L3 -193L0 -189L-3 -193Z" fill="#ffeb9a"/>`)}
        </svg>`:''}
        <svg viewBox="0 0 400 400" aria-hidden="true">
          <circle cx="200" cy="200" r="168" fill="#ffcb6a" opacity=".17"/>
          <g fill="none" stroke="#ffe4a2"><circle cx="200" cy="200" r="178" stroke-width="1"/>
          <circle cx="200" cy="200" r="190" stroke-dasharray="1 9" stroke-width="8"/></g>
          <path fill="#ffd17c" d="M388 194A188 188 0 0 0 22 147A192 192 0 0 1 388 194M28 145A178 178 0 0 0 374 249A182 182 0 0 1 28 145M359 140Q298 21 159 39Q301 8 359 140"/>
          <path fill="#fffad6" d="M119 366Q65 342 32 266Q69 337 119 366M234 20Q313 24 379 131Q302 24 234 20"/>
        </svg>
      </div>
      <div class="finalArt">
        <div class="scoreArt">
          <div class="credit"><span>${round}</span>${who}</div>
          <div class="titleArt">${ink()}${lettering(ron)}
            <span class="srOnly">${title}</span>
          </div>
          <div class="prize">${limit?`<b>${limit}</b>`:''}${points?`<strong>${points}</strong>点`:'練習完了'}</div>
        </div>
        <div class="winning">${Faces.tile(t)}<i class="glint"></i><i class="glint second"></i></div>
      </div>
      <div class="rain" aria-hidden="true">${repeat(big?38:22,j=>`<i class="${j%3?'dust':'petal'}" style="left:${(37*j+7)%100}%;top:${(j*63+13)%106}%;--dir:${(j%7-3)*3}vmin;--d:${(j%11)*37};--size:${.6+(j%4)*.32}"></i>`)}</div>
      <button type="button" data-do="skip"><span>タップで進む　›</span></button>
    </div>`;
  }
  function results(sheet,g,pref){
    const rate=pace(pref);
    sheet.classList.toggle('won',g.end.i===0);
    sheet.classList.toggle('draw',!g.end.win);
    const show=(el,d,x=0,y=9)=>animate(el,[{opacity:0,transform:`translate(${x}px,${y}px)`},
      {opacity:1,transform:'none'}],266*rate,d*rate);
    show(sheet.querySelector('.sheetTop'),0);
    sheet.querySelectorAll('.resultHand .tile').forEach((el,j)=>flip(el,260*rate,(56+j*20)*rate));
    sheet.querySelectorAll('.yaku span').forEach((el,j)=>show(el,190+j*32));
    sheet.querySelectorAll('li').forEach((el,j)=>show(el,(g.end.win?255:80)+j*53,-20,0));
    animate(sheet.querySelector('.total'),[{opacity:0,transform:'scale(1.45)'},{opacity:1,transform:'scale(.97)',offset:.67},{transform:'none'}],400*rate);
  }
  return {capture,clear,enabled,play,victory,duration,results};
})();
