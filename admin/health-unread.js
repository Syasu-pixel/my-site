(()=>{'use strict';const KEY='dc-health-ack-v1';const health=location.pathname.endsWith('/admin/health.html');const targets=[...document.querySelectorAll('a[href="./health.html"]')];if(!targets.length)return;let issues=[];const id=x=>[x.type||'',x.path||'',x.source||'',x.target||'',x.width||'',x.status||'',JSON.stringify(x.problems||[])].join('|');function seen(){try{return new Set(JSON.parse(localStorage.getItem(KEY)||'[]'))}catch{return new Set()}}function draw(){const read=seen(),count=issues.filter(x=>!read.has(id(x))).length;for(const a of targets){let b=a.querySelector('.health-unread-badge');if(!b){b=document.createElement('span');b.className='health-unread-badge';a.append(b)}b.textContent=count>99?'99+':String(count);b.hidden=count===0;b.setAttribute('aria-label','未確認のサイト異常 '+count+'件')}const button=document.getElementById('health-acknowledge');if(button){button.disabled=!count;button.textContent=count?'確認済みにする（'+count+'件）':'すべて確認済み'}}async function refresh(){try{const r=await fetch('../assets/data/site-health.json',{cache:'no-store'});if(!r.ok)throw Error('health');const d=await r.json();issues=Array.isArray(d.issues)?d.issues:[];draw()}catch{for(const a of targets){const b=a.querySelector('.health-unread-badge');if(b)b.hidden=true}}}window.dcHealthUnread={refresh,acknowledge(){const set=seen();for(const x of issues)set.add(id(x));localStorage.setItem(KEY,JSON.stringify([...set].slice(-1000)));draw()}};refresh();document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});})();

// Keep the management badge on the same desktop/mobile navigation as site health.
(() => {
 'use strict';
 const path=location.pathname;
 if(location.origin!=='https://denkicontrol.com'||!/^\/admin\/(?:index\.html|cases\.html|search\.html|articles\.html|health\.html|comments\.html)?$/.test(path))return;
 const links=[...document.querySelectorAll('a[href="./comments.html"]')];
 if(!links.length)return;
 const endpoint='https://comments.denkicontrol.com/api/article-comments/moderation?summary=pending';
 const badges=links.map(link=>{
  const badge=document.createElement('span');
  badge.className='health-unread-badge';badge.hidden=true;
  link.append(badge);return badge;
 });
 let client=null,active=null,identity=null,generation=0;
 function draw(count){
  for(const badge of badges){
   const visible=Number.isSafeInteger(count)&&count>0;
   badge.hidden=!visible;badge.textContent=visible?String(count):'';
   if(visible)badge.setAttribute('aria-label','承認待ちコメント '+count+'件');
   else badge.removeAttribute('aria-label');
  }
 }
 function clear(){
  generation++;active?.abort();active=null;draw(null);
 }
 async function refresh(){
  if(!client||document.hidden)return;
  const stamp=++generation;
  active?.abort();const pending=new AbortController();active=pending;
  const timer=setTimeout(()=>pending.abort(),8000);
  const current=()=>stamp===generation&&active===pending&&!pending.signal.aborted;
  try{
   const {data,error}=await client.auth.getSession();
   if(!current())return;
   const session=data?.session,user=session?.user;
   if(error||!user||user.is_anonymous!==false||typeof user.id!=='string'||typeof session.access_token!=='string'||!session.access_token)throw Error('no session');
   if(identity!==user.id){draw(null);identity=user.id;}
   const r=await fetch(endpoint,{method:'GET',mode:'cors',cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',
    headers:{Authorization:'Bearer '+session.access_token},signal:pending.signal});
   if(!current())return;
   if(!r.ok||r.url!==endpoint||r.redirected||!/^application\/json(?:\s*;|$)/i.test(r.headers.get('Content-Type')??''))throw Error('unavailable');
   const result=await r.json();
   if(!current())return;
   if(!result||Object.keys(result).length!==1||!Number.isSafeInteger(result.pending)||result.pending<0)throw Error('invalid count');
   draw(result.pending);
  }catch{if(stamp===generation)draw(null);}
  finally{clearTimeout(timer);if(active===pending){if(pending.signal.aborted)draw(null);active=null;}}
 }
 function bind(sb){
  if(client||!sb?.auth?.getSession||!sb.auth.onAuthStateChange)return;
  client=sb;
  sb.auth.onAuthStateChange((event,session)=>{
   const next=session?.user?.id??null;
   if(event==='SIGNED_OUT'||!next){identity=null;clear();return;}
   if(next!==identity){clear();identity=next;}
   if(['INITIAL_SESSION','SIGNED_IN','TOKEN_REFRESHED','USER_UPDATED'].includes(event))setTimeout(()=>void refresh(),0);
  });
  void refresh();
 }
 window.dcCommentPending={bind,refresh};
 if(typeof sb!=='undefined')bind(sb);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh();});
 window.addEventListener('pagehide',clear);
 window.addEventListener('pageshow',event=>{if(event.persisted)void refresh();});
})();
