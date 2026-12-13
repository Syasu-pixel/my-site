document.addEventListener('DOMContentLoaded', () => {
  const dialog = document.querySelector('.b10-zoom');
  if (!dialog || typeof dialog.showModal !== 'function') return;
  const expanded = dialog.querySelector('img');
  const closeButton = dialog.querySelector('.b10-zoom-close');
  if (!expanded || !closeButton) return;
  let opener = null;
  const close = () => { if (dialog.open) dialog.close(); };
  closeButton.addEventListener('click', close);
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  dialog.addEventListener('close', () => {
    expanded.removeAttribute('src');
    expanded.alt = '';
    const previous = opener;
    opener = null;
    if (previous?.isConnected) previous.focus({preventScroll:true});
  });
  // Blank space both around the dialog and inside its frame closes it.
  // A pointer gesture that began on the image does not dismiss on release.
  let beganOnImage = false;
  dialog.addEventListener('pointerdown', event => { beganOnImage = expanded.contains(event.target); });
  dialog.addEventListener('click', event => {
    const wasImage = beganOnImage;
    beganOnImage = false;
    if (event.detail === 0 || wasImage || expanded.contains(event.target) || event.target.closest('button, a')) return;
    close();
  });
  for (const link of document.querySelectorAll('.editorial-figure a, .b10-real-art a')) {
    const source = link.querySelector('img');
    if (!source) continue;
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || dialog.open) return;
      event.preventDefault();
      opener = link;
      expanded.src = source.currentSrc || source.src;
      expanded.alt = source.alt;
      dialog.showModal();
      closeButton.focus();
    });
  }
});

// Auto-loop the silent teaching clip only while it can be seen. Native controls remain.
document.addEventListener('DOMContentLoaded',()=>{
 const v=document.querySelector('.b10-motion'),b=document.querySelector('.b10-watch');
 if(!v||!b)return;
 const motion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
 let inView=false,userPaused=false,manual=false,denied=false,pending=false,systemPauseEvents=0;
 b.hidden=false;
 const update=()=>{b.textContent=v.paused?(v.currentTime?'続きから再生':'首振りを再生（6秒）'):'一時停止';};
 const allowed=()=>inView&&!document.hidden&&!userPaused&&(manual||!motion?.matches);
 const stop=()=>{
  if(v.paused)return;
  systemPauseEvents++;
  v.pause();
 };
 const start=(explicit=false)=>{
  if(!v.paused||pending)return;
  pending=true;
  v.muted=true;
  let attempt;
  try{attempt=v.play();}catch(err){attempt=Promise.reject(err);}
  Promise.resolve(attempt).then(()=>{
   // A scroll or tab switch can happen while play() is settling.
   if(document.hidden||(!explicit&&!allowed()))stop();
  },error=>{
   if(error?.name!=='AbortError'){
    denied=true;
    if(explicit)b.textContent='再生を再試行';
   }
  }).finally(()=>{pending=false;});
 };
 const sync=()=>{
  if(allowed()){if(!denied)start();}
  else stop();
 };
 v.addEventListener('play',()=>{
  if(!pending){manual=true;userPaused=false;denied=false;}
  update();
 });
 v.addEventListener('pause',()=>{
  if(systemPauseEvents)systemPauseEvents--;
  else userPaused=true;
  update();
 });
 b.addEventListener('click',()=>{
  if(!v.paused){userPaused=true;v.pause();return;}
  userPaused=false;manual=true;denied=false;start(true);
 });
 if('IntersectionObserver' in window){
  new IntersectionObserver(([entry])=>{
   inView=entry.isIntersecting&&entry.intersectionRatio>=0.5;
   sync();
  },{threshold:[0,0.5]}).observe(v);
 }
 document.addEventListener('visibilitychange',sync);
 if(motion?.addEventListener)motion.addEventListener('change',sync);
 else motion?.addListener?.(sync);
});
