(() => {
 'use strict';
 const site='https://denkicontrol.com';
 if(location.origin!==site||!/^\/admin\/(?:index\.html|comments\.html|articles\.html|cases\.html|health\.html|search\.html)?$/.test(location.pathname))return;
 const links=[...document.querySelectorAll('a[href="./comments.html"]')];
 if(!links.length)return;
 const url='https://comments.denkicontrol.com/api/article-comments/moderation?summary=pending';
 const badges=links.map(link=>{
  const old=link.querySelector('[data-comments-pending-badge]');
  if(old)return old;
  const badge=document.createElement('span');badge.className='health-unread-badge';badge.hidden=true;link.append(badge);return badge;
 });
 let auth=null,userId=null,active=null,generation=0,expiryTimer=null,expiresAt=0,allowedPage=true;
 function draw(count){
  const show=Number.isSafeInteger(count)&&count>0&&Date.now()<expiresAt&&allowedPage&&!document.hidden;
  for(const badge of badges){
   badge.hidden=!show;badge.textContent=show?String(count):'';
   if(show)badge.setAttribute('aria-label','承認待ちコメント '+count+'件');else badge.removeAttribute('aria-label');
  }
 }
 function clear(){generation++;active?.abort();active=null;clearTimeout(expiryTimer);expiryTimer=null;expiresAt=0;draw();}
 async function refresh(){
  clear();
  if(!auth||document.hidden||!allowedPage)return;
  const seq=generation,ctrl=new AbortController();active=ctrl;
  const workTimeout=setTimeout(()=>ctrl.abort(),8000);
  const stillCurrent=()=>seq===generation&&active===ctrl&&!ctrl.signal.aborted&&allowedPage&&!document.hidden;
  try{
   const {data,error}=await auth.getSession();
   if(!stillCurrent())return;
   const s=data?.session,u=s?.user;
   if(error||u?.is_anonymous!==false||typeof u.id!=='string'||(userId&&userId!==u.id)||typeof s.access_token!=='string'||!s.access_token||!Number.isFinite(s.expires_at)||s.expires_at*1000<=Date.now())return;
   userId=u.id;
   expiresAt=s.expires_at*1000;
   expiryTimer=setTimeout(clear,Math.min(2147483647,expiresAt-Date.now()));
   const response=await fetch(url,{method:'GET',mode:'cors',cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',headers:{Authorization:'Bearer '+s.access_token},signal:ctrl.signal});
   if(!stillCurrent()||!response.ok||response.redirected||response.url!==url||(response.headers.get('content-type')??'').split(';')[0].trim().toLowerCase()!=='application/json')return;
   const result=await response.json();
   if(stillCurrent()&&result&&Object.keys(result).length===1&&Number.isSafeInteger(result.pending)&&result.pending>=0)draw(result.pending);
  }catch{}finally{clearTimeout(workTimeout);if(active===ctrl)active=null;}
 }
 function bind(client){
  if(auth||!client?.auth?.getSession||!client.auth.onAuthStateChange)return;
  auth=client.auth;
  auth.onAuthStateChange((event,session)=>{
   const next=session?.user?.id??null;
   if(event==='SIGNED_OUT'||!next){userId=null;clear();return;}
   if(event==='INITIAL_SESSION')return; // the initial refresh below already reads this session
   if(!['SIGNED_IN','TOKEN_REFRESHED','USER_UPDATED'].includes(event))return;
   userId=next;clear();const seq=generation;
   setTimeout(()=>{if(seq===generation)void refresh();},0);
  });
  void refresh();
 }
 window.dcCommentPending={bind,refresh,clear};
 // A failed script/CDN on another dashboard must not leave a partially bound badge.
 try{if(typeof sb!=='undefined')bind(sb);}catch{clear();}
 if('BroadcastChannel' in window){
  const changes=new BroadcastChannel('dc-comments-queue-changed-v1');
  changes.addEventListener('message',event=>{if(event.data==='queue-changed')void refresh();});
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();else void refresh();});
 window.addEventListener('pagehide',()=>{allowedPage=false;clear();});
 window.addEventListener('pageshow',event=>{allowedPage=true;if(event.persisted)void refresh();});
})();
