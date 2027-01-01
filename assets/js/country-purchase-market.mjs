// Shared country-to-market resolver: no requests, tracking IDs, account data, IP inference or automatic navigation.
// Existing approved referral links are not rewritten; only explicitly configured purchase-reference components call this API.
import {countryCodes,countryPreferenceKey} from './member-country-sync.mjs';
const hosts=Object.freeze({
 JP:'www.amazon.co.jp',US:'www.amazon.com',IN:'www.amazon.in',CA:'www.amazon.ca',GB:'www.amazon.co.uk',
 DE:'www.amazon.de',FR:'www.amazon.fr',IT:'www.amazon.it',ES:'www.amazon.es',AU:'www.amazon.com.au',
 MX:'www.amazon.com.mx',BR:'www.amazon.com.br',NL:'www.amazon.nl',SG:'www.amazon.sg',SA:'www.amazon.sa',
 PL:'www.amazon.pl',SE:'www.amazon.se',BE:'www.amazon.com.be',EG:'www.amazon.eg',TR:'www.amazon.com.tr',AE:'www.amazon.ae'
});
export const purchaseMarketCodes=countryCodes;
export function resolvePurchaseMarket(country){
 if(!countryCodes.includes(country))return null;
 // GLOBAL has no shopping host. EN is only the default after an explicit change to Other; no auto-navigation.
 if(country==='GLOBAL')return Object.freeze({country,host:null,initialLanguage:'en',affiliate:false});
 const host=hosts[country];if(!host)return null;
 return Object.freeze({country,host,initialLanguage:country==='JP'?'ja':'en',affiliate:false});
}
export function amazonSearchUrl(country,query){
 const market=resolvePurchaseMarket(country);
 if(!market?.host||typeof query!=='string')return null;
 const q=query.trim();if(!q||q.length>200||/[\x00-\x1f\x7f]/.test(q))return null;
 const url=new URL('https://'+market.host+'/s');url.searchParams.set('k',q);
 return url.href; // ordinary search, no tag, no guarantee of item availability or compensation
}
export function currentPurchaseCountry({root=document.documentElement,storage=()=>localStorage}={}){
 const raw=root?.dataset?.purchaseCountry;if(countryCodes.includes(raw))return raw;
 try{const saved=storage()?.getItem(countryPreferenceKey);if(countryCodes.includes(saved))return saved;}catch{}
 return 'GLOBAL';
}
export function subscribePurchaseCountry(listener,{doc=document}={}){
 if(typeof listener!=='function')throw TypeError('listener');
 const onChange=e=>{
   const country=e.detail?.country;
   if(countryCodes.includes(country))listener(resolvePurchaseMarket(country));
 };
 doc.addEventListener('dc:purchase-market-change',onChange);
 return ()=>doc.removeEventListener('dc:purchase-market-change',onChange);
}
