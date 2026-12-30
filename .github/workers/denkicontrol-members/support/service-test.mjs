import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {database} from '../sqlite-test.mjs';
import {memberSupport,operatorSupport} from './service.mjs';
test('private conversation, reply, unread, resolve, block, stale, and disable',async()=>{
 const now=Math.floor(Date.now()/1000),db=database(':memory:',false);
 for(const p of ['../pilot/schema.sql','schema.sql'])db.db.exec(readFileSync(new URL(p,import.meta.url),'utf8'));
 for(const [i,s] of ['a','b'].entries()){
  db.prepare('INSERT INTO dc_number VALUES(?,?,?,?,?,?)').bind(16+i,(16+i).toString(16).toUpperCase().padStart(10,'0'),'regular',s,s,'test').run();
  db.prepare('INSERT INTO dc_identity VALUES(?,?,?)').bind(s,s,now).run();
  db.prepare('INSERT INTO dc_session VALUES(?,?,?,?,?,?)').bind('session-'+s,'scope-'+s,s,now,1,now+600).run();
 }
 const env={MEMBERS:db,MEMBER_SUPPORT_ENABLED:'1',ADMIN_SUPPORT_WRITE_ENABLED:'1'};
 const member=(s,route,data={},k=s)=>memberSupport({db,now,sessionKey:'session-'+k,stmt:(sql,...a)=>db.prepare(sql).bind(...a),throttle:async()=>{}},{subject:s,scope:'scope-'+s},route,{scope:'scope-'+s,...data},env);
 const admin=async(d,url='https://test.invalid/admin/members/support')=>(await operatorSupport(new Request(url,d?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)}:{}),env,new Headers(),r=>r.json())).json();
 const sent=await member('a','/support-send',{body:'Question'});
 assert.equal(sent.messages.length,1);assert.equal(sent.messages[0].body,'Question');
 assert.equal((await member('b','/support',{before:null})).messages.length,0);
 await assert.rejects(member('a','/support',{before:null},'b'));
 assert.equal((await admin()).threads[0].unread,1);
 const reply=await admin({number:'0000000010',revision:sent.thread.revision,action:'reply',body:'Answer'});
 assert.equal(reply.messages[1].sender,'operator');
 const read=await admin({number:'0000000010',revision:reply.thread.revision,action:'read',body:''});
 assert.equal((await admin()).threads[0].unread,0);
 const resolved=await admin({number:'0000000010',revision:read.thread.revision,action:'resolve',body:''});
 assert.equal(resolved.thread.status,'resolved');
 const reopened=await member('a','/support-send',{body:'Follow-up'});
 assert.equal(reopened.thread.status,'open');
 await assert.rejects(admin({number:'0000000010',revision:read.thread.revision,action:'block',body:''}));
 const blocked=await admin({number:'0000000010',revision:reopened.thread.revision,action:'block',body:''});
 assert.equal(blocked.thread.blocked,1);
 await assert.rejects(member('a','/support-send',{body:'No'}));
 env.ADMIN_SUPPORT_WRITE_ENABLED='0';await assert.rejects(admin({number:'0000000010',revision:blocked.thread.revision,action:'unblock',body:''}));
 env.MEMBER_SUPPORT_ENABLED='0';await assert.rejects(member('a','/support',{before:null}));
});
