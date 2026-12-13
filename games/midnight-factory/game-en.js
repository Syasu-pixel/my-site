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
 try {context??=new (window.AudioContext||window.webkitAudioContext)();if(context.state==='suspended')context.resume()}catch{sound=false;toast('Audio is unavailable on this device.')}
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
 tools.innerHTML=(active?'':languageLink.outerHTML)+ico('audio',sound?'sound':'mute',sound?'Mute sound':'Turn on sound',sound)+(document.fullscreenEnabled?ico('full',parent.document.fullscreenElement?'shrink':'expand',parent.document.fullscreenElement?'Exit full screen':'Full screen'):'')+(active&&!s.done?ico('menu','menu','Game menu'):'');
}
parent.document.addEventListener('fullscreenchange',toolbar);
window.addEventListener('pagehide',()=>parent.document.removeEventListener('fullscreenchange',toolbar));
function title(){
 active=false;close();toolbar();game.dataset.page='title';
 const resume=started&&!s.done;
 view.innerHTML=`<div class="cover"><div class="back hero"></div><div class="veil"></div>${dust}
 <div class="cover-copy">
 <div class="eyebrow"><span class="tag">${icon('search')}A Puzzle Adventure</span></div>
 <h1 class="title" aria-label="Midnight Factory Escape"><span class="first">Midnight</span><span class="first">Factory</span><span class="last"><b>Escape</b></span></h1>
 <div class="ruled"><i></i><i></i><i></i></div>
 ${btn(resume?'resume':'new',resume?'Continue':s.done?'Play again':'Start game','key','title-cta')}
 <div class="title-secondary">${btn('help','How to play','book','flat')}${resume?btn('reset','New game','restart','flat'):s.done?btn('ending','Results','star','flat'):''}</div>
 </div><div class="title-meta"><span>${icon('clock')}10–15 min</span><i></i><span>${icon('save')}${canSave?'Autosave':'Session only'}</span></div></div>`;
}
const rooms=['Workshop','Factory Hall','Observatory'], pics=['workshop','hall','dome'];
const spots=[
 [['letter','Envelope',49,60.7],['board','Noticeboard',22,44],['box','Red toolbox',10,55],['locker','Locker',79,57],['hall','Passage',93,49],['leaf','Plant',9,20]],
 [['parcel','Parcel',17,65],['phone','Red phone',7,47],['clock','Clock',50,27],['panel','Console',87,57],['up','Blue doors',50,53],['stair','Yellow stairs',68,44]],
 [['book','Journal',16,66],['projector','Projector',55,45],['screen','Screen',73,36],['exit','Roof door',88,49],['trunk','Old trunk',75,67],['sky','Skylight',21,27]]
];
const memories=['leaf','stair','trunk'];
const stages=[
 ['letter','Read the letter on the desk'],['board','Check the noticeboard'],['box','Open the red toolbox'],['locker','Find a lock that fits the key'],['entered','Take the passage to the hall'],['parcel','Check the parcel on the belt'],['phone','Pick up the red phone'],['clock','Set the clock to the arrival time'],['ring','Open the parcel'],['panel','Light a path on the console'],['rooftop','Go through the blue doors'],['book','Read the journal on the desk'],['projector','Start the star projector'],['screen','Count the stars on the screen'],['exit','Crack the roof door code']
];
const next=()=>stages.find(([k])=>{
 if((k==='board'||k==='letter')&&has('box'))return false;
 if(k==='phone'&&has('clock'))return false;
 return !has(k)
})||stages[14];
function objective(){
 const step=stages.indexOf(next()),target=step<5?0:step<11?1:2;
 return target!==s.room?'Use Map to return to the '+rooms[target]+'':next()[1]
}
function visited(a){return a==='parcel'?has('ring'):a==='hall'||a==='up'?false:has(a)}
function room(){
 close();active=true;game.dataset.page='room';toolbar();
 let place=s.room,list=spots[place],img=`https://denkicontrol-midnight-factory.hushed-ridge-8788.chatgpt.site/art/${pics[place]}.webp`;
 view.innerHTML=`<section class="scene" aria-label="${rooms[place]}" style="--picture:url('${img}')">
 <div class="scene-bg"></div>
 <div class="location">${icon('pin')}<span>${rooms[place]}</span><div class="found" aria-label="Star fragments collected: ${s.stars.length}">${[0,1,2].map(i=>`<i class="${s.stars.includes(i)?'lit':''}">${icon('star')}</i>`).join('')}</div></div>
 <div class="panorama">
 <img class="pan-img" src="${img}" alt="${['Moonlit workshop with a desk in the middle, shelves on the left and lockers on the right.','The phone and parcel are on the left, the clock and doors straight ahead, and the stairs and console on the right.','A starlit observatory. The journal is on the left, the projector in the middle, and the screen and door on the right.'][place]}" draggable="false">
 ${dust}${place===2&&has('projector')?'<div class="project-light"></div><div class="stars-on" aria-hidden="true">'+projection()+'</div>':''}
 ${place===1&&has('panel')?'<div class="lamp-on"></div>':''}
 ${list.map(([a,n,x,y])=>`<button class="point ${visited(a)?'seen':''} ${memories.includes(a)?'secret':''} ${a===next()[0]&&!has('letter')?'guide':''}" style="left:${x}%;top:${y}%" data-act="spot-${a}" aria-label="${n}"><span class="beam">${visited(a)?icon('check'):['hall','up','exit'].includes(a)?icon('door'):''}</span><span class="tip ${x<13?'left':x>85?'right':''}">${n}</span></button>`).join('')}
 </div>
 <div class="dock"><div class="mission"><div class="portrait girl"></div><div><small>Next clue</small><strong>${objective()}</strong></div></div>
 <div class="hot-list">${list.map(([a,n])=>btn('spot-'+a,n,visited(a)?'check':'search','chip '+(visited(a)?'checked':''))).join('')}</div>
 <div class="hud">${btn('items','Bag','bag','hud-btn')}${btn('map','Map','map','hud-btn')}${btn('hint','Hint','hint','hud-btn hint-btn')}</div></div>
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
 <div class="win-head"><h2 id="modalTitle">${icon(badge)}${heading}</h2>${dismiss?ico('close','close','Close'):''}</div>
 <div class="win-body">${body}</div></section></div>`;
 $('.window').focus({preventScroll:true})
}
const portrait=(man=false)=>`<div class="portrait ${man?'boy':'girl'}"></div>`;
const speech=(man,text)=>`<div class="speech">${portrait(man)}<div><b>${man?'Mentor':'Rookie'}</b><p>${text}</p></div></div>`;
const doneBtn=()=>row(primary('close','Keep exploring','search'));
function inspect(a,heading,text,after='',i='search'){modal(a,heading,line(text)+after+doneBtn(),'',i)}
function help(){
 modal('help','How to play',
 speech(false,'See those little glints? Tap them to help us find a way out!')+
 '<div class="guide-list">'+[['search','Explore','Tap a glowing spot to take a closer look. A check mark means you’ve collected the clue there.'],['bag','Bag','Review your items and notes. When you find a place to use an item, a button will appear.'],['hint','Stuck?','Reveal one hint at a time. The last one gives you the solution. There’s no time limit.'],['star','A little extra','Each room hides a star fragment. Escape with any one of them to see “A morning memory”.']].map(([i,t,p])=>`<div>${icon(i)}<p><b>${t}</b> ${p}</p></div>`).join('')+'</div>'+
 line(canSave?'Your progress is saved automatically in this browser.':'This browser can’t save your game. Closing the page will erase your progress.')+row(primary('close','Got it','check')),'','book')
}
function start(){
 s=fresh();s.started=true;started=true;room();intro(0)
}
function intro(i){
 storyIndex=i;
 const parts=[[false,'The clock’s been stuck at midnight since the blackout. Look outside. Even the smoke from the chimneys has stopped moving…'],[true,'There’s a wall where the exit used to be! Hang on. Was that envelope on the desk before?'],[false,'“To the two of you trapped at midnight” … That’s us, isn’t it? Let’s open it!']];
 modal('intro','Midnight in the Workshop',speech(...parts[i])+row(i<2?btn('close','Skip','','flat'):'',primary(i<2?'story-'+(i+1):'close',i<2?'Next':'Start exploring',i<2?'book':'search')),'talk','moon')
}
function update(){if(active&&!s.done){const e=$('.mission strong');if(e)e.textContent=objective();for(const b of view.querySelectorAll('.point')){const k=b.dataset.act.slice(5);if(visited(k)){b.classList.add('seen');b.classList.remove('guide');b.firstElementChild.innerHTML=icon('check')}}for(const b of view.querySelectorAll('.chip'))if(visited(b.dataset.act.slice(5))){b.classList.add('checked');b.firstElementChild.outerHTML=icon('check')}}save()}
function fail(reason){const e=$('#wrong');if(e){e.textContent=reason;e.classList.remove('shake');void e.offsetWidth;e.classList.add('shake')}else toast(reason);tone(166,.22,.055);tone(124,.22,.04,.11)}
function reward(name,i,text,tag,man=false,after=''){
 room();chime();modal('reward',tag,`<div class="prize">${icon(i)}<strong>${name}</strong></div>`+speech(man,text)+after+doneBtn(),'','star')
}

