'use strict';
// Vector faces shared by hand, river, melds, result and practice.
const Faces=(()=>{
  const red='#b52322',blue='#112d4a',green='#02624b';
  const label=(x,y,v,size,fill=blue)=>`<text x="${x}" y="${y}" font-size="${size}" font-weight="900" text-anchor="middle" fill="${fill}" font-family="Yu Mincho,Hiragino Mincho ProN,Noto Serif CJK JP,serif">${v}</text>`;
  const use=(id,x,y,s,color,angle=0)=>`<use href="#${id}" transform="translate(${x} ${y}) scale(${s}) rotate(${angle})" color="${color}"/>`;
  const pips=[
    [],[[1,1]],[[1,0],[1,2]],[[0,0],[1,1],[2,2]],
    [[0,0],[2,0],[0,2],[2,2]],[[0,0],[2,0],[1,1],[0,2],[2,2]],
    [[0,0],[2,0],[0,1],[2,1],[0,2],[2,2]],
    [[0,-.21],[1,.04],[2,.29],[0,1.14],[2,1.14],[0,2.06],[2,2.06]],
    [[0,0],[2,0],[0,.69],[2,.69],[0,1.38],[2,1.38],[0,2.07],[2,2.07]],
    [0,1,2].flatMap(y=>[0,1,2].map(x=>[x,y]))
  ];
  function face(t){
    const n=t%9+1;
    if(t<9)return label(30,38,'一二三四五六七八九'[n-1],39)+label(30,76,'萬',39,red);
    if(t===31)return '<rect x="9" y="11" width="42" height="62" rx="3" stroke="#24477a" stroke-width="5" fill="none"/><path d="M8 16h44M8 68h44" stroke="#234675" stroke-width="2"/>';
    if(t>=27)return label(30,61,Riichi.winds[t-27],54,t===32?green:t===33?red:blue);
    if(t===9)return use('ring',30,42,2.6,blue)+use('ring',30,42,1.4,red);
    if(t===18)return `<path d="M24 22Q22 13 14 19L4 17L12 13Q23 2 32 18L38 36L52 24L47 41L36 47L51 77L33 61L22 74L26 50Q10 44 17 31Z" fill="${green}"/>
      <path d="M14 17Q21 10 25 18L22 25L33 48Q6 47 16 30L20 21Z" fill="${blue}"/>
      <path d="M19 6L27 4L33 14L24 10ZM27 29L54 12L44 33L29 43ZM29 57L34 64L29 78Z" fill="${red}"/>
      <path d="M30 34L48 20M30 39L43 29M38 52L45 66" stroke="#fff3ce" stroke-width="2.6"/><circle cx="18" cy="16" r="2" fill="white"/>`;
    const dots=t<18;
    const pos=!dots&&n===7?[[1,0],[0,1],[1,1],[2,1],[0,2],[1,2],[2,2]]:
      !dots&&n===3?[[1,0],[0,2],[2,2]]:pips[n];
    return pos.map(([x,y],i)=>{
      const col=dots?
        [null,null,[blue,green],[blue,red,green],[blue,blue,blue,blue],[blue,blue,red,blue,blue],[green,green,red,red,red,red],
         [green,green,green,red,red,red,red],Array(8).fill(blue),[blue,blue,blue,red,red,red,green,green,green]][n][i]:
        (n===5&&i===2||n===7&&i===0||n===9&&x===1?red:n===8&&i%3===0?blue:green);
      if(!dots&&n===8)return use('stick',9+(i%4)*14,25+34*Math.floor(i/4),.87,col,i%4===1?15:i%4===2?-15:0);
      const size=dots?(n===2?1.52:n<6?1.13:n===6?1.05:n===8?.78:n===7?.87:.83):(n===5?1.08:n<=4?1.32:.99);
      return use(dots?'ring':'stick',30+(x-1)*(n>6?18:13),42+(y-1)*(n<=5?18:23),size,col);
    }).join('');
  }
  document.getElementById('faces').innerHTML=`
  <g id="ring"><circle r="10" fill="currentColor"/><circle r="6.3" stroke="#fff7d8" stroke-width="2.2" fill="none"/><circle r="2" fill="#fff2c2"/></g>
  <g id="stick"><rect x="-4.5" y="-10" width="9" height="20" rx="2" fill="currentColor"/><path d="M-6-9H6M-6 0H6M-6 9H6" stroke="currentColor" stroke-width="3"/><path d="M0-7V-2M0 2V7" stroke="#fcffda" stroke-width="1.5"/></g>`+
    Riichi.kinds.map(t=>`<symbol id="f${t}" viewBox="0 0 60 84">${face(t)}</symbol>`).join('');
  function tile(t,css=''){
    if(t<0)return '<span class="tile back" aria-hidden="true"></span>';
    return `<span class="tile ${css}" role="img" aria-label="${Riichi.name(t)}"><svg viewBox="0 0 60 84" aria-hidden="true"><use href="#f${t}"/></svg>${t<27?'<i>'+((t%9)+1)+'</i>':''}</span>`;
  }
  return {tile};
})();
