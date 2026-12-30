import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {database} from './sqlite-test.mjs';
import {appearance,collectAppearance} from './appearance-service.mjs';
import {fixtureImage as image} from './appearance-test-fixture.mjs';
function setup(){
 const db=database(':memory:',false);
 for(const p of ['pilot/schema.sql','appearance-schema.sql']) db.db.exec(readFileSync(new URL(p,import.meta.url),'utf8'));
 let now=2000000000;
 for(const [i,s] of ['a','b'].entries()){
  db.prepare('INSERT INTO dc_number(ordinal,code,kind,subject,mail_key,terms) VALUES(?,?,?,?,?,?)').bind(16+i,(16+i).toString(16).toUpperCase().padStart(10,'0'),'regular',s,'m-'+s,'test').run();
  db.prepare('INSERT INTO dc_identity VALUES(?,?,?)').bind(s,'m-'+s,now).run();
 }
 for(const [k,s] of [['first','a'],['second','a'],['other','b']])db.prepare('INSERT INTO dc_session VALUES(?,?,?,?,?,?)').bind(k,'scope-'+k,s,now,1,now+10000).run();
 const items=new Map();let fail=false;
 const bucket={put:async(k,v)=>{if(fail)throw Error('disk');items.set(k,v.slice())},get:async(k)=>{const v=items.get(k);return v?{size:v.length,arrayBuffer:async()=>v.buffer}:null},delete:async(k)=>items.delete(k)};
 const env={MEMBERS:db,MEMBER_APPEARANCE_ENABLED:'1',MEMBER_APPEARANCE_GC_ENABLED:'1',MEMBER_APPEARANCE_BUCKET:bucket};
 const call=(k,s,route,d={})=>appearance({db,now,sessionKey:k,stmt:(sql,...a)=>db.prepare(sql).bind(...a),throttle:async()=>{}},{subject:s,scope:'scope-'+k},route,{scope:'scope-'+k,...d},env);
 return {db,items,env,call,fail:()=>fail=true,now};
}
test('cross-session restore, stale rejection, privacy and denial',async()=>{
 const {call,items,db}=setup();
 assert.deepEqual(await call('first','a','/appearance'),{revision:0,cover:'panel',background:'plain'});
 await call('first','a','/appearance-save',{revision:0,cover:image,background:'teal'});
 assert.equal(items.size,1);
 assert.deepEqual(await call('second','a','/appearance'),{revision:1,cover:image,background:'teal'});
 assert.deepEqual(await call('other','b','/appearance'),{revision:0,cover:'panel',background:'plain'});
 await assert.rejects(call('other','a','/appearance'));
 await assert.rejects(call('first','a','/appearance-save',{revision:0,cover:'panel',background:'plain'}));
 db.prepare("DELETE FROM dc_session WHERE session_key='first'").run();
 await assert.rejects(call('first','a','/appearance'));
});
test('failed upload and invalid media preserve prior saved image',async()=>{
 const {call,items,fail}=setup();
 await call('first','a','/appearance-save',{revision:0,cover:image,background:'teal'});
 await assert.rejects(call('first','a','/appearance-save',{revision:1,cover:'not-image',background:'plain'}));
 fail();
 await assert.rejects(call('first','a','/appearance-save',{revision:1,cover:image,background:'plain'}));
 assert.deepEqual(await call('second','a','/appearance'),{revision:1,cover:image,background:'teal'});
 assert.equal(items.size,1);
});
test('replacement and delayed GC never remove current image',async()=>{
 const {call,items,db,env,now}=setup();
 await call('first','a','/appearance-save',{revision:0,cover:image,background:'teal'});
 const old=[...items.keys()][0];
 await call('first','a','/appearance-save',{revision:1,cover:'panel',background:image});
 const current=[...items.keys()].find(x=>x!==old);
 assert.equal(items.size,2);
 await collectAppearance(env,now+2);
 assert.equal(items.size,2);
 await collectAppearance(env,now+86401);
 assert.equal(items.size,1);assert.ok(items.has(current));
 assert.equal((await call('second','a','/appearance')).background,image);
});
