import {sign,shaRE,actorRE,numberRE,uuid4,exact} from './comment-protocol.mjs';
export const RETIRE='https://comments.denkicontrol.com/api/article-comments/member-retire-v3';
export const keyOK=(env)=>shaRE.test(env.MEMBER_COMMENT_RETIRE_KEY??'')&&env.MEMBER_COMMENT_RETIRE_KEY!==env.MEMBER_COMMENT_WIRE_KEY&&env.MEMBER_COMMENT_RETIRE_KEY!==env.MEMBER_COMMENT_ACTOR_KEY;
export const markerFor=(key,actor,number)=>sign(key,JSON.stringify(['dc-comment-retired-marker-v3',actor,number]));
export const requestSigning=raw=>'dc-comment-retirement-request-v3:'+raw;
export const responseSigning=raw=>'dc-comment-retirement-ack-v3:'+raw;
export const validRetire=(x,now)=>exact(x,['version','aud','jobId','actor','number','closedAt','issued','expires'])&&x.version===3&&x.aud===RETIRE&&uuid4.test(x.jobId??'')&&actorRE.test(x.actor??'')&&numberRE.test(x.number??'')&&x.number!=='0000000000'&&x.number!=='FFFFFFFFFF'&&Number.isSafeInteger(x.closedAt)&&x.closedAt>0&&x.closedAt<=now-2592000&&Number.isSafeInteger(x.issued)&&x.issued<=now&&x.expires===x.issued+15&&now<x.expires;
