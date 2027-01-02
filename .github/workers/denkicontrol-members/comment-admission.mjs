import {sign,verify,validAction,validName,actorRE,numberRE,pathRE,shaRE,uuid4} from './comment-protocol.mjs';
const fail=(status=503,reason='closed')=>{throw Object.assign(Error(reason),{status})};
const fp=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value)))),x=>x.toString(16).padStart(2,'0')).join('');
const live=`EXISTS(SELECT 1 FROM dc_session s JOIN dc_account a USING(subject) JOIN dc_profile p USING(subject) JOIN dc_number n USING(subject)
 WHERE s.session_key=? AND s.scope=? AND s.subject=? AND s.expires>unixepoch() AND a.closed_at IS NULL AND a.until_at<=unixepoch()
 AND p.revision=? AND json_extract(p.details,'$.name')=? AND n.code=? AND n.kind=?)`;
const identityOK=(id)=>actorRE.test(id.actor??'')&&numberRE.test(id.number??'')&&validName(id.name)&&Number.isSafeInteger(id.profileRevision)&&id.profileRevision>=1&&((id.kind==='regular'&&!['0000000000','FFFFFFFFFF'].includes(id.number))||(id.kind==='personal'&&id.number==='0000000000')||(id.kind==='official'&&id.number==='FFFFFFFFFF'));
// Conservative proposed caps. Separate each physical Member D1; actual free-tier
// consumption must be measured before activation. A "day" is JST, not UTC.
export const LIMITS=Object.freeze({perDay:20,regularDay:200,ownerDay:40,perQueued:20,regularQueued:100,ownerQueued:40,page:25,maxAttempts:8});
const dayStart='((CAST((unixepoch()+32400)/86400 AS INTEGER)*86400)-32400)';
const caps=`(SELECT count(*) FROM dc_member_comment_admission_v3 WHERE subject=? AND accepted_at>=${dayStart})<?
 AND (SELECT count(*) FROM dc_member_comment_admission_v3 WHERE accepted_at>=${dayStart})<?
 AND (SELECT count(*) FROM dc_member_comment_admission_v3 WHERE subject=? AND projected IN(0,3))<?
 AND (SELECT count(*) FROM dc_member_comment_admission_v3 WHERE projected IN(0,3))<?`;
