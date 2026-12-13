// Pure preflight for already normalized reward totals. No browser, I/O, persistence,
// credentials, vendor account IDs, JS spreadsheet formulas or raw transactional rows.
const fields = ['provider','scopeKind','seriesKey','stage','grain','from','to','observedAt','amountJpy'].sort();
const providers = new Set(['amazon','rakuten','yahoo']);
const scopes = new Set(['provider-report-v1','site']);
const stages = new Set(['estimated','finalized','payout']);
const grains = new Set(['day','month','period']);
const ymd = /^20\d{2}-\d\d-\d\d$/;
const isoMinute = /^20\d{2}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/;
const money = /^-?(?:0|[1-9]\d{0,9})(?:\.\d{1,2})?$/;
const series = /^[a-z][a-z0-9-]{0,39}$/;
function dateOk(s) {
  if (typeof s !== 'string' || !ymd.test(s)) return false;
  const ms = Date.parse(s+'T00:00:00Z');
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0,10)===s;
}
function tokyoDay(utc) {
  return new Date(Date.parse(utc)+9*60*60*1000).toISOString().slice(0,10);
}
function lastDay(monthStart) {
  const date = new Date(monthStart+'T00:00:00Z');
  date.setUTCMonth(date.getUTCMonth()+1);
  date.setUTCDate(0);
  return date.toISOString().slice(0,10);
}
function convert(amount) {
  const neg=amount.startsWith('-');
  const [units, fractional='']=amount.replace(/^-/,'').split('.');
  return (BigInt(units)*100n+BigInt(fractional.padEnd(2,'0')))*(neg?-1n:1n);
}
export function normalize(input,now,voided=false) {
  if (!input || typeof input!=='object' || Object.getPrototypeOf(input)!==Object.prototype ||
      Object.keys(input).sort().join('|')!==fields.join('|')) throw Error('shape');
  const {provider,scopeKind,seriesKey,stage,grain,from,to,observedAt,amountJpy}=input;
  if(!providers.has(provider)||!scopes.has(scopeKind)||typeof seriesKey!=='string'||!series.test(seriesKey)||
     !stages.has(stage)||!grains.has(grain)||!dateOk(from)||!dateOk(to)||from>to) throw Error('source-or-period');
  if(typeof observedAt!=='string'||!isoMinute.test(observedAt)||!dateOk(observedAt.slice(0,10))||
     !Number.isFinite(Date.parse(observedAt))||new Date(observedAt).toISOString().replace('.000Z','Z')!==observedAt||
     !Number.isFinite(now)||Date.parse(observedAt)>now||to>tokyoDay(observedAt)) throw Error('observedAt');
  if ((grain==='day'&&from!==to)||(grain==='month'&&(!from.endsWith('-01')||to!==lastDay(from)))||
      (grain==='period'&&from===to)||(stage!=='estimated'&&grain==='day')) throw Error('grain');
  if(voided?amountJpy!==null:typeof amountJpy!=='string'||!money.test(amountJpy)) throw Error('amount');
  const amountHundredths=voided?null:convert(amountJpy).toString();
  const key=[provider,scopeKind,seriesKey,stage,grain,from,to].join('|');
  return Object.freeze({key,provider,scopeKind,seriesKey,stage,grain,from,to,observedAt,amountHundredths});
}
export function plan(raw, existing, now) {
  if(!Array.isArray(raw)||!Array.isArray(existing)||raw.length>1000||existing.length>10000) throw Error('batch');
  const prior=new Map(existing.map(input=>{const n=normalize(input,now,input.amountJpy===null);return [n.key,n]}));
  if(prior.size!==existing.length) throw Error('ambiguous-existing');
  const staged=new Map();
  for(const item of raw) {
    const result=normalize(item,now), duplicate=staged.get(result.key);
    if(duplicate&&(duplicate.amountHundredths!==result.amountHundredths||duplicate.observedAt!==result.observedAt)) throw Error('conflicting-input');
    staged.set(result.key,result);
  }
  return [...staged.values()].map(n=>{
    const p=prior.get(n.key);
    if(!p) return {action:'insert',record:n};
    if(n.observedAt<p.observedAt) return {action:'ignore-stale',record:n};
    if(n.amountHundredths===p.amountHundredths) return {action:'unchanged',record:n};
    if(n.observedAt===p.observedAt) throw Error('conflicting-observation');
    return {action:'replace-total',record:n};
  });
}
export function dailyPoints(rows, provider, scopeKind, seriesKey, stage, days) {
  if (stage==='payout'||!stages.has(stage)||!providers.has(provider)||!scopes.has(scopeKind)||!series.test(seriesKey)) throw Error('series');
  const observed=new Map();
  for(const row of rows) {
    if(row.grain!=='day'||row.stage!==stage||row.scopeKind!==scopeKind||row.seriesKey!==seriesKey||row.provider!==provider) continue;
    if(observed.has(row.from)) throw Error('duplicate-observation');
    observed.set(row.from,row.amountHundredths);
  }
  return days.map(date=>{if(!dateOk(date))throw Error('day');return {date,hundredths:observed.get(date)??null};});
}
