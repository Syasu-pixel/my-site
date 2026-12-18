"use strict";
// The network owns one seat. Only input crosses from the device to the server.
// Local play never opens a connection or sends saved data.
// Public game endpoint. Serialise taps per tab. The server resolves concurrent
// player actions with one revision per room, never with client-supplied scores.
class WorkshopLink{
 constructor(){
  this.readyState=0;this.key=crypto.randomUUID();this.box=[];this.flight=[];this.sending=false;this.polling=false;
  queueMicrotask(()=>{if(this.readyState===0){this.readyState=1;this.onopen?.()}})
 }
 async post(lines,keepalive=false,signal){
  const op=lines.length && JSON.parse(lines[0]).op;
  const permit=op==='join'||op==='resume'?await parent.arcadeAccess.ticket():undefined;
  return fetch('https://denko-workshop-online.hushed-ridge-8788.chatgpt.site/v1/workshop',{
   method:'POST',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',
   headers:{'Content-Type':'text/plain;charset=UTF-8'},
   body:JSON.stringify({slot:this.slot,key:this.key,lines,permit}),keepalive,signal
  })
 }
 send(line){
  if(this.readyState!==1)return;
  if(line==='{"op":"away"}'||line==='{"op":"leave"}'){
   if(this.slot!=null)this.post([line],true).catch(()=>{});
   return
  }
  if(this.box.length>45)return this.close();
  this.box.push(line);this.flush()
 }
 // Commands stay ordered. A waiting read must never delay a new movement.
 get pendingInputs(){return this.flight.concat(this.box)}
 get walkPending(){return this.pendingInputs.some(line=>JSON.parse(line).op==='walk')}
 get movePending(){return this.pendingInputs.some(line=>JSON.parse(line).op==='move')}
 async flush(){
  if(this.readyState!==1||this.sending)return;
  const input=this.box.length>0;
  if(this.polling&&(!input||this.phase!=='play'))return;
  clearTimeout(this.timer);
  const lines=this.box.splice(0,18);
  if(input){this.sending=true;this.flight=lines}else this.polling=true;
  const stop=new AbortController(),limit=setTimeout(()=>stop.abort(),7800);
  const sent=performance.now();
  try{
   const r=await this.post(lines,false,stop.signal);
   if(!r.ok)throw Error('offline');
   const out=await r.json();
   const elapsedMs=performance.now()-sent;
   if(this.phase==='play')this.roundTrip=this.roundTrip?this.roundTrip*.75+elapsedMs*.25:elapsedMs;
   if(out.retry){this.box.unshift(...lines);return}
   this.slot=out.slot;
   if(this.readyState!==1){
    if(this.slot!=null)this.post(['{"op":"leave"}'],true).catch(()=>{});
    return
   }
   if(input)this.flight=[];
   this.onmessage?.({data:'{"type":"pong"}'});
   for(const data of out.messages){
    if(this.readyState!==1)break;
    const m=JSON.parse(data);
    if(m.type==='room')this.phase=m.phase;
    if(m.type==='capacity'&&m.position)this.phase='queued';
    this.onmessage?.({data})
   }
   if(out.closed)this.close()
  }catch{this.close()}
  finally{
   if(input){this.sending=false;this.flight=[]}else this.polling=false;
   clearTimeout(limit);
   const elapsed=performance.now()-sent;
   const pace=this.phase==='queued'?2200:this.phase==='wait'?750:this.phase==='play'?135:300;
   clearTimeout(this.timer);
   if(this.readyState===1&&!this.sending&&(!this.polling||this.box.length))this.timer=setTimeout(()=>this.flush(),this.box.length?0:Math.max(16,pace-elapsed))
  }
 }
 close(){
  if(this.readyState===3)return;
  this.readyState=3;clearTimeout(this.timer);this.onclose?.()
 }
}

