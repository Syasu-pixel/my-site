const owner='openscad/openscad';
function assert(x,m){if(!x)throw new Error(m)}
function v(tag){const m=/^openscad-(20\d{2})\.(0[1-9]|1[0-2])$/.exec(tag);assert(m,'not exact stable year.month tag');return Number(m[1])*12+Number(m[2]);}
function stamp(s,now){assert(typeof s==='string'&&/^20\d\d-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(s),'date format');let d=new Date(s);assert(Number.isFinite(+d)&&d.toISOString().replace('.000','')===s&&+d<=+now,'invalid or future date');return s}
function essential(r,now){
 assert(r&&r.draft===false&&r.prerelease===false,'not stable');
 assert(Number.isSafeInteger(r.id)&&r.id>0,'release id');
 v(r.tag_name);const ver=r.tag_name.slice('openscad-'.length);
 assert(r.name===`OpenSCAD ${ver}`,'wrong product name');
 assert(r.html_url===`https://github.com/${owner}/releases/tag/${r.tag_name}`,'wrong product release URL');
 assert(r.url===`https://api.github.com/repos/${owner}/releases/${r.id}`,'wrong product API URL');
 stamp(r.published_at,now);
 const expected=`OpenSCAD-${ver}-x86-64-Installer.exe`;
 assert(Array.isArray(r.assets)&&r.assets.length<=1000,'asset list');
 const asset=r.assets.filter(a=>a.name===expected);
 assert(asset.length===1,'exact x64 asset missing/duplicate');
 const a=asset[0];
 assert(a.state==='uploaded'&&Number.isSafeInteger(a.size)&&a.size>0&&Number.isSafeInteger(a.id)&&a.id>0,'asset metadata not valid');
 assert(a.browser_download_url===`https://github.com/${owner}/releases/download/${r.tag_name}/${expected}`,'foreign asset');
 // API entries for this very old release do not carry hashes. Compare exact asset metadata, do not invent hash.
 return {id:r.id,tag:r.tag_name,published_at:r.published_at,assetId:a.id,assetDigest:a.digest||null,assetBytes:a.size};
}
function stableWebsite(script,version){
 assert(typeof script==='string'&&script.length<=1_000_000,'invalid website script');
 const lines=script.split(/\r?\n/);
 const row=lines.filter(l=>/setSnapshotFileInfo\(\s*['"]WIN64_INSTALLER_RELEASE['"]/.test(l));
 assert(row.length===1,'stable installer key missing or duplicated');
 const m=/^\s*setSnapshotFileInfo\('WIN64_INSTALLER_RELEASE',\s*'OpenSCAD (20\d{2}\.(?:0[1-9]|1[0-2]))',\s*'[^']+',\s*'(https:\/\/files\.openscad\.org\/OpenSCAD-(20\d{2}\.(?:0[1-9]|1[0-2]))-x86-64-Installer\.exe)'\);\s*$/.exec(row[0]);
 assert(m&&m[1]===m[3]&&m[1]===version,'stable website/API installer version mismatch');
 return m[2];
}
export function assess(latest,index,script,{now=new Date(),previousTag=null,previousDate=null}={}){
 assert(Array.isArray(index)&&index.length>0&&index.length<=15,'index absent');
 assert(index.every(r=>r&&typeof r.draft==='boolean'&&typeof r.prerelease==='boolean'&&Number.isSafeInteger(r.id)&&r.id>0&&typeof r.tag_name==='string'&&r.url===`https://api.github.com/repos/${owner}/releases/${r.id}`&&r.html_url===`https://github.com/${owner}/releases/tag/${r.tag_name}`),'index identity');
 const stable=index.filter(r=>r.draft===false&&r.prerelease===false);
 assert(stable.length>0,'stable index empty');
 const tags=stable.map(r=>r.tag_name);assert(new Set(tags).size===tags.length,'duplicate stable tag');
 const top=[...stable].sort((a,b)=>v(b.tag_name)-v(a.tag_name))[0];
 const a=essential(latest,now),b=essential(top,now);
 assert(JSON.stringify(a)===JSON.stringify(b),'latest/index mismatch');
 assert(stable.every(r=>stamp(r.published_at,now)<=a.published_at),'newer stable publication on lower version');
 if(previousTag)assert(v(a.tag)>=v(previousTag),'version rollback');
 if(previousDate)assert(a.published_at>=previousDate,'date rollback');
 const release=a.tag.slice('openscad-'.length);
 const websiteInstaller=stableWebsite(script,release);
 return {id:'openscad',name:'OpenSCAD',latest:release,tag:a.tag,publishedAtUTC:a.published_at,releaseDateUTC:a.published_at.slice(0,10),datePrecision:'UTC timestamp at GitHub release publication',releaseId:a.id,assetDigest:a.assetDigest,websiteInstaller,status:'official_release_api_pair_and_stable_download_catalog_agree',qualified:false};
}
