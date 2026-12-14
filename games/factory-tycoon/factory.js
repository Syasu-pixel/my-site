import * as E from './industry.js'
// A lane owns one active part. Hand-offs happen in a separate pass, one cell per tick.
// 0 east, 1 south, 2 west, 3 north. The long side of a machine runs from tail to head.
export const COLS=11, ROWS=5, SIZE=COLS*ROWS, LAND=2500
export const kinds=[
 ['材料供給機','Feeder',1000,2.6,'供給','Feed'],
 ['コンベア','Conveyor',200,1.6,'搬送','Belt'],
 ['プレス','Press',1550,3.3,'プレス','Press'],
 ['組立ロボット','Assembly robot',2000,4.6,'ロボ','Robot'],
 ['画像検査機','Vision scanner',1400,2.9,'検査','Scan'],
 ['梱包・出荷','Pack & ship',950,2.2,'出荷','Ship'],
 ['分岐コンベア','Splitter',750,1.6,'分岐','Split'],
 ['複合組立機','Pair assembler',18000,4.35,'複合','Pair'],...E.extraKinds
]
// The level is a permanent milestone. Selling or moving machines cannot take technology away.
// Each entry: base machine, unlock level, name, retrofit price, cycle multiplier.
export const tech=[
 [1,10,'高速ローラーコンベア','Powered rollers',1700,.62],
 [2,16,'ツインサーボプレス','Twin servo press',8800,.64],
 [3,21,'パラレルリンクロボット','Delta robot',14800,.54],
 [4,25,'多方向レーザー検査機','Laser array',11900,.57],
 [5,28,'自動封函ライン','Auto case sealer',13600,.54],
 [0,31,'連続供給装置','Rapid feeder',15800,.51],
 [6,34,'高速分配ユニット','Servo diverter',11300,.48],
 [1,38,'リニア搬送機','Linear transfer',19600,.31],
 [2,42,'高速電動プレス','Electric press',29900,.34],
 [3,48,'高速デルタロボット','High-speed delta',45000,.29]
]
export const wings=s=>s.wing?[s.wing,...Object.values(s.other||{})]:[]
export const number=s=>s.site||2
export const sites=s=>wings(s).length+1
export const at=(s,n)=>number(s)===n?s.wing:s.other?.[n]
export const stars=s=>Object.values(s.projects||{}).reduce((v,p)=>v+(p.stars||0),0)
export const assets=E.worth
export const factoryLevel=s=>s.biz?E.level(s):Math.max(s.highest||0,1+s.level.reduce((a,b)=>a+b-1,0)+s.extra.filter(v=>v>=0).length+stars(s)+Math.floor(Math.sqrt(totalVolume(s)/2))+wings(s).reduce((a,w)=>a+1+w.goal+w.orders,0))
export const lots=[null,null,[LAND,0,0,0],[175000,3,1,20],[760000,9,3,35],[2400000,16,4,60],[4600000,28,5,120],[8400000,46,6,160],[14500000,68,13,240],[21200000,96,20,320],[36000000,130,27,480]]
export function qualified(s,n){
 const [cost,points,j,qty]=lots[n]
 return n===sites(s)+1&&(!s.biz||n<=2||s.biz.plots[n]&&s.biz.roads[n])&&s.cash>=cost&&stars(s)>=points&&(!qty||(at(s,n-1)?.counts[j]||0)>=qty)
}
export function selectSite(s,n){
 if(!at(s,n))return false
 if(number(s)===n)return true
 s.other??={};s.other[number(s)]=s.wing
 s.wing=s.other[n];delete s.other[n];s.site=n;return true
}
export function expand(s,n){
 if(!lots[n]||!qualified(s,n))return false
 if(n===2)return acquire(s)
 s.other??={};s.other[n]=newWing();if(s.biz){E.prepare(s.other[n],n);E.note(s,'built',n)}
 s.cash-=lots[n][0];s.invest+=lots[n][0]
 return selectSite(s,n)
}
export const merge=(a,b)=>({1:3,12:4,23:5})[Math.min(a,b)*10+Math.max(a,b)]??-1
export const pairs=[[0,1],[1,2],[3,2]]
export const totalVolume=s=>wings(s).reduce((a,w)=>a+volume(w),0)
export const royalTarget=[0,0,72,60,50,44]
export const royalTime=300
export const royalReady=s=>sites(s)>=5&&assets(s)>=10000000&&stars(s)>=24
export const royalQuota=(r,i)=>Math.min(r?.sent[i]||0,royalTarget[i])
export function beginRoyal(s){
 if(!royalReady(s)||s.royal?.won||s.royal&&s.clock-s.royal.start<royalTime)return false
 s.royal={start:s.clock,sent:[0,0,0,0,0,0],won:false};return true
}
export function royalShipment(s,n,j){
 const r=s.royal
 if(!r||r.won||s.clock-r.start>royalTime||n!==j||n>5)return
 r.sent[j]++
 if(royalTarget.every((t,i)=>r.sent[i]>=t)){
  r.won=true;r.time=s.clock-r.start;r.assets=assets(s)
 }
}
export const recordLevel=s=>s.highest=factoryLevel(s)
export const machineTech=c=>tech[c.model]
export const latest=(s,k)=>tech.findLastIndex(t=>t[0]===k&&t[1]<=factoryLevel(s))
export const nextTech=c=>tech.findIndex((t,i)=>t[0]===c.k&&i>(c.model??-1))
export const retrofitPrice=(c,index)=>tech[index][4]-(machineTech(c)?.[4]||0)
export function retrofit(s,i,index){
 const c=s.wing?.cells[i],spec=tech[index]
 if(!c||!spec||spec[0]!==c.k||spec[1]>factoryLevel(s)||index<=(c.model??-1))return false
 const diff=retrofitPrice(c,index)
 if(s.cash<diff)return false
 s.cash-=diff;s.invest+=diff;c.model=index;return true
}
export const arrows=['→','↓','←','↑']
export const coord=i=>'ABCDE'[Math.floor(i/COLS)]+(i%COLS+1)
export const starter=[0,1,2,1,3,1,4,1,5]
export const starterCost=starter.reduce((sum,k)=>sum+kinds[k][2],0)
export const exampleAt=i=>starter[i-COLS*2-1]
export const robots=item=>item===2?2:1
export const newWing=()=>({serial:0,cells:Array(SIZE).fill(null),counts:[0,0,0,0,0,0],log:[],peak:0,goal:0,orders:0,orderStart:0,baseline:[0,0,0,0,0,0],dual:false,split:false})
export function wingValid(w){
 if(!w)return w==null
 const nat=n=>Number.isSafeInteger(n)&&n>=0
 const totals=a=>[3,6,E.count].includes(a?.length)&&a.every(nat)
 return (w.serial==null||nat(w.serial))&&w.goal<=steps&&totals(w.counts)&&totals(w.baseline)&&[w.goal,w.orders,w.peak].every(nat)&&Number.isFinite(w.orderStart)&&
  Array.isArray(w.log)&&w.log.every(([t,j])=>Number.isFinite(t)&&nat(j)&&j<E.count)&&
  [55,400,1600].includes(w.cells?.length)&&w.cells.length===(E.width(w)===11?55:E.width(w)**2)&&w.cells.every(c=>c===null||(
    [c.k,c.dir,c.lv,c.done,c.recipe,c.next].every(nat)&&c.k<kinds.length&&(c.model==null||c.model===-1||tech[c.model]?.[0]===c.k)&&(c.lastItem==null||nat(c.lastItem)&&c.lastItem<E.count)&&c.dir<4&&c.lv>0&&c.lv<=5&&c.recipe<3&&c.f>=0&&c.f<=1&&
    (!c.mate||(c.k===7&&c.part&&c.mate.stage===4&&nat(c.mate.entry)&&c.mate.entry<4&&merge(c.mate.item,c.part.item)>=3))&&
    (!c.part||([c.part.item,c.part.stage,c.part.entry].every(nat)&&c.part.item<E.count&&c.part.stage<=4&&c.part.entry<4))))
}
export function acquire(s) {
 if(s.wing||s.cash<LAND)return false
 s.cash-=LAND;s.invest+=LAND;s.wing=newWing();if(s.biz){E.prepare(s.wing,2);s.biz.roads[2]=1;s.biz.plots[2]=1;E.note(s,'built',2)}return true
}
export function build(s,i,k,dir=0,recipe=0,model=-1,series=0){
 const w=s.wing,price=E.equipmentPrice(k,kinds[k]?.[2]||0,series)+(tech[model]?.[4]||0)
 if(s.biz&&(!E.available(s,k)||!E.seriesOK(s,series)||k===7&&factoryLevel(s)<24))return false
 if(model!==-1&&(tech[model]?.[0]!==k||tech[model][1]>factoryLevel(s)))return false
 if(!w||w.cells[i]!==null||!price||price>s.cash||!arrows[dir]||![0,1,2].includes(recipe))return false
 s.invest+=price;s.cash-=price
 w.cells[i]={k,series,dir,lv:1,recipe,model,part:null,f:0,done:0,next:0,paused:false}
 return true
}
export const cost=c=>Math.round(kinds[c.k][2]*1.5*2.15**(c.lv-1)/10)*10
export const value=c=>E.equipmentPrice(c.k,kinds[c.k][2],c.series)+(machineTech(c)?.[4]||0)+Array.from({length:c.lv-1},(_,i)=>cost({...c,lv:i+1})).reduce((a,b)=>a+b,0)
export function sell(s,i){
 const c=s.wing?.cells[i];if(!c)return false
 recordLevel(s);const back=value(c);s.cash+=back;s.invest-=back;s.wing.cells[i]=null;return true
}
export function improve(s,i){
 const c=s.wing?.cells[i];if(!c||c.lv>=5||cost(c)>s.cash)return false
 s.cash-=cost(c);s.invest+=cost(c);c.lv++;return true
}
export function relocateCell(w,i,j){
 if(!w.cells[i]||w.cells[j]!==null)return false
 w.cells[j]=w.cells[i];w.cells[i]=null;return true
}
export function neighbor(i,d,w){
 const n=E.width(w),j=i+[1,n,-1,-n][d]
 return j<0||j>=(w?.cells.length??SIZE)||Math.abs(j%n-i%n)>1?-1:j
}
export const transit=k=>k===1||k===6||[16,17,18,19,21,22,25].includes(k)
export const duration=(c,j=c.part?.item??c.lastItem??c.recipe)=>kinds[c.k][3]*(machineTech(c)?.[5]||1)*(transit(c.k)?1:[1,1.25,1.48,1.1,1.25,1.4][j%6])*(c.speed||1)/1.48**(c.lv-1)
export const flow=c=>c.dir
export const outlets=c=>c.k===6||c.k===17?[c.dir,(c.dir+1)%4]:[5,20,24].includes(c.k)?[]:[flow(c)]
export function nextStage(k,p){
 if(k===0)return 0
 if(k===23)return 4
 if(k>=8&&k<=15)return p.stage===4&&p.item<6?4:-1
 if(k===20||k===24)return p.stage===4?5:-1
 if([19,22,25].includes(k)&&p.stage!==4)return -1
 if(transit(k))return p.stage
 if(k===2&&p.stage===0)return 1
 if(k===3&&p.stage>=1&&p.stage<=1+robots(p.item))return Math.min(p.stage+1,1+robots(p.item))
 if(k===4&&p.stage===1+robots(p.item))return 4
 if(k===7&&p.stage===4&&p.item<4)return 4
 if(k===5&&p.stage===4)return 5
 return -1
}
export const need=p=>p.stage===0?2:p.stage<=robots(p.item)?3:p.stage===4?5:4
export function problem(w,i,d,p){
 const n=w.cells[neighbor(i,d,w)]
 if(!n)return 'gap'
 if(n.k===0||n.k===23||(n.k===17?d!==n.dir&&d!==(n.dir+1)%4:(n.k===1||n.k===7||n.k===16)?n.dir===(d+2)%4:n.dir!==d))return 'turn'
 if(nextStage(n.k,p)===-1)return 'recipe'
 if(n.accept!=null&&n.accept!==p.item)return 'recipe'
 if(E.stopped(n))return 'busy'
 if(n.k===17&&d!==n.dir)return n.upper?.part?'busy':''
 if((n.k===18||n.k===21)&&(n.queue?.length||0)<(n.k===18?5:23))return ''
 if(n.k===7&&n.part&&!n.mate&&n.f>=.25&&!n.paused)return merge(n.part.item,p.item)<0?'recipe':''
 if(n.part||n.paused)return 'busy'
 return ''
}
export function output(c){
 const p=c.part
 return {item:c.k===7?merge(p.item,c.mate.item):c.k>=8&&c.k<=15?p.item+(c.k-7)*6:p.item,bad:c.k===25?false:!!(p.bad||c.mate?.bad),pallet:p.pallet||c.k===19,tag:p.tag,stage:nextStage(c.k,p),split:!!p.split||c.k===6,entry:c.dir}
}
export function condition(w,i){
 const c=w.cells[i]
 if(c.fault)return 'fault'
 if(c.service>0)return 'service'
 if(c.stop>0)return 'stop'
 if(c.paused)return 'pause'
 if(c.k===17){
  const states=[c,c.upper].flatMap((a,side)=>a?.part?[a.f<1?'run':problem(w,i,(c.dir+side)%4,a.part)||'run']:[])
  return states.find(t=>t!=='run')||states[0]||'wait'
 }
 if(!c.part)return 'wait'
 if(c.k===7&&!c.mate&&c.f>=.25)return 'pair'
 if(c.f<1||c.k===5)return 'run'
 if([20,24].includes(c.k))return 'busy'
 const p=output(c),issues=outlets(c).map(d=>problem(w,i,d,p))
 return issues.includes('')?'run':issues.includes('busy')?'busy':issues[0]
}
export const volume=w=>w.counts.reduce((a,b)=>a+b,0)
export const feeds=w=>w.cells.filter(c=>c?.k===0)
export function simulate(s,dt,ship,w=s.wing){
 if(!w)return
 while(w.log.length&&w.log[0][0]<=s.clock-60)w.log.shift()
 for(let i=0;i<w.cells.length;i++){
  const c=w.cells[i]
  if(!c||E.stopped(c))continue
  if(c.k===17&&c.upper?.part){
   c.upper.dir=(c.dir+1)%4
   c.upper.f=Math.min(1,c.upper.f+dt/duration(c))
  }
  if(!c.part&&c.queue?.length)c.part=c.queue.shift()
  if(!c.part&&c.k===23&&s.biz)E.inventory(s,w,c)
  if(!c.part&&c.k===0)c.part={item:c.recipe,stage:0,entry:c.dir}
  if(c.part&&!c.part.tag){w.serial=(w.serial||0)+1;c.part.tag=w.serial}
  if(!c.part)continue
  if(c.k===6&&c.returning){
   c.f=Math.max(.5,c.f-dt/duration(c))
   if(c.f===.5){c.next=1-c.next;c.returning=false}
   continue
  }
  if(c.k===6&&c.f<.5){
   const p=output(c),d=(c.dir+c.next)%4,alt=(c.dir+1-c.next)%4
   if(problem(w,i,d,p)&&!problem(w,i,alt,p))c.next=1-c.next
  }
  c.f=Math.min(c.k===7&&!c.mate ? .25:1,c.f+dt/duration(c))
  if(s.biz&&c.f===1){
   if(c.k===4&&!c.part.checked){E.incident(s,c);c.part.checked=true}
   if([5,20,22,24].includes(c.k)&&c.part.bad){
    s.biz.discards++;s.biz.current.rejects++
    if(c.k===5){s.biz.credit=Math.max(0,s.biz.credit-1);E.charge(s,125,'materials')}
    c.done++;c.part=null;c.f=0;continue
   }
   if(c.k===20||c.k===24){E.inventory(s,w,c);continue}
  }
  if(c.f===1&&c.k===5){
   const j=c.part.item
   const sale=ship(j,i,w);w.counts[j]++;w.log.push([s.clock,j,i,sale?.gain??sale,c.part.tag,sale?.filled??true])
   w.peak=Math.max(w.peak,w.log.length)
   if(!w.dual)w.dual=w.log.some(a=>a[2]!==i)
   if(c.part.split)w.split=true
   c.done++;c.lastItem=c.part.item;c.part=null;c.f=0
  }
 }
 // Rotate priority at each merge so two full feeders can share a conveyor.
 for(let i=0;i<w.cells.length;i++){
  const to=w.cells[i]
  if(!to||E.stopped(to)||to.k===0||to.k===23)continue
  if(to.part&&to.k!==17&&to.k!==18&&to.k!==21&&(to.k!==7||to.mate||to.f<.25))continue
  const sides=to.k===1||to.k===7||to.k===16||to.k===17
  const first=to.next
  for(let offset=0;offset<(sides?4:1);offset++){
   const d=sides?(first+offset)%4:to.dir
   const prev=neighbor(i,(d+2)%4,w),source=w.cells[prev]
   if(!source||E.stopped(source))continue
   const c=source.k===17&&d!==source.dir?source.upper:source
   if(!c||c.returning||c.f<1||!c.part||[5,20,24].includes(c.k))continue
   const branch=c.k===6&&d===(c.dir+1)%4
   if(flow(c)!==d&&!branch)continue
   const p=output(c)
   if(problem(w,prev,d,p))continue
   if(c.k===6){
    const preferred=(c.dir+c.next)%4
    if(preferred!==d){
     if(!problem(w,prev,preferred,p))continue
     c.returning=true;continue
    }
    c.next=branch?0:1
   }
   p.entry=d
   if(s.biz&&c.k===25&&c.part.bad)s.biz.reworked++
   if(to.k===17&&d!==to.dir)to.upper={k:17,dir:d,part:p,f:0,done:0}
   else if((to.part||to.queue?.length)&&(to.k===18||to.k===21))(to.queue??=[]).push(p)
   else if(to.part)to.mate=p
   else{to.part=p;to.f=0}
   if(sides)to.next=(d+1)%4
   c.f=0;c.lastItem=c.part.item;c.part=null;c.mate=null;c.done++
   if(source!==c)source.done++
   if(to.k!==17)break
  }
 }
}
const challenges=[
 ['自作ラインで初出荷','Ship from your own line',1,5000,w=>volume(w)],
 ['第2工場で10個出荷','Ship 10 from Plant 02',10,6500,w=>volume(w)],
 ['ベアリングを15個出荷','Ship 15 bearings',15,9000,w=>w.counts[1]],
 ['直近60秒で20個を達成','Reach 20 units in 60s',20,11000,w=>w.peak],
 ['ロボット2台でモーターを生産','Use two robots to build motors',10,14000,w=>w.counts[2]],
 ['分岐を通った製品を出荷','Ship via a splitter',1,16000,w=>+w.split],
 ['60秒以内に2台から出荷','Ship from two bays within 60s',1,18000,w=>+w.dual],
 ['第2工場で毎分60個を達成','Reach 60 units/min',60,26000,w=>w.peak]
]
export const steps=challenges.length
// Each order starts at acceptance of the prior reward, never counts old stock.
export function objective(w) {
 if(w.goal<steps){
  const [ja,en,total,prize,read]=challenges[w.goal]
  return {name:[ja,en],total,prize,count:Math.min(total,read(w)),no:w.goal+1}
 }
 const n=w.orders,grade=Math.min(8,Math.floor(n/3)),j=[0,2,1][n%3],mix=n%3===2
 const targets=[0,0,0,0,0,0];targets[j]=[50,25,35][j]+grade*12
 if(n>=3&&n%2)targets[3+(Math.floor(n/2)-1)%3]=8+grade*2
 if(mix)targets[(j+1)%3]=15+grade*5
 const total=targets.reduce((a,b)=>a+b),count=targets.reduce((a,b,i)=>a+Math.min(b,w.counts[i]-w.baseline[i]),0)
 return {name:[mix?'混載便の受注':'定期便の受注',mix?'Mixed contract':'Supply contract'],targets,total,count,prize:total*400,no:n+1}
}
export function claimWing(s){
 const w=s.wing,g=objective(w)
 if(g.count<g.total)return 0
 s.award+=g.prize;s.cash+=g.prize
 if(w.goal<steps)w.goal++
 else w.orders++
 w.baseline=w.counts.slice();w.orderStart=s.clock
 return g.prize
}

export function swapCells(w,i,j){
 const a=w.cells[i],b=w.cells[j]
 if(!a||a.fixed||b?.fixed||j<0||j>=w.cells.length||i===j)return false
 w.cells[j]=a;w.cells[i]=b
 return true
}
