import {T,V,scene,clamp,PI} from './kit.js'
const sunPos=new V(-7,15,8),sunDir=sunPos.clone().normalize()
const lightCam=new T.OrthographicCamera(-13,13,13,-13,.1,70)
lightCam.position.copy(sunDir).multiplyScalar(32);lightCam.lookAt(0,0,0);lightCam.updateMatrixWorld()
const vp=c=>new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
const screen=(cam,w,h)=>new T.Matrix4().set(w/2,0,0,w/2,0,-h/2,0,h/2,0,0,(cam.far-cam.near)/2,(cam.far+cam.near)/2,0,0,0,1).multiply(vp(cam))
// A CPU triangle renderer for devices without WebGL2. It uses the same world matrices,
// joints and normals. Static buffers are reused between camera moves.
function software(canvas){
 const ctx=canvas.getContext('2d',{alpha:true}),buffer=new T.Matrix4(),nm=new T.Matrix3()
 let W,H,img,pixels,depth,base,still,shadowBase,mask,shadow,frame,coords,texel,last='',angle,day,S=896
 const cache=new WeakMap(),frustum=new T.Frustum()
 function size(w,h){
  if(W===w&&H===h)return
  W=canvas.width=w;H=canvas.height=h;img=ctx.createImageData(w,h);pixels=new Uint32Array(img.data.buffer)
  depth=new Float32Array(w*h);base=depth.slice();mask=new Uint32Array(w*h);still=mask.slice();shadowBase=new Float32Array(S*S);shadow=shadowBase.slice();last=''
 }
 function raster(mesh,light){
  const g=mesh.geometry,P=g.attributes.position.array,N=g.attributes.normal.array,idx=g.index.array
  let data=cache.get(g)
  if(!data){
   const colors=Uint8Array.from(g.attributes.color.array,c=>Math.round((c<.0031308?12.92*c:1.055*c**(1/2.4)-.055)*255))
   data={colors,xyz:new Float32Array(P.length)};cache.set(g,data)
  }
  const {colors,xyz}=data,w=light?S:W,h=light?S:H,D=light?shadow:depth
  const A=buffer.multiplyMatrices(light?texel:frame,mesh.matrixWorld).elements
  const B=nm.getNormalMatrix(mesh.matrixWorld).elements
  for(let i=0;i<P.length;i+=3){
   const x=P[i],y=P[i+1],z=P[i+2]
   xyz[i]=A[0]*x+A[4]*y+A[8]*z+A[12];xyz[i+1]=A[1]*x+A[5]*y+A[9]*z+A[13]
   xyz[i+2]=A[2]*x+A[6]*y+A[10]*z+A[14]
  }
  for(let k=0;k<idx.length;k+=3){
   const a=idx[k]*3,b=idx[k+1]*3,c=idx[k+2]*3
   const x=xyz[a],y=xyz[a+1],z=xyz[a+2],x1=xyz[b],y1=xyz[b+1],x2=xyz[c],y2=xyz[c+1]
   const ax=x1-x,ay=y1-y,bx=x2-x,by=y2-y,det=ax*by-ay*bx
   if(det>=-.00001)continue
   const sx=Math.max(0,Math.ceil(Math.min(x,x1,x2))),ex=Math.min(w-1,Math.floor(Math.max(x,x1,x2)))
   const sy=Math.max(0,Math.ceil(Math.min(y,y1,y2))),ey=Math.min(h-1,Math.floor(Math.max(y,y1,y2)))
   if(sx>ex||sy>ey)continue
   let color=0
   if(!light){
    let u=N[a]+N[b]+N[c],v=N[a+1]+N[b+1]+N[c+1],t=N[a+2]+N[b+2]+N[c+2]
    let nx=B[0]*u+B[3]*v+B[6]*t,ny=B[1]*u+B[4]*v+B[7]*t,nz=B[2]*u+B[5]*v+B[8]*t
    const l=1/Math.sqrt(nx*nx+ny*ny+nz*nz+.000001)
    nx*=l;ny*=l;nz*=l
    const diffuse=Math.max(0,nx*sunDir.x+ny*sunDir.y+nz*sunDir.z),metal=mesh.finish===1
    const spec=Math.max(0,nx*angle.x+ny*angle.y+nz*angle.z)**(metal?20:30)*(metal?100:23)
    let lightness=.73+.1*ny+diffuse*.32,rr=colors[a],gg=colors[a+1],bb=colors[a+2]
    let R=rr*lightness*(.5+.5*day)+spec,G=gg*lightness*(.64+.36*day)+spec+2,Bb=bb*(lightness*.9+.10)*(.84+.16*day)+spec+5
    if(metal){const refl=(ny>.41?1.13:ny>-.12?.91:.75);R*=refl;G*=refl;Bb*=refl}
    if(mesh.finish===2){R=rr;G=gg;Bb=bb}
    color=(mesh.finish===2?0xfe000000:0xff000000)|(Math.min(255,Bb)<<16)|(Math.min(255,G)<<8)|(Math.min(255,R)|0)
   }
   const dz1=xyz[b+2]-z,dz2=xyz[c+2]-z,dx=(dz1*by-dz2*ay)/det,dy=(ax*dz2-bx*dz1)/det
   for(let j=sy;j<=ey;j++){
    const oy=j-y;let lo=sx,hi=ex
    if(ay>0)lo=Math.max(lo,Math.ceil(x+ax*oy/ay));else if(ay<0)hi=Math.min(hi,Math.floor(x+ax*oy/ay))
    if(by<0)lo=Math.max(lo,Math.ceil(x+bx*oy/by));else if(by>0)hi=Math.min(hi,Math.floor(x+bx*oy/by))
    if(by>ay)lo=Math.max(lo,Math.ceil(x1+(bx-ax)*(j-y1)/(by-ay)));else if(by<ay)hi=Math.min(hi,Math.floor(x1+(bx-ax)*(j-y1)/(by-ay)))
    let depthAt=z+dx*(lo-x)+dy*oy
    for(let i=lo+j*w,e=hi+j*w;i<=e;i++,depthAt+=dx)if(depthAt<D[i]){D[i]=depthAt;if(!light)mask[i]=color}
   }
  }
 }
 function render(cam,brightness,rev){
  day=Math.round(brightness*15)/15
  const key=cam.matrixWorld.elements.join()+','+[cam.left,cam.right,cam.top,cam.bottom].join()+','+day+','+rev
  let dirty=key!==last;last=key
  const dynamics=[],statics=[]
  if(dirty){
   frustum.setFromProjectionMatrix(vp(cam))
   const x=cam.userData.sunX||0
   lightCam.position.copy(sunDir).multiplyScalar(32);lightCam.position.x+=x
   lightCam.lookAt(x,0,0);lightCam.updateMatrixWorld()
  }
  function collect(o,moving){
    if(!o.visible)return
    if(o.isMesh){if((moving||dirty)&&frustum.intersectsObject(o))(moving?dynamics:statics).push(o)}
    else for(const c of o.children)collect(c,moving||c.dynamic)
  }
  collect(scene,false)
  if(dirty){
    frame=screen(cam,W,H);texel=screen(lightCam,S,S);coords=texel.clone().multiply(frame.clone().invert()).elements
    angle=cam.getWorldDirection(new V()).negate().add(sunDir).normalize()
    mask.fill(0);depth.fill(1000);shadow.fill(1000)
    for(const o of statics){if(o.castShadow)raster(o,true);raster(o,false)}
    base.set(depth);still.set(mask);shadowBase.set(shadow)
  }else{depth.set(base);mask.set(still);shadow.set(shadowBase)}
  for(const o of dynamics){if(o.castShadow)raster(o,true);raster(o,false)}
  const A=coords,J=Math.max(2,Math.round(W/(cam.right-cam.left)*.095)),K=J*W,dim=.07+.16*day
  for(let j=0,i=0;j<H;j++)for(let x=0;x<W;x++,i++){
    let v=mask[i];if(!v||(v>>>24)===254){pixels[i]=v;continue}
    const z=depth[i],u=(A[0]*x+A[4]*j+A[8]*z+A[12])|0,y=(A[1]*x+A[5]*j+A[9]*z+A[13])|0,t=A[2]*x+A[6]*j+A[10]*z+A[14]-.065,f=u+y*S
    let s=u<0||y<0||u>=S-1||y>=S-1?0:(shadow[f]<t)+(shadow[f+1]<t)+(shadow[f+S]<t)+(shadow[f+S+1]<t)
    let ao=0
    for(let d=-1;d<=1;d+=2){
     const a=z-depth[i+d*J],b=z-depth[i+d*K]
     if(a>.17&&a<.95)ao+=.086;if(b>.2&&b<.95)ao+=.09
    }
    const k=1-s*dim*.25-ao
    pixels[i]=0xff000000|((((v>>16)&255)*(k*.7+.3))<<16)|((((v>>8)&255)*k)<<8)|((v&255)*k*(.76+.24*k)|0)
  }
  ctx.putImageData(img,0,0)
 }
 return {render,size,cpu:true}
}
export function createRenderer(canvas){
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'})
 if(!gl)return software(canvas)
 const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const hemi=new T.HemisphereLight(0xfffaff,0xadc1da,1.75),sun=new T.DirectionalLight(0xfff3dc,2.17)
 sun.position.copy(sunPos);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-12,right:12,bottom:-12,top:12,near:.2,far:48});sun.shadow.normalBias=.017;sun.shadow.bias=-.00018
 sun.shadow.mapSize.setScalar(innerWidth>750?2048:1024)
 const rim=new T.DirectionalLight(0xb2defe,1);rim.position.set(6,4,-7)
 const lamp=new T.PointLight(0xffe7b7,0,14,1.5);lamp.position.set(-1,4,-.8)
 const lamp2=new T.PointLight(0x9ceaff,0,10,1.6);lamp2.position.set(5,3.5,-2)
 scene.add(sun,sun.target,hemi,rim,lamp,lamp2)
 const data=new Uint8Array(128*64*4)
 for(let y=0;y<64;y++)for(let x=0;x<128;x++){
   let v=y>44?190:y>30?105:65
   if((x%32<12&&y>35&&y<46)||y>56)v=255
   data.set([v,v,Math.min(255,v+12),255],(x+128*y)*4)
 }
 const env=new T.DataTexture(data,128,64,T.RGBAFormat);env.mapping=T.EquirectangularReflectionMapping;env.needsUpdate=true;scene.environment=env
 return {cpu:false,size(w,h){renderer.setSize(w,h,false)},render(cam,d){
   const x=cam.userData.sunX||0
   sun.target.position.x=x;sun.position.x=sunPos.x+x;lamp.position.x=x-1;lamp2.position.x=x+5
   sun.intensity=.35+1.89*d;hemi.intensity=.58+1.05*d;rim.intensity=.42+.26*d;scene.environmentIntensity=.12+.26*d
   hemi.color.setRGB(.37+.63*d,.59+.41*d,1);sun.color.setRGB(.35+.65*d,.6+.32*d,1-.19*d)
   lamp.intensity=26*(1-d);lamp2.intensity=20*(1-d)
   renderer.render(scene,cam)
 }}
}
