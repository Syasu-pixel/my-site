// Release candidate uses reviewed V39 presentation assets with real same-origin authenticated UI.
import {assets as baseline} from './build.mjs';
import {readFileSync,readdirSync,writeFileSync,statSync} from 'node:fs';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
export function v39Assets(){
 const a=baseline();
 const source=readFileSync(new URL('./v39-client.mjs',import.meta.url),'utf8');
 if(!source.includes("fetch('/member-api/'+route")||/function previewUser|const reviewKey=|support-preview\.mjs|sessionStorage|localStorage|enterPreview/.test(source))throw Error('unsafe client');
 a['/mypage/linked.mjs']=source;
 // The V39 UI builds its four published games itself; do not serve former game metadata or preview links.
 const old=a['/mypage/data.js'];const games=old.match(/,\s*"games": \[\s*[\s\S]*?\n  \]\n};/);
 if(!games||!old.includes('deskData.games.push('))throw Error('unexpected historical game data');
 a['/mypage/data.js']=old.replace(games[0],', \"games\": []\n};').replace(/\ndeskData\.games\.push\([^\n]*\);\n?/, '\n');
 if(/hushed-ridge-8788\.chatgpt\.site|denko-biyori|factory-tycoon|circuit-rush/.test(a['/mypage/data.js']))throw Error('retired game metadata in candidate');
 // Existing canonical favorite with new EN translation; keep pinned layout intact.
 const stripperFrom="[\"stripper\",\"電気工事向けストリッパーの選び方と用途別の8機種｜VA線・細線・外被剥きで失敗しない判断軸\",\"電気工事向けストリッパーの選び方と用途別の8機種｜VA線・細線・外被剥きで失敗しない判断軸 (JA)\",\"\",false]";
 const stripperTo="[\"stripper\",\"電気工事向けストリッパーの選び方と用途別の8機種｜VA線・細線・外被剥きで失敗しない判断軸\",\"How to Choose a Wire Stripper | AWG, mm², NM-B, NYM and VVF\",\"\",true]";
 if(a['/mypage/data.js'].split(stripperFrom).length!==2)throw Error('Missing or duplicate reviewed stripper title');
 a['/mypage/data.js']=a['/mypage/data.js'].replace(stripperFrom,stripperTo);
 // One newly published canonical article, absent from the pinned layout data.
 if(a['/mypage/data.js'].includes('"torque-screwdriver-comparison"'))throw Error('duplicate torque article');
 a['/mypage/data.js']+='\ndeskData.articles.push(["torque-screwdriver-comparison","制御盤・端子台向けトルクドライバーの選び方｜4機種比較","制御盤・端子台向けトルクドライバーの選び方｜4機種比較 (JA)","/assets/images/torque-screwdriver-comparison/torque-ogp.png",false]);\n';
 if(/hushed-ridge-8788\.chatgpt\.site|denko-biyori|factory-tycoon|circuit-rush/.test(a['/mypage/data.js']))throw Error('retired game metadata in candidate');
 const dir=fileURLToPath(new URL('./v39-assets/',import.meta.url));
 function walk(relative=''){
  for(const filename of readdirSync(join(dir,relative))){
   const path=join(relative,filename),absolute=join(dir,path);
   if(statSync(absolute).isDirectory()){walk(path);continue}
   if(/^favorite-thumbs-pack\/\d{2}\.json$/.test(path)){
    const pack=JSON.parse(readFileSync(absolute,'utf8'));
    if(!pack||Array.isArray(pack)||Object.keys(pack).length>80)throw Error('invalid thumbnail source pack');
    for(const [name,data] of Object.entries(pack)){
     const key='/mypage/favorite-thumbs/'+name;
     if(!/^[a-f0-9]{24}\.webp$/.test(name)||typeof data!=='string'||!(/^[A-Za-z0-9+/]+={0,2}$/).test(data)||Object.hasOwn(a,key))throw Error('invalid or duplicate thumbnail');
     const binary=Buffer.from(data,'base64');if(binary.toString('base64')!==data||binary.length>180000||binary.toString('ascii',0,4)!=='RIFF'||binary.toString('ascii',8,12)!=='WEBP')throw Error('invalid thumbnail bytes');
     a[key]=data;
    }
    continue;
   }
   if(!/^[A-Za-z0-9_.\/-]+$/.test(path)||!(/\.(mjs|css|webp|svg)$/.test(path)))throw Error('unexpected asset '+path);
   const content=readFileSync(absolute);
   a['/mypage/'+path]=content.toString(path.endsWith('.webp')?'base64':'utf8');
  }
 }
 walk();
 // Use existing production html/auth header/footer untouched. Add only account support styles.
 a['/mypage/desk.css']+='\n'+readFileSync(new URL('./account.css',import.meta.url),'utf8');
 return a;
}
export function v39Entry(){
 if(process.env.DC_TRIAL_FIXTURES==='1')throw Error('fixture build disabled');
 const output="import {service} from './service.mjs';\nexport default service("+JSON.stringify(v39Assets())+");\n";
 if(Buffer.byteLength(output)>16*1024*1024)throw Error('candidate asset budget');
 return output;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const entry=v39Entry();writeFileSync(new URL('./entry-v39.generated.mjs',import.meta.url),entry,{flag:'wx'});console.log('bytes',Buffer.byteLength(entry),'sha256',createHash('sha256').update(entry).digest('hex'));
}
