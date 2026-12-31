// Internal test adapter only. Never pass request JSON as the trusted verdict or receipt.
// Only enable boards with a server-side scoring rule. No browser storage access.
const board='shiwake-line/60s/v1';
export async function recordBest(db,subject,entry,{verdict,receivedMs}){
  if(!entry||Object.keys(entry).length!==2||entry.board!==board||
     !Number.isSafeInteger(entry.score)||entry.score<=0||entry.score%100!==0||
     !Number.isSafeInteger(receivedMs)||receivedMs<=0||verdict==='invalid')return 'invalid';
  if(verdict!=='verified')return 'hold';
  const result=await db.prepare(`INSERT INTO dc_best(board,subject,score,received_ms)
    SELECT ?,a.subject,?,? FROM dc_account a JOIN dc_profile p USING(subject)
    WHERE a.subject=? AND a.state='active' AND a.closed_at IS NULL AND a.until_at<=unixepoch()
      AND json_extract(p.details,'$.name')<>''
    ON CONFLICT(board,subject) DO UPDATE SET score=excluded.score,received_ms=excluded.received_ms
    WHERE excluded.score>dc_best.score OR
     (excluded.score=dc_best.score AND excluded.received_ms<dc_best.received_ms)
    RETURNING score`).bind(board,entry.score,receivedMs,subject).first();
  return result?'updated':'unchanged';
}
export async function top(db,key){
  if(key!==board)return [];
  const rows=await db.prepare(`SELECT rank() OVER(ORDER BY score DESC) AS place,
    json_extract(p.details,'$.name') AS name,score FROM dc_best b
    JOIN dc_account a USING(subject) JOIN dc_profile p USING(subject)
    WHERE board=? AND a.state='active' AND a.closed_at IS NULL AND a.until_at<=unixepoch()
      AND json_extract(p.details,'$.name')<>''
    ORDER BY score DESC,received_ms ASC,b.subject ASC LIMIT 100`).bind(key).all();
  return rows.results.map(({place,name,score})=>({place,name,score}));
}
