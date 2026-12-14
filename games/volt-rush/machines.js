// Sprites are rasterized once on a small integer grid. Coordinates are relative
// to the centre so that paired limbs and lights can share the same drawing.
const ink='#0a0c24',metal='#38446a',steel='#7e96bc',silver='#bddeff',white='#fcffff',
  red='#ff3156',pink='#ff8596',sun='#fff584',amber='#ffb52f',mint='#38ffc2',blue='#3978fb';
const both=fn=>{fn(-1);fn(1)};
function pixelArt(draw){
  const cells=new Map();
  function dot(x,y,c){x=Math.round(x);y=Math.round(y);cells.set(x+128*y,[x,y,c])}
  function box(x,y,w,h,c){
    for(let i=0;i<w;i++)for(let j=0;j<h;j++)dot(x+i,y+j,c)
  }
  function disc(x,y,r,c,h=r){
    for(let i=-r;i<=r;i++)for(let j=-h;j<=h;j++)
      if((i/r)**2+(j/h)**2<=1.05)dot(x+i,y+j,c)
  }
  function line(x,y,u,v,c,w=1){
    const n=Math.max(1,Math.abs(u-x),Math.abs(v-y));
    for(let i=0;i<=n;i++)box(x+(u-x)*i/n,y+(v-y)*i/n,w,w,c)
  }
  function poly(c,...p){
    const ys=p.filter((_,i)=>i%2);
    for(let y=Math.min(...ys);y<=Math.max(...ys);y++){
      const cuts=[];
      for(let i=0;i<p.length;i+=2){
        const j=(i+2)%p.length;
        if((p[i+1]>y)!==(p[j+1]>y))
          cuts.push(p[i]+(p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1]))
      }
      cuts.sort((a,b)=>a-b);
      for(let i=0;i<cuts.length;i+=2)for(let x=Math.ceil(cuts[i]);x<=cuts[i+1];x++)dot(x,y,c)
    }
    for(let i=0;i<p.length;i+=2)line(p[i],p[i+1],p[(i+2)%p.length],p[(i+3)%p.length],c)
  }
  function panel(x,y,w,h,c,light,shade){
    box(x+1,y,w-2,h,ink);box(x,y+1,w,h-2,ink);
    box(x+1,y+1,w-2,h-2,shade);box(x+1,y+1,w-3,h-3,c);
    box(x+2,y+1,w-4,1,light);dot(x+1,y+2,light)
  }
  draw({dot,box,disc,line,poly,panel});
  const data=[...cells.values()],xs=data.map(v=>v[0]),ys=data.map(v=>v[1]);
  const x0=Math.min(...xs)-1,y0=Math.min(...ys)-1;
  const cv=document.createElement('canvas');cv.width=Math.max(...xs)-x0+2;cv.height=Math.max(...ys)-y0+2;
  const c=cv.getContext('2d');c.fillStyle=ink;
  for(const [x,y] of data){c.fillRect(x-x0-1,y-y0,3,1);c.fillRect(x-x0,y-y0-1,1,3)}
  for(const [x,y,v] of data){c.fillStyle=v;c.fillRect(x-x0,y-y0,1,1)}
  return cv
}
function volta(mk,final=false){
  return pixelArt(({dot,box,disc,line,poly,panel})=>{
    const trim=final?'#8950ff':mk?amber:blue,light=final?'#f0bdff':mk?sun:'#63e7ff',shade=final?'#49239e':mk?'#ad4628':'#1b388c';
    if(final)both(s=>{
      // Three swept vanes on each shoulder and a forked lower stabilizer.
      poly(metal,s*6,0,s*19,-15,s*20,-5,s*15,6,s*10,11);
      for(let j=0;j<3;j++){
        const x=(20-j)*s,y=-16+6*j;
        poly(j===1?trim:sun,7*s,j*3,x,y,x,y+4,10*s,5+j*2);
        line(9*s,j*3,x,y,j===1?light:white);
        line(12*s,1+j*3,x,y+3,j===1?shade:amber);
      }
      poly(shade,5*s,5,15*s,15,9*s,13,6*s,11);
      line(s*7,7,s*14,14,trim)
    });
    both(s=>{
      // Hinged shoulder fins, articulated hips, knee caps, boots and fists.
      if(mk&&!final){
        poly(metal,4*s,4,16*s,-8,15*s,1,17*s,5,10*s,8);
        poly(trim,8*s,2,16*s,-10,14*s,-2,10*s,3);
        line(11*s,-3,16*s,-10,white);
        line(11*s,4,15*s,2,mint)
      }
      panel(4*s-3,6,6,7,metal,steel,ink);
      panel(4*s-3,8,6,5,silver,white,steel);
      panel(5*s-3,11,7,5,trim,light,shade);
      box(5*s-2,14,5,1,silver);
      panel(9*s-3,0,7,7,metal,steel,ink);
      panel(10*s-3,5,7,6,metal,steel,ink);
      box(10*s-2,8,5,1,ink);box(10*s-2,7,1,3,steel);
      panel(10*s-3,2,7,6,silver,white,steel);
      box(10*s-2,5,5,1,trim);
      panel(9*s-4,-3,9,7,trim,light,shade);
      box(9*s-2,0,5,1,white);dot(9*s,1,mint);
      if(mk)poly(white,6*s,-2,11*s,-6,14*s,-3,11*s,-3,9*s,-1);
      if(final){
        panel(s*11-4,-5,9,8,white,sun,amber);
        line(s*9,-2,s*13,-2,trim,2);
        panel(s*11-4,3,8,7,trim,light,shade);
        box(s*11-2,6,4,2,amber);dot(s*11,6,white);
        line(s*3,10,s*5,12,sun)
      }
    });
    panel(-6,-2,13,10,silver,white,steel);
    panel(-5,0,11,8,metal,steel,ink);
    both(s=>{line(s*5,0,s*2,3,trim,2);dot(s*4,1,light)});
    disc(0,3,3,ink);disc(0,3,2,mint);line(-1,4,1,2,white);
    panel(-7,-12,15,13,silver,white,steel);
    panel(-8,-8,17,7,trim,light,shade);
    panel(-6,-8,13,8,metal,steel,ink);box(-5,-6,11,4,ink);
    both(s=>{
      box(3*s-1,-5,3,2,mint);dot(s*3,-5,white);dot(s,-4,mint);
      if(mk){
        poly(amber,0,-8,9*s,-15,7*s,-10,2*s,-7);
        line(2*s,-9,9*s,-15,sun)
      }
    });
    if(final){
      panel(-4,1,9,7,trim,light,shade);
      poly(white,-3,3,0,6,3,3,0,1);disc(0,3,1,mint);
      both(s=>{line(s*5,0,s*2,3,amber);line(s*8,-11,s*4,-9,white)});
      poly(amber,-2,-10,0,-17,2,-10,0,-8);
      line(0,-16,0,-10,white);dot(0,-12,trim)
    }
    if(!mk){line(-6,-9,-8,-14,steel);disc(-8,-14,1,mint);box(-1,-12,3,4,trim)}
    box(-1,-10,3,3,metal);dot(0,-9,mint);box(-2,-1,5,1,white);dot(0,-1,steel)
  })
}
export const robots=[volta(false),volta(true),volta(true,true)];
export const bitSprite=pixelArt(({box,poly,line,dot})=>{
  poly('#7852ed',0,-6,-4,1,-3,5,0,3,3,5,4,1);
  poly(white,0,-6,-2,0,0,3,2,0);
  line(-3,0,-3,3,amber);line(3,0,3,3,amber);
  box(-1,-1,3,3,'#743dcd');dot(0,0,'#ffffff')
});

