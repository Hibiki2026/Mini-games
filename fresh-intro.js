/* Original, self-contained game-opening scenes. No game state is changed. */
(() => {
'use strict';
const DURATION=3500, TAU=Math.PI*2;
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const part=(t,a,b)=>clamp((t-a)/(b-a));
const ease=t=>1-Math.pow(1-clamp(t),3);
const mix=(a,b,t)=>a+(b-a)*t;
const cfg={
 'hib-brawl':['ARENA BATTLE','#ffbd43','#312064'],'badminton':['BADMINTON','#caff8b','#183d37'],'eight-ball':['8 BALL','#f3d591','#103e36'],'rope-rush':['ROPE RUSH','#74f9e7','#123451'], 'smart-ball':['SMART BALL','#ffd57f','#61452a'], 'pin-bowling':['BOWLING','#80eaff','#213851'], 'homerun-sign':['BASEBALL','#ffd18b','#394253'], 'tricky-free-kick':['FREE KICK','#99ffd5','#1b5549'], 'block-nuki-volley':['VOLLEYBALL','#ffbbdf','#514364'], 'table-tennis':['TABLE TENNIS','#85eaff','#183b57'], 'giri-slide':['PERFECT STOP','#a4f4ff','#31536c'], 'quarry-rush':['QUARRY RUSH','#ffd38d','#5e4039'], 'crane-game':['CRANE GAME','#ffb9ed','#634769'], shogi:['SHOGI','#ffdda1','#60472e'], othello:['OTHELLO','#a0ffd6','#195d49'], chess:['CHESS','#d2e6ff','#33445c'], suika:['FRUIT MERGE','#ffbb9b','#744e55'], 'collapse-tower':['TOWER STACK','#ffd09a','#5b4844'], 'sway-fruit':['SWAY FRUIT','#87fff1','#165a68'], 'garden-gnome':['GARDEN FLIGHT','#ffe4a6','#395b48'], pacman:['MAZE CHASE','#ffe46f','#172763'], floppy2048:['FLY & MERGE','#f2c4ff','#514367'], 'floppy-bird':['FLIGHT','#faffb5','#396c83'], tetris:['TETRIS','#cbb4ff','#403565'], 'block-blast':['BLOCK BLAST','#ffc6e0','#354c78'], '2048':['2048','#ffe1a5','#715655']};
const rect=(c,x,y,w,h,color,r=0)=>{c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()};
const line=(c,points,color,width=3)=>{c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.strokeStyle=color;c.stroke()};
function circle(c,x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
function text(c,s,x,y,size=22,color='#fff',align='center'){c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.font=`900 ${size}px system-ui,sans-serif`;c.fillText(s,x,y)}
function ball(c,x,y,r,col='#f9f6df'){circle(c,x+3,y+5,r,'#0004');let q=c.createRadialGradient(x-r*.35,y-r*.4,1,x,y,r);q.addColorStop(0,'#fff');q.addColorStop(.24,col);q.addColorStop(1,'#526478');circle(c,x,y,r,q)}
function sparks(c,x,y,t,color){let p=part(t,.52,.84);if(!p||p>=1)return;c.save();c.globalAlpha=(1-p)*.9;for(let i=0;i<14;i++){let a=i*TAU/14,d=12+95*ease(p);line(c,[[x+Math.cos(a)*d,y+Math.sin(a)*d*.72],[x+Math.cos(a)*(d+10),y+Math.sin(a)*(d+10)*.72]],color,3)}c.restore()}
function tile(c,x,y,n,col='#ffcb83',w=58){rect(c,x-w/2,y-w/2+5,w,w,'#14253780',10);rect(c,x-w/2,y-w/2,w,w,col,10);rect(c,x-w/2+5,y-w/2+4,w-10,4,'#ffffff55',2);text(c,n,x,y+1,w*.32,'#4a3040')}
function frame(c,id,t){
 const [,a,b]=cfg[id], pi=Math.PI, sin=Math.sin,cos=Math.cos;
 const R=(...v)=>rect(c,...v),L=(...v)=>line(c,...v),D=(...v)=>circle(c,...v);
 function at(x,y,r,s,draw){c.save();c.translate(x,y);c.rotate(r);c.scale(s,s);draw();c.restore()}
 function grad(x,y,w,h,...colors){let g=c.createLinearGradient(x,y,x+w,y+h);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
 function glow(x,y,r,color){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');D(x,y,r,g)}
 function poly(points,col){c.beginPath();for(let [x,y] of points)c.lineTo(x,y);c.closePath();c.fillStyle=col;c.fill()}
 function oval(x,y,w,h,col){c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.fillStyle=col;c.fill()}
 function sphere(x,y,r,col){if(r<.1)return;let g=c.createRadialGradient(x-r*.34,y-r*.4,0,x,y,r);['#fff',col,col,'#10172a'].forEach((v,i)=>g.addColorStop([0,.21,.55,1][i],v));D(x,y,r,g);oval(x-r*.33,y-r*.45,r*.19,r*.09,'#fff9')}
 const u=part(t,.09,.58),p=u*u*(3-2*u),q=part(t,.58,.93),kick=sin(q*pi*6)*Math.exp(-5*q);
 function metal(x,y,w,h){R(x,y,w,h,grad(x,y,w,0,'#263144','#97abbc','#fff','#697484','#212638'),4)}
 function hit(x,y,f=q,col=a){if(f<=0||f>=1)return;c.save();c.globalAlpha=(1-f)**2;glow(x,y,130,col+'aa');for(let i=0;i<31;i++){let k=i*2.4,d=(38+i*37%138)*ease(f),X=x+d*cos(k),Y=y+d*sin(k)+60*f*f;L([[X,Y],[X+cos(k)*13,Y+sin(k)*13]],i%2?col:'#fff',i%3+1)}c.restore()}
 R(-400,-800,1600,2000,grad(0,-50,0,480,b,'#0a1020','#050815'));glow(400,145,360,a+'3a');
 for(let i=0;i<65;i++){let x=(i*227+t*37)%820,y=(i*133+490-t*90)%490;D(x,y,1+i%3,a+'38')}
 const wood=grad(0,40,0,380,'#ffdf94','#cb8344','#85432c'),dark='#101724';
 if(['shogi','othello','chess'].includes(id)){
 let sh=id==='shogi',ot=id==='othello',n=sh?9:8,w=396/n;
 at(400,204,-.11+.11*p,1.06-.13*p,()=>{
 c.scale(1,.86);R(-214,-204,428,432,'#080c13',17);R(-210,-210,420,420,sh?wood:grad(-210,0,420,0,'#4e6074',a,'#374859'),12);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
 let x=(i-n/2)*w,y=(j-n/2)*w;R(x,y,w-1,w-1,sh?wood:ot?'#17624e':(i+j)%2?'#445169':'#e7d6b7');
 if(sh)for(let k=1;k<6;k++)L([[x,y+k*7],[x+w,y+k*7+sin(i+k)*3]],'#85402a33',.8);
 }
 function piece(x,y,v,s=1){at(x,y,0,s,()=>{oval(2,9,21,15,'#0005');if(sh){for(let d of [5,0])poly([[-18,18+d],[-14,-12+d],[0,-19+d],[14,-12+d],[18,18+d]],d?'#753720':'#ffdc96');text(c,v,0,1,24,'#392014')}else if(ot){oval(0,4,20,20,'#081321');D(0,0,20,grad(-12,-12,25,25,...(v?['#fff','#bbbfc6']:['#465267','#060914'])))}else{
 let col=v==='♙'?'#fff3cf':'#20283a';
 R(-15,9,30,7,col,3);poly([[-11,9],[-4,-7],[4,-7],[11,9]],col);
 if(v==='♞'){poly([[-12,10],[-6,-6],[-19,-4],[-9,-18],[-10,-25],[5,-18],[12,-7],[12,10]],col);D(-6,-13,2,a)}
 else sphere(0,-10,9,col)
 }})}
 if(ot){piece(-124,25,1);for(let i=0;i<4;i++){let f=part(q,i*.14,i*.14+.29);c.save();c.translate(-74+i*w,25);c.scale(1,Math.abs(cos(f*pi)));piece(0,0,f>.5);c.restore()}piece(124,25-145*(1-p),1,1.5-.5*p)}
 else{for(let i=0;i<n;i++){piece((i+.5-n/2)*w,-w*2.5,sh?'歩':'♟');piece((i+.5-n/2)*w,w*2.5,sh?'歩':'♙')}
 piece(sh?0:-74+99*p,74-99*p-98*sin(p*pi),sh?'飛':'♞',1.2+.8*sin(p*pi));hit(sh?0:25,-25)}
 });return}
 if(['2048','block-blast','tetris'].includes(id)){
 const merge=id==='2048',drop=id==='tetris',n=merge?4:8,w=336/n;
 at(400,200,(1-p)*-.12,.96+.06*p,()=>{
 R(-181,-181,362,370,'#050917',23);R(-178,-178,356,356,grad(-178,-178,350,350,a,b,'#121a33'),19);R(-172,-172,344,344,'#141931',14);
 function gem(i,j,col,val){let x=i*w-166,y=j*w-166;R(x,y,w-4,w-4,'#050919',7);R(x,y,w-4,w-9,grad(x,y,0,w,'#fff',col,col,b),6);R(x+5,y+5,w-14,3,'#fff9',2);if(val)text(c,val,x+w/2-2,y+w/2-5,26,dark)}
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
 R(i*w-166,j*w-166,w-4,w-4,'#ffffff0e',6);
 if(!merge&&j>=5&&!(j===5&&(drop?i===4:i>=3&&i<=5))&&!(j===5&&q>.13+i*.045))gem(i,j+(j===5?q*.18:0),['#79e8ff','#fe869a','#9b8aff','#ffbe55'][(i+j*3)%4])}
 if(merge){gem(0,3,'#93ebee',32);gem(2,2,'#ffa1a1',128);if(!q){gem(p,1,a,1024);gem(3-2*p,1,a,1024)}else{at(-42,-42,0,1+kick*.42,()=>gem(1.5,1.5,'#ffb442',2048));hit(-42,-42)}}
 else{if(drop){for(let k=0;k<4;k++)if(k||q<.31)gem(4,5*p-k+(k?ease(part(q,.45,.88)):0),a)}else if(q<.32)for(let k=0;k<3;k++)gem(3+k+2*(1-p),5*p,a);
 if(q&&q<.6)glow(-160+550*q,63,78,'#ffffff');hit(20,63)}
 });return}
 if(['crane-game','smart-ball','collapse-tower'].includes(id)){
 const tower=id==='collapse-tower',pin=id==='smart-ball';
 R(160,16,480,385,grad(160,0,480,0,b,dark,b),21);for(let x of [166,608]){metal(x,20,25,378);for(let j=0;j<16;j++)D(x+12,37+j*22,5,(j+Math.floor(t*25))%4?a:'#433948')}
 if(pin){for(let i=0;i<8;i++)for(let j=0;j<5;j++)sphere(229+i*41+18*(j%2),104+j*41,6,a);
 for(let x of [270,400,530]){D(x,328,34,wood);D(x,328,27,dark);text(c,x===400?'100':'50',x,330,16,a)}
 let f=part(t,.12,.32),v=part(t,.32,.75);metal(574,65,6,326);L([[209,83],[236,51],[548,51],[579,85]],a,5);
 sphere(596-196*ease(v)+sin(v*6*pi)*33*sin(v*pi),360-292*ease(f)+260*v**1.6-19*Math.abs(sin(v*5*pi)),16*(1-part(t,.75,.8)),'#e3fbff');hit(400,328,part(t,.75,1));return}
 function brick(x,y,r){at(x,y,r,1,()=>{R(-81,-18,162,42,'#562c26',6);R(-81,-19,162,36,grad(0,-18,0,35,'#ffe5a6','#e3954d','#ac592e'),5);for(let i=0;i<6;i++)L([[-72,i*5-14],[0,i*5-12],[75,i*5-14]],'#83352255',1);for(let X of [-68,68])sphere(X,0,4,'#e5e0dd')})}
 function bear(x,y,r){at(x,y,r,1,()=>{for(let X of [-19,19])sphere(X,-19,12,a);sphere(0,20,24,a);sphere(0,0,27,a);oval(0,8,12,8,'#fff1d6');for(let X of [-10,10])D(X,-3,3,dark);D(0,6,3,dark)})}
 let X=400+95*(1-p),Y=tower?54+83*p:65+193*p-172*ease(q);
 if(tower){for(let i=0;i<5;i++)brick(400+kick*i*9,355-i*42,kick*i*.024);brick(X+kick*50,Y+8+kick*12,.18*(1-p)+kick*.16)}
 else{for(let i=-2;i<=2;i++)if(i)bear(400+i*76,324,i*.22);bear(400+sin(q*8)*12,322-172*ease(q),sin(q*8)*.23)}
 metal(X-8,0,16,Y);R(X-35,Y-12,70,24,wood,6);for(let d of [-1,1]){let spread=tower?89:55-24*ease(part(t,.51,.6));L([[X+d*24,Y],[X+d*spread,Y+29],[X+d*(spread-9),Y+(tower?35:73)]],'#b9d3df',9);sphere(X+24*d,Y,7,a)}hit(400,tower?165:316);return}
 if(['suika','sway-fruit','garden-gnome','rope-rush','floppy-bird','floppy2048','quarry-rush'].includes(id)){
 let sea=id==='sway-fruit',race=id==='quarry-rush',night=race||id==='rope-rush'||id==='floppy2048';
 R(0,0,800,450,grad(0,0,0,450,...(night?['#11193e',b,'#fc9967']:['#288ed2','#ffe7af','#86dba9'])));glow(580,120,164,'#fff9caaa');D(580,120,47,'#fff4ca');
 for(let j=0;j<3;j++)for(let i=0;i<16;i++){let x=(i*89+1500-t*150*(j+1))%960-85,y=180+j*57+49*sin(i*75+j);if(night){R(x,y,84,320,['#464169','#292e51','#171e36'][j]);for(let k=0;k<12;k++)R(x+8+k%4*17,y+10+Math.floor(k/4)*15,8,5,k%3?a+'88':'#fff2')}else D(x,y+137,125,['#8fb69b','#579481','#296964'][j])}
 if(id==='suika'||sea){
 if(sea)for(let i=0;i<24;i++)D(i*37,405+sin(i+t*14)*13,65,'#1c9dc1');
 at(400,226,sea?.15*sin(10*t):0,1,()=>{
 if(sea)poly([[-220,91],[220,91],[160,145],[-160,145]],wood);else{R(-202,-149,404,276,'#ffffff36',20);L([[-200,-146],[-200,120],[200,120],[200,-146]],'#fff9',9)}
 function apple(x,y,r,col){sphere(x,y,r,col);oval(x+6,y-r,10,4,'#30834b');for(let d of [-1,1])D(x+d*r*.3,y,2.8,dark);L([[x-4,y+6],[x,y+9],[x+4,y+6]],dark,2)}
 for(let i of [-2,-1,1,2])apple(i*76,66,32,i%2?'#ffca48':'#afdc59');
 if(!q)for(let d of [-1,1])apple(d*(117-90*p),sea?7+sin(p*pi)*-42:-139+162*u*u,29,'#ff6254');
 else{let r=54+kick*21;apple(0,27-38*sin(pi*q),r,'#71d45a');for(let i of [-1,1])oval(i*r*.65,27-38*sin(pi*q),4,r*.63,'#226c4caa');hit(0,18)}
 });return}
 if(race){poly([[0,450],[352,192],[448,192],[800,450]],'#303340');for(let d of [-1,1])for(let j=0;j<12;j++){let f=((j+t*25)%12/12)**2;L([[400+d*(43+291*f),197+250*f],[400+d*(49+300*f),202+258*f]],j%2?'#fff':'#ff564e',3+12*f)}
 at(250+202*p,221+72*p,-.22*sin(pi*p),.35+.94*p,()=>{for(let x of [-75,75]){R(x-18,19,36,46,dark,9);glow(x,20,63,'#ff623784')}poly([[-96,42],[-93,-9],[-62,-53],[62,-53],[95,-9],[96,42]],wood);poly([[-73,-11],[-55,-47],[55,-47],[73,-11]],'#142239');R(-99,-24,198,7,dark);R(-65,26,130,14,dark);for(let x of [-63,63]){R(x-25,0,50,12,'#ff332b',4);R(x-21,2,42,3,'#fff');sphere(x,41,8,'#8894a4')}});return}
 let rope=id==='rope-rush',gnome=id==='garden-gnome';
 if(rope||gnome){let x=132+541*t,y=gnome?318-245*sin(pi*t):65+200*sin(pi*t);if(rope&&t<.68){L([[400,25],[x,y]],a,4);sphere(400,25,13,a)}
 at(x,y,gnome?t*6.28:t*3-1.6,1,()=>{for(let d of [-1,1]){L([[0,0],[d*25,22],[d*36,18]],dark,13);L([[0,-10],[d*24,-37]],a,9)}sphere(0,0,21,b);sphere(0,-25,20,'#ffd0a1');if(gnome){poly([[-24,-35],[2,-84],[22,-35]],'#e74138');poly([[-19,-21],[1,14],[20,-21]],'#fff');sphere(0,-23,9,'#ff9980')}else R(-20,-33,40,14,a,5)});return}
 for(let i=0;i<3;i++){let x=520+i*298-t*616;for(let y of [-119,299]){R(x,y,77,251,grad(x,0,77,0,b,a,'#226c59'));R(x-7,y<0?116:y,91,25,grad(x,0,77,0,b,a,'#226c59'),5)}}
 let y=215+34*sin(t*16);
 if(id==='floppy2048'){tile(c,326,y,q?'8':'4',a,74+kick*32);if(!q)tile(c,560-234*p,y,'4',a);hit(326,y)}
 else at(326,y,.31*cos(t*16),1,()=>{sphere(0,0,38,'#ffce45');oval(7,15,24,18,'#fff1bf');oval(-29,10*sin(t*42),23,13,'#ff972c');D(15,-9,9,dark);D(18,-12,3,'#fff');poly([[29,-2],[55,4],[30,10]],'#ff7326')});return}
 if(id==='pacman'){
 for(let i=0;i<7;i++){let y=55+i*53;for(let x of [70,295,520]){R(x,y,192,36,'#4a8aff',10);R(x+3,y+3,186,30,dark,9)}}
 let x=100+580*t;for(let i=0;i<16;i++)if(110+i*38>x)D(110+i*38,205,4,a);
 for(let i=0;i<3;i++){let X=x-58-i*50;glow(X,205,41,a+'88');poly([[X-19,205],[X,186],[X+19,205],[X,224]],['#65d9ff','#ff6691','#c77cff'][i])}
 at(x,205,t*9,1,()=>{for(let i=0;i<3;i++){c.rotate(TAU/3);poly([[-8,-8],[32,-15],[18,5]],a)}sphere(0,0,14,'#71f6ff')});return}
 if(id==='eight-ball'||id==='giri-slide'){
 let pool=id==='eight-ball';R(52,43,696,348,wood,36);R(69,60,662,314,pool?'#127462':'#86cad9',25);
 if(pool){for(let x of [84,400,716])for(let y of [74,360])D(x,y,22,dark);
 for(let i=0;i<5;i++)sphere(195+77*i,108+i%2*164,17,['#fdce46','#ec415c','#4285ff','#ad4b95','#ff933a'][i]);
 L([[27,244],[246+109*p,244]],'#c79d69',10);sphere(288+158*u*u-51*q,244,19,'#fff');let x=483+233*ease(q),y=244-170*ease(q);if(q<.8){sphere(x,y,20,'#263240');D(x,y,10,'#fff');text(c,'8',x,y,14,dark)}hit(471,244)}
 else{for(let r=129;r>0;r-=26)D(510,218,r,r%4===1?'#fafafa':'#eb5662');at(132+378*ease(u),218,7*t,1,()=>{sphere(0,0,46,dark);D(0,0,36,a);D(0,0,30,b);text(c,'★',0,0,30,a)});hit(510,218)}return}

 const accent=a;switch(id){
case 'pin-bowling': {c.fillStyle=wood;c.beginPath();c.moveTo(180,410);c.lineTo(335,80);c.lineTo(465,80);c.lineTo(620,410);c.fill();for(let k=-6;k<=6;k++)L([[400+k*10,80],[400+k*36,410]],'#fff4',1);
 for(let side of [-1,1]){L([[400+side*70,80],[400+side*240,420]],a,5);for(let k=0;k<8;k++)glow(400+side*(70+k*22),80+k*44,24,a+'88')}
 for(let i=0;i<4;i++)for(let j=0;j<=i;j++){let x=400+(j-i/2)*38,y=206-i*32,scatter=part(t,.61,.82);c.save();c.translate(x+(j-i/2)*140*scatter,y+70*scatter);c.rotate((j-i/2)*scatter);rect(c,-9,-28,18,38,'#fffae9',8);rect(c,-8,-15,16,5,'#e9606b');c.restore()}ball(c,400,mix(395,206,p),mix(34,17,p),'#66dfff');hit(400,206);break}
case 'hib-brawl': {R(120,25,560,370,wood,24);R(130,35,540,350,'#498465',20);
 for(let i=0;i<10;i++)R(130+i*54,45,27,328,'#ffffff0b');
 L([[400,35],[400,385]],'#fff7',3);D(400,215,64,'#fff6');D(400,215,61,'#498465');
 for(let i=0;i<8;i++){let X=160+i*65,Y=95+(i%2)*160;R(X,Y,46,44,'#71432c',5);for(let k=0;k<7;k++)D(X+k*6,Y-8+sin(t*9+k)*3,9,'#91d648')}
 for(let side of [-1,1])at(400+side*150,215+side*65*sin(pi*p),side*.25,1,()=>{sphere(0,0,30,side<0?'#44cbff':'#ff6488');R(-22,-9,44,18,dark,8);for(let x of [-9,9])D(x,0,4,a)});for(let i=0;i<8;i++)rect(c,160+i*65,95+(i%2)*160,46,35,'#b07e59',7);ball(c,mix(270,630,p),215-Math.sin(p*Math.PI)*60,15);rect(c,620,165,20,100,'#d2efff',5);sparks(c,610,215,t,accent);break}
case 'badminton':case 'table-tennis':case 'block-nuki-volley':case 'tricky-free-kick':case 'homerun-sign': {
// A stadium, a perspective court and a different decisive action for each sport.
let court=id==='tricky-free-kick'?'#287558':id==='homerun-sign'?'#a36f49':id==='table-tennis'?'#21639a':id==='badminton'?'#237767':'#cc936d';
let wall=c.createLinearGradient(0,0,0,290);wall.addColorStop(0,'#0d1b30');wall.addColorStop(1,'#344854');c.fillStyle=wall;c.fillRect(0,0,800,305);
for(let row=0;row<4;row++)for(let i=0;i<48;i++){let x=i*18+(row%2)*9,y=63+row*30;circle(c,x,y,4+(row%2),['#efbf9b','#f1ddb2','#abc4dd','#c9b2b1'][(i*7+row*3)%4]);rect(c,x-6,y+5,12,12,['#26465a','#58636e','#6a4b4d','#375c59'][(i+row)%4],3)}
for(let i=0;i<7;i++){let x=66+i*112;rect(c,x,18,74,10,'#dceeff',4);c.save();c.globalAlpha=.08;c.fillStyle='#aaddff';c.beginPath();c.moveTo(x,30);c.lineTo(x+74,30);c.lineTo(x+160,310);c.lineTo(x-80,310);c.closePath();c.fill();c.restore()}
rect(c,0,194,800,19,'#182c3d');for(let i=0;i<7;i++){rect(c,10+i*116,197,105,12,['#fdce78','#86ebdc','#ffb3bd'][i%3],2)}
let g=c.createLinearGradient(0,215,0,450);g.addColorStop(0,court);g.addColorStop(1,'#132e3e');c.fillStyle=g;c.beginPath();c.moveTo(218,210);c.lineTo(582,210);c.lineTo(800,450);c.lineTo(0,450);c.closePath();c.fill();
line(c,[[55,437],[245,217],[555,217],[745,437],[55,437]],'#ffffffc9',4);line(c,[[140,337],[660,337]],'#ffffffb5',3);line(c,[[400,217],[400,437]],'#ffffff80',2);
const soccer=id==='tricky-free-kick',base=id==='homerun-sign',ping=id==='table-tennis';
 let x=220+(soccer?256:base?180:340)*p+(soccer?143*sin(p*pi):0);
 let y=350-(soccer?213:base?243:172)*p-(ping?Math.abs(sin(p*pi*2))*80:sin(p*pi)*(base?128:97));
 if(q){x+=ping?-286*q:base?90*q:0;y+=ping?130*q-90*sin(pi*q):base?140*q*q:25*q}
if(id==='tricky-free-kick'){
  for(let i=0;i<7;i++)line(c,[[300+i*34,111],[300+i*34,213]],'#ffffff50',1);for(let i=0;i<5;i++)line(c,[[295,115+i*24],[505,115+i*24]],'#ffffff50',1);line(c,[[295,215],[295,110],[505,110],[505,215]],'#f8fcff',7);
  for(let i=0;i<4;i++){let bx=290+i*58;circle(c,bx,245,14,'#f3d2ad');rect(c,bx-17,259,34,48,'#73a8ef',9);line(c,[[bx-8,308],[bx-13,336]],'#f3e8d3',8);line(c,[[bx+8,308],[bx+13,336]],'#f3e8d3',8)}
  line(c,[[220,350],[300,305],[380,245],[460,198],[x,y]],'#fff8',3);ball(c,x,y,Math.max(10,23-12*p),'#f7f8f6');
}else if(id==='homerun-sign'){
  rect(c,305,83,190,48,'#1b2636',5);rect(c,313,90,174,34,'#facd70',4);text(c,'HOME RUN',400,107,19,'#573a32');
  c.save();c.translate(190,328);c.rotate(-.6+1.8*p);rect(c,-8,-93,16,100,'#e7bd84',7);c.restore();line(c,[[x-65,y+22],[x-36,y+11],[x,y]],'#ffffff88',3);ball(c,x,y,Math.max(8,18-9*p),'#f9f8ed');
}else if(id==='table-tennis'){
  c.fillStyle='#246cab';c.beginPath();c.moveTo(174,365);c.lineTo(274,242);c.lineTo(526,242);c.lineTo(626,365);c.closePath();c.fill();line(c,[[174,365],[274,242],[526,242],[626,365],[174,365]],'#f3faff',4);line(c,[[222,304],[578,304]],'#e8faff',3);line(c,[[220,304],[220,280],[580,280],[580,304]],'#f5faff',3);
  c.save();c.translate(mix(125,290,p),mix(385,320,p));c.rotate(-.9+1.7*p);rect(c,-6,16,12,56,'#dfb78f',5);circle(c,0,0,33,'#e65c62');circle(c,-6,-7,23,'#ff9898');c.restore();
  line(c,[[x-45,y+20],[x-20,y+9],[x,y]],'#e9f9ff99',3);ball(c,x,y,Math.max(8,15-5*p));
}else {
  line(c,[[180,300],[180,205],[620,205],[620,300]],'#f8faff',4);for(let i=0;i<18;i++)line(c,[[180+i*25,207],[180+i*25,298]],'#effaff44',1);for(let i=0;i<4;i++)line(c,[[180,215+i*24],[620,215+i*24]],'#effaff44',1);
  if(id==='badminton'){c.save();c.translate(mix(110,275,p),mix(380,325,p));c.rotate(-1.3+2*p);line(c,[[0,25],[0,65]],'#f0d4ac',6);c.beginPath();c.ellipse(0,0,22,30,0,0,TAU);c.strokeStyle='#dff8fb';c.lineWidth=4;c.stroke();for(let i=-2;i<=2;i++)line(c,[[i*8,-24],[i*8,24]],'#ffffff88',1);c.restore();c.save();c.translate(x,y);c.rotate(-.8);c.fillStyle='#fff';c.beginPath();c.moveTo(0,0);c.lineTo(-24,-14);c.lineTo(-24,14);c.closePath();c.fill();ball(c,0,0,6);c.restore()}
  else{c.save();c.translate(173,337);c.rotate(-.7+1.4*p);line(c,[[0,0],[50,-85],[80,-98]],'#f3cbb3',14);circle(c,80,-98,12,'#f3cbb3');c.restore();ball(c,x,y,Math.max(10,19-7*p),'#f4f2d9');c.save();c.globalAlpha=.7;line(c,[[x-75,y+26],[x-40,y+16],[x,y]],'#ffe4a9',5);c.restore()}
}
hit(soccer?476:base?400:560,soccer?137:base?107:178);break}

default:break;
}}
function playEntrance(id,stage,name,gentle=false){if(gentle||document.hidden||!cfg[id])return null;const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return null;const layer=document.createElement('div');layer.className='arcade-entrance fresh-entrance';layer.dataset.gameId=id;layer.setAttribute('aria-hidden','true');layer.style.cssText='position:absolute;inset:0;z-index:3;overflow:hidden;background:#0b1425;touch-action:manipulation;';const canvas=document.createElement('canvas');canvas.style.cssText='display:block;width:100%;height:100%';const ctx=canvas.getContext('2d');if(!ctx)return null;let ratio=Math.min(devicePixelRatio||1,Math.sqrt(1100000/(w*h)),2);canvas.width=Math.max(1,Math.round(w*ratio));canvas.height=Math.max(1,Math.round(h*ratio));let dead=false,raf=0,timer=0,start=performance.now(),last=0;layer.append(canvas);stage.append(layer);
function stop(){if(dead)return;dead=true;cancelAnimationFrame(raf);clearTimeout(timer);canvas.width=0;layer.remove()}
function tick(now){if(dead||!layer.isConnected||document.hidden){stop();return}const elapsed=now-start,t=clamp(elapsed/DURATION);if(t>=1){stop();return}if(now-last<15){raf=requestAnimationFrame(tick);return}last=now;try{const fit=Math.min(canvas.width/800,canvas.height/450);ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle=cfg[id][2];ctx.fillRect(0,0,canvas.width,canvas.height);ctx.setTransform(fit,0,0,fit,(canvas.width-800*fit)/2,(canvas.height-450*fit)/2);ctx.save();
 const zoom=1+.24*(1-ease(t*3))+.065*Math.sin(Math.PI*part(t,.58,.91));
 ctx.translate(400,225);ctx.scale(zoom,zoom);ctx.translate(-400,-225);
 frame(ctx,id,t);ctx.restore();
 layer.style.opacity=String(1-part(t,.88,1));
 let shade=ctx.createLinearGradient(0,310,0,450);shade.addColorStop(0,'#060c1900');shade.addColorStop(1,'#060c19ee');ctx.fillStyle=shade;ctx.fillRect(0,300,800,150);let intro=ease(part(t,.02,.2));ctx.save();ctx.globalAlpha=intro;let offset=(1-intro)*20;text(ctx,cfg[id][0],35+offset,358,14,cfg[id][1],'left');text(ctx,name||'',35+offset,390,27,'#fff','left');ctx.restore();}catch(e){stop();return}raf=requestAnimationFrame(tick)}
raf=requestAnimationFrame(tick);timer=setTimeout(stop,DURATION+300);return stop}
window.miniArcadeEntrance={preloadEntrance(){},playEntrance};
})();

// Keep only the best short gameplay sequence on this device.
(()=>{
'use strict';
const original=window.miniArcadeEntrance;
if(!original)return;
const films={'badminton':'badminton-smash','eight-ball':'eight-ball-shot','hib-brawl':'hib-brawl-goal'};
const cues={
 'quarry-rush':['resultTitle resultNote',/1位|優勝|新記録|WINNER/i],
 'table-tennis':['pointFlash msg speedSelf',/スマッシュ|SMASH|[1-9]\d{2}\s*km/i],
 'homerun-sign':['tvCallText resultTitle changeBanner notice msg',/ホームラン|本塁打|HOME RUN|サヨナラ/i],
 'tricky-free-kick':['flash message replayLabel',/GOAL|ゴール！|ゴール!!/i],
 'pin-bowling':['flash status',/strike|ストライク/i],
 'crane-game':['status',/獲得！|ゲット|GET!|成功！/i],
 'block-nuki-volley':['pointFlash',/得点|決まった|成功|あなたのポイント/],
 'smart-ball':['rewardTitle rewardDetail',/大当たり|ジャックポット|FEVER|フィーバー|大成功/i],
 'giri-slide':['msg',/ど真ん中|ぴったり|PERFECT|5点/i],
 'rope-rush':['notice headline',/クリア|CLEAR|完走/i],
 'collapse-tower':['combo notice',/[5-9]連|PERFECT|神業/i],
 'garden-gnome':['toast resultTag',/新記録|自己ベスト|NEW RECORD/i]
};
const boardIds=new Set(['2048','shogi','chess','othello','block-blast']);
const thresholds={tetris:4,'floppy-bird':10,floppy2048:16,'sway-fruit':100,suika:100,pacman:200};
let connection;
function database(){
 return connection??=new Promise((resolve,reject)=>{
 const r=indexedDB.open('arcade-moments-v1',1);
 r.onupgradeneeded=()=>r.result.createObjectStore('clips');
 r.onerror=()=>reject(r.error);r.onsuccess=()=>resolve(r.result);
 });
}
async function read(id){
 const db=await database();
 return new Promise((resolve,reject)=>{const r=db.transaction('clips').objectStore('clips').get(id);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
}
async function save(id,clip){
 try{const db=await database();const store=db.transaction('clips','readwrite').objectStore('clips');
 const r=store.get(id);r.onsuccess=()=>{if(!(r.result?.value>clip.value))store.put(clip,id)};
 }catch{}
}
// Board games use DOM cells. Store positions and styling, never HTML or user input.
function boardState(board){
 const box=board.getBoundingClientRect();if(!box.width)return;
 const cells=[];
 for(const el of board.querySelectorAll('*')){
 const r=el.getBoundingClientRect();if(!r.width||!r.height)continue;
 const style=getComputedStyle(el),label=el.childElementCount?'':el.textContent.trim();
 if(style.display==='none'||style.visibility==='hidden')continue;
 cells.push([(r.x-box.x)/box.width,(r.y-box.y)/box.height,r.width/box.width,r.height/box.height,style.backgroundColor,style.color,style.borderRadius,style.fontSize.slice(0,-2)/box.width,/^[0-9♔-♟王玉飛龍竜角馬金銀桂香歩と成全圭杏兵将黒白●○]{1,6}$/.test(label)?label:'',style.backgroundImage.startsWith('url')?'':style.backgroundImage,style.transform]);
 }
 return {cells,bg:getComputedStyle(board).backgroundColor};
}
function drawBoard(c,state){
 c.clearRect(0,0,500,500);c.fillStyle=state.bg;c.fillRect(0,0,500,500);
 for(const [x,y,w,h,bg,color,r,font,v,img] of state.cells){
 c.fillStyle=bg;c.beginPath();c.roundRect(x*500,y*500,w*500,h*500,r==='50%'?w*250:Math.min(7,parseFloat(r)||0));c.fill();
 if(v){c.fillStyle=color;c.font='bold '+font*500+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(v,(x+w/2)*500,(y+h/2)*500)}
 }
}
function track(frame,id){
 const d=frame.contentDocument,w=d?.defaultView;
 if(!w||!d||!id||films[id])return;
 const dom=boardIds.has(id),cue=cues[id];
 let awake=0,last=0,ring=[],pending=null,prev,prevCue='',active=false,done=false,boardKey='',source,notBefore=0;
 const thumb=document.createElement('canvas'),ctx=thumb.getContext('2d',{willReadFrequently:true});
 const get=k=>d.getElementById(k);
 function flush(){
 if(!pending)return;
 const frames=ring.filter(x=>x.time>=pending.time-2200&&x.data);
 if(frames.length>=(dom?2:9)&&frames.at(-1).time-frames[0].time>300){
 save(id,{frames,value:pending.value,hit:pending.time,dom});done=true;
 }pending=null;
 }
 function sample(now){
 if(done||!frame.isConnected||frame.contentDocument!==d)return;
 if(now>awake&&!pending){active=false;ring=[];prev=undefined;boardKey="";return}
 w.requestAnimationFrame(sample);
 if(!active||frame.hidden||document.hidden||now-last<(dom?125:83)||now<notBefore)return;
 last=now;
 try{
 const board=get('board');
 if(dom&&!board?.offsetWidth)return;
 let value=0;
 if(cue){
 const msg=cue[0].split(' ').map(k=>get(k)).filter(e=>e?.offsetWidth).map(e=>e.textContent).join(' ');
 if(msg!==prevCue&&cue[1].test(msg))value=1;prevCue=msg;
 }
 const n=Number((get(id==='tetris'?'lines':'score')?.textContent||'').replace(/[^0-9]/g,''));
 if(prev!==undefined&&thresholds[id]&&(id.startsWith('floppy')?n>prev&&n%thresholds[id]===0:n-prev>=thresholds[id]))value=n;
 prev=n;
 ring=ring.filter(x=>now-x.time<3450);
 if(dom){
 const key=board.innerHTML;
 if(key!==boardKey){
 const state=boardState(board);if(!state)return;
 const before=ring.at(-1)?.data;
 if(before){
 if(id==='2048'){const top=s=>Math.max(0,...s.cells.map(v=>Number(v[8])||0));if(top(state)>=512&&top(state)>top(before))value=top(state)}
 else if(id==='block-blast'){let count=board.querySelectorAll('.filled').length;if(before.count-count>=12)value=before.count-count}
 else if(id==='othello'){const colors=s=>s.cells.map(v=>v[4]+v[9]);const old=colors(before),diff=colors(state).filter((v,i)=>v!==old[i]).length;if(diff>=6)value=diff}
 else if(/勝利|詰み|チェックメイト|勝ち/.test(get('turnStatus')?.textContent))value=1;
 }
 state.count=board.querySelectorAll('.filled').length;
 if(ring.length)ring.push({time:now-125,data:ring.at(-1).data});
 ring.push({time:now,data:state});boardKey=key;
 }else if(ring.length&&now-ring.at(-1).time>600)ring.push({time:now,data:ring.at(-1).data});
 }else{
 if(!source?.offsetWidth)source=[...d.querySelectorAll('canvas')].filter(v=>v.offsetWidth>160&&v.offsetHeight>140).sort((a,b)=>b.offsetWidth*b.offsetHeight-a.offsetWidth*a.offsetHeight)[0];
 if(!source?.width||!source.height)return;
 const scale=Math.min(1,540/Math.max(source.width,source.height));
 if(thumb.width!==Math.round(source.width*scale)||thumb.height!==Math.round(source.height*scale)){thumb.width=Math.round(source.width*scale);thumb.height=Math.round(source.height*scale)}
 ctx.drawImage(source,0,0,thumb.width,thumb.height);
 if(!ctx.getImageData(thumb.width>>1,thumb.height>>1,1,1).data[3])return;
 const item={time:now};ring.push(item);
 thumb.toBlob(blob=>{if(blob?.size>1200)item.data=blob},'image/webp',.74);
 }
 if(value&&ring.length>=2&&!pending)pending={time:now,value};
 if(pending&&now-pending.time>950)flush();
 }catch{done=true}
 }
 const start=()=>{awake=w.performance.now()+15000;if(!active&&!done){active=true;notBefore=w.performance.now()+80;w.requestAnimationFrame(sample)}};
 d.addEventListener('pointerdown',start,true);d.addEventListener('keydown',start,true);
 w.addEventListener('pagehide',()=>{flush();done=true},{once:true});
}
document.addEventListener('load',e=>{
 const f=e.target;if(f.tagName!=='IFRAME'||f.parentElement?.id!=='stage')return;
 try{track(f,f.dataset.gameId)}catch{}
},true);
function playEntrance(id,stage,name,gentle){
 if(gentle||document.hidden)return null;
 const fallback=original.playEntrance(id,stage,name,gentle);
 const cover=stage.querySelector('.arcade-entrance');
 if(!cover)return fallback;
 let stopped=false,raf,timer,video,layer,images=[];
 function stop(){
 if(stopped)return;stopped=true;fallback?.();cancelAnimationFrame(raf);clearTimeout(timer);
 if(video){video.pause();video.removeAttribute('src');video.load()}
 images.forEach(i=>i.close?.());layer?.remove();
 }
 function show(media){
 if(stopped||!cover.isConnected){stop();return false}
 fallback?.();
 clearTimeout(timer);layer=document.createElement('div');layer.className='arcade-entrance highlight';layer.dataset.gameId=id;
 layer.style.cssText='position:absolute;inset:0;z-index:4;background:#07101b;overflow:hidden;touch-action:manipulation';
 media.style.cssText='width:100%;height:100%;object-fit:contain;display:block';
 const badge=document.createElement('div');badge.textContent=video?name:'MY REPLAY  /  '+name;
 badge.style.cssText='position:absolute;top:4%;left:3%;color:white;font:800 clamp(12px,2vmin,22px) system-ui;text-shadow:0 2px 6px #000;background:#061020a8;border-left:4px solid #ffdc68;padding:.4em .85em';
 layer.append(media,badge);layer.onclick=stop;stage.append(layer);timer=setTimeout(stop,4900);return true;
 }
 if(films[id]){
 video=document.createElement('video');video.muted=true;video.playsInline=true;
 video.onplaying=()=>{if(!layer)show(video)};video.onended=stop;
 video.src='assets/entrance-art/'+films[id]+'.mp4?v=1';
 video.play().catch(()=>{});timer=setTimeout(()=>{if(!layer&&video){video.pause();video.removeAttribute('src');video.load()}},1200);
 }else read(id).then(async clip=>{
 if(!clip||stopped)return;
 const {frames,hit,dom}=clip;
 if(!dom)for(const f of frames){const img=await createImageBitmap(f.data);if(stopped){img.close();return}images.push(img)}
 const screen=document.createElement('canvas'),c=screen.getContext('2d');
 screen.width=dom?500:images[0].width;screen.height=dom?500:images[0].height;
 if(!show(screen))return;
 const start=performance.now(),zero=frames[0].time;
 const time=x=>x-zero+Math.max(0,Math.min(600,x-hit+300))*.85;
 let index=0;
 function tick(now){
 if(stopped||!layer.isConnected||document.hidden){stop();return}
 const t=now-start;
 while(index+1<frames.length&&time(frames[index+1].time)<t)index++;
 if(dom)drawBoard(c,frames[index].data);else c.drawImage(images[index],0,0,screen.width,screen.height);
 const left=time(frames.at(-1).time)+420-t;
 layer.style.opacity=String(Math.min(1,Math.max(0,left/240)));
 if(left<=0)stop();else raf=requestAnimationFrame(tick);
 }
 raf=requestAnimationFrame(tick);
 }).catch(()=>{images.forEach(i=>i.close?.())});
 return stop;
}
window.miniArcadeEntrance={...original,playEntrance};
})();
