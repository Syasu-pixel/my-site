// A release comparison is only valid within the same qualified product/channel.
export function parseVersion(value,adapter){
 if(typeof value!=='string')return null;
 let v=value.normalize('NFKC').trim().toUpperCase();
 if(['librepcb_stable','fritzing_stable'].includes(adapter)){return /^(?:0|[1-9]\d{0,2})\.(?:0|[1-9]\d{0,2})\.(?:0|[1-9]\d{0,2})$/.test(v)?v.split('.').map(Number):null;}
 if(adapter==='openscad_stable'){return /^20\d{2}\.(?:0[1-9]|1[0-2])$/.test(v)?v.split('.').map(Number):null;}
 if(adapter==='bricscad_windows'){
  return /^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(v)?v.split('.').map(Number):null;
 }
 if(adapter==='rockwell_pcdc_ftdw'){
  return /^[1-9]\d?\.\d{2}\.\d{2}$/.test(v)?v.split('.').map(Number):null;
 }
 if(adapter==='rockwell_pcdc_logix'){
  return /^\d{2}\.\d{2}\.\d{2}$/.test(v)?v.split('.').map(Number):null;
 }
 if(adapter==='eplan_year_updates'){
  const m=v.match(/^2027(?: UPDATE\s*(\d{1,2}))?$/);return m?[2027,Number(m[1]||0)]:null;
 }
 if(adapter==='mitsubishi'){
  const m=v.match(/^(\d+)\.(\d+)([A-Z])$/);return m?[Number(m[1]),Number(m[2]),m[3].charCodeAt(0)-64]:null;
 }
 if(adapter==='hakko_history'){
  const m=v.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)\s*([A-Z])?$/);
  if(!m)return null;
  const p=m.slice(1,5).map(Number);if(p.some(n=>!Number.isSafeInteger(n)))return null;
  return [...p,m[5]?m[5].charCodeAt(0)-64:0];
 }
 if(['yokogawa_updates','fuji_plc_news','ecad_product_news'].includes(adapter))v=v.replace(/^(?:VER\.|V)/,'');
 if(['inventor_year_updates','autocad_electrical_year_updates'].includes(adapter)){
  const m=v.match(/^(20\d{2})(?:\.(\d+)(?:\.(\d+))?)?$/);
  if(!m)return null;return [Number(m[1]),Number(m[2]||0),Number(m[3]||0)];
 }
 if(adapter==='proface_blue4'){
  if(!/^4\.\d+\.\d+$/.test(v))return null;
  return v.split('.').map(Number);
 }
 if(adapter==='proface_gppro5'){
  v=v.replace(/^V(?:ER\.)?/, '');if(!/^5\.\d{2}\.\d{3}$/.test(v))return null;
  return v.split('.').map(Number);
 }
 if(adapter==='ignition_lts'){
  if(!/^8\.3\.\d+$/.test(v))return null;
  const p=v.split('.').map(Number);return p.every(Number.isSafeInteger)?p:null;
 }
 if(adapter==='schneider_machine_expert'){
  if(!/^2\.\d+\.\d+$/.test(v))return null;
  const p=v.split('.').map(Number);return p.every(Number.isSafeInteger)?p:null;
 }
 if(['yamaha_rcx2020','idec_windlgc'].includes(adapter)){
  if(!/^\d+\.\d+\.\d+$/.test(v))return null;
  const p=v.split('.').map(Number);return p.every(Number.isSafeInteger)?p:null;
 }
 if(adapter==='codesys4_store'){
  if(!/^\d+\.\d+\.\d+\.\d+$/.test(v))return null;
  const p=v.split('.').map(Number);return p.every(Number.isSafeInteger)?p:null;
 }
 if(['kicad','freecad','numeric','keyence_cards','idec_ao_pdf','codesys_store','yokogawa_updates','schneider_somove','panasonic_panaterm7_history','panasonic_blog','panasonic_product_history','fuji_plc_news','jwcad_download','ecad_product_news','fusion_release_notes','qelectrotech_stable','keyence_xg_table','keyence_cv_table','panasonic_major_blog','hioki_genone','keyence_autoid_table','librecad_stable'].includes(adapter)){
  if(!(adapter==='keyence_cards'?/^\d+(?:\.\d+){0,3}$/:/^\d+(?:\.\d+){1,3}$/).test(v))return null;
  const p=v.split('.').map(Number);if(p.some(n=>!Number.isSafeInteger(n)))return null;return p;
 }
 return null;
}
export function compareQualifiedVersions(latest,installed,adapter){
 const a=parseVersion(latest,adapter),b=parseVersion(installed,adapter);
 if(!a||!b)return null;
 if(['inventor_year_updates','autocad_electrical_year_updates','panasonic_major_blog'].includes(adapter)&&a[0]!==b[0])return null;
 for(let i=0;i<Math.max(a.length,b.length);i++){let delta=(a[i]??0)-(b[i]??0);if(delta)return Math.sign(delta)}
 return 0;
}
