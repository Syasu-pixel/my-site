"use strict";
// These IDs are the same data-do keys on the workshop buttons. The dialog
// intercepts taps so looking around can never spend an action or open a save.
const workshopSteps = [
  ['goal', ['今月の目標','Monthly goal'],
   ['月末の仕事に必要な力を確認しよう。','Compare your stats with the targets for this month’s job.']],
  ['learn', ['研修','Train'],
   ['伸ばす力を選ぼう。「好調」なら効果アップ！','Pick a stat to improve. Look for a bonus.']],
  ['work', ['現場','Jobs'],
   ['町の依頼で経験値とコインを獲得。実技の練習もできるよ。','Earn XP and coins from jobs, or practice for free.']],
  ['rest', ['休む','Rest'],
   ['体力が減ったらひと休み。工房なら無料だよ。','Low on energy? Rest at the workshop for free.']],
  ['skill', ['スキル','Skills'],
   ['レベルアップで得たSPで、仕事に役立つスキルを覚えよう。','Spend SP from leveling up to learn new skills.']],
  ['shop', ['売店','Shop'],
   ['コインで装備を買って能力アップ。ドリンクは体力回復に。','Buy gear to boost stats or drinks for energy.']],
  ['diary', ['手帳','Journal'],
   ['「結末」で大会の結果や見つけた進路を振り返ろう。','Open Endings to review cup results and career paths.']],
  ['slots', ['セーブ・ロード','Save & load'],
   ['選ぶ前に10枠のどれかに保存。戻っても結末や称号は残るよ。','Save in 10 slots. Loading keeps endings and titles.']],
  ['settings', ['設定・遊び方','Settings & Help'],
   ['ここからガイドを見直せるよ。まずは「今月の目標」へ！','Replay this guide here. Try Monthly goal first!']]
];

