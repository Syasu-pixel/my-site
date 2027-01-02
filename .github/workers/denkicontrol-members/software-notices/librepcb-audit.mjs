// Exact stable product only; never execute manufacturer HTML or follow installers.
const owner='LibrePCB/LibrePCB';
const ensure=(x,m)=>{if(!x)throw Error(m)};
const semver=/^(?:0|[1-9]\d{0,2})\.(?:0|[1-9]\d{0,2})\.(?:0|[1-9]\d{0,2})$/;
function parts(v){ensure(typeof v==='string'&&semver.test(v),'stable version');return v.split('.').map(Number)}
function cmp(a,b){const x=parts(a),y=parts(b);for(let i=0;i<3;i++)if(x[i]!==y[i])return Math.sign(x[i]-y[i]);return 0}
function stamp(s,now){ensure(typeof s==='string'&&/^20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(s),'publication format');const d=new Date(s);ensure(Number.isFinite(+d)&&d.toISOString().replace('.000','')===s&&+d<=+now,'invalid/future publication');return s}
function identity(r){ensure(r&&typeof r.draft==='boolean'&&typeof r.prerelease==='boolean'&&Number.isSafeInteger(r.id)&&r.id>0&&typeof r.tag_name==='string','release identity');ensure(r.url===`https://api.github.com/repos/${owner}/releases/${r.id}`&&r.html_url===`https://github.com/${owner}/releases/tag/${r.tag_name}`&&r.name===`LibrePCB ${r.tag_name}`,'foreign product');return r}
function stable(r,now){identity(r);ensure(!r.draft&&!r.prerelease,'not stable');parts(r.tag_name);stamp(r.published_at,now);return {id:r.id,tag:r.tag_name,published:r.published_at}}
function website(html,version){
 ensure(typeof html==='string'&&html.length<=1300000,'download page body');
 const title=[...html.matchAll(/<title>\s*Download \| LibrePCB\s*<\/title>/gi)];ensure(title.length===1,'download product identity');
 const rows=[...html.matchAll(/Latest stable version:\s*([0-9.]+)\s*<\/p>/g)];ensure(rows.length===1&&rows[0][1]===version,'website/API mismatch');
 const expected=`https://download.librepcb.org/releases/${version}/librepcb-installer-${version}-windows-x86_64.exe`;
 const links=[...html.matchAll(/\bhref\s*=\s*["']([^"']+)["']/gi)].map(x=>x[1]);
 ensure(links.filter(x=>x===expected).length===1,'Windows installer missing/duplicate');
 return expected;
}
export function assess(latest,index,html,{now=new Date(),previousTag=null,previousDate=null}={}){
 ensure(Number.isFinite(+now)&&Array.isArray(index)&&index.length>0&&index.length<=10,'source list');
 const a=stable(latest,now);index.forEach(identity);
 ensure(new Set(index.map(x=>x.id)).size===index.length&&new Set(index.map(x=>x.tag_name)).size===index.length,'duplicate release');
 const rows=index.filter(x=>!x.draft&&!x.prerelease).map(x=>stable(x,now)).sort((x,y)=>cmp(y.tag,x.tag));
 ensure(rows.length>0&&JSON.stringify(rows[0])===JSON.stringify(a),'latest/index mismatch');
 ensure(rows.every(x=>x.published<=a.published),'inconsistent lower-version date');
 if(previousTag)ensure(cmp(a.tag,previousTag)>=0,'version downgrade');
 if(previousDate)ensure(a.published.slice(0,10)>=previousDate,'date downgrade');
 return {id:'librepcb',latest:a.tag,releaseId:a.id,publishedAtUTC:a.published,releaseDateUTC:a.published.slice(0,10),websiteInstaller:website(html,a.tag)};
}
