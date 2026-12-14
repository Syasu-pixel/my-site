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
async function deliver(env,to,code,language) {
  const en=language==='en';
  const response=await fetch('https://api.resend.com/emails',{
    method:'POST', redirect:'manual', signal:AbortSignal.timeout(12000),
    headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json'},
    body:JSON.stringify({from:email(env.MAIL_FROM),to:[to],
      subject:en?'Denki Control | Sign-in code':'電気コントロール｜ログイン確認コード',
      text:en?'Your one-time code is '+code+'. It expires in 10 minutes. Enter it only on '+env.MEMBER_ORIGIN+'. Never share it. If you did not request this, ignore the message.'
        :'確認コードは '+code+' です。10分間有効です。'+env.MEMBER_ORIGIN+' のログイン画面でのみ入力してください。第三者には教えず、心当たりがなければ破棄してください。'})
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
      try { await deliver(env,to,code,data.lang); }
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
  return {db,stmt,now,begin,verify,current,switchOwner,logout,sessionKey};
}
export async function expire(db) {
  const now=Math.floor(Date.now()/1000);
  await db.batch(['dc_challenge','dc_limit','dc_session'].map(table=>
    db.prepare('DELETE FROM '+table+' WHERE expires<=?').bind(now)));
}
