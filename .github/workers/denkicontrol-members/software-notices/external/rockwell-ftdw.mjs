// Staged only; new product not in existing 211 target or 92-entry candidate roster.
// PCDC product-specific public page and its selected matching release note.
// No firmware, installer or authentication requests.
export const source='https://compatibility.rockwellautomation.com/Pages/Downloads.aspx?c=118&pid=52070';
const require=(ok,reason)=>{if(!ok)throw Error(reason)};
const one=(rows,reason)=>{require(rows.length===1,reason);return rows[0]};
const ver=v=>/^[1-9]\d?\.\d{2}\.\d{2}$/.test(v)?v.split('.').map(Number):null;
export function compare(a,b){const aa=ver(a),bb=ver(b);if(!aa||!bb)return null;for(let i=0;i<3;i++){if(aa[i]!==bb[i])return Math.sign(aa[i]-bb[i])}return 0;}
export function parseProduct(html){
 require(typeof html==='string'&&html.includes('<title>Product Compatibility & Download Center from Rockwell Automation</title>'),'PCDC title');
 one([...html.matchAll(/<strong>FactoryTalk Design Workbench<\/strong>/g)],'exact product');
 const selected=one([...html.matchAll(/<span id="downPVV"[^>]* vid="([1-9]\d{3,7})"><span title="Active - Preferred"[^>]*><\/span>([1-9]\d?\.\d{2}\.\d{2})<\/span>/g)],'selected preferred version');
 const panel=one([...html.matchAll(/<div id="downPTV"[^>]*>([^]*?)(?=<\/div>\s*<\/div>)/g)],'version menu')[1]+'</div>';
 const pattern=/<div class="mat-option( mat-selected)?" vid="([1-9]\d{3,7})"[^>]*><span title="Active - (Preferred|Managed|Limited|Retired)"[^>]*><\/span>([1-9]\d?\.\d{2}\.\d{2})<\/div>/g;
 const rows=[...panel.matchAll(pattern)];require(!panel.replace(pattern,'').trim(),'unknown version menu item');
 require(rows.length>=3&&rows.every((r,i)=>i===0||compare(rows[i-1][4],r[4])===1)&&new Set(rows.map(r=>r[2])).size===rows.length,'release list order or identity');
 require(panel.includes('vid="'+selected[1]+'"')&&rows[0][1]&&rows.filter(r=>r[1]).length===1&&rows[0][2]===selected[1]&&rows[0][3]==='Preferred'&&rows[0][4]===selected[2],'selection and latest release mismatch');
 const pointer=one([...html.matchAll(/<span id="downPRN"[^>]*onclick="ctdp\.action\.render\.note\(([1-9]\d{3,7})\);">Release Note<\/span>/g)],'release note pointer');
 require(pointer[1]===selected[1],'note id mismatch');
 return {version:selected[2],noteId:selected[1],note:'https://compatibility.rockwellautomation.com/GeneratedReleaseNote.aspx?v1='+selected[1]};
}
export function parseNote(html,expected){
 const r=one([...html.matchAll(/These release notes describe version information for FactoryTalk Design Workbench, version ([1-9]\d?\.\d{2}\.\d{2}) \(released (\d{1,2})\/(20\d{2})\)\./g)],'exact release note statement');
 require(r[1]===expected.version&&Number(r[2])>=1&&Number(r[2])<=12,'release mismatch');
 return {version:r[1],released_on:r[3]+'-'+r[2].padStart(2,'0')};
}
export async function collectRockwellFtdw(previous,now,fetcher=fetch){
 async function obtain(url){
  const r=await fetcher(url,{redirect:'error',signal:AbortSignal.timeout(20000),headers:{Accept:'text/html','User-Agent':'DenkiControl-Software-Audit/1.0'}});
  require(r.ok&&r.url===url&&r.body,'official source');const rd=r.body.getReader(),chunks=[];let n=0;try{while(true){const {done,value}=await rd.read();if(done)break;n+=value.length;if(n>6000000){await rd.cancel();throw Error('body limit')}chunks.push(Buffer.from(value))}}finally{rd.releaseLock()}
  return new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks,n));
 }
 try{
  const product=parseProduct(await obtain(source)),note=parseNote(await obtain(product.note),product);
  require(Date.parse(note.released_on)<=now*1000+86400000,'future release');
  require(!previous||compare(note.version,previous.version)>=0,'backward release');
  return {...note,source,note:product.note,checked_at:new Date(now*1000).toISOString(),source_status:'ok'};
 }catch{if(!previous)return {source,source_status:'error'};return {...previous,source_status:'error'}}
}
