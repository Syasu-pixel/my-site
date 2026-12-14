import {T,scene,group,move,PI,box,cyl,rod,hose,ball,stripe,bake,carton,pallet,C,smooth,mix,clamp} from './kit.js'
const {navy,gun,steel,silver,white,pale,metal,blue,sky,black,orange,gold,yellow,red,teal}=C
export function person(parent,kind=0){
 const p=move(parent),girl=kind===1,skin=0xffc390,hair=girl?0x42272a:0x713521,suit=[0x3182d5,0xd9e5e8,0x23578e,0x02847d,0xf0792e][kind],hat=[white,0x6fcaff,gold,orange,yellow][kind]
 const body=move(p,0,.458,0)
 box(body,suit,0,.217,0,.483,.48,.313,.086)
 box(body,navy,0,.046,0,.473,.068,.32,.024)
 box(body,silver,0,.049,.169,.113,.054,.014)
 box(body,white,0,.386,.151,.123,.099,.018)
 box(body,steel,0,.218,.161,.019,.255,.019)
 for(let i of [-1,1]){
  box(body,kind===2?orange:blue,i*.135,.303,.155,.13,.074,.017)
  box(body,white,i*.133,.316,.168,.104,.023,.009)
 }
 const head=move(body,0,.725,.016)
 ball(head,skin,0,0,0,.317,.314,.292)
 for(let i of [-1,1]){
  ball(head,hair,i*.26,-.01,-.044,.092,girl?.312:.199,.202)
  ball(head,skin,i*.304,-.062,.055,.055,.092,.062)
  ball(head,black,i*.117,-.032,.271,.03,.055,.027)
  ball(head,white,i*.109,-.012,.294,.009,.013,.009)
  ball(head,0xf79273,i*.167,-.093,.233,.043,.019,.023)
  ball(head,hair,i*.118,.117,.233,.137,.063,.054).rotation.z=i*.39
 }
 ball(head,hair,0,.041,-.121,.344,girl?.345:.268,.245)
 ball(head,0x77352b,0,-.129,.266,.05,.016,.014)
 ball(head,hat,0,.206,-.013,.401,.308,.379)
 cyl(head,hat,0,.177,.028,.423,.069,'y',0,20)
 box(head,hat,0,.176,.289,.61,.054,.326,.025)
 ball(head,hat,0,.314,-.01,.079,.219,.316)
 let legs=[],arms=[]
 for(let i of [-1,1]){
  const leg=move(p,i*.125,.479,0);legs.push(leg)
  box(leg,0x2761a0,0,-.219,0,.205,.396,.231,.045)
  box(leg,black,0,-.41,.038,.225,.146,.354,.048)
  const arm=move(body,i*.28,.378,0);arms.push(arm)
  box(arm,suit,0,-.131,0,.154,.357,.189,.072)
  box(arm,girl?blue:pale,0,-.25,0,.155,.052,.19,.018)
  ball(arm,skin,0,-.342,.012,.087,.095,.094)
  if(kind>=3&&i===1){
   box(body,navy,-.26,.085,.02,.19,.24,.29,.034)
   box(body,yellow,-.26,.105,.02,.2,.05,.3)
   box(arm,steel,0,-.36,.106,.09,.095,.49,.025,1)
   box(arm,silver,0,-.36,.36,.24,.085,.103,.02,1)
   for(const side of [-1,1])box(arm,silver,.093*side,-.36,.429,.06,.082,.145,.02,1)
  }
 }
 return {p,pose(t,speed,work=false){
  body.rotation.x=work?.21:speed>.99?.18:0
  body.position.y=.458+.034*Math.abs(Math.sin(t*6))*speed
  head.rotation.y=.24*Math.sin(t*1.35)
  head.rotation.x=.072*Math.sin(t*3)+(work?.24:0)
  arms.forEach((a,i)=>{
   let d=(i?1:-1)*Math.sin(t*6)*speed
   a.rotation.x=work?(-1.11+(i?.26*Math.sin(t*5):0)):-.18+d*.51;legs[i].rotation.x=-d*.607
  })
 }}
}
function wheels(p,x,y,z,r){
 for(let i of [-1,1]){
  cyl(p,black,x,y,z*i,r,.19,'z',0,18)
  cyl(p,steel,x,y,(z+.091)*i,r*.631,.053,'z',1)
  cyl(p,silver,x,y,(z+.131)*i,r*.353,.046,'z',1)
  for(let j=0;j<5;j++)cyl(p,gun,x+r*.46*Math.sin(j*1.2566),y+r*.46*Math.cos(j*1.2566),(z+.125)*i,.024,.024,'z',1,6)
 }
}
function forklift(){
 let g=group(scene);g.dynamic=true
 box(g,navy,0,.38,0,1.763,.278,.972,.053)
 box(g,gold,-.56,.642,0,.87,.655,1.027,.117)
 box(g,orange,-.369,.503,0,1.092,.241,1.026,.032)
 for(let x of [-.56,.59])wheels(g,x,.29,.49,.294)
 box(g,gun,-.234,.925,0,.12,.636,.627,.055)
 box(g,gun,.037,.681,0,.499,.17,.604,.065)
 for(let i of [-1,1]){
  box(g,gun,-.42,1.411,i*.419,.089,1.096,.08)
  box(g,gun,.524,1.302,i*.419,.075,1.457,.076).rotation.z=.132
  box(g,navy,.857,1.218,i*.422,.113,2.282,.127)
  box(g,silver,.877,1.303,i*.282,.073,2.082,.069)
  box(g,red,-.962,.689,i*.414,.102,.17,.16)
  box(g,pale,.68,.677,i*.446,.192,.169,.147)
 }
 box(g,navy,.863,2.336,0,.185,.103,.989)
 box(g,gold,0,2.017,0,1.289,.151,1.056,.051)
 cylinderBeacon(g,-.44,2.151,.26)
 rod(g,steel,[.64,.837,0],[.436,1.159,0],.046)
 cyl(g,navy,.419,1.157,0,.183,.048)
 let lift=move(g,0,.18,0)
 for(let j of [-1,1]){box(lift,gun,.991,.427,j*.299,.079,.854,.111);box(lift,steel,1.403,0,j*.299,.882,.073,.119)}
 box(lift,navy,.972,.741,0,.091,.099,1.01)
 const load=move(lift,1.451,.048,0)
 pallet(load,0,0,0,.736);carton(load,0,.16,0,1.024)
 const {p,pose}=person(g,2);p.position.set(.077,.419,0);p.rotation.y=PI/2;p.scale.setScalar(.882);pose(0,0,true)
 bake(g);g.scale.setScalar(.86)
 return (t,count,show=true)=>{
  g.visible=show
  let a=t%18/18,drive=smooth((a-.11)/.34)-smooth((a-.59)/.32)
  g.position.set(-4.125+drive*5.108,0,2.886)
  lift.position.y=.134+.267*(smooth(a/.11)-smooth((a-.45)/.116))
  load.visible=a<.566||a>.96
 }
}
function cylinderBeacon(p,x,y,z){cyl(p,navy,x,y,z,.125,.102);cyl(p,0xff8c1a,x,y+.097,z,.085,.161,'y',2)}
export function lorry(parent=scene){
 const t=group(parent);t.dynamic=true
 box(t,navy,0,.438,0,4.819,.3,1.36,.048)
 box(t,silver,-.711,.696,0,3.36,.21,1.624,.053,1)
 for(let x of [-1.748,-1.005,1.541])wheels(t,x,.362,.727,.361)
 box(t,0x157acb,1.696,.929,0,1.46,.7,1.629,.102)
 box(t,0x2189da,1.463,1.413,0,1.179,1.026,1.593,.101)
 box(t,0x194265,1.599,1.577,0,1.127,.623,1.616,.101,3)
 box(t,0x74d1ed,2.147,1.597,0,.093,.536,1.488,.045,3).rotation.z=.163
 box(t,white,1.533,1.964,0,1.354,.234,1.746,.094)
 box(t,white,1.45,2.082,0,.91,.117,1.394,.051)
 box(t,gun,2.438,.871,0,.071,.373,.812,.032)
 box(t,silver,2.468,.636,0,.169,.156,1.634,.041,1)
 for(let i of [-1,1]){
  box(t,white,1.345,1.559,i*.806,.069,.701,.048)
  box(t,sky,1.73,1.636,i*.81,.128,.373,.016).rotation.z=-.4
  box(t,white,1.625,1.074,i*.818,.64,.101,.028)
  box(t,navy,2.002,1.506,i*.921,.112,.263,.198,.037)
  box(t,0xffef99,2.407,.908,i*.593,.143,.198,.319,.037,2)
  box(t,red,-2.402,.525,i*.553,.054,.138,.275)
  box(t,0x4097d7,-.723,.971,.78*i,3.328,.416,.079,.025)
  box(t,pale,-.723,.987,.826*i,3.213,.068,.033)
  for(let j=0;j<3;j++)box(t,silver,-2.336+1.568*j,.956,.836*i,.071,.361,.033)
 }
 box(t,white,.912,1.272,0,.089,1.176,1.626)
 box(t,blue,-2.359,.958,0,.088,.419,1.569)
 let cargo=[]
 for(let k=0;k<6;k++){
  let load=move(t,-1.777+k%3*1.041,.8,k<3?.362:-.362)
  carton(load,0,0,0,.979,k%2?0xdf984d:0xedb569);cargo.push(load)
 }
 bake(t)
 let last=0,elapsed=10
 return (s)=>{
   if(Math.floor(s.sold/6)>Math.floor(last/6)&&elapsed>5.65)elapsed=0
   elapsed+=Math.max(0,s.clock-(t.lastTime??s.clock));t.lastTime=s.clock
   if(last>s.sold)elapsed=10
   last=s.sold
   // At the two ends, shrink the vehicle into the edge of the miniature board.
   let x=elapsed<2.5 ? 4.674+5.46*smooth((elapsed-.25)/2.19) : -10.13+14.804*smooth((elapsed-2.53)/3.02)
   let scale=clamp((10.135-Math.abs(x))/2.58)
   t.scale.setScalar(scale)
   t.position.set(x,0,5.287);t.visible=scale>.012
   cargo.forEach((g,i)=>{g.visible=i<last%6||elapsed<2.5})
 }
}
export function crew(){
 const a=person(scene),b=person(scene,1),fork=forklift(),truck=lorry()
 bake(a.p);bake(b.p);a.p.scale.setScalar(.89);b.p.scale.setScalar(.83)
 return s=>{
  const t=s.clock,q=t%19
  const hand=s.foundry&&s.foundry.bought.length<6
  a.p.visible=b.p.visible=!hand
  if(hand){fork(t,0,false);truck(s);return}
  const f=smooth((q-2)/5)-smooth((q-10)/5)
  const speed=Math.abs(Math.sin(Math.PI*clamp((q-2)/5)))+Math.abs(Math.sin(Math.PI*clamp((q-10)/5)))
  a.p.position.set(-4.89+f*4.358,0,1.665+.41*(s.pos[1][1]>0?1:0))
  a.p.rotation.y=PI-.38-1.21*smooth((q-2)/.37)+1.25*smooth((q-6.7)/.29)+2.09*smooth((q-10)/.35)-2.13*smooth((q-14.6)/.4)
  a.pose(t,speed,speed<.2)
  let r=(t+4)%20,walk=smooth((r-3)/4)-smooth((r-12)/4)
  b.p.position.set(3.946+walk*1.746,0,2.07)
  b.p.rotation.y=2.77-1.17*smooth((r-3)/.6)+1.48*smooth((r-6.6)/.39)+1.51*smooth((r-12)/.53)-1.82*smooth((r-15.5)/.5)
  b.pose(t+.45,Math.abs(Math.sin(walk*PI)),walk<.025||walk>.976)
  const incident=s.stations.findIndex(c=>c.repair?.staff)
  for(const [person,sign] of [[a,-1],[b,1]]){
   if(person.route?.back>t)delete person.route
   if(incident>=0){
    const target=s.pos[incident],task=s.stations[incident].repair
    person.route??={x:person.p.position.x,z:person.p.position.z}
    const route=person.route
    if(route.id!==task.id)Object.assign(route,{id:task.id,fromX:route.x,fromZ:route.z})
    const u=clamp((t-task.start)/(task.at-task.start))
    route.x=mix(route.fromX,target[0]+sign*.91,u);route.z=mix(route.fromZ,Math.max(1.6,target[1]+1.34),u)
    person.p.position.set(route.x,0,route.z)
    person.p.rotation.y=u<1?Math.atan2(target[0]+sign*.91-route.fromX,route.z-route.fromZ):PI+sign*.44
    person.pose(t*1.86+sign,u<1?1.3:0,u>=1)
    route.back=t
   }else if(person.route){
    const {x,z,back}=person.route,u=clamp((t-back)/3),p=person.p.position
    if(u>=1)delete person.route
    else{person.p.rotation.y=Math.atan2(p.x-x,p.z-z);p.set(mix(x,p.x,u),0,mix(z,p.z,u));person.pose(t*1.5,1)}
   }
  }
  fork(t,s.sold);truck(s)
 }
}

