'use strict';
const SUPABASE_URL='https://pavitnsnmoaiospswiys.supabase.co',SUPABASE_KEY='sb_publishable_J3Muz4RVr7sqDsSTen1LNA_y_mgKAyG';
const shell=document.getElementById('commentShell'),statusLine=document.getElementById('commentLoginCheck');
const protectedContent=document.getElementById('commentProtectedContent'),logoutButton=document.getElementById('commentLogout');
const conceal=()=>{protectedContent.hidden=true;logoutButton.disabled=true;statusLine.hidden=false;};
const reveal=()=>{statusLine.hidden=true;protectedContent.hidden=false;logoutButton.disabled=false;};
const goLogin=()=>{conceal();location.replace('./login.html');};
const showUnavailable=()=>{conceal();statusLine.textContent='ログインを確認できませんでした。時間をおいて開き直してください。';};
document.getElementById('commentTheme').addEventListener('click',()=>{
 const root=document.documentElement,v=root.dataset.dcTheme==='dark'?'light':'dark';
 root.dataset.dcTheme=v;try{localStorage.setItem('dc-theme',v);}catch{}
});
(async()=>{
 if(!window.supabase?.createClient){showUnavailable();return;}
 const sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
 let invalidated=false, moderation=null, loadedUserId=null,timer=null;
 const active=new Set(),tab='BroadcastChannel' in window?new BroadcastChannel('dc-comments-queue-changed-v1'):null;
 function discard(){
  invalidated=true;
  clearTimeout(timer);window.dcCommentPending?.clear();
  for(const controller of active)controller.abort();
  active.clear();
  moderation?.clear();
  tab?.close();
 }
 function refresh(){if(!invalidated&&!document.hidden)void moderation?.refresh();}
 function stopRetry(){clearTimeout(timer);timer=null;}
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){stopRetry();}
  else refresh();
 });
 window.addEventListener('pageshow',event=>{if(event.persisted)refresh();});
 window.addEventListener('pagehide',()=>{stopRetry();});
 tab?.addEventListener('message',event=>{
  if(event.data==='queue-changed')refresh();
 });
 sb.auth.onAuthStateChange((event,session)=>{
  if(event==='SIGNED_OUT'){discard();goLogin();return;}
  if(loadedUserId&&session?.user?.id&&session.user.id!==loadedUserId){
   discard();showUnavailable();return;
  }
  // Do not call Supabase auth methods synchronously within its auth callback.
  if(loadedUserId&&event==='TOKEN_REFRESHED'&&session?.user?.id===loadedUserId)setTimeout(refresh,0);
 });
 const {data,error}=await sb.auth.getSession();
 if(invalidated)return;
 if(error){showUnavailable();return;}
 if(!data?.session){goLogin();return;}
 const verified=await sb.auth.getUser();
 if(invalidated)return;
 if(verified.error||!verified.data?.user||verified.data.user.is_anonymous!==false||verified.data.user.id!==data.session.user?.id){showUnavailable();return;}
 loadedUserId=verified.data.user.id;
 const bindBadge=()=>window.dcCommentPending?.bind(sb);
 if(window.dcCommentPending)bindBadge();
 else document.addEventListener('DOMContentLoaded',bindBadge,{once:true});
 document.getElementById('commentLogout').addEventListener('click',async()=>{
  const {error}=await sb.auth.signOut();if(error)showUnavailable();else if(!invalidated){discard();goLogin();}
 });
 const intakeState=document.getElementById('commentIntakeState'),queueState=document.getElementById('commentQueueState');
 reveal();
 const canaryButton=document.getElementById('commentCheckConnection'),canaryStatus=document.getElementById('commentCheckResult');
 if(canaryButton&&canaryStatus){
  let busy=false;
  canaryButton.addEventListener('click',async()=>{
   if(busy||invalidated)return;
   busy=true;canaryButton.disabled=true;
   canaryStatus.textContent='受付を開かず、本番の接続を確認しています。';
   const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),8000);
   const endpoint='https://comments.denkicontrol.com/api/article-comments/operator-connection';
   try{
    const [{data:currentSession,error:sessionError},{data:currentUser,error:userError}]=await Promise.all([sb.auth.getSession(),sb.auth.getUser()]);
    const session=currentSession?.session,user=currentUser?.user;
    if(invalidated||sessionError||userError||!user||user.is_anonymous!==false||user.id!==verified.data.user.id||session?.user?.id!==user.id||typeof session.access_token!=='string')throw Error('unverified');
    const response=await fetch(endpoint,{mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',headers:{Authorization:'Bearer '+session.access_token},signal:ctrl.signal});
    if(invalidated||!response.ok||response.url!==endpoint||response.redirected||(response.headers.get('content-type')??'').split(';')[0].trim().toLowerCase()!=='application/json')throw Error('unavailable');
    const r=await response.json();
    if(invalidated||r?.ready!==true||!['closed','open'].includes(r?.intake))throw Error('unavailable');
    const open=r.intake==='open';
    canaryStatus.textContent=open?'本番の保存先に接続できました。投稿受付中です。':'本番の保存先に接続できました。投稿受付は停止中です。';
    if(intakeState)intakeState.textContent=open?'受付中':'停止中';
   }catch{if(!invalidated)canaryStatus.textContent='このボタンでは受付状況を確認できませんでした。';}
   finally{clearTimeout(timer);busy=false;if(!invalidated){canaryButton.disabled=false;refresh();}}
  });
 }
 // The verified shell and retry controls mount before the first authorized list read.
 const queue=document.getElementById('commentModeration');
 if(queue&&!invalidated){
  const status=queue.querySelector('[data-comments-status]');
  try{
   const {makeClient,mountDashboard}=await import('./dashboard-client.mjs?v=queue-remove-20261214');
   const getToken=async()=>{
    const [{data:s,error:e1},{data:u,error:e2}]=await Promise.all([sb.auth.getSession(),sb.auth.getUser()]);
    if(invalidated||e1||e2||u?.user?.is_anonymous!==false||u.user.id!==verified.data.user.id||s?.session?.user?.id!==u.user.id)return null;
    return typeof s.session.access_token==='string'?s.session.access_token:null;
   };
   const releaseCheckUrl='https://comments.denkicontrol.com/api/article-comments/operator-release-check';
   if(new URLSearchParams(location.search).get('release-check')==='closed'){
    const checkBox=document.createElement('p'),start=document.createElement('button'),read=document.createElement('button'),result=document.createElement('output');
    checkBox.hidden=true;
    start.type=read.type='button';
    start.textContent='運営用コメントを1件投稿';
    read.textContent='運営用コメントの状態を確認';
    result.setAttribute('aria-live','polite');
    checkBox.append(start,' ',read,' ',result);
    queue.before(checkBox);
    let running=false;
    async function inspectRelease(method,first=false){
     if(running||invalidated)return;
     running=true;start.disabled=read.disabled=true;
     try{
      const token=await getToken();
      if(!token||invalidated)return;
      const response=await fetch(releaseCheckUrl,{method,mode:'cors',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',credentials:'omit',headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(9000)});
      if(invalidated)return;
      if(response.status===404||response.status===401||response.status===403||response.status===503){checkBox.hidden=true;return;}
      if(!response.ok||response.url!==releaseCheckUrl||response.redirected)throw new Error('check');
      const row=await response.json();
      if(invalidated||row.ok!==true||!['not-submitted','pending','approved','hidden'].includes(row.state))throw new Error('check');
      checkBox.hidden=false;
      start.hidden=row.state!=='not-submitted'||row.eligible!==true;
      if(row.state==='not-submitted')result.textContent=row.eligible?'未投稿・一般受付は停止中':'未投稿・テスト対象の受付範囲が未設定';
      if(row.state==='pending')result.textContent='承認待ち・公開一覧には出ません';
      if(row.state==='approved')result.textContent=row.wouldDisplay?'承認済み・公開用の取得処理で確認（一般受付は停止中）':'承認済みですが公開用の取得に失敗';
      if(row.state==='hidden')result.textContent=row.wouldDisplay?'非表示の検査に失敗':'非表示済み・公開一覧には出ません';
      if(method==='POST')await moderation?.refresh();
     }catch{if(!invalidated&&!first)result.textContent='本番テストの状態を確認できませんでした。';}
     finally{running=false;start.disabled=read.disabled=false;}
    }
    start.addEventListener('click',()=>void inspectRelease('POST'));
    read.addEventListener('click',()=>void inspectRelease('GET'));
    void inspectRelease('GET',true);
   }
   const client=makeClient({getToken,apiOrigin:'https://comments.denkicontrol.com',fetcher:async (url,options)=>{
    const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),8000);
    try{
     active.add(ctrl);
     const r=await fetch(url,{...options,signal:ctrl.signal,mode:'cors',referrerPolicy:'no-referrer'});
     if(invalidated||r.url!==url||r.redirected||!(r.headers.get('content-type')??'').toLowerCase().startsWith('application/json'))throw new Error('コメント管理に接続できません。');
     return r;
    }finally{clearTimeout(timer);active.delete(ctrl);}
   }});
   const titles=new Map();
   let retryAvailable=true;
   moderation=mountDashboard({root:queue,client,articleTitle:path=>titles.get(path),
    onListStart:stopRetry,
    onListSuccess:()=>{
     if(invalidated)return;
     retryAvailable=false;
     if(queueState)queueState.textContent='接続済み';
    },
    onListError:error=>{
     if(invalidated)return;
     if(queueState)queueState.textContent='未接続';
     if(retryAvailable&&!document.hidden&&(!error.status||error.status>=500)){
      retryAvailable=false;
      timer=setTimeout(refresh,1200);
     }
    },
    onMutation:()=>{void window.dcCommentPending?.refresh();tab?.postMessage('queue-changed');}
   });
   void moderation.refresh();
   // Optional article titles must never delay a usable queue.
   void (async()=>{
    try{
     const catalog=await fetch('/assets/data/search-index.json',{credentials:'same-origin',signal:AbortSignal.timeout(4000)});
     if(!catalog.ok||invalidated)return;
     const items=await catalog.json();
     if(invalidated||!Array.isArray(items))return;
     for(const item of items){
      const path=item?.url;
      if(typeof path==='string'&&/^\/(?:en\/)?articles\/[a-z0-9-]+\.html$/.test(path)&&typeof item.title==='string')titles.set(path,item.title);
     }
     moderation?.updateTitles();
    }catch{}
   })();
  }catch{if(!invalidated)status.textContent='コメント一覧はまだ利用できません。';}
 }
 if(!invalidated){reveal();}
})().catch(showUnavailable);
