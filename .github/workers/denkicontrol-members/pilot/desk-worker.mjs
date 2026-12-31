// Dedicated invitation origin only. API requests use the normal Worker, never the test mailer.
import {maintenanceNotice} from '../page.mjs';
import worker from '../worker.mjs';
import {ready} from '../auth.mjs';
const pages=new Set(['/mypage/','/en/mypage/','/account-check/','/en/account-check/']);
export function withDesk(assets){
 return {
  scheduled:worker.scheduled,
  async fetch(request,env,ctx){
   const url=new URL(request.url);
   if(env.MODE!=='invitation'||env.PILOT_DESK_ENABLED!=='1'||!ready(env,url))
     return worker.fetch(request,env,ctx);
   if(request.method==='GET'&&url.pathname==='/'){
    return new Response(null,{status:302,headers:{Location:'/mypage/','Cache-Control':'no-store'}});
   }
   const volt=env.PILOT_VOLT_ENABLED==='1'&&env.VOLT_ENGINE?.REVISION===11;
   if(url.pathname.startsWith('/trial/volt/')&&!volt)return new Response(null,{status:404});
   const game=url.pathname.startsWith('/trial/shiwake/')||url.pathname.startsWith('/trial/volt/');
   if(game&&(env.PILOT_GAME_ENABLED!=='1'||env.PILOT_EVIDENCE_ENABLED!=='1'))return new Response(null,{status:404});
   const page=pages.has(url.pathname);
   const key=page?(url.pathname.startsWith('/en/')?'en':'ja'):url.pathname;
   if(request.method!=='GET'||!Object.hasOwn(assets,key))return worker.fetch(request,env,ctx);
   const headers=new Headers({
    'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY',
    'X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin'
   });
   if(game){
    headers.set('Content-Type',(key.endsWith('.html')?'text/html':key.endsWith('.css')?'text/css':'text/javascript')+'; charset=utf-8');
    headers.set('Content-Security-Policy',"default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://denki-shiwake-line.hushed-ridge-8788.chatgpt.site; connect-src 'self'");
    return new Response(assets[key],{headers});
   }
   if(page){
    const nonce=crypto.randomUUID().replaceAll('-','');
    headers.set('Content-Type','text/html; charset=utf-8');
    headers.set('Content-Security-Policy',`default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; script-src 'self' 'nonce-${nonce}'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; connect-src 'self'`);
    const banner=maintenanceNotice(key==='en',true,env.SIGN_OUT_NOTICE,env.SIGN_OUT_AT,env.SIGN_OUT_NOTICE_END);
    const html=assets[key].replace('<main id="desk">','<main id="desk"'+(env.SIGNUP_PAUSED===true?' data-signup="paused"':'')+' data-volt="'+(volt&&env.PILOT_GAME_ENABLED==='1'&&env.PILOT_EVIDENCE_ENABLED==='1'?'1':'0')+'" data-game="'+(env.PILOT_GAME_ENABLED==='1'&&env.PILOT_EVIDENCE_ENABLED==='1'?'1':'0')+'">').replaceAll('__DC_NONCE__',nonce);
    return new Response(banner?html.replace('<main id="desk"','<aside role="status" style="margin:1rem;padding:1rem;background:#fff2c7;color:#302100">'+banner+'</aside><main id="desk"'):html,{headers});
   }
   const image=key.endsWith('.webp');
   headers.set('Content-Type',image?'image/webp':key.endsWith('.svg')?'image/svg+xml; charset=utf-8':key.endsWith('.css')?'text/css; charset=utf-8':'text/javascript; charset=utf-8');
   return new Response(image?Uint8Array.from(atob(assets[key]),c=>c.charCodeAt(0)):assets[key],{headers});
  }
 };
}
