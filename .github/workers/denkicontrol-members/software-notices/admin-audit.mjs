// Operator-only view. Called only after the existing administrator session and role were checked.
import {check} from '../auth.mjs';import {qualified} from './qualified-data.mjs';import {priorCatalog} from './prior-catalog.mjs';import {nativeIds,nativeGroups} from './native-audit.mjs';import {parseVersion,compareQualifiedVersions} from './version-compare.mjs';
export async function operatorAudit(request,env,headers,now=Math.floor(Date.now()/1000)){
 check(request.method==='GET'&&!new URL(request.url).search,400,'query');check(env.MEMBER_SOFTWARE_CATALOG_ENABLED==='1',503,'closed');
 const db=env.MEMBERS,s=await db.prepare('SELECT stamp,payload FROM dc_software_snapshot WHERE id=1').first();let live={};if(s&&Number.isInteger(s.stamp)&&s.stamp<=now+60){try{live=JSON.parse(s.payload)}catch{}}
 const attempts=await db.prepare("SELECT event_key,created,completed FROM dc_software_scan WHERE event_key LIKE 'native-audit:%' ORDER BY created DESC LIMIT 64").all();const latest=new Map();for(const row of attempts.results){const m=/^native-audit:\d{4}-\d{2}-\d{2}:(\d+)$/.exec(row.event_key),i=m?Number(m[1]):-1;if(!nativeGroups[i]||latest.has(i)||!Number.isSafeInteger(row.created)||row.created>now+60)continue;latest.set(i,row)}
 const active=env.SOFTWARE_NATIVE_AUDIT_ENABLED==='1',importing=env.SOFTWARE_AUDIT_IMPORT_ENABLED==='1';check(!(active&&importing),503,'closed');const records=[];
 const expandedMakers={ftdw:'ロックウェル・オートメーション',logix:'ロックウェル・オートメーション',bricscad:'Octave / Bricsys',openscad:'OpenSCAD Project',librepcb:'LibrePCB Project',fritzing:'Friends-of-Fritzing e.V.'};
 for(const [id,q] of Object.entries(qualified)){const p=priorCatalog[id],r=live[id],native=nativeIds.includes(id);const group=nativeGroups.findIndex(g=>g.includes(id)),attempt=latest.get(group);let current=p,hasLive=false;const cmp=r&&compareQualifiedVersions(r.version,p.version,q.adapter);
  if(r&&r.source===q.source&&r.adapter===q.adapter&&['ok','blocked','error'].includes(r.source_status)&&parseVersion(r.version,q.adapter)&&cmp!==null&&cmp>=0&&Date.parse(r.checked_at)/1000<=now+60){current=r;hasLive=true}
  const age=now-Date.parse(current.checked_at)/1000,attempted=active&&native&&attempt&&attempt.completed===1&&attempt.created>=now-86400;const fresh=hasLive&&s.stamp>=now-86400&&age>=-60&&age<=86400&&current.source_status==='ok'&&(attempted||importing);
  records.push({id,...(Object.hasOwn(expandedMakers,id)?{catalogName:q.name,catalogMaker:expandedMakers[id]}:{}),version:current.version,source:q.source,last_success:current.checked_at,last_attempt:attempt?new Date(attempt.created*1000).toISOString():null,status:fresh?'ok':current.source_status==='blocked'?'blocked':'error',automated:native&&active||importing,live:fresh===true});
 }
 return Response.json({mode:active?'native':importing?'import':'disabled',snapshotAt:s&&Number.isInteger(s.stamp)?new Date(s.stamp*1000).toISOString():null,nativeRules:nativeIds.length,activeFresh:records.filter(r=>r.live).length,records},{headers});
}
