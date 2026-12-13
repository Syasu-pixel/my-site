export const inputRevision='fees26b-scope-20261213';
import {normalize} from './normalized-import.mjs';
const labels={amazon:'Amazon',rakuten:'楽天',yahoo:'Yahoo!ショッピング'};
const stageNames={estimated:'速報',finalized:'確定',payout:'入金'};
const jst=t=>new Date(t+32400000).toISOString().slice(0,16);
function observed(s){
 if(!/^20\d\d-\d\d-\d\dT\d\d:\d\d$/.test(s))throw Error('time');
 const ms=Date.parse(s+':00+09:00');
 if(!Number.isFinite(ms)||jst(ms)!==s)throw Error('time');
 return new Date(ms).toISOString().replace('.000Z','Z');
}
export function parseRows({provider,grain,stage,when,lines}, now){
 if(stage!=='estimated'||grain!=='day')throw Error('daily-estimates-only');
 if(!Object.hasOwn(labels,provider)||!Object.hasOwn(stageNames,stage)||!['day','month','period'].includes(grain))throw Error('source');
 if(typeof lines!=='string'||lines.length>1200)throw Error('format');
 const observedAt=observed(when),entries=lines.replace(/\r\n/g,'\n').replace(/\n$/,'').split('\n');
 if(entries.length>30)throw Error('too-many');
 return entries.map(line=>{
  const parts=line.split(/\t| +/);
  if(parts.length!==(grain==='period'?3:2))throw Error('format');
  let [from,to]=parts;
  if(grain==='month'){
   if(!/^20\d\d-(0[1-9]|1[012])$/.test(from))throw Error('month');
   to=new Date(Date.UTC(+from.slice(0,4),+from.slice(5),0)).toISOString().slice(0,10);from+='-01';
  }
  if(grain==='day')to=from;
  const item={provider,scopeKind:'provider-report-v1',seriesKey:stage==='payout'?'payment':'fees',stage,grain,from,to,observedAt,amountJpy:parts.at(-1)};
  normalize(item,now);
  return Object.freeze(item);
 });
}
