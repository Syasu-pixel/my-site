import * as F from './factory.js'
import * as J from './projects.js'
import {catalog} from './sim.js'
export function workshop({tr,text,button,show,co}){
 const part=j=>j>=6?text(catalog[j]):tr(['プレート','軸受','モーター','軸受ユニット','ギヤード','スライダ'][j],['Plate','Bearing','Motor','Unit','Gearmotor','Actuator'][j])
 const kind=k=>F.kinds[k][tr(4,5)]
 const coord=i=>F.coord(i)
 const warn=(i,why)=>coord(i)+' · '+({
  gap:tr('送り先が空いています','Missing next station'),
  turn:tr('送り先の向きを確認','Check the next input'),
  recipe:tr('工程または製品が違います','Wrong process or product'),
  pair:tr('もう一方の部品待ち','Waiting for partner')
 }[why])
 function tile(job,c,i){
  if(job.plan.blocks.includes(i))return '<span class="pillar">╳</span>'
  if(!c?.fixed)return ''
  const title=c.k===0?part(c.recipe):c.accept===null?tr('混載','Mixed'):part(c.accept)
  return '<i class="port '+(c.k?'out':'in')+'">'+title+'</i>'
 }
 function draw(job,pencil,dir,moving,speed){
  const {plan:p,record:r,result:t}=job
  const power=J.power(job.state.wing)
  const paid=r.stars||0
  document.getElementById('plants').innerHTML=button('exitJob',tr('‹ 工場へ','‹ Exit'))+
   '<strong>'+co.planNo(job.i)+'　'+text(p.name)+'</strong>'+button('jobPause',speed?'Ⅱ':'▶')+
   button('jobList',tr('案件一覧','Projects'))
  const act=(cmd,name,on=false,disabled=false)=>button(cmd,name,'',on?'active':'',disabled?'disabled':'')
  const fixed=J.progress(p,job.state.wing)
  const label=moving>=0?coord(moving)+tr(' の移動先を選択',' · Choose target'):pencil>0?kind(pencil)+' '+F.arrows[dir]+'　'+tr('空きマスに設置','Tap to place'):tr('設備を選択して配置','Choose a tool')
  const help=tr('青が供給、橙が納品。プレス → ロボ（モーターは2台）→ 検査。曲がり角は搬送を使います。','Blue feeds, orange ships. Press → robot (two for motors) → scan. Use belts to turn.')
  const nav=act('jobUndo',tr('元に戻す','Undo'),false,!job.history.length)+act('jobReset',tr('初期配置','Reset'))+act('hint',tr('ヒント','Hint'),job.hint)+(r.best?act('best',tr('最高記録','Best')):'')
  const panel=document.getElementById('workshop')
  const scroll=panel.scrollTop
  panel.innerHTML='<div class="jobHead"><b>'+tr('設計図','DESIGN')+' '+co.planNo(job.i)+'</b><b>'+co.rating(paid)+'</b></div>'+
   '<div class="jobStats"><strong>'+power+' / '+p.budget+' kW</strong><strong>'+tr('納期 ','Due ')+p.limit+'s</strong></div>'+
   '<div class="watt"><i style="width:'+Math.min(100,100*power/p.budget)+'%"></i></div>'+
   '<div class="deliver">'+fixed.map(([j,,q],i)=>'<div>'+(p.mixed?'':coord(p.ports.filter(o=>o.quota)[i].i)+' · ')+part(j)+' × '+q+'</div>').join('')+'</div>'+
   '<div class="jobGoal">'+tr('★ 納品　★ ','★ Ship　★ ')+p.gold+' kW　★ '+p.fast+'s</div>'+
   '<div class="jobTools">'+[1,2,3,4,6,7,...(p.tools||[])].map(k=>act('tool:'+k,'<i class="k'+k+'"></i>'+kind(k)+'<small>'+J.load[k]+' kW</small>',pencil===k)).join('')+'</div>'+
   '<div class="jobOps">'+act('toolDir',tr('向き ','Turn ')+F.arrows[dir]+' · R')+act('tool:-1',moving>=0?tr('移動取消','Cancel'):tr('選択','Select'),pencil<0)+'</div>'+
   '<strong class="toolHint">'+label+'</strong><div class="jobOps">'+nav+'</div>'+
   (job.hint?'<p class="advice">'+text(p.hint)+'</p>':'')+
   '<div class="test">'+act('trial',tr('試運転して判定','Test design'),true)+'</div>'+
   (t?'<div class="result '+(t.score?'pass':'')+'"><b>'+(t.score?co.rating(t.score)+'　'+tr('合格','Passed'):tr('未達成','Incomplete'))+'</b>　'+t.time.toFixed(1)+'s · '+t.cost+' kW<br>'+
      t.progress.map(([j,n,q],i)=>(p.mixed?'':coord(p.ports.filter(o=>o.quota)[i].i)+' ')+part(j)+' '+n+'/'+q).join('　')+
      (t.score?'<br>'+tr('最高評価 ','Best ')+co.rating(paid)+(t.bonus?'　+¥'+t.bonus.toLocaleString('en-US'):'')+(J.plans[job.i+1]&&co.unlock(job.i+1)?act('project:'+(job.i+1),tr('次の案件へ ›','Next project ›')):act('jobList',tr('案件一覧へ','Projects'))):
       '<p>'+(t.faults.length?t.faults.slice(0,2).map(f=>warn(...f)).join('<br>'):tr('ラインの詰まりと処理能力を確認','Check for bottlenecks'))+'</p>')+'</div>':'')+
    '<p>'+help+'</p>'+(job.i>=4||pencil===7?co.recipes():'')+
    '<p>'+tr('試運転は材料ゼロから開始。本工場の時間・生産量には加算されません。','Tests start empty and do not advance your plants.')+'</p>'
  panel.scrollTop=scroll
  if(t)panel.querySelector('.result').scrollIntoView({block:'nearest'})
 }
 return {draw,tile,part}
}
