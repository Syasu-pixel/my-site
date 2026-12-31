import {inspect} from './evidence.mjs';
// Caller must authenticate the operator before invoking this handler.
export async function scoreReview(req,db,headers,actor,digest=null){
 const fail=status=>Response.json({error:'restricted'},{status,headers});
const time=Date.now();
    const ok=data=>Response.json(data,{headers});
    if(req.method==='GET'){
     const rows=await db.prepare(`SELECT id,board,score,received_ms,reason,n.code,count(*) OVER() AS total
      FROM dc_proof r JOIN dc_number n USING(subject) JOIN dc_account a USING(subject)
      WHERE r.state='pending' AND r.board IN ('shiwake-line/60s/v1','shiwake-line/60s/v2') AND expires_ms>? AND a.closed_at IS NULL
      ORDER BY received_ms,id LIMIT 20`).bind(time).all();
     return ok({items:rows.results});
    }
    if(req.method!=='POST')return fail(405);
    if(!req.body||Number(req.headers.get('Content-Length'))>2048)return fail(400);
    const raw=await req.text();if(raw.length>2048)return fail(400);
    let input;try{input=JSON.parse(raw)}catch{return fail(400)}
    if(!input||typeof input.id!=='string')return fail(400);
    const item=await inspect(db,input.id,time);
    if(!item||item.state!=='pending'||!['shiwake-line/60s/v1','shiwake-line/60s/v2'].includes(item.board))return fail(409);
    if(input.action==='inspect')return ok(item);
    const approve=input.action==='approve',reason=input.reason?.trim?.();
    if((!approve&&input.action!=='reject')||!reason||reason.length>140)return fail(400);
    if((approve&&!item.consistent)||input.score!==item.score||input.code!==item.code||input.received!==item.received_ms)return fail(409);
    const nonce=crypto.randomUUID();
    const [,updated]=await db.batch([
     db.prepare(`INSERT INTO dc_audit(stamp,actor,number,action,reason,nonce)
       SELECT unixepoch(),?,n.code,?,?,? FROM dc_proof r JOIN dc_number n USING(subject)
       JOIN dc_account a USING(subject) JOIN dc_profile p USING(subject)
       WHERE r.id=? AND r.state='pending' AND r.expires_ms>? AND r.score=? AND n.code=? AND r.received_ms=?
       AND a.closed_at IS NULL AND a.state='active' AND a.until_at<=unixepoch() AND json_extract(p.details,'$.name')<>''
       ${digest?'AND EXISTS(SELECT 1 FROM dc_pilot_operator WHERE digest=? AND expires>unixepoch())':''}`)
      .bind(actor,approve?'記録承認':'記録却下','仕分け名人 '+item.score+'点 '+item.id+' '+reason,nonce,item.id,time,item.score,item.code,item.received_ms,...(digest?[digest]:[])),
     db.prepare(`UPDATE dc_proof SET state=?,decided_ms=?,expires_ms=? WHERE id=? AND state='pending'
       AND EXISTS(SELECT 1 FROM dc_audit WHERE nonce=?) RETURNING id`)
       .bind(approve?'approved':'rejected',time,time+180*86400000,item.id,nonce)
    ]);
    return updated.results.length?ok({ok:true}):fail(409);
   }
