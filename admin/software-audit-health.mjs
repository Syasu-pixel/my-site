import {auditView,validateSaved,validateActual,softwareIssues,cloudSummary} from './software-audit-state.mjs';
let epoch=0,user=null,bound=false;
const live=location.origin==='https://denkicontrol.com',$=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
const fmt=v=>v&&Number.isFinite(Date.parse(v))?new Date(v).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}):'—';
function clear(){epoch++;$('software-health-count').textContent='—';$('software-health-count').className='warn';$('software-health-issues').replaceChildren();$('software-health-panel').hidden=true;}
function status(text){$('software-health-issues').replaceChildren(el('div',text,'empty warn'));$('software-health-panel').hidden=false}
export async function refreshSoftwareHealth(sb){
 clear();const token=epoch;
 if(!live||!sb)return;
 try{
  if(!bound){bound=true;sb.auth.onAuthStateChange((event,s)=>{if(event==='SIGNED_OUT'||(user&&s?.user?.id!==user)){clear();user=null}});window.addEventListener('pagehide',clear);window.addEventListener('pageshow',e=>{if(e.persisted)refreshSoftwareHealth(sb)})}
  const {data:{session},error}=await sb.auth.getSession();if(token!==epoch)return;
  if(error||!session)return;user=session.user.id;
  const {data:allowed,error:authError}=await sb.rpc('dc_comment_d1_operator_self');if(token!==epoch)return;
  if(authError||allowed!==true)return; // Never show operator audit data to a signed-in nonoperator.
  const {data:record,error:savedError}=await sb.from('dc_software_audit_snapshot').select('captured_at,records').eq('id',1).maybeSingle();if(token!==epoch)return;
  if(savedError)throw Error('saved unavailable');const now=Date.now();validateSaved(record,now);
  let actual=null;
  try{const r=await fetch('https://members.denkicontrol.com/admin/members/software-audit',{headers:{Authorization:'Bearer '+session.access_token},credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('audit unavailable');actual=validateActual(await r.json());}catch{}
  if(token!==epoch)return;
  const {data:{session:current},error:currentError}=await sb.auth.getSession();if(token!==epoch)return;
  if(currentError||current?.user?.id!==session.user.id){clear();return}
  const {data:stillAllowed,error:roleError}=await sb.rpc('dc_comment_d1_operator_self');if(token!==epoch)return;
  if(roleError||stillAllowed!==true){clear();return}
  const view=auditView(record,actual,now),issues=softwareIssues(view),count=$('software-health-count');
  count.textContent=issues.length+'件';count.className=issues.length?'bad':view.warnings.length?'warn':'ok';
  const box=$('software-health-issues');box.replaceChildren(el('div',cloudSummary(view.cloud,fmt),'empty'));
  const operationWarnings=view.warnings.filter(x=>!x.startsWith('取得異常 '));if(operationWarnings.length){const note=el('div',undefined,'empty warn');note.append(el('strong','監査稼働・記録の注意（取得異常件数には加算しません）'));const ul=el('ul');for(const warning of operationWarnings)ul.append(el('li',warning));note.append(ul);box.append(note)}
  if(!issues.length)box.append(el('div',view.warnings.length?'確認済みの取得異常はありません。監査稼働状況は上の注意を確認してください。':'現在確認できた取得異常はありません。','empty'));
  for(const r of issues){
   const item=el('div',undefined,'issue');item.append(el('span','ソフト取得異常','badge'));const detail=el('div');detail.append(el('h4',r.name+' ｜ '+r.maker),el('p','異常記録：'+fmt(r.last_checked)+' JST ｜ 最終正常取得：'+fmt(r.last_success)+' JST ｜ 最終確認版：'+(r.version||'—')),el('p',r.reason));item.append(detail);
   const actions=el('div',undefined,'actions'),link=el('a','ソフト監査を確認');link.href='./software-audit.html?state=exception';actions.append(link);item.append(actions);box.append(item);
  }
  if(issues.length&&$('overall').textContent!=='取得失敗'){$('overall').textContent='要確認';$('overall').className='warn'}
  $('software-health-panel').hidden=false;
 }catch{if(token===epoch){$('software-health-count').textContent='未確認';status('ソフト監査の記録を取得できませんでした。異常なしとは判断できません。')}}
}
