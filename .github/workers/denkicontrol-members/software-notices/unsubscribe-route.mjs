import {unsubscribe} from './dispatch.mjs';
export async function unsubscribeRoute(request,env){
 const headers={'Content-Type':'text/html; charset=UTF-8','Cache-Control':'no-store, private','Referrer-Policy':'strict-origin','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"};
 const page=(s,status=200)=>new Response('<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>電気コントロール | Denki Control</title><main>'+s+'</main></html>',{headers,status});
 if(env.SOFTWARE_OWNER_TEST_ENABLED!=='1'&&env.SOFTWARE_MAIL_ENABLED!=='1')return page('Not found',404);
 const url=new URL(request.url);
 if(request.method==='GET'){
  const token=url.searchParams.get('token');
  if(url.searchParams.size!==1||!token||!/^(?:owner\.)?[a-f0-9]{32}\.[a-f0-9]{64}$/.test(token))return page('通知解除リンクが無効です。 / Invalid unsubscribe link.',400);
  return page('<h1>ソフト更新通知を停止 / Stop software update emails</h1><p>このソフトの通知メールだけが停止されます。登録内容は残ります。 / Only email alerts for this software will stop.</p><form method="post" action="/software-unsubscribe"><input type="hidden" name="token" value="'+token+'"><button type="submit">通知を停止する / Unsubscribe</button></form>');
 }
 if(request.method!=='POST'||url.search||request.headers.get('Origin')!==env.MEMBER_ORIGIN||!request.headers.get('Content-Type')?.startsWith('application/x-www-form-urlencoded'))return page('Not allowed',405);
 const length=Number(request.headers.get('Content-Length')||0);if(length>256)return page('Invalid',400);
 const reader=request.body?.getReader();if(!reader)return page('Invalid',400);
 let text='',total=0;const decoder=new TextDecoder();
 for(;;){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>256){await reader.cancel();return page('Invalid',400)}text+=decoder.decode(value,{stream:true})}
 const data=new URLSearchParams(text+decoder.decode()),token=data.get('token');
 if(data.size!==1||!token)return page('Invalid',400);
 let ok=false;try{const target=token.startsWith('owner.')?(env.OWNER_SCOPE_ENABLED==='1'&&env.OWNER_MEMBERS&&env.OWNER_MEMBERS!==env.MEMBERS?{...env,OWNER_SCOPE:true,MEMBERS:env.OWNER_MEMBERS}:null):env;ok=!!target&&await unsubscribe(target,token)}catch{return page('しばらくして再試行してください。 / Please retry later.',503)}
 return ok?page('<h1>通知を停止しました / Unsubscribed</h1><p>ソフト登録は変更していません。 / Your registered software is unchanged.</p>'):page('通知解除リンクが無効です。 / Invalid unsubscribe link.',400);
}
