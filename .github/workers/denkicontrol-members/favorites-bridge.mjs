// Narrow public-site bridge. No general account profile or identity crosses origins.
import {check,shape} from './auth.mjs';
import {articles} from './catalog.mjs';
import {grantMemberBadges,growBadges} from './growth-badges.mjs';
export const favoritePublicOrigin='https://denkicontrol.com';
export const favoriteRoute='/member-api/favorites-bridge';
const articleIds=new Set(articles);
const gameIds=new Set(['shiwake-line','volt-rush','midnight-factory','ponkotsu-robo']);
const kind=id=>typeof id==='string'&&articleIds.has(id)?'stars':typeof id==='string'&&gameIds.has(id)?'favorites':null;
const tag=async scope=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('dc-favorite-scope-v1:'+scope))),b=>b.toString(16).padStart(2,'0')).join('');
// Reject requests from sibling subdomains, origins with credentials, opaque origins,
// non-simple headers opening other endpoints, and method spoofing.
export function publicBridgeCors(request,headers,header){
 check(header==='X-DC-Favorite'||header==='X-DC-Country',403,'access');
 check(request.headers.get('Origin')===favoritePublicOrigin,403,'access');
 const fetchSite=request.headers.get('Sec-Fetch-Site');
 check(fetchSite==='same-site'||fetchSite===null,403,'access');
 headers.set('Access-Control-Allow-Origin',favoritePublicOrigin);
 headers.set('Access-Control-Allow-Credentials','true');
 headers.set('Vary','Origin, Access-Control-Request-Method, Access-Control-Request-Headers');
 if(request.method==='OPTIONS'){
  const asked=(request.headers.get('Access-Control-Request-Headers')||'').split(',').map(s=>s.trim().toLowerCase()).sort();
  check(request.headers.get('Access-Control-Request-Method')==='POST'&&asked.length===2&&asked[0]==='content-type'&&asked[1]===header.toLowerCase(),403,'access');
  headers.set('Access-Control-Allow-Methods','POST');
  headers.set('Access-Control-Allow-Headers','Content-Type, '+header);
  return true;
 }
 check(request.method==='POST',405,'method');
 check(request.headers.get(header)==='1'&&/^application\/json(?:;\s*charset=utf-8)?$/i.test(request.headers.get('Content-Type')||''),403,'access');
 return false;
}
export const favoriteCors=(request,headers)=>publicBridgeCors(request,headers,'X-DC-Favorite');
const authorized=`EXISTS(SELECT 1 FROM dc_session s JOIN dc_account a USING(subject)
 WHERE s.session_key=? AND s.scope=? AND s.subject=? AND s.expires>? AND a.closed_at IS NULL AND a.until_at<=?)`;
export async function favoriteBridge(c,row,data,env){
 check(c.pilot&&env.MEMBER_FAVORITE_BRIDGE_ENABLED==='1',404,'missing');
 check(!row.closed_at,401,'login');
 const scopeTag=await tag(row.scope),{stmt,now,sessionKey}=c,guard=[sessionKey,row.scope,row.subject,now,now];
 if(data?.op==='status'){
  shape(data,['op','ids']);check(Array.isArray(data.ids)&&data.ids.length>=1&&data.ids.length<=4&&new Set(data.ids).size===data.ids.length&&data.ids.every(id=>!!kind(id)));
 }else{
  shape(data,['op','id','selected','scopeTag']);check(data.op==='set'&&!!kind(data.id)&&typeof data.selected==='boolean'&&typeof data.scopeTag==='string');
  check(data.scopeTag===scopeTag,409,'changed');
  await c.throttle(row.subject,'favorite-bridge',60,20);
 }
 const load=()=>stmt(`SELECT p.revision,p.details FROM dc_profile p WHERE p.subject=? AND ${authorized}`,row.subject,...guard).first();
 for(let attempt=0;attempt<3;attempt++){
  const stored=await load();
  if(!stored){
   check(await stmt('SELECT 1 WHERE '+authorized,...guard).first(),401,'login');
   return {state:'setup'};
  }
  const saved=JSON.parse(stored.details);
  if(!saved.name)return {state:'setup'};
  check(Array.isArray(saved.stars)&&Array.isArray(saved.favorites)&&typeof saved.software==='object',503,'closed');
  if(data.op==='status')return {state:'ready',scopeTag,items:data.ids.map(id=>({id,selected:saved[kind(id)].includes(id)}))};
  const field=kind(data.id),old=saved[field].includes(data.id);
  if(old===data.selected)return {state:'ready',scopeTag,items:[{id:data.id,selected:old}]};
  // Preserve all other profile fields and retired game favorites. Never rewrite names,
  // appearance, software registrations, support records, sessions or game save slots.
  let next={...saved,[field]:data.selected?[data.id,...saved[field]]:saved[field].filter(x=>x!==data.id)};
  if(env.MEMBER_BADGE_GROWTH_ENABLED==='1'){
   const granted=grantMemberBadges(saved,row,now,c.ownerScope),computed=growBadges(granted,{...next,display:[]},now);
   next={...next,earned:computed.earned,tiers:computed.tiers,badgeAt:computed.badgeAt};
  }
  const result=await stmt(`UPDATE dc_profile SET revision=revision+1,details=?
    WHERE subject=? AND revision=? AND ${authorized} RETURNING revision`,JSON.stringify(next),row.subject,stored.revision,...guard).first();
  if(result)return {state:'ready',scopeTag,items:[{id:data.id,selected:data.selected}]};
 }
 check(false,409,'stale');
}
