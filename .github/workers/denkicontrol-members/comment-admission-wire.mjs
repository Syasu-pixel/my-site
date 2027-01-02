import {shaRE,sign,verify,exact,uuid4,actorRE,numberRE} from './comment-protocol.mjs';
export const PROJECT='https://comments.denkicontrol.com/api/article-comments/admission-project-v4';
export const STATUS='https://comments.denkicontrol.com/api/article-comments/admission-status-v4';
export const PROOF='https://members.denkicontrol.com/member-api/comment-admission-proof-v4';
export const wireKeyOK=env=>shaRE.test(env.MEMBER_COMMENT_ADMISSION_KEY??'')&&![env.MEMBER_COMMENT_WIRE_KEY,env.MEMBER_COMMENT_ACTOR_KEY,env.MEMBER_COMMENT_RETIRE_KEY].includes(env.MEMBER_COMMENT_ADMISSION_KEY);
export const canonicalScope=(namespace,number)=>numberRE.test(number??'')&&((namespace==='owner'&&['0000000000','FFFFFFFFFF'].includes(number))||(namespace==='regular'&&!['0000000000','FFFFFFFFFF'].includes(number)));
export const wrap=(aud,data)=>({version:4,aud,issued:Math.floor(Date.now()/1000),...data});
export const validTime=(x,aud,now)=>x.version===4&&x.aud===aud&&Number.isSafeInteger(x.issued)&&x.issued<=now&&now-x.issued<15;
export const authRequest=(key,raw)=>sign(key,'dc-authoritative-req-v4:'+raw);
export const verifyRequest=(key,raw,sig)=>verify(key,'dc-authoritative-req-v4:'+raw,sig);
export const authReply=(key,raw)=>sign(key,'dc-authoritative-reply-v4:'+raw);
export const verifyReply=(key,raw,sig)=>verify(key,'dc-authoritative-reply-v4:'+raw,sig);
export async function readBounded(req,max=8192){if(!req.body)throw Error('missing body');const r=req.body.getReader();const dec=new TextDecoder('utf-8',{fatal:true});let n=0,s='';try{for(;;){const{done,value}=await r.read();if(done)break;n+=value.byteLength;if(n>max){await r.cancel();throw Error('large')}s+=dec.decode(value,{stream:true})}return s+dec.decode()}finally{r.releaseLock()}}
export async function signedCall(url,key,body,fetcher=fetch){
 const raw=JSON.stringify(body),sig=await authRequest(key,raw);
 const r=await fetcher(url,{method:'POST',headers:{'Content-Type':'application/json','X-DC-Admission-Signature':sig},body:raw,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(7000)});
 if(!r.ok)throw Error('peer unavailable');
 const result=await r.text();if(result.length>32768||!await verifyReply(key,result,r.headers.get('X-DC-Admission-Reply')))throw Error('peer proof');return JSON.parse(result);
}
export function serverRequestOK(req,url){return req.url===url&&req.method==='POST'&&!req.headers.has('Origin')&&!req.headers.has('Cookie')&&!req.headers.has('Authorization')&&req.headers.get('Content-Type')==='application/json'}
export async function signedReply(key,value){const text=JSON.stringify(value);return new Response(text,{headers:{'Content-Type':'application/json','Cache-Control':'private, no-store','X-Robots-Tag':'noindex','X-Content-Type-Options':'nosniff','X-DC-Admission-Reply':await authReply(key,text)}})}
