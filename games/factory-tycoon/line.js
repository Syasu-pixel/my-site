import {installed} from './founding.js'
import {bench,positionFounder} from './bench.js'
import {person} from './crew.js'
import {swatches} from './industry.js'
import {T,scene,race,group,move,PI,box,cyl,rod,hose,rock,ball,stripe,digit,bake,carton,pallet,bin,C,remove,mix,smooth,clamp} from './kit.js'
import {line,slots,reach,beltSpeed} from './sim.js'
const {navy,gun,steel,silver,white,pale,metal,blue,sky,black,orange,gold,yellow,red,teal}=C
function panel(p,x,y,z,s=1){
 const g=group(p,x,y,z);g.scale.setScalar(s)
 box(g,gun,0,0,0,.61,.76,.18,.05)
 box(g,black,0,.1,.102,.52,.43,.037)
 box(g,0x16a9d3,0,.1,.126,.441,.343,.018,0,2)
 for(let i=0;i<4;i++)box(g,0xafffe3,-.15+i*.095,.08,.139,.055,.05+.054*i,.01,0,2)
 for(let i=0;i<3;i++)cyl(g,[0x38ef87,gold,red][i],-.16+i*.16,-.222,.12,.06,.07,'z',2)
}
function tower(p,x,y,z){
 cyl(p,steel,x,y+.21,z,.034,.42,'y',1)
 cyl(p,navy,x,y+.43,z,.106,.55)
 for(let i=0;i<3;i++)cyl(p,[0x078456,0xd48d25,0xcb3938][i],x,y+.286+i*.164,z,.114,.145)
 let g=move(p,x,y+.286,z);cyl(g,0x4dff96,0,0,0,.119,.152,'y',2)
 let wait=move(p,x,y+.45,z);cyl(wait,yellow,0,0,0,.119,.152,'y',2)
 const alarm=move(p,x,y+.614,z);cyl(alarm,0xff3723,0,0,0,.14,.17,'y',2)
 return (run,t,bad=false)=>{g.visible=!bad&&run;wait.visible=!bad&&!run&&Math.sin(t*6)>0;alarm.visible=!!bad&&Math.sin(t*8)>-.25}
}
function deck(g,w,d,col){
 box(g,navy,0,.135,0,w+.1,.24,d+.05,.083)
 box(g,col,0,.55,0,w,.77,d,.064)
 box(g,gun,0,.943,0,w+.09,.133,d+.05,.022,1)
 box(g,steel,0,1.038,0,w,.057,d-.075)
 for(let side of [-1,1])for(let z of [-1,1])cyl(g,silver,side*(w*.5-.117),.09,z*(d*.5-.09),.094,.18,'y',1)
 for(let i=-2;i<=2;i++)box(g,navy,i*.14,.458,d*.5+.012,.066,.24,.032)
}
function feeder(g,c){
 deck(g,1.54,1.48,c)
 for(let i of [-1,1])for(let j of [-1,1]){
  box(g,gun,i*.58,1.69,j*.514,.111,1.23,.113)
  box(g,silver,i*.58,1.71,j*.514,.135,.083,.136)
 }
 for(let i=0;i<5;i++){box(g,i%2?silver:metal,-.07,1.51+.136*i,0,.89,.126,.85,.025,1)}
 box(g,c,0,2.28,0,1.49,.21,1.33,.041)
 box(g,gun,0,2.413,0,1.26,.086,1.06)
 for(let i=0;i<6;i++)box(g,steel,-.5+i*.2,2.461,0,.095,.036,.9)
 stripe(g,0,1.413,.606,1.24,.124)
 cyl(g,metal,-.77,1.22,0,.19,.78,'x',1)
 panel(g,-.46,.87,.83,.78)
 const push=move(g,0,1.207,0);cyl(push,silver,-.55,0,0,.071,.68,'x',1);box(push,navy,-.228,0,0,.067,.237,.74)
 return f=>{push.position.x=-.27+.58*(smooth((f-.43)/.29)-smooth((f-.74)/.26))}
}
function press(g,c){
 deck(g,1.94,1.65,c)
 for(let i of [-1,1])for(let j of [-1,1]){
  cyl(g,metal,i*.784,1.926,j*.675,.104,1.84,'y',1)
  cyl(g,navy,i*.784,1.22,j*.675,.149,.34)
  cyl(g,gold,i*.784,1.37,j*.675,.151,.071)
 }
 box(g,gun,0,2.571,0,1.99,.25,1.61,.055)
 box(g,c,0,2.93,0,2.13,.64,1.76,.11)
 box(g,pale,0,3.249,.018,1.91,.097,1.51,.03)
 cyl(g,navy,0,3.326,0,.473,.13,'y',1,20)
 cyl(g,c,0,3.525,0,.363,.296,'y',1,20);cyl(g,silver,0,3.689,0,.315,.065,'y',1,20)
 for(let i=0;i<8;i++){let a=i*PI/4;cyl(g,white,.396*Math.cos(a),3.414,.397*Math.sin(a),.034,.061)}
 box(g,0x056876,0,2.933,.888,1.47,.27,.023)
 for(let i=0;i<7;i++)box(g,pale,-.561+i*.186,2.933,.909,.079,.145,.016).rotation.z=-.41
 hose(g,black,[[-.28,3.6,-.12],[-.78,3.56,-.46],[-1.07,3.09,-.6],[-1.127,1.05,-.63],[-.78,.63,-.69]],.054)
 panel(g,.84,1.318,.98,.98)
 const head=move(g,0,2,0)
 box(head,gun,0,0,0,1.25,.27,1.279,.03)
 stripe(head,0,0,.65,1.231,.194,9)
 box(head,silver,0,-.191,0,.949,.143,.91,.03,1)
 cyl(head,metal,0,.497,0,.237,.8,'y',1)
 return f=>{head.position.y=2.076-.59*(smooth((f-.25)/.23)-smooth((f-.54)/.23))}
}
function arm(g,c){
 const base=group(g,0,0,-1.14)
 box(base,navy,0,.168,0,1.42,.31,1.36,.12)
 cyl(base,gun,0,.47,0,.645,.435,'y',1,20);cyl(base,c,0,.77,0,.585,.212,'y',0,20)
 cyl(base,navy,0,.936,0,.525,.126,'y',1,20)
 for(let i=0;i<8;i++)cyl(base,metal,.561*Math.cos(i*PI/4),.713,.561*Math.sin(i*PI/4),.048,.062,'y',1,6)
 const yaw=move(base,0,1.22,0)
 box(yaw,c,0,-.079,0,.77,.55,.89,.13)
 const links=[1.598,1.554]
 function joint(p,r,w){
  cyl(p,c,0,0,0,r,w,'x',0,20)
  for(let i of [-1,1]){
   cyl(p,navy,i*w/2,0,0,r*.81,.085,'x',0,20)
   cyl(p,steel,i*(w/2+.05),0,0,r*.577,.058,'x',1)
   cyl(p,silver,i*(w/2+.087),0,0,r*.255,.048,'x',1,8)
  }
 }
 function segment(h,len,w){
  box(h,c,0,0,len*.5,w,w*1.24,len,.104)
  box(h,0xffd446,0,w*.571,len*.5,w*.62,w*.137,len*.65,.024)
  for(let i of [-1,1])box(h,0xf27a0c,i*w*.499,0,len*.51,.015,w*.42,len*.53)
 }
 const a=move(yaw);joint(a,.449,.889);segment(a,links[0],.612)
 const b=move(a,0,0,links[0]);joint(b,.369,.791);segment(b,links[1],.49)
 hose(a,black,[[.31,0,0],[.36,.38,.21],[.33,.498,1.27],[.22,.2,1.59]],.05)
 hose(b,gun,[[.24,.13,.04],[.209,.354,.34],[.157,.39,1.23],[.13,.066,1.55]],.044)
 const wrist=move(b,0,0,links[1]);joint(wrist,.231,.415)
 cyl(wrist,gun,0,-.185,0,.164,.28,'y',1)
 box(wrist,steel,0,-.358,0,.38,.126,.74,.039,1)
 const claws=[-1,1].map(i=>{let g=move(wrist);box(g,navy,0,-.502,0,.28,.251,.078,.026);box(g,silver,0,-.619,0,.24,.054,.1);return g})
 for(let j of [-1,1]){
  let stand=group(g,1.057*j,0,0);deck(stand,.66,1.14,gun)
  for(let k=-1;k<=1;k++)cyl(stand,silver,.202*k,1.02,0,.062,1.04,'z',1)
 }
 // Two-link inverse kinematics. Both the part and the gripper use this same path.
 return (f,work,motor=false)=>{
  const held=f>.131&&f<.671
  let x=mix(-1.04,1.04,smooth((f-.24)/.304)-smooth((f-.749)/.251))
  let lift=.69*(smooth((f-.149)/.141)-smooth((f-.507)/.14))+.38*(smooth((f-.694)/.12)-smooth((f-.894)/.105))
  let z=.224*(smooth((f-.244)/.132)-smooth((f-.412)/.143))
  const dy=1.78+(motor?.29:0)+lift-1.22,d=Math.hypot(x,z+1.14),u=links[0],v=links[1]
  let elbow=Math.acos(clamp((d*d+dy*dy-u*u-v*v)/(2*u*v),-1,1))
  let angle=Math.atan2(dy,d)+Math.atan2(v*Math.sin(elbow),u+v*Math.cos(elbow))
  yaw.rotation.y=Math.atan2(x,z+1.14);a.rotation.x=-angle;b.rotation.x=elbow
  wrist.rotation.order='XYZ';wrist.rotation.x=angle-elbow;wrist.rotation.y=-yaw.rotation.y
  claws.forEach((o,i)=>o.position.z=(i?1:-1)*(held?.33:.445))
  if(work)work.position.set(f<=.671?x:1.04,1.08+(held?lift:0),z)
 }
}
function vision(g,c){
 deck(g,1.46,1.55,c)
 for(let z of [-.655,.655]){
  box(g,silver,0,1.717,z,.431,1.398,.23,.053,1)
  box(g,c,0,2.257,z,.516,.47,.31,.06)
  box(g,navy,0,1.709,z,.318,.66,.24)
  box(g,0x43efeb,0,1.7,z*1.2,.101,.535,.028,0,2)
 }
 box(g,c,0,2.45,0,1.098,.409,1.69,.091)
 box(g,navy,0,2.676,0,.851,.09,1.28,.032)
 cyl(g,black,0,2.126,0,.261,.27,'y',1);cyl(g,sky,0,1.972,0,.219,.067,'y',2)
 panel(g,.52,1.538,.91,.8)
 const beam=move(g);box(beam,0x14ffe8,0,1.423,0,.048,.027,1.003,0,2)
 for(let z of [-.496,.496])box(beam,0x56fff1,0,1.706,z*.5,.034,.714,.022,0,2).rotation.x=z*1.17
 return (f,work)=>{beam.visible=f>.2&&f<.78&&!!work;beam.position.x=.32*Math.sin((f-.2)*PI*5)}
}
function dock(g,c){
 deck(g,1.71,1.71,c)
 box(g,steel,0,1.73,-.69,1.58,1.44,.28,.071)
 box(g,c,0,2.424,-.276,1.719,.29,1.23,.054)
 box(g,silver,0,2.601,-.276,1.37,.098,.94,.035)
 for(let i of [-1,1])cyl(g,metal,i*.57,1.918,-.5,.059,.93,'y',1)
 stripe(g,0,2.44,.346,1.3,.128)
 panel(g,.69,1.24,.86,.8)
 const head=move(g)
 cyl(head,silver,0,.25,0,.091,.46,'y',1);box(head,gun,0,0,0,.852,.155,.791,.037)
 box(head,gold,0,-.09,0,.603,.049,.419)
 return (f,work,motor=false)=>head.position.y=2.195-(motor?.395:.464)*(smooth((f-.2)/.24)-smooth((f-.49)/.16))
}
const workFrames=[]
export function part(stage,type,parent=scene){
 const p=group(parent);p.dynamic=true
 const grade=Math.floor(type/6)
 type=type%6
 const accent=grade?swatches[grade-1]:[blue,teal,orange,0xc73878,0x804ec6,0x08a7ad][type]
 if(grade&&stage<4){
  box(p,accent,0,-.025,0,.91,.089,.718,.025)
  for(let a=0;a<grade;a++)box(p,white,-.36+a*.102,.031,-.327,.058,.022,.053)
 }
 if(stage===4){
  carton(p,0,0,0,.88)
  box(p,accent,.185,.293,.325,.204,.154,.015)
  box(p,accent,.18,.586,0,.134,.015,.614)
 }else if(type>=3){
  const hue=accent
  box(p,gun,0,.052,0,.8,.095,.53,.025)
  if(type===3){
   box(p,hue,0,.13,0,.735,.14,.475,.034)
   race(p,silver,.18,.266,.134,.16)
   race(p,teal,.32,.188,.118,.05)
   for(const x of [-.31,.31])for(const z of [-.16,.16])cyl(p,silver,x,.217,z,.04,.045,'y',1,6)
  }else if(type===4){
   cyl(p,hue,-.143,.294,0,.235,.47,'x',1,18)
   for(let i=0;i<4;i++)cyl(p,sky,-.33+i*.072,.294,0,.254,.023,'x')
   box(p,orange,.21,.294,0,.317,.454,.488,.042)
   cyl(p,silver,.232,.55,0,.092,.15)
  }else{
   for(const z of [-.19,.19])cyl(p,silver,.015,.179,z,.055,.779,'x')
   box(p,hue,.083,.231,0,.324,.19,.513,.017)
   cyl(p,orange,-.294,.238,0,.162,.25,'x')
   box(p,silver,.083,.351,0,.26,.06,.392,.018)
  }
 }else if(type===0){
  box(p,stage?0x2488d5:metal,0,.065,0,.662,.129,.581,.034,1)
  if(stage){
   for(const x of [-.23,.23])for(const z of [-.192,.192]){
    cyl(p,gun,x,.13,z,.055,.012)
    if(stage>1)cyl(p,silver,x,.151,z,.045,.044,'y',1,6)
   }
   box(p,stage===1?steel:silver,0,.161,0,.283,.072,.453,.017,1)
   if(stage>1)box(p,gold,0,.212,0,.175,.042,.312,.01)
  }
 }else if(type===1){
  race(p,stage?silver:metal,0,.345,stage?.266:.156,stage?.192:.122)
  if(stage){
   race(p,silver,0,.163,.102,.195)
   race(p,gun,.022,.277,.152,.051)
   if(stage>=2){
    race(p,teal,.09,.277,.158,.045)
    for(let k=0;k<10;k++){
     const a=k*PI/5;ball(p,0xe8f8ff,.215*Math.cos(a),.158,.215*Math.sin(a),.057,.057,.057,1)
    }
   }
  }
 }else{
  // A wound rotor, ribbed motor housing, end bell, shaft and terminal block.
  if(!stage){
   cyl(p,0xad5b28,0,.059,0,.261,.115,'y',1)
   cyl(p,0xffb037,0,.12,0,.205,.041,'y',1)
   cyl(p,steel,0,.17,0,.065,.09)
  }else{
   box(p,gun,0,.036,0,.471,.072,.452,.018)
   cyl(p,stage===1?0xbd5121:0x155ba6,-.051,.25,0,.222,.422,'x',1,20)
   for(let k=0;k<6;k++)cyl(p,stage===1?0xffa341:0x3988db,-.23+.068*k,.25,0,.245,.034,'x',0,20)
   cyl(p,stage===1?steel:orange,-.281,.25,0,.233,.086,'x')
   cyl(p,silver,.174,.25,0,.237,.074,'x',1)
   cyl(p,gun,.222,.25,0,.132,.04,'x')
   cyl(p,silver,.297,.25,0,.069,.167,'x',1)
   if(stage>=2){box(p,navy,-.04,.483,0,.224,.105,.25,.02);box(p,orange,-.04,.544,0,.242,.041,.255)}
  }
 }
 if(stage===3){
  if(type===1)box(p,0x61ffa6,0,.21,.299,.17,.032,.063,0,2)
  else box(p,0x61ffa6,0,.076,type===2?.231:.293,.322,.047,.018,0,2)
 }
 return bake(p)
}
function getPart(stage,type){
 const id=stage*3+type
 if(!workFrames[id])workFrames[id]={models:[],n:0}
 const pool=workFrames[id]
 if(pool.n>=pool.models.length)pool.models.push(part(stage,type))
 const m=pool.models[pool.n++];m.visible=true;return m
}
function belt(g,len){
 box(g,steel,0,.813,0,len,.31,1.045,.023)
 box(g,black,0,1.002,0,len,.115,.884)
 for(let j of [-1,1]){
  box(g,metal,0,1.032,j*.502,len,.089,.099,0,1)
  box(g,gold,0,.852,j*.528,len,.091,.031)
  for(let i=0;i<4;i++)cyl(g,gun,(i-1.5)*len*.25,.817,j*.556,.052,.04,'z',1,8)
  for(let i of [-1,1]){box(g,gun,i*len*.34,.369,j*.372,.087,.702,.096);box(g,navy,i*len*.34,.049,j*.372,.205,.093,.205)}
 }
 const n=Math.ceil(len/.27),treads=move(g)
 for(let j=0;j<n;j++)box(treads,0x4a6473,j*len/n,1.061,0,len/n*.87,.026,.849)
 const motor=move(g,0,.679,.601)
 cyl(motor,teal,0,0,0,.173,.282,'z',1);cyl(motor,silver,0,0,.148,.112,.037,'z',1)
 box(motor,gun,0,0,.184,.126,.034,.018)
 return t=>{treads.position.x=-len/2+t%(len/n);motor.rotation.z=-t*4}
}
export function support(p,i){
 const col=[teal,blue,orange,red][i]
 box(p,navy,0,.096,0,1.62,.188,1.04,.06)
 box(p,white,0,.957,0,1.516,1.7,.872,.049)
 box(p,col,0,1.806,0,1.54,.183,.89,.028)
 if(i!==3){
  box(p,gun,0,1.041,.445,1.32,1.072,.06)
  for(let j=0;j<6;j++){
   box(p,j===0?col:metal,-.51+.195*j,1.036,.527,.157,.847,.145)
   for(let k=0;k<4;k++)box(p,k%2?yellow:0x3aff93,-.51+.195*j,1.338-k*.128,.601,.085,.05,.012,0,2)
  }
 }else for(let j of [-1,1]){cyl(p,steel,j*.34,1.132,.508,.286,.209,'z',1);cyl(p,navy,j*.34,1.132,.623,.208,.05,'z',1);cyl(p,gold,j*.34,1.132,.675,.122,.08,'z',1)}
 if(i===2)panel(p,0,2.15,.26,1.25)
}
export function buildLine(s){
 let root=group(scene),stations=[],belts=[],extras=[]
 const carry=!installed(s,5)
 const owner=carry?person(root):null
 if(owner)bake(owner.p)
 for(let i=0;i<5;i++){
  const [x,z]=s.pos[i],g=group(root,x,0,z)
  const lv=s.level[i],color=[[blue,teal,gold,blue,orange],[0x2159b8,0x00bca1,orange,0x474ed6,0xff6034],[0x067c97,0x1a8ed7,0xff9514,0x8757ce,teal]][Math.min(2,lv-1)][i]
  const manual=!installed(s,i)
  const run=manual?bench(g,i,s,!carry):[feeder,press,arm,vision,dock][i](g,color)
  const beacon=manual?()=>{}:tower(g,[.55,-.813,.489,-.376,-.618][i],[2.32,3.26,.856,2.661,2.562][i],i===2?-1.43:-.43)
  if(lv>1){for(let k=1;k<lv;k++)box(g,0xffea71,(k-lv*.5)*.164,.721,[.758,.852,-.498,.794,.883][i],.096,.113,.043,0,2)
   if(i!==2){box(g,navy,-.61,.547,.903,.32,.391,.224,.027);cyl(g,sky,-.61,.55,1.029,.095,.04,'z',2)}
  }
  stations.push({g:bake(g),run,beacon})
  if(i===4)break
  const {u,v,z:a,w,len}=line(s,i)
  const beltG=group(root,(u+v)/2,0,(w+a)/2);beltG.rotation.y=-Math.atan2(w-a,v-u)
  const animate=carry?()=>{}:belt(beltG,len);bake(beltG)
  belts.push({u,v,a,w,animate})
 }
 s.extra.forEach((id,i)=>{if(id!==-1){
  let g=group(root,slots[i],0,-2.997);support(g,id);extras.push({g:bake(g),slot:i})
 }})
 let beltTime=0,lastTime=s.clock
 const positions=new Map()
 return {root,stations,extras,positions,update(){
  positions.clear()
  if(owner)positionFounder(owner,s)
  beltTime+=beltSpeed(s)*(s.clock-lastTime);lastTime=s.clock
  for(const pool of workFrames)if(pool)pool.n=0
  stations.forEach(({g,beacon,run},i)=>{
   const {item,f}=s.stations[i],p=g.position
   const model=item===null?null:getPart(i===4?(f<.42?3:4):i===0?0:f<(i===1&&item===2?.77:.45)?i-1:i,item)
   if(model){const r=reach[i];model.position.set(carry?0:i===0?.71*smooth((f-.5)/.43):r*(smooth(f/.32)+smooth((f-.66)/.34)-1),1.08,0);model.rotation.y=0}
   run(f,model,item===2);beacon(item!==null&&f<1,s.clock,s.stations[i].repair)
   if(model){model.position.add(p);positions.set(s.stations[i].tag,{p:model.position,i,belt:false})}
  })
  belts.forEach(({u,v,a,w,animate},i)=>{
   animate(beltTime)
   for(const b of s.links[i]){let m=getPart(i,b.item);m.position.set(mix(u,v,b.d),1.082,mix(a,w,b.d));if(carry){
    const arc=Math.sin(PI*b.d)
    m.position.set(mix(s.pos[i][0],s.pos[i+1][0],smooth(b.d)),1.08+.123*arc,-1.36*arc)
   }
   m.rotation.y=-Math.atan2(w-a,v-u);positions.set(b.tag,{p:m.position,i,belt:true})}
  })
  for(const pool of workFrames)if(pool)for(let i=pool.n;i<pool.models.length;i++)pool.models[i].visible=false
 }}
}

export {feeder,press,arm,vision,dock,belt,tower}
