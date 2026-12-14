import * as O from './founding.js'
import {foundingUI,storyBook,memories} from './origin-ui.js'
import {controls,introKey,showIntro} from './intro.js'
import {chartMarkup,plotProfit} from './report.js'
import {forecast} from './planning.js'
import {headquarters} from './hq.js'
import {districtX,makeDistrict,lot} from './industrial-models.js'
import {tutorial} from './coach.js'
import * as E from './industry.js'
import {company} from './company.js'
import * as J from './projects.js'
import {workshop} from './workshop.js'
import {feedback} from './feedback.js'
import {windowManager} from './windows.js'
import * as F from './factory.js'
import {X,pitch,center,createWing} from './annex.js'
import {scene,T,V,clamp,mix,smooth,group,box,move,bake,remove,PI,C} from './kit.js'
import {createRenderer} from './render.js'
import {makeYard} from './yard.js'
import {buildLine} from './line.js'
import {customerMessage,seconds as timeLeft} from './events.js'
import {crew,maintenanceCrew} from './crew.js'
import {catalog,tagParts,fresh,valid,tick,changeItem,promised,rate,rates,bottleneck,profit,energy,price,upgrade,buyUpgrade,claim,place,relocate,layouts,slots,has,machines,products,addons,goals,cycle,perMin} from './sim.js'
import {effects} from './effects.js'
import {icon} from './icons.js'
const $=id=>document.getElementById(id),canvas=$('world'),root=$('game'),framed=parent!==window
const {key,practice,drill,fresh:restart,lang:startLang}=window.factoryStart,prefKey='dc.factory-tycoon.line01.v1.config'
let coach=null,returning=false
const {read,encode}=window.factoryStorage
const initial=read(key),backup=read(key+'.bak')
let s=restart?fresh():valid(initial)?initial:valid(backup)?backup:fresh()
if(!restart&&!valid(initial)&&!valid(backup))throw Error('No valid save in slot')
if(restart&&!practice)O.startCompany(s)
if(practice){s.award+=35000;s.cash+=35000}
E.activate(s)
if(practice)s.biz.team.practice=true
if(drill){s.biz.team.drill=true;root.classList.add('drill')}
tagParts(s)
let cfg={sound:0,music:0,lighting:'auto',quality:'auto',theme:'auto',...read(prefKey)}
const inLang=new URLSearchParams(location.search).get('lang')
const pref=()=>{try{return parent.gamePref?.current()}catch{return null}}
let en=(startLang||pref()||(['ja','en'].includes(inLang)?inLang:cfg.lang)||(/^ja/i.test(navigator.language)?'ja':'en'))==='en'
const tr=(j,e)=>en?e:j,text=a=>a[+en],money=n=>'¥'+Math.round(n).toLocaleString('en-US'),short=n=>n>=1e6?'¥'+(n/1e6).toFixed(2)+'M':money(n)
const num=n=>n.toLocaleString('en-US'),show=(id,v)=>{if($(id)&&$(id).textContent!==String(v))$(id).textContent=v}
function prefs(){if(practice)return;try{localStorage.setItem(prefKey,JSON.stringify(cfg))}catch{}}
let stamp=restart?(initial?.savedAt||0):s.savedAt||0
let toastID
function toast(message){clearTimeout(toastID);$('toast').textContent=message;$('toast').hidden=false;toastID=setTimeout(()=>$('toast').hidden=true,2800)}
function save(notify=false){
 if(practice||returning)return
 try{
  F.recordLevel(s)
  s.activePlant=job?.saved.plant??plant
  s.work={editing:job?.saved.editing??parkPrev?.editing??editing,guide:job?.saved.guide??guide,
   panels:wm.active().filter(w=>resumable.has(w.menu)).reverse().map(w=>[w.menu,w.id,w.body.scrollTop]),job:job?.i}
  if(!valid(s))throw Error('save')
  const old=read(key)
  if(valid(old)){
   if((old.savedAt||0)>stamp){if(notify)toast(tr('別のタブに新しい記録があります。再読み込みしてください。','A newer save exists in another tab. Reload to continue.'));return}
   try{localStorage.setItem(key+'.bak',localStorage.getItem(key))}catch{}
  }
  stamp=s.savedAt=Math.max(Date.now(),stamp+1)
  localStorage.setItem(key,encode(s));prefs()
  try{localStorage.setItem(key+'.summary',JSON.stringify({savedAt:s.savedAt,plants:E.size(s),origin:O.opening(s)?s.foundry.bought.length:null,highest:s.highest,cash:s.cash,job:s.work.job}))}catch{localStorage.removeItem(key+'.summary')}
  if(notify)toast(tr('このブラウザーに保存しました','Saved in this browser'))
  return true
 }catch{toast(tr('保存できません。ブラウザーの保存設定をご確認ください。','Storage unavailable. Check browser permissions.'))}
}
let audio,nextNote=0,note=0
function enableAudio(){
 if(!cfg.sound&&!cfg.music)return
 try{audio??=new AudioContext();if(audio.state==='suspended')audio.resume()}catch{}
}
function tone(freq,dur=.13,vol=.04,type='sine',delay=0,music=false){
 if(!audio||!(music?cfg.music:cfg.sound))return
 const osc=audio.createOscillator(),gain=audio.createGain(),start=audio.currentTime+delay
 osc.type=type;osc.frequency.value=freq;gain.gain.setValueAtTime(0,start)
 gain.gain.linearRampToValueAtTime(vol*(music?cfg.music:cfg.sound)/100,start+.012)
 gain.gain.exponentialRampToValueAtTime(.0001,start+dur)
 osc.connect(gain);gain.connect(audio.destination);osc.start(start);osc.stop(start+dur+.01)
}
function chime(){[523,659,784,1047].forEach((f,i)=>tone(f,.36,.095,'sine',i*.095))}
function melody(){
 if(!audio||!cfg.music||!speed||audio.currentTime<nextNote)return
 nextNote=audio.currentTime+.285
 const seq=[64,67,72,74,76,0,72,67,62,67,71,0,74,71,0,67,60,64,69,72,74,0,72,69,59,62,67,71,0,69,67,0]
 const k=seq[note%32]
 if(k)tone(440*2**((k-69)/12),.49,.047,'sine',0,true)
 if(note%4===0)tone([130.81,98,110,87.31][Math.floor(note%32/8)],.92,.043,'triangle',0,true)
 note++
}
const ren=createRenderer(canvas),yard=makeYard(),staff=crew(),mechanics=maintenanceCrew()
let renderScale=1,slowFrames=0
let line=buildLine(s),revision=0,speed=1,resume=1,menu='',id=0,placing=null,viewing=false,spin=false
let panel=null,win=null,plant=s.wing&&(s.activePlant??cfg.plant)===2?2:1,wing=s.wing?createWing(s):null
let job=null
let editing=false,selected=-1,pencil=-1,dir=0,moving=-1,recipe=0,guide=!!s.wing&&!s.wing.cells.some(Boolean),margins=[0,0],boardHash=''
let W=innerWidth,H=innerHeight,cam=new T.OrthographicCamera(-12,12,9,-9,.1,100)
const ray=new T.Raycaster()
let tilt=.551,yaw=.462,zoom=1,cx=0,cz=0,offset=0,ty=1.26,target={yaw,tilt,zoom,x:0,z:0,y:1.26}
const shine=effects(point)
let lastCamera='',moved=false,hover=-1,overview=false
const wm=windowManager($('windows'),{tr,icon,prefs,config:()=>cfg,changed(){
 margins=wm.margins()
 root.classList.toggle('open',!!wm.active().length)
 revision++
}})
const boardWing=()=>job?.state.wing??s.wing
const fx=feedback({tr,cell:i=>boardWing()?.cells[i],coord:i=>coord(i),anchor:i=>$('board').children[tilePos(i)],point:(p,i)=>{
 if(job||district||viewing||p===2&&tilePos(i)<0||(!overview&&p!==plant))return null
 const [x,z]=p===1?s.pos[i]:center(tilePos(i))
 if(p===2&&!s.wing?.cells[i])return null
 return [...point(x,p===1?1.48:editing?.44:.81,z),clamp((p===1?2.3:pitch*.93)*H/(cam.top-cam.bottom),22,150)]
}})
function home(instant=false){
 overview=false;hover=-1
 if(plant===2){
  target={yaw:(editing?0:.3)+2*PI*Math.round(yaw/(2*PI)),tilt:editing?1.258:.674,zoom:1,x:X,z:editing?-.43:0,y:editing?.42:1.17}
  spin=false
  if(instant){yaw=target.yaw;tilt=target.tilt;cx=X;cz=target.z;zoom=1;ty=target.y}
  return
 }
 const portrait=W<600&&H>W*1.38
 if(O.opening(s)){
  target={yaw:.23,tilt:.415,zoom:1,x:0,z:0,y:1.08};spin=false
  if(instant){yaw=target.yaw;tilt=target.tilt;cx=cz=0;zoom=1;ty=target.y}
  return
 }
 target={yaw:(portrait?.71:.462)+2*PI*Math.round((yaw-.462)/(2*PI)),tilt:portrait?.722:.551,zoom:1,x:0,z:0,y:1.26};spin=false
 if(instant){yaw=target.yaw;tilt=target.tilt;cx=cz=0;zoom=1;ty=1.26}
}
function resize(){
 W=Math.max(2,innerWidth);H=Math.max(2,innerHeight)
 let ratio=cfg.quality==='high'?(ren.cpu?1.58:2):cfg.quality==='eco'?.8:ren.cpu?Math.min(1.45,Math.sqrt(1.72e6/(W*H))):Math.min(devicePixelRatio,1.85)
 if(cfg.quality==='auto')ratio*=renderScale
 if(ren.cpu)ratio=Math.min(ratio,Math.sqrt(3.3e6/W/H))
 ren.size(Math.floor(W*ratio),Math.floor(H*ratio));wm.fit();revision++
}
function point(x,y,z){
 const v=new V(x,y,z).project(cam)
 return [(v.x+1)*W/2,(1-v.y)*H/2]
}
function camera(dt){
 if(spin)target.yaw+=dt*.122
 const landscape=H<=540
 let [left,right]=job?[0,W<730&&!(W>=600&&H<=490)?0:$('workshop').offsetWidth+20]:viewing?[0,0]:margins
 const guideBox=coach?.end?$('coach').getBoundingClientRect():null
 if(guideBox&&landscape&&W>=650&&wm.active().length){
  if(guideBox.left>W/2)right=Math.max(right,W-guideBox.left+5)
  else if(guideBox.right<W/2)left=Math.max(left,guideBox.right+5)
 }
 const side=(right-left)/2
 const k=1-Math.exp(-11*dt)
 const approach=(x,t)=>Math.abs(x-t)<.00085?t:mix(x,t,k)
 yaw=approach(yaw,target.yaw);tilt=approach(tilt,target.tilt);zoom=approach(zoom,target.zoom)
 cx=approach(cx,target.x);cz=approach(cz,target.z);ty=approach(ty,target.y)
 offset=approach(offset,side)
 const phone=W<650&&H>460
 const buttonY=viewing?H:$('dock').offsetHeight?$('dock').getBoundingClientRect().top:H-60
 let ceiling=viewing?0:$('plants').getBoundingClientRect().bottom+5
 let floor=O.opening(s)?$('origin').getBoundingClientRect().top-5:buttonY-6
 if(job){
  const panel=$('workshop').getBoundingClientRect()
  floor=W<730&&!(W>=600&&H<=490)?panel.top-9:H-14
 }else if(!viewing&&wm.list.size){
  if($('windows').querySelector('.mini'))ceiling+=39
  if(phone&&wm.active().length){
   if(!$('windows').querySelector('.mini'))ceiling+=34
   const box=wm.active()[0].el.getBoundingClientRect()
   if(box.top+box.height/2>H/2)floor=Math.min(floor,box.top-3)
   else ceiling=Math.max(ceiling,box.bottom+4)
  }
 }
 if(guideBox&&(phone||!landscape&&H<730))ceiling=Math.max(ceiling,Math.min(guideBox.bottom+8,floor-92))
 const working=plant===2&&editing&&!viewing
 const spanW=O.opening(s)?18.7:district?32:overview?45.6:working?18.8:plant===2?24:W<620?25.15:26.15
 const fit=O.opening(s)?8.6:district?17:overview?18.4:working?8.95:15.65+Math.max(0,Math.abs(Math.sin(yaw))-.47)*2.05
 const usable=Math.max(175,W-left-right-10)
 const span=H/Math.max(.01,Math.min(usable/spanW,Math.max(110,floor-ceiling)/fit))/zoom
 const shift=(ceiling+floor-H)/2/H
 cam.left=-span*(W/2-offset)/H;cam.right=span*(W/2+offset)/H;cam.bottom=span*(-.5+shift);cam.top=span*(.5+shift)
 const a=Math.cos(tilt),x=Math.sin(yaw),z=Math.cos(yaw)
 cam.position.set(cx+40*x*a,ty+40*Math.sin(tilt),cz+40*z*a)
 cam.userData.sunX=clamp(cx,districtX,X);cam.lookAt(cx,ty,cz);cam.updateProjectionMatrix();cam.updateMatrixWorld()
 const v=point(plant===2?X:0,-1,0),sz=H/span
 $('shade').style.cssText='width:'+sz*25.4+'px;height:'+sz*18*Math.sin(tilt)+'px;left:'+v[0]+'px;top:'+v[1]+'px;transform:translate(-50%,-50%) rotate('+(Math.atan2(Math.sin(yaw)*Math.sin(tilt),Math.cos(yaw)))+'rad)'
 const key=[yaw,tilt,zoom,cx,cz,ty,offset,W,H,viewing,span,shift].join()
 moved=lastCamera!==key;lastCamera=key
}
function focus(i){
 overview=false
 const [x,z]=s.pos[i]
 Object.assign(target,{zoom:W<650?2.25:2.07,x,z,y:1.44,tilt:.435,yaw:.435+2*PI*Math.round((yaw-.435)/(2*PI))})
}
function pick(x,y){
 ray.setFromCamera({x:x/W*2-1,y:1-y/H*2},cam)
 if(overview){
  const projected=ray.ray.intersectPlane(new T.Plane(new V(0,1,0),0),new V())
  if(projected&&Math.abs(projected.z)<8)return projected.x<X/2?101:102
  return -1
 }
 if(plant===2){
  const hits=ray.intersectObjects(wing.cache.filter(Boolean).map(m=>m.g),true)
  if(!hits.length)return -1
  let o=hits[0].object;while(o.parent&&o.parent!==wing.root)o=o.parent
  const found=wing.cache.findIndex(m=>m?.g===o);return found<0?-1:E.real(s.wing,found)
 }
 const objects=[...line.stations,...line.extras],hits=ray.intersectObjects(objects.map(m=>m.g),true)
 if(!hits.length)return -1
 let item=hits[0].object;while(item.parent&&item.parent!==line.root)item=item.parent
 const i=objects.findIndex(m=>m.g===item)
 return i<5?i:objects[i].slot+5
}
const pointers=new Map()
let drag=null,transform=null
function gesture(){
 let [a,b]=pointers.values()
 return {dist:Math.hypot(a.x-b.x,a.y-b.y),angle:Math.atan2(b.y-a.y,b.x-a.x),x:(a.x+b.x)/2,y:(a.y+b.y)/2}
}
function pan(dx,dy){
 const m=(cam.top-cam.bottom)/H,z=dy/Math.max(.2,Math.sin(tilt))
 target.x=clamp(target.x-(dx*Math.cos(yaw)+z*Math.sin(yaw))*m,-10,s.wing?X+10:10)
 target.z=clamp(target.z-(-dx*Math.sin(yaw)+z*Math.cos(yaw))*m,-7,7)
}
const setZoom=n=>target.zoom=clamp(n,.7,5.5)
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{
 if(district)return
 if(following){view();return}
 if(editing&&!viewing)return
 enableAudio();spin=false
 canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
 if(pointers.size===1)drag={x:e.clientX,y:e.clientY,rot:e.button!==0||e.shiftKey,dist:0}
 else{drag=null;if(pointers.size===2)transform=gesture()}
}
canvas.onpointermove=e=>{
 const p=pointers.get(e.pointerId)
 if(!p){
  if(e.pointerType==='mouse'){
   const hit=!district&&!job&&!viewing&&!placing?pick(e.clientX,e.clientY):-1
   if(hit!==hover){hover=hit;revision++}
   canvas.style.cursor=hover>=0?'pointer':'grab'
  }
  return
 }
 const dx=e.clientX-p.x,dy=e.clientY-p.y
 p.x=e.clientX;p.y=e.clientY
 if(pointers.size===2&&transform){
  const t=gesture()
  setZoom(target.zoom*t.dist/Math.max(transform.dist,1));target.yaw+=Math.atan2(Math.sin(t.angle-transform.angle),Math.cos(t.angle-transform.angle))
  pan(t.x-transform.x,t.y-transform.y);transform=t
 }else if(drag){
  drag.dist+=Math.abs(dx)+Math.abs(dy)
  if(drag.dist>4){
   if(drag.rot){target.yaw-=dx*.008;target.tilt=clamp(target.tilt+dy*.007,.18,1.41)}
   else pan(dx,dy)
  }
 }
}
canvas.onpointerleave=()=>{hover=-1;revision++}
canvas.onpointerup=e=>{
 pointers.delete(e.pointerId)
 if(!district&&drag&&drag.dist<6&&!placing&&!viewing&&!drag.rot){
   let i=pick(e.clientX,e.clientY)
   if(i>=0){
    if(O.opening(s)){
     if(!s.foundry.bought.length&&s.foundry.ready===i)command('craft')
     else if(!O.installed(s,i)&&s.stations[i]?.item!==null)command('helpHand')
     else home()
    }else if(overview)switchPlant(i-100,false)
    else if(plant===2)inspectCell(i)
    else open(i<5?'detail':'extra',i<5?i:i-5)
   }
 }
 drag=null;transform=null
}
canvas.onpointercancel=e=>{pointers.delete(e.pointerId);drag=null;transform=null}
canvas.addEventListener('wheel',e=>{e.preventDefault();if(district||editing&&!viewing)return;setZoom(target.zoom*Math.exp(-clamp(e.deltaY,-160,160)*.00185))},{passive:false})
function dayTime(){return(8*60+Math.floor(s.clock*2))%1440}
function brightness(){const u=dayTime()/60;return cfg.lighting==='day'?1:cfg.lighting==='night'?0:smooth((u-5)/2)*(1-smooth((u-17)/2))}
const button=(a,name,ico='',cls='',extra='')=>'<button data-a="'+a+'" class="'+cls+'" '+extra+'>'+(ico?icon(ico):'')+name+'</button>'
const tool=(a,title,ico)=>button(a,'',ico,'','aria-label="'+title+'" title="'+title+'"')
const action=(a,label,main=false,disabled=false)=>button(a,label,'','button'+(main?' primary':''),disabled?'disabled':'')
const row=(a,b)=>'<div class="row"><span>'+a+'</span><b>'+b+'</b></div>'
const tile=(a,title,desc,end='',cls='')=>button(a,'<span>'+title+'<small>'+desc+'</small></span><b>'+end+'</b>','','tile '+cls)
const split=parts=>'<div class="split">'+parts.join('')+'</div>',sep='<div class="sep"></div>'
const track=v=>'<div class="track"><i style="width:'+clamp(v)*100+'%"></i></div>'
const level=()=>F.factoryLevel(s)
const co=company({get:()=>s,tr,text,money,num,button,row,action,track,show})
const workspace=workshop({tr,text,button,show,co})
let district=null,parkPrev=null,series=0,seenEvent=s.biz.sequence,announcementTimer
const originUI=foundingUI({tr,text,button,money,icon,point,reconcile})
const hq=headquarters({get:()=>s,tr,text,money,num,button,row,action,track,split,drill})
const coord=i=>E.coord(boardWing(),i)
const tilePos=i=>E.section(boardWing(),i)
function tell(entry){
 const [title,detail]=hq.message(entry),slot=$('celebrate')
 slot.innerHTML='<small>FACTORY TYCOON　/　04.3</small><strong>'+title+'</strong><span>'+detail+'</span>'
 clearTimeout(announcementTimer);slot.hidden=false
 slot.getAnimations().forEach(a=>a.cancel())
 if(!matchMedia('(prefers-reduced-motion:reduce)').matches)slot.animate([{opacity:0,transform:'translate(-50%,-16px)'},{opacity:1,transform:'translate(-50%,0)'}],{duration:320})
 announcementTimer=setTimeout(()=>slot.hidden=true,3400)
 if(!['fault','late','month'].includes(entry[1]))chime()
}
function park(n){
 if(!district){
  parkPrev={target:{...target},editing,overview,spin,groups:scene.children.filter(o=>o.isGroup&&o.visible)}
  editing=false;overview=false;spin=false;plantBar()
  $('lots').hidden=false
  $('lots').innerHTML=E.range(10).map(i=>button('lot:'+(i+1),E.indexName(i+1))).join('')
  target={x:districtX,z:0,y:.52,yaw:.25+2*PI*Math.round(yaw/(2*PI)),tilt:.765,zoom:1}
 }
 if(district)remove(district.root)
 district=makeDistrict(s);revision++
 root.classList.add('inPark')
 open('district',n)
}
function leavePark(){
 if(!district)return
 remove(district.root);district=null;root.classList.remove('inPark')
 for(const g of parkPrev.groups)g.visible=true
 ;({target,editing,overview,spin}=parkPrev);parkPrev=null
 $('lots').hidden=true
 wm.close(wm.list.get('district'));restoreTop();plantBar();redraw()
}
function pins(){
 district.update(s.clock)
 for(let n=1;n<=10;n++){
  const [x,z]=lot(n),[u,v]=point(x+districtX,n<=E.size(s)?2.46:.38,z)
  const pin=$('lots').children[n-1]
  pin.style.left=u+'px';pin.style.top=v+'px'
  pin.className=n===wm.list.get('district')?.id?'primary':n<=E.size(s)?'owned':''
 }
}
function positionFloor(w,x,y){
 E.pan(w,x,y)
 fx.hide();wing.sync();boardHash='';revision++;redraw()
}
function focusTile(i){
 const w=s.wing
 if(w&&tilePos(i)<0)positionFloor(w,i%E.width(w)-5,Math.floor(i/E.width(w))-2)
}
function floorUI(w){
 const cost=E.floorCost(w),n=E.width(w),height=E.height(w)
 const scale=n===11?20:40
 return row(tr('敷地','Area'),n+' × '+height)+
   (n===11?'':'<div class="minimap" style="--n:'+n+'">'+w.cells.map((c,i)=>button('jump:'+i,'','',((c?'filled ':'')+(E.section(w,i)>=0?'here ':'')+(c?.fault?'down':'')),'title="'+E.coord(w,i)+'" aria-label="'+E.coord(w,i)+'"')).join('')+'</div>'+
   '<small>'+tr('水色は表示中の区画。マスを選ぶとその周辺を表示。矢印キーでも移動できます。','Teal marks the current section. Tap a cell or use arrow keys to pan.')+'</small>'+panBar(w))+
   (cost?action('enlarge',tr('敷地を拡張 ','Expand to ')+scale+' × '+scale+'　'+money(cost),true):'')+
   action('build',tr('設備を配置する','Build stations'))+action('district',tr('工業団地を見る','Industrial park'))
}
function panBar(w){
 return '<div class="panBar">'+['←','↑',E.coord(w,E.real(w,0)),'↓','→'].map((label,i)=>button(i===2?'floor':'pan:'+i,label)).join('')+'</div>'
}
const seriesName=i=>tr(['標準','省エネ','高速'][i],['Standard','Eco','Turbo'][i])
function equipment(w){
 let html=action('build',tr('‹ 基本設備','‹ Basic tools'))+
   heading4(tr('導入シリーズ','Model series'))+split([0,1,2].map(m=>action('series:'+m,seriesName(m),m===series)))+
   '<small>'+tr('省エネは電力研究2で解放。消費電力45％減、速度18％減。高速は制御研究3で解放。速度33％増、消費電力75％増。','Eco requires Power 2. −45% power, −18% speed. Turbo requires Controls 3. +33% speed, +75% power.')+'</small>'+
   action('hq:1',tr('研究開発へ','Research'))
 for(let k=8;k<F.kinds.length;k++){
  if(k===8||k===16)html+=heading4(k===8?tr('検査後の追加加工','After inspection'):tr('搬送・物流・品質','Transport and quality'))
  const [d,r]=E.requirement(k),ok=E.available(s,k)
  const info=k<16?tr(E.processes[k-8][6]+'仕様へ加工',E.processes[k-8][7]+' finish'):tr([
   '高さを変えて側面から合流','下段は直進、上段は直角方向に同時搬送','最大6個を先入先出で貯留','出荷利益＋13％','同じ工場の在庫へ搬送','最大24個を貯留','不良を除外し信用を維持','倉庫から指定品を投入','他工場の在庫へ配送','検査後の不良を良品に復旧'
  ][k-16],['Lift and merge side feeds','Two crossing lanes','FIFO capacity 6','+13% shipment profit','To local inventory','FIFO capacity 24','Divert bad parts','Feed from inventory','Ship to another plant','Rework failed inspections'][k-16])
  html+=tile('equip:'+k,text(F.kinds[k]),info,ok?money(E.equipmentPrice(k,F.kinds[k][2],series)):text(E.domains[d])+' '+r,ok?'on':'')
 }
 return html
}
const heading4=t=>'<h3>'+t+'</h3>'
function maintenance(w,i,c){
 const condition=c.fault?text(E.faultNames[c.fault-1]):c.service?tr('保全中 ','Servicing ')+c.service+'s':tr('摩耗 ','Wear ')+(c.wear||0).toFixed(1)+'%'
 let body=row(seriesName(c.series||0),'<span id="wearNow">'+condition+'</span>')+
  '<div id="serviceControl"></div>'
 if(c.k===18||c.k===21)body+=row(tr('待機数','Queued'),'<b id="bufferQty"></b>')
 if(c.k===24)body+=heading4(tr('配送先','Destination'))+E.fleet(s).filter(a=>a!==w).map(a=>action('dest:'+i+':'+a.no,tr('第'+a.no+'工場','Plant '+a.no),a.no===c.dest)).join('')+(E.size(s)<3?tr('第3工場の建設が必要です','Build Plant 03 first.'):'')
 if(c.k===23)body+=heading4(tr('入庫品目','Stock to release'))+'<select data-receive="'+i+'">'+catalog.map((p,j)=>'<option value="'+j+'" '+(j===(c.sku||0)?'selected':'')+'>'+text(p)+' × '+w.stock[j]+'</option>').join('')+'</select>'
 return body
}
let showing=null,seenAlarm=0,crewCache=null,review=''
function showCustomer(o,replay=false){
 if(!replay)save()
 const el=$('message')
 showing={o,replay,en,start:performance.now()}
 el.className=o.won?'thanks':'complaint'
 el.innerHTML=customerMessage(o,tr,text,money,button)
 el.hidden=false
 $('celebrate').hidden=true
 if(!replay){
  if(o.won)chime()
  else {tone(383,.16,.06,'triangle');tone(272,.24,.06,'triangle',.16)}
 }
}
function dismissCustomer(){
 if(!showing)return
 if(!showing.replay&&s.biz.messages[0]?.id===showing.o.id){s.biz.messages.shift();save()}
 showing=null;$('message').hidden=true
}
function eventHud(){
 const b=s.biz,hidden=!!(job||viewing||coach||placing)
 if(!hidden&&showing&&performance.now()-showing.start>11500)dismissCustomer()
 if(!hidden&&!showing&&b.messages.length)showCustomer(b.messages[0])
 if(showing&&showing.en!==en)showCustomer(showing.o,showing.replay)
 $('message').hidden=hidden||!showing
 const trouble=$('trouble'),deadline=$('deadline')
 const jobs=E.calls(s).filter(j=>j.t.kind)
 const pending=jobs.filter(j=>!j.t.staff)
 const first=pending[0]||jobs[0]
 if(first&&seenAlarm!==b.team.seq){seenAlarm=b.team.seq;tone(550,.11,.04);tone(475,.14,.04,'triangle',.16)}
 trouble.hidden=hidden||!jobs.length&&(!drill||wm.active().some(w=>w.menu==='repair'))
 trouble.className=pending.length?'warn':''
 show('trouble',pending.length?tr('！ 修理する ','! Repair ')+pending.length+tr('台',''):jobs.length?tr('修理対応 ','Repairs ')+jobs.length+' · '+first.c.service+'s':tr('修理・納品体験','Event trial'))
 const orders=E.currentOrders(s).sort((a,b)=>a.due-b.due),o=orders[0]
 deadline.hidden=hidden||!o
 if(o){
  deadline.className=o.due-s.clock<30?'warn':''
  show('deadline',(o.automatic?tr('自動受注 ','Auto '):tr('納品 ','Order '))+o.filled+'/'+o.qty+' · '+timeLeft(o.due-s.clock)+(orders.length>1?' +'+(orders.length-1):''))
 }
}
function sceneRepairs(){
 const visible=[],markers=$('alerts'),time=s.clock
 const mark=(c,x,z,scale,h)=>{
  if(c?.repair)visible.push({t:c.repair,x,z,scale,h,c})
 }
 if(!job&&!district){
  s.stations.forEach((c,i)=>mark(c,...s.pos[i],1,[3.1,4.1,3.94,3.54,3.37][i]))
  if(s.wing)for(let i=0;i<55;i++)mark(s.wing.cells[E.real(s.wing,i)],...center(i),.5,1.86)
 }
 // Cache full-fleet scans between simulation seconds. Only the visible tiles
 // need to be projected into screen space every frame.
 if(!crewCache||crewCache.rev!==revision||crewCache.clock!==s.biz.last||crewCache.state!==s){
  const busy=new Set(E.calls(s).map(j=>j.t.staff))
  crewCache={state:s,rev:revision,clock:s.biz.last,idle:E.roster(s).filter(id=>!busy.has(id))}
 }
 mechanics(time,visible,job||district?[]:crewCache.idle)
 let n=0
 for(const {t,c,x,z,h,scale} of visible){
  if(!t.kind||viewing||!overview&&(scale===1?plant!==1:plant!==2))continue
  const [left,top]=point(x,h,z)
  if(left<0||top<0||left>W||top>H)continue
  let el=markers.children[n++]
  if(!el){el=document.createElement('button');markers.append(el)}
  el.style.left=left+'px';el.style.top=top+'px'
  el.dataset.a='repair:'+t.id
  const label=!t.staff?'!':time<t.at?'➜':c.service+'s'
  if(el.textContent!==label)el.textContent=label
  el.className=t.staff?'working':''
  el.title=tr('修理イベント','Repair event')
  el.setAttribute('aria-label',tr('修理する　','Repair ')+(scale===1?text(machines[s.stations.indexOf(c)]):text(F.kinds[c.k])))
 }
 while(markers.children.length>n)markers.lastChild.remove()
}

