"use strict";
const arena=()=>'<img class="arena" src="art/arena.webp" alt="">';
const sceneDate=()=>bi(months(g.m)+'月・月末',monthNames[months(g.m)-1]+' · Month end');
const prelimName=q=>q.kind==='district'?ctext(scenes.qualify):q.kind==='wildcard'?bi('再選抜','Playoff'):bi('全国決勝','Nationals');
const portrait=id=>'<span class="portrait p'+id+'" aria-hidden="true"></span>';
const heroName=()=>bi(esc(g.name),esc(enName(g.name)));
function meet(id,copy){
 const r=rivals[id];
 return '<div class="partner">'+portrait(id)+'<div><small>'+ctext(r.company)+'</small><b>'+cname(id)+'</b><p>'+copy+'</p></div></div>'
}
const decision=(i,copy,desc='')=>'<button class="decision" data-do="cupPick:'+i+'"><b>'+copy+'</b><small>'+desc+'</small></button>';
const goCup=(ja,en)=>btn(bi(ja,en),'cupPick:0','orange');
const pitch=(ja,en)=>'<p>'+bi(ja,en)+'</p>';
const bondUp=()=>bi('絆 ＋1','Bond +1');
function choiceStory(){
 const c=g.cup,id=c.partner,r=rivals[id],weakest=total().indexOf(Math.min(...total()));
 switch(c.scene){
 case 'promise':case 'late':
  return pitch('他社の新人が集まる研修会。先輩が、三月の全国大会のポスターを指さした。「来年じゃ出られない。一年目の今だけだぞ」','At a joint workshop, your mentor points to a poster for the March nationals. “You only get one shot. It’s for first-years.”')+
   '<h3>'+bi('誰と「全国で会おう」と約束する？','Who will you promise to meet at nationals?')+'</h3>'+
   '<div class="roster">'+rivals.map((p,i)=>'<button data-do="cupPick:'+i+'">'+portrait(i)+'<div><small>'+ctext(p.company)+'</small><br><b>'+cname(i)+'</b> '+stat(p.skill)+'<p>'+ctext(p.invite)+'</p></div></button>').join('')+'</div>'+
   '<small class="startTip">'+bi('選んだ相手と練習を重ねます。決勝では三人ともライバルです。','Train with your pick. All three will be rivals in the finals.')+'</small>';
 case 'test':
  return pitch('社内テストの課題は自分で決める。机の上に、研修会で交換した連絡先と、先輩が残した付箋。「何を持ち帰りたい？」','You choose your own June test. Beside your new friend’s number is a note from your mentor. “What do you want to take home today?”')+
    meet(id,bi('「うちの得意課題、そっちでもやってみない？　あとで答え合わせしようよ」','“Try our strongest event, too. We can compare results!”'))+
    decision(0,bi('同じ課題に挑む','Take the same test'),stat(r.skill,' +5')+' '+bondUp())+
    decision(1,bi('先輩の別課題に挑む','Try your mentor’s other test'),stat(r.weak,' +5'));
 case 'summer':
  return pitch('合同練習、終了まであと十分。使える練習台は残り一つだ。','Ten minutes of joint practice left. Only one station is still open.')+
   meet(id,ctext(r.issue))+decision(0,ctext(r.share),stat(r.weak,' +6')+' '+bondUp())+decision(1,ctext(r.alone),stat(r.skill,' +6'));
 case 'qualify':
  return pitch('地区ごとに競う予選の日。先輩が二枚の申込書を差し出した。「選べるのは片方だけだ。練習の成果、見せてくれ」','It’s regional qualifier day. Your mentor holds out two entry forms. “One track only. Show me what you’ve learned.”')+
   meet(id,c.helped==null?bi('「こっちは別会場。終わったら連絡するよ」','“I’m at a different venue. I’ll call after.”'):ctext(c.helped?r.reply:r.solo))+
   '<div class="note">'+bi('2種目で合計137点以上なら全国へ。届かなくても2月にもう一度、挑戦できます。','Score 137 across two events to qualify. Miss the cut and you’ll have another chance in February.')+'</div>'+
   [[0,1],[2,3]].map(([a,b],i)=>decision(i,i?bi('観察と合図','Spotting & timing'):bi('配線と記憶','Routing & memory'),stat(a,' '+effective(a))+' '+stat(b,' '+effective(b)))).join('');
 case 'winter':
  return pitch('合宿の夜。窓の外で雪が降り始めた。向かいの席に、見慣れた道具が置かれる。','Snow begins to fall outside the training lodge. A familiar object lands on the desk across from you.')+
   meet(id,c.regional===true?bi('「二人とも通過だね。決勝まで、隠し事なしでいく？」','“We both made it! No secrets until finals?”'):c.regional===false?bi('「先に全国で待ってる。一緒に予選の記録、見直さない？」','“I’ll be waiting at nationals. Shall we review the regional scores?”'):bi('「お互いの練習メモ、交換してみようよ」','“Let’s swap practice notes.”'))+
   decision(0,bi('二人のノートを交換する','Trade notebooks'),stat(r.skill,' +4')+' '+stat(r.weak,' +4')+' '+bondUp())+
   decision(1,bi('一人で苦手を練習する','Train your weakest stat alone'),stat(weakest,' +10'));
 case 'february':
  if(c.qualified)return pitch('出場者名簿に自分の名前がある。最後の練習日、どこで過ごそう。','Your name is on the roster. Where will you spend your last training day?')+
   decision(0,bi('春に入社する新人に実演する','Present to the next intake'),stat(3,' +6'))+decision(1,bi('対戦相手の公開練習を見に行く','Attend an open practice'),stat(2,' +6'));
  return pitch(c.lateTicket?'最後の出場枠をかけた特別選抜の案内が届いた。':'机の奥にしまった予選の結果表を取り出した。今日が全国への最後のチャンスだ。',c.lateTicket?'An invitation arrives for the final playoff.':'You pull the regional results out of the back of your desk. One more chance to make it.')+
   meet(id,bi('「会場に来たら、どっちを選んでも顔を見せてね」','“Whatever you decide, come find me at the arena.”'))+
   decision(0,bi('再選抜に挑む','Enter the playoff'),bi('最高と最低の能力で合計143点','Score 143 using your strongest and weakest stats'))+
   decision(1,bi('選手を支える側に回る','Support the competitors'),bi('出場を辞退し、観客席へ','Withdraw and join the stands'));
 case 'march':{
  const intro=c.second==='pass'?bi('再選抜をくぐり抜け、ぎりぎりでつかんだ出場証。','You hold the pass you won in the playoff.'):bi('胸元には、地区予選で手にした出場証。','Your regional qualifier pass is pinned to your jacket.');
  const detail=c.practice===0?bi('新人たちから「先輩、がんばれ！」とメッセージが届いた。','A message from the next intake reads “We’re rooting for you!”'):c.practice===1?bi('公開練習で見た三人の顔が、今はすぐ隣にある。','The three faces you studied in open practice are right beside you.'):bi('控室のドアを開けると、三人が待っていた。','All three rivals are waiting behind the door.');
  return arena()+'<h2>'+cupName()+'</h2><p>'+intro+detail+'</p>'+
    meet(id,c.winter===0?bi('「ノートはもう閉じよう。ここから先は、二人とも本気だよ」','“Close the notebooks. From here on, we give it everything.”'):bi('「やっと同じ舞台に立てた。勝負しよう！」','“At last, we’re on the same stage. You’re on!”'))+
    '<b>'+bi('選手13人、全5種目。どう挑む？','13 competitors, 5 events. How will you play?')+'</b>'+
    '<div class="modeGrid">'+[bi('自分で操作','Play all five'),bi('見守る','Watch'),bi('最後だけ操作','Play the final event')].map((t,i)=>btn(t,'cupPick:'+i)).join('')+'</div>'}
 case 'strategy':
  return pitch('最初の4種目は全員共通。第5種目は自分で決める。先輩が、四月から使ってきた手帳を返してくれた。','Everyone faces the same first four events. Pick your fifth. Your mentor hands back the journal you’ve kept since spring.')+
    '<div class="note">'+bi('最終種目は選んだ能力55％、全能力の平均45％で準備点が決まります。絆3以上でさらに4点、上限65点。','Final prep uses 55% of the chosen stat and 45% of your average. Bond 3+ adds 4, capped at 65.')+'</div>'+
    tests.map((name,k)=>decision(k,name,stat(k,' '+effective(k)))).join('');
 case 'sideline':
  return arena()+pitch(c.second==='watch'?'自分で選んだ応援席。三人が入場した。':'再選抜の結果は、あと一歩。先輩と並んで座ると、選手席から三人が手を振った。',c.second==='watch'?'You take the seat you chose. Your three friends step onto the floor.':'You missed the playoff cut. As you sit with your mentor, three hands wave from the floor.')+
   decision(0,bi('声がかれるまで応援する','Cheer until you’re hoarse'),bondUp())+decision(1,bi('競技を最後まで手帳に書き留める','Record every event in your journal'));
 case 'reflection':return reflectionStory();
 case 'career':return careerDesk();
 default:throw new Error('Unknown cup scene: '+c.scene);
 }
}
function reflectionStory(){
 const c=g.cup,id=c.partner,r=rivals[id];
 let scene;
 switch(g.m){
 case 0:scene=[
  ['「これ、父さんが新人のときに使った時計。三月、君と並んで押したいんだ」','“Dad used this stopwatch his first year. Let’s press ours together in March.”'],
  ['「このノート、最後のページは空けておく。全国で二人の結果を書くために」','“I’m saving the last page for our two scores at nationals.”'],
  ['「この星を上げたら、僕を見つけて。どんなに広い会場でもね」','“Look for my star, no matter how big that arena is.”']
 ][id];break;
 case 2:scene=c.focus===0?['「同じところで一秒止まってる。なんでだろうね」通話は夕飯の時間まで続いた。','“We both paused for one second at the same spot. Why?” The call lasted until dinner.']:['「その課題、あとで教えてくれる？」送ったメモに、すぐ返事が来た。','“Will you show me that exercise too?” A reply came almost at once.'];break;
 case 4:scene=c.helped?[
  ['「ついた！」レンが先に見たのは、時計じゃなくて隣の私の顔だった。','“It’s on!” Ren looked at my face before he looked at the time.'],
  ['「最後まで言えた」ミオは説明欄に、今日の日付を小さく書いた。','“I got to the end.” Mio penciled the date into the notes box.'],
  ['「僕の番もちゃんとある」ソラは紙を四つに折り、胸ポケットに入れた。','“My turn is here, too.” Sora folded the paper into his breast pocket.']
 ][id]:[
  ['「そのタイム、写真に撮っていい？」赤い時計が二つ並んだ。','“Can I take a photo of your time?” The two stopwatches sat side by side.'],
  ['二人の図面を窓に重ねた。違う道を通った二本の線が、同じ場所に着いていた。','Against the window, our two drawings took different paths to the same destination.'],
  ['私が合図を出す間、ソラは一度も口を挟まなかった。最後に両手で、大きな丸を作った。','Sora let me call every cue. At the end, he raised both arms in a big circle.']
 ][id];break;
 case 8:scene=c.winter===0?['朝、返ってきたノートの余白に「ここ、真似させて」と印が三つついていた。','In the morning my notebook came back with three stars in the margin. “Can I borrow this?”']:['食堂に戻ると、私の分のココアが残してあった。カップの下に「お疲れさま」の走り書き。','A cup of cocoa waited for me in the dining hall. Under it, a note. “You worked hard.”'];break;
 case 10:scene=c.practice===0?['ひとりが私のまねをして、小さな声で合図を出した。去年の春の私も、あんな声だった。','One rookie copied my cue in a tiny voice. I sounded just like that last spring.']:['誰もが得意な種目を繰り返している。私なら最後の一つに、何を選ぶだろう。','Everyone was polishing their specialty. What would I choose for my last event?'];break;
 }
 return (g.m===0?'<h3>'+ctext(r.token)+'</h3>':'')+(g.m<6?meet(id,ctext(scene)):avatar(ctext(scene)))+
  '<div class="note">'+ctext(c.log.at(-1).slice(1))+'</div>'+goCup(months(g.m+1)+'月へ','Continue to '+monthNames[months(g.m+1)-1]);
}