// The highlighted target is measured after scrolling, including the icon
// that protrudes above an action button. Keep the guide inside the game frame.
function tourLayout(view, focus, card, room) {
 const {width:w,height:h}=view;
 const limit=(x,min,max)=>Math.max(min,Math.min(max,x));
 const margin=Math.min(12, Math.floor(w*.028));
 const midX=(focus.left+focus.right)/2,lowerRow=focus.row===2;
 const size=lowerRow?Math.min(36,focus.width*.35):limit(Math.min(w*.11,h*.095),25,58);
 const useSide=focus.key==='goal' && focus.left-card.width>=size+margin+10;
 const pointUp=focus.key==='settings'||focus.key==='slots';
 const air=size+13;
 let handX=midX,handY=focus.top-size-6,angle=180;
 let left=margin,right=w-margin;
 // Begin with the free area between the two button rows. If the viewport
 // is cramped, move the glove to a corner before reducing panel height.
 let low=room.top+6, high=room.actions-7;
 if(useSide){
   right=focus.left-size-11;
   handX=focus.left-size*.64-6;handY=(focus.top+focus.bottom-size)/2;angle=90;
 }else{
   if(room.right>=card.width+margin*2)right=room.right-margin;
   if(pointUp){
     handY=focus.bottom+6;angle=0;
     low=Math.max(low,focus.bottom+air);
     if(high-low<card.height){
       low=focus.bottom+9;handX=focus.left-size*.64-6;
       handY=(focus.top+focus.bottom-size)/2;angle=90;
     }
   }else if(lowerRow){
     handX=focus.left+size*.43;handY=focus.top+1;angle=58;
   }else{
     high=Math.min(high,focus.top-air);
     if(high-low<card.height){
       // The tip points inward, clear of the label and its action icon.
       const isGoal=focus.key==='goal';
       handX=isGoal?focus.right-size*.5:focus.left+size*.43;
       angle=isGoal?-65:58;
       handY=focus.top+1;high=focus.top-8;
     }
   }
 }
 if(room.bottom-8-low>=card.height)high=Math.min(high,room.bottom-8);
 if(high-low<card.height){
   // Extra space around an unusually tall font is taken from blank margins first.
   low=Math.max(pointUp?focus.bottom+7:margin,Math.min(low,high-card.height));
 }
 if(high-low<card.height&&pointUp)high=h-margin;
 const available=Math.max(0,high-low);
 const x=useSide?right-card.width:limit((w-card.width)/2,left,right-card.width);
 const y=useSide?limit((focus.top+focus.bottom-card.height)/2,low,high-card.height):
   pointUp?low:Math.max(low,high-card.height);
 return {x,y,maxHeight:available,pointerX:limit(handX-size*.42,1,w-size*.84-1),
         pointerY:limit(handY,0,h-size),angle,size};
}
const workshopTour=(()=>{
 let step=0,previousY=0,roomScroll=0,frame=0,observer=null;
 const $tour=key=>document.querySelector('#tour'+(key?'-'+key:''));
 const bounds=selector=>document.querySelector(selector).getBoundingClientRect();
 const selector=key=>'#layout [data-do="'+key+'"]';
 function place(){
   const dialog=$tour(),panel=$tour('panel');
   if(!dialog.open)return;
   const key=workshopSteps[step][0],target=document.querySelector(selector(key));
   if(!target||!target.getClientRects().length){finish();return}
   const w=dialog.clientWidth,h=dialog.clientHeight;
   if(!w||!h)return;
   const icon=target.querySelector('img, .flag');
   const measure=()=>{
     const r=target.getBoundingClientRect();
     const start=icon?Math.min(icon.getBoundingClientRect().top,r.top):r.top;
     return {key,width:r.width,left:r.left-4,top:start-4,right:r.right+4,bottom:r.bottom+5,
       row:target.parentElement.id==='actions'&&r.top>bounds(selector('learn')).bottom?2:1};
   };
   const workshop=document.querySelector('#room');
   // Short phones scroll the workshop between fixed rows of controls.
   if(workshop.scrollHeight>workshop.clientHeight){
     const box=workshop.getBoundingClientRect();
     if(key==='goal'){
       const item=measure();
       if(item.bottom>box.bottom-2)workshop.scrollTop+=item.bottom-box.bottom+3;
       else if(item.top<box.top+2)workshop.scrollTop+=item.top-box.top-3;
     }else workshop.scrollTop=roomScroll;
   }
   let focus=measure();
   if(focus.bottom>h-6||focus.top<6){
     const delta=focus.bottom>h-6?focus.bottom-h+7:focus.top-7;
     window.scrollTo(0,window.scrollY+delta);
     focus=measure();
   }
   const hot=$tour('mark'),hand=$tour('hand');
   Object.assign(hot.style,{left:focus.left+'px',top:focus.top+'px',
     width:(focus.right-focus.left)+'px',height:(focus.bottom-focus.top)+'px',
     borderRadius:target.classList.contains('circle')?'50%':'17px'});
   panel.style.maxHeight='';
   const top=bounds('#meta').bottom;
   const actions=bounds('#actions').top;
   const goal=bounds('#side');
   const vertical=goal.width>w*.60;
   const room={top,bottom:vertical?Math.min(actions,goal.top-12):actions,actions,
               left:0,right:vertical?w:goal.left};
   panel.style.width=!vertical&&goal.left>310?'min('+Math.floor(goal.left-Math.min(58,Math.max(25,h*.095))-26)+'px, '+(h<=390?470:398)+'px)':'';
   const layout=tourLayout({width:w,height:h},focus,panel.getBoundingClientRect(),room);
   Object.assign(panel.style,{left:layout.x+'px',top:layout.y+'px',maxHeight:layout.maxHeight+'px'});
   Object.assign(hand.style,{left:layout.pointerX+'px',top:layout.pointerY+'px',
     height:layout.size+'px',width:layout.size*.84+'px',transform:'rotate('+layout.angle+'deg)'});
 }
 function schedule(){
   cancelAnimationFrame(frame);
   frame=requestAnimationFrame(place);
 }
 function showStep(next){
   if(next>=workshopSteps.length){finish();return}
   step=Math.max(next,0);
   const [,title,copy]=workshopSteps[step],last=step===workshopSteps.length-1;
   const nextText=last?['工房へ','Finish']:['次へ','Next'];
   $tour('count').textContent=(step+1)+' / '+workshopSteps.length;
   $tour('title').innerHTML=ctext(title);
   $tour('copy').innerHTML='<span class="tour-sr">'+ctext(title)+' </span>'+ctext(copy);
   $tour('next').innerHTML=ctext(nextText)+(last?'':' <span aria-hidden="true">›</span>');
   $tour('back').disabled=step===0;
   $tour('mark').setAttribute('aria-label',title[locale==='en'?1:0]+' · '+nextText[locale==='en'?1:0]);
   document.querySelector('#tour .tour-line i').style.width=((step+1)/workshopSteps.length*100)+'%';
   $tour('panel').scrollTop=0;
   place();
   schedule();
 }
 function onKeys(e){
   if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
   e.preventDefault();showStep(step+(e.key==='ArrowRight'?1:-1))
 }
 function finish(){
   if(!$tour().open)return;
   cancelAnimationFrame(frame);
   observer?.disconnect();
   window.removeEventListener('resize',schedule);
   window.removeEventListener('scroll',schedule);
   window.visualViewport?.removeEventListener('resize',schedule);
   $tour().close();
   document.querySelector('#room').scrollTop=roomScroll;
   window.scrollTo(0,previousY);
 }
 function start(){
   const dialog=$tour();
   if(dialog.open||g.phase!=='home'||mini||g.demo||modal.open)return;
   previousY=window.scrollY;
   roomScroll=document.querySelector('#room').scrollTop;
   $tour('skip').innerHTML=bi('スキップ','Skip');
   $tour('back').innerHTML=bi('戻る','Back');
   $tour('skip').onclick=finish;
   $tour('mark').onclick=$tour('next').onclick=()=>showStep(step+1);
   $tour('back').onclick=()=>showStep(step-1);
   dialog.oncancel=e=>{e.preventDefault();finish()};
   dialog.onkeydown=onKeys;
   dialog.showModal();
   showStep(0);
   window.addEventListener('resize',schedule);
   window.addEventListener('scroll',schedule,{passive:true});
   window.visualViewport?.addEventListener('resize',schedule);
   if(typeof ResizeObserver==='function'){
     observer=new ResizeObserver(schedule);
     observer.observe(document.querySelector('#layout'));
     observer.observe($tour('copy'));
     observer.observe(document.querySelector('#room'));
   }
 }
 return {start};
})();
