import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {inquiryReplyAddress} from '../admin/inquiries.mjs';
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
const draft={confirmedRecipient:'reader+case@example.invalid',issuedAt:Date.now(),key:'00000000-1234-4000-8000-000000000001',subject:'Re: ['+id+']',text:'Synthetic reply only.'};
const post=(data=draft,orig=origin,authorization=token)=>worker.fetch(new Request('https://worker.example/admin/inquiries/'+id+'/reply',{method:'POST',headers:{Origin:orig,...(authorization?{Authorization:'Bearer '+authorization}:{}),'Content-Type':'application/json'},body:JSON.stringify(data)}),env);
try{
 for(const authorization of ['','not-admin']){
  assert.equal((await req('/admin/inquiries',authorization)).status,401);
  assert.equal((await req('/admin/inquiries/'+id,authorization)).status,401);
 }
 assert.equal(queries.length,0);
 const list=await req('/admin/inquiries');assert.equal(list.status,200);assert.equal(list.headers.get('cache-control'),'no-store');
 const data=await list.json();assert.equal(data.hasMore,true);assert.equal(data.inquiries.length,100);assert.deepEqual(Object.keys(data.inquiries[0]).sort(),['accepted_at','case_number','category']);
 const detail=await req('/admin/inquiries/'+id);assert.equal(detail.status,200);assert.equal(detail.headers.get('cache-control'),'no-store');const receipt=(await detail.json()).inquiry;assert.equal(receipt.summary,'Fixture only');
 assert.equal(inquiryReplyAddress(receipt),'reader+case@example.invalid');
 for(const reply_wanted of [0,null,undefined])assert.equal(inquiryReplyAddress({...receipt,reply_wanted}),'');
 assert.equal(inquiryReplyAddress({...receipt,customer_email:'A name <reader@example.invalid>'}),'');
 oldSchema=true;const legacy=await req('/admin/inquiries/'+id);assert.equal(legacy.status,200);assert.equal(inquiryReplyAddress((await legacy.json()).inquiry),'');oldSchema=false;
 assert.equal((await req('/admin/inquiries/'+makeId(99))).status,404);
 assert.equal((await req('/admin/inquiries/GXW-20261207-QA')).status,404);
 assert.equal((await req('/admin/inquiries/'+id,token,'POST')).status,405);
 assert.equal(queries.length,5);
 assert.equal((await post(draft,origin,'')).status,401);
 assert.equal((await post(draft,'https://pr.denkicontrol-preview.pages.dev')).status,403);
 delete env.INQUIRY_REPLY_ENABLED;
 assert.equal((await post()).status,503);
 env.INQUIRY_REPLY_ENABLED='true';
 for(const p of [{from:'not-the-sender@example.invalid'},{to:'other@example.invalid'},{confirmedRecipient:'other@example.invalid'},{subject:'x\r\nCc: other@example.invalid'},{issuedAt:Date.now()-910000},{text:'x'.repeat(9000)}]){
  assert.ok([400,409].includes((await post({...draft,...p})).status));
 }
 for(const v of [0,null]){preference=v;assert.equal((await post()).status,409);}
 preference=1;oldSchema=true;assert.equal((await post()).status,409);oldSchema=false;
 assert.equal(calls.length,0);
 const accepted=await post();
 assert.equal(accepted.status,200);assert.equal(accepted.headers.get('cache-control'),'no-store');
 assert.deepEqual(calls[0],{key:'general-inquiry-reply/'+id+'/'+draft.key,payload:{from:'電気コントロール サポート <support@denkicontrol.com>',to:[draft.confirmedRecipient],reply_to:'support@denkicontrol.com',subject:draft.subject,text:draft.text}});
 sendMode='err';assert.equal((await (await post()).json()).code,'REPLY_UNCERTAIN');
 sendMode='unconfirmed';assert.equal((await (await post()).json()).code,'REPLY_UNCERTAIN');
 sendMode='rejected';assert.equal((await (await post()).json()).code,'REPLY_REJECTED');
 assert.ok(calls.every(x=>x.key===calls[0].key));
 console.log('Reply composer endpoint: fixed sender/recipient, explicit preference, enable gate, bounded request, fail closed and scoped retry key.');
 console.log('Read-only inquiry inbox: existing auth, 100-row cap, private projection, bound detail, no case writes.');
} finally {globalThis.fetch=real;}
