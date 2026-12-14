const bytes = new TextEncoder();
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
function email(value) {
  if (typeof value!=='string' || value.length>254) return '';
  const normalized=value.trim().toLowerCase();
  return /^[a-z0-9_+.-]{1,64}@[a-z0-9.-]+[.][a-z]{2,63}$/.test(normalized) ? normalized : '';
}
const cookieName='__Host-dcMember', challengeName='__Host-dcChallenge';
const lifetime=12*60*60;
const cookie=(name,value,maxAge)=>name+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+maxAge;
function readCookie(request,name) {
  const matches=(request.headers.get('Cookie')||'').split(';').map(v=>v.trim()).filter(v=>v.startsWith(name+'='));
  const value=matches[0]?.slice(name.length+1);
  return matches.length===1 && /^[a-f0-9]{64}$/.test(value) ? value : '';
}
export function ready(env,url) {
  return env.MODE==='owners' && env.MEMBERS && url.protocol==='https:' &&
    env.MEMBER_ORIGIN===url.origin && /^[0-9a-f]{64}$/.test(env.MEMBER_KEY||'') &&
    email(env.OWNER_EMAIL) && email(env.MAIL_FROM) && env.RESEND_API_KEY;
}
async function deliver(env,to,code,language,ticket) {
  const en=language==='en', t=(ja,eng)=>en?eng:ja;
  const brand=t('電気コントロール サポート','Denki Control Support');
  const url=env.MEMBER_ORIGIN+(en?'/en':'')+'/account-check/#fill='+ticket;
  const title=t('ログイン確認コード','Your sign-in code');
  const lead=t('確認コードをリクエストしたブラウザで、下のボタンを開いてください。','Open the button below in the browser you requested the code from.');
  const label=t('コードを入力した状態で開く','Open with code filled in');
  const finish=t('8桁が入力されたら「ログイン」を押してください。','Once the eight digits appear, select Sign in.');
  const manual=t('別の端末でメールを開いた場合は、元の画面の「8桁のコード」欄に上の数字を入力してください。','Reading this on another device? Enter the digits above in the original 8-digit code field.');
  const expiry=t('有効期限は発行から10分です。','Valid for 10 minutes from issue.');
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
  const response=await fetch('https://api.resend.com/emails',{
    method:'POST', redirect:'manual', signal:AbortSignal.timeout(12000),
    headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json'},
    body:JSON.stringify({from:brand+' <'+email(env.MAIL_FROM)+'>',to:[to],
      subject:brand+'｜'+title,html,
      text:[brand,title,code,expiry,lead,url,finish,manual,warning].join('\n\n')})
  });
  if (!response.ok) throw new Error('delivery');
}
export async function context(request,env,ctx,headers) {
  const db=env.MEMBERS, now=Math.floor(Date.now()/1000);
  const stmt=(sql,...args)=>args.length?db.prepare(sql).bind(...args):db.prepare(sql);
  const key=await crypto.subtle.importKey('raw',bytes.encode(env.MEMBER_KEY),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const digest=async (...values)=>asHex(await crypto.subtle.sign('HMAC',key,bytes.encode(JSON.stringify(values))));
  const owner=email(env.OWNER_EMAIL);
  const ownerKey=await digest('mail',owner);
  const sessionKey=await digest('session',readCookie(request,cookieName));
  function limit(bucket,seconds,max) {
    return stmt(`INSERT INTO dc_limit(bucket,hits,expires) VALUES(?,1,?)
      ON CONFLICT(bucket) DO UPDATE SET hits=CASE WHEN expires<=? THEN 1 ELSE hits+1 END,
      expires=CASE WHEN expires<=? THEN excluded.expires ELSE expires END
      WHERE expires<=? OR hits<? RETURNING hits`,bucket,now+seconds,now,now,now,max);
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
    const nonce=readCookie(request,challengeName);
    check(nonce && typeof data.ticket==='string' && /^[a-f0-9]{72}$/.test(data.ticket),401,'code');
    const id=await digest('request',nonce);
    const packed=Uint8Array.from(data.ticket.match(/../g),s=>parseInt(s,16));
    const params={name:'AES-GCM',iv:packed.slice(0,12)};
    const raw=await crypto.subtle.decrypt(params,await linkKey(id),packed.slice(12)).catch(()=>null);
    check(raw && await stmt('SELECT 1 FROM dc_challenge WHERE request_key=? AND expires>? AND tries<5 AND consumed IS NULL',id,now).first(),401,'code');
    return {code:new TextDecoder().decode(raw)};
  }
  async function begin(data) {
    shape(data,['email','lang']);
    const to=email(data.email);
    check(to && ['ja','en'].includes(data.lang));
    const nonce=random(), requestKey=await digest('request',nonce);
    const network=await digest('ip',request.headers.get('CF-Connecting-IP')||'unknown');
    headers.append('Set-Cookie',cookie(challengeName,nonce,600));
    // Respond identically before any mailbox-specific work. Never send to an unlisted address.
    ctx.waitUntil((async()=>{
      const [ip,all]=await db.batch([limit('ip:'+network,900,12),limit('total',3600,120)]);
      if (!ip.results.length || !all.results.length || to!==owner) return;
      const mail=ownerKey;
      const [cooldown]=await db.batch([limit('cool:'+mail,60,1)]);
      if (!cooldown.results.length) return;
      const [hour,day]=await db.batch([limit('hour:'+mail,3600,6),limit('day:'+mail,86400,20)]);
      if (!hour.results.length || !day.results.length) return;
      const code=pin(), proof=await digest('pin',requestKey,code);
      await stmt('INSERT INTO dc_challenge(request_key,mail_key,proof,expires) VALUES(?,?,?,?)',requestKey,mail,proof,now+600).run();
      try { await deliver(env,to,code,data.lang,await seal(requestKey,code)); }
      catch {
        await stmt('DELETE FROM dc_challenge WHERE request_key=?',requestKey).run();
        console.error('member_delivery_failed');
      }
    })().catch(()=>console.error('member_request_failed')));
    return {accepted:true};
  }
  async function verify(data) {
    shape(data,['code']);
    const nonce=readCookie(request,challengeName);
    check(nonce && typeof data.code==='string' && /^[0-9]{8}$/.test(data.code),401,'code');
    const requestKey=await digest('request',nonce);
    const proof=await digest('pin',requestKey,data.code);
    const claim=random(), token=random(), hash=await digest('session',token);
    const scope=random();
    // The random claim exists only in the successful transaction. Concurrent/replayed
    // submissions cannot mint a second session, even if they have the same proof.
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
    headers.append('Set-Cookie',cookie(challengeName,'',0));
    headers.append('Set-Cookie',cookie(cookieName,token,lifetime));
    return {verified:true};
  }
  async function current() {
    const row=await stmt(`SELECT s.subject,s.scope,s.expires,n.code,n.kind,i.mail_key
      FROM dc_session s JOIN dc_identity i USING(subject) JOIN dc_number n USING(subject)
      JOIN dc_account a USING(subject) WHERE session_key=? AND s.expires>? AND a.state='reserved'`,sessionKey,now).first();
    check(row && row.mail_key===ownerKey,401,'login');
    return row;
  }
  async function switchOwner(row) {
    const token=random(), target=row.kind==='personal'?'official':'personal';
    const changed=await stmt(`UPDATE dc_session SET session_key=?,scope=?,subject=(
      SELECT n.subject FROM dc_number n JOIN dc_identity i USING(subject) JOIN dc_account a USING(subject)
      WHERE n.kind=? AND i.mail_key=? AND a.state='reserved')
      WHERE session_key=? AND scope=? AND expires>? AND EXISTS (
      SELECT 1 FROM dc_number n JOIN dc_identity i USING(subject) JOIN dc_account a USING(subject)
      WHERE n.kind=? AND i.mail_key=? AND a.state='reserved') RETURNING scope`,
      await digest('session',token),random(),target,row.mail_key,sessionKey,row.scope,now,target,row.mail_key).first();
    check(changed,403,'access');
    headers.append('Set-Cookie',cookie(cookieName,token,row.expires-now));
    return {switched:true};
  }
  async function logout(row,everywhere) {
    if (everywhere) await stmt('DELETE FROM dc_session WHERE subject IN (SELECT subject FROM dc_identity WHERE mail_key=?)',row.mail_key).run();
    else await stmt('DELETE FROM dc_session WHERE session_key=?',sessionKey).run();
    headers.append('Set-Cookie',cookie(cookieName,'',0));
    headers.append('Set-Cookie',cookie(challengeName,'',0));
    return {signedOut:true};
  }
  return {db,stmt,now,begin,prefill,verify,current,switchOwner,logout,sessionKey};
}
export async function expire(db) {
  const now=Math.floor(Date.now()/1000);
  await db.batch(['dc_challenge','dc_limit','dc_session'].map(table=>
    db.prepare('DELETE FROM '+table+' WHERE expires<=?').bind(now)));
}
