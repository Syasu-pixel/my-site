// Operations shared by every owned factory. Design trials never call the company ledger.
export const processes=[
 ['精密研削盤','Grinder','研削','Ground',7600,3.4,'研削','Ground'],
 ['熱処理炉','Heat treater','熱処理','Tempered',10400,6.5,'焼入れ','Hardened'],
 ['防錆塗装機','Coater','防錆','Coated',13800,5.4,'耐食','Stainless'],
 ['低摩擦加工機','Lapping station','研磨','Lapped',19200,6.1,'低摩擦','Low-friction'],
 ['防塵封止機','Seal press','封止','Seal',27200,5.7,'防塵','Sealed'],
 ['精密校正機','Calibrator','校正','Calibrate',35900,7.4,'高精度','Precision'],
 ['クリーン洗浄機','Clean cell','洗浄','Wash',46700,8.3,'清浄','Ultraclean'],
 ['耐環境試験機','Climate chamber','耐候','Test',65000,9.6,'耐候','All-weather']
]
export const extraKinds=[...processes.map(([j,e,a,b,price,sec])=>[j,e,price,sec,a,b]),
 ['昇降搬送機','Lift conveyor',4400,2.5,'昇降','Lift'],
 ['立体交差','Overpass',5200,1.7,'交差','Cross'],
 ['ストッカー','Stock buffer',3900,1.4,'貯留','Buffer'],
 ['パレタイザー','Palletizer',17400,3.1,'積付','Pallet'],
 ['無人搬送車','AGV',19500,4.2,'AGV','AGV'],
 ['自動倉庫','Automated warehouse',36000,1.2,'倉庫','Store'],
 ['不良品排出機','Reject gate',9800,1.8,'選別','Sort'],
 ['入庫ポート','Receiving dock',7200,2.1,'入庫','Receive'],
 ['工場間出庫','Freight dock',12800,3.4,'出庫','Send'],
 ['手直しロボット','Rework cell',13900,5.3,'手直し','Rework']
]
export const swatches=[0x2fa6bd,0xf4783a,0x61be67,0x87a1ea,0x536ed4,0xe5b12c,0x14b8b1,0xdb5990]
const baseNames=[['プレート','plate'],['軸受','bearing'],['モーター','motor'],['軸受ユニット','bearing unit'],['ギヤモーター','gearmotor'],['スライダ','actuator']]
export const derived=processes.flatMap((p,r)=>baseNames.map(([j,e],i)=>[p[6]+j,p[7]+' '+e,
 Math.round(([370,680,1200,1880,3320,5950][i]+300+r*150)*(1.44+.17*r)),[110,235,420,455,805,1140][i]+120+r*62]))
