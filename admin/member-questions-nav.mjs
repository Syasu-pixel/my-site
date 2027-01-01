import {fileHeaders} from './support-files.mjs';
// Shared navigation for existing authenticated admin clients. No storage, polling or provider fallback.
const site='https://denkicontrol.com';
const endpoint='https://members.denkicontrol.com/admin/members/support';
const english=()=>document.documentElement.lang==='en';
const tr=(ja,en)=>english()?en:ja;
const initialized=new WeakSet();
export const isMemberQuestionsAdminPath=path=>/^\/admin\/(?:index|inquiries|comments|articles|cases|health|search|affiliate|modelike|members|software-audit|member-questions)?(?:\.html)?$/.test(path)&&path!=='/admin/.html';
export function memberQuestionsClient(client,fetcher=fetch){
 let generation=0,identity=null,live=false,pending=new Set(),deadline,timer;
 const watchers=new Set();
 function invalidate(){generation++;identity=null;live=false;clearTimeout(timer);for(const c of pending)c.abort();pending.clear();for(const cb of watchers)cb();}
 function onInvalidation(cb){watchers.add(cb);return ()=>watchers.delete(cb);}
 async function run(q='',body=null,options={}){
  const start=generation;
  const {data:{session}}=await client.auth.getSession();
  if(generation!==start||!session?.user?.id||typeof session.access_token!=='string'||!Number.isFinite(session.expires_at)||session.expires_at*1000<=Date.now())throw Error('unauthorized');
  if(identity&&identity!==session.user.id){invalidate();throw Error('unauthorized');}
  identity=session.user.id;deadline=session.expires_at*1000;live=true;
  clearTimeout(timer);timer=setTimeout(invalidate,Math.min(2147483647,Math.max(0,deadline-Date.now())));
  const c=new AbortController();pending.add(c);
  try{
   const r=await fetcher((options.attachment?endpoint+'-attachment'+(options.raw?'-upload':''):endpoint)+q,{method:body||options.raw?'POST':'GET',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',credentials:'omit',
      headers:{Authorization:'Bearer '+session.access_token,...(body?{'Content-Type':'application/json'}:{}),...options.headers},
      ...(options.raw?{body:options.raw}:body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.any([c.signal,AbortSignal.timeout(options.raw?60000:12000),...(options.signal?[options.signal]:[])])});
   if(r.status===401||r.status===403){if(options.attachment&&r.status===403){const err=await r.json().catch(()=>null);if(err?.error==='blocked'&&generation===start&&identity===session.user.id&&Date.now()<deadline&&live)throw Error('blocked');}invalidate();throw Error('unauthorized');}
   if(!r.ok){if(!options.attachment)throw Error('unavailable');const result=await r.json().catch(()=>null);throw Error(result?.error||'unavailable');}
   const data=options.binary?await r.blob():await r.json();
   if(generation!==start||identity!==session.user.id||Date.now()>=deadline||!live)throw Error('unauthorized');
   return data;
  }finally{pending.delete(c);}
 }
 return {run,invalidate,onInvalidation,attachmentStatus:()=>run('',{action:'status'},{attachment:true}),attachment:(number,action,payload={})=>run('',{number,action,payload:{scope:null,...payload}},{attachment:true,binary:action==='download'}),
  attachmentUpload:(number,record,signal)=>run('',null,{attachment:true,raw:record.file,headers:{...fileHeaders(record),'X-DC-Attachment-Number':number},signal})};
}
function paintBadge(slots,number){
 for(const {badge,anchor} of slots){
  const verified=Number.isSafeInteger(number)&&number>=0,positive=verified&&number>0;
  anchor.hidden=!verified;badge.hidden=!positive;badge.textContent=positive?String(number):'';
  if(positive)badge.setAttribute('aria-label',tr('未返信の会員スレッド '+number+'件',number+' conversations awaiting reply'));
  else badge.removeAttribute('aria-label');
  if(number===null)anchor.title=tr('未返信件数は未取得です','Awaiting-reply count unavailable');
  else anchor.removeAttribute('title');
 }
}
export function mountMemberQuestionsNav(client,{locationObject=location,transport=null}={}){
 if(locationObject.origin!==site||!isMemberQuestionsAdminPath(locationObject.pathname)||!client?.auth?.getSession||initialized.has(document))return null;
 const selected=/\/admin\/member-questions(?:\.html)?$/.test(locationObject.pathname);
 const navs=[...document.querySelectorAll('.side .nav,.mobile-admin-nav')];
 if(!navs.length)return null;
 initialized.add(document);
 const slots=navs.map(nav=>{
  const anchor=document.createElement('a');anchor.hidden=true;anchor.href='./member-questions.html'+(english()?'?lang=en':'');
  if(selected)anchor.setAttribute('aria-current','page');
  if(selected)anchor.classList.add('active');
  const label=document.createElement('span');label.textContent=tr('会員からの質問','Member questions');
  const badge=document.createElement('span');badge.hidden=true;badge.className='member-questions-badge';anchor.classList.add('member-questions-link');anchor.append(label,badge);
  const existing=[...nav.children].find(a=>a instanceof HTMLAnchorElement&&new URL(a.href).pathname.endsWith('/members.html'));
  if(existing)existing.after(anchor);else nav.append(anchor);
  return {anchor,badge};
 });
 const api=transport||memberQuestionsClient(client);
 let epoch=0,disabled=false;
 const set=n=>paintBadge(slots,n);
 const reset=()=>{epoch++;disabled=true;set(null);};api.onInvalidation(reset);
 async function refresh(){
  if(document.hidden)return;
  disabled=false;const seq=++epoch;set(null);
  try{const data=await api.run('?summary=1');if(disabled||seq!==epoch||!Number.isSafeInteger(data.pendingCount)||data.pendingCount<0)return;set(data.pendingCount);}
  catch{if(seq===epoch)set(null);}
 }
 client.auth.onAuthStateChange?.((event,session)=>{
  if(event==='SIGNED_OUT'||!session){api.invalidate();return;}
  if(event==='SIGNED_IN'||event==='USER_UPDATED'||event==='TOKEN_REFRESHED'){api.invalidate();setTimeout(()=>void refresh(),0);}
 });
 window.addEventListener('pagehide',()=>api.invalidate());
 window.addEventListener('pageshow',e=>{if(e.persisted)void refresh();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)api.invalidate();else void refresh();});
 document.addEventListener('dc-member-questions-updated',()=>void refresh());
 void refresh();
 return {set,refresh};
}
