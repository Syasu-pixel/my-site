"use strict";
// Competition state belongs to the run. All summary scores and messages are
// derived from recorded choices, never re-rolled when viewing a save.
const bi=bilingual;
const rivals=[
 {name:['レン','Ren'],company:['朝日電設','Asahi Electric'],skill:0,weak:2,
  invite:['「速さなら負けない。今度、一緒にタイムを計ろうぜ」','“Nobody beats my time. Want to race me?”'],
  token:['赤いストップウォッチ','red stopwatch'],
  issue:['レンは誰より早く終えた。でも、最後のランプが一つ暗い。「親父にタイムだけは勝ちたかったんだ」','Ren finishes first, but one lamp stays dark. “I just wanted to beat Dad’s time.”'],
  share:['最後の一灯を二人で探す','Trace the last light together'],
  alone:['一人でタイムを縮める','Work on your own time'],
  reply:['「あの一灯、君が隣で待ってくれたから見つけられた。今日は最後まで見届けるよ」','“I found that last lamp because you waited with me. I’ll see this through.”'],
  solo:['「あのときの君のタイム、ずっと目標にしてたんだ」','“I’ve spent all year chasing the time you set.”'],
  letter:['あの赤い時計には、もう父さんの記録は入ってない。今度は、今日の自分を超す。','Dad’s time is gone from the stopwatch. Now I want to beat my own.']},
 {name:['ミオ','Mio'],company:['水葉制御','Mizuha Controls'],skill:1,weak:3,
  invite:['「図面は好き。でも、人に説明するのは苦手で。ノートを見せ合わない？」','“Drawings are easy. Explaining them is hard. Shall we swap notes?”'],
  token:['方眼ノート','grid notebook'],
  issue:['ミオの図面は正確だった。けれど発表で声が出ず、空白のままの説明欄を手で隠した。','Mio’s drawing is flawless. She freezes during her talk and covers the empty notes box with her hand.'],
  share:['聞き役になって発表を練習','Listen as she rehearses'],
  alone:['別々の図面を描いて比べる','Compare independent drawings'],
  reply:['「聞いてくれたあの日みたいに、一人に届くように話してみるね」','“I’ll imagine one person listening, just like you did that day.”'],
  solo:['「二人の線が違ったから、答えは一つじゃないって分かった」','“Our drawings were different. That’s how I learned there can be two answers.”'],
  letter:['ノートの最初のページ、覚えてる？　説明欄、やっと自分の言葉で埋められたよ。','Remember page one? I finally filled that empty box in my own words.']},
 {name:['ソラ','Sora'],company:['風見工業','Kazami Works'],skill:3,weak:1,
  invite:['「うちの町の祭り、僕が合図を出すんだ。君も一緒にやってみない？」','“I call the cues at our town festival. Want to try?”'],
  token:['星形の合図札','star cue card'],
  issue:['ソラはみんなに合図を出すのに夢中で、自分の順番を忘れた。笑っていたけど、合図札の端がくしゃくしゃだ。','Sora is so busy helping everyone that he misses his own turn. He smiles, crumpling the corner of his star card.'],
  share:['二人分の出番を紙に書く','Write down both sets of cues'],
  alone:['交代で一人ずつ指揮を取る','Take turns leading alone'],
  reply:['「二人分の出番を書いた紙、まだ持ってる。自分の番も忘れないよ」','“I still have our cue sheet. This time I’ll remember my turn too.”'],
  solo:['「君が一人で仕切るのを見て、黙って任せる勇気も必要だって分かったよ」','“Watching you lead taught me when to step back and trust someone.”'],
  letter:['星の札の裏に、僕の名前も書いた。自分のことも、ちゃんと応援するために。','I put my own name on the back of that star, so I can cheer for myself too.']}
];
const ctext=pair=>bi(...pair);
const cname=i=>ctext(rivals[i].name);
const cupName=()=>bi('全国新人電工技能大会','National Rookie Electricians’ Cup');
const cupMedals=[['完全優勝','Clean sweep'],['全国優勝','National champion'],['全国準優勝','National runner-up'],['全国入賞','Top five'],['全国出場','National finalist'],['届かなかった切符','A ticket just out of reach']];
const cupChapters={0:'promise',2:'test',4:'summer',6:'qualify',8:'winter',10:'february',11:'march'};
const scenes={career:['次の春へ','Next spring'],reflection:['ふたりの記録','A page in the journal'],
 promise:['春の約束','A promise in spring'],test:['6月の社内テスト','June skills test'],summer:['夏の合同練習','Summer practice'],qualify:['地区予選','Regional qualifier'],winter:['雪の日の合宿','Winter camp'],february:['最後の選抜','Final selection'],march:['三月、約束の日','The day we promised'],strategy:['最後の作戦会議','Final strategy'],challenge:['競技開始','Your turn'],board:['得点発表','Scoreboard'],conclusion:['大会の結末','Cup result'],letter:['春に届いた手紙','A letter in spring'],sideline:['スタンドからの声','From the stands'],late:['合同練習の招待状','An invitation']};
