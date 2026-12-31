// Optional final overlay for the already verified Pages build. Disabled until review.
import {readFileSync,realpathSync} from 'node:fs';
import {resolve} from 'node:path';
import {entrances,isSharedEntrancePath,arcadePages,recoverMemberFooters} from './entrance.mjs';
import {assets} from './build.mjs';
import {origin} from './service.mjs';

const generated=['index.html','en/index.html','privacy-policy/index.html','en/privacy-policy/index.html'];
const arcade=arcadePages;
export function prepareEntrances(pending,site,root,state=JSON.parse(readFileSync(new URL('./site-state.json',import.meta.url))),scope=generated){
 if(!state||typeof state.entrances!=='boolean'||Object.keys(state).length!==1)throw Error('Invalid member configuration');
 if(!state.entrances)return [];
 if(process.env.DC_TRIAL_FIXTURES==='1')throw Error('Cannot publish test fixtures');
 const desk=assets();
 if(!Array.isArray(scope)||new Set(scope).size!==scope.length||scope.some(path=>typeof path!=='string'||!isSharedEntrancePath(path)||arcade.includes(path))||generated.some(path=>!scope.includes(path)))throw Error('Invalid reviewed shared-header scope');
 const updates=[...scope,...arcade].map(path=>{
  const found=pending.filter(p=>p.path===path);
  const isArcade=arcade.includes(path);
  if(found.length!==Number(!isArcade))throw Error('Unexpected input: '+path);
  const output=resolve(site,path);
  if(realpathSync(output)!==output)throw Error('Unexpected publication symlink');
  const input=isArcade?readFileSync(output):found[0].bytes;
  if(isArcade&&!input.equals(readFileSync(resolve(root,path))))throw Error('Unexpected arcade page change');
  const html=input.toString('utf8');
  if(path.includes('privacy-policy/')){
   const terms=readFileSync(new URL(path.startsWith('en/')?'./en.html':'./ja.html',import.meta.url),'utf8');
   if(html.split(terms).length!==2)throw Error('Membership terms do not match release');
  }
  const after=entrances(path,html,desk);
  for(const part of ['main','script','footer']){
   const re=new RegExp('<'+part+'\\b[\\s\\S]*?</'+part+'>','g');
   if(JSON.stringify(html.match(re))!==JSON.stringify((part==='script'?after:recoverMemberFooters(after)).match(re)))throw Error('Unexpected change to '+part);
  }
  if(!after.includes(origin+'/')||after.includes('data-dc-members-preview'))throw Error('Missing service');
  return {path,bytes:Buffer.from(after)};
 });
 for(const item of updates){
  const i=pending.findIndex(p=>p.path===item.path);
  if(i===-1)pending.push(item);
  else pending[i]=item;
 }
 return updates.map(item=>item.path);
}
