'use strict';
/* Uses the invitation, encrypted WebRTC signaling and HTTPS fallback used by badminton. */
window.openPuzzleOnline = function(game, callbacks) {
  const dialogNode=document.createElement('dialog');
  dialogNode.id='netView';
  dialogNode.className='puzzle-net';
  dialogNode.setAttribute('aria-labelledby','netTitle');
  dialogNode.innerHTML=`<header><h2 id="netTitle">オンライン対戦</h2><button type="button" id="netExit">閉じる</button></header>
  <p>同じゲームのオンライン対戦を開いた人を招待できます。直接接続の際は、相手に回線の接続情報が伝わることがあります。</p>
  <form id="joinForm"><label for="nickname">ニックネーム</label><input id="nickname" maxlength="16" autocomplete="nickname" required><button id="join">ロビーに入る</button></form>
  <p id="netStatus" role="status"></p><div id="roster"></div>`;
  document.body.append(dialogNode);
  const service='https://hibiki-table-tennis-online.onrender.com';
  const $=id=>document.getElementById(id);
  const dialog=$('netView');
  const channelLabel=game+'-puzzle-v1';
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
    if(session!==s)return;
    const playing=s.ready;
    close();
    if(playing) callbacks.disconnect(message);
    else {resetLobby(message);if(!dialog.open)dialog.showModal();}
  }
  function open(){
    if(window.SiteMaintenance?.onlinePaused)return;
    if(dialog.open)return;
    close();
    resetLobby();
    try{$('nickname').value=localStorage.getItem('puzzles.online.nickname')||''}catch{}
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
    try{localStorage.setItem('puzzles.online.nickname',name)}catch{}
    const s=session={abort:new AbortController(),players:[],queue:[],point:0,shot:0};
    $('joinForm').hidden=true;label('ロビーに接続中…');
    try{
      const data=await post(s,'connect',{},65000);
      s.token=data.token;
      if(session!==s){release(s);return}
      s.queue.push({type:'puzzle_join',game,name});
      s.deadline=setTimeout(()=>fail(s,'ロビーの準備中です。少し待ってから再入室してください。'),18000);
      poll(s);
    }catch{fail(s,'ロビーに接続できませんでした。')}
  };
  // Agree on one path before serving. Only use HTTP during play if direct ICE failed.
  function choosePath(s,direct){
    if(session!==s||s.voted)return;
    s.voted=true;
    clearTimeout(s.voteTimer);
    s.queue.push({type:'puzzle_path',direct});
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
        if(event.type==='puzzle_path'&&!s.ready){
          s.path=event.path;
          if(s.path==='direct')release(s);
          else s.peer?.close();
          begin(s);
        }else if(event.type==='puzzle_event')receive(s,event.data);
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
    if(session!==s)return;
    if(s.path==='relay'){
      if(m.type==='board'&&!m.attack){
        const last=s.queue.at(-1);
        if(last?.type==='puzzle_event'&&last.data.type==='board'&&!last.data.attack){
          last.data=m;return;
        }
      }
      if(s.queue.length>=96)return fail(s,'通信が追いつきません。もう一度入室してください。');
      s.queue.push({type:'puzzle_event',data:m});
      exchange(s);return;
    }
    if(session!==s||s.channel?.readyState!=='open')return;
    try{s.channel.send(JSON.stringify(m))}catch{fail(s,'相手との接続が切れました。')}
  }
  async function negotiate(s){
    const {room,side}=s.match;

    const enc=new TextEncoder();
    const digest=await crypto.subtle.digest('SHA-256',enc.encode(channelLabel+'-'+room));
    const key=await crypto.subtle.importKey('raw',digest,'AES-GCM',false,['encrypt','decrypt']);
    if(session!==s)return;
    const peer=s.peer=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
    peer.onconnectionstatechange=()=>{
      if(peer.connectionState==='failed')s.ready?fail(s,'相手との接続が切れました。'):choosePath(s,false);
    };
    function attach(channel){
      if(s.channel||channel.label!==channelLabel){channel.close();return}
      s.channel=channel;
      channel.onopen=()=>send(s,{type:'ready',side});
      channel.onclose=()=>{if(s.path==='direct')fail(s,'対戦相手が退出しました。');else choosePath(s,false)};
      channel.onmessage=e=>{
        if(session!==s||s.path==='relay'||typeof e.data!=='string'||e.data.length>768)return;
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
      attach(peer.createDataChannel(channelLabel,{ordered:true}));
      box=await publish(await peer.createOffer());
    }else peer.ondatachannel=e=>attach(e.channel);
    while(session===s&&!s.ready&&!s.voted){
      let answer;
      try{answer=await post(s,'signal',{token:s.token,room,box})}
      catch{
        if(s.ready||s.voted||session!==s)return;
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
      if(performance.now()-s.seen>20000)return fail(s,'対戦相手との接続が切れました。');
      send(s,{type:'ping'});
    },2500);
    dialog.close();
    const seed=Array.from(s.match.room).reduce((hash,c)=>Math.imul(hash^c.charCodeAt(0),16777619),2166136261)>>>0;
    callbacks.match({side:s.match.side,opponent:s.match.opponent,seed,path:s.path,
      send:message=>send(s,message)});
    for(const msg of s.early||[])receive(s,msg);
    s.early=[];
  }
  function receive(s,m){
    if(!m||typeof m!=='object')return;
    s.seen=performance.now();
    if(!s.ready){
      if(m.type==='ready'&&m.side===1-s.match.side)choosePath(s,true);
      else if(s.voted&&(s.early??=[]).length<24)s.early.push(m);
      return;
    }
    if(m.type!=='ping'&&m.type!=='ready')callbacks.message(m);
  }
  return {open,close};
};