export const count=6+derived.length
export const tier=j=>Math.floor(j/6)
export const routeCap=24
export const indexName=n=>String(n).padStart(2,'0')
export const rankNames=[['町工場','Workshop'],['小規模企業','Small business'],['中堅企業','Manufacturer'],['大企業','Industrial group'],['大手メーカー','Major producer'],['世界企業','Global enterprise']]
export const domains=[
 ['搬送','Transport','搬送時間 −3%','Belt time −3%','ローラー,直角移載,昇降,高架化,分流,集約,同期制御,追従,位相同期,リニア'],
 ['加工','Finishing','加工時間 −3%','Finishing time −3%','研削,焼入れ,耐食塗装,研磨,防塵封止,校正,精密洗浄,耐候試験,高速工具,複合加工'],
 ['ロボット','Robotics','組立時間 −3%','Assembly time −3%','治具,把持,軸制御,協調,画像補正,双腕,整列,動作最適化,軽量化,自律組立'],
 ['保全','Maintenance','摩耗速度 −6%','Wear rate −6%','日常点検,給脂計画,予防保全,予備品,振動監視,予知保全,冗長化,交換計画,遠隔保全,自動復旧'],
 ['品質','Quality','不良率 −7%','Defect risk −7%','選別,寸法検査,手直し,画像判定,異物検出,検査履歴,統計管理,全数保証,精密測定,品質追跡'],
 ['物流','Logistics','配送時間 −5%','Transit time −5%','貯留,パレット,工場間便,無人搬送,自動倉庫,混載,自動仕分,配車最適化,港湾,国際便'],
 ['電力','Power','電力費 −5%','Energy −5%','計測,省電力機,照明,回生,待機制御,高効率化,蓄電,需給調整,ピーク抑制,自家発電'],
 ['調達','Sourcing','材料費 −3%','Materials −3%','相見積,地場調達,共同購入,定期便,標準化,長期契約,一括購入,代替材,内製,垂直統合'],
 ['営業','Sales','製品ごとの需要 ＋2','Demand +2 per SKU','顧客調査,販路開拓,受注管理,試作,法人営業,品質契約,海外支社,現地法人,直販,世界展開'],
 ['制御','Controls','全工程時間 −1.5%','Cycle time −1.5%','PLC,通信,高速機,監視,トレーサビリティ,自動調整,連携,無人運転,統合制御,自律工場']
]
export const requirements={16:[0,2],17:[0,3],18:[5,1],19:[5,2],20:[5,4],21:[5,5],22:[4,1],23:[5,3],24:[5,3],25:[4,3]}
export const requirement=k=>k>=8&&k<=15?[1,k-7]:requirements[k]
export const range=n=>Array.from({length:n},(_,i)=>i)
export const sum=a=>a.reduce((x,y)=>x+y,0)
export const fleet=s=>s.wing?[s.wing,...Object.values(s.other||{})]:[]
export const plant=(s,n)=>n===(s.site||2)?s.wing:s.other?.[n]
export const size=s=>1+fleet(s).length
export const totalStars=s=>sum(Object.values(s.projects||{}).map(p=>p.stars||0))
export const worth=s=>s.cash+s.invest-(s.biz?.debt||0)-(s.biz?.arrears||0)
export const science=s=>sum(s.biz.lab)
export const skill=(s,d)=>s.biz?.lab[d]||0
export const rank=s=>Math.min(5,Math.max(0,+(size(s)>=2)+ +(size(s)>=3)+ +(size(s)>=5)+ +(size(s)>=7)+ +(size(s)>=10&&s.biz.exports>=1)))
export const level=s=>Math.max(s.highest||1,1+Math.floor(Math.sqrt(s.sold/3))+Math.floor(totalStars(s)/2)+science(s)+s.biz.completed*2+size(s)-1)
const blank=()=>Array(count).fill(0)
const month=()=>({sales:0,materials:0,energy:0,upkeep:0,payroll:0,interest:0,service:0,contracts:0,units:0,rejects:0})
export function prepare(w,n){
 w.no=n;w.width??=11;w.ox??=0;w.oy??=0;w.stock??=blank()
 for(const a of [w.counts,w.baseline])while(a.length<count)a.push(0)
}
export function activate(s){
 const advanced=!!s.wing
 s.biz??={lab:Array(10).fill(0),rp:4,credit:50,debt:0,arrears:0,techs:0,operators:0,auto:false,
  projects:0,maintenance:0,repaired:0,stops:0,defects:0,good:0,reworked:0,discards:0,shipped:0,received:0,agv:0,packed:0,completed:0,exports:0,lost:0,
  roads:{},plots:{},stores:{},deliveries:[],milestones:{},chronicle:[],reports:[],years:[],current:month(),month:0,epoch:Math.floor(s.clock),last:Math.floor(s.clock),seed:4821,rank:0,record:0,modelCount:0,loanCount:0,repay:0,fees:0,inspected:0,passive:0,orders:[],sequence:0}
 const b=s.biz
 while(s.counts.length<count)s.counts.push(0)
 if(advanced)for(let n=2;n<=size(s);n++){
  const w=plant(s,n);prepare(w,n)
  b.roads[n]??=1;b.plots[n]??=1
 }
 b.team??={next:Math.floor(s.clock)+90,seq:0,primary:0,temps:[],nextId:0}
 b.results??=[];b.messages??=[];b.orderSeq??=0
 // Version 4.1 stored only the first five fields of an offer ID.
 for(const o of b.orders)if(/^\d+(?:-\d+){4}$/.test(o.code))o.code+='-'+(o.from||0)
 for(const w of fleet(s))for(const c of w.cells)if(c?.fault&&!c.repair)raise(s,c,w.no,c.fault)
 b.rank=rank(s)
 if(!b.chronicle.length)note(s,'start',size(s))
 return s
}
export function note(s,kind,val=0,extra=0){
 const b=s.biz
 b.chronicle.unshift([Math.floor(s.clock),kind,val,extra]);b.chronicle.length=Math.min(80,b.chronicle.length)
 b.sequence++
}
export function charge(s,value,key){
 const b=s.biz
 const lack=Math.max(0,value-s.cash)
 s.cash=Math.max(0,s.cash-value);b.arrears+=lack;s.cost+=value
 if(key)b.current[key]+=value
}
export function income(s,v){
 const amt=Math.min(s.biz.arrears,v)
 s.biz.arrears-=amt;s.cash+=v-amt
}
export const loanLimit=s=>50000*size(s)+Math.floor(Math.max(0,worth(s))*.25)
export function borrow(s,amount){
 const b=s.biz
 if(amount>0&&b.debt+amount<=loanLimit(s)){b.loanCount++;s.cash+=amount;b.debt+=amount;return true}
 if(amount<0&&b.debt&&s.cash){const paid=Math.min(b.debt,s.cash,-amount);s.cash-=paid;b.debt-=paid;b.repay+=paid;return true}
 return false
}
export const costResearch=(s,d)=>{const r=skill(s,d);return {rp:2+r*2+Math.floor(r*r/3),cash:Math.round(1000*(1+r)**2.65/100)*100,lv:r*4+1}}
export function study(s,d){
 if(!domains[d])return false
 const b=s.biz,{rp,cash,lv}=costResearch(s,d)
 if(b.rp<rp||s.cash<cash||level(s)<lv||b.lab[d]>=10)return false
 b.rp-=rp;s.cash-=cash;s.cost+=cash;b.current.service+=cash;b.lab[d]++
 note(s,'research',d,b.lab[d]);return true
}
export const modelRate=m=>[1,.82,1.33][m||0]
export const equipmentPrice=(k,price,m=0)=>Math.round(price*[1,2.15,3.25][m])
export const seriesOK=(s,m)=>!m||m===1&&skill(s,6)>=2||m===2&&skill(s,9)>=3
export const available=(s,k)=>{
 const r=requirement(k)
 return !r||skill(s,r[0])>=r[1]
}
export const width=w=>w?.width||11
export const height=w=>w.cells.length/width(w)
export const coord=(w,i)=>{
 const r=Math.floor(i/width(w)),x=i%width(w)+1
 return (r>=26?'A':'')+String.fromCharCode(65+r%26)+x
}
export const section=(w,i)=>{const x=i%width(w)-(w.ox||0),y=Math.floor(i/width(w))-(w.oy||0);return x<0||y<0||x>=11||y>=5?-1:y*11+x}
export const real=(w,i)=>((w.oy||0)+Math.floor(i/11))*width(w)+(w.ox||0)+i%11
export function pan(w,x,y){
 w.ox=Math.max(0,Math.min(width(w)-11,x));w.oy=Math.max(0,Math.min(height(w)-5,y))
}
export const floorCost=w=>width(w)===11?85000:width(w)===20?980000:0
export function enlarge(s,w){
 const price=floorCost(w),old=width(w),n=old===11?20:40
 if(!price||s.cash<price)return false
 const move=i=>Math.floor(i/old)*n+i%old
 const cells=Array(n*n).fill(null)
 w.cells.forEach((c,i)=>cells[move(i)]=c)
 w.log.forEach(e=>e[2]=move(e[2]))
 w.cells=cells;w.width=n;s.cash-=price;s.invest+=price;note(s,'floor',w.no,n);return true
}
export const stopped=c=>c.paused||c.fault||c.service>0||c.stop>0
export const faultNames=[['光電センサー異常','Sensor alarm'],['ワーク詰まり','Part jam'],['駆動部異常','Drive fault'],['ロボット原点異常','Robot homing fault']]
export const servicePrice=c=>c.k==null?0:c.fault?1200+300*c.lv:200+75*c.lv
export const tempCost=1500
export const tempTime=120
export const maxTemps=4
export function calls(s){
 const out=[]
 function collect(c,i,p){
  if(c?.repair)out.push({p,i,c,t:c.repair})
 }
 s.stations.forEach((c,i)=>collect(c,i,1))
 for(const w of fleet(s))w.cells.forEach((c,i)=>collect(c,i,w.no))
 return out.sort((a,b)=>a.t.id-b.t.id)
}
export function raise(s,c,p,kind){
 if(!c||c.repair||c.service>0)return false
 const id=++s.biz.team.seq
 c.fault=kind
 c.repair={id,kind,p,since:s.clock,staff:'',solved:false}
 if(kind)note(s,'fault',p,kind)
 return true
}
export function roster(s){
 return [...range(s.biz.techs).map(i=>'r'+(i+1)),...s.biz.team.temps.filter(h=>h.until>s.clock).map(h=>'h'+h.id)]
}
function assign(s,c,staff){
 const task=c.repair,cost=servicePrice(c)
 if(!task||task.staff||!staff||cost>s.cash)return false
 const time=s.clock,walk=task.kind?3+task.id%3:2
 charge(s,cost,'service')
 Object.assign(task,{staff,start:time,at:time+walk,end:time+(task.kind?(task.solved?10:16):5)})
 c.service=Math.round(task.end-time);c.fault=0;c.stop=0
 return true
}
export function service(s,c){
 if(!c||c.service>0||(!c.fault&&!(c.wear>0))||s.cash<servicePrice(c))return false
 const jobs=calls(s)
 if(jobs.some(j=>j.t.staff==='lead'))return false
 const p=s.stations.includes(c)?1:fleet(s).find(w=>w.cells.includes(c))?.no
 if(!p)return false
 if(!c.repair)raise(s,c,p,c.fault||0)
 return assign(s,c,'lead')
}
function dispatch(s,jobs){
 const staff=roster(s),busy=new Set(jobs.map(j=>j.t.staff)),free=staff.filter(id=>!busy.has(id))
 for(const {t,c} of jobs){
  if(t.staff)continue
  if(t.solved&&!busy.has('lead')&&assign(s,c,'lead'))busy.add('lead')
  else if(free.length&&assign(s,c,free[0]))free.shift()
  else if(t.p===1&&!s.biz.team.practice&&s.clock-t.since>=60&&!busy.has('help')&&assign(s,c,'help'))busy.add('help')
 }
 if(s.biz.auto&&s.biz.techs&&free.length&&Math.floor(s.clock)%10===0){
  const queue=fleet(s).flatMap(w=>w.cells.filter(c=>c?.wear>=72&&!stopped(c)).map(c=>({c,p:w.no}))).sort((a,b)=>b.c.wear-a.c.wear)
  for(const {c,p} of queue){
   if(!free.length||jobs.some(j=>!j.t.staff))break
   if(s.cash>=servicePrice(c)&&raise(s,c,p,0))assign(s,c,free.shift())
  }
 }
}
export function hireTemp(s){
 const a=s.biz.team
 if(a.temps.length>=maxTemps||s.cash<tempCost)return false
 charge(s,tempCost,'payroll')
 a.temps.push({id:++a.nextId,until:s.clock+tempTime})
 dispatch(s,calls(s));return true
}
export function diagnose(s,id,kind){
 const jobs=calls(s),x=jobs.find(j=>j.t.id===id)
 if(!x||x.t.solved||!x.t.kind)return 'closed'
 if(x.t.kind!==kind){x.t.miss=kind;return 'retry'}
 if(!x.t.staff&&servicePrice(x.c)>s.cash)return 'funds'
 x.t.solved=true;s.biz.rp++
 if(x.t.staff){
  x.t.end=Math.min(x.t.end,Math.max(x.t.at+2,x.t.end-6))
  x.c.service=Math.ceil(x.t.end-s.clock)
 }else dispatch(s,jobs)
 return 'solved'
}
function maintain(s,t){
 const b=s.biz,a=b.team
 a.temps=a.temps.filter(h=>h.until>s.clock)
 if(!a.practice&&t>=a.next&&!s.stations.some(c=>c.repair)){
  const seq=a.primary++,i=[2,1,3,0,4,2,3,1][seq%8]
  raise(s,s.stations[i],1,[2,3,4,1,2][i])
  a.next=t+255+Math.floor(145*rand(b))+b.lab[3]*18
 }
 const jobs=calls(s)
 for(const {c,t:task,p} of jobs){
  if(!task.staff)continue
  c.service=Math.max(0,Math.ceil(task.end-s.clock-1e-6))
  if(c.service)continue
  c.wear=0;delete c.repair
  if(task.kind){b.repaired++;note(s,'fixed',p,task.kind)}
  else b.maintenance++
 }
 dispatch(s,jobs.filter(j=>j.c.repair))
}
export function incident(s,c){
 const b=s.biz
 if(c.k===4){
  b.inspected++
  const risk=(.022+(c.wear||0)*.00048)*(1-.07*b.lab[4])
  if(rand(b)<risk){c.part.bad=true;b.defects++}
 }
}
function rand(b){b.seed=(Math.imul(1664525,b.seed)+1013904223)>>>0;return b.seed/4294967296}
export const health=s=>100*(1-s.biz.defects/Math.max(1,s.biz.inspected))
export const raw=(s,j)=>1+Math.sin((Math.floor(s.clock/240)*1.36+j*1.7))*.18
export const unitCost=(s,j,materials,electric)=>Math.round(materials*raw(s,j)*(1-.03*skill(s,7)))+Math.round(electric*(1-.05*skill(s,6)))
export const limit=(s,j)=>Math.floor((tier(j)?10+2*(j%6):[45,32,21,14,12,9][j])+Math.floor(Math.sqrt(totalStars(s))*1.6)+skill(s,8)*2)
function finishOrder(s,o,won){
 if(o.done||o.late)return
 const b=s.biz
 o.done=won;o.late=!won
 if(won){
  b.completed++;b.credit=Math.min(100,b.credit+4)
  if(o.export)b.exports++
  b.rp+=o.export?8:3;income(s,o.reward);s.award+=o.reward;b.current.contracts+=o.reward
  note(s,'delivery',o.reward,o.item)
 }else{
  b.lost++;b.credit=Math.max(0,b.credit-7);note(s,'late',o.item,o.qty-o.filled)
 }
 if(o.automatic&&b.desk){
  if(won)b.desk.won++
  else{b.desk.enabled=false;b.desk.stopped=true}
 }
 const result={id:++b.orderSeq,...(o.automatic?{automatic:true}:{}),client:o.client??0,won,item:o.item,filled:o.filled,qty:o.qty,bonus:won?o.reward:0,at:s.clock}
 b.results.unshift(result);b.results.length=Math.min(b.results.length,20)
 b.messages.push(result)
}
function expireOrders(s){
 for(const o of s.biz.orders)if(!o.done&&!o.late&&s.clock>o.due+1e-6)finishOrder(s,o,false)
}
export const currentOrders=s=>s.biz.orders.filter(o=>!o.done&&!o.late)
export const recentUnits=(s,o)=>s.history.reduce((v,[t,,j,p])=>v+Number(t>s.clock-60&&j===o.item&&(!o.from||p===o.from)),0)
export const orderRank=s=>Math.min(15,1+Math.floor(s.biz.completed/2))
export function account(s,w,j,gain,cost){
 const b=s.biz,m=b.current
 m.sales+=gain+cost;m.materials+=cost;m.units++
 if(w){
  b.good++
  if(!w.first){w.first=true;note(s,'first',w.no,j);b.rp+=2}
  b.passive+=1/Math.max(1,Math.sqrt(size(s)-1))
  if(b.passive>=55){b.passive-=55;b.rp++}
 }
 // One accepted shipment can fill only one contract. Base revenue stays separate.
 for(const o of b.orders){
  if(o.done||o.late||o.item!==j||s.clock>o.due+1e-6||o.from&&o.from!==(w?.no??1))continue
  if(++o.filled===o.qty)finishOrder(s,o,true)
  break
 }
}
export const unlockCount=j=>[0,20,70,20,70,70][j%6]
export function offer(s,i){
 const b=s.biz,round=Math.floor((s.clock-b.epoch)/300),n=size(s)
 const seed=round*23+i*13+b.completed,d=orderRank(s)-1
 const exp=i===3,grade=i===0?0:i===1?Math.min(Math.floor(d/4),b.lab[1]):Math.min(8,b.lab[1])
 const local=b.completed===0?0:seed%Math.min(3,1+Number(s.sold>=20)+Number(s.sold>=70))
 const item=(i===0?local:i===1&&d===0?0:seed%Math.min(n+1,6))+6*grade
 const lot=[6,10,16,20][i],lots=[3,3,5,7][i]+Math.ceil(d*[.85,1.15,1.6,2][i])
 const qty=lots*lot
 const seconds=[110,120,260,600][i]-d*[1,1,3,5][i]
 const reward=Math.round(qty*[305,485,975,1850][i]*(1+grade*.23+d*.055+(item%6)*.14)/10)*10
 const minCredit=[0,35,65,75][i],minQuality=[0,88,93,96][i]
 return {item,qty,lot,seconds,reward,client:i,rank:d+1,export:exp,from:exp?6+seed%Math.max(1,n-5):0,minCredit,minQuality,code:[round,i,b.completed,item,qty,exp?6+seed%Math.max(1,n-5):0].join('-'),
 locked:s.sold<unlockCount(item)||item%6>=3&&level(s)<24||b.credit<minCredit||health(s)<minQuality||exp&&(n<6||b.lab[5]<5)||item>=3&&n<2}
}
export function accept(s,i){
 if(!Number.isInteger(i)||i<0||i>3)return false
 const b=s.biz,o=offer(s,i)
 const active=currentOrders(s)
 if(b.team.drill||o.locked||active.some(x=>x.code===o.code)||active.length>=3)return false
 b.orders=active
 b.orders.push({...o,filled:0,due:s.clock+o.seconds});note(s,'accept',o.item,o.qty)
 return true
}
// A player must purchase the order desk and switch it on separately.
// Keep two slots for manual bookings, and never stack matching products.
export const deskPrice=180000
export const deskUnlocked=s=>size(s)>=5&&skill(s,8)>=5&&!s.biz.team.practice
export function purchaseDesk(s){
 if(!deskUnlocked(s)||s.biz.desk||s.cash<deskPrice)return false
 s.cash-=deskPrice;s.invest+=deskPrice
 s.biz.desk={enabled:false,won:0,stopped:false}
 return true
}
export function toggleDesk(s){
 const a=s.biz.desk
 if(!a||!deskUnlocked(s))return false
 a.enabled=!a.enabled;a.stopped=false
 return true
}
export function dispatchDesk(s){
 const b=s.biz,d=b.desk
 if(!d?.enabled||!deskUnlocked(s)||s.clock-b.epoch<60)return false
 const prior=currentOrders(s)
 if(prior.length>=3||prior.some(o=>o.automatic))return false
 const candidates=[0,1,2].map(i=>offer(s,i)).filter(o=>!o.locked&&!(s.nextItem!=null&&o.item===s.item)&&!prior.some(v=>v.item===o.item))
 const faults=new Set(calls(s).map(j=>j.p))
 candidates.sort((a,b)=>b.reward-a.reward)
 for(const o of candidates){
  let perMinute=0,half=0
  for(const [t,,item,plant] of s.history){
   if(!plant||item!==o.item||faults.has(plant)||plant===1&&item!==s.item||t<=s.clock-60)continue
   perMinute++
   if(t>s.clock-30)half++
  }
  if(Math.min(perMinute,half*2)*o.seconds<o.qty*60*1.25)continue
  if(accept(s,o.client)){
   b.orders.at(-1).automatic=true
   return true
  }
 }
 return false
}
export function drillOrder(s,multi=false){
 const b=s.biz
 if(!b.team.practice||currentOrders(s).length||calls(s).length)return false
 b.orders=[{item:0,qty:6,lot:3,seconds:50,due:s.clock+50,reward:2000,client:0,code:'trial',filled:0,from:0}]
 raise(s,s.stations[2],1,4)
 if(multi){raise(s,s.stations[1],1,3);raise(s,s.stations[3],1,1)}
 dispatch(s,calls(s))
 return true
}
export const period=600
export function net(m){return m.sales+m.contracts-m.materials-m.energy-m.upkeep-m.payroll-m.interest-m.service}
function settle(s){
 const b=s.biz,m=b.current
 const rec={...m,number:++b.month,assets:worth(s),plants:size(s),stars:totalStars(s),balance:net(m)}
 b.reports.unshift(rec);b.reports.length=Math.min(36,b.reports.length)
 if(b.month%12===0){
  const annual={...month()}
  for(const k of Object.keys(annual))annual[k]=sum(b.reports.slice(0,12).map(a=>a[k]))
  b.years.unshift({...rec,...annual,number:b.month/12,balance:net(annual)})
  b.years.length=Math.min(50,b.years.length)
 }
 b.current=month();note(s,b.month%12?'month':'year',b.month%12?rec.number:b.month/12,b.month%12?rec.balance:b.years[0].balance)
}
const ratings=[2,1,4,6,3,2,2,8,5,10,6,7,5,6,5,9,3,2,2,5,4,6,2,2,4,5]
export const loadOf=c=>!c||c.paused?0:ratings[c.k]*[1,.55,1.75][c.series||0]*(1+.16*(c.lv-1))*(c.model>=0?1.18:1)
export const capacity=w=>120*2**(w.gridLevel||0)
export const gridCost=w=>capacity(w)>=30720?0:Math.round(34000*2.35**(w.gridLevel||0)/100)*100
export function meter(w){
 const kw=Math.ceil(w.cells.reduce((v,c)=>v+loadOf(c),0)-1e-8),cap=capacity(w)
 return {kw,cap,ratio:cap/Math.max(cap,kw)}
}
export function substation(s,w){
 if(!w)return false
 const p=gridCost(w)
 if(!p||s.cash<p)return false
 w.gridLevel=(w.gridLevel||0)+1;s.cash-=p;s.invest+=p
 note(s,'power',w.no,capacity(w));return true
}
export function runningFee(c){
 const scale=[1,.55,1.75][c.series||0]
 return (c.paused?2:(c.k===1?7:c.k===7?124:24+6*c.k)*scale)*(1+.16*(c.lv-1))
}
export function inventory(s,w,c){
 if(c.k===23){
  const j=c.sku||0
  if(w.stock[j]>0){w.stock[j]--;c.part={stage:4,item:j,entry:c.dir,split:false};s.biz.received++}
  return
 }
 if(c.k===20||c.k===24){
  const p=c.part,b=s.biz,to=c.k===20?w.no:c.dest
  if(!plant(s,to)||c.k===24&&to===w.no||b.deliveries.length>=256)return
  const duration=(c.k===20?4:16+Math.abs(w.no-to)*3)*(1-.05*b.lab[5])/(c.k===24&&b.roads[to]===2?1.55:1)
  b.deliveries.push({j:p.item,from:w.no,to,depart:s.clock,due:s.clock+duration})
  if(c.k===20)b.agv++;else b.shipped++
  c.done++;c.part=null;c.f=0
 }
}
function clockPlant(s,w){
 const b=s.biz
 const {ratio}=meter(w)
 let power=0,maintenance=(capacity(w)-120)*.6
 for(const c of w.cells){
  if(!c)continue
  if(c.service>0&&!c.repair)c.service--
  if(c.stop>0)c.stop--
  power+=runningFee(c)*(c.part||c.upper?.part?1:.32)
  maintenance+=(c.paused?1:c.k===1?4:11+c.lv*2)*(c.series===1?.72:1)
  const branch=c.k===1||c.k>=16?0:c.k===3||c.k===7?2:1
  c.speed=(1-.015*b.lab[9])*(1-.03*b.lab[branch])/(ratio*modelRate(c.series)*(1+Math.min(.18,b.operators*.03)))
  if(!(c.part||c.upper?.part)||stopped(c))continue
  c.wear=Math.min(100,(c.wear||0)+(.045+.004*c.lv)*(1-.06*b.lab[3])*(c.series===2?1.32:1))
  if(c.wear>32&&rand(b)<.00032*(1-.08*b.lab[3])){c.stop=3;b.stops++}
  if(c.wear>=100||c.wear>76&&rand(b)<.0006){
   raise(s,c,w.no,c.k===3?4:1+Math.floor(rand(b)*3))
  }
 }
 return [power,maintenance]
}
export function second(s){
 const b=s.biz,t=Math.floor(s.clock)
 if(!b||t<=b.last)return
 b.last=t
 const list=fleet(s)
 let energy=0,maintenance=0
 for(const w of list){const [x,y]=clockPlant(s,w);energy+=x;maintenance+=y}
 for(const d of b.deliveries){
  if(d.due>t)continue
  const dest=plant(s,d.to)
  if(dest&&dest.stock[d.j]<routeCap+60*(b.stores[d.to]||0)){dest.stock[d.j]++;d.arrived=true}
 }
 b.deliveries=b.deliveries.filter(d=>!d.arrived)
 maintain(s,t)
 expireOrders(s)
 const step=t-b.epoch
 if(b.desk?.enabled&&step%15===0)dispatchDesk(s)
 if(step%10===0){
  const fees={energy:Math.round(energy*(1-.05*b.lab[6])/6),upkeep:Math.round(maintenance/6),payroll:Math.round((b.techs*560+b.operators*370)/6),interest:Math.ceil(b.debt*.00025)}
  for(const k in fees)charge(s,fees[k],k)
  b.fees=sum(Object.values(fees))*6
  s.history.push([s.clock,-sum(Object.values(fees))||0])
  const next=rank(s);if(next>b.rank){b.rank=next;note(s,'rank',next)}
  if(step%period===0)settle(s)
 }
 if(step%5===0)b.record=Math.max(b.record,sum(s.history.map(x=>x[1])))
}

