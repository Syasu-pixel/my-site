import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
import {integratedEntry} from './build-integrated.mjs';
import {database,fixture} from '../sqlite-test.mjs';

test('one pilot entry: member desk, restricted score review and scheduled backup',async t=>{
 const {outputFiles}=await build({stdin:{contents:integratedEntry(),resolveDir:fileURLToPath(new URL('.',import.meta.url))},bundle:true,format:'esm',write:false});
 const site=(await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))).default;
 const db=database(':memory:',false),host='https://denkicontrol-members-pilot.syasuta0819.workers.dev';
 t.after(()=>db.db.close());
 for(const name of ['schema','operator','leaderboard','evidence'])db.db.exec(readFileSync(new URL(name+'.sql',import.meta.url),'utf8'));
 const env={...fixture(db),MODE:'invitation',MEMBER_ORIGIN:host,PILOT_ORIGIN:host,PILOT_DESK_ENABLED:'1'};
 const get=(path,extra={})=>site.fetch(new Request(host+path,{headers:{'X-Pilot-Desk':'1','Sec-Fetch-Site':'same-origin'}}),{...env,...extra});
 assert.equal((await get('/ops/members.html')).status,404);
 env.PILOT_OPERATOR_ENABLED='1';
 for(const path of ['/mypage/','/en/mypage/','/ops/members.html'])assert.equal((await get(path)).status,200);
 for(const path of ['/ops/members','/ops/scores'])assert.equal((await get(path)).status,401);
 assert.equal((await get('/ops/members.html',{MODE:'owners'})).status,404);
 const store=new Map();
 await site.scheduled({}, {...env,PILOT_BACKUP_ENABLED:'1',PILOT_BACKUP_KEY:'d'.repeat(64),
  PRIVATE_PILOT_BACKUPS:{put:(k,v)=>store.set(k,v),get:k=>({arrayBuffer:()=>store.get(k).buffer})}});
 assert.equal(store.size,1);
 assert.equal(db.db.prepare('SELECT opened FROM dc_gate').get().opened,0);
});
