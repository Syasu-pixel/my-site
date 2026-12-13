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
  // Manual, same-origin owner-only diagnostic. No inputs or writes.
  const trial=document.getElementById('affiliate-trial');
  const smoke=document.getElementById('affiliate-smoke');
  let pendingSmoke;
  async function runSmoke(id,current){
    if(!valid(id)||location.hash!=='#connection-test'||location.origin!=='https://denkicontrol.com'||
       smoke.hidden||pendingSmoke)return;
    smoke.hidden=true;
    smoke.onclick=null;
    trial.textContent='一時保存と取り消しを確認しています…';
    const req=new AbortController();
    pendingSmoke=req;
    const active=()=>valid(id)&&!req.signal.aborted&&location.hash==='#connection-test';
    async function checkSession(){
      const latest=await client.auth.getSession();
      if(!active())return false;
      const s=latest.data?.session;
      if(latest.error||s?.user?.id!==owner||s.user.is_anonymous!==false||
          s.access_token!==current.access_token||!(s.expires_at*1000>Date.now())){
        unavailable();
        return false;
      }
      return true;
    }
    try{
      if(!await checkSession()||!active())return;
      const {data,error}=await client.rpc('dc_affiliate_trial_smoke').abortSignal(req.signal);
      if(!active()||!await checkSession()||!active())return;
      if(error||data?.testOnly!==true||data.readBack!==true||data.duplicateIgnored!==true||
         data.rolledBack!==true||data.remaining!==0||Object.keys(data).length!==5)throw Error();
      trial.textContent='テスト用データの保存・読み取り・重複防止・取り消しを確認しました。テストデータは残っていません。実際の収益は未接続です。';
    }catch{
      if(active())trial.textContent='接続テストの完了を確認できませんでした。期限または接続状態をご確認ください。';
    }finally{
      if(pendingSmoke===req)pendingSmoke=undefined;
    }
  }
  // One explicit owner action, isolated trial only. The server enforces the trial window.
  let attemptedDaily=false;
  function offerDaily(id,current){
    const active=()=>valid(id)&&location.origin==='https://denkicontrol.com'&&
      location.hash==='#rakuten-check'&&current.expires_at*1000>Date.now();
    if(!active()||attemptedDaily)return;
    trial.hidden=false;
    trial.textContent='楽天の日別速報を想定した合成テストです。実際の報酬は取得しません。';
    smoke.hidden=false;
    smoke.onclick=async()=>{
      if(!active()||attemptedDaily||pendingSmoke)return;
      attemptedDaily=true;
      smoke.hidden=true;
      smoke.onclick=null;
      const req=new AbortController();
      pendingSmoke=req;
      const sameSession=async()=>{
        const latest=await client.auth.getSession();
        const s=latest.data?.session;
        return active()&&!req.signal.aborted&&!latest.error&&s?.user?.id===owner&&
          s.user.is_anonymous===false&&s.access_token===current.access_token&&s.expires_at*1000>Date.now();
      };
      trial.textContent='一時記録の照合中です。';
      try{
        if(!await sameSession()||!active()){if(active())unavailable();return}
        const {data,error}=await client.rpc('dc_rkt_probe_once').abortSignal(req.signal);
        if(!await sameSession()||!active()){if(active())unavailable();return}
        if(error||data!==true)throw Error();
        trial.textContent='合成値の記録・読み取り・訂正・重複防止・取り消しを確認しました。実額は未接続です。';
      }catch{
        if(active())trial.textContent='テスト結果を確認できません。再実行せず、検証状態を確認してください。';
      }finally{
        if(pendingSmoke===req)pendingSmoke=undefined;
      }
    };
  }
  let pendingTrial;
  async function verifyTrial(id,current){
    if(location.origin!=='https://denkicontrol.com'||location.hash!=='#connection-test')return;
    const request=new AbortController();
    pendingTrial=request;
    const active=()=>valid(id)&&!request.signal.aborted&&location.hash==='#connection-test';
    try{
      const {data,error}=await client.rpc('dc_affiliate_trial_read').abortSignal(request.signal);
      if(!active())return;
      const latest=await client.auth.getSession();
      if(!active())return;
      const session=latest.data?.session;
      if(latest.error||session?.user?.id!==owner||session.user.is_anonymous!==false||
          session.access_token!==current.access_token||!(session.expires_at*1000>Date.now()))return unavailable();
      if(error||data?.testOnly!==true||data.scope!=='synthetic'||data.currency!=='JPY'||
         data.timezone!=='Asia/Tokyo'||data.to!=='2000-01-01'||data.inserted!==0||
         !Array.isArray(data.days)||data.days.length!==0)throw Error();
      trial.textContent='本人専用のテスト保存先を読み取れました。書き込みは未検証で、収益はまだ取得していません。';
      trial.hidden=false;
      smoke.onclick=()=>void runSmoke(id,current);
      smoke.hidden=false;
    }catch{
      if(active()){
        trial.textContent='テスト保存先への接続を確認できませんでした。更新はしていません。';
        trial.hidden=false;
      }
    }finally{
      if(pendingTrial===request)pendingTrial=undefined;
    }
  }
  function conceal(message='管理者権限を確認しています…'){
    ++generation;
    pendingSmoke?.abort();
    pendingSmoke=undefined;
    smoke.hidden=true;
    smoke.onclick=null;
    pendingTrial?.abort();
    trial.hidden=true;
    trial.textContent='';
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
      offerDaily(id,current);
      void verifyTrial(id,current);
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
