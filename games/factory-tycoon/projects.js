import * as E from './industry.js'
import {commissions} from './commissions.js'
import {SIZE,kinds,factoryLevel,newWing,simulate,condition} from './factory.js'

// A project stores a blueprint only. Parts, timers and cash never cross the test boundary.
export const load=[0,1,4,6,3,0,2,8,4,6,5,4,5,7,6,8,2,3,2,4,3,5,3,1,1,4]
export const index=str=>('ABCDE'.indexOf(str[0])*11+Number(str.slice(1))-1)
const ports=str=>str.split(' ').map(token=>{
 const [id,d,j,q]=token.split('/')
 return {i:index(id),k:q?5:0,dir:+d,item:+j,quota:+q||0}
})
export const decode=str=>str?str.split(' ').map(token=>{
 const [pos,k,d='0']=token.split('/')
 return [index(pos),+k,+d]
}):[]
function spec(ja,en,ends,blocks,budget,gold,limit,fast,hja,hen,start='',mixed=null){
 return {name:[ja,en],ports:ports(ends),blocks:blocks.split(' ').filter(Boolean).map(index),budget,gold,limit,fast,hint:[hja,hen],start:decode(start),mixed}
}
export const plans=[
 spec('柱をかわして','Around the bend','A1/0/0 C6/0/0/8','A5 B2 B3 B6 C2 D4 D5',20,16,75,55,'A4から下へ。C4で右に曲げて検査機へつなごう。','Head down from A4. Turn right at C4 and add a scanner.','A2/2 A3/3 A4/1/1'),
 spec('二つの出荷口','Two destinations','C1/0/0 C6/0/0/5 D5/1/0/5','B3 B4 B5 D3 D4 E7',19,15,73,59,'分岐は直進と右折に交互に送る。検査機の後ろに置こう。','Split after inspection. A splitter alternates straight and right.'),
 spec('モーターの折り返し','Motor switchback','A1/0/2 D4/2/2/6','A7 B1 B2 B3 B4 B5 C4 C7 D7 E4',29,24,87,74,'ロボットを直列で2台通す。左向きの出荷口へは右から入ろう。','Use two consecutive robots. Approach the westbound dock from the right.'),
 spec('共用ライン','Shared stations','A3/1/0 C1/0/1 C7/0/-1/10','B1 B2 B4 C8 D3 D4',19,16,92,72,'2種類を1台ずつのプレス・ロボ・検査で加工。合流には普通のコンベアを使おう。','Share one press, robot and scanner. Use a normal belt to merge both feeds.','',[5,5]),
 spec('初めての複合組立','First subassembly','C1/0/0 A2/0/1 C6/0/3/7','A6 B1 B2 B3 B4 D2 D3 D4',40,35,87,65,'検査済みプレートとベアリングを複合組立機で合わせる。側面からも投入できる。','Feed inspected plates and bearings into the same pair assembler. Side entry is allowed.'),
 spec('並列ロボット','Parallel cells','C1/0/1 C6/0/1/7 E5/0/1/7','A2 B3 B4 B5 D2 D4 D5 E6',30,25,95,82,'ベアリングをプレス直後に分岐。遅いロボットを並列化して納期を縮めよう。','Split bearings after the press. Parallel robots can beat the deadline.'),
 spec('逆走するギヤライン','Reverse drive','A6/1/1 E11/2/2 E5/2/4/7','A5 A7 B5 B7 C7 D7 D8 D9 D10',47,40,93,76,'検査済みモーターとベアリングを合流。複合組立機の出口は左向き。','Pair scanned motors with bearings. Send the finished gearmotor left.'),
 spec('分納の約束','Split delivery','A1/0/0 E5/3/1 A7/0/3/4 B6/1/3/4','B2 B3 B4 C4 C6 D4 D6',44,36,91,74,'軸受ユニットを作ってから二つの出荷口へ。上下の流れを重ねよう。','Combine the two lines, then split the bearing units between the docks.'),
 spec('二品種同時立ち上げ','Dual start','A1/0/1 E5/3/0 A6/0/3/8 E11/2/2 E6/2/2/7','B2 B3 B4 B6 C6 C7 D6 D8 D9',62,53,90,72,'上段で軸受ユニット、下段でモーター。左下からプレートを北向きに運ぶ。','Build bearing units above and motors below. Route plates north.'),
 spec('二段組立','Nested assembly','C1/0/0 A2/0/1 E11/2/2 C8/0/5/6','A6 B2 B3 B4 B7 C9 D4 D5 D6 D8 E6',73,64,96,74,'軸受ユニットをもう一度複合組立機へ。検査済みモーターと組み合わせよう。','Send the bearing unit to a second assembler with an inspected motor.'),
 spec('部品を分け合う','Shared bearings','C1/0/1 A11/2/2 D1/0/0 C8/0/4/5 D6/0/3/5','B2 B3 B4 B5 B6 B8 B9 C9 D7 E4 E5',73,65,106,85,'中央のベアリングを2台の複合組立機へ分配。ギヤと軸受を同時に作ろう。','Split scanned bearings between two assemblers to ship both products.'),
 spec('工場長の最終図面','The master plan','C1/0/0 A2/0/1 E11/2/2 C9/0/5/5 D6/1/3/5','A6 B1 B2 B3 B4 B6 B7 C10 D4 D5 D8 D9 E6',76,66,109,87,'1台目の複合組立機の後で分岐。一方は直接出荷し、残りをモーターと組み合わせよう。','Split after the first assembler. Ship half the units and combine the rest with motors.')
]
plans.push(...commissions)
export function cell(k,dir,recipe=0){
 return {k,dir,recipe,lv:1,model:-1,done:0,next:0,part:null,f:0,paused:false}
}
export function layout(w){return w.cells.flatMap((c,i)=>c&&!c.fixed?[[i,c.k,c.dir]]:[])}
export const power=w=>w.cells.reduce((a,c)=>a+(c?load[c.k]:0),0)
export function create(plan,design=plan.start){
 const w=newWing();w.counts=Array(E.count).fill(0)
 for(const {i,k,dir,item} of plan.ports)w.cells[i]={...cell(k,dir,k===0?item:0),fixed:true,accept:k===5&&item>=0?item:null}
 for(const [i,k,d] of design)if(i>=0&&i<SIZE&&!w.cells[i]&&!plan.blocks.includes(i)&&[1,2,3,4,6,7,...(plan.tools||[])].includes(k)&&d>=0&&d<4)w.cells[i]=cell(k,d)
 return {clock:0,wing:w}
}
export const progress=(p,w)=>p.mixed?p.mixed.flatMap((qty,j)=>qty?[[j,w.counts[j],qty]]:[]):p.ports.filter(o=>o.quota).map(o=>[o.item,w.cells[o.i].done,o.quota])
export function trial(plan,design){
 const state=create(plan,design),w=state.wing,cost=power(w)
 let pass=false
 for(let t=1;t<=plan.limit*60&&cost<=plan.budget;t++){
  state.clock=t/60
  simulate(state,1/60,()=>0)
  if(t%6===0&&progress(plan,w).every(([,n,q])=>n>=q)){pass=true;break}
 }
 const faults=w.cells.flatMap((c,i)=>{
  if(!c)return []
  const why=condition(w,i)
  return ['turn','gap','recipe','pair'].includes(why)?[[i,why]]:[]
 })
 return {score:pass?1+Number(cost<=plan.gold)+Number(state.clock<=plan.fast):0,time:state.clock,cost,progress:progress(plan,w),faults}
}

