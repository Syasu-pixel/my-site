import * as O from './founding.js'
import * as E from './industry.js'
import {wingValid,simulate,wings,number,stars,royalShipment} from './factory.js'
export const machines=[
 ['材料供給機','Feeder',2.9,1200],['油圧プレス','Hydraulic press',3.6,1850],['組立ロボット','Assembly robot',5,2300],['画像検査機','Vision scanner',3.1,1500],['梱包・出荷','Shipping bay',2.35,1150]
]
export const products=[['取付プレート','Mounting plate',370,110,1,0],['精密ベアリング','Ball bearing',680,235,1.28,20],['サーボモーター','Servo motor',1200,420,1.5,70]]
export const catalog=[...products,['軸受ユニット','Bearing unit',1880,455],['ギヤードモーター','Gearmotor',3320,805],['電動スライダ','Linear actuator',5950,1140],...E.derived]
export function market(s,i,w=s.wing){
 const n=w===s.wing?number(s):+Object.keys(s.other||{}).find(k=>s.other[k]===w)
 const premium=(Math.floor(s.clock/180)+n-2)%3
 const hot=i===premium||i>=3&&i===n
 const limit=Math.floor((s.biz?E.limit(s,i):([45,32,21,14,12,9][i]||10)+Math.floor(stars(s)/3))*(hot?1.5:1))
 let qty=0,filled=0
 for(const e of w.log)if(e[1]===i){qty++;if(e[5]!==false)filled++}
 const unit=s.biz?E.unitCost(s,i,catalog[i][3],energy(s,i)):catalog[i][3]+energy(s,i)
 const factor=filled>=limit ? .15 : hot?1.4:1
 return {n,hot,limit,qty,filled,unit,gain:Math.round((price(s,i)-unit)*factor)}
}
export const addons=[['PLC 制御盤','PLC cabinet',4200,'全工程の時間を15%短縮','15% shorter cycles'],['省エネインバータ','Inverter',3000,'電気代を60%削減','60% less energy cost'],['精密測定器','Laser gauge',5600,'販売単価が20%上昇','20% higher sales prices'],['駆動ユニット','Belt drive',2800,'全コンベヤーの速度が2倍','Double the belt speed']]
export const layouts=[[-6.65,0],[-3.32,0],[0,0],[3.32,0],[6.65,0]]
export const slots=[-5.55,-2.6,.35,3.25,6.1]
export const reach=[.73,.79,1.04,.71,.75]
export const goals=[
 ['製品を5個出荷しよう','Ship 5 products',5,1250,s=>Math.max(0,s.sold-(s.foundry?.lotStart||0))],
 ['組立ロボットを強化しよう','Upgrade the robot',1,1800,s=>s.level[2]-1],
 ['補助設備を設置しよう','Install a support unit',1,2000,s=>s.extra.filter(a=>a>=0).length],
 ['毎分20個のラインを作ろう','Reach 20 units/min',20,3500,s=>Math.floor(rate(s))],
 ['ベアリングを10個出荷しよう','Ship 10 bearings',10,4500,s=>s.counts[1]],
 ['全工程をレベル3にしよう','All stations to Lv. 3',3,5000,s=>Math.min(...s.level)],
 ['モーターを20個出荷しよう','Ship 20 motors',20,7200,s=>s.counts[2]],
 ['累計200個を出荷しよう','Ship 200 products',200,12000,s=>s.sold]
]
export function fresh(){
 return {version:1,serial:0,cash:8500,level:[1,1,1,1,1],pos:layouts.map(p=>[...p]),extra:slots.map(()=>-1),item:0,clock:0,
 sold:0,counts:[0,0,0],income:0,cost:0,invest:0,award:0,mission:0,spent:0,
 stations:machines.map((_,i)=>({item:i===4?null:0,f:[.32,.58,.29,.36,0][i],done:0})),
 links:[[{item:0,d:.4}],[{item:0,d:.82},{item:0,d:.11}],[],[{item:0,d:.35}]],history:[]}
}
export function valid(s){try{
 return s?.version===1&&O.eligible(s)&&wingValid(s.wing)&&Object.values(s.other||{}).every(w=>w&&wingValid(w))&&[s.cash,s.sold,s.clock,s.income,s.cost,s.invest,s.mission].every(x=>Number.isFinite(x)&&x>=0)&&s.mission<=goals.length&&!!products[s.item]&&s.level?.length===5&&s.level.every(n=>n>=1&&n<=5)&&s.extra?.length===5&&s.extra.every(x=>x===-1||addons[x])&&s.pos?.length===5&&s.pos.every(([x,z],i)=>Math.abs(x-layouts[i][0])<=.51&&Math.abs(z)<=1.01)&&s.stations?.length===5&&s.stations.every(a=>(a.item===null||products[a.item])&&a.f>=0&&a.f<=1)&&s.links?.length===4&&s.links.every(q=>q.length<=6&&q.every(a=>products[a.item]&&a.d>=0&&a.d<=1))&&[3,6,E.count].includes(s.counts?.length)&&Array.isArray(s.history)&&s.history.every(e=>Number.isFinite(e[0])&&Number.isFinite(e[1]))&&Number.isInteger(s.mission)&&[s.award,...s.counts].every(Number.isFinite)
 }catch{return false}
}
export function tagParts(s){
 // Extend older saves in place. Never reseed an existing production line.
 for(const a of [s.counts,...wings(s).flatMap(w=>[w.counts,w.baseline])])while(a.length<6)a.push(0)
 s.serial=Number.isSafeInteger(s.serial)?s.serial:0
 for(const a of [...s.stations,...s.links.flat()])if(a.item!==null&&!a.tag)a.tag=++s.serial
}
export const has=(s,u)=>s.extra.includes(u)
export const price=(s,i)=>Math.round(catalog[i][2]*(has(s,2)?1.2:1))
export const energy=(s,i)=>Math.round((40+i%6*22+E.tier(i)*9)*(has(s,1)?.4:1))
export const profit=(s,i)=>price(s,i)-catalog[i][3]-energy(s,i)
export const cycle=(s,i,j=s.item,l=s.level[i])=>machines[i][2]*products[j][4]*(has(s,0)?.85:1)/1.42**(l-1)
export const upgrade=(s,i)=>Math.round(machines[i][3]*2.18**(s.level[i]-1)/10)*10
export const beltSpeed=s=>has(s,3)?1.42:.71
export function line(s,i){
 const [a,z]=s.pos[i],[b,w]=s.pos[i+1],u=a+reach[i],v=b-reach[i+1]
 return {u,v,z,w,len:Math.hypot(v-u,w-z)}
}
export const rates=s=>[...machines.map((_,i)=>60/cycle(s,i)),60*beltSpeed(s)/.77]
export const rate=s=>Math.min(...rates(s))
export const bottleneck=s=>rates(s).indexOf(rate(s))
export const perMin=s=>s.history.reduce((v,e)=>v+e[1],0)
export const promised=s=>s.biz?E.currentOrders(s).reduce((v,o)=>v+((!o.from||o.from===1)&&o.item===s.item?o.qty-o.filled:0),0):0
export function changeItem(s,item,after=false){
 if(O.opening(s)||!Number.isInteger(item)||!products[item]||s.sold<products[item][5])return false
 if(after&&item!==s.item&&promised(s))s.nextItem=item
 else{s.item=item;delete s.nextItem}
 return true
}
export function tick(s,dt,event=()=>{}){
 function ship(j,cell,w){
  const m=w?market(s,j,w):null
  let gain=m?.gain??profit(s,j)
  const cost=m?.unit??(catalog[j][3]+energy(s,j))
  if(s.biz&&w?.cells[cell]?.part?.pallet){gain=Math.round(gain*1.13);s.biz.packed++}
  s.income+=cost+gain;s.cost+=cost;if(s.biz){E.income(s,gain);E.account(s,w,j,gain,cost)}else s.cash+=gain;s.sold++;s.counts[j]=(s.counts[j]||0)+1
  if(m)royalShipment(s,m.n,j)
  s.history.push(s.biz?[s.clock,gain,j,m?.n??1]:[s.clock,gain])
  if(!w||w===s.wing)event('sell',gain,j,cell)
  return m?{gain,filled:m.filled<m.limit}:gain
 }
 s.clock+=dt
 const f=O.opening(s)?s.foundry:null
 const hand=f&&f.bought.length<6,carry=hand&&!O.installed(s,5)
 if(f)s.biz.team.next=Math.max(s.biz.team.next,Math.floor(s.clock)+90)
 if(s.biz)E.second(s)
 if(s.wing)simulate(s,dt,ship)
 if(s.other)for(const w of Object.values(s.other))simulate(s,dt,ship,w)
 while(s.history.length&&s.history[0][0]<s.clock-60)s.history.shift()
 for(let i=4;i>=0;i--){
  const st=s.stations[i]
  if(st.fault||st.service>0)continue
  if(st.item!==null){
   if(!st.tag)st.tag=++s.serial
   const manual=hand&&!O.installed(s,i)
   if(hand&&f.ready>=0)continue
   const secs=manual?(!f.bought.length?[.8,1.25,1.55,1.05,.85][i]:O.manualTime(i)):cycle(s,i,st.item)
   const old=st.f;st.f=Math.min(1,st.f+dt/secs)
   if(i===1&&old<.52&&st.f>=.52)event('press')
   if(st.f===1){
    if(i===4){
     ship(st.item)
     if(hand)O.markDelivery(s)
     else if(f)O.finishOpening(s)
    }else{
     let q=s.links[i]
     if(q.length&&(q[q.length-1].d*line(s,i).len<.77))continue
     q.push({item:st.item,tag:st.tag,d:0})
    }
    st.done++;st.item=null;st.tag=null;st.f=0
   }
  }
  if(i===0){
   if(s.nextItem!=null&&!promised(s))changeItem(s,s.nextItem)
   if(st.item===null){
    if(hand){
     if(!f.left||s.clock<f.returnAt||carry&&(s.links.some(q=>q.length)||s.stations.some(c=>c.item!==null)))continue
     f.left--;st.aided=false
    }
    st.item=s.item;st.tag=++s.serial
   }
   continue
  }
  const q=s.links[i-1],len=line(s,i-1).len
  let lim=1
  for(const b of q){b.d=Math.max(0,Math.min(lim,b.d+(carry?dt/1.06:dt*beltSpeed(s)/len)));lim=b.d-.77/len}
  if(st.item===null&&q.length&&q[0].d>=1){let next=q.shift();st.item=next.item;st.tag=next.tag;if(hand){st.aided=false;if(!f.bought.length)f.ready=i}}
 }
}
export function claim(s){
 const g=goals[s.mission]
 if(!g||g[4](s)<g[2])return 0
 s.cash+=g[3];s.award+=g[3];s.mission++;return g[3]
}
export function buyUpgrade(s,i){
 const price=upgrade(s,i)
 if(s.level[i]>=5||price>s.cash)return false
 s.invest+=price;s.cash-=price;s.level[i]++;return true
}
export function place(s,type,slot,from=-1){
 if(s.extra[slot]!==-1||!addons[type])return false
 if(from!==-1){if(s.extra[from]!==type)return false;s.extra[from]=-1}
 else{const cost=addons[type][2];if(s.cash<cost||has(s,type))return false;s.cash-=cost;s.invest+=cost}
 s.extra[slot]=type;return true
}
export function relocate(s,i,lane,offset=0){
 let next=layouts[i][0]+offset
 if(Math.abs(lane)>1||Math.abs(offset)>.5||(i&&next-s.pos[i-1][0]<2.8)||(i<4&&s.pos[i+1][0]-next<2.8))return false
 const original=s.pos[i];s.pos[i]=[next,lane]
 for(let j of [i-1,i])if(j>=0&&j<4&&s.links[j].length>1+Math.floor(line(s,j).len/.77)){s.pos[i]=original;return false}
 return true
}
