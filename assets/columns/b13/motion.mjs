const clamp=(t)=>Math.max(0,Math.min(1,t));
const ramp=(t,a,b)=>clamp((t-a)/(b-a));
const motion=matchMedia('(prefers-reduced-motion: reduce)');
for(const fig of document.querySelectorAll('[data-b13]')){
 const ctl=fig.querySelector('.b13-controls'),range=ctl.querySelector('input'),button=ctl.querySelector('button'),out=ctl.querySelector('output');
 const steps=[...fig.querySelectorAll('ol li')].map(x=>x.textContent);
 const parts=Object.fromEntries([...fig.querySelectorAll('[data-part]')].map(x=>[x.dataset.part,x]));
 const bounds={fog:[.19,.39],fridge:[.25,.87],smoke:[.15,.81],ups:[.31,.71],solar:[.15,.77]}[fig.dataset.b13];
 let t=0,visible=false,want=!motion.matches,frame=0,last=0;
 const opacity=(n,v)=>parts[n]?.setAttribute('opacity',clamp(v));
 const translate=(n,x,y)=>parts[n]?.setAttribute('transform','translate('+x+' '+y+')');
 const line=(n,v)=>{parts[n]?.setAttribute('stroke-dasharray',clamp(v)+' 1');opacity(n,v>0?1:0)};
 const rules={
  fog(p){opacity('front-fog',1-ramp(p,.21,.72));const h=80*ramp(p,.18,.72);parts['front-clear'].setAttribute('height',String(h));parts['front-clear'].setAttribute('y',String(166-h));for(const v of fig.querySelectorAll('[data-heat]')){const a=17*ramp(p,.38,.9),y=Number(v.dataset.heat);v.setAttribute('height',2*a);v.setAttribute('y',y-a)}for(let i=0;i<3;i++){const a=ramp(p,.15+i*.022,.51+i*.025);line('air'+i,a);if(a>0&&p>.88)opacity('air'+i,1-ramp(p,.88,1));}},
  fridge(p){opacity('frost',1-ramp(p,.29,.63));opacity('heater',ramp(p,.22,.34)*(1-ramp(p,.61,.73)));for(const v of fig.querySelectorAll('[data-drop]')){const i=+v.dataset.drop,x=ramp(p,.38+i*.065,.61+i*.075);v.setAttribute('opacity',x>0&&x<1?Math.min(1,x*8,(1-x)*8):0);v.setAttribute('transform','translate(0 '+(x*72)+')')}opacity('flow',p<.2?1-ramp(p,.10,.23):ramp(p,.87,.96));opacity('tray-water',ramp(p,.61,.86))},
  smoke(p){translate('smoke',78*(1-ramp(p,.12,.47)),0);opacity('smoke',ramp(p,.12,.45));line('beam',ramp(p,0,.31));line('received',ramp(p,.5,.81));opacity('scatter',ramp(p,.49,.65));opacity('detector',ramp(p,.81,.95));},
  ups(p){const fade=1-ramp(p,.31,.46);opacity('upper-ac',fade);opacity('lower-ac',fade);opacity('upper-bat',ramp(p,.57,.7));opacity('lower-bat',ramp(p,.41,.52));opacity('upper-load',p<.49?fade:ramp(p,.58,.71));},
  solar(p){translate('shadow',-13*(1-ramp(p,.14,.73)),0);opacity('shadow',ramp(p,.14,.44));opacity('b-direct',1-ramp(p,.54,.77));line('bypass',ramp(p,.51,.77));}
 };
 function render(){rules[fig.dataset.b13]?.(t);const stage=t<bounds[0]?0:t<bounds[1]?1:2;const value=Math.round(t*1000);range.value=value;range.setAttribute('aria-valuetext',Math.round(t*100)+'パーセント：'+steps[stage]);if(out.dataset.stage!==String(stage)){out.textContent=steps[stage];out.dataset.stage=stage}const playing=visible&&want&&!document.hidden;button.textContent=playing?'一時停止':'再生';button.setAttribute('aria-pressed',String(playing));}
 function update(now){const dt=last?Math.min(now-last,55):0;last=now;if(want&&visible&&!document.hidden){t=(t+dt/9100)%1;render();frame=requestAnimationFrame(update)}else{frame=0;last=0;render()}}
 function sync(){if(want&&visible&&!document.hidden){if(!frame)frame=requestAnimationFrame(update)}else{if(frame)cancelAnimationFrame(frame);frame=0;last=0;}render();}
 range.addEventListener('input',()=>{want=false;t=Number(range.value)/1000;sync()});
 range.addEventListener('pointerdown',()=>{want=false;sync()});
 button.addEventListener('click',()=>{if(want){want=false}else{if(t>=.999)t=0;want=true;}sync()});
 if('IntersectionObserver'in window){new IntersectionObserver(entries=>{visible=entries[0].intersectionRatio>.15;sync()},{threshold:[0,.16]}).observe(fig.querySelector('svg'));}else{visible=true;}
 motion.addEventListener('change',()=>{if(motion.matches)want=false;sync()});
 document.addEventListener('visibilitychange',sync);
 ctl.hidden=false;sync();
}
