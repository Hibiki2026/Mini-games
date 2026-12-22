'use strict';
const $=id=>document.getElementById(id),views=['home','archive','reader','library',...($('trivia')?['trivia']:[])];
const START='2026-12',cache=new Map(),pending=new Map();
let data=[],routeKey='home',previous='home',current=null,serviceUrl='',today='',month='',toastTimer=0,renderToken=0,homeToken=0;
const SOURCE='https://raw.githubusercontent.com/Hibiki2026/Mini-games/refs/heads/render/ai-daily-blog/ai-daily-blog/';
const SLOTS=[{id:'am',label:'☀ 朝の日記',hour:7},{id:'noon',label:'◉ お昼の日記',hour:12},{id:'pm',label:'夕 夕方の日記',hour:17},{id:'night',label:'☾ 夜の日記',hour:22}];
function getSlot(id){return SLOTS.find(s=>s.id===id)}
const CLOCK_LABELS={am:'朝',noon:'お昼',pm:'夕方',night:'夜'};
function editionLabel(s){return String(s.hour).padStart(2,'0')+':00 '+CLOCK_LABELS[s.id]+'の記事'}
function publishTime(date,s){return new Date(date+'T'+String(s.hour).padStart(2,'0')+':00:00+09:00').getTime()}
function countdown(ms){const sec=Math.max(0,Math.ceil(ms/1000));const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60;if(h>0)return 'あと '+h+'時間 '+String(m).padStart(2,'0')+'分 '+String(s).padStart(2,'0')+'秒';if(m>0)return 'あと '+m+'分 '+String(s).padStart(2,'0')+'秒';return 'あと '+s+'秒'}
let lastBoundaryRefresh=0;
function tick(){const now=Date.now(),d=jstDate();if(routeKey==='trivia'&&$('trivia')){tickTrivia();return}if(routeKey!=='home')return;if(today&&today!==d){monthOptions();home(true);return}let due=false;for(const n of document.querySelectorAll('[data-publish-at]')){const t=Number(n.dataset.publishAt);if(t>now){n.textContent=countdown(t-now)}else{n.textContent='公開準備中';due=true}}if(due&&now-lastBoundaryRefresh>=60000){lastBoundaryRefresh=now;home(true)}}

