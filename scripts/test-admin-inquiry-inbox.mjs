import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {inquiryReplyHref} from '../admin/inquiries.mjs';
const bytes=await readFile(new URL('../.github/workers/gxworks2-support-api/worker.js',import.meta.url));
const {default:worker}=await import('data:text/javascript;base64,'+bytes.toString('base64'));
const origin='https://denkicontrol.com';
const id='WEB-20261207-A1B2C3D4';
const makeId=n=>'WEB-20261206-'+n.toString(16).padStart(8,'0').toUpperCase();
const token='sample.'+Buffer.from(JSON.stringify({email:'admin@example.invalid'})).toString('base64url')+'.sample';
let queries=[],oldSchema=false;
const env={DB:{prepare(sql){
 queries.push(sql);
 assert.match(sql,/^SELECT /);
 assert.doesNotMatch(sql,/SELECT \*/);
 assert.match(sql,/source='general'/);
 if(sql.includes('LIMIT 101'))return {all:async()=>({results:Array.from({length:101},(_,i)=>({case_number:makeId(i),category:'一般',accepted_at:'2026-12-06T05:00:00Z'}))})};
 assert.match(sql,/WHERE case_number=\?1/);
 if(oldSchema&&sql.includes('summary,reply_wanted'))throw new Error('D1_ERROR: no such column: reply_wanted');
 return {bind:key=>({first:async()=>key===id?{case_number:id,category:'記事について',accepted_at:'2026-12-07T05:00:00Z',summary:'Fixture only',customer_email:'reader+case@example.invalid',reply_wanted:oldSchema?null:1}:null})};
}}};
const real=globalThis.fetch;
globalThis.fetch=async(url,opts)=>{
 assert.match(url,/\/rpc\/admin_article_feedback_dashboard$/);
 return new Response('{}',{status:opts.headers.Authorization==='Bearer '+token?200:403});
};
const req=(path,t=token,method='GET')=>worker.fetch(new Request('https://worker.example'+path,{method,headers:{Origin:origin,...(t?{Authorization:'Bearer '+t}:{})}}),env);
try{
 for(const authorization of ['','not-admin']){
  assert.equal((await req('/admin/inquiries',authorization)).status,401);
  assert.equal((await req('/admin/inquiries/'+id,authorization)).status,401);
 }
 assert.equal(queries.length,0);
 const list=await req('/admin/inquiries');assert.equal(list.status,200);assert.equal(list.headers.get('cache-control'),'no-store');
 const data=await list.json();assert.equal(data.hasMore,true);assert.equal(data.inquiries.length,100);assert.deepEqual(Object.keys(data.inquiries[0]).sort(),['accepted_at','case_number','category']);
 const detail=await req('/admin/inquiries/'+id);assert.equal(detail.status,200);assert.equal(detail.headers.get('cache-control'),'no-store');const receipt=(await detail.json()).inquiry;assert.equal(receipt.summary,'Fixture only');
 assert.equal(inquiryReplyHref(receipt),'mailto:reader%2Bcase@example.invalid?subject=Re%3A%20%5BWEB-20261207-A1B2C3D4%5D');
 for(const reply_wanted of [0,null,undefined])assert.equal(inquiryReplyHref({...receipt,reply_wanted}),'');
 assert.equal(inquiryReplyHref({...receipt,customer_email:'A name <reader@example.invalid>'}),'');
 oldSchema=true;const legacy=await req('/admin/inquiries/'+id);assert.equal(legacy.status,200);assert.equal(inquiryReplyHref((await legacy.json()).inquiry),'');oldSchema=false;
 assert.equal((await req('/admin/inquiries/'+makeId(99))).status,404);
 assert.equal((await req('/admin/inquiries/GXW-20261207-QA')).status,404);
 assert.equal((await req('/admin/inquiries/'+id,token,'POST')).status,405);
 assert.equal(queries.length,5);
 console.log('Read-only inquiry inbox: existing auth, 100-row cap, private projection, bound detail, no case writes.');
} finally {globalThis.fetch=real;}
