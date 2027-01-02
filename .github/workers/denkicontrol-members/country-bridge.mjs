// Explicit optional account preference sync only. No profile, identifier, mail or raw session outside origin.
import {check,shape} from './auth.mjs';
import {validCountry,selectableCountry} from './release/v39-assets/country-preference.mjs';
export function publicBridgeCors(request,headers,header){
 check(header==='X-DC-Country',403,'access');
 check(request.headers.get('Origin')==='https://denkicontrol.com',403,'access');
 const fetchSite=request.headers.get('Sec-Fetch-Site');
 check(fetchSite==='same-site'||fetchSite===null,403,'access');
 headers.set('Access-Control-Allow-Origin','https://denkicontrol.com');
 headers.set('Access-Control-Allow-Credentials','true');
 headers.set('Vary','Origin, Access-Control-Request-Method, Access-Control-Request-Headers');
 if(request.method==='OPTIONS'){
  const asked=(request.headers.get('Access-Control-Request-Headers')||'').split(',').map(s=>s.trim().toLowerCase()).sort();
  check(request.headers.get('Access-Control-Request-Method')==='POST'&&asked.length===2&&asked[0]==='content-type'&&asked[1]===header.toLowerCase(),403,'access');
  headers.set('Access-Control-Allow-Methods','POST');
  headers.set('Access-Control-Allow-Headers','Content-Type, '+header);
  return true;
 }
 check(request.method==='POST',405,'method');
 check(request.headers.get(header)==='1'&&/^application\/json(?:;\s*charset=utf-8)?$/i.test(request.headers.get('Content-Type')||''),403,'access');
 return false;
}

export const countryRoute='/member-api/country-bridge';
export const countryCors=(request,headers)=>publicBridgeCors(request,headers,'X-DC-Country');
const tag=async scope=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('dc-country-scope-v1:'+scope))),b=>b.toString(16).padStart(2,'0')).join('');
const authorized=`EXISTS(SELECT 1 FROM dc_session s JOIN dc_account a USING(subject)
 WHERE s.session_key=? AND s.scope=? AND s.subject=? AND s.expires>? AND a.closed_at IS NULL AND a.until_at<=?)`;
const recent=`EXISTS(SELECT 1 FROM dc_session s JOIN dc_account a USING(subject)
 WHERE s.session_key=? AND s.scope=? AND s.subject=? AND s.expires>? AND a.closed_at IS NULL AND a.until_at<=? AND s.signed_at>? AND s.signed_at<=?)`;
const storedCountry=p=>validCountry(p.country)?p.country:null; // no arbitrary stored value crosses origins
export async function countryBridge(c,row,data,env){
 check(c.pilot&&env.MEMBER_COUNTRY_BRIDGE_ENABLED==='1',404,'missing');
 check(!row.closed_at,401,'login');
 const scopeTag=await tag(row.scope),{stmt,now,sessionKey}=c,guard=[sessionKey,row.scope,row.subject,now,now];
 const canSave=Number.isSafeInteger(row.signed_at)&&row.signed_at<=now&&now-row.signed_at<600;
 if(data?.op==='status')shape(data,['op']);
 else{
  shape(data,['op','country','expectedCountry','scopeTag','confirmed']);
  check(data.op==='set'&&selectableCountry(data.country)&&(data.expectedCountry===null||validCountry(data.expectedCountry))&&typeof data.scopeTag==='string'&&data.confirmed===true);
  check(data.scopeTag===scopeTag,409,'changed');
  check(canSave,403,'access'); // recent explicit account authentication, never auto-re-login here
  await c.throttle(row.subject,'country-bridge',60,10);
 }
 const reply=country=>({state:'ready',country,scopeTag,canSave});
 const load=()=>stmt(`SELECT revision,details FROM dc_profile WHERE subject=? AND ${authorized}`,row.subject,...guard).first();
 for(let attempt=0;attempt<3;attempt++){
  const record=await load();
  if(!record){
   check(await stmt('SELECT 1 WHERE '+authorized,...guard).first(),401,'login');
   return {state:'setup'};
  }
  const saved=JSON.parse(record.details);if(!saved.name)return {state:'setup'};
  const before=storedCountry(saved);
  if(data.op==='status')return reply(before);
  if(before===data.country)return reply(before); // idempotent repeat
  check(before===data.expectedCountry,409,'changed');
  // Preserve all other fields including concurrent favorite edits, badges, images and software.
  const updated=await stmt(`UPDATE dc_profile SET revision=revision+1,details=?
    WHERE subject=? AND revision=? AND ${recent} RETURNING revision`,JSON.stringify({...saved,country:data.country}),row.subject,record.revision,...guard,now-600,now).first();
  if(updated)return reply(data.country);
 }
 check(false,409,'stale');
}
