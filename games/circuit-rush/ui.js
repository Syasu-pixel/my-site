"use strict";
const icons={
 play:'<path d="M6 3L21 12 6 21Z" fill="currentColor"/>',
 pair:'<circle cx="8" cy="8" r="4"/><path d="M1 21v-2q0-6 7-6t7 6v2Z" fill="currentColor"/><path d="M16 5q7 3 0 7M18 15q5 0 5 6"/>',
 help:'<circle cx="12" cy="12" r="10"/><path d="M9 9a3 3 0 1 1 4 2.8Q12 12 12 14M12 17v.1"/>',
 pause:'<rect x="5" y="4" width="4" height="16" rx="1" fill="currentColor"/><rect x="15" y="4" width="4" height="16" rx="1" fill="currentColor"/>',
 sound:'<path d="M3 9v6h4l5 5V4L7 9Z" fill="currentColor"/><path d="M16 9q3 3 0 6M19 5q7 7 0 14"/>',
 mute:'<path d="M3 9v6h4l5 5V4L7 9Z" fill="currentColor"/><path d="M16 9l6 6M16 15l6-6"/>',
 guide:'<path d="M9 17Q-2 6 12 3q14 3 3 14ZM10 21h4M12 16v-5"/>',
 close:'<path d="M5 5l14 14M5 19L19 5"/>',
 full:'<path d="M4 9V4h5M15 4h5v5M4 15v5h5M15 20h5v-5"/>',
 clock:'<circle cx="12" cy="13" r="9"/><path d="M12 8v6l3 1M10 1h4"/>',
 bolt:'<path d="M14 2L4 14h7l-1 8 10-13h-7Z" fill="currentColor"/>',
 back:'<path d="M22 12H3M11 4L3 12l8 8"/>',
 ring:'<path d="M5 7a9 9 0 1 1-1 9M4 2v6h6"/>',
 book:'<path d="M12 6Q7 3 2 5v15q5-2 10 0 5-2 10 0V5q-5-2-10 1v14"/>',
 check:'<path d="M4 13l5 5L21 5" stroke-width="4"/>',
 belt:'<rect x="1.5" y="13" width="21" height="7" rx="3.5"/><path d="M6 16h.2M18 16h.2M7 7h11l-4-4m4 4l-4 4"/>'
};
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.35" stroke-linejoin="round" stroke-linecap="round" fill="none">${icons[k]||''}</svg>`;
const btn=(go,label,ic,cls='')=>`<button data-go="${go}" class="btn ${cls}">${ic?icon(ic):''}${label}</button>`;
const orb=(go,name,ic)=>`<button data-go="${go}" class="orb" aria-label="${name}" title="${name}">${icon(ic)}</button>`;
const stars=n=>`<span class="stars" aria-label="${n}/3">${[1,2,3].map(i=>`<svg viewBox="0 0 24 24"><path d="M12 1L15 8L23 9L17 15L19 23L12 19L5 23L7 15L1 9L9 8Z" fill="${n>=i?'#ffd52c':'#d2dfe3'}" stroke="${n>=i?'#c37304':'#95aab5'}" stroke-width="1.5" stroke-linejoin="round"/></svg>`).join('')}</span>`;
const pic=(code,cls='')=>`<canvas width="160" height="160" data-icon="${code}" class="${cls}"></canvas>`;
function renderPics(el){
 const old=c;
 for(const e of el.querySelectorAll('canvas[data-icon]')){
  c=e.getContext('2d');c.lineJoin=c.lineCap='round';c.translate(80,80);
  const id=e.dataset.icon;
  if(id[0]==='!'){c.scale(1.67,1.67);c.translate(0,42);worker({id:0,look:+id[1],dx:0,dy:0,hop:0,moving:false,step:0,item:null})}
  else if(id[0]==='@'){c.scale(2.1,2.1);device(id.slice(1))}
  else if(id==='bot')courier(0,0,1.65,true);
  else if(id[0]==='='){c.scale(2.12,2.12);board(id.slice(1))}
  else if(['A','T','D','F','W'].includes(id)){c.scale(1.58,1.58);station({k:id,items:'',x:0})}
  else {c.scale(2.22,2.22);part(id)}
 }
 c=old
}
function logo(){
 const old=c,el=$('#logo'),ja=lang==='ja';c=el.getContext('2d');c.clearRect(0,0,1100,800);c.lineJoin=c.lineCap='round';
 function letters(str,y,size,gap,colors,tilt){
  const chars=[...str];
  for(const [dy,col,w] of [[24,'#103362',67],[9,'#124e99',61],[0,'#10386b',58],[0,'#fffef1',40],[10,'#823517',16],[0,'#6b2d17',13],[0,null,6]]){
   chars.forEach((ch,i)=>{
    const d=i-(chars.length-1)/2;
    local(550+gap*d,y+dy+d*d*5,1,()=>{
     c.transform(1,0,-.12,1,0,0);
     const f=col||grad(-size*.4,size*.36,...colors);
     txt(ch,0,0,size,f,f,w===6&&ch==='電'?1:w,900)
    },d*.025+tilt)
   })
  }
 }
 local(551,373,1,()=>{
  shape('M-463 8L-506 -162L-320 -79L-356 -205L-138 -53L94 -249L50 -84L476 -214L416 -18L477 131L-268 214Z','#ffbc14','#143d76',25);
  shape('M-430 2L-469 -121L-264 -41L-290 -127L-138 -53L60 -197L20 -52L427 -169L370 1L460 124L-268 214Z','#fff854')
 },-.04);
 if(ja){
  letters('電工',225,290,304,['#fffedd','#ffef4a','#ffae0c'],-.04);
  letters('ラッシュ!',483,211,192,['#ffb438','#ff5c1e','#fc3425'],-.05);
 }else{
  letters('CIRCUIT',234,202,136,['#fffedd','#ffef4a','#ffae0c'],-.05);
  letters('RUSH!',468,266,190,['#ffb438','#ff5c1e','#fc3425'],-.05)
 }
 local(544,706,1,()=>{
  shape('M-410 -48L-301 -48V34H-410L-384 -6ZM410 -48H301V34H410L384 -6Z','#0d65bc','#10386b',14);
  box(-337,-72,674,119,30,'#0a408b','#10386b',16);box(-337,-72,674,114,30,grad(-72,42,'#1185db','#0854ae'),'#fffff4',8);
  txt(ja?'空 と ぶ 電 子 工 房':'SKY WORKSHOP',0,-18,ja?61:63,'white');
  for(const j of [-1,1])local(285*j,-15,1.13,()=>shape('M4 -30L-19 4H-3L-9 30L20 -7H4L14 -30Z','#ffe131'))
 },-.034);
 for(const [x,y,z] of [[190,109,40],[895,110,32],[939,68,15],[76,612,23],[125,647,12]])sparkle(x,y,z);
 c=old;el.setAttribute('aria-label',document.title)
}
function showSection(k){
 for(const s of ['cover','map','play','pop'])$('#'+s).hidden=s!==k
}
const opt=(k,v,label)=>`<button class="${v?'on':''}" aria-pressed="${!!v}" data-go="${k}">${label}</button>`;
const best=i=>prefs['best'+players+'-'+i]||0, rank=(s,i)=>(missions[i].goals||missions[i].stars).filter((_,j)=>s>=target(i,j)).length;
const powered=i=>!!prefs['lit'+i];
const record=(k,n)=>{prefs[k]=n;save()};
const languageButton=()=>`<button data-go="lang" aria-label="${t('Switch to English','日本語に切り替える')}" class="orb wide">${t('EN','日本語')}</button>`;
let currentTicket=0,bookSize=0;
function switchLanguage(){
 const next=lang==='ja'?'en':'ja';
 if(window.parent.gamePref)window.parent.gamePref.select(next);
 else {prefs.lang=next;save();localize(next)}
}
window.addEventListener('arcade-language',()=>localize(window.parent.gamePref.current()));
function localize(next){
 if(next===lang)return;
 lang=next;
 document.documentElement.lang=lang;
 document.title=t('電工ラッシュ！ 空とぶ電子工房｜電気コントロール','Circuit Rush! Sky Workshop | Denki Control');
 if(net.locale())return;
 if(game){
  game.msg=null;
  localizedHud();
  if(view)painter();
  if(state==='pause')pause();
  else if(state==='ticket'){state='play';ticketView(currentTicket)}
  else if(state==='result')showResult(game.result)
 }else if(state==='map')choose();
 else if(state==='catalog'){choose();catalog(bookSize)}
 else if(state==='title')title();
 if(state==='help'){
  const back=fromHelp;
  if(back==='title')title();
  else if(back==='map')choose();
  else if(back==='pause')pause();
  state=back;help()
 }
}
function title(){
 state='title';game=null;input.clear();document.documentElement.lang=lang;
 document.title=t('電工ラッシュ！ 空とぶ電子工房｜電気コントロール','Circuit Rush! Sky Workshop | Denki Control');
 showSection('cover');
 $('#homeBtns').innerHTML=btn('solo',t('ひとりで遊ぶ','Play solo'),'play','major warm')+btn('netMenu',t('オンライン協力','Online co-op'),'pair','major primary')+btn('help',t('遊び方','How to play'),'book','minor');
 $('#tools').innerHTML=languageButton()+orb('audio',t('サウンド','Sound'),prefs.mute?'mute':'sound')+(document.fullscreenEnabled?orb('full',t('全画面','Full screen'),'full'):'');
 logo()
}
function dialog(content,slim=false){
 const pop=$('#pop');pop.hidden=false;
 pop.innerHTML=`<div class="dialog ${slim?'slim':''}" role="dialog" aria-modal="true">${content}</div>`;renderPics(pop)
}
const mapPoints=[[12,61],[27,23],[44,55],[57,82],[72,43],[87,18]];
const highCount=i=>prefs['ship'+players+'-'+i]||0;
const rankAt=i=>Math.max(rank(missions[i].ordered?highCount(i):best(i),i),players===2?prefs['botStars'+i]||0:0);
const amounts=n=>n+t('件',' shipped');
function badges(cf){
 const names=incidentTypes(cf);
 return names.length?'<span class="risks">'+names.map(k=>'<small class="risk'+k+'">'+t(...({S:['火災','Fire'],K:['停電','Outage'],J:['詰まり','Jam']})[k])+'</small>').join('')+'</span>':''
}
const placeLabel=(i)=>Math.floor(i/6)+'-'+(i%6+1);
function choose(){
 game=null;state='map';showSection('map');input.clear();
 const cf=missions[level],z=district(),start=z*6,group=missions.slice(start,start+6);
 record('route',level);
 const n=group.filter((m,i)=>z?powered(i+start):prefs['trained'+i]||powered(i)).length;
 const titles=[t('練習','Training'),t('港','Harbor'),t('鉄道','Rail'),t('発電都市','Grid')];
 const grades=[t('時間無制限','No timer'),t('標準','Normal'),t('難関','Hard'),t('超難関','Expert')];
 $('#map').dataset.zone=z;
 $('#map').innerHTML=`
 <div id="maptop">${orb('home',t('タイトルへ','Title'),'back')}
 <nav>${titles.map((m,i)=>opt('zone'+i,i===z,(i?'<small>'+t('本編 ','Act ')+i+'</small>':'<small>'+t('基本操作','Basics')+'</small>')+m)).join('')}</nav>
 <span>${icon('bolt')}${n} / 6</span>${languageButton()}${orb('help',t('遊び方','Help'),'help')}</div>
 <div id="atlas">
 <div class="zoneTitle">${t(...districts[z])}　·　${grades[z]}</div>
 <svg id="course" preserveAspectRatio="none" viewBox="0 0 1000 600">${['#123d79aa','#ffef94'].map((col,n)=>`<path d="M120 366 Q140 146 270 138 C392 125 348 320 440 330 S465 496 570 492 S603 275 720 258 S796 130 870 108" stroke="${col}" stroke-width="${n?5:9}" fill="none" stroke-dasharray="${n?'10 6':'none'}"/>`).join('')}</svg>
 ${group.map((m,j)=>{
 const i=start+j,lit=powered(i)||(!z&&prefs['trained'+i]);
 return `<button data-go="lv${i}" aria-pressed="${i===level}" style="--x:${mapPoints[j][0]}%;--y:${mapPoints[j][1]}%" class="pin ${i===level?'on':''} ${lit?'lit':''}"><b>${lit?icon('bolt'):j+1}</b><span>${t(...m.name)}</span>${z?stars(rankAt(i)):'<small>'+(lit?t('習得済み','Trained'):j===4?t('消火訓練','Fire drill'):j===5?t('総合訓練','Final drill'):t('練習 '+(j+1),'Lesson '+(j+1)))+'</small>'}</button>`}).join('')}
 </div>
 <div id="mission">
 <div class="brief">${pic('@'+cf.list[0])}<div><h2><small>${z?placeLabel(level):t('練習 ','Lesson ')+(level+1)}</small> ${t(...cf.name)} ${badges(cf)}</h2><p>${t(...cf.intro)}</p>
 <button class="blueprints" data-go="catalog">${icon('book')}${t('注文図鑑','Blueprints')} · ${cf.ordered?cf.list.filter(collected).length+'/':''}${new Set(cf.list).size}　›</button></div></div>
 <div class="detail"><b>${icon('clock')} ${z?cf.time+t('秒','s'):'∞'}　${t('最高','Best')} ${best(level)} pt</b>
 <div>${z?[0,1,2].map(j=>`<span>${'★'.repeat(j+1)} ${target(level,j)}${t('件','')}</span>`).join(''):cf.plan?t('消火と3件納品でクリア','Put out a fire and ship 3'):t('3件納品で練習クリア','Ship 3 to finish training')}</div>
 ${z?'<small>'+t('納品数で星を獲得','Stars for deliveries')+'</small>':''}</div>
 <div class="crew">${players===1?`<div class="segment">${opt('boy',!solo,pic('!0')+t('先輩','Senpai'))}${opt('girl',solo,pic('!1')+t('後輩','Junior'))}</div>`:`<b>1P　WASD + Space</b><b>2P　↑↓←→ + Enter</b><span class="touchNote">${t('タップで担当を交代・ドラッグで同時操作','Tap to switch or drag both workers')}</span>`}</div>
 <div class="actions">${z?btn('practice',t('下見 ∞','Rehearse ∞'),'clock')+btn('start',t('本番開始','Start shift'),'play','warm'):btn('start',t('タイム挑戦','Time trial'),'clock')+btn('practice',t('練習開始','Practice'),'play','warm')}</div></div>`;
 renderPics($('#map'))
}
function catalog(size=0){
 bookSize=size;state='catalog';
 const cf=missions[level],list=size?catalogKeys.filter(r=>r.length===size):[...new Set(cf.list)];
 const heading=size?t(size+'部品の注文',size+'-part orders'):t(...cf.name);
 const orders=list.map(r=>{
  const dest=missions.findIndex(m=>m.ordered&&m.list.includes(r));
  const link=size?'<button class="blueprints" data-go="lv'+dest+'">'+placeLabel(dest)+' ›</button>':'';
  return `<div class="guideRow">${pic('@'+r)}<div><b>${product(r)} ${cf.ordered&&collected(r)?'<span class="collected">✓ '+t('納品済み','Shipped')+'</span>':''}</b><p>${[...r].map(word).join(cf.ordered?' → ':' ＋ ')}</p></div>${link}</div>`
 });
 dialog(`<div class="heading"><h1>${t('注文図鑑','Blueprints')}</h1>${orb('map',t('閉じる','Close'),'close')}</div>
 ${cf.ordered?`<div class="bookbar">
  <p>${t('本編で納品した製品','Shipped in campaign')}　${catalogKeys.filter(collected).length} / ${catalogKeys.length}</p>
  <div class="segment">${opt('catalog',!size,t('この島','Stage'))}${[1,2,3,4,5,6].map(n=>opt('parts'+n,n===size,n+t('個',''))).join('')}</div></div>`:''}
 <p>${heading}　·　${cf.ordered?t('左から順番に組立','Build left to right'):t('順不同','Any order')}</p>
 <div class="guideRows">${orders.join('')}</div>
 <div class="actions">${btn('map',t('戻る','Back'),'back','primary')}</div>`)
 $('#pop .dialog').scrollTop=0
}
function ticketView(id){
 if(state!=='play')return;
 if(net.active())net.stopKeys();
 const o=game.queue.find(q=>q.id===id);if(!o)return;
 currentTicket=id;input.clear();state='ticket';
 const rows=[...o.r].map((ch,i)=>{
  const step=ch==='C'?t('圧着してから運ぶ','Crimp before placing'):ch==='I'?t('書き込んでから運ぶ','Flash before placing'):t('そのまま運ぶ','Place directly');
  return `<div class="linePart"><strong>${game.cfg.ordered?i+1:'+'}</strong>${pic(ch)}<b>${word(ch)}</b><small>${step}</small></div>`
 });
 dialog(`<div class="heading"><h2>${product(o.r)}${o.urgent?' ×2':''}</h2>${orb('resume',t('閉じる','Close'),'close')}</div>
 <p>${o.bench?word(o.bench):t('組立 A または B','Bench A or B')}　·　${game.cfg.ordered?t('番号順','In order'):t('順不同','Any order')}</p>
 ${rows.join('')}
 <p>${t('台と部品を確認 → 台をクリック、または下のボタンで組立 → 検査 → 合格品を取って納品。注文に合わない不良品はゴミ箱へ！','Check the bench and parts, then click the bench or press Build below. Test, collect and ship. If no ticket matches, take the defect to Trash!')}</p>
 <div class="actions">${btn('resume',t('戻る','Resume'),'play','primary')}</div>`,true)
}
let fromHelp='title';
function help(){
 fromHelp=state;state='help';input.clear();
 const rows=[
 [pic('!1'),t('オンライン協力','Online co-op'),t('自動マッチングで相棒と合流。2人が準備OKを押すと開始！ 自分のアイコンで近くの相棒に手渡し、相棒のアイコンで合図。メニュー中も時間は進むよ。通信切断から15秒で相棒が戻らなければ、そのステージはBotと続けられます。','Find a teammate and both press Ready. Tap yourself to hand off nearby or tap your partner to signal. Menus don’t pause play. If a teammate disconnects for 15 seconds, a bot finishes the stage with you.')],
 [pic('=LR'),t('注文票と同じ部品を集めよう','Read the orders'),t('練習は順不同。本編と下見は注文の番号順に同じ台へ。A・Bの指定を確認しよう。抵抗器1本だけでも組立が必要だよ。','Training allows any order. In campaign and rehearsal, follow the numbers and bench letter. Even one resistor needs assembly.')],
 [pic('A'),t('「組立 A」「組立 B」で確定','Press Build A or Build B'),t('部品1個から組立OK。PCは手ぶらで予約がないときに台をクリック。最後の部品を外すならShift＋クリック。タッチ操作は下のボタンで組立、手ぶらで台をタップすると外せるよ。組立を始めたら変更できないよ。台のそばで待つと自動で受け取れるよ。','Start with one part. With empty hands and no queued tasks, click the bench to build or Shift-click to remove the last part. On touchscreens, press Build to start or tap the bench empty-handed to undo. Building locks the parts. Wait nearby to collect automatically.')],
 [pic('Z'),t('早押し注意！ 不良品はゴミ箱へ','Too soon? Take defects to Trash'),t('押した瞬間にどの注文にも合わなければ赤い×の不良品。検査も納品もできないよ。ゴミ箱に捨てて作り直そう。','If no order matches when you press Build, the board gets a red X. It cannot be tested or shipped. Take it to Trash and start over.')],
 [pic('T'),t('検査機に置いて、緑で取り出す','Test, then collect on green'),t('検査は自動。待つ間に次の部品を準備しよう。電線は圧着、ICは書込が必要だよ。','The tester runs on its own. Prepare the next parts while you wait. Use Crimp for wire and Flash for ICs before assembly.')],
 [pic('E'),t('練習5から検査機に火花！','Fire drill from lesson 5'),t('火が出たら、赤い消火器 → 燃えている検査機の順に操作。消火が終わると検査が再開。消火器は自動で元に戻るよ。','Use the red extinguisher stand, then the burning tester. Testing resumes after the spray. The extinguisher returns on its own.')],
 [pic('K'),t('停電と荷詰まりも発生','Outages and belt jams'),t('書込機の停電は黄色い電源盤、荷詰まりは納品口を操作。部品を持ったまま対応できるよ。2人なら復旧と製作を分担しよう。','Use the yellow panel for a Flash outage, or the shipping belt to clear a jam. Keep your parts in hand. Your partner can keep building!')],
 [pic('bot'),t('納品口から空の街へ！','Ship to the islands!'),t('合格品を納品すると配達ロボが出発。3連続で16秒間得点2倍。本編は納品数、練習のタイム挑戦は得点で星を獲得。','Deliver tested products to the courier. Every 3 in a row gives double points for 16s. Stars count deliveries in campaign and points in time trials.')]
 ];
 dialog(`<div class="heading"><h1>${t('遊び方','How to play')}</h1>${orb('return',t('閉じる','Close'),'close')}</div>
 <div class="guideRows">${rows.map(([a,b,d])=>`<div class="guideRow">${a}<div><b>${b}</b><p>${d}</p></div></div>`).join('')}</div>
 <p>${t('オンラインでは各端末で矢印かWASDで移動、Spaceで作業、FとGで組立、Qで手渡し。台のタップでも操作できます。','Online, both players use arrows or WASD, Space to work, F/G to build and Q to pass. You can also tap stations.')}</p>
 <b>${t('同じ端末で遊ぶ場合','Shared device controls')}</b>
 <div class="controls"><b>1P　WASD + Space</b><b>2P　↑↓←→ + Enter</b><b>Shift　${t('ダッシュ','Dash')}</b></div>
 <p>${t('組立 A は1Pが F、2Pが「,」。組立 B は1Pが G、2Pが「.」。画面下の組立ボタンも2人で使えるよ。','Build A with F (1P) or comma (2P). Build B with G (1P) or period (2P). Both players can use the on-screen buttons.')}</p>
 <p>${t('同じキーボードで2人協力。近くで1PはQ、2Pは「/」で手渡し。同じ製品を担当すると連携＋50点！','On a shared keyboard, stand close and press Q (1P) or / (2P) to hand off. Work on the same product for a 50-point bonus!')}</p>
 <p>${t('注文票をタップで拡大。練習と下見では黄色いボタンで次の作業へ。本編の部品選びは自分で。台のタップで8件まで予約。床で取消。2人なら下の1P・2Pで担当を選ぶか、各キャラから台へドラッグ。','Tap tickets to zoom. Use the yellow button for help. Choose parts yourself in campaign. Tap stations to queue up to 8 actions. Tap the floor to cancel. In co-op, switch workers below or drag each worker to a station.')}</p>
 <div class="actions">${btn('return',t('戻る','Back'),'back','primary')}</div>`)
}
let oldHud={};
function openShift(free){
 sampleStart=samples=displayFPS=slowFrames=0;lowResolution=false;
 practice=free;beat=0;newShift();state='play';showSection('play');localizedHud();
 resize();painter();sfx('start');lastFrame=performance.now();
}
function localizedHud(){
 oldHud={};
 $('.pause').setAttribute('aria-label',net.active()?t('メニュー','Menu'):t('一時停止','Pause'));
 $('#how').setAttribute('aria-label',t('遊び方','Help'));
 $('.pause').innerHTML=net.active()?icon('pair'):icon('pause');$('#how').innerHTML=icon('help');
 field.setAttribute('aria-label',t('電子工房　作業台をタップして操作','Workshop. Select a station to walk and work.'));
 $('#io').innerHTML=[['X0',t('検出','Load')],['X1',t('合格','Pass')],['Y0',t('搬送','Ship')]].map(([k,v])=>`<span><i></i>${k}<small>${v}</small></span>`).join('');
 $('#stats').innerHTML=`<small>${t(...game.cfg.name)}</small><b>0</b><em> pt</em><span id="combo"></span>`;
 $('#play').dataset.zone=district();$('#play').dataset.level=level;$('#play').style.setProperty('--accent',game.cfg.color);
}
function pause(){
 if(net.active())return net.options();
 input.clear();state='pause';
 dialog(`<div class="pauseTitle"><h1>${t('ひと休み','Paused')}</h1>${languageButton()}</div><p>${t(...game.cfg.name)}　${practice?game.cfg.ordered?t('下見','Rehearsal'):t('練習','Practice'):game.score+' pt'}</p>
 <div class="settings">${btn('audio',prefs.mute?t('音なし','Muted'):t('音あり','Audio'),prefs.mute?'mute':'sound')+btn('guide',guide?t('ガイド ON','Guide ON'):t('ガイド OFF','Guide OFF'),'guide')+(document.fullscreenEnabled?orb('full',t('全画面','Full screen'),'full'):'')}</div>
 <div class="stack">${practice&&game.cfg.ordered?btn('start',t('本番開始','Start shift'),'play','warm'):''}${game.trained?btn('next',t('次のステージへ','Next stage'),'play','warm'):''}${liveRenderer?btn('render',prefs.low?t('立体表示　軽量','3D • Eco'):t('立体表示　高画質','3D • Live'),'bolt'): ''}${btn('resume',t('作業に戻る','Resume'),'play','primary')+btn('help',t('遊び方','How to play'),'book')+btn('retry',t('やり直す','Retry'),'ring')+btn('map',t('ステージ選択','Stage select'),'back')+btn('home',t('タイトルへ','Title screen'))}</div>`,true)
}
function endShift(){
 const g=game,s=g.score,count=g.cfg.ordered,value=count?g.sent:s,n=rank(value,level),rec=g.botSeat==null&&s>best(level);
 if(g.botSeat!=null){
  // Keep local stage progress without replacing unassisted personal bests.
  if(n>(prefs['botStars'+level]||0))record('botStars'+level,n)
 }else if(count&&g.sent>highCount(level))record('ship'+players+'-'+level,g.sent);
 input.clear();state='result';
 const first=n&&!powered(level);
 if(n)record('lit'+level,true);
 if(rec)record('best'+players+'-'+level,s);
 sfx(n?'clear':'fail');
 g.result={s,count,value,n,rec,first};showResult(g.result)
}
function showResult({s,count,value,n,rec,first}){
 const g=game;
 dialog(`<p>${t(...g.cfg.name)}</p><h1>${first&&count&&missions.slice(6).every((_,i)=>powered(i+6))?t('全エリア復旧！','All districts online!'):n?t('復旧成功！','Power restored!'):t('作業終了！','Shift complete!')}</h1>
 <div class="resultstars">${stars(n)}</div><div class="scorebig">${s} pt</div>
 <p>${n?t(...g.cfg.win):t('星を獲得して島を復旧しよう！','Earn a star to restore power.')}</p>
 <p>${g.botSeat!=null?t('Bot参加・自己ベスト対象外','Bot assisted · No personal best'):rec?t('ベスト更新！','New best!'):t('最高 ','Best ')+best(level)+' pt'} ${n<3?'　'+t('次の星まで ','Next star in ')+(count?amounts(target(level,n)-value):(target(level,n)-s)+' pt'):''}</p>
 ${g.cfg.plan?`<p class="repairLog">${t('消火','Fires out')} ${g.repairs.S}　${t('電源復旧','Resets')} ${g.repairs.K}　${t('詰まり解消','Jams cleared')} ${g.repairs.J}</p>`:''}
 ${g.defects?`<p class="repairLog">${t('不良品','Defects')} ${g.defects}　${t('廃棄済み','Discarded')} ${g.discarded}</p>`:''}
 <div class="records">${[[t('納品','Shipped'),g.sent],[t('最大連続','Streak'),g.top],[t('時間切れ','Expired'),g.miss],[t('連携','Team'),g.team]].map(([k,v])=>`<div>${k}<b>${v}</b></div>`).join('')}</div>
 <div class="stack">${level<missions.length-1?btn('next',t('次のステージへ','Next stage'),'play','primary'):''}${btn('retry',t('もう一度','Retry'),'ring','warm')+btn('map',t('ステージ選択','Stage select'),'back')+btn('home',t('タイトルへ','Title screen'))}</div>`,true)
 if(net.online())net.resultActions()
}
function update(q,v){if(oldHud[q]!==v){oldHud[q]=v;$(q).textContent=v}}
function buildButtons(benches){
 for(const s of benches){
  const n=s.items.length,match=n&&ticket(s.items,s);
  const mode=s.run?.pending?'pending':s.run?'run':s.item?held(s)==='Z'?'bad':'finished':match?'ready':n?'loaded':'empty';
  const key='build'+s.k;
  if(oldHud[key]===mode+n)continue;
  oldHud[key]=mode+n;
  const b=$('#'+key);
  const sub=s.run?.pending?t('開始中…','Starting…'):s.run?t('組立中','Busy'):s.item?held(s)==='Z'?word('Z'):t('完了','Done'):n?(match?'✓ ':'')+n+t('個',n===1?' part':' parts'):t('空','Empty');
  b.dataset.mode=mode;
  b.disabled=!n;
  b.innerHTML='<b>'+word(s.k)+'</b><small>'+sub+'</small>';
  b.setAttribute('aria-label',word(s.k)+' '+sub)
 }
}
function hud(goal){
 const g=game,ordered=g.cfg.ordered,benches=g.stations.filter(isBench);
 buildButtons(benches);
 const key=g.queue.map(o=>o.id).join(',')+'|'+benches.map(b=>b.items).join('.');
 if(oldHud.key!==key){
  oldHud.key=key;
  $('#orders').innerHTML=g.queue.map(o=>{
   const b=benches.filter(b=>b.items&&fits(o,b.items,b)).sort((a,b)=>b.items.length-a.items.length)[0];
   const mark=o.bench||b?.k||'',used=b?.items||'';
   const slots=[...o.r].map((ch,i)=>{
    const ok=ordered?i<used.length:used.split(ch).length>=o.r.slice(0,i+1).split(ch).length;
    return `<div class="${ok?'placed':''}">${ordered?'<i>'+(ok?'✓':i+1)+'</i>':''}${pic(ch)}<span>${word(ch)}</span></div>`
   }).join('');
   return `<button data-go="ticket${o.id}" class="order ${o.urgent?'urgent':''} ${ordered?'ordered':''}" aria-label="${product(o.r)} ${o.bench} ${[...o.r].map(word).join(' ')}">${pic('@'+o.r,'product')}<div class="spec"><b>${mark&&ordered?'<em>'+mark+'</em> ':''}${o.urgent?'×2 ':''}${product(o.r)}</b><div class="parts n${o.r.length}">${slots}</div></div><div class="track"><div></div></div></button>`
  }).join('');
  renderPics($('#orders'));oldHud.tracks=[...document.querySelectorAll('.track div')]
 }
 g.queue.forEach((o,i)=>{
  const n=o.life/o.max,bar=oldHud.tracks[i],width=n.toFixed(3);
  if(bar.dataset.fill===width)return;
  bar.dataset.fill=width;bar.style.transform='scaleX('+width+')';
  bar.style.background=n>.5?'#18bc76':n>.23?'#ffad18':'#f34d34'
 });
 const sec=Math.ceil(g.time);update('#stats b',g.score);const medal=rank(g.sent,level);
 const aim=ordered?(practice?t('納品 ','Sent ')+g.sent:medal===3?'★★★ '+g.sent:'★ '+g.sent+'/'+target(level,medal)):practice?(g.trained?t('練習クリア','Trained'):'✓ '+g.sent+'/3'):g.combo?g.combo+t(' 連続',' COMBO'):'★ '+target(level,0);
 update('#combo',(g.boost>0?'×2 ':'')+aim);
 if(oldHud.sec!==sec||oldHud.trained!==!!g.trained){
  oldHud.trained=!!g.trained;
  oldHud.sec=sec;$('#timer').innerHTML=`<small>${practice?ordered?t('下見','REHEARSAL'):t('練習','PRACTICE'):t('残り時間','TIME')}</small>${practice?'∞':Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')}`;
  if(g.trained)$('#timer').innerHTML='<button data-go="next" class="trained">'+t('次へ','Next')+' ›</button>';
  $('#timer').classList.toggle('end',sec<=10&&!practice)
 }
 const hand=g.crew.map(p=>held(p)+':'+(p.item?.r||'')).join('/')+g.active+'-'+bottleOwner()?.id+'-'+g.botSeat;
 if(oldHud.hand!==hand){
  oldHud.hand=hand;
  $('#carry').innerHTML=g.crew.map(p=>`<button data-go="p${p.id}" aria-label="${p.id+1}P ${net.active()?(g.active===p.id?t('手渡し ','Pass '):g.botSeat===p.id?t('Botに合図 ','Signal bot '):t('合図 ','Signal ')):''}${p===bottleOwner()?word('E')+' ':''}${p.item?word(held(p)):t('手ぶら','Empty')}" class="hand ${g.botSeat===p.id?'bot':''} ${held(p)==='Z'?'reject':''} ${g.active===p.id?'on':''}">${p===bottleOwner()?pic('E'):pic(p.item?(held(p)==='U'?'='+p.item.r:held(p)==='V'?'@'+p.item.r:held(p)):'!'+p.look)}<span><small>${p.id+1}P　${net.active()?(g.active===p.id?t('自分','You'):g.botSeat===p.id?'BOT':t('相棒','Partner')):p.look?t('後輩','Junior'):t('先輩','Senpai')}</small>${p===bottleOwner()?t('消火器','Equipped'):p.item?word(held(p)):t('手ぶら','Empty')}</span></button>`).join('');renderPics($('#carry'))
 }
 const qs=all('T'),vals=[qs.some(s=>!!s.item),qs.some(s=>s.progress===1),g.motor>0],sig=vals.join('');
 if(oldHud.io!==sig){oldHud.io=sig;document.querySelectorAll('#io i').forEach((el,i)=>el.classList.toggle('on',vals[i]))}
 const p=g.crew[g.active],keys=net.active()?t('自分のアイコンで手渡し・相棒のアイコンで合図','Tap yourself to pass • Tap your teammate to signal'):players===2?t('組立 A / B　 1P［F］［G］　 2P［,］［.］','Build A / B　 1P F and G　 2P comma and period'):t('矢印で移動・Spaceで作業・Fで組立 A・Gで組立 B','Arrows to move • Space to work • F / G to build A / B');
 const sub=portrait||view.z<.65?t('台をタップで作業・床で予約を取り消し','Tap stations to work. Tap the floor to cancel.'):keys;
 const rescue=emergencyButton(p),a=g.alert;
 const goalStation=goal.s,waiting=p.tasks.length>0&&!rescue;
 const signal=a?a.kind+(a.phase==='repair'?'fix':''):'';
 if(oldHud.signal!==signal){
  oldHud.signal=signal;$('#play').dataset.fault=signal;
 }
 const alertText=a?(a.worker?(a.worker.id+1)+'P '+(a.kind==='S'?t('消火中…','spraying…'):t('復旧中…','repairing…')):
  a.carrier?(a.carrier.id+1)+'P '+t('が消火器を装備中','has the extinguisher'):t(...faultWords[a.kind])):'';
 const discard=held(p)==='Z'&&goalStation?.k==='X';
 const msg=g.msg,manual=ordered&&!practice&&guide&&!goalStation&&!goal.build&&!p.job,visible=(guide||rescue||discard)&&goalStation&&!p.job;
 const direct=mouseControls&&canClickBuild(p,goal.build);
 const step=direct?t('組立台 '+goal.build.k+' をクリック','Click bench '+goal.build.k+' to build'):goal.text;
 const next=(players===2?(p.id+1)+'P　':'')+(waiting?t('予約を取り消す','Cancel queue')+' ×'+p.tasks.length:guide||rescue||discard||p.job?.rescue?step:t('注文に合わせて組み立てよう','Build to order'));
 const note=guide&&benches.some(b=>b.items&&!ticket(b.items,b))?t('部品が足りないまま組み立てると不良品になるよ','Building too soon makes a defect'):'';
 const lower=msg?.text||alertText||note||(direct?t('Shift＋クリックで最後の部品を外す','Shift + click to remove the last part'):'')||(p.pointer?t('作業台をタップで予約・床で取消','Tap to queue • Tap floor to cancel'):sub);
 const hint=next+lower+!!visible+waiting+!!rescue+!!discard+!!manual+!!msg?.bad;
 if(oldHud.hint!==hint){
  oldHud.hint=hint;$('#hint').innerHTML=(waiting?icon('close'):visible?icon('bolt'):'')+next;
  $('#hint').disabled=!waiting&&!visible&&!manual;$('#hint').className=rescue?'rescue':waiting?'cancel':discard?'discard':'';
  $('#keys').textContent=lower;$('#keys').classList.toggle('bad',!!msg?.bad);
 }
}
function assist(){
 if(state!=='play')return;
 const p=game.crew[game.active];
 const rescue=emergencyButton(p);
 if(rescue){orderWalk(p,rescue.s);return}
 if(p.tasks.length){p.route=[];p.tasks=[];p.saved=null;return}
 if((!guide&&held(p)!=='Z')||p.job)return;
 const next=suggest(p);
 if(next.s)orderWalk(p,next.s);
 else if(!next.build&&game.cfg.ordered&&!practice)ticketView(game.queue[0].id)
}