function blankCup(){return {partner:null,helped:null,focus:null,winter:null,practice:null,qualified:false,regional:null,second:null,medal:null,log:[],scene:'promise',contest:null,rapport:0}}
function regionMonth(m){
 return m===6?'district':m===10?'wildcard':'final'
}
function needCup(){
 const scene=cupChapters[g.m];
 if(!scene)return false;
 if(!g.cup)g.cup=blankCup();
 const c=g.cup;
 c.scene=c.partner==null&&g.m>0?'late':scene;
 g.phase='cup';return true;
}
function finishChapter(){
 if(g.m===11){finishYear();return}
 g.m++;g.t=0;g.drank=false;g.just=null;g.phase='home';
}
function cupLog(ja,en){g.cup.log.push([g.m,ja,en])}
function cupChoose(i){
 if(g.phase!=='cup'||!Number.isInteger(i)||i<0)return;
 const c=g.cup,r=rivals[c.partner];
 switch(c.scene){
 case 'reflection':finishChapter();break;
 case 'late':case 'promise':{
   if(i>2)return;
   const late=c.scene==='late';
   c.partner=i;c.rapport=1;c.late=late;const who=rivals[i];
   cupLog(who.name[0]+'と再会を約束', 'Promised to meet '+who.name[1]+' again');
   if(late){c.scene=cupChapters[g.m];if(g.m>=10){c.qualified=false;c.regional=false;c.lateTicket=true;if(g.m===11)c.scene='february'}}
   else c.scene='reflection';
   break}
 case 'test':
   if(i>1)return;
   c.focus=i;c.rapport+=1-i;g.stats[i?r.weak:r.skill]+=5;
   cupLog(i?'社内テストで苦手を補った':'社内テストで得意技を磨いた',i?'Practiced a weak spot':'Honed a specialty');
   c.scene='reflection';break;
 case 'summer':
   if(i>1)return;
   c.helped=!i;c.rapport+=1-i;g.stats[i?r.skill:r.weak]+=6;
   cupLog(r[i?'alone':'share'][0],r[i?'alone':'share'][1]);c.scene='reflection';break;
 case 'qualify':if(i>1)return;startCup('district',i);break;
 case 'winter':
   if(i>1)return;
   c.winter=i;c.rapport+=1-i;
   if(!i){g.stats[r.skill]+=4;g.stats[r.weak]+=4}
   else g.stats[total().indexOf(Math.min(...total()))]+=10;
   cupLog(i?'一人で弱点を克服':'二人のノートを交換',i?'Worked on a weakness':'Exchanged notes');
   c.scene='reflection';break;
 case 'february':
   if(i>1)return;
   if(c.qualified){c.practice=i;g.stats[i?2:3]+=6;cupLog(i?'偵察で観察力を磨いた':'春に入社する新人に実演した',i?'Studied the field':'Presented to the next class');c.scene='reflection'}
   else if(i===0)startCup('wildcard',0);
   else{c.second='watch';cupLog('仲間のサポート役を選んだ','Chose a supporting role');if(g.m===11)c.scene='sideline';else finishChapter()}
   break;
 case 'march':if(!c.qualified){c.scene='sideline';break}if(i>2)return;c.mode=i;c.scene='strategy';break;
 case 'strategy':
   if(i>3)return;
   c.signature=i;cupLog('決勝の得意種目を選んだ','Chose a signature event');startCup('final',i);break;
 case 'sideline':
   if(i>1)return;
   c.cheer=i;c.medal=5;c.rapport=Math.min(4,c.rapport+1-i);c.scene='conclusion';cupLog(i?'客席で自分の課題を記録':'客席から仲間を応援',i?'Took notes from the stands':'Cheered from the stands');break;
 case 'board':{
   const q=c.contest;
   if(q.results.length<q.events.length){c.scene='challenge';return}
   if(q.kind==='final'){
     const place=standing(q);
     c.place=place;c.points=points(q);
     c.medal=place===1?(q.results.every(a=>a.user>Math.max(...a.others))?0:1):place===2?2:place<=5?3:4;
     c.scene='conclusion';return
   }
   const pass=points(q)>=q.cut;
   c.qualified=pass;
   if(q.kind==='district'){c.regional=pass;cupLog(pass?'地区予選通過':'地区予選敗退',pass?'Qualified at regionals':'Missed the regional cut')}
   else{c.second=pass?'pass':'miss';cupLog(pass?'再選抜通過':'再選抜敗退',pass?'Won a second chance':'Missed the final cut')}
   c.contest=null;
   if(g.m===11)c.scene='march';else finishChapter();
   break}
 case 'conclusion':c.scene='letter';break;
 case 'letter':c.scene='career';break;
 case 'career':{const choice=careerOptions()[i];if(choice!==undefined)finishYear(choice);break}
 }
}
const eventSkill=()=>g.cup.contest.events[g.cup.contest.results.length];
function startCup(kind,pick){
 const final=kind==='final';
 g.cup.contest={kind,events:final?[0,1,2,3,pick]:kind==='district'?(pick?[2,3]:[0,1]):[total().indexOf(Math.max(...total())),total().lastIndexOf(Math.min(...total()))],results:[],cut:final?null:kind==='district'?137:143};
 g.cup.scene='challenge';
}
function cupBase(){
 const c=g.cup,q=c.contest,k=eventSkill(),final=q.kind==='final',last=q.results.length===4;
 const goal=final?173:q.kind==='district'?91:132;
 const raw=last?effective(k)*.55+total().reduce((a,b)=>a+b,0)*.1125:effective(k);
 const prep=Math.min(65,Math.round(10+raw/goal*51));
 return Math.min(65,prep+(last&&c.rapport>=3?4:0));
}
function cupAuto(){
 const k=eventSkill();return Math.min(32,14+Math.floor(cupBase()/6)+Math.floor(g.training[k]/3)+g.skills[k]);
}
const fieldNames=[['ナツ','Natsu'],['ジン','Jin'],['リク','Riku'],['マキ','Maki'],['ユウ','Yu'],['アキ','Aki'],['ハル','Haru'],['リン','Rin'],['ケイ','Kei']];
const profiles=[[96,82,77,80,93],[81,96,91,76,91],[79,79,84,98,89],[85,88,83,84,86],[94,73,75,80,85],[75,82,76,78,82],[79,74,83,71,77],[75,68,72,81,77],[69,80,67,72,70],[62,69,73,64,76],[69,66,63,70,62],[62,55,63,57,68]];
const points=(q,i=-1)=>q.results.reduce((n,row)=>n+(i<0?row.user:row.others[i]),0);
const standing=q=>1+profiles.filter((_,i)=>points(q,i)>points(q)).length;
function submitCup(score,auto=false){
 const c=g.cup;
 if(g.phase!=='cup'||c.scene!=='challenge')return;
 const q=c.contest,k=eventSkill(),idx=q.results.length;
 const extra=cupBase(),practical=clamp(score,0,35);
 const others=q.kind==='final'?profiles.map((p,j)=>{
   const personal=j===c.partner;
   // Training with a rival improves their weak event, too.
   const plus=personal&&((c.helped&&k===rivals[j].weak)||(idx===4&&c.winter===0))?3:0;
   return Math.min(99,p[idx]+plus);
 }):[];
 q.results.push({user:extra+practical,base:extra,practical,auto,others,skill:k});
 c.scene='board';
}
function takeCupTurn(manual){
 if(g.phase!=='cup'||g.cup.scene!=='challenge'||mini)return;
 const q=g.cup.contest;
 if(!manual){submitCup(cupAuto(),true);showPhase();return}
 subtab=q.kind==='final'?(q.results.length===4?3:2):q.kind==='district'?1:2;
 startMini(eventSkill());mini.cup=true;
}
function cupMark(){return g.cup?.scene==='conclusion'||g.cup?.scene==='letter'}
function cupEndings(){
 return [...new Set([...(read('cupMedals')||[]),...[...g.history.map(h=>h.medal),g.demo?null:g.cup?.medal].filter(Number.isInteger)])]
}
function rememberCup(){
 if(g.demo)return;
 const collection=cupEndings();if(collection.length!==(read('cupMedals')||[]).length)save('cupMedals',collection);
}
function themeName(){
 const c=g.cup;
 if(g.phase==='end'||(g.phase==='cup'&&g.cup.scene==='conclusion'))return c?.medal>=4?'letter':'podium';
 if(g.phase==='cup'){
   if(c.scene==='career'||c.scene==='letter')return 'letter';
   if(c.scene==='sideline'||(c.scene==='march'&&!c.qualified)||(c.scene==='winter'&&!c.qualified))return 'letter';
   if(c.contest?.kind==='final'||c.scene==='strategy'||(c.scene==='march'&&c.qualified))return 'national';
   if(c.scene!=='promise')return 'rivals';
 }
 return 'spring'
}
