import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {database} from './sqlite-test.mjs';
import {recordBest,top} from './leaderboard.mjs';
const db=database(':memory:',false),sql=db.db;
after(()=>sql.close());
for(const f of ['schema','leaderboard'])sql.exec(readFileSync(new URL('./pilot/'+f+'.sql',import.meta.url),'utf8'));
for(const [i,id] of ['A','B','C'].entries()){
 sql.prepare("INSERT INTO dc_number VALUES(?,printf('%010X',?),'regular',?,?,'test')").run(i+16,i+16,id,id);
 sql.prepare('INSERT INTO dc_identity VALUES(?,?,1)').run(id,id);
 sql.prepare('INSERT INTO dc_profile(subject,details) VALUES(?,?)').run(id,JSON.stringify({name:id+id}));
}
const board='shiwake-line/60s/v1';
const put=(id,score,receivedMs,verdict='verified')=>recordBest(db,id,{board,score},{verdict,receivedMs});
test('same rank, earlier submission first, no private fields',async()=>{
 await put('A',18400,200);await put('B',18400,100);await put('C',17600,50);
 assert.deepEqual(await top(db,board),[{place:1,name:'BB',score:18400},{place:1,name:'AA',score:18400},{place:3,name:'CC',score:17600}]);
});
test('no history or replacement on repeated, lower, impossible or disputed results',async()=>{
 for(const n of [18400,100])assert.equal(await put('B',n,300),'unchanged');
 for(const n of [0,-100,18450,Infinity,2**54,1.1,'100'])assert.equal(await put('B',n,300),'invalid');
 assert.equal(await put('B',90000,300,'suspect'),'hold');
 assert.equal(await put('B',90000,300,null),'hold');
 assert.equal(await recordBest(db,'B',{board,score:20000,save:{}},{verdict:'verified',receivedMs:300}),'invalid');
 assert.equal(await recordBest(db,'B',{board:'practice',score:20000},{verdict:'verified',receivedMs:300}),'invalid');
 assert.equal((await top(db,board))[0].name,'BB');
 assert.equal(sql.prepare('SELECT count(*) n FROM dc_best').get().n,3);
});
test('review delay preserves original receipt and a higher score takes precedence',async()=>{
 await put('C',18400,80,'suspect');assert.equal((await top(db,board))[0].name,'BB');
 await put('C',18400,80);assert.equal((await top(db,board))[0].name,'CC');
 await put('A',20000,400);await put('A',18400,40);
 assert.equal((await top(db,board))[0].score,20000);
});
test('suspension and closure exclude records before ranking',async()=>{
 sql.exec("UPDATE dc_account SET closed_at=1 WHERE subject='A'; UPDATE dc_account SET until_at=unixepoch()+1000 WHERE subject='C'");
 assert.equal(await put('A',50000,500),'unchanged');
 assert.deepEqual(await top(db,board),[{place:1,name:'BB',score:18400}]);
});