// Only instantiate models that have been needed in this session. The clock,
// ticket and target come from simulation state, even after a save is restored.
export function maintenanceCrew(){
 const pool=[[],[]],used=[0,0]
 function spawn(temp){
  const a=pool[temp],i=used[temp]++
  if(!a[i]){
   const worker=person(scene,3+temp),spark=move(worker.p,.29,.93,.49)
   for(let k=0;k<4;k++)box(spark,k%2?yellow:white,0,0,0,.05,.48,.05,0,2).rotation.z=k*PI/4
   bake(worker.p);worker.spark=spark;a[i]=worker
  }
  a[i].p.visible=true;return a[i]
 }
 return (time,jobs,idle)=>{
  used.fill(0)
  for(const {t,x,z,scale} of jobs){
   if(!t.staff)continue
   const u=clamp((time-t.start)/(t.at-t.start)),run=u<1
   const side=t.id%2?-1:1,from=scale===1?side*7.54:x+side*2.35
   const worker=spawn(+t.staff.startsWith('h'))
   const dest=z+scale*1.35
   worker.p.scale.setScalar(scale*.89)
   worker.p.position.set(mix(from,x,u),scale===1?0:.07,mix(scale===1?2.18:dest,dest,u))
   worker.p.rotation.y=run?(from>x?-PI/2:PI/2):PI+.2*Math.sin(time*3)
   worker.pose(time*1.89+t.id,run?1.42:0,!run)
   worker.spark.visible=!run&&Math.sin(time*9.45+t.id*5)>.52
   worker.spark.rotation.z=time*6
  }
  idle.forEach((id,i)=>{
   const worker=spawn(+id.startsWith('h'))
   const v=time*.64+i*.93
   worker.p.scale.setScalar(.78);worker.p.position.set(-5.66+(i%5)*2.58+.28*Math.sin(v),0,i<5?1.42:2.04)
   worker.p.rotation.y=PI+.99*Math.cos(v);worker.pose(time+i,Math.abs(Math.cos(v))*.48)
   worker.spark.visible=false
  })
  pool.forEach((a,k)=>a.slice(used[k]).forEach(w=>w.p.visible=false))
 }
}
