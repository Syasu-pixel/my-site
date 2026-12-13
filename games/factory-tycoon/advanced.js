import {group,move,PI,box,cyl,rod,ball,stripe,smooth,mix,V,C} from './kit.js'
import {press,feeder,vision,dock,belt} from './line.js'
const {navy,gun,steel,silver,white,pale,metal,blue,sky,black,orange,gold,yellow,teal}=C

// Guided roller conveyor or long-stator transfer. Animation is driven by the tile's production clock.
function transport(g,half,linear){
 const rollers=[],len=half*2
 for(const side of [-1,1]){
  for(const end of [-1,1]){
   const x=end*half*.77,z=side*.39
   box(g,gun,x,.41,z,.135,.78,.149)
   box(g,navy,x,.065,z,.35,.116,.32)
   box(g,silver,x,.32,z,.174,.12,.18)
  }
  box(g,linear?0x403891:blue,0,.857,.56*side,len,.385,.127,.03)
  box(g,linear?0xaa8bff:0x7affed,0,1.056,.56*side,len-.06,.049,.109,0,2)
  for(let j=-3;j<=3;j++)box(g,navy,j*len/8,.81,.636*side,.114,.165,.054)
 }
 box(g,navy,0,.766,0,len,.244,1.02)
 const slide=move(g)
 if(linear){
  for(const z of [-.34,0,.34])box(g,metal,0,.961,z,len,.138,.135,0,1)
  box(slide,0x16eac7,0,1.059,0,.642,.066,.85,.025,2)
 }else for(let n=0;n<9;n++){
  const x=len*((n+.5)/9-.5)
  cyl(g,n%2?metal:silver,x,.948,0,.127,.99,'z',1,12)
  const q=move(g,x,.951,.641)
  cyl(q,navy,0,0,0,.091,.077,'z',1,10)
  box(q,sky,0,0,.049,.136,.037,.018,0,2)
  rollers.push(q)
 }
 return (f,work)=>{
  slide.visible=!!work;slide.position.x=(f*2-1)*half*.79
  for(const q of rollers)q.rotation.z=-f*8*PI
 }
}
// Three paired links track a common gripper. Endpoints and carried part use one trajectory.
function delta(g,fast){
 const color=fast?0xe44735:0x009d91
 for(const side of [-1,1]){
  const z=side*1.05
  box(g,navy,0,.113,z,2.5,.219,.44,.05)
  for(const sign of [-1,1]){
   const x=sign*1.025
   box(g,silver,x,1.75,z,.139,3.37,.139,0,1)
   box(g,color,x,.53,z,.23,.83,.23,.028)
   box(g,gun,x,3.19,z,.242,.367,.239)
  }
  box(g,color,0,3.397,z,2.542,.242,.298,.047)
  box(g,fast?0xffc443:0x4effdd,0,3.393,z*1.146,1.737,.061,.025,0,2)
  box(g,gun,side*1.04,3.381,0,.272,.219,2.167)
 }
 box(g,gun,0,.558,0,2.74,.85,1.1,.055)
 for(let i=-5;i<=5;i++)cyl(g,metal,i*.256,1.004,0,.078,1.04,'z',1,12)
 cyl(g,gun,0,3.42,0,.99,.178,'y',1,6)
 cyl(g,color,0,3.6,0,.779,.196,'y',0,6)
 cyl(g,navy,0,3.735,0,.541,.076,'y',1,6)
 for(let j=0;j<3;j++)box(g,silver,(j-1)*.23,3.78,0,.112,.052,.55)
 const links=[]
 for(let j=0;j<3;j++){
  const a=j*PI*2/3-PI/2,x=Math.cos(a),z=Math.sin(a)
  const base=new V(.795*x,3.297,.795*z)
  ball(g,navy,base.x,base.y,base.z,.207)
  for(const shift of [-.089,.089]){
   const upper=move(g),lower=move(g),joint=move(g)
   cyl(upper,color,0,.5,0,.056,1,'y',0,10)
   cyl(lower,silver,0,.5,0,.036,1,'y',1,8)
   ball(joint,gun,0,0,0,.086)
   links.push({base:base.clone().add(new V(-z*shift,0,x*shift)),x,z,shift,upper,lower,joint})
  }
 }
 const palm=move(g)
 cyl(palm,navy,0,0,0,.316,.143,'y',1,6)
 cyl(palm,color,0,-.121,0,.25,.134,'y',0,6)
 for(const j of [-1,1])box(palm,gun,0,-.27,j*.337,.279,.256,.07,.02)
 const Y=new V(0,1,0),vec=new V(),tip=new V(),jointPos=new V()
 function between(o,a,b){
  vec.subVectors(b,a)
  o.scale.y=vec.length();o.position.copy(a);o.quaternion.setFromUnitVectors(Y,vec.normalize())
 }
 return (f,work,motor)=>{
  const x=mix(-1.04,1.04,smooth((f-.232)/.341)-smooth((f-.749)/.24))
  const up=.62*(smooth((f-.147)/.163)-smooth((f-.49)/.167))+.42*(smooth((f-.692)/.09)-smooth((f-.88)/.12))
  const y=1.54+(motor?.247:0)+up
  palm.position.set(x,y,0)
  for(const q of links){
   tip.set(x+q.x*.212-q.z*q.shift,y+.048,q.z*.212+q.x*q.shift)
   // Articulated upper arm and paired lower rods meet at the elbow.
   const mid=jointPos.copy(q.base).lerp(tip,.37)
   mid.x+=q.x*.282;mid.z+=q.z*.282
   between(q.upper,q.base,mid);between(q.lower,mid,tip)
   q.joint.position.copy(mid)
  }
  if(work)work.position.set(f<.68?x:1.04,1.083+(f<.68?up:0),0)
 }
}
export function advanced(g,index,half){
 if(index===0||index===7)return transport(g,half,index===7)
 if(index===2||index===9)return delta(g,index===9)
 if(index===1||index===8){
  const fast=index===8,color=fast?0x6743ce:0x2365cc
  const run=press(g,color)
  for(let j of [-1,1]){
   cyl(g,gun,j*.74,3.473,0,.269,.473,'y',1)
   cyl(g,fast?orange:sky,j*.74,3.769,0,.244,.129)
   cyl(g,white,j*.74,3.87,0,.171,.085,'y',2)
   box(g,navy,j*1.066,1.928,0,.186,1.77,1.238,.06)
   box(g,color,j*1.11,1.923,.632,.209,1.657,.17)
  }
  const light=move(g);box(light,0x5fffbb,0,2.68,.917,1.476,.076,.032,0,2)
  return f=>{run(f);light.visible=f>.16&&f<.8}
 }
 if(index===3){
  const run=vision(g,0x7b37c0),laser=move(g)
  for(const side of [-1,1]){
   box(g,gun,side*.647,2.201,0,.234,.449,1.326,.054)
   for(let j=-1;j<=1;j++)cyl(g,sky,side*.647,1.952,j*.38,.089,.069,'y',2)
   box(laser,0xde5bff,0,1.548,side*.436,1.24,.039,.051,0,2)
  }
  return(f,m)=>{run(f,m);laser.visible=!!m&&f>.11&&f<.86;laser.position.y=.22*Math.cos(5*f*PI)}
 }
 if(index===4){
  const run=dock(g,0xe3443b)
  for(let j of [-1,1]){
   cyl(g,silver,j*.691,1.563,.49,.129,.795,'y',1)
   cyl(g,orange,j*.691,1.58,.49,.159,.516)
  }
  box(g,navy,0,2.875,-.096,1.628,.475,.881,.084)
  stripe(g,0,2.871,.351,1.3,.147)
  return run
 }
 if(index===5){
  const run=feeder(g,0x068276)
  for(let j=0;j<4;j++)box(g,silver,0,2.51+j*.157,0,1.154,.126,1.117,.02,1)
  for(const side of [-1,1])box(g,gun,side*.614,2.787,0,.087,.885,1.156)
  return run
 }
}