function tally(q){
 const n=q.results.length,order=Array.from({length:13},(_,i)=>i-1).sort((a,b)=>points(q,b)-points(q,a));
 const row=i=>{
  const p=points(q,i),rank=order.filter(j=>points(q,j)>p).length+1;
  const name=i<0?heroName():i<3?cname(i):ctext(fieldNames[i-3]);
  const head=i<0?'<img class="portrait" src="art/face0.webp" alt="">':i<3?portrait(i):'<span>☆</span>';
  return `<div class="cupRow ${i<0?'isMe':''}"><b>${rank}</b>${head}<span>${name}</span><div class="cupMeter"><i style="width:${p/n}%"></i></div><b>${p}</b></div>`
 };
 return '<div class="liveScores"><div class="boardHeader"><span>'+bi(n===5?'最終順位':'途中順位',n===5?'Final standings':'Live standings')+'</span><span>'+bi('累計','Total')+' · '+n+' / 5</span></div>'+
 order.filter(i=>i<3).map(row).join('')+'<details><summary>'+bi('13人全員の順位を見る','All 13 competitors')+'</summary>'+order.map(row).join('')+'</details></div>'
}
function challengeView(){
 const c=g.cup,q=c.contest,k=eventSkill(),n=q.results.length,final=q.kind==='final',prep=cupBase();
 const display='<div class="cupTask"><div><p>'+prelimName(q)+'　'+(n+1)+' / '+q.events.length+'</p><h2>'+tests[k]+'</h2>'+stat(k,' '+effective(k))+'</div><div><p>'+bi('準備点','Prep')+'</p><strong>'+prep+'<small> / 65</small></strong></div><img class="miniAoi" src="art/'+suitPic()+'.webp" alt=""></div>';
 const target=final? (n===4?bi('最後は自分で選んだ種目。先輩が客席で拳を握った。','Your chosen event. Your mentor clenches a fist in the stands.'):bi('育てた能力が準備点に。実技は最大35点です。','Training sets your prep score. Play for up to 35 more points.')):bi('合格ラインは合計'+q.cut+'点。現在 '+points(q)+'点。','Target '+q.cut+' points. You have '+points(q)+'.');
 return display+'<p>'+target+'</p>'+(final&&n?tally(q):'')+raceButtons(q,true)
}
function raceButtons(q,challenge){
 const n=q.results.length,done=n===q.events.length;
 const manual=btn(bi('自分で挑戦する','Play this event'),'cupManual','orange');
 const cheer=challenge?btn(bi('本人に任せて応援する','Cheer them on')+'　+'+cupAuto(),'cupAuto','plain'):'';
 const auto=canWatch(q);
 const run=challenge?manual+cheer:goCup(done?(q.kind==='final'?'表彰式へ':'結果を受け取る'):'次の種目へ',done?(q.kind==='final'?'Go to ceremony':'Continue'):'Next event');
 if(!auto)return run;
 return '<div class="watchStatus">'+(watchPaused?bi('進行を止めています','Paused'):bi('見守り中・自動で進みます','Watching · Auto advance'))+'</div>'+
 '<div class="line">'+btn(watchPaused?bi('見守りを再開','Resume'):bi('一時停止','Pause'),'watch','plain')+
 (challenge?btn(bi('結果を見る','Show score'),'cupAuto','orange'):run)+'</div>'+(watchPaused&&challenge?manual:'')
}

