import {voltAssets,verifierSource} from './build-volt.mjs';
import {gameAssets} from './build-game.mjs';
// Node only. Build a separate pilot entry, never the public or owner Worker.
import {buildAssets} from './build-desk.mjs';
import {operatorUI} from './operator-ui.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
export function integratedEntry(){
 const pinned='f4eb4bb716557507cc0d24db45a54c081dc518ed';
 const dashboard=process.env.DC_TRIAL_FIXTURES==='1'
  ?JSON.parse(readFileSync(new URL('../snapshot/dashboard.json',import.meta.url),'utf8'))
  :['members.html','members.mjs','admin-shell.css','members.css'].map(name=>
   execFileSync('git',['show',pinned+':admin/'+name],{cwd:new URL('.',import.meta.url),encoding:'utf8'}));
 return `import {withDesk} from './desk-worker.mjs';
import {operatorRequest} from './operator.mjs';
import {weeklyRehearsal,rehearsalCron} from './storage-preview.mjs';
import {ready} from '../auth.mjs';
${verifierSource()}
const site=withDesk(${JSON.stringify({...buildAssets(),...gameAssets(),...voltAssets()})});
const ops=${JSON.stringify(operatorUI(...dashboard))};
export default {
 async scheduled(event,env,ctx){
  if(event?.cron===rehearsalCron){
   if(env.MODE!=='invitation'||env.PILOT_ORIGIN!=='https://denkicontrol-members-pilot.syasuta0819.workers.dev')throw Error('pilot only');
   return weeklyRehearsal(event,env.PRIVATE_PILOT_BACKUPS);
  }
  return site.scheduled(event,env,ctx);
 },
 async fetch(request,env,ctx){
  const url=new URL(request.url);
  if(!url.pathname.startsWith('/ops/'))return site.fetch(request,{...env,VOLT_ENGINE:voltEngine},ctx);
  if(env.MODE!=='invitation'||env.PILOT_DESK_ENABLED!=='1'||env.PILOT_OPERATOR_ENABLED!=='1'||!ready(env,url))
    return new Response(null,{status:404,headers:{'Cache-Control':'no-store'}});
  return operatorRequest(request,env.MEMBERS,ops,env.PRIVATE_PILOT_BACKUPS,env.PILOT_BACKUP_KEY===env.MEMBER_KEY?null:env.PILOT_BACKUP_KEY);
 }
};`;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 if(process.env.DC_TRIAL_FIXTURES==='1')throw Error('test snapshots cannot be deployed');
 writeFileSync(new URL('integrated.generated.mjs',import.meta.url),integratedEntry(),{flag:'wx'});
}
