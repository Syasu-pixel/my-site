// A player can buy the lot before the guide asks them to.
export const resumeDesign=(step,built)=>built?Math.max(step,3):step
export function tutorial({tr,host,button,remaining,ready}){
 const steps=[
  ['#windows .win[data-key="finance"] .head','ウィンドウを移動','Moving windows','見出しをドラッグできます。左右切替・最小化・×も試せます。','Drag a title or use side swap, minimize or close.'],
  ['#plants [data-a="plant:2"]','第2工場を開こう','Visit Plant 02','上の「＋ 第2工場」を押します。','Select + Plant 02 above.','plant:2'],
  ['[data-a="acquire"]','空き地に工場を建てよう','Buy the site','練習資金で第2工場を建てます。本編の資金は減りません。','Build with practice funds. Your regular saves stay untouched.','acquire'],
  ['#board [data-a="grid:23"]','最初の供給機を設置','Install a feeder','光っている水色の「供給」を押します。','Tap the highlighted Feed tile.','grid:23'],
  ['#board [data-a="grid:23"]','設置した設備をもう一度選択','Select the feeder again','移動や回転のメニューが設備の隣に出ます。','This brings up the nearby move and rotation tools.','grid:23'],
  ['#quickMenu','移動・回転・入れ替え','Move, rotate and swap','移動先が埋まっていれば交換。詳細で強化、機種変更、保全ができます。','Move onto a machine to swap. Details offers upgrades and maintenance.'],
  ['#board','出荷までつなごう','Connect the whole line','水色のマスを左から順に押して設置します。プレス → ロボット → 検査 → 出荷の順に流れます。','Tap the teal tiles from left to right. Follow the press, robot, scanner and shipper.','finishLine'],
  ['#plants [data-a="design"]','作ったラインを見よう','Watch the line','「稼働を見る」で3D表示。矢印の先へ流れたプレートが右端で出荷されます。','Choose View 3D. Follow the plate into the packer on the right.','design'],
  ['#dock [data-a="product"]','下の「製品」を開こう','Open Products','供給機の品種と、売れ行きを確認できます。','Choose feeder products and check demand.','product'],
  ['#plants [data-a="projects"]','設計案件で腕試し','Try a design project','固定された供給と出荷をつなぎ、試運転で星と設計図を獲得します。','Connect fixed ports and test a design for stars and blueprints.'],
  ['#plants [data-a="hq"]','経営本部へ','Headquarters','研究、保全、契約、工業団地はここから。左上ロゴで操作を再確認できます。','Research, service, orders and district are here. Click the logo for help.']
 ]
 let i=resumeDesign(0,ready('acquire'))
 function draw(){
  document.querySelectorAll('.teaching').forEach(el=>el.classList.remove('teaching'))
  if(i>=steps.length){host.innerHTML='<b>'+tr('練習完了！','Training complete')+'</b>'+button('title',tr('タイトルに戻る','Back to title'));return}
  const [selector,j,e,jd,ed,action]=steps[i]
  const todo=action==='finishLine'?remaining():null
  const el=document.querySelector(todo?.length?'#board [data-a="grid:'+todo[0]+'"]':selector)
  if(el){
   el.classList.add('teaching')
   if(el.closest('.contents'))el.scrollIntoView({block:'nearest'})
  }
  host.hidden=false
  host.innerHTML='<div><small>TRAINING　'+(i+1)+' / '+steps.length+'</small><b>'+tr(j,e)+'</b><p>'+tr(jd,ed)+(todo?tr('　残り'+todo.length+'台','　'+todo.length+' left'):'')+'</p></div><section>'+button('title',tr('練習終了','Exit'))+button(action||'nextTip',todo?tr('お手本で完成','Auto-build'):action?tr('操作する','Do it'):tr('次へ','Next'),'','primary')+'</section>'
  const r=el?.getBoundingClientRect()
  const h=host.offsetHeight
  const under=document.getElementById('plants').getBoundingClientRect().bottom+12
  const top=r&&r.top<under+h+12&&r.bottom>under?Math.min(innerHeight-h-9,r.bottom+12):under
  host.style.top=Math.max(6,Math.min(top,innerHeight-h-8))+'px'
 }
 function after(a){
  if(a==='acquire'&&ready(a)){
   i=resumeDesign(i,true)
   draw()
   return
  }
  const expected=steps[i]?.[5]
  if((a==='nextTip'&&!expected||expected===a||expected==='finishLine'&&a.startsWith('grid:')&&!remaining().length)&&ready(expected,steps[i-1]?.[5]))i++
  draw()
 }
 addEventListener('resize',draw)
 draw()
 return {after,draw}
}
