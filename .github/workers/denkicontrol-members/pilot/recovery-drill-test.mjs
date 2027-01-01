import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {database} from '../sqlite-test.mjs';
import {weekly,latestRecovery} from '../pilot-backup.mjs';
import {drill} from './recovery-drill.mjs';
test('restore from bucket to isolated SQLite keeps current edits and excludes closed accounts',async t=>{
 const db=database(':memory:',false),sql=db.db,objects=new Map(),now=1800000000;
 t.after(()=>sql.close());
 sql.exec(readFileSync(new URL('schema.sql',import.meta.url),'utf8'));
 for(let n=16;n<=18;n++){
  const who='pilot'+n;
  sql.prepare("INSERT INTO dc_number VALUES(?,printf('%010X',?),'regular',?,?,'test')").run(n,n,who,who);
  sql.prepare('INSERT INTO dc_identity VALUES(?,?,1)').run(who,who);
  sql.prepare('INSERT INTO dc_profile(subject,details) VALUES(?,?)').run(who,JSON.stringify({name:who,photo:'private',holds:[],normalized:who,icon:'helmet',country:'IN',stars:['plc-basic'],favorites:['volt-rush'],earned:['shelf'],tiers:{shelf:1},badgeAt:{shelf:1799999000}}));
 }
 const env={MEMBERS:db,MODE:'invitation',PILOT_BACKUP_ENABLED:'1',PILOT_BACKUP_KEY:'a'.repeat(64),MEMBER_KEY:'b'.repeat(64),
 PRIVATE_PILOT_BACKUPS:{put:(k,v)=>objects.set(k,v),get:k=>{const v=objects.get(k);return v&&{size:v.length,arrayBuffer:()=>v.buffer}}}};
 assert.equal(await weekly(env,now),'verified');
 sql.exec(`UPDATE dc_profile SET details='{"name":"edited"}' WHERE subject='pilot16';
 UPDATE dc_account SET closed_at=1 WHERE subject IN ('pilot17','pilot18');
 DELETE FROM dc_account WHERE subject='pilot18'`);
 const copy=await latestRecovery(env,now+1);
 assert.deepEqual(copy.profiles.map(p=>p.code),['0000000010']);
 assert.deepEqual(JSON.parse(copy.profiles[0].details),{name:'pilot16',icon:'helmet',country:'IN',stars:['plc-basic'],favorites:['volt-rush'],earned:['shelf'],tiers:{shelf:1},badgeAt:{shelf:1799999000}});
 assert.deepEqual(await drill(env,now+1),{stamp:now,verified:1});
 assert.equal(sql.prepare("SELECT details FROM dc_profile WHERE subject='pilot16'").get().details,'{"name":"edited"}');
 assert.equal((await drill(env,now+91*86400-1)).verified,1);
 await assert.rejects(drill(env,now+91*86400));
 await assert.rejects(drill({...env,PILOT_BACKUP_KEY:'c'.repeat(64)},now));
 const [id,v]=[...objects][0];v[14]^=1;await assert.rejects(drill(env,now));
 objects.set(id,v.slice(1));await assert.rejects(drill(env,now),/length/);
 objects.clear();await assert.rejects(drill(env,now),/length/);
});

test('weekly receipt cannot mask missing, corrupted or undecryptable copies after restart',async t=>{
 const {mkdtempSync,readFileSync,writeFileSync,rmSync}=await import('node:fs');
 const {tmpdir}=await import('node:os'),{join}=await import('node:path');
 const dir=mkdtempSync(join(tmpdir(),'dc-synthetic-drill-'));
 let db=database(join(dir,'fixture.db'),false);
 t.after(()=>{db.db.close();rmSync(dir,{recursive:true,force:true})});
 db.db.exec(readFileSync(new URL('schema.sql',import.meta.url),'utf8'));
 db.db.exec(`INSERT INTO dc_number VALUES(16,'0000000010','regular','mock','test','test');
 INSERT INTO dc_identity VALUES('mock','test',1);
 INSERT INTO dc_profile(subject,details) VALUES('mock','{"name":"Trial","photo":"excluded","icon":"bolt","stars":[],"favorites":[],"software":{},"display":[],"earned":[]}');`);
 const when=1800000000,archive=join(dir,'mock.bin'),vault=join(dir,'test-only.key');
 writeFileSync(vault,crypto.getRandomValues(new Uint8Array(32)),{mode:0o600});
 const options=()=>({MEMBERS:db,MODE:'invitation',PILOT_BACKUP_ENABLED:'1',PILOT_BACKUP_KEY:readFileSync(vault).toString('hex'),
  PRIVATE_PILOT_BACKUPS:{
   put(k,v,opts){assert.equal(opts.onlyIf.etagDoesNotMatch,'*');writeFileSync(archive,v,{flag:'wx'})},
   get(){const data=readFileSync(archive);return {size:data.length,arrayBuffer:()=>Uint8Array.from(data).buffer}}
  }});
 await assert.rejects(weekly({...options(),PRIVATE_PILOT_BACKUPS:{put:()=>null}},when),/conflict/);
 assert.equal(await weekly(options(),when),'verified');
 // Open the existing test files in a fresh process. No secret in argv, logs or environment.
 const {execFileSync}=await import('node:child_process');
 const child=`
 import {readFileSync} from 'node:fs';
 import {join} from 'node:path';
 import {database} from '${new URL('../sqlite-test.mjs',import.meta.url).href}';
 import {drill} from '${new URL('./recovery-drill.mjs',import.meta.url).href}';
 const path=name=>join(process.argv[1],name);
 const db=database(path('fixture.db'),false);
 try{
  const env={MODE:'invitation',MEMBERS:db,PILOT_BACKUP_ENABLED:'1',
    PILOT_BACKUP_KEY:readFileSync(path('test-only.key')).toString('hex'),
    PRIVATE_PILOT_BACKUPS:{get(){const data=readFileSync(path('mock.bin'));return {size:data.length,arrayBuffer:()=>Uint8Array.from(data).buffer}}}};
  process.stdout.write(JSON.stringify(await drill(env,Number(process.argv[2]))));
 }finally{db.db.close()}
 `;
 const recover=()=>JSON.parse(execFileSync(process.execPath,['--input-type=module','-e',child,dir,String(when+86400)],{encoding:'utf8',stdio:['ignore','pipe','pipe']}));
 assert.deepEqual(recover(),{stamp:when,verified:1});
 db.db.close();db=database(join(dir,'fixture.db'),false);
 assert.equal(await weekly(options(),when+60),'fresh');
 assert.deepEqual(await drill(options(),when+86400),{stamp:when,verified:1});
 await assert.rejects(weekly({...options(),PILOT_BACKUP_KEY:'c'.repeat(64)},when+60));
 const bytes=readFileSync(archive);bytes[17]^=1;writeFileSync(archive,bytes);
 assert.throws(recover);
 await assert.rejects(weekly(options(),when+60));
 await assert.rejects(weekly({...options(),PRIVATE_PILOT_BACKUPS:{get:()=>null}},when+60),/length/);
 assert.equal(db.db.prepare('SELECT opened FROM dc_gate').get().opened,0);
});
