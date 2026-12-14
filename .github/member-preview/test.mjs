// Offline SQLite adapter for D1 batch semantics. Uses synthetic identities only.
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {registry} from './registry.mjs';
const data=new DatabaseSync(':memory:');
data.exec('PRAGMA foreign_keys=ON;');
data.exec(readFileSync(new URL('./registry.sql',import.meta.url),'utf8'));
const db={
 prepare(q){return {bind(...args){
   const params=[];
   const stmt=data.prepare(q.replace(/\?(\d+)/g,(_,idx)=>{params.push(args[+idx-1]);return '?'}));
   return ()=>({results:stmt.all(...params)});
 }}},
 async batch(batch){
   data.exec('BEGIN IMMEDIATE');
   try{const rows=batch.map(step=>step());data.exec('COMMIT');return rows}
   catch(error){data.exec('ROLLBACK');throw error}
 }
};
const subject=n=>'internal_preview_user_'+n;
const member=n=>registry({db,verifiedPrincipal:async()=>({subject:subject(n),active:true,verified:true})});
const first=member(1), another=member(2);
for(const principal of [null,{active:true,subject:subject(1)},{verified:true,active:false,subject:subject(1)},{active:true,verified:true,subject:'FFFFFFFFFF'}]){
 const r=registry({db,verifiedPrincipal:async()=>principal});
 await assert.rejects(r.enroll(),/verified session/);
 await assert.rejects(r.mine(),/verified session/);
 await assert.rejects(r.setBadges({badges:[]}),/verified session/);
}
await assert.rejects(first.enroll(),/closed/);
const assign=data.prepare('UPDATE dc_number SET subject=? WHERE code=? AND subject IS NULL');
assign.run(subject('private'),'0000000000');
await assert.rejects(first.enroll(),/closed/);
assert.throws(()=>assign.run(subject('private'),'FFFFFFFFFF'));
assign.run(subject('official'),'FFFFFFFFFF');
assert.equal((await member('private').mine()).number,'0000000000');
assert.equal((await member('official').mine()).number,'FFFFFFFFFF');
assert.throws(()=>assign.run(subject(2),'0000000002'));
assert.equal(await first.enroll(),'0000000001');
assert.equal(await first.enroll(),'0000000001');
const ids=await Promise.all(Array.from({length:257},(_,i)=>member(i+1).enroll()));
assert.equal(new Set(ids).size,257);
for(let i=1;i<=ids.length;i++)assert.equal(ids[i-1],i.toString(16).toUpperCase().padStart(10,'0'));
assert.equal(data.prepare("SELECT count(*) AS n FROM dc_badge_award WHERE badge='founder'").get().n,15);
for(const [n,expected] of [[9,'09'],[10,'0A'],[15,'0F'],[16,'10'],[17,'11'],[31,'1F'],[32,'20'],[255,'FF'],[256,'100']]){
 assert.equal(ids[n-1],expected.padStart(10,'0'));
}
assert.equal(await member(16).enroll(),'0000000010');
assert.equal(await member(258).enroll(),'0000000102');
assert.equal((await member('official').enroll()),'FFFFFFFFFF');
assert.throws(()=>data.prepare("INSERT INTO dc_number VALUES(?,'regular',?,?)").run('0000000104',subject(259),260));
assert.throws(()=>data.prepare("INSERT INTO dc_number VALUES(?,'regular',?,?)").run('0000000105',subject(259),259));
await assert.rejects(db.batch([
 db.prepare("INSERT INTO dc_number VALUES('0000000103','regular',?1,259)").bind(subject(259)),
 db.prepare("DELETE FROM dc_number WHERE subject=?1").bind(subject(259))
]));
assert.equal(await member(259).enroll(),'0000000103');
assert.equal(data.prepare("SELECT printf('%010X',0xFFFFFFFFFE) AS code").get().code,'FFFFFFFFFE');
console.log('OK: 1..259, F → 10, 1F → 20, FF → 100, retries and rollback.');
assert.throws(()=>data.exec("DELETE FROM dc_number WHERE code='0000000000'"));
assert.throws(()=>data.exec("UPDATE dc_number SET code='C123456789' WHERE code='0000000002'"));
assert.throws(()=>data.exec("INSERT OR REPLACE INTO dc_number VALUES('0000000000','personal','internal_preview_user_1',NULL)"));
assert.throws(()=>data.exec("INSERT OR REPLACE INTO dc_number VALUES('0000000104','regular','internal_preview_user_2',260)"));
for(const code of ['00000000000','0','000000000F','FFFFFFFFFF','abcde12345','GGGGGGGGGG']){
 assert.throws(()=>data.prepare("INSERT INTO dc_number VALUES(?,'regular',?,260)").run(code,subject('test')));
}
const award=data.prepare('INSERT INTO dc_badge_award VALUES(?,?)');
for(const b of ['shelf','watcher','factory'])award.run(subject(1),b);
assert.throws(()=>award.run(subject(16),'founder'));
await first.setBadges({badges:['founder','shelf','factory']});
for(const input of [{number:'0000000000',badges:[]},{subject:subject(2),badges:[]},{role:'official',badges:[]},{badges:['shelf','shelf']},{badges:['founder','shelf','factory','watcher']},{badges:['watcher','official']},{badges:['debut']}]){
 await assert.rejects(first.setBadges(input));
}
await assert.rejects(another.setBadges({badges:['factory']}));
assert.deepEqual(await first.mine(),{number:'0000000001',badges:['founder','shelf','factory']});
assert.deepEqual(await another.mine(),{number:'0000000002',badges:[]});
await first.setBadges({badges:[]});
assert.deepEqual((await first.mine()).badges,[]);
console.log('OK: both owners, closed enrollment, 15 founders, repeated calls, immutable numbers, ownership, ordered awards, rollback.');
// A synthetic server clock lets us test the exact 72-hour boundary.
let serverTime=1800000000;
data.function('unixepoch',()=>serverTime);
assert.equal((await first.saveDisplayName({name:'最初'})).nextChange,null);
assert.equal((await first.saveDisplayName({name:'ひろき'})).nextChange,1800259200);
assert.equal((await first.saveDisplayName({name:'ひろき'})).nextChange,1800259200);
await assert.rejects(first.saveDisplayName({name:'即変更'}));
await assert.rejects(first.saveDisplayName({name:'X',changed_at:1}));
await assert.rejects(first.saveDisplayName({name:'X',subject:subject(2)}));
await assert.rejects(first.saveDisplayName({name:'<img>'}));
await assert.rejects(member('guest').saveDisplayName({name:'未登録'}));
assert.equal((await another.saveDisplayName({name:'別人'})).nextChange,null);
serverTime+=259199;
await assert.rejects(first.saveDisplayName({name:'早い'}));
assert.throws(()=>data.prepare('INSERT OR REPLACE INTO dc_profile_name(subject,label) VALUES(?,?)').run(subject(1),'初期化'));
assert.throws(()=>data.prepare('DELETE FROM dc_profile_name WHERE subject=?').run(subject(1)));
serverTime++;
assert.equal((await first.saveDisplayName({name:'変更可'})).name,'変更可');
assert.equal((await first.mine()).number,'0000000001');
console.log('OK: profile scope, server clock, 72 hours and immutable member number.');
// Stand in for the last two slots without constructing a trillion records.
data.exec('DROP VIEW dc_next_regular; CREATE VIEW dc_next_regular AS SELECT coalesce(max(ordinal)+1,0xFFFFFFFFFE) AS n FROM dc_number WHERE ordinal>=0xFFFFFFFFFE');
assert.equal(await member('last').enroll(),'FFFFFFFFFE');
assert.equal(await member('last').enroll(),'FFFFFFFFFE');
await assert.rejects(member('overflow').enroll(),/exhausted/);
assert.equal((await member('official').mine()).number,'FFFFFFFFFF');
assert.equal((await member('private').mine()).number,'0000000000');
console.log('OK: last member, stop before official ID, no wraparound.');
data.close();