function jstHour(){return Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Tokyo',hour:'numeric',hourCycle:'h23'}).format(new Date()))}
function artUrl(e){return typeof e.image==='string'&&/^images\/[0-9]{4}-[0-9]{2}-[0-9]{2}-(am|noon|pm|night)\.webp$/.test(e.image)&&e.image==='images/'+e.date+'-'+e.slot+'.webp'?SOURCE+e.image:''}
function filterEntries(arr,m){if(!Array.isArray(arr))throw Error('記事データが取得できません');const seen=new Set(),now=jstDate(),hour=jstHour();return arr.filter(e=>{if(!e||typeof e.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(e.date)||e.date.slice(0,7)!==m||e.date>now||!getSlot(e.slot)||typeof e.title!=='string'||typeof e.tag!=='string'||typeof e.summary!=='string'||!Array.isArray(e.body)||!e.body.length||!e.body.every(p=>typeof p==='string'))return false;if(e.date===now&&hour<getSlot(e.slot).hour)return false;const k=key(e);if(seen.has(k))return false;seen.add(k);return true}).sort((a,b)=>b.date.localeCompare(a.date)||getSlot(b.slot).hour-getSlot(a.slot).hour)}
function load(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}
let saved=load('ai-journal-bookshelf-v1',[]);if(!Array.isArray(saved))saved=[];
let dark=!!load('ai-journal-dark',false),font=Number(load('ai-journal-font',18));if(![16,18,20,23].includes(font))font=18;
let readerThemeKey='';
function readerDark(){const slot=document.body.dataset.readerEdition,override=document.body.dataset.readerContrast;return slot?(override?override==='dark':slot==='night'):dark}
function theme(){const mode=readerDark();document.body.classList.toggle('dark',mode);$('theme').textContent=mode?'☀':'☾';$('theme').setAttribute('aria-label',mode?'明るい表示に切り替え':'暗い表示に切り替え');document.documentElement.style.setProperty('--read-size',font+'px');$('font').textContent='Aa '+font;const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=getComputedStyle(document.body).getPropertyValue('--paper').trim()}
function setEditionTheme(v){const body=document.body;if(v==='reader'&&current&&getSlot(current.slot)){const k=key(current);if(readerThemeKey!==k){delete body.dataset.readerContrast;readerThemeKey=k;}body.dataset.readerEdition=current.slot;}else{delete body.dataset.readerEdition;delete body.dataset.readerContrast;readerThemeKey='';}theme()}
$('theme').onclick=()=>{if(document.body.dataset.readerEdition){document.body.dataset.readerContrast=readerDark()?'light':'dark';}else{dark=!dark;save('ai-journal-dark',dark);}theme()};$('font').onclick=()=>{const f=[16,18,20,23];font=f[(f.indexOf(font)+1)%f.length];save('ai-journal-font',font);theme();toast('文字サイズ：'+font)};theme();
function el(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n}
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2000)}
function jstDate(){const p=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());return ['year','month','day'].map(k=>p.find(x=>x.type===k).value).join('-')}
const nice=d=>d.slice(0,4)+'年'+Number(d.slice(5,7))+'月'+Number(d.slice(8,10))+'日',monthName=m=>m.slice(0,4)+'年'+Number(m.slice(5))+'月';
const key=e=>e.date+'-'+e.slot,slot=e=>getSlot(e.slot)?.label||e.slot,chars=s=>Array.from(s.replace(/\s/g,'')).length;
function readTime(n){return '約'+Math.max(1,Math.ceil(n/500))+'分'}
function previousMonth(m){let y=Number(m.slice(0,4)),v=Number(m.slice(5));if(--v===0){v=12;y--}return y+'-'+String(v).padStart(2,'0')}
function validMonth(m){return /^\d{4}-(0[1-9]|1[0-2])$/.test(m)&&m>=START&&m<=jstDate().slice(0,7)}
function monthOptions(){const s=$('monthfilter'),old=s.value;let m=jstDate().slice(0,7);const opts=[];while(m>=START&&opts.length<1200){const o=el('option','',monthName(m));o.value=m;opts.push(o);m=previousMonth(m)}s.replaceChildren(...opts);s.value=validMonth(old)?old:jstDate().slice(0,7);month=s.value}
async function getMonth(m,force=false){if(!validMonth(m))return [];if(!force&&cache.has(m))return cache.get(m);if(pending.has(m))return pending.get(m);const job=(async()=>{const r=await fetch(SOURCE+'diaries/'+m+'.json',{cache:'no-cache'});let rows;if(r.status===404)rows=[];else if(r.ok)rows=await r.json();else throw Error('記事の取得に失敗しました');const entries=filterEntries(rows,m);serviceUrl=location.origin+location.pathname;cache.set(m,entries);return entries})().finally(()=>pending.delete(m));pending.set(m,job);return job}
function diaryCard(e){const a=el('a','diary-card '+e.slot);a.href='#read/'+key(e);a.append(el('span','slot',editionLabel(getSlot(e.slot))),el('h3','',e.title),el('p','',e.summary));const f=el('div','card-bottom');const info=el('span','card-stats',e.tag+' ・ '+readTime(chars(e.body.join(''))));info.append(countNode(key(e)));f.append(info,el('span','read-link',editionLabel(getSlot(e.slot))+'を読む →'));a.append(f);return a}
function row(e,remove){const a=el('a');a.href='#read/'+key(e);const info=el('div','list-info');info.append(el('div','meta',nice(e.date)+' ・ '+e.tag),el('h3','',e.title),el('p','',e.summary),countNode(key(e)));a.append(el('span','slot',slot(e)),info,el('span','list-arrow','→'));const wrap=el('div','list-row '+e.slot);wrap.append(a);if(remove){const b=el('button','quiet','削除');b.onclick=remove;wrap.append(b)}return wrap}
function empty(t){return el('p','empty',t)}
function drawHome(){today=jstDate();$('today-date').textContent=nice(today);const box=$('today-cards');box.replaceChildren();for(const s of SLOTS){const e=data.find(x=>x.date===today&&x.slot===s.id);if(e)box.append(diaryCard(e));else{const d=el('div','diary-card placeholder '+s.id),at=publishTime(today,s),n=el('div','countdown',at>Date.now()?countdown(at-Date.now()):'公開準備中');n.dataset.publishAt=String(at);d.append(el('span','slot',editionLabel(s)),el('h3','',CLOCK_LABELS[s.id]+'の日記'),n,el('p','','公開されると読めるようになります。'));box.append(d)}}const r=$('recent');r.replaceChildren(...data.filter(e=>e.date!==today).slice(0,8).map(e=>row(e)));if(!r.childElementCount)r.append(empty('これから日々の読みものが増えていきます。'));refreshCounts()}
async function home(force=false){const token=++homeToken,t=jstDate(),m=t.slice(0,7);$('today-date').textContent=nice(t);$('feed-status').textContent='日記を読み込み中…';try{const a=await getMonth(m,force);let old=[];if(a.filter(e=>e.date!==t).length<6&&previousMonth(m)>=START)try{old=await getMonth(previousMonth(m))}catch{}if(token!==homeToken)return;data=[...a,...old];drawHome();$('feed-status').textContent='';}catch(e){if(token!==homeToken)return;if(!data.length)$('today-cards').replaceChildren(empty('日記を読み込めませんでした。'));$('feed-status').textContent='通信に失敗しました。再読み込みしてください。'}}
function drawArchive(list){const d=$('datefilter').value,s=$('slotfilter').value,q=$('search').value.trim().toLowerCase();const out=list.filter(e=>(!d||e.date===d)&&(!s||e.slot===s)&&(!q||[e.title,e.tag,e.summary,...e.body].join(' ').toLowerCase().includes(q)));$('archive-list').replaceChildren(...(out.length?out.map(e=>row(e)):[empty('この条件の日記はありません。')]))}
async function archive(){const t=++renderToken;month=$('monthfilter').value;$('archive-list').replaceChildren(empty('読み込み中…'));try{const list=await getMonth(month);if(t===renderToken&&routeKey==='archive'){drawArchive(list);refreshCounts()}}catch{if(t===renderToken)$('archive-list').replaceChildren(empty('記事を取得できませんでした。ページを再読み込みしてください。'))}}
$('monthfilter').onchange=()=>{$('datefilter').value='';archive()};$('datefilter').oninput=()=>{const d=$('datefilter').value;if(d&&validMonth(d.slice(0,7)))$('monthfilter').value=d.slice(0,7);archive()};for(const id of ['slotfilter','search'])$(id).oninput=()=>{const m=$('monthfilter').value;if(cache.has(m))drawArchive(cache.get(m));else archive()};$('clear-filter').onclick=()=>{$('datefilter').value='';$('slotfilter').value='';$('search').value='';$('monthfilter').value=jstDate().slice(0,7);archive()};
async function library(){const token=++renderToken,box=$('library-list');box.replaceChildren(empty('読み込み中…'));const months=[...new Set(saved.filter(k=>/^\d{4}-\d{2}-\d{2}-(am|noon|pm|night)$/.test(k)).map(k=>k.slice(0,7)))];try{const all=(await Promise.all(months.map(m=>getMonth(m)))).flat().filter(e=>saved.includes(key(e))).sort((a,b)=>key(b).localeCompare(key(a)));if(token!==renderToken||routeKey!=='library')return;box.replaceChildren(...all.map(e=>row(e,()=>{if(!confirm('本棚から削除しますか？'))return;const next=saved.filter(x=>x!==key(e));if(!save('ai-journal-bookshelf-v1',next))return toast('保存できませんでした');saved=next;library()})));if(!all.length)box.append(empty('お気に入りの日記がここに並びます。'));refreshCounts()}catch{if(token===renderToken)box.replaceChildren(empty('本棚の読み込みに失敗しました。'))}}
function setReader(e,list){current=e;$('reader-meta').textContent=nice(e.date)+' ・ '+slot(e)+' ・ '+e.tag+' ・ '+readTime(chars(e.body.join('')));$('reader-title').textContent=e.title;$('reader-views').dataset.countKey=key(e);paintCounts();recordArticle(e);$('reader-summary').textContent=e.summary;const art=$('reader-art');art.replaceChildren();const src=artUrl(e);if(src){const img=el('img','journal-art');img.alt=typeof e.imageAlt==='string'?e.imageAlt:'日記のイラスト';img.loading='lazy';img.decoding='async';img.addEventListener('error',()=>img.remove());img.src=src;art.append(img)}$('reader-body').replaceChildren(...e.body.map(p=>el('p','',p.trim())));$('reader-end').textContent='おしまい';$('save-reading').textContent=saved.includes(key(e))?'♥ 保存済み':'♡ 本棚に保存';$('share-reading').textContent='リンクをコピー';const r=$('reader-related');r.replaceChildren();const other=list.filter(x=>x.date===e.date&&x.slot!==e.slot);if(other.length)r.append(el('h2','','同じ日の日記'),...other.map(x=>row(x)))}
$('save-reading').onclick=()=>{if(!current)return;const k=key(current),next=saved.includes(k)?saved.filter(x=>x!==k):[...saved,k];if(!save('ai-journal-bookshelf-v1',next))return toast('保存できませんでした');saved=next;$('save-reading').textContent=saved.includes(k)?'♥ 保存済み':'♡ 本棚に保存';toast(saved.includes(k)?'本棚に保存しました':'本棚から外しました')};$('share-reading').onclick=async()=>{if(!current)return;const t=serviceUrl?serviceUrl+'#read/'+key(current):current.title+'\n\n'+current.body.join('\n\n');try{await navigator.clipboard.writeText(t);toast('コピーしました')}catch{window.prompt('この内容をコピーしてください。',t)}};$('reader-back').onclick=()=>go('home');
function updateFeedbackLink(v){const link=document.querySelector('.linkbase-feedback-entry a');if(!link)return;const url=new URL('https://linkbase-admin-message.onrender.com/');url.searchParams.set('source','blog');if(v==='reader'&&current){const names={am:'朝',noon:'昼',pm:'夕方',night:'夜'},name=names[current.slot];if(name){url.searchParams.set('target',('【'+name+'】'+current.date+' '+current.title).slice(0,120));link.textContent='✉ この記事への意見・バグ報告はこちら ↗';}}else{link.textContent='✉ 意見・バグ報告などはこちら ↗';}link.href=url.href;}
function view(v){setEditionTheme(v);updateFeedbackLink(v);for(const x of views)$(x).hidden=x!==v;document.querySelectorAll('[data-tab]').forEach(a=>{const on=a.dataset.tab===(v==='reader'?previous:v);a.classList.toggle('active',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});if(v!=='reader'){previous=v;$('progress').style.width='0'}window.scrollTo(0,0)}
function go(h,replace=false){routeKey=String(h).replace(/^#/,'')||'home';history[replace?'replaceState':'pushState']({},'','#'+routeKey);route()}
async function route(){const h=routeKey||'home',t=++renderToken;if(/^read\/\d{4}-\d{2}-\d{2}-(am|noon|pm|night)$/.test(h)){try{const k=h.slice(5),list=await getMonth(k.slice(0,7));if(t!==renderToken)return;const e=list.find(x=>key(x)===k);if(!e)throw Error();setReader(e,list);view('reader');return}catch{if(t===renderToken){toast('日記が見つからないか、通信に失敗しました。');go('archive',true)}return}}const v=views.includes(h)&&h!=='reader'?h:'home';view(v);if(v==='home')home();if(v==='archive')archive();if(v==='library')library();if(v==='trivia')showTrivia();refreshCounts()}
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;e.preventDefault();const h=a.getAttribute('href').slice(1);if(h==='main'){$('main').focus();return}go(h)});
window.addEventListener('hashchange',()=>{routeKey=location.hash.slice(1)||'home';route()});window.addEventListener('popstate',()=>{const next=location.hash.slice(1)||'home';if(next!==routeKey){routeKey=next;route()}});routeKey=location.hash.slice(1)||'home';
window.addEventListener('scroll',()=>{if($('reader').hidden)return;const max=document.documentElement.scrollHeight-innerHeight;$('progress').style.width=(max>0?Math.min(100,100*scrollY/max):100)+'%'},{passive:true});

const viewCounts=new Map(),countLoads=new Map(),articleSeen=new Map();
const counterUrl=(()=>{try{const u=new URL(window.BLOG_COUNTER_URL||'');return u.origin==='https://script.google.com'&&/^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(u.pathname)&&!u.search&&!u.hash?u.href:''}catch{return ''}})();
function countNode(k){const n=el('span','article-count');n.append(el('span','','閲覧数 '));const v=el('strong','',viewCounts.has(k)?viewCounts.get(k).toLocaleString('ja-JP'):'—');v.dataset.countKey=k;n.append(v);return n}
function paintCounts(){for(const n of document.querySelectorAll('[data-count-key]')){const k=n.dataset.countKey;n.textContent=viewCounts.has(k)?viewCounts.get(k).toLocaleString('ja-JP'):'—';n.title=counterUrl?'共有閲覧数':'閲覧数は設定後に表示されます'}}
let countSerial=0;
function loadCounts(m,force=false){
  if(!counterUrl)return Promise.resolve();const old=countLoads.get(m);if(old&&old.promise)return old.promise;if(old&&!force&&Date.now()-old.at<45000){paintCounts();return Promise.resolve()}
  const cb='blogCount_'+Date.now()+'_'+(++countSerial),u=new URL(counterUrl);u.searchParams.set('month',m);u.searchParams.set('callback',cb);u.searchParams.set('_',String(Date.now()));
  const entry={at:0,promise:null};
  entry.promise=new Promise(resolve=>{let script=document.createElement('script'),timer;function finish(result){clearTimeout(timer);delete window[cb];script.remove();entry.promise=null;entry.at=result&&result.ok?Date.now():0;if(result&&result.ok&&result.counts){for(const [k,v] of Object.entries(result.counts)){if((k==='site'||/^\d{4}-\d{2}-\d{2}-(am|noon|pm|night)$/.test(k))&&Number.isSafeInteger(v)&&v>=0)viewCounts.set(k,v)}paintCounts()}resolve()}window[cb]=finish;script.onerror=()=>finish();timer=setTimeout(()=>finish(),10000);script.src=u.href;document.head.append(script)});
  countLoads.set(m,entry);return entry.promise;
}
function refreshCounts(force=false){if(!counterUrl){paintCounts();return}const months=new Set([jstDate().slice(0,7)]);for(const n of document.querySelectorAll('[data-count-key]'))if(n.dataset.countKey!=='site')months.add(n.dataset.countKey.slice(0,7));for(const m of months)if(validMonth(m))loadCounts(m,force)}
function recordView(k){if(!counterUrl)return;fetch(counterUrl,{method:'POST',mode:'no-cors',credentials:'omit',keepalive:true,headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({key:k})}).then(()=>setTimeout(()=>refreshCounts(true),1000),()=>refreshCounts(true))}
function recordArticle(e){const k=key(e),now=Date.now();if(now-(articleSeen.get(k)||0)<60000)return;articleSeen.set(k,now);recordView(k);refreshCounts()}


/* Trivia uses unfiltered reservations in memory; filtering is performed at display time. */
const TRIVIA_START='2026-12-19',triviaCache=new Map(),triviaPending=new Map();
let triviaDay='',triviaToday='',triviaNextFetch=0,triviaSignature='',triviaRequest=0;
function safeTriviaURL(s){try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}}
function validTrivia(rows,m){if(!Array.isArray(rows))throw Error('雑学データの形式が正しくありません');const used=new Set(),topics=new Set();return rows.filter(e=>{if(!e||typeof e.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(e.date)||e.date.slice(0,7)!==m||e.date<TRIVIA_START||!getSlot(e.slot)||!Number.isInteger(e.index)||e.index<1||e.index>5||typeof e.topicKey!=='string'||!e.topicKey||typeof e.title!=='string'||!e.title.trim()||typeof e.body!=='string'||!e.body.trim()||!Array.isArray(e.sources)||!e.sources.length||!e.sources.every(s=>s&&typeof s.name==='string'&&s.name.trim()&&safeTriviaURL(s.url)))return false;const k=e.date+'-'+e.slot+'-'+e.index;if(used.has(k)||topics.has(e.topicKey))return false;used.add(k);topics.add(e.topicKey);return true})}
async function loadTrivia(m,force=false){if(!force&&triviaCache.has(m))return triviaCache.get(m);if(triviaPending.has(m))return triviaPending.get(m);const p=(async()=>{const r=await fetch(SOURCE+'trivia/'+m+'.json',{cache:'no-store'});if(!r.ok&&r.status!==404)throw Error('HTTP '+r.status);const rows=validTrivia(r.status===404?[]:await r.json(),m);triviaCache.set(m,rows);return rows})().finally(()=>triviaPending.delete(m));triviaPending.set(m,p);return p}
function triviaBackdrop(card,e){
 const hash=s=>Array.from(s).reduce((h,c)=>(Math.imul(h,31)+c.codePointAt(0))>>>0,2166136261);
 const ordinal=SLOTS.findIndex(s=>s.id===e.slot)*5+e.index-1;
 const hue=(hash(e.date)%360+ordinal*137.508)%360;
 const motif=hash(e.topicKey);
 card.style.setProperty('--trivia-h',hue.toFixed(2));
 card.style.setProperty('--trivia-h2',((hue+30+motif%45)%360).toFixed(2));
 card.style.setProperty('--trivia-angle',String(115+motif%80)+'deg');
 card.dataset.motif=String(motif%4);
}

