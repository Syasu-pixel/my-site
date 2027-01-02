// Opt-in helper for the public header. It does nothing on import and never navigates.
// Header must invoke each action from a deliberate user choice; it must not invoke
// this on page load, storage events, ordinary region switching, or automatic login.
export const countryPreferenceKey='dc-country-language-v1';
export const countryCodes=Object.freeze(['GLOBAL','JP','US','CA','GB','DE','FR','IT','ES','NL','PL','SE']);
export const storedCountryCodes=Object.freeze([...countryCodes,'IN','AU','MX','BR','SG','SA','BE','EG','TR','AE']);
const valid=v=>typeof v==='string'&&countryCodes.includes(v);
const stored=v=>typeof v==='string'&&storedCountryCodes.includes(v);
const ready=v=>v?.state==='ready'&&(v.country===null||stored(v.country))&&typeof v.canSave==='boolean'&&typeof v.scopeTag==='string'&&/^[a-f0-9]{64}$/.test(v.scopeTag)&&Object.keys(v).sort().join(',')==='canSave,country,scopeTag,state';
export function createMemberCountrySync({origin,fetcher,storage,notify}){
 const allowed=origin==='https://denkicontrol.com';
 async function call(body){
  if(!allowed)return {state:'unavailable'};
  try{
   const response=await fetcher('https://members.denkicontrol.com/member-api/country-bridge',{method:'POST',mode:'cors',credentials:'include',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json','X-DC-Country':'1'},body:JSON.stringify(body)});
   if(response.status===401)return {state:'signed-out'};
   if(response.status===403&&body.op==='set')return {state:'reauth'};
   if(response.status===409)return {state:'changed'};
   if(!response.ok)return {state:'unavailable'};
   const result=await response.json();
   if(result?.state==='setup'&&Object.keys(result).length===1)return result;
   return ready(result)?result:{state:'unavailable'};
  }catch{return {state:'unavailable'}}
 }
 return Object.freeze({
  // User explicitly requests to review the account preference.
  read:confirmed=>confirmed===true?call({op:'status'}):Promise.resolve({state:'cancelled'}),
  // Pass the actual immutable view obtained by read and the explicit chosen region.
  // Never use an inferred/browser-only value or repeat after changed/re-auth states.
  save:async({view,country,confirmed}={})=>{
   if(confirmed!==true)return {state:'cancelled'};
   if(!allowed||!ready(view)||!valid(country))return {state:'unavailable'};
   if(!view.canSave)return {state:'reauth'};
   return call({op:'set',country,expectedCountry:view.country,scopeTag:view.scopeTag,confirmed:true});
  },
  // Explicit "use account preference in this browser" action only. Account null
  // is unselected and must leave the existing browser choice and language untouched.
  apply:({view,confirmed}={})=>{
   if(confirmed!==true)return {state:'cancelled'};
   if(!allowed||!ready(view))return {state:'unavailable'};
   if(view.country===null)return {state:'unselected'};
   if(!valid(view.country))return {state:'unsupported'};
   let persisted=true;
   try{storage().setItem(countryPreferenceKey,view.country)}catch{persisted=false}
   // Header listener must update display/local value only; no route/language switch.
   notify?.({country:view.country,persisted});
   return {state:persisted?'applied':'memory',country:view.country};
  }
 });
}
export function memberCountrySync(){
 return createMemberCountrySync({origin:location.origin,fetcher:(...args)=>fetch(...args),storage:()=>localStorage,
  notify:detail=>document.dispatchEvent(new CustomEvent('dc:account-country-sync',{detail}))});
}