const capArgs=id=>[id.subject,LIMITS.perDay,id.kind==='regular'?LIMITS.regularDay:LIMITS.ownerDay,id.subject,LIMITS.perQueued,id.kind==='regular'?LIMITS.regularQueued:LIMITS.ownerQueued];
const authArgs=id=>[id.sessionKey,id.scope,id.subject,id.profileRevision,id.name,id.number,id.kind];
export async function acceptMemberOperation(db,id,d){
 if(!identityOK(id)||!pathRE.test(d.article??'')||!shaRE.test(d.release??'')||!validAction(d.action))fail();
 const a=d.action,edit=a.action==='edit',entry=edit?a.id:crypto.randomUUID(),rev=edit?a.rev+1:1,op=crypto.randomUUID();
 const hash=await fp(['dc-member-admission-v3',id.actor,id.number,d.article,d.release,id.name,a]);
 const st=(sql,...v)=>db.prepare(sql).bind(...v);
 const guard=edit?' AND EXISTS(SELECT 1 FROM dc_member_comment_record_v3 WHERE entry_id=? AND subject=? AND actor=? AND member_number=? AND article=? AND member_rev=?)':'';
 const add=st(`INSERT INTO dc_member_comment_admission_v3(op_id,request_id,subject,actor,member_number,article,release,entry_id,member_rev,profile_revision,name,body,consent,parent,action,fingerprint,accepted_at)
 SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,unixepoch() WHERE ${live} AND ${caps} AND NOT EXISTS(SELECT 1 FROM dc_member_comment_admission_v3 WHERE subject=? AND request_id=?)${guard}`,
 op,a.requestId,id.subject,id.actor,id.number,d.article,d.release,entry,rev,id.profileRevision,id.name,a.body.trim(),a.consent?1:0,edit?null:a.parent,a.action,hash,...authArgs(id),...capArgs(id),id.subject,a.requestId,...(edit?[entry,id.subject,id.actor,id.number,d.article,a.rev]:[]));
 const record=edit?st(`UPDATE dc_member_comment_record_v3 SET member_rev=?,name=?,body=?,consent=? WHERE changes()=1 AND entry_id=? AND subject=? AND actor=? AND member_number=? AND article=? AND member_rev=?`,rev,id.name,a.body.trim(),a.consent?1:0,entry,id.subject,id.actor,id.number,d.article,a.rev):
 st(`INSERT INTO dc_member_comment_record_v3(entry_id,subject,actor,member_number,article,parent,member_rev,name,body,consent,created_at) SELECT ?,?,?,?,?,?,?,?,?,?,unixepoch() WHERE changes()=1`,entry,id.subject,id.actor,id.number,d.article,a.parent,rev,id.name,a.body.trim(),a.consent?1:0);
 // Return only if current session still authorizes receipt. The accepted operation remains
 // authoritative if revoked after transaction commit; retry from fresh login uses same request id.
 const receipt=st(`SELECT op_id,entry_id,member_rev,fingerprint,projected FROM dc_member_comment_admission_v3 WHERE subject=? AND request_id=? AND ${live}`,id.subject,a.requestId,...authArgs(id));
 const reason=st(`SELECT ${live} AS authorized,(${caps}) AS within_caps`,...authArgs(id),...capArgs(id));
 const result=await db.batch([add,record,receipt,reason]);
 if(result?.length!==4||result.some(r=>r?.success!==true))fail();
 const row=result[2]?.results?.[0];if(row){if(row.fingerprint!==hash)fail(409,'changed');return row;}
 const why=result[3]?.results?.[0];if(!why?.authorized)fail(401,'login');if(!why.within_caps)fail(429,'limited');fail(409,'changed');
}
// Owner-private authoritative read does not query Comment D1 or rely on a time-window token.
export async function ownMemberRecords(db,id,article,{cursor=null,entry=null}={}){
 if(!identityOK(id)||!pathRE.test(article)||(cursor!==null&&!uuid4.test(cursor))||(entry!==null&&!uuid4.test(entry))||(cursor!==null&&entry!==null))fail(400,'invalid');
 const st=(sql,...v)=>db.prepare(sql).bind(...v),owner=[id.subject,id.actor,id.number,article];
 // Validate anchor ownership within the same transaction. Never disclose if cursor belongs to another member.
 const anchor=st(`SELECT entry_id,created_at FROM dc_member_comment_record_v3 WHERE entry_id=? AND subject=? AND actor=? AND member_number=? AND article=? AND ${live}`,cursor??entry??'',...owner,...authArgs(id));
 const result=await db.batch([
  st('SELECT 1 ok WHERE '+live,...authArgs(id)),anchor,
  st(`SELECT r.entry_id AS id,r.parent,r.member_rev AS rev,r.name AS nickname,r.body,r.consent,
   (SELECT projected FROM dc_member_comment_admission_v3 a WHERE a.entry_id=r.entry_id AND a.subject=r.subject AND a.member_rev=r.member_rev) AS delivery
   FROM dc_member_comment_record_v3 r WHERE r.subject=? AND r.actor=? AND r.member_number=? AND r.article=? AND ${live}
   AND (? IS NULL OR r.entry_id=?) AND (? IS NULL OR EXISTS(SELECT 1 FROM dc_member_comment_record_v3 c WHERE c.entry_id=? AND c.subject=r.subject AND c.actor=r.actor AND c.member_number=r.member_number AND c.article=r.article AND (r.created_at<c.created_at OR (r.created_at=c.created_at AND r.entry_id<c.entry_id))))
   ORDER BY r.created_at DESC,r.entry_id DESC LIMIT ?`,...owner,...authArgs(id),entry,entry,cursor,cursor,entry?1:LIMITS.page+1)
 ]);
 if(result?.length!==3||result.some(r=>r?.success!==true)||result[0].results?.[0]?.ok!==1)fail(401,'login');
 if((cursor!==null||entry!==null)&&!result[1].results?.length)fail(409,'changed');
 const rows=result[2].results.slice(0,LIMITS.page),next=!entry&&result[2].results.length>LIMITS.page?rows.at(-1).id:null;
 return {rows,next};
}
// Called only through mutually authenticated internal transport. Receipt is a fact of prior acceptance,
// not a new authorization. Revoked-after-accept is different from never accepted.
export async function acceptedProof(db,opId,fingerprint){
 if(!uuid4.test(opId??'')||!shaRE.test(fingerprint??''))fail();
 const row=await db.prepare(`SELECT o.op_id,o.request_id,o.actor,o.member_number,o.article,o.release,o.entry_id,o.member_rev,o.profile_revision,o.name,o.body,o.consent,o.parent,o.action,o.fingerprint,o.accepted_at
 FROM dc_member_comment_admission_v3 o JOIN dc_account a USING(subject) JOIN dc_member_comment_record_v3 r ON r.entry_id=o.entry_id AND r.subject=o.subject AND r.actor=o.actor AND r.member_number=o.member_number AND r.member_rev>=o.member_rev WHERE o.op_id=? AND o.fingerprint=? AND o.payload_pruned_at IS NULL AND a.closed_at IS NULL`).bind(opId,fingerprint).first();
 if(!row)fail();return row; // no subject, scope or session key
}
