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
const pauseReason=now=>now<mitsubishiPauseUntil?'メーカー休止予定。1月5日 10:00 JST に再監査予定。':'メーカー休止予定の終了後、公式ページの実取得がまだ確認されていません。';
function fromSaved(x,now){
 const r={...x};
 if(x.status==='unqualified')return r;
 if(x.status==='blocked'&&mitsubishi.has(x.id))return {...r,status:'paused',reason:pauseReason(now)};
 if(x.status==='ok'&&verified(x,now))return {...r,status:'ok',reason:'前回の公式確認は正常。次の実監査までこの結果を保持します。'};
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
 const warnings=[];
 if(!actual)warnings.push('会員サーバー監査との接続を確認できません。保存済み結果を表示しています。');
 else if(actual.mode==='disabled')warnings.push('会員サーバーの定期監査は停止中です（判定規則 '+actual.nativeRules+' 製品）。');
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
 return {rows,counts,warnings,savedAt:saved.captured_at,lastActual:date(lastActual,now)!==null?lastActual:null,mode:actual?.mode??'unreachable',rules:actual?.nativeRules??null};
}

// Health-center aggregation: verified failures only; do not count time passage, paused, or unsupported.
export function softwareIssues(view){return view.rows.filter(r=>r.status==='exception'&&['saved','worker'].includes(r.failureEvidence)).map(r=>({id:r.id,name:r.name,maker:r.maker,last_checked:r.last_checked,last_success:r.last_success,version:r.version,reason:r.reason,evidence:r.failureEvidence}));}
