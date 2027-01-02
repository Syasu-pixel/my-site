// Operator-only view. Called only after the existing administrator session and role were checked.
import {check} from '../auth.mjs';import {qualified} from './qualified-data.mjs';import {priorCatalog} from './prior-catalog.mjs';import {nativeIds,nativeGroups} from './native-audit.mjs';import {parseVersion,compareQualifiedVersions} from './version-compare.mjs';
export async function operatorAudit(request,env,headers,now=Math.floor(Date.now()/1000)){
 check(request.method==='GET'&&!new URL(request.url).search,400,'query');check(env.MEMBER_SOFTWARE_CATALOG_ENABLED==='1',503,'closed');
 const db=env.MEMBERS,s=await db.prepare('SELECT stamp,payload FROM dc_software_snapshot WHERE id=1').first();let live={};if(s&&Number.isInteger(s.stamp)&&s.stamp<=now+60){try{live=JSON.parse(s.payload)}catch{}}
 // Keep the latest attempt AND latest completed receipt for each known group.
 // A global LIMIT alone could hide an older actual failure when other groups continue.
 const attempts=await db.prepare(`WITH ranked AS (
 SELECT event_key,created,completed,
 ROW_NUMBER() OVER (PARTITION BY substr(event_key,25) ORDER BY created DESC,event_key DESC) AS last_attempt_rank,
 ROW_NUMBER() OVER (PARTITION BY substr(event_key,25),completed ORDER BY created DESC,event_key DESC) AS last_state_rank
 FROM dc_software_scan WHERE event_key>=? AND event_key<? AND completed IN (0,1) AND created>0 AND created<=?
 ) SELECT event_key,created,completed FROM ranked WHERE last_attempt_rank=1 OR (completed=1 AND last_state_rank=1) ORDER BY created DESC LIMIT 64`).bind('native-audit:','native-audit;',now+60).all();
 const latest=new Map(),completed=new Map();
 for(const row of attempts.results){
  const m=/^native-audit:\d{4}-\d{2}-\d{2}:(\d+)$/.exec(row.event_key),i=m?Number(m[1]):-1;
  if(!nativeGroups[i]||!Number.isSafeInteger(row.created)||row.created>now+60||row.created<=0||![0,1].includes(row.completed))continue;
  if(!latest.has(i))latest.set(i,row);
  if(row.completed===1&&!completed.has(i))completed.set(i,row);
 }
 const active=env.SOFTWARE_NATIVE_AUDIT_ENABLED==='1',importing=env.SOFTWARE_AUDIT_IMPORT_ENABLED==='1';check(!(active&&importing),503,'closed');const records=[];
 const expandedMakers={ftdw:'ロックウェル・オートメーション',logix:'ロックウェル・オートメーション',bricscad:'Octave / Bricsys',openscad:'OpenSCAD Project',librepcb:'LibrePCB Project',fritzing:'Friends-of-Fritzing e.V.'};
 for(const [id,q] of Object.entries(qualified)){const p=priorCatalog[id],r=live[id],native=nativeIds.includes(id);const group=nativeGroups.findIndex(g=>g.includes(id)),attempt=latest.get(group);let current=p,hasLive=false;const cmp=r&&compareQualifiedVersions(r.version,p.version,q.adapter);
  if(r&&r.source===q.source&&r.adapter===q.adapter&&['ok','blocked','error'].includes(r.source_status)&&parseVersion(r.version,q.adapter)&&cmp!==null&&cmp>=0&&Date.parse(r.checked_at)/1000<=now+60){current=r;hasLive=true}
  const age=now-Date.parse(current.checked_at)/1000,attempted=active&&native&&attempt&&attempt.completed===1&&attempt.created>=now-86400;const fresh=hasLive&&s.stamp>=now-86400&&age>=-60&&age<=86400&&current.source_status==='ok'&&(attempted||importing);
  // Legacy fresh/status fields remain unchanged for member-notice and old dashboard consumers.
  // A last successful timestamp may remain valid even if a later unrelated native group
  // marked source_status=error merely because its freshness window elapsed.
  const receipt=completed.get(group),last=Date.parse(current.checked_at)/1000,stamp=s?.stamp;
  let observation='not_attempted',observedAt=null;
  if(hasLive&&Number.isSafeInteger(stamp)&&stamp<=now+60&&Number.isFinite(last)&&last>0&&last<=stamp+60){
   if(receipt&&stamp>=receipt.created&&native){
    if(last>=receipt.created){observation='success';observedAt=current.checked_at}
    else if(current.source_status==='error'){observation='failure';observedAt=new Date(receipt.created*1000).toISOString()}
   }else if(current.source_status==='ok'){
    // Signed positive evidence is sufficient. An import error without an explicit
    // per-product receipt is not proof of a failed fetch.
    observation='success';observedAt=current.checked_at;
   }
  }
  records.push({id,...(Object.hasOwn(expandedMakers,id)?{catalogName:q.name,catalogMaker:expandedMakers[id]}:{}),version:current.version,source:q.source,last_success:current.checked_at,last_attempt:attempt?new Date(attempt.created*1000).toISOString():null,status:fresh?'ok':current.source_status==='blocked'?'blocked':'error',automated:native&&active||importing,live:fresh===true,
   observation,observedAt,ruleSupported:native,baselineVersion:p.version,versionChangedFromBaseline:observation==='success'&&compareQualifiedVersions(current.version,p.version,q.adapter)>0});
 }
 const recent=26*3600,nowRules=nativeGroups.reduce((n,g,i)=>n+(completed.get(i)?.created>=now-recent?g.length:0),0);
 const interruptedRules=nativeGroups.reduce((n,g,i)=>n+(latest.get(i)?.completed===0?g.length:0),0);
 const lastCompleted=Math.max(0,...[...completed.values()].map(x=>x.created));
 return Response.json({mode:active?'native':importing?'import':'disabled',snapshotAt:s&&Number.isInteger(s.stamp)?new Date(s.stamp*1000).toISOString():null,nativeRules:nativeIds.length,activeFresh:records.filter(r=>r.live).length,records,
  observationSchema:1,daily:{rules:nativeIds.length,completedRules:nowRules,interruptedRules,lastCompletedAt:lastCompleted?new Date(lastCompleted*1000).toISOString():null}},{headers});
}
