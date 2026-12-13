import * as E from './industry.js'
import * as F from './factory.js'
import * as J from './projects.js'
import {catalog,market} from './sim.js'

export function company({get,tr,text,money,num,button,row,action,track,show}){
 const name=n=>tr('第'+n+'工場','Plant '+E.indexName(n))
 const part=i=>text(catalog[i])
 const planNo=i=>String(i+1).padStart(2,'0')
 const rating=m=>'★'.repeat(m)+'☆'.repeat(3-m)
 const recipes=()=>F.pairs.map(([a,b],i)=>'<div class="formula">'+part(a)+' ＋ '+part(b)+'<br><b>→ '+part(i+3)+'</b></div>').join('')
 const badge=(v,m)=>'<b class="meter '+(v>=m?'pass':'')+'">'+num(v)+' / '+num(m)+'</b>'
 const unlock=i=>{
  const s=get()
  return i<3||!!s.projects?.[i]?.stars||Object.values(s.projects||{}).filter(p=>p.stars).length>=i-2
 }
 function list(){
  const s=get(),pts=F.stars(s)
  return '<div class="brief"><em>ENGINEERING　/　'+J.plans.length+'</em><strong>'+tr('設計評価','Engineering')+'　★ '+pts+' / 300</strong>'+track(pts/300)+
    tr('試運転で納期・電力・速さを判定。星の獲得と営業研究で取引枠が増えます。','Test delivery, power and speed. Earn stars and study sales to increase demand.')+'</div>'+
   J.plans.map((p,i)=>{
    const rec=s.projects?.[i],locked=!unlock(i)
    return button('project:'+i,'<span><b>'+planNo(i)+'</b> '+text(p.name)+'<small>'+(locked?tr((i-2)+'件合格で解放','Pass '+(i-2)+' designs to unlock'):rec?.stars?rec.time.toFixed(1)+'s · '+rec.cost+' kW':rec?.design?tr('設計中','In progress'):p.limit+'s · '+p.budget+' kW')+'</small></span><b>'+(locked?'—':rating(rec?.stars||0))+'</b>','','tile planTile',locked?'disabled':'')
   }).join('')
 }
 function dashboard(){
  const s=get(),count=F.sites(s),pts=F.stars(s),r=s.royal
  let body='<div class="brief"><em>FACTORY TYCOON　/　'+(r?.won?'CLEAR':'GOAL')+'</em><strong>'+tr(r?.won?'称号獲得　工場王':'工場王への道',r?.won?'Factory Tycoon earned':'Road to Factory Tycoon')+'</strong>'+
    row(tr('保有工場','Plants'),badge(count,5))+row(tr('設計評価','Design stars'),badge(pts,24))+
    row(tr('純資産','Net assets'),'<span id="netWorth"></span>')+'<div id="worthTrack"></div>'+
    tr('目標は純資産1,000万円。現金＋設備・土地から借入と未払金を控除。','Target ¥10,000,000 net of debt and arrears.')+'</div>'+
    action('district',tr('工業団地　用地・道路・建設','District · Land, roads and plants'),true)+action('hq:9',tr('第2章　世界企業への道','Chapter 2 · Go global'))+action('projects',tr('設計案件に挑戦','Engineering projects'))+
    '<h3>'+tr('最終受注　5分間の一斉納品','Final order · 5-minute delivery')+'</h3><p>'+tr('全条件達成後に受注。各工場が指定品を5分以内に納めると「工場王」です。何度でも再挑戦できます。','Meet the goals, then fill each quota at its assigned plant in five minutes. Unlimited retries.')+'</p>'+
    F.royalTarget.map((q,i)=>!q?'':row(name(i)+' · '+part(i),'<span id="royal'+i+'"></span>')).join('')+
    (r?.won?'<div class="brief">🏆 '+tr('達成記録','Record')+'　'+r.time.toFixed(1)+'s<br>'+money(r.assets)+'</div>':button('royal','','','button primary','id="takeOrder"'))+
    '<h3>'+tr('工場を切り替える','Switch plants')+'</h3>'+
    action('visit:1',name(1)+'　'+tr('入門ライン','Tutorial'))
  for(let n=2;n<=10;n++){
   if(n<=count){
    body+=button('visit:'+n,'<span>'+name(n)+'<small>'+part(n>5?F.lots[Math.min(10,n+1)][2]:n)+'　<span id="unit'+n+'"></span></small></span><b id="rate'+n+'"></b>','','tile'+(n===F.number(s)?' on':''))
   }else if(n===count+1){
    const [cost,required,item,q]=F.lots[n]
    body+='<h3>'+name(n)+'　'+tr('建設条件','Requirements')+'</h3>'+row(tr('建設費','Price'),money(cost))+(required?row(tr('設計評価','Design stars'),badge(pts,required))+row(name(n-1)+' · '+part(item),'<span id="previousOutput"></span>'):'')+(!s.biz.roads[n]&&n>2?action('district',tr('用地・道路を整備','Acquire land and roads'),true):button('expand:'+n,name(n)+tr('を建設',' · Build'),'','button primary','id="nextLot"'))
   }else body+=row(name(n),money(F.lots[n][0]))
  }
  return body+'<p>'+tr('どの工場を開いていても、建設済みの全棟が同時に稼働します。','All owned plants keep producing in parallel.')+'</p>'
 }
 function refresh(){
  const s=get(),r=s.royal
  show('netWorth',money(F.assets(s)))
  const bar=document.getElementById('worthTrack')
  if(bar)bar.innerHTML=track(Math.min(1,F.assets(s)/1e7))
  for(let i=2;i<=10;i++){
   const w=F.at(s,i)
   if(w){show('unit'+i,num(w.counts[i>5?F.lots[Math.min(i+1,10)][2]:i]));show('rate'+i,w.log.length+tr('個/分','/min'))}
   if(i<=5)show('royal'+i,F.royalQuota(r,i)+' / '+F.royalTarget[i])
  }
  const next=F.sites(s)+1
  if(next<=10){
   const [,,j,qty]=F.lots[next]
   if(qty)show('previousOutput',F.at(s,next-1).counts[j]+' / '+qty)
   const btn=document.getElementById('nextLot')
   if(btn)btn.disabled=!F.qualified(s,next)
  }
  const take=document.getElementById('takeOrder')
  if(take){
   const left=r?Math.ceil(F.royalTime+r.start-s.clock):0
   take.disabled=left>0||!F.royalReady(s)
   show('takeOrder',left>0?tr('納期まで ','Remaining ')+left+'s':F.royalReady(s)?tr(r?'再挑戦する':'最終受注を開始',r?'Retry':'Accept final order'):tr('上の3条件で解放','Meet all 3 goals'))
  }
 }
 function demand(){
  return '<h3>'+tr('出荷数 / 需要（直近60秒）','Shipped / demand · 60s')+'</h3>'+
   '<div class="demand">'+catalog.slice(0,6+6*Math.min(8,get().biz.lab[1])).map((p,i)=>'<div><span>'+text(p)+'</span><b id="volume'+i+'"></b><b id="quote'+i+'"></b></div>').join('')+'</div>'+
   '<small>'+tr('緑は特需で利益1.4倍。需要を超えた分は利益15％。右端は次の1個の利益。','Green pays 1.4×. Surplus pays 15%. Right column shows the next unit’s net.')+'</small><div id="marketTime" class="hint"></div>'
 }
 function quotes(){
  const s=get()
  if(!s.wing)return
  catalog.slice(0,6+6*Math.min(8,s.biz.lab[1])).forEach((_,i)=>{
   const m=market(s,i)
   show('volume'+i,m.qty+' / '+m.limit)
   show('quote'+i,money(m.gain))
   const el=document.getElementById('quote'+i)
   if(el)el.parentElement.className=m.filled>=m.limit?'over':m.hot?'hot':''
  })
  show('marketTime',tr('次の基本3品の特需切替まで ','Basic products rotate in ')+Math.ceil(180-s.clock%180)+'s')
 }
 return {list,dashboard,refresh,recipes,unlock,demand,quotes,rating,planNo}
}
