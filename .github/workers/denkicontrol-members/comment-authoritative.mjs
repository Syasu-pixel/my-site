import {approvedCommentScope} from './comment-admission-scope.mjs';
import {check,shape} from './auth.mjs';
import {commentStoreDomain} from './comment-bridge.mjs';
import {actorFor,sign,exact,validName,validAction,pathRE,shaRE,uuid4} from './comment-protocol.mjs';
import {acceptMemberOperation,ownMemberRecords,acceptedProof,LIMITS} from './comment-admission.mjs';
import {PROJECT,STATUS,PROOF,wireKeyOK,canonicalScope,wrap,validTime,verifyRequest,readBounded,signedCall,signedReply,serverRequestOK} from './comment-admission-wire.mjs';
export const admissionProofRoute='/member-api/comment-admission-proof-v4';
// Stop new submissions independently from delivery of already accepted operations.
export const commentTransportReady=env=>env.MEMBER_COMMENT_AUTHORITATIVE_READY==='1'&&env.MEMBER_COMMENT_RETIRE_READY==='1'&&wireKeyOK(env);
const gate=env=>env.MEMBER_COMMENT_BRIDGE_ENABLED==='1'&&commentTransportReady(env);
export async function commentRetryReady(db,env){
 if(env.MEMBER_COMMENT_RETRY_ENABLED!=='1'||!commentTransportReady(env))return false;
 try{
  const state=await db.prepare('SELECT checked_at,failures,unixepoch() now FROM dc_member_comment_delivery_sweep_v1 WHERE id=1').first();
  return Number.isSafeInteger(state?.checked_at)&&Number.isSafeInteger(state?.now)&&state.checked_at<=state.now&&state.now-state.checked_at<=1800&&state.failures===0;
 }catch{return false;}
}
const namespace=c=>c.ownerScope?'owner':'regular';
async function identity(c,row,env){
 const ns=namespace(c);check(gate(env)&&await commentStoreDomain(c.db,ns),503,'closed');
 if(ns==='regular')check((await c.stmt('SELECT enabled FROM dc_comment_retire_policy_v3 WHERE id=1').first())?.enabled===1,503,'closed');
 const p=await c.stmt(`SELECT p.revision,p.details,n.code,n.kind FROM dc_session s JOIN dc_account a USING(subject) LEFT JOIN dc_profile p USING(subject) JOIN dc_number n USING(subject)
 WHERE s.session_key=? AND s.scope=? AND s.subject=? AND s.expires>unixepoch() AND a.closed_at IS NULL AND a.until_at<=unixepoch()`,c.sessionKey,row.scope,row.subject).first();
 check(p&&p.code===row.code&&p.kind===row.kind&&canonicalScope(ns,p.code),401,'login');
 const profile=p.details?JSON.parse(p.details):{};if(!profile.name)return null;check(validName(profile.name),503,'closed');
 return {subject:row.subject,actor:await actorFor(env.MEMBER_COMMENT_ACTOR_KEY,ns,row.subject),number:p.code,kind:p.kind,name:profile.name,profileRevision:p.revision,sessionKey:c.sessionKey,scope:row.scope,ns,scopeTag:await sign(env.MEMBER_COMMENT_ACTOR_KEY,JSON.stringify(['authoritative-scope-v4',row.scope]))};
}
export async function deliverReceipt(db,env,ns,receipt,fetcher=fetch){
 // One due lease per accepted operation; claim and backoff are durable SQL-time
 // updates. A lost peer response does not delete or reclassify accepted content.
 const lease=crypto.randomUUID();
 const claim=await db.prepare(`UPDATE dc_member_comment_admission_v3 SET attempts=attempts+1,last_attempt=unixepoch(),lease=?,next_attempt=unixepoch()+30
 WHERE op_id=? AND fingerprint=? AND entry_id=? AND member_rev=? AND projected=0 AND attempts<? AND next_attempt<=unixepoch()
 AND EXISTS(SELECT 1 FROM dc_account a WHERE a.subject=dc_member_comment_admission_v3.subject AND a.closed_at IS NULL)
 AND NOT EXISTS(SELECT 1 FROM dc_member_comment_admission_v3 p WHERE p.entry_id=dc_member_comment_admission_v3.entry_id AND p.member_rev<dc_member_comment_admission_v3.member_rev AND p.projected IN(0,3))
 RETURNING attempts`).bind(lease,receipt.op_id,receipt.fingerprint,receipt.entry_id,receipt.member_rev,LIMITS.maxAttempts).first();
 if(!claim)return 'deferred';
 try{
  const ack=await signedCall(PROJECT,env.MEMBER_COMMENT_ADMISSION_KEY,wrap(PROJECT,{namespace:ns,opId:receipt.op_id,fingerprint:receipt.fingerprint}),fetcher);
  check(exact(ack,['opId','fingerprint','entryId','memberRev','outcome'])&&ack.opId===receipt.op_id&&ack.fingerprint===receipt.fingerprint&&ack.entryId===receipt.entry_id&&ack.memberRev===receipt.member_rev&&['projected','rejected'].includes(ack.outcome),503,'closed');
  const done=await db.prepare('UPDATE dc_member_comment_admission_v3 SET projected=?,last_success=unixepoch(),lease=NULL,last_failure=NULL WHERE op_id=? AND fingerprint=? AND lease=? AND projected=0 RETURNING op_id').bind(ack.outcome==='projected'?1:2,receipt.op_id,receipt.fingerprint,lease).first();
  return done?.op_id===receipt.op_id?ack.outcome:'deferred';
 }catch{
  const delay=Math.min(3600,60*2**(claim.attempts-1));
  await db.prepare(`UPDATE dc_member_comment_admission_v3 SET projected=CASE WHEN attempts>=? THEN 3 ELSE 0 END,lease=NULL,last_failure='unconfirmed',next_attempt=unixepoch()+?
   WHERE op_id=? AND fingerprint=? AND lease=? AND projected=0`).bind(LIMITS.maxAttempts,delay,receipt.op_id,receipt.fingerprint,lease).run();
  throw Error('projection incomplete');
 }
}
export async function dispatchAdmissions(env,fetcher=fetch,limit=20){
 if(!Number.isSafeInteger(limit)||limit<1||limit>20)throw Error('comment retry limit');
 if(!commentTransportReady(env))return {projected:0,rejected:0,failed:0,deferred:0};
 const db=env.MEMBERS,ns=env.OWNER_SCOPE===true?'owner':'regular';
 check(await commentStoreDomain(db,ns),503,'closed');
 // Recover an abandoned eighth lease as operator-held, never silently delete.
 await db.prepare("UPDATE dc_member_comment_admission_v3 SET projected=3,lease=NULL,last_failure='unconfirmed' WHERE projected=0 AND attempts>=? AND next_attempt<=unixepoch()").bind(LIMITS.maxAttempts).run();
 const rows=await db.prepare(`SELECT o.op_id,o.fingerprint,o.entry_id,o.member_rev FROM dc_member_comment_admission_v3 o JOIN dc_account a USING(subject)
 WHERE o.projected=0 AND o.attempts<? AND o.next_attempt<=unixepoch() AND a.closed_at IS NULL
 AND NOT EXISTS(SELECT 1 FROM dc_member_comment_admission_v3 p WHERE p.entry_id=o.entry_id AND p.member_rev<o.member_rev AND p.projected IN(0,3))
 ORDER BY o.next_attempt,o.accepted_at,o.entry_id,o.member_rev LIMIT ?`).bind(LIMITS.maxAttempts,limit).all();
 let projected=0,rejected=0,failed=0,deferred=0;
 for(const r of rows.results)try{const outcome=await deliverReceipt(db,env,ns,r,fetcher);if(outcome==='projected')projected++;else if(outcome==='rejected')rejected++;else deferred++}catch{failed++}
 return {projected,rejected,failed,deferred};
}
async function currentRows(c,id,article,env,fetcher,options={}){
 const page=await ownMemberRecords(c.db,id,article,options),rows=page.rows;
 // Projected moderation state is only an observation; never expose another account.
 let status=[];
 if(rows.length)try{
  const result=await signedCall(STATUS,env.MEMBER_COMMENT_ADMISSION_KEY,wrap(STATUS,{namespace:id.ns,actor:id.actor,number:id.number,article,entries:rows.map(r=>({id:r.id,rev:r.rev}))}),fetcher);
  check(exact(result,['rows'])&&Array.isArray(result.rows),503,'closed');status=result.rows;
 }catch{}
 const current=await ownMemberRecords(c.db,id,article,options);check(JSON.stringify(current)===JSON.stringify(page),409,'changed');
 const states=new Map(status.filter(s=>exact(s,['id','memberRev','state'])&&uuid4.test(s.id??'')&&Number.isSafeInteger(s.memberRev)&&['published','pending','hidden'].includes(s.state)).map(s=>[s.id,s]));
 return {rows:current.rows.flatMap(({consent,delivery,...r})=>{const observed=states.get(r.id);
  if(observed?.state==='hidden')return [];
  const aligned=observed?.memberRev===r.rev;
  return [{...r,state:aligned?observed.state:delivery===2?'rejected':delivery===3?'held':'accepted',editor:'投稿者',verifiedMember:true}];
 }),next:current.next};
}
export async function authoritativeBridge(c,row,d,env,fetcher=fetch){
 check(pathRE.test(d.article??'')&&shaRE.test(d.release??'')&&approvedCommentScope(d.article,d.release),404,'missing');
 if(d.op==='status')shape(d,['op','article','release']);else if(d.op==='own'){shape(d,Object.hasOwn(d,'cursor')?['op','article','release','scopeTag','cursor']:['op','article','release','scopeTag']);check(!Object.hasOwn(d,'cursor')||d.cursor===null||uuid4.test(d.cursor??''));}else{shape(d,['op','article','release','scopeTag','action']);check(d.op==='submit'&&validAction(d.action))}
 if(!await commentRetryReady(c.db,env)){if(d.op==='status')return {state:'member-paused'};check(false,503,'closed');}
 const id=await identity(c,row,env);if(!id)return {state:'setup'};
 if(d.op==='status')return {state:'ready',name:id.name,number:id.number,scopeTag:id.scopeTag};
 check(d.scopeTag===id.scopeTag,409,'changed');
 if(d.op==='submit'){
  const known=await c.stmt('SELECT 1 found FROM dc_member_comment_admission_v3 WHERE subject=? AND request_id=?',id.subject,d.action.requestId).first();
  if(!known&&d.action.action==='post'&&d.action.parent!==null){
   // Check the already visible root before admitting a reply. Root posts can still
   // queue while projection is unreachable; a reply cannot invent a parent.
   const url='https://comments.denkicontrol.com/api/article-comments/public?article='+encodeURIComponent(d.article)+'&release='+d.release;
   const p=await fetcher(url,{headers:{Origin:'https://denkicontrol.com'},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(4000)});
   check(p.ok,503,'closed');const data=await p.json();check(Array.isArray(data.rows)&&data.rows.some(x=>x.id===d.action.parent&&x.parent===null&&!x.retiredPlaceholder),409,'changed');
  }
  if(!known&&d.action.action==='edit'){
   const own=await currentRows(c,id,d.article,env,fetcher,{entry:d.action.id});
   check(own.rows.some(r=>r.id===d.action.id&&r.rev===d.action.rev&&['pending','published'].includes(r.state)),409,'changed');
  }
  await c.throttle(row.subject,'comment-admission-v4',60,12);
  const receipt=await acceptMemberOperation(c.db,id,d);
  // Network failure cannot undo a valid prior Member D1 admission; retry uses same request ID.
  if(receipt.projected===0)try{await deliverReceipt(c.db,env,id.ns,receipt,fetcher)}catch{}
 }
 const page=await currentRows(c,id,d.article,env,fetcher,{cursor:d.op==='own'?d.cursor??null:null});
 return {state:'ready',scopeTag:id.scopeTag,...page};
}
export async function authoritativeProof(request,env){
 check(commentTransportReady(env)&&serverRequestOK(request,PROOF),403,'access');
 const raw=await readBounded(request,2048);check(await verifyRequest(env.MEMBER_COMMENT_ADMISSION_KEY,raw,request.headers.get('X-DC-Admission-Signature')),403,'access');
 const d=JSON.parse(raw);check(exact(d,['version','aud','issued','namespace','opId','fingerprint'])&&validTime(d,PROOF,Math.floor(Date.now()/1000))&&['owner','regular'].includes(d.namespace)&&uuid4.test(d.opId??'')&&shaRE.test(d.fingerprint??''),403,'access');
 const db=d.namespace==='owner'?(env.OWNER_SCOPE_ENABLED==='1'&&env.OWNER_MEMBERS!==env.MEMBERS?env.OWNER_MEMBERS:null):env.MEMBERS;
 check(db?.prepare&&await commentStoreDomain(db,d.namespace),503,'closed');
 const proof=await acceptedProof(db,d.opId,d.fingerprint);
 check(canonicalScope(d.namespace,proof.member_number),403,'access');
 return signedReply(env.MEMBER_COMMENT_ADMISSION_KEY,{receipt:proof});
}
