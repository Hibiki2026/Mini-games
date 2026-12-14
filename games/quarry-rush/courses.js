import {createCourse,deleteCourse,editCourse,lapLabel,readCourses} from './course-store.js?v=landmark12';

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
let path=[], active=null, points=null, closed=false, crossings=[];
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function angle(a,b,c){return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);}
function intersections(track,loop) {
  const hits=[], count=track.length-(loop?0:1);
  for(let i=0;i<count;i++){
    const a=track[i],b=track[(i+1)%track.length];
    for(let j=i+2;j<count;j++){
      if(loop&&i===0&&j===count-1)continue;
      const c=track[j],d=track[(j+1)%track.length];
      const u=angle(a,b,c),v=angle(a,b,d),w=angle(c,d,a),q=angle(c,d,b);
      if(u*v<0&&w*q<0){
        const t=w/(w-q);
        hits.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);
      }
    }
  }
  return hits;
}
function convert() {
  const scale=.48, picked=[];
  for(const p of path)if(!picked.length||distance(p,picked.at(-1))>=13)picked.push(p);
  if(path.length&&picked.length&&distance(path.at(-1),picked.at(-1))>=6)picked.push(path.at(-1));
  const mode=$('routeType').value;
  const loop=mode==='loop'||mode==='auto'&&picked.length>1&&distance(picked[0],picked.at(-1))<=47;
  if(loop&&picked.length>1&&distance(picked[0],picked.at(-1))<20)picked.pop();
  const base={closed:loop,crossings:[]};
  if(picked.length<8)return {...base,error:'もう少し長いルートを描く'};
  const hits=intersections(picked,loop);
  if(hits.length)return {...base,crossings:hits,error:loop?'赤丸が交差地点。紫の点線は自動の戻り道。':'赤丸が描いた道路の交差地点。'};
  let length=0;
  for(let i=0;i<picked.length-(loop?0:1);i++)length+=distance(picked[i],picked[(i+1)%picked.length]);
  if(length<(loop?320:220))return {...base,error:'車が走れるようにルートをもう少し長く描く'};
  if(loop) {
    const xs=picked.map(p=>p[0]),ys=picked.map(p=>p[1]);
    if(Math.min(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys))<47)
      return {...base,error:'車が曲がれるように、もっと大きく一周を描く'};
  }
  const stride=Math.ceil(picked.length/90), sampled=picked.filter((_,i)=>i%stride===0);
  if(!loop&&sampled.at(-1)!==picked.at(-1))sampled.push(picked.at(-1));
  if(loop&&sampled.length>2&&distance(sampled[0],sampled.at(-1))<13)sampled.pop();
  const smooth=[];
  if(!loop)smooth.push(sampled[0]);
  for(let i=0;i<sampled.length-(loop?0:1);i++){
    const a=sampled[i],b=sampled[(i+1)%sampled.length];
    smooth.push([a[0]*.76+b[0]*.24,a[1]*.76+b[1]*.24],[a[0]*.24+b[0]*.76,a[1]*.24+b[1]*.76]);
  }
  if(!loop)smooth.push(sampled.at(-1));
  const route=smooth.reduce((out,p)=>{if(!out.length||distance(out.at(-1),p)>8)out.push(p);return out;},[]);
  const curvedHits=intersections(route,loop);
  if(curvedHits.length)return {...base,crossings:curvedHits,error:'道路をなめらかにしたときに赤丸で交差する。'};
  const origin=route[0];
  return {...base,points:route.map(p=>[Math.round((p[0]-origin[0])*scale*10)/10,Math.round((p[1]-origin[1])*scale*10)/10])};
}
function validateDrawing() {
  const route=convert();
  points=route.points??null;closed=route.closed;crossings=route.crossings;
  $('save').disabled=!points;
  if(points)window.FirstPlay?.hit('draw');
  $('guide').textContent=route.error??(closed?'周回コース。紫の点線で始点に戻る。':'片道コース。緑がスタート、黄色がゴール。');
  paint();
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
  ctx.lineJoin=ctx.lineCap='round';ctx.strokeStyle='#222c35';ctx.lineWidth=35;ctx.stroke();
  ctx.strokeStyle=points||active!==null?'#ffbe6c':'#ec8a7d';ctx.lineWidth=3;ctx.setLineDash([9,9]);ctx.stroke();ctx.setLineDash([]);
  if(active===null&&closed&&path.length>1) {
    ctx.beginPath();ctx.moveTo(...path.at(-1));ctx.lineTo(...path[0]);
    ctx.strokeStyle='#c9a8ff';ctx.lineWidth=4;ctx.setLineDash([8,6]);ctx.stroke();ctx.setLineDash([]);
  }
  ctx.beginPath();ctx.fillStyle='#85e5d0';ctx.arc(...path[0],9,0,Math.PI*2);ctx.fill();
  if(active===null&&!closed&&path.length>1){
    ctx.beginPath();ctx.fillStyle='#ffcf75';ctx.arc(...path.at(-1),10,0,Math.PI*2);ctx.fill();
  }
  for(const [x,y] of crossings){
    ctx.beginPath();ctx.strokeStyle='#ff4f65';ctx.lineWidth=5;ctx.arc(x,y,13,0,Math.PI*2);ctx.stroke();
    ctx.beginPath();ctx.fillStyle='#ff4f65';ctx.arc(x,y,4,0,Math.PI*2);ctx.fill();
  }
}
function position(e){
  const r=draw.getBoundingClientRect();
  return [Math.min(984,Math.max(16,(e.clientX-r.left)*1000/r.width)),Math.min(684,Math.max(16,(e.clientY-r.top)*700/r.height))];
}
if(!management){
  draw.onpointerdown=e=>{
    if(active!==null||e.button!==0)return;
    e.preventDefault();active=e.pointerId;draw.setPointerCapture(active);
    path=[position(e)];points=null;crossings=[];closed=false;$('save').disabled=true;paint();
  };
  draw.onpointermove=e=>{
    if(e.pointerId!==active)return;
    const p=position(e);
    if(distance(path.at(-1),p)>5){path.push(p);paint();}
  };
  draw.onpointerup=e=>{
    if(e.pointerId!==active)return;
    path.push(position(e));active=null;
    validateDrawing();
  };
  draw.onpointercancel=()=>{active=null;points=null;paint();};
  $('routeType').onchange=()=>{if(path.length&&active===null)validateDrawing();};
  $('clear').onclick=()=>{path=[];points=null;crossings=[];closed=false;$('save').disabled=true;$('guide').textContent='ドラッグして一筆で描く。';paint();};
  $('save').onclick=()=>{if(points)ask('コースに名前をつける','',value=>{
    createCourse(value,points,closed);location.href='courses.html?v=damage16&view=manage';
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
    for(const [label,value] of [['作成日時',date],['プレイ回数',(entry.plays||0)+'回'],[entry.closed===false?'ベストタイム':'ベストラップ',lapLabel(entry.best)]]) {
      const info=node('div');info.append(node('dt',label),node('dd',value));meta.append(info);
    }
    const buttons=node('div',undefined,'row'), play=node('a','プレイ','action primary');
    play.href='index.html?v=damage16&custom='+encodeURIComponent(entry.id);
    const rename=node('button','名前変更'), remove=node('button','削除');
    rename.onclick=()=>ask('コース名を変更',entry.name,value=>{editCourse(entry.id,{name:value});renderList();});
    remove.onclick=()=>ask('コースを削除','',()=>{deleteCourse(entry.id);renderList();},true,entry.name+' を削除する');
    buttons.append(play,rename,remove);card.append(heading,meta,buttons);root.append(card);
  }
}
if(management)renderList();
