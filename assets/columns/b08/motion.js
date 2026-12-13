document.querySelectorAll('.experiment').forEach(box=>{
 const polar=box.id==='polar',bat=box.querySelector('button'),slider=box.querySelector('input'),read=box.querySelector('output'), reduced=matchMedia('(prefers-reduced-motion:reduce)');
 let moving=!reduced.matches,frame,t=0,prev=0,visible=false;
 const paint=()=>{
  const angle=Number(slider.value);
  const strength=polar?Math.cos(angle*Math.PI/180)**2:(0.6+0.4*Math.sin(angle*Math.PI/180));
  if(polar){
   box.querySelector('[data-axis]').setAttribute('transform','rotate('+angle+' 102 102)');
   box.querySelector('[data-glass]').setAttribute('opacity',1-strength);
   read.textContent=angle+'° ｜ 光の強さ '+Math.round(100*strength)+'％';
  }else{
   box.querySelector('[data-gate]').setAttribute('x',40+angle/360*300-15);
   const value=0.6+(strength-0.6)*Math.sin(Math.PI/10)/(Math.PI/10);
   box.querySelector('[data-bar]').setAttribute('width',300*value);
   read.textContent='この区間の平均の明るさ　'+Math.round(value*100)+'％';
  }
 };
 const loop=now=>{
  if(!moving||!visible||document.hidden){prev=0;return}
  if(prev)t+=Math.min(64,now-prev);
  prev=now;
  slider.value=polar?Math.round(90*(1-Math.cos(t*2*Math.PI/14000))):Math.round((t%12000)/12000*360);
  paint(); frame=requestAnimationFrame(loop)
 };
 const update=()=>{
  cancelAnimationFrame(frame);prev=0;
  bat.textContent=moving?'動きを止める':'動かす';
  if(moving&&visible&&!document.hidden)frame=requestAnimationFrame(loop)
 };
 slider.addEventListener('input',()=>{moving=false;t=polar?Math.acos(1-slider.value/90)*14000/Math.PI/2:slider.value/360*12000;paint();update()});
 bat.addEventListener('click',()=>{moving=!moving;update()});
 reduced.addEventListener('change',()=>{moving=false;update()});
 document.addEventListener('visibilitychange',update);
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;update()}).observe(box);
 paint();update();box.hidden=false;
});
