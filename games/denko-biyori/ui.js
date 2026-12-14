"use strict";
const $=s=>document.querySelector(s);
const modal=$('#modal'),toast=$('#toast');
const icons={
  wrench:'<path d="M15 2a6 6 0 0 0-5.6 8L2 17.4a3.2 3.2 0 0 0 4.6 4.5l7.6-7.9a6.3 6.3 0 0 0 7.5-7.6l-4.6 4.1-3.6-3.6 4.3-4.3A7 7 0 0 0 15 2Z"/><circle cx="5" cy="19" r="1" fill="white"/>',
  book:'<path d="M11 5Q6 2 1 4v15q5-2 10 1Zm2 0q5-3 10-1v15q-5-2-10 1Z"/>',
  eye:'<path fill-rule="evenodd" d="M0 12Q12-5 24 12 12 29 0 12M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0"/>',
  talk:'<path d="M22.8 10.5c0 5-4.7 9-10.8 9-1.1 0-2-.1-3-.4L3 22l1.2-5C-3 10.6 2.3 1.6 12 1.6c6.1 0 10.8 4 10.8 8.9"/><g fill="#fff"><circle cx="7" cy="11" r="1.35"/><circle cx="12" cy="11" r="1.35"/><circle cx="17" cy="11" r="1.35"/></g>',
  heart:'<path d="M12 22 2.3 12C-3 4.5 6-1.5 12 5.4 18-1.5 27 4.5 21.7 12Z"/><path d="M5 8Q5 6 7 6" stroke="white" fill="none" stroke-linecap="round" stroke-width="1.4"/>',
  gear:'<path fill-rule="evenodd" d="m10 1 4 0 .8 2.6 2 .9 2.6-1 2.5 3.3-1.6 2.4.5 1.9 2.2 1.5-.9 3.9-2.6.2-1.4 1.7.3 2.5-3.8 1.8-1.8-2h-2l-1.9 2-3.7-1.8.4-2.7L4 16.7l-2.6-.2-.8-4 2.5-1.4.5-1.9-1.7-2.5 2.5-3.2 2.6 1 2-.9Zm-2 11a4 4 0 1 0 8 0 4 4 0 1 0-8 0"/>',
  star:'<path d="m12 1 3.5 7 7.8 1.2-5.6 5.6 1.3 7.8-7-3.7-7 3.7 1.3-7.8L.7 9.2 8.5 8Z"/>',
  bolt:'<path d="M12 1h9l-7 9h5L5 23l4-10H3Z" stroke="#ca7a08" stroke-width="1.2" stroke-linejoin="round"/>',
  flag:'<path d="M3 2h2v20H3zM6 3q5-2 9 0 3 1 7-1l-3 6 3 5q-4 2-8 0-4-2-8 0Z"/>',
  sound:'<path d="M2 9h4l6-5v16l-6-5H2Z"/><path d="M15 8q4 4 0 8m3-11q7 7 0 14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  mute:'<path d="M1 9h5l6-5v16l-6-5H1Z"/><path d="m16 9 6 6m0-6-6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  close:'<path d="m5 5 14 14m0-14L5 19" fill="none" stroke="currentColor" stroke-width="3.3" stroke-linecap="round"/>',
  check:'<path d="M4 12l5 5L20 6" stroke="currentColor" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  lock:'<rect x="4" y="9" width="16" height="13" rx="3"/><path d="M7 10V7a5 5 0 0 1 10 0v3" stroke="currentColor" stroke-width="3" fill="none"/>',
  sun:'<circle r="6" cx="12" cy="12" fill="#ffba13"/>'+range(8).map(i=>`<path d="M12 1V3" transform="rotate(${i*45} 12 12)" stroke="#ef8711" stroke-width="2.5" stroke-linecap="round"/>`).join('')
};
function ico(key,col='currentColor'){return `<svg aria-hidden="true" class="ico" viewBox="0 0 24 24" fill="${col}">${icons[key]}</svg>`}
const symbol=i=>ico(['wrench','book','eye','talk'][i]);
const pic=i=>`<img src="art/icon${i}.webp" alt="">`;
const money=n=>`<span class="reward"><i class="gold"></i> ${n.toLocaleString()}</span>`;
const stat=(i,txt='',cls='pill')=>`<span class="${cls}" style="--c:${colors[i]}">${symbol(i)}${stats[i]}${txt}</span>`;
const bar=(v,max,c)=>`<span class="track"><i style="--w:${Math.min(100,v/max*100)}%;--c:${c}"></i></span>`;
const label=(t,c='')=>`<span class="label ${c}">${t}</span>`;
const btn=(txt,action,cls='',disabled=false)=>`<button class="btn ${cls}" data-do="${action}" ${disabled?'disabled':''}>${txt}</button>`;
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const actions=[['研修','learn','#6aceff','#187cea'],['現場','work','#ffcc52','#ff7317'],['休む','rest','#76e5a0','#11ac78'],['スキル','skill','#cd9cfb','#8b52e7'],['売店','shop','#ff9d85','#ef5058'],['手帳','diary','#64dfec','#128dbd']];
const key='denko-biyori.v1.';
let storageOK=true;
function read(slot){try{return JSON.parse(localStorage.getItem(key+slot))}catch{storageOK=false;return null}}
function save(slot='auto',value=g){if(g.demo&&slot!=='audio')return false;try{localStorage.setItem(key+slot,JSON.stringify(value));return true}catch{storageOK=false;return false}}
let options=read('audio')||{on:true,music:true,volume:45};
let audio;
function play(freq,vol=.04,t=.15,delay=0,type='sine'){
 if(!options.on||!audio)return;
 const at=audio.currentTime+delay,osc=audio.createOscillator(),level=audio.createGain();
 osc.type=type;osc.frequency.setValueAtTime(freq,at);level.gain.setValueAtTime(.0001,at);
 level.gain.exponentialRampToValueAtTime(vol,at+.016);level.gain.exponentialRampToValueAtTime(.0001,at+t);
 osc.connect(level);level.connect(audio.destination);osc.start(at);osc.stop(at+t+.02);
}
function unlock(){
 canPlay=true;tune();
 if(!options.on)return;
 try{if(!audio){audio=new AudioContext();tune()}if(audio.state==='suspended')audio.resume().catch(()=>{})}catch{}
}
function fanfare(){[523,659,784,1046].forEach((n,i)=>play(n,.05,.45,.09*i))}
let toastTimer;
function say(t){
 clearTimeout(toastTimer);(modal.open?modal:document.body).append(toast);toast.textContent=t;toast.className='show';
 toastTimer=setTimeout(()=>toast.className='',2350)
}
function spr(s){
 if(s===1)return ico('sun');
 return `<svg viewBox="0 0 40 40" class="flower" aria-hidden="true">${s===3?range(6).map(i=>`<path transform="rotate(${i*60} 20 20)" d="M20 3V20M14 6l6 5 6-5" stroke="#51b8e9" stroke-width="3" fill="none" stroke-linecap="round"/>`).join(''):range(5).map(i=>`<path transform="rotate(${i*72} 20 20)" d="M20 22Q6 9 17 2L20 5 23 2Q34 9 20 22" fill="${s===2?'#ff932b':'#ff9fbf'}" stroke="${s===2?'#ed6322':'#ec6893'}" stroke-width="1.2"/>`).join('')+'<circle cx="20" cy="20" r="4.5" fill="#ffe080"/>'}</svg>`;
}
const suitPic=()=>['aoi','suit0','suit1'][g.suit||0];
const voice=['今日も一日、<br>よろしくお願いします！','まずは研修で、<br>腕を磨きましょう！','先輩の工具箱、いつも<br>きれいなんですよ。','月末の仕事、<br>楽しみですね！','この町の明かり、いつか<br>私が守りたいです！','小さな違いも<br>見逃しませんよ！','仕事のあとのコーヒー、<br>最高なんです。','あの手帳、もうこんなに<br>書き込んだんですよ！'];
let talkNum=0;
function speech(){
 if(g.phase==='end')return '先輩、一年間ずっと<br>ありがとうございました！';
 if(g.energy<22)return 'ふわぁ…。ここで少し<br>休んでもいいですか？';
 if(g.t>=6)return '月末の仕事が近いですね。<br>準備、どうしましょう？';
 if(g.sp>0&&!g.skills.some(Boolean))return 'スキルを覚えられそうです。<br>何からにしましょう？';
 return voice[(g.m+g.t+talkNum)%voice.length];
}
function home(){
 const s=Math.floor(g.m/3),job=mainJob(),title=job[0],hp=g.energy,cap=Math.max(50,Math.ceil(Math.max(...total())/50)*50);
 $('#scene').dataset.season=s;
 $('#calendar').innerHTML=`${spr(s)}<span class="jpOnly"><strong>${months(g.m)}</strong>月</span><span class="week jpOnly">第<strong>${week()}</strong>週</span><span class="enOnly"><strong>${monthNames[months(g.m)-1]}</strong></span><span class="week enOnly">Week <strong>${week()}</strong></span><div class="phase"><span>${g.phase==='end'?'年度末':g.t===8?'月末':'行動力'}</span>${range(2).map(i=>ico('bolt',g.t>=8||i===1&&g.t%2?'#d5dce0':'#ffcc18')).join('')}</div>`;
 $('#meta').innerHTML=`<button class="currency" data-do="shop" aria-label="所持コイン ${g.coin}、売店へ"><i class="gold"></i>${g.coin.toLocaleString()}</button><button class="circle quickSave" data-do="slots" aria-label="セーブ・ロード"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 3h13l4 4v14H3V3z"/><path d="M8 3v6h8V3M7 21v-8h10v8"/></svg></button><button class="circle" data-do="sound" aria-label="音を${options.on?'オフ':'オン'}にする" aria-pressed="${options.on}">${ico(options.on?'sound':'mute')}</button><button class="circle" data-do="settings" aria-label="設定・遊び方">${ico('gear')}</button>`;
 $('#status').innerHTML=`<div class="profile"><div class="spread"><span class="level">Lv. <b>${g.lv}</b></span><div><div id="name">${esc(g.name)}</div><div class="tiny">${rank()}</div></div></div><div class="xp">EXP ${bar(g.xp,needed(),'#ffda38')} ${g.xp} / ${needed()}</div></div>
 <div class="hp"><div class="spread"><span class="statname">${ico('heart','#fb5265')}体力</span><span class="num">${hp} <small>/ 100</small></span></div>${bar(hp,100,hp<22?'#f66158':'#20c486')}</div>
 ${stats.map((_,i)=>`<div class="row">${stat(i,'','statname')}${bar(effective(i),cap,colors[i])}<span class="num">${effective(i)}</span></div>`).join('')}`;
 $('#side').innerHTML=`<button class="quest" data-do="goal"><div class="scenery" style="--scene:url(art/place${job[1]}.webp)"></div><div class="flag">${ico('flag')}今月の目標</div><h2 class="questtitle">${title}</h2><div class="pills">${job.slice(2,4).map(i=>stat(i,' '+target(g.m)+(effective(i)>=target(g.m)?ico('check'):''))).join('')}</div></button>`;
 $('#hero').setAttribute('aria-label',g.name+'と話す');
 const src='art/'+(hp<22?'face1':suitPic())+'.webp';
 if($('#actor').getAttribute('src')!==src)$('#actor').src=src;
 $('#speech').innerHTML=speech();
 $('#actions').innerHTML=actions.map(([txt,act,a,b],i)=>`<button data-do="${act}" style="--a:${a};--b:${b}">${pic(i)}<strong>${txt}</strong>${i===3&&g.skills.some(l=>l<4&&spCosts[l]<=g.sp)?'<span class="badge">!</span>':''}</button>`).join('');
}
let closable=true,screen='',mini=null,subtab=0;
function show(keyName,title,body,icon=-1,canClose=true){
 clearTimeout(watchTimer);screen=keyName;closable=canClose;tune();modal.dataset.view=screen;
 if(toast.parentNode===modal)document.body.append(toast);
 modal.innerHTML=`<div class="head">${icon===-1?'':pic(icon)}<h2 id="dialogtitle">${title}</h2>${quickUI(keyName)}${canClose?'<button aria-label="閉じる" class="close" data-do="close">'+ico('close')+'</button>':''}</div><div class="content">${body}</div>`;
 markLocale();if(!modal.open)modal.showModal();modal.scrollTop=0;
 if(!canClose)modal.focus({preventScroll:true});
}
function close(){if(closable){modal.close();screen=''}}
modal.addEventListener('cancel',e=>{e.preventDefault();if(screen==='slots')dispatch('slotReturn');else if(screen==='confirm')modal.querySelector('.plain')?.click();else close()});
modal.addEventListener('click',e=>{
 const r=modal.getBoundingClientRect();if(e.target===modal&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))close()
});
function showPhase(){
 talkNum=0;save();home();tune();
 if(g.phase==='cup')return festivalView();
 if(g.phase==='result')return showResult();
 if(g.phase==='episode')return episode();
 if(g.phase==='required')return jobView(-1,true,g.jobPlan??0);
 if(g.phase==='end'){rememberCup();rememberRun();return end()}
 closable=true;close()
}
const tabs=(words,fn,i)=>`<div class="tabbar">${words.map((w,k)=>`<button data-do="${fn}:${k}" class="${k===i?'on':''}">${w}</button>`).join('')}</div>`;
const avatar=(text,src='face2')=>`<div class="mention note"><img src="art/${src}.webp" class="avatar" alt=""><div>${text}</div></div>`;
const fullCard=(inner,cmd,lock=false,cls='')=>`<button class="card ${cls}" data-do="${cmd}" ${lock?'disabled':''}>${inner}</button>`;
const field=(n)=>`<img class="heroPic" src="art/place${n}.webp" alt="${places[n]}">`;
const intro=cost=>`<div class="spread"><div class="flex">${ico('heart','#f45a65')}体力 ${g.energy} / 100</div>${label('1行動'+(cost?'・体力 −'+cost:''),'tip')}</div>`;
function trainView(){
 const tired=g.energy<learnCost();
 show('learn','研修を選ぶ',intro(learnCost())+`<div class="cards twos">${training.map(([t,d],i)=>fullCard(`<div class="spread"><span class="bigIcon" style="--c:${colors[i]}">${symbol(i)}</span>${hot()===i?label('好調 ＋2','tip'):''}</div><h3>${t}</h3><div class="sub">${d}</div><div class="flex">${stat(i,' ＋'+learnAmt(i))}${has(1,4)?label('他 ＋1','good'):''}</div>`,'train:'+i,tired)).join('')}</div>`+(tired?btn('体力が足りません。休む','rest','orange'):avatar('毎週2回行動できるよ。好調の研修は成長量が2増えるぞ。表示はボーナス込みだ。<br>今月の目標は'+stats[mainJob()[2]]+'と'+stats[mainJob()[3]]+'をそれぞれ'+target(g.m)+'まで伸ばすことだ。')),0)
}
function restView(){
 show('rest','ひと息つこう',intro(0)+`<div class="cards">${breaks.map(([t,copy,hp,fee,up],i)=>fullCard(`<div class="spread"><h3>${t}</h3>${fee?money(fee):label('無料','good')}</div><div class="sub">${copy}</div><div class="flex">${label('体力 ＋'+(hp+12*has(2,1)),'good')}${Object.entries(up).map(([k,v])=>stat(+k,' ＋'+v)).join('')}</div>`,'recover:'+i,g.coin<fee)).join('')}</div><div class="sub">体力の上限は100。売店のドリンクなら週1回、行動を使わず回復できます。</div>`,2)
}
function workView(tab=0){
 let list=tab===0?available().reverse():Object.keys(g.jobs).map(Number).reverse();
 show('work','町の仕事',intro(jobCost())+tabs(['依頼 '+available().length,'完了 '+gotJobs()+' / 24'],'work',tab)+btn('実技の練習（行動消費なし）','practice','plain')+
 (list.length?'':'<div class="note">新しい依頼は毎月2件届きます。</div>')+
 `<div class="cards">${list.map(i=>{
 const [name,place,a,b,type]=requests[i];return fullCard(`<div class="mention"><img class="location" src="art/place${place}.webp" alt=""><div><div class="spread"><h3>${name}</h3>${tab?label('評価 '+g.jobs[i].rank,'tip'):''}</div><div class="sub">${places[place]}・${tests[type]}</div><div class="group">${[a,b].map(n=>stat(n,' '+goals(i))).join('')}</div></div></div>`,'job:'+i)
 }).join('')}</div><div class="muted">依頼は翌月にも残ります。月末の仕事は8行動を終えると始まります。</div>`,1);
}
let pendingId=-1,plan=0;
function jobView(id,required=false,p=0){
 const main=id===-1,job=contract(id),[name,place,a,b,type,desc]=job;
 pendingId=id;plan=p;if(required){g.jobPlan=p;save()}
 const preview=main&&!required,done=!main&&g.jobs[id],can=required||g.energy>=jobCost();
 const body=(preview?progressCard():'')+field(place)+`<div class="spread">${label(places[place]+'・'+tests[type])}${done?label('評価 '+done.rank,'good'):money('最大 '+reward(id).toLocaleString())}</div>
 <p>${desc}</p><div class="flex">目安 ${[a,b].map(k=>stat(k,' '+effective(k)+' / '+goals(id))).join('')}</div>`;
 if(done||preview)return show('goal',name,body+(done?`<div class="note">準備 ${done.base}点 ＋ 実技 ${done.mini+done.extra}点 ＝ ${done.score}点</div>`:avatar('残り'+(8-g.t)+'回行動すると月末の仕事だ。能力が目安に届いていなくても挑戦できるぞ。月末は体力の消費もないよ。'))+btn(done?'完了一覧に戻る':'研修を選ぶ',done?'work:1':'learn'),1);
 const base=prep(id,p);
 show('plan',(main?'月末 ｜ ':'')+name,body+
 `<div class="cards"><h3>どう進める？</h3>${tabs(['バランス',stats[a]+'重視',stats[b]+'重視'],'plan',p)}
 <div class="note"><div class="spread"><b>準備 ${base}点</b>${label('最高評価 '+grade(base+35+has(2,4)*10),'tip')}</div>${p?'重視した能力を75%、もう一方を25%使います。':'2つの能力を半分ずつ使います。'} 実技は最大${35+has(2,4)*10}点。合計60点でB、82点でA、100点でS。</div></div>`+
 (can?`<div class="line">${btn('先輩に任せる<br><small>実技 '+helpScore()+'点</small>','deleg','plain')}${btn('実技に挑戦<br><small>'+(main?'体力消費なし':'1行動・体力 −'+jobCost())+'</small>','start','orange')}</div>`+(main?'':'<p class="muted">先輩に任せる場合も1行動と同じ体力を使います。</p>'):btn('体力が足りません。休む','rest')),
 1,!main);
}
function episode(){
 const [title,desc,a,b]=episodes[g.m],photo=g.m%3===0;
 show('episode',title,(photo?`<img class="heroPic" src="art/season${g.m/3}.webp" alt="${seasonalText[g.m/3]}">`:'')+avatar(desc)+`<div class="cards">${[a,b].map(([answer,k],i)=>fullCard(`<div class="spread"><b>${answer}</b>${stat(k,' ＋5')}</div>`,'choice:'+i)).join('')}</div>${label('今月の出来事・行動消費なし','good')}`,5,false)
}
function showResult(){
 const j=g.just;
 const src=j.diffs.includes('仕事着を獲得！')?suitPic():j.rank?(j.rank==='C'?'face2':'face0'):j.icon===2?'aoi':'face0';
 const next=j.finalJob&&cupChapters[g.m]?ctext(scenes[cupChapters[g.m]]):j.finalJob?(g.m===11?'一年を振り返る':months(g.m+1)+'月へ'):g.t===8?'月末の仕事へ':g.t===4&&!j.episode?'今月の出来事へ':'工房に戻る';
 show('result',j.title,`<div class="banner" style="--scene:url(art/${j.rank?'place'+j.place:'shop'}.webp)"><img src="art/${src}.webp" alt="">${j.rank?'<span class="grade">'+j.rank+'</span>':''}</div>
 ${j.rank?'<div class="line">'+label('準備 '+j.base+' ＋ 実技 '+j.mini+(j.extra?' ＋ 特技 '+j.extra:'')+' ＝ '+j.score+'点','tip')+'</div>':''}
 <p class="${j.rank?'':'center'}">${j.copy}</p><div class="line">${j.diffs.map(t=>label(t,t.includes('Lv.')?'tip':t.includes('-')?'warning':'good')).join('')}</div>
 ${j.photo!=null?label('写真「'+seasonalText[j.photo]+'」を手帳に追加！'):''}
 ${j.awards.length?'<div class="note">'+ico('star','#ffad15')+' 実績「'+j.awards.join('」「')+'」 ＋'+j.awards.length*50+'コイン</div>':''}
 ${btn(next,'advance','orange')}`,j.rank?1:j.episode?5:j.icon,false)
}

