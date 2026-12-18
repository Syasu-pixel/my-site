import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

// Offline preflight. Supply the actual rendered pages from a proposed release.
export function checkRegistration(ja,en,jaPolicy,enPolicy){
 const failures=[];
 for(const [lang,html,policy,path,title] of [
  ['ja',ja,jaPolicy,'/privacy-policy/','会員利用規約'],
  ['en',en,enPolicy,'/en/privacy-policy/','Membership terms']
 ]){
  const expected='https://denkicontrol.com'+path+'#member-terms';
  const links=[...html.matchAll(/<a\b[^>]*\shref=["']([^"']*#member-terms)["']/gi)];
  if(links.length!==1||links[0][1]!==expected)failures.push(lang+' registration link');
  const sections=[...policy.matchAll(/<section\b[^>]*\sid=["']member-terms["'][^>]*>([\s\S]*?)<\/section>/gi)];
  if(sections.length!==1||!sections[0][1].includes(title))failures.push(lang+' membership section');
  const blocks=[...policy.matchAll(/<section\b[^>]*\sid=["']member-([^"']+)["'][^>]*>([\s\S]*?)<\/section>/gi)];
  for(const part of ['privacy','retention','safety']){
   const group=blocks.filter(b=>b[1]===part);
   if(group.length!==1||!group[0][2].trim())failures.push(lang+' '+part);
  }
  const retention=blocks.find(b=>b[1]==='retention')?.[2]??'';
  if(!(lang==='ja'?/13世代[\s\S]*?91日/:/13 encrypted weekly copies[\s\S]*?91 days/i).test(retention))
   failures.push(lang+' backup retention');
  if(/一般受付前の確認案|Pre-launch draft|Draft membership terms|個人情報の取り扱い（案）|試験環境では|during testing|private test site/i.test(html+blocks.map(b=>b[2]).join(' ')))failures.push(lang+' draft');
 }
 return failures;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const files=process.argv.slice(2);
 if(files.length!==4)throw Error('Expected JA and EN registration HTML followed by JA and EN policy HTML');
 const failures=checkRegistration(...files.map(path=>readFileSync(resolve(path),'utf8')));
 if(failures.length){console.error(failures.join('\n'));process.exitCode=1}
}
