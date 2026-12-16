import {T,group,scene,box,bake,clamp,PI} from './kit.js'
export function effects(point){
 const p=group(scene);p.dynamic=true
 for(let x of [-1,1])for(let z of [-1,1]){
  box(p,0xffd400,x*.84,.043,z*1.075,.587,.065,.085,0,2)
  box(p,0xffd400,x*1.092,.044,z*.831,.085,.065,.565,0,2)
 }
 bake(p);p.visible=false
 const lights=[]
 const wrap=document.getElementById('lights')
 function glow(x,y,z,size,c,alpha,type){
  const o=document.createElement('div')
  o.style.background='radial-gradient(circle,rgba('+c+','+alpha+'),rgba('+c+',0) 70%)'
  wrap.appendChild(o);lights.push({x,y,z,size,o,type})
 }
 for(let x of [-9.62,9.54]){
  glow(x,2.85,4.32,2.6,'255,207,100',.8,'road')
  glow(x,0,4.62,4,'254,199,76',.43,'road')
 }
 for(let x of [-7.21,-3.76,-.31,3.14,6.59]){
  glow(x,4.02,-4.77,3,'255,226,144',.63,'back')
  glow(x,.2,-3.65,4.1,'255,194,76',.33,'back')
 }
 for(let z of [-3.85,-.78,2.29])glow(-8.36,4.02,z,3,'255,222,122',.62,'left')
 for(let i=0;i<5;i++)glow(0,0,0,1.04,'69,255,129',.85,i)
 return (s,cam,yaw,light,selected)=>{
  p.visible=!!selected
  if(selected){
   let [x,z,kind]=selected
   p.position.set(x,0,z-(kind===2?.44:0));p.scale.set(kind===2?1.3:1,1,kind===2?1.49:kind===5?.57:1)
  }
  wrap.style.opacity=(1-light)**1.4
  if(light>.99)return
  const scale=innerHeight/(cam.top-cam.bottom)
  for(let {x,y,z,o,size,type} of lights){
   o.hidden=type==='back'&&Math.cos(yaw)<-.17||type==='left'&&Math.sin(yaw)<-.18
   if(typeof type==='number'){
    const st=s.stations[type]
    o.hidden=st.item===null||st.f>=1
    x=s.pos[type][0]+[.55,-.813,.489,-.376,-.618][type]
    z=s.pos[type][1]+(type===2?-1.43:-.43)
    y=[2.61,3.55,1.142,2.947,2.848][type]
   }
   if(o.hidden)continue
   const [u,v]=point(x,y,z),w=size*scale
   o.style.width=w+'px';o.style.height=w+'px';o.style.transform='translate('+(u-w/2)+'px,'+(v-w/2)+'px)'
  }
 }
}
