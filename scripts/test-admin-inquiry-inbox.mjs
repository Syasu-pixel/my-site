import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const bytes=await readFile(new URL('../.github/workers/gxworks2-support-api/worker.js',import.meta.url));
const {default:worker}=await import('data:text/javascript;base64,'+bytes.toString('base64'));
const origin='https://denkicontrol.com';
const id='WEB-20261207-A1B2C3D4';
const makeId=n=>'WEB-20261206-'+n.toString(16).padStart(8,'0').toUpperCase();
const token='sample.'+Buffer.from(JSON.stringify({email:'admin@example.invalid'})).toString('base64url')+'.sample';
let queries=[],oldSchema=false,preference=1,sendMode='ok',calls=[];
const env={INQUIRY_REPLY_ENABLED:'true',RESEND_API_KEY:'synthetic-only',DB:{prepare(sql){
 queries.push(sql);
 assert.match(sql,/^SELECT /);
 assert.doesNotMatch(sql,/SELECT \*/);
 assert.match(sql,/source='general'/);
 if(sql.includes('LIMIT 101'))return {all:async()=>({results:Array.from({length:101},(_,i)=>({case_number:makeId(i),category:'一般',accepted_at:'2026-12-06T05:00:00Z'}))})};
 assert.match(sql,/WHERE case_number=\?1/);
 if(oldSchema&&(/summary,reply_wanted|customer_email,reply_wanted/).test(sql))throw new Error('D1_ERROR: no such column: reply_wanted');
 return {bind:key=>({first:async()=>key===id?{case_number:id,category:'記事について',accepted_at:'2026-12-07T05:00:00Z',summary:'Fixture only',customer_email:'reader+case@example.invalid',reply_wanted:oldSchema?null:preference}:null})};
}}};
const real=globalThis.fetch;
globalThis.fetch=async(url,opts)=>{
 if(url==='https://api.resend.com/emails'){
  calls.push({payload:JSON.parse(opts.body),key:opts.headers['Idempotency-Key']});
  if(sendMode==='err')throw new Error('synthetic network fault');
  if(sendMode==='unconfirmed')return new Response('{}',{status:200});
  if(sendMode==='rejected')return new Response('{}',{status:422});
  return new Response('{"id":"synthetic-receipt"}',{status:200});
 }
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
 assert.equal((await (await req('/admin/inquiries/'+id)).json()).reply_enabled,false);
 oldSchema=true; const previous=await req('/admin/inquiries/'+id); assert.equal(previous.status,200); assert.equal((await previous.json()).inquiry.reply_wanted,null); oldSchema=false;
 assert.equal((await req('/admin/inquiries/'+makeId(99))).status,404);
 assert.equal((await req('/admin/inquiries/GXW-20261207-QA')).status,404);
 assert.equal((await req('/admin/inquiries/'+id,token,'POST')).status,405);
 assert.equal(queries.length,6);
 assert.equal((await req('/admin/inquiries/'+id+'/reply',token,'POST')).status,405);
 const preview=await worker.fetch(new Request('https://worker.example/admin/inquiries',{headers:{Origin:'https://pr.denkicontrol-preview.pages.dev',Authorization:'Bearer '+token}}),env);
 assert.equal(preview.status,403); assert.equal(queries.length,6);
 assert.equal(calls.length,0);
 console.log('Authenticated read-only general inquiries: private fields minimized, no writes or mail.');
}finally{globalThis.fetch=real;}
