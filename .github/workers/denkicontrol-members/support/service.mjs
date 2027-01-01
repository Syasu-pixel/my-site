import {check,shape} from '../auth.mjs';
const guard="EXISTS(SELECT 1 FROM dc_session s JOIN dc_account a USING(subject) WHERE s.subject=? AND s.session_key=? AND s.scope=? AND s.expires>? AND a.closed_at IS NULL AND a.until_at<=?)";
const limit=50;
function body(value){check(typeof value==='string'&&value.trim().length>0&&value.length<=800&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value));return value.trim()}
async function history(db,subject,before=Number.MAX_SAFE_INTEGER,memberArgs=null,operatorRead=false){
 const stmt=(sql,...a)=>db.prepare(sql).bind(...a);
 const operatorGuard='EXISTS(SELECT 1 FROM dc_account a WHERE a.subject=? AND a.closed_at IS NULL)';
 const authGuard=memberArgs?guard:operatorRead?operatorGuard:'';
 const bound=memberArgs||(operatorRead?[subject]:[]),must=authGuard?' AND '+authGuard:'';
 const allowed=authGuard?[stmt('SELECT 1 WHERE '+authGuard,...bound)]:[];
 const result=await db.batch([...allowed,
  stmt('SELECT status,blocked,revision,member_read,operator_read,changed FROM dc_support_thread WHERE subject=?'+must,subject,...bound),
  stmt('SELECT id,sender,body,created FROM dc_support_message WHERE subject=? AND id<?'+must+' ORDER BY id DESC LIMIT ?',subject,before,...bound,limit+1)
 ]);
 if(authGuard)check(result.shift().results.length===1,403,'access');
 const t=result[0].results[0],rows=result[1].results,msgs=rows.slice(0,limit).reverse();
 return {thread:t||{status:'open',blocked:0,revision:0,member_read:0,operator_read:0,changed:null},messages:msgs,more:rows.length>limit};
}
// "Awaiting reply" counts one open conversation whose latest message is from the member,
// not unread messages. Resolving explicitly also clears it; marking read alone does not.
const queue=`WITH support_queue AS (
 SELECT n.code,t.status,t.blocked,t.revision,t.changed,
   (SELECT sender FROM dc_support_message m WHERE m.subject=t.subject ORDER BY m.id DESC LIMIT 1) last_sender,
   (SELECT count(*) FROM dc_support_message m WHERE m.subject=t.subject AND m.sender='member' AND m.id>t.operator_read) unread
 FROM dc_support_thread t JOIN dc_number n USING(subject) JOIN dc_account a USING(subject) WHERE a.closed_at IS NULL
 )`;
