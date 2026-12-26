'use strict';
// The HTTPS lobby is shared with table tennis. Only a badminton invite
// can open this ordered data channel. Both clients render from their own end.
const badmintonNet=(()=>{
  const service='https://hibiki-table-tennis-online.onrender.com';
  const dialog=$('netView');
  let session=null;
  const label=text=>$('netStatus').textContent=text;
  function release(s){
    if(!s.token)return;
    const body=JSON.stringify({token:s.token});
    s.token=null;
    fetch(service+'/api/close',{method:'POST',body,keepalive:true,credentials:'omit'}).catch(()=>{});
  }
  function close(){
    const s=session;
    if(!s)return;
    session=null;
    clearTimeout(s.timer);clearTimeout(s.deadline);clearInterval(s.heartbeat);clearTimeout(s.voteTimer);
    s.abort.abort();s.channel?.close();s.peer?.close();release(s);
  }
  function resetLobby(message=''){
    $('joinForm').hidden=false;$('join').disabled=false;
    $('roster').replaceChildren();label(message);
  }
  function fail(s,message){
    if(session!==s||s.done)return;
    close();
    if(mode==='online'){
      if(pauseDialog.open)resumeGame();
      menu();
    }
    resetLobby(message);
    if(!dialog.open)dialog.showModal();
  }
  $('netOpen').onclick=()=>{
    if(window.SiteMaintenance?.onlinePaused)return;
    resetLobby();
    try{$('nickname').value=localStorage.getItem('badminton.nickname')||''}catch{}
    dialog.showModal();
  };
  $('netExit').onclick=()=>{close();dialog.close()};
  dialog.oncancel=close;
  window.addEventListener('pagehide',close);
  async function post(s,path,data,timeout=15000){
    const controller=new AbortController();
    const stop=()=>controller.abort();
    s.abort.signal.addEventListener('abort',stop,{once:true});
    const timer=setTimeout(stop,timeout);
    try{
      const response=await fetch(service+'/api/'+path,{
        method:'POST',body:JSON.stringify(data),credentials:'omit',cache:'no-store',signal:controller.signal
      });
      if(!response.ok)throw Error('HTTP '+response.status);
      const result=await response.json();
      if(!result.ok)throw Error('lobby');
      return result;
    }finally{
      clearTimeout(timer);
      s.abort.signal.removeEventListener('abort',stop);
    }
  }
  function schedule(s,delay){
    clearTimeout(s.timer);
    if(session===s&&!s.match&&!s.busy)s.timer=setTimeout(()=>poll(s),delay);
  }
  function action(s,title,message){
    const button=document.createElement('button');
    button.textContent=title;
    if(message.type==='lobby_reply'){
      const yes=message.accept;
      button.textContent=(yes?'✓　':'×　')+title;
      Object.assign(button.style,{
        background:yes?'linear-gradient(115deg,#087549,#03583f)':'linear-gradient(115deg,#bd273e,#921933)',
        borderColor:yes?'#76ffc1':'#ff9daa',color:'#fff',fontWeight:'800',
        fontSize:'17px',minHeight:'50px'
      });
    }
    button.onclick=()=>{
      if(session!==s||s.match||s.pending)return;
      s.pending=true;s.queue.push(message);
      $('roster').replaceChildren();label('確認中…');schedule(s,0);
    };
    $('roster').append(button);
  }
  function roster(s){
    if(s.pending||s.match||!s.joined)return;
    $('roster').replaceChildren();
    const invite=s.invite;
    if(invite){
      if(invite.type==='invite_received'){
        label(invite.name+' さんから招待が届きました');
        action(s,'対戦する',{type:'lobby_reply',id:invite.id,accept:true});
        action(s,'断る',{type:'lobby_reply',id:invite.id,accept:false});
      }else{
        label(invite.name+' さんの返事を待っています');
        action(s,'招待を取り消す',{type:'lobby_cancel',id:invite.id});
      }
      return;
    }
    const available=s.players.filter(u=>u.state==='available');
    label(available.length?'対戦相手を選んでください':'対戦相手の入室を待っています');
    for(const u of available)action(s,u.name+'　を招待',{type:'lobby_invite',target:u.id});
  }
  async function poll(s){
    if(session!==s||s.busy||s.match)return;
    s.busy=true;
    try{
      const result=await post(s,'exchange',{token:s.token,messages:s.queue.splice(0),stream:false});
      if(session!==s)return;
      for(const m of result.events){
        if(m.type==='matched'){
          s.match=m;clearTimeout(s.deadline);$('roster').replaceChildren();
          label('対戦相手につないでいます…');
          s.deadline=setTimeout(()=>fail(s,'接続できませんでした。'),35000);
          s.voteTimer=setTimeout(()=>choosePath(s,false),12000);
          negotiate(s).catch(()=>choosePath(s,false));
          return;
        }
        if(m.type==='lobby_ready'){s.joined=true;clearTimeout(s.deadline)}
        if(m.type==='lobby_list')s.players=m.players;
        if(m.type==='invite_sent'||m.type==='invite_received'){s.pending=false;s.invite=m}
        if(m.type==='invite_closed'||m.type==='lobby_error'){
          s.pending=false;s.invite=null;
          if(!s.joined)return fail(s,m.message);
        }
      }
      roster(s);
    }catch{fail(s,'ロビーから切断されました。再度入室してください。')}
    finally{s.busy=false;schedule(s,s.queue.length?0:1200)}
  }
  $('joinForm').onsubmit=async e=>{
    e.preventDefault();
    const name=$('nickname').value.trim();
    if(!name){label('名前を入力してください');return}
    if(session)return;
    try{localStorage.setItem('badminton.nickname',name)}catch{}
    const s=session={abort:new AbortController(),players:[],queue:[],point:0,shot:0};
    $('joinForm').hidden=true;label('ロビーに接続中…');
    try{
      const data=await post(s,'connect',{},65000);
      s.token=data.token;
      if(session!==s){release(s);return}
      s.queue.push({type:'badminton_join',name});
      s.deadline=setTimeout(()=>fail(s,'ロビーの準備中です。少し待ってから再入室してください。'),18000);
      poll(s);
    }catch{fail(s,'ロビーに接続できませんでした。')}
  };
  // Agree on one path before serving. Only use HTTP during play if direct ICE failed.
  function choosePath(s,direct){
    if(session!==s||s.voted)return;
    s.voted=true;
    clearTimeout(s.voteTimer);
    s.queue.push({type:'badminton_path',direct});
    exchange(s);
  }
  async function exchange(s){
    if(s.sending||session!==s||s.path==='direct')return;
    clearTimeout(s.timer);
    s.sending=true;
    try{
      const data=await post(s,'exchange',{token:s.token,messages:s.queue.splice(0,12),stream:false});
      if(session!==s)return;
      for(const event of data.events){
        if(event.type==='badminton_path'&&!s.ready){
          s.path=event.path;
          if(s.path==='direct')release(s);
          else s.peer?.close();
          begin(s);
        }else if(event.type==='badminton_event'&&s.ready)receive(s,event.data);
        else if(event.type==='opponent_left'&&s.path!=='direct')return fail(s,'対戦相手が退出しました。');
      }
    }catch{fail(s,'通信が途切れました。もう一度入室してください。')}
    finally{
      s.sending=false;
      if(session===s&&s.path!=='direct'&&(!s.done||s.queue.length)){
        s.timer=setTimeout(()=>exchange(s),s.queue.length?0:s.ready?180:420);
      }
    }
  }
  function send(s,m){
    if(s.path==='relay'){
      s.queue.push({type:'badminton_event',data:m});
      exchange(s);return;
    }
    if(session!==s||s.channel?.readyState!=='open')return;
    try{s.channel.send(JSON.stringify(m))}catch{fail(s,'相手との接続が切れました。')}
  }
  async function negotiate(s){
    const {room,side}=s.match;

    const enc=new TextEncoder();
    const digest=await crypto.subtle.digest('SHA-256',enc.encode('badminton-v1-'+room));
    const key=await crypto.subtle.importKey('raw',digest,'AES-GCM',false,['encrypt','decrypt']);
    if(session!==s)return;
    const peer=s.peer=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
    peer.onconnectionstatechange=()=>{
      if(peer.connectionState==='failed')s.ready?fail(s,'相手との接続が切れました。'):choosePath(s,false);
    };
    function attach(channel){
      if(s.channel||channel.label!=='badminton-v1'){channel.close();return}
      s.channel=channel;
      channel.onopen=()=>send(s,{type:'ready',side});
      channel.onclose=()=>{if(s.path==='direct')fail(s,'対戦相手が退出しました。');else choosePath(s,false)};
      channel.onmessage=e=>{
        if(session!==s||s.path==='relay'||typeof e.data!=='string'||e.data.length>1024)return;
        let msg;
        try{msg=JSON.parse(e.data)}catch{return}
        if(msg&&typeof msg==='object')receive(s,msg);
      };
    }
    async function publish(desc){
      await peer.setLocalDescription(desc);
      if(peer.iceGatheringState!=='complete')await new Promise(resolve=>{
        const timer=setTimeout(resolve,4000);
        peer.onicegatheringstatechange=()=>{
          if(peer.iceGatheringState==='complete'){clearTimeout(timer);resolve()}
        };
      });
      if(!peer.localDescription.sdp.includes('a=candidate:')){
        choosePath(s,false);
        return null;
      }
      const iv=crypto.getRandomValues(new Uint8Array(12));
      const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(String(side))},key,enc.encode(JSON.stringify(peer.localDescription)));
      return btoa(String.fromCharCode(...iv,...new Uint8Array(data)));
    }
    let box=null,answered=false;
    if(side===0){
      attach(peer.createDataChannel('badminton-v1',{ordered:true}));
      box=await publish(await peer.createOffer());
    }else peer.ondatachannel=e=>attach(e.channel);
    while(session===s&&!s.ready&&!s.voted){
      let answer;
      try{answer=await post(s,'signal',{token:s.token,room,box})}
      catch{
        if(s.ready||session!==s)return;
        await new Promise(resolve=>setTimeout(resolve,1100));continue;
      }
      if(answered||s.ready||session!==s)return;
      if(!answer.box){await new Promise(resolve=>setTimeout(resolve,400));continue}
      const raw=Uint8Array.from(atob(answer.box),c=>c.charCodeAt(0));
      const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:raw.slice(0,12),additionalData:enc.encode(String(1-side))},key,raw.slice(12));
      const desc=JSON.parse(new TextDecoder().decode(plain));
      if(desc.type!==(side?'offer':'answer'))throw Error('description');
      await peer.setRemoteDescription(desc);
      if(!side)return;
      box=await publish(await peer.createAnswer());
      answered=true;
    }
  }
  function begin(s){
    s.ready=true;
    s.seen=performance.now();
    clearTimeout(s.deadline);
    s.heartbeat=setInterval(()=>{
      if(performance.now()-s.seen>16000)return fail(s,'対戦相手との接続が切れました。');
      send(s,{type:'ping'});
    },2500);
    dialog.close();start('online',s.match.room);
    for(const msg of s.early||[])receive(s,msg);
  }
  function receive(s,m){
    s.seen=performance.now();
    if(!s.ready){
      if(m.type==='ready'&&m.side===1-s.match.side)choosePath(s,true);
      else if(s.voted&&(s.early??=[]).length<10)s.early.push(m);
      return;
    }
    if(m.type==='ping'||s.done)return;
    if(m.type==='pause'&&typeof m.value==='boolean'){
      s.remotePause=m.value;gesture=null;
      $('hint').textContent=m.value?'相手が一時停止中':'光の輪でスワイプ';
      return;
    }
    if(m.point!==s.point)return;
    if(m.type==='whiff'){
      if(!s.finished&&m.shot===s.shot){
        cpu.contact={miss:true,dir:m.left?-1:1,y:m.low?1.05:2.1};
        enemySwing=.28;
      }
      return;
    }
    if(m.type==='next'){s.otherReady=true;advance(s);return}
    if(s.finished||flight.side!==0||m.shot!==s.shot)return;
    if(m.type==='return'){
      const {from,x,z,T,kind}=m;
      if(!from||![from.x,from.y,from.z,x,z,T].every(Number.isFinite)||
         Math.abs(from.x)>4||from.z<0||from.z>7||from.y<0||from.y>3||
         Math.abs(x)>3.51||z>=0||z< -9||T<.25||T>2.1||
         !['クリア','ドロップ','スマッシュ'].includes(kind))return;
      s.shot++;
      cpu.contact={x:-from.x,y:from.y,z:-from.z};
      launch(cpu.contact,-x,-z,T,1,kind);
      enemySwing=.28;tone(kind==='スマッシュ');
      $('hint').textContent='光の輪でスワイプ';
    }else if(m.type==='land'){
      s.confirmed=true;
      if(typeof m.fault==='boolean')flight.remoteFault=m.fault;
      if(phase==='confirm')resolvePoint(s);
    }
  }
  function serve(){
    const s=session;
    s.finished=s.confirmed=s.localReady=s.otherReady=false;
    s.shot=0;
    const local=(s.server??0)===s.match.side;
    p.x=cpu.x=0;p.z=3.6;cpu.z=-3.6;
    $('hint').textContent=local?'あなたのサーブ':'相手のサーブ';
    launch({x:0,y:1.6,z:local?3.6:-3.6},0,local?-4:4,1.7,local?0:1,'feed');
  }
  function hit(){
    const s=session;
    const {from,x,z,T,type}=flight;
    send(s,{type:'return',point:s.point,shot:s.shot++,from,x,z,T,kind:type});
  }
  // The receiver owns the contact decision. A late return supersedes a predicted landing.
  function landed(){
    const s=session;
    if(flight.side===1)send(s,{type:'land',point:s.point,shot:s.shot,fault:shotFault()});
    else if(!s.confirmed){phase='confirm';return}
    resolvePoint(s);
  }
  function shotFault(){
    const {x,z}=flight.ground;
    return flight.collision!=='body'&&!!(flight.net||Math.abs(x)>2.615||Math.abs(z)>6.725);
  }
  function resolvePoint(s){
    s.finished=true;
    const fault=flight.remoteFault??shotFault();
    const winner=fault?1-flight.side:flight.side;
    s.server=winner===0?s.match.side:1-s.match.side;
    award(winner,flight.side?'あなたが拾えず':'相手が拾えず',fault);
    s.done=points[winner]>=7;
    if(s.done){s.remotePause=false;clearInterval(s.heartbeat)}
  }
  function next(){
    const s=session;
    phase='between';s.localReady=true;
    send(s,{type:'next',point:s.point});
    advance(s);
  }
  function advance(s){
    if(!s.localReady||!s.otherReady)return;
    s.point++;feed();
  }
  function whiff(contact){
    const s=session;
    if(!s?.ready||s.finished||s.done||performance.now()<(s.nextSwing||0))return;
    s.nextSwing=performance.now()+240;
    send(s,{type:'whiff',point:s.point,shot:s.shot,left:contact.dir<0,low:contact.y<1.35});
  }
  return {close,serve,hit,landed,next,whiff,
    pause:value=>{if(session?.ready&&!session.done)send(session,{type:'pause',value})},
    get paused(){return !!session?.remotePause},
    get opponent(){return session?.match?.opponent||'相手'}
  };
})();