function operations(type,v,n,z){
 const b=s.biz,w=s.wing,fail=()=>toast(tr('資金・解放条件・設備の状態をご確認ください','Check funds, requirements or station condition'))
 const changed=()=>{revision++;save();redraw()}
 if(district&&!['lot','estate','pause','speed','sound','light','mapback','district'].includes(type))leavePark()
 switch(type){
 case 'hq':
  if(n===3){review='';open('orders',E.currentOrders(s).length?1:0)}
  else open('hq',n||0)
  break
 case 'orders':review='';open('orders',n||0);break
 case 'review':
  if(E.offer(s,n).code!==z){toast(tr('注文が更新されました','Offer changed'));redraw();break}
  review=z;drawPanel();wm.arrange()
  panel.querySelector('.warning')?.scrollIntoView({block:'center'})
  break
 case 'repair':open('repair',n||0);break
 case 'temp':
  if(E.hireTemp(s)){tone(820);changed()}else fail()
  break
 case 'diagnose':{
  const result=E.diagnose(s,n,+z)
  if(result==='retry'){tone(210);toast(tr('もう一度、症状を確認しましょう','Check the symptoms and try again'))}
  if(result==='funds'){fail();break}
  if(result==='solved')tone(880)
  changed();break}
 case 'ack':dismissCustomer();break
 case 'replay':{
  const o=b.results.find(o=>o.id===n)
  if(o)showCustomer(o,true)
  break}
 case 'drill':
  if(!drill||E.currentOrders(s).length)break
  dismissCustomer()
  s=E.activate(fresh());s.cash+=35000;s.award+=35000;s.biz.team.practice=true;s.biz.team.drill=true
  tagParts(s);elapsed=0;seenAlarm=0;seenEvent=s.biz.sequence
  E.drillOrder(s,n===3);refreshLine();open('repair');panel.scrollTop=0;setSpeed(1);changed()
  break
 case 'district':park(Math.min(10,E.size(s)+1));break
 case 'lot':open('district',n);break
 case 'mapback':leavePark();break
 case 'estate':if(E.estate(s,n,z)){park(n);changed()}else fail();break
 case 'balance':{
  const m=(+z?b.years:b.reports).find(a=>a.number===n)
  if(m)toast(tr('売上 ','Revenue ')+money(m.sales)+tr('　損益 ','　Net ')+money(m.balance)+tr('　資産 ','　Assets ')+money(m.assets))
  break}
 case 'study':if(E.study(s,n))changed();else fail();break
 case 'staff':
  if(!['techs','operators'].includes(v))break
  b[v]=clamp(b[v]+Number(z),0,6);changed();break
 case 'substation':if(E.substation(s,E.plant(s,n)))changed();else fail();break
 case 'bank':if(E.borrow(s,n))changed();else fail();break
 case 'buyDesk':
  if(E.purchaseDesk(s)){chime();open('orders',3);changed()}else fail()
  break
 case 'toggleDesk':
  if(E.toggleDesk(s)){tone(720);changed()}else fail()
  break
 case 'confirmOrder':
 case 'accept':
  if(E.offer(s,n).code!==z){redraw();toast(tr('案件が更新されました','Offers changed'));break}
  if((type!=='confirmOrder'||review!==z)&&forecast(s,E.offer(s,n)).status!=='ok'){
   review=z;drawPanel();wm.arrange()
   panel.querySelector('.warning')?.scrollIntoView({block:'center'})
   break
  }
  if(E.accept(s,n)){review='';open('orders',1);changed()}
  else toast(tr('受注枠と解放条件をご確認ください','Check open slots and requirements'))
  break
 case 'service':
  if(E.plant(s,n)?.cells[+z]?.repair){open('repair',E.plant(s,n).cells[+z].repair.id);break}
  if(E.service(s,E.plant(s,n)?.cells[Number(z)]))changed();else fail();break
 case 'policy':
  if(!b.techs||b.lab[3]<3)toast(tr('保全員1名と保全研究3が必要です','Hire a technician and study Maintenance 3'))
  else{b.auto=!b.auto;changed()}break
 case 'dest':w.cells[n].dest=Number(z);changed();break
 case 'range':moving=-1;open('range');break
 case 'floor':open('floor');break
 case 'enlarge':
  if(!E.enlarge(s,w)){fail();break}
  selected=moving=-1;guide=false
  if(wing)remove(wing.root)
  wing=createWing(s);boardHash='';changed();break
 case 'pan':positionFloor(w,w.ox+[ -5,0,0,0,5][n],w.oy+[0,-3,0,3,0][n]);break
 case 'jump':positionFloor(w,n%E.width(w)-5,Math.floor(n/E.width(w))-2);break
 case 'series':
  if(!E.seriesOK(s,n)){fail();break}
  series=n;chosenModel=-1;useNewest=false;redraw();break
 case 'equip':
  if(!E.available(s,n)){open('hq',1);break}
  pencil=n;chosenModel=-1;guide=false;selected=moving=-1;beginDesign();redraw();break
 default:return false
 }
 return true
}

