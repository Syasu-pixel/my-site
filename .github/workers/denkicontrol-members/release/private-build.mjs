// First deployment only. No custom domain, workers.dev URL, preview URLs or schedules.
import {writeFileSync,readFileSync,existsSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {entry} from './build.mjs';
export function privateConfig(id){
 if(!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id||''))throw Error('Expected the new live D1 UUID');
 const template=readFileSync(new URL('wrangler.example.toml',import.meta.url),'utf8');
 const text=template.replace(/^routes = .*$/m,'routes = []').replace(/^crons = .*$/m,'crons = []').replace('REPLACE_WITH_NEW_DATABASE_ID',id);
 for(const line of ['name = "denkicontrol-member-service"','workers_dev = false','preview_urls = false','compatibility_flags = ["fetch_redirect_error"]','routes = []','crons = []','PUBLIC_SIGNUP = "0"','RETIRE_ENABLED = "0"','ADMIN_READ_ENABLED = "0"','database_name = "denkicontrol-members-live"','database_id = "'+id+'"','bucket_name = "denkicontrol-members-live-private"']){
  if(text.split('\n').filter(s=>s===line).length!==1)throw Error('Unexpected private deployment configuration');
 }
 return text;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const config=privateConfig(process.env.DC_LIVE_DATABASE_ID);
 const files=[['wrangler.private.generated.toml',config],['entry.generated.mjs',entry()]];
 for(const [name] of files)if(existsSync(new URL(name,import.meta.url)))throw Error('Use a clean build directory');
 for(const [name,content] of files)writeFileSync(new URL(name,import.meta.url),content,{flag:'wx',mode:0o600});
}
