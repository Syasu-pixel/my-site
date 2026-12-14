"use strict";
const red='#ed4130',orange='#ff9726',blue='#217aee',ice='#9bfaff';
const ground=$('#ground'),models=$('#models'),sprites={};
let liveRenderer=null,useLive=false,loadingModels=false;
let sampleStart=0,samples=0,displayFPS=0,slowFrames=0,lowResolution=false;
let nextBackdrop=0,nextLandmark=0;
const lightRoom=()=>net.active()&&!prefs.onlineLive;
function sampleRoom(now,ms){
 if(!net.active()||document.hidden||ms<=0)return;
 if(!sampleStart||ms>2500&&!useLive){sampleStart=now;samples=0;return}
 samples++;
 if(now-sampleStart>=1000){
  displayFPS=Math.round(1000*samples/(now-sampleStart));sampleStart=now;samples=0
 }
 // Do not let a costly 3D frame block a second connection check.
 slowFrames=ms>58?slowFrames+1:Math.max(0,slowFrames-1);
 if(useLive&&(slowFrames>=5||ms>550)){
  prefs.onlineLive=false;save();slowFrames=0;resize();
  net.notice(t('動きを優先して軽量表示に切替','Switched to Eco for smoother play'),2300)
 }else if(lightRoom()&&!lowResolution&&slowFrames>=6){
  lowResolution=true;resize()
 }
}
for(const name of ['machines','crew','deck','tall']){
 const a=new Image();a.src=name+'.webp';a.onload=()=>{sprites[name]=a;base=null}
}
async function init3d(){
 if(loadingModels||liveRenderer)return;
 loadingModels=true;
 try{
  const gl=models.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  if(!gl)throw Error('WebGL unavailable');
  const [lib,data]=await Promise.all([import('./live.js'),fetch('./workshop.json').then(r=>r.json())]);
  liveRenderer=await lib.start(models,gl,data);
  models.addEventListener('webglcontextlost',()=>{liveRenderer=null;models.hidden=true;fallbackRoom()},{once:true})
 }catch{liveRenderer=null;fallbackRoom()}finally{loadingModels=false}
}
function fallbackRoom(){
 if(!net.active()||!prefs.onlineLive)return;
 prefs.onlineLive=false;save();resize();
 net.notice(t('軽量表示で続けます','Continuing in Eco mode'),2000)
}
function resize(){
 if(!game||state!=='play')return;
 const w=sky.clientWidth,h=sky.clientHeight;if(!w||!h)return;
 if(!lightRoom())init3d();
 portrait=w/h<.98;
 const cols=portrait?7:11,rows=portrait?11:7,dy=76.5;
 const width=portrait?870:1270,height=portrait?1050:740,z=Math.min(w/width,h/height)*(w>940&&h>460&&district()?.91:1),d=Math.min(lightRoom()?(lowResolution?1:1.4):2,devicePixelRatio||1);
 $('#play').dataset.eco=lightRoom()?'yes':'no';
 nextBackdrop=nextLandmark=0;
 view={w:w/z,h:h/z,ox:(w/z-(cols-1)*100)/2,oy:(h/z-(rows-1)*dy)/2,dy,cols,rows,d,z,width,height};
 for(const canvas of [field,ground]){
  const density=canvas===ground&&lightRoom()?Math.min(d,1.05):d;
  const width=Math.round(w*density),height=Math.round(h*density);
  if(canvas.width!==width)canvas.width=width;
  if(canvas.height!==height)canvas.height=height
 }
 base=null;hover=null
}
function sprite(i,x,y,sc=1){
 const atlas=sprites.machines;
 if(atlas)c.drawImage(atlas,(i%5)*320,Math.floor(i/5)*320,320,320,x-80*sc,y-80*sc,160*sc,160*sc)
}
function softShadow(x,y,w,h,p=.36){local(x,y,w,()=>{const f=c.createRadialGradient(0,0,0,0,0,1);f.addColorStop(0,'rgba(4,23,62,'+p+')');f.addColorStop(.6,'rgba(12,42,81,'+p*.61+')');f.addColorStop(1,'rgba(10,39,72,0)');oval(0,0,1,1,f)},0,h)}
function deckBase(){
 const bg=sprites[portrait?'tall':'deck'];
 if(!bg)return;
 const {w,h,width,height}=view;
 c.drawImage(bg,(w-width)*.5,(h-height)*.5,width,height);
 local(w/2,h/2,1,()=>{
  oval(0,0,112,82,null,'#1f599d19',8);
  shape('M10 -63L-54 9H-11L-25 61L51 -12H9Z','#0d64ae1f')
 });
 for(const s of game.stations){const [x,y]=xy(s);softShadow(x+9,y+20,74,45,.55);softShadow(x+1,y+24,65,39,.62)}
}
function crewPosition(p){
 const [xx,yy]=xy(p),near=players===2&&dist(game.crew[0],game.crew[1])<.58;
 const x=xx+(near?(p.id?24:-24):0),y=yy+32;
 const close=game.stations.some(s=>{const [X,Y]=xy(s);return Math.abs(x-X)<64&&yy>Y&&yy-Y<117});
 const sc=close?.79:.99;
 return {x,y,sc,jump:(p.hop?Math.sin(p.hop/.23*Math.PI)*8:0)+(p.moving?Math.abs(Math.sin(p.step))*5:Math.sin(tm*3+p.id)*1.6),turn:p.yaw||0}
}
function drawWorker(p,b){
 const {x,y,sc,jump,turn}=b;
 if(!sprites.crew){local(x,y-jump,sc,()=>worker(p));return}
 const i=(Math.round(turn/(Math.PI/4))%8+8)%8,leg=p.moving?Math.sin(p.step):0,row=p.look*3+(leg>.31?1:leg<-.31?2:0);
 local(x,y-jump,sc,()=>{c.drawImage(sprites.crew,i*224,row*224,224,224,-80,-126.5,160,160)},p.job?.035*Math.sin(tm*22):.035*leg)
}
function benchDecor(s,x,y){
 const k=s.k,done=isBench(s)&&ticket(s.items,s),fin=s.item&&s.progress===1,job=s.busy?.job;
 const fault=blocked(s)&&game.alert,carried=k==='E'&&bottleOwner();
 const label=fault?(fault.kind==='S'?(fault.phase==='warn'?t('火花','Sparks'):t('火災','Fire')):fault.kind==='K'?t('停電','Offline'):t('詰まり','Jam')):carried?(carried.id+1)+'P':isBench(s)?benchLabel(s):fin?k==='T'?t('合格','Pass'):t('完了','Ready'):word(k);
 local(x,y,1,()=>{
  if(k==='K'){
   local(0,-21,.73,()=>shape('M4 -23L-13 2H-3L-10 23L15 -5H4Z',game.alert?.kind==='K'?'#ffe040':'#94ffe5',deep,3))
  }else if(isBench(s)){
   if(s.item)local(0,-20,.94,()=>drawItem(s.item));
   if(s.run){
    local(0,-19,.79,()=>board(s.run.output.r));
    meter(-56,1-s.run.left/s.run.duration,'#ffcd28')
   }
   const n=s.items.length;
   [...s.items].forEach((ch,i)=>local(n<3?(i-(n-1)*.5)*29:n>4?i%3*22-22:i%2*30-15,n<3?-22:Math.floor(i/(n>4?3:2))*20-33,n<3?.5:n>4?.29:.38,()=>part(ch)));
   if(done)checkMark(30,-36,12)
  }else if(k==='P'&&s.item)local(0,-20,.8,()=>drawItem(s.item));
  else if((k==='T'||k==='F')&&s.item&&!fault){
   local(-5,-6,.54,()=>fin&&k==='T'?device(s.item.r):drawItem(s.item));
   if(fin)checkMark(-8,-36,16);else meter(-56,s.progress,'#ffdd31')
  }else if(k==='X'){
   local(0,-18,.91,()=>part('X'))
  }
  if(job&&(!job.rescue||k==='K'))meter(-52,1-job.left/job.duration,'#7dfa8d');
  const isReady=done||fin||isBench(s)&&held(s)==='U',bg=fault||held(s)==='Z'||k==='X'?'#bc1f17':k==='E'?'#ae1424':k==='K'?'#805010':isReady?'#008459':isBench(s)?'#006352':k==='D'?'#104eae':'#122e51';
  const mobile=portrait||view.z<.72,size=mobile?(lang==='ja'?23:20):18;
  const width=Math.min(k==='E'?107:97,Math.max(62,label.length*(lang==='ja'?size*.92:size*.57)+12));
  // Raise labels that would otherwise cover a worker's face one row below.
  const lift=game.crew.some(p=>{
   const [px,py]=xy(p);return Math.abs(px-x)<62&&py-y>39&&py-y<117
  });
  const top=lift?-98:16;
  box(-width/2,top,width,size+7,8,bg,isReady?'#a1ff7b':'#e0f4ff',1.8);
  c.font='900 '+size+'px Sky, sans-serif';c.textBaseline='middle';c.textAlign='center';c.fillStyle=light;c.fillText(label,0,top+2+size/2,width-7)
 })
}
function highlight(s,col,n=0){
 const [x,y]=xy(s);local(x,y-7,1,()=>{
  box(-51-n,-52-n,102+n*2,106+n*2,15,null,'#0c385baf',7);box(-51-n,-52-n,102+n*2,106+n*2,15,null,col,4)
 })
}
// Slow movement behind the workshop keeps the walk grid and silhouettes clear.
function skyline(){
 const {w,h}=view,z=district(),progress=game.sent/target(level,0);
 const t=tm+level*3.1;
 if(z===1){
  for(let j=0;j<6;j++){
   const phase=t*5+j*150;
   local((t*43+j*31+120)%(w+200)-90,h*(.2+.044*j)+Math.sin(t+j)*14,.7+j*.04,()=>{
    const flap=Math.sin(phase)*7;
    line('#27567b',5,-15,flap,-6,-3,0,2,7,-3,15,flap);line('#fffdf1',3.6,-15,flap-2,-6,-5,0,0,7,-5,15,flap-2)
   })
  }
 }
 if(z===2){
  for(let j=0;j<14;j++){
   const phase=(t*.27+j/14)%1;
   local(w*(.126+phase*.065)+Math.sin(j*28)*12,h*(.56-.49*phase),1,()=>oval(0,0,6+phase*24,6+phase*20,'rgba(255,228,199,'+(.45*(1-phase))+')'))
  }
  for(let i=0;i<24;i++){
   const p=(i*.631+t*.05)%1;
   local((i*.732*w+t*22)%(w+60)-30,h*p+8*Math.cos(t+i),.48+(i%5)*.13,()=>oval(0,0,7,4,i%2?'#ffd291':'#ffa498'),i+tm*2)
  }
 }
 if(z===3){
  for(let j=0;j<58;j++){
   const phase=t*2+j*.74;
   const x=w*((.618*j)%1),y=h*((.294*j+t*.006)%1);
   sparkle(x,y,2.3+Math.sin(phase)*1.8,j%3?'#c5feff':'#ffb4f9')
  }
  const q=(t*.2)%1;
  for(let i=0;i<2;i++){
   const x=w*(1.3-1.9*q+i*.1),y=h*(q*.83-.08)+i*16;
   line('#4af1ff7a',2,x,y,x+174,y-56);line('#e2ffffd6',3,x,y,x+38,y-12);
   sparkle(x,y,5,white)
  }
 }
 if(!z)return;
 const left=z===1?-.1:1.05,px=w*left+Math.sin(t*.22)*w*.25;
 local(px,h*.69+Math.sin(t*.6)*47,1.18,()=>{
  // A supply zeppelin with suspended cargo, navigation lights and propeller.
  line(navy,4,-19,0,-13,30,13,30,20,0);
  box(-17,19,34,16,4,'#ed9931',deep,3);box(-7,19,8,16,2,metal);
  shape('M-32 -4L-53 -23H-63L-60 12H-40Z','#d95146',navy,2.5);
  oval(0,0,49,23,grad(-23,21,'#fffce0','#fdeeba','#be793a'),navy,2);
  box(-46,-4,93,10,4,game.cfg.color);oval(4,-13,23,4,'#fff9d1');
  for(let j=-2;j<=2;j++)oval(j*10,1,3,3,'#94efff',navy,1);
  line('#164876',4,-55,1,-47,1);oval(-55,0,3,Math.abs(Math.sin(t*16))*14+.2,metal,deep,1.5);
  if(Math.sin(t*5)>0)oval(49,1,3,3,'#ff6341');
  if(progress>=1)sparkle(2,-23,6+Math.sin(t*3)*2)
 },Math.sin(t)*.056,z===1?1.18:-1.18,1.18)
}
function turbines(){
 const {w,h,width,height}=view;
 for(const i of [-1,1])for(const j of [-1,1]){
  const x=w/2+i*(width/2-66),y=h/2+(j===1?height/2-(portrait?125:108):-height/2+(portrait?86:90));
  local(x,y,1,()=>{
   oval(0,0,30,30,'#0b375ab0');
   for(let k=0;k<5;k++)local(0,0,1,()=>shape('M0 0Q-17 -20 0 -27Q9 -26 6 -18Z','#a5deec','#356ba2',1.2),k*tau/5+tm*4*i);
   oval(0,0,6,6,gold,navy,1.3)
  },0,.784)
 }
}