let useNewest=false,shownLevel=level()
function unlocked(){
 const lv=F.recordLevel(s)
 const available=F.tech.filter(t=>t[1]>shownLevel&&t[1]<=lv)
 shownLevel=lv
 if(available.length){
  const spec=available.at(-1)
  toast('Lv.'+lv+'　'+spec[2+Number(en)]+tr(' 解放！',' unlocked!'))
  chime()
 }
}
const systemDark=()=>{try{if(framed)return parent.document.documentElement.dataset.dcTheme==='dark'}catch{}return matchMedia('(prefers-color-scheme:dark)').matches}
const isDark=()=>cfg.theme==='dark'||cfg.theme==='auto'&&systemDark()
let missionCache='',modeCache=''
function transportControls(){
 const name=speed?tr('一時停止','Pause'):tr('再開する','Resume')
 const glyph=icon(speed?'pause':'play')
 $('speed').innerHTML=button('pause',glyph+name,'',speed?'':'chosen')
 const top=$('plants').querySelector('.compactPause')
 if(top){top.innerHTML=glyph+(drill?name:'');top.title=name;top.setAttribute('aria-label',name);top.classList.toggle('isPaused',!speed)}
}
function hud(){
 root.classList.toggle('founding',O.opening(s))
 $('origin').hidden=$('benchPin').hidden=!O.opening(s)
 document.documentElement.lang=tr('ja','en');document.title=tr('工場王 | FACTORY TYCOON','FACTORY TYCOON | Denki Control')
 root.classList.toggle('en',en);root.classList.toggle('dark',isDark())
 const stat=(type,ico,name,ac='finance')=>button(ac,icon(ico)+'<span><small>'+name+'</small><strong id="'+type+'"></strong></span>','','stat '+type)
 $('bar').innerHTML=button('help',icon('logo')+'<div class="word">'+tr('<span>工場<b>王</b></span><small>FACTORY TYCOON</small>','FACTORY<b>TYCOON</b>')+'</div>','','brand','title="'+tr('遊び方','How to play')+'"')+
 '<div class="stats">'+stat('cash','coin',tr('所持金','Funds'))+stat('profit','profit',tr('利益 / 分','Profit / min'))+stat('sold','box',tr('累計出荷','Shipped'),'product')+'</div>'+
 button('light','<i id="weather"></i><span><small id="day"></small><strong id="time"></strong></span>','','clock','title="'+tr('昼夜の切替','Lighting')+'"')+
 '<div class="options">'+button('help','', 'help','actionHelp','aria-label="'+tr('遊び方','How to play')+'" title="'+tr('遊び方','How to play')+'"')+tool('sound',tr('サウンド','Sound'),cfg.sound||cfg.music?'sound':'mute')+tool('settings',tr('設定','Settings'),'settings')+'</div>'
 $('dock').innerHTML=[['build','建設','Build'],['line','ライン','Line'],['product','製品','Products'],['chart','経営','Finance'],['camera','鑑賞','View']].map(([i,j,e])=>button(i==='chart'?'finance':i,tr(j,e),i)).join('')
 if(O.opening(s))for(const b of $('bar').querySelectorAll('.stat,.brand')){b.disabled=true;b.setAttribute('aria-disabled','true')}
 transportControls()
 $('tools').innerHTML=tool('home',tr('全体表示','Fit factory'),'fit')+tool('turn',tr('視点を45°回転','Rotate 45°'),'turn')+tool('plus',tr('拡大','Zoom in'),'plus')+tool('minus',tr('縮小','Zoom out'),'minus')
 $('restore').innerHTML=icon('exit');$('restore').title=tr('鑑賞を終える','Exit view');$('restore').setAttribute('aria-label',$('restore').title)
 plantBar();missionCache=modeCache='';updateHud()
}
function updateHud(){
 if(O.opening(s)){
  originUI(s,speed)
  show('cash',money(s.cash));show('profit','+'+money(perMin(s)));show('sold',num(s.sold))
  show('day',tr('第1工場','Plant 01'));show('time',tr('創業編','Origins'))
  return
 }
 eventHud()
 unlocked();show('techLv','Lv.'+level())
 show('cash',short(s.cash));show('profit',(perMin(s)>=0?'+':'−')+short(Math.abs(perMin(s))));show('sold',num(s.sold))
 const pad=n=>('0'+n).slice(-2),tm=dayTime()
 show('day',plantName(plant)+'  Lv.'+level());show('time',pad(Math.floor(tm/60))+':'+pad(tm%60))
 const md=brightness()>.48?'sun':'moon'
 if(modeCache!==md){modeCache=md;$('weather').innerHTML=icon(md)}
 if(job)return
 const r=s.royal
 show('empireLabel',r?.won?tr('工場王','Tycoon'):r&&s.clock-r.start<F.royalTime?'⏱ '+Math.ceil(F.royalTime+r.start-s.clock)+'s':tr('工場群','Plants')+' '+F.sites(s)+'/10')
 if(plant===2){
  const g=F.objective(s.wing),hash=['wing',g.no,g.count,g.total,s.wing.goal,en].join()
  if(hash!==missionCache){
   const ready=g.count>=g.total
   $('mission').classList.toggle('ready',ready)
   $('mission').innerHTML='<em>'+icon('flag')+(g.targets?tr('定期便 ','ORDER '):tr('目標 ','GOAL '))+pad(g.no)+'<span class="bounty">'+icon('coin')+'+'+num(g.prize)+'</span></em><strong>'+text(g.name).replace('第2工場',plantName(2)).replace('Plant 02',plantName(2))+'</strong><div class="status">'+(ready?tr('達成！ 報酬を受け取る','Claim reward'):track(g.count/g.total)+g.count+' / '+g.total)+'</div>'
   missionCache=hash
  }
 }else{
 const g=goals[s.mission],val=g?Math.min(g[4](s),g[2]):0,done=g&&val===g[2],idx=[s.mission,val].join('_')
 if(idx!==missionCache){
  $('mission').classList.toggle('ready',!!done)
  $('mission').innerHTML='<em>'+icon('flag')+tr('目標 ','GOAL ')+(g?pad(s.mission+1)+' / 08':'CLEAR')+
  (g?'<span class="bounty">'+icon('coin')+'+'+num(g[3])+'</span>':'')+'</em><strong>'+(g?s.foundry&&!s.mission?tr('自動で5個出荷しよう','Ship 5 automatically'):text(g):tr('第2工場でラインを組もう','Build your own line in Plant 02'))+'</strong>'+
  (g?'<div class="status">'+(done?tr('達成！ 報酬を受け取る','Complete! Claim reward'):track(val/g[2])+val+' / '+g[2])+'</div>':'')
  missionCache=idx
 }
 }
 for(const b of $('plants').children){
  const k=b.dataset.a==='hq:3'?'orders':b.dataset.a
  const w=wm.list.get(k)
  b.classList.toggle('isOpen',!!w&&!w.mini)
 }
 for(const b of $('dock').children){
  const w=wm.list.get(b.dataset.a)
  b.classList.toggle('chosen',!!w&&!w.mini)
  b.classList.toggle('parked',!!w&&w.mini)
 }
 const targetButton=$('plants').querySelector('.goals')
 const ready=$('mission').classList.contains('ready')
 targetButton?.classList.toggle('achieved',ready)
 show('goalCta',ready?tr('報酬受取','Claim'):tr('目標','Goals'))
 const campus=$('plants').querySelector('.campus')
 if(campus&&campus.getAttribute('aria-pressed')!==String(overview))campus.setAttribute('aria-pressed',String(overview))
 if(plant===2&&s.wing){
  const ratio=E.meter(s.wing).ratio
  show('wingRate',ratio<1?tr('電力不足 ','Power ')+Math.round(ratio*100)+'%':s.wing.log.length+tr('個/分','/min'))
 }
 $('profit').style.color=perMin(s)<0?'#ff9386':''
}
function setSpeed(n){
 speed=n?1:0;revision++
 transportControls();updateHud()
}
function selectWindow(w){
 win=w;menu=w?.menu??'';id=w?.id??0;panel=w?.body??null
}
function cancelPlace(){
 if(!placing)return
 placing=null;root.classList.remove('placing');$('placement').hidden=true;$('labels').replaceChildren()
 home()
}
function restoreTop(){
 selectWindow(wm.active()[0]);updateHud()
}
function open(which,i=0){
 if(drill&&which&&which!=='repair'){which='repair';i=0}
 cancelPlace();revision++;hover=-1
 if(!which){
  if(win)wm.close(win)
  restoreTop();return
 }
 selectWindow(wm.open(which,i))
 drawPanel();wm.arrange();updateHud()
}
function redraw(){
 fx.clearHover()
 unlocked()
 if(!district&&plant===1&&$('labels').children.length&&!placing)capacities()
 const current=win
 for(const w of wm.list.values()){
  if(w.menu==='cell'&&!s.wing?.cells[w.id]){w.menu='layout';w.id=0}
  selectWindow(w);drawPanel()
 }
 selectWindow(current&&wm.list.has(current.k)?current:wm.active()[0])
 wm.arrange();updateHud()
}
function refreshPanels(){
 const current=win
 for(const w of wm.active()){
  selectWindow(w);updatePanel()
  if(menu==='product'&&w.plan!==productState()&&!w.el.matches(':active')){
   drawPanel();wm.arrange()
  }
  const pulse=menu==='repair'||menu==='orders'||menu==='hq'&&id===3?Math.floor(s.clock):Math.floor(s.clock/2)
  if((menu==='hq'||menu==='district'||menu==='repair'||menu==='orders')&&w.last!==pulse&&!w.el.matches(':active')){
   w.last=pulse;drawPanel();wm.arrange()
  }
  if((menu==='mission'||menu==='contract')&&w.goalState!==missionCache&&!w.el.matches(':active')){
   drawPanel();w.goalState=missionCache;wm.arrange()
  }
 }
 selectWindow(current)
}
function label(a,l,x,y,z,cls=''){
 const b=document.createElement('button');b.dataset.a=a;b.className=cls
 if(cls.includes('slot'))b.setAttribute('aria-label',tr('配置区画 ','Bay ')+($('labels').children.length+1))
 b.innerHTML=l;b.xyz=[x,y,z];$('labels').append(b)
}
function updateLabels(){
 for(let b of $('labels').children){const [x,y]=point(...b.xyz);b.style.left=x+'px';b.style.top=y+'px'}
}
function startPlace(type,i,from=-1){
 cancelPlace();$('labels').replaceChildren();home();placing={type,i,from};root.classList.add('placing')
 if(type==='machine'){
  target.tilt=1.36;target.yaw=2*PI*Math.round(yaw/(2*PI));target.zoom=Math.min(5.5,Math.max(1.95,Math.max(2690/W,1570/Math.max(120,H-179))));target.x=layouts[i][0];target.z=0;target.y=.36
  for(let z=-1;z<=1;z++)for(let dx of [-.5,0,.5]){
   let x=layouts[i][0]+dx
   if((i&&x-s.pos[i-1][0]<2.8)||(i<4&&s.pos[i+1][0]-x<2.8))continue
   const lane=z*(i===2?.56:.75),current=s.pos[i][0]===x&&s.pos[i][1]===lane
   label('move:'+lane+':'+dx,icon(current?'check':'plus'),x,.2,lane,current?'slot current':'slot')
  }
 }else{
  target.tilt=.859;target.z=-1.92
  slots.forEach((x,k)=>{if(s.extra[k]===-1)label('place:'+k,icon('plus'),x,.21,-3,'slot')})
 }
 $('placement').hidden=false;$('placement').innerHTML='<span>'+tr('配置先の ＋ を選択','Choose a + to place')+' · '+text((type==='machine'?machines:addons)[i])+'</span>'+button('cancel',tr('取消','Cancel'))
}
function refreshLine(){
 remove(line.root);line=buildLine(s);line.update();revision++;save()
}
function changeLang(language,fromParent=false){
 if(language!=='ja'&&language!=='en')return
 en=language==='en';cfg.lang=language;prefs()
 try{
  if(!fromParent)localStorage.setItem('denki.arcade.language',language)
  if(!framed&&inLang){const url=new URL(location.href);url.searchParams.delete('lang');history.replaceState(null,'',url)}
 }catch{}
 hud()
 if(placing)startPlace(placing.type,placing.i,placing.from)
 redraw();boardHash=''
 coach?.draw?.()
 if(framed&&!fromParent)parent.postMessage({type:'denko-select',value:language},location.origin)
}
window.addEventListener('message',e=>{if(e.source===parent&&e.origin===location.origin&&e.data?.type==='denko-locale')changeLang(e.data.value,true)})

