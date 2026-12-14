// Local rehearsal only. Never mount this adapter in a Worker or Pages deployment.
import {pathToFileURL} from 'node:url';
import {createServer} from 'node:http';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {database,fixture} from '../sqlite-test.mjs';
import {createWorker} from '../worker.mjs';
const port=Number(process.env.DC_TRIAL_PORT||48372);
export const host='127.0.0.1:'+port,origin='http://'+host;
const db=database(':memory:',false),env=fixture(db);
const file=path=>readFileSync(new URL(path,import.meta.url));
db.db.exec(file('schema.sql').toString());
db.db.exec('UPDATE dc_gate SET opened=1');
Object.assign(env,{MODE:'invitation',PILOT_ORIGIN:env.MEMBER_ORIGIN});
const files=new Map();
const pinned='854cb4d88fc2552751efbf31b853164c0ccaa764';
function asset(name){
 // Optional pre-extracted test fixtures for environments without a git checkout.
 if(process.env.DC_TRIAL_FIXTURES==='1')return file('../snapshot/'+name);
 const path=name==='ja.html'?'mypage/index.html':name==='en.html'?'en/mypage/index.html':'mypage/'+name;
 return execFileSync('git',['show',pinned+':'+path],{cwd:new URL('.',import.meta.url),maxBuffer:16*1024*1024});
}
for(const path of ['desk.css','header.css','header.js','data.js','engineers.webp'])
 files.set('/mypage/'+path,asset(path));
for(const path of ['member-desk.mjs','catalog.mjs'])files.set('/'+path,file('../'+path));
files.set('/mypage/linked.mjs',file('linked.mjs').toString().replace('const trial=null;',`const trial={
 address:'demo@example.invalid',
 capture(result){
   if(!result.localCode)throw Error('limited');
   this.code=result.localCode;this.link=result.localLink;
 },
 inbox(){return '<div class="dc-letter"><small>'+t('受信メールの見本','Sample inbox')+'</small><strong>'+esc(this.code)+'</strong><a class="secondary wide" href="'+esc(this.link)+'">'+t('コードを自動入力','Fill in code')+'</a></div>'}
};`));
for(const lang of ['ja','en']){
 const src=asset(lang+'.html').toString()
   .replace('<script src="/assets/js/site-search.js" defer></script>','')
   .replace('<script src="/mypage/desk.js"></script>','<script type="module" src="/mypage/linked.mjs"></script>')
   .replace(/<img [^>]*site-logo-dcl.png[^>]*>/g,'')
   .replace(/<title>[^<]*<\/title>/,'<title>Local test | Denki Control</title>');
 files.set((lang==='en'?'/en':'')+'/mypage/',src);
 files.set((lang==='en'?'/en':'')+'/account-check/',src);
}
export async function handle(req,res){
 res.setHeader('Cache-Control','no-store');
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('Referrer-Policy','no-referrer');
 res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' blob: data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
 const fail=n=>{res.statusCode=n;res.end('{}')};
 if(req.headers.host!==host)return fail(403);
 const path=req.url.split('?')[0];
 if(req.method==='GET'&&files.has(path)){
   res.setHeader('Content-Type',path.endsWith('.css')?'text/css':path.endsWith('.webp')?'image/webp':path.endsWith('/')?'text/html; charset=utf-8':'text/javascript');
   return res.end(files.get(path));
 }
 if(req.method!=='POST'||!/^\/member-api\/(request|prefill|verify|session-check|me|name-check|profile|close|restore|logout|logout-all)$/.test(path))return fail(404);
 if(req.headers.origin!==origin||req.headers['x-dc-account']!=='1'||req.headers['content-type']!=='application/json')return fail(403);
 let body='',size=0;req.setEncoding('utf8');
 for await(const chunk of req){size+=Buffer.byteLength(chunk);if(size>150000)return fail(413);body+=chunk}
 const pending=[];
 let inbox;
 const worker=createWorker({mail:async(_,init)=>{
   const mail=JSON.parse(init.body);
   if(!mail.to[0].endsWith('.invalid'))throw Error('outside trial');
   const link=mail.text.split('\n').find(line=>line.startsWith(env.MEMBER_ORIGIN+'/'));
   if(!link||!mail.html.includes('href="'+link+'"'))throw Error('mail link mismatch');
   const target=new URL(link);
   if(!/^\/(en\/)?account-check\/$/.test(target.pathname)||!/^#fill=[a-f0-9]{72}$/.test(target.hash))throw Error('bad destination');
   inbox={localCode:mail.text.match(/\b\d{8}\b/)[0],localLink:target.pathname+target.hash};return new Response('{}');
 }});
 const reply=await worker.fetch(new Request(env.MEMBER_ORIGIN+path,{method:'POST',body,headers:{
   'Content-Type':'application/json','X-DC-Account':'1',Origin:env.MEMBER_ORIGIN,'CF-Connecting-IP':'127.0.0.1',
   Cookie:req.headers.cookie||''}}),env,{waitUntil:task=>pending.push(task)});
 await Promise.all(pending);
 const json=await reply.json();
 // Only the local caller gets its own synthetic message. No global inbox or code logs.
 if(inbox&&path==='/member-api/request')Object.assign(json,inbox);
 res.setHeader('Content-Type','application/json');
 const cookies=reply.headers.getSetCookie();if(cookies.length)res.setHeader('Set-Cookie',cookies);
 res.statusCode=reply.status;res.end(JSON.stringify(json));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
const server=createServer((req,res)=>handle(req,res).catch(()=>{res.statusCode=500;res.end('{}')}));
server.listen(port,'127.0.0.1',()=>console.log(origin+'/mypage/'));
server.on('close',()=>db.db.close());
}
