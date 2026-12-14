'use strict';
const black='#101c33',steel='#64758e',ivory='#fff9ec',blue='#00dafa';
let c;
function box(x,y,w,h,r,color,stroke=0,line=black){
 c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill();
 if(stroke){c.lineWidth=stroke;c.strokeStyle=line;c.stroke()}
}
function dot(x,y,r,color,stroke=0,line=black){
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();if(stroke){c.lineWidth=stroke;c.strokeStyle=line;c.stroke()}
}
function path(pts,color,width=0,line=black){
 c.beginPath();for(let i=0;i<pts.length;i+=2)i?c.lineTo(pts[i],pts[i+1]):c.moveTo(pts[i],pts[i+1]);
 if(color){c.closePath();c.fillStyle=color;c.fill()}if(width){c.strokeStyle=line;c.lineWidth=width;c.stroke()}
}
function stroke(pts,color,width){path(pts,null,width,color)}
function letter(t,x,y,size,color=ivory,out=3){
 c.textAlign='center';c.textBaseline='middle';c.font='1000 '+size+'px Arial,"Noto Sans CJK JP",sans-serif';
 if(out){c.lineWidth=out;c.strokeStyle=black;c.strokeText(t,x,y)}
 c.fillStyle=color;c.fillText(t,x,y)
}
function bolt(x,y,s,fill='#ffe536',line=black){
 c.save();c.translate(x,y);c.scale(s,s);path([-1,-13,10,-13,2,-2,9,-2,-7,14,-3,3,-10,3],fill,2,line);c.restore()
}
function tire(x,y,r,t){
 dot(x,y,r,black);dot(x,y,r*.73,steel);dot(x,y,r*.54,black);dot(x,y,r*.34,'#f9c441');
 dot(x+Math.cos(t)*r*.55,y+Math.sin(t)*r*.55,r*.11,ivory)
}
function plate(x,y,w,h,r,paint){
 box(x,y,w,h,r,paint,3.6);
 box(x+3,y+2,w-6,4,2,'#ffffff85');
 box(x+3,y+h-8,w-6,6,3,'#1523413d');
}
function face(x,y,w,h,bad,blink){
 box(x,y,w,h,h*.38,black);
 box(x+3,y+2,w-8,h*.31,h*.13,'#36425c');
 const col=bad?'#ff5356':'#0af8ff';
 for(const s of [-1,1]){
   const px=x+w*(.51+.265*s);
   if(blink)stroke([px-3,y+h*.55,px+3,y+h*.55],col,2.8);
   else if(bad)stroke([px+s*4,y+h*.3,px-s*3,y+h*.55],col,h*.25);
   else box(px-w*.061,y+h*.21,w*.122,h*.54,4,col);
 }
 if(!bad)stroke([x+w*.45,y+h*.6,x+w*.51,y+h*.7,x+w*.57,y+h*.6],col,2.2);
}
// All figures are assembled from separate, animated parts.
function robot(ctx,i,bad,x,y,size,time=0,anim={},lv=1){
 c=ctx;c.save();c.translate(x,y);c.scale((bad?-1:1)*size/100,size/100);c.lineJoin=c.lineCap='round';
 const a=bad?foes[i]:bots[i],k=a[3],col=a[2],chief=bad&&i>=12,main=bad?'#4b4964':ivory;
 const type=bad?[16,5,1,2,3,11,4,6,7,8,0,13,7,3,9,6,12,15][i]:i;
 const bob=Math.sin(time*5+i),hit=Math.sin(clamp((anim.action||0)/.24,0,1)*Math.PI),air=[2,4,9,11].includes(type);
 const wheel=anim.step||0,blink=(time*1.2+i*.54)%4>3.88;
 if(lv>=10||chief){c.save();c.translate(0,-47);c.rotate(time*.45);
 for(let j=0;j<10;j++){c.rotate(.628);path([-8,30,0,69+5*bob,8,30],chief?'#ff464646':'#ffdc1a88')}c.restore()}
 if(anim.stun>0)c.rotate(-.1);
 if(air){
  for(let j of [-22,22]){path([j-8,-26,j, -3-bob*5,j+8,-26],blue,2);box(j-10,-34,20,13,3,steel,3)}
  c.translate(0,-8+bob*4);
 }else if([7,8,10,12,15].includes(type)){
  for(let j of [-1,1]){
   const dx=Math.sin(wheel)*j*7*(anim.walk||0),dy=-Math.max(0,Math.cos(wheel)*j)*6*(anim.walk||0);
   box(-10+j*19,-34,22,23,4,steel,3);plate(-15+j*20+dx,-17+dy,34,16,5,col);
  }
 }else{
  box(-39,-28,79,27,12,steel,4);
  for(let j of [-24,0,24])tire(j,-14,12,wheel);
 }
 c.translate(4*hit,1.4*bob+Math.sin(wheel*2)*(anim.walk||0)*2);
 if(type===0||lv>=5){path([-17,-50,-55,-61+bob*3,-66,-49,-54,-49,-59,-41,-16,-43],lv>=10?'#ffb713':'#ff3736',3)}
 if(type===14||type===12)plate(-49,-70,36,51,13,col);
 if(type===9||type===2)for(let j of [-1,1]){
   c.save();c.scale(j,1);path([24,-63,54,-74,50,-52,29,-38],col,3);stroke([34,-57,46,-60],ivory,4);c.restore()
 }
 if(type===13||type===5)path([-32,-56,-51,-71,-41,-33,6,-30],col,3);
 plate(-32,-51,65,31,9,col);
 for(let j=0;j<3;j++)box(-10+j*8,-37,4,11,1,black);
 if(!air&&type!==3){
  box(24,-47,24+hit*16,11,4,steel,3);
  if(type===10){path([39+hit*14,-56,80+hit*14,-42,39+hit*14,-30],'#ccd9e7',3);stroke([50+hit*14,-50,46+hit*14,-34],steel,3)}
  else plate(32+hit*21,-57,22,25,6,main)
 }
 let h=type===5||type===13?36:type===1?52:46;
 const top=-40-h,w=type===1||type===13?81:72;
 if(type===0)box(-31,-50,67,14,7,'#e83428',3);
 if([8,12,15].includes(type)||chief)for(let j of [-1,1]){
  c.save();c.scale(j,1);path([12,top+7,38,top-16,35,top+15],type===8?col:'#ffcc3b',3);c.restore()
 }
 plate(-w/2,top,w,h,air?19:type===1?7:14,[0,4,13].includes(type)?main:col);
 face(-20,top+10,53,h-18,bad,blink);
 box(-w/2-4,top+13,13,23,5,steel,3);dot(-w/2+2,top+23,3,col);
 if(type===0){
   box(-33,top-10,68,24,[18,18,0,0],col,3);
   box(-39,top+6,81,8,4,col,3);
   stroke([-22,top-3,-14,top-6],'#fff9',3);bolt(3,top, .61,black)
 }else if(type===1||type===7||type===3){
   plate(-31,top-5,65,13,4,steel);for(let j=-2;j<=2;j++)stroke([j*11-2,top+4,j*11+2,top-1],'#ffdc47',4)
 }else if([2,9].includes(type)){
   box(-4,top-12,8,13,3,black);box(-35,top-16,70,6,3,ivory,2);
   dot(Math.sin(time*36)*33,top-13,4,col,1)
 }else if(type===4){
   box(-12,top-10,26,20,5,ivory,2);box(-6,top-2,14,5,1,'#ef4665');box(-1,top-7,5,15,1,'#ef4665')
 }else if(type===6){
   for(let j=-1;j<=1;j++)path([j*17-9,top+4,j*22,top-14+Math.abs(j)*6,j*17+9,top+4],'#e2fbff',2);
 }else if(type!==8&&type!==13){
   stroke([-11,top,-17,top-10],black,4);dot(-17,top-12,5,col,2)
 }
 if(type===3){
   box(35,-77,10,54,2,'#414e69',3);path([35,-30-hit*15,80,-30-hit*15,75,-22-hit*15,35,-22-hit*15],steel,3)
 }
 if(type===16){box(-26,-43,49,10,3,steel,2);for(let j=-2;j<=2;j++)box(j*7,-42,4,8,1,black)}
 if(chief){for(let j of [-1,1]){plate(37*j-18,-60,34,26,7,col);bolt(j*37,-49,.72)}}
 if(type===1||type===14){
   path([13,-52,49,-52,49,-25,31,-13,13,-25],col,4);path([20,-45,42,-45,42,-28,31,-21,20,-28],ivory,2);bolt(32,-34,.7,col)
 }
 if(type===11)for(let j of [-1,1])bolt(j*37,-67+bob*3,.95);
 c.save();c.translate(-30+hit*18,-37-hit*8);c.rotate(-.15+hit*.25);
 plate(-12,-13,28,27,7,type===7||type===12?col:main);
 stroke([-3,-11,-3,-4,4,-4,4,-11],black,2);c.restore();
 if(chief||lv>=5){path([-16,top-10,-20,top-25,-7,top-18,0,top-30,8,top-18,21,top-24,17,top-10],lv===5?'#bae7ff':'#ffcf28',2.6);dot(0,top-16,3,'#ff4f48')}
 if(anim.flash>0){c.globalAlpha=anim.flash*2.75;dot(0,-51,45,'white')}
 c.restore()
}
function portrait(i,bad=false,lv=1){
 const canvas=document.createElement('canvas');canvas.width=200;canvas.height=162;
 robot(canvas.getContext('2d'),i,bad,100,154,bad&&i>=12||lv>=5?125:144,.42,{},lv);return canvas.toDataURL();
}
const pics={};
function pic(i,bad=false,lv=P.lv[i]||1){
 const key=i+'-'+bad+'-'+(bad?1:lv);return '<img class="pic" draggable="false" alt="" src="'+(pics[key]??=portrait(i,bad,bad?1:lv))+'">'
}
function factory(ctx,enemy,x,y,t,hurt,portal=false){
 c=ctx;c.save();c.translate(x,y);c.scale(enemy?-1:1,1);
 const paint=enemy?'#fb4e47':'#14b4ff',wall=enemy?'#656982':ivory;
 c.lineJoin=c.lineCap='round';
 if(portal){for(let j=0;j<4;j++)dot(-25,-69,70-14*j,['#14203d','#ec6aff','#42187b','#090c23'][j],5);bolt(-22,-69+Math.sin(t*4)*6,2.6,ivory);c.restore();return}
 for(let j of [-66,-29]){
  let h=j===-66?176:148;
  box(j,-h,19,h,2,wall,4);for(let i=0;i<3;i++)box(j,-h+9+18*i,19,9,0,paint);
  box(j-3,-h-7,25,8,1,steel,3)
  for(let i=0;i<4;i++){let a=(t*.55+i*.25)%1;c.globalAlpha=(1-a)*.64;dot(j+9-a*28,-h-20-61*a,8+a*16,ivory)}c.globalAlpha=1
 }
 stroke([9,-98,9,-189],black,4);path([9,-188,61,-182+Math.sin(t*6)*5,48,-168,61,-154,9,-157],paint,3);bolt(27,-171,.83,ivory);
 plate(-95,-117,125,118,6,wall);box(-101,-126,137,18,3,paint,4);
 for(let i=0;i<4;i++)box(-84+i*26,-98,21,18,2,enemy?'#ffc043':blue,3);
 box(-55,-68,74,68,3,black,3);for(let i=0;i<5;i++)box(-52,-66+i*10,68,9,1,steel);
 plate(-94,-71,29,65,3,paint);dot(-28,-117,25,black,3);bolt(-28,-117,1.42,enemy?'#ff5353':'#ffde19');
 for(let i=-4;i<2;i++)path([i*16,-75,i*16+8,-75,i*16+3,-65,i*16-5,-65],'#ffcb13',1);
 if(hurt>0){c.globalAlpha=hurt*4;box(-92,-123,122,122,4,'#ff6632')}
 c.restore()
}
