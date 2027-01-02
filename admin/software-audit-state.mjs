// Presentation-only: never infer an actual fetch failure from age or a scheduler being disabled.
export const labels=Object.freeze({ok:'正常',updated:'更新あり',exception:'取得異常',paused:'休止',notrun:'初回未実施',unqualified:'未対応'});
export const dailyWindow=26*3600000;
export const mitsubishiPauseUntil=Date.parse('2027-01-05T01:00:00Z'); // Jan 5 10:00 JST, agreed recheck
const mitsubishi=new Set(['gx3','gt2','gx2','gt3','mt','fr2','mr2','gxd','mxc','emv','sgt2','cwconfig','gt1','sgt3','gttx','mxsheet','mxmes','mxmesr','gxlog','gxvideo','gxvideopro']);
const official=v=>{try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password}catch{return false}};
const date=(v,now)=>{const t=typeof v==='string'?Date.parse(v):NaN;return Number.isFinite(t)&&t>0&&t<=now+60000?t:null};
const validVersion=v=>typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=80;
const verified=(r,now)=>date(r.last_success,now)!==null&&validVersion(r.version)&&official(r.source);
const baseStatuses=new Set(['ok','blocked','exception','unqualified']);
const expansion=Object.freeze({
 ftdw:{name:'FactoryTalk Design Workbench',maker:'ロックウェル・オートメーション',source:'https://compatibility.rockwellautomation.com/Pages/Downloads.aspx?c=118&pid=52070',version:/^[1-9]\d?\.\d{2}\.\d{2}$/},
 logix:{name:'Studio 5000 Logix Designer',maker:'ロックウェル・オートメーション',source:'https://compatibility.rockwellautomation.com/Pages/Downloads.aspx?c=118&pid=50346',version:/^\d{2}\.\d{2}\.\d{2}$/},
 bricscad:{name:'BricsCAD (Windows)',maker:'Octave / Bricsys',source:'https://boa.bricscad.octave.com/common/releasenotes.jsp?l=en_US&pl=win',version:/^\d{1,3}\.\d{1,3}\.\d{1,3}$/},
 openscad:{name:'OpenSCAD',maker:'OpenSCAD Project',source:'https://api.github.com/repos/openscad/openscad/releases/latest',version:/^20\d{2}\.(?:0[1-9]|1[0-2])$/},
 librepcb:{name:'LibrePCB',maker:'LibrePCB Project',source:'https://api.github.com/repos/LibrePCB/LibrePCB/releases/latest',version:/^(?:0|[1-9]\d{0,2})\.(?:0|[1-9]\d{0,2})\.(?:0|[1-9]\d{0,2})$/},
 fritzing:{name:'Fritzing',maker:'Friends-of-Fritzing e.V.',source:'https://fritzing.org/download/history-changes/',version:/^(?:0|[1-9]\d{0,2})\.(?:0|[1-9]\d{0,2})\.(?:0|[1-9]\d{0,2})$/}
});
// Public official-source roster and the exact initial manual verification; no member data.
export const cloudRules=Object.freeze({
 "gcconf":Object.freeze({"source":"https://www.keyence.co.jp/support/user/safety/software/","adapter":"keyence_cards","initialVersion":"1.3.3.0"}),
 "sdconf":Object.freeze({"source":"https://www.keyence.co.jp/support/user/safety/software/","adapter":"keyence_cards","initialVersion":"3.5.3.0"}),
 "ivsmart":Object.freeze({"source":"https://www.keyence.co.jp/support/user/vision/iv4/software/","adapter":"keyence_cards","initialVersion":"2.10.09"}),
 "ljdev":Object.freeze({"source":"https://www.keyence.co.jp/support/user/measure/lj-developer/software/","adapter":"keyence_cards","initialVersion":"1.6.0.27009"}),
 "wlx":Object.freeze({"source":"https://www.keyence.co.jp/support/user/recorder/recorder/software/","adapter":"keyence_cards","initialVersion":"2.00.10"}),
 "wll":Object.freeze({"source":"https://www.keyence.co.jp/support/user/recorder/recorder/software/","adapter":"keyence_cards","initialVersion":"4.03"}),
 "wlpro":Object.freeze({"source":"https://www.keyence.co.jp/support/user/recorder/recorder/software/","adapter":"keyence_cards","initialVersion":"4.03"}),
 "aidkey":Object.freeze({"source":"https://www.keyence.co.jp/support/user/barcode/sr-x/software/","adapter":"keyence_cards","initialVersion":"2"}),
 "aidter":Object.freeze({"source":"https://www.keyence.co.jp/support/user/barcode/sr-x/software/","adapter":"keyence_cards","initialVersion":"4.10"}),
 "ljxnav":Object.freeze({"source":"https://www.keyence.co.jp/support/user/measure/lj-x8000a/software/","adapter":"keyence_cards","initialVersion":"1.07.00"}),
 "ixnav":Object.freeze({"source":"https://www.keyence.com/support/user/sensor/ix/software/","adapter":"keyence_cards","initialVersion":"2.02.01"}),
 "kv":Object.freeze({"source":"https://www.keyence.co.jp/support/user/controls/plc/software/update/","adapter":"keyence_cards","initialVersion":"13.00"}),
 "vt":Object.freeze({"source":"https://www.keyence.co.jp/support/user/controls/hmi/software/update/","adapter":"keyence_cards","initialVersion":"8.58"}),
 "kvcom":Object.freeze({"source":"https://www.keyence.co.jp/support/user/controls/plc/software/update/","adapter":"keyence_cards","initialVersion":"1.51"}),
 "ljsnav":Object.freeze({"source":"https://www.keyence.co.jp/support/user/measure/lj-developer/software/","adapter":"keyence_cards","initialVersion":"1.03.00"}),
 "mbplus":Object.freeze({"source":"https://www.keyence.co.jp/support/user/marker/laser-marker/software/mb-plus/","adapter":"keyence_cards","initialVersion":"3.6.0"}),
 "softvt":Object.freeze({"source":"https://www.keyence.co.jp/support/user/controls/hmi/software/update/","adapter":"keyence_cards","initialVersion":"2.36"}),
 "librecad":Object.freeze({"source":"https://api.github.com/repos/LibreCAD/LibreCAD/releases/latest","adapter":"librecad_stable","initialVersion":"2.2.1.7"}),
 "xgx":Object.freeze({"source":"https://www.keyence.co.jp/support/visionsystem/xg_xus/code/","adapter":"keyence_xg_table","initialVersion":"3.7.0000"}),
 "xgvision":Object.freeze({"source":"https://www.keyence.co.jp/support/visionsystem/xg_xus/code/","adapter":"keyence_xg_table","initialVersion":"3.7.0000"}),
 "xgsim":Object.freeze({"source":"https://www.keyence.co.jp/support/visionsystem/xg_xus/code/","adapter":"keyence_xg_table","initialVersion":"3.7.0000"}),
 "visiondb":Object.freeze({"source":"https://www.keyence.co.jp/support/visionsystem/xg_xus/code/","adapter":"keyence_xg_table","initialVersion":"2.0.4.0"}),
 "diagpc":Object.freeze({"source":"https://www.keyence.co.jp/support/visionsystem/xg_xus/code/","adapter":"keyence_xg_table","initialVersion":"1.0.0.0"}),
 "cvxsim":Object.freeze({"source":"https://www.keyence.co.jp/support/visionsystem/cv_xus/code/","adapter":"keyence_cv_table","initialVersion":"6.1.0000"}),
 "cvxter":Object.freeze({"source":"https://www.keyence.co.jp/support/visionsystem/cv_xus/code/","adapter":"keyence_cv_table","initialVersion":"6.1.0000"}),
 "autoid":Object.freeze({"source":"https://www.keyence.co.jp/support/codereader/blsrus/soft/","adapter":"keyence_autoid_table","initialVersion":"8.7"}),
 "vsft6":Object.freeze({"source":"https://www.hakko-elec.co.jp/site/support/more-index-v6.html","adapter":"hakko_history","initialVersion":"6.2.12.0"}),
 "vsft5":Object.freeze({"source":"https://www.hakko-elec.co.jp/site/support/more-index-v5.html","adapter":"hakko_history","initialVersion":"5.4.51.0"}),
 "smartedit":Object.freeze({"source":"https://www.hakko-elec.co.jp/site/support/more-index-se.html","adapter":"hakko_history","initialVersion":"1.1.5.0"}),
 "tellus":Object.freeze({"source":"https://www.hakko-elec.co.jp/site/support/more-index-t.html","adapter":"hakko_history","initialVersion":"5.0.6.0"}),
 "vserver":Object.freeze({"source":"https://www.hakko-elec.co.jp/site/support/more-index-t.html","adapter":"hakko_history","initialVersion":"4.0.27.0"}),
 "is8000":Object.freeze({"source":"https://tmi.yokogawa.com/jp/support/download-software-drivers-firmware/","adapter":"yokogawa_updates","initialVersion":"v26.2.1.0"}),
 "cdv":Object.freeze({"source":"https://tmi.yokogawa.com/jp/support/download-software-drivers-firmware/","adapter":"yokogawa_updates","initialVersion":"1.06.2"}),
 "wtviewe":Object.freeze({"source":"https://tmi.yokogawa.com/jp/support/download-software-drivers-firmware/","adapter":"yokogawa_updates","initialVersion":"1.62"}),
 "xviewer":Object.freeze({"source":"https://tmi.yokogawa.com/jp/support/download-software-drivers-firmware/","adapter":"yokogawa_updates","initialVersion":"1.93"}),
 "kicad":Object.freeze({"source":"https://www.kicad.org/download/windows/","adapter":"kicad","initialVersion":"10.0.9"}),
 "freecad":Object.freeze({"source":"https://www.freecad.org/download/","adapter":"freecad","initialVersion":"26.3"}),
 "openscad":Object.freeze({"source":"https://api.github.com/repos/openscad/openscad/releases/latest","adapter":"openscad_stable","initialVersion":"2021.01"}),
 "librepcb":Object.freeze({"source":"https://api.github.com/repos/LibrePCB/LibrePCB/releases/latest","adapter":"librepcb_stable","initialVersion":"2.1.1"}),
 "fritzing":Object.freeze({"source":"https://fritzing.org/download/history-changes/","adapter":"fritzing_stable","initialVersion":"1.0.8"})
});
const cloudHistoryLimit=12,cloudRecordByteBudget=200000; // existing jsonb CHECK: pg_column_size(records)<262144
const initialCloudAt='2027-01-02T09:33:04.000Z',cloudIds=Object.keys(cloudRules),JST=9*3600000;
const sameTime=(a,b,now)=>date(a,now)!==null&&date(a,now)===date(b,now);
export const jstDay=t=>new Date(t+JST).toISOString().slice(0,10);
const nextDaily=t=>new Date(Date.parse(jstDay(t)+'T21:00:00Z')).toISOString(); // next JST day 06:00
function cloudMarker(r,now){
 const q=Object.hasOwn(cloudRules,r.id)?cloudRules[r.id]:null,m=r.cloud_audit;
 if(!q||!m||m.schema!==1||!['manual','daily'].includes(m.run)||!['success','failure'].includes(m.outcome)||m.source!==q.source||r.source!==q.source||!sameTime(r.last_checked,m.observedAt,now)||date(r.last_success,now)===null||!validVersion(r.version)||date(r.last_success,now)>date(m.observedAt,now)||!Array.isArray(m.changes)||m.changes.length>cloudHistoryLimit)return null;
 if(m.outcome==='success'&&(r.status!=='ok'||!sameTime(r.last_success,m.observedAt,now)))return null;
 if(m.outcome==='failure'&&r.status!=='exception')return null;
 let last=0,lastVersion=null;
 for(const e of m.changes){
  const at=date(e?.observedAt,now);
  if(at===null||at<=last||at>date(r.last_success,now)||e.source!==q.source||!validVersion(e.previousVersion)||!validVersion(e.newVersion)||e.previousVersion===e.newVersion||(lastVersion!==null&&lastVersion!==e.previousVersion))return null;
  last=at;lastVersion=e.newVersion;
 }
 if(m.changes.length&&m.changes.at(-1).newVersion!==r.version)return null;
 return m;
}
function initialCloudMatch(saved,now){
 const byId=new Map(saved.records.map(r=>[r.id,r]));
 return cloudIds.every(id=>{const r=byId.get(id),q=cloudRules[id];return r&&r.status==='ok'&&r.source===q.source&&r.version===q.initialVersion&&sameTime(r.last_checked,initialCloudAt,now)&&sameTime(r.last_success,initialCloudAt,now)});
}
export function cloudRun(saved,now){
 const evidence=saved.records.filter(r=>Object.hasOwn(cloudRules,r.id)&&Object.hasOwn(r,'cloud_audit'));
 const valid=evidence.map(r=>cloudMarker(r,now)).filter(Boolean);
 const latest=valid.reduce((t,m)=>Math.max(t,date(m.observedAt,now)),0);
 const cohort=valid.filter(m=>date(m.observedAt,now)===latest);
 const run=cohort[0]?.run,complete=cohort.length===cloudIds.length&&cohort.every(m=>m.run===run)&&valid.length===evidence.length;
 let kind='unconfirmed',at=null,attempted=0,successful=0,failed=0;
 if(complete){kind=run;at=new Date(latest).toISOString();attempted=cohort.length;successful=cohort.filter(m=>m.outcome==='success').length;failed=attempted-successful}
 else if(!evidence.length&&initialCloudMatch(saved,now)){kind='manual';at=initialCloudAt;attempted=successful=cloudIds.length}
 else if(evidence.length){kind='partial';at=latest?new Date(latest).toISOString():null;attempted=cohort.length;successful=cohort.filter(m=>m.outcome==='success').length;failed=attempted-successful}
 const nextAt=at&&kind!=='partial'?nextDaily(Date.parse(at)):null;
 return {kind,at,attempted,successful,failed,rules:cloudIds.length,nextAt,delayed:nextAt!==null&&now>Date.parse(nextAt)+2*3600000,invalid:evidence.length-valid.length};
}
export function cloudSummary(cloud,fmt){
 const schedule='予定：毎朝 06:00 JST';
 if(cloud.kind==='unconfirmed')return 'クラウド日次監査：稼働証跡未確認｜'+schedule;
 const count=cloud.successful+' / '+cloud.rules+' 製品正常取得・取得異常 '+cloud.failed+' 製品';
 if(cloud.kind==='partial')return 'クラウド日次監査：完了証跡未確認（'+cloud.attempted+' / '+cloud.rules+' 製品の実取得証跡）｜'+schedule;
 const head=cloud.kind==='manual'?'初回手動実測（定期自動実行は未確認）':'日次実測・完了確認済み';
 return 'クラウド日次監査：'+head+'｜'+count+'｜実測 '+fmt(cloud.at)+' JST｜'+schedule+'｜次回 '+fmt(cloud.nextAt)+' JST';
}
// Pure merge only. Caller must perform owner-authorized compare-and-set of the existing
// saved snapshot; no networking, DB access, tokens or notification behavior here.
export function mergeCloudDailySnapshot(saved,collected,at,compareQualifiedVersions,now=Date.now()){
 validateSaved(saved,now);
 const stamp=date(at,now);
 if(stamp===null||stamp<=date(saved.captured_at,now)||typeof compareQualifiedVersions!=='function'||!collected?.records||!collected?.results||Object.keys(collected.results).length!==cloudIds.length||cloudIds.some(id=>!['ok','source_or_format_error'].includes(collected.results[id])))throw Error('invalid or stale cloud run');
 const observedAt=new Date(stamp).toISOString(),day=jstDay(stamp),byId=new Map(saved.records.map(r=>[r.id,r])),updates=new Map(),events=[];
 for(const id of cloudIds){
  const old=byId.get(id),q=cloudRules[id],incoming=collected.records[id];
  if(!old||old.source!==q.source||!validVersion(old.version)||date(old.last_success,stamp)===null||date(old.last_checked,stamp)===null||date(old.last_success,stamp)>stamp||date(old.last_checked,stamp)>stamp||!['ok','exception'].includes(old.status))throw Error('cloud saved roster mismatch');
  const previous=cloudMarker(old,stamp);
  if(Object.hasOwn(old,'cloud_audit')&&!previous)throw Error('invalid prior cloud evidence');
  if(previous?.run==='daily'&&jstDay(Date.parse(previous.observedAt))===day)throw Error('duplicate JST daily run');
  const changes=previous?.changes??[];
  let valid=collected.results[id]==='ok'&&incoming?.source===q.source&&incoming?.adapter===q.adapter&&incoming?.source_status==='ok'&&sameTime(incoming?.checked_at,observedAt,now)&&validVersion(incoming?.version);
  let cmp=valid?compareQualifiedVersions(incoming.version,old.version,q.adapter):null;
  valid=valid&&(cmp===0||cmp===1);
  let next={...old,last_checked:observedAt,status:'exception',reason:'クラウド日次監査で公式ページ取得または版判定に失敗。最後に確認した版を保持します。'};
  let history=changes;
  if(valid){
   const version=cmp===1?incoming.version:old.version; // equal equivalent spelling is not an update
   next={...old,version,last_checked:observedAt,last_success:observedAt,status:'ok',reason:'クラウド日次監査で公式ページの実取得と版判定が成功しました。'};
   if(cmp===1){const event={previousVersion:old.version,newVersion:version,source:q.source,observedAt};history=[...changes,event].slice(-cloudHistoryLimit);events.push({id,...event})}
  }
  next.cloud_audit={schema:1,run:'daily',outcome:valid?'success':'failure',source:q.source,observedAt,changes:history};
  if(!cloudMarker(next,stamp))throw Error('generated cloud evidence invalid');
  updates.set(id,next);
 }
 const snapshot={...saved,captured_at:observedAt,records:saved.records.map(r=>updates.get(r.id)??r)};
 validateSaved(snapshot,now);
 // Conservative local guard; actual existing jsonb CHECK and CAS still apply at write.
 if(new TextEncoder().encode(JSON.stringify(snapshot.records)).length>cloudRecordByteBudget)throw Error('cloud record byte budget');
 return {snapshot,events,summary:cloudRun(snapshot,now)};
}
const pauseReason=now=>now<mitsubishiPauseUntil?'メーカー休止予定。1月5日 10:00 JST に再監査予定。':'メーカー休止予定の終了後、公式ページの実取得がまだ確認されていません。';
function fromSaved(x,now){
 const marker=cloudMarker(x,now),cloudChange=marker?.changes.at(-1)??null;
 const r={...x,cloudChange};
 if(x.status==='unqualified')return r;
 if(x.status==='blocked'&&mitsubishi.has(x.id))return {...r,status:'paused',reason:pauseReason(now)};
 if(x.status==='ok'&&verified(x,now)){
  const updated=marker?.outcome==='success'&&cloudChange&&sameTime(cloudChange.observedAt,marker.observedAt,now);
  return {...r,status:updated?'updated':'ok',reason:updated?'クラウド日次の公式実取得で新しい版を確認しました。':marker?'クラウド日次の公式確認は正常。次の実監査までこの結果を保持します。':'前回の公式確認は正常。次の実監査までこの結果を保持します。'};
 }
 if(x.status==='blocked'||x.status==='exception')return {...r,status:'exception',failureEvidence:date(x.last_checked,now)!==null&&(x.status==='exception'||(typeof x.reason==='string'&&/HTTP|403|404|timeout|通信|取得失敗|アクセス制限/i.test(x.reason)))?'saved':null,reason:'保存済み監査で取得異常。最後に確認できた版・日時を保持します。'+(typeof x.reason==='string'&&!/再確認待ち/.test(x.reason)?' '+x.reason:'')};
 return {...r,status:'exception',reason:'保存済み監査の版・取得時刻・参照元が確認できません。'};
}
export function validateSaved(record,now){
 if(!record||!Array.isArray(record.records)||record.records.length<200||record.records.length>300||new Set(record.records.map(x=>x?.id)).size!==record.records.length||record.records.some(x=>!x||typeof x.id!=='string'||typeof x.name!=='string'||typeof x.maker!=='string'||!baseStatuses.has(x.status))||date(record.captured_at,now)===null)throw Error('invalid saved audit');
 return record;
}
export function validateActual(actual){
 if(!actual||!['disabled','native','import'].includes(actual.mode)||!Array.isArray(actual.records)||actual.records.length>300||actual.records.some(x=>!x||typeof x.id!=='string')||new Set(actual.records.map(x=>x.id)).size!==actual.records.length||!Number.isSafeInteger(actual.nativeRules)||actual.nativeRules<0||actual.nativeRules>actual.records.length||!Number.isSafeInteger(actual.activeFresh)||actual.activeFresh<0||actual.activeFresh>actual.records.length)throw Error('invalid actual audit');
 if(actual.observationSchema!==undefined&&actual.observationSchema!==1)throw Error('unknown observation schema');
 if(actual.observationSchema===1){
  if(!actual.daily||!Number.isSafeInteger(actual.daily.rules)||actual.daily.rules<0||actual.daily.rules!==actual.nativeRules||!Number.isSafeInteger(actual.daily.completedRules)||actual.daily.completedRules<0||actual.daily.completedRules>actual.daily.rules||!Number.isSafeInteger(actual.daily.interruptedRules)||actual.daily.interruptedRules<0||actual.daily.interruptedRules>actual.daily.rules||actual.records.some(x=>!['success','failure','not_attempted'].includes(x.observation)||typeof x.ruleSupported!=='boolean')||actual.records.filter(x=>x.ruleSupported).length!==actual.nativeRules)throw Error('invalid observation schema');
 }
 return actual;
}
function evidence(a,actual,now){
 // Old Worker response cannot distinguish stale/non-running from a true fetch failure.
 const last=date(a.last_success,now);
 if(actual.observationSchema===1){
  const observed=date(a.observedAt,now);
  if(a.observation==='success'&&observed!==null&&last!==null&&observed===last&&validVersion(a.version))return {kind:'success',last,observed};
  if(a.observation==='failure'&&observed!==null&&last!==null&&observed>=last&&validVersion(a.version))return {kind:'failure',last,observed};
  return null;
 }
 if(actual.mode!=='disabled'&&a.live===true&&a.automated===true&&a.status==='ok'&&last!==null&&now-last<=86400000&&validVersion(a.version))return {kind:'success',last,observed:last};
 return null;
}
function expandInfo(a,now){
 if(!Object.hasOwn(expansion,a.id))return null;
 const q=expansion[a.id];
 if(a.catalogName!==q.name||a.catalogMaker!==q.maker||a.source!==q.source||!q.version.test(a.version)||date(a.last_success,now)===null)return null;
 return q;
}
function applyActual(row,a,actual,now,original){
 const ev=evidence(a,actual,now);
 // Do not turn unqualified into normal/failure without a supported, identity-matched official observation.
 if(!ev||a.source!==row.source||!official(a.source))return row;
 if(row.status==='paused'&&now<mitsubishiPauseUntil)return row;
 const prior=date(row.last_checked,now)??date(row.last_success,now)??0;
 if(ev.observed<prior)return row;
 if(row.status==='unqualified'&&!(ev.kind==='success'&&(actual.observationSchema===1?a.ruleSupported===true:expandInfo(a,now)!==null)))return row;
 const priorSuccess=date(row.last_success,now)??0,newer=ev.last>=priorSuccess;
 const lastFields=newer?{version:a.version,last_success:a.last_success}:{version:row.version,last_success:row.last_success};
 if(ev.kind==='failure')return {...row,...lastFields,status:'exception',failureEvidence:'worker',last_checked:a.observedAt,reason:'実監査で公式ページ取得または版判定に失敗。最後に確認できた版を保持します。'};
 // Only explicit monotonic comparison from the validated Worker is an update proof.
 const changed=actual.observationSchema===1&&a.versionChangedFromBaseline===true&&a.baselineVersion===original.version&&a.version!==original.version&&newer;
 if(!newer)return row;
 return {...row,...lastFields,status:changed?'updated':'ok',failureEvidence:null,last_checked:a.last_success,reason:changed?'公式実取得で保存済み版より新しい版を確認（保存版 '+original.version+'）。':'公式ページの実取得・版判定に成功。'+(a.version!==original.version&&!changed&&validVersion(original.version)?' 保存版との差は比較証拠が揃うまで更新扱いにしません。':'')};
}
export function auditView(saved,actual,now=Date.now()){
 validateSaved(saved,now);if(actual)validateActual(actual);
 const original=new Map(saved.records.map(x=>[x.id,x]));
 const rows=saved.records.map(x=>fromSaved(x,now)),indices=new Map(rows.map((x,i)=>[x.id,i]));
 if(actual){
  for(const a of actual.records){
   const i=indices.get(a.id),prior=i===undefined?null:rows[i];
   const q=expandInfo(a,now);
   if(i===undefined){
    if(!q)continue;
    const row={id:a.id,name:q.name,maker:q.maker,source:q.source,version:a.version,last_success:a.last_success,last_checked:null,status:a.ruleSupported===true?'notrun':'unqualified',reason:a.ruleSupported===true?'登録候補の前回公式確認版。初回の自動監査は未実施。':'登録候補の前回公式確認版。自動監査規則未対応。'};
    // The additive roster starts with historical evidence, not a fabricated success.
    indices.set(a.id,rows.length);rows.push(applyActual(row,a,actual,now,row));
   }else{
    if(prior.status==='unqualified'&&q&&(!prior.source||prior.source===q.source)){
     const priorAt=date(prior.last_success,now)??0,incomingAt=date(a.last_success,now)??0;
     const candidate={...prior,...(incomingAt>=priorAt?{name:q.name,maker:q.maker,source:q.source,version:a.version,last_success:a.last_success}:{}),status:a.ruleSupported===true?'notrun':'unqualified',reason:a.ruleSupported===true?'登録候補の前回公式確認版。初回の自動監査は未実施。':'登録候補の前回公式確認版。自動監査規則未対応。'};
     rows[i]=applyActual(candidate,a,actual,now,original.get(a.id));
    }else rows[i]=applyActual(prior,a,actual,now,original.get(a.id));
   }
  }
 }
 const counts=Object.fromEntries(Object.keys(labels).map(k=>[k,0]));for(const r of rows)counts[r.status]++;
 const cloud=cloudRun(saved,now),warnings=[];
 if(cloud.kind==='partial'||cloud.kind==='unconfirmed')warnings.push('クラウド日次監査の完了証跡が揃っていません。各製品の最後の実確認結果を表示します。');
 else if(cloud.delayed)warnings.push('クラウド日次監査の次回予定から2時間を超えています。最新の実監査完了を確認してください。');
 if(['manual','daily'].includes(cloud.kind)&&actual&&actual.mode!=='disabled')warnings.push('クラウド日次記録と会員サーバー側の監査が併存しています。二重稼働しないよう運営側で確認してください。');
 if(!actual)warnings.push('会員サーバー監査との接続を確認できません。保存済み結果を表示しています。');
 else if(actual.mode==='disabled'&&!['manual','daily'].includes(cloud.kind))warnings.push('会員サーバーのネイティブ定期監査は停止中です（判定規則 '+actual.nativeRules+' 製品）。');
 else if(actual.mode==='disabled'){}
 else if(actual.observationSchema!==1)warnings.push('定期監査の実取得と未実施を区別する新しい監査結果が未接続です。');
 else if(actual.mode==='import')warnings.push('外部取り込みの製品別日次実取得証跡は未接続です。');
 else {
  const d=actual.daily,done=date(d.lastCompletedAt,now);
  if(done===null||now-done>dailyWindow||d.completedRules<d.rules||d.interruptedRules>0)warnings.push('日次監査が未完了・遅延しています（直近26時間の完了 '+d.completedRules+' / '+d.rules+' 製品）。');
 }
 const savedAt=date(saved.captured_at,now);
 if(now-savedAt>dailyWindow)warnings.push('保存済み全体監査記録が26時間を超えています。各製品は最後の確認結果のまま表示します。');
 if(now>=mitsubishiPauseUntil&&counts.paused)warnings.push('三菱電機の休止予定期間は終了しましたが、実取得未確認の製品があります。');
 if(counts.exception)warnings.push('取得異常 '+counts.exception+' 製品は運営側で原因調査・修正が必要です。');
 const lastActual=actual?.observationSchema===1?actual.daily.lastCompletedAt:null;
 return {rows,counts,warnings,cloud,savedAt:saved.captured_at,lastActual:date(lastActual,now)!==null?lastActual:null,mode:actual?.mode??'unreachable',rules:actual?.nativeRules??null};
}

// Health-center aggregation: verified failures only; do not count time passage, paused, or unsupported.
export function softwareIssues(view){return view.rows.filter(r=>r.status==='exception'&&['saved','worker'].includes(r.failureEvidence)).map(r=>({id:r.id,name:r.name,maker:r.maker,last_checked:r.last_checked,last_success:r.last_success,version:r.version,reason:r.reason,evidence:r.failureEvidence}));}
