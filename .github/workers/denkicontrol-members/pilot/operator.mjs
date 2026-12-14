import {weeklyRehearsal,rehearsalCron} from './storage-preview.mjs';
import {scoreReview} from '../score-review.mjs';
import {memberOperations} from '../admin-members.mjs';
const pilotHost='https://denkicontrol-members-pilot.syasuta0819.workers.dev';
const cookieName='__Host-dc-pilot-operator';
async function digestOf(token){
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token));
 return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
}
export async function operatorRequest(req,db,assets,bucket){
 const url=new URL(req.url),path=url.pathname;
 const headers=new Headers({'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow','Referrer-Policy':'no-referrer',
 'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Cross-Origin-Resource-Policy':'same-origin',
 'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:"});
 const fail=status=>Response.json({error:'restricted'},{status,headers});
 if(url.origin!==pilotHost||url.search||!db)return fail(404);
 try{
   if(req.method==='GET'&&Object.hasOwn(assets,path)){
    headers.set('Content-Type',path.endsWith('.css')?'text/css; charset=utf-8':path.endsWith('.mjs')?'text/javascript; charset=utf-8':'text/html; charset=utf-8');
    return new Response(assets[path],{headers});
   }
   if(!['/ops/session','/ops/members','/ops/logout','/ops/scores','/ops/storage-check'].includes(path))return fail(404);
   if(req.headers.get('X-Pilot-Desk')!=='1'||req.headers.get('Sec-Fetch-Site')!=='same-origin')return fail(403);
   if(req.method==='POST'&&req.headers.get('Origin')!==pilotHost)return fail(403);
   const now=Math.floor(Date.now()/1000);
   const token=(req.headers.get('Cookie')||'').split(/;\s*/).find(s=>s.startsWith(cookieName+'='))?.slice(cookieName.length+1);
   const digest=token&&/^[a-f0-9]{64}$/.test(token)?await digestOf(token):null;
   const proof=digest&&await db.prepare('SELECT expires FROM dc_pilot_operator WHERE digest=? AND expires>? AND expires<=?').bind(digest,now,now+1800).first();
   const cookie=(value,seconds)=>headers.set('Set-Cookie',cookieName+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+seconds);
   if(path==='/ops/session'&&req.method==='POST'){
    if(proof)return Response.json({expires:proof.expires},{headers});
    const key=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
    cookie(key,2100);
    return Response.json({approval:await digestOf(key)},{headers});
   }
   if(path==='/ops/logout'&&req.method==='POST'){
    if(digest)await db.prepare('DELETE FROM dc_pilot_operator WHERE digest=?').bind(digest).run();
    cookie('',0);return Response.json({ok:true},{headers});
   }
   if(!proof)return fail(401);
   if(path==='/ops/storage-check'){
    if(req.method!=='POST'||!bucket)return fail(404);
    const result=await weeklyRehearsal({cron:rehearsalCron,scheduledTime:Date.now()},bucket);
    const marker=await (await bucket.get('synthetic-weekly/v1/latest.json')).json();
    return Response.json({synthetic:true,verified:marker.verified,bytes:marker.bytes,stamp:marker.stamp,repeat:!!result.status},{headers});
   }
   if(path==='/ops/scores')return await scoreReview(req,db,headers,'pilot-'+digest.slice(0,12),digest);
   if(path!=='/ops/members'||!['GET','POST'].includes(req.method))return fail(405);
   const read=async(request,max)=>{
    if(!request.body||Number(request.headers.get('Content-Length'))>max)throw Error('size');
    const raw=await request.text();
    if(new TextEncoder().encode(raw).length>max)throw Error('size');
    const input=JSON.parse(raw);
    if(!/^[0-9A-F]{10}$/.test(input.number)||!['承認','差し戻し','警告','問題なし','7日間停止','30日間停止','停止解除'].includes(input.action))
      throw Object.assign(Error('restricted'),{status:403});
    return input;
   };
   return await memberOperations(req,{MEMBERS:db},headers,read,{id:'pilot-'+digest.slice(0,12)},true,true);
 }catch(err){return fail([400,403,409].includes(err.status)?err.status:503)}
}
