document.querySelectorAll('.experiment[hidden]').forEach(box=>{
 const i=Number(box.id.slice(-1)),q=k=>box.querySelector(k),button=q('button'),slider=q('input'),read=q('[data-read]'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const attr=(k,a,v)=>q('[data-'+k+']').setAttribute(a,v), tr=(k,v)=>attr(k,'transform',v);
 const pi=Math.PI,limit=n=>Math.max(0,Math.min(1,n)),ease=n=>(1-Math.cos(pi*limit(n)))/2,duration=[10500,8450,15000,11500,12500][i];
 let moving=!reduced.matches,visible=false,frame=0,t=0,prev=0;
 function paint(){
  const p=slider.value/1000;
  if(i===0){
   let u=109*p;
   attr('rope','d','M145 '+(225-u)+'V60A45 45 0 0 1 235 60V'+(116+u));
   tr('lift','translate(0 '+(225-u)+')');tr('counter','translate(0 '+(116+u)+')');tr('wheel','rotate('+(u/45*180/pi)+' 190 60)');
   read.textContent=p<.49?'かごが下、おもりが上':p>.51?'かごが上、おもりが下':'二つがすれ違う位置';
  }else if(i===1){
   const n=Number(slider.value);
   for(let r=0;r<7;r++){
    const g=q('[data-row="'+r+'"]');
    g.setAttribute('visibility',r<n?'visible':'hidden');g.setAttribute('transform','translate(0 '+(219-(n-1-r)*31)+')')
   }
   for(let j=0;j<5;j++){
    const on=(n===1||n===7)?j>0&&j<4:j===0||j===4;
    q('[data-cell="'+j+'"]').setAttribute('fill',on?'#ff7752':'#a89e86')
   }
   read.textContent=n+'列目：'+((n===1||n===7)?'中央の3点':'両端の2点')+(n===7?'で完成':'を温める');
  }else if(i===2){
   const angle=360*(1-Math.pow(1-limit(p/.29),2))+360*Math.pow(limit((p-.72)/.28),2);
   tr('drum','rotate('+angle+' 190 148)');
   attr('water','opacity',.82*(ease((p-.32)/.09)-ease((p-.6)/.1)));
   for(let j=0;j<4;j++)tr('cloth="'+j+'"','rotate('+((j-1.5)*(29+61*ease((p-.42)/.17)))+' 190 148)');
   read.textContent=p<.29?'片寄りのため減速':p<.32?'いったん停止':p<.42?'注水':p<.6?'ほぐれて位置が変わる':p<.72?'排水':'再び脱水';
  }else if(i===3){
   const x=200*p-100;
   tr('phone','translate('+x+' 0)');read.textContent=x===0?'中心が一致':(x<0?'スマホが左':'スマホが右')+'にずれた状態';
  }else{
   const wave=x=>145+30*Math.sin(pi*(x+760*p)/95+pi*Math.max(0,x+760*p-570)/95);
   let pts='';for(let x=0;x<=380;x+=2)pts+=x+','+wave(x).toFixed(2)+' ';
   attr('groove','points',pts);const y=wave(190);attr('tip','cy',y);attr('stem','d','M190 '+y+'L315 145');
   read.textContent=p<.5?'広い間隔：ゆっくり往復':'狭い間隔：細かく往復';
  }
  slider.setAttribute('aria-valuetext',read.textContent);
 }
 function loop(now){
  if(!moving||!visible||document.hidden){prev=0;return}
  if(prev)t=(t+Math.min(64,now-prev)/duration)%1;
  prev=now;
  slider.value=i===1?1+Math.min(6,Math.floor(8*t)):Math.round(1000*((i===0||i===3)?ease(2*Math.min(t,1-t)):Math.min(1,t*1.06)));
  paint();frame=requestAnimationFrame(loop)
 }
 function update(){
  cancelAnimationFrame(frame);prev=0;
  button.textContent=moving?'動きを止める':'動かす';
  if(moving&&visible&&!document.hidden)frame=requestAnimationFrame(loop);
 }
 slider.addEventListener('input',()=>{moving=false;t=i===1?(slider.value-1)/8:(i===0||i===3)?Math.acos(1-slider.value/500)/(2*pi):slider.value/1060;paint();update()});
 button.addEventListener('click',()=>{moving=!moving;update()});
 reduced.addEventListener('change',()=>{moving=false;update()});
 document.addEventListener('visibilitychange',update);
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;update()}).observe(box);
 paint();update();box.hidden=false;
});