function reconcile(current,next){
 const nodes=[...next.childNodes]
 while(current.childNodes.length>nodes.length)current.lastChild.remove()
 for(const [i,src] of nodes.entries()){
  const old=current.childNodes[i]
  if(!old){current.append(src);continue}
  if(old.isEqualNode(src))continue
  if(old.nodeName!==src.nodeName||old.nodeType!==1||old.dataset.a!==src.dataset.a){old.replaceWith(src);continue}
  for(const key of old.getAttributeNames())if(!src.hasAttribute(key))old.removeAttribute(key)
  for(const key of src.getAttributeNames())if(src.getAttribute(key)!==old.getAttribute(key))old.setAttribute(key,src.getAttribute(key))
  reconcile(old,src)
 }
}
const productState=()=>[s.item,s.nextItem,promised(s)].join(':')
function drawPanel(){
 let title='',body='',slow=bottleneck(s),unit=tr('個/分','/min'),sec=tr('秒','s'),lvl=i=>'Lv.'+s.level[i],amt=n=>n.toFixed(1)+' '+unit
 const heading=(j,e)=>'<h3>'+tr(j,e)+'</h3>'
 const renderMetric=key=>'<span id="m-'+key+'"></span>'
 const option=(a,l,active)=>button(a,l,'','button'+(active?' on':''))
 switch(menu){
 case 'journal':title=tr('森さんと工場の歩み','The story so far');body=storyBook(s,tr,button,true)+action('company',tr('工場群と目標へ','Plants and goals'),true);break
 case 'orders':title=tr('顧客注文・納品','Delivery orders');body=hq.orders(id,review);break
 case 'repair':({title,body}=hq.repair(id));break
 case 'hq':case 'district':{
  const page=menu==='hq'?hq.desk(id):hq.district(id)
  title=page.title;body=page.body;break}
 case 'company':title=tr('工場群 · 経営目標','Plant portfolio');body=storyBook(s,tr,button)+co.dashboard();break
 case 'projects':title=tr('設計案件 · 技術部','Engineering projects');body=co.list();break
 case 'tech':case 'plot':case 'floor':case 'range':case 'blueprint':case 'layout':case 'cell':case 'production':case 'schedule':case 'contract':{
  const page=wingPanel(menu,id);title=page.title;body=page.body;break
 }
 case 'detail':{
  const lv=s.level[id],cost=upgrade(s,id),cap=lv===5
  title=text(machines[id])+'　'+lvl(id)
  const descriptions=[
   ['鋼材を1枚ずつ切り出し、加工工程へ送ります。','Feeds steel blanks to the press one at a time.'],
   ['油圧シリンダーが金型を押し下げ、部品を成形します。','The cylinder presses each blank into shape.'],
   ['左右のベルト間で部品をつかみ、組み付けて渡します。','Picks up a part, fits the insert and places it on the next belt.'],
   ['カメラで組付け状態を読み取り、検査済みの印を付けます。','Scans the assembly and marks each inspected part.'],
   ['箱詰めが終わると売上が入ります。トラックは6個ごとに出発します。','Earn revenue on packing. The truck leaves every six shipments.']
  ]
  body='<p>'+text(descriptions[id])+'</p>'+row(tr('稼働状況','Status'),renderMetric('state'))+track(0)+
   row(tr('処理時間','Cycle'),cycle(s,id).toFixed(2)+' '+sec)+row(tr('処理能力','Capacity'),amt(rates(s)[id]))+
   action('repair:'+(s.stations[id].repair?.id||0),tr('保全班を開く','Repair dispatch'))+row(tr('手前の搬送数','Incoming'),renderMetric('wait'))+
   (id===slow?'<div class="warning">'+tr('この工程がライン全体の生産量を制限しています。','This station limits total output.')+'</div>':'')+
   sep+(cap?heading('最大レベル','Max level'):row(tr('強化後の能力','Upgraded'),amt(60/cycle(s,id,s.item,lv+1)))+action('upgrade',tr('強化する','Upgrade')+'　'+money(cost),true))+
   split([action('focus',tr('拡大して見る','Inspect')),action('moveStart',tr('移設','Move'))])+action('line',tr('全工程を比較','Compare stations'))
  break}
 case 'line':
  title=tr('生産ライン 01','Production line 01')
  body='<div class="hintStep" id="firstLineStatus"></div>'+row(text(products[s.item])+tr('・能力上限',' · capacity'),amt(rate(s)))+
   machines.map((m,i)=>'<div class="machineRow">'+tile('machine:'+i,text(m)+'　'+lvl(i),'<span id="firstState'+i+'">'+amt(rates(s)[i])+'</span>','',i===slow?'slow':'')+action('quick:'+i,s.level[i]===5?'MAX':tr('強化','Upgrade')+'<br>'+money(upgrade(s,i)),s.level[i]<5,s.level[i]===5)+'</div>').join('')+
   row(tr('ベルトの上限','Belt limit'),amt(rates(s)[5]))+
   action('compare',tr('工場に能力を表示','Show capacities'))+action('align',tr('設備を一列に整列','Align stations'))
  break
 case 'build':
  title=tr('建設・設備','Construction')
  body=action('plant:2',s.wing?tr('第2工場のライン設計','Design Plant 02'):tr('隣に第2工場を建設','Build Plant 02 next door'),true)+heading('補助設備','Support units')+addons.map((a,i)=>tile(has(s,i)?'aux:'+s.extra.indexOf(i):'buy:'+i,text(a),a[3+Number(en)],has(s,i)?tr('設置済','Installed'):money(a[2]),has(s,i)?'on':'')).join('')+sep+
  '<p>'+tr('補助設備は奥の空き区画に各1台設置できます。生産設備は移設するとベルトが自動でつながります。','Install one of each unit in the rear bays. Belts reconnect when you move a station.')+'</p>'+action('line',tr('生産設備の強化・移設','Upgrade or relocate stations'))
  break
 case 'extra':{
  const a=addons[s.extra[id]];title=text(a)
  body='<p>'+a[3+Number(en)]+'</p>'+action('relocate',tr('移設する','Move'),true)+action('remove',tr('撤去・売却','Sell unit')+'　+'+money(.8*a[2]))
  break}
 case 'product':{
  title=tr('製品を選ぶ','Products')
  const due=promised(s)
  win.plan=productState()
  const change=id>0&&products[id-1]&&id-1!==s.item?text(products[id-1]):''
  const alert=due?'<div class="hintStep '+(change?'bad':'')+'">'+text(products[s.item])+tr('の注文があと',' · ')+due+tr('個あります。',' units still due.')+
   (change?tr('今すぐ切り替えると納期に遅れる可能性があります。',' Changing now may delay the order.'):'')+'</div>':''
  const confirm=change&&due?action('afterOrder:'+(id-1),tr('納品後に','After orders · ')+change+tr('へ切替',''),true)+
    '<small>'+tr('今の製品の注文がすべて完了または期限切れになると切り替わります。','Changes after all orders for the current product are filled or expire.')+'</small>'+
    split([action('switchNow:'+(id-1),tr('今すぐ切替','Change now')),action('product',tr('やめる','Cancel'))]):''
  const pending=s.nextItem==null?'':action('switchNow:'+s.item,tr('予約を取消　','Cancel pending · ')+text(products[s.nextItem]))
  body=alert+confirm+pending+products.map((a,i)=>tile('product:'+i,text(a),s.sold<a[5]?tr('累計出荷','Unlock at ')+a[5]+tr('個で解放',' shipments'):tr('利益 ','Net ')+money(profit(s,i))+tr(' / 個',' each'),s.item===i?tr('製造中','Active'):money(price(s,i)),s.item===i?'on':'')).join('')+
   sep+action('follow',tr('製品を追う','Follow a part'),true)+heading('製品1個あたりの収支','Unit economics')+row(tr('販売価格','Price'),money(price(s,s.item)))+row(tr('材料費','Materials'),money(products[s.item][3]))+row(tr('電気代','Electricity'),money(energy(s,s.item)))+row(tr('利益','Net profit'),money(profit(s,s.item)))+
   '<p>'+tr('変更は次の材料から反映されます。ライン上の製品はそのまま出荷します。','Changes start with the next blank. Parts on the line finish normally.')+'</p>'
  break}
 case 'finance':
  title=tr('経営レポート','Finance')
  body=action('hq:5',tr('月次・年間決算を開く','Monthly and annual results'),true)+row(tr('所持金','Cash'),renderMetric('cash'))+row(tr('累計売上','Revenue'),renderMetric('income'))+row(tr('累計経費','Total expenses'),renderMetric('cost'))+
   row(tr('営業利益','Operating profit'),renderMetric('net'))+row(tr('設備投資（売却差引）','Net investment'),money(s.invest))+row(tr('報酬合計（納品を含む）','Rewards incl. deliveries'),renderMetric('awards'))+sep+
   heading('利益の推移','Profit trend')+chartMarkup(tr)+row(tr('12本の合計 ＝ 利益 / 分','12 bars = profit / min'),renderMetric('last'))+row(tr('第1工場の理論利益 / 分','Plant 01 potential / min'),money(rate(s)*profit(s,s.item)))+(s.wing?row(tr('第2工場の出荷利益 / 分','Plant 02 shipping margin / min'),renderMetric('wingProfit')):'')+
   '<small>'+tr('棒を押すと5秒間の金額を確認できます。出荷時の利益から定期的な運転費を引いた金額です。強化費と納品ボーナスは含みません。納品ボーナスは決算で確認できます。','Tap a bar to inspect 5 seconds. The plot shows shipment margins less periodic running costs. Upgrades and delivery bonuses are excluded. See Accounts for bonuses.')+'</small>'+sep+
   action('hq:5',tr('月次・年次決算','Financial reports'))+catalog.map((a,i)=>i<6||s.counts[i]?row(text(a),renderMetric('count'+i)):'').join('')
  break
 case 'mission':{
  const g=goals[s.mission];title=tr('ミッション','Missions')
  const tips=[['自動運転で5個出荷します。創業編で手がけた製品は含みません。','Ship five items automatically. Handmade orders do not count.'],['黄色のロボットを選んで、処理時間を短くしましょう。','Select the yellow robot to reduce its cycle time.'],['建設メニューからPLC制御盤を選び、空き区画をタップしましょう。','Pick the PLC cabinet under Build and tap a free bay.'],['一番遅い工程を順番に強化。取付プレートが作りやすいです。','Upgrade the slowest station first. Plates are fastest.'],['累計20個出荷で製造できるようになります。','Ship 20 products to unlock bearings.'],['ラインの各設備を選んで強化しましょう。','Upgrade each of the five stations.'],['累計70個出荷で製造できるようになります。','Ship 70 products to unlock motors.'],['製品はどれでもOK。設計案件にも挑戦しましょう。','Any product counts. Try an engineering project.']]
  body=heading('第1工場 · 達成目標','Plant 01 · Goals')+row(tr('達成数','Completed'),s.mission+' / '+goals.length)+track(s.mission/goals.length)
  if(g){
   const v=Math.min(g[4](s),g[2])
   body+=sep+'<h3>'+text(g)+'</h3><p>'+text(tips[s.mission])+'</p>'+track(v/g[2])+row(v+' / '+g[2],'+'+money(g[3]))+
    (v===g[2]?action('award',tr('報酬を受け取る','Claim reward'),true):action(['line','machine:2','build','line','product','line','product','finance'][s.mission],tr(['ラインを見る','組立ロボットを開く','補助設備を選ぶ','遅い工程を確認する','製品を切り替える','設備を強化する','製品を切り替える','売上を見る'][s.mission],['Show line','Inspect robot','Choose support unit','Check slowest station','Change product','Upgrade machines','Change product','Check revenue'][s.mission]),true))
  }else body+=sep+heading('チュートリアル完了','Tutorial complete')+action('plant:2',tr('第2工場でラインを設計','Design Plant 02'),true)
  body+=storyBook(s,tr,button)+action('help',tr('遊び方を確認する','How to play'))
  break}
 case 'settings':{
  title=tr('設定','Settings')
  const opts=(type,names,choices)=>split(choices.map((ch,i)=>option(type+':'+ch,names[i],cfg[type]===ch)))
  const slider=(type,n)=>row(n,'<input type="range" min="0" max="100" data-volume="'+type+'" aria-label="'+n+'" value="'+cfg[type]+'">')
  body=split([option('lang:ja','日本語',!en),option('lang:en','English',en)])+
   heading('照明','Lighting')+opts('lighting',tr(['自動','昼','夜'],['Auto','Day','Night']),['auto','day','night'])+
   heading('画質','Quality')+opts('quality',tr(['省電力','自動','高画質'],['Eco','Auto','High']),['eco','auto','high'])+
   '<small>'+(ren.cpu?tr('CPU描画 · WebGL 2 非対応環境','CPU rendering · WebGL 2 unavailable'):'WebGL 2 · Three.js')+'</small>'+
   heading('メニューの配色','Interface')+opts('theme',tr(['自動','ライト','ダーク'],['Auto','Light','Dark']),['auto','light','dark'])+
   sep+slider('sound',tr('効果音','Effects'))+slider('music','BGM')+(practice?'<small>'+tr('練習中はセーブしません。','Saving is off in practice.')+'</small>':action('save',tr('手動セーブ','Save now'),true)+'<small>'+tr('15秒ごとにこのブラウザーに自動保存します。','Autosaves in this browser every 15 seconds.')+'</small>')+
   action('help',tr('遊び方','How to play'))+action('title',practice?tr('練習終了','Exit practice'):tr('保存してタイトルへ','Save and return to title'))+
   '<a class="button" target="_top" href="/games/?lang='+tr('ja','en')+'">'+tr('ゲームセンターへ','Denki Control Arcade')+'</a>'
  break}
 case 'reset':
  title=tr('最初から遊びますか？','Start over?')
  body='<p>'+tr('このブラウザーに保存された工場の進行状況を消去します。','This erases your factory in this browser.')+'</p>'+action('settings',tr('キャンセル','Cancel'),true)+action('confirmReset',tr('進行状況を消去','Erase progress'))
  break
 case 'help':
  title=tr('町工場へようこそ','Welcome to the workshop')
  body=storyBook(s,tr,button)+action('title',practice?tr('練習終了','Exit practice'):tr('保存してタイトルへ','Save and return to title'))+'<p>'+tr('先輩「今日から君がこの工場の社長だ！」','Senpai “You’re in charge of this factory now!”')+'</p><p>'+tr('後輩「まずは製品を作って、最初の売上を目指しましょう！」','Kohai “Let’s make our first sale!”')+'</p>'+sep+
   heading('上下のボタン','Control layout')+'<p>'+tr('上段で工場を切り替え、設計案件・工場群・経営本部を開きます。下段は左から建設、ライン、製品、経営、鑑賞。左下は一時停止、右下は視点操作です。','Switch plants and open Projects, Plants or HQ at the top. Below are Build, Line, Products, Finance and View. Pause on the left and adjust the camera on the right.')+'</p>'+
   heading('最初の目標','First steps')+'<p>'+tr('第1工場で自動出荷した5個分の目標報酬を受け取り、組立ロボットを強化しましょう。','Claim the reward for five automated shipments, then upgrade the robot.')+'</p>'+
   heading('納期と保全','Orders and repairs')+'<p>'+tr('上の「納品」で注文を選択。受注後の出荷を自動で納め、期限内に全数そろえばボーナスを受け取れます。設備が止まったら「！」を押し、原因を選ぶか保全員を増やしましょう。','Choose Orders at the top. New shipments count automatically and complete orders earn bonuses. Tap ! to diagnose a breakdown or dispatch a temp.')+'</p>'+split([action('hq:3',tr('納品','Orders')),action('repair',tr('保全班','Repairs'))])+
   heading('第2工場の建設','Building Plant 02')+'<p>'+tr('第2工場を建てて、空きマスに設備を設置します。水色のお手本から始めても、自由にレイアウトしてもOK。設備の背面に材料を入れ、矢印の先へ送りましょう。','Build next door. Place machines on empty tiles or follow the teal example. Feed machines from behind. Each arrow points to the next tile.')+'</p>'+heading('工場王への道','Road to Factory Tycoon')+'<p>'+tr('「設計案件」で固定された入口と出口をつなぎ、試運転で星を獲得。合格図は建設画面の「設計図」から空き区画へ導入できます。「工場群」で5棟・設計評価24・純資産1,000万円を達成し、最終受注を完遂しましょう。第2章は「経営本部」→「世界企業への道」へ。','Earn stars from Projects. Install passing designs from Blueprints in Build. Reach five plants, 24 stars and ¥10 million in assets, then fulfil the final order in Plants. For Chapter 2 choose HQ → Global goals.')+'</p>'+action('company',tr('経営目標を確認','View goals'),true)+heading('ウィンドウの操作','Windows')+'<p>'+tr('見出しをドラッグして移動。左右切替、最小化、×で閉じる。下のボタンで再表示できます。','Drag a title to move it. Switch sides, minimize, or close with ×. Reopen from the dock.')+'</p>'+
   heading('視点の操作','Camera controls')+'<p>'+tr('ドラッグで移動、右ドラッグで回転と傾斜、ホイールで拡大縮小。タッチは1本指で移動、2本指で回転・拡大縮小。','Drag to pan, right-drag to orbit or tilt, and scroll to zoom. On touchscreens, drag with one finger or twist and pinch with two.')+'</p><p>'+tr('スペースで一時停止。Q・Eで回転、Hで鑑賞、Escで戻ります。','Space pauses. Q/E rotate, H hides the controls, and Esc returns.')+'</p>'+
   action('mission',tr('ミッションを見る','View missions'),true)+action('close',tr('工場に戻る','Back to work'))
  break
 }
 if(F.number(s)>2&&!['projects','company','help','mission','journal','plot','hq','district','repair','orders'].includes(menu)){
  const localize=a=>a.replaceAll('第2工場',plantName(2)).replaceAll('Plant 02',plantName(2))
  title=localize(title);body=localize(body)
 }
 wm.title(win,title)
 const scroll=panel.scrollTop
 if(menu==='repair'||menu==='orders'||menu==='hq'&&id===3){
  // Preserve focus, held taps and button identity while countdowns change.
  if(win.eventHTML!==body||win.eventPage!==menu+id){
   const template=document.createElement('template')
   template.innerHTML=body
   reconcile(panel,template.content)
   win.eventHTML=body;win.eventPage=menu+id
  }
 }else{panel.innerHTML=body;win.eventPage=null}
 updatePanel()
 // Restore only once all live values have their final heights.
 panel.scrollTop=scroll
}
function updatePanel(){
 if(menu==='company')co.refresh()
 if(menu==='schedule')co.quotes()
 if(menu==='line'){
  const slow=bottleneck(s),bad=s.stations.findIndex(c=>c.repair)
  const advisory=$('firstLineStatus')
  if(advisory){
   advisory.classList.toggle('bad',bad>=0)
   const next=bad>=0?button('repair:'+s.stations[bad].repair.id,text(machines[bad])+tr('が停止中 · 修理状況へ ›',' stopped · Repairs ›')):
    slow===5?tr('搬送が最も遅い工程です。建設で駆動ユニットを確認。','Belts limit the line. See Belt drive in Build.'):
    s.level[slow]>=5?tr('最も遅い工程が最大レベルです。','The slowest machine is at max level.'):
    tr('まずは「'+text(machines[slow])+'」を強化','Upgrade '+text(machines[slow])+' first')
   if(advisory.innerHTML!==next)advisory.innerHTML=next
  }
  s.stations.forEach((m,i)=>{
   const el=$('firstState'+i)
   if(!el)return
   el.closest('button').classList.toggle('attention',!!m.repair)
   show('firstState'+i,m.repair?m.fault?tr('故障・修理待ち','Fault · queued'):tr('修理中 ','Repairing ')+m.service+'s':(i===slow?tr('最も遅い · ','Slowest · '):'')+rates(s)[i].toFixed(1)+tr('個/分','/min'))
  })
 }
 if(menu==='plot'){
  const shortage=F.LAND+F.starterCost-s.cash
  show('startBudget',shortage>0?tr('一式そろえるにはあと','Need another ')+money(shortage):tr('今すぐ一式そろえられます','Enough for the full setup'))
 }
 if(menu==='layout'&&guide&&s.wing)updateGuideCost()
 if(['layout','cell','production','schedule','contract'].includes(menu))updateWingPanel(menu,id)
 if(menu==='detail'){
  const m=s.stations[id];show('m-state',m.fault?text(E.faultNames[m.fault-1]):m.service?tr('修理中 ','Service ')+m.service+'s':m.item===null?tr('材料待ち','Waiting'):m.f>=1?tr('搬送待ち','Blocked'):tr('稼働中','Running'));show('m-wait',id?s.links[id-1].length:'—')
  panel.querySelector('.track i').style.width=(100*m.f)+'%'
 }
 if(menu==='finance'){
  for(const k of ['cash','income','cost'])show('m-'+k,money(s[k]))
  if(s.wing)show('m-wingProfit',money(s.wing.log.reduce((n,e)=>n+(e[3]??profit(s,e[1])),0)))
  show('m-awards',money(s.award));show('m-net',money(s.income-s.cost));show('m-last',money(perMin(s)))
  s.counts.forEach((n,i)=>show('m-count'+i,num(n)))
  plotProfit(s,tr,money)
 }
}

