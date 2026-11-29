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
 let invalidated=false;
 sb.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'){invalidated=true;goLogin();}});
 const {data,error}=await sb.auth.getSession();
 if(invalidated)return;
 if(error){showUnavailable();return;}
 if(!data?.session){goLogin();return;}
 const verified=await sb.auth.getUser();
 if(invalidated)return;
 if(verified.error||!verified.data?.user||verified.data.user.is_anonymous){showUnavailable();return;}
 document.getElementById('commentLogout').addEventListener('click',async()=>{
  const {error}=await sb.auth.signOut();if(error)showUnavailable();else if(!invalidated)goLogin();
 });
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
   }catch{if(!invalidated)canaryStatus.textContent='接続を確認できませんでした。投稿受付は停止中です。';}
   finally{clearTimeout(timer);busy=false;if(!invalidated)canaryButton.disabled=false;}
  });
 }
 statusLine.hidden=true;shell.hidden=false;
})().catch(showUnavailable);
