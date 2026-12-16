import {box,cyl,rod,group,move,ball,carton,PI,C,smooth,mix} from './kit.js'
import {person} from './crew.js'
const {navy,gun,steel,metal,silver,white,teal,orange,blue,wood,gold,red,yellow}=C
// A small hand workshop shares the exact product plane of the powered line.
export function bench(g,i,s,withBelts){
 const shade=[blue,red,teal,gold,orange][i]
 for(const x of [-.69,.69])for(const z of [-.42,.42])box(g,gun,x,.48,z,.095,.96,.10,.014)
 box(g,steel,0,.24,0,1.48,.07,.96)
 box(g,wood,0,.975,0,1.88,.19,1.21,.032)
 box(g,0xe6ac69,0,1.063,0,1.86,.025,1.18)
 box(g,navy,0,.80,.48,1.48,.18,.1)
 box(g,shade,0,.8,.54,1.37,.118,.04)
 for(const x of [-.49,0,.49]){
  box(g,shade,x,.40,.08,.43,.24,.66,.022)
  box(g,white,x,.42,.417,.21,.079,.017)
 }
 box(g,0x396c75,0,1.076,0,1.25,.01,.81)
 const tool=move(g)
 if(i===0){
  for(let j=0;j<6;j++)box(g,j%2?metal:steel,-.656,1.108+j*.047,.054,.46,.042,.65,.009)
  box(g,gold,.61,1.12,.4,.54,.075,.13)
  for(let k=0;k<7;k++)box(g,navy,.4+k*.063,1.16,.43,.014,.012,.07)
  box(tool,silver,0,1.225,.28,.85,.115,.073)
 }else if(i===1){
  box(g,red,-.55,1.62,-.30,.23,1.09,.23,.044)
  box(g,red,-.24,2.161,-.12,.91,.22,.47,.04)
  cyl(g,navy,0,2.145,0,.17,.33,'z')
  cyl(tool,silver,0,1.827,0,.085,.85)
  box(tool,gun,0,1.41,0,.48,.16,.39,.018)
  const handle=move(g,0,2.154,.2)
  rod(handle,gun,[0,0,0],[.688,0,0],.045)
  ball(handle,orange,.695,0,0,.096)
  tool.userData.handle=handle
 }else if(i===2){
  for(const x of [-.72,.72]){
   box(g,navy,x,1.14,0,.29,.132,.73,.02)
   for(let j=-1;j<=1;j++)cyl(g,silver,x,1.24,j*.22,.088,.13,'y',1,8)
  }
  cyl(tool,metal,0,1.389,0,.045,.34)
  cyl(tool,teal,0,1.7,0,.077,.32)
  tool.rotation.z=-.19
 }else if(i===3){
  cyl(g,gun,.68,1.42,-.36,.04,.7)
  rod(g,gun,[.68,1.76,-.36],[.37,2,-.17])
  cyl(g,gold,.37,1.93,-.17,.23,.19,'y',0,16,.63)
  cyl(g,white,.37,1.82,-.17,.208,.041,'y',2)
  box(tool,metal,0,1.212,.32,1.14,.06,.07)
  for(const x of [-.395,.395])box(tool,silver,x,1.212,.17,.09,.07,.39)
 }else{
  for(let k=0;k<2;k++)carton(g,.723,1.08+.33*k,-.24,.55)
  cyl(g,yellow,-.672,1.141,.13,.17,.129)
  cyl(g,white,-.672,1.211,.13,.085,.015)
  box(tool,orange,0,1.82,0,.11,.102,.483)
 }
 const worker=withBelts?person(g,[0,1,2,1,0][i]):null
 if(worker){worker.p.position.set(-.19,0,-.87);worker.p.scale.setScalar(1.18)}
 return (f,work)=>{
  const busy=work&&f>0&&f<1
  worker?.pose(s.clock,0,busy)
  tool.visible=!!busy||i===1
  const stroke=smooth((f-.18)/.27)-smooth((f-.52)/.25)
  if(i===1){tool.position.y=-.204*stroke;tool.userData.handle.rotation.z=.77-1.37*stroke}
  if(i===2){tool.position.x=-.15+.15*Math.sin(f*PI*4);tool.position.y=.06*Math.cos(f*PI*6)}
  if(i===3)tool.position.x=.16*Math.cos(f*PI*2)
  if(i===4){tool.visible=busy&&f>.45;tool.position.x=.47*Math.sin(f*PI*3)}
  if(i===0)tool.position.z=-.22+.19*Math.sin(f*PI*4)
 }
}
export function positionFounder(worker,s){
 const t=s.clock,f=s.foundry,j=s.links.findIndex(q=>q.length),station=s.stations.findIndex(c=>c.item!==null)
 let x=s.pos[station>=0?station:s.sold>f.lotStart?4:0][0],z=-.91,walk=0,angle=0,work=station>=0&&f.ready<0
 if(j>=0){
  const u=s.links[j][0].d
  walk=Math.sin(PI*u)
  angle=walk*1.37
  z-=walk*.92
  x=mix(s.pos[j][0],s.pos[j+1][0],smooth(u))
  work=true
 }else if(f.returnAt>t){
  const u=1-(f.returnAt-t)/2.8
  x=mix(6.65,-6.65,u);z-=Math.sin(PI*u)*1.23;angle=-PI*.5;walk=1
 }
 worker.p.scale.setScalar(1.18)
 worker.p.position.set(x-.15,0,z)
 worker.p.rotation.y=angle
 worker.pose(t*(walk?1.6:1),walk,work)
}