let following=null
function follow(){
 overview=false
 const item=s.stations[0];if(item.item===null)return
 if(!speed)setSpeed(resume)
 line.update();view();spin=false;following={tag:item.tag,kind:item.item,saved:target}
 target={...target,zoom:W<630?3.08:2.56,tilt:.427,yaw:.29+2*PI*Math.round(yaw/(2*PI))}
 $('follow').hidden=false;trackPart()
}
function trackWing(i){
 overview=false
 const c=s.wing.cells[i]
 if(!c?.part?.tag)return toast(tr('ワークが来たら追跡できます','Wait for an incoming part'))
 if(!speed)setSpeed(resume)
 view();spin=false;following={tag:c.part.tag,kind:c.part.item,saved:target,wing:true}
 target={...target,zoom:W<630?5.1:4.2,tilt:.55,yaw:.37+2*PI*Math.round(yaw/(2*PI))}
 $('follow').hidden=false
}
function trackPart(){
 const pos=(following.wing?wing:line).positions.get(following.tag)
 if(!pos){
  const p=following.kind
  const log=following.wing?s.wing.log.findLast(e=>e[4]===following.tag):null
  const msg=following.wing&&!log?tr('追跡終了','Tracking ended'):displayPart(log?.[1]??p)+tr(' を出荷！  +',' shipped!  +')+money(log?.[3]??profit(s,p))
  view();toast(msg);chime();return
 }
 const {p,i,belt}=pos
 target.x=p.x;target.z=p.z;target.y=following.wing?p.y+.22:1.46+(p.y-1.08)*.68
 const name=following.wing?displayPart(following.kind)+' · '+coord(i)+' '+machineName(s.wing.cells[i])+' · '+stateText(s.wing,i):tr('工程 ','Step ')+(i+1)+' / 5　'+(belt?tr('搬送中','In transit'):text(machines[i]))
 show('followState',name)
 const [x,y]=point(p.x,p.y+(following.wing?.43:.67),p.z)
 $('pin').style.transform='translate('+x+'px,'+y+'px)'
}
function view(){
 if(following){target=following.saved;following=null;$('follow').hidden=true}
 $('float').replaceChildren();viewing=!viewing;spin=viewing&&!matchMedia('(prefers-reduced-motion:reduce)').matches
 if(placing)cancelPlace();if(viewing&&editing){target.tilt=.66;target.y=1.17} $('hud').hidden=viewing;if(!viewing){wm.arrange();if(editing)home()}$('restore').hidden=!viewing;$('toast').hidden=true
}
function toggleLight(){
 cfg.lighting=brightness()>.48?'night':'day';prefs();revision++
 if(menu==='settings')drawPanel()
}
function reward(){
 const gain=claim(s);if(!gain)return
 chime();toast('+'+money(gain)+'  '+tr('ミッション達成！','Mission complete!'));save();redraw()
}
function plantName(n){if(n===2)n=F.number(s);return tr('第'+n+'工場','Plant '+E.indexName(n))}
function plantBar(){
 fx.clear()
 if(job){drawJob();return}
 root.classList.toggle('editing',editing)
 if(O.opening(s)){originUI(s,speed);return}
 if(drill){
  $('plants').innerHTML=button('repair',tr('修理・納品体験','Event trial'),'','chosen')+button('title',tr('体験を終了','Exit trial'))+button('pause','','','compactPause')
  transportControls()
  return
 }
 $('plants').innerHTML=button('plant:1',plantName(1)+(plant===1?'<span class="pin">'+tr('入門','Tutorial')+'</span>':''),'',plant===1?'chosen':'')+
  button('plant:2',(s.wing?'':'+ ')+plantName(2)+(plant===2?'<span class="pin" id="wingRate"></span>':''),'',plant===2?'chosen':s.wing?'':'land')+
  (plant===2?button('design',editing?tr('稼働を見る','View 3D'):tr('ライン設計','Design'),'','land'):'')+
  (s.wing?button('campus',tr('全景','Both'),'','campus'):'')+button('tech',tr('新機種','Tech')+' <span id="techLv">Lv.'+level()+'</span>','','tech')+button('projects',tr('設計案件','Projects'),'','projectBtn')+button('company','<span id="empireLabel">'+tr('工場群','Plants')+'</span>','','companyBtn')+button('hq',tr('経営本部','HQ'),'','hqBtn')+button('hq:3',tr('納品','Orders'),'','orderBtn')+button('mission','<span id="goalCta">'+tr('目標','Goals')+'</span>','flag','goals')+button('pause','','','compactPause')
 transportControls()
 $('board').hidden=!editing
 if(!editing)$('board').replaceChildren()
 boardHash='';missionCache='';revision++
}
function closeTool(w){
 if(!w)return
 if(w.menu==='district'){leavePark();return}
 fx.clearHover();fx.hide()
 if(w.k==='line')$('labels').replaceChildren()
 if(placing&&w===win)cancelPlace()
 if(w.k==='build'&&plant===2){
  editing=false;selected=moving=pencil=-1;plantBar();home()
 }
 wm.close(w);restoreTop()
}
function switchPlant(number,design=false){
 if(number===2&&!s.wing){open('plot');return}
 cancelPlace();$('labels').replaceChildren()
 const change=plant!==number
 plant=cfg.plant=number;editing=plant===2&&design
 selected=moving=pencil=hover=-1;dir=0;series=0
 prefs();plantBar()
 const modes=plant===2?{build:'layout',line:'production',product:'schedule',mission:'contract'}:{build:'build',line:'line',product:'product',mission:'mission'}
 for(const w of wm.list.values())if(modes[w.k]&&(change||w.k==='build')){
  w.menu=modes[w.k];w.id=0;w.body.scrollTop=0
 }
 if(editing)open('layout')
 redraw();home()
}
function beginDesign(){
 if(!editing){editing=true;plantBar();home()}
 open('layout')
}
function inspectCell(i){
 fx.hide();focusTile(i)
 if(!s.wing.cells[i])return
 selected=i;moving=pencil=-1
 open('cell',i);boardHash=''
}
function displayPart(j){return text(catalog[j])}
function labelFor(k){return text(F.kinds[k])}
let chosenModel=-1
const modelFor=k=>pencil===k&&chosenModel>=0?chosenModel:useNewest?F.latest(s,k):-1
const machineName=c=>F.machineTech(c)?.[2+Number(en)]||labelFor(c.k)
const toolName=k=>F.tech[modelFor(k)]?.[2+Number(en)]||labelFor(k)
function shortKind(k){return F.kinds[k][4+Number(en)]}
function typeButtons(current,prefix){
 return '<div class="tabline">'+products.map((a,i)=>button(prefix+':'+i,tr(['プレート','ベアリング','モーター'],['Plate','Bearing','Motor'])[i],'','button'+(current===i?' on':''))).join('')+'</div>'
}
function instructions(j){
 return '<div class="recipe">'+[0,1,2,3,...j===2?[3]:[],4,5].map(shortKind).join(' › ')+'</div>'
}
function stateText(w,i){
 const c=w.cells[i]
 const state=F.condition(w,i)
 if(state==='fault')return text(E.faultNames[c.fault-1])
 if(state==='service')return tr('保全中 ','Service ')+c.service+'s'
 if(state==='stop')return tr('チョコ停','Brief stop')
 if(state==='pair')return tr('組付け相手待ち','Waiting for pair')
 if(state==='recipe'&&c.k===17)return tr('交差の出口の工程を確認','Check processes at the crossing exits')
 if(state==='recipe'&&c.k!==5&&w.cells[F.neighbor(i,c.dir,w)]?.k===7)return tr('組合せを確認','Check pairing')
 if(state==='recipe')return tr('必要な次工程は','Next station needed: ')+labelFor(F.need(F.output(c)))
 return {wait:tr('材料待ち','Waiting'),pause:tr('停止中','Stopped'),busy:tr('下流の空き待ち','Downstream busy'),run:tr('稼働中','Running'),gap:tr('送り先が空きマスです','Output is disconnected'),turn:tr('送り先の向きを確認','Check input direction')}[state]
}
function wingPanel(mode,i){
 const w=s.wing
 let title='',body=''
 const field=name=>'<b id="f-'+name+'"></b>'
 const head=(ja,en)=>'<h3>'+tr(ja,en)+'</h3>'
 if(mode==='range'){title=tr('追加設備・機種','Advanced equipment');body=equipment(w)}
 else if(mode==='floor'){title=tr('工場マップ・拡張','Map and expansion');body=floorUI(w)}
 else if(mode==='tech'){
  title=tr('新機種カタログ','New machines')
  const current=level(),future=F.tech.find(t=>t[1]>current)
  body=action('hq:1',tr('研究開発　100項目','Research · 100 tiers'),true)+head('工場レベル '+current,'Factory level '+current)+
    (future?track(current/future[1])+row(tr('次の解放','Next unlock'),'Lv.'+future[1]+' · '+future[2+Number(en)]):'<p>'+tr('全機種を解放済み','All machines unlocked')+'</p>')+
    '<p>'+tr('出荷、研究、契約、工場の増設、設計の星でレベルが上がります。複合組立機はLv.24で解放。第2工場で新設するか、設置済みの設備を選んで機種を更新できます。','Level up through shipments, research, contracts, expansion and design stars. Pair assembly unlocks at Lv.24. Install new models in Plant 02 or retrofit existing ones.')+'</p>'+
    (plant===1?action('plant:2',tr('第2工場へ','Go to Plant 02'),true):'')+
    F.tech.map((t,idx)=>{
     const locked=t[1]>current
     return button('techBuy:'+idx,'<span>Lv.'+t[1]+'　'+t[2+Number(en)]+'<small>'+tr('処理時間 ','Cycle ')+ '−'+Math.round((1-t[5])*100)+'%　'+money(F.kinds[t[0]][2]+t[4])+'</small></span><b>'+(locked?tr('未解放','Locked'):tr('設置','Place'))+'</b>','','tile '+(locked?'':'on'),locked?'disabled':'')
    }).join('')
 }else if(mode==='plot'){
  title=tr('隣の敷地を開発','Expand next door')
  body=head('第2工場 · 自由設計','Plant 02 · Custom lines')+
   '<p>'+tr('第1工場は自動で稼働します。隣の敷地に新しい工場を建て、55マスに設備を自由に配置しましょう。','Plant 01 keeps running. Design your own lines on 55 tiles next door.')+'</p>'+
   row(tr('建設費','Construction'),money(F.LAND))+row(tr('お手本の設備費','Example line'),money(F.starterCost))+
   '<div class="hintStep"><b>'+tr('土地と設備の合計　','Total with land　')+money(F.LAND+F.starterCost)+'</b><span id="startBudget"></span></div>'+
   action('acquire',tr('第2工場を建設','Build Plant 02')+'　'+money(F.LAND),true)+
   '<p>'+tr('土地だけ先に購入できます。第1工場を動かしたまま、水色のお手本に沿って1台ずつ設置しましょう。','Buy the land first, then use Plant 01 revenue to build one machine at a time on the teal tiles.')+'</p>'
 }else if(mode==='blueprint'){
  title=tr('合格した設計図','Approved blueprints')
  body=action('build',tr('‹ ライン設計へ','‹ Back to tools'))+
   '<p>'+tr('合格時の最高評価の配置を空き区画にまとめて建設します。供給と出荷を含む標準機の費用がかかります。既存の設備はそのままです。','Install your highest-rated designs using standard machines including feeders and docks. Existing equipment stays in place.')+'</p>'
  body+=J.plans.map((p,n)=>{
   const b=J.blueprint(s,n)
   if(!b)return ''
   const reason=!b.group?tr('空き不足','No space'):b.locked?tr('要研究・Lv','Tech / Lv'):b.shipments>s.sold?tr('出荷','Ship ')+b.shipments:''
   return button('stamp:'+n,'<span>'+co.planNo(n)+' '+text(p.name)+'<small>'+money(b.cost)+(b.group?' · '+b.group.map(c=>coord(c.i)).slice(0,2).join('、')+'…':'')+'</small></span><b>'+(reason||tr('建設','Build'))+'</b>','','tile',reason?'disabled':'')
  }).join('')+action('projects',tr('設計案件に挑戦','Try a project'),true)
 }else if(mode==='layout'){
  title=tr('第2工場 · ライン設計','Plant 02 · Design')
  if(!editing){
   body=action('build',tr('設計を再開','Resume design'),true)+action('line',tr('稼働状況を見る','View performance'))
   return {title,body}
  }
  const hint=moving>=0?tr(coord(moving)+' の移動先を選択。設備同士は交換','Move '+coord(moving)+' to move or swap'):pencil>=0?toolName(pencil)+' '+F.arrows[dir]+' · '+tr('空きマスに連続配置','Tap empty tiles'):guide?tr('水色のマスを押して1台ずつ設置','Tap the teal tiles to build the example'):tr('設備を選んでから空きマスを押す','Pick a tool, then an empty tile')
  body=(E.width(w)>11?panBar(w):'')+'<div class="hint">'+hint+' · '+seriesName(series)+'</div>'+split([action('range',tr('追加設備・機種','More tools')),action('floor',tr('マップ・拡張','Map / size'))])
  if(guide&&pencil<0&&moving<0)body='<div class="hintStep" id="guideCost"><b id="nextHint"></b><span id="guideBalance"></span></div>'+body
  const power=E.meter(w)
  body+=button('hq:4',tr('受電 ','Load ')+power.kw+' / '+power.cap+' kW　'+(power.ratio<1?tr('減速中 ','Speed ')+Math.round(power.ratio*100)+'%':tr('増強 ›','Upgrade ›')),'','loadBadge'+(power.ratio<1?' danger':''))
  if(moving>=0)body+=action('stopMove',tr('移設をやめる','Cancel move'))
  else body+='<div class="shop">'+[0,1,2,3,4,5,6,7].map(k=>button('pencil:'+k,(k===1?tr('コンベア','Belt'):k===3?tr('ロボット','Robot'):k===5?tr('梱包・出荷','Pack & ship'):shortKind(k))+(modelFor(k)>=0?' ★':'')+'<small>'+(k===7&&level()<24?'Lv.24 · ':'')+money(E.equipmentPrice(k,F.kinds[k][2],series)+(F.tech[modelFor(k)]?.[4]||0))+'</small>','','button'+(pencil===k?' primary':''))).join('')+
    button('rotateTool',tr('向き ','Facing ')+F.arrows[dir]+'<small>'+tr('回転 · R','Rotate · R')+'</small>','','button on')+button('blueprint',tr('設計図','Blueprints')+'<small>'+tr('建設','Build')+' · '+Object.values(s.projects||{}).filter(p=>p.best).length+'</small>','','button on')+'</div>'+
    split([action('guide',guide?tr('お手本を隠す','Hide guide'):tr('お手本を表示','Show guide')),action('pencil:-1',tr('選択モード','Select'),pencil<0&&!guide)])+
    split([action('newest',useNewest?tr('標準型に戻す','Use standard'):tr('最新型に切替','Use latest'),useNewest),action('tech',tr('機種を選ぶ','Browse tech'))])+
    head('新しい供給機の製品','New feeder product')+typeButtons(recipe,'recipe')+instructions(recipe)+
    '<p>'+tr('設備は矢印の向きに送ります。コンベアは横からも受け入れるので、曲がり角や合流に使えます。分岐は直進と右折に交互に送ります。','Feed machines from behind. Belts accept side inputs for bends and merges. Splitters alternate straight and right.')+'</p>'+
    (pencil===7?co.recipes():'')+'<small>'+tr('設置した設備を押すと、強化・回転・移設・売却ができます。','Tap a machine to upgrade, rotate, move or sell it.')+'</small>'
 }else if(mode==='cell'){
  const c=w.cells[i];title=coord(i)+' · '+shortKind(c.k)+'　Lv.'+c.lv
  body='<strong>'+machineName(c)+'</strong><div class="info">'+field('state')+'<span>'+F.arrows[c.dir]+(c.k===6||c.k===17?' '+F.arrows[(c.dir+1)%4]:'')+'</span></div>'+track(0)+
   row(tr('ワーク','Part'),field('part'))+row(tr('処理能力','Capacity'),field('capacity'))+row(tr('処理済み','Completed'),field('done'))
  body+=maintenance(w,i,c)
  if(c.k===0)body+=typeButtons(c.recipe,'feed')+instructions(c.recipe)+'<small>'+tr('次の材料から切り替えます。','Applies from the next blank.')+'</small>'
  if(c.k===7)body+='<p>'+tr('検査済みの部品を背面または側面から2種類投入。出口は矢印の方向です。','Feed two inspected components from the back or sides.')+'</p>'+co.recipes()
  if(c.k===3)body+='<small>'+tr('モーターはロボットを2台続けて通します。','Motors need two robots in series.')+'</small>'
  if(c.k===6)body+='<small>'+tr('直進と右折に振り分けます。片側が詰まると空いている側へ送ります。','Routes straight or right. A busy path is skipped.')+'</small>'
  const latest=F.latest(s,c.k),spec=F.tech[latest],next=F.tech[F.nextTech(c)]
  const swap=latest>(c.model??-1)?action('retrofit:'+i+':'+latest,tr('機種更新 · ','Retrofit · ')+spec[2+Number(en)]+'<br>'+money(F.retrofitPrice(c,latest))+' · '+tr('処理時間 ','Cycle ')+ '−'+Math.round(100*(1-spec[5]/(F.machineTech(c)?.[5]||1)))+'%',true):next?'<small>Lv.'+next[1]+' · '+next[2+Number(en)]+tr(' 解放',' unlocks')+'</small>':''
  body+=swap+action('boost:'+i,c.lv>=5?tr('最大レベル','Max level'):tr('強化 ','Upgrade ')+money(F.cost(c)),c.lv<5,c.lv>=5)+
   split([action('rotateCell',tr('回転','Rotate')),action('moveCell',tr('移設','Move')),action('halt',c.paused?tr('再開','Run'):tr('停止','Stop'))])+
   split([action('zoomCell',tr('拡大して見る','Inspect')),action('trackCell',tr('ワークを追う','Follow part'))])+
   action('flush',tr('仕掛品を取り除く','Clear station'))+action('scrap',tr('売却','Sell')+'　+'+money(F.value(c)))+
   split([action('build',tr('設備を置く','Build')),action('line',tr('稼働一覧','All stations'))])
 }else if(mode==='production'){
  title=tr('第2工場 · 稼働一覧','Plant 02 · Lines')
  body=row(tr('直近60秒の出荷','Last 60s'),field('rate'))+row(tr('過去最高 / 分','Best / min'),field('peak'))+
   row(tr('接続・工程の異常','Routing issues'),field('issues'))+
   row(tr('受電容量','Grid load'),field('power'))+(E.meter(w).ratio<1?action('hq:4',tr('電力不足・増強する','Overloaded · Upgrade grid'),true):'')+action('build',tr('ラインを設計する','Design lines'),true)
  body+=w.cells.map((c,i)=>c?'<div class="machineRow">'+tile('cell:'+i,coord(i)+' '+shortKind(c.k)+(c.model>=0?' ★':'')+' '+F.arrows[c.dir]+' Lv.'+c.lv,'<span id="status-'+i+'"></span><span class="capacity" id="cap-'+i+'"></span>')+action('boost:'+i,c.lv===5?'MAX':tr('強化','Upgrade')+'<br>'+money(F.cost(c)),false,c.lv===5)+'</div>':'').join('')
 }else if(mode==='schedule'){
  title=tr('第2工場 · 生産品','Plant 02 · Products')
  body='<p>'+tr('供給機ごとに製品を指定します。ライン上のワークは切り替え後もそのまま進みます。','Set each feeder separately. Existing parts finish as started.')+'</p>'
  body+=w.cells.map((c,i)=>c?.k===0?head(coord(i)+' 材料供給機',coord(i)+' Feeder')+typeButtons(c.recipe,'selectFeed:'+i)+instructions(c.recipe):'').join('')
  if(!F.feeds(w).length)body+=action('build',tr('供給機を設置する','Place a feeder'),true)
  body+=co.demand()+head('複合組立機 · Lv.24','Pair assembler · Lv.24')+co.recipes()+sep+catalog.slice(0,6+6*Math.min(8,s.biz.lab[1])).map((a,j)=>row(text(a),field('qty'+j))).join('')+'<p>'+tr('モーターには、組立ロボットが直列で2台必要です。','Motors require two robots in series.')+'</p>'
 }else if(mode==='contract'){
  const g=F.objective(w),ready=g.count>=g.total
  title=g.targets?tr('受注 No.','Contract #')+g.no:tr('第2工場の目標 ','Plant 02 goals ')+g.no+' / '+F.steps
  const tips=[
   ['設計画面の水色のマスを押して、最初の1本を作りましょう。','Tap the teal example tiles to build your first line.'],
   ['詰まったら「ライン」で接続と工程を確認しましょう。','Check Line for routing issues.'],
   ['「製品」で供給機をベアリングに切り替えます。','Switch a feeder to bearings under Products.'],
   ['滞留する場所の1つ先の能力を確認してみましょう。','Check the next station after a queue.'],
   ['ロボットと検査機の間のコンベアを売却し、ロボットをもう1台置いてみましょう。','Replace the belt before inspection with a second robot, then select motors.'],
   ['分岐の直進側と右折側に設備をつなぎます。','Connect the straight and right exits of a splitter.'],
   ['2本目のラインを作るか、検査後に分岐して梱包機を2台設置しましょう。','Split after inspection and use two packers, or build a second line.'],
   ['複数ラインを組み、ロボットとコンベアの能力を見直しましょう。','Balance robots and belts across several lines.']
  ]
  body='<h3>'+text(g.name)+'</h3>'+track(g.count/g.total)+row(g.count+' / '+g.total,'+'+money(g.prize))
  if(!g.targets)body+='<p>'+text(tips[w.goal])+'</p>'
  else body+=g.targets.map((q,j)=>q?row(displayPart(j),Math.min(q,w.counts[j]-w.baseline[j])+' / '+q):'').join('')+'<p>'+tr('受注後の第2工場の出荷だけが対象です。達成すると次の注文が届きます。','Only new shipments from Plant 02 count. Claim to take the next order.')+'</p>'
  body+=action(ready?'claim2':'build',ready?tr('報酬を受け取る','Claim reward'):tr('設計画面へ','Design lines'),true)+action('line',tr('ラインの稼働を確認','Check performance'))
 }
 return {title,body}
}
function updateWingPanel(mode,i){
 const w=s.wing
 if(!w)return
 if(mode==='cell'){
  const c=w.cells[i];if(!c)return
  const ctl=$('serviceControl')
  if(ctl){
   const a=c.repair?action('repair:'+c.repair.id,c.fault?tr('故障を診断する','Diagnose fault'):tr('保全状況を見る','Track service'),!!c.fault):action('service:'+w.no+':'+i,tr('予防保全 ','Service ')+money(E.servicePrice(c)),false,!(c.wear>0)||c.service>0)
   if(ctl.dataset.markup!==a){ctl.dataset.markup=a;ctl.innerHTML=a}
  }
  show('bufferQty',c.queue?.length||0);show('wearNow',c.fault||c.service?stateText(w,i):tr('摩耗 ','Wear ')+(c.wear||0).toFixed(1)+'%');show('f-state',stateText(w,i));show('f-part',c.part?displayPart(c.part.item)+(c.mate?' ＋ '+displayPart(c.mate.item):''):'—')
  show('f-capacity',(60/F.duration(c)).toFixed(1)+tr('個/分','/min'));show('f-done',num(c.done))
  panel.querySelector('.track i').style.width=c.f*100+'%'
 }
 if(mode==='schedule')w.counts.forEach((q,j)=>show('f-qty'+j,num(q)))
 if(mode==='production'){
  let issues=0
  w.cells.forEach((c,j)=>{
   if(!c)return
   const alert=['gap','turn','recipe','fault'].includes(F.condition(w,j))
   if(alert)issues++
   show('status-'+j,stateText(w,j))
   const station=$('status-'+j)?.closest('button')
   if(station)station.title=coord(j)+' · '+machineName(c)+' · '+stateText(w,j)
   show('cap-'+j,(60/F.duration(c)).toFixed(1)+tr('個/分','/min')+' · '+tr('累計 ','Done ')+num(c.done))
   $('status-'+j)?.closest('button').classList.toggle('slow',alert)
  })
  const {kw,cap,ratio}=E.meter(w)
  show('f-power',kw+' / '+cap+' kW'+(ratio<1?' · '+Math.round(ratio*100)+'%':''))
  show('f-issues',issues);show('f-rate',w.log.length);show('f-peak',w.peak)
 }
}
function guideAt(i){
 const k=F.exampleAt(i)
 // A second assembly robot replaces the middle transfer for a motor order.
 const j=s.wing.cells[F.COLS*2+1]?.recipe??recipe
 return i===F.COLS*2+6&&j===2?3:k
}
function examplePlan(){
 const w=s.wing
 return F.starter.map((_,j)=>{
  const i=F.COLS*2+1+j,k=guideAt(i),c=w.cells[i]
  return {i,k,c,ok:!!c&&c.k===k&&!c.dir&&!c.paused}
 })
}
function updateGuideCost(){
 const host=$('guideCost');if(!host)return
 const rest=examplePlan().filter(x=>!x.ok)
 const next=rest[0],cost=rest.reduce((v,x)=>v+(x.c?0:F.kinds[x.k][2]),0)
 host.classList.toggle('bad',!!next?.c)
 const name=next?coord(next.i)+'　'+labelFor(next.k):''
 const label=next?.c?tr(name+' → で稼働するように確認','Check '+name+' facing → and running'):next?tr('次は '+name+'　'+money(F.kinds[next.k][2]),'Next · '+name+' '+money(F.kinds[next.k][2])):tr('配置完了。稼働を確認しましょう','Ready. Check the line.')
 show('nextHint',label)
 show('guideBalance',tr('配置 ','Placed ')+(9-rest.length)+'/9　'+(s.cash<cost?tr('あと','Short ')+money(cost-s.cash):tr('残り費用 ','Remaining ')+money(cost)))
}
function updateBoard(){
 if(!editing||viewing)return
 const w=boardWing(),host=$('board')
 const hash=[guide,en,selected,pencil,dir,moving,recipe,w.ox,w.oy].join()
 const dirty=hash!==boardHash
 if(dirty){
  boardHash=hash
  const nextExample=!job&&guide&&pencil<0&&moving<0?examplePlan().find(x=>!x.ok)?.i:-1
  host.innerHTML=E.range(F.SIZE).map(at=>{
   const i=E.real(w,at),c=w.cells[i]
   const ghost=!job&&guide&&pencil<0&&moving<0&&!c?guideAt(i):undefined
   const title=coord(i)+' '+(c?labelFor(c.k)+' '+F.arrows[c.dir]:ghost!==undefined?labelFor(ghost):tr('空きマス','Empty tile'))
   let content=c?(c.lv>1?'<b class="lv">Lv.'+c.lv+'</b>':'')+'<small>'+F.arrows[c.dir]+(c.k===6||c.k===17?F.arrows[(c.dir+1)%4]:'')+'</small>':ghost!==undefined?shortKind(ghost):'<span>+</span>'
   if(job){
    const extra=workspace.tile(job,c,i)
    content=job.plan.blocks.includes(i)?extra:extra+content
   }
   return button('grid:'+i,content,'',(ghost!==undefined?'suggest ':'')+(i===selected?'picked ':'')+(i===nextExample?'nextGhost':''),'aria-label="'+(job?.plan.blocks.includes(i)?coord(i)+tr(' 柱',' Column'):title)+'" title="'+title+'"')
  }).join('')
  updateBoardStatus()
 }
 if(!moved&&!dirty)return
 const sw=pitch*H/(cam.top-cam.bottom),sh=sw*Math.sin(tilt)
 for(let i=0;i<F.SIZE;i++){
  const el=host.children[i],[x,z]=center(i),[u,v]=point(x,.38,z)
  el.style.cssText='left:'+u+'px;top:'+v+'px;width:'+Math.max(14,sw-1)+'px;height:'+Math.max(13,sh-1)+'px;transform:translate(-50%,-50%) rotate('+Math.atan2(Math.sin(yaw)*Math.sin(tilt),Math.cos(yaw))+'rad)'
 }
}
function updateBoardStatus(){
 const w=boardWing()
 if(!w||!editing||viewing)return
 E.range(F.SIZE).forEach(at=>{
  const i=E.real(w,at),c=w.cells[i],e=$('board').children[at];if(!c||!e)return
  const state=F.condition(w,i)
  const issue=['turn','recipe','gap','fault'].includes(state)
  e.classList.toggle('broken',state==='fault')
  e.classList.toggle('worn',!issue&&c.wear>=70)
  e.classList.toggle('defect',!!c.part?.bad)
  e.classList.toggle('servicing',state==='service'||state==='stop')
  e.classList.toggle('issue',issue);e.classList.toggle('running',state==='run')
  e.classList.toggle('busy',state==='busy'||state==='pause')
  const label=e.querySelector('small'),arrow=(issue?'!':c.paused?'Ⅱ':'')+F.arrows[c.dir]+(c.k===6||c.k===17?F.arrows[(c.dir+1)%4]:'')
  if(label&&label.textContent!==arrow)label.textContent=arrow
  const help=coord(i)+' '+machineName(c)+' · '+stateText(w,i)
  if(e.title!==help)e.title=help
 })
}
function wingAction(type,v,n,z){
 if(type==='campus'){
  if(overview){hover=-1;home();return true}
  if(editing)switchPlant(2,false)
  hover=-1;overview=true;spin=false
  target={yaw:.209+2*PI*Math.round(yaw/(2*PI)),tilt:.718,zoom:1,x:X/2,z:0,y:1.19}
  return true
 }
 if(type==='tech'){open('tech');return true}
 if(type==='techBuy'){
  const spec=F.tech[n]
  if(!spec||level()<spec[1])return true
  if(!s.wing){chosenModel=n;open('plot');return true}
  if(plant===1)switchPlant(2,true)
  guide=false;useNewest=false;chosenModel=n;pencil=spec[0];moving=selected=-1
  if(wm.list.get('tech'))wm.handle(wm.list.get('tech'),'min')
  beginDesign();return true
 }
 const lack=()=>toast(tr('資金が足りません。第1工場の出荷を待ちましょう。','Wait for more revenue from Plant 01.'))
 if(type==='plant'){
  if(n===plant&&n===2)beginDesign()
  else switchPlant(n,false)
  return true
 }
 if(type==='acquire'){
  if(!F.acquire(s)){lack();return true}
  wing=createWing(s);guide=true;recipe=0
  switchPlant(2,true);welcomePlant()
  if(practice&&coach){
   chosenModel=pencil=-1
   updateBoard()
  }else if(chosenModel>=0){guide=false;pencil=F.tech[chosenModel][0];redraw()}
  chime();save();return true
 }
 if(plant!==2)return false
 const w=s.wing,c=w.cells[id]
 const edit=()=>{
  wing.sync();revision++;boardHash='';redraw();save()
 }
 switch(type){
 case 'blueprint':moving=-1;open('blueprint');break
 case 'stamp':
  if(!J.install(s,n)){lack();break}
  guide=false;selected=moving=pencil=-1;chosenModel=-1;beginDesign();edit();chime()
  toast(text(J.plans[n].name)+tr('　建設完了',' · Built'));break
 case 'design':if(editing)switchPlant(2,false);else beginDesign();break
 case 'build':selected=moving=-1;pencil=-1;beginDesign();break
 case 'line':open('production');break
 case 'product':open('schedule');break
 case 'mission':{
  const g=F.objective(w)
  if(g.count>=g.total){if(F.claimWing(s)){chime();toast('+'+money(g.prize));redraw();save()}}
  else open('contract')
  break}
 case 'claim2':{
  const gain=F.claimWing(s);if(gain){chime();toast('+'+money(gain));redraw();save()}break}
 case 'newest':
  if(level()<F.tech[0][1]){toast(tr('工場Lv.10で最初の新機種が解放されます','First model unlocks at factory Lv.10'));break}
  useNewest=!useNewest;chosenModel=-1;guide=false;redraw();break
 case 'retrofit':{
  if(!F.retrofit(s,n,Number(z))){lack();break}
  E.note(s,'model',w.cells[n].k);edit();arrival(n);chime();toast(machineName(w.cells[n])+tr(' を導入',' installed'));break}
 case 'pencil':if(n===7&&level()<24){toast(tr('複合組立機は工場Lv.24で解放','Pair assembler unlocks at factory Lv.24'));break}chosenModel=-1;pencil=n;guide=false;moving=selected=-1;redraw();break
 case 'guide':if(E.width(w)>11){toast(tr('拡張後は設計図を使えます','Use Blueprints on expanded floors'));break}guide=!guide;chosenModel=-1;useNewest=false;pencil=-1;selected=-1;dir=0;redraw();break
 case 'rotateTool':dir=(dir+1)%4;redraw();break
 case 'recipe':
  if(s.sold<products[n][5])toast(tr('累計出荷','Unlock at ')+products[n][5]+tr('個で解放',' shipments'))
  else{recipe=n;redraw()}
  break
 case 'selectFeed':case 'feed':{
  const j=type==='feed'?n:Number(z),i=type==='feed'?id:n
  if(s.sold<products[j][5]){toast(tr('累計出荷','Unlock at ')+products[j][5]+tr('個で解放',' shipments'));break}
  w.cells[i].recipe=j;edit();toast(coord(i)+' · '+displayPart(j));break}
 case 'grid':{
  if(!editing)break
  if(moving>=0){
   const source=moving
   if(!F.swapCells(w,moving,n)){moving=-1;redraw();break}
   const detail=wm.list.get('build')
   if(detail?.menu==='cell')detail.id=detail.id===source?n:detail.id===n?source:detail.id
   moving=-1;selected=n;edit();fx.show(n);break
  }
  if(w.cells[n]){selected=n;boardHash='';revision++;fx.show(n);break}
  const k=pencil>=0?pencil:guide?guideAt(n):undefined
  if(k===undefined){beginDesign();toast(tr('置く設備を選びましょう','Choose an equipment type'));break}
  const model=pencil<0?-1:modelFor(k),lineSeries=pencil<0?0:series
  const price=E.equipmentPrice(k,F.kinds[k][2],lineSeries)+(F.tech[model]?.[4]||0)
  if(price>s.cash){toast(labelFor(k)+tr('の設置まであと',' · Need ')+money(price-s.cash));break}
  if(!F.build(s,n,k,pencil<0?0:dir,recipe,model,lineSeries)){toast(tr('研究・解放条件を確認してください','Check technology requirements'));break}
  if(guide&&examplePlan().every(x=>x.ok)){
   guide=false;chime();toast(tr('配置完了！ 上の「稼働を見る」でラインを確認','Ready! Choose View 3D to see the line.'))
  }
  const advanced=w.cells[n].model>=0||w.cells[n].series
  if(advanced||k===3)E.note(s,'model',k)
  selected=n;edit()
  if(advanced||k===3)arrival(n)
  break}
 case 'twist':{
  const i=fx.shown
  if(i<0||!w.cells[i])break
  w.cells[i].dir=(w.cells[i].dir+n)%4;edit();fx.show(i);break}
 case 'shift':
  moving=fx.shown;fx.hide()
  if(moving>=0){selected=moving;revision++;toast(tr('移動先を選択。設備同士なら入れ替えます','Select a tile to move or swap'));redraw()}
  break
 case 'cell':inspectCell(n);break
 case 'boost':
  if(!F.improve(s,n)){toast(tr('強化にあと','Need ')+money(Math.max(0,F.cost(w.cells[n])-s.cash)));break}
  if(tilePos(n)<0)toast(coord(n)+' '+shortKind(w.cells[n].k)+'　↑ Lv.'+w.cells[n].lv)
  chime();edit();fx.flash(2,n,w.cells[n].lv-1,w.cells[n].lv);break
 case 'trackCell':trackWing(id);break
 case 'zoomCell':{
  editing=overview=false;plantBar()
  const [x,z]=center(tilePos(id));Object.assign(target,{x,z,y:.94,tilt:.486,zoom:4.1,yaw:.35+2*PI*Math.round(yaw/(2*PI))});break}
 case 'flush':
  c.part=null;c.mate=null;c.queue=[];c.upper=null;c.f=0;c.returning=false;edit();toast(tr('この設備の仕掛品を取り除きました','Station cleared'));break
 case 'halt':c.paused=!c.paused;edit();break
 case 'rotateCell':c.dir=(c.dir+1)%4;edit();break
 case 'moveCell':moving=id;beginDesign();break
 case 'stopMove':moving=-1;redraw();break
 case 'scrap':{
  const i=id
  if(F.sell(s,i)){
   selected=moving=pencil=-1;wing.sync();beginDesign();edit()
  }
  break}
 default:return false
 }
 return true
}

