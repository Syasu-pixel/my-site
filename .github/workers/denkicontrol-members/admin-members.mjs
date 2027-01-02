import {commentDeliverySummary} from './comment-delivery-admin.mjs';
import {scoreReview} from './score-review.mjs';
import {inspect,decideProof,flagProof} from './evidence.mjs';
import {check} from './auth.mjs';
import {operatorAppearance,appearanceReadReady} from './admin-appearance.mjs';
import {operatorSupport} from './support/service.mjs';
import {operatorAttachment,operatorAttachmentStatus,attachmentHeaders} from './support/attachment.mjs';
import {operatorAudit} from './software-notices/admin-audit.mjs';
import {migrateOwners,ownerMigrationReadiness} from './release/owner-store-migrate.mjs';
// No member cookie, client-supplied role, or preview hostname grants admin access.
export async function adminMembers(request,env,headers,readBody){
  // Server-side only, fixed diagnostic stage. No token, identity, request, SQL result,
  // exception message, or other member data is logged. The public error is unchanged.
  const diagnostic=env.MEMBER_ORIGIN==='https://members.denkicontrol.com'&&
    env.PILOT_OPERATOR_AUTH!=='staging'&&env.ADMIN_READ_ENABLED==='1'&&
    request.method==='GET'&&new URL(request.url).pathname==='/admin/members';
  let stage='configuration';
  try{return await readAdminMembers(request,env,headers,readBody,value=>{stage=value})}
  catch(error){
    if(diagnostic&&(error?.status===503||!Number.isInteger(error?.status)))
      console.warn('dc-admin-read-failure',stage);
    throw error;
  }
}
async function readAdminMembers(request,env,headers,readBody,setStage){
  const staging=env.PILOT_OPERATOR_AUTH==='staging';
  const site=staging?'https://denkicontrol-members-pilot.syasuta0819.workers.dev':'https://denkicontrol.com';
  const identity=staging?'https://dtqwnhmpieruiufbodnz.supabase.co/auth/v1/user':'https://pavitnsnmoaiospswiys.supabase.co/auth/v1/user';
  if(staging){
    const target=new URL(request.url);
    check(env.MODE==='invitation'&&target.origin===site&&env.MEMBER_ORIGIN===site&&env.PILOT_ORIGIN===site&&
      target.pathname==='/admin/members'&&!target.search&&request.method==='GET'&&
      request.headers.get('Sec-Fetch-Site')==='same-origin'&&!request.headers.has('Cookie'),403,'access');
    env={MODE:'invitation',MEMBERS:env.MEMBERS,ADMIN_READ_ENABLED:env.PILOT_ADMIN_READ_ENABLED,
      ADMIN_USER_ID:env.PILOT_ADMIN_USER_ID,ADMIN_PUBLISHABLE_KEY:env.PILOT_ADMIN_PUBLISHABLE_KEY};
  }
  check(request.headers.get('Origin')===site||(staging&&!request.headers.has('Origin')),403,'access');
  headers.set('Access-Control-Allow-Origin',site);
  headers.set('Vary','Origin');
  const pilot=env.MODE==='invitation',write=pilot&&env.ADMIN_WRITE_ENABLED==='1';
  const appearanceRoute=['/admin/members/appearance','/admin/members/appearance-image'].includes(new URL(request.url).pathname);
  if(appearanceRoute)headers.set('Vary','Origin, Authorization');
  const uploadRoute=new URL(request.url).pathname==='/admin/members/support-attachment-upload';
  const attachmentRoute=pilot&&!staging&&(['/admin/members/support-attachment','/admin/members/support-attachment-upload'].includes(new URL(request.url).pathname))&&env.MEMBER_SUPPORT_ATTACHMENTS_ENABLED==='1';
  const supportWrite=attachmentRoute||(pilot&&new URL(request.url).pathname==='/admin/members/support'&&env.ADMIN_SUPPORT_WRITE_ENABLED==='1');
  const ownerMigration=pilot&&!staging&&env.OWNER_SCOPE_ENABLED==='1'&&env.OWNER_MIGRATION_ENABLED==='1'&&new URL(request.url).pathname==='/admin/members/owner-migrate';
  headers.set('Access-Control-Allow-Methods',(!appearanceRoute&&(write||supportWrite||ownerMigration))?'GET, POST':'GET');
  headers.set('Access-Control-Allow-Headers',appearanceRoute?'Authorization, X-DC-Appearance':uploadRoute?'Authorization, Content-Type, X-DC-Attachment-Id, X-DC-Attachment-Name, X-DC-Attachment-Mime, X-DC-Attachment-Number':'Authorization, Content-Type');
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
  check(request.method==='GET'||(!appearanceRoute&&(write||supportWrite||ownerMigration)&&request.method==='POST'),405,'method');
  setStage('read-gate');
  check(env.ADMIN_READ_ENABLED==='1',503,'closed');
  setStage('user-id-config');
  check(/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(env.ADMIN_USER_ID),503,'closed');
  setStage('publishable-key-config');
  check(/^sb_publishable_[\w-]+$/.test(env.ADMIN_PUBLISHABLE_KEY),503,'closed');
  const auth=request.headers.get('Authorization')||'';
  check(/^Bearer [\w.-]{16,8192}$/.test(auth),401,'login');
  if(staging){
    // Avoid transferring a token from another project. Auth still verifies its signature below.
    let issuer;
    try{
      const parts=auth.slice(7).split('.');
      if(parts.length===3)issuer=JSON.parse(atob(parts[1].replaceAll('-','+').replaceAll('_','/'))).iss;
    }catch{}
    check(issuer==='https://dtqwnhmpieruiufbodnz.supabase.co/auth/v1',401,'login');
  }
  const verifyOperator=async()=>{
  setStage('identity-fetch');
  const response=await fetch(identity,{headers:{apikey:env.ADMIN_PUBLISHABLE_KEY,Authorization:auth},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(5000)});
  check(response.ok,403,'access');
  setStage('identity-response');
  const u=await response.json();
  check(u.id===env.ADMIN_USER_ID&&u.is_anonymous===false&&u.role==='authenticated',403,'access');
  // Confirm the current dashboard role for each request, including reads.
  // This existing RPC checks auth.uid() against ai_editorial_admins and rejects anonymous sessions.
  setStage('role-fetch');
  const role=await fetch(new URL('/rest/v1/rpc/dc_comment_d1_operator_self',identity).href,{
    method:'POST',headers:{apikey:env.ADMIN_PUBLISHABLE_KEY,Authorization:auth,'Content-Type':'application/json'},
    body:'{}',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(4000)
  });
  setStage('role-response');
  check(role.ok&&(await role.json())===true,403,'access');
  return u;
  };
  const u=await verifyOperator();
  setStage('member-data');
  return await memberOperations(request,env,headers,readBody,u,pilot,write,setStage,(attachmentRoute||appearanceRoute)?async()=>{await verifyOperator()}:null);
}
// Only called after the caller has checked its own operator session.
export async function memberOperations(request,env,headers,readBody,u,pilot,write,setStage=(_stage)=>{},reauthorize=null){
  const now=Math.floor(Date.now()/1000);
  const day=Math.floor((now+32400)/86400)*86400-32400;
  const db=env.MEMBERS;
  if(['/admin/members/appearance','/admin/members/appearance-image'].includes(new URL(request.url).pathname)){check(pilot&&typeof reauthorize==='function',403,'access');return operatorAppearance(request,env,headers,u.id,now,reauthorize)}
  if(new URL(request.url).pathname==='/admin/members/owner-migrate'){
    check(pilot&&env.OWNER_SCOPE_ENABLED==='1'&&env.OWNER_MIGRATION_ENABLED==='1'&&env.OWNER_MEMBERS&&env.OWNER_LEGACY&&
       request.method==='POST'&&!new URL(request.url).search&&/^application\/json$/i.test(request.headers.get('Content-Type')||''),403,'access');
    const data=await readBody(request,128);
    check(data&&Object.keys(data).length===1&&data.confirm==='preserve-verified-owners-v1',400,'invalid');
    return Response.json(await migrateOwners(env.OWNER_LEGACY,env.OWNER_MEMBERS,db,env),{headers});
  }
  if(new URL(request.url).pathname==='/admin/members/comment-delivery'){
    check(pilot&&request.method==='GET'&&!new URL(request.url).search,403,'access');
    return Response.json(await commentDeliverySummary(env),{headers});
  }
  if(new URL(request.url).pathname==='/admin/members/software-audit'){check(pilot,403,'access');return operatorAudit(request,env,headers)}
  if(['/admin/members/support','/admin/members/support-attachment','/admin/members/support-attachment-upload'].includes(new URL(request.url).pathname)){
    check(pilot,403,'access');
    headers.set('Cache-Control','private, no-store');
    headers.set('Vary','Origin, Authorization');
    // Support aggregates ordinary and owner stores; never fall back to a partial
    // or double-counted result. Separate bindings must prove their database domains.
    const ownerDB=env.OWNER_MEMBERS;
    check(env.OWNER_SCOPE_ENABLED==='1'&&ownerDB&&ownerDB!==db,503,'closed');
    const marker=await ownerDB.prepare("SELECT 1 ok FROM dc_owner_store_marker WHERE id=1 AND scope='owner-v1'").first();
    const primaryMarker=await db.prepare("SELECT 1 ok FROM sqlite_schema WHERE name='dc_owner_store_marker'").first();
    const ownerInvalid=await ownerDB.prepare("SELECT 1 bad FROM dc_number WHERE NOT ((kind='personal' AND code='0000000000' AND ordinal=0) OR (kind='official' AND code='FFFFFFFFFF' AND ordinal=1099511627775)) LIMIT 1").first();
    const primaryInvalid=await db.prepare("SELECT 1 bad FROM dc_number WHERE kind NOT IN ('regular','founder') OR code IN ('0000000000','FFFFFFFFFF') LIMIT 1").first();
    check(marker?.ok===1&&!primaryMarker&&!ownerInvalid&&!primaryInvalid,503,'closed');
    // A missing/failed support table in either store must prevent summary, reads and writes.
    await ownerDB.prepare('SELECT 1 ok FROM dc_support_thread LIMIT 1').first();
    await db.prepare('SELECT 1 ok FROM dc_support_thread LIMIT 1').first();
    await ownerDB.prepare('SELECT 1 ok FROM dc_support_message LIMIT 1').first();
    await db.prepare('SELECT 1 ok FROM dc_support_message LIMIT 1').first();
    const own=n=>n==='0000000000'||n==='FFFFFFFFFF';
    const ownerEnv={...env,MEMBERS:ownerDB,OWNER_SCOPE:true,SHARED_CATALOG_DB:db};
    if(new URL(request.url).pathname==='/admin/members/support-attachment-upload'){
      check(request.method==='POST'&&!new URL(request.url).search&&env.ADMIN_SUPPORT_WRITE_ENABLED==='1',403,'access');
      const data={number:request.headers.get('X-DC-Attachment-Number'),action:'upload',payload:attachmentHeaders(request,true)};
      const result=await operatorAttachment(request,own(data.number)?ownerEnv:env,headers,data,reauthorize);return Response.json(result,{headers});
    }
    if(new URL(request.url).pathname==='/admin/members/support-attachment'){
      check(request.method==='POST'&&!new URL(request.url).search&&/^application\/json$/i.test(request.headers.get('Content-Type')||''),403,'access');
      const data=await readBody(request,8192);
      check(data?.action!=='upload',403,'access');
      if(data&&Object.keys(data).length===1&&data.action==='status'){check(typeof reauthorize==='function',403,'access');const status=await operatorAttachmentStatus(env);await reauthorize();return Response.json(status,{headers});}
      headers.set('Access-Control-Expose-Headers','Content-Disposition');
      const result=await operatorAttachment(request,own(data?.number)?ownerEnv:env,headers,data,reauthorize);
      return result instanceof Response?result:Response.json(result,{headers});
    }
    if(request.method==='GET'){
      const params=new URL(request.url).searchParams;
      if(params.has('number'))return operatorSupport(request,own(params.get('number'))?ownerEnv:env,headers,readBody);
      const [regular,owner]=await Promise.all([operatorSupport(request,env,headers,readBody),operatorSupport(request,ownerEnv,headers,readBody)]);
      const [r,o]=await Promise.all([regular.json(),owner.json()]);
      const pendingCount=r.pendingCount+o.pendingCount;
      check(Number.isSafeInteger(pendingCount)&&pendingCount>=0,503,'closed');
      if(params.get('summary')==='1')return Response.json({pendingCount},{headers});
      // Each DB supplies up to 100 rows and its own indication of an extra row.
      // Global next must follow the merged last row, never a single-DB cursor.
      const merged=[...r.threads,...o.threads].sort((a,b)=>(params.has('view')?0:b.awaitingReply-a.awaitingReply)||b.changed-a.changed||(a.code<b.code?-1:a.code>b.code?1:0));
      check(new Set(merged.map(t=>t.code)).size===merged.length,503,'closed');
      const threads=merged.slice(0,100),hasMore=merged.length>100||r.hasMore===true||o.hasMore===true,last=threads.at(-1);
      return Response.json({threads,pendingCount,canWrite:r.canWrite&&o.canWrite,hasMore,next:params.has('view')&&hasMore&&last?{changed:last.changed,code:last.code}:null},{headers});
    }
    const data=await readBody(request,4096);
    return operatorSupport(request,own(data?.number)?ownerEnv:env,headers,async()=>data);
  }
  if(new URL(request.url).pathname==='/admin/members/scores'){
    check(pilot&&env.PILOT_EVIDENCE_ENABLED==='1'&&env.ADMIN_SCORE_ENABLED==='1',503,'closed');
    if(request.method==='POST')check(write&&/^application\/json$/i.test(request.headers.get('Content-Type')||''),403,'access');
    return scoreReview(request,db,headers,u.id);
  }
  if(new URL(request.url).pathname==='/admin/members/evidence'){
    check(pilot&&env.PILOT_EVIDENCE_ENABLED==='1',503,'closed');
    if(request.method==='POST'){
      check(write&&/^application\/json$/i.test(request.headers.get('Content-Type')||''));
      const {id,action}=await readBody(request,512);
      check(['approve','reject','flag'].includes(action));
      // Once the review desk is enabled, all verdicts must use its audited endpoint.
      check(action==='flag'||env.ADMIN_SCORE_ENABLED!=='1',403,'access');
      const ok=action==='flag'?await flagProof(db,id):await decideProof(db,id,action==='approve');
      check(ok,409,'stale');
      return Response.json({ok},{headers});
    }
    const query=new URL(request.url).searchParams;
    if(query.has('id')){
      const proof=await inspect(db,query.get('id'));
      check(proof,404,'missing');
      return Response.json(proof,{headers});
    }
    const number=query.get('number');
    check(!number||/^[A-F0-9]{10}$/.test(number));
    const list=await db.prepare(`SELECT id,n.code,board,score,received_ms,state,reason,expires_ms
     FROM dc_proof JOIN dc_number n USING(subject) WHERE expires_ms>?
       AND (? IS NULL OR n.code=?) ORDER BY (state='pending') DESC,received_ms DESC LIMIT 100`)
      .bind(Date.now(),number,number).all();
    return Response.json({records:list.results},{headers});
  }
  if(request.method==='POST'){
    check(/^application\/json$/i.test(request.headers.get('Content-Type')||''));
    const {version,number,ticket,action,reason}=await readBody(request,2048);
    check(Number.isSafeInteger(version)&&Number.isSafeInteger(ticket)&&ticket>=0&&typeof reason==='string'&&reason.trim()&&reason.length<=120);
    const gate=action==='受付を停止'||action==='受付を再開';
    const target=gate?null:await db.prepare('SELECT n.subject,a.until_at FROM dc_number n JOIN dc_account a USING(subject) WHERE code=? AND a.closed_at IS NULL AND n.kind=?').bind(number,'regular').first();
    check(gate?ticket===0&&number==='':!!target);
    const item=ticket?await db.prepare('SELECT kind FROM dc_review WHERE id=? AND subject=?').bind(ticket,target.subject).first():null;
    check(!ticket||!!item,409,'stale');
    if(!gate)check((item?.kind==='画像'?['承認','差し戻し']:item?['警告','問題なし','7日間停止','30日間停止']:target.until_at>now?['停止解除']:['7日間停止']).includes(action));
    if(action==='7日間停止')check(target.until_at<=now,409,'stale');
    const nonce=crypto.randomUUID(),subject=target?.subject||'';
    const statements=[db.prepare(`INSERT INTO dc_audit(stamp,actor,number,action,reason,nonce)
      SELECT ?,?,?,?,?,? WHERE (SELECT version FROM dc_gate WHERE id=1)=? AND
      (?=0 OR EXISTS(SELECT 1 FROM dc_review WHERE id=? AND subject=?)) AND
      (?='' OR EXISTS(SELECT 1 FROM dc_account WHERE subject=? AND closed_at IS NULL)) RETURNING id`).bind(now,u.id,number,action,reason.trim(),nonce,version,ticket,ticket,subject,subject,subject)];
    if(action==='承認')statements.push(db.prepare(`INSERT INTO dc_picture(subject,photo) SELECT subject,photo FROM dc_review
      WHERE id=? AND kind='画像' AND EXISTS(SELECT 1 FROM dc_audit WHERE nonce=?) ON CONFLICT(subject) DO UPDATE SET photo=excluded.photo`).bind(ticket,nonce));
    if(ticket)statements.push(db.prepare('DELETE FROM dc_review WHERE id=? AND EXISTS(SELECT 1 FROM dc_audit WHERE nonce=?)').bind(ticket,nonce));
    const [receipt]=await db.batch(statements);
    check(receipt.results.length,409,'stale');
    return Response.json({ok:true},{headers});
  }
  // Exclude both reserved identities. Never expose raw profiles or save payloads.
  const fromMembers=" FROM dc_number n JOIN dc_identity i USING(subject) JOIN dc_account a USING(subject) WHERE n.kind IN ('regular','founder') AND a.state='active'";
  setStage('member-data-query');
  const [counts,people,games,owners]=await db.batch([
    db.prepare('SELECT count(*) total,count(CASE WHEN i.verified_at>=? THEN 1 END) today,count(CASE WHEN EXISTS(SELECT 1 FROM dc_session s WHERE s.subject=n.subject AND s.expires>?) THEN 1 END) active'+fromMembers).bind(day,now),
    db.prepare("SELECT n.code number,coalesce((SELECT json_extract(details,'$.name') FROM dc_profile WHERE subject=n.subject),'') name,(SELECT count(*) FROM dc_save WHERE subject=n.subject AND payload IS NOT NULL) slots,"+(pilot?"CASE WHEN a.closed_at IS NOT NULL THEN '退会申請中' WHEN a.until_at>"+now+" THEN '停止中' ELSE '利用中' END":"'利用中'")+" status"+fromMembers+' ORDER BY i.verified_at DESC,n.code LIMIT 100'),
    db.prepare("SELECT s.game,count(distinct s.subject) users,count(*) slots FROM dc_save s JOIN dc_number n USING(subject) JOIN dc_account a USING(subject) WHERE n.kind IN ('regular','founder') AND a.state='active' AND s.payload IS NOT NULL GROUP BY s.game ORDER BY users DESC"),
    db.prepare("SELECT count(*) amount FROM dc_number WHERE kind IN ('personal','official')")
  ]);
  const bytes=counts.meta?.size_after;
  let ops={open:false,queue:null,log:null,backup:null,daily:null,monthly:null,failed:null,sync:null};
  if(pilot){
    const date=new Date(now*1000).toISOString().slice(0,10);
    setStage('member-operations-query');
    const [gate,meter,queue,log,backup]=await db.batch([
      db.prepare('SELECT version,opened,(SELECT count(*) FROM dc_review JOIN dc_account USING(subject) WHERE closed_at IS NULL) pending FROM dc_gate WHERE id=1'),
      db.prepare('SELECT coalesce(sum(sent),0) monthly,coalesce(sum(sent) FILTER (WHERE day=?),0) daily,coalesce(sum(failed) FILTER (WHERE day=?),0) failed,coalesce(sum(sync) FILTER (WHERE day=?),0) sync FROM dc_meter WHERE day>=?').bind(date,date,date,date.slice(0,8)+'01'),
      db.prepare("SELECT id,code number,r.kind type,note,photo FROM dc_review r JOIN dc_number n USING(subject) JOIN dc_account a USING(subject) WHERE a.closed_at IS NULL ORDER BY id LIMIT 10"),
      db.prepare("SELECT datetime(stamp,'unixepoch','+9 hours')||' '||number||' '||action title,reason FROM dc_audit ORDER BY id DESC LIMIT 50"),
      db.prepare("SELECT datetime(stamp,'unixepoch','+9 hours') ts FROM dc_backup ORDER BY stamp DESC LIMIT 1")
    ]);
    setStage('member-operations-response');
    const {opened,version,pending}=gate.results[0];
    ops={scoreDesk:write&&env.PILOT_EVIDENCE_ENABLED==='1'&&env.ADMIN_SCORE_ENABLED==='1',write,version,pending,open:!!opened,queue:queue.results,log:log.results,backup:backup.results[0]?.ts??null,...meter.results[0]};
  }
  setStage('member-data-response');
  let ownerCount=owners.results[0].amount,ownerMigrationAvailable=false;
  // The existing administrator-only read gate is already verified. Return a fixed
  // diagnostic even when prerequisites are absent, without enabling migration.
  // Never return the settings, binding names, identity, queries or error details.
  const diagnose=env.PILOT_OPERATOR_AUTH!=='staging'&&env.MEMBER_ORIGIN==='https://members.denkicontrol.com';
  let ownerMigrationStage=diagnose?'scope-disabled':null;
  if(env.OWNER_SCOPE_ENABLED==='1'){
    if(diagnose)ownerMigrationStage=!env.OWNER_MEMBERS?'target-unbound':env.OWNER_MEMBERS===db?'target-alias':'target-read';
    if(env.OWNER_MEMBERS&&env.OWNER_MEMBERS!==db){
      try {
        const result=await env.OWNER_MEMBERS.prepare("SELECT count(*) amount FROM dc_number WHERE kind IN ('personal','official')").first();
        const ownerReserved=result?.amount;
        check(Number.isSafeInteger(ownerReserved)&&ownerReserved>=0,503,'closed');
        ownerCount+=ownerReserved;
        if(diagnose){
          ownerMigrationStage=!pilot?'mode':ownerReserved!==0?'target-not-empty':!env.OWNER_LEGACY?'legacy-unbound':'binding';
          if(pilot&&ownerReserved===0&&env.OWNER_LEGACY) {
            ownerMigrationStage=await ownerMigrationReadiness(env.OWNER_LEGACY,env.OWNER_MEMBERS,db,env);
            ownerMigrationAvailable=ownerMigrationStage==='ready'&&env.OWNER_MIGRATION_ENABLED==='1';
          }
        }
      }catch{ownerCount=null;if(diagnose)ownerMigrationStage='target-read'}
    }
  }
  return Response.json({...counts.results[0],owners:ownerCount,ownerMigrationAvailable,appearanceReadAvailable:pilot&&await appearanceReadReady(env),...(diagnose?{ownerMigrationStage,ownerDiagnosticRevision:'owner-readiness-v4'}:{}),people:people.results,games:games.results,
    mb:Number.isSafeInteger(bytes)&&bytes>0?Math.ceil(bytes/1000)/1000:null,
    ...ops},{headers});
}
