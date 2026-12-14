import {paints as more,station} from './industrial-models.js'
import {section,real} from './industry.js'
import {lorry} from './crew.js'
import {advanced} from './advanced.js'
import {scene,group,move,PI,box,cyl,rock,stripe,digit,bake,carton,pallet,C,remove,smooth,mix,clamp} from './kit.js'
import {feeder,press,arm,vision,dock,belt,tower,part} from './line.js'
import {COLS,SIZE,condition,transit,neighbor,outlets,volume,merge} from './factory.js'
const {navy,gun,steel,silver,white,pale,metal,blue,sky,black,orange,gold,yellow,teal}=C
export const X=20.8, pitch=1.61
export const center=i=>[X+(i%COLS-5)*pitch,(Math.floor(i/COLS)-2)*pitch-.43]
const scale=.55,origin=.026
const paints=[blue,gun,teal,gold,0x675ee0,orange,0x05a995,0xc53676,...more]
function makeSite(root,site){
 const trim=[0,0,teal,blue,0x8064d7,orange,0xbc548c,teal,0xba8931,sky,0xd44157][site]
 const floor=group(root,X),wall=group(root,X,0,-5.58),fans=[]
 box(floor,0x395c76,0,-.73,0,20.28,.85,13.14,.3)
 box(floor,0x6c95a6,0,-.48,0,20.38,.48,13.24,.18)
 box(floor,0xafd0d7,0,-.29,0,20.4,.29,13.25,.13)
 box(floor,0x61909d,0,-.106,-.45,20.2,.14,9.92,.04)
 for(let i=0;i<SIZE;i++){
  const [x,z]=center(i),m=x-X
  box(floor,(i+Math.floor(i/COLS))%3===0?0xc4d5da:0xcddce1,m,-.023,z,pitch-.028,.069,pitch-.028,.02)
  for(let q of [-1,1])for(let r of [-1,1]){
   box(floor,white,m+q*.627,.014,z+r*.719,.19,.009,.038)
   box(floor,white,m+q*.714,.014,z+r*.632,.038,.009,.19)
  }
 }
 for(const z of [-4.54,3.69])box(floor,gold,0,0,z,17.99,.025,.08)
 for(const x of [-8.98,8.98])box(floor,gold,x,0,-.43,.08,.025,8.3)
 box(floor,0x506980,0,-.098,5.28,20.32,.135,2.31,.045)
 for(const z of [4.25,6.31])box(floor,white,0,-.026,z,20,.01,.055)
 for(let i=0;i<15;i++)box(floor,0xffec99,-9.84+i*1.4,-.022,5.29,.65,.01,.075)
 for(let i=-9;i<10;i++)box(floor,i%2?black:yellow,i,.012,4,.83,.165,.26)
 for(const x of [-9.55,9.55]){
  for(const z of [-4,-.5,2.85]){
   box(floor,gun,x,.108,z,.82,.23,1.91,.04)
   for(let k=-1;k<=1;k++)rock(floor,k?0x53b960:0x77d35a,x,.359,z+k*.53,.357,.35,.42)
  }
  for(const z of [-2.39,1.21]){
   pallet(floor,x,0,z,.69);carton(floor,x,.16,z,.79);carton(floor,x,.56,z,.63)
  }
 }
 // Green steel trusses, rear loading shutters, work lights and ventilation.
 box(wall,0x2d556f,0,1.655,0,19.6,3.38,.3)
 box(wall,trim,0,.69,.16,19.59,1.39,.09)
 for(let i=-4;i<=4;i++){
  const x=i*2.14
  box(wall,navy,x,2.27,.2,1.956,1.73,.12)
  if(!i){
   for(let j=0;j<2;j++)digit(wall,j?site%10:Math.floor(site/10),-.437+j*.875,2.32,.31,1.22)
   box(wall,gold,0,1.58,.29,1.79,.086,.06)
  }else if(Math.abs(i)===3){
   cyl(wall,metal,x,2.22,.32,.77,.19,'z',1,24)
   cyl(wall,navy,x,2.22,.425,.697,.04,'z')
   const g=move(wall,x,2.22,.469);fans.push(g)
   for(let j=0;j<3;j++)box(g,silver,0,0,0,.184,1.21,.041).rotation.z=j*PI/3
   cyl(wall,gun,x,2.22,.51,.162,.09,'z')
  }else{
   for(let j=-1;j<=1;j++){
    box(wall,0x7dbeda,x+j*.61,2.33,.277,.543,1.337,.042)
    box(wall,0xc4e7ef,x+j*.61,2.689,.306,.543,.626,.023)
   }
   box(wall,silver,x,1.55,.319,1.92,.12,.28)
  }
  box(wall,steel,x-1.075,1.718,.307,.128,3.63,.346)
  box(wall,navy,x-1.075,.58,.34,.236,1.1,.38)
  stripe(wall,x,1.35,.368,1.8,.097,12)
  box(wall,0xfff1ae,x,3.264,.501,1.54,.068,.173,0,2)
 }
 box(wall,navy,0,3.511,.237,19.9,.252,.726)
 box(wall,trim,0,3.677,.237,19.99,.097,.734)
 bake(wall);bake(floor)
 return (t,yaw)=>{wall.visible=Math.cos(yaw)>-.12;fans.forEach(g=>g.rotation.z=t*3)}
}
function sideInputs(w,c,i){
 if(c?.k!==1&&c?.k!==7&&c?.k!==16)return ''
 return [-1,1].filter(side=>{
  const d=(c.dir+4+side)%4,input=w.cells[neighbor(i,(d+2)%4,w)]
  return input&&outlets(input).includes(d)
 }).join(',')
}
function createMachine(root,c,i,inputs){
 const [x,z]=center(i),g=group(root,x,origin,z)
 g.rotation.y=-c.dir*PI/2;g.scale.setScalar(scale)
 const k=c.k,half=pitch/scale/2
 let run,beacon
 if(k>=8){({run,beacon}=station(g,c,half))}
 else if(transit(k)||k===7){
  if(k===1&&c.model>=0)run=advanced(g,c.model,half)
  const animate=run?null:belt(g,2*half)
  if(animate)run=()=>animate((c.done+c.f)*half*2)
  for(const sign of [-1,1])box(g,k===6?teal:gold,sign*.93,1.12,.51,.357,.085,.076)
  if(inputs)for(const side of inputs.split(',').map(Number)){
   const spur=group(g,0,0,-side*.964)
   spur.rotation.y=-side*PI/2
   box(spur,gun,0,.872,0,1.056,.23,1.018)
   for(let j=-2;j<=2;j++)cyl(spur,silver,j*.204,1.009,0,.074,.949,'z',1,10)
   for(let sign of [-1,1])box(spur,teal,0,.934,sign*.508,1.013,.119,.041)
  }
  if(k===7){
   const ruby=paints[k]
   box(g,navy,0,.47,0,1.97,.92,1.89,.06)
   // A pair of side jaws and a moving spindle leave the inlets visible.
   for(const side of [-1,1]){
    box(g,ruby,-.72,1.27,.84*side,.32,1.43,.35,.035)
    box(g,silver,-.72,1.74,.84*side,.34,.13,.38)
    box(g,ruby,.84,.87,.84*side,.29,.46,.39,.03)
   }
   box(g,ruby,-.72,2.09,0,.49,.26,2.13,.05)
   box(g,white,-.31,2.09,0,.87,.19,.37,.022)
   const piston=move(g,0,2.15,0)
   cyl(piston,steel,0,0,0,.13,.63)
   cyl(piston,gun,0,-.24,0,.315,.16)
   cyl(piston,gold,0,-.345,0,.28,.073)
   const jaws=[-1,1].map(sign=>{
    const a=move(g,0,1.37,.86*sign)
    box(a,ruby,0,0,0,.62,.31,.225,.04)
    box(a,gold,0,.015,-sign*.11,.41,.19,.05)
    return a
   })
   beacon=tower(g,-.8,2.22,-.91)
   run=f=>{
    animate(f*2*half)
    const t=smooth((f-.44)/.105)-smooth((f-.65)/.09)
    piston.position.y=2.28-t*.41
    jaws.forEach((a,i)=>a.position.z=(i?1:-1)*(.85-.32*t))
   }
  }
  if(k===6){
   const cross=group(g,0,-.014,.84);cross.rotation.y=-PI/2
   const branch=belt(cross,1.29)
   run=()=>{animate(c.f*half*2);branch(c.f*half)}
   if(c.model===6){box(g,0x6d4ec8,0,1.185,-.623,1,.28,.592,.051);box(g,sky,0,1.344,-.623,.841,.045,.41,0,2)}
   box(g,teal,0,.58,-.64,.8,1.17,.45,.04)
   cyl(g,0x41ffd7,0,1.29,-.64,.158,.192,'y',2)
  }
 }else{
  run=c.model>=0?advanced(g,c.model,half):[feeder,null,press,arm,vision,dock][k](g,paints[k])
  const r=[.79,0,.974,1.37,.75,.85][k]
  for(const side of [-1,1]){
   if(side===-1&&k===0||side===1&&k===5)continue
   let m=(r+half)/2*side
   box(g,navy,m,.915,0,half-r,.226,1.015)
   for(let j=0;j<3;j++)cyl(g,metal,m+(j-1)*(half-r)/3,1.013,0,.068,.881,'z',1,10)
  }
  if(k===3&&c.model>=0)beacon=tower(g,-1.01,3.49,-1.03)
  else if(k===3)beacon=tower(g,-.45,.73,-1.29)
  else beacon=tower(g,k===0&&c.model===5?-.64:-.49,[2.32,0,3.26,.89,2.65,2.56][k],-.38)
 }
 if(k===16&&inputs)for(const side of inputs.split(',').map(Number)){
  const spur=group(g,0,0,-side*.96)
  spur.rotation.y=-side*PI/2;belt(spur,1.12)
 }
 if(c.series){
  for(const sign of [-1,1])box(g,c.series===1?0x00ec94:0xfb4956,0,.19,sign*1.18,2.29,.21,.16,0,2)
 }
 for(let j=1;j<c.lv;j++)box(g,yellow,(j-2.5)*.23,.72,k===3?-.46:transit(k)?.55:.89,.15,.095,.049,0,2)
 const location=group(root,x,.02,z)
 box(location,paints[k],0,.018,0,1.43,.037,1.38,.027)
 bake(location);bake(g)
 return {g,location,run,beacon,dir:c.dir,lv:c.lv,model:c.model,inputs,c}
}
export function createWing(s){
 const root=group(scene),site=makeSite(root,s.site||2),cache=[],pool=new Map()
 const truck=lorry(group(root,X)),positions=new Map()
 const marker=group(root);marker.dynamic=true
 for(const u of [-1,1])for(const v of [-1,1]){
  box(marker,0xffca18,.524*u,.091,.74*v,.46,.072,.066,0,2)
  box(marker,0xffca18,.74*u,.09,.524*v,.066,.072,.46,0,2)
 }
 bake(marker);marker.visible=false
 function sync(){
  for(let at=0;at<SIZE;at++){
   const i=real(s.wing,at),c=s.wing.cells[i]
   const old=cache[at],inputs=sideInputs(s.wing,c,i)
   if(old&&old.c===c&&c.dir===old.dir&&c.lv===old.lv&&c.model===old.model&&old.inputs===inputs)continue
   if(old){remove(old.g);remove(old.location)}
   cache[at]=c?createMachine(root,c,at,inputs):null
  }
 }
 sync()
 function work(stage,item){
  const key=stage*60+item
  if(!pool.has(key))pool.set(key,{models:[],n:0})
  const a=pool.get(key)
  if(!a.models[a.n])a.models.push(part(stage,item,root))
  const obj=a.models[a.n++];obj.visible=true;return obj
 }
 return {root,cache,sync,positions,update(yaw,sel){
  positions.clear()
  truck({sold:volume(s.wing),clock:s.clock})
  sel=sel<0?-1:section(s.wing,sel);site(s.clock,yaw);marker.visible=sel>=0
  if(sel>=0){const [x,z]=center(sel);marker.position.set(x,0,z)}
  for(const a of pool.values())a.n=0
  cache.forEach((obj,at)=>{
   const i=real(s.wing,at)
   if(!obj)return
   const {c,g,run,beacon}=obj,{part:p,k,f}=c
   if(obj.arrival){
    g.position.y=origin+1.7*smooth((obj.arrival-s.clock)/.78)
    if(obj.arrival<=s.clock){g.position.y=origin;delete obj.arrival;g.dynamic=false;root.userData.landed=true}
   }
   if(beacon)beacon(condition(s.wing,i)==='run',s.clock,c.repair)
   if(k===17&&c.upper?.part){
    const u=c.upper,piece=u.part,part3d=work(piece.stage===4?3:Math.min(2,piece.stage),piece.item)
    part3d.scale.setScalar(scale*1.12)
    part3d.position.set(0,1.084+.93*Math.min(1,u.f*4,(1-u.f)*4),pitch/scale*(u.f-.5))
    part3d.position.multiplyScalar(scale).applyQuaternion(g.quaternion).add(g.position)
    part3d.rotation.y=g.rotation.y-PI/2
    if(piece.tag)positions.set(piece.tag,{p:part3d.position,i})
   }
   if(!p){run(0,null);return}
   let stage=p.stage===4?3:Math.min(p.stage,2)
   if(f>.45){
    if(k===2&&(p.item!==2||f>.77))stage=1
    if(k===3)stage=p.item===2&&p.stage===1?1:2
    if(k===4)stage=3
    if(k===5||k===24)stage=4
   }
   if(p.item===2&&p.stage===2&&(k!==3||f<.45))stage=1
   const r=pitch/scale/2
   if(k===7){
    run(f)
    function trace(piece,dist,lift=0,as=piece.item){
     const a=work(3,as),ang=(piece.entry-c.dir)*PI/2
     a.scale.setScalar(scale*1.12)
     a.position.set(Math.cos(ang)*dist,1.084+lift,Math.sin(ang)*dist)
     a.position.multiplyScalar(scale).applyQuaternion(g.quaternion).add(g.position)
     a.rotation.y=g.rotation.y-ang
     positions.set(piece.tag,{p:a.position,i})
    }
    if(f<.58){
     trace(p,-r*(1-smooth(f/.25)))
     if(c.mate)trace(c.mate,-r*(1-smooth((f-.25)/.29)),.16*smooth((f-.25)/.29))
    }else{
     trace({...p,entry:c.dir},r*smooth((f-.71)/.29),0,merge(p.item,c.mate.item))
     positions.set(c.mate.tag,positions.get(p.tag))
    }
    return
   }
   const m=work(stage,k>=8&&k<=15&&f>.55?p.item+(k-7)*6:p.item)
   m.scale.setScalar(scale*1.12)
   const u=k===0||k===23?r*smooth((f-.43)/.57):k===5?r*(smooth(f/.32)-1):r*(smooth(f/.29)+smooth((f-.71)/.29)-1)
   m.position.set(u,1.084,0);run(f,m,p.item===2)
   if(k===3){
    if(f<.133)m.position.x=mix(-r,-1.04,smooth(f/.133))
    if(f>.72)m.position.x=mix(1.04,r,smooth((f-.72)/.28))
   }
   let turn=0
   if(transit(k)&&k<8||k===16){
    const a=Math.atan2(Math.sin((p.entry-c.dir)*PI/2),Math.cos((p.entry-c.dir)*PI/2)),b=k===6&&c.next?PI/2:0
    const t=clamp((f-.31)/.38)
    const incoming=f<.31?1-2*f:.38*(1-t)**2,outgoing=f>.69?2*f-1:.38*t*t
    turn=mix(a,b,smooth(t))
    m.position.set((Math.cos(b)*outgoing-Math.cos(a)*incoming)*r,m.position.y,(Math.sin(b)*outgoing-Math.sin(a)*incoming)*r)
   }
   m.position.multiplyScalar(scale).applyQuaternion(g.quaternion).add(g.position)
   m.rotation.y=g.rotation.y-turn
   if(p.tag)positions.set(p.tag,{p:m.position,i})
  })
  for(const a of pool.values())for(let j=a.n;j<a.models.length;j++)a.models[j].visible=false
 }}
}
