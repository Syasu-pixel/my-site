// Shared wire contract. All secrets are separate, server-only 32-byte hex.
export const AUTHORIZE='https://members.denkicontrol.com/member-api/comment-authorize-v2';
export const INTERNAL='https://comments.denkicontrol.com/api/article-comments/member-internal-v1';
export const actorRE=/^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
export const uuid4=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
export const numberRE=/^[0-9A-F]{10}$/;
export const pathRE=/^\/(?:en\/)?(?:articles|columns)\/[a-z0-9-]{1,120}\.html$/;
export const shaRE=/^[a-f0-9]{64}$/;
export const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join(',')===[...keys].sort().join(',');
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
const fromHex=s=>Uint8Array.from(s.match(/../g)||[],x=>parseInt(x,16));
const enc=new TextEncoder();
async function key(secret,op){if(!shaRE.test(secret??''))throw Error('closed');return crypto.subtle.importKey('raw',fromHex(secret),{name:'HMAC',hash:'SHA-256'},false,[op]);}
export async function sign(secret,value){return hex(await crypto.subtle.sign('HMAC',await key(secret,'sign'),enc.encode(value)));}
export async function verify(secret,value,sig){return shaRE.test(sig??'')&&crypto.subtle.verify('HMAC',await key(secret,'verify'),fromHex(sig),enc.encode(value));}
export async function actorFor(secret,namespace,subject){const x=(await sign(secret,JSON.stringify(['dc-comment-actor-v1',namespace,subject]))).slice(0,32).split('');x[12]='8';x[16]=['8','9','a','b'][parseInt(x[16],16)%4];const s=x.join('');return [s.slice(0,8),s.slice(8,12),s.slice(12,16),s.slice(16,20),s.slice(20)].join('-');}
export const validName=s=>typeof s==='string'&&s===s.trim()&&[...s].length>=2&&[...s].length<=16&&!/[\u0000-\u001f\u007f]/.test(s);
export function validAction(d){if(!d||!uuid4.test(d.requestId??'')||typeof d.body!=='string'||![...d.body.trim()].length||[...d.body.trim()].length>500||d.body.includes('\0')||typeof d.consent!=='boolean')return false;return d.action==='post'?exact(d,['action','body','consent','requestId','parent'])&&(d.parent===null||uuid4.test(d.parent??'')):d.action==='edit'&&exact(d,['action','body','consent','requestId','id','rev'])&&uuid4.test(d.id??'')&&Number.isSafeInteger(d.rev)&&d.rev>=1;}
export function validEnvelope(x,now){return exact(x,['version','aud','issued','expires','nonce','op','article','release','actor','number','name','action','namespace','profileRevision','scopeTag'])&&x.version===2&&x.aud===INTERNAL&&Number.isSafeInteger(x.issued)&&x.issued<=now&&now-x.issued<=15&&x.expires===x.issued+15&&now<x.expires&&uuid4.test(x.nonce??'')&&['own','submit'].includes(x.op)&&pathRE.test(x.article??'')&&shaRE.test(x.release??'')&&actorRE.test(x.actor??'')&&numberRE.test(x.number??'')&&validName(x.name)&&((x.namespace==='owner'&&['0000000000','FFFFFFFFFF'].includes(x.number))||(x.namespace==='regular'&&!['0000000000','FFFFFFFFFF'].includes(x.number)))&&Number.isSafeInteger(x.profileRevision)&&x.profileRevision>=1&&shaRE.test(x.scopeTag??'')&&(x.op==='own'?x.action===null:validAction(x.action));}

export const claimBody=(x,wireSignature)=>({version:2,aud:AUTHORIZE,nonce:x.nonce,namespace:x.namespace,wireSignature});
export const validClaim=x=>exact(x,['version','aud','nonce','namespace','wireSignature'])&&x.version===2&&x.aud===AUTHORIZE&&uuid4.test(x.nonce??'')&&['owner','regular'].includes(x.namespace)&&shaRE.test(x.wireSignature??'');
export const claimSigning=body=>'dc-comment-claim-v2:'+body;
export const grantSigning=body=>'dc-comment-grant-v2:'+body;
