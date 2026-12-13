// World coordinates do not depend on the viewport or on the input device.
export const W=1120,H=740, ORIGIN={x:W/2,y:H/2};
const sizes=[[W,H],[Infinity,814],[6720,5920],[880,8880],[8960,888]];
export const MAP_COUNT=sizes.length;
export function createWorld(id,revision=3){
  const [width,height]=id===0&&revision>=3?[3840,2800]:sizes[id], {x,y}=ORIGIN;
  const left=x-width/2,right=x+width/2,top=y-height/2,bottom=y+height/2;
  const blocks=[],cells=new Map();
  const index=(i,j)=>i*1000+j;
  function block(u,v,w,h,type){
    const b={x:u-w/2,y:v-h/2,w,h,type,right:u+w/2,bottom:v+h/2};
    blocks.push(b);
    // Broad phase includes the largest enemy plus one movement step.
    for(let i=Math.floor((b.x-68)/200);i<=Math.floor((b.right+68)/200);i++)
      for(let j=Math.floor((b.y-68)/200);j<=Math.floor((b.bottom+68)/200);j++){
        const key=index(i,j);
        if(!cells.has(key))cells.set(key,[]);
        cells.get(key).push(b)
      }
  }
  if(id===0&&revision>=3){
    // Two rows of switchgear leave a clear central aisle in the enclosed room.
    for(const i of [-1,1])for(const j of [-1,1]){
      block(x+1050*i,y+525*j,400,164,0);
      block(x+475*i,y+985*j,272,138,0)
    }
  }
  if(id===2){
    for(let i=-7;i<=7;i++)for(let j=-7;j<=7;j++){
      const n=Math.abs(i*13+j*23+i*j*7);
      if(n%6===0)continue;
      const wide=n%3===0;
      block(x+440*i+(j%2)*52,y+375*j+(i%2)*38,wide?216:112,wide?96:162,n%3)
    }
  }
  if(id===3||id===4)for(let i=-8;i<=8;i++){
    if(!i)continue;
    const a=510*i,b=i%3===0?0:i%2?205:-205;
    if(id===3)block(x+b,y+a,244,108,2);
    else block(x+a,y+b,124,224,1)
  }
  const near=(a,b)=>cells.get(index(Math.floor(a/200),Math.floor(b/200)));
  function inside(a,b,r=0){
    if(a<left+r||a>right-r||b<top+r||b>bottom-r)return true;
    const list=near(a,b);
    if(list)for(const q of list)if(a>q.x-r&&a<q.right+r&&b>q.y-r&&b<q.bottom+r)return true;
    return false
  }
  // Resolve each axis independently so holding diagonally against a machine
  // slides along its face. Walkers remember which end they chose to go around.
  function move(e,dx,dy,r,target){
    const ox=e.x,oy=e.y;
    let a=Math.max(left+r,Math.min(right-r,ox+dx)),b=Math.max(top+r,Math.min(bottom-r,oy+dy));
    const list=blocks.length&&near(a,b);
    if(list)for(const q of list){
      const l=q.x-r,h=q.right+r,t=q.y-r,d=q.bottom+r;
      if(a>l&&a<h&&oy>t&&oy<d){
        a=ox<=l?l:h;
        if(target){
          if(e.wall!==q||e.axis!==1){e.wall=q;e.axis=1;e.turn=oy+target.y<t+d?-1:1}
          b=oy+e.turn*Math.max(.6,Math.abs(dx),Math.abs(dy))
        }
      }
      if(a>l&&a<h&&b>t&&b<d){
        b=oy<=t?t:d;
        if(target){
          if(e.wall!==q||e.axis!==2){e.wall=q;e.axis=2;e.turn=ox+target.x<l+h?-1:1}
          a=ox+e.turn*Math.max(.6,Math.abs(dx),Math.abs(dy))
        }
      }
    }
    e.x=a;e.y=b
  }
  const offsets=revision===2?[[-435,-230],[1240,140],[-850,660],[0,-1190],[-1190,0]]
    :[[-1770,-1240],[9400,180],[-2890,2620],[212,-4170],[-4190,120]];
  const [rx,ry]=offsets[id];
  const bot={x:x+rx,y:y+ry};
  while(inside(bot.x,bot.y,42))bot.x+=42;
  return {id,width,height,left,top,right,bottom,blocks,inside,move,bot}
}
