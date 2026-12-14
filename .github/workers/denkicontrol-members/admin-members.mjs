import {check} from './auth.mjs';
// No member cookie, client-supplied role, or preview hostname grants admin access.
const site='https://denkicontrol.com';
const identity='https://pavitnsnmoaiospswiys.supabase.co/auth/v1/user';
export async function adminMembers(request,env,headers){
  check(request.headers.get('Origin')===site,403,'access');
  headers.set('Access-Control-Allow-Origin',site);
  headers.set('Vary','Origin');
  headers.set('Access-Control-Allow-Methods','GET');
  headers.set('Access-Control-Allow-Headers','Authorization');
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
  check(request.method==='GET',405,'method');
  check(env.ADMIN_READ_ENABLED==='1'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(env.ADMIN_USER_ID)&&
    /^sb_publishable_[\w-]+$/.test(env.ADMIN_PUBLISHABLE_KEY),503,'closed');
  const auth=request.headers.get('Authorization')||'';
  check(/^Bearer [\w.-]{16,8192}$/.test(auth),401,'login');
  const response=await fetch(identity,{headers:{apikey:env.ADMIN_PUBLISHABLE_KEY,Authorization:auth},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(5000)});
  check(response.ok,403,'access');
  const u=await response.json();
  check(u.id===env.ADMIN_USER_ID&&u.is_anonymous===false&&u.role==='authenticated',403,'access');
  const now=Math.floor(Date.now()/1000);
  const day=Math.floor((now+32400)/86400)*86400-32400;
  const db=env.MEMBERS;
  // Exclude both reserved identities. Never expose raw profiles or save payloads.
  const fromMembers=" FROM dc_number n JOIN dc_identity i USING(subject) JOIN dc_account a USING(subject) WHERE n.kind IN ('regular','founder') AND a.state='active'";
  const [counts,people,games,owners]=await db.batch([
    db.prepare('SELECT count(*) total,count(CASE WHEN i.verified_at>=? THEN 1 END) today,count(CASE WHEN EXISTS(SELECT 1 FROM dc_session s WHERE s.subject=n.subject AND s.expires>?) THEN 1 END) active'+fromMembers).bind(day,now),
    db.prepare("SELECT n.code number,coalesce((SELECT json_extract(details,'$.name') FROM dc_profile WHERE subject=n.subject),'') name,(SELECT count(*) FROM dc_save WHERE subject=n.subject AND payload IS NOT NULL) slots,'利用中' status"+fromMembers+' ORDER BY i.verified_at DESC,n.code LIMIT 100'),
    db.prepare("SELECT s.game,count(distinct s.subject) users,count(*) slots FROM dc_save s JOIN dc_number n USING(subject) JOIN dc_account a USING(subject) WHERE n.kind IN ('regular','founder') AND a.state='active' AND s.payload IS NOT NULL GROUP BY s.game ORDER BY users DESC"),
    db.prepare("SELECT count(*) amount FROM dc_number WHERE kind IN ('personal','official')")
  ]);
  const bytes=counts.meta?.size_after;
  return Response.json({...counts.results[0],owners:owners.results[0].amount,people:people.results,games:games.results,
    mb:Number.isSafeInteger(bytes)&&bytes>0?Math.ceil(bytes/1000)/1000:null,
    open:false,queue:null,log:null,backup:null,daily:null,monthly:null,failed:null,sync:null},{headers});
}