export const estateCost=(n,type)=>Math.round(({land:1200,road:480,express:3500,depot:4000})[type]*n*n)
export function estate(s,n,type){
 const b=s.biz,cost=estateCost(n,type)
 if(!cost||cost>s.cash||n<2||n>10)return false
 if(type==='land'&&n===size(s)+1&&!b.plots[n])b.plots[n]=1
 else if(type==='road'&&b.plots[n]&&!b.roads[n])b.roads[n]=1
 else if(type==='express'&&b.roads[n]===1)b.roads[n]=2
 else if(type==='depot'&&n<=size(s)&&!b.stores[n])b.stores[n]=1
 else return false
 s.cash-=cost;s.invest+=cost;note(s,type,n);return true
}
export const globeGoals=s=>[
 ['工場王の称号','Factory Tycoon',Number(!!s.royal?.won),1],
 ['工場数','Plants',size(s),10],['設計評価','Design stars',totalStars(s),200],
 ['研究開発','Research',science(s),70],['輸出契約達成','Export contracts',s.biz.exports,30],
 ['出荷品種','Product types',s.counts.filter(v=>v>0).length,36],
 ['純資産','Net assets',worth(s),500000000],['信用','Trust',s.biz.credit,90]]
export function stats(s){
 const b=s.biz
 return [
 ['累計出荷','Shipments',s.sold,[1,100,1000,10000,100000]],
 ['純資産','Net assets',worth(s),[25000,250000,2500000,25000000,250000000]],
 ['最高分益','Peak profit',b.record,[3000,10000,50000,100000,500000]],
 ['工場群','Plants',size(s),[2,3,5,8,10]],
 ['設計評価','Stars',totalStars(s),[3,24,90,200,300]],
 ['案件合格','Tests passed',Object.values(s.projects||{}).filter(p=>p.stars).length,[1,12,30,70,100]],
 ['研究開発','Technology',science(s),[1,10,30,60,100]],
 ['出荷品種','Products',s.counts.filter(v=>v>0).length,[2,6,15,32,54]],
 ['契約達成','Orders won',b.completed,[1,5,20,60,150]],
 ['海外輸出','Exports',b.exports,[1,3,10,30,100]],
 ['信用評価','Trust',b.credit,[55,65,75,90,100]],
 ['予防保全','Prevention',b.maintenance,[1,5,20,80,300]],
 ['設備復旧','Repairs',b.repaired,[1,3,10,30,60]],
 ['手直し','Reworked',b.reworked,[1,10,50,200,500]],
 ['AGV搬送','AGV trips',b.agv,[1,30,120,500,2000]],
 ['工場間出庫','Freight',b.shipped,[1,30,200,1500,10000]],
 ['入庫使用','Receipts',b.received,[1,25,150,1000,5000]],
 ['パレット出荷','Pallets',b.packed,[1,50,500,5000,50000]],
 ['決算月数','Months',b.month,[1,6,12,60,120]],
 ['先進設備','Advanced models',sum(fleet(s).map(w=>w.cells.filter(c=>c&&(c.series||c.model>=0)).length)),[1,5,15,35,100]]
 ]
}
export function certify(s){
 const b=s.biz
 if(!b||b.lastAward===Math.floor(s.clock/5))return
 b.lastAward=Math.floor(s.clock/5)
 const prev=Object.keys(b.milestones).length
 stats(s).forEach(([, ,value,limits],i)=>limits.forEach((m,j)=>{
  if(value>=m&&b.milestones[i*5+j]==null){b.milestones[i*5+j]=Math.floor(s.clock);b.rp++}
 }))
 const now=Object.keys(b.milestones).length
 if(prev!==now)note(s,'prize',now,now-prev)
 if(!b.global&&globeGoals(s).every(([,,v,m])=>v>=m)){b.global=Math.max(1,Math.floor(s.clock));note(s,'global',b.exports)}
}
