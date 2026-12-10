import {createCourse,deleteCourse,editCourse,lapLabel,readCourses} from './course-store.js';

const $=id=>document.getElementById(id);
const management=new URLSearchParams(location.search).get('view')==='manage';
$('drawing').hidden=management;
$('management').hidden=!management;
$('heading').textContent=management?'コースの管理':'コースを描く';
const dialog=$('courseDialog'), form=$('courseForm'), name=$('courseName');
let pending=null;
$('cancel').onclick=()=>dialog.close();
function ask(title,value,perform,removing=false,info='') {
  $('dialogTitle').textContent=title;
  $('dialogInfo').textContent=info;
  $('nameField').hidden=removing;
  name.disabled=removing;
  name.value=value;
  $('confirm').textContent=removing?'削除':'保存';
  pending=perform;dialog.showModal();
  if(!removing){name.focus();name.select();}
}
form.onsubmit=e=>{
  e.preventDefault();
  try {pending?.(name.value);dialog.close();}
  catch(error) {$('dialogInfo').textContent=error.message||'保存できなかった';}
};
const draw=$('pad'), ctx=draw.getContext('2d');
let path=[], active=null, points=null;
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function angle(a,b,c){return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);}
function overlaps(track) {
  for(let i=0;i<track.length;i++){
    const a=track[i],b=track[(i+1)%track.length];
    for(let j=i+2;j<track.length;j++){
      if(i===0&&j===track.length-1)continue;
      const c=track[j],d=track[(j+1)%track.length];
      if(angle(a,b,c)*angle(a,b,d)<0&&angle(c,d,a)*angle(c,d,b)<0)return true;
    }
  }
  return false;
}
function convert() {
  const scale=.48;
  const picked=[];
  for(const p of path)if(!picked.length||distance(p,picked.at(-1))>=15)picked.push(p);
  if(picked.length>1&&distance(picked[0],picked.at(-1))<24)picked.pop();
  if(picked.length<8)return {error:'もう少し長いルートを描く'};
  if(overlaps(picked))return {error:'道が交差している。交差しないルートを描く'};
  let length=0;for(let i=0;i<picked.length;i++)length+=distance(picked[i],picked[(i+1)%picked.length]);
  const xs=picked.map(p=>p[0]), ys=picked.map(p=>p[1]);
  if(length<320||Math.min(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys))<47)
    return {error:'車が曲がれるように、もっと大きく一周を描く'};
  const stride=Math.ceil(picked.length/65), sampled=picked.filter((_,i)=>i%stride===0);
  if(sampled.length>2&&distance(sampled[0],sampled.at(-1))<18)sampled.pop();
  const smooth=sampled.flatMap((a,i)=>{
    const b=sampled[(i+1)%sampled.length];
    return [[a[0]*.76+b[0]*.24,a[1]*.76+b[1]*.24],[a[0]*.24+b[0]*.76,a[1]*.24+b[1]*.76]];
  });
  const route=smooth.reduce((out,p)=>{if(!out.length||distance(out.at(-1),p)>10)out.push(p);return out;},[]);
  if(overlaps(route))return {error:'道路の交差をほどいてから保存する'};
  const origin=route[0];
  return {points:route.map(p=>[Math.round((p[0]-origin[0])*scale*10)/10,Math.round((p[1]-origin[1])*scale*10)/10])};
}
function paint() {
  ctx.fillStyle='#263744';ctx.fillRect(0,0,1000,700);
  ctx.strokeStyle='#324955';ctx.lineWidth=1;
  ctx.beginPath();
  for(let x=0;x<=1000;x+=32){ctx.moveTo(x,0);ctx.lineTo(x,700);}
  for(let y=0;y<=700;y+=32){ctx.moveTo(0,y);ctx.lineTo(1000,y);}
  ctx.stroke();
  if(path.length===0)return;
  ctx.beginPath();ctx.moveTo(...path[0]);
  for(const p of path.slice(1))ctx.lineTo(...p);
  if(active===null&&points)ctx.closePath();
  ctx.lineJoin=ctx.lineCap='round';ctx.strokeStyle='#222c35';ctx.lineWidth=35;ctx.stroke();
  ctx.strokeStyle=points||active!==null?'#ffbe6c':'#ec8a7d';ctx.lineWidth=3;ctx.setLineDash([9,9]);ctx.stroke();ctx.setLineDash([]);
  ctx.beginPath();ctx.fillStyle='#85e5d0';ctx.arc(...path[0],9,0,Math.PI*2);ctx.fill();
}
function position(e){
  const r=draw.getBoundingClientRect();
  return [Math.min(984,Math.max(16,(e.clientX-r.left)*1000/r.width)),Math.min(684,Math.max(16,(e.clientY-r.top)*700/r.height))];
}
if(!management){
  draw.onpointerdown=e=>{
    if(active!==null||e.button!==0)return;
    e.preventDefault();active=e.pointerId;draw.setPointerCapture(active);
    path=[position(e)];points=null;$('save').disabled=true;paint();
  };
  draw.onpointermove=e=>{
    if(e.pointerId!==active)return;
    const p=position(e);
    if(distance(path.at(-1),p)>5){path.push(p);paint();}
  };
  draw.onpointerup=e=>{
    if(e.pointerId!==active)return;
    path.push(position(e));active=null;
    const route=convert();points=route.points??null;
    $('save').disabled=!points;$('guide').textContent=route.error??'スタート地点は緑の点。保存してレースで走れる。';paint();
  };
  draw.onpointercancel=()=>{active=null;points=null;paint();};
  $('clear').onclick=()=>{path=[];points=null;$('save').disabled=true;$('guide').textContent='ドラッグして一筆で描く。';paint();};
  $('save').onclick=()=>{if(points)ask('コースに名前をつける','',value=>{
    createCourse(value,points);location.href='courses.html?view=manage';
  });};
  paint();
}

function node(tag,text,className) {
  const element=document.createElement(tag);
  if(text!==undefined)element.textContent=text;
  if(className)element.className=className;
  return element;
}
function renderList() {
  const root=$('courseList');
  const all=readCourses().sort((a,b)=>b.createdAt-a.createdAt);
  $('empty').hidden=all.length!==0;root.replaceChildren();
  for(const entry of all) {
    const card=node('article',undefined,'panel');
    const heading=node('h2',entry.name), meta=node('dl',undefined,'courseMeta');
    const date=new Date(entry.createdAt).toLocaleString('ja-JP',{dateStyle:'medium',timeStyle:'short'});
    for(const [label,value] of [['作成日時',date],['プレイ回数',(entry.plays||0)+'回'],['ベストラップ',lapLabel(entry.best)]]) {
      const info=node('div');info.append(node('dt',label),node('dd',value));meta.append(info);
    }
    const buttons=node('div',undefined,'row'), play=node('a','プレイ','action primary');
    play.href='index.html?v=world11&custom='+encodeURIComponent(entry.id);
    const rename=node('button','名前変更'), remove=node('button','削除');
    rename.onclick=()=>ask('コース名を変更',entry.name,value=>{editCourse(entry.id,{name:value});renderList();});
    remove.onclick=()=>ask('コースを削除','',()=>{deleteCourse(entry.id);renderList();},true,entry.name+' を削除する');
    buttons.append(play,rename,remove);card.append(heading,meta,buttons);root.append(card);
  }
}
if(management)renderList();
