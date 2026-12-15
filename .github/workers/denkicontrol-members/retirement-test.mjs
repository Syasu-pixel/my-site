import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {database,fixture} from './sqlite-test.mjs';
import {createWorker,retireDue} from './worker.mjs';
import {weekly,recoveryPreview} from './pilot-backup.mjs';
const now=1800000000, due=now-30*86400;
function setup(t){
 const db=database(':memory:',false);t.after(()=>db.db.close());
 for(const name of ['schema','leaderboard','evidence','game','volt'])db.db.exec(readFileSync(new URL('./pilot/'+name+'.sql',import.meta.url),'utf8'));
 const env=fixture(db);
 let bytes;
 Object.assign(env,{MODE:'invitation',PILOT_ORIGIN:env.MEMBER_ORIGIN,PILOT_RETIRE_ENABLED:'1',
  PILOT_BACKUP_ENABLED:'1',PILOT_BACKUP_KEY:'a'.repeat(64),PRIVATE_PILOT_BACKUPS:{
    put(id,data){bytes=data},get(){return {arrayBuffer:()=>bytes.buffer}}}});
 const sql=s=>db.db.exec(s),one=s=>db.db.prepare(s).get();
 const add=(n,id,mail)=>sql(`INSERT INTO dc_number VALUES(${n},printf('%010X',${n}),'regular','${id}','${mail}','test');
 INSERT INTO dc_identity VALUES('${id}','${mail}',1);
 INSERT INTO dc_profile VALUES('${id}',1,NULL,'{"name":"${id}","photo":"test"}');`);
 add(16,'keep','key1');add(17,'gone','key2');
 return {env,sql,one,add,archive:()=>recoveryPreview(env,bytes)};
}
test('30-day boundary, cascading retirement, clean re-registration and archived profiles',async t=>{
 const {env,sql,one,add,archive}=setup(t);
 assert.equal(await weekly(env,now),'verified');
 assert.equal((await archive()).profiles.length,2);
 sql(`UPDATE dc_account SET closed_at=${due} WHERE subject='gone';
 INSERT INTO dc_session VALUES('s','scope','gone',1,1,2000000000);
 INSERT INTO dc_best VALUES('test-board','gone',500,1000);
 INSERT INTO dc_line_run VALUES('gone','scope','ticket',42,1000);
 INSERT INTO dc_volt_run VALUES('gone','scope','ticket2',42,1000,'test-board',0,1,0,0);
 INSERT INTO dc_challenge VALUES('req','key2','p',2000000000,0,NULL);
 INSERT INTO dc_save VALUES('gone','example',1,1,1,'{}');
 INSERT INTO dc_hold VALUES('alias','gone',2000000000);
 INSERT INTO dc_picture VALUES('gone','test');
 INSERT INTO dc_review(subject,kind,note,opened,reporter) VALUES('keep','通報','report',1,'gone');
 INSERT INTO dc_audit VALUES(1,1,'admin','0000000011','警告','note','nonce');
 INSERT INTO dc_proof VALUES('r','gone','test',42,1000,1,'[]','best','test',3000,NULL);`);
 assert.equal((await archive()).profiles.length,1);
 assert.equal(await retireDue(env,now-1),0);
 for(const table of ['best','line_run','volt_run'])assert.equal(one('SELECT count(*) n FROM dc_'+table).n,table==='best'?2:1,table);
 assert.equal(await retireDue(env,now),1);
 assert.equal(await retireDue(env,now),0);
 for(const table of ['session','challenge','save','hold','picture','proof','best','line_run','volt_run'])
   assert.equal(one('SELECT count(*) n FROM dc_'+table).n,0,table);
 for(const table of ['account','profile','identity','review']){
   assert.equal(one('SELECT count(*) n FROM dc_'+table).n,1,table);
   assert.equal(one('SELECT subject FROM dc_'+table).subject,'keep');
 }
 assert.equal(one('SELECT reason FROM dc_audit').reason,'[removed]');
 assert.equal(one('SELECT mail_key FROM dc_number WHERE ordinal=17').mail_key,null);
 add(one('SELECT max(ordinal)+1 n FROM dc_number').n,'new','key2');
 assert.equal(one("SELECT code FROM dc_number WHERE mail_key='key2'").code,'0000000012');
 assert.deepEqual((await archive()).profiles.map(p=>p.code),['0000000010']);
 assert.equal(one('PRAGMA foreign_key_check'),undefined);
});
test('cancellation, disabled jobs, owner mode and incomplete schemas cannot retire members',async t=>{
 const {env,sql,one}=setup(t);
 sql('UPDATE dc_account SET closed_at='+due);
 assert.equal(await retireDue({...env,MODE:'owners'},now),0);
 assert.equal(await retireDue({...env,PILOT_RETIRE_ENABLED:'0'},now),0);
 sql("UPDATE dc_account SET closed_at=NULL WHERE subject='keep'");
 sql("CREATE TRIGGER fail_retire BEFORE DELETE ON dc_identity BEGIN SELECT RAISE(ABORT,'stop'); END;");
 await assert.rejects(retireDue(env,now),/stop/);
 assert.equal(one('SELECT count(*) n FROM dc_profile').n,2);
 sql('DROP TRIGGER fail_retire; DROP TRIGGER dc_retire_regular');
 assert.equal(await retireDue(env,now),0);
 assert.equal(one('SELECT count(*) n FROM dc_account').n,2);
});

test('scheduled run skips cancelled and not-yet-due accounts and drains the backlog in batches',async t=>{
 const {env,sql,one,add}=setup(t);
 env.PILOT_BACKUP_ENABLED='0';
 for(let n=18;n<39;n++)add(n,'user'+n,'key'+n);
 sql(`UPDATE dc_account SET closed_at=${due};
 UPDATE dc_account SET closed_at=NULL WHERE subject='keep';
 UPDATE dc_account SET closed_at=${due+1} WHERE subject='gone';`);
 const clock=Date.now;t.after(()=>Date.now=clock);Date.now=()=>now*1000;
 const job=createWorker();
 for(const expected of [3,2,2]){
  await job.scheduled({},env);
  assert.equal(one('SELECT count(*) n FROM dc_identity').n,expected);
 }
 assert.equal(one("SELECT count(*) n FROM dc_profile WHERE subject IN ('keep','gone')").n,2);
});
