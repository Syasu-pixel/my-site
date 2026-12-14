
function closingStory(){
 const c=g.cup,id=c.partner,r=rivals[id],m=c.medal;
 if(c.scene==='letter'){
  const text=c.rapport>=3&&c.helped!==null?ctext(r.letter):bi('次に会うときは二年目だね。今度は仕事場で、お互いの腕を見せ合おう。','Next time we meet we’ll be second-years. Let’s see what we can do on a real job.');
  return '<div class="eyebrow">'+bi('三月三十一日　工房のポスト','March 31 · Workshop mailbox')+'</div>'+meet(id,text)+
    '<div class="paper"><p>'+ (c.helped===true?bi('封筒の中には、夏に二人で練習した日の写真。裏には短い一言がある。','Inside is a photo of the day you practiced together in summer. There’s a note on the back.') : c.helped===false?bi('封筒の中から、夏に別々に挑んだ課題の記録が二枚、重なって出てきた。','Two sheets slide out together. Your separate attempts at that summer challenge.'):bi('便せんの隅に、初めて会った研修会場の絵が描かれている。','There’s a sketch of the place where you first met in the corner.'))+'</p><b>'+
    (c.cheer===0?bi('「君の声、一番遠くの席まで届いてたよ」','“Your voice carried to the very last row.”'):c.cheer===1?bi('「手帳の続き、今度読ませてね」','“Show me those notes next time.”'):c.rapport>=3?bi('「いちばん勝ちたくて、いちばん応援したくなった人へ」','“To the one I wanted most to beat, and most to cheer for.”'):bi('「また、同じ町のどこかで」','“See you somewhere in town.”'))+'</b></div>'+
    btn(g.demo?bi('体験を終える','Finish demo'):bi('次の春の進路を決める','Choose your future'),'cupPick:0','orange')
 }
 const lines=[
  ['全5種目で単独首位。控室に戻ると、先輩がいつも通り「工具はそろったか？」と聞いた。返事をしたら、ようやく涙が出た。','First outright in all five events. Backstage your mentor asks the usual question: “Got all your tools?” Only then do the tears come.'],
  ['大型画面のいちばん上に、工房の名前がある。電話の向こうで先輩と、あのパン屋さんまでが歓声を上げた。','Your workshop tops the board. Over the phone, your mentor and even the baker are cheering.'],
  ['銀色のメダルが揺れる。悔しさを胸に、優勝者に一番大きな拍手を送った。','A silver medal swings at your chest. It stings, but nobody claps louder for the winner.'],
  ['表彰台の横で賞状を握りしめた。最初の研修で工具の名前を覚えるだけで精いっぱいだった自分に見せてあげたい。','You hold your certificate beside the podium. You wish your April self could see this.'],
  ['最後まで5種目をやり切った。帰りの車窓に映る自分の顔は、思っていたより晴れやかだった。','All five events complete. In the train window, your reflection is smiling more than you expected.'],
  ['選手席に自分の名前はなかった。でも帰りのバスで、三人と来年の仕事の話が尽きなかった。','Your name wasn’t on the scoreboard. On the bus home the four of you talked about work all the way back.']
 ];
 const note=m===5&&c.second==='watch'?bi('自分で選んだ応援席。最後の一灯がつく瞬間、観客席と選手席が一緒に沸いた。','From the seat you chose, you saw the last lamp come on. The stands and the floor erupted together.'):ctext(lines[m]);
 return `<div class="ceremony ${m>=4?'quiet':''}"><div class="rosette">${m===5?'✦':m===0?'★':c.place}</div><div><small>${cupName()}</small><h2>${medalName(c)}</h2>${m===5?'':bi('第'+c.place+'位　'+c.points+'点','Place #'+c.place+' · '+c.points+' pts')}</div></div>`+
    '<p>'+note+'</p>'+(m!==5?'<div class="note">'+cname(id)+'　'+points(c.contest,id)+bi('点　',' pts　')+(points(c.contest,id)===c.points?bi('同点の握手','A handshake after a tie'):points(c.contest,id)<c.points?bi('「今日は君の勝ちだね！」','“You got me this time!”'):bi('「次も、また一緒に！」','“Let’s do this again!”'))+'</div>':'')+
   btn(bi('工房に届いた手紙を開く','Open the letter'),'cupPick:0','orange');
}
function medalName(c){return c.medal===5&&c.second==='watch'?bi('応援席の春','Spring in the stands'):ctext(cupMedals[c.medal])}
function festivalView(){
 const c=g.cup;
 const body=c.scene==='challenge'?challengeView():c.scene==='board'?showScores():cupMark()?closingStory():choiceStory();
 const top='<div class="spread"><span class="seasonTag">'+sceneDate()+'</span>'+(c.partner===null?'':'<span class="bond">'+cname(c.partner)+'　'+bi('絆','Bond')+' '+'★'.repeat(c.rapport)+'☆'.repeat(4-c.rapport)+'</span>')+'</div>';
 if(cupMark())rememberCup();
 show('festival',ctext(scenes[c.scene]),(g.demo?demoTag():'')+top+body,-1,false);queueWatch()
}
function journey(){
 const c=g.cup;
 const known=cupEndings();
 return '<div class="cupDiary"><h3>'+cupName()+'</h3><p>'+bi('4月に出会い、6月の社内テストと8月の合同練習を経て、10月の地区予選へ。12月の合宿、2月の選抜、3月の全国大会が待っている。','Meet the rookies in April. Take a June test, train in August and compete in October. Winter camp, February selection and March nationals follow.')+'</p>'+
  (c?.partner!=null?meet(c.partner,bi('絆 '+c.rapport+' / 4　絆3以上で最終種目の準備点＋4。','Bond '+c.rapport+'/4. At 3+, gain 4 prep points in the last event.')):'')+
  (c?.log||[]).map(([m,ja,en])=>'<div class="memo">'+bi(months(m)+'月　'+ja,monthNames[months(m)-1]+' · '+en)+'</div>').join('')+
  '<h3>'+bi('大会の記録','Cup collection')+' '+known.length+' / 6</h3><div class="twocol">'+cupMedals.map((title,i)=>'<div class="seal '+(known.includes(i)?'won':'')+'">'+(known.includes(i)?'★ '+ctext(i===5?['スタンドの春','In the stands']:title):'☆ ？？？')+'</div>').join('')+'</div><p>'+bi('大会の成績と、6つの成長の結末は別々に記録。セーブからやり直しても、見つけた結末は手帳に残ります。','Cup results and the six career endings are recorded separately. Discovered endings survive a reload.')+'</p></div>';
}
function cupSummary(){
 const c=g.cup;
 if(c?.medal==null)return '';
 return '<div class="yearBadges"><b>'+medalName(c)+'</b><span>'+cname(c.partner)+'　'+bi('絆','Bond')+' '+c.rapport+'/4</span></div>'
}
function checkpointText(d){
 const c=d.cup;
 let msg=d.phase==='cup'?ctext(scenes[c.scene]):d.phase==='episode'?bi('選択前 • '+episodes[d.m][0],'Choice • '+enText(episodes[d.m][0])):d.phase==='required'?bi('月末の仕事','Monthly job'):d.phase==='end'?bi('一年のまとめ','Year complete')+' • <span>'+endings[d.ending][0]+'</span>':d.phase==='result'?bi('行動結果','Action report'):bi('工房','Workshop');
 if(d.phase==='cup'&&['conclusion','letter','career'].includes(c.scene))msg+=' • '+medalName(c);
 if(d.phase==='cup'&&c.contest&&['board','challenge'].includes(c.scene))msg=prelimName(c.contest)+' · '+msg+' '+Math.min(c.contest.events.length,c.contest.results.length+(c.scene==='challenge'?1:0))+'/'+c.contest.events.length;
 return bi(months(d.m)+'月 '+(d.t===8?'月末':'第'+(1+Math.floor(d.t/2))+'週'),monthNames[months(d.m)-1]+' · '+(d.t===8?'Month end':'W'+(1+Math.floor(d.t/2))))+'　'+msg+(c?.partner!=null?' · '+cname(c.partner):'')
}
function slotPanel(){
 const body='<p class="saveHint">'+bi('このブラウザの自動保存とは別の10枠。選択前に残しておくと、別の道を試せます。ロードしても結末・称号は残ります。','10 manual saves on this browser, separate from autosave. Save before a choice and try another path. Your endings and titles stay unlocked.')+'</p>'+
  '<div class="slotGrid">'+range(10).map(k=>{
   const i=k+1,d=read(i),stamp=d?.savedAt?new Date(d.savedAt):null;
   return `<div class="slotCard ${d?'used':''}"><div class="spread"><b class="slotNumber">${String(i).padStart(2,'0')}</b><strong>${d?bi(esc(d.name),esc(enName(d.name)))+'　Lv.'+d.lv:bi('空き','Empty')}</strong>
   <small>${d?bi(d.run+'周目','Run '+d.run):''}</small></div><div class="slotText">${d?checkpointText(d):'—'}</div>
   ${stamp?'<small>'+bi(stamp.toLocaleString('ja-JP',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}),stamp.toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}))+'</small>':''}
   <div class="twocol">${btn(d?bi('上書き','Overwrite'):bi('セーブ','Save'),'save:'+i,'plain')+btn(bi('ロード','Load'),'load:'+i,'',!d)}</div></div>`
  }).join('')+'</div>';
 show('slots',bi('セーブ・ロード','Save & load'),body,-1,false);
}
function soundButton(){
 return '<button class="audioSwitch" data-do="sound" aria-pressed="'+options.on+'">'+ico(options.on?'sound':'mute')+bi(options.on?'音 入':'音 切',options.on?'On':'Off')+'</button>'
}
function quickUI(keyName){
 const checkpoint=['episode','festival','result','plan','end','settings','diary','welcome','learn','rest','work','skill','shop','goal','practice','records','help'].includes(keyName);
 if(keyName==='slots')return '<div class="quick"><button data-do="slotReturn">'+bi('ゲームに戻る','Return to game')+'</button></div>';
 if(keyName==='confirm')return '';
 return '<div class="quick">'+(checkpoint&&!g.demo&&keyName!=='settings'&&keyName!=='welcome'?'<button data-do="slots">'+bi('セーブ','Save')+'</button>':'')+soundButton()+'</div>';
}
function demoTag(){return '<div class="demoTag">'+bi('大会体験・本編の記録は変わりません','Cup demo · Your story is untouched')+btn(bi('体験を終了','Exit demo'),'exitDemo','plain')+'</div>'}
let heldGame=null;
function startDemo(){
 if(heldGame||g.demo)return;
 watchPaused=false;heldGame=g;
 g=newYear();g.demo=true;g.name=heldGame.name;g.m=11;g.t=8;g.lv=21;
 g.stats=[169,151,156,163];g.training=[12,10,11,13];g.skills=[3,2,2,2];
 g.cup={...blankCup(),qualified:true,regional:true,phase:'cup',partner:0,rapport:3,helped:true,winter:1,scene:'march'};
 g.phase='cup';showPhase()
}
function stopDemo(){
 if(!heldGame)return;watchPaused=false;mini=null;g=heldGame;heldGame=null;showPhase();
 if(!read('welcome'))welcome()
}
function demoFinish(){
 show('festival',bi('大会体験を終えて','Cup demo complete'),arena()+'<p>'+bi('本編では、春からの選択でライバルとの関係や出場のチャンスが変わります。大会のあとには、あなたが育てた一年の結末が待っています。','In story mode, your choices shape friendships and your path to the cup. After the competition, discover your own career ending.')+'</p>'+btn(bi('本編へ戻る','Back to the story'),'exitDemo','orange'),-1,false)
}