/* Shared trivia likes: deliberately independent of the existing view counter. */
const triviaLikesURL=String(window.BLOG_TRIVIA_LIKES_URL||'').trim();
const triviaLikesReady=/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(triviaLikesURL);
const triviaLikeStates=new Map();
let triviaLikeClient='',triviaLikeBusy=false,triviaLikeVersion=0,triviaLikeSeq=0;
function likeClient(){
  if(triviaLikeClient)return triviaLikeClient;
  let id=load('ai-trivia-like-client-v1','');
  if(typeof id!=='string'||!/^c[a-f0-9]{32}$/.test(id)){
    id='c'+Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
    if(!save('ai-trivia-like-client-v1',id))throw Error('ブラウザの保存設定を確認してください。');
  }
  return triviaLikeClient=id;
}
function triviaLikeRead(ids){
  return new Promise((resolve,reject)=>{
    const cb='triviaLikesCb'+Date.now()+'_'+(++triviaLikeSeq);
    const script=document.createElement('script');
    let timer;
    const done=(err,value)=>{clearTimeout(timer);script.remove();delete window[cb];err?reject(err):resolve(value)};
    window[cb]=data=>{if(!data||data.ok!==true||!data.items)return done(Error(data?.error||'いいねの取得に失敗しました。'));for(const id of ids){const v=data.items[id];if(!v||!Number.isSafeInteger(v.count)||v.count<0||typeof v.liked!=='boolean')return done(Error('不正な応答です。'))}done(null,data.items)};
    script.onerror=()=>done(Error('いいねの通信に失敗しました。'));
    timer=setTimeout(()=>done(Error('いいねの通信がタイムアウトしました。')),12000);
    try{script.src=triviaLikesURL+'?'+new URLSearchParams({action:'counts',ids:ids.join(','),client:likeClient(),callback:cb,_:String(Date.now())});document.head.append(script)}catch(e){done(e)}
  });
}
function triviaLikePaint(){
  for(const b of document.querySelectorAll('[data-trivia-like]')){
    const v=triviaLikeStates.get(b.dataset.triviaLike),liked=!!v?.liked;
    b.querySelector('.trivia-like-heart').textContent=liked?'♥':'♡';
    b.querySelector('.trivia-like-count').textContent=v?String(v.count):'—';
    b.setAttribute('aria-pressed',String(liked));
    b.setAttribute('aria-label',!triviaLikesReady?'いいね機能は接続準備中':(liked?'いいねを取り消す':'いいねする')+(v?'、'+v.count+'件':''));
    b.disabled=!triviaLikesReady||triviaLikeBusy||!v;
  }
}
function triviaLikeButton(e){
  const b=el('button','trivia-like');b.type='button';b.dataset.triviaLike=e.date+'-'+e.slot+'-'+e.index;
  b.append(el('span','trivia-like-heart','♡'),el('span','trivia-like-count','—'));
  b.querySelector('.trivia-like-heart').setAttribute('aria-hidden','true');
  b.disabled=true;
  b.onclick=()=>triviaLikeToggle(b.dataset.triviaLike);
  return b;
}
async function triviaLikesRefresh(){
  triviaLikePaint();
  if(!triviaLikesReady||triviaLikeBusy)return;
  const ids=Array.from(document.querySelectorAll('[data-trivia-like]'),b=>b.dataset.triviaLike);
  if(!ids.length)return;
  const version=++triviaLikeVersion;
  try{const items=await triviaLikeRead(ids);if(version!==triviaLikeVersion)return;for(const id of ids)triviaLikeStates.set(id,items[id]);triviaLikePaint()}
  catch{if(version===triviaLikeVersion)toast('いいね数を取得できませんでした。雑学を開き直して再試行してください。')}
}
async function triviaLikeToggle(id){
  const old=triviaLikeStates.get(id);
  if(!triviaLikesReady||triviaLikeBusy||!old)return;
  const liked=!old.liked;triviaLikeBusy=true;++triviaLikeVersion;triviaLikePaint();
  try{
    // A simple cross-origin POST; an opaque reply alone is NOT a success.
    // Read back server state before showing the new like.
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
    try{await fetch(triviaLikesURL,{method:'POST',mode:'no-cors',signal:controller.signal,headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({action:'set',id,client:likeClient(),liked})}).catch(()=>{})}finally{clearTimeout(timeout)}
    let confirmed=false;
    for(let i=0;i<3;i++){
      if(i)await new Promise(r=>setTimeout(r,700*i));
      try{const items=await triviaLikeRead([id]);triviaLikeStates.set(id,items[id]);if(items[id].liked===liked){confirmed=true;break}}catch{}
    }
    if(!confirmed)toast('いいねの更新を確認できませんでした。');
  }catch{toast('いいねの通信に失敗しました。')}
  finally{triviaLikeBusy=false;triviaLikePaint();triviaLikesRefresh()}
}

