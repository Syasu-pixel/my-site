// Local isolated browser rehearsal only. This file is never included in a Worker artifact.
import http from 'node:http';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {database,fixture} from '../sqlite-test.mjs';
import {v39Assets} from './v39-build.mjs';
import {service,origin} from './service.mjs';
import {acceptSnapshot} from '../software-notices/snapshot.mjs';
import {createHmac} from 'node:crypto';
const store=database(':memory:',false),mail=[],files=new Map(),now=Math.floor(Date.now()/1000),target='test@example.invalid';
for(const path of ['../pilot/schema.sql','../pilot/leaderboard.sql','notifications.sql','../appearance-schema.sql','../software-notices/schema.sql','../support/schema.sql'])store.db.exec(readFileSync(new URL(path,import.meta.url),'utf8'));
store.db.exec("CREATE TABLE dc_owner_check_receipt (id TEXT PRIMARY KEY CHECK(length(id)=32 AND id NOT GLOB '*[^0-9a-f]*'), consumed_at INTEGER NOT NULL) STRICT");
const bucket={async put(id,data){files.set(id,new Uint8Array(data))},async get(id){const b=files.get(id);return b?{size:b.length,arrayBuffer:async()=>b.buffer}:null},async delete(id){files.delete(id)}};
const env={...fixture(store),RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:{},PUBLIC_SIGNUP:'0',CHECK_ADDRESS:target,OWNER_CHECK_INVITE:JSON.stringify({email:target,id:'b'.repeat(32),start:now-5,end:now+600}),
 MEMBER_APPEARANCE_ENABLED:'1',MEMBER_APPEARANCE_BUCKET:bucket,MEMBER_SOFTWARE_CATALOG_ENABLED:'1',MEMBER_BADGE_GROWTH_ENABLED:'1',MEMBER_SUPPORT_ENABLED:'1',MEMBER_RECOVERY_REQUIRED:'1',SOFTWARE_OWNER_TEST_ENABLED:'1',SOFTWARE_AUDIT_KEY:'a'.repeat(64),SOFTWARE_UNSUBSCRIBE_KEY:'3'.repeat(64)};
globalThis.fetch=async(url,init)=>{assert.equal(url,'https://api.resend.com/emails');const body=JSON.parse(init.body);assert.deepEqual(body.to,[target]);mail.push(body);return Response.json({id:'synthetic-'+mail.length})};
const records=JSON.parse(readFileSync(new URL('../software-notices/snapshot-test-fixture.json',import.meta.url),'utf8'));
const raw=JSON.stringify({stamp:now,records}),signature=createHmac('sha256',Buffer.from(env.SOFTWARE_AUDIT_KEY,'hex')).update(raw).digest('hex');await acceptSnapshot(env,raw,signature,now);
const site=service(v39Assets());
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const portArg=process.argv.indexOf('--port');
const port=Number(portArg>=0?process.argv[portArg+1]:process.env.PORT||4173);
const server=http.createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://127.0.0.1:'+port);if(url.pathname==='/test-mailbox'){
    res.setHeader('Content-Type','text/html; charset=utf-8');res.setHeader('Cache-Control','no-store');
    res.end('<h1>Synthetic local mailbox — never live</h1>'+mail.map(m=>'<article><h2>'+escape(m.subject)+'</h2><pre>'+escape(m.text)+'</pre></article>').join(''));return;
  }
  const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>900000){res.writeHead(413);res.end();return}chunks.push(chunk)}
  const headers=new Headers();for(const [k,v] of Object.entries(req.headers))if(typeof v==='string'&&!['host','connection','content-length','origin'].includes(k))headers.set(k,v);
  // Loopback-only fixture translates its own browser origin to the production-shaped request.
  if(req.method==='POST'){if(!req.headers.origin||new URL(req.headers.origin).hostname!=='127.0.0.1'){res.writeHead(403);res.end();return}headers.set('Origin',origin)}
  headers.set('CF-Connecting-IP','192.0.2.1');
  const pending=[],r=await site.fetch(new Request(origin+url.pathname+url.search,{method:req.method,headers,...(req.method==='POST'?{body:Buffer.concat(chunks)}:{})}),env,{waitUntil:p=>pending.push(p)});
  await Promise.all(pending);
  const out=Object.fromEntries(r.headers.entries());delete out['set-cookie'];const cookies=r.headers.getSetCookie();if(cookies.length)out['set-cookie']=cookies;
  res.writeHead(r.status,out);res.end(Buffer.from(await r.arrayBuffer()));
 }catch(e){console.error('local rehearsal failure:',e.message);res.writeHead(500);res.end('Local rehearsal failure')}
});
server.listen(port,'0.0.0.0',()=>console.log('V39 local isolated rehearsal at http://127.0.0.1:'+port));