function showScores(){
 const c=g.cup,q=c.contest,n=q.results.length,done=n===q.events.length,row=q.results.at(-1),final=q.kind==='final';
 let title=prelimName(q)+'　'+n+' / '+q.events.length+'　<span>'+tests[row.skill]+'</span>';
 const note=bi('準備 '+row.base+' ＋ 実技 '+row.practical,'Prep '+row.base+' + Play '+row.practical);
 let line;
 if(final){
   const lead=standing(q),gap=Math.max(...profiles.map((_,i)=>points(q,i)))-points(q);
   line=done?bi('最終結果が出ました。','The final scores are in.'):lead===1?bi('現在1位。'+(gap===0?'同点で並んでいる！':'2位に'+(-gap)+'点差！'),gap===0?'Tied for first!':'In front by '+(-gap)+'!'):bi('現在'+lead+'位。首位まであと'+gap+'点。','Currently #'+lead+', '+gap+' behind the leader.');
 }else{
  line=bi('合計 '+points(q)+' / 200点　','Total '+points(q)+' / 200 · ')+(done?(points(q)>=q.cut?bi('全国出場決定！','Qualified!'):q.kind==='district'?bi('予選敗退。2月に再選抜へ挑戦できます。','Below the cut. Another chance in February.'):bi('再選抜敗退。三月は応援席へ。','Below the cut. Join the stands in March.')):bi('通過まであと'+(q.cut-points(q))+'点','Need '+(q.cut-points(q))+' more'));
 }
 return '<div class="cupTask"><div><h3>'+title+'</h3><p>'+note+'</p></div><strong>'+row.user+'<small>/100</small></strong></div>'+
 (final?tally(q):'')+'<div class="note">'+line+'</div>'+raceButtons(q,false)
}
let watchPaused=false,watchTimer;
function canWatch(q){
 return q?.kind==='final'&&q.results.length<q.events.length&&(g.cup.mode===1||g.cup.mode===2&&(q.results.length<4||g.cup.scene==='board'));
}
function queueWatch(){
 clearTimeout(watchTimer);
 if(screen!=='festival'||g.phase!=='cup'||!['challenge','board'].includes(g.cup.scene)||!canWatch(g.cup.contest)||document.hidden||watchPaused)return;
 const run=g,q=g.cup.contest,scene=g.cup.scene;
 watchTimer=setTimeout(()=>{
   if(g!==run||screen!=='festival'||g.cup.contest!==q||scene!==g.cup.scene||watchPaused||document.hidden)return;
   if(scene==='board'){cupChoose(0);showPhase()}else takeCupTurn(false)
 },scene==='board'?3850:2500)
}
document.addEventListener('visibilitychange',queueWatch);

