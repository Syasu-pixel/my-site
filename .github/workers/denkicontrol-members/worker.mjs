import {authoritativeBridge,authoritativeProof,admissionProofRoute} from './comment-authoritative.mjs';
import {retireLinkedMembers} from './comment-retirement.mjs';
import {commentRoute,commentIdentityRoute,commentAuthorizeRoute,commentCors,hasCommentCookie} from './comment-bridge.mjs';
import {volt} from './pilot/volt.mjs';
import {gameAction} from './pilot/game.mjs';
import {expireEvidence} from './evidence.mjs';
import {weekly} from './pilot-backup.mjs';
import {context,check,shape,ready,expire,ownerStoreFor} from './auth.mjs';
import {storage} from './storage.mjs';
import {grantMemberBadges} from './growth-badges.mjs';
import {appearance} from './appearance-service.mjs';
import {ownerSoftwareTest} from './software-notices/owner-acceptance.mjs';
import {memberSupport} from './support/service.mjs';
import {memberAttachment,attachmentHeaders} from './support/attachment.mjs';
import {softwareCatalog} from './software-notices/catalog-service.mjs';
import {adminMembers} from './admin-members.mjs';
import {render} from './page.mjs';
import {favoriteRoute,favoriteCors,favoriteBridge} from './favorites-bridge.mjs';
import {countryRoute,countryCors,countryBridge} from './country-bridge.mjs';

