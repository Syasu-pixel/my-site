/** Isolated candidate; no mail, network or production writes. */
const locales={en_US:{title:'BricsCAD (Windows) Release Notes',heading:/^Version (\d{1,3}\.\d{1,3}\.\d{1,3})$/},ja_JP:{title:'BricsCAD (Windows) リリースノート',heading:/^バージョン V(\d{1,3}\.\d{1,3}\.\d{1,3})$/}};
const norm=s=>s.replace(/\s+/g,' ').trim(), cmp=(a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);return x[0]-y[0]||x[1]-y[1]||x[2]-y[2]};
export function parseBricscadWindows(html,locale,asOf){
 const l=locales[locale];if(!l||typeof html!=='string'||html.length>3e6||!/^\d{4}-\d{2}-\d{2}$/.test(asOf))throw Error('source-invalid');
 if(norm(html.match(/<title>([^<]+)<\/title>/i)?.[1]||'')!==l.title)throw Error('wrong-locale-or-product');
 const nav=[...html.matchAll(/<nav>([\s\S]*?)<\/nav>/gi)].map(m=>m[1]).filter(x=>/#v\d+-\d+-\d+/.test(x));
 if(nav.length!==1)throw Error('invalid-release-nav');
 const items=[...nav[0].matchAll(/<a href="#(v\d+-\d+-\d+)">([\d.]+)<\/a>/g)].map(m=>({id:m[1],version:m[2]}));
 const groups=[...html.matchAll(/<section class="release"><a id="([^"]+)">\s*<\/a>\s*<hgroup><p class="date"><span>(\d{2})\.(\d{2})<\/span><span>(\d{4})<\/span><\/p>\s*<h1>([^<]+)<\/h1>\s*<\/hgroup>/g)];
 const sectionCount=[...html.matchAll(/<section class="release">/g)].length;
 if(!items.length||items.length!==groups.length||sectionCount!==groups.length||items.length>100)throw Error('release-structure-changed');
 const records=groups.map((g,i)=>{
  const [,id,dd,mm,yy,h]=g,v=norm(h).match(l.heading)?.[1],date=yy+'-'+mm+'-'+dd;
  if(!v||id!=='v'+v.replaceAll('.','-')||items[i].id!==id||items[i].version!==v||!Number.isFinite(Date.parse(date+'T00:00:00Z'))||new Date(date+'T00:00:00Z').toISOString().slice(0,10)!==date||date>asOf)throw Error('release-mismatch');
  return {version:v,date};
 });
 if(records.some((r,i)=>i>0&&(cmp(records[i-1].version,r.version)<=0||records[i-1].date<r.date)))throw Error('invalid-release-order');
 return records[0];
}
export function pairBricscadWindows(en,ja,asOf){
 const a=parseBricscadWindows(en,'en_US',asOf),b=parseBricscadWindows(ja,'ja_JP',asOf);
 if(a.version!==b.version||a.date!==b.date)throw Error('language-release-differ');
 return a;
}

export const source="https://boa.bricscad.octave.com/common/releasenotes.jsp?l=en_US&pl=win",jaSource="https://boa.bricscad.octave.com/common/releasenotes.jsp?l=ja_JP&pl=win";
export async function collectBricscadWindows(previous,now,fetcher=fetch){
 async function obtain(url){
  const r=await fetcher(url,{redirect:'error',signal:AbortSignal.timeout(20000),headers:{Accept:'text/html'}});
  if(!r.ok||r.url!==url||!r.body)throw Error('official source unavailable');
  const rd=r.body.getReader(),chunks=[];let n=0;
  try{for(;;){const {done,value}=await rd.read();if(done)break;n+=value.length;if(n>600000){await rd.cancel();throw Error('body limit')}chunks.push(Buffer.from(value))}}finally{rd.releaseLock()}
  return new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks,n));
 }
 try{
  const r=pairBricscadWindows(await obtain(source),await obtain(jaSource),new Date(now*1000).toISOString().slice(0,10));
  if(previous&&(cmp(r.version,previous.version)<0||Date.parse(r.date)<Date.parse(previous.released_on)))throw Error('backward release');
  return {version:r.version,released_on:r.date,source,checked_at:new Date(now*1000).toISOString(),source_status:'ok'};
 }catch{return {...previous,source_status:'error'}}
}
