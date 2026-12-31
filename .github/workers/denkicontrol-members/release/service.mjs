import {withDesk} from '../pilot/desk-worker.mjs';
import {weekly} from '../pilot-backup.mjs';
import {dispatch} from './notice.mjs';
import {email,ready} from '../auth.mjs';
import {collectAppearance} from '../appearance-service.mjs';
import {unsubscribeRoute} from '../software-notices/unsubscribe-route.mjs';
import {enqueueSoftware} from '../software-notices/queue.mjs';
import {dispatchSoftware} from '../software-notices/dispatch.mjs';
import {importSoftwareAudit} from '../software-notices/audit-import.mjs';
import {runNativeAudit} from '../software-notices/native-audit.mjs';
export const origin='https://members.denkicontrol.com';
export const backupCron='0 18 * * SUN',maintenanceCron='*/10 * * * *',nativeAuditCron='5,15,25,35,45,55 * * * *';
function configure(raw){
 const env={...raw,MODE:'invitation',MEMBER_ORIGIN:origin,PILOT_ORIGIN:origin,PILOT_DESK_ENABLED:'1',
  PILOT_INVITES:'',PILOT_OPERATOR_AUTH:'',PILOT_GAME_ENABLED:'0',PILOT_BACKUP_ENABLED:'1',MEMBER_PROGRESS:'1',
  ADMIN_WRITE_ENABLED:'0',PILOT_RETIRE_ENABLED:raw.RETIRE_ENABLED==='1'?'1':'0'};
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
export function service(assets){
 const site=withDesk(assets);
 return {
 async fetch(request,raw,ctx){
  const url=new URL(request.url);
  if(url.origin!==origin||url.pathname.startsWith('/ops/'))return new Response(null,{status:404});
  let env;
  try{env=configure(raw)}catch{return new Response(null,{status:503})}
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
  if(url.pathname.startsWith('/admin/')&&request.method==='POST'&&!(url.pathname==='/admin/members/support'&&env.ADMIN_SUPPORT_WRITE_ENABLED==='1'))return new Response(null,{status:405});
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
  if(event.cron===backupCron)return weekly(env,stamp);
  if(event.cron===nativeAuditCron)return runNativeAudit(env,now);
  if(event.cron!==maintenanceCron)throw Error('unknown schedule');
  // No synthetic branch here. Maintenance cannot take a backup or shift its cadence.
  try{await site.scheduled(event,{...env,PILOT_BACKUP_ENABLED:'0'})}
  finally{await dispatch(env,now)}
  await collectAppearance(env,now);
  if(env.SOFTWARE_AUDIT_IMPORT_ENABLED==='1'&&env.SOFTWARE_NATIVE_AUDIT_ENABLED==='1')throw Error('multiple audit producers');
  if(env.SOFTWARE_AUDIT_IMPORT_ENABLED==='1')await importSoftwareAudit(env,now);
  if(env.SOFTWARE_NOTICES_ENABLED==='1'){await enqueueSoftware(env,now);await dispatchSoftware(env,now)}
 }
 };
}
