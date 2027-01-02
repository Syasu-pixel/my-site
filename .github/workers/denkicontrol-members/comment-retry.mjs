import {commentTransportReady,dispatchAdmissions} from './comment-authoritative.mjs';
import {commentStoreDomain} from './comment-bridge.mjs';
// This only processes accepted comment receipts. It is never ordinary maintenance,
// closure, delivery mail, attachment cleanup, native software audit or backup.
export async function sweepCommentDelivery(env,fetcher=fetch){
 if(env.MEMBER_COMMENT_RETRY_ENABLED!=='1')return null;
 const db=env.MEMBERS,ns=env.OWNER_SCOPE===true?'owner':'regular';
 if(!commentTransportReady(env)||!db||!await commentStoreDomain(db,ns))throw Error('comment retry unavailable');
 const row=await db.prepare('SELECT id FROM dc_member_comment_delivery_sweep_v1 WHERE id=1').first();
 if(row?.id!==1)throw Error('comment retry state missing');
 let result,failures=1;
 try{result=await dispatchAdmissions(env,fetcher,5);failures=result.failed;}
 finally{
  const saved=await db.prepare('UPDATE dc_member_comment_delivery_sweep_v1 SET checked_at=unixepoch(),failures=? WHERE id=1 RETURNING id').bind(failures).first();
  if(saved?.id!==1)throw Error('comment retry state missing');
 }
 if(failures!==0)throw Error('comment retry incomplete');
 return result;
}
