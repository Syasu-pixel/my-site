import {forecast,requirements} from './planning.js'
import * as E from './industry.js'
import {catalog,machines} from './sim.js'
import {kinds} from './factory.js'

const clients=[
 ['港町製作所','Harbor Works','購買・森','Mori · Buyer','#237b88','#5f3029'],
 ['あおば精工','Aoba Precision','生産管理・青木','Aoki · Planner','#3764ac','#253448'],
 ['白峰電機','Summit Electric','調達・丹羽','Niwa · Buyer','#66549b','#683721'],
 ['北辰トレード','North Star Trade','物流・山口','Yamaguchi · Logistics','#ac5e27','#273041']
]
export function face(i=0,mood=0){
 const [,,,,coat,hair]=clients[i]||clients[0],angry=mood<0
 const eyes=[30,50].map(x=>'<ellipse cx="'+x+'" cy="40" rx="2.7" ry="4" fill="#192839"/><circle cx="'+(x-1)+'" cy="39" r="1" fill="white"/>').join('')
 const brow=angry?'M23 30l12 5m10 0 12-5':'M24 32q5-4 11-1m10 0q6-3 11 1'
 const mouth=angry?'M32 54Q40 43 48 54L47 58H33Z':mood?'M31 49Q40 52 49 49Q40 65 31 49':'M34 50Q40 55 46 50'
 const hairline=['M15 39Q8 8 36 6Q59 1 66 28L62 43 54 25Q32 28 24 19L18 41Z','M13 35Q5 7 36 5L56 1 52 9Q71 10 63 40L55 23 46 22 42 28 24 23 17 40Z','M13 36Q4 4 43 5Q69 6 66 44L59 40 48 19Q38 30 21 26L17 41Z','M14 43Q5 0 40 6Q68 2 65 39L59 38 53 18Q40 25 27 19L18 40Z'][i]||''
 return '<svg class="clientFace" viewBox="0 0 80 80" aria-hidden="true"><rect width="80" height="80" rx="17" fill="'+(angry?'#ffaea0':mood?'#aeffe0':'#ccedf9')+'"/>'+
 (i===0||i===2?'<path fill="'+hair+'" d="M14 27L10 60Q36 72 70 60L65 23Z"/>':'')+
 '<path fill="'+coat+'" d="M8 80Q10 60 39 60Q70 60 72 80Z"/><path fill="white" d="M27 61L40 79 53 61Z"/><path fill="#f39e27" d="M35 63L40 76 45 63Z"/>'+
 '<g class="speaking"><path fill="#ffc08d" d="M20 38C6 30 6 51 20 49M60 38C74 30 74 51 60 49"/><rect x="16" y="10" width="48" height="54" rx="23" fill="'+(angry?'#ffad7e':'#ffca9b')+'"/><path fill="'+hair+'" d="'+hairline+'"/>'+
 '<g fill="#f58172" opacity=".7"><ellipse cx="23" cy="47" rx="5" ry="2"/><ellipse cx="57" cy="47" rx="5" ry="2"/></g>'+eyes+
 '<path d="'+brow+'" fill="none" stroke="'+hair+'" stroke-linecap="round" stroke-width="3"/>'+
 (i%2?'<path d="M21 37H37V43Q28 51 21 43ZM43 37H59V43Q52 51 43 43ZM37 39H43" fill="none" stroke="#284354" stroke-width="2"/>':'')+
 '<path class="mouth" fill="'+(mood?'#8c3033':'none')+'" d="'+mouth+'" stroke="#863428" stroke-linecap="round" stroke-width="2"/></g>'+
 (angry?'<path stroke="#cb2d21" stroke-width="3.6" fill="none" d="M60 6Q61 13 53 12M66 6Q66 13 74 12M53 18Q61 17 60 25M74 18Q65 17 66 25"/>':'')+'</svg>'
}
export function customerMessage(o,tr,text,money,button){
 const [jp,en,j,e]=clients[o.client]||clients[0],part=text(catalog[o.item]),short=o.qty-o.filled
 const concerns=[
  ['こっちの組立ライン、もう止まりそうですよ！','Our assembly line is about to stop!'],
  ['次のシフトに間に合わないじゃないですか！','We’re going to miss our next shift!'],
  ['全数そろわないと出荷できません！','We can’t ship a partial batch!'],
  ['港でトラックが待っているんですよ！','Our truck is waiting at the port!']
 ]
 const line=o.won?tr(part+'、'+o.qty+'個すべて届きました。助かりました！','All '+o.qty+' units of '+part+' arrived on time. Thank you!'):
 tr('ちょっと、納期を過ぎていますよ！ '+part+'があと'+short+'個足りません。','It’s past the deadline! We’re short '+short+' × '+part+'.')
 return face(o.client,o.won?1:-1)+'<div><b>'+tr(jp,en)+'　'+tr(j,e)+'</b><p>'+line+'</p><p class="retort">'+(o.won?tr('次の注文もお願いしますね。','We’ll call again!'):text(concerns[o.client]||concerns[0]))+'</p><strong>'+
 (o.won?tr('納品成功　+','Delivered  +')+money(o.bonus)+tr('　信用 +4',' · Trust +4'):tr('クレーム　ボーナスなし・信用 −7','Complaint · No bonus · Trust −7'))+'</strong></div>'+button('ack','×','','dismiss','aria-label="'+tr('確認して閉じる','Dismiss')+'"')
}
export const seconds=t=>Math.floor(Math.max(0,Math.ceil(t))/60)+':'+String(Math.max(0,Math.ceil(t))%60).padStart(2,'0')
const symptoms=[
 ['何も流れていないのに、検出ランプが点いたままです。','The part sensor stays lit with an empty lane.'],
 ['搬送口にワークが重なり、先に進みません。','Parts have piled up at the transfer point.'],
 ['運転指令は出ていますが、駆動軸が回りません。','The drive shaft is stationary with a run signal.'],
 ['アームが待機位置からずれて、原点の表示が消えています。','The arm is off its standby position. The home light is out.']
]
export function eventPanels({get,tr,text,money,action,row,button,track,split,drill}){
 const plant=n=>tr('第'+n+'工場','Plant '+E.indexName(n))
 const client=n=>text(clients[n]||clients[0])
 const place=({p,c,i})=>plant(p)+' · '+(p===1?text(machines[i]):E.coord(E.plant(get(),p),i)+' '+text(kinds[c.k]))
 const status=({c,t})=>!t.staff?tr('出動待ち','Queued'):get().clock<t.at?tr('現場へ移動中','Running'):t.kind?tr('修理中','Repairing'):tr('点検中','Servicing')
 const agent=k=>k==='lead'?tr('班長','Lead'):k==='help'?tr('応援班','Backup'):k[0]==='h'?tr('アルバイト','Temp')+' #'+k.slice(1):tr('保全員','Tech')+' #'+k.slice(1)
 function repair(id){
  const s=get(),b=s.biz,all=E.calls(s),faults=all.filter(j=>j.t.kind)
  const queued=faults.filter(j=>!j.t.staff)
  const selected=all.find(j=>j.t.id===id)||queued.find(j=>!j.t.solved)||queued[0]||faults[0]||all[0]
  let body=''
  if(drill){
   const o=b.orders.find(x=>x.code==='trial')
   const start=split([action('drill:1',tr('1台故障','Single fault'),true),action('drill:3',tr('3台同時故障','Triple fault'))])
   const quit=action('title',tr('タイトルへ戻る','Back to title'))
   if(!o||o.late||o.done){
    body='<div class="brief trialBrief"><em>'+tr('練習専用　/　セーブに影響なし','PRACTICE　/　NO SAVE')+'</em><strong>'+
      (!o?tr('50秒でプレートを6個納品','Ship 6 plates in 50 seconds'):o.done?tr('納品成功！　+¥2,000','Delivered!　+¥2,000'):tr('時間切れ　','Time up　')+o.filled+' / '+o.qty)+'</strong>'+
      '<p>'+tr('注文を受けた瞬間に設備が故障。復旧すると出荷分が自動で納品されます。','The line breaks down when the order arrives. Repair it to resume shipping automatically.')+'</p></div>'+
      '<ol class="lessonList"><li>'+tr('症状を読んで原因を選ぶ','Read the symptoms and identify the fault')+'</li><li>'+tr('正解すると班長が走って修理','The lead runs over to repair it')+'</li><li>'+tr('複数台ならアルバイトを増員','Hire temps for simultaneous repairs')+'</li></ol>'+
      '<h3>'+tr(o?'もう一度挑戦':'難易度を選んで開始',o?'Try again':'Select a challenge')+'</h3>'+start+quit
    return {title:tr('修理・納品体験','Repair & delivery trial'),body}
   }
   body='<div class="orderLine">'+row(tr('プレート納品','Plates')+'　'+o.filled+' / '+o.qty,tr('残り ','Left ')+seconds(o.due-s.clock))+track(o.filled/o.qty)+'</div>'
  }
  if(selected){
   const {c,t,p}=selected,wait=!t.staff,cost=E.servicePrice(c),broke=wait&&s.cash<cost
   body+='<div class="brief task '+(wait?'alert':'')+'"><em>'+place(selected)+'</em><strong>'+status(selected)+(wait?'':'　'+c.service+'s')+'</strong>'+
    (wait?tr('修理費 ','Repair ')+(cost?money(cost):tr('無料','Free'))+
     (p===1&&!b.team.practice?tr('　応援到着まで約',' · Backup arrives in ~')+Math.ceil(Math.max(0,t.since+60-s.clock)+3+t.id%3)+'s':''):agent(t.staff)+track((s.clock-t.start)/(t.end-t.start)))+'</div>'
   if(broke)body+='<div class="warning">'+tr('修理費があと','Short by ')+money(cost-s.cash)+tr('必要です。',' for this repair.')+'</div>'+action('hq:4',tr('融資を確認','Review financing'))
   if(t.kind&&!t.solved){
    body+='<h3>'+tr(wait?'原因を選んで班長を派遣':'原因を当てて修理を短縮',wait?'Pick the cause to send the lead':'Diagnose to save time')+'</h3>'+
     '<p class="symptom">'+text(symptoms[t.kind-1])+'</p>'
    const options=[t.kind,t.kind%4+1,(t.kind+1)%4+1]
    options.push(...options.splice(0,t.id%3))
    body+='<div class="diagnosis">'+options.map(n=>action('diagnose:'+t.id+':'+n,(t.miss===n?'×　':'')+text(E.faultNames[n-1]),false,t.miss===n||broke)).join('')+'</div>'
    body+='<small>'+tr(t.miss?'違うようです。他の原因を選べます。':'正解で研究ポイント＋1',t.miss?'Try a different cause.':'Correct answer earns 1 research point.')+'</small>'
   }else if(t.kind)body+='<p>✓ '+text(E.faultNames[t.kind-1])+'　+1 RP</p>'
   if(wait&&t.solved)body+='<p>'+tr('班長は別の設備を修理中。終わり次第出動します。','The lead is busy and will come next.')+'</p>'
  }else body+='<div class="brief"><strong>'+tr('全設備に故障なし','No faults reported')+'</strong>'+tr('復旧実績 ','Repairs ')+b.repaired+'</div>'
  const temps=b.team.temps,limit=temps.length>=E.maxTemps
  const funds=s.cash<E.tempCost
  if(!drill||queued.length){
   body+='<div class="staffLine"><b>'+tr('自動修理','Auto repair')+'</b><span>'+tr('待ち ','Waiting ')+queued.length+tr('台　対応中 ',' · Busy ')+(faults.length-queued.length)+tr('台','')+'</span></div>'+
    action('temp',limit?tr('アルバイトは4人まで','4 temps max'):funds?tr('増員にあと','Need ')+money(E.tempCost-s.cash):tr('アルバイト＋1人　2分 ','Hire a temp · 2 min ')+money(E.tempCost),queued.length>1,limit||funds)+
    '<small>'+tr('常勤 '+b.techs+'人・アルバイト '+temps.length+'人。1人で1台を担当。','Staff '+b.techs+' · Temps '+temps.length+' · 1 job per worker.')+(drill?'':tr(' 第2工場以降は修理費別。',' Parts cost extra outside Plant 01.'))+'</small>'
   if(temps.length)body+='<small class="tempClock">'+temps.map(h=>'#'+h.id+' '+seconds(h.until-s.clock)).join('　')+'</small>'
  }
  if(all.length>1)body+='<h3>'+tr('別の設備を選ぶ','Select a station')+'</h3>'+all.map(j=>button('repair:'+j.t.id,'<span>'+place(j)+'<small>'+status(j)+(j.t.staff?'　'+agent(j.t.staff):'')+'</small></span><b>'+(j.t.staff?j.c.service+'s':'›')+'</b>','','tile '+(selected===j?'on':''))).join('')
  body+=drill?action('title',tr('体験終了・タイトルへ','End trial')):split([action('hq:4',tr('常勤の採用','Hire staff')),action('hq:2',tr('予防保全','Prevention'))])
  return {title:drill?tr('修理・納品体験','Repair & delivery trial'):tr('保全班・修理依頼','Repair dispatch'),body}
 }
 function orders(page=0,review=''){
  const s=get(),b=s.biz,list=E.currentOrders(s)
  const qty=o=>o.lot?tr((o.qty/o.lot)+'ロット × '+o.lot+'個',o.qty/o.lot+' lots × '+o.lot):o.qty+tr('個',' units')
  const product=o=>text(catalog[o.item])
  const tab=(i,name)=>button('orders:'+i,name,'',i===page?'selected':'','aria-pressed="'+(i===page)+'"')
  const tabs='<nav class="orderTabs">'+tab(0,tr('募集中','Offers'))+tab(1,tr('納品中 ','Active ')+list.length)+tab(2,tr('履歴','History'))+'</nav>'
  const advice=(o,p)=>{
   const lines={
    ok:tr('間に合う見込み','On track'),
    repair:tr('設備が停止中','Machine stopped'),
    idle:tr('対象の出荷なし','No recent shipments'),
    slow:tr('約'+p.shortfall+'個不足の見込み','About '+p.shortfall+' short')
   }
   const next=p.status==='repair'?action('repair',tr('止まった設備を確認','Check repairs')):
    p.status==='ok'?'':o.item<3?action('product',tr('製品を確認','Check products')):action('company',tr('生産工場を確認','Check plants'))
   return {name:lines[p.status],next}
  }
  function card(o,i,active=false){
   const p=forecast(s,o),hint=advice(o,p)
   const taken=list.some(x=>x.code===o.code),full=list.length>=3
   const missing=active?[]:requirements(s,o,tr)
   const locked=!active&&(o.locked||taken||full)
   const reviewOpen=!active&&review===o.code&&!locked&&p.status!=='ok'
   const badge=locked?taken?tr('受注済み','Taken'):full?tr('満枠','Full'):tr('未解放','Locked'):hint.name
   let html='<article class="deal '+(locked?'locked':p.status)+'"><header>'+face(o.client??0)+
    '<div><small>'+(o.automatic?tr('自動受注 · ','Auto · '):'')+client(o.client)+(o.from?' · '+plant(o.from):'')+'</small><b>'+product(o)+' × '+o.qty+'</b></div></header>'
   if(active){
    html+='<div class="dueRow"><b>'+o.filled+' / '+o.qty+tr('個 納品',' shipped')+'</b><strong class="'+(p.seconds<=30?'urgent':'')+'">'+tr('残り ','Left ')+seconds(p.seconds)+'</strong></div>'+track(o.filled/o.qty)
   }else html+='<div class="dueRow"><span>'+qty(o)+'</span><b>'+tr('納期 ','Due ')+seconds(o.seconds)+'</b></div>'
   html+='<div class="verdict"><b>'+badge+'</b>'+(!locked?'<span>'+tr('必要 ','Need ')+(p.pace>0?p.pace.toFixed(1)+tr('個/分','/min'):'—')+'</span>':'')+'</div>'
   if(!locked){
    const actual=E.recentUnits(s,o)
    html+='<small>'+tr('直近60秒で'+actual+'個出荷','Last 60s · '+actual+' shipped')+(p.startup?tr('（自動運転開始時は能力で試算）',' · estimated on capacity at startup'):'')+'</small>'
    if(p.commissioned)html+='<small class="ahead">'+tr('先に受けた注文があと'+p.commissioned+'個あります。',p.commissioned+' units ahead in the queue.')+'</small>'
   }
   if(missing.length&&!taken)html+='<small>'+tr('解放条件　','Requires ')+missing.join(' · ')+'</small>'
   if(active){
    html+='<strong class="rewardText">'+tr('達成で +','Bonus +')+money(o.reward)+'</strong>'+hint.next
   }else if(!locked){
    const check=p.status!=='ok'&&!reviewOpen
    if(reviewOpen)html+='<div class="warning">'+tr('今のままでは納期に遅れる見込みです。遅れると信用 −7、ボーナスなし。','Likely late. Miss the deadline and lose 7 trust and the bonus.')+'</div>'
    html+=action((check?'review:':reviewOpen?'confirmOrder:':'accept:')+i+':'+o.code,(check?tr('条件を確認','Review risk'):reviewOpen?tr('それでも受注','Accept anyway'):tr('受注する','Accept'))+'　+'+money(o.reward),!check&&!reviewOpen)
    if(reviewOpen)html+=split([action('orders:0',tr('やめる','Cancel')),hint.next])
   }else html+='<small>'+tr('達成で +','Bonus +')+money(o.reward)+'</small>'
   return html+'</article>'
  }
  let html=tabs
  const desk=b.desk
  if(E.size(s)>=4&&!b.team.practice){
   const enabled=desk?.enabled
   const status=desk?.stopped?tr('納期超過で停止','Late · stopped'):enabled?'ON':desk?'OFF':E.deskUnlocked(s)?tr('導入可能','Available'):tr('未解放','Locked')
   if(page===3){
    html+='<h3>'+tr('国内注文の自動受注','Automatic domestic orders')+'</h3>'+
     row(tr('稼働状況','Status'),status)+row(tr('自動受注での納品成功','Auto deliveries'),desk?.won||0)+
     '<p>'+tr('15秒ごとに国内の注文を確認します。直近30秒と60秒のどちらも必要ペースを25％以上上回った製品が対象です。','Domestic offers are checked every 15s. Output over both 30 and 60 seconds must exceed the required rate by at least 25%.')+'</p>'+
     '<p>'+tr('同じ製品の先約がない場合に、報酬の高いものを1件ずつ受注。故障や品種変更で遅れると、信用が7下がり、自動受注も停止します。','Takes one job at a time, preferring the highest bonus and avoiding reserved products. Miss the deadline and you lose 7 trust. Automatic orders stop.')+'</p>'
    if(desk)html+=action('toggleDesk',enabled?tr('新規の自動受注を停止','Stop taking orders'):tr('自動受注を開始','Start automatic orders'),!enabled)+'<small>'+tr('停止しても受注済みの注文は継続します。','Stopping leaves existing contracts in force.')+'</small>'
    else if(E.deskUnlocked(s))html+=action('buyDesk',tr('受注システムを導入 ','Install system ')+money(E.deskPrice),true,s.cash<E.deskPrice)+'<small>'+tr('購入後はOFF。開始すると自動で注文を受けます。','Initially off. Switch it on to start taking orders.')+'</small>'
    else html+=row(tr('工場数','Plants'),E.size(s)+' / 5')+row(tr('営業研究','Sales research'),E.skill(s,8)+' / 5')+action('hq:1',tr('研究開発を開く','Open research'))
    return html+action('orders:0',tr('注文一覧に戻る','Back to orders'))
   }
   html+=action('orders:3',tr('自動受注　','Auto orders · ')+status+'　›',!!desk?.stopped)
  }
  if(page===1){
   if(!list.length){
    const result=b.results[0]
    html+='<div class="emptyState"><b>'+tr('納品中の注文はありません','No active orders')+'</b>'+
     (result?'<p>'+client(result.client)+' · '+(result.won?tr('納品成功 +','Delivered +')+money(result.bonus):tr('納期超過','Late'))+'</p>':'')+action('orders:0',tr('次の注文を選ぶ','Find an order'),true)+'</div>'
   }else{
    html+='<p class="orderNote">'+tr('出荷すると自動で納品します。同じ製品は受注順です。','Shipments are allocated automatically in acceptance order.')+'</p>'
    html+=list.map((o,i)=>card(o,i,true)).join('')
   }
  }else if(page===2){
   html+='<div class="orderLine">'+row(tr('達成 / 失注','Won / Late'),b.completed+' / '+b.lost)+row(tr('信用 / 良品率','Trust / Yield'),b.credit+' / '+E.health(s).toFixed(1)+'%')+'</div>'
   html+=b.results.length?'<small>'+tr('直近10件。押すと担当者の声を再生します。','Last 10 · Tap to replay the customer’s message.')+'</small>'+b.results.slice(0,10).map(o=>button('replay:'+o.id,'<span>'+(o.automatic?tr('自動 · ','Auto · '):'')+client(o.client)+'<small>'+product(o)+' '+o.filled+'/'+o.qty+'</small></span><b>'+(o.won?'+'+money(o.bonus):tr('クレーム','Complaint'))+'</b>','','tile')).join(''):'<p>'+tr('納品の結果がここに残ります。','Completed orders appear here.')+'</p>'
   html+='<p>'+tr('2件達成ごとにランクアップ。ロットが増え、納期が短くなります。','Rank up every two wins. Lots increase and deadlines tighten.')+'</p>'
  }else{
   html+='<div class="orderMeta"><b>'+tr('納品ランク ','Rank ')+E.orderRank(s)+'/15</b><span>'+tr('更新まで ','Refresh ')+seconds(300-(s.clock-b.epoch)%300)+'</span></div>'
   html+='<p class="orderNote">'+tr('全数を期限内に出荷すると、通常売上に加えてボーナスと信用＋4。遅れると信用−7。','Ship in full for a bonus on top of sales and +4 trust. Late orders cost 7 trust.')+'</p>'
   if(list.length>=3)html+=action('orders:1',tr('受注は3件まで・納品状況を見る','3 orders max · View active'),true)
   html+=E.range(4).map(i=>card(E.offer(s,i),i)).join('')
  }
  if(page!==2)html+='<small>'+tr('見込みは直近の実績と先約から試算。今後の故障や製品変更で変わります。','Estimates use recent shipments and prior orders. Breakdowns and product changes can affect results.')+'</small>'
  return html
 }
 return {orders,repair}
}
