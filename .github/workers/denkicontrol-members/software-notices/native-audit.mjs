// Server-only official-source adapters. No user-supplied URLs or client ingestion.
import {assess as parseOpenSCAD} from './openscad-audit.mjs';
import {assess as parseLibrePCB} from './librepcb-audit.mjs';
import {assess as parseFritzing} from './fritzing-audit.mjs';
import {qualified} from './qualified-data.mjs';
import {extraIds,parseExtra} from './extra-audit.mjs';
import {priorCatalog} from './prior-catalog.mjs';
import {compareQualifiedVersions} from './version-compare.mjs';
import {acceptSnapshot,signNativeSnapshot} from './snapshot.mjs';
const ensure=(ok,label='source format')=>{if(!ok)throw Error(label)};
const softEn='https://www.keyence.com/support/user/controls/hmi/software/update/';
const softInstaller='https://www.keyence.com/support/user/controls/installer/';
const librepcbList='https://api.github.com/repos/LibrePCB/LibrePCB/releases?per_page=10',librepcbDownload='https://librepcb.org/download/';
const openscadList='https://api.github.com/repos/openscad/openscad/releases?per_page=15',openscadDownload='https://openscad.org/inc/releases.js';
const libreList='https://api.github.com/repos/LibreCAD/LibreCAD/releases?per_page=30';
const patterns={gcconf:/^\[GCシリーズ\] GC Configurator$/,sdconf:/^Safety Device Configurator \[GL-R\/SL-V\/SZ\/SZ-V\]$/,ivsmart:/^【IV4-H\/IV4共通】IV Smart Navigatorアップデート\(IV-H1SN\)$/,ljdev:/^LJ Developer$/,wlx:/^\[NR-X\/NR-500用\]WAVE LOGGER X アップデート（日本語）$/,wll:/^\[NR-500用\] WAVE LOGGER \(Windows [^()]+対応\)アップデート$/,wlpro:/^\[NR-600用\] WAVE LOGGER PRO \(Windows [^()]+対応\)アップデート$/,aidkey:/^AutoID Keyboard Wedge$/,aidter:/^AutoID Terminal$/,ljxnav:/^LJ-H2X$/,ixnav:/^IX Series IX-Navigator \(IX-H1\) Update Software$/};
const keyenceTableNames={xgx:'XG-H1X VisionEditor',xgvision:'XG-H1X VisionTerminal',xgsim:'XG-H1X Simulator+',visiondb:'CA-H1DB VisionDatabase',diagpc:'DiagTool for PC',cvxsim:'CV-H1X Simulation-Software',cvxter:'CV-H1X Terminal-Software'};
const hakkoTitles={vsft6:'V-SFT-6 バージョンアップ履歴',vsft5:'V-SFT-5 バージョンアップ履歴',smartedit:'MONITOUCH Smart Editor バージョンアップ履歴',tellus:'TELLUS and V-Serverバージョンアップ履歴',vserver:'TELLUS and V-Serverバージョンアップ履歴'};
export const nativeIds=Object.freeze([...Object.keys(patterns),'kv','vt','kvcom','ljsnav','mbplus','softvt','librecad',...Object.keys(keyenceTableNames),'autoid',...Object.keys(hakkoTitles),...extraIds.filter(id=>id!=='jwcad'),'openscad','librepcb','fritzing']);
function version(v){ensure(typeof v==='string'&&/^\d+(?:\.\d+){0,3}$/.test(v)&&v.split('.').every(n=>Number(n)<=1e9),'version');return v}
function date(row){const n=row.softwareLastUpdateDate;ensure(Number.isSafeInteger(n)&&n>0,'date');return new Date(n+32400000).toISOString().slice(0,10)}
function readCards(html){
 const marker='var supportCards = ',start=html.indexOf(marker);ensure(start>=0&&html.indexOf(marker,start+marker.length)<0,'cards declaration');
 const pos=start+marker.length;ensure(html[pos]==='{','cards object');let depth=0,inString=false,escape=false,end=-1;
 for(let i=pos;i<html.length;i++){const c=html[i];if(inString){if(escape)escape=false;else if(c==='\\')escape=true;else if(c==='"')inString=false;continue}if(c==='"'){inString=true;continue}if(c==='{')depth++;else if(c==='}'&&--depth===0){end=i+1;break}}
 ensure(end>pos,'cards closed');const data=JSON.parse(html.slice(pos,end));ensure(Array.isArray(data.cards)&&data.cards.length<=5000&&data.cards.every(x=>x&&typeof x==='object'&&!Array.isArray(x)),'cards list');return data.cards.filter(x=>x.objectType==='Software');
}
function exact(rows,p){const a=rows.filter(x=>typeof x.assetName==='string'&&p.test(x.assetName));ensure(a.length===1,'ambiguous product');return a[0]}
function one(rows,p){const a=exact(rows,p);return [version(a.softwareVersion),date(a)]}
function unique(set,label){ensure(set.size===1,label);return [...set][0]}
function splits(rows,p,locale){const map=new Map();for(const r of rows){const m=p.exec(r.assetName||'');if(!m)continue;const items=map.get(m[1])||new Map();const part=Number(m[2]);ensure(!items.has(part),'duplicate split');items.set(part,r);map.set(m[1],items)}ensure(map.has(locale),'locale');const versions=new Set();for(const items of map.values()){ensure(items.size>0&&Math.max(...items.keys())===items.size,'missing split');for(const r of items.values())versions.add(r.softwareVersion)}return [version(unique(versions,'channel versions')),unique(new Set([...map.get(locale).values()].map(date)),'split dates')]}
export function parseKeyence(id,html,extra=[]){const rows=readCards(html);
 if(id==='kv')return splits(rows,/^\[KV STUDIO\] 最新版アップデート \((日本語版|Global版)\)\s+分割版ファイル([1-9][0-9]*)$/,'日本語版');
 if(id==='vt')return splits(rows,/^\[VT STUDIO\] Ver\.[0-9]+ アップデート \((日本語版|Global版|米国版)\) 分割ファイル([1-9][0-9]*)$/,'日本語版');
 if(id==='kvcom'){const a=[];for(const product of ['for Excel','Library'])for(const lang of ['日本語版','英語版'])a.push(exact(rows,new RegExp('^\\[KV COM\\+ '+product+' Ver\\.1\\] アップデート \\('+lang+'\\)$')));return [version(unique(new Set(a.map(x=>x.softwareVersion)),'bundle versions')),unique(new Set(a.filter(x=>x.assetName.includes('日本語版')).map(date)),'bundle dates')]}
 if(id==='ljsnav'){const a=exact(rows,/^LJ-S Navigator\/Observer$/),m=/^LJ-S Navigator:([0-9.]+), LJ-S Observer:([0-9.]+)$/.exec(a.softwareVersion||'');ensure(m,'navigator identity');return [version(m[1]),date(a)]}
 if(id==='mbplus'){const a=exact(rows,/^MarkingBuilderPlus_Ver\.3\.[0-9]+\.[0-9]+$/),v=version(a.assetName.split('_Ver.')[1]);ensure([null,undefined,'',v].includes(a.softwareVersion),'metadata mismatch');return [v,date(a)]}
 if(id==='softvt'){ensure(extra.length===2,'Soft-VT references');const a=one(rows,/^\[Soft-VT\] 最新版アップデート$/),b=one(readCards(extra[0]),/^\[Soft-VT\] Updating the latest version$/),c=one(readCards(extra[1]),/^Soft-VT Ver\.2 Installer$/);ensure(a[0].startsWith('2.')&&JSON.stringify(a)===JSON.stringify(b)&&JSON.stringify(a)===JSON.stringify(c),'Soft-VT edition mismatch');return a}
 ensure(patterns[id],'unsupported product');return one(rows,patterns[id]);
}
const libreTag=t=>{ensure(typeof t==='string'&&/^v?\d+\.\d+\.\d+(?:\.\d+)?$/.test(t),'release tag');return version(t.replace(/^v/,''))};
function libreRelease(r){ensure(r&&r.draft===false&&r.prerelease===false,'not stable');const t=r.tag_name,v=libreTag(t);ensure(r.html_url==='https://github.com/LibreCAD/LibreCAD/releases/tag/'+t&&Number.isSafeInteger(r.id)&&r.url==='https://api.github.com/repos/LibreCAD/LibreCAD/releases/'+r.id&&r.name?.startsWith(v)&&r.assets?.some(a=>a?.name?.startsWith('LibreCAD-'+t+'-')||a?.name?.startsWith('LibreCAD-v'+v+'-')),'release identity');ensure(/^\d{4}-\d{2}-\d{2}T/.test(r.published_at)&&Number.isFinite(Date.parse(r.published_at)),'release date');return [v,r.published_at.slice(0,10)]}
export function parseLibre(a,b){const x=libreRelease(JSON.parse(a)),rows=JSON.parse(b);ensure(Array.isArray(rows)&&rows.length<=100,'list');const stable=rows.filter(r=>r.draft===false&&r.prerelease===false);ensure(stable.length&&stable.every(r=>libreTag(r.tag_name)&&r.html_url==='https://github.com/LibreCAD/LibreCAD/releases/tag/'+r.tag_name),'stable list identity');stable.sort((a,b)=>compareQualifiedVersions(libreTag(b.tag_name),libreTag(a.tag_name),'librecad_stable'));ensure(stable.length===1||compareQualifiedVersions(libreTag(stable[0].tag_name),libreTag(stable[1].tag_name),'librecad_stable')>0,'ambiguous latest stable release');ensure(JSON.stringify(libreRelease(stable[0]))===JSON.stringify(x),'stable endpoints differ');return x}
const htmlText=s=>s.replace(/<[^>]*>/g,' ').replace(/&nbsp;|&#160;/gi,' ').replace(/&amp;/gi,'&').replace(/\s+/g,' ').trim();
const escapeRe=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
export function parseKeyenceTable(id,html){
 if(id==='autoid'){
  const markers=[...html.matchAll(/<h3\b[^>]*id=["']d13["'][^>]*>([\s\S]*?)<\/h3>/gi)];ensure(markers.length===1&&htmlText(markers[0][1])==='AutoID Network Navigator','AutoID identity');const rest=html.slice(markers[0].index+markers[0][0].length),table=rest.match(/^\s*<table\b[^>]*>([\s\S]*?)<\/table>/i);ensure(table,'AutoID table');const rows=[...table[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];const header=[...rows[0][1].matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/gi)].map(x=>htmlText(x[1]));ensure(header[0]==='対象機種'&&header[1]==='対応OS'&&header[2]==='バージョン','AutoID header');const candidates=[];for(const row of rows.slice(1)){const cells=[...row[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(x=>htmlText(x[1]));if(cells[0]?.split(' ').includes('SR-X')&&cells[1]?.includes('Windows 11'))candidates.push(version(cells[2]))}ensure(candidates.length===1,'AutoID current channel');return [candidates[0],null];
 }
 const name=keyenceTableNames[id];ensure(name,'table product');const pattern=new RegExp('^'+escapeRe(name)+'\\s+Ver\\.(\\d+(?:\\.\\d+){1,3})$');const matches=[];for(const a of html.matchAll(/<a\b[^>]*href=["'](\/download\/download\/confirmation\/\?[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)){const m=pattern.exec(htmlText(a[2]));if(m)matches.push(version(m[1]));}ensure(matches.length===1,'table product ambiguity');return [matches[0],null];
}
export function parseHakko(id,html){
 const headings=[...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map(m=>htmlText(m[1]));ensure(headings.includes(hakkoTitles[id])&&headings.filter(x=>x===hakkoTitles[id]).length===1,'Hakko product');const paired=id==='tellus'||id==='vserver';let area=html;if(paired){const a=html.search(/<h2\b[^>]*>\s*TELLUS\s*<\/h2>/i),b=html.search(/<h2\b[^>]*>\s*V-Server\s*<\/h2>/i);ensure(a>=0&&b>a,'paired section');area=html.slice(a,b)}
 const r=/^(20\d{2})\/(\d{1,2}) Ver\. (\d+\.\d+\.\d+\.\d+[a-z]?)(?: \/ Ver\. (\d+\.\d+\.\d+\.\d+[a-z]?))?$/i;const rows=[...area.matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/gi)].map(x=>r.exec(htmlText(x[1]))).filter(Boolean);ensure(rows.length>0,'Hakko history');const first=rows[0];ensure(!paired||first[4],'paired current release');const v=id==='vserver'?first[4]:first[3],month=Number(first[2]);ensure(month>=1&&month<=12,'month');for(const row of rows.slice(1)){const old=id==='vserver'?row[4]:row[3];if(!old)continue;const cmp=compareQualifiedVersions(v,old,'hakko_history');ensure(cmp!==null&&cmp>=0,'nonmonotone Hakko history')}return [v.toUpperCase(),first[1]+'-'+String(month).padStart(2,'0')];
}
async function fetchText(url,fetcher){
 const parsed=new URL(url);ensure(parsed.protocol==='https:'&&['www.keyence.co.jp','www.keyence.com','api.github.com','www.hakko-elec.co.jp','tmi.yokogawa.com','www.kicad.org','www.freecad.org','openscad.org','librepcb.org','fritzing.org'].includes(parsed.hostname),'unexpected origin');
 const signal=AbortSignal.timeout(12000);const r=await fetcher(url,{redirect:'error',signal,headers:{Accept:parsed.hostname==='api.github.com'?'application/vnd.github+json':'text/html','User-Agent':'DenkiControl-Software-Audit/1.0'}});ensure(r.ok&&r.url===url,'official source unavailable');
 const max=1300000,reader=r.body?.getReader();ensure(reader,'source body');const dec=new TextDecoder('utf-8',{fatal:true});let count=0,body='';try{while(true){const {done,value}=await reader.read();if(done)break;count+=value.length;if(count>max){await reader.cancel();throw Error('source too large')}body+=dec.decode(value,{stream:true})}body+=dec.decode();return body}finally{reader.releaseLock()}
}
// Caller uses the last authenticated snapshot or prior evidence, never treats a failed fetch as a fresh verification.
export async function collectNative(now,previous,fetcher=fetch,ids=nativeIds){
 const records=Object.fromEntries(Object.keys(qualified).map(id=>{const p=previous?.[id]||priorCatalog[id],age=now-Date.parse(p.checked_at)/1000;return [id,{...p,source_status:p.source_status==='blocked'?'blocked':previous?.[id]&&nativeIds.includes(id)&&age>=-60&&age<=86400&&p.source_status==='ok'&&!ids.includes(id)?'ok':'error'}]}));
 const cache=new Map(),results={};const once=url=>{if(!cache.has(url))cache.set(url,fetchText(url,fetcher));return cache.get(url)};
 for(const id of ids){const q=qualified[id];ensure(q&&nativeIds.includes(id),'roster mismatch');try{
  const s=await once(q.source);let r;if(id==='openscad'){const old=records[id],parsed=parseOpenSCAD(JSON.parse(s),JSON.parse(await once(openscadList)),await once(openscadDownload),{now:new Date(now*1000),previousTag:'openscad-'+old.version});ensure(!old.released_on||parsed.releaseDateUTC>=old.released_on,'date downgrade');r=[parsed.latest,parsed.releaseDateUTC]}else if(id==='fritzing'){const old=records[id],parsed=parseFritzing(s,await once('https://fritzing.org/'),await once('https://fritzing.org/download/'),{now:new Date(now*1000),previousTag:old.version,previousDate:old.released_on});r=[parsed.latest,parsed.releasedOn]}else if(id==='librepcb'){const old=records[id],parsed=parseLibrePCB(JSON.parse(s),JSON.parse(await once(librepcbList)),await once(librepcbDownload),{now:new Date(now*1000),previousTag:old.version,previousDate:old.released_on});r=[parsed.latest,parsed.releaseDateUTC]}else if(id==='librecad')r=parseLibre(s,await once(libreList));else if(id==='softvt')r=parseKeyence(id,s,[await once(softEn),await once(softInstaller)]);else if(Object.hasOwn(keyenceTableNames,id)||id==='autoid')r=parseKeyenceTable(id,s);else if(Object.hasOwn(hakkoTitles,id))r=parseHakko(id,s);else if(extraIds.includes(id))r=parseExtra(id,s,records[id]);else r=parseKeyence(id,s);
  const [v,d]=r,p=records[id];const cmp=compareQualifiedVersions(v,p.version,q.adapter);ensure(cmp!==null&&cmp>=0,'version downgrade');ensure(d===null||Date.parse(d)<=now*1000+86400000,'future release');records[id]={version:v,released_on:d,source:q.source,checked_at:new Date(now*1000).toISOString(),adapter:q.adapter,source_status:'ok'};results[id]='ok';
 }catch{results[id]='source_or_format_error'}}
 return {records,results};
}
// Free-plan Cron CPU budget is 10 ms. Never run every official source in one event.
// Each dedicated tick reads one same-origin source group, prioritizing the owner test HMI group.
export const nativeGroups=Object.freeze([...new Set([qualified.softvt.source,...nativeIds.map(id=>qualified[id].source)])].map(source=>Object.freeze(nativeIds.filter(id=>qualified[id].source===source))));
export async function runNativeAudit(env,now,fetcher=fetch){
 if(env.SOFTWARE_NATIVE_AUDIT_ENABLED!=='1')return {enabled:false};
 if(env.SOFTWARE_AUDIT_IMPORT_ENABLED==='1')throw Error('multiple audit producers');
 const db=env.MEMBERS,day=new Date(now*1000).toISOString().slice(0,10),prefix='native-audit:'+day+':';
 const slot='native-audit-slot:'+Math.floor(now/600);
 const pending=await db.prepare('SELECT event_key,completed,created FROM dc_software_scan WHERE event_key>=? AND event_key<?').bind(prefix,prefix.slice(0,-1)+';').all();
 const state=new Map(pending.results.map(r=>[r.event_key,r]));
 let index=nativeGroups.findIndex((_,i)=>!state.has(prefix+i));
 // Prioritize unattempted groups. Retry an interrupted group only after a bounded lease.
 if(index<0)index=nativeGroups.findIndex((_,i)=>{const r=state.get(prefix+i);return r?.completed===0&&r.created<=now-1800});
 if(index<0)return {enabled:true,allAttempted:true,allCompleted:nativeGroups.every((_,i)=>state.get(prefix+i)?.completed===1)};
 // A slot is a rate limit, not a receipt. Keep unfinished groups distinct from completed ones.
 const slotLock=await db.prepare('INSERT OR IGNORE INTO dc_software_scan(event_key,created) VALUES(?,?) RETURNING event_key').bind(slot,now).first();if(!slotLock)return {enabled:true,alreadyAttempted:true};
 // Bound native bookkeeping only; never remove notification queue/digest rows.
 // Use the primary-key ranges, avoiding scans of unrelated notification digests.
 const cutoff=now-14*86400;
 for(const [lower,upper] of [['native-audit:', 'native-audit;'],['native-audit-slot:', 'native-audit-slot;']]){
  await db.prepare(`DELETE FROM dc_software_scan WHERE event_key IN (SELECT event_key FROM dc_software_scan WHERE
  event_key>=? AND event_key<? AND created<? ORDER BY event_key LIMIT 50)`).bind(lower,upper,cutoff).run();
 }
 const event=prefix+index,prior=state.get(event);
 const lock=prior?await db.prepare('UPDATE dc_software_scan SET created=? WHERE event_key=? AND completed=0 AND created=? RETURNING event_key').bind(now,event,prior.created).first():await db.prepare('INSERT OR IGNORE INTO dc_software_scan(event_key,created) VALUES(?,?) RETURNING event_key').bind(event,now).first();if(!lock)return {enabled:true,alreadyAttempted:true};
 const old=await db.prepare('SELECT stamp,payload FROM dc_software_snapshot WHERE id=1').first();const {records,results}=await collectNative(now,old?JSON.parse(old.payload):null,fetcher,nativeGroups[index]);
 const raw=JSON.stringify({stamp:now,records}),signature=await signNativeSnapshot(env,raw);const accepted=await acceptSnapshot(env,raw,signature,now);
 const receipt=await db.prepare('UPDATE dc_software_scan SET completed=1 WHERE event_key=? AND created=? AND completed=0 RETURNING event_key').bind(event,now).first();ensure(receipt,'native completion lease lost');return {enabled:true,stamp:accepted.stamp,checked:Object.values(results).filter(x=>x==='ok').length,total:nativeGroups[index].length,group:index,groups:nativeGroups.length};
}