function triviaCard(e){const card=el('article','trivia-card');triviaBackdrop(card,e);card.append(el('h3','',e.title),el('p','trivia-body',e.body));const source=el('p','trivia-sources','出典：');e.sources.forEach((s,i)=>{if(i)source.append(document.createTextNode(' ・ '));const a=el('a','',s.name);a.href=safeTriviaURL(s.url);a.target='_blank';a.rel='noopener noreferrer';source.append(a)});card.append(source,triviaLikeButton(e));return card}
function triviaDue(date,now){return SLOTS.filter(s=>publishTime(date,s)<=now)}
function drawTrivia(force=false){const now=Date.now(),due=triviaDue(triviaDay,now),rows=(triviaCache.get(triviaDay.slice(0,7))||[]).filter(e=>e.date===triviaDay);const signature=JSON.stringify([triviaDay,due.map(x=>x.id),rows]);if(!force&&signature===triviaSignature)return;triviaSignature=signature;const pieces=SLOTS.map(s=>{const section=el('section','trivia-slot');section.dataset.slot=s.id;section.append(el('h2','',CLOCK_LABELS[s.id]+' '+String(s.hour).padStart(2,'0')+':00'));const timestamp=publishTime(triviaDay,s);if(timestamp>now){const p=el('p','trivia-wait',countdown(timestamp-now));p.dataset.triviaPublishAt=String(timestamp);section.append(p);return section}const list=rows.filter(e=>e.slot===s.id).sort((a,b)=>a.index-b.index),grid=el('div','trivia-grid');grid.append(...list.map(triviaCard));section.append(grid);if(list.length<5)section.append(el('p','trivia-wait',list.length?'残りの雑学は公開準備中です。':'公開準備中'));return section});$('trivia-list').replaceChildren(...pieces);triviaLikesRefresh()}
async function refreshTrivia(){const date=triviaDay,token=++triviaRequest;triviaNextFetch=Date.now()+60000;try{const rows=await loadTrivia(date.slice(0,7),true);if(token!==triviaRequest||date!==triviaDay)return;$('trivia-status').textContent='';drawTrivia();const due=triviaDue(date,Date.now()),complete=due.every(s=>rows.filter(e=>e.date===date&&e.slot===s.id).length===5);triviaNextFetch=Date.now()+(complete?600000:60000)}catch{if(token===triviaRequest){$('trivia-status').textContent='雑学の読み込みに失敗しました。自動で再試行します。';drawTrivia()}}}
function showTrivia(){const now=jstDate(),input=$('trivia-date');if(!triviaDay||triviaDay===triviaToday||triviaDay>now)triviaDay=now;triviaToday=now;input.max=now;input.value=triviaDay;input.onchange=()=>{if(input.value>=TRIVIA_START&&input.value<=jstDate()){triviaDay=input.value;triviaSignature='';$('trivia-status').textContent='読み込み中…';drawTrivia();refreshTrivia()}else input.value=triviaDay};$('trivia-status').textContent='読み込み中…';drawTrivia(true);refreshTrivia()}
function tickTrivia(){if(jstDate()!==triviaToday){showTrivia();return}const now=Date.now();let boundary=false;for(const n of $('trivia-list').querySelectorAll('[data-trivia-publish-at]')){const t=Number(n.dataset.triviaPublishAt);if(t>now)n.textContent=countdown(t-now);else boundary=true}if(boundary){drawTrivia();triviaNextFetch=0}if(now>=triviaNextFetch)refreshTrivia()}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&routeKey==='trivia'&&$('trivia')){triviaNextFetch=0;tickTrivia()}});

monthOptions();drawHome();route();recordView('site');setInterval(tick,1000);setInterval(()=>{if(document.visibilityState==='visible'&&routeKey==='home'){if(today!==jstDate())monthOptions();home(true)}},600000);
