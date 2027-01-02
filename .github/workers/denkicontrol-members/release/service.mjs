import {sweepCommentDelivery} from '../comment-retry.mjs';
import {withDesk} from '../pilot/desk-worker.mjs';
import {weekly} from '../pilot-backup.mjs';
import {dispatch} from './notice.mjs';
import {email,ready,expire} from '../auth.mjs';
import {collectAppearance} from '../appearance-service.mjs';
import {collectSupportTemp} from '../support/attachment.mjs';
import {unsubscribeRoute} from '../software-notices/unsubscribe-route.mjs';
import {enqueueSoftware} from '../software-notices/queue.mjs';
import {dispatchSoftware} from '../software-notices/dispatch.mjs';
import {importSoftwareAudit} from '../software-notices/audit-import.mjs';
import {runNativeAudit} from '../software-notices/native-audit.mjs';
export const origin='https://members.denkicontrol.com';
export const backupCron='0 18 * * SUN',maintenanceCron='*/10 * * * *',nativeAuditCron='5,15,25,35,45,55 * * * *',attachmentCleanupCron='3,13,23,33,43,53 * * * *',commentDeliveryCron='7,17,27,37,47,57 * * * *';
function configure(raw){
 const env={...raw,MODE:'invitation',MEMBER_ORIGIN:origin,PILOT_ORIGIN:origin,PILOT_DESK_ENABLED:'1',
  PILOT_INVITES:'',PILOT_OPERATOR_AUTH:'',PILOT_GAME_ENABLED:'0',PILOT_BACKUP_ENABLED:'1',MEMBER_PROGRESS:'1',
  ADMIN_WRITE_ENABLED:'0',PILOT_RETIRE_ENABLED:raw.RETIRE_ENABLED==='1'&&raw.MEMBER_CLOSURE_MAIL_ENABLED==='1'?'1':'0'};
 // One explicitly configured operator-controlled test mailbox, never an owner reservation.
 // Keep both the public flag and the existing D1 gate authoritative.
 if(raw.CHECK_ADDRESS){
  const check=email(raw.CHECK_ADDRESS);
  if(!check||check===email(raw.OWNER_EMAIL)||raw.PUBLIC_SIGNUP!=='0')throw Error('invalid check mailbox');
  env.PILOT_INVITES=check;
 }
 const secrets=[env.MEMBER_KEY,env.NOTICE_KEY,env.PILOT_BACKUP_KEY];
 if(raw.RELEASE_VERSION!=='member-v1'||!ready(env,new URL(origin))||!env.PRIVATE_PILOT_BACKUPS||
   secrets.some(s=>!/^[a-f0-9]{64}$/.test(s))||new Set(secrets).size!==3)throw Error('release configuration');
 return env;
}
export function ownerEnvironment(env){
 if(env.OWNER_SCOPE_ENABLED!=='1'||!env.OWNER_MEMBERS||env.OWNER_MEMBERS===env.MEMBERS)return null;
 return {...env,MEMBERS:env.OWNER_MEMBERS,OWNER_SCOPE:true,SHARED_CATALOG_DB:env.MEMBERS,
  PUBLIC_SIGNUP:'0',PILOT_RETIRE_ENABLED:'0',OWNER_CHECK_INVITE:undefined,CHECK_ADDRESS:undefined,
  SOFTWARE_OWNER_TEST_ENABLED:'0'};
}
// Defense in depth for the actual scheduled purge. Never return subjects, email
// addresses, schema text or raw counts from the public HTTP service.
export async function retirementReady(env,now){
 const db=env.MEMBERS;
 const schema=await db.prepare(`SELECT COUNT(*) AS n FROM sqlite_schema WHERE type='trigger' AND
 name IN ('dc_retire_regular','dc_request_notice','dc_complete_notice','dc_appearance_identity_delete','dc_appearance_delete_gc')`).first();
 if(schema?.n!==5)return false;
 const missing=await db.prepare(`SELECT COUNT(*) AS n FROM dc_account a JOIN dc_number n USING(subject)
 LEFT JOIN dc_address d USING(subject)
 WHERE n.kind='regular' AND a.closed_at IS NOT NULL AND a.closed_at<=? AND d.subject IS NULL`).bind(now-2592000).first();
 return missing?.n===0;
}
export async function mirrorOwnerSnapshot(env){
 const snapshot=await env.SHARED_CATALOG_DB.prepare('SELECT stamp,digest,payload FROM dc_software_snapshot WHERE id=1').first();
 if(!snapshot)return false;
 const before=await env.MEMBERS.prepare('SELECT stamp,digest FROM dc_software_snapshot WHERE id=1').first();
 if(before&&before.stamp===snapshot.stamp&&before.digest!==snapshot.digest)throw Error('owner snapshot mismatch');
 await env.MEMBERS.prepare(`INSERT INTO dc_software_snapshot VALUES(1,?,?,?)
 ON CONFLICT(id) DO UPDATE SET stamp=excluded.stamp,digest=excluded.digest,payload=excluded.payload
 WHERE dc_software_snapshot.stamp<excluded.stamp`).bind(snapshot.stamp,snapshot.digest,snapshot.payload).run();
 const after=await env.MEMBERS.prepare('SELECT stamp,digest FROM dc_software_snapshot WHERE id=1').first();
 return after?.stamp===snapshot.stamp&&after.digest===snapshot.digest;
}
export function service(assets){
 const site=withDesk(assets);
 return {
 async fetch(request,raw,ctx){
  const url=new URL(request.url);
  if(url.origin!==origin||url.pathname.startsWith('/ops/'))return new Response(null,{status:404});
  let env;
  try{env=configure(raw)}catch{return new Response(null,{status:503})}
  if(url.pathname==='/admin/members/appearance-image')env.ADMIN_APPEARANCE_PRESET_ASSETS=assets;
  if(url.pathname==='/software-unsubscribe')return unsubscribeRoute(request,env);
  if(request.method==='GET'&&/^\/(?:en\/)?(?:mypage|account-check)\/$/.test(url.pathname)){
   // This is a public status only. Issuance and redemption still recheck both gates.
   let accepting=false;
   if(env.PUBLIC_SIGNUP==='1'){
    try{accepting=(await env.MEMBERS.prepare('SELECT opened FROM dc_gate WHERE id=1').first())?.opened===1}
    catch{accepting=false}
   }
   env.SIGNUP_PAUSED=!accepting;
  }
  if(url.pathname.startsWith('/admin/')&&request.method==='POST'&&!(url.pathname==='/admin/members/support'&&env.ADMIN_SUPPORT_WRITE_ENABLED==='1')&&!(['/admin/members/support-attachment','/admin/members/support-attachment-upload'].includes(url.pathname)&&env.MEMBER_SUPPORT_ATTACHMENTS_ENABLED==='1')&&!(url.pathname==='/admin/members/owner-migrate'&&env.OWNER_SCOPE_ENABLED==='1'&&env.OWNER_MIGRATION_ENABLED==='1'))return new Response(null,{status:405});
  if(url.pathname==='/admin/members'&&request.method==='GET'){
   const result=await site.fetch(request,env,ctx);
   if(!result.ok)return result;
   const data=await result.json();
   data.open=Boolean(data.open&&env.PUBLIC_SIGNUP==='1');
   return Response.json(data,{headers:result.headers});
  }
  return site.fetch(request,env,ctx);
 },
 async scheduled(event,raw){
  const env=configure(raw),now=Math.floor(Date.now()/1000),stamp=Math.floor(event.scheduledTime/1000);
  if(!Number.isSafeInteger(stamp)||stamp>now||now-stamp>3600)throw Error('invalid schedule');
  if(event.cron===backupCron){
    const failed=[];let result;
    try{result=await weekly(env,stamp)}catch{failed.push('member backup')}
    const owners=ownerEnvironment(env);
    if(owners)try{await weekly(owners,stamp)}catch{failed.push('owner backup')}
    if(failed.length)throw Error('backup incomplete: '+failed.join(', '));
    return result;
  }
  if(event.cron===attachmentCleanupCron){
   if(env.MEMBER_SUPPORT_TEMP_CLEANUP_ENABLED!=='1')return;
   const owners=ownerEnvironment(env);
   if(!owners||!env.MEMBER_SUPPORT_TEMP_BUCKET)throw Error('attachment cleanup configuration');
   const failed=[];
   for(const [scope,target,owner] of [['member',env,false],['owner',owners,true]]){
    try{const result=await collectSupportTemp(target,now,owner);if(result.failures||result.persistent)throw Error('cleanup incomplete')}
    catch{failed.push(scope);}
   }
   if(failed.length)throw Error('attachment cleanup incomplete: '+failed.join(', '));
   return;
  }
  if(event.cron===commentDeliveryCron){
   if(env.MEMBER_COMMENT_RETRY_ENABLED!=='1')return;
   const owners=ownerEnvironment(env);
   if(env.OWNER_SCOPE_ENABLED==='1'&&!owners)throw Error('comment retry configuration');
   const failed=[];
   for(const [scope,target] of [['member',env],...(owners?[['owner',owners]]:[])]){
    try{await sweepCommentDelivery(target)}catch{failed.push(scope);}
   }
   if(failed.length)throw Error('comment retry incomplete: '+failed.join(', '));
   return;
  }
  if(event.cron===nativeAuditCron)return runNativeAudit(env,now);
  if(event.cron!==maintenanceCron)throw Error('unknown schedule');
  // Explicitly independent controls. Never let a mail failure block unrelated jobs.
  const failed=[];
  const step=async(label,fn)=>{try{return await fn()}catch{failed.push(label);return undefined}};
  let retire=env.PILOT_RETIRE_ENABLED;
  if(retire==='1'&&!await step('retirement preflight',async()=>{
   if(!await retirementReady(env,now))throw Error('retirement preflight');return true;
  }))retire='0';
  await step('member housekeeping',()=>site.scheduled(event,{...env,PILOT_BACKUP_ENABLED:'0',PILOT_RETIRE_ENABLED:retire}));
  if(env.MEMBER_CLOSURE_MAIL_ENABLED==='1')await step('closure mail',()=>dispatch(env,now));
  await step('member image cleanup',()=>collectAppearance(env,now));
  if(env.SOFTWARE_AUDIT_IMPORT_ENABLED==='1'&&env.SOFTWARE_NATIVE_AUDIT_ENABLED==='1')failed.push('multiple audit producers');
  else {
   if(env.SOFTWARE_AUDIT_IMPORT_ENABLED==='1')await step('software import',()=>importSoftwareAudit(env,now));
   if(env.SOFTWARE_NOTICES_ENABLED==='1'){
    await step('member software queue',()=>enqueueSoftware(env,now));
    await step('member software mail',()=>dispatchSoftware(env,now));
   }
  }
  const owners=ownerEnvironment(env);
  if(owners){
   await step('owner housekeeping',()=>expire(owners.MEMBERS));
   await step('owner image cleanup',()=>collectAppearance(owners,now));
   if(env.SOFTWARE_NOTICES_ENABLED==='1'&&!(env.SOFTWARE_AUDIT_IMPORT_ENABLED==='1'&&env.SOFTWARE_NATIVE_AUDIT_ENABLED==='1')){
    if(await step('owner snapshot',()=>mirrorOwnerSnapshot(owners))){
     await step('owner software queue',()=>enqueueSoftware(owners,now));
     await step('owner software mail',()=>dispatchSoftware(owners,now));
    }
   }
  }
  if(failed.length)throw Error('maintenance incomplete: '+failed.join(', '));
 }
 };
}
