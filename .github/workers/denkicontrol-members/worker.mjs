import {context,check,shape,ready,expire} from './auth.mjs';
import {storage} from './storage.mjs';
import {adminMembers} from './admin-members.mjs';
import {render} from './page.mjs';

async function readBody(request,max) {
  check(request.body && Number(request.headers.get('Content-Length')||0)<=max,413,'size');
  const input=request.body.getReader(), decoder=new TextDecoder('utf-8',{fatal:true});
  let text='',size=0;
  for (;;) {
    const {done,value}=await input.read();
    if(done) break;
    size+=value.byteLength;
    if(size>max) { await input.cancel(); check(false,413,'size'); }
    try {text+=decoder.decode(value,{stream:true});} catch {check(false);}
  }
  try {return JSON.parse(text+decoder.decode());} catch {check(false);}
}
async function api(c,route,data) {
  if(route==='/request') return c.begin(data);
  if(route==='/prefill') return c.prefill(data);
  if(route==='/verify') return c.verify(data);
  const row=await c.current();
  if(route!=='/me') check(data?.scope===row.scope,409,'changed');
  if(['/switch','/logout','/logout-all'].includes(route)) {
    shape(data,['scope']);
    return route==='/switch'?c.switchOwner(row):c.logout(row,route==='/logout-all');
  }
  return storage(c,row,route,data);
}
export default {
  async scheduled(event,env) { if(env.MEMBERS) await expire(env.MEMBERS); },
  async fetch(request,env,ctx) {
    const url=new URL(request.url);
    const headers=new Headers({
      'Content-Type':'application/json; charset=UTF-8','Cache-Control':'private, no-store',
      'Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff',
      'X-Robots-Tag':'noindex, nofollow','X-Frame-Options':'DENY',
      'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
      'Cross-Origin-Resource-Policy':'same-origin'
    });
    try {
      check(ready(env,url),503,'closed');
      if(url.pathname==='/admin/members'&&!url.search)return await adminMembers(request,env,headers);
      if(request.method==='GET' && url.pathname==='/') {
        headers.set('Location','/account-check/#code');
        return new Response(null,{status:302,headers});
      }
      if(request.method==='GET' && ['/account-check/','/en/account-check/'].includes(url.pathname)) {
        const nonce=crypto.randomUUID().replaceAll('-','');
        headers.set('Content-Type','text/html; charset=UTF-8');
        headers.set('Content-Security-Policy',`default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; img-src blob:; connect-src 'self'`);
        return new Response(render(url.pathname.startsWith('/en/'),nonce),{headers});
      }
      check(url.pathname.startsWith('/member-api/') && !url.search,404,'missing');
      check(request.method==='POST',405,'method');
      check(request.headers.get('Origin')===env.MEMBER_ORIGIN &&
        ['same-origin',null].includes(request.headers.get('Sec-Fetch-Site')) &&
        request.headers.get('X-DC-Account')==='1' &&
        /^application\/json(;\s*charset=utf-8)?$/i.test(request.headers.get('Content-Type')||''),403,'access');
      const route=url.pathname.substring('/member-api'.length);
      const data=await readBody(request,['/save','/profile'].includes(route)?150000:1024);
      return Response.json(await api(await context(request,env,ctx,headers),route,data),{headers});
    } catch(error) {
      const safe=Number.isInteger(error.status) && ['invalid','login','changed','size','method','access','missing',
        'closed','code','stale','cooldown','duplicate'].includes(error.message);
      headers.delete('Set-Cookie');
      return Response.json({error:safe?error.message:'unavailable'},{status:safe?error.status:503,headers});
    }
  }
};
