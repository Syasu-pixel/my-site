import {PART_POWER,clamp,cos,sin} from './engine.js?v=12';
import {ORIGIN} from './world.js';

// North stays up. Long and infinite maps scroll within a local window.
export function projection(s){
  const m=s.world,width=248,height=160;
  const scale=m.id===0||m.id===2?Math.min(228/m.width,142/m.height):m.id===3?.074:.085;
  const axis=(v,min,max,span)=>max-min<span?(min+max)/2:clamp(v,min+span/2,max-span/2);
  const cx=axis(s.p.x,m.left,m.right,232/scale),cy=axis(s.p.y,m.top,m.bottom,144/scale);
  const x=v=>124+(v-cx)*scale,y=v=>80+(v-cy)*scale;
  return {x,y,scale,width,height}
}
export function drawRadar(canvas,s){
  const c=canvas.getContext('2d'),m=s.world,p=s.p;
  const {x,y,scale,width,height}=projection(s);
  const rect=(u,v,w,h,co)=>{c.fillStyle=co;c.fillRect(Math.round(u),Math.round(v),Math.round(w),Math.round(h))};
  const dot=(u,v,r,co)=>{c.fillStyle=co;c.beginPath();c.arc(u,v,r,0,Math.PI*2);c.fill()};
  const px=x(p.x),py=y(p.y);
  c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,width,height);
  rect(0,0,width,height,'#050e23e8');
  const left=Math.max(-8,x(m.left)),right=Math.min(width+8,x(m.right)),top=y(m.top),bottom=y(m.bottom);
  c.save();c.beginPath();c.rect(left,top,right-left,bottom-top);c.clip();
  rect(left,top,right-left,bottom-top,'#12304a');
  const step=scale*480;
  for(let u=(x(ORIGIN.x)%step+step)%step;u<width;u+=step)rect(u,0,1,height,'#1d4058');
  for(let v=(y(ORIGIN.y)%step+step)%step;v<height;v+=step)rect(0,v,width,1,'#1d4058');
  for(const b of m.blocks)rect(x(b.x),y(b.y),Math.max(3,b.w*scale),Math.max(3,b.h*scale),'#6984a0');
  c.restore();c.lineWidth=1.5;c.strokeStyle='#719bb8';c.strokeRect(left,top,right-left,bottom-top);
  const ox=x(ORIGIN.x),oy=y(ORIGIN.y);
  rect(ox-5,oy-1,10,2,'#95b5e4');rect(ox-1,oy-5,2,10,'#95b5e4');
  for(const q of s.boxes)if(q.hp){
    const u=x(q.x),v=y(q.y);
    rect(u-3,v-3,6,6,'#452714');rect(u-2,v-2,4,4,'#ff9a42')
  }
  for(const q of s.drops)if(q.boxExpiry){
    const u=x(q.x),v=y(q.y);
    if(q.kind===2){
      rect(u-3,v-3,3,6,'#ff5360');rect(u,v-3,3,6,'#609aff');rect(u-1,v-3,2,4,'#10243f');continue
    }
    if(q.kind===9){
      dot(u,v,4,'#c28cff');dot(u,v,2.6,'#151627');
      rect(u,v-2,1,3,'#fff');rect(u,v,2,1,'#fff');continue
    }
    dot(u,v,4,'#11874d');rect(u-1,v-3,2,6,'#fff');rect(u-3,v-1,6,2,'#fff')
  }
  for(const d of s.drops)if(d.kind===3){
    rect(x(d.x)-4,y(d.y)-4,8,8,'#562813');rect(x(d.x)-3,y(d.y)-3,6,6,'#ffdf60')
  }
  for(const e of s.enemies)if(e.hp>0){
    const boss=e.type===6;
    dot(x(e.x),y(e.y),boss?5:e.special?3.5:1.7,boss?(e.finalBoss?'#ffae31':'#c686ff'):e.special===2?'#ffe554':e.special?'#e693ff':'#fc737e')
  }
  if(s.partAvailable){
    const tx=x(m.bot.x),ty=y(m.bot.y),dx=tx-px,dy=ty-py;
    const k=Math.min(1,dx?(dx>0?width-9-px:px-9)/Math.abs(dx):1,dy?(dy>0?height-9-py:py-9)/Math.abs(dy):1);
    const a=clamp(px+k*dx,9,width-9),b=clamp(py+k*dy,9,height-9);
    const len=Math.hypot(a-px,b-py);
    for(let i=12;i<len-10;i+=8)dot(px+(a-px)*i/len,py+(b-py)*i/len,1.35,'#70fffb');
    dot(a,b,9,'#041527');dot(a,b,8,s.bolts>=PART_POWER?'#ffdc60':'#41ffff');dot(a,b,6.8,'#062744');
    c.save();c.translate(a,b);c.fillStyle='#55fff1';c.strokeStyle='#031926';c.lineWidth=2;
    if(k<1){
      c.rotate(Math.atan2(dy,dx));c.beginPath();c.moveTo(8,0);c.lineTo(-6,-6);c.lineTo(-3,0);c.lineTo(-6,6);c.closePath();c.stroke();c.fill()
    }else{
      c.rotate(Math.PI/4);c.fillRect(-5,-5,10,10);c.strokeRect(-5,-5,10,10);rect(-2,-2,4,4,'#0b3141')
    }
    c.restore()
  }
  dot(px,py,5.8,'#061633');dot(px,py,4.2,'#fff');
  if(s.heading!==undefined)dot(px+cos(s.heading)*7,py+sin(s.heading)*7,2.2,'#fff')
}
