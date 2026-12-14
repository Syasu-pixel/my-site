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
 post(lines,keepalive=false,signal){
  return fetch('https://denko-workshop-online.hushed-ridge-8788.chatgpt.site/v1/workshop',{
   method:'POST',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',
   headers:{'Content-Type':'text/plain;charset=UTF-8'},
   body:JSON.stringify({slot:this.slot,key:this.key,lines}),keepalive,signal
  })
 }
 send(line){
  if(this.readyState!==1)return;
  if(line==='{"op":"away"}'||line==='{"op":"leave"}'){
   if(this.slot)this.post([line],true).catch(()=>{});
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
   if(out.retry){this.box.unshift(...lines);return}
   this.slot=out.slot;
   if(this.readyState!==1){
    if(this.slot&&!this.phase)this.post(['{"op":"leave"}'],true).catch(()=>{});
    return
   }
   if(input)this.flight=[];
   this.onmessage?.({data:'{"type":"pong"}'});
   for(const data of out.messages){
    if(this.readyState!==1)break;
    const m=JSON.parse(data);
    if(m.type==='room')this.phase=m.phase;
    this.onmessage?.({data})
   }
   if(out.closed)this.close()
  }catch{this.close()}
  finally{
   if(input){this.sending=false;this.flight=[]}else this.polling=false;
   clearTimeout(limit);
   const elapsed=performance.now()-sent;
   const pace=this.phase==='wait'?750:this.phase==='play'?135:300;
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
 function cmd(op,data={}){if(active()&&state==='play')send({op,...data})}
 function drop(){
  const socket=ws;ws=null;
  if(socket){try{if(socket.readyState===1)socket.send('{"op":"leave"}');socket.close()}catch{}}
  clearInterval(clock);clearTimeout(retryTimer);token='';room=null;round=0;mode='';lastMotion='';previous=0;
  input.clear();pointers.clear();$('#play').dataset.online='';$('#signal').hidden=true
 }
 function leave(){drop();title()}
 function menu(){
  drop();title();stage=Number.isInteger(prefs.onlineStage)?clamp(prefs.onlineStage,0,23):6;
  mode='select';show()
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
  try{
   const protocol=location.protocol==='https:'?'wss://':'ws://';
   s=ws=location.hostname==='denkicontrol.com'?new WorkshopLink():new WebSocket(protocol+location.host+'/v1/workshop')
  }catch{return finish('unavailable')}
  s.onopen=()=>{if(s===ws)send(resuming?{op:'resume',token}:{op:'join',stage})};
  s.onmessage=e=>{
   if(s!==ws)return;
   received=Date.now();
   let m;try{m=JSON.parse(e.data)}catch{return finish('invalid')}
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
  const old=mode,changed=m.bot!=null&&room?.bot!==m.bot;room=m;token=m.token;mode=m.phase;until=Date.now()+m.left;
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
    waiting?t('相棒を探しています','Finding a teammate'):
    paired?(mode==='count'?t('まもなくスタート！','Get ready!'):t('相棒が見つかった！','Team assembled!')):
    lost?(mode==='hold'?t('相棒の復帰待ち','Waiting for teammate'):t('再接続中','Reconnecting…')):
    t('オンライン協力','Online co-op');
  const cards=[0,1].map(i=>{
   const missing=i===1&&!paired&&!lost,ready=room?.ready[i];
   const name=missing?t('募集中','Open seat'):(i===0?t('先輩','Senpai'):t('後輩','Junior'));
   const status=missing?t('待機中…','Searching…'):ready?t('準備OK','Ready'):t('準備中','Not ready');
   return '<div class="netSeat s'+i+(missing?' vacancy':'')+(i===self?' mine':'')+'"><strong>'+(i+1)+'P '+(i===self?t('あなた','You'):name)+'</strong>'+pic('!'+i)+'<span class="'+(ready?'lit':'')+'">'+status+'</span></div>'
  }).join('');
  const quit=btn('netLeave',t('退出する','Leave room'),'back','subtle');
  let body='';
  if(mode==='select'){
   const options=districts.map((district,j)=>'<optgroup label="'+t(...district)+'">'+missions.slice(j*6,j*6+6).map((_,k)=>{
    const i=j*6+k;return '<option value="'+i+'" '+(stage===i?'selected':'')+'>'+stageName(i)+'</option>'
   }).join('')+'</optgroup>').join('');
   body='<div class="netLead">'+pic('!0')+icon('bolt')+pic('!1')+'</div>'+
    '<p>'+t('世界中のプレイヤーから相棒を自動で探します。2人とも準備OKでスタート！','Match with a player online. Both players must be ready to start.')+'</p>'+
    '<label class="pickStage">'+t('希望ステージ','Preferred stage')+'<select id="netStage">'+options+'</select></label>'+
    '<p class="netFine">'+t('先に待っていた人のステージで遊びます。','The first player in the room chooses the stage.')+'</p>'+
    '<div class="netActions">'+btn('netJoin',t('自動マッチング','Find a teammate'),'pair','warm')+
    btn('netLocal',t('同じ端末で遊ぶ','Share one device'),'play','subtle')+'</div>'
  }else if(paired||waiting){
   body='<div class="netLine"><b>ROOM '+room.room+'</b><span>'+(paired?'2 / 2':'1 / 2')+'</span></div>'+
    '<div class="netSeats">'+cards+'</div><div class="netStage">'+stageName(s)+' <small>· '+missions[s].time+t('秒','s')+'</small></div>'+
    '<p class="netFine">'+t(...missions[s].intro)+'</p>';
   if(mode==='count')body+='<div class="netCount" aria-live="assertive">'+Math.max(1,Math.ceil(room.left/1000))+'</div>';
   else{
    const yes=room.ready[self];
    body+='<div class="netRemaining">'+(waiting?t('公開ルームで待機中','Waiting in a public room'):yes?t('相棒の準備待ち','Waiting for partner'):t('準備時間','Ready check'))+' · <span id="roomTime">'+Math.ceil(room.left/1000)+t('秒','s')+'</span></div>'+
    '<div class="netActions">'+(paired?btn('netReady',yes?t('準備を取り消す','Not ready'):t('準備OK','Ready!'),'check',yes?'':'warm'):'')+quit+'</div>'
   }
  }else if(mode==='end'){
   const reasons={left:['相棒が退出しました。','Your teammate left.'],expired:['再接続の時間が切れました。','Reconnect time expired.'],timeout:['待機時間が終わりました。','Room timed out.'],busy:['ただいま満室です。','All rooms are full.'],limit:['しばらく待ってからお試しください。','Please wait a moment before trying again.'],lost:['サーバーとの接続が切れました。','Connection lost.']};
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
 function options(){
  stopKeys();state='pause';
  dialog('<div class="pauseTitle"><h1>'+t('オンライン協力','Online co-op')+'</h1>'+languageButton()+'</div>'+
    '<p>'+t('メニュー中もゲームは進みます。','The clock keeps running.')+'</p><div class="stack">'+
    btn('resume',t('作業に戻る','Resume'),'play','primary')+btn('netRadio',(room?.bot!=null?t('Botに合図','Signal the bot'):t('相棒に合図','Team signals')),'pair','warm')+
    btn('audio',prefs.mute?t('音なし','Muted'):t('音あり','Audio'),prefs.mute?'mute':'sound')+
    btn('guide',guide?t('ガイド ON','Guide ON'):t('ガイド OFF','Guide OFF'),'guide')+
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
  if(!s.k){p.tasks=[];p.route=[]}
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
  animateOrder(p,s);s.pulse=.18;
  cmd('walk',{x:s.x,y:s.y})
 }
 function routeView(p){
  // Continue from a parts bin toward a queued destination without waiting
  // for another network round trip. Only the authoritative frame gives items.
  const old=p.visual,first=p.tasks[0];
  const advance=first&&parts.includes(first.k)&&p.tasks.length>1&&!p.item&&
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
    if(!path.length&&p.tasks[0].k)face(p,p.visual)
   }else if(!local||!ws?.movePending){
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
  Object.assign(g,d.stats,{active:me(),started:true,queue:d.queue,flights:d.flights,repairs:d.repairs});
  for(const s of st)Object.assign(s,{items:'',item:null,pulse:0,progress:0,busy:null,run:null});
  for(const [i,items,item,pulse,progress,busy,b] of d.station)
   Object.assign(st[i],{items,item,pulse,progress,busy:crew[busy]||null,run:b&&{left:b[0],duration:b[1],operator:crew[b[2]],output:b[3]}});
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
   if(i===me()&&!m.done)for(const line of ws?.pendingInputs||[])pending(p,line);
   routeView(p)
  }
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
 return {online,active,act,me,walkPending:()=>!!ws?.walkPending,leave,locale,options,resultActions,stopKeys,key,motion,walk,cmd,render}
})();
