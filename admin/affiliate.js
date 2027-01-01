'use strict';
(()=>{
  const SUPABASE_URL='https://pavitnsnmoaiospswiys.supabase.co',SUPABASE_KEY='sb_publishable_J3Muz4RVr7sqDsSTen1LNA_y_mgKAyG';
  const shell=document.getElementById('commentShell');
  const status=document.getElementById('commentLoginCheck');
  let generation=0, expiry, owner, closed=false, away=false;
  let disposeDaily;
  async function showDaily(id,current){
    const active=()=>valid(id)&&location.origin==='https://denkicontrol.com'&&current.expires_at*1000>Date.now();
    const revalidate=async()=>{
      if(!active())return false;
      const latest=await client.auth.getSession();
      const next=latest.data?.session;
      if(!active())return false;
      if(latest.error||next?.user?.id!==owner||next.user.is_anonymous!==false||
         next.access_token!==current.access_token||!(next.expires_at*1000>Date.now())){unavailable();return false}
      return true;
    };
    try{
      const {mountDaily}=document.querySelector('main.modelike')
        ? await import('./modelike-read.mjs')
        : await import('./daily-ui.mjs');
      if(!await revalidate()||!active())return;
      connection.hidden=true;
      disposeDaily=mountDaily(document.getElementById('affiliate-history'),client,active,revalidate);
    }catch{if(active())unavailable()}
  }
  const connection=document.getElementById('affiliate-connection');
  function conceal(message='管理者権限を確認しています…'){
    ++generation;
    disposeDaily?.();disposeDaily=undefined;
    connection.hidden=false;
    connection.textContent='収益データの接続状況を確認しています。';
    clearTimeout(expiry);
    shell.hidden=true;
    status.hidden=false;
    status.textContent=message;
  }
  function unavailable(){
    conceal('権限を確認できませんでした。時間をおいてページを再読み込みしてください。');
  }
  function login(){
    closed=true;
    conceal('ログインが必要です。');
    location.replace('./login.html');
  }
  conceal();
  if(location.origin!=='https://denkicontrol.com'||!window.supabase?.createClient){unavailable();return;}
  const client=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{
    persistSession:true,autoRefreshToken:true,detectSessionInUrl:false
  }});
  const valid=id=>generation===id&&!closed&&!away&&!document.hidden;
  async function verify(id){
    if(!valid(id))return;
    try{
      const first=await client.auth.getSession();
      if(!valid(id))return;
      if(first.error)throw Error();
      const session=first.data?.session;
      if(!session)return login();
      if(!session.user?.id||session.user.is_anonymous!==false||
         !(session.expires_at*1000>Date.now()))throw Error();
      if(owner&&owner!==session.user.id)return login();
      owner=session.user.id;
      const proof=await client.auth.getClaims();
      if(!valid(id))return;
      const claims=proof.data?.claims;
      if(proof.error||claims?.sub!==owner||claims.role!=='authenticated'||claims.is_anonymous!==false||
         !claims.session_id||claims.client_id!=null)throw Error();
      const verified=await client.auth.getUser();
      if(!valid(id))return;
      if(verified.error||verified.data?.user?.id!==owner||verified.data.user.is_anonymous!==false)throw Error();
      // The existing authenticated RPC enforces the administrator ACL on the server.
      const {data,error}=await client.rpc('admin_article_feedback_dashboard');
      if(!valid(id))return;
      if(error||!data?.summary||typeof data.summary!=="object"||Array.isArray(data.summary))throw Error();
      const latest=await client.auth.getSession();
      if(!valid(id))return;
      const current=latest.data?.session;
      const ttl=current?.expires_at*1000-Date.now();
      if(latest.error||current?.user?.id!==owner||current.user.is_anonymous!==false||
         !Number.isFinite(ttl)||ttl<=0||!session.access_token||
         current.access_token!==session.access_token)throw Error();
      expiry=setTimeout(recheck,Math.min(ttl,2147483647));
      status.hidden=true;
      shell.hidden=false;
      if(location.origin==='https://denkicontrol.com')void showDaily(id,current);
      else connection.textContent='公式レポートの集計は本番の管理画面だけで確認できます。';
    }catch{if(valid(id))unavailable();}
  }
  // Defer Supabase calls until its auth-event lock has been released.
  function recheck(){
    conceal();
    const id=generation;
    if(valid(id))setTimeout(()=>verify(id),0);
  }
  import('./member-questions-nav.mjs').then(m=>m.mountMemberQuestionsNav(client)).catch(()=>{});
  client.auth.onAuthStateChange((event,session)=>{
    if(closed)return;
    if(event==='SIGNED_OUT'||(owner&&session?.user?.id!==owner))return login();
    if(event!=='INITIAL_SESSION')recheck();
  });
  window.addEventListener('hashchange',recheck);
  window.addEventListener('pagehide',()=>{away=true;conceal();});
  window.addEventListener('pageshow',event=>{if(event.persisted){away=false;recheck();}});
  document.addEventListener('visibilitychange',recheck);
  document.getElementById('commentLogout').onclick=async()=>{
    closed=true;
    conceal('ログアウトしています…');
    try{
      const {error}=await client.auth.signOut();
      if(error)throw Error();
      login();
    }catch{conceal('ログアウトできませんでした。ページを再読み込みしてやり直してください。');}
  };
  const toggle=document.getElementById('commentTheme');
  const root=document.documentElement;
  function indicator(){toggle.textContent=root.dataset.dcTheme==='dark'?'☀':'☾';}
  toggle.onclick=()=>{
    root.dataset.dcTheme=root.dataset.dcTheme==='dark'?'light':'dark';
    indicator();
    try{localStorage.setItem('dc-theme',root.dataset.dcTheme);}catch{}
  };
  indicator();
  recheck();
})();
