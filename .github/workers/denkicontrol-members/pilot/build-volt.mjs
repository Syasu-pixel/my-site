import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const revision='3c35dc81d763fd86b293e15f7a47b6b647214321';
const read=k=>process.env.DC_TRIAL_FIXTURES==='1'?readFileSync(new URL('../snapshot/volt/'+k,import.meta.url),'utf8'):
 execFileSync('git',['show',revision+':games/volt-rush/'+k],{encoding:'utf8',cwd:new URL('.',import.meta.url)});
export function verifierSource(){
 const wrap=(k,names)=>'(()=>{\n'+read(k+'.js').replace(/^export \{W,H\};/m,'').replace(/^export /gm,'')
 .replace(/^import (.*?) from '\.\/(world|training).*';/gm,'const $1=volt_$2;')+'\nreturn {'+names+'};})()';
 return 'const volt_world='+wrap('world','createWorld,W,H,MAP_COUNT')+';\nconst volt_training='+wrap('training','baseline,stats,botStats,botTier')+
 ';\nconst voltEngine='+wrap('engine','REVISION,FPS,dayJST,daySeed,replay,Run')+';\n';
}
export function voltAssets(){
 const dir='/trial/volt/',out={};
 for(const k of 'engine.js world.js training.js machines.js pad.js controllerUI.js art.js data.js music.js radar.js inventory.js rush.css'.split(' '))out[dir+k]=read(k);
 out[dir+'client.js']=readFileSync(new URL('./volt-client.mjs',import.meta.url),'utf8');
 out[dir+'play.html']=read('play.html').replace('<script src="../stage.js"></script>','').replace('noindex,follow','noindex,nofollow');
 let src=read('rush.js');
 function splice(start,end,replacement){
  const i=src.indexOf(start),j=src.indexOf(end,i+start.length);
  if(i<0||j<0)throw Error(start);
  src=src.slice(0,i)+replacement+src.slice(j);
 }
 splice('async function api(','function ranks()', '');
 splice(" '<div class=\"reg\">'+(s.retired?", " btn('retry',",`
 '<div class="reg"><p>'+({local:l('端末のみ','Local only'),old:l('自己ベスト更新なし','Best unchanged'),pending:l('照合中…','Verifying…'),ok:l('自己ベスト更新','New personal best'),error:l('未登録・照合できませんでした','Could not verify this run')}[submit]||'')+(session?.place?' ・ '+l('試験ランキング '+session.place+'位','Trial rank #'+session.place):'')+'</p></div>'+
`);
 splice('async function send()', 'function choice(',`async function recordVolt(run,ticket,inputs){
  try{const r=await finishVolt(ticket,run,inputs);if(game!==run)return;submit=r.status;if(ticket)ticket.place=r.place}
  catch{if(game!==run)return;submit='error'}
  if(view==='result')draw();
 }
`);
 src=src.replace("const prefs=parent.gamePref;",`let language=new URLSearchParams(location.search).has('en')?'en':'ja';
 const prefs={current:()=>language,select:v=>{language=v;window.dispatchEvent(new Event('arcade-language'))}};`)
 .replace("case 'send':send();break;",'')
 .replace("api({action:'start',mode,speed,revision:REVISION})","startVolt(mode,speed,kit,map)")
 .replace('kit,profile.mask,fx,map,loadout(team,kit),REVISION,partMask(team)','kit,0,fx,map,undefined,REVISION,0')
 .replace('if(!game.part&&(runRound','if(!session?.id&&!game.part&&(runRound')
 .replace("submit='';jingle(s.phase==='won');switchTo('result')","submit='pending';jingle(s.phase==='won');switchTo('result');recordVolt(s,session,log)")
 .replace("await api(null,'?mode='+rank+'&speed='+boardSpeed)","await topVolt(rank,boardSpeed)")
 .replace('if(id!==reqId||!el.isConnected)return;',`if(id!==reqId||!el.isConnected)return;
 if(!local){
  el.replaceChildren();
  for(const r of d.results){
   const p=document.createElement('p');if(r.mine)p.className='mine';
   p.textContent='#'+r.place+'  '+r.nickname+'  '+boardScore(r.score);el.append(p);
  }
  if(!d.results.length)el.textContent=l('まだ記録がありません','No scores yet');
  return;
 }`)
 .replace("'<div class=\"menu\">'","'<div class=\"menu\"><p class=\"fine\">'+l('会員試験版 · 初期能力で競います。自己ベスト更新時に操作を照合し、表示名と記録を掲載します。','Trial · Base stats. New bests send inputs for verification and show your name and record.')+'</p>'")
 .replace('}catch{if(el.isConnected)el.innerHTML=',`}catch(err){
  if(id!==reqId||!el.isConnected)return;
  if(err.message==='login'){
   const link=document.createElement('a');link.href=lang==='ja'?'/mypage/#login':'/en/mypage/#login';
   link.textContent=l('ログインして試験ランキングを見る','Sign in to view trial rankings');
   el.replaceChildren(link);return;
  }
  el.innerHTML=`)
 .replaceAll("'vr1.'","'vr.pilot.v11.'");
 if(/https:|X-Volt-Player|await api\(|parent.gamePref|send\(\)/.test(src)||!src.includes('recordVolt(s,session,log)'))throw Error('unexpected game version');
 out[dir+'rush.js']="import {startVolt,topVolt,finishVolt} from './client.js';\n"+src;
 return out;
}