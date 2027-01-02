import {check} from './auth.mjs';
export const commentRoute='/member-api/comment-bridge';
export const commentIdentityRoute='/member-api/comment-identity';
export const commentAuthorizeRoute='/member-api/comment-authorize-v2';
export async function commentStoreDomain(db,namespace){
 const exists=await db.prepare("SELECT 1 present FROM sqlite_schema WHERE type='table' AND name='dc_owner_store_marker'").first();
 if(namespace==='owner'){
  if(!exists||(await db.prepare("SELECT scope FROM dc_owner_store_marker WHERE id=1").first())?.scope!=='owner-v1')return false;
  return !(await db.prepare("SELECT 1 bad FROM dc_number WHERE NOT ((code='0000000000' AND kind='personal') OR (code='FFFFFFFFFF' AND kind='official')) LIMIT 1").first());
 }
 return !exists&&!(await db.prepare("SELECT 1 bad FROM dc_number WHERE kind<>'regular' OR code IN('0000000000','FFFFFFFFFF') LIMIT 1").first());
}
const ORIGIN='https://denkicontrol.com', HEADER='X-DC-Comment';
export function commentCors(req,h){check(req.headers.get('Origin')===ORIGIN&&['same-site',null].includes(req.headers.get('Sec-Fetch-Site')),403,'access');
 h.set('Access-Control-Allow-Origin',ORIGIN);h.set('Access-Control-Allow-Credentials','true');h.set('Vary','Origin, Cookie, Access-Control-Request-Method, Access-Control-Request-Headers');
 if(req.method==='OPTIONS'){check(req.headers.get('Access-Control-Request-Method')==='POST'&&(req.headers.get('Access-Control-Request-Headers')||'').toLowerCase().split(',').map(x=>x.trim()).sort().join(',')==='content-type,x-dc-comment',403,'access');h.set('Access-Control-Allow-Methods','POST');h.set('Access-Control-Allow-Headers','Content-Type, X-DC-Comment');return true;}
 check(req.method==='POST',405,'method');check(req.headers.get(HEADER)==='1'&&/^application\/json(?:;\s*charset=utf-8)?$/i.test(req.headers.get('Content-Type')||''),403,'access');return false;
}
export function hasCommentCookie(req){return (req.headers.get('Cookie')||'').split(';').some(v=>/^__Host-dc(?:Member|Owner)=/.test(v.trim()));}