const paint=[
  ['#f28b27','#ffe16a','#a83b28','#7e233d'],
  ['#ee4334','#ff9944','#8c2341','#441f39'],
  ['#40c9f4','#bcffff','#3974dd','#30459d'],
  ['#43c792','#b5ff92','#057184','#1e405c']
];
function enemy(map,i){
  return pixelArt(({dot,box,disc,line,poly,panel})=>{
    const [a,b,c,d]=i===8?[amber,sun,'#ef762a','#ad3d27']:paint[map-1];
    const flare=map===2?sun:map===3?'#ff83dc':red;
    const hull=(x,y,w,h)=>panel(x,y,w,h,a,b,c);
    const lens=(x,y,r=3)=>{
      disc(x,y,r+1,ink);disc(x,y,r,flare);disc(x,y,Math.max(1,r-1),red);
      dot(x-1,y-1,white);dot(x,y,sun)
    };
    const eyes=(y,r=3)=>{
      box(-r-2,y-1,2*r+5,4,ink);
      both(s=>{line(s*(r+1),y-1,s*(r-1),y+1,flare,2);dot(s*r,y,sun)})
    };
    const gear=(x,y,r,color=amber)=>{
      for(let k=0;k<8;k++){
        const v=k*Math.PI/4;
        box(x-1+Math.cos(v)*r,y-1+Math.sin(v)*r,3,3,color)
      }
      disc(x,y,r,color);disc(x,y,r-1,d);disc(x,y,r-2,color);
      if(r>=4)disc(x,y,r-3,ink);dot(x,y,white);
      line(x-r+1,y-1,x-1,y-r+1,sun)
    };
    const fire=(x,y,h)=>{
      poly(red,x-3,y,x-2,y-4,x-1,y-3,x+1,y-h,x+3,y-2,x+2,y);
      poly(amber,x-2,y,x+1,y-h+3,x+2,y);line(x,y,x+1,y-2,sun)
    };
    const tread=(x,y,n)=>{
      panel(x,y,n,6,metal,steel,ink);
      for(let j=2;j<n-1;j+=4){disc(x+j,y+2,1,ink);dot(x+j,y+2,silver)}
    };
    const stripe=(x,y,n)=>{
      box(x,y,n,3,amber);
      for(let j=2;j<n;j+=4)line(x+j,y,x+j-2,y+2,ink,1)
    };
    // Conveyor. Parcels, rollers, fork tines, and a tracked jaw.
    if(map===1)switch(i){
      case 0:tread(-6,2,13);hull(-6,-6,13,11);box(-1,-5,3,8,b);eyes(0,2);break;
      case 1:both(s=>{poly(silver,2*s,1,9*s,-5,8*s,0,3*s,3);line(4*s,1,8*s,0,steel)});
        hull(-4,-4,9,10);stripe(-3,2,7);lens(0,-1,2);break;
      case 2:tread(-9,3,19);hull(-8,-7,17,12);panel(-5,-9,11,7,metal,silver,steel);eyes(-4);stripe(-7,1,15);break;
      case 3:box(-1,-7,3,6,steel);box(-5,-8,11,2,b);hull(-6,-4,13,11);lens(0,1);box(-3,7,7,1,red);break;
      case 4:tread(-7,1,15);hull(-5,-7,11,10);eyes(-3,2);
        both(s=>{line(5*s,0,8*s,-6,silver,2);dot(8*s,-6,white)});break;
      case 5:both(s=>{tread(s*4-4,1,9);hull(s*4-4,-5,9,9);lens(s*4,-1,2)});break;
      case 6:case 7:{
        const k=i===6?4:0;
        tread(-10-k,5,21+k*2);hull(-8,-4-k,17,13+k);
        panel(-6,-7-k,13,8,metal,steel,ink);eyes(-4-k);
        stripe(-6,3,13);
        both(s=>{
          const x=s*(9+k);
          hull(x-3,-5,7,13);box(x-2,-3,5,3,metal);
          poly(steel,x-2,4,x,10,x+s*4,7,x+s*5,-8,x+s*2,-5,x+s*2,4);
          line(x+s*4,-6,x+s*3,6,white);
          if(k){box(6*s-1,-13,3,3,red);dot(6*s,-13,sun)}
        });break
      }
      case 8:disc(0,0,6,c);disc(0,-1,5,a);gear(0,-1,4);lens(0,-1,2);break;
      case 9:
        tread(-16,10,33);hull(-13,2,27,11);stripe(-9,9,19);
        both(s=>{
          for(let j=0;j<3;j++)poly(c,7*s,5-j*5,(19-j*2)*s,2-j*7,10*s,9-j*5);
          hull(13*s-4,2,9,10);disc(s*13,6,3,ink);disc(s*13,6,2,b);
          poly(amber,4*s,-5,13*s,-16,12*s,-6,7*s,-2)
        });
        hull(-11,-12,23,16);stripe(-8,-10,17);eyes(-5,5);
        panel(-10,-2,21,11,d,c,ink);box(-8,0,17,6,ink);
        for(let x=-8;x<8;x+=4){poly(white,x,0,x+2,3,x+3,0);poly(silver,x,6,x+2,4,x+3,6)}
        hull(-6,-3,13,4);break
    }
    // Main works. Slag, furnace masks, hot steel and a winged kiln dragon.
    if(map===2)switch(i){
      case 0:fire(0,-2,7);disc(0,1,6,c,5);disc(0,0,5,a,4);eyes(-1,2);box(-2,3,5,1,sun);break;
      case 1:both(s=>poly(a,s,0,9*s,-4,s*6,2,s*3,1,s*4,4));fire(0,0,7);disc(0,1,4,d);lens(0,1,2);break;
      case 2:case 7:{
        const k=i===7?3:0;
        both(s=>{fire(s*(5+k),-4,6+k);panel(s*(5+k)-2,-6,5,14,metal,steel,d)});
        hull(-6-k,-4,13+2*k,12+k);eyes(-1,3+k);
        for(let j=-1;j<=1;j++)box(j*3-1,3,2,3+k,sun);
        if(k)gear(0,-6,4);break
      }
      case 3:fire(0,0,10);disc(0,1,6,metal);disc(0,1,5,c);lens(0,1);line(-3,6,3,6,b);break;
      case 4:poly(metal,-8,-7,-3,-5,0,-2,4,-6,8,-7,6,3,0,9,-6,3);
        poly(a,-6,-5,0,0,6,-5,0,7);eyes(-2);dot(0,4,sun);break;
      case 5:both(s=>{fire(s*4,0,s>0?9:7);disc(s*4,2,4,a);lens(s*4,2,2)});break;
      case 6:both(s=>{
          fire(8*s,-6,9);panel(8*s-3,-8,7,14,metal,steel,d);
          panel(5*s-4,6,9,7,metal,silver,ink);hull(13*s-5,-3,11,14);
          for(let j=-1;j<=1;j++)box(13*s+j*3-1,3,2,6,d);
          box(13*s-3,0,7,1,sun)
        });
        hull(-9,-6,19,15);panel(-6,-12,13,10,metal,steel,ink);eyes(-8);
        disc(0,2,6,ink);disc(0,2,4,a);fire(0,4,7);break;
      case 8:fire(0,-2,7);hull(-5,-3,11,9);eyes(0,2);break;
      case 9:both(s=>{
          poly(c,3*s,-4,14*s,-13,21*s,-10,19*s,8,15*s,4,12*s,10,6*s,6);
          poly(a,7*s,-2,15*s,-9,19*s,-8,18*s,3,14*s,-2,13*s,5);
          line(7*s,-5,14*s,-12,b,2);line(15*s,-12,20*s,-10,amber);
          line(8*s,0,15*s,-8,d);line(15*s,-8,18*s,3,d);
          poly(amber,4*s,-6,10*s,-17,10*s,-9,7*s,-4);
          hull(s*6-4,7,9,7)
        });
        disc(0,5,9,d);disc(0,7,6,a);fire(0,11,9);
        poly(a,-10,-9,0,-6,10,-9,7,0,4,4,-4,4,-7,0);eyes(-5,4);
        panel(-5,-2,11,6,c,a,d);both(s=>{dot(s*2,0,ink);line(s*4,2,s*3,5,white)});
        fire(0,-7,9);break
    }
    // Cooling tower. Jellyfish, rays and crystalline deep-sea creatures.
    if(map===3)switch(i){
      case 0:for(let j=-1;j<=1;j++){line(4*j,0,4*j-1,5,c,2);line(4*j-1,5,4*j+1,7,b)}
        disc(0,-1,6,a,5);box(-7,1,15,2,b);eyes(-2,2);break;
      case 1:poly(a,-9,-3,-3,-4,0,-1,3,-4,9,-3,5,1,2,2,0,6,-2,2,-5,1);eyes(-1,2);break;
      case 2:both(s=>{poly(a,2*s,5,8*s,-5,9*s,4,4*s,8);line(8*s,-4,7*s,4,b)});
        poly(c,-6,0,0,-9,6,0,4,8,-4,8);poly(b,-5,0,0,-8,0,6);eyes(-1);break;
      case 3:for(let k=0;k<6;k++){
        const x=Math.round(8*Math.cos(k*Math.PI/3)),y=Math.round(8*Math.sin(k*Math.PI/3));
        line(0,0,x,y,a,2);box(x-1,y-1,3,3,b)
      }disc(0,0,5,c);lens(0,0);break;
      case 4:both(s=>poly(c,0,-3,8*s,5,3*s,4,0,8));disc(0,1,5,a,6);
        poly(b,-2,-4,0,-10,2,-4);eyes(-2,2);line(-1,2,1,2,amber);break;
      case 5:both(s=>{disc(s*3,1,5,a,6);disc(3*s,1,4,c);lens(3*s,1,2);dot(s*4,-3,white)});break;
      case 6:both(s=>{
          for(let j=0;j<3;j++){
            line(s*5,j*2,s*(12-j),2+j*3,c,2);line(s*(12-j),2+j*3,s*(14-j),6+j*3,b)
          }
          line(4*s,3,13*s,-3,d,3);
          poly(a,9*s,-2,8*s,-9,11*s,-13,13*s,-7,18*s,-12,18*s,-4,15*s,0);
          line(9*s,-6,11*s,-12,b,2);line(14*s,-6,17*s,-10,white);
          poly(b,0,0,5*s,-10,6*s,0)
        });disc(0,3,9,c,6);disc(0,1,8,a,5);eyes(0,4);box(-3,4,7,2,b);break;
      case 7:disc(0,1,9,c);disc(0,0,8,a);both(s=>{poly(b,3*s,0,10*s,-8,10*s,-2,7*s,3);line(7*s,3,10*s,8,b,2)});
        poly(white,-3,-5,0,-12,3,-5);eyes(-2);lens(0,4,2);break;
      case 8:disc(0,0,5,a);both(s=>poly(b,4*s,1,9*s,-4,8*s,3,3*s,4));eyes(-1,2);break;
      case 9:both(s=>{
        poly(d,0,1,11*s,-7,22*s,-13,20*s,-1,12*s,9,6*s,7);
        for(let j=0;j<3;j++){
          const x=22-j*2;
          poly(j===1?c:a,6*s,(j-1)*4,x*s,-14+j*6,(x-4)*s,-4+j*6,4*s,6);
          line(7*s,(j-1)*4,x*s,-14+j*6,b)
        }
        poly(b,2*s,-3,7*s,-13,8*s,-4,4*s,1);
        line(4*s,4,9*s,11,c,2);line(9*s,11,5*s,15,b,2)
      });
      poly(a,-8,-2,0,-11,8,-2,0,14);poly(white,-3,-6,0,-16,3,-6);
      eyes(-3,4);poly(d,-5,1,0,10,5,1);poly(mint,-2,3,0,6,2,3);
      both(s=>line(4*s,1,4*s,4,white));break
    }
    // Parts depot. Springs, nuts, escapements and a clockwork sovereign.
    if(map===4)switch(i){
      case 0:for(let j=0;j<3;j++)line(-3,j*2+1,3,j*2+3,steel,2);hull(-6,-7,13,10);eyes(-3,2);break;
      case 1:gear(0,0,6,a);lens(0,0,2);break;
      case 2:hull(-7,-7,15,15);both(s=>gear(s*7,2,3));eyes(-3);
        box(-3,2,7,3,d);box(-2,3,5,1,b);break;
      case 3:line(0,-6,0,5,steel,2);gear(0,0,5);lens(0,0);
        both(s=>{line(2*s,0,7*s,-6,a,2);dot(s*7,-6,white)});break;
      case 4:poly(steel,-5,2,0,-9,5,2);for(let j=0;j<3;j++)line(-2-j,-4+2*j,2+j,-5+2*j,white);
        hull(-7,0,15,8);eyes(3);break;
      case 5:both(s=>{gear(4*s,2*s,4,s===1?amber:a);lens(4*s,2*s,2)});break;
      case 6:both(s=>{
        for(let j=0;j<4;j++){
          const x=(16-j*2)*s,y=-8+j*5;
          line(s*4,j,x,y,steel,3);line(x,y,x+2*s,y+7,a,2);line(x+2*s,y+7,x+s,y+9,sun);
          disc(x,y,2,d);dot(x,y,b)
        }
      });gear(0,-3,9);disc(0,3,7,d);hull(-7,-2,15,10);eyes(1,3);both(s=>line(s*3,5,s*2,10,white,2));break;
      case 7:gear(0,-2,9);disc(0,0,7,d);hull(-6,-3,13,11);eyes(0);both(s=>gear(s*7,5,3,a));break;
      case 8:gear(0,0,6);eyes(-1,2);break;
      case 9:
        both(s=>{
          poly(c,0,2,12*s,-3,15*s,13,4*s,10,0,16);
          line(11*s,1,14*s,12,b,2);gear(14*s,-2,6);gear(13*s,8,4,a);
          poly(amber,0,-8,11*s,-15,8*s,-6,3*s,-3)
        });
        gear(0,0,11);disc(0,0,9,d);disc(0,0,8,a);disc(0,0,7,ink);
        for(let j=0;j<12;j++)dot(Math.sin(j*Math.PI/6)*7,Math.cos(j*Math.PI/6)*7,b);
        line(0,1,-4,-4,white,2);line(0,1,4,-4,sun,2);disc(0,1,2,red);dot(0,1,white);
        poly(sun,-4,-11,0,-17,4,-11);disc(0,-12,2,c);dot(0,-13,mint);
        both(s=>line(s*4,3,s*2,4,red));break
    }
  })
}
export const factoryFoes=paint.map((_,map)=>Array.from({length:10},(_,i)=>enemy(map+1,i)));