// Animated arcs, embers and foam follow the same projection as the 3D stations.
function emergencyFX(){
 const g=game,a=g.alert;
 if(g.recovery){
  const r=g.recovery,[x,y]=xy(r.s),u=r.left/1.15;
  local(x,y-26,1,()=>{
   c.globalAlpha=Math.min(1,u*2);
   oval(0,0,45+30*(1-u),32+20*(1-u),null,'#85ffcf',4*u);
   if(r.kind==='S')for(let i=0;i<12;i++)oval(Math.sin(i*17)*26,-(1-u)*48+i*1.4,10*u,9*u,'#ecffffcf');
   checkMark(0,-43,16*u+5)
  })
 }
 if(!a)return;
 const [x,y]=xy(a.at),age=a.age,fire=a.kind==='S',jam=a.kind==='J';
 const progress=a.worker?1-a.worker.job.left/a.worker.job.duration:0;
 const pulse=.5+.5*Math.cos(age*5);
 local(x,y-8,1,()=>{
  const halo=c.createRadialGradient(0,-13,6,0,-13,82);
  halo.addColorStop(0,fire?'#ff5b167a':'#ffb8005c');halo.addColorStop(1,'rgba(255,105,26,0)');
  oval(0,-14,81,81,halo);
  box(-51,-54,102,103,13,null,'#9c1d1a',7);box(-51,-54,102,103,13,null,fire?'#ff6930':'#ffe04a',3+pulse*2);
  if(a.phase==='warn'&&!jam){
   for(let i=0;i<11;i++){
    const u=(age*2.7+i*.725)%1,angle=i*2.4,rad=34+(i%3)*11;
    const X=Math.cos(angle)*u*rad,Y=-21-Math.abs(Math.sin(angle))*u*64+u*u*48;
    line('#ff9d13',5,X,Y,X*.72,Y*.83-5);line('#ffffcc',2.4,X,Y,X*.72,Y*.83-5);
    sparkle(X,Y,6*(1-u),'#fffbee')
   }
   for(let i=-1;i<=1;i+=2)local(i*20,-46,1,()=>shape('M4 -18L-11 0H-3L-7 14L10 -5H2Z','#fff979','#e95400',2),Math.sin(age*22+i)*.37)
  }else if(fire){
   for(let j=0;j<6;j++){
    const q=(age*.75+j/6)%1;
    c.globalAlpha=(1-q)*.56*(1-progress);
    oval((Math.sin(j*9+age*3)*11)+q*13,-54-60*q,9+12*q,11+9*q,'#343745')
   }
   c.globalAlpha=1;
   const sx=1-progress*.86;
   for(let i=0;i<12;i++){
    const q=(age*1.15+i*.39)%1;
    oval(Math.sin(i*13+q*1.5)*36,(-24-85*q)*sx,2.1*(1-q),5*(1-q),'#ffe987')
   }
   for(const j of [-1,1,0]){
    const size=(j?.69:1)*sx;
    local(j*19,-4,1,()=>{
     shape('M0 8C-23 5 -31 -17 -19 -50C-14 -38 -11 -39 -10 -33Q5 -52 -5 -84C18 -70 18 -47 17 -38Q21 -39 22 -52C40 -13 19 6 0 8Z',grad(-82,4,'#ffcf28','#ff6617','#e62613'),'#c52c0e',2.2);
     shape('M0 6Q-24 -2 -12 -32L-6 -24Q4 -40 1 -55C14 -48 30 -7 0 6Z','#ffce31');
     shape('M-2 5Q-16 -4 1 -27Q18 -2 -2 5Z','#fff7a2')
    },Math.sin(age*7+j*4)*.13,size*(.95+.13*Math.sin(age*12+j*3)),size)
   }
  }else if(jam){
   for(const j of [-1,1])local(j*19,-18,1,()=>{
    box(-17,-17,34,30,4,'#f79236',deep,2.6);
    box(-5,-16,10,28,1,'#ffdf78');line('#ad4c15',2,-13,0,13,0);
    line('#fffbd2',3,-12,6,-7,6)
   },j*(.42+.05*Math.sin(age*10)))
  }else{
   box(-32,-49,56,30,4,'#101829',navy,2);
   local(-5,-33,.78,()=>shape('M4 -16L-10 3H-2L-6 17L11 -3H3Z',gold));
   line('#ff4f38',4,-21,-45,11,-21)
  }
  if(!a.worker){
   local(37,-54-4*pulse,1,()=>{oval(0,0,15,15,'#dc231a',white,2);txt('!',0,-1,22,white)})
  }
 });
 if(a.worker){
  const p=a.worker,b=crewPosition(p);
  if(fire){
   const X=b.x+(b.x<x?20:-20),Y=b.y-36;
   line('#e9faff',4,X,Y,x,y-23);
   for(let i=0;i<36;i++){
    const q=(age*2.6+i*.618)%1,f=Math.sin(i*23.46),R=2+q*8;
    oval(X+(x-X)*q+f*q*19,Y+(y-23-Y)*q+Math.cos(i*2)*q*21-8*Math.sin(q*Math.PI),R,R*.86,i%2?'#ffffffdf':'#b2ebffeb')
   }
  }
  local(x,y,1,()=>meter(-72,progress,'#87ffff'))
 }
}

