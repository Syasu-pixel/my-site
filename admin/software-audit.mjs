import {mountMemberQuestionsNav} from './member-questions-nav.mjs';
import {labels,validateSaved,validateActual,auditView,cloudSummary} from './software-audit-state.mjs';
let rows=[],sb,user,epoch=0;
const live=location.origin==='https://denkicontrol.com';
const $=s=>document.querySelector(s);
const fmt=v=>v&&Number.isFinite(Date.parse(v))?new Date(v).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}):'—';
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
function render(view){
  rows=view.rows;
  $('#stats').replaceChildren();$('#audit-maker').replaceChildren(el('option','全メーカー'));$('#audit-maker').firstChild.value='';
  const counters=[['全製品',rows.length],...Object.entries(labels).map(([k,label])=>[label,view.counts[k]])];
  for(const [label,n] of counters){const d=el('div');d.append(el('small',label),el('b',String(n)));$('#stats').append(d)}
  const mode={disabled:'停止中',native:'ネイティブ',import:'外部取り込み',unreachable:'接続未確認'}[view.mode];
  $('#audit-time').replaceChildren(el('div',cloudSummary(view.cloud,fmt)),el('div','保存記録：'+fmt(view.savedAt)+'（JST）｜会員サーバーのネイティブ定期監査：'+mode+(view.rules===null?'':'・判定規則 '+view.rules+' 製品')+'｜会員サーバー実監査完了：'+fmt(view.lastActual)+'（JST）'));
  for(const maker of [...new Set(rows.map(x=>x.maker))].sort((a,b)=>a.localeCompare(b,'ja'))){const option=el('option',maker);option.value=maker;$('#audit-maker').append(option)}
  $('#notice').replaceChildren();$('#notice').classList.toggle('audit-warning',view.warnings.length>0);
  if(view.warnings.length){const ul=el('ul');for(const text of view.warnings)ul.append(el('li',text));$('#notice').append(ul)}
  else $('#notice').textContent='本番監査記録（閲覧専用）｜最後の公式確認結果を表示しています。';
  const selected=new URLSearchParams(location.search).get('state');if(selected&&Object.hasOwn(labels,selected))$('#audit-state').value=selected;
  $('#board').hidden=false;draw();
}
function draw(){
 const q=$('#audit-search').value.normalize('NFKC').toLowerCase(),maker=$('#audit-maker').value,status=$('#audit-state').value;
 const filtered=rows.filter(x=>(!maker||x.maker===maker)&&(!status||x.status===status)&&(x.name+' '+x.maker).normalize('NFKC').toLowerCase().includes(q));
 $('#audit-matches').textContent=filtered.length+' 件';$('#audit-rows').replaceChildren();
 for(const r of filtered){
  const tr=el('tr');const name=el('td');name.append(el('strong',r.name),el('small',r.maker));const status=el('td');status.append(el('span',labels[r.status],['ok','updated'].includes(r.status)?'audit-tag ok':'audit-tag warn'));
  const checked=el('td');checked.append(el('div','最終正常取得 '+fmt(r.last_success)),el('small','最終監査 '+fmt(r.last_checked)));
  const evidence=el('td');if(typeof r.source==='string'&&/^https:\/\//i.test(r.source)){const link=el('a','公式更新元');link.href=r.source;link.target='_blank';link.rel='noopener noreferrer';evidence.append(link)}evidence.append(el('small',r.reason));if(r.cloudChange)evidence.append(el('small','直近の確認済み更新：'+r.cloudChange.previousVersion+' → '+r.cloudChange.newVersion+' ｜ '+fmt(r.cloudChange.observedAt)+' JST'));
  tr.append(name,status,el('td',r.version||'—'),checked,evidence);$('#audit-rows').append(tr);
 }
}
for(const id of ['#audit-search','#audit-maker','#audit-state'])$(id).addEventListener('input',draw);
$('#theme').addEventListener('click',()=>{const t=document.documentElement.dataset.dcTheme==='dark'?'light':'dark';document.documentElement.dataset.dcTheme=t;try{localStorage.setItem('dc-theme',t)}catch{}});
function clear(){epoch++;rows=[];$('#board').hidden=true;$('#notice').classList.remove('audit-warning');for(const id of ['#stats','#audit-rows','#audit-time','#audit-matches'])$(id).replaceChildren()}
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
   if(error)throw Error('saved audit unavailable');
   const now=Date.now();validateSaved(record,now);
   let actual=null;
   try{
     const r=await fetch('https://members.denkicontrol.com/admin/members/software-audit',{headers:{Authorization:'Bearer '+session.access_token},credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.timeout(8000)});
     if(!r.ok)throw Error('server audit unavailable');const data=await r.json();if(token!==epoch)return;
     actual=validateActual(data);
   }catch{if(token!==epoch)return}
   if(token!==epoch)return;
   const {data:{session:currentSession},error:currentError}=await sb.auth.getSession();if(token!==epoch)return;
   if(currentError||currentSession?.user?.id!==session.user.id)throw Error('session changed');
   const {data:stillAllowed,error:roleError}=await sb.rpc('dc_comment_d1_operator_self');if(token!==epoch)return;
   if(roleError||stillAllowed!==true)throw Error('operator revoked');
   const view=auditView(record,actual,now);render(view);$('#logout').hidden=false;
 }catch{if(token===epoch){clear();$('#notice').textContent='管理者権限または監査記録の取得を確認できませんでした。'}}
}
$('#refresh').onclick=refresh;
if(live&&window.supabase){
 const SUPABASE_URL='https://pavitnsnmoaiospswiys.supabase.co',SUPABASE_KEY='sb_publishable_J3Muz4RVr7sqDsSTen1LNA_y_mgKAyG';
 sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
 mountMemberQuestionsNav(sb);
 sb.auth.onAuthStateChange((event,s)=>{if(event==='SIGNED_OUT'||(user&&s?.user?.id!==user)){clear();location.replace('./login.html')}});
 $('#logout').onclick=async()=>{clear();await sb.auth.signOut();location.replace('./login.html')};
 window.addEventListener('pagehide',clear);window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});
}
refresh();
