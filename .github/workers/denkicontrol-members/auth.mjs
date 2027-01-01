import {sealAddress,reserveMessage} from './release/notice.mjs';
const bytes = new TextEncoder();
// Tie new pilot challenges to the specific bilingual notice shown at registration.
const draftTerms='pilot-20261215-9d381f81';
const asHex = data => Array.from(new Uint8Array(data), n=>n.toString(16).padStart(2,'0')).join('');
const random = () => asHex(crypto.getRandomValues(new Uint8Array(32)));
function pin() {
  const n = new Uint32Array(1);
  do { crypto.getRandomValues(n); } while (n[0]>=4200000000);
  return String(n[0]%100000000).padStart(8,'0');
}
export function check(ok, status=400, reason='invalid') {
  if (!ok) throw Object.assign(new Error(reason), {status});
}
export function shape(data, keys) {
  check(data && typeof data==='object' && !Array.isArray(data) &&
    Object.keys(data).length===keys.length && keys.every(k=>Object.hasOwn(data,k)));
}
export function email(value) {
  if(typeof value!=='string'||value.length>512||/[\u0000-\u001f\u007f]/.test(value))return '';
  const parts=value.trim().split('@');
  if(parts.length!==2)return '';
  const [local,domain]=parts;
  // Unquoted ASCII local parts. Do not fold dots or strip +aliases.
  if(!local||local.length>64||!/^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(local)||
     local.startsWith('.')||local.endsWith('.')||local.includes('..'))return '';
  // Convert international domain labels only, never the mailbox itself.
  if(!domain||/[^\p{L}\p{N}\p{M}.\-\u3002\uff0e\uff61]/u.test(domain))return '';
  let host;
  try{host=new URL('https://'+domain+'/').hostname}catch{return ''}
  const labels=host.split('.');
  if(labels.length<2||host.length>253||!labels.every(x=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(x))||
    !/^(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/.test(labels.at(-1)))return '';
  const result=local.toLowerCase()+'@'+host;
  return result.length<=254?result:'';
}
const cookieName='__Host-dcMember', challengeName='__Host-dcChallenge';
const ownerCookie='__Host-dcOwner';
export async function ownerStoreFor(request,route,data,env){
  if(env.RELEASE_VERSION!=='member-v1'||env.OWNER_SCOPE_ENABLED!=='1'||!env.OWNER_MEMBERS||env.OWNER_MEMBERS===env.MEMBERS)return false;
  if(route==='/request')return email(data?.email)===email(env.OWNER_EMAIL);
  if(route==='/verify'||route==='/prefill'){
    // All addresses receive the SAME unprivileged challenge cookie. Never expose owner
    // identity via response headers. Resolve its store by the random request HMAC.
    const nonce=readCookie(request,challengeName);if(!nonce)return false;
    const key=await crypto.subtle.importKey('raw',bytes.encode(env.MEMBER_KEY),{name:'HMAC',hash:'SHA-256'},false,['sign']);
    const requestKey=asHex(await crypto.subtle.sign('HMAC',key,bytes.encode(JSON.stringify(['request',nonce]))));
    if(await env.MEMBERS.prepare('SELECT 1 FROM dc_challenge WHERE request_key=?').bind(requestKey).first())return false;
    return !!await env.OWNER_MEMBERS.prepare('SELECT 1 FROM dc_challenge WHERE request_key=?').bind(requestKey).first();
  }
  return !!readCookie(request,ownerCookie);
}
const lifetime=12*60*60, personalLifetime=90*86400;
const cookie=(name,value,maxAge)=>name+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Strict'+(maxAge===null?'':'; Max-Age='+maxAge);
function readCookie(request,name) {
  const matches=(request.headers.get('Cookie')||'').split(';').map(v=>v.trim()).filter(v=>v.startsWith(name+'='));
  const value=matches[0]?.slice(name.length+1);
  return matches.length===1 && /^[a-f0-9]{64}$/.test(value) ? value : '';
}
export function ready(env,url) {
  return (env.MODE==='owners'||(env.MODE==='invitation'&&env.PILOT_ORIGIN===url.origin&&url.hostname!=='denkicontrol-members.syasuta0819.workers.dev')) && env.MEMBERS && url.protocol==='https:' &&
    env.MEMBER_ORIGIN===url.origin && /^[0-9a-f]{64}$/.test(env.MEMBER_KEY||'') &&
    email(env.OWNER_EMAIL) && email(env.MAIL_FROM) && env.RESEND_API_KEY;
}
async function deliver(env,to,code,language,ticket,transport=fetch) {
  const en=language==='en', t=(ja,eng)=>en?eng:ja;
  const brand=t('電気コントロール サポート','Denki Control Support');
  const url=env.MEMBER_ORIGIN+(en?'/en':'')+'/account-check/#fill='+ticket;
  const title=t('ログイン確認コード','Your sign-in code');
  const lead=t('確認コードをリクエストしたブラウザで、下のボタンを開いてください。','Use the button below in the same browser where you requested this code.');
  const label=t('コードを入力した状態で開く','Open the code entry page');
  const finish=t('8桁が入力されたら「ログイン」を押してください。','Once the eight digits appear, select Sign in.');
  const manual=t('別の端末でメールを開いた場合は、元の画面の「8桁のコード」欄に上の数字を入力してください。','Reading this on another device? Enter the digits above in the original 8-digit code field.');
  const expiry=t('有効期限は発行から10分です。','This code expires in 10 minutes.');
  const warning=t('コードとリンクは誰にも共有しないでください。心当たりがない場合は、このメールを破棄してください。','Never share this code or link. If you did not request it, ignore this message.');
  const html=`<!doctype html><html lang="${language}"><body style="margin:0;background:#edf3f7;color:#142c43;font:16px/1.7 Arial,sans-serif">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:24px 10px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;background:#fff;border-radius:14px">
<tr><td style="background:#112e48;color:white;border-top:5px solid #19b6a4;padding:18px 24px;border-radius:14px 14px 0 0;font-weight:bold">${brand}</td></tr>
<tr><td style="padding:24px"><h1 style="font-size:22px;margin:0 0 14px">${title}</h1>
<div style="background:#edf7f6;text-align:center;padding:16px 0;border-radius:10px"><strong style="font:700 30px/1.5 monospace;letter-spacing:3px;color:#103950;white-space:nowrap;user-select:all">${code}</strong><br><span style="font-size:14px;color:#285766">${expiry}</span></div>
<p>${lead}</p><a href="${url}" style="display:block;text-align:center;background:#006e66;color:white;padding:14px 8px;border-radius:8px;font-weight:bold;text-decoration:none">${label}</a>
<p>${finish}</p><p style="font-size:14px">${manual}</p><div style="border-top:1px solid #dae4ea;padding-top:16px;color:#496278;font-size:13px">${warning}<br>${brand} · denkicontrol.com</div>
</td></tr></table></td></tr></table></body></html>`;
  const response=await transport('https://api.resend.com/emails',{
    method:'POST', redirect:'manual', signal:AbortSignal.timeout(12000),
    headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json'},
    body:JSON.stringify({from:brand+' <'+email(env.MAIL_FROM)+'>',to:[to],
      subject:brand+'｜'+title,html,
      text:[brand,title,code,expiry,lead,url,finish,manual,warning].join('\n\n')})
  });
  if (!response.ok) throw new Error('delivery');
}
export async function context(request,env,ctx,headers,rehearsal=null) {
  const pilot=env.MODE==='invitation';
  const ownerScope=pilot&&env.OWNER_SCOPE===true;
  const sessionCookie=ownerScope?ownerCookie:cookieName, requestCookie=challengeName;
  const release=pilot&&env.MEMBER_ORIGIN==='https://members.denkicontrol.com'&&env.RELEASE_VERSION==='member-v1';
  const publicJoin=release&&env.PUBLIC_SIGNUP==='1';
  const pilotTerms=release?env.RELEASE_VERSION:draftTerms;
  const db=env.MEMBERS, quotaDB=ownerScope&&env.SHARED_CATALOG_DB?env.SHARED_CATALOG_DB:db, now=Math.floor(Date.now()/1000);
  const stmt=(sql,...args)=>args.length?db.prepare(sql).bind(...args):db.prepare(sql);
  if(rehearsal)check(pilot&&env.MEMBER_ORIGIN==='https://member.example.invalid'&&env.RESEND_API_KEY==='fake-only'&&typeof rehearsal.mail==='function',503,'closed');
  const key=await crypto.subtle.importKey('raw',bytes.encode(env.MEMBER_KEY),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const digest=async (...values)=>asHex(await crypto.subtle.sign('HMAC',key,bytes.encode(JSON.stringify(values))));
  const owner=email(env.OWNER_EMAIL);
  const ownerKey=await digest('mail',owner);
  const officialKey=await digest('owner-mail','official',owner);
  const validOwner=row=>!!row&&((row.code==='0000000000'&&row.kind==='personal'&&row.mail_key===ownerKey)||(row.code==='FFFFFFFFFF'&&row.kind==='official'&&row.mail_key===officialKey));
  // One-time, explicitly enabled fresh owner enrollment; old owner data is never attached
  // or read. The two identities are created only by the successful mailbox OTP transaction.
  // This switch cannot affect the regular store or an already initialized owner store.
  const freshUntil=Number(env.OWNER_FRESH_ENROLLMENT_UNTIL);
  const freshOwnerEnabled=release&&ownerScope&&env.OWNER_SCOPE_ENABLED==='1'&&
    env.OWNER_FRESH_ENROLLMENT==='1'&&env.OWNER_MIGRATION_ENABLED==='0'&&!env.OWNER_LEGACY&&
    env.OWNER_MEMBERS===db&&env.SHARED_CATALOG_DB&&env.SHARED_CATALOG_DB!==db&&
    /^[1-9]\d{9,10}$/.test(env.OWNER_FRESH_ENROLLMENT_UNTIL||'')&&Number.isSafeInteger(freshUntil)&&now<freshUntil&&freshUntil<=now+1800;
  const freshOwnerEmptySQL="EXISTS(SELECT 1 FROM dc_owner_store_marker WHERE id=1 AND scope='owner-v1')"+
    " AND (SELECT opened FROM dc_gate WHERE id=1)=0 AND NOT EXISTS(SELECT 1 FROM dc_number)"+
    " AND NOT EXISTS(SELECT 1 FROM dc_account) AND NOT EXISTS(SELECT 1 FROM dc_identity)"+
    " AND NOT EXISTS(SELECT 1 FROM dc_session) AND NOT EXISTS(SELECT 1 FROM dc_profile)"+
    " AND NOT EXISTS(SELECT 1 FROM dc_save) AND NOT EXISTS(SELECT 1 FROM dc_address) AND NOT EXISTS(SELECT 1 FROM dc_hold) AND NOT EXISTS(SELECT 1 FROM dc_picture) AND NOT EXISTS(SELECT 1 FROM dc_review) AND NOT EXISTS(SELECT 1 FROM dc_owner_check_receipt WHERE id='owner-fresh-v1')";
  async function freshOwnerEligible(){
    if(!freshOwnerEnabled)return false;
    try{
      const primary=env.SHARED_CATALOG_DB;
      if(await primary.prepare("SELECT 1 FROM sqlite_schema WHERE name='dc_owner_store_marker'").first()||
        !await primary.prepare('SELECT 1 FROM dc_gate WHERE id=1').first()||
        await primary.prepare("SELECT 1 FROM dc_number WHERE kind IN ('personal','official') OR mail_key IN (?,?) LIMIT 1").bind(ownerKey,officialKey).first()||
        await primary.prepare("SELECT 1 FROM dc_identity WHERE mail_key IN (?,?) LIMIT 1").bind(ownerKey,officialKey).first())return false;
      return !!await stmt('SELECT 1 WHERE '+freshOwnerEmptySQL).first();
    }catch{return false}
  }
  let ownerCheck=null;
  if(release&&env.PUBLIC_SIGNUP==='0'&&typeof env.OWNER_CHECK_INVITE==='string'){
    try{
      const raw=JSON.parse(env.OWNER_CHECK_INVITE),address=email(raw?.email);
      if(address&&address!==owner&&Object.keys(raw).length===4&&typeof raw.id==='string'&&/^[0-9a-f]{32}$/.test(raw.id)&&Number.isSafeInteger(raw.start)&&Number.isSafeInteger(raw.end)&&raw.start>0&&raw.end>raw.start&&raw.end-raw.start<=1800&&raw.start<=now&&now<raw.end)
        ownerCheck={id:raw.id,mail:await digest('mail',address),start:raw.start,end:raw.end};
    }catch{}
  }
  const closedCheckSQL="(SELECT opened FROM dc_gate WHERE id=1)=0 AND unixepoch()>=? AND unixepoch()<? AND NOT EXISTS(SELECT 1 FROM dc_owner_check_receipt WHERE id=?)";
  const checkParams=ownerCheck?[ownerCheck.start,ownerCheck.end,ownerCheck.id]:[];
  const ownerCheckIP=()=>{const ip=request.headers.get('CF-Connecting-IP');return !!ip&&ip!=='2a06:98c0:3600::103';};
  const sessionKey=await digest('session',readCookie(request,sessionCookie));
  function limit(bucket,seconds,max,store=db) {
    return store.prepare(`INSERT INTO dc_limit(bucket,hits,expires) VALUES(?,1,?)
      ON CONFLICT(bucket) DO UPDATE SET hits=CASE WHEN expires<=? THEN 1 ELSE hits+1 END,
      expires=CASE WHEN expires<=? THEN excluded.expires ELSE expires END
      WHERE expires<=? OR hits<? RETURNING hits`).bind(bucket,now+seconds,now,now,now,max);
  }
  async function throttle(subject,action,seconds,max){
    const bucket=await digest('member-limit',subject,action,seconds);
    check(await limit('member:'+bucket,seconds,max).first(),429,'limited');
  }
  // A link alone cannot recover a PIN. Each challenge has its own key.
  async function linkKey(id) {
    const raw=await crypto.subtle.sign('HMAC',key,bytes.encode('prefill:'+id));
    return crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
  }
  async function seal(id,code) {
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv},await linkKey(id),bytes.encode(code));
    return asHex(iv)+asHex(ciphertext);
  }
  async function prefill(data) {
    shape(data,['ticket']);
    const nonce=readCookie(request,requestCookie);
    check(nonce && typeof data.ticket==='string' && /^[a-f0-9]{72}$/.test(data.ticket),401,'code');
    const id=await digest('request',nonce);
    const packed=Uint8Array.from(data.ticket.match(/../g),s=>parseInt(s,16));
    const params={name:'AES-GCM',iv:packed.slice(0,12)};
    const raw=await crypto.subtle.decrypt(params,await linkKey(id),packed.slice(12)).catch(()=>null);
    check(raw && await stmt('SELECT 1 FROM dc_challenge WHERE request_key=? AND expires>? AND tries<5 AND consumed IS NULL',id,now).first(),401,'code');
    return {code:new TextDecoder().decode(raw)};
  }
  async function begin(data) {
    const recovery=pilot&&Object.hasOwn(data||{},'purpose');
    shape(data,pilot?(recovery?['email','lang','consent','purpose']:['email','lang','consent']):['email','lang']);if(pilot)check(data.consent===true);if(recovery)check(data.purpose==='recovery');
    const to=email(data.email);
    check(to,400,'address');
    check(['ja','en'].includes(data.lang));
    const prior=readCookie(request,requestCookie);
    const priorKey=prior?await digest('request',prior):null;
    const nonce=random(), requestKey=await digest('request',nonce);
    const network=await digest('ip',request.headers.get('CF-Connecting-IP')||'unknown');
    headers.append('Set-Cookie',cookie(requestCookie,nonce,600));
    // Keep mailbox eligibility and quota outcomes out of the response.
    ctx.waitUntil((async()=>{
      if(!await limit('ip:'+network,900,12,quotaDB).first() || (!pilot&&to!==owner))return;
      const mail=pilot?await digest('mail',to):ownerKey;
      let existing=null,invited=false,freshOwner=false;
      if(pilot){
        if(rehearsal&&!to.endsWith('.invalid'))return;
        existing=await stmt("SELECT i.subject,a.closed_at FROM dc_identity i JOIN dc_account a USING(subject) WHERE i.mail_key=?",mail).first();
        if(recovery&&(!existing?.closed_at||existing.closed_at<=now-2592000))return;
        if(env.MEMBER_RECOVERY_REQUIRED==='1'&&!recovery&&existing?.closed_at)return;
        if(ownerScope){
          if(to!==owner||recovery)return;
           freshOwner=!existing&&await freshOwnerEligible();
           if(!freshOwner&&(!existing||!await stmt("SELECT 1 FROM dc_number n JOIN dc_identity i USING(subject) JOIN dc_account a USING(subject) WHERE n.code='0000000000' AND n.kind='personal' AND i.mail_key=? AND a.closed_at IS NULL",ownerKey).first()))return;
        }else if(to===owner)return;
        if(!existing&&!freshOwner){
          const ordinary=(publicJoin||rehearsal||(env.PILOT_INVITES||'').split(',').some(v=>email(v)===to))&&(await stmt('SELECT opened FROM dc_gate WHERE id=1').first())?.opened===1;
          if(!ordinary&&!recovery&&ownerCheck?.mail===mail&&ownerCheckIP())invited=!!await stmt('SELECT 1 WHERE '+closedCheckSQL,...checkParams).first();
          if(!ordinary&&!invited)return;
        }
      }
      const [cooldown]=await db.batch([limit('cool:'+mail,60,1)]);
      if (!cooldown.results.length) return;
      const [hour,day]=await db.batch([limit('hour:'+mail,3600,6),limit('day:'+mail,86400,20)]);
      if (!hour.results.length || !day.results.length) return;
      if(pilot&&!existing&&!await limit('signup:'+network,900,4).first())return;
      if(!await limit('total',3600,120,quotaDB).first())return;
      const date=new Date(now*1000).toISOString().slice(0,10);
      if(pilot){
        const allowed=await reserveMessage(quotaDB,date,!!existing);
        if(!allowed)return;
      }
      const code=pin(), proof=await digest(pilot?pilotTerms:'pin',requestKey,code,...(recovery?['recovery']:freshOwner?['owner-fresh-enrollment-v1']:[]));
      if(invited){
        const issue=stmt('INSERT INTO dc_challenge(request_key,mail_key,proof,expires) SELECT ?,?,?,? WHERE '+closedCheckSQL+' RETURNING request_key',requestKey,mail,proof,now+600,...checkParams);
        const [issued]=await db.batch([issue,stmt('INSERT INTO dc_pending_address SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM dc_challenge WHERE request_key=?)',requestKey,await sealAddress(env,to),data.lang==='en'?'en':'ja',requestKey)]);
        if(!issued.results.length)return;
      }else{
        const issue=stmt('INSERT INTO dc_challenge(request_key,mail_key,proof,expires) VALUES(?,?,?,?)',requestKey,mail,proof,now+600);
        if(release)await db.batch([issue,stmt('INSERT INTO dc_pending_address VALUES(?,?,?)',requestKey,await sealAddress(env,to),data.lang==='en'?'en':'ja')]);
        else await issue.run();
      }
      try { await deliver(env,to,code,data.lang,await seal(requestKey,code),rehearsal?.mail); }
      catch {
        await stmt('DELETE FROM dc_challenge WHERE request_key=?',requestKey).run();
        console.error('member_delivery_failed');return;
      }
      if(pilot&&priorKey)await stmt('DELETE FROM dc_challenge WHERE request_key=? AND mail_key=?',priorKey,mail).run();
      if(pilot)await quotaDB.prepare('UPDATE dc_meter SET sent=sent+1 WHERE day=?').bind(date).run();
    })().catch(()=>console.error('member_request_failed')));
    return {accepted:true};
  }
  async function verify(data) {
    const explicit=pilot&&Object.hasOwn(data||{},'device');
    shape(data,explicit?['code','device']:['code']);
    if(explicit)check(['personal','shared'].includes(data.device));
    const persistent=pilot&&data.device==='personal';
    const nonce=readCookie(request,requestCookie);
    check(nonce && typeof data.code==='string' && /^[0-9]{8}$/.test(data.code),401,'code');
    const requestKey=await digest('request',nonce);
    let proof=await digest(pilot?pilotTerms:'pin',requestKey,data.code);
    const claim=random(), token=random(), hash=await digest('session',token);
    const scope=random();
    // The random claim exists only in the successful transaction. Concurrent/replayed
    // submissions cannot mint a second session, even if they have the same proof.
    if(pilot){
      const freshSubject=random(),subject=random();
      const challenge=await stmt('SELECT mail_key,proof FROM dc_challenge WHERE request_key=?',requestKey).first();
      if(ownerScope)check(challenge?.mail_key===ownerKey,401,'code');
      const recoveryProof=await digest(pilotTerms,requestKey,data.code,'recovery');
      const recovery=challenge?.proof===recoveryProof;
      if(recovery)proof=recoveryProof;
      // A fresh-enrollment OTP is domain-separated from an ordinary login PIN;
      // both the explicit, short-lived flag and the empty dedicated store must
      // still be valid at redemption. Never accept an old/ordinary OTP here.
      const freshProof=ownerScope?await digest(pilotTerms,requestKey,data.code,'owner-fresh-enrollment-v1'):null;
      const fresh=ownerScope&&!recovery&&challenge?.proof===freshProof&&await freshOwnerEligible();
      if(fresh)proof=freshProof;
      const officialSubject=fresh?random():null;
      const bootstrap=fresh?[
        stmt(`WITH eligible AS MATERIALIZED (SELECT 1 WHERE ${freshOwnerEmptySQL} AND unixepoch()< ? AND EXISTS(SELECT 1 FROM dc_challenge WHERE consumed=? AND mail_key=? AND proof=?))
          INSERT INTO dc_number(ordinal,code,kind,subject,mail_key,terms)
          SELECT 0,'0000000000','personal',?,?,? FROM eligible
          UNION ALL SELECT 1099511627775,'FFFFFFFFFF','official',?,?,? FROM eligible`,freshUntil,claim,ownerKey,freshProof,freshSubject,ownerKey,pilotTerms,officialSubject,officialKey,pilotTerms),
        stmt("INSERT INTO dc_identity(subject,mail_key,verified_at) SELECT subject,mail_key,? FROM dc_number WHERE subject IN (?,?)",now,freshSubject,officialSubject),
        stmt("INSERT INTO dc_owner_check_receipt(id,consumed_at) SELECT 'owner-fresh-v1',? WHERE (SELECT count(*) FROM dc_identity WHERE subject IN (?,?))=2 RETURNING id",now,freshSubject,officialSubject)
      ]:[];
      const listed=await Promise.all((env.PILOT_INVITES||'').split(',').map(v=>email(v)).filter(Boolean).map(v=>digest('mail',v)));
      const mayJoin=(!ownerScope&&!recovery&&(publicJoin||rehearsal||listed.includes(challenge?.mail_key)))?1:0;
      const invited=!ownerScope&&!recovery&&!!ownerCheck&&ownerCheck.mail===challenge?.mail_key&&ownerCheckIP();
      const invitedClause=invited?' OR (c.mail_key=? AND c.expires-600>=? AND '+closedCheckSQL+')':'';
      const inviteParams=invited?[ownerCheck.mail,ownerCheck.start,...checkParams]:[];
      const rows=await db.batch([
        stmt(`UPDATE dc_challenge SET tries=tries+1,consumed=CASE WHEN proof=? THEN ? ELSE NULL END WHERE request_key=? AND consumed IS NULL AND expires>? AND tries<5`,proof,claim,requestKey,now),
        ...bootstrap,
        stmt(`INSERT INTO dc_number(ordinal,code,kind,subject,mail_key,terms)
          SELECT next,printf('%010X',next),'regular',?,c.mail_key,?
          FROM dc_challenge c CROSS JOIN (SELECT coalesce(max(ordinal),0)+1 AS next FROM dc_number)
          WHERE c.consumed=? AND ((?=1 AND (SELECT opened FROM dc_gate WHERE id=1)=1)${invitedClause}) AND NOT EXISTS(SELECT 1 FROM dc_number WHERE mail_key=c.mail_key) RETURNING code`,subject,pilotTerms,claim,mayJoin,...inviteParams),
        stmt('INSERT INTO dc_identity(subject,mail_key,verified_at) SELECT subject,mail_key,? FROM dc_number WHERE subject=?',now,subject),
        stmt(`INSERT INTO dc_session(session_key,scope,subject,signed_at,persistent,expires)
          SELECT ?,?,i.subject,?,?,? FROM dc_identity i JOIN dc_account a USING(subject) JOIN dc_challenge c ON c.mail_key=i.mail_key
          WHERE c.consumed=? AND a.until_at<=? AND (a.closed_at IS NULL OR a.closed_at>?) AND (?=0 OR a.closed_at IS NOT NULL) AND (?=0 OR a.closed_at IS NULL OR ?=1) AND (?=0 OR i.subject=?) RETURNING scope`,hash,scope,now,+persistent,now+(persistent?personalLifetime:lifetime),claim,now,now-2592000,+recovery,+(env.MEMBER_RECOVERY_REQUIRED==='1'),+recovery,+fresh,freshSubject),
        ...(ownerScope?[stmt(`INSERT INTO dc_address(subject,box,lang)
          SELECT o.subject,p.box,p.lang FROM dc_number o JOIN dc_identity oi USING(subject)
          CROSS JOIN dc_number n JOIN dc_address p ON p.subject=n.subject JOIN dc_session ss ON ss.subject=n.subject
          WHERE o.code='FFFFFFFFFF' AND o.kind='official' AND oi.mail_key=? AND n.code='0000000000'
          AND n.kind='personal' AND ss.session_key=? AND ss.scope=?
          ON CONFLICT(subject) DO UPDATE SET box=excluded.box,lang=excluded.lang`,officialKey,hash,scope)]:[]),
        stmt('DELETE FROM dc_session WHERE session_key=? AND EXISTS(SELECT 1 FROM dc_session WHERE session_key=?)',sessionKey,hash),
        stmt('DELETE FROM dc_challenge WHERE mail_key=(SELECT mail_key FROM dc_challenge WHERE consumed=?)',claim),
        ...(invited?[stmt('INSERT INTO dc_owner_check_receipt SELECT ?,unixepoch() WHERE EXISTS(SELECT 1 FROM dc_number WHERE subject=? AND mail_key=?)',ownerCheck.id,subject,ownerCheck.mail)]:[])
      ]);
      if(!rows[3+bootstrap.length].results.length){
        await quotaDB.prepare("INSERT INTO dc_meter(day,failed) VALUES(date(?,'unixepoch'),1) ON CONFLICT(day) DO UPDATE SET failed=failed+1").bind(now).run();
        check(false,401,'code');
      }
      headers.append('Set-Cookie',cookie(requestCookie,'',0));
      headers.append('Set-Cookie',cookie(ownerScope?cookieName:ownerCookie,'',0));
      headers.append('Set-Cookie',persistent?cookie(sessionCookie,token,personalLifetime):
        cookie(sessionCookie,token,null));
      return {verified:true,newAccount:(fresh&&rows[3].results.length===1)||!!rows[1+bootstrap.length].results.length};
    }
    const result=await db.batch([
      stmt(`UPDATE dc_challenge SET tries=tries+1,consumed=CASE WHEN proof=? THEN ? ELSE NULL END
        WHERE request_key=? AND consumed IS NULL AND expires>? AND tries<5`,proof,claim,requestKey,now),
      stmt(`INSERT INTO dc_identity(subject,mail_key,verified_at)
        SELECT n.subject,c.mail_key,? FROM dc_number n JOIN dc_account a USING(subject)
        JOIN dc_challenge c ON c.consumed=?
        WHERE a.state='reserved' AND n.kind IN ('personal','official') AND c.mail_key=?
        AND NOT EXISTS(SELECT 1 FROM dc_identity i WHERE i.subject=n.subject)`,
        now,claim,ownerKey),
      stmt(`INSERT INTO dc_session(session_key,scope,subject,expires)
        SELECT ?,?,i.subject,? FROM dc_identity i JOIN dc_number n USING(subject)
        JOIN dc_account a USING(subject) JOIN dc_challenge c ON c.consumed=? AND c.mail_key=i.mail_key
        WHERE a.state='reserved' AND n.kind IN ('personal','official') AND c.mail_key=?
        ORDER BY (n.kind='personal') DESC LIMIT 1 RETURNING scope`,
        hash,scope,now+lifetime,claim,ownerKey),
      stmt('DELETE FROM dc_session WHERE session_key=? AND EXISTS(SELECT 1 FROM dc_session WHERE session_key=?)',sessionKey,hash),
      stmt('DELETE FROM dc_challenge WHERE mail_key=(SELECT mail_key FROM dc_challenge WHERE consumed=?)',claim)
    ]);
    check(result[2].results.length,401,'code');
    headers.append('Set-Cookie',cookie(requestCookie,'',0));
    headers.append('Set-Cookie',cookie(sessionCookie,token,lifetime));
    return {verified:true};
  }
  async function renew(row){
    if(!pilot||!row.persistent||row.closed_at!=null||row.expires>=now+personalLifetime)return;
    const renewed=await stmt(`UPDATE dc_session SET expires=?
      WHERE session_key=? AND scope=? AND subject=? AND persistent=1 AND expires>? AND expires<?
      AND EXISTS(SELECT 1 FROM dc_account WHERE subject=? AND closed_at IS NULL AND until_at<=?)
      RETURNING expires`,now+personalLifetime,sessionKey,row.scope,row.subject,now,now+personalLifetime,row.subject,now).first();
    if(renewed)headers.append('Set-Cookie',cookie(sessionCookie,readCookie(request,sessionCookie),personalLifetime));
  }
  async function current() {
    if(pilot){
      const item=await stmt(`SELECT s.subject,s.scope,s.expires,s.signed_at,s.persistent,n.code,n.kind,i.mail_key,i.verified_at,a.closed_at,a.last_active
        FROM dc_session s JOIN dc_identity i USING(subject) JOIN dc_number n USING(subject) JOIN dc_account a USING(subject)
        WHERE session_key=? AND s.expires>? AND a.until_at<=? AND (a.closed_at IS NULL OR a.closed_at>?)`,sessionKey,now,now,now-2592000).first();
      check(item&&(!ownerScope||validOwner(item)),401,'login');
      if(!item.closed_at&&now-item.last_active>86400)await stmt('UPDATE dc_account SET last_active=? WHERE subject=?',now,item.subject).run();
      return item;
    }
    const row=await stmt(`SELECT s.subject,s.scope,s.expires,n.code,n.kind,i.mail_key
      FROM dc_session s JOIN dc_identity i USING(subject) JOIN dc_number n USING(subject)
      JOIN dc_account a USING(subject) WHERE session_key=? AND s.expires>? AND a.state='reserved'`,sessionKey,now).first();
    check(row && row.mail_key===ownerKey,401,'login');
    return row;
  }
  async function switchOwner(row) {
    if(ownerScope){
      check(validOwner(row),403,'access');
      const token=random(), target=row.kind==='personal'?'official':'personal';
      const targetCode=target==='official'?'FFFFFFFFFF':'0000000000';
      const targetMail=target==='official'?officialKey:ownerKey;
      const changed=await stmt(`UPDATE dc_session SET session_key=?,scope=?,subject=(
        SELECT n.subject FROM dc_number n JOIN dc_identity i USING(subject) JOIN dc_account a USING(subject)
        WHERE n.code=? AND n.kind=? AND i.mail_key=? AND a.closed_at IS NULL AND a.until_at<=?)
        WHERE session_key=? AND scope=? AND expires>? AND EXISTS (
        SELECT 1 FROM dc_number n JOIN dc_identity i USING(subject) JOIN dc_account a USING(subject)
        WHERE n.code=? AND n.kind=? AND i.mail_key=? AND a.closed_at IS NULL AND a.until_at<=?) RETURNING scope`,
        await digest('session',token),random(),targetCode,target,targetMail,now,sessionKey,row.scope,now,targetCode,target,targetMail,now).first();
      check(changed,403,'access');
      headers.append('Set-Cookie',cookie(sessionCookie,token,row.persistent?row.expires-now:null));
      return {switched:true};
    }
    check(!pilot,403,'access');
    const token=random(), target=row.kind==='personal'?'official':'personal';
    const changed=await stmt(`UPDATE dc_session SET session_key=?,scope=?,subject=(
      SELECT n.subject FROM dc_number n JOIN dc_identity i USING(subject) JOIN dc_account a USING(subject)
      WHERE n.kind=? AND i.mail_key=? AND a.state='reserved')
      WHERE session_key=? AND scope=? AND expires>? AND EXISTS (
      SELECT 1 FROM dc_number n JOIN dc_identity i USING(subject) JOIN dc_account a USING(subject)
      WHERE n.kind=? AND i.mail_key=? AND a.state='reserved') RETURNING scope`,
      await digest('session',token),random(),target,row.mail_key,sessionKey,row.scope,now,target,row.mail_key).first();
    check(changed,403,'access');
    headers.append('Set-Cookie',cookie(sessionCookie,token,row.expires-now));
    return {switched:true};
  }
  async function logout(row,everywhere) {
    if(everywhere&&ownerScope)await stmt('DELETE FROM dc_session WHERE subject IN (SELECT subject FROM dc_identity WHERE mail_key IN (?,?))',ownerKey,officialKey).run();
    else if (everywhere) await stmt('DELETE FROM dc_session WHERE subject IN (SELECT subject FROM dc_identity WHERE mail_key=?)',row.mail_key).run();
    else await stmt('DELETE FROM dc_session WHERE session_key=?',sessionKey).run();
    headers.append('Set-Cookie',cookie(sessionCookie,'',0));
    headers.append('Set-Cookie',cookie(requestCookie,'',0));
    return {signedOut:true};
  }
  return {pilot,ownerScope,sharedDB:ownerScope?env.SHARED_CATALOG_DB:null,db,stmt,now,throttle,begin,prefill,verify,current,renew,switchOwner,logout,sessionKey};
}
export async function expire(db) {
  const now=Math.floor(Date.now()/1000);
  await db.batch(['dc_challenge','dc_limit','dc_session'].map(table=>
    db.prepare('DELETE FROM '+table+' WHERE expires<=?').bind(now)));
}
