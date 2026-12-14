import {opening,choices,cost,waiting,orders,shipped,installed} from './founding.js'
import {face} from './events.js'
import {size} from './industry.js'
import {machines} from './sim.js'
const names=[...machines,['コンベア','Conveyors']]
const manual=[
 ['材料を切り出す','Cut the blank'],['手動プレスを引く','Pull the lever'],['部品を組み付ける','Assemble parts'],
 ['寸法を測る','Check dimensions'],['箱に詰めて出荷','Pack and ship']
]
const short=[['材料準備','Feed'],['プレス','Press'],['組立','Assembly'],['検査','Check'],['梱包','Pack'],['搬送','Transfer']]
const notes=[
 ['「古い機械の部品でね。見本どおりに、取付プレートを1枚作ってくれないか？」','“My old machine needs a mounting plate. Can you make one from this sample?”'],
 ['「ぴったりだ！　同じものをもう2枚頼むよ」','“It fits! Can you make two more?”'],
 ['「次は3枚。運ぶ手間を減らせば、もっと作れるよな」','“Three this time. Let’s spend less time carrying parts.”'],
 ['「このプレート、うちの別のラインでも使いたいんだ」','“We’d like these on another line, too.”'],
 ['「今度は4枚。いつも同じ寸法で届くから助かるよ」','“Four more, please. Every plate fits perfectly.”'],
 ['「5枚お願い。次からは毎日届けてもらえるかい？」','“Could we have five more? And a regular supply after that?”'],
 ['「もう、きみが材料を置かなくても動くんだな」','“It even feeds its own material now.”']
]
const benefits=[
 ['材料の投入も自動に。注文を出さなくても生産が続きます。','The line now feeds itself and runs continuously.'],
 ['「あの機械がまた動いたよ！」森さんから追加注文です。今度はレバーを引く作業を機械に任せます。','“It runs again!” Mori needs more parts. A used press can take care of the lever.'],
 ['手組みの工程をロボットへ。1個の組立が7.4秒から5秒になります。','Let the robot assemble parts in 5s instead of 7.4s.'],
 ['検査を自動化。1個の測定が4.6秒から3.1秒になります。','Automate inspection to cut each check from 4.6s to 3.1s.'],
 ['梱包を自動化。手作業は材料の投入だけになります。','Automate packing. Only loading materials remains.'],
 ['作業台をコンベアでつなぎます。仲間と一緒に、複数の製品を同時に加工できます。','Conveyors connect the benches. Your team can work on several parts at once.']
]
export function foundingUI({tr,text,button,money,icon,point,reconcile}){
 const host=document.getElementById('origin'),pin=document.getElementById('benchPin')
 const strip=document.getElementById('plants')
 let last='',bar=''
 function update(s,speed){
  const f=s.foundry
  if(!opening(s)){host.hidden=pin.hidden=true;last=bar='';return}
  host.hidden=false
  const n=f.bought.length,ready=waiting(s),first=!n&&!ready
  const stage=[0,1,2,3,4].find(i=>s.stations[i].item!==null)
  const link=s.links.findIndex(q=>q.length)
  const label=n===6?tr('自動運転','Automatic'):first?tr('手作業','By hand'):tr('自動化','Automated')
  const key=[n,speed,label].join()
  if(key!==bar||!strip.querySelector('.factoryPhase')){
   bar=key
   const bars=Array.from({length:6},(_,j)=>'<i class="'+(j<n?'filled':'')+'"></i>').join('')
   strip.innerHTML='<div class="factoryPhase"><strong>'+tr('創業編','Origins')+'</strong><span>'+label+'　'+n+'/6</span><b>'+bars+'</b></div>'+
    button('pause',icon(speed?'pause':'play')+tr(speed?'一時停止':'再開',speed?'Pause':'Resume'),'','handPause')+
    button('title',tr('保存して戻る','Save & exit'),'','handExit')
  }
  const btn=(a,txt,cls='primary',disabled=false)=>button(a,txt,'',cls,disabled?'disabled':'')
  const tally=shipped(s)
  const idle=f.ready===0
  const i=stage??Math.max(link,0)
  const active=s.stations.findLastIndex((c,j)=>c.item!==null&&c.f<.98&&!c.aided&&!installed(s,j))
  const todo=first?f.ready:active
  let title,copy,small,commands='',focus=-1
  if(!speed){
   small=tr('一時停止中','PAUSED');title=tr('作業をお休みしています','Taking a break')
   copy=tr('製品は今の状態で待っています。','Your work is right where you left it.');commands=btn('pause',tr('作業を再開','Resume'))
  }else if(n===6){
   small=tr('第1工場　/　連続生産','PLANT 01　/　CONTINUOUS')
   title=tr('初めての自動運転','The first hands-free run')
   copy=tr('手を離して見てみよう。最初の1枚が出荷されると、森さんから定期契約金 ¥2,500 が届きます。','Watch the first automatic shipment earn a ¥2,500 supply contract from Mori.')
   commands='<strong class="autoBadge">'+tr('自動出荷を待っています','Running automatically')+'</strong>'
  }else if(ready){
   const options=choices(f),a=options[0]
   small=tr('納品完了　＋','DELIVERED　+')+money(orders[n]*220)+tr('　/　導入費 ','　/　COST ')+money(cost(f))
   title=n===2?tr('どちらを先に自動化する？','Which comes first?'):n===0?tr('初めての売上で中古プレスを買おう','Your first machine'):n===5?tr('最後の手作業を機械に任せよう','Automate the last task'):tr('次は','Next · ')+text(short[a])+tr('を自動化','')
   copy=n===2?tr('ロボットなら組立を2.4秒短縮。検査機を先に選ぶと、森さんから品質奨励金 ¥440。','The robot saves 2.4s per assembly. Inspection first earns a ¥440 quality bonus.'):text(benefits[a])
   commands=options.map((k,j)=>btn('install:'+k,text(names[k])+tr('を導入',' · Buy'),j?'secondary':'primary')).join('')
   focus=a<5?a:-1
  }else if(first){
   small=tr('港町製作所　森さん　/　最初の注文','HARBOR WORKS　/　FIRST ORDER')
   title=tr('町工場のはじまり','A workshop of your own')
   copy=text(notes[0])
   if(i||link>=0){
    title=tr('手作業で、最初の1枚を','Your first plate by hand')
    copy=tr('供給 → プレス → 組立 → 検査 → 梱包。完成品を届けると、手元に ¥220 が残ります。','Feed, press, assemble, check and pack for a ¥220 profit.')
   }
   const busy=todo<0
   focus=todo>=0?todo:stage??-1
   commands=btn('craft',busy?(link>=0?tr('次の台へ運んでいます','Carrying the part'):text(short[i])+tr('中…','…')):(todo+1)+'/5　'+text(manual[todo]),'primary',busy)
  }else{
   small=tr('港町製作所　森さん　/　追加注文 ','HARBOR WORKS　/　ORDER ')+(n+1)
   title=tr('取付プレート　','Mounting plates　')+tally+' / '+orders[n]+tr('枚','')
   copy=idle?text(notes[n]):tr('「手伝う」で手作業を短縮。そのままでも、この注文分は仕上がります。','Help with a manual step to shorten it, or let your team finish this order.')
   if(idle){focus=0;commands=btn('craft',tr(orders[n]+'枚の製作を開始','Make '+orders[n]+' plates'))}
   else{
    focus=active>=0?active:-1
    commands=btn('helpHand',active>=0?text(short[active])+tr('を手伝う',' · Help'):tr('製作中…','In progress…'),'secondary',active<0)
   }
  }
  const html='<div class="originCopy"><small>'+small+'</small><strong>'+title+'</strong><p>'+copy+'</p></div><div class="originActions">'+commands+'</div>'
  if(last!==html){
   const template=document.createElement('template')
   template.innerHTML=face(0,ready||n>0?1:0)+html
   reconcile(host,template.content)
   last=html
  }
  pin.hidden=focus<0
  if(focus>=0){
   const [x,z]=s.pos[focus],[a,b]=point(x,focus===1?2.64:2.22,z)
   pin.textContent=text(short[focus])
   pin.style.left=Math.min(innerWidth-47,Math.max(a,47))+'px'
   pin.style.top=Math.max(strip.getBoundingClientRect().bottom+10,b-47)+'px'
   if(b>=host.getBoundingClientRect().top||a<0||a>innerWidth)pin.hidden=true
  }
 }
 return update
}
const letters=[
 ['あの一枚から','The first plate','「古い機械がまた動いたよ。これからも頼むぞ」手で仕上げた最初の一枚が、定期契約につながった。','“That old machine runs again!” Your handmade sample earned a standing order.'],
 ['隣の空き地','The empty lot','「今度は、うちの新しいラインも頼めるかい？」森さんの注文をきっかけに、自分で設計した工場から初出荷。','“Could you build our new line too?” Your first custom plant shipped its first part.'],
 ['手のひらの工場','A factory in miniature','かつて手で組んだ部品を、今では自分たちの設備が使う。複合製品を初出荷した。','Parts you once made by hand now power larger assemblies. Your first combined product has shipped.'],
 ['五つの工場、一つの約束','Five factories, one promise','森さんと握手を交わした。4工場同時納品を成功させ、小さな町工場が「工場王」になった。','Four coordinated deliveries secured the Factory Tycoon title. Mori shook your hand.'],
 ['海を渡る荷物','Across the sea','「うちの部品が海外に行くんだって？」最初の輸出を見送る森さんは、自分のことのように喜んだ。','“Our parts are headed overseas?” Mori waved as the first export departed.'],
 ['世界のラインへ','A world of machines','10棟の工場が世界とつながった。あの日の取付プレートは、今も森さんの機械で働いている。','Ten plants now serve the world. That first plate still sits in Mori’s machine.']
]
export function memories(s){
 return [!!s.foundry?.finished,size(s)>1&&[s.wing,...Object.values(s.other||{})].some(w=>w.no===2&&w.counts.some(Boolean)),s.counts.slice(3,6).some(Boolean),!!s.royal?.won,s.biz.exports>0,!!s.biz.global]
}
export function storyBook(s,tr,button,full=false){
 const flags=memories(s),n=flags.filter(Boolean).length
 if(!s.foundry?.finished)return ''
 if(!full)return button('journal',tr('森さんと工場の歩み','The story so far')+'　'+n+' / 6　›','','button')
 const tasks=[['初の自動出荷','First automated shipment'],['第2工場から出荷','Ship from Plant 02'],['複合製品を出荷','Ship a combined product'],['最終受注に成功','Complete the final contract'],['初めての輸出','Export a shipment'],['世界企業を達成','Go global']]
 return letters.map(([ja,en,j,e],i)=>'<div class="storyLetter"><small>'+(flags[i]?'✓ ':'')+tr(...tasks[i])+'</small><b>'+tr(ja,en)+'</b>'+(flags[i]?'<p>'+tr(j,e)+'</p>':'')+'</div>').join('')
}
