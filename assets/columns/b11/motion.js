document.querySelectorAll('.experiment[hidden]').forEach(box=>{
 const i=Number(box.id.slice(-1)),q=k=>box.querySelector(k),button=q('button'),slider=q('input'),read=q('[data-read]'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const attr=(k,a,v)=>q('[data-'+k+']').setAttribute(a,v), tr=(k,v)=>attr(k,'transform',v);
 const pi=Math.PI,limit=n=>Math.max(0,Math.min(1,n)),ease=n=>(1-Math.cos(pi*limit(n)))/2,duration=[13200,9000,7000,9000,8500][i];
 let moving=!reduced.matches,visible=false,frame=0,t=0,prev=0;
 function paint(){
  const p=slider.value/1000;
  if(i===0){
   const d=p*290, x=53+d;
   let edge=0,k=0;
   for(const w of [20,13,10,22,40,18,23,41,16,11,14,30,32]){
    edge+=w;if(d<edge||k===12)break;k++
   }
   tr("pin","translate("+x+" 0)");attr("hit","cy",k%2?230:177);
   read.textContent=k%2?"黒い線：戻る光が弱い":"白い部分：戻る光が強い";
  }else if(i===1){
   const dx=250*p-125,wet=Math.abs(dx)<45;
   tr("water","translate("+(190+dx)+" 0)");
   attr("back","stroke-width",wet?3:9);attr("return","stroke-width",wet?1:5);
   const v=Math.min(25,Math.max(0,(45+dx)*.66), Math.sqrt(Math.max(0,45*45-dx*dx))*.64);
   attr("out","d","M190 100l"+v+" "+(-v*.60));
   attr("out","opacity",wet?1:0);
   read.textContent=wet?"反射点に水：戻る光が減る":"反射点は乾いている：光がよく戻る";
  }else if(i===2){
   const theta=2*pi*p,move=-31*Math.cos(theta);
   attr("string","d","M24 91Q190 "+(91+2*move)+" 356 91");
   read.textContent=p===0||p===1?"遠い端：折り返す瞬間":p===.5?"近い端：折り返す瞬間":p<.5?"磁石に近づく":"磁石から離れる";
  }else if(i===3){
   for(let k=0;k<2;k++){
    const a=limit(p*2/(1+k)),x=63+119*(1+k)*(1-Math.abs(2*a-1));
    tr('wave'+k,'translate('+x+' '+(78+130*k)+')');
   }
   read.textContent=p===0?'二つの音が同時に出発':p<.25?'どちらも壁に向かう':p<.5?'上の音が先に反射':p===.5?'上は往復完了、下は壁で反射':p<1?'上は往復完了、下は帰り道':'下も往復完了。所要時間は上の2倍';
  }else{
   const x=40+300*p, amount=ease((x-146)/40);
   attr('toner','cx',x);attr('toner','cy',127+8*amount);
   attr('toner','rx',10+5*amount);attr('toner','ry',10-8*amount);
   read.textContent=x<146?"転写後：粒が紙に載った状態":x<=231?"熱と圧力を加える":"定着後：トナーが紙に密着";
  }
  slider.setAttribute('aria-valuetext',read.textContent);
 }
 function loop(now){
  if(!moving||!visible||document.hidden){prev=0;return}
  if(prev)t=(t+Math.min(64,now-prev)/duration)%1;
  prev=now;
  const u=Math.min(1,t*1.06);slider.value=Math.round(1000*(i===3?(u<.44?u/.88:u<.56?.5:(u-.12)/.88):u));
  paint();frame=requestAnimationFrame(loop)
 }
 function update(){
  cancelAnimationFrame(frame);prev=0;
  button.textContent=moving?'動きを止める':'動かす';
  if(moving&&visible&&!document.hidden)frame=requestAnimationFrame(loop);
 }
 slider.addEventListener('input',()=>{moving=false;t=(i===3?slider.value*.88+(slider.value>=500?120:0):slider.value)/1060;paint();update()});
 button.addEventListener('click',()=>{moving=!moving;update()});
 reduced.addEventListener('change',()=>{moving=false;update()});
 document.addEventListener('visibilitychange',update);
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;update()}).observe(box);
 paint();update();box.hidden=false;
});
