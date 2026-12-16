'use strict';
const $=id=>document.getElementById(id),app=$('app'),overlay=$('overlay');
let G=null,paused=false,backAction=null,toastTimer,tab=0,viewChapter=0,hardView=false,catalog=0,scroll=0;
function toast(str){$('toast').textContent=str;$('toast').style.opacity=1;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').style.opacity=0,2200)}
function button(action,html,cls='',off=false,aria=''){return '<button type="button" class="'+cls+'" data-do="'+action+'"'+(off?' disabled':'')+(aria?' aria-label="'+aria+'" title="'+aria+'"':'')+'>'+html+'</button>'}
const sq=(a,id,label)=>button(a,icon(id),'square',false,label);
const money=n=>'<span class="money">'+icon('nut')+n.toLocaleString('en-US')+'</span>';
const balance=(small=false)=>'<div class="resource '+(small?'small':'')+'">'+money(P.gold)+'</div>';
const stars=n=>'<span class="stars">'+[1,2,3].map(i=>icon('star',n>=i?'':'dim')).join('')+'</span>';
const alertBadge=()=>missions.some((_,i)=>ready(i))?'<span class="badge">!</span>':'';
const titleStage=(n,h)=>code(n)+'　'+L(names[n])+(h?' H':'');
const labelMap=()=>T('マップ','Map'),labelGarage=()=>T('整備室','Garage'),labelBook=()=>T('図鑑','Guide'),labelCup=()=>T('ミッション','Missions');
const cost=(action,txt,n,cls='gold')=>button(action,txt+' '+money(n),cls,n>P.gold);
const list=(data,fn)=>data.map(fn).join('');
function sheet(title,html,back=home,id='',narrow=false,funds=false,keep=0){
 backAction=back;
 overlay.innerHTML='<section role="dialog" aria-modal="true" aria-labelledby="heading" class="sheet '+(narrow?'narrow':'')+'"><div class="head"><h2 id="heading">'+(id?icon(id):'')+title+'</h2>'+(funds?balance(true):'')+(back?sq('back','close',T('閉じる','Close')):'')+'</div><div class="content" id="content">'+html+'</div></section>';
 app.inert=true;$('content').scrollTop=keep;
}
function dismiss(){app.inert=false;overlay.innerHTML='';backAction=null}
function home(){
 G=null;paused=false;dismiss();document.documentElement.lang=T('ja','en');document.title=T('ポンコツロボ大戦争','Ponkotsu Robo Wars');
 app.innerHTML='<div class="home screen"><div class="top"><div class="group">'+balance()+'<div class="resource">'+icon('star')+sum(P.stars)+'</div></div><div class="group">'+
 sq('sound',P.fx||P.music?'sound':'mute',T('サウンド','Sound'))+sq('help','help',T('遊び方','How to play'))+sq('settings','gear',T('設定・言語','Settings'))+
 '</div></div><div class="console">'+T('<img class="title" src="title.svg" draggable="false" alt="ポンコツロボ大戦争">','<h1 class="eng">PONKOTSU<b>ROBO WARS</b></h1>')+
 button('go','<span>'+icon('play')+T('出撃する','Battle')+'</span><small>'+titleStage(P.stage,P.hard)+'</small>','go gold')+
 '<div class="menu">'+[['map',labelMap()],['garage',labelGarage()],['book',labelBook()],['cup',labelCup()]].map(a=>button(a[0],icon(a[0])+a[1]+(a[0]==='cup'?alertBadge():''))).join('')+'</div></div>'+
 [[55,23],[84,47],[63,77],[46,13]].map(([x,y],i)=>'<i class="glint" style="left:'+x+'%;top:'+y+'%;animation-delay:-'+i*.64+'s"></i>').join('')+'</div>';
 if(!canSave)toast(T('この環境では自動保存できません。設定から引き継ぎコードを控えてください。','Saving unavailable. Copy your code in settings.'));
}
function mapPage(){
 const w=viewChapter,h=hardView,first=w*6;
 sheet(labelMap(),'<div class="tabs">'+[0,1,2,3,4,5].map(j=>button('world:'+j,T('第'+(j+1)+'章','Act '+(j+1)),j===w?'on':'')).join('')+'</div>'+
 '<div class="stack"><div class="chapter" style="--paint:'+worlds[w][4]+'"><h3>'+L(worlds[w])+'</h3><p>'+(available(first,false)?worlds[w][P.en?3:2]:T('前の章をクリアすると解放されます。','Finish the previous act to unlock this area.'))+'</p></div>'+
 '<div class="tabs" style="margin:0">'+button('hard:0',T('ノーマル','Normal'),h?'':'on')+button('hard:1',T('ハード','Hard'),h?'on':'')+button('survival',T('無限防衛','Survival')+(!P.stars[5]?icon('lock'):''),'gold')+'</div>'+
 (h&&!available(first,h)?'<p class="centered">'+T('この章のボスを倒すとハード解放！','Beat this act’s boss to unlock Hard.')+'</p>':'')+
 '<div class="stagegrid">'+Array.from({length:6},(_,k)=>{
  const n=first+k,idx=n+(h?36:0),s=P.stars[idx],ok=available(n,h);
  return button('stage:'+n,'<span>'+code(n)+(boss(n)?'　BOSS':'')+'</span><b>'+L(names[n])+'</b>'+(ok?stars(s):icon('lock'))+(s?'<span class="sub">'+P.times[idx]+T('秒','s')+'</span>':''),'stage item '+(P.stage===n&&P.hard===h?'selected':''),!ok)
 }).join('')+'</div></div>',home,'map')
}
function stageInfo(n){
 const h=hardView,arr=[...new Set(crews[chapter(n)][n%6])];if(boss(n))arr.push(12+chapter(n));
 sheet(titleStage(n,h),'<div class="stack centered"><p>'+T('出現する敵','Enemy lineup')+'</p><div class="row center" style="flex-wrap:wrap">'+arr.map(i=>'<div style="width:72px;font-size:13px">'+pic(i,true)+L(foes[i])+'</div>').join('')+'</div>'+
 '<div class="item">'+T('勝利・自工場HP70%以上・','Win · 70% base HP · ')+limit(n,h)+T('秒以内','s or less')+'</div>'+(boss(n)?'<div class="item">'+L(specials[chapter(n)])+'　'+specials[chapter(n)][2+Number(P.en)]+'</div>':'')+
 '<div class="crew">'+P.team.map(i=>'<div>'+pic(i)+'Lv.'+P.lv[i]+'</div>').join('')+'</div>'+
 '<div class="actions">'+button('set:'+n,T('選択して戻る','Select'))+button('launch:'+n,icon('play')+T('出撃する','Battle'),'gold big')+'</div></div>',mapPage,'',true)
}
const labName=()=>T('防衛ラボ','Defense lab');
const labButton=from=>button('lab:'+from,icon('shield')+labName()+'　'+sum(P.defense)+'/'+defenseTotal,'sky labOpen');
const labValues=(i,l)=>[
 l?'+'+l*2+'%':'0%', l?'−'+l*6+'%':'0%', T('工場 '+l+'%・ロボ '+l*4+'%','Base '+l+'% · Bots '+l*4+'%'),
 'Lv.'+(12+l)+(l?' (+'+l*12+'%)':''), l?'−'+l*5+'%':'0%'
][i];
function labCard(a,i){
 const {level:l,wave,cost:n,max,locked,can}=researchStatus(i);
 const descriptions=[
 T('ボスの大技を全体放電で止めるとゲージが戻る。','Recover charge when Pulse cancels a boss move.'),
 T('味方ロボがボスから受けるダメージを軽減。','Bots take less damage from bosses.'),
 T('WAVE突破ごとに、自工場と生存ロボのHPを回復。','Restore base and surviving bot HP after every wave.'),
 T('Lv.12の全ロボの耐久と攻撃力・修理力が上がる。','Boost HP, attack and repair power for all Lv.12 bots.'),
 T('全ロボの出撃に必要な電力を節約。','Reduce the power cost of deploying any bot.')
 ];
 const next=locked?(!P.stars[5]?T('1-6のあと、WAVE '+wave+' 突破で解放','Clear 1-6, then wave '+wave+' to unlock'):T('WAVE '+wave+' 突破で解放','Clear wave '+wave+' to unlock')):!can&&!max?T('あと '+(n-P.gold).toLocaleString('en-US')+' ナット','Need '+(n-P.gold).toLocaleString('en-US')+' more nuts'):'';
 const tag=max?'<span class="labMax">MAX</span>':button('research:'+(i*10+l),T('強化','Upgrade')+money(n),'gold buyLab',!can,T(L(a)+'を強化　'+n+'ナット','Upgrade '+L(a)+' for '+n+' nuts'));
 return '<section class="labCard lab'+i+'"><div class="labTitle"><div class="labIcon">'+icon(a[2])+'</div><div><h3>'+L(a)+'</h3><div class="pips">'+a[3].map((_,j)=>'<i class="'+(j<l?'lit':'')+'"></i>').join('')+'<small>Lv.'+l+'/'+a[3].length+'</small></div></div></div><p>'+descriptions[i]+'</p>'+
 '<div class="labBottom"><div><b>'+labValues(i,l)+'</b>'+(!max?'<small>'+T('次　','Next ')+labValues(i,l+1)+'</small>':'')+'</div>'+tag+'</div>'+
 (next?'<div class="labNote">'+(locked?icon('lock'):'')+next+'</div>':'')+'</section>';
}
let labFrom=0;
function defenseLab(from,keep=0){
 labFrom=from;
 const leave=from===1?survival:from===2?()=>{G=null;paused=false;survival()}:()=>garage();
 const title='<div class="labIntro"><div><strong>'+T('無限防衛専用','Survival only')+'　<span>BEST '+P.wave+'</span></strong><p>'+T('突破したWAVEに応じて解放。ナットで永久強化！','Clear waves to unlock permanent upgrades. Spend nuts to build them.')+'</p></div>'+pic(owned(15)?15:0)+'</div>';
 sheet(labName(),title+'<div class="labGrid">'+list(defenseTree,labCard)+'</div><div class="actions labExit">'+button('back',from===0?T('整備室へ','Garage'):T('無限防衛へ','Survival'))+(P.stars[5]?button('endless',icon('play')+T('防衛開始','Start survival'),'gold'):'')+'</div>',leave,'shield',false,true,keep);
}
function survival(){
 const ok=!!P.stars[5];
 const crew='<div class="crew labCrew">'+P.team.map(i=>'<div>'+pic(i)+'<small'+(defenseLevel(i)>12?' class="boosted"':'')+'>Lv.'+defenseLevel(i)+'</small></div>').join('')+'</div>';
 sheet(T('無限防衛','Survival'),'<div class="stack centered"><h3>BEST　WAVE '+P.wave+'</h3><p>'+T('4ウェーブごとにボスが出現。自工場が壊れるまでに突破したウェーブ数を競おう。','A boss appears every fourth wave. Keep your factory standing to beat your record.')+'</p>'+
 (ok?crew+labButton(1)+button('endless',icon('play')+T('防衛開始','Start survival'),'gold big'):'<b>'+T('1-6 クリアで解放','Clear 1-6 to unlock')+'</b>')+'</div>',mapPage,'burst',true);
}
function botTile(i,mode){
 const bad=mode==='enemy',slot=P.team.indexOf(i),a=bad?foes[i]:bots[i],vis=bad?P.seen.includes(i):owned(i);
 return button(mode+':'+i,'<div class="'+(!vis?'unknown':'')+'">'+pic(i,bad)+'</div><b>'+(vis?L(a):'???')+'</b><small>'+(vis?(bad?L(skills[a[3]]):'Lv.'+P.lv[i]+'　'+a[4]+'⚡'):T('未解放','Locked'))+'</small>','bot'+(!bad&&slot>=0?' selected':'')).replace('data-do=', 'data-slot="'+(slot+1)+'" data-do=')
}
function garage(keep=0){
 const content=tab===0?'<div class="stack"><div class="panel"><div class="spread"><b>'+T('出撃メンバー','Active team')+'</b><small class="sub">'+T('タップで強化・交代','Tap to upgrade or swap')+'</small></div><div class="crew" style="margin-top:9px">'+P.team.map(i=>button('unit:'+i,pic(i)+L(bots[i]))).join('')+'</div></div><h3>'+T('所有ロボ','Unlocked')+' '+bots.filter((a,i)=>owned(i)).length+' / 16</h3><div class="grid">'+list(bots,(_,i)=>botTile(i,'unit'))+'</div></div>':
 '<div class="list">'+list(techs,(a,i)=>'<div class="item spread"><div class="row">'+icon(a[4])+'<div>'+L(a)+' Lv.'+P.tech[i]+'<div class="sub">'+a[2+Number(P.en)]+' +'+P.tech[i]*a[5]+(i===1?'':'%')+'</div></div></div>'+(P.tech[i]<8?cost('tech:'+i,T('強化','Up'),techPrice(i)):'MAX')+'</div>')+'</div>';
 sheet(labelGarage(),'<div class="tabs">'+button('tab:0',T('ロボ・編成','Team'),tab?'':'on')+button('tab:1',T('工場強化','Factory'),tab?'on':'')+button('lab:0',labName(),'sky')+'</div>'+content,home,'garage',false,true,keep)
}
function book(keep=0){
 const a=catalog?foes:bots;
 sheet(labelBook(),'<div class="tabs">'+button('catalog:0',T('仲間','Allies')+' '+bots.filter((a,i)=>owned(i)).length+'/16',catalog?'':'on')+button('catalog:1',T('敵','Rivals')+' '+P.seen.length+'/18',catalog?'on':'')+'</div><div class="grid">'+list(a,(_,i)=>botTile(i,catalog?'enemy':'entry'))+'</div>',home,'book',false,false,keep)
}
let inspectMode='unit',inspected=0;
function unit(i,mode){
 inspectMode=mode;inspected=i;
 const bad=mode==='enemy',a=bad?foes[i]:bots[i],vis=bad?P.seen.includes(i):owned(i),info=skills[a[3]],l=P.lv[i],v=bad?{hp:a[4],atk:a[5]}:stats(i),slot=P.team.indexOf(i);
 const ledger=[[T('耐久','HP'),v.hp],[a[3]==='heal'?T('修理','Repair'):T('攻撃','Power'),v.atk],[T('射程','Range'),a[bad?6:8]],[T('移動','Speed'),a[bad?7:9]],[T('攻撃間隔','Interval'),a[bad?8:10]+'s']];
 if(!bad)ledger.push([T('再出撃','Reload'),a[5]+'s']);
 const locked=bad?T('戦闘で出会うと登録されます。','Encounter this enemy in battle.'):T('解放条件　','Unlock · ')+need(i);
 const level=l===12?'MAX':T('次の強化　耐久 +','Next HP +')+(stats(i,l+1).hp-v.hp)+T('　威力 +',' · Power +')+(stats(i,l+1).atk-v.atk);
 sheet(vis?L(a):'???','<div class="stack">'+(vis?
 '<div class="detail">'+pic(i,bad)+'<div><h3>'+(bad?T('敵の基礎能力','Base stats'):'Lv.'+l+'　'+icon('bolt')+a[4])+'</h3><span class="pill">'+L(info)+'</span><p>'+info[2+Number(P.en)]+'</p></div></div><div class="ledger">'+ledger.map(e=>'<div><span>'+e[0]+'</span><strong>'+e[1]+'</strong></div>').join('')+'</div>'+
 (bad?'<p class="sub">'+(i>11?L(specials[i-12])+' · '+specials[i-12][2+Number(P.en)]+'<br>':'')+T('実際の強さはステージで変わります。','Strength scales with the stage.')+'</p>':'<p class="sub centered">'+T('Lv.5 で進化、Lv.10 で究極進化','Evolves at level 5 and again at level 10')+'<br>'+level+'</p><div class="actions">'+button('swap:'+i,slot>=0?T('交代する','Swap out'):T('編成に入れる','Add to team'))+(l<12?cost('level:'+i,T('強化','Upgrade'),price(i)):'')+'</div>'):'<p class="centered">'+locked+'</p>')+'</div>',()=>mode==='unit'?garage(scroll):book(scroll),'garage',true,!bad)
}
function swap(i){
 const slot=P.team.indexOf(i);
 const picks=slot<0?P.team:bots.map((a,j)=>j).filter(j=>owned(j)&&!P.team.includes(j));
 sheet(T('交代相手を選択','Choose a replacement'),'<div class="stack"><h3>'+L(bots[i])+'</h3>'+(picks.length?'<div class="grid">'+picks.map(j=>botTile(j,'replace')).join('')+'</div>':'<p>'+T('控えロボがいません。1-2でダッシュが仲間になります！','No reserves yet. Clear 1-2 to unlock Dash!')+'</p>')+'</div>',()=>unit(i,inspectMode),'garage')
}
function cup(keep=0){
 const order=missions.map((_,i)=>i).sort((a,b)=>Number(ready(b))-Number(ready(a))||Number(P.claims.includes(a))-Number(P.claims.includes(b)));
 sheet(labelCup(),'<div class="list">'+order.map(i=>{
  const a=missions[i],done=P.claims.includes(i);
  return '<div class="spread item"><div>'+L(a)+'<div class="sub">'+Math.min(a[3],a[2]())+' / '+a[3]+'</div></div>'+(done?'<span class="pill">'+T('達成済','Done')+'</span>':button('claim:'+i,(ready(i)?T('受取','Claim'):'')+money(a[4]),ready(i)?'gold':'',!ready(i)))+'</div>'
 }).join('')+'</div>',home,'cup',false,true,keep)
}
function settings(){
 const row=(txt,k)=>'<div class="spread"><b>'+txt+'</b>'+button('toggle:'+k,P[k]?'ON':'OFF',P[k]?'sky':'')+'</div>';
 sheet(T('設定','Settings'),'<div class="stack"><div class="spread">'+T('言語','Language')+button('lang',T('English','日本語'))+'</div>'+row('BGM','music')+row(T('効果音','Effects'),'fx')+row(T('画面の揺れ','Screen shake'),'shake')+
 (document.fullscreenEnabled?button('full',icon('full')+T('全画面切替','Fullscreen')):'')+button('backup',T('データの引き継ぎ','Transfer progress'))+
 '<p class="sub">'+T('進行状況はこのブラウザに自動保存されます。別の端末やブラウザで続けるときは引き継ぎコードを使ってください。','Progress saves to this browser. Transfer a code to continue on another browser or device.')+'</p></div>',home,'gear',true)
}
function backup(){
 sheet(T('データの引き継ぎ','Transfer progress'),'<div class="stack"><p>'+T('このコードをコピーして保管してください。復元する場合は以前のコードに貼り替えてください。','Copy and keep your code. To restore, replace the text below with a previous code.')+'</p><textarea id="data" spellcheck="false">'+btoa(JSON.stringify(P))+'</textarea><div class="actions">'+button('copy',T('コピー','Copy'),'gold')+button('restore',T('復元する','Restore'))+'</div></div>',settings,'gear',true)
}
let transfer=null;
function help(){
 const tips=[
 ['play','赤い工場を止めよう！','Stop the red factory!','左の青い工場が自分の拠点。下のロボを押して出撃！ 自動で右へ進みます。長押しで連続出撃。','Your blue factory is on the left. Tap a card to deploy a robot. Hold to repeat. They move and attack automatically.'],
 ['bolt','電力をやりくり','Manage power','電力は時間で回復。発電機を強化すると毎秒の発電量と上限が増えます。発電機は毎戦Lv.1から。','Power regenerates. Upgrade your generator to increase income and capacity. It resets each battle.'],
 ['garage','前衛と後衛','Build a line','カベ吉を先に出し、後ろからスパコで攻撃。整備室ではナットを使って永久強化できます。','Send Brick up front, then Sparky behind. Spend nuts in the garage for permanent upgrades.'],
 ['burst','必殺技を使う','Use your pulse','ゲージが満タンになると全体放電！ 敵全体を押し戻し、仲間の耐久も18%回復。ボスの大技は警告中の放電で阻止！ ボスを先に倒すと敵工場を壊せます。','At full charge, use Pulse to push enemies back and heal allies by 18%. Pulse during a warning to cancel the boss move. Defeat the boss before destroying its factory.'],
 ['star','星を3つ集めよう','Collect three stars','勝利、自工場HP70%以上、目標時間以内で各1つ。110秒で攻撃力が両軍上昇、180秒で時間切れ。','Earn stars for victory, keeping 70% base HP and beating the target time. Both armies hit harder after 110s. Time runs out at 180s.'],
 ['shield','無限防衛の育成','Survival upgrades','整備室の防衛ラボで、無限防衛だけに効く強化を購入できます。1-6で無限防衛が解放され、WAVE 4突破から強化できます。','Beat 1-6 to unlock Survival. Clear wave 4 to start buying permanent Survival upgrades in the Garage.'],
 ['gear','キーボード','Keyboard','1～5 で出撃、G で発電機、スペースで放電、Esc で一時停止。','1–5 deploy · G generator · Space pulse · Esc pause.']
 ];
 sheet(T('遊び方','How to play'),'<div class="list">'+tips.map(a=>'<div class="row item">'+icon(a[0])+'<div><h3>'+a[1+Number(P.en)]+'</h3><p>'+a[3+Number(P.en)]+'</p></div></div>').join('')+button('back',T('わかった！','Got it!'),'gold big')+'</div>',G?pauseGame:home,'help')
}
const actions={
 lab:from=>defenseLab(from),
 research(key){
  const i=Math.floor(key/10),level=key%10;
  if(!research(i,level))return;
  const keep=$('content').scrollTop;
  sfx('level');defenseLab(labFrom,keep);
  const card=overlay.querySelector('.lab'+i);
  card.classList.add('justBuilt');
  const target=card.querySelector('button');
  if(target&&!target.disabled)target.focus({preventScroll:true});
  toast(L(defenseTree[i])+' Lv.'+P.defense[i]+'！');
 },
 back(){backAction?.()},home,map(){viewChapter=chapter(P.stage);hardView=P.hard;mapPage()},
 world(i){viewChapter=i;mapPage()},hard(v){hardView=!!v;mapPage()},stage:stageInfo,
 set(n){P.stage=n;P.hard=hardView;save();home()},launch(n){P.stage=n;P.hard=hardView;save();start(n,P.hard)},
 go(){start(P.stage,P.hard)},survival,endless(){start(0,false,true)},
 garage(){tab=0;garage()},tab(i){tab=i;garage()},book(){catalog=0;book()},catalog(i){catalog=i;book()},
 unit(i,k){scroll=$('content').scrollTop;unit(i,k)},swap,
 replace(j){let i=inspected;const a=P.team.indexOf(i),b=P.team.indexOf(j);if(a<0&&b>=0)P.team[b]=i;else if(a>=0&&b<0)P.team[a]=j;save();tab=0;garage();toast(T('出撃メンバーを変更しました','Team updated'))},
 level(i){if(P.lv[i]<12&&P.gold>=price(i)){P.gold-=price(i);P.lv[i]++;save();sfx('level');unit(i,inspectMode);toast(L(bots[i])+([5,10].includes(P.lv[i])?T('が進化した！',' evolved!'):' Lv.'+P.lv[i]))}},
 tech(i){if(P.tech[i]<8&&P.gold>=techPrice(i)){P.gold-=techPrice(i);P.tech[i]++;save();sfx('level');garage($('content').scrollTop)}},
 cup(){cup()},claim(i){if(ready(i)){P.gold+=missions[i][4];P.claims.push(i);save();sfx('level');cup();toast('+'+missions[i][4]+T(' ナット',' nuts'))}},
 sound(){P.fx=P.music=!(P.fx||P.music);save();home();sfx('tap')},
 settings,help,lang(){P.en=!P.en;arcade?.select(T("ja","en"));save();home();settings()},toggle(k){P[k]=!P[k];save();settings()},
 full(){(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>toast(T('全画面表示に対応していません','Fullscreen unavailable')))},
 backup,async copy(){const a=$('data');a.select();try{await navigator.clipboard.writeText(a.value);toast(T('コピーしました','Copied'))}catch{if(document.execCommand('copy'))toast(T('コピーしました','Copied'))}},
 restore(){try{transfer=checked(JSON.parse(atob($('data').value.trim())));sheet(T('復元の確認','Confirm restore'),'<div class="stack"><p>'+T('現在のデータを上書きします。復元するデータのクリア数　','This will replace this device’s save. Stages cleared · ')+count(transfer)+'/36</p>'+button('confirm',T('上書きして復元','Replace and restore'),'red')+'</div>',backup,'gear',true)}catch{toast(T('コードを確認してください','Check the transfer code'))}},
 confirm(){if(transfer){transfer.en=P.en;P=transfer;transfer=null;save();home()}}
};
actions.entry=actions.enemy=actions.unit;
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-do]');if(!b||b.disabled)return;
 const [k,v]=b.dataset.do.split(':');audio();if(!['sound','deploy','pulse'].includes(k))sfx('tap');
 actions[k]?.(k==='toggle'?v:+v,k)
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){if(backAction)backAction();else if(G&&G.won===null&&!paused)pauseGame();return}
 if(!G||paused||G.won!==null)return;
 if(e.code==='Space'||e.key.toLowerCase()==='g'||/^[1-5]$/.test(e.key)){
 e.preventDefault();audio();if(e.code==='Space')actions.pulse();else if(e.key.toLowerCase()==='g')actions.boost();else send(+e.key-1)
 }
});
let arcade=null;
try{if(parent!==window)arcade=parent.gamePref}catch{}
if(arcade)P.en=arcade.current()==='en';
home();