async function readBody(request,max) {
  check(request.body && Number(request.headers.get('Content-Length')||0)<=max,413,'size');
  const input=request.body.getReader(), decoder=new TextDecoder('utf-8',{fatal:true});
  let text='',size=0;
  for (;;) {
    const {done,value}=await input.read();
    if(done) break;
    size+=value.byteLength;
    if(size>max) { await input.cancel(); check(false,413,'size'); }
    try {text+=decoder.decode(value,{stream:true});} catch {check(false);}
  }
  try {return JSON.parse(text+decoder.decode());} catch {check(false);}
}
async function api(c,route,data,env,headers) {
  if(route==='/request') return c.begin(data);
  if(route==='/prefill') return c.prefill(data);
  if(route==='/verify') return c.verify(data);
  const row=await c.current();
  c.authenticated=row;
  c.softwareQualified=c.pilot&&env.MEMBER_SOFTWARE_CATALOG_ENABLED==='1';
  c.badgeGrowth=c.pilot&&env.MEMBER_BADGE_GROWTH_ENABLED==='1';
  c.activeGameFavorites=c.pilot&&env.MEMBER_GAME_CATALOG_V39==='1';
  if(route!=='/me') check(data?.scope===row.scope,409,'changed');
  if(['/switch','/logout','/logout-all'].includes(route)) {
    shape(data,['scope']);
    return route==='/switch'?c.switchOwner(row):c.logout(row,route==='/logout-all');
  }
  if(c.pilot){
    if(c.ownerScope)check(route!=='/close'&&route!=='/restore',403,'access');
    const {stmt,now,sessionKey}=c;
    if(route==='/session-check'){
      shape(data,['scope']);
      return {closedAt:row.closed_at??null};
    }
    if(route==='/close'||route==='/restore'){
      shape(data,['scope']);
      check(row.signed_at<=now && now-row.signed_at<600,403,'access');
      const closing=route==='/close';
      const [result]=await c.db.batch([
        stmt(`UPDATE dc_account SET closed_at=? WHERE subject=? AND closed_at IS ${closing?'NULL':'NOT NULL'} AND EXISTS(SELECT 1 FROM dc_session WHERE session_key=? AND scope=?) RETURNING subject`,closing?now:null,row.subject,sessionKey,row.scope),
        stmt('DELETE FROM dc_session WHERE subject=? AND session_key<>? AND EXISTS(SELECT 1 FROM dc_session WHERE session_key=?)',row.subject,sessionKey,sessionKey)
      ]);
      check(result.results.length,409,'stale');
      return {closed:closing};
    }
    if(row.closed_at){
      check(route==='/me',403,'access');
      return {scope:row.scope,closedAt:row.closed_at};
    }
    if(route.startsWith('/support-attachment-'))return memberAttachment(c,row,route,data,env,headers);
    if(['/support','/support-send','/support-read'].includes(route))return memberSupport(c,row,route,data,env);
    if(route==='/software-catalog')return softwareCatalog(c,row,data,env);
    if(route==='/software-owner-test')return ownerSoftwareTest(c,row,data,env);
    if(route==='/appearance'||route==='/appearance-save')return appearance(c,row,route,data,env);
    if(route.startsWith('/game/')){
      check(env.PILOT_GAME_ENABLED==='1'&&env.PILOT_EVIDENCE_ENABLED==='1',404,'missing');
      if(route.startsWith('/game/volt/')){
        check(env.PILOT_VOLT_ENABLED==='1',404,'missing');
        return volt(c,row,route,data,env.VOLT_ENGINE);
      }
      return gameAction(c,row,route,data);
    }
    if(route==='/export'){
      shape(data,['scope']);
      check(row.signed_at<=now && now-row.signed_at<600,403,'access');
      const member=await stmt(`SELECT n.code,p.details FROM dc_session s JOIN dc_number n USING(subject)
          JOIN dc_account a USING(subject) LEFT JOIN dc_profile p USING(subject)
          WHERE s.subject=? AND s.session_key=? AND s.scope=? AND s.expires>?
          AND a.closed_at IS NULL AND a.until_at<=?`,row.subject,sessionKey,row.scope,now,now).first();
      check(member,403,'access');
      const fields=['name','icon','photo','stars','favorites','software','display','earned','tiers','badgeAt','country'];
      const savedProfile=member.details?JSON.parse(member.details):null;
      const profile=savedProfile&&c.badgeGrowth?grantMemberBadges(savedProfile,row,now,c.ownerScope):savedProfile;
      return {format:'dc-member-v1',exportedAt:new Date(now*1000).toISOString(),number:member.code,
        profile:profile&&Object.fromEntries(fields.map(key=>[key,profile[key]]))};
    }
    if(route==='/report'){
      shape(data,['scope','number','reason']);
      check(typeof data.number==='string'&&/^[0-9A-F]{10}$/.test(data.number)&&typeof data.reason==='string'&&data.reason.trim()&&data.reason.length<=120);
      await c.throttle(row.subject,'report',3600,10);
      await stmt(`INSERT OR IGNORE INTO dc_review(subject,kind,note,opened,reporter)
        SELECT n.subject,'通報',?,?,? FROM dc_number n JOIN dc_account a USING(subject) WHERE code=? AND n.subject<>? AND a.closed_at IS NULL AND
        (SELECT count(*) FROM dc_review WHERE reporter=?)<5`,data.reason.trim(),now,row.subject,data.number,row.subject,row.subject).run();
      return {accepted:true};
    }
    check(route!=='/save' && route!=='/load',403,'closed');
  }
  return storage(c,row,route,data);
}
// The default export never accepts non-invited addresses. Only local tests
// inject an in-memory mailbox, with a fixed .invalid origin and fake credentials.
export function createWorker(rehearsal=null){
return {
  async scheduled(event,env) { if(env.MEMBERS)await expire(env.MEMBERS);
    if(env.MODE==='invitation'){
      const now=Math.floor(Date.now()/1000);
      await env.MEMBERS.batch([
        env.MEMBERS.prepare('DELETE FROM dc_hold WHERE until_at<=?').bind(now),
        env.MEMBERS.prepare("DELETE FROM dc_meter WHERE day<date(?,'unixepoch','-90 days')").bind(now),
        env.MEMBERS.prepare('DELETE FROM dc_audit WHERE stamp<=?').bind(now-365*86400)
      ]);
      if(env.PILOT_EVIDENCE_ENABLED==='1')await expireEvidence(env.MEMBERS);
      if(env.PILOT_RETIRE_ENABLED==='1')await retireDue(env,now);
      // Use the scheduled tick for cadence. Startup jitter must not skip a week.
      // Keep retirement, session expiry and other housekeeping on wall time.
      const tick=Math.floor(event?.scheduledTime/1000);
      await weekly(env,Number.isSafeInteger(tick)&&tick<=now&&tick>=now-3600?tick:now);
    } },
  async fetch(request,env,ctx) {
    const url=new URL(request.url);
    const headers=new Headers({
      'Content-Type':'application/json; charset=UTF-8','Cache-Control':'private, no-store',
      'Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff',
      'X-Robots-Tag':'noindex, nofollow','X-Frame-Options':'DENY',
      'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
      'Cross-Origin-Resource-Policy':'same-origin'
    });
    try {
      check(ready(env,url),503,'closed');
      if(url.pathname===favoriteRoute&&!url.search&&env.RELEASE_VERSION==='member-v1'){
        check(env.MEMBER_FAVORITE_BRIDGE_ENABLED==='1',404,'missing');
        if(favoriteCors(request,headers))return new Response(null,{status:204,headers});
        const data=await readBody(request,1024);
        const scope=await ownerStoreFor(request,'/favorites-bridge',data,env)?{...env,OWNER_SCOPE:true,MEMBERS:env.OWNER_MEMBERS,SHARED_CATALOG_DB:env.MEMBERS,OWNER_CHECK_INVITE:undefined}:env;
        const c=await context(request,scope,ctx,headers,rehearsal),row=await c.current();
        const result=await favoriteBridge(c,row,data,env);
        if(data.op==='set'&&result.state==='ready')await c.renew(row);
        return Response.json(result,{headers});
      }
      if(url.pathname===countryRoute&&!url.search&&env.RELEASE_VERSION==='member-v1'){
        check(env.MEMBER_COUNTRY_BRIDGE_ENABLED==='1',404,'missing');
        if(countryCors(request,headers))return new Response(null,{status:204,headers});
        const data=await readBody(request,1024);
        const scope=await ownerStoreFor(request,'/country-bridge',data,env)?{...env,OWNER_SCOPE:true,MEMBERS:env.OWNER_MEMBERS,SHARED_CATALOG_DB:env.MEMBERS,OWNER_CHECK_INVITE:undefined}:env;
        const c=await context(request,scope,ctx,headers,rehearsal),row=await c.current();
        const result=await countryBridge(c,row,data,env);
        if(data.op==='set'&&result.state==='ready')await c.renew(row);
        return Response.json(result,{headers});
      }
      if(url.pathname===commentAuthorizeRoute)return new Response(null,{status:404,headers});
      if(url.pathname===admissionProofRoute&&!url.search&&env.RELEASE_VERSION==='member-v1')return await authoritativeProof(request,env);
      if([commentIdentityRoute,commentRoute].includes(url.pathname)&&!url.search&&env.RELEASE_VERSION==='member-v1'){
        const identity=url.pathname===commentIdentityRoute;
        if(commentCors(request,headers))return new Response(null,{status:204,headers});
        const data=await readBody(request,identity?1024:8192);
        if(identity){shape(data,['op','article','release']);check(data.op==='status');}
        if(!hasCommentCookie(request)){
          check(identity,401,'login');
          return Response.json({state:'signed-out'},{headers});
        }
        if(identity&&(env.MEMBER_COMMENT_BRIDGE_ENABLED!=='1'||env.MEMBER_COMMENT_AUTHORITATIVE_READY!=='1'||env.MEMBER_COMMENT_RETIRE_READY!=='1'))return Response.json({state:'member-paused'},{headers});
        check(env.MEMBER_COMMENT_BRIDGE_ENABLED==='1',404,'missing');
        if(!identity)check(data?.op!=='status');
        const scope=await ownerStoreFor(request,'/comment-bridge',data,env)?{...env,OWNER_SCOPE:true,MEMBERS:env.OWNER_MEMBERS,SHARED_CATALOG_DB:env.MEMBERS,OWNER_CHECK_INVITE:undefined}:env;
        const c=await context(request,scope,ctx,headers,rehearsal),row=await c.current();
        return Response.json(await authoritativeBridge(c,row,data,env),{headers});
      }
      if((['/admin/members','/admin/members/scores','/admin/members/comment-delivery'].includes(url.pathname)&&!url.search)||['/admin/members/evidence','/admin/members/support','/admin/members/support-attachment','/admin/members/support-attachment-upload','/admin/members/owner-migrate','/admin/members/appearance','/admin/members/appearance-image'].includes(url.pathname)||(url.pathname==='/admin/members/software-audit'&&!url.search)){
        // Optional: use a separate binding to the invitation DB from the existing
        // management endpoint. Never grant writes against the owner binding.
        const target=env.MODE==='owners'&&env.ADMIN_TARGET==='invitation'
          ?{...env,MODE:'invitation',MEMBERS:env.PILOT_MEMBERS}:env;
        check(target.MEMBERS,503,'closed');
        return await adminMembers(request,target,headers,readBody);
      }
      if(request.method==='GET' && url.pathname==='/') {
        headers.set('Location','/account-check/#code');
        return new Response(null,{status:302,headers});
      }
      if(request.method==='GET' && ['/account-check/','/en/account-check/'].includes(url.pathname)) {
        const nonce=crypto.randomUUID().replaceAll('-','');
        headers.set('Content-Type','text/html; charset=UTF-8');
        headers.set('Content-Security-Policy',`default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; img-src blob:; connect-src 'self'`);
        return new Response(render(url.pathname.startsWith('/en/'),nonce,env.MODE==='invitation',env.SIGN_OUT_NOTICE,env.SIGN_OUT_AT,env.SIGN_OUT_NOTICE_END),{headers});
      }
      check(url.pathname.startsWith('/member-api/') && !url.search,404,'missing');
      check(request.method==='POST',405,'method');
      const route=url.pathname.substring('/member-api'.length);
      const binaryUpload=route==='/support-attachment-upload';
      check(request.headers.get('Origin')===env.MEMBER_ORIGIN &&
        ['same-origin',null].includes(request.headers.get('Sec-Fetch-Site')) &&
        request.headers.get('X-DC-Account')==='1' &&
        (binaryUpload?request.headers.get('Content-Type')==='application/octet-stream':/^application\/json(;\s*charset=utf-8)?$/i.test(request.headers.get('Content-Type')||'')),403,'access');
      // Do not parse a multi-megabyte body before verifying the member cookie.
      if(route==='/support-attachment-upload'){
        const scope=await ownerStoreFor(request,route,null,env)?{...env,OWNER_SCOPE:true,MEMBERS:env.OWNER_MEMBERS,SHARED_CATALOG_DB:env.MEMBERS,OWNER_CHECK_INVITE:undefined}:env;
        check(scope.MEMBER_SUPPORT_ATTACHMENTS_ENABLED==='1'&&scope.MEMBER_SUPPORT_TEMP_BUCKET,503,'closed');
        const c=await context(request,scope,ctx,headers,rehearsal);await c.current();
        const data=attachmentHeaders(request);
        const result=await api(c,route,data,scope,headers);
        return result instanceof Response?result:Response.json(result,{headers});
      }
      const data=await readBody(request,route==='/appearance-save'?850000:route.startsWith('/support-attachment-')?8192:route==='/support-send'?4096:route==='/game/volt/finish'?109000:route==='/game/finish'?34000:['/save','/profile'].includes(route)?150000:1024);
      const scope=await ownerStoreFor(request,route,data,env)?{...env,OWNER_SCOPE:true,MEMBERS:env.OWNER_MEMBERS,SHARED_CATALOG_DB:env.MEMBERS,OWNER_CHECK_INVITE:undefined}:env;
      const c=await context(request,scope,ctx,headers,rehearsal);
      const result=await api(c,route,data,scope,headers);
      if(c.pilot&&c.authenticated&&['/me','/profile','/name-check','/report','/export','/game/start','/game/finish','/game/volt/start','/game/volt/finish'].includes(route)){
        await c.renew(c.authenticated);
      }
      return result instanceof Response?result:Response.json(result,{headers});
    } catch(error) {
      const safe=Number.isInteger(error.status) && ['invalid','login','changed','size','method','access','missing',
        'closed','cleanup','limited','code','address','stale','cooldown','duplicate','audit','no-update','already-tested','mail-limit','mail','blocked','image'].includes(error.message);
      headers.delete('Set-Cookie');
      return Response.json({error:safe?error.message:'unavailable'},{status:safe?error.status:503,headers});
    }
  }
};
}
export default createWorker();

