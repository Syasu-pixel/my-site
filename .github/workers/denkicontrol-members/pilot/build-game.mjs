import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const revision='3c35dc81d763fd86b293e15f7a47b6b647214321';
export function gameAssets(){
 const base='/trial/shiwake/';
 const assets={};
 for(const name of ['game.js','style.css','play.html','shift.js','contest.js','locales.js','line.js','sound.js','controls.js']){
  const raw=process.env.DC_TRIAL_FIXTURES==='1'?readFileSync(new URL('../snapshot/game/'+name,import.meta.url),'utf8'):
    execFileSync('git',['show',revision+':games/shiwake-line/'+name],{cwd:new URL('.',import.meta.url),encoding:'utf8'});
  assets[base+name]=raw;
 }
 assets[base+'play.html']=assets[base+'play.html'].replace('../stage.js','./trial.js').replace(/<button data-mode="today"[^>]*><\/button>/,'');
 assets[base+'trial.js']=`let lang=location.search==='?en'?'en':'ja';
 document.documentElement.lang=lang;
 window.gamePref={current:()=>lang,select(value){lang=value==='en'?'en':'ja';window.dispatchEvent(new Event('arcade-language'))}};`;
 assets[base+'ranking.js']=readFileSync(new URL('./game-client.mjs',import.meta.url),'utf8');
 assets[base+'game.js']=assets[base+'game.js'].replaceAll('denki.line.v1.','dc.pilot.line.v2.');
 // Keep trial input and results on this origin. The optional soundtrack is excluded.
 assets[base+'style.css']+='\n#listen,#musicControl{display:none!important}';
 assets[base+'sound.js']=assets[base+'sound.js'].replace(/export async function playSong[\s\S]*$/,'export async function playSong(){}');
 return assets;
}