function capacities(){
 $('labels').replaceChildren()
 machines.forEach((m,i)=>label('machine:'+i,Math.round(rates(s)[i]*10)/10+tr('個/分','/min'),s.pos[i][0],[2.88,3.97,3.43,3.07,3.01][i]+(W<680?i%2*1.85:0),s.pos[i][1],i===bottleneck(s)?'slow':''))
}
function arrival(i){
 const obj=wing?.cache[tilePos(i)]
 if(obj&&speed&&!matchMedia('(prefers-reduced-motion:reduce)').matches){obj.arrival=s.clock+.78;obj.g.dynamic=true}
}
function welcomePlant(){
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)return
 cx=target.x-1.2;cz=target.z+1.1;ty=target.y+1.4
 zoom=.68;tilt=.62;yaw=target.yaw+.24;revision++
}
function visit(n,buy=false){
 if(n===1){switchPlant(1);return}
 if(buy?!F.expand(s,n):!F.selectSite(s,n))return
 if(wing)remove(wing.root)
 wing=createWing(s)
 guide=E.width(s.wing)===11&&!s.wing.cells.some(Boolean);chosenModel=-1;useNewest=false;recipe=0
 switchPlant(2,true)
 if(buy){welcomePlant();chime()}
 save()
}
function drawJob(){
 if(!job)return
 workspace.draw(job,pencil,dir,moving,speed)
 revision++;boardHash=''
}
function startJob(i){
 if(!J.plans[i]||!co.unlock(i))return
 const saved=job?.saved??{plant,editing,guide,pencil,dir,selected,moving,overview,target:{...target},spin}
 if(job)remove(job.render.root)
 if(wing)wing.root.visible=false
 fx.clear();$('float').replaceChildren()
 s.projects??={}
 const plan=J.plans[i],record=s.projects[i]??={stars:0}
 const state=J.create(plan,record.design)
 job={i,plan,record,state,render:createWing(state),saved,history:[]}
 editing=true;plant=2;guide=false;selected=moving=pencil=-1;dir=0
 root.classList.add('inJob','editing')
 $('board').hidden=false;$('workshop').hidden=false;$('workshop').scrollTop=0
 drawJob();home()
}
function leaveJob(list=false,write=true){
 const prev=job.saved
 remove(job.render.root);job=null
 if(wing)wing.root.visible=true
 ;({plant,editing,guide,pencil,dir,selected,moving,overview,target,spin}=prev)
 $('workshop').hidden=true;root.classList.remove('inJob')
 plantBar();redraw()
 if(list)open('projects')
 if(write)save()
}
function jobAction(type,n){
 const {state,plan,record,history}=job,w=state.wing,cur=fx.shown
 const before=J.layout(w)
 function apply(design,undo=false){
  if(!undo){history.push(before);if(history.length>60)history.shift()}
  const clean=J.create(plan,design).wing
  // Keep identical machines in the scene. Only the work in progress is reset.
  clean.cells.forEach((c,i)=>{
   const old=w.cells[i]
   if(!c||c.k!==old?.k||c.dir!==old.dir)return
   delete old.lastItem;delete old.mate;delete old.returning
   clean.cells[i]=Object.assign(old,c)
  })
  state.wing=clean;state.clock=0
  job.render.sync();job.result=null;record.design=design
  drawJob();save()
 }
 switch(type){
 case 'exitJob':leaveJob();return
 case 'jobList':leaveJob(true);return
 case 'project':startJob(n);return
 case 'jobPause':case 'pause':setSpeed(speed?0:1);drawJob();return
 case 'hint':job.hint=!job.hint;break
 case 'tool':pencil=n;selected=moving=-1;break
 case 'rotateTool':case 'toolDir':dir=(dir+1)%4;break
 case 'jobUndo':if(history.length){moving=selected=-1;apply(history.pop(),true)}return
 case 'jobReset':moving=selected=pencil=-1;dir=0;apply(plan.start);return
 case 'shift':moving=cur;fx.hide();break
 case 'erase':
  if(cur<0||w.cells[cur]?.fixed)return
  w.cells[cur]=null;fx.hide();selected=-1;apply(J.layout(w));return
 case 'twist':
  if(cur<0||w.cells[cur]?.fixed)return
  w.cells[cur].dir=(w.cells[cur].dir+n)%4;apply(J.layout(w));fx.show(cur,true);return
 case 'grid':{
  const c=w.cells[n]
  if(plan.blocks.includes(n)){toast(tr('柱の位置には設置できません','Structural column'));return}
  if(c?.fixed){
   toast(coord(n)+' · '+(c.k===0?tr('固定供給','Fixed feed'):tr('固定出荷','Fixed dock'))+' '+(c.accept===null&&c.k===5?tr('混載','Mixed'):displayPart(c.accept??c.recipe))+' '+F.arrows[c.dir])
   return
  }
  if(moving>=0){
   if(!F.swapCells(w,moving,n)){moving=-1;drawJob();return}
   moving=-1;selected=n;apply(J.layout(w));fx.show(n,true);return
  }
  if(c){selected=n;revision++;fx.show(n,true);return}
  if(pencil<0){toast(tr('設置する設備を選んでください','Choose a tool'));return}
  if(J.power(w)+J.load[pencil]>plan.budget){toast(tr('契約電力を超えています。不要な設備を撤去しましょう。','Over budget. Remove unused stations.'));return}
  w.cells[n]=J.cell(pencil,dir);selected=n
  apply(J.layout(w));return}
 case 'trial':{
  const t=job.result=J.trial(plan,before)
  if(t.score){
   const beforeStars=record.stars
   if(t.score>beforeStars||t.score===beforeStars&&t.time<record.time){
    record.stars=t.score;record.time=t.time;record.cost=t.cost;record.best=before
   }
   t.bonus=(record.stars-beforeStars)*(2500+job.i*500)
   s.award+=t.bonus;E.income(s,t.bonus);if(t.bonus){s.biz.rp+=(record.stars-beforeStars)*2;E.note(s,'award',job.i+1,record.stars)}chime();save()
  }
  break}
 case 'best':if(record.best){selected=moving=-1;apply(record.best)}return
 default:return
 }
 drawJob()
}