export async function retireDue(env,now){
 if(env.MODE!=='invitation'||env.PILOT_RETIRE_ENABLED!=='1')return 0;
 if(!Number.isSafeInteger(now)||now<2592000||env.PILOT_ORIGIN!==env.MEMBER_ORIGIN||!env.PILOT_ORIGIN)throw Error('retirement settings');
 const db=env.MEMBERS;
 // A persistent additive guard, once installed/activated, must never be bypassed by a flag.
 const retirementSchema=await db.prepare("SELECT 1 AS present FROM sqlite_schema WHERE type='table' AND name='dc_comment_retire_policy_v3'").first();
 if(retirementSchema){
  const policy=await db.prepare('SELECT enabled FROM dc_comment_retire_policy_v3 WHERE id=1').first();
  if(!policy)throw Error('retirement policy missing');
  if(policy.enabled===1){const result=await retireLinkedMembers(env,now);if(result.failed)throw Error('comment retirement incomplete');return result.retired;}
 }
 const result=await db.prepare(`DELETE FROM dc_account WHERE subject IN (
   SELECT a.subject FROM dc_account a JOIN dc_number n USING(subject)
   WHERE a.closed_at IS NOT NULL AND a.closed_at<=? AND n.kind='regular'
   AND EXISTS(SELECT 1 FROM sqlite_schema WHERE type='trigger' AND name='dc_retire_regular' AND tbl_name='dc_account')
   ORDER BY a.closed_at,a.subject LIMIT 20
 ) RETURNING 1 AS removed`).bind(now-2592000).all();
 return result.results.length;
}