// Translate the best passing design into a vacant area of an owned plant.
// Fixed test ports become editable feeders and shipping stations. Never overwrite a machine.
export function blueprint(s,i){
 const best=s.projects?.[i]?.best
 if(!best||!s.wing)return null
 const parts=create(plans[i],best).wing.cells.flatMap((c,at)=>c?[{x:at%11,y:Math.floor(at/11),k:c.k,dir:c.dir,recipe:c.recipe}]:[])
 const minX=Math.min(...parts.map(c=>c.x)),minY=Math.min(...parts.map(c=>c.y))
 const maxX=Math.max(...parts.map(c=>c.x)),maxY=Math.max(...parts.map(c=>c.y))
 const cost=parts.reduce((a,c)=>a+kinds[c.k][2],0)
 const locked=parts.some(c=>c.k===7)&&factoryLevel(s)<24||parts.some(c=>!E.available(s,c.k))
 const shipments=Math.max(...parts.filter(c=>c.k===0).map(c=>[0,20,70][c.recipe]))
 for(let dy=-minY;dy<E.height(s.wing)-maxY;dy++)for(let dx=-minX;dx<E.width(s.wing)-maxX;dx++){
  const group=parts.map(c=>({...c,i:(c.y+dy)*E.width(s.wing)+c.x+dx}))
  if(group.every(c=>!s.wing.cells[c.i]))return {group,cost,locked,shipments}
 }
 return {group:null,cost,locked,shipments}
}
export function install(s,i){
 const b=blueprint(s,i)
 if(!b?.group||b.locked||s.cash<b.cost||s.sold<b.shipments)return false
 for(const c of b.group)s.wing.cells[c.i]=cell(c.k,c.dir,c.recipe)
 E.pan(s.wing,b.group[0].i%E.width(s.wing)-2,Math.floor(b.group[0].i/E.width(s.wing))-1);s.cash-=b.cost;s.invest+=b.cost
 return true
}
