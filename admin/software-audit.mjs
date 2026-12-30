let rows=[],sb,user,epoch=0;
const live=location.origin==='https://denkicontrol.com';
const $=s=>document.querySelector(s),labels={ok:'正常',blocked:'再確認待ち',exception:'取得異常',unqualified:'未対応'};
const fmt=v=>v?new Date(v).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}):'—';
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
function render(captured){
  $('#stats').replaceChildren();$('#audit-maker').replaceChildren(el('option','全メーカー'));$('#audit-maker').firstChild.value='';
  const counters=[['全製品',rows.length],['正常',rows.filter(x=>x.status==='ok').length],['再確認待ち・異常',rows.filter(x=>['blocked','exception'].includes(x.status)).length],['未対応',rows.filter(x=>x.status==='unqualified').length]];
  for(const [label,n] of counters){const d=el('div');d.append(el('small',label),el('b',String(n)));$('#stats').append(d)}
  $('#audit-time').textContent='記録最終日時：'+fmt(captured)+'（日本時間）｜日次監査予定：06:00 JST';
  for(const maker of [...new Set(rows.map(x=>x.maker))].sort((a,b)=>a.localeCompare(b,'ja'))){const option=el('option',maker);option.value=maker;$('#audit-maker').append(option)}
  $('#board').hidden=false;draw();
}
function draw(){
 const q=$('#audit-search').value.normalize('NFKC').toLowerCase(),maker=$('#audit-maker').value,status=$('#audit-state').value;
 const filtered=rows.filter(x=>(!maker||x.maker===maker)&&(!status||x.status===status)&&(x.name+' '+x.maker).normalize('NFKC').toLowerCase().includes(q));
 $('#audit-matches').textContent=filtered.length+' 件';$('#audit-rows').replaceChildren();
 for(const r of filtered){
  const tr=el('tr');const name=el('td');name.append(el('strong',r.name),el('small',r.maker));const status=el('td');status.append(el('span',labels[r.status],r.status==='ok'?'audit-tag ok':'audit-tag warn'));
  const checked=el('td');checked.append(el('div','最終取得 '+fmt(r.last_success)),el('small','最終監査 '+fmt(r.last_checked)));
  const evidence=el('td');if(typeof r.source==='string'&&/^https:\/\//i.test(r.source)){const link=el('a','公式更新元');link.href=r.source;link.target='_blank';link.rel='noopener noreferrer';evidence.append(link)}evidence.append(el('small',r.reason));
  tr.append(name,status,el('td',r.version||'—'),checked,evidence);$('#audit-rows').append(tr);
 }
}
for(const id of ['#audit-search','#audit-maker','#audit-state'])$(id).addEventListener('input',draw);
$('#theme').addEventListener('click',()=>{const t=document.documentElement.dataset.dcTheme==='dark'?'light':'dark';document.documentElement.dataset.dcTheme=t;try{localStorage.setItem('dc-theme',t)}catch{}});
function clear(){epoch++;rows=[];$('#board').hidden=true;for(const id of ['#stats','#audit-rows','#audit-time','#audit-matches'])$(id).replaceChildren()}
async function refresh(){
 clear();const token=epoch;$('#notice').textContent='管理権限を確認中…';
 try{
   if(!live||!sb)throw Error('not live');
   const {data:{session},error:sessionError}=await sb.auth.getSession();
   if(token!==epoch)return;
   if(sessionError||!session){location.replace('./login.html');return}
   user=session.user.id;
   const {data:authorized,error:authError}=await sb.rpc('dc_comment_d1_operator_self');
   if(token!==epoch)return;
   if(authError||authorized!==true)throw Error('not operator');
   const {data:record,error}=await sb.from('dc_software_audit_snapshot').select('captured_at,records').eq('id',1).maybeSingle();
   if(token!==epoch)return;
   if(error||!record||!Array.isArray(record.records)||record.records.length<200||record.records.length>300||new Set(record.records.map(x=>x?.id)).size!==record.records.length||record.records.some(x=>!x||typeof x.id!=='string'||typeof x.name!=='string'||typeof x.maker!=='string'||!Object.hasOwn(labels,x.status)))throw Error('invalid record');
   const timestamp=Date.parse(record.captured_at);
   if(!Number.isFinite(timestamp))throw Error('invalid timestamp');
   const stale=Date.now()-timestamp>26*3600000;
   rows=record.records.map(x=>({...x,status:x.status==='ok'&&(stale||(!Number.isFinite(Date.parse(x.last_success))||Date.now()-Date.parse(x.last_success)>26*3600000))?'blocked':x.status}));
   let liveNote='会員サーバーの自動監査：未接続',displayStamp=record.captured_at;
   try{
     const r=await fetch('https://members.denkicontrol.com/admin/members/software-audit',{headers:{Authorization:'Bearer '+session.access_token},credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.timeout(8000)});
     if(!r.ok)throw Error('server audit unavailable');const actual=await r.json();if(token!==epoch)return;
     if(!['disabled','native','import'].includes(actual.mode)||!Array.isArray(actual.records)||new Set(actual.records.map(x=>x.id)).size!==actual.records.length||!Number.isSafeInteger(actual.nativeRules)||!Number.isSafeInteger(actual.activeFresh))throw Error('server audit format');
     const mapped=new Map(actual.records.map(x=>[x.id,x]));
     if(actual.mode==='disabled'){liveNote='会員サーバーの定期監査：停止中（候補 '+actual.nativeRules+' 製品）'}else{
       liveNote='会員サーバーの定期監査：直近正常 '+actual.activeFresh+' 製品'+(actual.mode==='native'?' / 判定規則 '+actual.nativeRules+' 製品':'');
       const stamp=Date.parse(actual.snapshotAt);if(Number.isFinite(stamp)&&stamp>timestamp)displayStamp=actual.snapshotAt;
       rows=rows.map(x=>{const a=mapped.get(x.id);if(!a||a.automated!==true||!['ok','blocked','error'].includes(a.status))return x;
         const last=Date.parse(a.last_success),attempt=Date.parse(a.last_attempt),prior=Date.parse(x.last_checked);
         if(a.source!==x.source||!Number.isFinite(last)||(!Number.isFinite(attempt)&&a.live!==true)||Math.max(last,Number.isFinite(attempt)?attempt:0)<prior)return x;
         return {...x,version:a.version||x.version,last_success:a.last_success,last_checked:a.last_attempt||a.last_success,status:a.live===true&&a.status==='ok'?'ok':a.status==='blocked'?'blocked':'exception',reason:a.live===true?'会員サーバーの最新取得・版判定に合格。':'会員サーバーの取得未確認。前回確認値を保持。'};
       });
     }
   }catch{if(token!==epoch)return}
   render(displayStamp);$('#logout').hidden=false;
   $('#audit-time').textContent='記録最終日時：'+fmt(displayStamp)+'（日本時間）｜ '+liveNote;
   $('#notice').textContent=stale?'監査記録が古くなっています。再確認が必要です。':'本番監査記録（閲覧専用）｜最新保存結果を表示しています。';
 }catch{if(token===epoch){clear();$('#notice').textContent='管理者権限または監査記録の取得を確認できませんでした。'}}
}
$('#refresh').onclick=refresh;
if(live&&window.supabase){
 const SUPABASE_URL='https://pavitnsnmoaiospswiys.supabase.co',SUPABASE_KEY='sb_publishable_J3Muz4RVr7sqDsSTen1LNA_y_mgKAyG';
 sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
 sb.auth.onAuthStateChange((event,s)=>{if(event==='SIGNED_OUT'||(user&&s?.user?.id!==user)){clear();location.replace('./login.html')}});
 $('#logout').onclick=async()=>{clear();await sb.auth.signOut();location.replace('./login.html')};
 window.addEventListener('pagehide',clear);window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});
}
refresh();
