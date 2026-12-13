'use strict';
(()=>{
  const SUPABASE_URL='https://pavitnsnmoaiospswiys.supabase.co',SUPABASE_KEY='sb_publishable_J3Muz4RVr7sqDsSTen1LNA_y_mgKAyG';
  const shell=document.getElementById('commentShell');
  const status=document.getElementById('commentLoginCheck');
  let generation=0, expiry, owner, closed=false, away=false;
  let historyUI, pendingHistory;
  const connection=document.getElementById('affiliate-connection');
  const chart=document.getElementById('affiliate-history');
  async function displayHistory(id,current){
    const request=new AbortController();
    pendingHistory=request;
    const active=()=>valid(id)&&!request.signal.aborted;
    try{
      const [{mountAffiliateHistory},{readHistory}]=await Promise.all([
        import('./affiliate-history.mjs'),import('./affiliate-source.mjs')
      ]);
      if(!active())return;
      historyUI??=mountAffiliateHistory(chart);
      const report=await readHistory({signal:request.signal});
      if(!active())return;
      if(report===null){
        connection.textContent='収益データは未接続です。金額は各社の公式レポートで確認できます。';
        return;
      }
      const check=await client.auth.getSession();
      if(!active())return;
      const next=check.data?.session;
      if(check.error||next?.user?.id!==owner||next.user.is_anonymous!==false||
         next.access_token!==current.access_token||!(next.expires_at*1000>Date.now()))return unavailable();
      if(report?.scope!=='account'||report.timezone!=='Asia/Tokyo'||report.currency!=='JPY')throw Error();
      historyUI.view({to:report.to,days:report.days});
      if(chart.hidden)throw Error();
      connection.hidden=true;
    }catch{
      if(active()){
        historyUI?.clear();
        connection.textContent='収益データを確認できません。各社の公式レポートをご確認ください。';
      }
    }finally{
      if(pendingHistory===request)pendingHistory=undefined;
    }
  }
  function conceal(message='管理者権限を確認しています…'){
    ++generation;
    pendingHistory?.abort();
    historyUI?.clear();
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
  if(!window.supabase?.createClient){unavailable();return;}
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
      void displayHistory(id,current);
    }catch{if(valid(id))unavailable();}
  }
  // Defer Supabase calls until its auth-event lock has been released.
  function recheck(){
    conceal();
    const id=generation;
    if(valid(id))setTimeout(()=>verify(id),0);
  }
  client.auth.onAuthStateChange((event,session)=>{
    if(closed)return;
    if(event==='SIGNED_OUT'||(owner&&session?.user?.id!==owner))return login();
    if(event!=='INITIAL_SESSION')recheck();
  });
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
