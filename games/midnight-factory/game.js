'use strict';
(() => {
const $=s=>document.querySelector(s), game=$('#game'), view=$('#view'), tools=$('#tools'), overlay=$('#overlay');
const icons={
 key:'M14.5 12a5.5 5.5 0 1 0-2.5-2.5L2.5 19v3h4v-3h3v-2h2z M17 6.5a.5.5 0 1 0 1 1 .5.5 0 1 0-1-1',
 book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
 clock:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0 M12 6v6l4 2',
 save:'M4 3h13l4 4v14H3V3h2 M7 3v6h9V3 M7 21v-7h10v7',
 sound:'M3 9h4l6-5v16l-6-5H3z M16.5 8q3 4 0 8M19 4.5q6 7.5 0 15',
 mute:'M2 9h4l6-5v16l-6-5H2z M16 9l6 6m-6 0 6-6',
 expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',shrink:'M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6',
 search:'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0M16 16l5.5 5.5',
 map:'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15M15 6v15',
 close:'M5 5l14 14M19 5 5 19',menu:'M5 6h14M5 12h14M5 18h14',
 bag:'M4 8h16l2 13H2z M8 8V6a4 4 0 0 1 8 0v2M9 13h6',
 hint:'M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9zM10 21h4',
 door:'M4 21V3h16v18M2 21h20M15 12h1',
 star:'M12 2l3 6.2 7 1-5 5 1 7-6-3.3-6 3.3 1-7-5-5 7-1z',
 mail:'M2 5h20v14H2z M2 5l10 8 10-8',lock:'M5 10h14v11H5z M8 10V6a4 4 0 0 1 8 0v4M12 15v2',
 check:'M4 12l5 5L20 6', restart:'M4 11a8.5 8.5 0 1 1 2 7 M4 5v6h6',
 moon:'M20 14A9 9 0 0 1 10 3a9.4 9.4 0 1 0 10 11',pin:'M5 10a7 7 0 0 1 14 0q0 4-7 12-7-8-7-12M14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0',
 clear:'M9 5h13v14H9l-7-7zM12 9l6 6m-6 0 6-6',play:'M6 3l14 9-14 9z',
 eye:'M1 12Q12-4 23 12 12 28 1 12M15 12a3 3 0 1 0-6 0 3 3 0 1 0 6 0'
};
const icon=n=>n?`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[n]}"/></svg>`:'';
const btn=(action,txt,i='',cls='btn',more='')=>`<button type="button" class="${cls}" data-act="${action}" ${more}>${icon(i)}${txt}</button>`;
const ico=(a,i,label,on=false)=>btn(a,'',i,'ico'+(on?' on':''),`title="${label}" aria-label="${label}"`);
const primary=(a,t,i)=>btn(a,t,i,'btn primary');
const row=(...elements)=>'<div class="row">'+elements.join('')+'</div>';
const line=t=>'<p>'+t+'</p>';
const sparkle=Array.from({length:34},(_,i)=>`<i style="left:${(i*47)%100}%;top:${(i*79)%97+3}%;animation-delay:-${(i*1.17)%9}s;animation-duration:${6+i%9}s"></i>`).join('');
const dust=`<div class="particles" aria-hidden="true">${sparkle}</div>`;
const key='dcl.escape.midnight.v1';
let canSave=true, remembered, active=false, sound=false, current='', previousFocus,  typed='', code=[], toastTimer, context, tune, beat=0;
try {remembered=JSON.parse(localStorage.getItem(key));sound=localStorage.getItem(key+'.audio')==='on';localStorage.setItem(key+'.audio',sound?'on':'off')}catch{canSave=false}
const initialTiles=[5,3,12,6,6,12,10,10,10,6,3,10,9,6,5,12];
function fresh(){return {version:1,room:0,seen:[],stars:[],seconds:0,hintCount:0,hintStep:{},wires:[...initialTiles],rings:[3,1,3],done:false}}
let s=remembered?.version===1?remembered:fresh();
let started=s.seen.length>0||!!s.started;
function save(){if(!started)return;try{localStorage.setItem(key,JSON.stringify(s))}catch{canSave=false}}
function mark(k){if(!s.seen.includes(k))s.seen.push(k);save()}
const has=k=>s.seen.includes(k);
const hasFragment=()=>s.stars.length>0;
function toast(t){let e=$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.classList.remove('show'),2500)}
setInterval(()=>{if(active&&!document.hidden&&!s.done){s.seconds++;if(s.seconds%5===0)save()}},1000);
window.addEventListener('pagehide',save);
function ensureAudio(){
 if(!sound)return;
 try {context??=new (window.AudioContext||window.webkitAudioContext)();if(context.state==='suspended')context.resume()}catch{sound=false;toast('この端末では音を再生できません')}
}
function tone(freq,len=.08,vol=.04,delay=0,type='sine'){
 if(!context||!sound||document.hidden)return;
 const t=context.currentTime+delay,o=context.createOscillator(),g=context.createGain();
 o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.014);g.gain.exponentialRampToValueAtTime(.0001,t+len);
 o.connect(g);g.connect(context.destination);o.start(t);o.stop(t+len+.05);
}
function chime(){[523,659,784,1046].forEach((n,i)=>tone(n,.7,.06,i*.115))}
function music(){
 clearInterval(tune);if(!sound)return;
 const notes=[587,880,1175,0,1109,880,739,0,659,0,739,880,0,587,0,0,494,739,880,0,1175,0,988,880,740,0,659,0,554,0,0,0];
 tune=setInterval(()=>{if(!active||document.hidden||s.done)return;const n=beat++%32;if(n%8===0)tone([146.83,110,123.47,98][n/8],3.4,.024);if(notes[n])tone(notes[n],1.8,.018)},570)
}
const languageLink=parent.document.querySelector('.dc-alternative').cloneNode(true);
languageLink.removeAttribute('data-pick');
languageLink.dataset.locale=languageLink.lang;
languageLink.className='switch-lang';
let storyIndex=0;
function toolbar(){
 tools.innerHTML=(active?'':languageLink.outerHTML)+ico('audio',sound?'sound':'mute',sound?'音を消す':'音を出す',sound)+(document.fullscreenEnabled?ico('full',parent.document.fullscreenElement?'shrink':'expand',parent.document.fullscreenElement?'全画面を終了':'全画面にする'):'')+(active&&!s.done?ico('menu','menu','ゲームメニュー'):'');
}
parent.document.addEventListener('fullscreenchange',toolbar);
window.addEventListener('pagehide',()=>parent.document.removeEventListener('fullscreenchange',toolbar));
function title(){
 active=false;close();toolbar();game.dataset.page='title';
 const resume=started&&!s.done;
 view.innerHTML=`<div class="cover"><div class="back hero"></div><div class="veil"></div>${dust}
 <div class="cover-copy">
 <div class="eyebrow"><span class="tag">${icon('search')}謎解き脱出ゲーム</span></div>
 <h1 class="title" aria-label="深夜の工場からの脱出"><span class="first">深夜<small>の</small>工場</span><span class="last"><small>からの</small><b>脱出</b></span></h1>
 <div class="ruled"><i></i><i></i><i></i></div>
 ${btn(resume?'resume':'new',resume?'つづきから':s.done?'もう一度遊ぶ':'ゲームスタート','key','title-cta')}
 <div class="title-secondary">${btn('help','遊び方','book','flat')}${resume?btn('reset','はじめから','restart','flat'):s.done?btn('ending','クリア記録','star','flat'):''}</div>
 </div><div class="title-meta"><span>${icon('clock')}約10〜15分</span><i></i><span>${icon('save')}${canSave?'自動セーブ':'この画面のみ保存'}</span></div></div>`;
}
const rooms=['整備室','製造ホール','屋上の観測室'], pics=['workshop','hall','dome'];
const spots=[
 [['letter','机の封筒',49,60.7],['board','掲示板',22,44],['box','赤い工具箱',10,55],['locker','ロッカー',79,57],['hall','奥の通路',93,49],['leaf','観葉植物',9,20]],
 [['parcel','小包',17,65],['phone','赤い電話',7,47],['clock','大時計',50,27],['panel','操作卓',87,57],['up','青い大扉',50,53],['stair','黄色い階段',68,44]],
 [['book','日誌',16,66],['projector','星の投影機',55,45],['screen','スクリーン',73,36],['exit','屋上の扉',88,49],['trunk','古いトランク',75,67],['sky','天窓',21,27]]
];
const memories=['leaf','stair','trunk'];
const stages=[
 ['letter','机の封筒を調べよう'],['board','掲示板の図を調べよう'],['box','赤い工具箱を開けよう'],['locker','鍵の合う場所を探そう'],['entered','奥の通路から製造ホールへ'],['parcel','ベルトの上の小包を調べよう'],['phone','赤い電話の声を聞こう'],['clock','大時計に到着時刻を刻もう'],['ring','届いた小包を開けよう'],['panel','操作卓で光の道をつなごう'],['rooftop','青い大扉の向こうへ'],['book','机の日誌を読もう'],['projector','星の投影機を動かそう'],['screen','スクリーンの星を数えよう'],['exit','屋上の扉の暗号を解こう']
];
const next=()=>stages.find(([k])=>{
 if((k==='board'||k==='letter')&&has('box'))return false;
 if(k==='phone'&&has('clock'))return false;
 return !has(k)
})||stages[14];
function objective(){
 const step=stages.indexOf(next()),target=step<5?0:step<11?1:2;
 return target!==s.room?'「移動」で'+rooms[target]+'へ戻ろう':next()[1]
}
function visited(a){return a==='parcel'?has('ring'):a==='hall'||a==='up'?false:has(a)}
function room(){
 close();active=true;game.dataset.page='room';toolbar();
 let place=s.room,list=spots[place],img=`https://denkicontrol-midnight-factory.hushed-ridge-8788.chatgpt.site/art/${pics[place]}.webp`;
 view.innerHTML=`<section class="scene" aria-label="${rooms[place]}" style="--picture:url('${img}')">
 <div class="scene-bg"></div>
 <div class="location">${icon('pin')}<span>${rooms[place]}</span><div class="found" aria-label="星のかけら ${s.stars.length}個">${[0,1,2].map(i=>`<i class="${s.stars.includes(i)?'lit':''}">${icon('star')}</i>`).join('')}</div></div>
 <div class="panorama">
 <img class="pan-img" src="${img}" alt="${['月明かりの整備室。中央に机、左に棚、右にロッカーがある。','製造ホール。左に電話と小包、正面に大時計と扉、右に階段と操作卓。','星空の見える観測室。左に日誌、中央に投影機、右にスクリーンと扉がある。'][place]}" draggable="false">
 ${dust}${place===2&&has('projector')?'<div class="project-light"></div><div class="stars-on" aria-hidden="true">'+projection()+'</div>':''}
 ${place===1&&has('panel')?'<div class="lamp-on"></div>':''}
 ${list.map(([a,n,x,y])=>`<button class="point ${visited(a)?'seen':''} ${memories.includes(a)?'secret':''} ${a===next()[0]&&!has('letter')?'guide':''}" style="left:${x}%;top:${y}%" data-act="spot-${a}" aria-label="${n}"><span class="beam">${visited(a)?icon('check'):['hall','up','exit'].includes(a)?icon('door'):''}</span><span class="tip ${x<13?'left':x>85?'right':''}">${n}</span></button>`).join('')}
 </div>
 <div class="dock"><div class="mission"><div class="portrait girl"></div><div><small>次の手がかり</small><strong>${objective()}</strong></div></div>
 <div class="hot-list">${list.map(([a,n])=>btn('spot-'+a,n,visited(a)?'check':'search','chip '+(visited(a)?'checked':''))).join('')}</div>
 <div class="hud">${btn('items','持ち物','bag','hud-btn')}${btn('map','移動','map','hud-btn')}${btn('hint','ヒント','hint','hud-btn hint-btn')}</div></div>
 </section>`;
 save()
}
function move(i){s.room=i;if(i===1)mark('entered');if(i===2)mark('rooftop');room();tone(293,.4,.05);tone(440,.5,.04,.14)}
function close(){
 const back=previousFocus;overlay.innerHTML='';current='';previousFocus=null;view.inert=false;tools.inert=false;
 if(back?.isConnected)back.focus({preventScroll:true});
}
const views={locker:[0,79,56,340],hall:[0,95,55,320],phone:[1,6,47,450],parcel:[1,17,65,370],up:[1,50,51,255],sky:[2,20,28,180],projector:[2,53,40,255],exit:[2,91,47,325],memory:[0,70,50,135]};
function glimpse(a){
 const [i,x,y,level]=views[a];
 const pct=(v,zoom)=>Math.max(0,Math.min(100,(v*zoom-50)/(zoom-1)));
 const horiz=pct(x,level/100),vert=pct(y,level/100*2.95*9/16);
 return '<div class="closeup" aria-hidden="true" style="background-image:url(https://denkicontrol-midnight-factory.hushed-ridge-8788.chatgpt.site/art/'+pics[i]+'.webp);background-position:'+horiz+'% '+vert+'%;background-size:'+level+'% auto"></div>'
}
function modal(name,heading,body,kind='',badge='search',dismiss=true){
 if(views[name]&&name!=='memory'&&!body.includes('id="slots"')&&!body.includes('id="orbits"')&&!(name==='parcel'&&!has('ring')))body=glimpse(name)+body;
 if(!current)previousFocus=document.activeElement;
 current=name;view.inert=true;tools.inert=true;
 overlay.innerHTML=`<div class="shade ${kind==='talk'?'dim-talk':''}"><section role="dialog" aria-modal="true" aria-labelledby="modalTitle" tabindex="-1" class="window ${kind}">
 <div class="win-head"><h2 id="modalTitle">${icon(badge)}${heading}</h2>${dismiss?ico('close','close','閉じる'):''}</div>
 <div class="win-body">${body}</div></section></div>`;
 $('.window').focus({preventScroll:true})
}
const portrait=(man=false)=>`<div class="portrait ${man?'boy':'girl'}"></div>`;
const speech=(man,text)=>`<div class="speech">${portrait(man)}<div><b>${man?'先輩':'後輩'}</b><p>${text}</p></div></div>`;
const doneBtn=()=>row(primary('close','探索に戻る','search'));
function inspect(a,heading,text,after='',i='search'){modal(a,heading,line(text)+after+doneBtn(),'',i)}
function help(){
 modal('help','遊び方',
 speech(false,'光る場所をタップして、二人で工場の出口を探しましょう！')+
 '<div class="guide-list">'+[['search','調べる','絵の中の光を選んで調べます。手がかりを手に入れた場所にチェックが付きます。'],['bag','持ち物','手に入れた道具やメモを確認できます。使える場所で道具のボタンが出ます。'],['hint','困ったとき','ヒントは段階式。最後の段階で解き方を確認できます。時間制限はありません。'],['star','寄り道','各部屋に星のかけらが1つずつ。どれか1つを持って脱出すると「朝の記憶」が始まります。']].map(([i,t,p])=>`<div>${icon(i)}<p><b>${t}</b>　${p}</p></div>`).join('')+'</div>'+
 line(canSave?'進み具合はこのブラウザに自動で保存されます。':'このブラウザでは保存を利用できません。ページを閉じると記録が消えます。')+row(primary('close','わかった','check')),'','book')
}
function start(){
 s=fresh();s.started=true;started=true;room();intro(0)
}
function intro(i){
 storyIndex=i;
 const parts=[[false,'先輩、さっきの停電から、時計がずっと零時のままです。外のトラックも、煙突の煙も止まってる……。'],[true,'えっ、さっきまで出口だった場所に壁があるぞ。……待てよ。この机、こんな封筒、置いてあったか？'],[false,'「零時に取り残された二人へ」……私たちのこと？　先輩、一緒に調べてみましょう！']];
 modal('intro','午前零時、整備室',speech(...parts[i])+row(i<2?btn('close','スキップ','','flat'):'',primary(i<2?'story-'+(i+1):'close',i<2?'次へ':'探索を始める',i<2?'book':'search')),'talk','moon')
}
function update(){if(active&&!s.done){const e=$('.mission strong');if(e)e.textContent=objective();for(const b of view.querySelectorAll('.point')){const k=b.dataset.act.slice(5);if(visited(k)){b.classList.add('seen');b.classList.remove('guide');b.firstElementChild.innerHTML=icon('check')}}for(const b of view.querySelectorAll('.chip'))if(visited(b.dataset.act.slice(5))){b.classList.add('checked');b.firstElementChild.outerHTML=icon('check')}}save()}
function fail(reason){const e=$('#wrong');if(e){e.textContent=reason;e.classList.remove('shake');void e.offsetWidth;e.classList.add('shake')}else toast(reason);tone(166,.22,.055);tone(124,.22,.04,.11)}
function reward(name,i,text,tag,man=false,after=''){
 room();chime();modal('reward',tag,`<div class="prize">${icon(i)}<strong>${name}</strong></div>`+speech(man,text)+after+doneBtn(),'','star')
}

