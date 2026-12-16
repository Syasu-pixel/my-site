export const adapterRevision='fees26b-scope-20261213';
// Use the existing authenticated client and same-session generation guard.
// No automatic submissions, token access, account IDs, cache or storage.
import {normalize,plan} from './normalized-import.mjs';
const meta=Object.freeze({version:1,scopeKind:'provider-report-v1',seriesKey:'fees',grain:'day',checkedTimezone:'Asia/Tokyo',currency:'JPY'});
const sourceScope=p=>({amazon:'jp-selected-store-all-tracking-fees-v26',yahoo:'yahoo-shopping-analysis-day-v26',rakuten:'rakuten-ichiba-all'})[p];
const allowed=(p,s)=>p==='rakuten'||(p==='amazon'&&s.amazonEnabled===true)||(p==='yahoo'&&s.yahooEnabled===true);
const dayMS=86400000;
const jstYesterday=now=>new Date(now+9*3600000-dayMS).toISOString().slice(0,10);
const check=b=>{if(!b)throw Error('daily-rejected')};
const shape=(o,keys)=>check(o&&Object.getPrototypeOf(o)===Object.prototype&&
 Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k)));
function fromMinor(s){
 check(typeof s==='string'&&/^(0|-?[1-9]\d{0,11})$/.test(s));
 const num=s.replace('-','').padStart(3,'0');
 return (s[0]==='-'?'-':'')+num.slice(0,-2)+'.'+num.slice(-2);
}
const supported=(r,to)=>['amazon','rakuten','yahoo'].includes(r.provider)&&r.grain==='day'&&r.scopeKind==='provider-report-v1'&&r.seriesKey==='fees'&&
 r.stage==='estimated'&&r.from<=to&&Date.parse(r.from)>=Date.parse(to)-29*dayMS&&
 r.from<=jstYesterday(Date.parse(r.observedAt));
