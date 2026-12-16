const colors=['#f3312e','#047afa','#0eb44e'];
const outlines=['#b51f2e','#00439f','#057639'];
const clamp=x=>Math.min(1,Math.max(0,x));
const mix=(a,b,t)=>a+(b-a)*t;
const dark='#102a50';
export class Line {
  constructor(canvas,docks,hud){
    this.canvas=canvas;this.docks=docks;this.hud=hud;
    this.ctx=canvas.getContext('2d');
    this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.reset();
  }
  reset(){
    this.flight=[];this.pulse=-1000;this.bad=-1000;this.badLane=-1;
  }
  resize(){
    const {canvas,hud,docks}=this;
    const r=canvas.getBoundingClientRect();
    if(!r.width||!r.height)return;
    const dpr=Math.min(2,window.devicePixelRatio||1);
    this.w=r.width; this.h=r.height;
    canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);
    this.ctx.setTransform(dpr,0,0,dpr,0,0);
    this.top=hud.getBoundingClientRect().bottom-r.top;
    this.centers=docks.map(el=>{const d=el.getBoundingClientRect();return d.left+d.width/2-r.left});
    this.space=docks[0].getBoundingClientRect().top-r.top-this.top;
    this.size=Math.min(this.space*.474,this.w*.43);
  }
  dispatch(event,t){
    if(event.wrong){this.bad=t;this.badLane=event.lane;return}
    this.pulse=t;
    // A second parcel on the same belt replaces the previous points label.
    for(const old of this.flight)if(old.lane===event.lane)old.hideScore=true;
    this.flight.push({...event,t});
  }
  paint(s,t,ready,nextLabel,feverEffects=true){
    const c=this.ctx,H=this.space,W=this.w,X=W/2,B=this.size;
    if(!B||H<=0)return;
    c.clearRect(0,0,W,this.h);c.save();c.translate(X,this.top);
    c.lineCap='round';c.lineJoin='round';
    const polygon=(p,fill,border=0,stroke=dark)=>{
      c.beginPath();c.moveTo(...p[0]);
      for(let i=1;i<p.length;i++)c.lineTo(...p[i]);
      c.closePath();c.fillStyle=fill;c.fill();
      if(border){c.lineWidth=border;c.strokeStyle=stroke;c.stroke()}
    };
    const rect=(x,y,w,h,r,fill,sw=0,col=dark)=>{
      c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();
      if(sw){c.lineWidth=sw;c.strokeStyle=col;c.stroke()}
    };
    const disk=(x,y,r,fill,sw=0,border=dark)=>{
      c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();
      if(sw){c.lineWidth=sw;c.strokeStyle=border;c.stroke()}
    };
    const grad=(x,y,u,v,...colors)=>{
      const g=c.createLinearGradient(x,y,u,v);
      colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g;
    };
    function text(content,x,y,size,fill,border='#082659'){
      c.font='900 '+size+'px Arial,"Noto Sans CJK JP",sans-serif';c.textAlign='center';c.textBaseline='middle';
      c.lineWidth=size*.18;c.strokeStyle=border;c.strokeText(content,x,y);
      c.fillStyle=fill;c.fillText(content,x,y);
    }
    // Only visuals depend on the preference. Keep the game clock and rewards intact.
    const fever=feverEffects&&t<s.feverUntil,smallMotion=this.reduced;
    const clock=smallMotion?0:t;
    const shake=t-this.bad;
    const shiftX=smallMotion||shake>300?0:Math.sin(shake*.067)*(1-shake/300)*B*.08;
    const offset=smallMotion?0:Math.pow(1-clamp((t-this.pulse)/126),2.8);
    const step=(clock/(fever?96:190))%1;
    const hub=H*.705;
    // A roller track is specified by its two projected end faces.
    function track(x,y,w,xx,yy,ww,color,count){
      const bed=(f,down,tone,sw=0)=>{
        polygon([[x-w*f,y],[x+w*f,y],[xx+ww*f,yy+down],[xx-ww*f,yy+down]],tone,sw);
      };
      bed(.545,B*.045,'#00284680');
      bed(.53,B*.028,'#154679',B*.015);bed(.523,0,'#38517a',B*.011);
      for(let i=-1;i<count;i++){
        let a=clamp((i+step)/count),b=clamp((i+step+.84)/count);
        if(b<=a)continue;
        const lx=mix(x,xx,a),rx=mix(x,xx,b),ly=mix(y,yy,a),ry=mix(y,yy,b),l=mix(w,ww,a)*.427,r=mix(w,ww,b)*.427;
        polygon([[lx-l,ly],[lx+l,ly],[rx+r,ry],[rx-r,ry]],grad(0,ly,0,ry,'#869fbc','#f4feff','#adc7e2','#517398'));
      }
      for(const side of [-1,1]){
        const rail=(a,b,tone,sw=0)=>polygon([[x+side*w*a,y],[x+side*w*b,y],[xx+side*ww*b,yy],[xx+side*ww*a,yy]],tone,sw);
        rail(.42,.52,color,B*.009);rail(.43,.451,'#ffffffb5');
        rail(.495,.52,'#04154852');
        for(let i=1;i<6;i++){
          const p=i/6;
          disk(mix(x+w*side*.47,xx+ww*side*.47,p),mix(y,yy,p),mix(w,ww,p)*.014,'#fff4bc',B*.006);
        }
      }
    }
    function carton(x,y,width,mark,gold=false,rotation=0){
      c.save();c.translate(x,y);c.rotate(rotation);c.scale(width/200,width/200);
      const edge=gold?'#8a4700':'#5a341a';
      const face=gold?['#fff539','#ffc014','#fa8b08']:['#ffe2a1','#ffbe61','#ed9844'];
      c.save();c.scale(1,.14);disk(1,22,106,'#1a203b50');c.restore();
      polygon([[-100,-113],[-75,-147],[74,-147],[100,-113],[100,-4],[96,0],[-96,0],[-100,-4]],'#ffda89',5,edge);
      polygon([[-99,-113],[-75,-146],[74,-146],[99,-113]],gold?'#fff888':'#ffdc90');
      polygon([[-96,-114],[-72,-144],[72,-144],[96,-114]],grad(0,-144,0,-114,'#ffecb3',gold?'#ffe220':'#f9c26f'));
      rect(-98,-113,196,111,3,grad(-43,-113,58,-2,...face));
      rect(-98,-113,196,4,1,'#fff1b8');
      rect(-98,-108,5,102,1,'#fff6ba9c');rect(91,-111,7,106,2,'#87380050');
      rect(-97,-9,194,7,2,'#813d1933');
      polygon([[-15,-146],[15,-146],[21,-112],[21,-88],[15,-91],[10,-88],[7,-91],[-2,-88],[-9,-91],[-18,-88],[-18,-112]],'#fff4d6');
      rect(-20,-113,40,4,0,'#fff');
      rect(-90,-33,32,19,2,'#fff8e2');
      for(const n of [0,3,6,11,14,16,19,23])rect(-86+n,-30,n%3?1.5:2.4,11,0,'#554d39');
      for(const dx of [67,80]){
        rect(dx,-27,3,12,1,edge);polygon([[dx-4,-26],[dx+1,-33],[dx+6,-26]],edge);
      }
      rect(62,-14,26,2,0,edge);
      const symbol=(col,sw,border)=>{
        if(mark===0)disk(0,-58,40,col,sw,border);
        if(mark===1)polygon([[0,-99],[-47,-21],[47,-21]],col,sw,border);
        if(mark===2)rect(-38,-95,76,76,6,col,sw,border);
      };
      symbol(colors[mark],16,'#5a2b2e3d');
      symbol(grad(0,-95,0,-17,colors[mark],colors[mark],outlines[mark]),10,'#fff');
      c.restore();
    }
    // Three delivery tracks meet at a circular motor-driven transfer table.
    const outgoing=Math.min(B*.91,(this.centers[1]-this.centers[0])*.82);
    for(const i of [0,2,1])track(0,hub,B*.59,this.centers[i]-X,H*1.097,outgoing,colors[i],9);
    track(0,-H*.1,B*.48,0,hub,B*1.39,'#ffb800',17);
    const ellipse=(x,y,rx,ry,color,sw=0,stroke=dark)=>{
      c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=color;c.fill();
      if(sw){c.lineWidth=sw;c.strokeStyle=stroke;c.stroke()}
    };
    ellipse(0,hub+B*.045,.746*B,.177*B,'#214879',.018*B);
    ellipse(0,hub,.753*B,.183*B,grad(0,hub-B*.1,0,hub+B*.2,'#fffada','#ffc008','#fc7900'),.016*B);
    for(let n=0;n<14;n++){
      let a=n*Math.PI/14;
      const pt=(a,r)=>[Math.cos(a)*r*B,hub+Math.sin(a)*r*B*.24];
      polygon([pt(a,.74),pt(a+.105,.74),pt(a+.16,.6),pt(a+.06,.6)],'#213754');
    }
    ellipse(0,hub,.641*B,.126*B,'#3b6696',.012*B);
    ellipse(0,hub,.59*B,.098*B,'#1a3258',.014*B,fever?'#fffa4c':'#57eaff');
    const positions=[.716,.362,.161,.031,-.063,-.13];
    const widths=[1,.566,.35,.24,.18,.12];
    for(let i=4;i>=0;i--){
      const y=mix(positions[i],positions[i+1],offset)*H;
      const size=mix(widths[i],widths[i+1],offset)*B;
      c.save();c.globalAlpha=[1,1,.92,.78,.48][i];
      carton(i?0:shiftX,y,size,s.queue[i],fever);c.restore();
    }
    const markY=H*.716-B*.30;
    for(const d of [-1,1]){
      c.save();c.translate(d*(.585+Math.sin(clock*.006)*.022)*B,markY);c.scale(-d*B/100,B/100);
      polygon([[0,0],[-11,-9],[-11,9]],shake<480?'#ff3948':'#ffed11',5,'#05204c');
      polygon([[0,0],[-11,-9],[-11,9]],shake<480?'#ff3948':'#ffed11',1.7,'#fff');
      c.restore();
    }
    if(ready||s.practice){
      text(nextLabel,-B*.51,H*.36-B*.16,Math.max(13,B*.084),'#fff');
    }
    if(shake<480){
      const xx=this.centers[this.badLane]-X;
      text('×',xx,H-B*.115,B*.27,'#ff2340','#fff');
    }
    this.flight=this.flight.filter(e=>t-e.t<564);
    for(const f of this.flight){
      const u=clamp((t-f.t)/232),v=clamp((t-f.t-105)/454);
      const dest=this.centers[f.lane]-X;
      const gold=feverEffects&&f.fever;
      if(u<1&&!smallMotion){
        c.save();c.globalAlpha=1-clamp((u-.75)*4);
        // Clear the symbol of the incoming box before the queue settles.
        const clear=1-Math.pow(1-clamp(u*4),3);
        const x=dest*(1-Math.pow(1-u,1.7)),y=hub+u*H*.325+clear*B*.27;
        carton(x,y,mix(B*.98,outgoing*.49,clear),f.lane,gold,(f.lane-1)*.14*Math.sin(Math.PI*u));c.restore();
      }
      if(v<=0||v>=1||f.hideScore)continue;
      c.save();c.globalAlpha=1-v**3;
      if(!smallMotion&&(feverEffects||!(f.fever||f.triggered)))for(let j=0;j<11;j++){
        const a=Math.PI*(1+j/10),m=Math.sqrt(v)*B*(.19+(j%3)*.064);
        const px=dest+Math.cos(a)*m,py=H+Math.sin(a)*m;
        c.save();c.translate(px,py);c.rotate(j+v*5);
        rect(-.019*B,-.02*B,.038*B*(1-v*.5),.042*B,1,['#fff','#ffdc00',colors[f.lane]][j%3]);c.restore();
      }
      text('+'+f.earned,dest,H-B*(smallMotion?.135:.04+.22*v),B*.15,gold?'#ffed44':'#fff',outlines[f.lane]);
      c.restore();
    }
    c.restore();
  }
}
