document.querySelectorAll('.experiment[hidden]').forEach(box=>{
 const i=Number(box.id.slice(-1)),q=k=>box.querySelector(k),button=q('button'),slider=q('input'),read=q('[data-read]'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const attr=(k,a,v)=>q('[data-'+k+']').setAttribute(a,v), tr=(k,v)=>attr(k,'transform',v);
 const pi=Math.PI,limit=n=>Math.max(0,Math.min(1,n)),ease=n=>(1-Math.cos(pi*limit(n)))/2,duration=[10500,8450,15000,11500,12500][i];
 let moving=!reduced.matches,visible=false,frame=0,t=0,prev=0;
 function paint(){
  const p=slider.value/1000;
  if(i===0){
   let x=24+332*p;tr('clock','translate('+x+' 0)');
   read.textContent=x<154?'Ａが減速中。Ｂの加速はこれから':x<=226?'Ａが減速、Ｂが加速。受け渡せる時間':'Ａの減速が終了。Ｂはまだ加速中';
  }else if(i===1){
   let w=ease((p-.15)/.45);
   for(let k=0;k<6;k++)for(let b=0;b<2;b++){
    attr('dot'+b+k,'cy',94+102*(b?1-w:w));
    attr('dot'+b+k,'cx',65+45*k+22*b);
   }
   read.textContent=p<.15?'白を保持：駆動なし':p<.6?'電圧をかけて、黒い粒を上へ':p<.7?'黒に書き換えたところ':'駆動を停止：黒のまま';
  }else if(i===2){
   let y=276-255*limit(p/.79),x=78*(ease((p-.085)/.22)-ease((p-.82)/.18));
   tr('human','translate(190 '+y+')');tr('left','translate('+(-x)+' 0)');tr('right','translate('+x+' 0)');
   read.textContent=p>.82?'通り終えたあと、扉が閉じる':y>249?'店の外から近づく':y>=166?'手前で検知、扉が開く':y>159?'戸の方へ進む':y>=83?'戸の近くで検知、開いた状態を保つ':'店内へ。閉じ始めるまで少し待つ';
  }else if(i===3){
   for(let j=0;j<2;j++)for(let k=0;k<2;k++){
    let y=69+j*140+k*46,v=p*(k*175+(1-j)*50);
    attr('line'+j+k,'d','M104 '+y+'h'+v);tr('point'+j+k,'translate('+(104+v)+' '+y+')')
   }
   read.textContent=p===0?'露光開始：それぞれの目印は一点':p<.55?'下の街灯は動かず、電車は動く':'露光が長いほど、電車の跡が伸びる';
  }else{
   const a=ease(p/.34),b=ease((p-.34)/.16),f=limit((p-.5)/.45);
   attr('push','d','M99 65Q190 '+(65+34*a)+' 281 65');
   let path=p<.5?'M171 149Q'+(171+26*b)+' 159 176 '+(149+27*a)+'Q190 '+(149+54*a)+' 204 '+(149+27*a)+'Q'+(209-26*b)+' 156 209 149':'M171 149Q190 '+(154+4*Math.cos(f*4*pi)*(1-f))+' 209 149';
   attr('liquid','d',path+'Z');attr('face','d',path);
   attr('drop','opacity',p>=.5?1:0);
   attr('drop','cy',178+68*f+11*ease((p-.95)/.05));
   attr('drop','ry',14-11*ease((p-.95)/.05));attr('drop','rx',12+6*ease((p-.95)/.05));
   read.textContent=p===0?'吐出前の液面':p<.34?'壁が動き、インクが押し出される':p<.50?'くびれても、まだつながっている':p<.95?'一滴が離れ、紙へ向かう':'紙に一つの点ができる';
  }

  slider.setAttribute('aria-valuetext',read.textContent);
 }
 function loop(now){
  if(!moving||!visible||document.hidden){prev=0;return}
  if(prev)t=(t+Math.min(64,now-prev)/duration)%1;
  prev=now;
  slider.value=Math.round(1000*Math.min(1,t*1.06));
  paint();frame=requestAnimationFrame(loop)
 }
 function update(){
  cancelAnimationFrame(frame);prev=0;
  button.textContent=moving?'動きを止める':'動かす';
  if(moving&&visible&&!document.hidden)frame=requestAnimationFrame(loop);
 }
 slider.addEventListener('input',()=>{moving=false;t=slider.value/1060;paint();update()});
 button.addEventListener('click',()=>{moving=!moving;update()});
 reduced.addEventListener('change',()=>{moving=false;update()});
 document.addEventListener('visibilitychange',update);
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;update()}).observe(box);
 paint();update();box.hidden=false;
});
