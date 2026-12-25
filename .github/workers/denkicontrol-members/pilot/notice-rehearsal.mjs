// Offline only. Attach to isolated SQLite fixtures, never a remote D1 binding.
// No recipient address or member identifiers are written to the event queue.
import {randomUUID} from 'node:crypto';
export function attachNotices(db,lang){
 if(!['ja','en'].includes(lang)||db.prepare('PRAGMA database_list').all().some(x=>x.file))
  throw Error('use an in-memory test database');
 db.exec(`CREATE TEMP TABLE notice_queue(seq INTEGER PRIMARY KEY AUTOINCREMENT,kind TEXT NOT NULL,deadline INTEGER);
 CREATE TEMP TRIGGER record_request AFTER UPDATE OF closed_at ON main.dc_account
 WHEN OLD.closed_at IS NULL AND NEW.closed_at IS NOT NULL BEGIN
 INSERT INTO notice_queue(kind,deadline) VALUES('requested',NEW.closed_at+2592000); END;
 CREATE TEMP TRIGGER record_cancel AFTER UPDATE OF closed_at ON main.dc_account
 WHEN OLD.closed_at IS NOT NULL AND NEW.closed_at IS NULL BEGIN
 INSERT INTO notice_queue(kind) VALUES('cancelled'); END;
 CREATE TEMP TRIGGER record_purge AFTER DELETE ON main.dc_account
 WHEN OLD.closed_at IS NOT NULL BEGIN
 INSERT INTO notice_queue(kind) VALUES('purged'); END;`);
 const id=randomUUID(),english=lang==='en';
 const labels=english?{
  requested:'We received your account closure request. Cancel before ',
  cancelled:'Your account closure request was cancelled.',
  purged:'Your account was closed. Game progress in your browser was not deleted.'
 }:{
  requested:'退会申請を受け付けました。取消期限は次のとおりです。 ',
  cancelled:'退会申請を取り消しました。',
  purged:'退会処理が完了しました。ブラウザ内のゲーム記録は残ります。'
 };
 let busy=false;
 return async function drain(testSink){
  if(busy || db.isTransaction)return false;
  busy=true;
  try{return await deliver(testSink)}
  finally{busy=false}
 };
 async function deliver(testSink){
  for(const row of db.prepare('SELECT * FROM notice_queue ORDER BY seq').all()){
   const date=row.deadline?new Date(row.deadline*1000).toISOString():'';
   const ack=await testSink({id:id+'-'+row.seq,kind:row.kind,text:labels[row.kind]+date});
   if(ack!==true)return false;
   db.prepare('DELETE FROM notice_queue WHERE seq=?').run(row.seq);
  }
  return !db.prepare('SELECT 1 FROM notice_queue LIMIT 1').get();
 };
}
