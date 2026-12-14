import * as T from './three.js'
import {RoundedBoxGeometry} from './rounded.js'
export {T}
export const PI=Math.PI,V=T.Vector3,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>clamp(t)**2*(3-2*clamp(t))
export const C={navy:0x1b3350,steel:0x496486,gun:0x2a4664,metal:0x90adc3,silver:0xc5dce6,white:0xf7fbf3,pale:0xe1edf1,teal:0x00a9af,green:0x00c691,blue:0x2472cd,sky:0x57c7e7,black:0x101e31,orange:0xff8021,gold:0xffba18,yellow:0xffd738,red:0xf44538,glass:0x224865,wood:0xcb8046}
export const scene=new T.Scene()
export const group=(p,x=0,y=0,z=0,live=false)=>{const o=new T.Group();p.add(o);o.position.set(x,y,z);o.live=live;o.dynamic=live;return o}
export const move=(p,x,y,z)=>group(p,x,y,z,true)
const shapes=new Map(),colors=new Map()
function geo(id,fn){if(!shapes.has(id))shapes.set(id,fn());return shapes.get(id)}
function mesh(g,p,c,x,y,z,finish=0){
 const m=new T.Mesh(g,null);m.position.set(x,y,z);p.add(m)
 if(!colors.has(c))colors.set(c,new T.Color(c));m.tint=colors.get(c);m.finish=finish;return m
}
export function box(p,c,x,y,z,w,h,d,r=0,finish=0){
 const g=r?geo([w,h,d,r].join('/'),()=>new RoundedBoxGeometry(w,h,d,1,r)):geo('cube',()=>new T.BoxGeometry())
 const m=mesh(g,p,c,x,y,z,finish);if(!r)m.scale.set(w,h,d);return m
}
export function cyl(p,c,x,y,z,r,h,axis='y',finish=0,n=16,ratio=1){
 const m=mesh(geo('c'+n+'-'+ratio,()=>new T.CylinderGeometry(ratio,1,1,n)),p,c,x,y,z,finish);m.scale.set(r,h,r)
 if(axis==='z')m.rotation.x=PI/2;if(axis==='x')m.rotation.z=-PI/2;return m
}
export function ball(p,c,x,y,z,w,h=w,d=w,finish=0){
 let m=mesh(geo('ball',()=>new T.SphereGeometry(1,12,8)),p,c,x,y,z,finish);m.scale.set(w,h,d);return m
}
export function rock(p,c,x,y,z,w,h=w,d=w){
 let m=mesh(geo('rock',()=>new T.DodecahedronGeometry(1,0)),p,c,x,y,z,0);m.scale.set(w,h,d);m.rotation.set(.25,x*5,y*4);return m
}
export function rod(p,c,a,b,r=.045,finish=0,n=10){
 const v=new V(...a),d=new V(...b).sub(v);v.addScaledVector(d,.5)
 const o=cyl(p,c,v.x,v.y,v.z,r,d.length(),'y',finish,n)
 o.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize());return o
}
export function hose(p,c,points,r=.05){
 return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>new V(...a))),points.length*3,r,7),p,c,0,0,0,0)
}
export function stripe(p,x,y,z,len,h,n=7){
 box(p,C.yellow,x,y,z,len,h,.016)
 for(let i=0;i<n;i++)box(p,C.black,x+len*((i+.5)/n-.5),y,z+.011,len/n*.42,h*.96,.014).rotation.z=-.42
}
export function digit(p,num,x,y,z,h,col=C.white){
 let lines=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgcde','abc','abcdefg','abcdfg'][num]
 for(const [i,[u,v,w,d]] of [[0,.42,.48,.155],[.19,.21,.14,.36],[.19,-.21,.14,.36],[0,-.42,.48,.155],[-.19,-.21,.14,.36],[-.19,.21,.14,.36],[0,0,.48,.14]].entries()) if(lines.includes('abcdefg'[i]))box(p,col,x+u*h,y+v*h,z,w*h,d*h,.018)
}
const mat=[new T.MeshStandardMaterial({vertexColors:true,roughness:.64,metalness:.05}),new T.MeshStandardMaterial({vertexColors:true,roughness:.27,metalness:.52}),new T.MeshBasicMaterial({vertexColors:true}),new T.MeshStandardMaterial({vertexColors:true,roughness:.2,metalness:.24})]
// Flatten all rigid parts of one assembly into a few draw calls. Keep articulated joints separate.
export function bake(root){
 root.updateWorldMatrix(true,true)
 const inv=root.matrixWorld.clone().invert(),batches=[[],[],[],[]],retained=[]
 function collect(o){for(const child of o.children.slice()){
   if(child.live){bake(child);retained.push(child)}
   else if(child.isMesh)batches[child.finish].push(child)
   else collect(child)
 }}
 collect(root)
 for(const child of retained)if(child.parent!==root)root.attach(child)
 for(const child of root.children.slice())if(!child.live)root.remove(child)
 const v=new V(),a=new T.Matrix4(),b=new T.Matrix3()
 batches.forEach((list,i)=>{
  if(!list.length)return
  let size=0;for(const m of list)size+=m.geometry.attributes.position.count
  const pos=new Float32Array(size*3),norm=new Float32Array(size*3),rgb=new Float32Array(size*3),index=[]
  let k=0
  for(const m of list){
   const {attributes:{position,normal},index:idx}=m.geometry,L=position.count
   a.multiplyMatrices(inv,m.matrixWorld);b.getNormalMatrix(a)
   for(let j=0;j<L;j++){
    const f=(k+j)*3
    v.fromBufferAttribute(position,j).applyMatrix4(a).toArray(pos,f)
    v.fromBufferAttribute(normal,j).applyNormalMatrix(b).toArray(norm,f)
    m.tint.toArray(rgb,f)
   }
   if(idx)for(const id of idx.array)index.push(k+id)
   else for(let j=0;j<L;j++) index.push(k+j)
   k+=L
  }
  const g=new T.BufferGeometry()
  for(const [key,attr] of Object.entries({position:pos,normal:norm,color:rgb}))g.setAttribute(key,new T.BufferAttribute(attr,3))
  g.setIndex(index);g.computeBoundingSphere()
  let m=new T.Mesh(g,mat[i]);m.finish=i;m.castShadow=i!==2;m.receiveShadow=true;root.add(m)
 })
 return root
}
export function remove(root){root.traverse(o=>{if(o.isMesh)o.geometry.dispose()});root.removeFromParent()}
export function carton(p,x,y,z,s=1,col=0xe49b4e){
 let g=group(p,x,y,z);g.scale.setScalar(s)
 box(g,col,0,.32,0,.83,.64,.72,.024)
 box(g,0xffda93,0,.651,0,.145,.014,.72);box(g,0xffda93,0,.55,.365,.145,.19,.015)
 box(g,0xfff7de,-.19,.29,.366,.26,.155,.012);for(let i=0;i<5;i++)box(g,C.gun,-.28+.04*i,.28,.374,.018,.094,.01)
 box(g,0xbd7234,.418,.19,0,.009,.048,.61);return g
}
export function pallet(p,x,y,z,s=1){
 let g=group(p,x,y,z);g.scale.setScalar(s)
 for(let i=-1;i<=1;i++)box(g,0xb3713d,i*.54,.085,0,.15,.15,1.12)
 for(let i=-2;i<=2;i++)box(g,0xe7ac62,0,.186,i*.23,1.32,.07,.204)
 return g
}
export function bin(p,x,y,z,s=1,c=C.blue){
 const g=group(p,x,y,z);g.scale.setScalar(s)
 box(g,c,0,.21,0,.94,.42,.62,.034);box(g,c,0,.41,0,1,.064,.67);box(g,C.gun,0,.446,0,.91,.009,.58)
 for(let i=-2;i<=2;i++)box(g,c,i*.19,.2,.317,.032,.36,.03)
 box(g,C.white,0,.265,.342,.26,.14,.017);return g
}
// Closed lathed section with a bore, chamfered top and separate inside wall.
export function race(p,color,y,outer,inner,h){
 const id=['race',outer,inner,h].join('-')
 return mesh(geo(id,()=>{
  const b=Math.min(.014,(outer-inner)*.21,h*.18)
  const path=[[inner,0],[outer,0],[outer,h-b],[outer-b,h],[inner+b,h],[inner,h-b],[inner,0]]
  return new T.LatheGeometry(path.map(([x,y])=>new T.Vector2(x,y)),28)
 }),p,color,0,y,0,1)
}
