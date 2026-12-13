// Anchor feedback to the projected machine. No camera, window or focus changes.
import {coord,arrows} from './factory.js'
export function feedback({tr,anchor,point,cell,coord}){
 const quick=document.getElementById('quickMenu'),marks=document.getElementById('marks')
 let shown=-1,hover=null,guide=null
 const flashes=new Map()
 function hide(){shown=-1;quick.hidden=true}
 function locate(){
  const el=anchor(shown)
  if(!el||!cell(shown))return hide()
  const {left,right,top,bottom}=el.getBoundingClientRect(),w=quick.offsetWidth,h=quick.offsetHeight
  const y0=document.getElementById('plants').getBoundingClientRect().bottom+2
  const y1=innerHeight-6
  const x=Math.max(5,Math.min(innerWidth-5-w,(left+right-w)/2))
  const under=top-h-6<y0
  const y=Math.max(y0,Math.min(y1-h,under?bottom+5:top-h-5))
  Object.assign(quick.style,{left:x+'px',top:y+'px'})
  quick.style.setProperty('--pin',Math.max(14,Math.min(w-14,(left+right)/2-x))+'px')
  quick.classList.toggle('under',under)
 }
 function show(i,project=false){
  const c=cell(i)
  if(!c)return hide()
  shown=i
  const item=(a,name,title=name)=>'<button data-a="'+a+'" title="'+title+'" aria-label="'+title+'">'+name+'</button>'
  quick.innerHTML='<b>'+coord(i)+' '+arrows[c.dir]+'</b>'+item('shift',tr('移動','Move'))+
   item('twist:3','↶',tr('左回転','Rotate left'))+item('twist:1','↷',tr('右回転','Rotate right'))+
   (project?item('erase',tr('撤去','Remove')):item('cell:'+i,tr('詳細','Details')))+item('dismiss','×',tr('閉じる','Close'))
  quick.hidden=false;locate()
 }
 function update(){
  if(shown>=0)locate()
  for(const {el,index,plant} of flashes.values())place(el,plant,index)
  if(hover)place(hover.el,hover.plant,hover.index)
  if(guide){
   if(flashes.has('1-2')||hover?.plant===1&&hover.index===2)guide.el.hidden=true
   else place(guide.el,1,2)
  }
 }
 function place(el,plant,index){
  const a=point(plant,index)
  if(!a){el.hidden=true;return}
  const [x,y,size]=a
  el.hidden=false
  el.style.cssText='left:'+x+'px;top:'+y+'px;--size:'+size+'px'
 }
 function mark(plant,index,label,flash){
  const el=document.createElement('div')
  el.className=flash?'burst':'link'
  const b=document.createElement('b');b.textContent=label;el.append(b);marks.append(el)
  place(el,plant,index)
  return {el,index,plant}
 }
 function spotlight(label){
  guide?.el.remove();guide=null
  if(label){
   guide=mark(1,2,label,false)
   guide.el.classList.add('spotlight');update()
  }
 }
 function clearHover(){hover?.el.remove();hover=null}
 function clear(){
  hide();clearHover();spotlight('')
  for(const m of flashes.values())m.el.remove()
  flashes.clear()
 }
 function flash(plant,index,before,after){
  clearHover()
  const key=plant+'-'+index
  flashes.get(key)?.el.remove()
  const action=plant===2?'boost':'quick'
  const row=document.querySelector('.machineRow [data-a="'+action+':'+index+'"]')?.closest('.machineRow')
  row?.classList.add('upgraded')
  const m=mark(plant,index,(plant===2?coord(index)+'  ':'')+'Lv.'+before+' → '+after,true)
  flashes.set(key,m)
  setTimeout(()=>{m.el.remove();if(flashes.get(key)===m){flashes.delete(key);row?.classList.remove('upgraded')}},2400)
 }
 const host=document.getElementById('windows')
 host.addEventListener('pointerover',e=>{
  const row=e.target.closest('.machineRow')
  if(!row||row.contains(e.relatedTarget))return
  const [cmd,id]=row.querySelector('[data-a]').dataset.a.split(':')
  const plant=cmd==='cell'?2:1,index=Number(id)
  clearHover()
  if(!flashes.has(plant+'-'+index))hover=mark(plant,index,plant===2?coord(index):row.querySelector('span').firstChild.textContent,false)
 })
 host.addEventListener('pointerout',e=>{
  const row=e.target.closest('.machineRow')
  if(row&&!row.contains(e.relatedTarget))clearHover()
 })
 return {update,show,hide,flash,clear,clearHover,spotlight,get shown(){return shown}}
}