function remaining(){
 const w=s.wing
 return F.starter.map((k,j)=>{
  const i=E.width(w)*2+j+1,c=w.cells[i]
  return c?.k===k&&!c.paused&&!c.dir&&!c.recipe?-1:i
 }).filter(i=>i>=0)
}
function practiceReady(a,previous){
 if(a==='plant:2')return !!s.wing||wm.list.get('build')?.menu==='plot'
 if(a==='acquire')return !!s.wing
 if(a==='grid:23')return previous!=='grid:23'?!!s.wing?.cells[23]:fx.shown===23
 if(a==='finishLine')return s.wing&&!remaining().length
 if(a==='design')return !editing
 return true
}
function beginControls(fromWorkshop=false){
 if(O.opening(s))return
 const remember=()=>{try{localStorage.setItem(introKey,'true')}catch{}}
 const more=()=>tutorial({tr,host:$('coach'),button,remaining,ready:practiceReady})
 if(!showIntro(practice,restart||fromWorkshop,read(introKey)))return
 coach=controls({tr,host:$('coach'),button,get:()=>s,practice,money,text,
  spotlight:on=>fx.spotlight(on?text(machines[2])+' Lv.'+s.level[2]:''),
  finish(skip){
   coach=null;wm.fit()
   if(practice){
    if(!skip)remember()
    if(!job){
     if(s.wing&&editing)updateBoard()
     coach=more()
    }
   }
  }
 })
 if(!practice)remember()
}
function command(a){
 if(O.opening(s)&&!['pause','title','sound','light','home','turn','plus','minus'].includes(a)){
  if(!speed){toast(tr('「再開」で作業に戻れます','Resume to keep working'));return}
  const [key,k]=a.split(':')
  if(key==='install'&&O.install(s,+k)){
   refreshLine();home();chime()
   toast(+k===3&&s.foundry.bought.length===3?tr('品質奨励金 ＋¥440','Quality premium +¥440'):tr('設備を導入しました！','Equipment installed!'))
  }else if(key==='craft'&&O.startWork(s)||key==='helpHand'&&O.assist(s)){
   tone(470,.08,.045);save()
  }
  revision++;updateHud();return
 }
 if(a==='journal'){open('journal');return}
 if(drill&&!['title','repair','diagnose','temp','drill','pause','speed','ack','sound','light','home','turn','plus','minus','close'].includes(a.split(':')[0])){
  open('repair');return
 }
 if(a==='title'){
  if(!practice&&!save(true))return
  returning=true;location.reload();return
 }
 if(practice&&a==='finishLine'&&s.wing){
  if(job)leaveJob()
  if(district)leavePark()
  if(plant!==2)switchPlant(2,true)
  const w=s.wing
  E.pan(w,0,0)
  for(const i of remaining()){
   if(w.cells[i])F.sell(s,i)
   const k=F.starter[i%E.width(w)-1],cost=F.kinds[k][2]
   if(cost>s.cash){s.cash+=cost;s.award+=cost}
   F.build(s,i,k)
  }
  fx.hide();selected=moving=pencil=-1;guide=false;boardHash='';wing.sync();beginDesign();redraw();chime()
  return
 }
 if(a==='nextTip'){
  if(fx.shown>=0){fx.hide();selected=-1;boardHash=''}
  if(practice&&s.wing&&plant===2&&editing&&E.width(s.wing)===11&&remaining().length){
   moving=pencil=-1;recipe=dir=0;guide=true;redraw();updateBoard()
  }
  return
 }
 const [type,v,z]=a.split(':'),n=Number(v)
 if(type==='continue'){$('victory').hidden=true;return}
 if(type==='dismiss'){fx.hide();selected=-1;revision++;return}
 if(!['twist','shift','erase'].includes(type))fx.hide()
 const lack=()=>toast(tr('資金が足りません。出荷を続けましょう。','Keep shipping to earn more funds.'))
 if(job){jobAction(type,n);return}
 if(operations(type,v,n,z))return
 if(type==='projects'||type==='company'){open(type);return}
 if(type==='royal'){if(F.beginRoyal(s)){chime();redraw();save()}return}
 if(type==='visit'||type==='expand'){visit(n,type==='expand');return}
 if(type==='project'){startJob(n);return}
 if(wingAction(type,v,n,z))return
 switch(type){
 case 'home':home();break
 case 'turn':target.yaw+=PI/4;break
 case 'plus':setZoom(target.zoom*1.32);break
 case 'minus':setZoom(target.zoom/1.32);break
 case 'speed':setSpeed(n);break
 case 'pause':setSpeed(speed?0:resume);break
 case 'sound':
  if(cfg.sound||cfg.music){cfg.sound=0;cfg.music=0}else{cfg.sound=55;cfg.music=30;enableAudio();tone(700)}
  prefs();hud();if(menu==='settings')drawPanel();break
 case 'follow':follow();break
 case 'camera':view();break
 case 'lang':changeLang(v);break
 case 'light':toggleLight();break
 case 'lighting':case 'quality':case 'theme':
  cfg[type]=v;prefs();if(type==='quality')resize();hud();drawPanel();revision++;break
 case 'focus':focus(id);break
 case 'cancel':cancelPlace();wm.arrange();break
 case 'close':if(placing)cancelPlace();else closeTool(win);break
 case 'mission':{let g=goals[s.mission];if(g&&g[4](s)>=g[2])reward();else open('mission');break}
 case 'award':reward();break
 case 'machine':open('detail',n);break
 case 'aux':open('extra',n);break
 case 'quick':case 'upgrade':{
  const idx=type==='quick'?n:id
  if(!buyUpgrade(s,idx))return toast(s.level[idx]>=5?tr('最大レベルです','Already at max'):tr('強化にあと','Need ')+money(upgrade(s,idx)-s.cash))
  refreshLine();chime();redraw();fx.flash(1,idx,s.level[idx]-1,s.level[idx]);break}
 case 'compare':{
  home()
  if($('labels').children.length){$('labels').replaceChildren();break}
  capacities()
  break}
 case 'align':
  if(s.links.some((q,i)=>q.length>1+Math.floor((layouts[i+1][0]-layouts[i][0]-[1.52,1.83,1.75,1.46][i])/.77)))return toast(tr('搬送待ちが減ってから再度お試しください','Wait until the queues clear'))
  s.pos=layouts.map(p=>[...p]);refreshLine();home();redraw();break
 case 'moveStart':startPlace('machine',id);break
 case 'move':
  if(!placing)return
  if(!relocate(s,placing.i,n,+z))return toast(tr('製品が滞留中です。別の区画を選択してください。','Queue too long. Choose another bay.'))
  refreshLine();cancelPlace();redraw();chime();break
 case 'buy':
  if(s.cash<addons[n][2])return lack()
  startPlace('extra',n);break
 case 'relocate':startPlace('extra',s.extra[id],id);break
 case 'place':
  if(!placing)return
  if(place(s,placing.i,n,placing.from)){
   toast(text(addons[placing.i])+' · '+tr('設置完了','Installed'));chime();refreshLine();cancelPlace();open('build');redraw()
  }break
 case 'remove':{
  const back=addons[s.extra[id]][2]*.8;s.extra[id]=-1;s.cash+=back;s.invest-=back;refreshLine();open('build');redraw();break}
 case 'afterOrder':case 'switchNow':case 'product':
  if(!v)open('product')
  else if(s.sold<products[n][5])toast(tr('あと'+(products[n][5]-s.sold)+'個の出荷で解放','Ship '+(products[n][5]-s.sold)+' more to unlock'))
  else if(type==='product'&&n!==s.item&&promised(s)){open('product',n+1);panel.scrollTop=0}
  else if(changeItem(s,n,type==='afterOrder')){
   if(type!=='product')open('product')
   save();redraw();toast(text(products[n])+' · '+(s.nextItem!=null?tr('切替を予約','Scheduled'):tr('製造中','Active')))
  }
  break
 case 'confirmReset':
  wm.reset();selectWindow(null);if(wing)remove(wing.root);wing=null;plant=cfg.plant=1;editing=false;selected=moving=pencil=-1;guide=false;recipe=dir=0;chosenModel=-1;useNewest=false
  s=O.startCompany(fresh());E.activate(s);tagParts(s);refreshLine();save();home();hud();setSpeed(1);break
 case 'save':save(true);break
 case 'reset':case 'build':case 'line':case 'finance':case 'help':case 'settings':
  open(type);break
 }
}
document.addEventListener('click',e=>{
 const el=e.target.closest('.win')
 if(el)selectWindow(wm.list.get(el.dataset.key))
 const control=e.target.closest('[data-win]')
 if(control&&win){
  fx.hide()
  if(control.dataset.win==='close')closeTool(win)
  else{wm.handle(win,control.dataset.win);restoreTop()}
  coach?.draw?.()
  return
 }
 const b=e.target.closest('[data-a]');if(!b){fx.hide();return}
 enableAudio();tone(540,.052,.041,'triangle')
 const a=b.dataset.a,oldLevel=s.level[2],active=coach
 if(['introDone','introSkip','introPreview'].includes(a)){active?.after(a,oldLevel);return}
 command(a)
 if(a==='title')return
 if(active?.end&&(plant!==1||job||district||viewing)){
  if(practice&&s.wing){active.end(true);return}
  if(!practice){active.end(true);return}
 }
 active?.after(a,oldLevel)
})
$('windows').addEventListener('change',e=>{
 if(e.target.dataset.receive!=null){s.wing.cells[+e.target.dataset.receive].sku=Number(e.target.value);save()}
})
$('windows').addEventListener('input',e=>{
 if(!e.target.dataset.volume)return
 cfg[e.target.dataset.volume]=Number(e.target.value);prefs();enableAudio();tone(530,.08);hud()
})
document.addEventListener('keydown',e=>{
 if(e.target.tagName==='SELECT'||e.target.tagName==='INPUT'||e.ctrlKey||e.altKey||e.metaKey)return
 if(e.key==='Escape'&&coach?.end&&!practice){coach.end(true);return}
 if(district){if(e.key==='Escape')leavePark();if(e.code==='Space')command('pause');return}
 if(editing&&!job&&E.width(s.wing)>11&&['ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(e.key)){
  e.preventDefault();const w=s.wing;positionFloor(w,w.ox+Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft'),w.oy+Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp'));return
 }
 if(e.code==='Space'&&!(e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))){e.preventDefault();if(!e.repeat)command('pause')}
 if(e.key==='Escape'){if(!$('victory').hidden){command('continue');return}if(fx.shown>=0){command('dismiss');return}if(job){if(moving>=0)command('tool:-1');else leaveJob();return}if(viewing)view();else if(placing)cancelPlace();else if(moving>=0){moving=-1;redraw()}else if(win)command('close')}
 if(e.key.toLowerCase()==='r'&&editing&&!viewing)command(fx.shown>=0?'twist:'+(e.shiftKey?3:1):'rotateTool')
 if(!job&&!drill&&!O.opening(s)&&e.key.toLowerCase()==='h')view()
 if(editing&&!viewing)return
 if(e.key.toLowerCase()==='q')target.yaw-=PI/8
 if(e.key.toLowerCase()==='e')target.yaw+=PI/8
 if(e.key==='+'||e.key==='=')command('plus')
 if(e.key==='-')command('minus')
 if(e.key==='0'&&!following)home()
})
function worldVictory(){
 const card=$('victory')
 card.hidden=false
 card.innerHTML='<div><em>GLOBAL ENTERPRISE　/　02</em><h2>'+tr('世界企業に到達！','Global enterprise!')+'</h2><p>'+tr('10棟の工場が世界の取引先へ。初めての出荷から、ここまで成長しました。','Your ten factories now serve customers worldwide.')+'</p><strong>'+money(E.worth(s))+'　★ '+F.stars(s)+' / 300</strong><p>'+tr('海外契約 ','Exports ')+s.biz.exports+tr('件　累計出荷 ','　Shipments ')+num(s.sold)+'</p>'+button('continue',tr('実績コンプリートを目指す','Continue for trophies'),'','primary')+'</div>'
 s.biz.celebrated=true;chime();save()
}
function victory(){
 const card=$('victory')
 card.hidden=false
 card.innerHTML='<div><em>FACTORY TYCOON</em><h2>'+tr('称号獲得　工場王','Factory Tycoon')+'</h2><p>'+tr('全5棟が稼働し、4工場が納期内に出荷を完了しました。','Five plants, four quotas fulfilled on time.')+'</p><strong>'+money(s.royal.assets)+'　★ '+F.stars(s)+' / 300</strong><p>'+tr('納品タイム ','Delivery ')+s.royal.time.toFixed(1)+'s</p>'+button('continue',tr('工場経営を続ける','Keep building'),'','primary')+'</div>'
}
function event(type,gain,kind,cell){
 if(type==='press'){tone(82,.19,.13,'triangle');tone(158,.107,.045,'triangle',.07);return}
 if(!job&&!district&&!viewing&&!placing&&(cell===undefined||tilePos(cell)>=0)&&(overview||(plant===1)===(cell===undefined))){
  const [x,z]=cell===undefined?s.pos[4]:center(tilePos(cell)),[u,v]=point(x,cell===undefined?2.86:1.53,z)
  const el=document.createElement('span');el.textContent='+'+money(gain)
  el.style.left=u+'px';el.style.top=v+'px';$('float').append(el);el.onanimationend=()=>el.remove()
 }
 tone(878,.21,.04);tone(1174,.26,.045,'sine',.079)
 if(!O.opening(s)&&products.some(a=>a[5]===s.sold)){chime();toast(tr('新製品を解放！','New product unlocked!'));redraw()}
}
let last=0,lastUI=0,elapsed=0,lastSave=0
function loop(now){
 requestAnimationFrame(loop)
 if(document.hidden)return
 const gap=cfg.quality==='eco'?1000/24:ren.cpu||matchMedia('(pointer:coarse)').matches?1000/30:1000/60
 if(now-last<gap-.7)return
 if(last&&cfg.quality==='auto'&&renderScale>.61){
  slowFrames=now-last>67?slowFrames+1:Math.max(0,slowFrames-1)
  if(slowFrames===12){renderScale=Math.max(.6,renderScale*.82);slowFrames=0;resize()}
 }
 const dt=last?Math.min(.9,(now-last)/1000):.016;last=now
 camera(dt)
 if((speed||moved||lastUI===0||revision!==loop.rev)){
  if(coach?.end)s.biz.team.next=Math.max(s.biz.team.next,Math.floor(s.clock)+70)
  elapsed+=dt*speed
  const wasWon=s.royal?.won,wasOpening=O.opening(s),pendingItem=s.nextItem
  while(elapsed>=1/60){
   tick(s,1/60,event)
   if(job){job.state.clock+=1/60;F.simulate(job.state,1/60,()=>0)}
   elapsed-=1/60
  }
  if(pendingItem!=null&&s.nextItem==null){
   toast(text(products[s.item])+tr('に自動で切り替えました',' · Switched automatically'));save()
  }
  if(wasOpening&&!O.opening(s)){
   hud();home();save();chime();beginControls(true)
   toast(tr('自動出荷に成功！ 定期契約金 ＋¥2,500','First automatic shipment! +¥2,500'))
  }
  if(!wasWon&&s.royal&&!s.royal.won&&s.clock-s.royal.start>=F.royalTime&&!s.royal.expired){
   s.royal.expired=true;toast(tr('最終受注は時間切れです。「工場群」から再挑戦できます。','Order expired. Retry in Plants.'));save()
  }
  if(!wasWon&&s.royal?.won){
   if(job)leaveJob()
   if(viewing)view()
   if(district)leavePark();E.note(s,'crown',s.royal.assets);save();open('company');chime();victory()
  }
  const d=brightness()
  $('sky').style.opacity=String(1-d)
  yard.update(s.clock,yaw,d);line.update();staff(s.wing?{...s,sold:s.sold-F.totalVolume(s)}:s);updateLabels()
  const sel=plant===2||overview?-1:menu==='detail'?id:menu==='extra'?id+5:!viewing&&!placing?hover:-1
  if(job){job.render.update(yaw,selected);updateBoard()}else if(wing){
   wing.update(yaw,plant===2&&!viewing&&!overview?(selected>=0?selected:hover):-1)
   if(wing.root.userData.landed){revision++;wing.root.userData.landed=false}
   updateBoard()
  }
  sceneRepairs()
  if(district){pins();for(const g of parkPrev.groups)g.visible=false}
  if(following)trackPart()
  fx.update()
  shine(s,cam,yaw,d,sel<0?null:sel>=5?[slots[sel-5],-3,5]:[...s.pos[sel],sel])
  scene.updateMatrixWorld()
  ren.render(cam,d,revision);loop.rev=revision;melody()
 }
 if(now-lastUI>145||!lastUI){
  if(!O.opening(s))E.certify(s)
  if(s.foundry?.finished&&!job&&!viewing&&!coach){
   const pages=memories(s).filter(Boolean).length
   if(pages>s.foundry.letters){
    s.foundry.letters=pages;chime()
    toast(tr('「工場群」に森さんとの新しい思い出が届きました','A new memory is available in Plants'))
   }
  }
  if(s.biz.global&&!s.biz.celebrated&&!job&&!viewing&&$('victory').hidden)worldVictory()
  if(!O.opening(s)&&seenEvent!==s.biz.sequence&&!job&&!viewing){
   const evt=s.biz.chronicle[0]
   seenEvent=s.biz.sequence
   if(!practice&&!coach&&evt&&!['global','delivery','late','fault','accept'].includes(evt[1])&&$('message').hidden)tell(evt)
  }
  updateHud();if(!job)refreshPanels()
  if(editing)updateBoardStatus()
  if(framed&&cfg.theme==='auto')root.classList.toggle('dark',isDark())
  lastUI=now
 }
 if(now-lastSave>15000){save();lastSave=now}
 if(!$('start').hidden){
  $('start').hidden=true
  $('hud').inert=false
  if(drill)open('repair');else beginControls()
  save()
 }
}
addEventListener('resize',resize)
addEventListener('pagehide',()=>save())
document.addEventListener('visibilitychange',()=>{if(document.hidden)save();else{
 const current=practice?null:read(key)
 if(valid(current)&&(current.savedAt||0)>stamp){
  if(district)leavePark();if(job)leaveJob(false,false);if(viewing)view();wm.reset();selectWindow(null);cancelPlace();s=current;stamp=s.savedAt;showing=null;E.activate(s);tagParts(s);remove(line.root);line=buildLine(s)
  coach?.end?.(true)
  hud()
  if(wing)remove(wing.root);wing=s.wing?createWing(s):null;switchPlant(wing&&s.activePlant===2?2:1,false);resumeWork()
 }
 last=0;revision++
}})
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();save()})
canvas.addEventListener('webglcontextrestored',()=>location.reload())
const resumable=new Set(['build','line','product','finance','production','layout','schedule','contract','blueprint','floor','range','hq','repair','orders','company','projects','tech'])
function resumeWork(){
 const work=s.work
 if(!work||practice||O.opening(s))return
 editing=plant===2&&!!work.editing
 guide=!!work.guide&&E.width(s.wing)===11
 plantBar()
 for(const [menu,id,scroll] of work.panels||[]){
  if(!resumable.has(menu))continue
  if(['production','layout','schedule','contract','blueprint','floor','range'].includes(menu)&&plant!==2)continue
  if(menu==='hq'&&id===3)open('orders',E.currentOrders(s).length?1:0);else open(menu,id)
  panel.scrollTop=scroll
 }
 if(editing&&!wm.list.has('build'))open('layout')
 if(Number.isInteger(work.job))startJob(work.job)
}
hud();resize();resumeWork();home(true);requestAnimationFrame(loop)

