import {test} from 'node:test';import assert from 'node:assert/strict';
import {createMemberCountrySync,countryCodes,countryPreferenceKey} from '../assets/js/member-country-sync.mjs';
import {countries} from '../.github/workers/denkicontrol-members/release/v39-assets/country-preference.mjs';
const ready=(country,canSave=true)=>({state:'ready',country,scopeTag:'a'.repeat(64),canSave});
const make=responses=>{const sent=[],notices=[],map=new Map([[countryPreferenceKey,'US']]);const sync=createMemberCountrySync({origin:'https://denkicontrol.com',fetcher:async(u,i)=>{sent.push({u,headers:i.headers,credentials:i.credentials,body:JSON.parse(i.body)});const r=responses.shift();assert(r);return new Response(JSON.stringify(r.body),{status:r.status})},storage:()=>({setItem:(k,v)=>map.set(k,v)}),notify:v=>notices.push(v)});return{sync,sent,map,notices}};
test('same 12-choice allowlist, no automatic reads or saved country override for anonymous/unselected',async()=>{
 assert.deepEqual(countryCodes,countries.map(x=>x[0]));
 const h=make([{status:401,body:{error:'login'}},{status:200,body:ready(null)}]);
 assert.equal((await h.sync.read(false)).state,'cancelled');assert.equal(h.sent.length,0);
 assert.equal((await h.sync.read(true)).state,'signed-out');assert.equal(h.map.get(countryPreferenceKey),'US');
 const account=await h.sync.read(true);assert.equal(account.country,null);
 assert.equal(h.sync.apply({view:account,confirmed:true}).state,'unselected');assert.equal(h.map.get(countryPreferenceKey),'US');assert.equal(h.notices.length,0);
});
test('read and save require explicit confirmation, recent auth and opaque expected state; local storage only on explicit apply',async()=>{
 const h=make([{status:200,body:ready('JP')},{status:409,body:{error:'changed'}},{status:403,body:{error:'access'}},{status:200,body:ready('CA')}]);
 const view=await h.sync.read(true);assert.equal(h.map.get(countryPreferenceKey),'US');
 assert.equal((await h.sync.save({view,country:'CA',confirmed:false})).state,'cancelled');
 assert.equal((await h.sync.save({view:ready('JP',false),country:'CA',confirmed:true})).state,'reauth');assert.equal(h.sent.length,1);
 assert.equal((await h.sync.save({view,country:'CA',confirmed:true})).state,'changed');
 assert.equal((await h.sync.save({view,country:'CA',confirmed:true})).state,'reauth');
 const saved=await h.sync.save({view,country:'CA',confirmed:true});assert.equal(saved.country,'CA');assert.equal(h.map.get(countryPreferenceKey),'US');
 assert.deepEqual(h.sent[1].body,{op:'set',country:'CA',expectedCountry:'JP',scopeTag:'a'.repeat(64),confirmed:true});
 assert.equal(h.sent[1].headers['X-DC-Country'],'1');assert.equal(h.sent[1].credentials,'include');
 assert.equal(h.sync.apply({view:saved,confirmed:false}).state,'cancelled');assert.equal(h.map.get(countryPreferenceKey),'US');
 assert.equal(h.sync.apply({view:saved,confirmed:true}).state,'applied');assert.equal(h.map.get(countryPreferenceKey),'CA');assert.deepEqual(h.notices,[{country:'CA',persisted:true}]);
});
test('malformed response, invalid origin and blocked storage do not expose profile or trigger navigation',async()=>{
 const h=make([{status:200,body:{...ready('JP'),profile:{name:'unexpected'}}}]);assert.equal((await h.sync.read(true)).state,'unavailable');
 const other=createMemberCountrySync({origin:'https://other.denkicontrol.com',fetcher:()=>{assert.fail('network')}});assert.equal((await other.read(true)).state,'unavailable');
 const notices=[],blocked=createMemberCountrySync({origin:'https://denkicontrol.com',fetcher:()=>{},storage:()=>{throw Error('blocked')},notify:v=>notices.push(v)});
 assert.deepEqual(blocked.apply({view:ready('DE'),confirmed:true}),{state:'memory',country:'DE'});assert.deepEqual(notices,[{country:'DE',persisted:false}]);
});

test('legacy preference may be read but never newly applied or saved; prior country retained',async()=>{const h=make([{status:200,body:ready('IN')},{status:200,body:ready('JP')}]);const old=await h.sync.read(true);assert.equal(old.country,'IN');assert.equal(h.sync.apply({view:old,confirmed:true}).state,'unsupported');assert.equal(h.map.get(countryPreferenceKey),'US');assert.equal((await h.sync.save({view:old,country:'IN',confirmed:true})).state,'unavailable');assert.equal(h.sent.length,1);assert.equal((await h.sync.save({view:old,country:'JP',confirmed:true})).country,'JP');assert.equal(h.sent[1].body.expectedCountry,'IN');});
