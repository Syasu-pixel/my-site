"use strict";
const rand=n=>Math.floor(Math.random()*n);
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const rotate=mask=>((mask<<1)&15)|(mask>>3);
function powered(board,n){
 const set=new Set(),q=board[0]&8?[0]:[];
 while(q.length){
  const i=q.shift();if(set.has(i))continue;set.add(i);
  const dirs=[i-n,i+1,i+n,i-1];
  for(let d=0;d<4;d++){
   const j=dirs[d];
   if((d===1&&i%n===n-1)||(d===3&&i%n===0)||!board[j])continue;
   if(board[i]&(1<<d)&&board[j]&(1<<((d+2)%4)))q.push(j);
  }
 }
 return set;
}
function litUp(board,n){
 return Boolean((board.at(-1)&2)&&powered(board,n).has(n*n-1));
}
function route(n){
 const solution=range(n*n).map(()=>rand(2)?3:5),path=[0];let i=0,input=8;
 while(i<n*n-1){
  const right=i%n!==n-1&&(i>=n*(n-1)||rand(2));
  solution[i]=input|(right?2:4);
  i+=right?1:n;input=right?8:1;path.push(i);
 }
 solution[i]=input|2;
 let board=solution.map(m=>{for(let k=rand(4);k>0;k--)m=rotate(m);return m});
 if(litUp(board,n))board[0]=board[0]===10?5:3;
 return {path,solution,board,n}
}
function startMini(practice=null){
 const type=practice===null?contract(pendingId)[4]:practice,d=practice===null?difficulty(pendingId):subtab;
 mini={type,d,practice,pts:35,hits:0,round:0,busy:false};
 if(type===0){Object.assign(mini,route([3,3,4,5][d]));renderRoute()}
 if(type===1){
  mini.seq=range(3+d).map(()=>rand(4));mini.at=0;
  showMini('光った順に数字を押そう。同じ数字が続くこともあります。',`<div class="gameboard" style="--n:2">${range(4).map(i=>`<button data-do="key:${i}" style="font-size:2rem;aspect-ratio:1.42" disabled>${i+1}</button>`).join('')}</div><div class="center" id="info">全部で ${mini.seq.length} 音</div>${btn('点灯スタート','listen')}`)
 }
 if(type===2)renderOdd();
 if(type===3)meter();
}
function showMini(note,content){
 show('mini',tests[mini.type],`<div class="spread">${label('難度 '+(mini.d+1)+' / 4')}${label('実技 最大35点','tip')}</div><p>${note}</p>${content}<div class="line">${g.phase==='cup'?btn(bilingual('操作を本人に任せる','Let your rookie finish'),'cupSkip','plain'):mini.practice!==null?btn('練習をやめる','stopPractice','plain'):btn('先輩に任せる（'+helpScore()+'点）','skip','plain')}</div>`,1,false)
}
function renderRoute(){
 const {board,n,pts}=mini,set=powered(board,n);
 const tiles=board.map((mask,i)=>{
  let active=set.has(i);
  let lines=range(4).map(d=>mask&(1<<d)?'M25 25L'+['25 0','50 25','25 50','0 25'][d]:'').join('');
  return `<button class="cable ${active?'power':''}" data-do="turn:${i}" aria-label="${Math.floor(i/n)+1}行${i%n+1}列目を回す"><svg viewBox="0 0 50 50"><path d="${lines}" stroke="#102f4a" stroke-width="12" fill="none"/><path d="${lines}" stroke="${active?'#ffdb36':'#b5d1e4'}" stroke-width="7" fill="none"/><circle cx="25" cy="25" r="5" fill="${active?'#fff382':'#e9efff'}"/>${i===0?'<circle cx="1" cy="25" r="6" fill="#ffb614"/>':i===n*n-1?'<circle cx="49" cy="25" r="6" fill="#9df454"/>':''}</svg></button>`
 }).join('');
 const y=screen==='mini'?modal.scrollTop:0;
 showMini('マスを押すと線が回転。左上の左端から、右下の右端まで光をつなごう。すべての線を使う必要はありません。',`<div class="minihead"><span class="stamp">左上から開始</span>${label('現在 '+pts+'点','tip')}</div><div class="gameboard" style="--n:${n}">${tiles}</div>${btn('ヒントで1マス直す（−3点）','hint','plain')}`);
 modal.scrollTop=y
}
function renderOdd(){
 const m=mini,n=3+(m.d>0)+(m.d>2);
 const pairs=[['B8','88'],['Q0','O0'],['E3','F3'],['17','I7'],['62','G2'],['3S','35'],['U8','V8'],['6G','6C'],['DP','OP'],['8B','BB']];
 const pair=pairs[(rand(3)+m.round*3)%pairs.length];
 const prefix=m.d>=2?['A','2','K'][m.round]:'';
 m.odd=rand(n*n);
 showMini('1枚だけ違うラベルを選ぼう。全3問、押し間違えると4点減点です。',`<div class="spread">${label('第 '+(m.round+1)+' 問') }<span class="label tip" id="pts">現在 ${m.pts}点</span></div><div class="gameboard" style="--n:${n}">${range(n*n).map(i=>`<button style="font:900 clamp(16px,5vw,25px) monospace;aspect-ratio:1.22" data-do="odd:${i}">${prefix+pair[+(i===m.odd)]}</button>`).join('')}</div>`)
}
function meter(){
 const m=mini;m.width=30-4*m.d;m.zone=10+rand(80-m.width);m.pos=0;
 showMini('赤い針が緑のしま模様に重なったら「ストップ」。3回の合計で評価します。',`<div class="spread">${label((m.round+1)+' / 3 回目')}${label('成功 '+m.hits+'回','good')}</div><div style="padding:26px 5px"><div class="meter"><div class="zone" style="left:${m.zone}%;width:${m.width}%"></div><div class="needle"></div></div></div>${btn('スタート','move','orange')}<div class="center" id="info">スタートを押すと針が動きます</div>`);
}
function completeMini(pts){
 const m=mini;cancelAnimationFrame(m.animation);
 mini=null;
 if(m.cup){submitCup(pts,!!m.handoff);if(pts>=30)fanfare();showPhase();return}
 if(m.practice!==null){
   const idx=m.d*4+m.type;
   if(!g.practice)g.practice={};
   g.practice[idx]=Math.max(g.practice[idx]||0,pts);save();
   if(pts>=30)fanfare();
   show('practiced','練習結果',avatar(pts===35?'満点だね。次は現場で試してみよう！':'コツが分かってきたかな。何度でも挑戦できるよ。')+'<h2 class="center">'+tests[m.type]+'　'+pts+'点</h2>'+label('自己ベスト '+g.practice[idx]+' / 35','tip')+btn('もう一度','try:'+m.type,'orange')+btn('実技の練習へ','practice:'+m.d,'plain'),1);
   return;
 }
 finish(pendingId,plan,pts);
 if(pts>=30)fanfare();else play(570);
 showPhase();
}
async function listen(m){
 if(m.busy)return;m.busy=true;m.at=0;
 const b=$('[data-do="listen"]'),tiles=Array.from(modal.querySelectorAll('.gameboard button'));
 b.disabled=true;tiles.forEach(x=>x.disabled=true);
 $('#info').textContent='よく見て覚えよう';
 await delay(400);
 for(const val of m.seq){
  if(m!==mini||m.stop)return;
  play([392,494,587,784][val],.08,.34);tiles[val].classList.add('lit');
  await delay(470-m.d*40);tiles[val].classList.remove('lit');await delay(210)
 }
 if(m!==mini||m.stop)return;
 b.disabled=false;b.textContent='もう一度見る（−3点）';tiles.forEach(x=>x.disabled=false);
 $('#info').textContent='覚えた順に押そう　0 / '+m.seq.length;
 m.busy=false;m.ready=true;
}
function miniClick(fn,i){
 const m=mini;if(!m)return;
 if(fn==='cupSkip'&&m.cup&&!m.finished){m.stop=true;m.handoff=true;return completeMini(cupAuto())}
 if(fn==='stopPractice'){m.stop=true;cancelAnimationFrame(m.animation);mini=null;practiceMenu();return}
 if(fn==='skip'){
  if(m.finished)return;
  if(!m.ask){m.ask=true;$('[data-do="skip"]').textContent='もう一度押すと先輩に交代';return}
  m.stop=true;return completeMini(helpScore());
 }
 if(m.ask){m.ask=false;const b=$('[data-do="skip"]');if(b)b.textContent='先輩に任せる（'+helpScore()+'点）'}
 if(m.busy||m.finished)return;
 const penalty=n=>{m.pts=Math.max(m.practice===null?helpScore():0,m.pts-n)};
 if(fn==='turn'||fn==='hint'){
  if(fn==='hint'){
   const j=m.path.find(j=>m.board[j]!==m.solution[j]);
   if(j===undefined)return;
   m.board[j]=m.solution[j];penalty(3)
  }else m.board[i]=rotate(m.board[i]);
  renderRoute();
  if(litUp(m.board,m.n)){
   m.finished=true;say('光がつながった！');
   setTimeout(()=>{if(mini===m)completeMini(m.pts)},620)
  }
 }
 if(fn==='listen'){if(m.ready)penalty(3);listen(m)}
 if(fn==='key'&&m.ready){
  const b=$('[data-do="key:'+i+'"]');
  play([392,494,587,784][i],.08,.25);b.classList.add('lit');setTimeout(()=>b.classList.remove('lit'),180);
  if(i===m.seq[m.at]){
   m.at++;if(m.at===m.seq.length)return completeMini(m.pts);
   $('#info').textContent='正解！　'+m.at+' / '+m.seq.length+'　現在 '+m.pts+'点';
  }else{penalty(4);$('#info').textContent='惜しい！ 同じところから続けよう　'+m.pts+'点'}
 }
 if(fn==='odd'){
  if(i===m.odd){
   m.round++;if(m.round===3)return completeMini(m.pts);
   play(784);renderOdd()
  }else{penalty(4);const t=$('[data-do="odd:'+i+'"]');t.disabled=true;t.style.background='#ffd9ce';$('#pts').textContent='現在 '+m.pts+'点'}
 }
 if(fn==='move'){
  const b=$('[data-do="move"]');b.dataset.do='stop';b.textContent='ストップ';$('#info').textContent='緑のゾーンをねらおう！';
  const start=performance.now(),needle=$('.needle');
  function animate(now){
   if(mini!==m)return;
   m.pos=100-Math.abs(((now-start)/(12.8-1.45*m.d))%200-100);
   needle.style.left=m.pos+'%';m.animation=requestAnimationFrame(animate)
  }
  m.animation=requestAnimationFrame(animate)
 }
 if(fn==='stop'){
  m.busy=true;cancelAnimationFrame(m.animation);
  const ok=m.pos>=m.zone&&m.pos<=m.zone+m.width;m.hits+=+ok;m.round++;
  play(ok?880:220);$('#info').textContent=ok?'ぴったり！':'惜しい！';$('[data-do="stop"]').disabled=true;
  setTimeout(()=>{if(m!==mini)return;m.busy=false;if(m.round===3)completeMini(Math.max(m.practice===null?helpScore():0,[12,19,27,35][m.hits]));else meter()},720);
 }
}