function benchTip(s){
 const [x,y]=xy(s),undo=shiftHeld(),match=!!ticket(s.items,s);
 const title=undo?t('最後の部品を外す','Remove last part'):
  match?t('クリックで組立 ','Click to build ')+s.k:t('このままだと不良品！','Will make a defect');
 const detail=undo?t('Shift＋クリック','Shift + click'):t('Shift＋クリックで外す','Shift + click to undo');
 const scale=clamp(1/view.z,.88,1.55),w=188,h=54;
 const cx=clamp(x,w*scale/2+5,view.w-w*scale/2-5);
 // Prefer the side clear of workers, their carried parts and raised labels.
 const top=y-65-h*scale,bottom=y+55;
 const occupied=game.crew.some(p=>{
  const worker=crewPosition(p);
  return Math.abs(worker.x-cx)<w*scale/2+42&&worker.y>top&&worker.y-100<y-65
 });
 const cy=top<4||(occupied&&bottom+h*scale+4<view.h)?bottom:top;
 local(cx,cy,scale,()=>{
  const fill=undo?'#174697':match?'#075243':'#932c20',edge=undo?'#9cddff':match?'#a1ff7b':'#ffcf55';
  box(-w/2,0,w,h,12,fill,edge,2.5);
  txt(title,0,17,16,light,null,0,900);
  txt(detail,0,37,13,'#fff2b3')
 })
}
function painter(){
 if(!view||!game)return;
 const g=game,colors=['#f15721','#006dee'],active=g.crew[g.active],goal=suggest(active);
 for(const p of g.crew){
  const rot=!p.acted?0:Math.atan2(portrait?-p.dy:p.dx,portrait?p.dx:p.dy);
  const diff=rot-(p.yaw||0);
  p.yaw=(p.yaw||0)+Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-20*frameTime))
 }
 if(!base){nextBackdrop=0;base=document.createElement('canvas');base.width=ground.width;base.height=ground.height;setupCtx(base);deckBase()}
 const [dx,dy]=xy(all('D')[0]),f=g.flights.at(-1),k=f?Math.min(1,f.age/2.2):0;
 const botPos=[dx+(portrait?21:65)+k*k*(view.w-dx+100),dy-62+Math.sin(tm*4)*3-32*Math.sin(Math.PI*k)];
 const eco=lightRoom();
 // Keep the decorative layer independent of worker and input animation.
 if(!eco||tm>=nextBackdrop){
  setupCtx(ground);c.clearRect(0,0,view.w,view.h);skyline();c.drawImage(base,0,0,view.w,view.h);
  if(sprites[portrait?'tall':'deck'])turbines();
  nextBackdrop=tm+(lowResolution?.20:.10)
 }
 if(eco){setupCtx(field);c.clearRect(0,0,view.w,view.h)}
 for(const p of g.crew){
  const b=crewPosition(p);
  if(p.tasks.length&&p.route.length)local(0,0,1,()=>{c.setLineDash([5,11]);line(colors[p.id],5,...xy(p),...p.route.flatMap(q=>xy(q)))});
  softShadow(b.x+5,b.y-2,48,26,.58);
  oval(b.x,b.y,30,13,null,'#fff',7);oval(b.x,b.y,30,13,null,colors[p.id],4);
 }
 useLive=!!liveRenderer&&(net.active()?!!prefs.onlineLive:!prefs.low);
 if(useLive)try{liveRenderer(g,view,xy,crewPosition,botPos,tm)}catch{useLive=false;liveRenderer=null;fallbackRoom()}
 if(models.hidden===useLive)models.hidden=!useLive;
 if(!eco){setupCtx(field);c.clearRect(0,0,view.w,view.h)}
 if(!useLive){
  const objects=[...g.stations,...g.crew].sort((a,b)=>xy(a)[1]-xy(b)[1]);
  for(const s of objects){
   if(!s.k){drawWorker(s,crewPosition(s));continue}
   const [x,y]=xy(s);
   if(!sprites.machines){local(x,y,1,()=>station(s));continue}
   sprite(s.k==='K'?23:'LRIMSCABTDXWFPE'.indexOf(s.k),x,y-7-s.pulse*14);
   if(s.k==='E'&&!bottleOwner())sprite(22,x,y-45+Math.sin(tm*3)*2,.96);
   if(parts.includes(s.k)){softShadow(x,y-17,35,19,.59);sprite(15+parts.indexOf(s.k),x,y-38+Math.sin(tm*3+s.x)*3,1.02)}
  }
  if(sprites.machines)sprite(21,...botPos,.82);else courier(...botPos,.72,false)
 }
 if(f&&k<1){box(botPos[0]-12,botPos[1]+12,24,17,3,orange,navy,1.6);box(botPos[0]-4,botPos[1]+12,8,17,1,gold)}
 if(hover)highlight(hover,'#fff');
 for(const p of g.crew)if(!p.tasks.length&&!p.job&&!p.pointer){
  const s=closest(p);if(s)highlight(s,colors[p.id],-3)
 }
 const urgent=faultGoal(active);
 const scrap=g.crew.some(p=>held(p)==='Z');
 if(scrap)highlight(all('X')[0],'#ff6243',2+Math.sin(tm*6)*2);
 const point=urgent||(guide||held(active)==='Z')&&goal.s&&!active.tasks.length;
 if(point)highlight(goal.s,urgent?'#ffee55':gold,1);
 for(const s of g.stations)benchDecor(s,...xy(s));
 emergencyFX();
 if(point){
  const [x,y]=xy(goal.s);local(x,y-(urgent?90:60)+Math.sin(tm*5)*4,urgent?1.18:.92,()=>{
   shape('M-10 -23H10V-13H18L0 3L-18 -13H-10Z',gold,deep,3.3);line('#fff9bd',3,-5,-19,5,-19)
  })
 }
 for(const p of g.crew){
  const {x,y,jump}=crewPosition(p),col=colors[p.id];
  if(p===bottleOwner()&&!useLive){
   if(sprites.machines)sprite(22,x-23,y-jump-27,.76);else local(x-23,y-jump-32,.76,()=>part('E'))
  }
  if(p.item)local(x+21,y-jump-21,.64,()=>{oval(0,0,35,29,'#ffffffdf',navy,2);drawItem(p.item)});
  if(players===2)local(x+31,y-73,1,()=>{box(-17,-13,34,25,8,col,light,2);txt((p.id+1)+'P',0,-2,17,light)});
  const seen=new Set();
  p.tasks.forEach((s,i)=>{
   if(seen.has(s))return;seen.add(s);
   const [X,Y]=xy(s);oval(X+(p.id?32:-32),Y-35,13,13,col,light,2);txt(i+1,X+(p.id?32:-32),Y-36,16,light)
  })
 }
 for(const e of g.particles){const [x,y]=xy(e);c.globalAlpha=Math.min(1,e.life*4);sparkle(x+e.dx*(.6-e.life),y-e.z+e.dy*(.6-e.life),e.size*1.7,e.col);c.globalAlpha=1}
 if(f&&k<.76){c.globalAlpha=Math.min(1,(.76-k)*4);txt('+'+f.points,dx-44,dy-37-53*k,29,'#ffef44',deep,6);c.globalAlpha=1}
 if(canClickBuild(active,hover))benchTip(hover);
 hud(goal);
 if(!eco||tm>=nextLandmark){landmark();nextLandmark=tm+.12}
}
function hit(e){
 const b=field.getBoundingClientRect(),u=(e.clientX-b.left)*view.w/b.width,v=(e.clientY-b.top)*view.h/b.height;
 const [x,y]=world(Math.round((u-view.ox)/100),Math.round((v-view.oy)/view.dy));
 const possible=game.stations.map(s=>{const [sx,sy]=xy(s);return [s,Math.max(Math.abs(sx-u)/53,Math.abs(sy-5-v)/51)]}).sort((a,b)=>a[1]-b[1]);
 if(possible[0][1]<(e.pointerType==='touch'?1.16:1))return possible[0][0];
 if(x<0||x>10||y<0||y>6)return null;
 return cell(x,y)||{x,y}
}
// The destination in the HUD wakes up as soon as the first delivery arrives.
function landmark(){
 const old=c,g=game,active=g.sent>0;
 c=$('#island').getContext('2d');c.setTransform(2,0,0,2,106,104);c.clearRect(-53,-52,105,80);c.lineJoin=c.lineCap='round';
 local(0,Math.sin(tm*2)*1.3,1,()=>{
  shape('M-36 -1L-22 15L-6 17L4 24L20 14L24 8L34 -1Z','#617aa3',deep,2);
  oval(0,-1,36,8,active?'#6bd973':'#88a3b1',deep,2);
  for(let j of [-1,1]){oval(j*21,-7,8,8,active?'#13a578':'#66888f');oval(j*16,-5,6,6,active?'#95da55':'#a6bbc0')}
  if(district()===2){
   line('#d6d6c8',3,-34,-6,34,-6);
   local(active?Math.sin(tm*1.5)*13:0,-16,1,()=>{
    box(-20,-17,17,22,2,red,navy,2);box(-17,-14,10,9,1,active?gold:navy);
    box(-4,-10,24,15,4,'#3262ad',navy,2);box(9,-19,7,10,1,deep);
    for(let i=-1;i<=1;i++)oval(i*14,6,5,5,deep,metal,1.5);
    if(active)for(let i=0;i<3;i++){const q=(tm+i/3)%1;oval(12-13*q,-22-q*10,2+4*q,2+4*q,'rgba(255,255,240,'+(1-q)+')')}
   })
  }else if(district()===3){
   for(let i=-1;i<=1;i++){
    const x=i*17,h=i===0?40:24;
    box(x-7,-h,14,h,4,'#6149a4',navy,2);
    for(let j=0;j<h/9;j++)box(x-5,-h+4+j*8,10,4,1,active&&j<game.sent?ice:navy)
   }
   if(active)local(0,-21,1,()=>shape('M3 -21L-12 2H-2L-7 18L13 -6H4Z',gold,deep,1.5))
  }else if(level%6===0){
   shape('M-11 0L-6 -28H6L11 0Z',white,deep,1.8);shape('M-8 -16H8L9 -9H-9Z',red);
   box(-7,-35,14,10,2,active?'#fff68a':navy,deep,1.5);shape('M-12 -34L0 -44L12 -34Z',red,deep,1.6);
   if(active)local(0,-30,1,()=>shape('M0 0L44 -9V9Z','#ffe966bb'),.24*Math.sin(tm*3),Math.sin(tm*3),1)
  }else if(level%6===1){
   line(white,5,0,-1,0,-26);
   for(let j=0;j<3;j++)local(0,-27,1,()=>shape('M0 0L-3 -9L0 -22L3 -9Z',white,navy,1),tau*j/3+(active?tm*2.8:0));
   oval(0,-27,4,4,red)
  }else if(level%6===2){
   line(white,3,-10,0,0,-35,10,0);line(red,3,5,-14,-7,-8,8,-8,-4,-15,4,-15);
   oval(0,-35,4,4,active?gold:red);
   if(active)for(let j=0;j<2;j++){c.globalAlpha=1-(tm+j)%2/2;oval(0,-35,7+(tm+j)%2*12,6+(tm+j)%2*8,null,ice,2);c.globalAlpha=1}
  }else if(level%6===3){
   local(active?Math.sin(tm*2)*13:0,active?-29:-15,1,()=>{box(-12,2,22,12,4,orange);oval(0,0,27,12,'#fff4d4',navy,2);line(blue,4,-20,0,19,0);box(-29,-9,9,12,2,red)})
  }else if(level%6===4){
   box(-19,-18,38,18,5,white);oval(0,-18,19,13,'#80b9ed',navy,2);local(0,-23,1,()=>{box(-5,-5,30,12,3,white,navy,2);box(22,-7,6,16,2,'#37aafa')},active?-.7+Math.sin(tm*2)*.22:-.1)
  }else for(let i=-1;i<=1;i++){
   const h=i===0?40:24;box(i*17-8,-h,16,h,3,i?'#97bfe5':'#ecfafb',navy,2);
   for(let j=0;j<h/10;j++)box(i*17-5,-h+3+j*9,10,5,1,active?gold:navy)
  }
  if(active)for(let j=0;j<4;j++)sparkle(35*Math.sin(j*8),-22+12*Math.cos(j*7),3+Math.sin(tm*4+j)*2,gold)
 });
 c=old
}
