"use strict";
const field=$('#field'),sky=$('#sky');
let view,hover=null,base=null;
const pos=(x,y)=>portrait?[6-y,x]:[x,y],world=(x,y)=>portrait?[y,6-x]:[x,y];
const xy=s=>{const [x,y]=pos(s.x,s.y);return [view.ox+x*100,view.oy+y*view.dy]};
function setupCtx(cv){
 c=cv.getContext('2d');c.setTransform(cv.width/view.w,0,0,cv.height/view.h,0,0);c.lineCap=c.lineJoin='round';
}
function meter(y,n,col){
 box(-39,y,78,13,6,deep,'#fff',2);if(n>.01)box(-36,y+3,72*n,7,3,col)
}
function signal(x,y,active){
 local(x,y,1,()=>{
  box(-7,-25,14,34,4,navy,deep,1.5);
  ['#ff503c','#ffc414','#4bff8c'].forEach((col,i)=>{box(-5,-23+10*i,10,8,2,active===i?col:'#486382');if(active===i)oval(0,-19+10*i,10,9,col+'44')})
 })
}
function benchLabel(s){
 return s.run?s.k+t(' 組立中',' …'):s.item?s.k+' '+(held(s)==='Z'?t('不良','Bad'):t('完了','Done')):word(s.k)
}
function station(s){
 const k=s.k,col=tint[k],bin=parts.includes(k),busy=s.busy,ready=s.item&&s.progress===1,assembled=isBench(s)&&s.items&&ticket(s.items,s);
 const label=ready?(k==='T'?t('合格','Pass'):t('完了','Ready')):isBench(s)?benchLabel(s):word(k);
 const hi=ready||assembled,trim=hi?'#13ab6c':col;
 box(-45,-24,90,59,10,grad(-17,35,'#3173a0','#183855'),deep,3.4);
 box(-45,-28,90,58,10,'#aac9da',deep,2.5);
 box(-45,-39,90,56,10,'#eaf7f7',deep,3);
 box(-41,-35,82,48,7,bin?grad(-34,14,'#205370','#4a7991'):trim,bin?col:'#234a69',3.3);
 if(bin){
  for(const j of [-1,1]){line(col,5,j*38,5,j*38,12);line('#fff8',2,j*37,-28,j*37,-8)}
  oval(0,3,28,7,'#0f24457a');
  local(0,-13+Math.sin(tm*3+s.x)*1.8,.94,()=>part(k));
 }else if(isBench(s)){
  for(let j=-2;j<=2;j++)line('#98d9be73',1,j*14,-32,j*14,10);
  local(0,-13,.95,()=>s.item?drawItem(s.item):board(s.run?.output.r||s.items));
  if(assembled)checkMark(30,-30,12);
 }else if(k==='E'||k==='K'){
  if(k==='K'||!bottleOwner())local(0,-19,1,()=>part(k))
 }else if(k==='P'||k==='X'){
  if(k==='P'){box(-35,-29,70,35,5,'#47647a',navy,2);c.setLineDash([5,5]);box(-29,-25,58,27,5,null,'#ffffff9c',2);c.setLineDash([]);if(s.item)local(0,-15,.86,()=>drawItem(s.item))}
  else local(0,-15,.85,()=>part('X'))
 }else if(k==='D'){
  box(-32,-36,64,49,4,navy);
  for(let i=0;i<4;i++){let y=-31+((i*11+tm*(game.motor?43:9))%44);line('#89b6cf',7,-27,y,27,y);line('#e1f8ff',2,-26,y-2,26,y-2)}
  for(const x of [-36,36])for(let j=-1;j<=1;j++)line('#ffcc12',5,x-3,-13+13*j,x+3,-20+13*j);
  box(-19,-26,38,28,4,'#f39a23',deep,2.2);box(-5,-26,10,20,1,'#ffe598');line('#77442e',2,-12,-4,-3,-4);
 }else if(k==='F'||k==='T'){
  box(-33,-44,58,37,6,'#9cb6d2',deep,3);box(-28,-39,48,27,3,'#0c3449',navy,2);
  if(ready)checkMark(-5,-26,11);
  else if(k==='T')line('#6bffd4',3,-24,-23,-15,-23,-10,-34,-5,-17,1,-29,5,-23,15,-23);
  else txt('IC',-5,-26,21,'#d2bfff');
  signal(33,-15,ready?2:s.item?1:-1);
  box(-30,-5,59,15,3,navy);for(let j=-2;j<=2;j++)line('#a6dae9',2,j*10,0,j*10+4,0);
  if(s.item){local(-4,0,.48,()=>ready&&k==='T'?device(s.item.r):drawItem(s.item));if(!ready)meter(-49,s.progress,'#ffdf3b')}
 }else if(k==='W'){
  box(-29,-38,58,41,5,'#76a8c3',deep);box(-18,-33,36,30,4,deep);
  const Y=busy?Math.abs(Math.sin(tm*13))*10:0;
  box(-11,-30+Y,22,12,2,metal,deep);box(-26,-6,52,11,3,'#ffcf3d',navy,2);
  for(const x of [-13,2,17])line(deep,4,x,-4,x-4,2);
  if(busy)line('#ff8b15',4,-30,-8,27,-8)
 }
 box(-43,10,86,25,6,hi?'#047a49':isBench(s)?'#006053':k==='D'?'#124fc6':deep,deep,2);
 local(0,21,1,()=>txt(label,0,0,lang==='ja'?18.7:17,light),0,1);
 if(busy)meter(-47,1-busy.job.left/busy.job.duration,'#7dfa8d');
}