const labNote=`<div class="paper"><b>To the two of you trapped at midnight</b><p>This factory has one last secret. Up on the roof sits a star projector that can bring back the dawn.</p><p>Start with the red toolbox. Find the drawing on the noticeboard and enter the symbols on the chimneys, from <strong>shortest to tallest</strong>.</p><div class="sign">The first factory manager</div></div>`;
const shapes=['○','△','□','☆'],correct=[1,3,0,2];
function wireAnswer(){
 return '<div class="solution"><svg viewBox="0 0 200 200" role="img" aria-label="From the inlet go right, down, left, down, down, right, up, right, up, up, right, down, down, down, right."><defs><pattern id="sq" width="50" height="50" patternUnits="userSpaceOnUse"><rect x="1" y="1" width="48" height="48" rx="5" fill="#193b54" stroke="#577998"/></pattern></defs><rect width="200" height="200" fill="url(#sq)"/><path d="M-2 25H75V75H25V175H75V125H125V25H175V175H202" stroke="#8dfaea" stroke-width="6" stroke-linejoin="round" fill="none"/><g fill="#ffd674" stroke="#fff5c4" font-size="21" text-anchor="middle"><text x="25" y="82">★</text><text x="75" y="182">★</text><text x="125" y="32">★</text></g><circle cx="125" cy="175" r="3" fill="#aac4d5"/></svg></div>'
}
function drawing(){
 return `<div class="print"><svg viewBox="0 0 360 174" role="img" aria-label="From left to right, the chimneys show a circle at height 3, triangle at 1, square at 4 and star at 2."><path d="M7 155H353" stroke="#bfedff" stroke-width="2"/>${[3,1,4,2].map((n,i)=>{
 let x=54+i*84,y=100-(n-1)*27;
 return `<g transform="translate(${x} ${y})" stroke="#b0e8ff" stroke-width="2.5" fill="#153956"><path d="M-18 0h36l6 ${155-y}h-48Z"/><rect x="-23" y="-6" width="46" height="9" rx="1"/><path d="M-19 11h38"/><text x="0" y="40" text-anchor="middle" font-size="28" font-weight="bold" stroke="none" fill="#ffe19d">${shapes[i]}</text></g>`}).join('')}</svg><span>Old factory · Chimney heights</span></div>`;
}
const ticket='<div class="paper ticket"><b>Night delivery to the observatory</b><p>Dispatched at <b>23:35</b></p><p>Travel time <b>50 minutes</b></p><p>Overnight delivery · Payment on arrival</p></div>';
const phoneText='“The parcel will unlock when it’s due to arrive. Enter the arrival time on the keypad below the clock. Use four digits in 24-hour time. Midnight is 00:00.”';
const diary=`<div class="paper"><b>Journal · The last night</b><p>My first night shift felt endless. I was nervous, but I’ll never forget the stars we saw together just before dawn.</p><p>I’ve drawn that journey in starlight. I left my <strong>House</strong>, crossed the <strong>Mountain</strong> and rented a <strong>Boat</strong> at the harbor. As dawn broke, a <strong>Fish</strong> leapt out of the water.</p><p>To open the door, follow my journey in order and <strong>count the lights</strong> in each picture.</p><div class="sign">The first factory manager</div></div>`;
function projection(){
 const constellations=[
 ['Boat',[[13,49],[37,49],[37,10],[66,40],[66,49],[89,49],[72,71],[31,71]],[0,1,2,3,1,4,5,6,7,0]],
 ['House',[[16,38],[50,10],[84,38],[84,72],[16,72]],[0,1,2,3,4,0,2]],
 ['Fish',[[6,42],[38,18],[68,42],[91,20],[91,65],[38,66]],[0,1,2,3,4,2,5,0]],
 ['Mountain',[[9,68],[51,11],[91,68]],[0,1,2]]];
 return `<div class="sky-card">${constellations.map(([n,p,order])=>`<div><svg viewBox="0 0 100 84" role="img" aria-label="${n} · lights: ${p.length}"><polyline points="${order.map(i=>p[i].join(',')).join(' ')}" fill="none" stroke="#a5d5fc" stroke-width="1.45"/>${p.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3.9" stroke="#ffc15e" stroke-width="1" fill="#fff8cc"/>`).join('')}</svg><span>${n}</span></div>`).join('')}</div>`
}
const memo=(t,content)=>`<details class="memo"><summary>${t}</summary>${content}</details>`;
const feedback='<div id="wrong" role="status"></div>';
function peek(a){

 let x=memories.indexOf(a);
 if(x!==-1){
  const fragments=['“My first night shift. A single dewdrop on a leaf by the window held the entire night sky.”','“I used to climb these stairs alone. Now there are two of us.”','“That morning I made a promise. Someday, I’d give everyone on the night shift a sky full of stars.”'];
  if(s.stars.includes(x))return inspect('memory','Star fragment '+(x+1),fragments[x],'','star');
  s.stars.push(x);mark(a);
  const message=s.stars.length===1?'You found a star fragment! “A morning memory” will play after you escape.':
   s.stars.length===memories.length?'You found every fragment! Three points of light merge in your palm.':
   'You’ve unlocked “A morning memory”. It will play after you escape. The other fragments are optional.';
  return reward('Star fragment '+s.stars.length,'star',fragments[x],'A memory found',x===1,line(message))
 }
 switch(a){
 case 'letter':mark(a);update();return modal(a,'Envelope',labNote+doneBtn(),'','mail');
 case 'board':mark(a);update();return modal(a,'Drawing on the noticeboard',drawing()+speech(true,'Four chimneys, each with a different symbol near the top. Take a good look.')+doneBtn(),'','book');
 case 'box':
  if(has('box'))return inspect(a,'Red toolbox',has('locker')?'The drawer is empty. The key was a perfect fit for the locker.':'A tiny locker is engraved on the brass key you found here.');
  code=[];return modal(a,'Red toolbox',line('Press four symbols in the right order. You can use a symbol more than once.')+
  '<div class="tool-lock"><div class="slots" id="slots"></div><div class="shapes">'+shapes.map((c,i)=>btn('shape-'+i,c,'','tile',`aria-label="${['Circle','Triangle','Square','Star'][i]}"`)).join('')+'</div></div>'+
  row(btn('erase','Undo','clear'),primary('openBox','Open','key'))+feedback+(has('letter')?memo('Read the letter again',labNote):'')+(has('board')?memo('Check the drawing',drawing()):'')+puzzleHint(),'','lock');
 case 'locker':
  if(has('locker'))return inspect(a,'Teal locker','A note inside reads, “The star plate needs its moon ring. The night delivery will bring it.”');
  return modal(a,'Teal locker',line('A crescent moon is engraved beside the keyhole of a small brass padlock.')+(has('box')?row(primary('unlock','Use the brass key','key')):speech(false,'That’s a tiny lock. Maybe we should check the shelves on the left.')+doneBtn()),'','lock');
 case 'hall':
  if(!has('locker'))return inspect(a,'Passage','It’s pitch-black in there. A sign flickers on the wall. “Please bring the star plate.”');
  if(has('entered'))return move(1);
  return modal(a,'Passage',speech(true,'Hold up the plate and a trail of light appears on the floor. Can you hear a phone ringing in the hall?')+row(primary('move-1','Enter the hall','door')),'talk','moon');
 case 'phone':
  mark(a);update();tone(660,.5,.035,.08);tone(550,.48,.035,.18);
  return modal(a,'Red phone',line('An old recording crackles through the receiver.')+line(phoneText)+doneBtn(),'','clock');
 case 'parcel':
  mark(a);update();if(has('ring'))return inspect(a,'Overnight parcel','It’s from the first factory manager, who retired years ago. The postmark is exactly thirty years old.',ticket);
  return modal(a,'Overnight parcel',ticket+(has('clock')?speech(false,'Did you hear that click inside the box?')+row(primary('openParcel','Open the parcel','bag')):speech(false,'It won’t open. The label says, “Please wait until the delivery time.”')+doneBtn()),'','bag');
 case 'clock':
  if(has('clock'))return inspect(a,'Clock','The display reads 00:25. There was a click from the parcel on the belt.');
  return keypad('clock','Clock keypad','What time should the clock show? Use the 24-hour clock.',(has('parcel')?memo('Read the delivery label',ticket):'')+(has('phone')?memo('Play the recording',line(phoneText)):''));
 case 'panel':
  if(has('panel'))return inspect(a,'Light console','A beam of light links all three stars and reaches the blue doors.');
  return wirePanel();
 case 'up':
  if(!has('ring')||!has('panel'))return modal(a,'Blue doors',line('Two sockets are set into the doors. Light them both to reach the roof.')+row(btn('spot-parcel','Moon ring',has('ring')?'check':'moon'),btn('spot-panel','Star path',has('panel')?'check':'star'))+doneBtn(),'','door');
  if(has('rooftop'))return move(2);
  return modal(a,'Blue doors',speech(true,'The moon ring is glowing! There’s a staircase behind the doors. It’s missing from the plans, but it goes all the way to the roof.')+row(primary('move-2','Go upstairs','door')),'talk','star');
 case 'book':
  mark(a);update();return modal(a,'Journal',diary+doneBtn(),'','book');
 case 'projector':
  if(has('projector'))return inspect(a,'Projector','The golden globe turns silently, casting four constellations onto the screen.');
  if(has('insert'))return align();
  return modal(a,'Projector',speech(false,'What kind of sky will we see if we put the star plate and moon ring in here?')+row(primary('insert','Fit the plate and ring','moon')),'','star');
 case 'screen':
  if(!has('projector'))return inspect(a,'Blank screen','A little moonlight falls across it. The projector beside it might show us something.');
  mark(a);update();return modal(a,'Constellations',projection()+line('Count only the golden lights connected by lines.')+doneBtn(),'','star');
 case 'exit':
  if(!has('projector'))return inspect(a,'Roof door','The keypad is dark. It seems to be connected to the projector.');
  return keypad(a,'Roof door','Four constellations hold the code that brings back the dawn.',(has('book')?memo('Read the journal',diary):'')+(has('screen')?memo('View the constellations',projection()):''));
 case 'sky':return inspect(a,'Round skylight','Factory lights stretch to the horizon. Moonlight reveals words etched into the glass. “Even on a starless night, morning comes.”');
 }
}
function puzzleHint(){return row(btn('hint','Get a hint','hint','flat'))}
function slots(){
 const box=current==='box',values=box?code:typed.split('');
 $('#slots').innerHTML=[0,1,2,3].map((_,i)=>(!box&&current==='clock'&&i===2?'<b>:</b>':'')+`<span>${i<values.length?(box?shapes[values[i]]:values[i]):'·'}</span>`).join('');
 $('#slots').setAttribute('aria-label',box?code.map(v=>shapes[v]).join(' '):typed);
}
function keypad(name,title,info,notes){
 typed='';modal(name,title,line(info)+'<div class="machine"><div id="slots" class="slots" aria-live="polite"></div><div class="keys">'+[1,2,3,4,5,6,7,8,9].map(n=>btn('digit-'+n,n)).join('')+btn('erase','','clear','btn','aria-label="Undo"')+btn('digit-0',0)+primary('confirm','Enter')+'</div></div>'+feedback+notes+puzzleHint(),'',name==='clock'?'clock':'lock');slots()
}
function submit(){
 if(current==='box'){
  if(code.length!==4)return fail('Choose four symbols.');
  if(!code.every((n,i)=>n===correct[i])){code=[];slots();return fail('Still locked. Check the chimney heights again.')}
  mark('box');return reward('Brass key','key','There’s a little locker engraved on the key. Let’s try the lock on the right!','Toolbox unlocked')
 }
 if(typed.length<4)return fail('Enter four digits.');
 if(current==='clock'){
  if(typed!=='0025'){typed='';slots();return fail('The hands sprang back. What time will it be after midnight?')}
  mark('clock');return reward('Clock set to 00:25','clock','The hands moved for a second! Let’s check the parcel on the conveyor again.','Delivery time',true)
 }
 if(typed!=='5386'){typed='';slots();return fail('That code didn’t work. Check the star counts against the journey in the journal.')}
 
 return modal('last','Daybreak',speech(false,'There’s light coming through the door… Come on, let’s go!')+line(!hasFragment()?'You can escape now, or find one star fragment first to see “A morning memory” after you escape.':'The star glows in your hand. Open the door to relive “A morning memory”.')+row(btn('close','Keep looking'),primary('finish','Open the door','door')),'talk','star')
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
 modal('panel','Star path',line('Rotate the tiles to light all three stars on a path from the top left to the bottom right.')+'<div class="wire-box"><span>In</span><div id="wires"></div><span>Out</span></div><div id="signal" role="status"></div>'+row(btn('resetWire','Reset tiles','restart'),btn('hint','Hint','hint')),'','star');
 redrawWire()
}
function redrawWire(){
 let {lit,score,win}=trace();
 $('#wires').innerHTML=s.wires.map((mask,i)=>{
  const dirs=[1,2,4,8].filter(d=>mask&d),star=targetTiles.includes(i),ends=['up','right','down','left'];
  const path=dirs.map(d=>['50 0','100 50','50 100','0 50'][Math.log2(d)]).join(' 50 50 ');
  let title=`Row ${1+(i>>2)}, column ${i%4+1}, ${dirs.map(d=>ends[Math.log2(d)]).join(' and ')}${star?', star':''}${lit.has(i)?', lit':''}`;
  return `<button data-act="wire-${i}" aria-label="${title}" class="wire ${lit.has(i)?'lit':''}"><svg aria-hidden="true" viewBox="0 0 100 100"><polyline points="${path}" stroke="currentColor" stroke-width="11" stroke-linejoin="round" fill="none"/></svg>${star?icon('star'):''}</button>`
 }).join('');
 $('#signal').textContent=`Stars lit ${score} / 3`+(score===3&&!win?' · Reach the exit':'');
 if(win){mark('panel');reward('Star path','star',has('ring')?'The light reached the door. Take the moon ring to the blue doors.':'The light reached the door. We still need the moon ring. Check the parcel.','The path is complete',true)}
}
function align(){
 modal('projector','Star rings',line('Line up all three gold stars at the top. Each turn moves a ring one step clockwise along with the ring just outside it.')+
 '<div class="orbits" id="orbits"></div>'+row(...['Outer','Middle','Inner'].map((n,i)=>btn('turn-'+i,n,'restart')))+
 row(btn('resetRing','Reset rings','restart','flat'),btn('hint','Hint','hint','flat')),'','moon');drawRings()
}
function drawRings(){
 const text=s.rings.map((n,i)=>['Outer','Middle','Inner'][i]+(n===0?' at 12':(' at '+n*2+''))).join(' · ');
 $('#orbits').innerHTML=`<svg viewBox="0 0 260 260" role="img" aria-label="${text}"><defs><radialGradient id="dial"><stop stop-color="#325785"/><stop offset="1" stop-color="#08142a"/></radialGradient></defs><circle cx="130" cy="130" r="114" fill="url(#dial)" stroke="#bf904d" stroke-width="6"/><path d="M122 2H138L130 14Z" fill="#ffd887"/>
 ${s.rings.map((r,i)=>{
 const rad=93-29*i;
 return `<g transform="translate(130 130)"><circle r="${rad}" fill="none" stroke="#e7bd7e" stroke-width="1.4"/><circle r="${rad+10}" fill="none" stroke="#7a92b0" stroke-dasharray="1 5"/>
 ${[0,1,2,3,4,5].map(k=>`<circle transform="rotate(${k*60})" cy="-${rad}" r="4" fill="#203350" stroke="#b6c7d3"/>`).join('')}
 <g transform="rotate(${r*60})"><g transform="translate(0 -${rad})"><path d="M0-12 3-4 12-4 5 2 7 11 0 6 -7 11 -5 2 -12-4 -3-4Z" fill="${r?'#ffcb62':'#94fff5'}" stroke="#fff6c3"/></g></g></g>`}).join('')}<circle cx="130" cy="130" r="11" fill="#ffdb87"/></svg><span>${text}</span>`;
 if(s.rings.every(n=>!n)){mark('projector');reward('Four constellations','star','Look, stars on the wall! Let’s get a closer look at the screen.','The projector is running')}
}
const allHints={
 letter:['Check the desk in the middle.','There’s a letter just to the right of the lamp.','Select the envelope on the desk to read the letter.'],
 board:['Where have you seen the chimneys from the letter?','Look between the shelves and the window.','Select the noticeboard on the left to see the drawing.'],
 box:['The red toolbox has the same four symbols as the drawing.','Start with the shortest chimney. First the triangle, then the star.','Press △, ☆, ○, □ on the toolbox, then select “Open”.'],
 locker:['Something is engraved on the key.','There’s a small lock on a door to the right of the desk.','Inspect the locker and select “Use the brass key”.'],
 entered:['There’s a light in the distance.','Look down the passage to the right of the locker.','Select “Passage”, then “Enter the hall”.'],
 parcel:['Something has arrived.','There’s a box with a label on the conveyor belt on the left.','Check the parcel for the dispatch time and the length of the trip.'],
 phone:['Something red is making a sound.','Check the pillar on the far left.','Select the red phone to hear how to set the clock.'],
 clock:['Work out what time the parcel arrived.','From 23:35, it takes 25 minutes to reach midnight. How many minutes of the trip are left?','The parcel arrived at 00:25. Type 0025 into the clock and press “Enter”.'],
 ring:['Something just clicked open.','Once you’ve set the clock, go back to the parcel.','Inspect the parcel in the Factory Hall and select “Open the parcel”.'],
 panel:['Start in the top left. Follow the glowing path and rotate the next tile as you go.','Go right, down, left, then down twice. From the bottom left, go right, up, then right.','Reset the tiles. Match the path shown below. Skip the tiles marked with a dot.'],
 rooftop:['You need both the light and the moon ring.','Try the doors in the middle.','Inspect the blue doors under the clock and head upstairs.'],
 book:['The person who built the projector left some notes.','Look near the lamp on the left.','Read the journal on the desk. Remember the four things in the story.'],
 projector:['Fit both items into the projector.','Start with the inner ring. Turning an outer ring leaves the rings inside it in place.','Reset the rings. Press Inner three times, Middle twice and Outer once.'],
 screen:['Follow the light from the projector.','There’s a picture on the screen now.','Select the screen to the right of the projector to see the four constellations.'],
 exit:['Follow the journey in the journal. The constellations are in a different order.','Count the connected stars in this order — house, mountain, boat, fish.','House 5, mountain 3, boat 8, fish 6. Type 5386 at the roof door and press “Enter”.']
};
function hint(level=0){
 let [step,objectiveText]=next();
 const k=hintFor||step;
 if(!level)level=s.hintStep[k]||1;
 if(!s.hintStep[k]||s.hintStep[k]<level){s.hintStep[k]=level;s.hintCount++}
 save();
 modal('hint','Hint '+level+' / 3',line(k===step?objectiveText:stages.find(([id])=>id===k)[1])+speech(true,allHints[k][level-1])+(level===3&&k==='panel'?wireAnswer():'')+
 row(btn('backHint','Back'),level<3?primary('more-'+(level+1),level===1?'Another hint':'Show answer','hint'):'')+
 line('<small>Hints change when you find a new clue.</small>'),'','hint')
}
function inventory(){
 const things=[['box','Brass key','key','locker'],['locker','Star plate','star','insert'],['ring','Moon ring','moon','insert']].filter(([k])=>has(k));
 const notes=[['letter','Manager’s letter',labNote],['board','Chimney drawing',drawing()],['parcel','Delivery slip',ticket],['phone','Phone recording',line(phoneText)],['book','Journal',diary],['screen','Star chart',projection()]].filter(([k])=>has(k));
 modal('items','Bag & notes','<h3>Items</h3><div class="things">'+(things.length?things.map(([,n,i,use])=>`<div class="${has(use)?'used':''}">${icon(i)}<strong>${n}</strong><small>${has(use)?'Used':'In bag'}</small></div>`).join(''):line('No items yet.'))+'</div><h3>Clues</h3>'+(notes.length?notes.map(([,n,c])=>memo(n,c)).join(''):line('Letters and drawings you find will appear here.'))+'<h3>Star fragment '+s.stars.length+' / 3</h3>'+line('Escape with one star fragment to unlock “A morning memory”.')+line(rooms.map((r,i)=>(s.stars.includes(i)?'★ ':'☆ ')+r).join(' '))+doneBtn(),'','bag')
}
function map(){
 modal('map','Map',rooms.map((r,i)=>{
 const allowed=!i||has(i===1?'entered':'rooftop');
 return btn('move-'+i,`<span>${allowed?r:'Unexplored'}</span>${i===s.room?'<small>You’re here</small>':''}${allowed&&s.stars.includes(i)?icon('star'):''}`,allowed?'pin':'lock','map-row',`${!allowed||i===s.room?'disabled':''} style="--thumb:${allowed?'url(https://denkicontrol-midnight-factory.hushed-ridge-8788.chatgpt.site/art/'+pics[i]+'.webp)':'none'}"`)
 }).join('')+line('You can return to any room you’ve visited.'),'','map')
}
function menu(){
 modal('menu','Game menu',line(canSave?'Progress saved in this browser.':'Saving is disabled. Reloading will erase your progress.')+
 '<div class="choices">'+languageLink.outerHTML+btn('help','How to play','book')+btn('title','Back to title','save')+btn('reset','Start over','restart')+primary('close','Resume game','play')+'</div>','','menu')
}
function reset(){
 modal('reset','Start over?',line('This erases your current game and takes you back to the Workshop.')+row(btn('close','Cancel'),primary('new','New game','restart')),'','restart')
}
function ending(playMemory=false){
 active=false;close();toolbar();game.dataset.page='ending';
 const unlocked=hasFragment(),m=Math.floor(s.seconds/60),sec=String(s.seconds%60).padStart(2,'0');
 view.innerHTML=`<div class="cover end"><div class="back sunrise"></div><div class="final">
 <h1>You escaped!</h1>
 <p>The clock ticks past midnight. Together, you watch the dawn outshine the stars.</p>
 <div class="stats"><span>${icon('clock')}${m}m ${sec}s</span><span>${icon('hint')}Hints ${s.hintCount}</span><span>${icon('star')}× ${s.stars.length}</span></div>
 ${row(btn('title','Title screen','moon'),unlocked?primary('memory','A morning memory','star'):primary('new','Play again','restart'))}
 ${unlocked?'':'<small>Escape with one star fragment to unlock “A morning memory”.</small>'}</div></div>`
 if(playMemory&&unlocked)memory();
}
function memory(){
 if(!s.done||!hasFragment())return;
 modal('memory','A morning memory','<div class="memory-pic" role="img" aria-label="The morning the two first met in the Workshop"></div>'+speech(true,'Remember the day we met? You said you wished you could see the stars, even on the night shift.')+speech(false,'I do. But next time, let’s take the regular stairs to the roof.')+row(primary('close','Back to results','star')),'','star')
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
  if(parent.document.fullscreenElement)parent.document.exitFullscreen().catch(()=>toast('Couldn’t exit full screen'));
  else parent.document.documentElement.requestFullscreen().catch(()=>toast('Full screen isn’t available here'));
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
  mark('locker');return reward('Star plate','star','A thin glass plate. The back says, “The matching moon ring arrives on the night delivery.” Look, the passage on the right just lit up!','Inside the locker',true);
 case 'openParcel':mark('ring');return reward('Moon ring','moon',has('panel')?'We’ve got both! Let’s check the blue doors.':'One light on the blue doors is on. The other seems to be connected to the console.','The parcel is open');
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
