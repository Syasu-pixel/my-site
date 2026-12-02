'use strict';
const SUPABASE_URL='https://pavitnsnmoaiospswiys.supabase.co',SUPABASE_KEY='sb_publishable_J3Muz4RVr7sqDsSTen1LNA_y_mgKAyG';
const shell=document.getElementById('commentShell'),statusLine=document.getElementById('commentLoginCheck');
const goLogin=()=>{shell.hidden=true;location.replace('./login.html');};
const showUnavailable=()=>{shell.hidden=true;statusLine.hidden=false;statusLine.textContent='ログインを確認できませんでした。時間をおいて開き直してください。';};
document.getElementById('commentTheme').addEventListener('click',()=>{
 const root=document.documentElement,v=root.dataset.dcTheme==='dark'?'light':'dark';
 root.dataset.dcTheme=v;try{localStorage.setItem('dc-theme',v);}catch{}
});
(async()=>{
 if(!window.supabase?.createClient){showUnavailable();return;}
 const sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
 let invalidated=false, moderation=null, privateView=null, loadedUserId=null;
 sb.auth.onAuthStateChange((event,session)=>{
  if(event==='SIGNED_OUT'){invalidated=true;moderation?.clear();privateView?.clear();goLogin();return;}
  if(loadedUserId&&session?.user?.id&&session.user.id!==loadedUserId){
   invalidated=true;moderation?.clear();privateView?.clear();showUnavailable();
  }
 });
 const {data,error}=await sb.auth.getSession();
 if(invalidated)return;
 if(error){showUnavailable();return;}
 if(!data?.session){goLogin();return;}
 const verified=await sb.auth.getUser();
 if(invalidated)return;
 if(verified.error||!verified.data?.user||verified.data.user.is_anonymous!==false||verified.data.user.id!==data.session.user?.id){showUnavailable();return;}
 loadedUserId=verified.data.user.id;
 document.getElementById('commentLogout').addEventListener('click',async()=>{
  const {error}=await sb.auth.signOut();if(error)showUnavailable();else if(!invalidated){invalidated=true;moderation?.clear();privateView?.clear();goLogin();}
 });
 const intakeState=document.getElementById('commentIntakeState'),queueState=document.getElementById('commentQueueState');
 statusLine.hidden=true;shell.hidden=false;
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
    if(invalidated||r?.ready!==true||r?.intake!=='closed')throw Error('unavailable');
    canaryStatus.textContent='本番の保存先に接続できました。投稿受付は停止中です。';
    if(intakeState)intakeState.textContent='停止中';
   }catch{if(!invalidated)canaryStatus.textContent='このボタンでは受付状況を確認できませんでした。';}
   finally{clearTimeout(timer);busy=false;if(!invalidated)canaryButton.disabled=false;}
  });
 }
 // Local integration candidate. No mount unless the current account and a real D1
 // operator-only list read succeed. Keep the old closed connection button independent.
 const queue=document.getElementById('commentModeration');
 if(queue&&!invalidated){
  const status=queue.querySelector('[data-comments-status]');
  try{
   const {makeClient,mountDashboard}=await import('./dashboard-client.mjs');
   const getToken=async()=>{
    const [{data:s,error:e1},{data:u,error:e2}]=await Promise.all([sb.auth.getSession(),sb.auth.getUser()]);
    if(invalidated||e1||e2||u?.user?.is_anonymous!==false||u.user.id!==verified.data.user.id||s?.session?.user?.id!==u.user.id)return null;
    return typeof s.session.access_token==='string'?s.session.access_token:null;
   };
   const client=makeClient({getToken,apiOrigin:'https://comments.denkicontrol.com',fetcher:async (url,options)=>{
    const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),8000);
    try{
     const r=await fetch(url,{...options,signal:ctrl.signal,mode:'cors',referrerPolicy:'no-referrer'});
     if(invalidated||r.url!==url||r.redirected||!(r.headers.get('content-type')??'').toLowerCase().startsWith('application/json'))throw new Error('コメント管理に接続できません。');
     return r;
    }finally{clearTimeout(timer);}
   }});
   // Optional private fixture UI must never block the ordinary moderation list.
   void (async()=>{
    let privateRoot;
    try{
     const {mountPrivateTest}=await import('./private-ui.mjs?v=private-test-1');
     if(invalidated)return;
     privateRoot=document.createElement('section');
     privateRoot.className='comment-panel';
     queue.after(privateRoot);
     const view=await mountPrivateTest({root:privateRoot,getToken});
     if(invalidated)view.clear();else privateView=view;
    }catch{privateRoot?.remove();}
   })();
   const first=await client.listPage('pending');
   if(invalidated)return;
   if(!Array.isArray(first?.rows)||first.next&&first.next!==first.rows.at(-1)?.id)throw new Error('コメント管理に接続できません。');
   let firstPage=first;
   moderation=mountDashboard({root:queue,client:{
    listPage:(state,after)=>{if(firstPage&&state==='pending'&&!after){const page=firstPage;firstPage=null;return Promise.resolve(page);}return client.listPage(state,after);},
    apply:client.apply
   }});
   await moderation.refresh();
   if(!invalidated&&queueState)queueState.textContent='接続済み';
  }catch{if(!invalidated)status.textContent='コメント一覧はまだ利用できません。';}
 }
 if(!invalidated){statusLine.hidden=true;shell.hidden=false;}
})().catch(showUnavailable);

