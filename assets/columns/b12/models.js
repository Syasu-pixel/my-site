'use strict';
(() => {
  const clamp=(v)=>Math.max(0,Math.min(1,v));
  const lerp=(a,b,t)=>a+(b-a)*t;
  const smooth=(t)=>{ t=clamp(t); return t*t*(3-2*t); };
  const span=(p,a,b)=>clamp((p-a)/(b-a));
  const fx=(v)=>Number(v.toFixed(3));
  const attr=(e,k,v)=>e?.setAttribute(k,typeof v==='number'?fx(v):v);
  const path=(e,points)=>attr(e,'d',points.map(([x,y],i)=>(i?'L':'M')+fx(x)+' '+fx(y)).join(' '));
  const move=(e,x,y=0)=>attr(e,'transform','translate('+fx(x)+' '+fx(y)+')');
  const angle=(e,d,x,y)=>attr(e,'transform','rotate('+fx(d)+' '+x+' '+y+')');
  const fade=(e,o)=>attr(e,'opacity',clamp(o));
  const ray=(e,points,d)=>{
    let end=points[0], pointsDrawn=[end], remaining=Math.max(0,d);
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
      if(remaining<len){
        end=[lerp(a[0],b[0],remaining/len),lerp(a[1],b[1],remaining/len)];
        pointsDrawn.push(end);break;
      }
      pointsDrawn.push(b);end=b;
      remaining-=len;
    }
    if(pointsDrawn.length===1)pointsDrawn.push(end);
    path(e,pointsDrawn);fade(e,d>0?1:0);
  };
  const tracks={
    vacuum:{ms:8000, render(fig,p){
      const load=lerp(0,.91,p),flow=1-load*.85;
      const travelled=385*(p-.85*.91*p*p/2);
      fig.querySelectorAll('.flow-packet').forEach((e,i)=>{
        const width=20, start=i%4*31, segment=i<4?[30,193]:[227,372];
        const room=segment[1]-segment[0];
        // Topological distinction: markers on both sides never travel through the filter drawing.
        const q=(start+travelled)%room, x=segment[0]+q, y=Number(e.dataset.y);
        path(e,[[Math.max(segment[0],x-width),y],[x,y]]);
        fade(e,smooth(q/19)*smooth((room-q)/19)*lerp(.44,1,flow));
      });
      fig.querySelectorAll('.grit').forEach((e,i)=>fade(e,smooth(span(p,i*.077,i*.077+.29))));
      attr(fig.querySelector('.vac-rate'),'width',173*flow);
      return p<.20?'袋の壁を空気が通り、ファンから排気へ':p<.66?'ほこりが壁に付き、通る空気が減る':'袋に空きがあっても、通る空気がさらに減る';
    }},
    faucet:{ms:11200, render(fig,p){
      const f=(n)=>fig.querySelector(n);
      const hand=(smooth(span(p,.04,.24))*(1-smooth(span(p,.63,.79))));
      move(f('.sensing-hand'),-89*(1-hand),16*(1-hand));
      fade(f('.sensing-hand'),smooth(span(hand,0,.40)));
      const mirror=smooth(span(p,.81,.90));fade(f('.shiny-mirror'),mirror);
      const to=mirror>.001?[219,lerp(129,142,mirror)]:[lerp(226,219,hand),lerp(129,139,hand)];
      const out=[[200,79],to];
      ray(f('.emit-ray'),out,Math.hypot(to[0]-200,to[1]-79)*smooth(span(p,.0,.13)));
      const detected=smooth(span(p,.24,.34))*(1-smooth(span(p,.62,.70)));
      const refl=[to,[217,79]];
      ray(f('.sense-ray'),refl,Math.hypot(to[0]-217,to[1]-79)*detected);
      const opt=[[219,142],[255,79]];
      ray(f('.mirror-ray'),opt,Math.hypot(36,63)*smooth(span(p,.89,.99)));
      const valve=smooth(span(p,.38,.49))*(1-smooth(span(p,.63,.72)));
      const water=smooth(span(p,.44,.55))*(1-smooth(span(p,.63,.73)));
      angle(f('.gate-disk'),valve*90,355,111);
      path(f('.stream-main'),[[233,75],[233,lerp(75,144,water)]]);
      fade(f('.stream-main'),water);
      const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
      attr(f('.stream-main'),'stroke-dashoffset',reduced?0:-p*186);
      return p<.24?'発光：手が来る前は、弁は閉じたまま':p<.39?'受光：手から戻った光を先に検知':p<.64?'検知のあと弁が開き、水が手に届く':p<.81?'手を離すと、弁が閉じて止水する':'鏡面反射の例：光が受光側から外れる';
    }},
    gps:{ms:10000, render(fig,p){
      const s=[64,119],wall=[218.5,54],r=[373,119];
      const direct=Math.hypot(r[0]-s[0],r[1]-s[1]);
      const reflect=2*Math.hypot(wall[0]-s[0],wall[1]-s[1]);
      const distance=375*p; // shared constant scale along both routes; no easing or resets within cycle
      ray(fig.querySelector('.live-direct'),[s,r],Math.min(distance,direct));
      ray(fig.querySelector('.live-reflect'),[s,wall,r],Math.min(distance,reflect));
      fade(fig.querySelector('.gps-touch'),smooth(span(distance,reflect/2-4,reflect/2+10)));
      fade(fig.querySelector('.gps-arrived'),smooth(span(distance,direct,direct+8)));
      return distance<reflect/2?'衛星側から同時に進む。青は直達、茶は反射の経路':distance<direct?'反射波が外壁の同じ側で折り返す':distance<reflect?'直達波が先に到着。反射波はまだ途中':'反射波も到着。長い経路を通った分だけ遅い';
    }},
    bike:{ms:9750, render(fig,p){
      const z=clamp(p/.72);
      // Integral of a smooth stop; phase remains continuous at the coast boundary.
      const integratedCrank=(z-z*z*z+.5*z*z*z*z)*.72;
      // The wheels move during the whole coast; the path markers track the same travel.
      const travel=lerp(0,190,p*p*(2.1-1.1*p));
      const crank=22+2780*integratedCrank;
      const wheel=travel*6.45;
      fig.querySelectorAll('[data-rotate]').forEach(e=>{
        const [x,y,k]=e.dataset.rotate.split(' ');
        angle(e,k==='crank'?crank:wheel,x,y);
      });
      move(fig.querySelector('.bicycle-unit'),lerp(-7,7,p));
      attr(fig.querySelector('.road'), 'stroke-dashoffset',-travel);
      const effort=smooth(span(p,0,.15))*(1-smooth(span(p,.59,.72)))*(.80+.12*Math.sin(p*7));
      path(fig.querySelector('.assist-live'),[[192,187],[192+185*effort,187]]);
      fade(fig.querySelector('.assist-live'),effort*1.25);
      attr(fig.querySelector('.assist-bar'),'width',163*effort);
      return p<.18?'踏み始めると、踏む力に応じて補助が加わる例':p<.72?'ペダルと車輪は異なる速さ。補助は走行状況に応じて変化':'ペダルと補助が止まっても、車輪は惰性で回る';
    }},
    led:{ms:8600, render(fig,p){
      const f=(n)=>fig.querySelector(n);
      angle(f('.dial-live'),lerp(48,-48,p),219,67);
      const ok=lerp(.94,.17,p);
      // An illustration of one mismatch: abrupt loss of output, not a fake continuous fade.
      const bad=p<.62?lerp(.94,.54,p/.62):0;
      for(const [amount,kind] of [[ok,'ok'],[bad,'bad']]){
        attr(f('.bar-'+kind),'width',150*amount);
        fade(f('.lamp-'+kind),amount);
      }
      return bad===0?'同じつまみ位置。適合は弱く点灯し、不適合の例は消灯':p>.42?'同じつまみ位置。適合はなめらかに暗くなる。この不適合例はしきい値で消える':'同じつまみ位置。両方が点灯する例';
    }}
  };
  document.querySelectorAll('.b12-model[data-model]').forEach((fig)=>{
    const track=tracks[fig.dataset.model];
    const slider=fig.querySelector('input[type=range]'),button=fig.querySelector('button'),read=fig.querySelector('output');
    const percent=fig.querySelector('.b12-percent'), svg=fig.querySelector('svg');
    if(!track||!slider||!button||!read)return;
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    let frame=0, p=0, stamp=0, endAt=0, resetAt=0, visible=false, manuallyHeld=false, running=false;
    const veil=(show)=>{
      svg.style.opacity=String(fx(show));slider.style.opacity=String(fx(show));
      if(percent)percent.style.opacity=String(fx(show));
    };
    const apply=(v)=>{
      p=clamp(v);
      const pct=Math.round(p*1000), reading=track.render(fig,p);
      fig.dataset.progress=String(pct);
      if(Number(slider.value)!==pct)slider.value=pct;
      if(percent)percent.textContent=Math.round(p*100)+'%';
      if(read.textContent!==reading)read.textContent=reading;
      if(!running){slider.setAttribute('aria-valuetext',Math.round(p*100)+'%：'+reading);button.textContent=p===1?'はじめから再生':'再生';}
    };
    const pause=()=>{
      if(frame)cancelAnimationFrame(frame);
      frame=0;stamp=0;endAt=0;resetAt=0;running=false;
      fig.dataset.loopPhase='progress';veil(1);
      slider.setAttribute('aria-valuetext',Math.round(p*100)+'%：'+read.textContent);
      fig.dataset.playing='false';
      button.textContent=p===1?'はじめから再生':'再生';button.setAttribute('aria-pressed','false');
    };
    const tick=(now)=>{
      frame=0;
      if(!running||document.hidden||!visible){pause();return}
      if(resetAt){
        const showing=smooth(span(now,resetAt,resetAt+450));
        veil(showing);
        if(showing===1){resetAt=0;fig.dataset.loopPhase='progress'}
      }else if(p===1){
        if(media.matches){pause();return}
        if(!endAt){endAt=now;fig.dataset.loopPhase='end'}
        const fading=smooth(span(now,endAt+800,endAt+1200));
        veil(1-fading);
        if(fading===1){apply(0);endAt=0;resetAt=now;fig.dataset.loopPhase='restart'}
      }else if(stamp){
        apply(p+Math.min(45,Math.max(0,now-stamp))/track.ms);
      }
      stamp=now;
      frame=requestAnimationFrame(tick);
    };
    const play=(restart=false)=>{
      if(running||!visible||document.hidden)return;
      if(restart&&p===1)apply(0);
      running=true;stamp=0;fig.dataset.playing='true';
      button.textContent='一時停止';button.setAttribute('aria-pressed','true');
      frame=requestAnimationFrame(tick);
    };
    // A native range stays keyboard-, pointer-, touch- and assistive-technology accessible.
    const seekHold=()=>{manuallyHeld=true;pause()};
    slider.addEventListener('pointerdown',seekHold);
    slider.addEventListener('focus',seekHold);
    slider.addEventListener('input',()=>{seekHold(); apply(Number(slider.value)/1000)});
    button.addEventListener('click',()=>{
      if(running){manuallyHeld=true;pause()}
      else{manuallyHeld=false;play(true)}
    });
    if('IntersectionObserver' in window){
      const io=new IntersectionObserver(entries=>{
        for(const e of entries){
          visible=e.isIntersecting&&e.intersectionRatio>=.30;
          if(!visible)pause();
          else if(!manuallyHeld&&!media.matches)play();
        }
      },{threshold:[0,.30]});
      io.observe(fig.querySelector('svg'));
    }else{visible=true} // older browsers: manual only
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden)pause();
      else if(!manuallyHeld&&!media.matches&&visible)play();
    });
    media.addEventListener('change',()=>{if(media.matches)pause();else if(!manuallyHeld&&visible)play()});
    apply(0);pause();fig.querySelector('.b12-controls').hidden=false;
  });
})();