function skills(i=0){
 show('skill','スキルを覚える',`<div class="spread"><h3>スキルポイント</h3>${label('残り '+g.sp+' SP','tip')}</div>`+
 tabs(stats,'skill',i)+`<div class="cards">${talent[i].map(([title,copy],k)=>{
 const lock=g.skills[i]<k,got=g.skills[i]>k,cost=spCosts[k];
 return fullCard(`<div class="spread"><div class="flex"><span class="bigIcon" style="--c:${colors[i]}">${lock?ico('lock'):symbol(i)}</span>${title}</div>${label(got?'習得済み':cost+' SP',got?'good':'tip')}</div><div class="sub">${copy}</div>`,'study:'+i,got||lock||cost>g.sp,got?'selected':'');
 }).join('')}</div><div class="sub">上から順に習得できます。レベルアップで1 SP、月末A評価以上でさらに1 SP。習得に行動は使いません。</div>`,3)
}
function storeView(){
 show('shop','工房の売店',`<div class="spread"><h3>持っているコイン</h3>${money(g.coin)}</div>`+
 fullCard(`<div class="spread"><h3>回復ドリンク</h3>${money(price(180))}</div><div class="flex">${label('体力 ＋30','good')}${g.drank?'今週は使用済み':g.energy===100?'体力満タン':'買ってすぐ使う・週1本'}</div>`,'drink',g.drank||g.energy===100||g.coin<price(180))+
 `<h3>装備を更新する</h3><div class="cards twos">${toolsForSale.map((items,i)=>{
 const l=g.gear[i],max=l===3,p=price(prices[l]);
 return fullCard(`<div class="spread">${stat(i)}${max?label('最強','tip'):money(p)}</div><b>${items[Math.min(l,2)]}</b><div class="sub">${l?'装備中　'+items[l-1]:'装備なし'}</div><div class="flex">${label('補正 ＋'+bonus[l]+(max?'':' から ＋'+bonus[l+1]+'へ'),'good')}</div>`,'buy:'+i,max||g.coin<p)
 }).join('')}</div><p class="sub">購入すると自動で装備します。能力値は装備の補正込みです。買い物に行動は使いません。</p>`,4);
}
function diary(k=0){
 let body='';
 if(k===0)body=`<div class="card">${progressCard()}</div><div class="note"><div class="spread"><h3>${esc(g.name)} の一年</h3>${label(g.run+'周目','tip')}</div>月末の仕事 ${g.main.length} / 12　町の依頼 ${gotJobs()} / 24<br>研修 ${g.training.reduce((a,b)=>a+b,0)}回　休み ${g.rests}回　S評価連続 ${g.best}回</div>
 <div class="cards">${story.map(([title,place,a,b,,,text],m)=>{
 let r=g.main[m];
 return `<details><summary>${months(m)}月　${m<=g.m?title:'？？？'}　${r?label(r.rank+'・'+r.score+'点','tip'):m===g.m?label('進行中'):ico('lock')}</summary><p>${r?text:m===g.m?story[m][5]:'この月に進むと解放されます。'}</p>${m<=g.m?'<div class="flex">'+stat(a,' '+target(m))+stat(b,' '+target(m))+'</div>':''}</details>`
 }).join('')}</div>`;
 if(k===1)body=`<div class="cards twos">${seasonalText.map((s,i)=>fullCard(g.choices.length>i*3?`<img class="photo" src="art/season${i}.webp" alt=""><b>${s}</b>`:`<div class="note center">${ico('lock')} ${seasons[i]}の写真</div>`,'photo:'+i,g.choices.length<=i*3)).join('')}</div><div class="muted">4月・7月・10月・1月の出来事で写真が増えます。</div>`+g.choices.map((n,i)=>`<details><summary>${months(i)}月　${episodes[i][0]}</summary><p>${episodes[i][1]}</p><b>${episodes[i][n+2][0]}</b><p>${episodes[i][n+2][2]}</p></details>`).join('');
 if(k===2)body=`<div class="spread"><h3>獲得した実績 ${g.awards.length} / ${badges.length}</h3>${money('各50')}</div><div class="cards twos">${badges.map(([t,d],i)=>`<div class="card ${g.awards.includes(i)?'selected':''}"><b>${g.awards.includes(i)?ico('star','#ffad1b'):ico('lock','#9aaebd')} ${t}</b><div class="sub">${d}</div></div>`).join('')}</div>`;
 if(k===3)body=g.log.length?g.log.map((j,i)=>`<details ${i===0?'open':''}><summary><small>${j.date}</small>　${j.title} ${j.rank?'・'+j.rank:''}</summary><p>${j.copy}</p><div class="flex">${j.diffs.map(x=>label(x)).join('')}</div></details>`).join(''):'<div class="note">最初の行動を選ぶと、ここに日誌が残ります。</div>';
 if(k===4)body=journey()+`<h3>見つけた結末　${unlockedEndings(rememberRun()).length} / 6</h3>${endings.map(([t,d,c],i)=>`<div class="card"><b>${unlockedEndings(rememberRun()).includes(i)?ico('star','#ffad10')+' '+t:ico('lock')+' ？？？'}</b><div class="sub">${c}</div>${unlockedEndings(rememberRun()).includes(i)?d:''}</div>`).join('')}<p class="muted">月末の仕事でB以上が6回あれば、最高の能力と140以上の能力に応じた進路を選べます。特別な条件を満たすと、自分の工事店を目指す道も開きます。進路を選ぶ前にセーブしておこう。</p>${g.history.slice().reverse().map(h=>`<div class="note">${h.run}周目　${endings[h.ending][0]}　${h.points}点<br>Lv.${h.lv}　月末S ${h.perfect}回　町の依頼 ${h.side}件</div>`).join('')}`;
 show('diary','成長手帳',btn(bilingual('称号・自己ランキング','Titles & high scores'),'records','orange')+tabs(['年間記録','思い出','実績','日誌','結末'],'diary',k)+body+(g.phase==='end'?btn('一年のまとめに戻る','end'):''),5,g.phase!=='end')
}
function photo(i){
 show('photo',seasonalText[i],`<img class="photo" alt="${seasonalText[i]}" src="art/season${i}.webp">${btn('写真一覧へ','diary:1','plain')}`,5,g.phase!=='end');
}
function end(){
 const [title,copy]=endings[g.ending];
 show('end','一年のまとめ',cupSummary()+`<div class="center"><b class="stamp">${g.run}周目　全12章クリア</b><h2>${title}</h2></div>
 <img class="heroPic" src="art/season3.webp" alt="雪の日の駅前"><p>${copy}</p>
 <div class="note center"><h3>${esc(g.name)}　Lv.${g.lv}　${scoreYear().toLocaleString()} 点</h3>月末S ${perfect()}回　町の依頼 ${gotJobs()}件　実績 ${g.awards.length}個</div>
 <div class="line">${total().map((n,i)=>stat(i,' '+n)).join('')}</div>
 <div class="award-strip">${ico('star','#ef9a00')} ${bilingual('クリア称号','Titles earned')}<br>${runTitles()}</div>
 ${scoreParts()}${btn(bilingual('称号と自己ランキングを見る','Titles & high scores'),'records:1','plain')}
 <div class="line">${btn('手帳を見る','diary:4','plain')}${btn('次の春へ','nextRun','orange')}</div>${btn(bi('この一年をセーブ・別の記録をロード','Save this year or load another path'),'slots','plain')}`,3,false);
}
function help(){
 const info=rookieGuide.steps.map(([title,body],index)=>
   '<div class="card"><h3>'+(index+1)+'　'+ctext(title)+'</h3><p>'+ctext(body)+'</p></div>').join('');
 show('help','遊び方',
 '<div class="note">'+ctext(rookieGuide.purpose)+'</div><p>'+ctext(rookieGuide.firstMove)+'</p>'+
 btn(ctext(rookieGuide.label),'tour','orange')+
 '<div class="cards">'+info+'</div>'+
 '<p>'+ctext(rookieGuide.saves)+'</p><p>'+ctext(rookieGuide.replay)+'</p>'+
 `<details><summary>${bi('仕事・スキル・保存のヒント','Job, skill and save tips')}</summary><div class="cards">
 <div class="card"><h3>今月の目標</h3>目標カードの数字は、月末に必要な能力の目安です。カードを押すと現在値と見比べられます。能力のバーは最大値に合わせて目盛りが変わります。</div>
 <div class="card"><h3>現場に挑戦する</h3>町の仕事は毎月2件ずつ増えます。得意な能力を重視すると準備点が上がります。実技を先輩に任せることもできます。C評価でも報酬がもらえ、物語は進みます。月末は体力が30回復します。</div>
 <div class="card"><h3>自分だけの得意分野</h3>経験値をためてレベルアップし、SPでスキルを習得。コインを使って売店で装備をそろえよう。レベル8と18で新しい仕事着が届きます。設定で着替えられます。</div>
 <div class="card"><h3>記録を残す</h3>進行はこのブラウザに自動保存されます。別の育て方も試したいときは設定から10個の保存枠も使えます。ブラウザのデータを削除すると記録は消えます。</div>
 <p class="muted">電気コントロールの創作ゲームです。実技は架空のパズルで、現実の工事手順や資格試験とは異なります。</p></div></details>${btn('工房へ','close')}`,5)
}
function settings(){
 show('settings','設定・遊び方',`${languages()}<div class="twocol">${btn(ctext(rookieGuide.label),'tour','orange')}${btn('遊び方を読む','help','plain')}</div>${btn(bi('全国大会を体験','Try nationals'),'demo','plain')}${btn(bilingual('最初の説明をもう一度','Replay the introduction'),'welcome','plain')}<div class="note">${storageOK?'このブラウザに自動保存中　'+stamp():'保存領域にアクセスできません。開いている間だけ遊べます。'}</div>
 ${btn('仕事着を選ぶ','wardrobe','plain')}${btn('セーブ・ロード','slots','plain')}
 <h3>主人公の名前</h3><div class="flex"><input id="rename" aria-label="主人公の名前" value="${esc(g.name)}" maxlength="8">${btn('変更','rename','plain')}</div>
 <div class="line">${btn('音 '+(options.on?'ON':'OFF'),'sound','plain')}${btn('BGM '+(options.music?'ON':'OFF'),'music','plain')}</div>
 ${controlsAudio()}<p class="muted">BGMは音がONのときに流れます。</p>${btn('最初から始める','reset','danger')}`)
}
function slots(){
 if(g.demo)return;
 slotPanel();
}
function confirmView(title,msg,cmd,cancel){
 show('confirm',title,'<p>'+msg+'</p><div class="line">'+btn('やめる',cancel,'plain')+btn('決定',cmd,'orange')+'</div>',-1,false);
}
function changed(view,text){
 const news=award();save();home();view();say(text+(news.length?'　実績「'+news.join('」「')+'」獲得！':''))
}
function dispatch(cmd){
 const [fn,idx]=cmd.split(':'),i=Number(idx||0);
 if(mini&&fn!=='sound'){miniClick(fn,i);return}
 switch(fn){
 case 'watch':watchPaused=!watchPaused;festivalView();break;
 case 'demo':startDemo();break;
 case 'exitDemo':stopDemo();break;
 case 'cupPick':
   if(g.demo&&g.cup.scene==='letter'){demoFinish();break}
   if(g.cup.scene==='march')watchPaused=false;cupChoose(i);showPhase();if(g.cup.scene==='conclusion'||g.phase==='end')fanfare();break;
 case 'cupManual':takeCupTurn(true);break;
 case 'cupAuto':takeCupTurn(false);break;
 case 'slotReturn':if(!read('welcome')&&g.m===0&&g.t===0&&g.phase==='home')welcome();else showPhase();break;
 case 'close':close();break;
 case 'guidedStart':case 'enter':case 'tour':{
   if(g.phase!=='home'||g.demo||mini)break;
   if(fn!=='tour')save('welcome',true);
   closable=true;close();
   if(fn!=='enter')workshopTour.start();
   break;
 }
 case 'welcome':welcome(true);break;
 case 'records':records(i);break;
 case 'language':chooseLocale(idx);break;
 case 'talk':talkNum++;$('#speech').innerHTML=g.energy<22?'休むか、売店でドリンクを<br>買いましょう…！':voice[(g.m+g.t+talkNum)%voice.length];$('#actor').animate([{translate:'0 0'},{translate:'0 -11px'},{translate:'0 0'}],{duration:310});break;
 case 'sound':case 'music':
  if(fn==='sound')options.on=!options.on;else options.music=!options.music;
  save('audio',options);unlock();tune();play(740);home();if(screen==='settings')settings();else if(modal.open&&$('.audioSwitch'))$('.audioSwitch').outerHTML=soundButton();break;
 case 'settings':settings();break;
 case 'wardrobe':wardrobe();break;
 case 'suit':if(g.lv>=[1,8,18][i]){g.suit=i;changed(wardrobe,'仕事着を変更しました')}break;
 case 'practice':subtab=i;practiceMenu();break;
 case 'try':startMini(i);break;
 case 'help':help();break;
 case 'rename':{
   const name=$('#rename').value.trim();if(!name)return say('名前を入力してください');
   g.name=name;changed(settings,'名前を変更しました');break;
 }
 case 'learn':trainView();break;
 case 'train':learn(i);play(659);showPhase();break;
 case 'rest':restView();break;
 case 'recover':rest(i);play(660);showPhase();break;
 case 'work':workView(i);break;
 case 'job':jobView(i);break;
 case 'goal':jobView(-1);break;
 case 'plan':{const y=modal.scrollTop;jobView(pendingId,pendingId<0,i);modal.scrollTop=y;break}
 case 'deleg':confirmView('先輩に任せますか？','実技は'+helpScore()+'点で、評価は'+grade(prep(pendingId,plan)+helpScore())+'です。'+(pendingId<0?'月末の仕事を完了します。':'1行動と体力'+jobCost()+'を使います。'),'delegate','backJob');break;
 case 'backJob':jobView(pendingId,pendingId<0,plan);break;
 case 'delegate':finish(pendingId,plan,helpScore());showPhase();break;
 case 'start':startMini();break;
 case 'skill':skills(i);break;
 case 'study':if(study(i)){fanfare();changed(()=>skills(i),talent[i][g.skills[i]-1][0]+'を覚えました！')}break;
 case 'shop':storeView();break;
 case 'buy':if(equip(i)){play(820);changed(storeView,'装備を更新しました！')}break;
 case 'drink':if(drink())changed(storeView,'体力を回復しました！');break;
 case 'diary':diary(i);break;
 case 'photo':photo(i);break;
 case 'choice':choose(i);showPhase();break;
 case 'advance':advance();if(g.phase==='end')fanfare();showPhase();break;
 case 'slots':if(screen==='festival'&&canWatch(g.cup?.contest))watchPaused=true;slots();break;
 case 'save':if(read(i))confirmView('保存枠 '+i+' に上書き',checkpointText(read(i))+'<br>↓<br>'+checkpointText(g)+'<br>'+bi('この枠を上書きすると、以前の記録には戻せません。','Overwrite this slot? The previous save will be lost.'),'write:'+i,'slots');else dispatch('write:'+i);break;
 case 'write':{const ok=save(i,{...g,savedAt:Date.now()});slots();$('[data-do="load:'+i+'"]')?.closest?.('.slotCard')?.scrollIntoView({block:'center'});say(ok?'保存しました':'保存できませんでした');break}
 case 'load':confirmView('保存枠 '+i+' をロード',bi('現在の自動保存がこの記録に戻ります。手動の10枠と、見つけた結末・称号は残ります。','This replaces the autosave. All ten manual saves, endings and titles stay intact.'),'read:'+i,'slots');break;
 case 'read':{const d=read(i);if(d?.version===1){watchPaused=true;g=d;if(!g.runID)g.runID=newYear().runID;save('welcome',true);rememberRun();showPhase()}else{slots();say('読み込めませんでした')}break}
 case 'reset':confirmView('最初から始める','現在の自動保存と周回履歴をリセットします。手動の保存枠と称号・自己記録は残ります。','clear','settings');break;
 case 'clear':g=newYear();showPhase();break;
 case 'end':end();break;
 case 'nextRun':confirmView('次の春へ','結末と周回記録を引き継ぎ、所持金1,000コインで始めます。今の手帳を残すには、先に保存枠へセーブしてください。','again','end');break;
 case 'again':g=newYear(g);showPhase();break;
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]');
 if(!b||b.disabled)return;
 if(b.dataset.do!=='sound'){unlock();play(480,.023,.085)}dispatch(b.dataset.do)
});
const auto=read('auto');if(auto?.version===1){g=auto;if(!g.runID)g.runID=newYear().runID}
rememberRun();
$('#motes').innerHTML=range(16).map(i=>`<i style="left:${(i*31)%100}%;animation-delay:-${i*1.8}s;animation-duration:${10+i%7}s"></i>`).join('');
showPhase();
if(!read('welcome')&&g.phase==='home'&&g.m===0&&g.t===0&&g.run===1)welcome();
else if(!read('welcome'))save('welcome',true);
if(!storageOK)say('このブラウザでは記録を保存できません');