const net=(()=>{
 const names=[['Aをお願い！','Take A!'],['Bをお願い！','Take B!'],['検査をお願い！','Handle testing!'],['ありがとう！','Thanks!']];
 let ws=null,room=null,stage=6,mode='',failure='',until=0,connectBy=0,received=0,heartbeat=0,signalUntil=0,
     token='',round=0,previous=0,lastMotion='',lastMove=0,retryBy=0,retryTimer=0,clock=0;
 const online=()=>!!mode, active=()=>mode==='play', me=()=>room?.seat??0;
 function send(data){
  if(ws?.readyState===1){try{ws.send(JSON.stringify(data))}catch{}}
 }
 function cmd(op,data={}){
  if(!active()||state!=='play')return;
  dispatch(op,data)
 }
 function dispatch(op,data){
  if(game.afterPress){
   if(game.afterPress.length<8)game.afterPress.push({op,...data});
   return
  }
  if(op==='build'&&ws?.pendingInputs)return requestPress(data.bench);
  send({op,...data})
 }
 let load=null,probe=null,refresh=0,probeLimit=0;
 function link(){
  const protocol=location.protocol==='https:'?'wss://':'ws://';
  return location.hostname==='denkicontrol.com'?new WorkshopLink():new WebSocket(protocol+location.host+'/v1/workshop')
 }
 function stopProbe(){
  clearTimeout(refresh);clearTimeout(probeLimit);
  const current=probe;probe=null;
  try{current?.close()}catch{}
 }
 // A menu visitor does not reserve a seat. Stop checking as soon as they leave.
 function observe(){
  stopProbe();
  if(!['select','wait','ready'].includes(mode))return;
  refresh=setTimeout(observe,7600);
  if(document.hidden)return;
  const failed=()=>{stopProbe();load=false;paintMeter();refresh=setTimeout(observe,7600)};
  try{
   const channel=probe=link();
   probeLimit=setTimeout(failed,6500);
   channel.onopen=()=>{if(probe===channel)channel.send('{"op":"capacity"}')};
   channel.onclose=()=>{if(probe===channel)failed()};
   channel.onmessage=e=>{
    if(probe!==channel)return;
    const m=JSON.parse(e.data);
    if(m.type==='pong')return;
    if(m.type!=='capacity')return failed();
    stopProbe();updateCapacity(m);refresh=setTimeout(observe,7600)
   }
  }catch{failed()}
 }
 function updateCapacity(m){
  if(!['connect','queued','wait','select','ready','count'].includes(mode))return;
  if(!['limit','playing','used','queued','waiting','ready','results','hold'].every(k=>Number.isInteger(m[k])&&m[k]>=0&&m[k]<=64)||!m.limit)return;
  const changed=!load||Object.keys(m).some(k=>m[k]!==load[k]);
  load=m;
  if(Number.isInteger(m.position)&&m.position>0&&(mode==='connect'||mode==='queued')){
   if(mode!=='queued'){mode='queued';stopProbe();show()}
   else if(changed)paintMeter()
  }else if(changed)paintMeter()
 }
 function paintMeter(){
  const el=$('#roomMeter');
  if(el)el.innerHTML=meterContent()
 }
 function meter(){
  return '<div id="roomMeter" role="status" aria-live="polite" aria-atomic="true">'+meterContent()+'</div>'
 }
 function meterContent(){
  if(!load)return '<b>'+ (load===false?t('混雑状況を再確認中…','Rechecking availability…'):t('空き状況を確認中…','Checking room availability…'))+'</b>';
  const {limit,playing,used,waiting,ready,results,hold,queued,position}=load;
  const free=Math.max(0,limit-used);
  const label=playing+' / '+limit+t(' 組がプレイ中',' rooms in play');
  const parts=[];
  if(waiting)parts.push(t('相棒募集中 '+waiting+'組',waiting+' seeking a player'));
  if(ready)parts.push(t('準備中 '+ready+'組',ready+' getting ready'));
  if(hold)parts.push(t('復帰待ち '+hold+'組',hold+' reconnecting'));
  if(results)parts.push(t('結果確認中 '+results+'組',results+' finishing up'));
  if(free)parts.push(t('空き '+free+'組',free+' open'));
  if(!free&&!waiting&&(mode==='select'||mode==='queued'))parts.push(t('満員','Full'));
  if(queued&&mode==='select')parts.push(t(queued+'人待ち',queued+' in line'));
  const line=Array.from({length:limit},(_,i)=>'<i class="'+(i<playing?'busy':i<used?'held':'open')+'"></i>').join('');
  const place=mode==='queued'&&position?'<strong>'+t('あなたの順番　'+position+'番目','Your place in line · '+position)+'</strong>':'';
  return '<b>'+label+'</b><span class="roomBars" aria-hidden="true">'+line+'</span><small>'+parts.join(' · ')+'</small>'+place
 }
 function drop(){
  stopProbe();load=null;
  const socket=ws;ws=null;
  if(socket){try{if(socket.readyState===1)socket.send('{"op":"leave"}');socket.close()}catch{}}
  clearInterval(clock);clearTimeout(retryTimer);token='';room=null;round=0;mode='';lastMotion='';previous=0;
  input.clear();pointers.clear();$('#play').dataset.online='';$('#signal').hidden=true
 }
 function leave(){drop();title()}
 function menu(){
  drop();title();stage=Number.isInteger(prefs.onlineStage)?clamp(prefs.onlineStage,0,23):6;
  mode='select';show();observe()
 }
 function start(){
  drop();players=2;game=null;mode='connect';state='lobby';showSection('cover');show();
  clock=setInterval(check,300);connect(false)
 }
 function finish(why){
  const keep=state==='result'&&game?.result;
  drop();failure=why;mode='end';
  if(keep){state='result';showResult(game.result)}
  else{game=null;state='lobby';showSection('cover');show()}
 }
 function connect(resuming){
  const now=Date.now();
  connectBy=now+8000;received=heartbeat=now;
  let s;
  try{s=ws=link()}catch{return finish('unavailable')}
  s.onopen=()=>{if(s===ws)send(resuming?{op:'resume',token}:{op:'join',stage,queue:true})};
  s.onmessage=e=>{
   if(s!==ws)return;
   received=Date.now();
   let m;try{m=JSON.parse(e.data)}catch{return finish('invalid')}
   if(m.type==='capacity')updateCapacity(m);
   if(m.type==='room')accept(m);
   if(m.type==='frame'&&active()&&m.round===room.round)sync(m);
   if(m.type==='signal')notify(m);
   if(m.type==='end')finish(m.why)
  };
  s.onclose=()=>{if(ws===s)interrupted()}
 }
 function interrupted(){
  const old=ws;ws=null;try{old?.close()}catch{}
  if(!token||!['play','hold','retry'].includes(mode))return finish(mode==='connect'?'unavailable':'lost');
  clearLocal();
  if(mode!=='retry'){retryBy=Date.now()+14700;mode='retry';until=retryBy;show()}
  if(Date.now()>=retryBy)return finish('expired');
  clearTimeout(retryTimer);retryTimer=setTimeout(()=>connect(true),650)
 }
 function check(){
  const now=Date.now();
  if(mode==='retry'&&now>=retryBy)return finish('expired');
  if(ws&&(ws.readyState===0&&now>connectBy||now-received>8500))return interrupted();
  if(!ws?.pendingInputs&&now-heartbeat>2700){send({op:'ping'});heartbeat=now}
  const time=$('#roomTime');
  if(time)time.textContent=Math.max(0,Math.ceil((until-now)/1000))+t('秒','s');
  if(now>signalUntil)$('#signal').hidden=true;
  if(active()&&!ws?.pendingInputs&&state==='play'&&input.size&&now-lastMove>900)motion(true)
 }
 function accept(m){
  if(m.phase!=='play')clearLocal();
  const old=mode,changed=m.bot!=null&&room?.bot!==m.bot;room=m;token=m.token;mode=m.phase;until=Date.now()+m.left;
  if(mode!==old){
   stopProbe();
   if(mode==='wait'||mode==='ready')refresh=setTimeout(observe,6900)
  }
  if(mode==='play'){
   if(round!==m.round||!game||old==='count'||old==='ready'){
    previous=0;players=2;level=m.stage;round=m.round;openShift(false);game.active=m.seat;
    $('#play').dataset.online='yes';localizedHud();painter()
   }else if(old==='hold'||old==='retry'){previous=0;resume()}
   game.botSeat=m.bot;
   if(changed)announce((m.bot+1)+'P · '+t('Botが引き継ぎました','Bot took over'),3400);
   input.clear();lastMotion=0;return
  }
  if(mode==='result'){
   if(state==='result')resultActions();
   return
  }
  if(mode==='ready'&&old!=='ready')sfx('ready');
  if(mode==='count')sfx('clock');
  show()
 }
 function stageName(i){
  return (i<6?t('練習 ','Lesson ')+(i+1):placeLabel(i))+'　'+t(...missions[i].name)
 }
 function show(){
  if(!mode||mode==='play'||mode==='result')return;
  state='lobby';input.clear();pointers.clear();
  const self=me(),paired=mode==='ready'||mode==='count',waiting=mode==='wait',lost=mode==='hold'||mode==='retry';
  const s=room?.stage??stage;
  const heading=mode==='select'?t('オンライン協力','Online co-op'):
    mode==='connect'?t('サーバーに接続中','Connecting…'):
    mode==='queued'?t('回線の空き待ち中','Waiting for a free room'):
    waiting?t('相棒を探しています','Finding a teammate'):
    paired?(mode==='count'?t('まもなくスタート！','Get ready!'):t('相棒が見つかった！','Team assembled!')):
    lost?(mode==='hold'?t('相棒の復帰待ち','Waiting for teammate'):t('再接続中','Reconnecting…')):
    t('オンライン協力','Online co-op');
  const cards=[0,1].map(i=>{
   const missing=i===1&&!paired&&!lost,ready=room?.ready[i];
   const name=missing?t('相棒','Teammate'):(i===0?t('先輩','Senpai'):t('後輩','Junior'));
   const status=missing?t('募集中…','Searching…'):waiting?t('待機中','Waiting'):ready?t('準備OK','Ready'):t('準備中','Not ready');
   return '<div class="netSeat s'+i+(missing?' vacancy':'')+(i===self?' mine':'')+'"><strong>'+(i+1)+'P '+(i===self?t('あなた','You'):name)+'</strong>'+pic('!'+i)+'<span class="'+(ready?'lit':'')+'">'+status+'</span></div>'
  }).join('');
  const quit=btn('netLeave',mode==='connect'?t('キャンセル','Cancel'):t('退出する','Leave room'),'back','subtle');
  let body='';
  if(mode==='select'){
   const options=districts.map((district,j)=>'<optgroup label="'+t(...district)+'">'+missions.slice(j*6,j*6+6).map((_,k)=>{
    const i=j*6+k;return '<option value="'+i+'" '+(stage===i?'selected':'')+'>'+stageName(i)+'</option>'
   }).join('')+'</optgroup>').join('');
   body='<div class="netLead">'+pic('!0')+meter()+pic('!1')+'</div>'+
    '<p>'+t('満員のときは順番にご案内します。2人とも準備OKでスタート！','If all rooms are full, you’ll join the queue. Both players must be ready to start.')+'</p>'+
    '<label class="pickStage">'+t('希望ステージ','Preferred stage')+'<select id="netStage">'+options+'</select></label>'+
    '<p class="netFine">'+t('先に待っていた人のステージで遊びます。','The first player in the room chooses the stage.')+'</p>'+
    '<div class="netActions">'+btn('netJoin',t('自動マッチング','Find a teammate'),'pair','warm')+
    graphicsButton()+btn('netLocal',t('同じ端末で遊ぶ','Share one device'),'play','subtle')+'</div>'
  }else if(mode==='queued'){
   body='<div class="queuePanel">'+meter()+
    '<p>'+t('空きが出たら、順番に自動で入室します。この画面のままお待ちください。','You’ll enter automatically when it’s your turn. Keep this screen open.')+'</p>'+
    btn('netLeave',t('待機をやめる','Leave queue'),'back','subtle')+'</div>'
  }else if(paired||waiting){
   body='<div class="roomHead"><div class="netLine"><b>'+t('ルーム ','Room ')+room.room+'</b><span>'+(paired?'2 / 2':'1 / 2')+'</span></div>'+meter()+'</div>'+
    '<div class="netSeats">'+cards+'</div><div class="netStage">'+stageName(s)+' <small>· '+missions[s].time+t('秒','s')+'</small></div>'+
    '<p class="netFine">'+t(...missions[s].intro)+'</p>';
   if(mode==='count')body+='<div class="netCount" aria-live="assertive">'+Math.max(1,Math.ceil(room.left/1000))+'</div>';
   else{
    const yes=room.ready[self];
    body+='<div class="netRemaining">'+(waiting?t('あと1人で準備開始','Waiting for one more player'):yes?t('相棒の準備待ち','Waiting for partner'):t('準備OKを押してください','Press Ready to start'))+' · <span id="roomTime">'+Math.ceil(room.left/1000)+t('秒','s')+'</span></div>'+
    '<div class="netActions">'+(paired?btn('netReady',yes?t('準備を取り消す','Not ready'):t('準備OK','Ready!'),'check',yes?'':'warm'):'')+quit+'</div>'
   }
  }else if(mode==='end'){
   const reasons={queueExpired:['待機中に通信が途切れました。もう一度お並びください。','Your place expired after a connection gap. Please rejoin the line.'],left:['相棒が退出しました。','Your teammate left.'],expired:['再接続の時間が切れました。','Reconnect time expired.'],timeout:['待機時間が終わりました。','Room timed out.'],busy:['待機列も満員です。少し待ってからお試しください。','The queue is full too. Please try again shortly.'],limit:['しばらく待ってからお試しください。','Please wait a moment before trying again.'],lost:['サーバーとの接続が切れました。','Connection lost.']};
   body='<p>'+t(...(reasons[failure]||['サーバーに接続できませんでした。通信環境を確認して再試行してください。','Could not connect. Check your network and try again.']))+'</p><div class="netActions">'+btn('netJoin',t('もう一度探す','Find another match'),'ring','warm')+btn('netLeave',t('タイトルへ','Title screen'),'back')+'</div>'
  }else{
   body='<div class="netSpinner"></div><p>'+(lost?(mode==='hold'?t('作業と時計を停止中。相棒が戻らない場合はBotが引き継ぎます。','Shift paused. A bot takes over if your teammate doesn’t return.'):t('作業への復帰を試みています。','Trying to rejoin your shift.'))+' <b id="roomTime">'+Math.max(0,Math.ceil((until-Date.now())/1000))+t('秒','s')+'</b>':t('公開ルームを確認しています。','Checking public rooms…'))+'</p>'+quit
  }
  dialog('<div class="network"><div class="netTop">'+orb('netLeave',t('閉じる','Close'),'close')+'<h1>'+heading+'</h1>'+languageButton()+'</div>'+body+'</div>',true)
 }
 function announce(text,ms){
  const el=$('#signal');el.textContent=text;el.hidden=false;signalUntil=Date.now()+ms;sfx('ready')
 }
 function notify(m){
  const bot=room?.bot!=null&&m.code!==3;
  announce(bot?'Bot · '+t(...[['Aを担当します','Taking A'],['Bを担当します','Taking B'],['検査を優先します','Prioritizing tests']][m.code]):(m.seat+1)+'P　'+t(...names[m.code]),2400)
 }
 function radio(){
  stopKeys();state='radio';
  dialog('<h1>'+(room?.bot!=null?t('Botに合図','Signal the bot'):t('相棒に合図','Team signals'))+'</h1><div class="stack">'+names.map((pair,i)=>btn('netMsg'+i,t(...pair),'bolt')).join('')+btn('resume',t('戻る','Back'),'back','primary')+'</div>',true)
 }
 function graphicsButton(){
  return btn('netGraphics',prefs.onlineLive?t('表示　高画質 3D','Graphics · Live 3D'):t('表示　軽量 3D','Graphics · Eco 3D'),'bolt')
 }
 function performanceLine(){
  const lag=ws?.roundTrip;
  return '<div class="roomPerf"><span>'+t('通信往復 ','Round trip ')+(lag?Math.round(lag)+' ms':'—')+
   '</span><span>'+t('描画 ','Display ')+(displayFPS?displayFPS+' fps':'—')+'</span></div>'
 }
 function options(){
  stopKeys();state='pause';
  dialog('<div class="pauseTitle"><h1>'+t('オンライン協力','Online co-op')+'</h1>'+languageButton()+'</div>'+
    '<p>'+t('メニュー中もゲームは進みます。','The clock keeps running.')+'</p>'+performanceLine()+'<div class="stack">'+
    btn('resume',t('作業に戻る','Resume'),'play','primary')+btn('netRadio',(room?.bot!=null?t('Botに合図','Signal the bot'):t('相棒に合図','Team signals')),'pair','warm')+
    btn('audio',prefs.mute?t('音なし','Muted'):t('音あり','Audio'),prefs.mute?'mute':'sound')+
    graphicsButton()+btn('guide',guide?t('ガイド ON','Guide ON'):t('ガイド OFF','Guide OFF'),'guide')+
    btn('help',t('遊び方','Help'),'book')+btn('netLeave',t('退出する','Leave room'),'back')+'</div>',true)
 }
 function resultActions(){
  const el=$('#pop .stack');if(!el)return;
  const again=room?.ready[me()];
  el.innerHTML=game?.botSeat!=null?'<p>'+t('Botと協力して終了。次は新しい相棒を探そう！','Finished with a bot. Find a new teammate for your next shift.')+'</p>':room?(again?'<p>'+t('相棒の返事を待っています…','Waiting for your teammate…')+'</p>':btn('netAgain',t('一緒に次のステージへ','Next stage together'),'play','warm')):'<p>'+t('ルームは終了しました。','Room closed.')+'</p>';
  el.innerHTML+=btn('netMenu',t('相棒を探す','New teammate'),'pair','primary')+btn('netLeave',t('タイトルへ','Title screen'),'back')
 }
 function stopKeys(){input.clear();pointers.clear();if(active()&&lastMotion){if(!ws?.pendingInputs)send({op:'move',keys:0});lastMotion=0}}
 function motion(force=false){
  if(!active()||state!=='play')return;
  const dir=(k,f)=>Number(input.has(k)||input.has(f));
  let x=dir('KeyD','ArrowRight')-dir('KeyA','ArrowLeft'),y=dir('KeyS','ArrowDown')-dir('KeyW','ArrowUp');
  if(portrait)[x,y]=[y,-x];
  const keys=(x<0?1:x>0?2:0)|(y<0?4:y>0?8:0);
  if(force||keys!==lastMotion){
   lastMove=Date.now();lastMotion=keys;
   if(ws?.pendingInputs){if(keys)keyStep(game.crew[me()])}
   else cmd('move',{keys})
  }
 }
 function key(k){
  motion();
  if(['Space','KeyE','Enter','NumpadEnter'].includes(k))cmd('action');
  if(['KeyF','Comma'].includes(k))cmd('build',{bench:'A'});
  if(['KeyG','Period'].includes(k))cmd('build',{bench:'B'});
  if(k.startsWith('Shift'))cmd('dash');
  if(k==='KeyQ'||k==='Slash')cmd('pass')
 }
 function act(go){
  if(go==='netMenu'){menu();return true}
  if(!online())return false;
  if(go==='netLeave'){leave();return true}
  if(go==='netGraphics'&&(mode==='select'||state==='pause')){
   prefs.onlineLive=!prefs.onlineLive;save();slowFrames=0;sampleStart=0;
   if(mode==='select')show();else options();
   return true
  }
  if(go==='netJoin'){
   const sel=$('#netStage');if(sel){stage=Number(sel.value);record('onlineStage',stage)}
   start();return true
  }
  if(go==='netLocal'){drop();players=2;choose();return true}
  if(go==='netReady'&&mode==='ready')send({op:'ready',yes:!room.ready[me()]});
  if(go==='netAgain'&&mode==='result')send({op:'again'});
  if(go==='lang')return false;
  if(!active())return true;
  if(go==='netRadio'||(go==='p0'||go==='p1')&&Number(go[1])!==me()){radio();return true}
  if(go.startsWith('netMsg')){send({op:'signal',code:Number(go.at(-1))});resume();return true}
  if(go==='p0'||go==='p1'){cmd('pass');return true}
  if(go==='buildA'||go==='buildB'){cmd('build',{bench:go.at(-1)});return true}
  if(go==='assist'){
   const p=game.crew[me()],rescue=emergencyButton(p);
   if(!rescue&&p.tasks.length)cmd('cancel');
   else{
    const goal=rescue||suggest(p);
    if(goal.s)walk(goal.s);
    else if(!goal.build&&game.cfg.ordered)ticketView(game.queue[0].id)
   }
   return true
  }
  if(go.startsWith('ticket')||['help','pause'].includes(go))stopKeys();
  return !go.startsWith('ticket')&&!['resume','pause','return','help','audio','guide','full'].includes(go)
 }
 // Paths are visual only. The server owns inventory, collisions, orders and score.
 function animateOrder(p,s){
  if(!s.k){p.tasks=[];p.route=[];p.transfers=[]}
  // Match the simulation's automatic wait for the board if Test is tapped early.
  if(s.k==='T'&&!s.item&&!p.tasks.length&&!p.item&&!p.job){
   const batch=game.stations.find(b=>b.run?.operator===p&&dist(p,b)<=1.48);
   if(batch)p.tasks.push(batch)
  }
  if(p.tasks.length<8)p.tasks.push(s);
  p.pointer=true;p.acted=true;
  if(!p.route.length&&p.tasks.length)p.route=routeFor(p,p.tasks[0])
 }
 function pending(p,line){
  const m=JSON.parse(line);
  if(m.op==='walk')animateOrder(p,cell(m.x,m.y)||{x:m.x,y:m.y});
  if(m.op==='cancel'||m.op==='action'||(m.op==='move'&&m.keys)){p.tasks=[];p.route=[]}
 }
 function walk(s){
  if(!active()||state!=='play')return;
  const p=game.crew[me()];
  if(game.afterPress?.length>=8)return;
  animateOrder(p,s);s.pulse=.18;
  cmd('walk',{x:s.x,y:s.y})
 }
 // Local display of routine transfers. A fresh server snapshot always replaces
 // this layer. Never simulate scores, shipments, fault recovery or order IDs.
 function previewTransfer(p,s){
  if(!s?.k||p.job||s.busy||s.run||p===bottleOwner()||blocked(s))return false;
  const h=held(p),atBench=isBench(s);
  if(s.item){
   // Only collect a finished item already present in a server snapshot.
   if(h||!(atBench||('FT'.includes(s.k)&&s.progress>=1)))return false;
   const kind=atBench?s.item.kind:s.k==='T'?'V':'i';
   p.item={...s.item,kind,who:s.item.who|mask(p)};s.item=null;s.progress=0
  }else if((s.k==='T'&&h==='U')||(s.k==='F'&&h==='I')){
   s.item=p.item;p.item=null;s.progress=0
  }else if(parts.includes(s.k)&&(!h||h===s.k)){
   p.item=h?null:{kind:s.k,who:mask(p)}
  }else if(atBench&&h&&'LRMSci'.includes(h)&&valid(s.items+h.toUpperCase(),s)){
   s.items+=h.toUpperCase();p.item=null
  }else if(!h&&atBench&&s.items){
   const k=s.items.at(-1);
   s.items=s.items.slice(0,-1);
   p.item={kind:'CI'.includes(k)?k.toLowerCase():k,who:mask(p)}
  }else return false;
  p.tasks.shift();p.route=[];return true
 }
 function projectAtTarget(p){
  if(!p.tasks.length||p.id!==me()||!p.visual||p.visual.path.length)return;
  const s=p.tasks[0];
  if(!s.k||dist(p,s)>1.48||p.visual.x!==s.x||p.visual.y!==s.y)return;
  const record={s,items:s.items,key:transferKey(p,s),at:performance.now()};
  if(!previewTransfer(p,s))return;
  (p.transfers??=[]).push(record);p.visual=null;p.hop=.19;s.pulse=.16;
  if(p.tasks.length)p.route=routeFor(p,p.tasks[0])
 }
 function transferKey(p,s){
  return [held(p),p.item?.order,s.items,s.item?.kind,s.item?.order,s.item?.r].join('/')
 }
 function reconcileTransfers(p,now){
  const records=p.transfers||[];p.transfers=[];
  // Drop acknowledged actions and replay only an exact matching queue prefix.
  const start=records.findIndex(q=>q.s===p.tasks[0]&&q.key===transferKey(p,q.s));
  if(start<0)return;
  for(const q of records.slice(start)){
   if(now-q.at>3200||q.s!==p.tasks[0]||q.key!==transferKey(p,q.s)||!previewTransfer(p,q.s))break;
   if(q.s.item&&'FT'.includes(q.s.k))q.s.progress=Math.min(.98,(now-q.at)/(q.s.k==='T'?2400:2800));
   p.transfers.push(q)
  }
 }
 function showPress(s,intent){
  const duration=1.1+.2*intent.parts.length;
  const elapsed=Math.min(duration*.85,(performance.now()-intent.at)/1000);
  s.run={pending:true,left:duration-elapsed,duration,output:{r:intent.parts},operator:game.crew[me()]};
  s.items='';s.pulse=.22
 }
 function requestPress(k){
  const s=all(k)[0],p=game.crew[me()];
  if(!s||s.run||s.item||!s.items||s.intent)return;
  // A click on a freshly delivered part is accepted immediately, but do not
  // ask the server to commit the previous batch while the last walk is in flight.
  const last=p.transfers?.filter(q=>q.s===s).at(-1),wait=!!last;
  const intent=s.intent={parts:s.items,at:performance.now(),wait,fast:game.guardedBuild};
  if(wait)game.afterPress=[];
  if(intent.fast)send({op:'commit',bench:k,parts:s.items,after:wait,before:last?.items});
  else if(!wait)send({op:'build',bench:k});
  showPress(s,intent)
 }
 function confirmPress(s,p,now){
  const intent=s.intent;if(!intent)return;
  const building=s.run||s.item;
  const waiting=p.transfers?.some(q=>q.s===s);
  const changed=intent.parts!==s.items;
  if(!building&&!changed&&now-intent.at<3500){
   if(intent.fast||!intent.wait||waiting){showPress(s,intent);return}
   send({op:'build',bench:s.k});intent.wait=false;showPress(s,intent)
  }else{
   s.intent=null;
   if(s.run&&s.run.operator===p&&s.run.output.r===intent.parts){
    s.run.left=Math.min(s.run.left,Math.max(.15*s.run.duration,s.run.duration-(now-intent.at)/1000))
   }
   if(!building)announce(t('台の部品をもう一度確認しよう','Recheck the parts on the bench'),1700)
  }
  if(game.afterPress){
   const queue=game.afterPress;game.afterPress=null;
   // These inputs were accepted in play, even if the menu is now open.
   for(const m of queue)dispatch(m.op,m)
  }
 }
 function clearLocal(){
  if(!game)return;
  for(const p of game.crew){p.transfers=[];p.visual=null}
  for(const s of game.stations)s.intent=null;
  game.afterPress=null
 }
 function routeView(p){
  // Continue from a parts bin toward a queued destination without waiting
  // for another network round trip. Only the authoritative frame gives items.
  const old=p.visual,first=p.tasks[0];
  const advance=p.id!==me()&&first&&parts.includes(first.k)&&p.tasks.length>1&&!p.item&&
    ((old&&old.via===first)||(old&&old.x===first.x&&old.y===first.y&&!old.path.length));
  const aim=advance?p.tasks[1]:first;
  if(!aim||p.job){p.visual=null;return}
  // Reuse the current segment across snapshots, including corners. Replanning
  // from the rounded cell every frame would pull a walking player backwards.
  if(old&&old.x===aim.x&&old.y===aim.y)return
  const path=routeFor(p,aim);
  p.visual={x:aim.x,y:aim.y,path,via:advance?first:null};
 }
 // An HTTPS batch can otherwise contain key-down and key-up on the same
 // simulation tick, or a delayed release can send the player across the deck.
 // Use the existing floor command for a single step, continuing while held.
 function keyStep(p){
  if(p.job||!lastMotion)return;
  const dx=+!!(lastMotion&2)-+!!(lastMotion&1),dy=+!!(lastMotion&8)-+!!(lastMotion&4);
  const floor=p.tasks[0];
  const start=floor&&!floor.k&&dist(p,floor)<=1.01?floor:p;
  const x=Math.round(start.x),y=Math.round(start.y);
  const canX=dx&&walkable(x+dx,y),canY=dy&&walkable(x,y+dy);
  if(!canX&&!canY)return;
  const next={x:x+(canX?dx:0),y:y+(canY&&(!canX||walkable(x+dx,y+dy))?dy:0)};
  if(p.tasks.length===1&&dist(p.tasks[0],next)<.001)return;
  walk(next)
 }
 function advanceView(p,dt){
  const r=p.remote;if(!r||dt<=0)return;
  const local=p.id===me(),grid=local&&ws?.pendingInputs!==undefined,keys=local&&!grid?lastMotion:0;
  if(grid&&lastMotion&&(!p.tasks.length||!p.tasks[0].k&&dist(p,p.tasks[0])<.012))keyStep(p);
  const x=p.x,y=p.y;
  p.hop=Math.max(0,p.hop-dt);p.dash=Math.max(0,p.dash-dt);
  const speed=p.dash?10.5:4.85;
  if(keys&&!p.job){
   const dx=+!!(keys&2)-+!!(keys&1),dy=+!!(keys&8)-+!!(keys&4);
   const n=hypot(dx,dy)||1;
   p.dx=dx/n;p.dy=dy/n;p.acted=true;p.pointer=false;p.visual=null;
   if(walkable(x+speed*p.dx*dt,y))p.x+=speed*p.dx*dt;
   if(walkable(p.x,y+speed*p.dy*dt))p.y+=speed*p.dy*dt
  }else{
   routeView(p);
   if(p.visual){
    const path=p.visual.path;
    let left=speed*dt;
    while(path.length&&left>0){
     const to=path[0],d=dist(p,to);
     if(d<.001){path.shift();continue}
     const step=Math.min(d,left);
     face(p,to);p.x+=p.dx*step;p.y+=p.dy*step;left-=step;
     if(d<=step+.0001)path.shift()
    }
    if(!path.length&&p.tasks[0].k){face(p,p.visual);projectAtTarget(p)}
   }else if(!local||(!ws?.movePending&&!p.transfers?.length)){
    // Stop, remote key input, or a changed route: bound each displayed step.
    const d=dist(p,r);
    if(d>.002){
     const amount=Math.min(1,Math.max(5.6,d*3.5)*dt/d);
     p.x+=(r.x-p.x)*amount;p.y+=(r.y-p.y)*amount
    }
   }
  }
  const moved=hypot(p.x-x,p.y-y);
  p.moving=moved>.0001;
  if(p.moving)p.step+=moved*4.1
 }
 function sync(m){
  const g=game,d=m.data,crew=g.crew,st=g.stations;
  if(previous&&d.stats.elapsed<g.elapsed&&!m.done)return;
  if(m.bot!=null)g.botSeat=m.bot;
  Object.assign(g,d.stats,{guardedBuild:!!d.guardedBuild,active:me(),started:true,queue:d.queue,flights:d.flights,repairs:d.repairs});
  const priorRuns=st.map(s=>s.run);
  for(const s of st)Object.assign(s,{items:'',item:null,pulse:0,progress:0,busy:null,run:null});
  for(const [i,items,item,pulse,progress,busy,b] of d.station)
   Object.assign(st[i],{items,item,pulse,progress,busy:crew[busy]||null,run:b&&{left:b[0],duration:b[1],operator:crew[b[2]],output:b[3]}});
  // A late acknowledgement must not rewind an in-progress gauge.
  for(const [i,old] of priorRuns.entries()){
   const run=st[i].run;
   if(old&&!old.pending&&run&&old.operator===run.operator&&old.output.r===run.output.r&&old.output.order===run.output.order)
    run.left=Math.min(run.left,Math.max(run.duration*.15,old.left))
  }
  const a=d.alert,r=d.recovery;
  g.alert=a&&{kind:a[0],at:st[a[1]],age:a[2],phase:a[3],carrier:crew[a[4]],worker:crew[a[5]]};
  g.recovery=r&&{s:st[r[0]],left:r[1],kind:r[2]};
  const now=performance.now();
  for(const [i,v] of d.crew.entries()){
   const p=crew[i],j=v[12];
   p.remote={x:v[0],y:v[1]};
   if(!previous||m.done){p.x=v[0];p.y=v[1];p.visual=null;p.step=v[4]}
   Object.assign(p,{dx:v[2],dy:v[3],moving:!!v[5],item:v[6],hop:v[7],acted:!!v[8],pointer:!!v[9],
    tasks:v[10].map(k=>Array.isArray(k)?{x:k[0],y:k[1]}:st[k]),route:v[11].map(([x,y])=>({x,y})),
    job:j&&{s:st[j[0]],left:j[1],duration:j[2],rescue:j[3]?g.alert:null},dash:v[13],cool:v[14]});
   if(i===me()&&!m.done){
    for(const line of ws?.pendingInputs||[])pending(p,line);
    reconcileTransfers(p,now);
    for(const action of g.afterPress||[])pending(p,JSON.stringify(action))
   }
   routeView(p)
  }
  if(m.done)clearLocal();
  else for(const s of st)if(s.intent)confirmPress(s,crew[me()],now);
  previous=now;
  g.msg=d.note?{text:t(d.note[0],d.note[1]),bad:d.note[2]}:null;
  if(!document.hidden&&state==='play'){
   for(const name of d.sounds)sfx(name);
   for(const [x,y,col,n] of d.sparks)puff({x,y},col,n)
  }
  for(const recipe of d.made)if(!collected(recipe))record('made.'+recipe,true);
  if(state==='ticket'&&!g.queue.some(o=>o.id===currentTicket))resume();
  if(m.done){mode='result';endShift()}
 }
 function render(dt){
  const g=game;
  // Interpolate the gauges without completing any task on the client.
  if(previous&&performance.now()-previous<1600){
   g.time=Math.max(.001,g.time-dt);
   for(const order of g.queue)order.life=Math.max(.001,order.life-dt);
   for(const s of g.stations){
    s.pulse=Math.max(0,s.pulse-dt);
    if(s.run)s.run.left=Math.max(.001,s.run.left-dt);
    if((s.k==='T'||s.k==='F')&&s.item&&s.progress<1&&!blocked(s))
     s.progress=Math.min(.999,s.progress+dt/(s.k==='T'?2.4:2.8))
   }
   for(const f of g.flights)f.age+=dt;
   for(let left=Math.min(.1,dt);left>.000001;){
    const step=Math.min(left,1/90);left-=step;
    for(const p of g.crew)advanceView(p,step)
   }
  }
  for(const e of g.particles){e.life-=dt;e.z+=e.dz*dt;e.dz-=390*dt}
  g.particles=g.particles.filter(e=>e.life>0)
 }
 function locale(){
  if(state==='lobby'){show();return true}
  if(state==='radio'){localizedHud();radio();return true}
  return false
 }
 // A dropped tab is a lost connection. Only the menu explicitly ends a room.
 // Save a single-use ticket in this tab for a quick reload, never an account.
 const rejoinKey='workshop.reload.v1';
 window.addEventListener('pagehide',()=>{
  if(!token||!['play','hold','retry'].includes(mode)){if(online())leave();return}
  const expires=mode==='retry'?retryBy:Date.now()+15000;
  try{sessionStorage.setItem(rejoinKey,JSON.stringify({token,expires}))}catch{}
  send({op:'away'});
  const old=ws;ws=null;try{old?.close()}catch{}
  clearInterval(clock);clearTimeout(retryTimer)
 });
 window.addEventListener('pageshow',()=>{
  let ticket;
  try{ticket=JSON.parse(sessionStorage.getItem(rejoinKey));sessionStorage.removeItem(rejoinKey)}catch{}
  if(!ticket||ticket.expires<=Date.now()){if(online()&&!ws)finish('expired');return}
  token=ticket.token;mode='retry';retryBy=until=ticket.expires;show();
  clearInterval(clock);clock=setInterval(check,300);connect(true)
 });
 document.addEventListener('change',e=>{if(e.target.id==='netStage')stage=Number(e.target.value)});
 return {online,active,act,me,notice:announce,walkPending:()=>!!ws?.walkPending,leave,locale,options,resultActions,stopKeys,key,motion,walk,cmd,render}
})();
