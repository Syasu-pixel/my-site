import {bottleneck,cycle,machines,rate,upgrade} from './sim.js'

// This is a browser preference shared by all three slots. Loading a saved
// company never starts the tour. Practice can always replay it from the title.
export const introKey='dc.factory-tycoon.line01.controls.v1'
export const showIntro=(practice,restart,seen)=>practice||restart&&!seen
export function robotChange(s,from=s.level[2]){
 const to=Math.min(5,from+1)
 const seconds=lv=>cycle(s,2,s.item,lv)
 const after={...s,level:s.level.map((lv,i)=>i===2?to:lv)}
 return {from,to,oldSpeed:60/seconds(from),speed:60/seconds(to),seconds:seconds(to),
  line:rate(after),slow:bottleneck(after),price:upgrade({...s,level:s.level.map((lv,i)=>i===2?from:lv)},2)}
}
export function controls({tr,button,host,get,practice,money,text,spotlight,finish}){
 let step=0,change=null,preview=false,closed=false
 const dock=k=>'#dock [data-a="'+k+'"]'
 const row='.machineRow [data-a="quick:2"]'
 const find=sel=>sel&&document.querySelector(sel)
 const visible=el=>el&&el.getClientRects().length>0
 const clear=()=>{
  document.querySelectorAll('.teaching,.introFocus').forEach(e=>e.classList.remove('teaching','introFocus'))
  spotlight(false)
 }
 function end(skip=false){
  if(closed)return
  closed=true;clear();removeEventListener('resize',draw)
  host.hidden=true;host.replaceChildren();host.classList.remove('intro')
  host.removeAttribute('style');host.removeAttribute('aria-live')
  finish(skip)
 }
 function place(target){
  const low=document.getElementById('plants').getBoundingClientRect().bottom+9
  const dockY=document.getElementById('dock').getBoundingClientRect().top
  let left=10,right=innerWidth-10,top=low,bottom=dockY>low?dockY-8:innerHeight-10
  const panel=target?.closest('.win')
  if(panel){
   const box=panel.getBoundingClientRect()
   if(box.width<innerWidth*.62){
    if(box.x+box.width/2>innerWidth/2)right=Math.min(right,box.left-12)
    else left=Math.max(left,box.right+12)
   }else if(box.top+box.height/2>innerHeight/2)bottom=Math.min(bottom,box.top-8)
   else top=Math.max(top,box.bottom+8)
  }
  if(innerWidth>=940){
   for(const w of document.querySelectorAll('.win:not(.mini)')){
    const r=w.getBoundingClientRect()
    if(r.right+300<right&&r.left<innerWidth*.3)left=Math.max(left,r.right+10)
    if(r.left-300>left&&r.right>innerWidth*.7)right=Math.min(right,r.left-10)
   }
  }
  if(bottom-top<122)top=Math.max(5,bottom-152)
  const wide=innerHeight<=540&&innerWidth>=650
  if(wide&&panel){
   const width=Math.min(266,innerWidth*.315)
   if(left>10)left=right-width
   else right=left+width
  }
  host.style.width=Math.max(198,Math.min(388,right-left))+'px'
  const half=host.offsetWidth/2
  host.style.left=Math.max(left+half,Math.min(innerWidth/2,right-half))+'px'
  host.style.maxHeight=Math.max(114,bottom-top)+'px'
  host.style.top=top+'px'
 }
 function draw(){
  if(closed)return
  clear()
  const s=get(),r=change||robotChange(s)
  const pace=n=>n.toFixed(1),speed=pace(r.oldSpeed)+' → '+pace(r.speed)+tr(' 個/分',' /min')
  const slow=r.slow===5?tr('ベルト','belt'):text(machines[r.slow])
  const next=r.slow===2?tr('組立が最も遅い工程です。','Assembly is still slowest.'):tr('次に遅いのは'+slow+'です。',slow+' is now slowest.')
  let title,copy,cmd,label,target,focus,dockKey
  if(step===0){
   title=tr('「建設」を押してみよう','Start with Build')
   copy=s.foundry?tr('森さんと定期契約を結びました。次は建設で、ラインを支える設備を見てみましょう。','Mori signed a supply contract. Open Build to see how to support your new line.'):tr('第1工場はすでに稼働中です。画面下の工具のボタンから、追加できる設備を見てみましょう。','Plant 01 is already running. Tap the tools at the bottom to see what you can add.')
   cmd=dockKey='build';label=tr('建設を開く','Open Build')
  }else if(step===1){
   title=tr('「建設」で工場を広げる','Expand with Build')
   copy=tr('補助設備を選ぶと、工場奥の＋に置けます。例えばPLC制御盤は全工程の時間を15％短縮。上のボタンから第2工場も建てられます。','Place support units on a + at the back. A PLC cabinet cuts cycle times by 15%. Use the top option to build Plant 02.')
   focus=find('[data-a="buy:0"]')||find('.win[data-key="build"] h3')
   cmd=dockKey='line';label=tr('次は「ライン」','Open Line')
  }else if(step===2){
   title=tr('「ライン」で工程ごとの能力を比較','Compare stations in Line')
   const bottleneckNow=bottleneck(s)===2
   copy=tr('数字は1分間に作れる個数。'+(bottleneckNow?'オレンジの組立ロボットが最も遅い工程です。':'オレンジが最も遅い工程です。')+'ロボットの右の「強化」で '+speed+'。','Values are units per minute. Orange marks the slowest step. Use Upgrade beside the robot for '+speed+'.')
   target=find(row);focus=target?.closest('.machineRow')
   if(visible(target)){
    spotlight(true)
    cmd='quick:2';label=tr('ロボットを強化 ','Upgrade robot ')+money(r.price)
    if(s.cash<r.price)copy+=tr(' 資金が足りない時は説明だけでも進めます。',' You can preview without paying.')
   }else{cmd=dockKey='line';label=tr('ラインを再表示','Reopen Line')}
  }else if(step===3){
   title=tr(preview?'強化した場合の変化':'組立ロボットを強化しました',preview?'Upgrade preview':'Assembly robot upgraded')
   copy=tr('ロボットだけが Lv.'+r.from+' → '+r.to+'（'+speed+'）。ライン全体の上限は毎分'+pace(r.line)+'個。'+next,'Only the robot changes to Lv.'+r.to+' ('+speed+'). The line can make '+pace(r.line)+'/min. '+next)
   focus=find(row)?.closest('.machineRow')
   spotlight(true)
   cmd=dockKey='finance';label=tr('次は「経営」','Open Finance')
  }else{
   title=tr('「経営」で利益の動きを読む','Read the profit chart')
   copy=tr('全工場の直近60秒を、左から5秒ずつ表示。右端が最新です。緑は黒字、赤は赤字。12本の合計が画面上の「利益 / 分」です。','Each bar covers 5 seconds across all plants. Newest on the right. Green is profit, red is loss. All 12 add up to Profit / min at the top.')
   focus=find('#profitChart')
   if(visible(focus)){cmd='introDone';label=practice?tr('第2工場の練習へ','Practice building'):tr('案内を終える','Finish')}
   else{cmd=dockKey='finance';label=tr('経営を再表示','Reopen Finance')}
  }
  const point=dockKey?find(dock(dockKey)):target
  point?.classList.add('teaching')
  if(visible(focus)){
   focus.classList.add('introFocus')
   const scroller=focus.closest('.contents')
   if(scroller){
    const a=scroller.getBoundingClientRect(),b=focus.getBoundingClientRect()
    if(b.top<a.top+7||b.bottom>a.bottom-8)scroller.scrollTop+=b.top-a.top-Math.max(8,(a.height-b.height)/2)
   }
  }
  host.hidden=false
  const caption=tr(practice?'操作練習':'初回ガイド',practice?'PRACTICE':'QUICK START')
  const opt=step===2?button('introPreview',tr('説明だけ見る','Preview')):''
  host.innerHTML='<div class="introHead"><small>'+caption+'　'+(step+1)+' / 5</small>'+button(practice?'title':'introSkip',practice?tr('練習終了','Exit'):tr('スキップ','Skip'))+'</div>'+
   '<b>'+title+'</b><p>'+copy+'</p><section>'+opt+button(cmd,label,'','primary',cmd==='quick:2'&&s.cash<r.price?'disabled':'')+'</section>'
  place(visible(focus)?focus:null)
 }
 function after(a,oldLevel){
  if(closed)return
  if(a==='introSkip'||a==='introDone'){end(a==='introSkip');return}
  if(a==='title')return
  if(a==='build')step=1
  if(a==='line'){step=2;change=null;preview=false}
  if(a==='introPreview'||(a==='quick:2'||a==='upgrade')&&get().level[2]>oldLevel){
   change=robotChange(get(),oldLevel);preview=a==='introPreview';step=3
  }
  if(step===2&&get().level[2]===5){change=robotChange(get(),4);preview=false;step=3}
  if(a==='finance')step=4
  draw()
 }
 host.classList.add('intro');host.setAttribute('aria-live','polite')
 addEventListener('resize',draw)
 draw()
 return {after,draw,end}
}
