import {eventPanels} from './events.js'
import * as E from './industry.js'
import * as F from './factory.js'
import {catalog} from './sim.js'
const names=[['経営本部','Headquarters'],['研究開発','Research'],['設備保全','Maintenance'],['顧客注文・納品','Delivery orders'],['人員・電力・融資','Staff, power & loans'],['決算報告','Accounts'],['物流管理','Logistics'],['実績図鑑','Trophies'],['成長の記録','Timeline'],['世界企業への道','Global goals']]
const entries=[['研究で設備を解放','Develop new equipment'],['摩耗・故障・予防保全','Wear and repairs'],['信用・品質・海外輸出','Trust and exports'],['採用・受電設備・銀行','Hiring, grid and credit'],['月次・年次・最高利益','Monthly and annual'],['出庫・入庫・在庫','Dispatch and stock'],['100の実績','100 milestones'],['創業からの歩み','Company history'],['第2章の達成条件','Chapter two']]
const messages={fixed:['設備復旧','Back in service'],
 power:['受電設備を増強','Grid upgraded'],start:['創業記録','Company founded'],first:['初出荷','First shipment'],built:['新工場が完成','Plant opened'],floor:['敷地を拡張','Floor expanded'],research:['研究が完了','Research complete'],rank:['企業ランク昇格','Rank promoted'],fault:['設備が停止','Machine down'],delivery:['契約達成','Contract delivered'],accept:['新規契約','New contract'],late:['納期超過','Late shipment'],month:['月次決算','Month closed'],year:['年間決算','Year closed'],prize:['実績解除','Trophy earned'],global:['世界企業に到達','Global enterprise'],land:['土地購入','Land acquired'],road:['道路開通','Road opened'],express:['道路拡張','Road expanded'],depot:['物流倉庫完成','Depot opened'],model:['新機種を搬入','New model delivered'],award:['設計案件に合格','Project passed'],crown:['称号獲得　工場王','Factory Tycoon']
}
export function headquarters({get,tr,text,money,num,button,row,action,track,split,drill}){
 const events=eventPanels({get,tr,text,money,action,row,button,track,split,drill})
 const title=i=>text(names[i])
 const plant=n=>tr('第'+n+'工場','Plant '+E.indexName(n))
 const part=i=>text(catalog[i])
 const small=t=>'<small>'+t+'</small>'
 const heading=t=>'<h3>'+t+'</h3>'
 const note=t=>'<p>'+t+'</p>'
 const tile=(cmd,label,detail,val='',active=false,disabled=false)=>button(cmd,'<span>'+label+small(detail)+'</span><b>'+val+'</b>','','tile'+(active?' on':''),disabled?'disabled':'')
 const badge=(value,max)=>'<strong class="score '+(value>=max?'ok':'')+'">'+num(value)+' / '+num(max)+'</strong>'
 const percent=x=>x.toFixed(1)+'%'
 const stamp=t=>Math.floor(t/3600)+'h '+Math.floor(t/60%60)+'m'
 function message([time,k,v,u]){
  const labels={fixed:()=>plant(v)+" · "+text(E.faultNames[u-1]),
   power:()=>plant(v)+' · '+u+' kW',rank:()=>text(E.rankNames[v]),first:()=>plant(v)+' · '+part(u),research:()=>text(E.domains[v])+' '+u,delivery:()=>part(u)+' +'+money(v),fault:()=>plant(v)+' '+text(E.faultNames[u-1]),month:()=>'M'+v+' '+money(u),year:()=>'Y'+v+' '+money(u),prize:()=>v+'/100 · +'+u+' RP',award:()=>'#'+v+' ★'+u,accept:()=>part(v)+' ×'+u,late:()=>part(v)+' −'+u,global:()=>v+tr('件輸出',' exports'),model:()=>text(F.kinds[v]),crown:()=>money(v)
  }
  return [text(messages[k]||messages.start),labels[k]?labels[k]():plant(v)]
 }
 function suggestion(s){
  const count=F.sites(s),b=s.biz,link=(cmd,j,e)=>action(cmd,tr(j,e)+' ›',true)
  const fault=E.calls(s).find(j=>j.t.kind)
  if(fault)return link('repair',plant(fault.p)+'の故障を確認','Service '+plant(fault.p))
  const load=E.fleet(s).find(w=>E.meter(w).ratio<1)
  if(load)return link('hq:4',plant(load.no)+'の電力不足を解消','Check grid at '+plant(load.no))
  if(count===1)return link('plant:2','第2工場でラインを作る','Build your second factory')
  const empty=E.fleet(s).find(w=>!F.volume(w))
  if(empty)return link('visit:'+empty.no,plant(empty.no)+'で初出荷を目指す','Ship from '+plant(empty.no))
  if(!s.royal?.won&&F.royalReady(s))return link('company','最終受注の納期・品目を確認','Review the final order')
  if(count===10)return link(b.global?'hq:7':'hq:9',b.global?'残りの実績を確認':'世界企業の達成条件へ',b.global?'Check remaining trophies':'Review global goals')
  const [cost,stars,j,q]=F.lots[count+1],cur=E.plant(s,count).counts[j]
  if(E.totalStars(s)<stars)return link('projects','設計評価をあと'+(stars-E.totalStars(s))+'獲得する','Earn '+(stars-E.totalStars(s))+' more stars')
  if(j>=6&&b.lab[1]<E.tier(j))return link('hq:1','加工研究を段階'+E.tier(j)+'まで進める','Study Finishing '+E.tier(j))
  if(cur<q)return link('visit:'+count,plant(count)+'で'+part(j)+'をあと'+(q-cur)+'個','Ship '+(q-cur)+' more '+part(j)+' at '+plant(count))
  if(s.cash<cost)return link('hq:3','受注で建設資金を貯める','Earn construction funds through orders')
  return link('district',plant(count+1)+'の用地と道路を確認','Prepare '+plant(count+1))
 }
 function desk(page){
  const s=get(),b=s.biz,rc=E.rank(s),badges=Object.keys(b.milestones).length
  let body=page?action('hq:0',tr('‹ 経営本部に戻る','‹ Headquarters')):''
  if(!page){
   body+='<div class="brief"><em>OPERATIONS　/　'+E.indexName(rc+1)+'</em><strong>'+text(E.rankNames[rc])+'</strong>'+row(tr('純資産','Net worth'),money(E.worth(s)))+row(tr('研究ポイント','Research'),b.rp+' RP')+row(tr('信用 / 良品率','Trust / Yield'),b.credit+' / '+percent(E.health(s)))+'</div>'+
    suggestion(s)+'<div class="compactLinks">'+split([action('company',tr('工場群','Plants')),action('projects',tr('設計案件','Projects')),action('tech',tr('新機種','Tech'))])+'</div>'+action('district',tr('工業団地を見渡す','View industrial park'))+
    entries.map((a,i)=>tile('hq:'+(i+1),title(i+1),text(a),[E.science(s)+'/100',E.calls(s).filter(j=>j.t.kind).length+' !',b.orders.filter(o=>!o.done&&!o.late).length+'/3',b.techs+b.operators,'M'+(b.month+1),b.deliveries.length,badges+'/100','›','›'][i])).join('')
  }
  if(page===1){
   body+=heading(b.rp+' RP　·　'+E.science(s)+' / 100')+track(E.science(s)/100)+note(tr('出荷、実績、設計案件、契約でRPを獲得。10系統をそれぞれ10段階まで研究できます。','Ship, earn trophies, pass designs or fill orders for RP. Develop 10 branches through 10 tiers.'))
   body+=E.domains.map((d,i)=>{
    const r=b.lab[i],{rp,cash,lv}=E.costResearch(s,i)
    const unlock=i===1&&r<8?text(F.kinds[8+r]):text(d)
    const topic=r===10?'MAX':tr(d[4].split(',')[r],unlock+' '+(r+1))
    const desc=r===10?tr('研究完了','Completed'):topic+' · '+tr(d[2],d[3])+'<br>Lv.'+lv+'　'+rp+' RP　'+money(cash)
    return tile('study:'+i,text(d)+'　'+r+'/10',desc,r===10?'✓':tr('研究','Study'),r<10&&b.rp>=rp&&s.cash>=cash&&E.level(s)>=lv,r>=10)
   }).join('')+action('tech',tr('新機種カタログ','Machine catalog'))
  }
  if(page===2||page===4)body+=action('repair',tr('修理状況・アルバイト増員','Repairs and temporary staff'),true)
  if(page===2){
   body+=row(tr('保全員','Technicians'),b.techs)+row(tr('チョコ停 / 修理','Stops / repairs'),b.stops+' / '+b.repaired)+row(tr('不良発生 / 手直し','Rejects / reworked'),b.defects+' / '+b.reworked)+
    action('policy',tr('自動予防保全','Auto prevention')+' '+(b.auto?'ON':'OFF'),b.auto)+action('hq:4',tr('人員を配置','Assign staff'))+
    note(tr('保全員は1人1台、故障を優先して自動修理。自動予防保全は保全研究3から、摩耗72％で点検します。摩耗76％から故障の可能性があります。','Each technician handles one job, prioritizing breakdowns. Maintenance 3 enables preventive service at 72% wear. Breakdowns can start at 76%.'))
   const list=E.fleet(s).flatMap(w=>w.cells.flatMap((c,i)=>c&&c.wear?[{c,w,i}]:[])).sort((a,b)=>(b.c.fault||0)-(a.c.fault||0)||b.c.wear-a.c.wear)
   body+=heading(tr('保全優先順','Service queue'))+(!list.length?note(tr('増設工場は正常です','No service needed')):list.slice(0,24).map(({c,w,i})=>tile('service:'+w.no+':'+i,plant(w.no)+' '+E.coord(w,i)+' '+text(F.kinds[c.k]),c.fault?text(E.faultNames[c.fault-1]):tr('摩耗 ','Wear ')+percent(c.wear),c.repair?.staff?tr('対応中','Busy'):money(E.servicePrice(c)),!!c.fault)).join(''))
  }
  if(page===3)body+=events.orders()
  if(page===4){
   body+=heading(tr('人員配置','Staffing'))+note(tr('保全員は故障を自動修理。生産員は1人あたり第2工場以降の設備速度＋3％。毎分の給与が発生します。','Technicians repair faults. Operators add 3% speed each at all expansion plants. Wages apply every minute.'))
   for(const [key,name,fee] of [['techs',tr('保全員','Technicians'),560],['operators',tr('生産員','Operators'),370]]){
    body+=row(name+'　'+b[key]+' / 6',money(fee*b[key])+'/min')+split([action('staff:'+key+':-1','−',false,b[key]===0),action('staff:'+key+':1','＋ '+money(fee),false,b[key]>=6)])
   }
   body+=heading(tr('受電設備','Power supply'))+note(tr('接続容量を超えると全工程が減速します。設備の停止・省エネ化や受電設備の増強で回復します。増強分の維持費は毎分0.6円/kWです。','Above capacity all stations slow down. Idle machines can be paused. Upgrade supply or use Eco. Additional capacity costs ¥0.6 per kW per minute.'))
   for(const w of E.fleet(s).sort((a,b)=>a.no-b.no)){
    const {kw,cap,ratio}=E.meter(w)
    body+=row(plant(w.no),kw+' / '+cap+' kW')+track(Math.min(1,kw/cap))+(ratio<1?'<b style="color:#e7703c">'+tr('稼働速度 ','Speed ')+percent(ratio*100)+'</b>':'')+(E.gridCost(w)?action('substation:'+w.no,tr('増強 ','Upgrade ')+cap*2+' kW · '+money(E.gridCost(w)),ratio<1):'')
   }
   body+=heading(tr('銀行融資','Bank'))+row(tr('借入 / 限度額','Debt / limit'),money(b.debt)+' / '+money(E.loanLimit(s)))+row(tr('未払金','Arrears'),money(b.arrears))+
    note(tr('利息は10秒ごとに残高の0.025%。借入分は純資産から差し引きます。未払金は次の売上から精算します。','Interest is 0.025% every 10s. Debt reduces net assets. Revenue clears arrears first.'))+
    split([action('bank:50000',tr('5万円借入','Borrow ¥50k')),action('bank:-50000',tr('5万円返済','Repay ¥50k'))])+action('bank:-999999999',tr('返済できるだけ返す','Repay balance'))
  }
  if(page===5){
   const m=b.current
   body+=heading(tr('第','Month ')+(b.month+1)+tr('月　決算まで ',' · close in ')+(E.period-(b.last-b.epoch)%E.period)+'s')+
    row(tr('売上','Revenue'),money(m.sales))+row(tr('納品ボーナス','Delivery bonuses'),money(m.contracts))+row(tr('材料・加工電力','Parts & process power'),money(m.materials))+row(tr('設備電力','Plant power'),money(m.energy))+row(tr('維持費','Upkeep'),money(m.upkeep))+row(tr('人件費','Wages'),money(m.payroll))+row(tr('利息','Interest'),money(m.interest))+row(tr('保全・研究費','Service & research'),money(m.service))+row(tr('今月損益','Net result'),money(E.net(m)))+row(tr('最高利益 / 分','Best profit/min'),money(b.record))+row(tr('固定費 / 分','Running cost/min'),money(b.fees))
   for(const [label,list] of [[tr('年間決算','Annual'),b.years],[tr('月次決算','Monthly'),b.reports]]){
    body+=heading(label)+(!list.length?small(tr('10分で1か月、12か月で1年','10 min/month, 12 months/year')):list.slice(0,12).map(m=>tile('balance:'+m.number+':'+(list===b.years?1:0),'#'+m.number+'　'+money(m.balance),m.plants+tr('棟 · ',' plants · ')+m.units+tr('個',' units'),'›')).join(''))
   }
  }
  if(page===6){
   body+=heading(tr('搬送ネットワーク','Material flow'))+note(tr('検査済み部品 → 出庫 → 別棟の入庫ポート。AGVは同じ工場の在庫へ搬送。入庫ポートの詳細で品目を選択し、複合組立や追加加工につなげます。','Dispatch inspected parts to another plant or use an AGV for local storage. Select stock at a receiving dock and route to assembly or finishing.'))+
    row(tr('工場間便 / AGV','Dispatch / AGV'),b.shipped+' / '+b.agv)+row(tr('輸送中','In transit'),b.deliveries.length)+action('district',tr('道路・物流倉庫','Roads and depots'),true)
   for(const w of E.fleet(s).sort((a,b)=>a.no-b.no)){
    body+=heading(plant(w.no)+' · '+tr('品目ごと上限 ','Capacity / SKU ')+(E.routeCap+(b.stores[w.no]?60:0)))+w.stock.map((qty,j)=>qty?row(part(j),qty):'').join('')+action('visit:'+w.no,tr('設計画面へ','Open design'))
   }
  }
  if(page===7){
   body+=heading(tr('実績獲得','Earned')+'　'+badges+' / 100')+track(badges/100)+small(tr('1個につき研究ポイント＋1','Each earns 1 RP'))+
    E.stats(s).map(([j,e,v,targets],i)=>heading(tr(j,e)+' · '+num(v))+'<div class="ribbons">'+targets.map((t,k)=>'<span class="'+(b.milestones[i*5+k]!=null?'medal':'')+'">'+(b.milestones[i*5+k]!=null?'★':'☆')+'<small>'+num(t)+'</small></span>').join('')+'</div>').join('')
  }
  if(page===8)body+=heading(tr('成長の軌跡','Plant history'))+b.chronicle.map(evt=>{const [msg,desc]=message(evt);return '<div class="historyRow"><small>'+stamp(evt[0])+'</small><b>'+msg+'</b><span>'+desc+'</span></div>'}).join('')
  if(page===9)body+='<div class="brief"><em>CHAPTER 02</em><strong>'+tr(b.global?'世界企業 達成':'世界の工場へ',b.global?'Global title earned':'Go global')+'</strong>'+tr('国内の工場王獲得後も、輸出・研究・製品開発を伸ばそう。','Expand exports, research and product diversity beyond the first title.')+'</div>'+E.globeGoals(s).map(([j,e,v,m])=>row(tr(j,e),badge(v,m))+track(v/m)).join('')+action('company',tr('工場の建設条件','Growth requirements'))+action('hq:3',tr('海外受注を確認','View exports'),true)
  return {title:title(page),body}
 }
 function district(n){
  const s=get(),b=s.biz,current=E.size(s),owned=n<=current
  const buy=(key,j,e)=>action('estate:'+n+':'+key,tr(j,e)+'　'+money(E.estateCost(n,key)),true)
  let body=action('mapback',tr('‹ 工場に戻る','‹ Back to plant'))+
   '<div class="brief"><em>INDUSTRIAL PARK</em><strong>'+text(E.rankNames[b.rank])+'</strong>'+row(tr('工場群','Plants'),current+' / 10')+row(tr('純資産','Net assets'),money(E.worth(s)))+'</div>'+
   heading(plant(n))
  if(!owned){
   const [cost,stars,j,qty]=F.lots[n]
   body+=row(tr('建設費','Construction'),money(cost))+row(tr('設計評価','Stars'),badge(E.totalStars(s),stars))
   if(qty)body+=row(plant(n-1)+' · '+part(j),badge(E.plant(s,n-1)?.counts[j]||0,qty))
   if(n!==current+1)body+=note(tr('先に第'+(n-1)+'工場を建設してください。','Build the preceding factory first.'))
   else if(n===2||b.roads[n])body+=action('expand:'+n,tr('建設する','Build')+' '+money(cost),true,!F.qualified(s,n))
   else body+=!b.plots[n]?buy('land','用地を購入','Purchase lot'):buy('road','接続道路を敷設','Build access road')
  }else{
   body+=action('visit:'+n,tr('工場へ移動','Go to factory'),true)
   if(n>1){
    const w=E.plant(s,n)
    body+=row(tr('生産能力実績','Output'),w.log.length+'/min')+row(tr('設計区画','Floor'),E.width(w)+' × '+E.height(w))+
     (b.roads[n]===2?small(tr('高速道路 開通済み','Expressway connected')):buy('express','高速道路を敷設','Express link'))+
     (b.stores[n]?small(tr('倉庫 設置済み','Depot built')):buy('depot','物流倉庫を建設','Build depot'))
   }
  }
  body+=heading(tr('区画を選択','Select lot'))+'<div class="lotList">'+E.range(10).map(i=>button('lot:'+(i+1),E.indexName(i+1),'',i+1===n?'primary':i<current?'on':'')).join('')+'</div>'+note(tr('高速道路で到着時間を短縮。物流倉庫は品目ごとに60個の在庫枠を追加します。','Expressways speed deliveries. Depots add 60 storage slots per SKU.'))
  return {title:tr('工業団地','Industrial park'),body}
 }
 return {desk,district,message,repair:events.repair,orders:events.orders}
}