export function decode(o,now){
 // Old server compatibility is strictly Rakuten-only until the v26 gate is installed.
 const legacy=!Object.hasOwn(o,'yahooEnabled');
 if(legacy)check(o.amazonEnabled===false&&Array.isArray(o.rows)&&o.rows.every(r=>r.provider==='rakuten'));
 else check(typeof o.yahooEnabled==='boolean');
 shape(o,[...Object.keys(meta),...(legacy?[]:['yahooEnabled']),'amazonEnabled','to','rows','inserted','replayed']);
 check(typeof o.amazonEnabled==='boolean'&&Object.entries(meta).every(([k,v])=>o[k]===v)&&o.to===jstYesterday(now)&&Array.isArray(o.rows)&&o.rows.length<=90&&
 Number.isInteger(o.inserted)&&o.inserted>=0&&o.inserted<=30&&Number.isInteger(o.replayed)&&o.replayed>=0&&o.inserted+o.replayed<=Math.min(30,o.rows.length));
 const keys=new Set(),days=[],records=[];
 for(const r of o.rows){
  const voided=r.voidReason==='entry-error';
  if(voided)check(r.revision>=2&&r.minor===null);
  shape(r,[...(voided?['voidReason']:[]),'provider','stage','day','revision','observedAt','minor']);
  check(Number.isInteger(r.revision)&&r.revision>=1&&r.revision<=10000);
  const item=Object.freeze({provider:r.provider,scopeKind:'provider-report-v1',seriesKey:'fees',stage:r.stage,grain:'day',
    from:r.day,to:r.day,observedAt:r.observedAt,amountJpy:voided?null:fromMinor(r.minor)});
  const n=normalize(item,now,voided);
  check(supported(n,o.to)&&!keys.has(n.key));keys.add(n.key);
  records.push(Object.freeze({item,revision:r.revision,key:n.key}));
  if(!voided)days.push(Object.freeze({day:r.day,provider:r.provider,kind:r.stage==='estimated'?'estimate':'final',
   yen:Number(r.minor),seen:Date.parse(r.observedAt),from:r.day,to:r.day}));
 }
 return Object.freeze({amazonEnabled:o.amazonEnabled,yahooEnabled:o.yahooEnabled===true,inserted:o.inserted,replayed:o.replayed,records:Object.freeze(records),graph:Object.freeze({to:o.to,days:Object.freeze(days)}),
  exclusions:'月別合計・期間精算・入金額は別扱いです。日別には含めず、保存もしていません。'});
}
export function prepare(snapshot,items,now){
 check(Array.isArray(items)&&items.length>=1&&items.length<=30&&snapshot.graph.to===jstYesterday(now));
 const diff=plan(items,snapshot.records.map(r=>r.item),now);
 const {provider,stage,observedAt}=diff[0].record;
 check(allowed(provider,snapshot)&&Date.parse(observedAt)>=now-dayMS);
 const rows=diff.map(({record:r,action})=>{
  check(action!=='ignore-stale'&&supported(r,snapshot.graph.to)&&r.provider===provider&&r.stage===stage&&r.observedAt===observedAt);
  const base=snapshot.records.find(v=>v.key===r.key)?.revision??0;
  return Object.freeze({day:r.from,minor:r.amountHundredths,base});
 });
 return Object.freeze({batch:Object.freeze({...meta,provider,sourceScope:sourceScope(provider),stage,observedAt,reviewed:true,rows:Object.freeze(rows)}),
  changes:Object.freeze(diff.map(c=>Object.freeze(c)))});
}
export function bindDaily(client,active,revalidate,clock=Date.now,release=null){
 // Cache-coherence check only; authorisation & source flags are enforced by the server.
 const complete=!!release&&Object.isFrozen(release)&&release.ui===adapterRevision&&
  release.input===adapterRevision&&release.history===adapterRevision&&release.adapter===adapterRevision;
 const compatible=p=>p==='rakuten'||complete;
 // active() must capture the original session generation, not just the current login boolean.
 let current=null,pending=null,busy=false,disposed=false,request=null,generation=0;
 const alive=()=>!disposed&&active()===true;
 function cancel(){++generation;pending=null;request?.abort()}
 async function send(draft){
  check(alive()&&!busy);
  const prior=current, batch=draft?.batch, id=++generation;
  const ctl=new AbortController();request=ctl;busy=true;pending=null;
  const valid=()=>id===generation&&!ctl.signal.aborted&&alive();
  let dispatched=false;
  try{
   check(await revalidate()===true&&valid());
   if(batch)check(compatible(batch.provider)&&allowed(batch.provider,prior)&&prior.graph.to===jstYesterday(clock())&&Date.parse(batch.observedAt)>=clock()-dayMS);
   check(valid());
   dispatched=true;current=null;
   const call=batch?client.rpc('dc_fees24_apply',{batch}):client.rpc('dc_fees24_read');
   const {data,error}=await call.abortSignal(ctl.signal);
   check(!error&&valid()&&await revalidate()===true&&valid());
   let result=decode(data,clock());
   // An older UI never gets optional records under old labels or an enabled selector.
   if(!complete){
    check(result.records.every(x=>x.item.provider==='rakuten'));
    result=Object.freeze({...result,amazonEnabled:false,yahooEnabled:false});
   }
   if(!batch)check(result.inserted===0&&result.replayed===0);
   else{
    let advanced=0;
    for(const row of batch.rows){
     const match=({item:r})=>r.provider===batch.provider&&r.stage===batch.stage&&r.from===row.day;
     const before=prior.records.find(match),after=result.records.find(match);
     const expected=batch.voidReason?null:fromMinor(row.minor);
     const identical=before?.item.amountJpy===expected;
     if(!identical)advanced++;
     check(after&&after.revision===row.base+(identical?0:1)&&after.item.observedAt===batch.observedAt&&after.item.amountJpy===expected);
    }
    check(result.inserted+result.replayed===advanced);
   }
   check(valid());current=result;return result;
  }catch{
   if(batch&&dispatched)throw Error('daily-outcome-unknown-reread');
   if(id===generation||!alive())current=null;
   throw Error('daily-unavailable-reread');
  }finally{busy=false;request=null}
 }
 return Object.freeze({
  read:()=>send(null),
  review(items){
   pending=null;check(alive()&&!busy&&current);
   check(Array.isArray(items)&&items.every(x=>compatible(x.provider)));
   pending=prepare(current,items,clock());return pending;
  },
  reviewVoid(entry){
   pending=null;check(alive()&&!busy&&current&&current.records.includes(entry)&&entry.item.amountJpy!==null);
   const {provider,stage,from:day,observedAt:priorCheckedAt}=entry.item;
   const observedAt=new Date(clock()).toISOString().slice(0,19)+'Z';
   check(compatible(provider)&&allowed(provider,current)&&current.graph.to===jstYesterday(clock())&&observedAt>priorCheckedAt);
   const row=Object.freeze({day,minor:null,base:entry.revision,priorCheckedAt});
   const batch=Object.freeze({...meta,provider,sourceScope:sourceScope(provider),stage,observedAt,reviewed:true,voidReason:'entry-error',rows:Object.freeze([row])});
   pending=Object.freeze({batch});return pending;
  },
  apply(review,confirmed){
   check(alive()&&!busy&&confirmed===true&&pending&&pending===review&&compatible(review.batch.provider)&&allowed(review.batch.provider,current)&&current.graph.to===jstYesterday(clock()));
   return send(pending);
  },
  cancel,
  dispose(){disposed=true;current=null;cancel()}
 });
}
