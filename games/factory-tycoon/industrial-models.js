import {group,move,box,cyl,carton,pallet,PI,C,smooth,bake,rock,scene,digit} from './kit.js'
import {swatches,plant,size} from './industry.js'
import {belt,tower} from './line.js'
const {white,navy,steel,metal,silver,blue,sky,teal,gold,yellow,red,black,orange}=C
export const paints=[...swatches,0xffad2b,0x6091b2,0x6b87b7,0xef8c32,0xf8be31,0x21b8b1,0xfa6344,0x2c84c9,0xc96d32,0x6fc348]
export function station(g,c,r){
 const k=c.k,color=paints[k-8],half=k===23
 const base=group(g)
 const roll=belt(base,r*2)
 const beacon=tower(g,-.77,1.25,-.84)
 const moving=move(g,0,0,0)
 const racks=[]
 for(const side of [-1,1]){
  box(g,color,0,.74,side*.64,2.12,.67,.18,.035)
  box(g,silver,0,.99,side*.62,2.09,.066,.2)
  box(g,navy,.83,.34,side*.69,.19,.68,.17)
 }
 if(k<=15||k===25){
  for(const z of [-.74,.74])box(g,color,.04,1.67,z,1.5,1.79,.27,.035)
  box(g,color,.04,2.54,0,1.55,.27,1.76,.035)
  box(g,white,.04,2.71,0,1.36,.09,1.49,.023)
  for(let i=-2;i<=2;i++)box(g,navy,.03+i*.21,2.77,0,.107,.037,.81)
  box(g,navy,.29,1.79,.89,.74,.61,.12,.04)
  box(g,k===9?orange:sky,.29,1.82,.956,.54,.29,.03,0,2)
  cyl(moving,silver,-.58,2.17,0,.14,.63)
  cyl(moving,color,-.59,1.98,0,.29,.19)
  for(const side of [-1,1])box(g,k===9?orange:teal,.8,1.92,side*.55,.045,.94,.09,0,2)
 }else if(k===16||k===17){
  for(const x of [-.69,.69])for(const z of [-.66,.66])box(g,steel,x,1.02,z,.11,2.12,.11)
  if(k===17){
   const b=group(g,0,.93,0);b.rotation.y=-PI/2;belt(b,1.77)
   for(const z of [-1,1])for(let m=0;m<5;m++)cyl(g,silver,0,1.18+.18*m,z*(1.4-.126*m),.089,1.04,'x')
  }else{
   box(moving,gold,0,1.014,0,1.14,.16,1.07)
   for(const z of [-.67,.67])box(moving,yellow,0,1.25,z,1.28,.292,.082)
  }
 }else if(k===18||k===21){
  for(const z of [-.94,.94]){
   const layers=k===18?2:4
   for(const x of [-1,1])box(g,navy,x,1.24,z,.11,2.48,.46)
   for(let h=0;h<layers;h++){
    box(g,color,0,.55+h*.53,z,2.03,.11,.73)
    for(let a=-1;a<=1;a++){const rack=move(g,a*.607,.62+h*.53,z);carton(rack,0,0,0,.58);racks.push(rack)}
   }
  }
  box(moving,gold,0,1.08,-.58,.14,.36,.2)
 }else if(k===20||k===23||k===24){
  for(const z of [-.79,.79])box(g,navy,0,.29,z,2.25,.57,.31,.04)
  box(moving,color,0,.715,0,1.52,.67,1.61,.12)
  box(moving,navy,0,.91,0,1.57,.16,1.66)
  for(const x of [-.49,.49])for(const z of [-.87,.87])cyl(moving,black,x,.37,z,.248,.24,'z')
  box(moving,half?sky:yellow,.772,.71,0,.053,.22,.97,0,2)
  if(k!==20){
   box(g,steel,-.48,1.51,-.82,.48,2.09,.53,.04)
   box(g,color,-.48,2.55,0,.65,.32,2.14,.04)
   box(g,white,-.48,2.729,0,.41,.06,1.82)
  }
 }else if(k===19){
  box(g,steel,0,1.26,-.91,.42,2.55,.45)
  box(moving,gold,0,2.38,-.35,.39,.32,1.6)
  cyl(moving,metal,0,2.07,0,.097,.65)
  box(moving,navy,0,1.77,0,.67,.14,.39)
  pallet(g,0,.1,.97,.64)
 }else{
  for(const z of [-.72,.72])box(g,color,-.18,1.49,z,.38,1.39,.28,.04)
  box(g,white,-.18,2.22,0,.39,.193,1.72)
  box(moving,red,-.18,1.41,-.69,.75,.35,.12)
  box(g,orange,.12,.58,1.1,1.03,.9,.46,.05)
 }
 return {beacon,run(f,m){
  const stroke=smooth((f-.19)/.27)-smooth((f-.53)/.28)
  roll((c.done+f)*r*2)
  if(k===16){moving.position.y=stroke*.85;if(m)m.position.y+=stroke*.85}
  else if(k===20||k===23||k===24){moving.position.x=.54*Math.sin(f*2*PI);if(m&&k!==23)m.position.x=stroke*.2}
  else if(k===22)moving.position.z=c.part?.bad?1.51*stroke:0
  else if(racks.length){racks.forEach((r,i)=>r.visible=i<(c.queue?.length||0));moving.position.x=Math.sin(f*2*PI)*.68}
  else moving.position.y=-.29*stroke
 }}
}
export const districtX=-39
export const lot=n=>[((n-1)%5-2)*5.1,n<=5?-3.64:3.64]
function truck(p,hue){
 const g=move(p,0,.11,0)
 box(g,navy,0,.214,0,1.43,.21,.58,.04)
 box(g,hue,-.23,.59,0,1.05,.63,.66,.04)
 box(g,white,.55,.51,0,.41,.57,.62,.041)
 box(g,navy,.59,.604,0,.376,.17,.637)
 for(let x of [-.46,.48])for(let z of [-.32,.32])cyl(g,black,x,.18,z,.165,.1,'z',0,10)
 return g
}
export function makeDistrict(s){
 const g=group(scene,districtX),b=s.biz,vehicles=[],fans=[]
 const tones=[teal,blue,0x4da575,0x646cc5,orange,0xee6387,0x119492,0xd69427,0x54a9ca,0xb94e62]
 box(g,steel,0,-.56,0,27.6,1.02,14,.44)
 box(g,0x78bb85,0,-.061,0,27.56,.22,13.98,.13)
 box(g,0x425c75,0,.047,0,27.5,.065,1.8)
 for(let i=-16;i<=16;i++)box(g,0xffed9b,i*.82,.086,0,.41,.009,.057)
 for(let n=1;n<=10;n++){
  const [x,z]=lot(n),p=group(g,x,.056,z),tone=tones[n-1],owned=n<=size(s),paved=n===1||b.roads[n]
  if(n>5)p.rotation.y=PI
  box(p,owned||b.plots[n]?0xafc2c7:0x94cb88,0,.022,0,4.8,.068,4.58,.11)
  if(paved){
   box(p,0x4a657c,0,.069,2.14,paved===2?1.87:1.18,.052,1.91)
   for(let j=0;j<4;j++)box(p,white,0,.11,1.63+.31*j,.042,.02,.15)
  }
  for(const a of [-1,1]){
   const tree=group(p,a*2,.1,1.93);cyl(tree,0x805238,0,.28,0,.066,.61)
   rock(tree,0x40a562,0,.64,0,.4,.52,.4)
  }
  if(!owned)continue
  const h=n===1?.95:1.12+.1*(n%4)+.31*(plant(s,n).width>11)
  const house=group(p,b.stores[n]?-.38:0,0,-.28)
  if(b.stores[n])house.scale.x=.77
  box(house,n===1?0xe2ba88:white,0,h/2,0,3.89,h,3.05,.074)
  box(house,tone,0,h+.05,0,4.11,.21,3.21,.077)
  box(house,white,0,h+.17,0,3.9,.07,3.08)
  for(let j=0;j<3;j++){
   box(house,navy,.51+j*.5,h*.6,1.54,.414,.4,.05)
   box(house,sky,.51+j*.5,h*.68,1.58,.354,.148,.033)
  }
  box(house,steel,-.58,.49,1.54,.92,.94,.086)
  for(let j=1;j<6;j++)box(house,metal,-.58,.145*j,1.59,.85,.037,.029)
  digit(house,Math.floor(n/10),-1.59,h*.54,1.56,.49,navy)
  digit(house,n%10,-1.28,h*.54,1.56,.49,navy)
  for(let j=0;j<(n===1?1:2);j++){
   const v=move(house,-1.12+j*1.08,h+.27,-.61)
   cyl(house,steel,v.position.x,h+.23,-.61,.423,.13)
   for(let k=0;k<3;k++)box(v,silver,0,.045,0,.73,.05,.11).rotation.y=PI*k/3
   fans.push(v)
  }
  if(n>2)for(let j=0;j<4;j++)box(house,0x22608c,-1.29+.864*j,h+.247,.65,.788,.08,.82)
  if(n===1||n===3){
   cyl(house,red,1.42,h+.77,-.9,.22,1.28)
   cyl(house,white,1.42,h+1.08,-.9,.228,.23)
  }
  if(b.stores[n]){
   box(p,steel,1.76,.66,-.27,.95,1.27,3.11)
   box(p,gold,1.76,1.35,-.27,1.04,.15,3.2)
   for(let m=0;m<3;m++)carton(p,1.78,.11+.35*m,1.52,.51)
  }
 }
 for(let j=0;j<Math.min(8,size(s)+2);j++)vehicles.push(truck(g,tones[j]))
 bake(g)
 return {root:g,update(now){
  fans.forEach(f=>f.rotation.y=now*2)
  vehicles.forEach((v,i)=>{
   const sign=i%2?1:-1,d=b.deliveries.filter(t=>t.from!==t.to)[i]
   if(d){
    const [x,z]=lot(d.from),[u,y]=lot(d.to),f=smooth((now-d.depart)/(d.due-d.depart))
    v.position.x=x+(u-x)*smooth((f-.18)/.64)
    v.position.z=f<.18?z*.58*(1-f/.18):f>.82?y*.58*(f-.82)/.18:0
    v.rotation.y=f<.18?Math.sign(z)*PI/2:f>.82?-Math.sign(y)*PI/2:u>x?0:PI
   }else{v.position.x=sign*((now*1.52+i*4.27)%26-13);v.position.z=sign*.48;v.rotation.y=sign===1?0:PI}
  })
 }}
}
