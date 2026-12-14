// The first 18 pieces are a series of small, prepaid-material jobs. There is
// no extra currency. Each sale passes through the same ledger as later work.
export const orders=[1,2,3,3,4,5]
export const total=orders.reduce((a,b)=>a+b,0)
export const opening=s=>!!s.foundry&&!s.foundry.finished
export const installed=(s,i)=>!s.foundry||s.foundry.bought.includes(i)
export function startCompany(s){
 s.cash=0
 s.stations.forEach(c=>Object.assign(c,{item:null,tag:null,f:0}))
 s.links=[[],[],[],[]]
 s.foundry={bought:[],lotStart:0,left:0,ready:0,first:0,returnAt:0,finished:false,letters:0}
 return s
}
export const choices=f=>[[1],[5],[2,3],[f.bought[2]===2?3:2],[4],[0],[]][f.bought.length]
export const cost=f=>orders[f.bought.length]*220
export const shipped=s=>s.sold-s.foundry.lotStart
export const waiting=s=>opening(s)&&s.foundry.bought.length<6&&shipped(s)>=orders[s.foundry.bought.length]
export function startWork(s){
 if(!opening(s)||waiting(s))return false
 const f=s.foundry,n=f.bought.length
 if(n===6)return false
 if(n===0){
  if(f.ready<0)return false
  if(!f.ready)f.left=1
  else if(s.stations[f.ready].item===null)return false
  f.ready=-1
 }else{
  if(f.ready!==0||f.left||shipped(s))return false
  f.left=orders[n];f.ready=-1
 }
 return true
}
export function install(s,k){
 const f=s.foundry
 if(!waiting(s)||!choices(f).includes(k)||s.cash<cost(f))return false
 s.cash-=cost(f);s.invest+=cost(f)
 f.bought.push(k);f.lotStart=s.sold;f.ready=0;f.returnAt=0
 // Choosing inspection first earns a quality premium, while a robot
 // installed first shortens the manual assembly cycle on this order.
 if(k===3&&f.bought.length===3){s.award+=440;s.cash+=440;s.biz.current.contracts+=440}
 if(k===0){f.launched=s.clock;f.ready=-1}
 return true
}
export function assist(s){
 if(!opening(s)||!s.foundry.bought.length||waiting(s))return false
 for(let i=4;i>=0;i--){
  const c=s.stations[i]
  if(c.item===null||c.f>=.98||installed(s,i)||c.aided)continue
  c.aided=true;c.f=Math.min(.98,c.f+.48);return true
 }
 return false
}
export function finishOpening(s){
 if(!opening(s)||s.foundry.bought.length!==6||s.sold<=s.foundry.lotStart)return false
 const f=s.foundry
 f.finished=true;f.automated=s.clock;f.letters=1
 s.award+=2500;s.cash+=2500;s.biz.current.contracts+=2500
 s.biz.team.next=Math.floor(s.clock)+95
 return true
}
export function manualTime(i){return [3.9,4.9,7.4,4.6,3.8][i]}
export function markDelivery(s){
 const f=s.foundry
 if(!f.first)f.first=s.clock
 if(f.bought.length===1&&f.left>0)f.returnAt=s.clock+2.8
}
export function eligible(s){
 const f=s.foundry
 return !f||Array.isArray(f.bought)&&f.bought.length<=6&&f.bought.every((k,i)=>choices({bought:f.bought.slice(0,i)}).includes(k))
  &&Number.isInteger(f.left)&&f.left>=0&&f.left<=5&&Number.isInteger(f.ready)&&f.ready>=-1&&f.ready<5
  &&(f.finished?f.bought.length===6:!s.wing&&s.item===0&&s.sold>=f.lotStart&&s.sold<=total+1)
}
