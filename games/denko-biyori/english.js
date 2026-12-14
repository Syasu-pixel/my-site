"use strict";
// Game state and journals keep the original story keys so both languages can read older saves.
const lexicon=new Map();
const pair=(ja,en)=>lexicon.set(ja,en);
function linesOf(list,fields,block){
 const rows=block.trim().split('\n');
 if(rows.length!==list.length)throw Error('Locale row count: '+rows[0]);
 list.forEach((item,i)=>{
  const values=rows[i].split('|');
  if(values.length!==fields.length)throw Error('Locale field count: '+rows[i]);
  fields.forEach((f,k)=>pair(typeof f==='function'?f(item):item[f],values[k]))
 })
}
function words(list,s){s.split('|').forEach((v,i)=>pair(list[i],v))}
words(stats,'Craft|Theory|Focus|Teamwork');
words(seasons,'Spring|Summer|Fall|Winter');
words(places,'Shopping street|Factory|School|Station square');
words(tests,'Light the Path|Light Memory|Spot the Label|On Cue');
words(seasonalText,'My first day|Under the summer sky|Lanterns on the walk home|The night we lit the square');
linesOf(story,[0,5,6],`
A Little Light for the Bakery|Our first call is from the bakery by the station. The owner wants the bread to look delicious even from the sidewalk. Your mentor unrolls a drawing. “Where would you start?”|At dusk, a child stops at the window. “That round loaf looks like the moon!” The baker slips two warm rolls into a bag for us.
The Red Recording Light|People keep opening the music room door in the middle of a recording. Can you and the choir find a signal everyone can see from the hall?|The choir captain gives us the OK through the window. We stay in the hall to listen to their song for the summer competition.
The Morning Shift|“It only looks different on rainy mornings.” The machinist hands you a worn notebook full of tiny timestamps. What do they tell you?|The marks cluster around the same time each morning. Inspired by the machinist, I start keeping a log of my own.
A Sky Full of Stars|For the summer festival, local children drew stars to decorate the stage. They want them all to glow at the very last note of the song.|As the last note fades, the crowd cheers at a sky full of stars. My mentor and I sneak a high five backstage.
Cold Storage in August|The labels look so alike that the crew can’t tell which cold room is calling. Help both shifts see the difference at a glance.|“Now the night crew will know, too.” The manager sends us home with two icy bottles of barley tea.
Pass the Mic|The graduating students want to leave a guide for the next school radio crew. Get it ready for the festival rehearsal.|At lunch, we hear “Thanks to our electricians!” over the speakers. My mentor turns even redder than I do.
The Lantern Parade|The old shopping street is getting a new row of festival lanterns. Picture the crowds at dusk as you plan where the lights should go.|From the hill, the lights look like a river. The baker waves at us. I know so many more faces than I did last spring.
Notes in the Margins|A craftsman nearing retirement hands over a drawing, revised over many years. What stories are hidden in those pencil marks?|“You noticed that little mark!” I leave room on the new drawing for his ideas and his name.
First Snow, First Light|Snow is on the way. Bring the crowd’s wishes and the organizers’ plans together for the lighting of the big tree by the station.|The snow turns gold. “Think you could lead this next year?” I wrap my hands around a warm can of coffee and nod.
A New Line for the New Year|The factory has a new production line. Can you make sense of an unfamiliar set of lights before your mentor does?|After work, my mentor quietly takes the passenger seat. It’s the first time I’ve been trusted to drive us home.
Graduation Rehearsal|Will the cue reach the back row of the gym? The choir captain from the music room is standing at the conductor’s podium today.|I wave back from the very last row. Watching the graduates, I realize I’ll soon be showing someone else the ropes.
Spring Comes Full Circle|Everyone from the bakery, the school and the factory has gathered for the opening of the station road. Your mentor hands you the drawing you’ve carried since last spring.|One by one, the lights trace the outline of our town. Beside me, my mentor says, “Tomorrow morning, you’re showing the new apprentice around.”
`);
linesOf(requests,[0,5],`
The Bookshop Sign|Match the faded part number to a copy in the old order book.
Flowers in the Window|Time the cue with the florist to catch the bouquet at its best.
A Town in Miniature|Light a path through the school model to recreate the town at dusk.
The Rooftop Bell|Remember the order of the lights that signal the start of practice.
Packing Labels|One of the boxes by the loading bay has a different label.
The First Briefing|Learn to read the new shift leader’s timing.
Lights for the Night Market|Carry the light to the last stall in the square.
Fountain Show|Remember the rhythm of the lights between bursts of water.
Soda Bottling Line|Find the right moment as each glass bottle passes.
The Supply Room|Compare the part codes and check the count with the teacher.
Behind the Curtain|Watch the stage manager’s signals from blackout to curtain call.
Autumn Sweets|Draw a path of light through a case of chestnut pastries.
Festival Signs|One sign doesn’t quite match the festival map. Can you spot it?
The Clockmaker’s Doll|Make the little figure bow as the pendulum swings back.
Inspection Bench|Remember how the display changes before the next shift arrives.
Reading Lights|Wind a ribbon of light between the library shelves.
Holiday Cake Orders|The bakery is booked solid. Find the one ticket printed differently.
Choir at Twilight|Watch the conductor and match the lighting cue to the music.
The Winter Greenhouse|Make sure the light reaches every flower the gardening club has grown.
A Frosty Morning|The lamps lit up in a different order yesterday. Remember today’s pattern.
The Last Bus|Give the waiting passengers a signal as the bus arrives.
The Old Inventory|A single character has changed since the parts list was printed ten years ago.
An Arch of Flowers|Weave a ribbon of light through the arch for the graduating class.
Welcome Home|A family has planned a secret pattern of lights for their daughter’s return.
`);
linesOf(episodes,[0,1,x=>x[2][0],x=>x[2][2],x=>x[3][0],x=>x[3][2]],`
A Brand-New Notebook|Your mentor gives you an empty notebook. “What’s going on the first page?”|Draw my tools|Those pliers look a little wonky. I bet I’ll laugh when I see this again.|Write down a favorite saying|“When in doubt, we’ll look together.” The perfect first line.
A Detour Home|You’re back from the job early. There’s still time before dinner.|Study drawings at the library|I found a familiar shop in the plans of an old building.|Walk around the shops|The very same sign looks so different after dark.
Shelter from the Rain|The machinist is looking at an old photo. A much younger version of your mentor is in it.|Ask about the old days|Apparently even my mentor once forgot the names of tools every day.|Ask to see the old tools|His fingers fit the worn handle perfectly.
Before the Ice Pops Melt|You’re sharing a break under a blue sky. “Look at that cloud!”|Watch it drift|The mountains change expression every time a shadow passes.|Look up how clouds form|The edge of my notebook is full of cloud names now.
Morning Exercises|A child on the way to morning exercises asks what electricians do.|Act it out|Soon everyone is pretending to pull tools from their belts.|Build a paper model|A row of folded paper houses became a little town.
Notes in Red|Your mentor’s old notebook is full of corrections in red ink.|Read what went wrong|Three lessons from just one mistake. Those red notes are treasures.|Compare them with my notes|There’s a reason some symbols haven’t changed.
After the Festival|The last stall is closing. There’s still a little cleaning up to do.|Fold the decorations|I left a little flap to make them easier to unfold next year.|Ask about next year|Lanterns on the other side of the river. Another promise to keep.
A Factory Tour|The foreman offers you a closer look at one part of the factory.|Read the inspection logs|Over time, all those tiny numbers make a clear pattern.|Watch a craftsperson|There’s no hesitation. Even the tools go back in exactly the same place.
A Snowy Delivery|A box of pastries has arrived from the bakery.|Call to say thanks|“See you again next year.” I didn’t know how much I wanted to hear that.|Make a little box|I tucked everyone’s thank-you notes into a box made from offcuts.
A New Year’s Wish|You have a wooden wish plaque and more wishes than will fit.|Understand how things work|I stopped at the bookstore on the way back. That’s a start.|Notice small changes|On my usual walk, I spotted the first plum buds.
While the Boss Is Out|Your mentor is at a meeting. A single note waits on the desk.|Look after the tools|The tools are all in a row. My mentor comes back and grins.|Practice greeting a client|After a few tries, the words finally sound like mine.
One Last Page|There’s just one page left in the notebook you got in spring.|Sum up what I learned|I’ll need another notebook. I asked where this one came from.|Look back at page one|I can see things now that I missed a year ago.
`);
linesOf(training,[0,1,2,3,4],`
Tool practice|Work on your touch at the practice bench.|I think I’ve got the hang of it!|My hands are getting steadier!|These tools feel right at home in my hands.
Read drawings|Learn the symbols in the workshop plans.|I saw that symbol yesterday!|I can picture the room from the drawing.|I want to draw the next one myself.
Inspection drills|Compare samples and spot small differences.|I found a tiny difference!|I was looking in the right place!|I’m noticing more every time.
Client meetings|Take turns playing the customer.|Listening all the way through is hard.|I found my own words today!|They said I explained it well!
`);
linesOf(talent.flat(),[0,1],`
Steady Hands|Training costs 3 less energy.
Plan Ahead|Town jobs cost 5 less energy.
Fine Motor Skills|Gain 3 extra Craft in tool practice.
Finishing Touch|Add 6 points to every job.
Study Notes|Earn 6 extra XP per training session.
Come Prepared|Gain 1 extra point in every training session.
Drafting Pro|Gain 3 extra Theory when studying drawings.
Transferable Skills|Every training session adds 1 to each of the other three stats.
Good Rest|Recover 12 more energy when resting.
Sense of Rhythm|Job mini-games get one level easier.
Sharp Eyes|Gain 3 extra Focus during inspection drills.
Foresight|A perfect mini-game adds 10 bonus points.
Familiar Face|Earn 25% more coins on jobs.
Bargain Hunter|Get 20% off in the shop.
Good Listener|Gain 3 extra Teamwork in client meetings.
Dynamic Duo|Your mentor now earns 25 mini-game points.
`);
words(toolsForSale.flat(),'Precision driver|Tool belt|Pro toolbox|Drawing scale|Drafting kit|Design tablet|Pocket light|Magnifier|Log camera|Card case|Contact book|Headset');
linesOf(endings,[0,1,2],`
Master of the Craft|The click of your toolbox starts the working day. When the factory needs an expert, yours is the first name they call.|Craft is your strongest stat or at least 140, with six monthly grades of B or higher.
Drawing the Future|The oldest building in town and the newest have one thing in common. Both carry lines you drew.|Theory is your strongest stat or at least 140, with six monthly grades of B or higher.
An Eye for Change|You spotted the tiny change that morning because you never missed a day in your log. Today you open your notebook and head out again.|Focus is your strongest stat or at least 140, with six monthly grades of B or higher.
The Crew Leader|The first job is to listen. You pass that advice on to a new apprentice, just as your mentor did last spring.|Teamwork is your strongest stat or at least 140, with six monthly grades of B or higher.
Master Electrician|On the day your own shop opens, flowers arrive from all over town. The baker designed the sign above your door.|Reach 140 in every stat, earn 8 monthly S grades and finish 18 town jobs.
One Step at a Time|You list the things you’d like to try again in a new notebook. This spring, you’ll walk the same road with your mentor once more.|Earn B or better on fewer than 6 monthly jobs.
`);
linesOf(badges,[0,1],`
The First Step|Train for the first time.
Helping Hand|Finish your first town job.
A Familiar Face|Finish 10 town jobs.
Local Favorite|Finish all 24 town jobs.
Top Marks|Earn your first S.
On a Roll|Earn three S grades in a row.
My Own Tools|Buy your first piece of gear.
Fully Equipped|Max out all four sets of gear.
Specialist|Complete one skill path.
Time to Recharge|Rest five times.
Halfway There|Finish six monthly jobs.
All-Rounder|Reach 100 in every stat.
Rising Star|Reach 150 in one stat.
Trail of Light|Get a perfect score in each type of job mini-game.
Full Circle|Finish the 12-month story.
A Year to Remember|Earn an S on every monthly job.
`);
linesOf(breaks,[0,1],`
Workshop break|A hot cup of coffee. Just what I needed.
Café lunch|My mentor recommends the sizzling spaghetti!
A walk in town|I found a new shop down a side street!
`);
const monthNames=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const names=['January','February','March','April','May','June','July','August','September','October','November','December'];
const enName=x=>x==='あおい'?'Aoi':x;
const direct=`
電工びより　電気コントロール|Spark Days by Denki Control Lab
電気工事店|Electrical workshop
ゲーム画面|Game
行動メニュー|Actions
行動力|Actions
月末|Job day
年度末|Year end
音をオンにする|Enable sound
音をオフにする|Mute sound
閉じる|Close
設定・遊び方|Settings & Help
見習い電気工事士|Apprentice
駆け出し電気工事士|Rookie
若手電気工事士|Junior Electrician
頼れる電気工事士|Trusted Electrician
一人前の電気工事士|Qualified Electrician
熟練電気工事士|Senior Electrician
電工マイスター|Master Electrician
体力|Energy
今月の目標|Monthly goal
今日も一日、|Good morning!
よろしくお願いします！|Ready for another day?
まずは研修で、|Let’s start with training
腕を磨きましょう！|and sharpen our skills!
先輩の工具箱、いつも|How does my mentor keep
きれいなんですよ。|that toolbox so tidy?
月末の仕事、|I can’t wait for our
楽しみですね！|monthly job!
この町の明かり、いつか|One day, I’ll keep the
私が守りたいです！|lights on in this town!
小さな違いも|I’m keeping an eye out
見逃しませんよ！|for the little details!
仕事のあとのコーヒー、|Coffee after a long day
最高なんです。|really hits the spot.
あの手帳、もうこんなに|Look how much I’ve
書き込んだんですよ！|written in my journal!
先輩、一年間ずっと|Thanks for guiding me
ありがとうございました！|through my first year!
ふわぁ…。ここで少し|Yawn… Can we take
休んでもいいですか？|a short break?
月末の仕事が近いですね。|Our big job is coming up.
準備、どうしましょう？|How should we prepare?
スキルを覚えられそうです。|Time to learn a skill!
何からにしましょう？|Which one looks good?
休むか、売店でドリンクを|Let’s rest or grab a
買いましょう…！|drink from the shop.
研修|Train
現場|Jobs
休む|Rest
スキル|Skills
売店|Shop
手帳|Journal
研修を選ぶ|Choose Your Training
好調 ＋2|Bonus +2
他 ＋1|Others +1
体力が足りません。休む|Low energy · Rest now
毎週2回行動できるよ。好調の研修は成長量が2増えるぞ。表示はボーナス込みだ。|You get two actions each week. The highlighted training gives two extra points. The bonus is already included.
ひと息つこう|Take a Break
無料|Free
体力の上限は100。売店のドリンクなら週1回、行動を使わず回復できます。|Energy caps at 100. Once a week, you can buy a drink at the shop without spending an action.
町の仕事|Town Jobs
実技の練習（行動消費なし）|Practice mini-games for free
新しい依頼は毎月2件届きます。|Two new jobs arrive each month.
依頼は翌月にも残ります。月末の仕事は8行動を終えると始まります。|Jobs stay on the board. The monthly job starts after eight actions.
目安|Current / target
完了一覧に戻る|Back to completed jobs
どう進める？|Choose your approach
バランス|Balanced
先輩に任せる|Ask your mentor
実技に挑戦|Play mini-game
体力消費なし|No energy cost
先輩に任せる場合も1行動と同じ体力を使います。|Asking your mentor costs the same energy and one action.
今月の出来事・行動消費なし|Monthly story · No action cost
一年を振り返る|See your ending
月末の仕事へ|Start the monthly job
今月の出来事へ|See this month’s story
工房に戻る|Back to the workshop
仕事着を獲得！|New outfit unlocked!
「見事だな。次も頼んだぞ！」|“Brilliant! I’m counting on you for the next one.”
「いい仕事だったな！」|“Now that was a job well done!”
「おつかれ、よく粘ったな」|“Good work sticking with it.”
先輩が仕上げを手伝ってくれた。次はもっと準備しよう。|My mentor helped me finish. I’ll be better prepared next time.
スキルを覚える|Learn Skills
スキルポイント|Skill points
習得済み|Learned
上から順に習得できます。レベルアップで1 SP、月末A評価以上でさらに1 SP。習得に行動は使いません。|Learn each path in order. Gain 1 SP per level and 1 more for an A or S on a monthly job. Learning skills costs no actions.
工房の売店|Workshop Shop
持っているコイン|Your coins
回復ドリンク|Energy drink
今週は使用済み|Used this week
体力満タン|Energy full
買ってすぐ使う・週1本|Use now · Once a week
装備を更新する|Upgrade your gear
最強|Max
装備なし|No gear yet
購入すると自動で装備します。能力値は装備の補正込みです。買い物に行動は使いません。|New gear is equipped automatically. Stats include gear bonuses. Shopping takes no actions.
進行中|In progress
この月に進むと解放されます。|Reach this month to unlock it.
4月・7月・10月・1月の出来事で写真が増えます。|Collect photos during the April, July, October and January stories.
各50|50 each
最初の行動を選ぶと、ここに日誌が残ります。|Choose your first action to start your log.
月末の仕事でB以上が6回あれば、最高の能力と140以上の能力に応じた進路を選べます。特別な条件を満たすと、自分の工事店を目指す道も開きます。進路を選ぶ前にセーブしておこう。|Earn B or better on six monthly jobs to choose your strongest stat or any stat of 140 or more. Meet the master requirements to pursue your own shop. Save before choosing a path.
成長手帳|My Journal
年間記録|Year
思い出|Memories
実績|Badges
日誌|Log
結末|Endings
一年のまとめに戻る|Return to year review
写真一覧へ|Back to photos
一年のまとめ|Your Year in Review
雪の日の駅前|The snowy station square
手帳を見る|Open journal
次の春へ|Next spring
この一年をセーブ|Save this year
遊び方|How to Play
今日からうちの工房の仲間だね。最初は「研修」で工具の練習と図面の勉強をして、4月の仕事に備えよう。|Welcome to the workshop! Start with Tool practice and Read drawings under Train. They’ll get you ready for the bakery job in April.
春から始まる一年|A year that starts in spring
1週間に2行動、ひと月に8行動。研修・町の仕事・休みから選びます。4行動で会話イベント、8行動で月末の仕事が始まります。3月末の結末は全6種類。|Choose two actions a week, eight per month. Train, do town jobs or rest. A story unfolds after four actions. The monthly job starts after eight. Finish March to discover one of six endings.
目標カードの数字は、月末に必要な能力の目安です。カードを押すと現在値と見比べられます。能力のバーは最大値に合わせて目盛りが変わります。|The monthly goal shows recommended stats. Select it to compare your stats with the targets. The bars rescale as your highest stat grows.
現場に挑戦する|Taking on jobs
町の仕事は毎月2件ずつ増えます。得意な能力を重視すると準備点が上がります。実技を先輩に任せることもできます。C評価でも報酬がもらえ、物語は進みます。月末は体力が30回復します。|Two new town jobs arrive each month. Favor your stronger stat for more prep points. You can ask your mentor to handle a mini-game. Even a C earns rewards and moves the story along. Monthly jobs restore 30 energy.
自分だけの得意分野|Find your specialty
経験値をためてレベルアップし、SPでスキルを習得。コインを使って売店で装備をそろえよう。レベル8と18で新しい仕事着が届きます。設定で着替えられます。|Gain XP to level up, spend SP on skills and buy gear with coins. Levels 8 and 18 unlock new outfits. Change them in Settings.
記録を残す|Save your progress
進行はこのブラウザに自動保存されます。別の育て方も試したいときは設定から10個の保存枠も使えます。ブラウザのデータを削除すると記録は消えます。|This browser saves your progress automatically. Use the ten save slots in Settings to try different paths. Clearing site data erases your records.
電気コントロールの創作ゲームです。実技は架空のパズルで、現実の工事手順や資格試験とは異なります。|An original game by Denki Control Lab. The puzzles are fictional and do not represent real electrical work or licensing exams.
工房へ|Workshop
保存領域にアクセスできません。開いている間だけ遊べます。|Storage is unavailable. Progress will be lost when you leave.
遊び方を読む|How to play
仕事着を選ぶ|Change outfit
セーブ・ロード|Save & Load
主人公の名前|Character name
変更|Rename
音 ON|Sound on
音 OFF|Sound off
BGM ON|Music on
BGM OFF|Music off
BGMは音がONのときに流れます。|Music plays when sound is on.
最初から始める|Start over
自動保存とは別に、好きな時点の記録を10個残せます。|Keep up to ten snapshots in addition to your autosave.
空き|Empty
上書き|Overwrite
セーブ|Save
ロード|Load
戻る|Back
やめる|Cancel
決定|Confirm
名前を入力してください|Please enter a name.
名前を変更しました|Name updated.
先輩に任せますか？|Ask your mentor?
装備を更新しました！|Gear upgraded!
体力を回復しました！|Energy restored!
保存しました|Game saved.
保存できませんでした|Could not save.
読み込めませんでした|Could not load.
この枠にある記録を現在の記録に置き換えます。|Replace this slot with your current progress?
現在の自動保存を選んだ記録に戻します。|Replace your autosave with the selected save?
現在の自動保存と周回履歴をリセットします。手動の保存枠と称号・自己記録は残ります。|Reset your autosave and run history? Manual saves, titles and high scores will remain.
結末と周回記録を引き継ぎ、所持金1,000コインで始めます。今の手帳を残すには、先に保存枠へセーブしてください。|Start with 1,000 coins and keep your endings and run history. Save to a slot first if you want to keep this journal.
このブラウザでは記録を保存できません|This browser cannot save progress.
レベルに合わせて工房の仕事着が増えます。能力は変わりません。|Level up to unlock more outfits. Outfits do not affect your stats.
新人の作業着|Apprentice
青のつなぎ|Blue coveralls
金のマイスター|Golden master
着用中|Wearing
着替える|Wear
仕事着を変更しました|Outfit changed.
実技の練習|Practice
行動と体力を使わず、実技を何度でも練習できます。経験値や報酬は入りません。|Practice as often as you like. It costs no actions or energy and awards no XP or coins.
難度を選ぶ|Choose a difficulty
町の仕事に戻る|Back to town jobs
光った順に数字を押そう。同じ数字が続くこともあります。|Tap the numbers in the order they light up. A number can appear twice in a row.
点灯スタート|Show pattern
練習をやめる|Leave practice
マスを押すと線が回転。左上の左端から、右下の右端まで光をつなごう。すべての線を使う必要はありません。|Tap tiles to rotate them. Connect the yellow dot at the top left to the green dot at the bottom right. You can leave some tiles unused.
左上から開始|Start at the top left
ヒントで1マス直す（−3点）|Fix one tile (−3 pts)
1枚だけ違うラベルを選ぼう。全3問、押し間違えると4点減点です。|Find the one different label in each of three rounds. Each wrong guess costs 4 points.
赤い針が緑のしま模様に重なったら「ストップ」。3回の合計で評価します。|Press Stop when the red marker is inside the striped green zone. You get three tries.
スタート|Start
スタートを押すと針が動きます|Press Start to move the marker.
練習結果|Practice Results
満点だね。次は現場で試してみよう！|Perfect! Ready to try a real job in town?
コツが分かってきたかな。何度でも挑戦できるよ。|Getting the hang of it? Take as many tries as you like.
もう一度|Play again
実技の練習へ|Back to practice
よく見て覚えよう|Watch the lights carefully.
もう一度見る（−3点）|Replay pattern (−3 pts)
もう一度押すと先輩に交代|Press again to ask your mentor
光がつながった！|You lit the path!
ストップ|Stop
緑のゾーンをねらおう！|Aim for the green zone!
ぴったり！|Right on cue!
惜しい！|So close!
？？？|???
`;
for(const line of direct.trim().split('\n'))pair(...line.split('|'));
const phrase=x=>lexicon.get(x)||x;
const dayName=(m,w)=>monthNames[+m-1]+' · '+(w==='月末'?'Monthly job':'Week '+w.slice(1,-1));
function enText(txt){
 const s=txt.trim();
 if(!s||!/[ぁ-ヿ一-龯？]|BGM (?:ON|OFF)/.test(s))return txt;
 const t=translateText(s);
 return txt.replace(s,()=>t);
}
function translateText(s){
 if(lexicon.has(s))return phrase(s);
 let m;
 if(s==='あおい')return 'Aoi';
 if(s.endsWith('と話す'))return 'Talk to '+enName(s.slice(0,-3));
 if(s.endsWith(' の一年'))return enName(s.slice(0,-4))+'’s year';
 if(s.startsWith('月末 ｜ '))return 'Monthly job · '+phrase(s.slice(5));
 if((m=s.match(/^今月の目標は(.+)と(.+)をそれぞれ(\d+)まで伸ばすことだ。$/)))return 'This month, aim for '+m[3]+' in both '+phrase(m[1])+' and '+phrase(m[2])+'.';
 if((m=s.match(/^残り(\d+)回行動すると月末/)))return 'Actions before the monthly job: '+m[1]+'. You can still try it below the target. It costs no energy.';
 if((m=s.match(/^(.+) 実技は最大(\d+)点。/)))return (m[1].startsWith('重視')?'Your chosen stat counts for 75% and the other for 25%.':'Both stats count equally.')+' Earn up to '+m[2]+' in the mini-game. Grades start at 60 for B, 82 for A and 100 for S.';
 if((m=s.match(/^実技は(\d+)点で、評価は(.)です。(.+)$/)))return 'You’ll get '+m[1]+' mini-game points and a grade of '+m[2]+'. '+(m[3].startsWith('月末')?'This completes the monthly job.':'This costs one action and '+m[3].match(/体力(\d+)/)[1]+' energy.');
 if((m=s.match(/^(\d+)月へ$/)))return 'Continue to '+names[+m[1]-1];
 if((m=s.match(/^(\d+)月　(.+)$/)))return monthNames[+m[1]-1]+' · '+phrase(m[2]);
 if((m=s.match(/^(このブラウザに自動保存中　)?(\d+)月 (月末|第\d+週)$/)))return (m[1]?'Autosaved here · ':'')+dayName(m[2],m[3]);
 if((m=s.match(/^(\d+)周目　(.+)　(\d+)点$/)))return 'Run '+m[1]+' · '+phrase(m[2])+' · '+m[3]+' pts';
 if((m=s.match(/^(.+)　Lv\.(\d+)　([0-9,]+) 点$/)))return enName(m[1])+' · Lv.'+m[2]+' · '+m[3]+' pts';
 if((m=s.match(/^(.+)　(\d+)月　(\d+) \/ 8行動(.*)$/)))return enName(m[1])+' · '+monthNames[+m[2]-1]+' · '+m[3]+'/8 actions'+(m[4]?' · Completed':'');
 if((m=s.match(/^写真「(.+)」を手帳に追加！$/)))return 'New journal photo · '+phrase(m[1]);
 if((m=s.match(/^(.*?)実績「(.+)」(.*)$/)))return (m[1]?phrase(m[1].trim())+' ':'')+'Badge earned · '+m[2].split('」「').map(phrase).join(', ')+(m[3].includes('コイン')?' +'+m[3].match(/\d+/)[0]+' coins':'');
 if((m=s.match(/^(.+)を覚えました！$/)))return 'Learned '+phrase(m[1])+'!';
 if((m=s.match(/^装備中　(.+)$/)))return 'Equipped · '+phrase(m[1]);
 if((m=s.match(/^(.+)の写真$/)))return phrase(m[1])+' photo';
 if((m=s.match(/^(.+)重視$/)))return phrase(m[1]);
 if((m=s.match(/^(.+)　(\d+)点$/)))return phrase(m[1])+' · '+m[2]+' pts';
 if((m=s.match(/^(.+)・(.+)$/))&&lexicon.has(m[1]))return phrase(m[1])+' · '+phrase(m[2]);
 if((m=s.match(/^(.+) ・([SABC])$/)))return phrase(m[1])+' · '+m[2];
 if((m=s.match(/^([SABC])・(\d+)点$/)))return m[1]+' · '+m[2]+' pts';
 for(const chapter of story)if(s.startsWith(chapter[6]+' '))return phrase(chapter[6])+' '+phrase(s.slice(chapter[6].length+1));
 for(const key of [...stats,'体力'])if(s.startsWith(key+' '))return phrase(key)+s.slice(key.length).replace('＋','+');
 if(s.includes('月末S ')&&s.includes('町の依頼'))return s.replace('月末S ','Monthly S grades: ').replace('回　町の依頼 ',' · Jobs: ').replace('件　実績 ',' · Badges: ').replace(/[件個]/g,'');
 const rules=[
 [/^所持コイン (\d+)、売店へ$/,'$1 coins, open shop'],
 [/^1行動・体力 −(\d+)$/,'1 action · −$1 energy'],[/^1行動$/,'1 action'],
 [/^依頼 (\d+)$/,'Open ($1)'],[/^完了 (.*)$/,'Done $1'],[/^評価 ([SABC])$/,'Grade $1'],
 [/^最大 (.*)$/,'Up to $1'],[/^最高評価 (.)$/,'Best grade $1'],[/^実技 (\d+)点$/,'$1 points'],
 [/^準備 (\d+)点? ＋ 実技 (\d+)点? ＋ 特技 (\d+) ＝ (\d+)点$/,'Prep $1 + Game $2 + Skill $3 = $4 pts'],
 [/^準備 (\d+)点? ＋ 実技 (\d+)点? ＝ (\d+)点$/,'Prep $1 + Game $2 = $3 pts'],[/^準備 (\d+)点$/,'Prep · $1 pts'],
 [/^コイン (.*)$/,'Coins $1'],[/^Lv\.(\d+) にアップ！ SP (.*)$/,'Level up! Lv.$1 · $2 SP'],[/^月末特典 SP (.*)$/,'Monthly bonus $1 SP'],
 [/^残り (\d+) SP$/,'$1 SP left'],[/^補正 ＋(\d+) から ＋(\d+)へ$/,'Bonus +$1 to +$2'],[/^補正 ＋(\d+)$/,'Bonus +$1'],
 [/^(\d+)周目　全12章クリア$/,'Run $1 · All 12 chapters complete'],[/^(\d+)周目　Lv\.(\d+)$/,'Run $1 · Lv.$2'],[/^(\d+)周目$/,'Run $1'],
 [/^月末の仕事 (\d+) \/ 12　町の依頼 (\d+) \/ 24$/,'Monthly $1 / 12 · Town $2 / 24'],
 [/^研修 (\d+)回　休み (\d+)回　S評価連続 (\d+)回$/,'Training $1 · Rest $2 · Best S streak $3'],
 [/^獲得した実績 (.*)$/,'Badges $1'],[/^見つけた結末　(.*)$/,'Endings $1'],
 [/^保存枠 (\d+) に上書き$/,'Overwrite slot $1?'],[/^保存枠 (\d+) をロード$/,'Load slot $1?'],[/^保存枠 (\d+)$/,'Slot $1'],
 [/^Lv\.(\d+) で解放$/,'Unlock at Lv.$1'],[/^難度 (.*)$/,'Level $1'],[/^自己ベスト (.*)$/,'Best $1'],
 [/^全部で (.*) 音$/,'$1 notes'],[/^実技 最大35点$/,'Up to 35 pts'],[/^先輩に任せる（(\d+)点）$/,'Ask mentor ($1 pts)'],
 [/^(\d+)行(\d+)列目を回す$/,'Rotate row $1, column $2'],[/^現在 (\d+)点$/,'$1 pts'],[/^第 (\d+) 問$/,'Round $1'],
 [/^(\d+) \/ 3 回目$/,'Try $1 of 3'],[/^成功 (\d+)回$/,'Hits: $1'],[/^覚えた順に押そう　(.*)$/,'Repeat the pattern · $1'],
 [/^正解！　(.*)　現在 (\d+)点$/,'Correct! $1 · $2 pts'],[/^惜しい！ 同じところから続けよう　(\d+)点$/,'Try that note again · $1 pts']
 ];
 for(const [pattern,value] of rules)if(pattern.test(s))return s.replace(pattern,value);
 return s;
}
