// All geometry is exported from the same Blender models used for the low-power view.
// Blender coordinates (Z up) let the orthographic projection match its renders exactly.
import * as T from './three.js';
const sinA=Math.sin(40*Math.PI/180),cosA=Math.cos(40*Math.PI/180);
export function bake([source,data]){
 const cache={};
 function geometry(key){
  if(cache[key])return cache[key];
  const vs=[],ns=[],cs=[],index=[];
  const p=new T.Vector3(),n=new T.Vector3();
  for(const [id,hex,values] of data[key]){
   const [coords,idx]=source[id],start=vs.length/3;
   const matrix=new T.Matrix4().set(...values),norm=new T.Matrix3().getNormalMatrix(matrix);
   const col=new T.Color('#'+hex.replace(/[!*]/g,''));
   if(hex.startsWith('!'))col.multiplyScalar(1.55);
   for(let i=0;i<coords.length;i+=6){
    p.fromArray(coords,i).applyMatrix4(matrix);n.fromArray(coords,i+3).applyNormalMatrix(norm);
    vs.push(p.x,p.y,p.z);ns.push(n.x,n.y,n.z);cs.push(col.r,col.g,col.b);
   }
   for(const i of idx)index.push(i+start)
  }
  const geo=new T.BufferGeometry();geo.setIndex(index);
  for(const [key,array] of Object.entries({position:vs,normal:ns,color:cs}))geo.setAttribute(key,new T.Float32BufferAttribute(array,3));
  if(key.endsWith('_0')){
   const poses=['1','-1'].map(pose=>geometry(key.slice(0,-1)+pose));
   geo.morphAttributes.position=poses.map(o=>o.attributes.position);
   geo.morphAttributes.normal=poses.map(o=>o.attributes.normal)
  }
  geo.computeBoundingSphere();return cache[key]=geo;
 }
 return geometry;
}
export async function start(canvas,gl,model){
 const geometry=bake(model),scene=new T.Scene();
 const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.setClearColor(0x000000,0);
 const cam=new T.OrthographicCamera(-1,1,1,-1,.1,100);cam.up.set(0,0,1);cam.position.set(0,-30*cosA,30*sinA);cam.lookAt(0,0,0);
 const key=new T.DirectionalLight(0xffebcb,2.38);key.position.set(-6,-6,10);
 const rim=new T.DirectionalLight(0xc7eaff,1.75);rim.position.set(4,6,7);
 const sky=new T.HemisphereLight(0xe7f6ff,0x96b1de,1.91);sky.position.set(0,0,1);
 scene.add(key,rim,sky);
 const mat=new T.MeshPhongMaterial({vertexColors:true,shininess:32,specular:0x232f40});
 const objects=new T.Group();scene.add(objects);
 let lastGame,lastView,entries=[],actors=[],drone,bottle;
 function mesh(id){const m=new T.Mesh(geometry(id),mat);objects.add(m);return m}
 function place(obj,x,y,z,v){
  obj.position.set((x-v.w/2)/100,(v.h/2-y)/100/sinA,z)
 }
 return function draw(g,v,coords,crewPos,botPos,time){
  if(lastGame!==g){
   objects.clear();
   key.color.setHex(g.cfg.zone===2?0xffdac0:g.cfg.zone===3?0xe2e6ff:0xffebcb);
   rim.color.setHex(g.cfg.zone===2?0xffb68a:g.cfg.zone===3?0x74e5ff:0xc7eaff);
   sky.color.setHex(g.cfg.zone===3?0xc5d0ff:0xe7f6ff);
   entries=g.stations.map(s=>({s,body:mesh(s.k),part:'LRIMSC'.includes(s.k)?mesh('part'+s.k):null}));
   actors=g.crew.map(p=>mesh('crew'+p.look+'_0'));drone=mesh('bot');bottle=g.stations.some(s=>s.k==='E')?mesh('bottle'):null;lastGame=g
  }
  if(lastView!==v){
   cam.left=-v.w/200;cam.right=v.w/200;cam.top=v.h/200;cam.bottom=-v.h/200;cam.updateProjectionMatrix();
   renderer.setSize(Math.round(v.w*v.z*Math.min(v.d,1.65)),Math.round(v.h*v.z*Math.min(v.d,1.65)),false);lastView=v
  }
  for(const {s,body,part} of entries){
   let [x,y]=coords(s);const z=s.pulse*.18;place(body,x,y+23,z,v);
   if(part){place(part,x,y+23,.786+.037*Math.sin(time*3+s.x)+z,v);part.rotation.z=.13*Math.sin(time*2+s.x)}
  }
  if(bottle){
   const carrier=g.alert?.carrier;
   if(carrier){
    const {x,y,jump}=crewPos(carrier);
    place(bottle,x-23,y-jump,.1,v);bottle.scale.setScalar(.76);bottle.rotation.y=Math.sin(time*6)*.12
   }else{
    const [x,y]=coords(g.stations.find(s=>s.k==='E'));
    place(bottle,x,y+23,.54+.024*Math.sin(time*3),v);bottle.scale.setScalar(1);bottle.rotation.y=0
   }
  }
  for(const p of g.crew){
   const m=actors[p.id],b=crewPos(p);
   place(m,b.x,b.y,b.jump/76.6,v);m.scale.setScalar(b.sc);m.rotation.z=b.turn;
   const stride=p.moving?Math.sin(p.step):0;
   m.morphTargetInfluences[0]=Math.max(0,stride);m.morphTargetInfluences[1]=Math.max(0,-stride);
   m.rotation.x=.044*Math.abs(stride)+(p.job?-.085*Math.sin(time*27):0)
  }
  place(drone,botPos[0],botPos[1]+73,.956,v);drone.rotation.z=.18*Math.sin(time*4);drone.rotation.x=.06*Math.cos(time*6);drone.scale.setScalar(.82);
  renderer.render(scene,cam)
 }
}