function wardrobe(){
 show('wardrobe','仕事着を選ぶ',`<p class="note">レベルに合わせて工房の仕事着が増えます。能力は変わりません。</p><div class="clothes">
 ${['新人の作業着','青のつなぎ','金のマイスター'].map((title,i)=>{
 let lv=[1,8,18][i],lock=lv>g.lv,selected=(g.suit||0)===i;
 return fullCard(`<img src="art/${['aoi','suit0','suit1'][i]}.webp" alt=""><b>${title}</b>${label(lock?'Lv.'+lv+' で解放':selected?'着用中':'着替える',selected?'tip':'')}`,'suit:'+i,lock,selected?'selected':'')
 }).join('')}</div>${btn('工房へ','close','orange')}`,4)
}
function practiceMenu(){
 show('practice','実技の練習',`<div class="note">行動と体力を使わず、実技を何度でも練習できます。経験値や報酬は入りません。</div>
 <h3>難度を選ぶ</h3>${tabs(['春','夏','秋','冬'],'practice',subtab)}
 <div class="cards twos">${tests.map((txt,k)=>fullCard(`<div class="spread"><span class="bigIcon" style="--c:${colors[k]}">${symbol(k)}</span>${label('難度 '+(subtab+1))}</div><b>${txt}</b>${label('自己ベスト '+(g.practice?.[subtab*4+k]||0)+' / 35','tip')}`,'try:'+k)).join('')}</div>
 ${btn('町の仕事に戻る','work','plain')}`,1)
}
