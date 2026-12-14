// Each dock tool owns its scroll area, screen position and lifetime.
export function windowManager(host,{tr,icon,prefs,config,changed}){
 const list=new Map()
 let top=10,drag=null
 const key=m=>({detail:'line',extra:'build',reset:'settings',plot:'build',blueprint:'build',range:'build',floor:'build',layout:'build',cell:'build',production:'line',schedule:'product',contract:'mission'}[m]||m)
 const button=(command,name,art)=>'<button data-win="'+command+'" title="'+name+'" aria-label="'+name+'">'+art+'</button>'
 const sides='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16m6-16v16"/></svg>'
 const pos=()=>config().windowPos??={}
 const clamp=n=>Math.max(0,Math.min(1,n))
 const active=()=>[...list.values()].filter(w=>!w.mini).sort((a,b)=>b.z-a.z)
 function raise(w){
  w.z=++top;w.el.style.zIndex=top
 }
 function arrange(){
  const width=innerWidth,h=innerHeight,small=width<650&&h>460
  const training=small&&document.getElementById('coach').classList.contains('intro')
  const bar=document.getElementById('bar').offsetHeight
  const dock=document.getElementById('dock')
  const bottom=dock.offsetHeight?dock.getBoundingClientRect().top-10:h-12
  const strip=document.getElementById('plants')
  const under=Math.max(bar+10,strip.getBoundingClientRect().bottom+8)
  const edge=width<720?8:15
  let miniX=edge
  const header=[...list.values()].some(w=>w.mini)?40:0
  const ceiling=under+header
  const maxH=Math.max(100,bottom-ceiling)
  const tall=small&&document.getElementById('game').classList.contains('drill')?Math.min(maxH,h*.72):training?Math.min(h*.40,Math.max(122,maxH-246)):small?Math.min(h*.43,maxH):maxH
  const cardW=Math.min(width-edge*2,small?360:width<940?Math.max(245,width*.36):Math.min(335,Math.max(278,width*.281)))
  const minimum=width<600?106:153
  const num=[...list.values()].filter(w=>w.mini).length
  host.classList.toggle('compact',small)
  for(const w of list.values()){
   const {el,p,mini}=w
   el.classList.toggle('mini',mini)
   const sw=mini?Math.min(minimum,(width-2*edge)/num-4):cardW
   el.style.width=sw+'px'
   el.style.maxHeight=tall+'px'
   w.dx=Math.max(0,width-sw-edge*2);w.dy=Math.max(0,bottom-ceiling-el.offsetHeight)
   const x=mini?miniX:edge+w.dx*p.x
   const y=mini?under:ceiling+w.dy*(training||small&&!p.moved?1:p.y)
   el.style.left=x+'px';el.style.top=y+'px'
   if(mini)miniX+=sw+4
  }
  changed()
 }
 function reveal(w){
  raise(w);w.mini=false
  // Narrow screens park other tools in the tab strip, preserving their state.
  const others=active().filter(a=>a!==w)
  if(innerWidth<940)others.forEach(a=>a.mini=true)
  else{
   for(const a of others)if((a.p.x<.5)===(w.p.x<.5)){
    if(!others.some(b=>(b.p.x<.5)!==(w.p.x<.5)))a.p={x:1-Math.round(w.p.x),y:a.p.y}
    else a.mini=true
   }
  }
  arrange()
 }
 function open(menu,id=0){
  let k=key(menu),w=list.get(k)
  if(!w){
   const el=document.createElement('section')
   el.className='win';el.dataset.key=k
   el.innerHTML='<div class="head"></div><div class="contents"></div>'
   host.append(el)
   const x=active()[0]?.p.x>=.5?0:1
   w={el,k,body:el.lastChild,head:el.firstChild,p:{...pos()[k]||{x,y:0}},z:0}
   list.set(k,w)
   el.addEventListener('pointerdown',e=>{
    raise(w)
    if(e.target.closest('button')||w.mini||!w.head.contains(e.target)||e.button!==0)return
    drag={win:w,id:e.pointerId,x:e.clientX,y:e.clientY,x0:w.p.x,y0:parseFloat(el.style.top)}
    w.head.setPointerCapture(e.pointerId)
   })
   w.head.onpointermove=e=>{
    if(drag?.id!==e.pointerId||drag.win!==w)return
    const moveY=e.clientY-drag.y
    const y0=el.offsetTop-w.dy*(host.classList.contains('compact')&&!w.p.moved?1:w.p.y)
    w.p={x:w.dx?clamp(drag.x0+(e.clientX-drag.x)/w.dx):0,y:w.dy?clamp((drag.y0+moveY-y0)/w.dy):0,moved:true}
    arrange()
   }
   w.head.onlostpointercapture=()=>{if(drag?.win===w){drag=null;remember(w)}}
  }
  if(w.menu!==menu||w.id!==id)w.body.scrollTop=0
  w.menu=menu;w.id=id
  reveal(w)
  return w
 }
 function remember(w){pos()[w.k]={...w.p};prefs()}
 function title(w,name){
  const controls=button('side',tr('左右を入れ替え','Switch sides'),sides)+button('min',tr('最小化','Minimize'),icon('minus'))+button('close',tr('閉じる','Close'),icon('close'))
  const html='<span title="'+tr('ドラッグで移動','Drag to move')+'">'+name+'</span>'+controls+button('show',tr('再表示','Restore'),name)
  if(w.title!==html){w.head.innerHTML=html;w.title=html;w.el.setAttribute('aria-label',name)}
 }
 function close(w){
  if(!w)return
  if(drag?.win===w)drag=null
  w.el.remove();list.delete(w.k)
  arrange()
 }
 function handle(w,action){
  if(action==='close')return close(w)
  if(action==='min'){w.mini=true;arrange();return}
  if(action==='side'){
   const side=w.p.x<.5?1:0
   for(const a of active())if(a!==w&&Math.round(a.p.x)===side){a.p.x=1-side;remember(a)}
   w.p.x=side;remember(w)
  }
  reveal(w)
 }
 function fit(){
  if(innerWidth<940)active().slice(1).forEach(w=>w.mini=true)
  arrange()
 }
 function margins(){
  const sides=[0,0]
  if(innerWidth<650&&innerHeight>460)return sides
  for(const w of active()){
   const side=+(w.p.x>=.5)
   const edge=side?innerWidth-w.el.offsetLeft:w.el.offsetLeft+w.el.offsetWidth
   sides[side]=Math.max(sides[side],Math.min(edge+5,innerWidth*.40))
  }
  return sides
 }
 return {list,key,active,arrange,open,close,title,handle,fit,margins,reset(){for(const w of [...list.values()])close(w)}}
}
