import {currentOrders,health,level,range,size,skill,plant,unlockCount} from './industry.js'
import {rate} from './sim.js'

// A conservative estimate, never a reservation. Recent output is replayed
// per plant, so a domestic order can consume output from an export plant but
// a plant-specific order cannot consume shipments from an unrelated plant.
export function forecast(s,order){
 const prev=[]
 for(const v of currentOrders(s)){
  if(v===order||v.code===order.code)break
  if(v.item===order.item&&(!order.from||!v.from||order.from===v.from))
   prev.push({from:v.from,due:v.due-s.clock,left:v.qty-v.filled})
 }
 const remaining=order.qty-(order.filled||0)
 const window=Math.max(0,order.due!=null?order.due-s.clock:order.seconds)
 const commissioned=prev.reduce((n,x)=>n+x.left,0)
 const byPlant=range(size(s)+1).map(()=>0)
 for(const [time,,item,no] of s.history){
  if(time>s.clock-60&&order.item===item&&no>0&&no<byPlant.length)byPlant[no]++
 }
 const broken=s.stations.some(c=>c.fault||c.service>0)
 const startup=s.clock-(s.foundry?.automated||0)<60&&s.item===order.item
 // Do not keep counting the old product after a changeover or a stoppage.
 byPlant[1]=s.item!==order.item||broken?0:startup?rate(s):Math.min(rate(s),byPlant[1])
 const sources=byPlant.flatMap((perMin,n)=>perMin?[{n,units:perMin/60}]:[])
 let delivered=0
 for(let second=0;second<window&&second<600&&delivered<remaining;second++){
  for(const src of sources){
   let available=src.units*Math.min(1,window-second)
   for(const p of prev){
    if(!p.left||p.due<=second||p.from&&p.from!==src.n)continue
    const used=Math.min(p.left,available)
    available-=used;p.left-=used
   }
   if(!order.from||order.from===src.n)delivered+=available
  }
 }
 const capacity=Math.max(0,Math.floor(delivered+1e-6))
 const stopped=order.item===s.item&&!order.from&&broken
 const shortfall=Math.max(0,remaining-capacity)
 const waiting=stopped||!!(order.from&&plant(s,order.from)?.cells.some(c=>c?.fault||c?.service))
 const status=!shortfall?'ok':waiting?'repair':!sources.some(src=>!order.from||order.from===src.n)?'idle':'slow'
 return {status,remaining,seconds:window,shortfall,commissioned,startup:startup&&!order.from&&!broken,
  pace:window>0?remaining*60/window:0,units:capacity}
}
export function requirements(s,o,tr){
 const missing=[]
 if(s.biz.credit<o.minCredit)missing.push(tr('信用 '+o.minCredit,'Trust '+o.minCredit))
 if(health(s)<o.minQuality)missing.push(tr('良品率 '+o.minQuality+'%','Yield '+o.minQuality+'%'))
 if(o.export&&size(s)<6)missing.push(tr('工場6棟','6 plants'))
 if(o.export&&skill(s,5)<5)missing.push(tr('物流研究 5','Logistics 5'))
 if(o.item>=3&&size(s)<2&&!o.export)missing.push(tr('第2工場','Plant 02'))
 if(o.item%6>=3&&level(s)<24)missing.push(tr('複合組立 Lv.24','Pair assembly Lv.24'))
 const count=unlockCount(o.item)
 if(s.sold<count)missing.push(tr('累計出荷 '+count+'個',count+' shipments'))
 return missing
}
