import {Pad,spatial} from './pad.js';
const pad=new Pad(), $=s=>document.querySelector(s);
export function gameControls({root,ui,read,save,action,suspend,l,view,playTone}){
 let dead=read('deadzone',.21),swap=read('swap',false),current=null,active=false,padView='',memo='',lost=false,last=0;
 function controls(){
   return '<div class="padRead"><div class="padDot"><i></i></div><div><b id="padStatus"></b><p class="fine" id="padTest"></p></div></div>'+
    '<div class="guide padGuide">'+[
      [l('左スティック・十字キー','Left stick / D-pad'),l('移動・選択','Move / navigate')],
      [swap?'B / ○':'A / ×',l('決定','Confirm')],
      [swap?'A / ×':'B / ○',l('戻る','Back')],
      ['Y / △',l('ミニマップ','Minimap')],
      ['X / □',l('引き直し','Reroll')],
      ['START / OPTIONS',l('一時停止・再開','Pause / resume')],
      [l('右スティック','Right stick'),l('画面スクロール','Scroll menus')]
    ].map(([k,v])=>'<div><strong>'+k+'</strong><span>'+v+'</span></div>').join('')+'</div>'+
    '<p class="fine">'+l('ゲームを開いたままパッドのボタンを押してください。標準配置以外ではボタンが異なる場合があります。','Press a controller button while the game is open. Non-standard layouts may differ.')+'</p>'
 }
 function prompt(){
   if(!$('#padStatus'))return;
   const ready=pad.index>=0;
   $('#padStatus').textContent=pad.blocked?l('この環境では利用できません','Gamepad input unavailable'):ready?l('接続中','Connected')+(pad.raw?' · RAW':''):l('接続待ち','Waiting for controller');
   $('#padTest').textContent=ready?pad.name.slice(0,50)+' '+pad.old.map((v,i)=>v?'['+i+']':'').join(''):l('キーボード・タッチ操作も使えます','Keyboard and touch also work');
   $('.padDot i').style.transform='translate('+pad.axis[0]*17+'px,'+pad.axis[1]*17+'px)';
 }
 function select(el){
  if(!el)return;
  current?.classList.remove('padFocus');current=el;
  current.classList.add('padFocus');memo=el.dataset.do||'';
  current.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
 }
 function list(){return Array.from(ui.querySelectorAll('button:not(:disabled),summary')).filter(e=>!!e.getClientRects().length)}
 function fallback(items){
   const priority={home:['resumeSave','setup'],pause:['resume'],setup:['start'],level:['pick0'],workshop:['train0','deploy'],robot:['evolveBot','assemble','escort','hunt0'],result:['retry'],help:['setup'],replace:['resumeSave'],rank:['online'],book:['book0'],settings:['sfx'],controller:['dead']};
   for(let a of priority[view()]||[]){const v=items.find(e=>e.dataset.do===a);if(v)return v}
   return items.find(e=>!e.classList.contains('tool'))||items[0]
 }
 function render(){
   const v=view();if(v==='controller')prompt();
   if(v!==padView){memo='';padView=v;pad.wait=true}
   current=null;
   if(active&&v!=='run'){const items=list();select(items.find(e=>memo&&e.dataset.do===memo)||fallback(items))}
   if(lost&&v==='pause')$('.panel .bar').insertAdjacentHTML('afterend','<p class="pink">'+l('パッドの接続が切れました。','Controller disconnected.')+'</p>');
   if(v==='run')lost=false
 }
 function key(k){
   const v=view();active=true;
   if(k==='map'&&v==='run'){action('minimap');return}
   if(k==='start'){if(v==='run')suspend();else if(v==='pause'||v==='inventory')action('resume');else if(v==='setup')action('start');return}
   if(v==='run'||v==='loading')return;
   if(k==='back'){if(v==='pause')action('resume');else $('.panel .bar .tool')?.click();return}
   if(k==='reroll'&&v==='level'){ui.querySelector('[data-do=reroll]:not(:disabled)')?.click();return}
   const items=list();if(!items.length)return;
   if(!items.includes(current))select(fallback(items));
   if(k==='ok'){current?.click();return}
   const idx=items.indexOf(current);
   const to=k==='prev'?(idx+items.length-1)%items.length:k==='next'?(idx+1)%items.length:spatial(items.map(e=>e.getBoundingClientRect()),idx,k);
   if(to!==idx){select(items[to]);playTone(540,.045,'triangle')}
   else if(k==='up'||k==='down')$('.panel')?.scrollBy(0,k==='down'?145:-145)
 }
 function poll(now){
   if(document.hidden||!document.hasFocus()){pad.wait=true;return null}
   if(pad.blocked)return null;let all=[];
   try{if(navigator.getGamepads)all=navigator.getGamepads()||[];else pad.blocked=true}catch{pad.blocked=true}
   const v=view(),r=pad.sample(all,now,v==='run',dead,swap);
   if(r.lost){active=false;lost=true;current?.classList.remove('padFocus');current=null;if(v==='run')suspend()}
   if(r.linked){lost=false;active=true;render();if(v==='pause')$('.panel .pink:not(b)')?.remove()}
   if(v==='controller'&&now-last>55){last=now;prompt()}
   if(v!=='run'&&r.scroll){$('.panel')?.scrollBy(0,r.scroll)}
   if(r.event&&!document.activeElement?.matches('input'))key(r.event);
   if(v==='run'&&(r.x||r.y))active=true;
   return r
 }
 root.addEventListener('pointerdown',()=>{active=false;current?.classList.remove('padFocus');current=null;memo=''},true);
 function set(a){if(a==='dead'){dead=dead===.21?.32:dead===.32?.12:.21;save('deadzone',dead)}
 else if(a==='swap'){swap=!swap;save('swap',swap)}}
 return {poll,render,controls,set,get dead(){return dead},get swap(){return swap},get connected(){return pad.index>=0}}
}
