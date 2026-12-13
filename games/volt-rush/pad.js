// Controller sampling is isolated so the same input path can be exercised without hardware.
export class Pad{
 constructor(){this.index=-1;this.name='';this.old=[];this.axis=[0,0];this.held=0;this.wait=false;this.raw=false;this.blocked=false}
 sample(pads,now,gameplay,dead=.21,swap=false){
  const out={x:0,y:0,scroll:0,event:'',lost:false,linked:false};
  const active=[...pads].filter(p=>p&&p.connected!==false);
  let pad=active.find(p=>p.index===this.index);
  if(!pad&&this.index>=0){
    this.index=-1;this.old=[];this.axis=[0,0];this.name='';this.held=0;out.lost=true;return out
  }
  const pushed=p=>p.buttons.some(b=>b?.pressed)||Math.hypot(p.axes[0]||0,p.axes[1]||0)>.55;
  if(!pad||!pushed(pad)&&!gameplay)pad=active.find(pushed)||pad||active[0];
  if(!pad)return out;
  const bits=Array.from(pad.buttons,b=>!!(b?.pressed||b?.value>.55));
  if(pad.index!==this.index){
    this.index=pad.index;this.name=pad.id||'Gamepad';this.raw=pad.mapping!=='standard';
    this.old=bits;this.held=0;this.wait=true;out.linked=true;
  }
  const press=i=>bits[i]&&!this.old[i];
  let x=(+!!bits[15])-(+!!bits[14]),y=(+!!bits[13])-(+!!bits[12]);
  if(!x&&!y){x=pad.axes[0]||0;y=pad.axes[1]||0}
  const n=Math.sqrt(x*x+y*y);
  if(n>dead){out.x=x;out.y=y}
  this.axis=[out.x,out.y];
  let d=n<.51?0:Math.abs(x)>Math.abs(y)?x>0?1:2:y>0?3:4;
  if(!d)this.wait=false;
  if(press(9))out.event='start';
  else if(gameplay&&press(3))out.event='map';
  else if(!gameplay){
    if(press(swap?1:0))out.event='ok';
    else if(press(swap?0:1))out.event='back';
    else if(press(2))out.event='reroll';
    else if(press(4))out.event='prev';
    else if(press(5))out.event='next';
    else if(d&&!this.wait&&(this.held!==d||now>=this.repeat)){
      out.event=['','right','left','down','up'][d];
      this.repeat=now+(d===this.held?128:370);
    }
    if(Math.abs(pad.axes[3])>.26)out.scroll=pad.axes[3]*11;
  }
  this.held=d;this.old=bits;
  return out
 }
}
export function spatial(items,index,key){
 const cur=items[index];if(!cur)return 0;
 const horizontal=['left','right'].includes(key),sign=['right','down'].includes(key)?1:-1;
 const center=(r,axis)=>axis?r.x+r.width/2:r.y+r.height/2;
 let cost=Infinity,best=index;
 for(let i=0;i<items.length;i++){
  const item=items[i];if(i===index)continue;
  const main=(center(item,horizontal)-center(cur,horizontal))*sign;
  if(main<=3)continue;
  const cross=Math.abs(center(item,!horizontal)-center(cur,!horizontal));
  const weight=main+cross*(cross>main?3:1.55);
  if(weight<cost){cost=weight;best=i}
 }
 return best;
}
