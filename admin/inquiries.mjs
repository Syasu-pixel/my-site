const API='https://gxworks2-support-api.syasuta0819.workers.dev/admin/inquiries';
const REPLY_FROM='support@denkicontrol.com';
const RETRY_MS=15*60*1000;
const SITE='https://denkicontrol.com';
const ID=/^WEB-\d{8}-[A-F0-9]{8}$/;
const USER=/^[a-z0-9-]{1,90}$/i;
const fmt=new Intl.DateTimeFormat('ja-JP',{timeZone:'Asia/Tokyo',dateStyle:'medium',timeStyle:'short'});
const validRows=data=>data?.ok===true&&typeof data.hasMore==='boolean'&&Array.isArray(data.inquiries)&&data.inquiries.length<=100&&data.inquiries.every(r=>ID.test(r.case_number)&&Number.isFinite(Date.parse(r.accepted_at)))&&new Set(data.inquiries.map(r=>r.case_number)).size===data.inquiries.length;
const date=value=>fmt.format(new Date(value));
export function inquiryReplyAddress(entry){
 const to=typeof entry?.customer_email==='string'?entry.customer_email:'';
 if(entry?.reply_wanted!==1||!ID.test(entry?.case_number??'')||to.length>254)return '';
 const parts=to.split('@');
 if(parts.length!==2||!/^[A-Za-z0-9_+-]+(?:\.[A-Za-z0-9_+-]+)*$/.test(parts[0])||parts[0].length>64||!/^(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$/.test(parts[1]))return '';
 return to;
}
function el(tag,value,cls){
 const node=document.createElement(tag);
 if(value!=null)node.textContent=value;
 if(cls)node.className=cls;
 return node;
}
export function mountInquiryAdmin(client,{fetcher=fetch}={}){
 const box=document.querySelector('[data-inquiry-inbox]');
 const links=[...document.querySelectorAll('a[href="./inquiries.html"]')];
 if(!box&&!links.length)return;
 const badges=links.map(a=>{const b=el('span',null,'health-unread-badge');b.hidden=true;a.append(b);return b;});
 const count=box?.querySelector('[data-inquiry-count]'),list=box?.querySelector('[data-inquiry-list]');
 const status=box?.querySelector('[data-inquiry-status]'),limit=box?.querySelector('[data-inquiry-limit]');
 let rows=[],hasMore=false,user='',loaded=false,generation=0,detailGeneration=0,controller,detailController,expiryTimer,read=new Set(),localOk=true,detailId='',expanded,expandedButton;
 const attempts=new Map();
 const key=()=>'dc.inquiries.checked.v1:'+user;
 function readCheckmarks(){
  try{
   const saved=JSON.parse(localStorage.getItem(key())??'[]');
   if(!Array.isArray(saved))return new Set();
   return new Set(saved.filter(x=>typeof x==='string'&&ID.test(x)).slice(-500));
  }catch{localOk=false;return read;}
 }
 function message(value){
  if(status){status.textContent=value;status.hidden=!value;}
 }
 function drawCount(){
  const n=rows.filter(r=>!read.has(r.case_number)).length;
  if(count)count.textContent=loaded?'未確認 '+n+'件'+(hasMore?'（最新100件）':''):'';
  for(const b of badges){
   b.hidden=!loaded||!n;
   b.textContent=b.hidden?'':String(n)+(hasMore?'＊':'');
   if(!b.hidden)b.setAttribute('aria-label','未確認のお問い合わせ '+n+'件'+(hasMore?'（最新100件）':''));
   else b.removeAttribute('aria-label');
  }
 }
 function closeDetail(){
  detailGeneration++;detailController?.abort();detailController=null;
  expandedButton?.setAttribute('aria-expanded','false');
  expanded?.remove();expanded=null;expandedButton=null;detailId='';
 }
 function clear(){
  generation++;controller?.abort();controller=null;clearTimeout(expiryTimer);expiryTimer=null;closeDetail();
  loaded=false;rows=[];hasMore=false;list?.replaceChildren();if(limit)limit.hidden=true;
  drawCount();
 }
 async function session(){
  const {data,error}=await client.auth.getSession();
  const s=data?.session;
  if(error||s?.user?.is_anonymous!==false||typeof s.user.id!=='string'||!USER.test(s.user.id)||typeof s.access_token!=='string'||!s.access_token||!Number.isFinite(s.expires_at)||s.expires_at*1000<=Date.now())return null;
  return s;
 }
 async function api(path,s,ctl){
  const result=await fetcher(API+path,{method:'GET',mode:'cors',cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',headers:{Authorization:'Bearer '+s.access_token},signal:ctl.signal});
  if(result.status===401||result.status===403){const e=new Error();e.denied=true;throw e;}
  if(!result.ok||result.redirected||result.url!==API+path)throw new Error();
  return result.json();
 }
 function mark(id){
  const existing=readCheckmarks();existing.add(id);read=existing;
  try{localStorage.setItem(key(),JSON.stringify([...read].slice(-500)));localOk=true;}
  catch{localOk=false;}
  renderRows();drawCount();
  const next=[...list.querySelectorAll('button[data-record]')].find(b=>b.dataset.record===id);
  next?.focus();
  message(localOk?'確認済みにしました。':'このページ内で確認済みにしました。ブラウザーには保存できません。');
 }
 function compose(d,to,trigger){
  const id=d.case_number, who=user, container=expanded, seq=detailGeneration;
  const attemptKey=who+':'+id;
  const panel=el('section',null,'inquiry-compose'), title=el('h2','返信メールを作成');
  title.tabIndex=-1;
  const envelope=el('dl');
  envelope.append(el('dt','差出人（固定）'),el('dd',REPLY_FROM),el('dt','宛先'),el('dd',to));
  const fields=el('form'); fields.autocomplete='off';
  const subject=el('input');subject.type='text';subject.required=true;subject.maxLength=180;subject.value='Re: ['+id+']';
  const body=el('textarea');body.required=true;body.maxLength=8000;body.rows=6;
  const sl=el('label','件名'),bl=el('label','本文');
  sl.append(subject);bl.append(body);
  const review=el('button','送信内容を確認');review.type='submit';
  const cancel=el('button','閉じる');cancel.type='button';
  const status=el('p');status.setAttribute('role','status');
  const details=el('div',null,'inquiry-confirm');details.hidden=true;
  const preview=el('p',null,'inquiry-reply-text');
  const confirm=el('button','この内容で送信');confirm.type='button';
  const edit=el('button','編集に戻る');edit.type='button';
  details.append(el('strong','送信前の確認'),preview,confirm,edit);
  fields.append(sl,bl,review);
  panel.append(title,envelope,fields,details,cancel,status);
  container.append(panel);trigger.disabled=true;
  const current=()=>seq===detailGeneration&&who===user&&panel.isConnected;
  const close=()=>{panel.remove();trigger.disabled=false;trigger.focus();};
  cancel.onclick=close;
  const showReview=(payload)=>{
   fields.hidden=true;details.hidden=false;
   preview.textContent='件名：'+payload.subject+'\n\n'+payload.text;
   confirm.focus();
  };
  function paint(attempt){
   const state=attempt.state;
   showReview(attempt.payload);
   edit.hidden=true;
   confirm.hidden=state==='accepted'||state==='pending'||state==='blocked'||state==='expired';
   confirm.textContent='同じ内容で再確認';
   status.textContent=state==='accepted'?'メールを送信サービスが受け付けました。'
     :state==='pending'?'送信結果を確認しています…'
     :state==='blocked'?'送信できませんでした。管理者設定または受付内容を確認してください。'
     :state==='expired'?'送信結果を確定できません。重複を避けるため、この画面からは再送しないでください。'
     :'送信結果を確定できません。同じ内容で再確認すれば二重送信を防げます（15分以内）。';
   if(state==='rejected'){edit.hidden=false;confirm.hidden=true;status.textContent='送信サービスが受け付けませんでした。内容を見直してください。';}
   if(state==='accepted'||state==='blocked'||state==='expired')cancel.focus();
  }
  let draft;
  let restored=attempts.get(attemptKey);
  if(restored){
   if(restored.payload.confirmedRecipient!==to){panel.remove();trigger.disabled=true;container.append(el('p','宛先が変更されたため、送信状況を確認してください。','muted'));return;}
   subject.value=restored.payload.subject;body.value=restored.payload.text;
   paint(restored);
   if(restored.state==='pending') restored.done?.then(()=>{if(current()&&attempts.get(attemptKey)===restored)paint(restored);});
  }else title.focus();
  fields.onsubmit=e=>{
   e.preventDefault();
   if(!current()||attempts.has(attemptKey)||!subject.value.trim()||!body.value.trim())return;
   draft={subject:subject.value.trim(),text:body.value.trim(),confirmedRecipient:to};
   details.hidden=false;edit.hidden=false;confirm.hidden=false;
   confirm.textContent='この内容で送信';
   status.textContent='';
   showReview(draft);
  };
  edit.onclick=()=>{
   const saved=attempts.get(attemptKey);
   if(!current()||(saved&&saved.state!=='rejected'))return;
   attempts.delete(attemptKey);draft=null;fields.hidden=false;details.hidden=true;status.textContent='';subject.focus();
  };
  confirm.onclick=()=>{
   if(!current())return;
   let at=attempts.get(attemptKey);
   if(at&&at.state!=='uncertain')return;
   if(at&&Date.now()-at.payload.issuedAt>RETRY_MS){at.state='expired';paint(at);return;}
   if(!at){
    if(!draft)return;
    at={payload:{...draft,key:crypto.randomUUID(),issuedAt:Date.now()},state:'pending'};
    attempts.set(attemptKey,at);
   }
   at.state='pending';paint(at);
   at.done=(async()=>{
    const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),20000);
    try{
     const s=await session();
     if(!current()||!s||s.user.id!==who){at.state='blocked';return;}
     const path='/'+id+'/reply';
     const result=await fetcher(API+path,{method:'POST',mode:'cors',cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',headers:{Authorization:'Bearer '+s.access_token,'Content-Type':'application/json'},body:JSON.stringify(at.payload),signal:ctl.signal});
     if(result.redirected||result.url!==API+path)throw new Error();
     const response=await result.json();
     at.state=result.ok&&response?.ok===true?'accepted'
      :response?.code==='REPLY_EXPIRED'?'expired'
      :response?.code==='REPLY_REJECTED'||response?.code==='REPLY_INPUT'?'rejected'
      :result.status===401||result.status===403||['REPLY_DISABLED','REPLY_CONFLICT','REPLY_UNAVAILABLE','REPLY_RECIPIENT_CHANGED'].includes(response?.code)?'blocked':'uncertain';
    }catch{at.state='uncertain';}
    finally{clearTimeout(timer);if(current())paint(at);}
   })();
  };
 }
 async function open(row,button){
  const id=row.case_number;
  if(detailId===id){closeDetail();return;}
  closeDetail();
  const seq=detailGeneration,who=user;
  detailId=id;expandedButton=button;expanded=el('section',null,'inquiry-content');
  expanded.id='inquiry-detail-'+id;
  expanded.append(el('p','内容を読み込んでいます…'));
  button.after(expanded);button.setAttribute('aria-expanded','true');
  const ctl=new AbortController();detailController=ctl;
  const timer=setTimeout(()=>ctl.abort(),8000);
  const current=()=>seq===detailGeneration&&who===user&&expanded&&button.isConnected;
  try{
   const s=await session();
   if(!current())return;
   if(!s||s.user.id!==who){clear();message('ログインし直してから更新してください。');return;}
   const data=await api('/'+id,s,ctl);
   if(!current())return;
   if(data?.ok!==true||data.inquiry?.case_number!==id)throw new Error();
   const d=data.inquiry,dl=el('dl');
   for(const [label,value] of [['お名前',d.customer_name],['会社',d.company],['返信先',d.customer_email],['お問い合わせ内容',d.summary]]){
    dl.append(el('dt',label),el('dd',typeof value==='string'&&value?value:'—'));
   }
   const replyChoice=d.reply_wanted===1?'希望する':d.reply_wanted===0?'返信不要':'未記録（受付通知メールで確認）';
   dl.append(el('dt','返信希望'),el('dd',replyChoice));
   expanded.replaceChildren(dl);
   const to=inquiryReplyAddress(d);
   if(to&&data.reply_enabled===true){
    const reply=el('button','返信メールを作成','inquiry-reply');
    reply.type='button';reply.onclick=()=>compose(d,to,reply);
    expanded.append(reply);
   }else if(d.reply_wanted===1){
    expanded.append(el('p',to?'現在この画面から返信を送れません。':'このアドレスは自動入力できません。受付通知メールから返信先をご確認ください。','muted'));
   }
   if(!read.has(id)){
    const confirm=el('button','確認済みにする');confirm.type='button';confirm.onclick=()=>mark(id);
    expanded.append(confirm);
   }
  }catch(e){
   if(current()){
    if(e.denied){clear();message('管理者のログインを確認してから更新してください。');}
    else expanded.replaceChildren(el('p','内容を読み込めませんでした。閉じてからもう一度お試しください。'));
   }
  }finally{clearTimeout(timer);}
 }
 function renderRows(){
  if(!list)return;
  closeDetail();list.replaceChildren();
  for(const row of rows){
   const record=el('li'),button=el('button',null,'record');
   const id=row.case_number;
   button.dataset.record=id;button.type='button';
   button.setAttribute('aria-expanded','false');
   button.setAttribute('aria-controls','inquiry-detail-'+id);
   button.append(el('strong',row.category||'一般のお問い合わせ'),el('small',date(row.accepted_at)+' ｜ '+id));
   if(!read.has(id))button.append(el('small','未確認','new'));
   button.onclick=()=>void open(row,button);
   record.append(button);list.append(record);
  }
  if(limit)limit.hidden=!hasMore;
 }
 async function refresh(showLoading=false){
  clear();
  if(document.hidden)return;
  if(showLoading)message('読み込み中…');
  const seq=generation,ctl=new AbortController();controller=ctl;
  const timer=setTimeout(()=>ctl.abort(),8000);
  try{
   const s=await session();
   if(seq!==generation)return;
   if(!s){user='';message('管理者のログインが必要です。');return;}
   if(s.user.id!==user){read=new Set();localOk=true;attempts.clear();}
   user=s.user.id;read=readCheckmarks();
   const data=await api('',s,ctl);
   if(seq!==generation||ctl.signal.aborted)return;
   if(!validRows(data))throw new Error();
   rows=data.inquiries;hasMore=data.hasMore;loaded=true;
   expiryTimer=setTimeout(()=>{clear();message('ログインし直してから更新してください。');},Math.min(2147483647,Math.max(0,s.expires_at*1000-Date.now())));
   renderRows();drawCount();message(rows.length?'':'まだお問い合わせはありません。');
  }catch(e){
   if(seq===generation)message(e.denied?'管理者のログインを確認してください。':'お問い合わせを読み込めませんでした。「更新」をお試しください。');
  }finally{clearTimeout(timer);if(controller===ctl)controller=null;}
 }
 box?.querySelector('[data-inquiry-refresh]')?.addEventListener('click',()=>void refresh(true));
 document.getElementById('inquiryTheme')?.addEventListener('click',()=>{
  const root=document.documentElement,t=root.dataset.dcTheme==='dark'?'light':'dark';
  root.dataset.dcTheme=t;try{localStorage.setItem('dc-theme',t);}catch{}
 });
 window.addEventListener('storage',e=>{if(user&&loaded&&e.key===key()){read=readCheckmarks();renderRows();drawCount();}});
 window.addEventListener('pagehide',()=>{clear();message('');});
 window.addEventListener('pageshow',e=>{if(e.persisted)void refresh(true);});
 // On menu pages the badge refreshes on re-entry; don't erase open inbox details when switching windows.
 document.addEventListener('visibilitychange',()=>{if(!box){if(document.hidden)clear();else void refresh();}});
 client.auth.onAuthStateChange?.((event,s)=>{
  if(event==='SIGNED_OUT'||event==='SIGNED_IN'&&s?.user?.id!==user||event==='USER_UPDATED'&&s?.user?.id!==user){
   clear();user='';read=new Set();attempts.clear();
   const redirect=event==='SIGNED_OUT';
   if(redirect)message('管理者のログインが必要です。');
   else setTimeout(()=>void refresh(true),0);
  }
 });
 return refresh(true);
}
if(typeof location!=='undefined'&&location.origin===SITE&&/^\/admin\/(?:index\.html|inquiries\.html|comments\.html|articles\.html|cases\.html|health\.html|search\.html)?$/.test(location.pathname)&&window.supabase?.createClient) {
 const client=typeof sb!=='undefined'&&sb?.auth?sb:window.supabase.createClient('https://pavitnsnmoaiospswiys.supabase.co','sb_publishable_J3Muz4RVr7sqDsSTen1LNA_y_mgKAyG',{auth:{persistSession:true,autoRefreshToken:false,detectSessionInUrl:false}});
 if(document.querySelector('[data-inquiry-inbox]'))window.dcCommentPending?.bind?.(client);
 void mountInquiryAdmin(client);
}