const awaits="status='open' AND last_sender='member'";
export async function memberSupport(c,row,route,data,env){
 check(env.MEMBER_SUPPORT_ENABLED==='1',503,'closed');
 const {db,stmt,now,sessionKey}=c,subject=row.subject,args=[subject,sessionKey,row.scope,now,now];
 check(await stmt('SELECT 1 WHERE '+guard,...args).first(),403,'access');
 if(route==='/support'){
  shape(data,['scope','before']);check(data.before===null||(Number.isSafeInteger(data.before)&&data.before>0));
  return history(db,subject,data.before||undefined,args);
 }
 if(route==='/support-read'){
  shape(data,['scope','id']);check(Number.isSafeInteger(data.id)&&data.id>=0);
  await stmt(`UPDATE dc_support_thread SET member_read=max(member_read,?)
    WHERE subject=? AND EXISTS(SELECT 1 FROM dc_support_message WHERE subject=? AND id=?) AND ${guard}`,data.id,subject,subject,data.id,...args).run();
  return {ok:true};
 }
 check(route==='/support-send',404,'missing');shape(data,['scope','body']);
 const text=body(data.body);await c.throttle(subject,'support',60,3);await c.throttle(subject,'support-day',86400,20);
 const result=await db.batch([
  stmt(`INSERT INTO dc_support_thread(subject,changed) SELECT ?,? WHERE ${guard} ON CONFLICT(subject) DO NOTHING`,subject,now,...args),
  stmt(`INSERT INTO dc_support_message(subject,sender,body,created)
   SELECT ?,'member',?,? WHERE ${guard} AND EXISTS(SELECT 1 FROM dc_support_thread WHERE subject=? AND blocked=0) AND (SELECT count(*) FROM dc_support_message WHERE subject=? AND sender='member' AND body=? AND created>CAST(strftime('%s','now') AS INTEGER)-600)<2 AND (SELECT count(*) FROM dc_support_message WHERE subject=? AND sender='member' AND created>CAST(strftime('%s','now') AS INTEGER)-60)<3 AND (SELECT count(*) FROM dc_support_message WHERE subject=? AND sender='member' AND created>CAST(strftime('%s','now') AS INTEGER)-86400)<20 AND (SELECT count(*) FROM dc_support_message WHERE sender='member' AND created>CAST(strftime('%s','now') AS INTEGER)-86400)<? RETURNING id`,subject,text,now,...args,subject,subject,text,subject,subject,c.ownerScope===true?100:1000),
  stmt(`UPDATE dc_support_thread SET status='open',revision=revision+1,changed=? WHERE subject=? AND blocked=0 AND ${guard} AND changes()=1`,now,subject,...args)
 ]);
 if(!result[1].results.length){check(await stmt('SELECT 1 WHERE '+guard,...args).first(),403,'access');check(!(await stmt('SELECT blocked FROM dc_support_thread WHERE subject=?',subject).first())?.blocked,403,'blocked');check(false,429,'limited')}
 return history(db,subject,undefined,args);
}
// Only after adminMembers has validated live administrator identity and role.
export async function operatorSupport(request,env,headers,readBody){
 check(env.MEMBER_SUPPORT_ENABLED==='1',503,'closed');
 const db=env.MEMBERS,now=Math.floor(Date.now()/1000),url=new URL(request.url),stmt=(sql,...a)=>db.prepare(sql).bind(...a);
 if(request.method==='GET'){
  const params=url.searchParams,keys=[...params.keys()];
  check(keys.length===new Set(keys).size,400,'invalid');
  const number=params.get('number');
  if(params.has('number')){
   check(keys.every(k=>k==='number'||k==='before'),400,'invalid');
   check(/^[0-9A-F]{10}$/.test(number));
   const t=await stmt('SELECT n.subject FROM dc_number n JOIN dc_support_thread t USING(subject) JOIN dc_account a USING(subject) WHERE n.code=? AND a.closed_at IS NULL',number).first();
   check(t,404,'missing');
   const before=url.searchParams.get('before');check(!before||(/^\d{1,16}$/.test(before)&&Number.isSafeInteger(Number(before))&&Number(before)>0));
   return Response.json(await history(db,t.subject,before?Number(before):undefined,null,true),{headers});
  }
  const count=stmt(queue+' SELECT count(*) AS pending FROM support_queue WHERE '+awaits);
  if(keys.length===1&&params.get('summary')==='1'){
   const total=await count.first();
   check(Number.isSafeInteger(total?.pending)&&total.pending>=0,503,'closed');
   return Response.json({pendingCount:total.pending},{headers});
  }
  const view=params.get('view'),q=params.get('q'),changed=params.get('beforeChanged'),code=params.get('beforeCode');
  check(!url.search||(['latest','pending','resolved'].includes(view)&&keys.every(k=>['view','q','beforeChanged','beforeCode'].includes(k))),400,'invalid');
  check(q===null||/^[0-9A-F]{1,10}$/.test(q),400,'invalid');
  check((changed===null)===(code===null),400,'invalid');
  check(changed===null||(/^\d{1,16}$/.test(changed)&&Number.isSafeInteger(Number(changed))&&Number(changed)>=0&&/^[0-9A-F]{10}$/.test(code)),400,'invalid');
  const conditions=[],args=[];
  if(view==='pending')conditions.push(awaits);
  else if(view==='resolved')conditions.push("status='resolved'");
  if(q!==null){conditions.push('substr(code,1,?)=?');args.push(q.length,q)}
  // Keyset page is stable for unchanged threads; mutable conversations can move to
  // a newer page, and the UI always provides an explicit refresh to the first page.
  if(changed!==null){conditions.push('(changed<? OR (changed=? AND code>?))');args.push(Number(changed),Number(changed),code)}
  const condition=conditions.length?' WHERE '+conditions.join(' AND '):'';
  const order=view?'changed DESC,code ASC':'awaitingReply DESC,changed DESC,code ASC';
  const [total,rows]=await db.batch([count,stmt(queue+` SELECT code,status,blocked,revision,changed,unread,
    CASE WHEN ${awaits} THEN 1 ELSE 0 END awaitingReply
    FROM support_queue${condition} ORDER BY ${order} LIMIT 101`,...args)]);
  const n=total.results[0]?.pending;
  check(Number.isSafeInteger(n)&&n>=0,503,'closed');
  const threads=rows.results.slice(0,100),last=threads.at(-1),hasMore=rows.results.length>100;
  const next=view&&hasMore&&last?{changed:last.changed,code:last.code}:null;
  return Response.json({threads,pendingCount:n,canWrite:env.ADMIN_SUPPORT_WRITE_ENABLED==='1',hasMore,next},{headers});
 }
 check(request.method==='POST'&&!url.search&&env.ADMIN_SUPPORT_WRITE_ENABLED==='1'&&/^application\/json$/i.test(request.headers.get('Content-Type')||''),403,'access');
 const data=await readBody(request,4096);shape(data,['number','revision','action','body']);
 check(typeof data.number==='string'&&/^[0-9A-F]{10}$/.test(data.number)&&Number.isSafeInteger(data.revision)&&data.revision>=0&&['reply','resolve','block','unblock','read'].includes(data.action));
 const t=await stmt('SELECT n.subject,t.revision FROM dc_number n JOIN dc_support_thread t USING(subject) JOIN dc_account a USING(subject) WHERE n.code=? AND a.closed_at IS NULL',data.number).first();
 check(t&&t.revision===data.revision,409,'stale');
 const subject=t.subject;
 let result;
 if(data.action==='reply'){
  const text=body(data.body);
  const [added,updated]=await db.batch([
   stmt(`INSERT INTO dc_support_message(subject,sender,body,created) SELECT ?,'operator',?,? WHERE EXISTS(SELECT 1 FROM dc_support_thread t JOIN dc_account a USING(subject) WHERE t.subject=? AND t.revision=? AND a.closed_at IS NULL) RETURNING id`,subject,text,now,subject,t.revision),
   stmt("UPDATE dc_support_thread SET status='open',operator_read=COALESCE((SELECT max(id) FROM dc_support_message WHERE subject=dc_support_thread.subject),operator_read),revision=revision+1,changed=? WHERE subject=? AND revision=? AND EXISTS(SELECT 1 FROM dc_account a WHERE a.subject=dc_support_thread.subject AND a.closed_at IS NULL) RETURNING revision",now,subject,t.revision)
  ]);
  check(added.results.length===1&&updated.results.length===1,409,'stale');
 }else{
  check(data.body==='');
  const assignment={resolve:"status='resolved'",block:'blocked=1',unblock:'blocked=0',read:"operator_read=COALESCE((SELECT max(id) FROM dc_support_message WHERE subject=dc_support_thread.subject),0)"}[data.action];
  result=await stmt('UPDATE dc_support_thread SET '+assignment+',revision=revision+1,changed=? WHERE subject=? AND revision=? AND EXISTS(SELECT 1 FROM dc_account a WHERE a.subject=dc_support_thread.subject AND a.closed_at IS NULL) RETURNING revision',now,subject,t.revision).first();
  check(result,409,'stale');
 }
 return Response.json(await history(db,subject,undefined,null,true),{headers});
}
