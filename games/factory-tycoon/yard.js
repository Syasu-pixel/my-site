import {T,scene,group,move,PI,box,cyl,rod,hose,rock,ball,stripe,digit,bake,carton,pallet,bin,C} from './kit.js'
const {navy,gun,steel,silver,white,pale,metal,blue,sky,black,orange,gold,yellow,red,teal}=C
export function makeYard(){
 const floor=group(scene),walls=[],fans=[],lights=[],p=floor
 // Chamfered concrete island with a small loading road
 box(p,0x395c76,0,-.73,0,20.28,.85,13.14,.3)
 box(p,0x6c95a6,0,-.48,0,20.38,.48,13.24,.18)
 box(p,0xb0d5d6,0,-.32,0,20.4,.29,13.25,.13)
 box(p,0x86c95a,0,-.17,0,20.3,.19,13.19,.09)
 box(p,0xc4cfd1,-.28,-.126,-.68,17.85,.23,9.86,.08)
 const concrete=[0xc7d4d9,0xc4d2d5,0xc8d5d9,0xc4d1d6]
 for(let i=0;i<12;i++)for(let j=0;j<7;j++)box(p,concrete[(i*7+j*11+i*j)%4],-8.42+i*1.48,-.04,-4.88+j*1.395,1.467,.08,1.382)
 for(let z of [-2.12,1.96]){
  box(p,0xe9a733,-.06,.006,z,15.86,.011,.095)
  box(p,white,-.06,.008,z+.093,15.86,.009,.045)
 }
 for(let x of [-7.99,7.87])box(p,gold,x,.01,-.08,.085,.013,4.19)
 for(let x=-7;x<8;x+=1.25)box(p,white,x,.015,3.35,.78,.012,.055)
 for(let i=0;i<6;i++)box(p,white,4.25+i*.28,.01,2.68,.16,.008,.92)
 // Service road, curbs and loading ramp
 box(p,0x596e82,0,-.1,5.28,20.32,.135,2.31,.045)
 for(let z of [4.25,6.31])box(p,0xecf6ee,0,-.026,z,20,.01,.055)
 for(let i=0;i<15;i++)box(p,0xffec99,-9.84+i*1.4,-.022,5.29,.65,.01,.075)
 for(let i=0;i<7;i++)box(p,white,-7.87,.001,4.45+i*.28,1.04,.01,.135)
 for(let x=-9.65;x<10;x++)if(x<-8||x>-7&&x<3||x>7)box(p,silver,x,.02,4.04,.98,.19,.2,.025)
 for(let i=0;i<8;i++)box(p,i%2?black:yellow,3.5+i*.5,.031,4,.5,.11,.18)
 for(let x of [-8.66,-6.97,3.19,7.52,8.6]){
  cyl(p,navy,x,.05,3.86,.153,.1);cyl(p,gold,x,.36,3.86,.094,.64)
  for(let y of [.26,.5])cyl(p,black,x,y,3.86,.096,.097)
 }
 // Stepped landscaping
 function tree(x,z,s){
  const tr=group(p,x,-.15,z);tr.scale.setScalar(s)
  cyl(tr,0x805437,0,.76,0,.14,1.38,'y',0,8,.68)
  rod(tr,0x966334,[0,.74,0],[.36,1.34,.12],.09)
  rock(tr,0x3ba36d,0,1.64,0,.81,.88,.76)
  rock(tr,0x70c84a,-.08,2.05,.03,.68,.81,.68)
  rock(tr,0x90d746,.31,1.71,.16,.47,.62,.46)
  rock(tr,0x61bd48,-.42,1.56,.26,.46,.51,.5)
 }
 for(let [x,z,s] of [[-9.56,2.85,.68],[-9.55,-2,.65],[-9.3,-5.89,.92],[8.86,-5.32,1.19],[9.28,-3.45,.79],[9.22,2.84,.98],[9.26,1.5,.6]])tree(x,z,s)
 for(let i=0;i<30;i++){
  let x=i<17?9.45:-9.52,z=-5.78+(i<17?i:i-17)*.52
  rock(p,[0x469f52,0x7ec446,0xb6d848][i%3],x+Math.sin(i*5)*.26,.07,z,.39,.28+(i%3)*.085,.41)
 }
 for(let i=0;i<27;i++)rock(p,0x65b549,-8+i*.63,.07,-6.1,.57,.31,.38)
 for(let x of [-9.62,9.54]){
  let pole=group(p,x,-.05,3.78)
  cyl(pole,gun,0,.22,0,.14,.48);cyl(pole,steel,0,1.43,0,.055,2.62)
  rod(pole,steel,[0,2.6,0],[0,2.98,.31],.053)
  box(pole,navy,0,2.98,.55,.29,.12,.55,.05);box(pole,0xfff1b9,0,2.91,.57,.25,.04,.45,0,2)
 }
 function cone(x,z){
  box(p,gun,x,.046,z,.4,.08,.4,.03);cyl(p,0xff6420,x,.31,z,.166,.49,'y',0,12,.15)
  cyl(p,white,x,.335,z,.101,.091,'y',0,12,.72)
 }
 for(const [x,z] of [[-5.9,3.65],[-5.38,3.65],[2.7,3.66],[8.14,3.42],[8.18,2.8]])cone(x,z)
 function wall(x,z,length,count,angle){
  let wall=group(scene,x,0,z);wall.rotation.y=angle;walls.push(wall)
  let width=length/count
  box(wall,0xe4eef2,0,2.14,0,length,4.3,.23)
  box(wall,0x31829a,0,.83,.01,length,1.55,.27)
  box(wall,0x0d607c,0,.19,.03,length,.34,.3)
  box(wall,0xffaf26,0,1.68,.02,length,.115,.28)
  for(let i=0;i<count;i++){
   let a=(i+.5)*width-length/2
   for(let j=-4;j<=4;j++)box(wall,0xcddfe4,a+j*width*.092,2.95,.132,.026,2.45,.033)
   if(!angle&&i===2){
    box(wall,0x183451,a,3.07,.17,width-.25,2.03,.16,.05)
    for(let j=0;j<2;j++)digit(wall,j,a-.48+j*.96,3.012,.27,1.237)
    box(wall,gold,a,2.242,.279,width-.61,.096,.06);continue
   }
   const b=width-.43
   box(wall,steel,a,3.16,.18,b,1.53,.1)
   for(let j=0;j<4;j++){
    let wx=a+((j+.5)/4-.5)*b
    box(wall,0x83c4dc,wx,3.16,.236,b/4-.07,1.376,.02,0,3)
    box(wall,0xc6eff2,wx,3.47,.252,b/4-.071,.678,.014)
    box(wall,0xafe4f0,wx-.08,2.85,.251,.12,.55,.013).rotation.z=-.35
   }
   box(wall,steel,a,3.1,.267,b,.064,.06);box(wall,pale,a,2.35,.28,b+.15,.1,.28)
  }
  for(let i=0;i<=count;i++){
   let a=i*width-length/2
   box(wall,gun,a,2.22,.16,.165,4.52,.37)
   box(wall,0x507291,a,2.23,.354,.226,4.54,.055)
   box(wall,navy,a,.41,.3,.32,.82,.32)
   for(let y of [.2,.55])box(wall,gold,a,y,.47,.32,.15,.025)
   if(i<count){
    rod(wall,steel,[a,3.66,.36],[a+.66,4.24,.36],.075)
    rod(wall,steel,[a+width,3.66,.36],[a+width-.66,4.24,.36],.075)
    let l=group(wall,a+width*.5,4.17,.46)
    box(l,gun,0,0,0,1.72,.13,.47,.035)
    box(l,0xfffbd9,0,-.078,.062,1.58,.05,.36,.02,2)
    const glow=move(l,0,-.15,.18);lights.push(glow);box(glow,0xffe28b,0,0,0,1.46,.11,.13,.04,2)
   }
  }
  box(wall,navy,0,4.43,.12,length+.25,.26,.55,.045)
  box(wall,0x507da1,0,4.59,.12,length+.31,.084,.64)
  for(let [h,col] of [[1.93,orange],[2.12,silver]]) {
   cyl(wall,col,0,h,.45,.068,length-.24,'x',1)
   for(let k=0;k<count;k++)cyl(wall,navy,-length/2+.46+width*k,h,.45,.095,.064,'x')
  }
  return wall
 }
 let back=wall(-.31,-5.4,17.25,5,0),left=wall(-8.93,-.78,9.22,3,PI/2)
 // extraction units, fan vanes
 for(let x of [-7.15,6.61]){
  const v=group(back,x,3.17,.32)
  box(v,pale,0,0,.04,1.51,1.54,.23,.054)
  cyl(v,steel,0,0,.2,.68,.155,'z',1,24);cyl(v,navy,0,0,.286,.59,.054,'z')
  const fan=move(v,0,0,.335);fans.push(fan)
  for(let j=0;j<6;j++){
   let blade=group(fan);blade.rotation.z=j*PI/3
   box(blade,metal,.043,.31,0,.21,.41,.068,.032,1).rotation.z=-.28
  }
  cyl(v,silver,0,0,.4,.15,.1,'z',1)
  for(let j=-2;j<=2;j++)box(v,steel,0,j*.215,.419,j===0?1.27:j%2?1.17:.87,.027,.024)
 }
 // Sliding door, wall sign and extinguishers
 box(left,navy,.25,1.48,.46,2.62,2.97,.22)
 for(let j=0;j<13;j++)box(left,metal,.25,.12+.202*j,.59,2.32,.19,.08)
 stripe(left,.25,2.83,.59,2.46,.18,12)
 for(let z of [-2.18,2.78]){cyl(p,red,-8.23,.45,z,.156,.75);cyl(p,black,-8.23,.91,z,.054,.17);cyl(p,white,-8.23,.48,z,.157,.22)}
 // Rack and stock, out of the path of the main line
 function rack(x,z,w){
  for(let i of [-1,1])for(let j of [-1,1])box(p,0x245382,x+i*w/2,1.35,z+j*.51,.085,2.72,.085)
  for(let j=0;j<3;j++){
   let y=.12+1.01*j
   box(p,orange,x,y,z,w+.12,.13,1.09)
   box(p,silver,x,y+.069,z,w,.045,1.03)
   for(let i=-1;i<=1;i++){
    if(j===2&&i===1)continue
    if((i+j)%3===1)bin(p,x+i*.82,y+.097,z,.87,teal)
    else carton(p,x+i*.82,y+.096,z,.89,i===0?0xe6ae66:0xcf8546)
   }
  }
 }
 rack(-6.88,-4.25,2.6)
 rack(6.43,-4.19,2.6)
 for(let i of [-1,0,1]){
  let g=group(p,-3.69+i*.86,0,-4.52)
  box(g,pale,0,.96,0,.84,1.92,.67,.024)
  box(g,silver,0,.99,.342,.74,1.75,.027)
  for(let j=0;j<4;j++)box(g,gun,0,.35+j*.072,.364,.52,.037,.027)
  box(g,navy,.27,1.01,.37,.046,.28,.041)
  box(g,gun,0,1.5,.365,.44,.19,.04)
  for(let j=0;j<3;j++)cyl(g,[red,yellow,0x41f378][j],-.14+j*.14,1.5,.4,.044,.03,'z',2)
 }
 // Compressor, manifold and overhead crane on the back wall
 for(let i=0;i<2;i++){
  let x=3.35+.84*i
  cyl(p,i?0x56b8cd:0x00a6a7,x,.94,-4.41,.34,1.58,'y',1)
  ball(p,teal,x,1.72,-4.41,.34,.23,.34)
  for(let y of [.25,1.45])cyl(p,silver,x,y,-4.41,.359,.084,'y',1)
  hose(p,orange,[[x,1.9,-4.41],[x,2.24,-4.41],[x,2.27,-4.9]],.048)
 }
 for(let x of [-4.62,4.13]){rod(back,steel,[x,3,.2],[x,4.466,1.19],.105);box(back,gun,x,4.273,.8,.15,.44,1.57)}
 box(back,0xff9111,0,4.626,1.18,9.36,.35,.34);box(back,yellow,0,4.827,1.18,9.42,.088,.51)
 stripe(back,2.36,4.628,1.362,1.65,.26)
 for(let x of [1.66,1.93])cyl(back,black,x,3.6,1.23,.025,1.8)
 box(back,orange,1.8,2.7,1.23,.48,.39,.38,.06)
 hose(back,gun,[[1.8,2.51,1.23],[1.84,2.25,1.23],[1.63,2.18,1.23],[1.55,2.36,1.23]],.056)
 for(let x of [-7.26,-5.8,6.83]){
  pallet(p,x,0,2.79)
  if(x<0){for(let j=0;j<3;j++)bin(p,x,.23+j*.44,2.79,1.02,x<-6?blue:teal)}
  else for(let j of [-1,1])carton(p,x+.31*j,.23,2.79,.73)
 }
 for(let i=0;i<4;i++){cyl(p,0x277ad0,-7.78,.45,-2.73+i*.57,.241,.83,'y',1);for(let y of [.15,.69])cyl(p,white,-7.78,y,-2.73+i*.57,.245,.067)}
 // utility bench below the switchgear
 box(p,gun,1,.53,-4.45,2.88,1.02,.7);box(p,0xd69a5c,1,1.09,-4.45,3,.1,.82)
 for(let x of [.3,1.46]){box(p,navy,x,1.6,-4.42,1,.66,.12,.036);box(p,0x22b4d5,x,1.6,-4.35,.91,.54,.016,0,2);cyl(p,silver,x,1.18,-4.43,.055,.29)
 for(let i=0;i<5;i++)box(p,0xa8fff0,x-.29+i*.135,1.53,-4.338,.076,.11+i*.063,.013,0,2)}
 bake(floor);walls.forEach(w=>bake(w))
 return {update(t,ang,d){
   for(let f of fans)f.rotation.z=t*3.7
   for(let l of lights)l.visible=d<.45
   back.visible=Math.cos(ang)>-.17;left.visible=Math.sin(ang)>-.18
 }}
}