const labNote=`<div class="paper"><b>零時に取り残された二人へ</b><p>この工場には、もう一つの秘密がある。屋上に眠る「星の投影機」は、朝を呼ぶ機械だ。</p><p>まずは赤い工具箱を開けること。掲示板の煙突についた印を、<strong>背の低い順</strong>に並べてごらん。</p><div class="sign">初代工場長より</div></div>`;
const shapes=['○','△','□','☆'],correct=[1,3,0,2];
function wireAnswer(){
 return '<div class="solution"><svg viewBox="0 0 200 200" role="img" aria-label="入口から右、下、左、下、下、右、上、右、上、上、右、下、下、下、右"><defs><pattern id="sq" width="50" height="50" patternUnits="userSpaceOnUse"><rect x="1" y="1" width="48" height="48" rx="5" fill="#193b54" stroke="#577998"/></pattern></defs><rect width="200" height="200" fill="url(#sq)"/><path d="M-2 25H75V75H25V175H75V125H125V25H175V175H202" stroke="#8dfaea" stroke-width="6" stroke-linejoin="round" fill="none"/><g fill="#ffd674" stroke="#fff5c4" font-size="21" text-anchor="middle"><text x="25" y="82">★</text><text x="75" y="182">★</text><text x="125" y="32">★</text></g><circle cx="125" cy="175" r="3" fill="#aac4d5"/></svg></div>'
}
function drawing(){
 return `<div class="print"><svg viewBox="0 0 360 174" role="img" aria-label="煙突は左から丸が高さ3、三角が高さ1、四角が高さ4、星が高さ2。"><path d="M7 155H353" stroke="#bfedff" stroke-width="2"/>${[3,1,4,2].map((n,i)=>{
 let x=54+i*84,y=100-(n-1)*27;
 return `<g transform="translate(${x} ${y})" stroke="#b0e8ff" stroke-width="2.5" fill="#153956"><path d="M-18 0h36l6 ${155-y}h-48Z"/><rect x="-23" y="-6" width="46" height="9" rx="1"/><path d="M-19 11h38"/><text x="0" y="40" text-anchor="middle" font-size="28" font-weight="bold" stroke="none" fill="#ffe19d">${shapes[i]}</text></g>`}).join('')}</svg><span>旧工場　煙突の立面図</span></div>`;
}
const ticket='<div class="paper ticket"><b>星見台行き　夜間便</b><p>発送時刻　<b>23 時 35 分</b></p><p>所要時間　<b>50 分</b></p><p>着払い　／　日付をまたぐ便</p></div>';
const phoneText='「お届けの時刻になりましたら、封が開きます。大時計の下にある時刻盤に、荷物の到着時刻を24時間表示の4桁で設定してください。午前零時は 00 時です」';
const diary=`<div class="paper"><b>観測日誌　最後の夜</b><p>初めての夜勤は、不安で長かった。明け方にみんなと見た星を、今でも覚えている。</p><p>あの日の旅を、星の光で描いてみた。<strong>家</strong>を出て、<strong>山</strong>を越え、港で<strong>船</strong>を借りた。夜が明けたとき、<strong>魚</strong>が一匹跳ねた。</p><p>扉には、旅の順に、それぞれの絵をつくる<strong>光の数</strong>を。</p><div class="sign">初代工場長</div></div>`;
function projection(){
 const constellations=[
 ['船',[[13,49],[37,49],[37,10],[66,40],[66,49],[89,49],[72,71],[31,71]],[0,1,2,3,1,4,5,6,7,0]],
 ['家',[[16,38],[50,10],[84,38],[84,72],[16,72]],[0,1,2,3,4,0,2]],
 ['魚',[[6,42],[38,18],[68,42],[91,20],[91,65],[38,66]],[0,1,2,3,4,2,5,0]],
 ['山',[[9,68],[51,11],[91,68]],[0,1,2]]];
 return `<div class="sky-card">${constellations.map(([n,p,order])=>`<div><svg viewBox="0 0 100 84" role="img" aria-label="${n}の光は${p.length}個"><polyline points="${order.map(i=>p[i].join(',')).join(' ')}" fill="none" stroke="#a5d5fc" stroke-width="1.45"/>${p.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3.9" stroke="#ffc15e" stroke-width="1" fill="#fff8cc"/>`).join('')}</svg><span>${n}</span></div>`).join('')}</div>`
}
const memo=(t,content)=>`<details class="memo"><summary>${t}</summary>${content}</details>`;
const feedback='<div id="wrong" role="status"></div>';
function peek(a){

 let x=memories.indexOf(a);
 if(x!==-1){
  const fragments=['「最初の夜勤。窓辺の葉に、夜空を映した露が一粒。」','「一人で上った階段を、今は二人で上っている。」','「あの朝の約束。遅くまで働いた仲間に、いつか満天の星を贈ろう。」'];
  if(s.stars.includes(x))return inspect('memory','星のかけら　'+(x+1),fragments[x],'','star');
  s.stars.push(x);mark(a);
  const message=s.stars.length===1?'星のかけらを1つ発見！ 脱出後に「朝の記憶」が始まります。':
   s.stars.length===memories.length?'星のかけらを全部見つけた！ 3つの光が、手のひらで重なった。':
   'これで、脱出後に「朝の記憶」が始まります。ほかのかけらは集めなくても大丈夫です。';
  return reward('星のかけら　'+s.stars.length,'star',fragments[x],'思い出を発見',x===1,line(message))
 }
 switch(a){
 case 'letter':mark(a);update();return modal(a,'机の封筒',labNote+doneBtn(),'','mail');
 case 'board':mark(a);update();return modal(a,'掲示板の古い図面',drawing()+speech(true,'ここの煙突は全部で4本。先端にそれぞれ違う印があるぞ。')+doneBtn(),'','book');
 case 'box':
  if(has('box'))return inspect(a,'赤い工具箱',has('locker')?'引き出しはもう空っぽだ。鍵はロッカーにぴったりだった。':'取り出した真鍮の鍵には、小さなロッカーの絵が刻まれている。');
  code=[];return modal(a,'赤い工具箱',line('四つの印を正しい順に押そう。同じ印も選べます。')+
  '<div class="tool-lock"><div class="slots" id="slots"></div><div class="shapes">'+shapes.map((c,i)=>btn('shape-'+i,c,'','tile',`aria-label="${['丸','三角','四角','星'][i]}"`)).join('')+'</div></div>'+
  row(btn('erase','一つ消す','clear'),primary('openBox','開ける','key'))+feedback+(has('letter')?memo('手紙を読み返す',labNote):'')+(has('board')?memo('図面を確認する',drawing()):'')+puzzleHint(),'','lock');
 case 'locker':
  if(has('locker'))return inspect(a,'青緑のロッカー','扉の裏に書いてある。「星の原板は月の輪と対になっている。もう一つは夜間便で届く」');
  return modal(a,'青緑のロッカー',line('真鍮の小さな錠前だ。鍵穴の隣に、三日月の模様がある。')+(has('box')?row(primary('unlock','真鍮の鍵を使う','key')):speech(false,'小さな鍵ですね。左の棚を調べてみませんか？')+doneBtn()),'','lock');
 case 'hall':
  if(!has('locker'))return inspect(a,'奥の通路','通路は真っ暗だ。壁の表示がまたたく。「星の原板をお持ちください」');
  if(has('entered'))return move(1);
  return modal(a,'奥の通路',speech(true,'原板をかざすと床に光の道が……。ホールの方から、電話の音が聞こえないか？')+row(primary('move-1','製造ホールへ','door')),'talk','moon');
 case 'phone':
  mark(a);update();tone(660,.5,.035,.08);tone(550,.48,.035,.18);
  return modal(a,'赤い電話',line('受話器から古い録音が流れる。')+line(phoneText)+doneBtn(),'','clock');
 case 'parcel':
  mark(a);update();if(has('ring'))return inspect(a,'夜間便の小包','送り主は、ずっと昔に引退した初代工場長。消印の日付は、ちょうど30年前だ。',ticket);
  return modal(a,'夜間便の小包',ticket+(has('clock')?speech(false,'箱からカチッて音がしました！')+row(primary('openParcel','小包を開ける','bag')):speech(false,'ふたが開きません。「お届け時刻までお待ちください」だって。')+doneBtn()),'','bag');
 case 'clock':
  if(has('clock'))return inspect(a,'大時計','時刻盤は 00:25。小包の方から、留め金が外れる音がした。');
  return keypad('clock','大時計の時刻盤','表示は24時間制。何時何分を指せばいい？',(has('parcel')?memo('小包の伝票を見る',ticket):'')+(has('phone')?memo('電話の録音を聞く',line(phoneText)):''));
 case 'panel':
  if(has('panel'))return inspect(a,'光の操作卓','三つの星を結んだ光が、青い扉に届いている。');
  return wirePanel();
 case 'up':
  if(!has('ring')||!has('panel'))return modal(a,'青い大扉',line('二つのくぼみに光を灯せば、屋上へ進めそうだ。')+row(btn('spot-parcel','月の輪',has('ring')?'check':'moon'),btn('spot-panel','星の道',has('panel')?'check':'star'))+doneBtn(),'','door');
  if(has('rooftop'))return move(2);
  return modal(a,'青い大扉',speech(true,'月の輪が光に反応した。扉の奥に、図面にない階段がある。屋上まで続いてるぞ。')+row(primary('move-2','階段を上る','door')),'talk','star');
 case 'book':
  mark(a);update();return modal(a,'机の上の観測日誌',diary+doneBtn(),'','book');
 case 'projector':
  if(has('projector'))return inspect(a,'星の投影機','金色の球が静かに回り、四つの星座をスクリーンに映している。');
  if(has('insert'))return align();
  return modal(a,'星の投影機',speech(false,'原板と月の輪を入れたら、どんな空が見えるんだろう。')+row(primary('insert','原板と月の輪をセット','moon')),'','star');
 case 'screen':
  if(!has('projector'))return inspect(a,'白いスクリーン','天窓の光がうっすら映っている。隣の投影機を動かせば何か見えそうだ。');
  mark(a);update();return modal(a,'スクリーンの星座',projection()+line('線で結ばれた金色の光だけを数えてみよう。')+doneBtn(),'','star');
 case 'exit':
  if(!has('projector'))return inspect(a,'屋上の扉','扉のテンキーには明かりがついていない。投影機とつながっているようだ。');
  return keypad(a,'屋上の扉','四つの星座が、朝を呼ぶ番号になる。',(has('book')?memo('観測日誌を読む',diary):'')+(has('screen')?memo('四つの星座を見る',projection()):''));
 case 'sky':return inspect(a,'丸い天窓','工場街の光が遠くまで続いている。窓に刻まれた言葉が、月に照らされて浮かんだ。「星のない夜にも、朝は来る」');
 }
}
function puzzleHint(){return row(btn('hint','ヒントを見る','hint','flat'))}
function slots(){
 const box=current==='box',values=box?code:typed.split('');
 $('#slots').innerHTML=[0,1,2,3].map((_,i)=>(!box&&current==='clock'&&i===2?'<b>:</b>':'')+`<span>${i<values.length?(box?shapes[values[i]]:values[i]):'·'}</span>`).join('');
 $('#slots').setAttribute('aria-label',box?code.map(v=>shapes[v]).join(' '):typed);
}
function keypad(name,title,info,notes){
 typed='';modal(name,title,line(info)+'<div class="machine"><div id="slots" class="slots" aria-live="polite"></div><div class="keys">'+[1,2,3,4,5,6,7,8,9].map(n=>btn('digit-'+n,n)).join('')+btn('erase','','clear','btn','aria-label="一つ消す"')+btn('digit-0',0)+primary('confirm','決定')+'</div></div>'+feedback+notes+puzzleHint(),'',name==='clock'?'clock':'lock');slots()
}
function submit(){
 if(current==='box'){
  if(code.length!==4)return fail('印を四つ選んでください。');
  if(!code.every((n,i)=>n===correct[i])){code=[];slots();return fail('開かない。煙突の高さをもう一度見てみよう。')}
  mark('box');return reward('真鍮の鍵','key','持ち手にロッカーの絵があります。これ、右の鍵穴に合うかも！','工具箱が開いた')
 }
 if(typed.length<4)return fail('数字を4桁入力してください。');
 if(current==='clock'){
  if(typed!=='0025'){typed='';slots();return fail('針が元に戻った。日付をまたぐと何時かな？')}
  mark('clock');return reward('時刻盤　00:25','clock','一瞬、時計の針が動いたぞ。ベルトの上の小包をもう一度見てみよう。','夜間便の到着',true)
 }
 if(typed!=='5386'){typed='';slots();return fail('番号が違う。日誌の旅と星の数を照らし合わせよう。')}
 
 return modal('last','朝が来る',speech(false,'扉の向こうが明るくなってきた……。先輩、行きましょう！')+line(!hasFragment()?'このままでも脱出できます。星のかけらを1つ見つけてから脱出すると「朝の記憶」が始まります。':'星のかけらが光っている。扉を開けると、二人の「朝の記憶」がよみがえる。')+row(btn('close','まだ調べる'),primary('finish','扉を開ける','door')),'talk','star')
}

// Light tiles use four bits for north, east, south and west.
const targetTiles=[4,13,2];
function trace(){
 const lit=new Set(),w=s.wires;
 function flow(n){
  if(lit.has(n))return;lit.add(n);
  const x=n%4,y=n>>2;
  [[1,-4,y>0,4],[2,1,x<3,8],[4,4,y<3,1],[8,-1,x>0,2]].forEach(([a,d,within,b])=>{
   if(within&&(w[n]&a)&&(w[n+d]&b))flow(n+d)
  })
 }
 if(w[0]&8)flow(0);
 const score=targetTiles.filter(i=>lit.has(i)).length;
 return {lit,score,win:score===3&&lit.has(15)&&(w[15]&2)}
}
function wirePanel(){
 modal('panel','星の道',line('タイルを回して、左上の入口から右下の出口まで、三つの星を通る光の道を作ろう。')+'<div class="wire-box"><span>入口</span><div id="wires"></div><span>出口</span></div><div id="signal" role="status"></div>'+row(btn('resetWire','初期配置','restart'),btn('hint','ヒント','hint')),'','star');
 redrawWire()
}
function redrawWire(){
 let {lit,score,win}=trace();
 $('#wires').innerHTML=s.wires.map((mask,i)=>{
  const dirs=[1,2,4,8].filter(d=>mask&d),star=targetTiles.includes(i),ends=['上','右','下','左'];
  const path=dirs.map(d=>['50 0','100 50','50 100','0 50'][Math.log2(d)]).join(' 50 50 ');
  let title=`${1+(i>>2)}行${i%4+1}列 ${dirs.map(d=>ends[Math.log2(d)]).join('と')}${star?' 星付き':''}${lit.has(i)?' 点灯':''}`;
  return `<button data-act="wire-${i}" aria-label="${title}" class="wire ${lit.has(i)?'lit':''}"><svg aria-hidden="true" viewBox="0 0 100 100"><polyline points="${path}" stroke="currentColor" stroke-width="11" stroke-linejoin="round" fill="none"/></svg>${star?icon('star'):''}</button>`
 }).join('');
 $('#signal').textContent=`星の点灯　${score} / 3`+(score===3&&!win?'　出口までつなごう':'');
 if(win){mark('panel');reward('星の道','star',has('ring')?'光が扉に届いた。月の輪を持って青い大扉へ行こう。':'光が扉に届いた。あとは月の輪だ。小包を調べよう。','光の道がつながった',true)}
}
function align(){
 modal('projector','三重の星環',line('三つの金の星を真上の印にそろえよう。ボタンで時計回りに1目盛り進み、すぐ外側の輪も一緒に動く。')+
 '<div class="orbits" id="orbits"></div>'+row(...['外輪','中輪','内輪'].map((n,i)=>btn('turn-'+i,n,'restart')))+
 row(btn('resetRing','初期位置','restart','flat'),btn('hint','ヒント','hint','flat')),'','moon');drawRings()
}
function drawRings(){
 const text=s.rings.map((n,i)=>['外輪','中輪','内輪'][i]+(n===0?'は真上':('は'+n*2+'時'))).join('、');
 $('#orbits').innerHTML=`<svg viewBox="0 0 260 260" role="img" aria-label="${text}"><defs><radialGradient id="dial"><stop stop-color="#325785"/><stop offset="1" stop-color="#08142a"/></radialGradient></defs><circle cx="130" cy="130" r="114" fill="url(#dial)" stroke="#bf904d" stroke-width="6"/><path d="M122 2H138L130 14Z" fill="#ffd887"/>
 ${s.rings.map((r,i)=>{
 const rad=93-29*i;
 return `<g transform="translate(130 130)"><circle r="${rad}" fill="none" stroke="#e7bd7e" stroke-width="1.4"/><circle r="${rad+10}" fill="none" stroke="#7a92b0" stroke-dasharray="1 5"/>
 ${[0,1,2,3,4,5].map(k=>`<circle transform="rotate(${k*60})" cy="-${rad}" r="4" fill="#203350" stroke="#b6c7d3"/>`).join('')}
 <g transform="rotate(${r*60})"><g transform="translate(0 -${rad})"><path d="M0-12 3-4 12-4 5 2 7 11 0 6 -7 11 -5 2 -12-4 -3-4Z" fill="${r?'#ffcb62':'#94fff5'}" stroke="#fff6c3"/></g></g></g>`}).join('')}<circle cx="130" cy="130" r="11" fill="#ffdb87"/></svg><span>${text}</span>`;
 if(s.rings.every(n=>!n)){mark('projector');reward('四つの星座','star','壁に星が浮かびました！　スクリーンを近くで見てみませんか？','投影機が動き出した')}
}
const allHints={
 letter:['中央の机を見てみよう。','ライトのすぐ右に手紙がある。','机の封筒を選んで手紙を読もう。'],
 board:['手紙に出てきた煙突はどこに描いてある？','棚と窓の間を調べよう。','左の掲示板を選ぶと図面が見られる。'],
 box:['赤い工具箱には掲示板と同じ印が四つ。','左からではなく背の低い煙突から。最初は三角、次は星。','工具箱で △、☆、○、□ の順に押して「開ける」。'],
 locker:['鍵の持ち手に何か刻んである。','机の右の扉に小さな錠前が見える。','ロッカーを調べて「真鍮の鍵を使う」を押そう。'],
 entered:['奥の方に光が見える。','ロッカーの右の通路を調べてみよう。','「奥の通路」を選んで「製造ホールへ」を押そう。'],
 parcel:['何かが届いている。','左のベルトの上に伝票つきの箱がある。','小包を調べて発送時刻と所要時間を読もう。'],
 phone:['赤いものから音がする。','左端の柱を調べてみよう。','赤い電話を選ぶと大時計の時刻盤の使い方が聞ける。'],
 clock:['小包の到着時刻を計算しよう。','23時35分から25分で午前零時。所要時間はあと何分？','午前0時25分。大時計に 0025 を入力して決定。'],
 ring:['留め金の外れる音がした。','時刻盤を合わせたら荷物に戻ろう。','製造ホールの小包を調べて「小包を開ける」。'],
 panel:['左上の入口から光を伸ばそう。光る線の先から順に回すと迷いにくい。','最初の4枚は右、下、左、下に進む。左下まで降りたら一つ右、上、右へ。','初期配置に戻し、下の図のとおりに線をつなごう。点のマスは使わない。'],
 rooftop:['光と月の輪が二つの鍵だ。','中央の扉の奥へ行けそうだ。','大時計の下にある青い大扉を調べ、階段を上ろう。'],
 book:['投影機を作った人の言葉が残っている。','左のランプのそばを見てみよう。','机の日誌を選び、旅に出てきた四つのものを覚えよう。'],
 projector:['投影機に二つの道具をセットしよう。','一番内側からそろえよう。外側の輪を回しても内側は動かない。','初期位置に戻し、内輪を3回、中輪を2回、外輪を1回押す。'],
 screen:['投影機の光の先を追おう。','白かったスクリーンに絵が浮かんでいる。','投影機の右側のスクリーンを選んで四つの星座を確認しよう。'],
 exit:['日誌の旅を順番にたどろう。星座の並び順に注意。','家、山、船、魚の順に、線で結ばれた星を数えよう。','家は5、山は3、船は8、魚は6。屋上の扉に 5386 と入力して決定。']
};
function hint(level=0){
 let [step,objectiveText]=next();
 const k=hintFor||step;
 if(!level)level=s.hintStep[k]||1;
 if(!s.hintStep[k]||s.hintStep[k]<level){s.hintStep[k]=level;s.hintCount++}
 save();
 modal('hint','ヒント　'+level+' / 3',line(k===step?objectiveText:stages.find(([id])=>id===k)[1])+speech(true,allHints[k][level-1])+(level===3&&k==='panel'?wireAnswer():'')+
 row(btn('backHint','戻る'),level<3?primary('more-'+(level+1),level===1?'もう少し見る':'答えを見る','hint'):'')+
 line('<small>次の手がかりを見つけると、ヒントも変わります。</small>'),'','hint')
}
function inventory(){
 const things=[['box','真鍮の鍵','key','locker'],['locker','星の原板','star','insert'],['ring','月の輪','moon','insert']].filter(([k])=>has(k));
 const notes=[['letter','工場長の手紙',labNote],['board','煙突の図面',drawing()],['parcel','夜間便の伝票',ticket],['phone','電話の録音',line(phoneText)],['book','観測日誌',diary],['screen','星座の記録',projection()]].filter(([k])=>has(k));
 modal('items','持ち物とメモ','<h3>道具</h3><div class="things">'+(things.length?things.map(([,n,i,use])=>`<div class="${has(use)?'used':''}">${icon(i)}<strong>${n}</strong><small>${has(use)?'使用済み':'所持中'}</small></div>`).join(''):line('まだ道具はありません。'))+'</div><h3>手がかり</h3>'+(notes.length?notes.map(([,n,c])=>memo(n,c)).join(''):line('調べた手紙や図面が、ここに残ります。'))+'<h3>星のかけら　'+s.stars.length+' / 3</h3>'+line('星のかけらを1つ持って脱出すると「朝の記憶」が始まります。')+line(rooms.map((r,i)=>(s.stars.includes(i)?'★ ':'☆ ')+r).join('　'))+doneBtn(),'','bag')
}
function map(){
 modal('map','部屋を移動',rooms.map((r,i)=>{
 const allowed=!i||has(i===1?'entered':'rooftop');
 return btn('move-'+i,`<span>${allowed?r:'未探索'}</span>${i===s.room?'<small>現在地</small>':''}${allowed&&s.stars.includes(i)?icon('star'):''}`,allowed?'pin':'lock','map-row',`${!allowed||i===s.room?'disabled':''} style="--thumb:${allowed?'url(https://denkicontrol-midnight-factory.hushed-ridge-8788.chatgpt.site/art/'+pics[i]+'.webp)':'none'}"`)
 }).join('')+line('一度訪れた部屋へ、いつでも戻れます。'),'','map')
}
function menu(){
 modal('menu','ゲームメニュー',line(canSave?'このブラウザに進行状況を保存しました。':'ブラウザの保存が無効です。再読み込みすると記録は消えます。')+
 '<div class="choices">'+languageLink.outerHTML+btn('help','遊び方','book')+btn('title','タイトルに戻る','save')+btn('reset','最初からやり直す','restart')+primary('close','ゲームに戻る','play')+'</div>','','menu')
}
function reset(){
 modal('reset','はじめから遊びますか？',line('今の記録が消えます。最初の整備室からやり直しますか？')+row(btn('close','キャンセル'),primary('new','はじめから','restart')),'','restart')
}
function ending(playMemory=false){
 active=false;close();toolbar();game.dataset.page='ending';
 const unlocked=hasFragment(),m=Math.floor(s.seconds/60),sec=String(s.seconds%60).padStart(2,'0');
 view.innerHTML=`<div class="cover end"><div class="back sunrise"></div><div class="final">
 <h1>脱出成功</h1>
 <p>零時の針が動き出す。二人で迎えた朝は、星よりも眩しかった。</p>
 <div class="stats"><span>${icon('clock')}${m}分${sec}秒</span><span>${icon('hint')}ヒント ${s.hintCount}回</span><span>${icon('star')}× ${s.stars.length}</span></div>
 ${row(btn('title','タイトルへ','moon'),unlocked?primary('memory','朝の記憶','star'):primary('new','もう一度遊ぶ','restart'))}
 ${unlocked?'':'<small>星のかけらを1つ持って脱出すると「朝の記憶」が始まります。</small>'}</div></div>`
 if(playMemory&&unlocked)memory();
}
function memory(){
 if(!s.done||!hasFragment())return;
 modal('memory','朝の記憶','<div class="memory-pic" role="img" aria-label="二人が初めて会った、朝の整備室"></div>'+speech(true,'覚えてるか？　初めて会った日、夜勤の工場でも星が見たいって、君が言ってたんだ。')+speech(false,'覚えてます。……でも次の夜勤は、屋上まで普通の階段で行きましょうね。')+row(primary('close','記録に戻る','star')),'','star')
}

let hintReturn='',hintFor='';
function act(a){
 ensureAudio();if(a!=='audio')tone(490,.078,.023);
 let [p,k]=a.split('-'),n=Number(k);
 switch(p){
 case 'new':return start();
 case 'resume':return room();
 case 'help':return help();
 case 'audio':
  sound=!sound;ensureAudio();if(sound){tone(440,.3);tone(659,.36,.04,.13)}else if(context)context.suspend().catch(()=>{});
  try{localStorage.setItem(key+'.audio',sound?'on':'off')}catch{}
  music();toolbar();return;
 case 'full':
  if(parent.document.fullscreenElement)parent.document.exitFullscreen().catch(()=>toast('全画面を終了できませんでした'));
  else parent.document.documentElement.requestFullscreen().catch(()=>toast('この表示では全画面を利用できません'));
  return;
 case 'title':save();return title();
 case 'close':return close();
 case 'story':return intro(n);
 case 'menu':save();return menu();
 case 'reset':return reset();
 case 'items':return inventory();
 case 'map':return map();
 case 'move':return move(n);
 case 'spot':peek(k);if(current==='box'&&$('#slots'))slots();return;
 case 'shape':if(code.length>=4)code=[];code.push(n);slots();$('#wrong').textContent='';tone(330+n*70,.15);return;
 case 'erase':
  if(current==='box')code.pop();else typed=typed.slice(0,-1);
  $('#wrong').textContent='';slots();return;
 case 'openBox':case 'confirm':return submit();
 case 'digit':if(typed.length<4){typed+=k;tone(310+n*25,.12);slots();$('#wrong').textContent=''}return;
 case 'unlock':
  mark('locker');return reward('星の原板','star','薄いガラスの板だ。裏に「相棒の月の輪は夜間便で届く」。右奥の通路が明るくなったぞ。','ロッカーの中身',true);
 case 'openParcel':mark('ring');return reward('月の輪','moon',has('panel')?'二つそろった！　青い大扉を調べましょう。':'これで青い扉の片方が光りました。もう片方は操作卓とつながってるみたい。','小包が開いた');
 case 'wire':{
  const m=s.wires[n];s.wires[n]=(m*2&15)|(m>>3);save();redrawWire();tone(300+trace().lit.size*26,.25,.033);$('#wires')?.children[n].focus({preventScroll:true});return}
 case 'resetWire':s.wires=[...initialTiles];save();return redrawWire();
 case 'insert':mark('insert');return align();
 case 'turn':s.rings[n]=(s.rings[n]+1)%6;if(n)s.rings[n-1]=(s.rings[n-1]+1)%6;save();tone(320+n*140,.32);return drawRings();
 case 'resetRing':s.rings=[3,1,3];save();return drawRings();
 case 'hint':hintReturn=current;hintFor=current==='panel'||current==='projector'?current:next()[0];return hint();
 case 'more':return hint(n);
 case 'backHint':if(hintReturn){const oldTyped=typed,oldCode=code;peek(hintReturn);typed=oldTyped;code=oldCode;if($('#slots'))slots()}else close();return;
 case 'finish':s.done=true;save();chime();tone(1318,.95,.035,.5);return ending(true);
 case 'ending':return ending();
 case 'memory':return memory()
 }
}
game.addEventListener('click',e=>{
 const b=e.target.closest('button[data-act]');if(b&&!b.disabled)act(b.dataset.act);
 else if(e.target.classList.contains('shade')&&current!=='intro')close()
});
document.addEventListener('keydown',e=>{
 if(e.target.closest('.dc-shell,input,footer'))return;
 if(e.key==='Escape'&&!parent.document.fullscreenElement){if(current)close();else if(active)menu();return}
 if(current&&e.key==='Tab'){
  const list=[...overlay.querySelectorAll('button:not([disabled]),a[href],summary,[tabindex="0"]')].filter(x=>x.offsetHeight);
  if(!list.length)return;
  const ix=list.indexOf(document.activeElement);
  if(ix<0||(!e.shiftKey&&ix===list.length-1)||(e.shiftKey&&ix===0)){e.preventDefault();list[e.shiftKey?list.length-1:0].focus()}return
 }
 if((current==='clock'||current==='exit')&&$('#slots')){
  if(/^[0-9]$/.test(e.key))act('digit-'+e.key);
  else if(e.key==='Backspace'){e.preventDefault();act('erase')}
  else if(e.key==='Enter'&&(!e.target.closest('button,summary')||typed.length===4)){e.preventDefault();act('confirm')}
 }
});
// Language changes use the same save slot. Carry transient controls only to the
// next page of this tab, so a shared link never contains a player's answers.
const switchKey=key+'.switch';
document.addEventListener('click',event=>{
 const link=event.target.closest('a[data-locale]');
 if(!link||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
 event.preventDefault();
 parent.gamePref.select(link.dataset.locale)
});
window.addEventListener('arcade-language',()=>{
 const to=parent.gamePref.current();
 if(to===document.documentElement.lang)return;
 save();
 try{localStorage.setItem('dcl.escape.language',to)}catch{}
 try{
  sessionStorage.setItem(switchKey,JSON.stringify({to,page:game.dataset.page,current,typed,code,storyIndex,hintFor,hintReturn,
    expanded:[...overlay.querySelectorAll('details')].map(d=>d.open),scroll:$('.win-body')?.scrollTop||0,
    time:Date.now()}));
 }catch{}
 location.reload()
});
function restoreSwitch(){
 let t;
 try{t=JSON.parse(sessionStorage.getItem(switchKey));sessionStorage.removeItem(switchKey)}catch{return}
 if(!t||t.to!==document.documentElement.lang||Date.now()-t.time>60000)return;
 if(t.page==='ending'&&s.done){
  ending(t.current==='memory');
 }else if(t.page==='room'&&started&&!s.done){
  room();
  if(t.current==='intro')intro([0,1,2].includes(t.storyIndex)?t.storyIndex:0);
  else if(t.current==='items')inventory();
  else if(t.current==='map')map();
  else if(t.current==='hint'){
   hintReturn=['box','clock','exit','panel','projector'].includes(t.hintReturn)?t.hintReturn:'';
   hintFor=stages.some(([id])=>id===t.hintFor)?t.hintFor:'';
   hint();
  }else if(t.current==='last'&&has('projector')&&t.typed==='5386'){typed=t.typed;submit()}
  else if(spots[s.room].some(([id])=>id===t.current))peek(t.current);
  typed=typeof t.typed==='string'&&/^\d{0,4}$/.test(t.typed)?t.typed:'';
  code=Array.isArray(t.code)?t.code.filter(n=>[0,1,2,3].includes(n)).slice(0,4):[];
  if($('#slots'))slots()
 }
 if(t.current==='help')help();
 if(current===t.current){
  overlay.querySelectorAll('details').forEach((el,i)=>el.open=!!t.expanded?.[i]);
  if($('.win-body'))$('.win-body').scrollTop=t.scroll||0;
 }
}
title();restoreSwitch();music();
for(const img of ['workshop','hall','dome','dawn']){const a=new Image();a.src='https://denkicontrol-midnight-factory.hushed-ridge-8788.chatgpt.site/art/'+img+'.webp'}
})();
