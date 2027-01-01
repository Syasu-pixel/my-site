// Distinct stable product names and official release tables only; no user-defined source.
const ensure=(ok,label)=>{if(!ok)throw Error(label)};
const text=s=>s.replace(/<[^>]*>/g,'').replace(/&nbsp;|&#160;/gi,' ').replace(/&amp;/gi,'&').replace(/\s+/g,' ').trim();
const exact={is8000:'IS8000 統合計測ソフトウェアプラットフォーム',cdv:'IS8002CDV Classic Data Viewer',wtviewe:'WTViewerE 761941 バージョンアップ版',xviewer:'Xviewer 701992（バージョンアップ版）'};
export const extraIds=Object.freeze([...Object.keys(exact),'kicad','freecad','jwcad']);
const iso=(y,m,d)=>{const v=`${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;ensure(Number.isFinite(Date.parse(v))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v,'date');return v};
export function parseYokogawa(id,html){
 ensure(Object.hasOwn(exact,id),'product');const matches=[];
 for(const row of html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)){
  const cells=[...row[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(m=>text(m[1]));
  if(cells.length!==4||cells[1]!==exact[id]||cells[3]!=='ソフトウェア')continue;
  const d=/^(20\d{2})年(\d{1,2})月(\d{1,2})日$/.exec(cells[0]);ensure(d,'date');
  const v=cells[2];ensure((id==='is8000'?/^v\d+\.\d+\.\d+\.\d+$/:/^\d+(?:\.\d+){1,3}$/).test(v),'version');matches.push([v,iso(d[1],d[2],d[3])]);
 }
 ensure(matches.length,'missing product');matches.sort((a,b)=>b[1].localeCompare(a[1]));ensure(matches.filter(x=>x[1]===matches[0][1]).length===1,'ambiguous latest');return matches[0];
}
export function parseKiCad(html){
 const a=[...html.matchAll(/<h2\b[^>]*id=["']_stable_release["'][^>]*>\s*Stable Release\s*<\/h2>[\s\S]*?<p>\s*Current Version:\s*<strong>(\d+\.\d+\.\d+)<\/strong>\s*<\/p>/gi)];ensure(a.length===1,'stable version');const v=a[0][1];
 ensure(html.includes('https://github.com/KiCad/kicad-source-mirror/releases/download/'+v+'/kicad-'+v+'-x86_64.exe'),'stable installer mismatch');return [v,null];
}
export function parseFreeCAD(html){
 const a=[...html.matchAll(/<p\b[^>]*class=["']release-title["'][^>]*>\s*<strong>Download (\d+(?:\.\d+){1,2})<\/strong>\s*<span>([A-Za-z]+) (\d{1,2}), (20\d{2})<\/span>\s*<\/p>/gi)];ensure(a.length===1,'current release');const [,v,month,d,y]=a[0];const m=['January','February','March','April','May','June','July','August','September','October','November','December'].indexOf(month)+1;ensure(m,'month');
 ensure(html.includes('https://github.com/FreeCAD/FreeCAD/releases/download/'+v+'/FreeCAD_'+v+'-Windows-x86_64-installer.exe'),'stable installer mismatch');return [v,iso(y,m,d)];
}
export function parseJwCad(html){
 const clean=html.replace(/<!--[\s\S]*?-->/g,'');
 ensure(/<meta\b[^>]*charset=Shift_JIS[\s\S]*?>/i.test(clean)&&/<title>\s*ダウンロード\s*<\/title>/i.test(clean),'Jw_cad page identity');
 const match=[...clean.matchAll(/Jw_cadの最新版\s+Version\s+(\d+\.\d{2}(?:\.\d)?)\((20\d{2})\/(\d{1,2})\/(\d{1,2})\)\s*は下記のサイトから\s*<br\s*\/?>\s*ダウンロードしてください\s*\((jww[0-9]+\.exe)\s+[0-9,]+\s+Bytes\)/gi)];
 ensure(match.length===1,'Jw_cad exact latest');const [,v,y,m,d,file]=match[0];
 const bare=v.replaceAll('.','');ensure(file==='jww'+bare+'.exe'||v.split('.').length===2&&file==='jww'+bare+'0.exe','Jw_cad installer version');
 const links=[...clean.matchAll(/<a\b[^>]*href=["']https:\/\/www\.jwcad\.net\/download\/([^"']+)["'][^>]*>[^<]*<\/a>/gi)].filter(a=>a[1]===file);ensure(links.length===1,'Jw_cad installer link');
 return [v,iso(y,m,d)];
}
export function parseJwCadHistory(html){
 const clean=html.replace(/<!--[\s\S]*?-->/g,'');
 ensure(/<meta\b[^>]*charset=Shift_JIS[\s\S]*?>/i.test(clean)&&/<title>\s*バージョン情報\s*<\/title>/i.test(clean),'Jw_cad history identity');
 const starts=[...clean.matchAll(/<a\b[^>]*name=["']NewVersion["'][^>]*>\s*最新バージョンの変更点\s*<\/a>/gi)];
 const ends=[...clean.matchAll(/<a\b[^>]*name=["']VerHistory["'][^>]*>\s*バージョ\s*ン履歴\s*<\/a>/gi)];
 ensure(starts.length===1&&ends.length===1&&starts[0].index<ends[0].index,'Jw_cad history boundaries');
 const top=clean.slice(starts[0].index+starts[0][0].length,ends[0].index);
 const rows=[...top.matchAll(/◆Version\s+(\d+\.\d{2}(?:\.\d)?)\s*での変更点は以下のとおりです。\s*[（(](20\d{2})\/(\d{1,2})\/(\d{1,2})[）)]/g)];
 ensure(rows.length===1,'Jw_cad history current release');
 const [,v,y,m,d]=rows[0];return [v,iso(y,m,d)];
}
export function parseExtra(id,html,prior){let r=id==='kicad'?parseKiCad(html):id==='freecad'?parseFreeCAD(html):id==='jwcad'?parseJwCad(html):parseYokogawa(id,html);if(r[1]===null&&prior?.version===r[0])r[1]=prior.released_on;return r;}
