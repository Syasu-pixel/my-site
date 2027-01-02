import assert from 'node:assert/strict';
import {purchaseMarketCodes,resolvePurchaseMarket,amazonSearchUrl,currentPurchaseCountry,subscribePurchaseCountry} from '../assets/js/country-purchase-market.mjs';
assert.equal(purchaseMarketCodes.length,12);
for(const code of purchaseMarketCodes){
 const market=resolvePurchaseMarket(code);
 if(code==='GLOBAL'){assert.equal(market.host,null);assert.equal(market.initialLanguage,'en');assert.equal(amazonSearchUrl(code,'Klein 34055'),null);continue;}
 const link=new URL(amazonSearchUrl(code,'Klein Tools 34055 & ferrule'));
 assert.equal(link.host,market.host);assert.equal(link.protocol,'https:');assert.equal(link.pathname,'/s');
 assert.equal(link.searchParams.get('k'),'Klein Tools 34055 & ferrule');
 assert.equal(link.searchParams.size,1);assert.equal(link.searchParams.has('tag'),false);
 assert.equal(market.initialLanguage,code==='JP'?'ja':'en');assert.equal(market.affiliate,false);
}
assert.equal(resolvePurchaseMarket('cn'),null);assert.equal(amazonSearchUrl('US',''),null);assert.equal(amazonSearchUrl('US','A\u0000B'),null);
assert.equal(currentPurchaseCountry({root:{dataset:{purchaseCountry:'IN'}},storage:()=>({getItem:()=> 'US'})}),'GLOBAL');
assert.equal(currentPurchaseCountry({root:{dataset:{}},storage:()=>({getItem:()=> 'JP'})}),'JP');
assert.equal(currentPurchaseCountry({root:{dataset:{}},storage:()=>{throw Error()}}),'GLOBAL');
const events=new Map(),list=[];let off=subscribePurchaseCountry(m=>list.push(m.country),{doc:{addEventListener:(k,f)=>events.set(k,f),removeEventListener:k=>events.delete(k)}});
events.get('dc:purchase-market-change')({detail:{country:'SE'}});events.get('dc:purchase-market-change')({detail:{country:'__proto__'}});assert.deepEqual(list,['SE']);off();assert.equal(events.size,0);
console.log('PASS 11 confirmed markets plus Other + safe ordinary search, unknown/unselected, no tag, selected-country priority, invalid event and unsubscribe.');

for(const country of ['IN','AU','MX','BR','SG','SA','BE','EG','TR','AE']){assert.equal(resolvePurchaseMarket(country),null);assert.equal(amazonSearchUrl(country,'Klein'),null)}