function careerDesk(){
 const routes=careerOptions(),found=unlockedEndings(rememberRun());
 const tasks=[
  ['町工場で手を動かす','Take on work at the factory'],
  ['設計室で図面を引く','Join the design office'],
  ['町の設備を見守る','Watch over the town’s equipment'],
  ['仲間をまとめる役を引き受ける','Take the lead on a crew'],
  ['いつか自分の工事店を開く','Work toward opening my own shop'],
  ['先輩の隣で、もう一年学ぶ','Keep learning alongside my mentor']
 ];
 return '<h3>'+bi('手帳の最後の一行','The last line of the journal')+'</h3>'+
  avatar(routes[0]===5?bi('「今度は、どこから一緒にやってみようか」先輩が新しい手帳を一冊、机に置いた。','“Where shall we start next time?” Your mentor sets a fresh notebook on the desk.'):
    bi('「一年後、どこで仕事をしていたい？」先輩が、私の手元に鉛筆を転がした。','“Where do you want to be working a year from now?” Your mentor rolls a pencil across the desk.'))+
  (routes.length>1?'<div class="saveHint">'+bi('ここでセーブすると、同じ一年から別の進路を選び直せます。','Save now to try another career from this same year.')+'</div>':'')+
  routes.map((id,i)=>decision(i,ctext(tasks[id]),(id<4?stat(id,' '+effective(id))+' ':'')+(found.includes(id)?bi('★ 見た結末','★ Seen'):bi('未読','New')))).join('')+
  '<small class="startTip">'+bi('月末B以上 '+passed()+'回。6回以上で最高の能力と140以上の能力に応じた進路が開きます。','Monthly B or better: '+passed()+'. With six, you can choose your strongest stat or any stat of 140 or more.')+'</small>'
}
