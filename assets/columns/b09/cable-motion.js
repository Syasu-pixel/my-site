document.querySelectorAll('#model5[hidden]').forEach(box=>{
 const q=k=>box.querySelector(k),button=q('button'),slider=q('input'),read=q('[data-read]'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
 let moving=!reduced.matches,visible=false,frame=0,t=0,prev=0;
 function paint(){
  const p=slider.value/1000, car=216-136*p, bend=252-68*p;
  q('[data-cable]').setAttribute('d','M136 119V'+bend+'A44 44 0 0 0 224 '+bend+'V'+car);
  q('[data-cabin]').setAttribute('transform','translate(0 '+car+')');
  q('[data-bottom]').setAttribute('transform','translate(0 '+(bend+44)+')');
  read.textContent='かご ＋'+(p*2).toFixed(2)+' m ／ 底 ＋'+p.toFixed(2)+' m';
  slider.setAttribute('aria-valuetext',read.textContent);
 }
 function loop(now){
  if(!moving||!visible||document.hidden){prev=0;return}
  if(prev)t=(t+Math.min(64,now-prev)/12500)%1;
  prev=now;slider.value=10*Math.round(50*(1-Math.cos(2*Math.PI*t)));
  paint();frame=requestAnimationFrame(loop)
 }
 function update(){
  cancelAnimationFrame(frame);prev=0;
  button.textContent=moving?'動きを止める':'動かす';
  if(moving&&visible&&!document.hidden)frame=requestAnimationFrame(loop);
 }
 slider.addEventListener('input',()=>{moving=false;t=Math.acos(1-slider.value/500)/(2*Math.PI);paint();update()});
 button.addEventListener('click',()=>{moving=!moving;update()});
 reduced.addEventListener('change',()=>{moving=false;update()});
 document.addEventListener('visibilitychange',update);
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;update()}).observe(box);
 paint();update();box.hidden=false;
});
