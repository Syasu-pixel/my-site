import {test} from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import worker from '../worker.mjs';
import {database,fixture} from '../sqlite-test.mjs';

import {managementAssets} from './management-assets.mjs';
const input=process.env.DC_TRIAL_FIXTURES==='1'?JSON.parse(readFileSync(new URL('../snapshot/dashboard.json',import.meta.url),'utf8')):
 ['members.html','members.mjs','admin-shell.css','members.css'].map(name=>execFileSync('git',['show','f4eb4bb716557507cc0d24db45a54c081dc518ed:admin/'+name],{cwd:new URL('.',import.meta.url),encoding:'utf8'}));
const source=managementAssets(...input)['members.mjs'];
test('dashboard decisions reach isolated worker, update queue, revoke sessions and leave receipts',async t=>{
 const owners=database(),db=database(':memory:',false),original=globalThis.fetch;
 t.after(()=>{owners.db.close();db.db.close();globalThis.fetch=original});
 db.db.exec(readFileSync(new URL('schema.sql',import.meta.url),'utf8'));
 const id='00000000-1111-2222-3333-444444444444';
 const env={...fixture(owners),ADMIN_TARGET:'invitation',PILOT_MEMBERS:db,ADMIN_READ_ENABLED:'1',ADMIN_WRITE_ENABLED:'1',ADMIN_USER_ID:id,ADMIN_PUBLISHABLE_KEY:'sb_publishable_test'};
 const photo=Buffer.alloc(65536,77).toString('base64');
 db.db.exec(`INSERT INTO dc_number VALUES(16,'0000000010','regular','test','key','test');
 INSERT INTO dc_identity VALUES('test','key',1);
 INSERT INTO dc_session VALUES('session','scope','test',1,1,2100000000);
 INSERT INTO dc_profile VALUES('test',1,NULL,'{"name":"Player","photo":"${photo}"}');
 INSERT INTO dc_review(subject,kind,note,opened) VALUES('test','通報','review',1);
 INSERT INTO dc_number VALUES(17,'0000000011','regular','closed','hidden','test');
 UPDATE dc_account SET closed_at=1 WHERE subject='closed';
 INSERT INTO dc_review(subject,kind,note,opened) VALUES('closed','通報','hidden',1);`);
 let allowed=true;
 globalThis.fetch=async url=>{
  if(url.endsWith('/rest/v1/rpc/dc_comment_d1_operator_self'))return Response.json(allowed);
  assert.equal(new URL(url).pathname,'/auth/v1/user');
  return Response.json({id,role:'authenticated',is_anonymous:false});
 };
 const nodes={},node=k=>nodes[k]??={value:'',dataset:{},replaceChildren(){this.innerHTML=''},showModal(){this.open=true},close(){this.open=false},
  querySelectorAll(){return this.innerHTML?.includes('data-photo="1"')?[{dataset:{photo:'1'},getContext:()=>({putImageData(img){nodes.pixel=img.data[0]}})}]:[]}};
 const location={origin:'https://denkicontrol.com',hostname:'denkicontrol.com'};
 const auth={getSession:async()=>({data:{session:{user:{id},access_token:'fake-fake-fake-fake'}}}),onAuthStateChange(){}};
 const ctx={location,console,AbortSignal,atob,ImageData:class{constructor(data){this.data=data}},
  document:{getElementById:k=>k==='filter'?null:node(k)},
  window:{addEventListener(){},supabase:{createClient:()=>({auth})}},
  fetch:async(url,opts)=>{
    assert.equal(new URL(url).pathname,'/admin/members');
    const res=await worker.fetch(new Request(env.MEMBER_ORIGIN+'/admin/members',{method:opts.method,body:opts.body,headers:{...opts.headers,Origin:location.origin}}),env,{});
    assert.equal(res.status,allowed?200:403);return res;
  }};
 runInNewContext(source.replace(/refresh\(\);\s*$/,'globalThis.started=refresh();').replace('submitDecision({version','globalThis.done=submitDecision({version')+'\nglobalThis.state=()=>data;',ctx);
 await ctx.started;
 assert.equal(ctx.state()?.pending,2,node('notice').textContent);
 const click=(dataset,textContent)=>node('board').onclick({target:{closest:()=>({dataset,textContent})}});
 click({view:'2'});assert.equal(nodes.pixel,77);
 assert.doesNotMatch(node('panel').innerHTML,/hidden/);
 async function decide(ticket,label){
  click({case:String(ticket)},label);
  assert.equal(node('confirm').open,true);
  node('confirm').returnValue='apply';node('reason').value='test decision';
  node('confirm').onclose();await ctx.done;
 }
 // Revoke access after opening a decision but before the operator confirms.
 allowed=false;
 await decide(1,'承認');
 assert.equal(ctx.state(),null);
 assert.equal(node('reason').value,'');
 assert.equal(node('question').textContent,'');
 assert.equal(node('detail').textContent,'');
 assert.equal(node('board').hidden,true);
 assert.equal(db.db.prepare('SELECT count(*) n FROM dc_picture').get().n,0);
 allowed=true;
 await node('refresh').onclick();
 assert.equal(ctx.state().pending,2);
 await decide(1,'承認');
 assert.equal(ctx.state().pending,1);
 assert.equal(db.db.prepare('SELECT photo FROM dc_picture').get().photo,photo);
 await decide(2,'7日間停止');
 assert.equal(ctx.state().pending,0);
 assert.equal(ctx.state().log.length,2);
 assert.equal(db.db.prepare('SELECT count(*) n FROM dc_session').get().n,0);
 assert.equal(ctx.state().people[0].status,'停止中');
 allowed=false;
 await node('refresh').onclick();
 assert.equal(ctx.state(),null);
 assert.equal(node('scores').hidden,true);
 assert.equal(node('board').hidden,true);
 assert.equal(node('panel').innerHTML,'');
 assert.equal(db.db.prepare('SELECT opened FROM dc_gate').get().opened,0);
});
