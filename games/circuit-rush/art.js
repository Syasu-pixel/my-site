"use strict";
// Denki Control crew and drawing primitives.
let c,tm=0;
const ink='#63372c',white='#fffcef',navy='#153b55',aqua='#137d86',tau=2*Math.PI;
function local(x,y,scale,fn,rot=0,sy=scale){c.save();c.translate(x,y);c.rotate(rot);c.scale(scale,sy);fn();c.restore()}
function paint(fill,line,w=2.6){
 if(fill){c.fillStyle=fill;c.fill()}
 if(line){c.strokeStyle=line;c.lineWidth=w;c.stroke()}
}
function box(x,y,w,h,r,f,l,sw){c.beginPath();c.roundRect(x,y,w,h,r);paint(f,l,sw)}
function oval(x,y,w,h,f,l,sw){c.beginPath();c.ellipse(x,y,w,h,0,0,tau);paint(f,l,sw)}
function line(col,w,...p){c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);paint(null,col,w)}
function shape(d,f,l,w=2.5){
 const p=new Path2D(d);if(f){c.fillStyle=f;c.fill(p)}
 if(l){c.strokeStyle=l;c.lineWidth=w;c.stroke(p)}
}
function grad(top,bot,...colors){const g=c.createLinearGradient(0,top,0,bot);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function txt(str,x,y,size,color,stroke,w=4,weight=700){
 c.textAlign='center';c.textBaseline='middle';c.font=weight+' '+size+'px Sky, "Hiragino Maru Gothic ProN", "Yu Gothic", sans-serif';
 if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.strokeText(str,x,y)}
 c.fillStyle=color;c.fillText(str,x,y)
}
function sparkle(x,y,s,col='#fff'){
 local(x,y,s,()=>shape('M0 -1Q.13 -.13 .8 0Q.13 .13 0 1Q-.13 .13 -.8 0Q-.13 -.13 0 -1',col))
}
function star(x,y,r,f,l,w){
 c.beginPath();for(let j=0;j<10;j++){const a=j*Math.PI/5,r1=j%2?r*.55:r;c.lineTo(x+Math.sin(a)*r1,y-Math.cos(a)*r1)}c.closePath();paint(f,l,w)
}
function worker(p){
 const girl=p.look,hair=girl?'#734631':'#613b2b',dark='#422c29',skin='#ffdebc',color=girl?'#1574c3':'#ee5331',coat=girl?'#f5fbff':'#4297e8';
 const run=p.moving?Math.sin(p.step):0,bounce=3*Math.abs(run)+1.25*Math.sin(tm*3+p.id);
 for(let j of [-1,1])oval(j*(9+run*3),-3+j*run*4,8,5.5,'#434454','#233040',2);
 local(0,-bounce-(p.hop?Math.sin(p.hop/.23*Math.PI)*6:0),1,()=>{
  if(girl)box(-28,-54,56,38,14,hair,dark);
  box(-16,-35,32,29,9,coat,navy);box(-13,-29,26,21,4,color,navy,2);
  shape('M0 -26L-6 -17H-1L-3 -11L6 -20H1L4 -26Z','#ffe94b');
  local(0,-47,1,()=>{
   oval(0,-1,28,26,hair,dark);
   for(const j of [-1,1])oval(j*24,6,5,6,skin,dark,2);
   local(p.dx*3,1+p.dy*2,1,()=>{
    oval(0,1,23.5,20,grad(-18,20,'#ffd79b','#ffedd6'),dark,2.3);
    shape('M-25 9Q-30 -21 -8 -24Q22 -28 25 -8L24 8L18 -7L9 -14Q9 -6 -3 -3L1 -13Q-8 -4 -16 -3L-15 -11Z',hair,dark,2.2);
    for(let j of [-1,1]){
     if(girl)line(dark,2,j*13,2,j*15,-.5);
     if((tm+p.id*.42)%4<.13||game?.hearts>0)shape('M'+(j*10-4)+' 5q4 -7 8 0',null,dark,3);
     else{oval(j*10,3.5,3.8,5.5,'#412b25');oval(j*10-1,1.5,1.5,1.9,'#fff');oval(j*10+.6,6,1.7,1.2,'#b97737')}
     oval(j*16,10,3.5,1.7,'#ff9c79')
    }
    shape('M-4 11Q0 12 5 10Q1 20 -4 11Z','#ee6a4b',dark,1.6)
   });
   const shell=girl?['#d9f7ff','#83c2ff','#458de3']:['#fff','#f6fbff','#c3dbe7'];
   shape('M-29 -9Q-29 -38 1 -38Q27 -38 29 -9Z',grad(-38,-9,...shell),navy,2.5);
   shape('M-11 -14Q-12 -36 -4 -37M12 -13Q12 -34 6 -37',null,shell[2],2);
   shape('M-32 -9Q0 -19 32 -9L33 -4Q32 -2 27 -3Q0 -10 -26 -3Q-34 0 -32 -9Z',shell[1],navy,2.4);
   local(p.dx*4,-23,.74,()=>shape('M0 -10L-8 2L-1 2L-4 10L8 -2L2 -2L6 -10Z',girl?'#fff':'#1272c7'));
   oval(-16,-26,3.5,2.2,'#ffffffbb')
  },.045*run);
  for(let j of [-1,1]){
   const y=-16+(p.job?Math.sin(tm*31)*6:run*4*j);
   oval(j*17,y-4,7,8,coat,navy,2);oval(j*(p.item?15:19),y,6.7,6.5,white,dark,2);
  }
  if(p.item)local(0,-13,.66,()=>{drawItem(p.item)});
 },run*.055)
}
// Component bins, boards, finished products, and the sky-port courier.
const tint={E:'#ec3d32',K:'#ffcb31',L:'#fc524c',R:'#ffae29',M:'#23adec',I:'#7b77df',S:'#e85ba1',C:'#ff8338',A:'#049b88',B:'#049b88',D:'#1773d2',T:'#16a4bd',F:'#8751bf',W:'#e87520',X:'#697b94',P:'#587da0'};
const deep='#112f56',metal='#cdedf8',light='#fbfffb',gold='#ffcd24',teal='#059287';
function checkMark(x,y,r=13){
 oval(x,y,r,r,'#17b469',light,2.6);line('white',r*.25,x-r*.47,y,x-r*.1,y+r*.35,x+r*.5,y-r*.4)
}
function pcb(y=0){
 local(0,y,1,()=>{
  box(-33,-21,66,47,6,'#056a54',deep,3);box(-33,-25,66,46,6,grad(-25,21,'#39d196','#05926e'),deep,2.5);
  for(let j of [-1,1]){
   line('#a8f693',2,30*j,-6,21*j,-6,12*j,4,8*j,4);
   line('#b4fa96',2,23*j,16,23*j,10,11*j,10);
   line('#fbdb70',2,15*j,-21,15*j,-13,5*j,-13);
   for(let k of [-18,14])oval(27*j,k,2.6,2.6,gold,navy,1.3)
  }
  for(let j=-3;j<4;j++)box(j*4-1,15,2.6,5,1,gold)
 })
}
function part(ch){
 if(ch==='Z'){
  local(-3,-2,.91,()=>{
   box(-31,-23,62,46,6,'#506278',deep,3);
   for(const i of [-1,1]){
    line('#ebc15a',3,i*27,-13,i*16,-13,i*8,-5);
    line('#ebc15a',3,i*27,11,i*17,11,i*9,3);
    oval(i*26,-13,3,3,'#fff6b2')
   }
   shape('M-12 -23L-5 -10L-10 -7L0 5L-6 -8L-1 -11L-6 -23Z',navy)
  },-.18);
  oval(8,4,22,22,'#da241f',deep,4);oval(8,4,21,21,null,'white',3);
  line('white',7,-1,-5,17,13);line('white',7,17,-5,-1,13)
 }else if(ch==='X'){
  box(-10,-30,20,11,4,deep,'#ffdfc9',3);
  shape('M-21 -15L-17 21Q-16 25 -11 25H11Q16 25 17 21L21 -15Z',grad(-16,25,'#ff876b','#eb3927','#ba2239'),deep,3.5);
  box(-25,-22,50,9,3,'#ffd5a1',deep,3);
  for(const x of [-9,0,9])line('#fff6df',3.2,x,-6,x*.85,15)
 }else if(ch==='E'){
  line('#192d45',5,-10,-24,-20,-19,-24,4);
  box(-29,0,10,11,2,deep);box(-5,-25,11,10,3,metal,deep,2);
  box(-12,-31,30,6,2,deep);line(red,4,-3,-31,14,-35);
  box(-15,-19,30,48,12,grad(-19,29,'#ff9381','#f52b25','#b90b24'),deep,2.4);
  box(-14,-3,28,18,2,white);line(red,4,-6,6,6,6);line(red,4,0,0,0,12);
  line(white,2,-9,-11,-9,-6)
 }else if(ch==='K'){
  box(-26,-25,52,48,8,'#ffcc48',deep,3);
  box(-20,-19,40,37,5,deep);shape('M3 -17L-10 2H-3L-6 16L11 -4H4Z',gold)
 }else if(ch==='L'){
  for(const j of [-1,1]){line(deep,7,j*7,0,j*7,20+j*3);line('#e0f7ff',3,j*7,0,j*7,20+j*3)}
  shape('M-17 5V-10C-17 -34 17 -34 17 -10V5Z',grad(-27,4,'#ffba91','#ff3935','#ce1233'),'#802440',3);
  box(-21,2,42,9,4,'#ff4543','#802440',3);oval(-7,-14,4,6,'#fff8dd');
  line('#ff9984',2,-16,5,10,5)
 }else if(ch==='R'){
  local(0,0,1,()=>{
   line(navy,7,-34,0,34,0);line('#f4fbff',3,-34,0,34,0);
   shape('M-24 -7Q-21 -18 -11 -12L10 -12Q21 -17 24 -7V7Q21 17 10 12L-11 12Q-21 17 -24 7Z',grad(-13,13,'#fff9df','#efc88e','#bc733f'),ink,3);
   ['#88432b','#252335','#ea3c1c','#a37310'].forEach((q,i)=>line(q,5,-15+i*10,-10,-15+i*10,10));line('#ffffff96',3,-19,-7,18,-7)
  },-.43)
 }else if(ch==='I'||ch==='i'){
  for(let i=-2;i<=2;i++)for(let j of [-1,1]){
   box(i*9-2.5,j*23-6,5,12,1,metal,deep,1.8);
   box(j*24-5,i*8-2,10,5,1,metal,deep,1.8)
  }
  box(-23,-22,46,45,5,grad(-23,23,'#627c96','#16314c'),deep,3);
  oval(-16,-15,2.6,2.6,'#fff');txt('IC',0,0,22,ch==='I'?light:'#71ffba');
  if(ch==='i')checkMark(20,15)
 }else if(ch==='C'||ch==='c'){
  if(ch==='C'){
   for(let i=0;i<3;i++){oval(0,9-7*i,24,13,null,'#72361e',12);oval(0,9-7*i,24,13,null,'#ff7924',7);oval(0,7-7*i,24,13,null,'#ffd058',2)}
   box(-6,4,13,23,3,'#2c5682',deep);line(ink,10,14,-17,30,-23);line('#ff843a',5,14,-17,30,-23)
  }else local(0,0,1,()=>{line(deep,14,-19,0,19,0);line('#fc6a20',9,-19,0,19,0);for(const j of [-1,1]){box(j*20-5,-7,10,14,2,'#339ee5',deep,2);oval(j*29,0,7,7,metal,deep);oval(j*29,0,3,3,deep)}},-.52)
 }else if(ch==='M'){
  local(0,0,1,()=>{
   box(-27,-19,45,38,12,grad(-20,17,'#d9f7ff','#51bdef','#1770ba'),deep,3);
   for(let i=0;i<3;i++)line(navy,3,-20+i*6,-8,-20+i*6,8);
   oval(14,0,11,19,metal,deep,3);oval(15,0,6,11,navy);
   box(13,-4,20,8,3,'#fef8d1',deep,2);line(ink,3,-26,-5,-32,-5,-32,-14)
  },-.45)
 }else if(ch==='S'){
  box(-26,-21,52,43,8,grad(-21,21,'#ff99c1','#c72e7a'),deep,3);
  oval(0,0,19,19,'#95c3db',deep,2);oval(0,0,14,14,'#163154');oval(1,-1,9,9,'#2c8aee');oval(-3,-6,4,4,'white');oval(5,6,2,2,'#5affff');oval(20,-15,3,3,gold)
 }
}
function board(items){
 pcb(2);const n=items.length;
 [...items].forEach((ch,i)=>local(n<3?(i-(n-1)/2)*26:n>4?i%3*21-21:i%2*27-14,n<3?-3:Math.floor(i/(n>4?3:2))*20-11,n<3?.49:n>4?.27:.36,()=>part(ch)))
}
function device(r){
 if(!r)return;
 if(r.length===1){part(r);return}
 if(/^(R+|C+)$/.test(r)){
  for(let j=0;j<r.length;j++)local(0,(j-(r.length-1)/2)*19,.78,()=>part(r[0]),.43);return
 }
 const seed=[...r].reduce((n,ch)=>n*7+parts.indexOf(ch)+1,0);
 const dye=['#e04038','#ed8024','#1473c4','#993ee4','#1e938d','#ad3060','#4d62c9'][seed%7];
 if(r.length===6){
  for(let j=0;j<6;j++)local(0,0,1,()=>box(-7,-34,14,16,3,metal,deep,2),j*tau/6);
  oval(0,0,28,28,dye,navy,3);oval(0,0,22,22,deep,white,2);
  local(0,0,1,()=>shape('M0 -18L6 -6L17 0L6 6L0 18L-6 6L-17 0L-6 -6Z',ice),tm*.7);
  oval(0,0,6,6,white);return
 }
 const face=({LR:0,LLR:0,LC:0,MC:1,CS:2,IS:3,IL:3,IM:4,SLC:0,IMC:4,SIC:2,ILR:0,IMS:2,MILR:5,SLIR:2,MCSI:5})[r]??(r.length===5?6:r.length>=4?'MIS'.includes(r[0])?3:5:r.includes('L')?0:r[0]==='S'?2:r.includes('M')?1:r.includes('I')?3:4);
 const col=dye;
 if(face===0){
  const count=r.split('L').length>2?2:1;
  for(let i=0;i<count;i++)local(count===1?0:i*32-16,count===1?0:5,count===1?1:.73,()=>{
   shape('M-20 9V-8Q-20 -28 0 -28Q20 -28 20 -8V9Z',grad(-28,9,'#fff2a8',r==='LC'?'#22e8d7':col,r==='SLC'?'#175be7':'#61243c'),deep,3);
   line('#fffebb',4,-8,-14,-8,-7);box(-23,6,46,17,5,'#53809e',deep,3);line(light,3,-18,10,16,10);
   for(let j=-1;j<=1;j++)oval(j*10,17,2,2,deep)
  })
 }else{
  box(-29,-20,58,47,7,'#144575',deep,3);box(-29,-26,58,46,7,grad(-28,22,metal,col,col),deep,3);
  for(const x of [-23,23])for(const y of [-20,14])oval(x,y,2,2,light);
  if(face===1||face===2){
   oval(0,-3,19,19,deep,'#eafaff',2);
   if(face===1){
    for(let i=0;i<4;i++)local(0,-3,1,()=>shape('M0 0Q-17 -9 -6 -16Q2 -19 0 0Z','#80faff'),Math.PI*.5*i+tm*3);
    oval(0,-3,5,5,gold);
   }else {oval(0,-3,14,14,'#2d78ad');line('#5cfff5',2,0,10,0,-16,-.1,-3,13,-3,-13,-3);line('#87ff74',3,0,-3,10,-13);oval(-6,-8,3,3,'#a2ff75')}
  }else if(face===3){line(deep,4,-17,-24,-26,-35);box(-19,-16,38,17,2,deep);line('#86ffe7',2,-15,-6,-10,-6,-6,-13,1,-3,7,-9,15,-9);for(let x=-1;x<2;x++)oval(x*12,9,4,4,x?gold:light,navy,1.5)}
  else if(face===4){local(0,-4,.74,()=>part('M'))}
  else if(face===6){
   box(-22,-17,44,19,3,deep);for(let j=-2;j<=2;j++)box(j*7-2,-13,4,11,1,j===2?gold:ice);
   for(let j=-1;j<=1;j++)oval(j*12,10,4,4,j?'#fffbb4':'#77ffd5',navy,1.5)
  }else {box(-19,-18,38,29,4,navy);shape('M4 -17L-10 -2H-2L-5 10L11 -6H2Z',gold)}
 }
}
function drawItem(it){
 if(it.kind==='U')board(it.r);else if(it.kind==='V'){device(it.r);checkMark(22,14,11)}else part(it.kind)
}
function courier(x,y,z,load){
 local(x,y+Math.sin(tm*5)*3,z,()=>{
  for(const j of [-1,1]){
   line(navy,5,j*17,0,j*31,-9,j*31,-17);
   oval(j*31,-17,13,3,'#fff6b1',navy,2);oval(j*31,-19,12*Math.abs(Math.sin(tm*48))+4,2,'#ffb513')
  }
  if(load){box(-16,9,32,26,4,'#f59b28',deep,2);box(-5,9,10,25,2,'#ffdf7e')}
  oval(0,0,24,19,grad(-19,19,'white','#effaff','#70b5db'),navy,2.6);box(-17,-10,34,19,9,deep);
  for(const j of [-1,1]){oval(j*7,-1,2.5,4,'#7cfff4');oval(j*22,2,4,7,'#ffb324',navy,1.8)}
  box(-5,12,10,3,1.5,'#f48617')
 })
}
