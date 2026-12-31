import {qualified} from './qualified-data.mjs';
import {priorCatalog} from './prior-catalog.mjs';
import {parseVersion,compareQualifiedVersions} from './version-compare.mjs';
import {check,shape,email} from '../auth.mjs';
import {openAddress} from '../release/notice.mjs';
export async function softwareCatalog(c,row,data,env){
 shape(data,['scope']);
 check(env.MEMBER_SOFTWARE_CATALOG_ENABLED==='1',503,'closed');
 const s=await (env.SHARED_CATALOG_DB?env.SHARED_CATALOG_DB.prepare('SELECT stamp,payload FROM dc_software_snapshot WHERE id=1'):c.stmt('SELECT stamp,payload FROM dc_software_snapshot WHERE id=1')).first();
 let live={};if(s&&Number.isInteger(s.stamp)&&s.stamp<=c.now+60){try{live=JSON.parse(s.payload)}catch{}}
 const records={};
 for(const [id,q] of Object.entries(qualified)){
  const prior=priorCatalog[id],v=live[id];
  let current=prior;
  if(v&&v.source===q.source&&v.adapter===q.adapter&&['ok','blocked','error'].includes(v.source_status)&&parseVersion(v.version,v.adapter)&&compareQualifiedVersions(v.version,prior.version,v.adapter)>=0&&Number.isFinite(Date.parse(v.checked_at))&&Date.parse(v.checked_at)/1000<=c.now+60)current=v;
  const age=c.now-Date.parse(current.checked_at)/1000;
  const ok=s&&s.stamp>=c.now-86400&&age<=86400&&age>=-60&&current===v&&v.source_status==='ok';
  records[id]={...current,source_status:ok?'ok':current.source_status==='blocked'?'blocked':'error'};
 }
 let ownerTestAvailable=false;
 if(env.SOFTWARE_OWNER_TEST_ENABLED==='1'&&env.PUBLIC_SIGNUP==='0'&&env.SOFTWARE_MAIL_ENABLED!=='1'&&env.SOFTWARE_NOTICES_ENABLED!=='1'&&email(env.CHECK_ADDRESS)){
  try{
   const verified=await c.stmt("SELECT d.box FROM dc_address d JOIN dc_account a USING(subject) JOIN dc_gate g ON g.id=1 AND g.opened=0 WHERE d.subject=? AND a.closed_at IS NULL AND NOT EXISTS(SELECT 1 FROM dc_software_owner_test)",row.subject).first();
   ownerTestAvailable=!!verified&&email(await openAddress(env,verified.box))===email(env.CHECK_ADDRESS);
  }catch{}
 }
 return {records,checkedAt:s?.stamp??null,ownerTestAvailable};
}
