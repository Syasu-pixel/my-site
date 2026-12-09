import {readFileSync} from 'node:fs';
export const reviewedFooterRasterRegistry=JSON.parse(readFileSync(new URL('../.github/site-shells/reviewed-footer-raster.json',import.meta.url),'utf8'));
const id=x=>[x.target,x.device,x.region].join('|');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export const FOOTER_CAPTURE_Y_LIMIT_CSS_PX=1; // Exclusive; not a pixel-difference tolerance.
export function inspectReviewedFooterRaster(input){
 if(reviewedFooterRasterRegistry.version!==1)return {accepted:false};
 const matches=reviewedFooterRasterRegistry.transitions.map(proof=>matchReviewedFooterRaster(input,proof)).filter(x=>x.accepted);
 return matches.length===1?matches[0]:{accepted:false};
}
function matchReviewedFooterRaster({cohort,common,baseline,results,contractDifferences,interactionChanged,newErrors},proof){
 const no=()=>({accepted:false});
 const rows=proof.rows;
 if(cohort!=='existing'||interactionChanged!==false||contractDifferences.length!==0||newErrors.length!==0
  ||!same(common.environment,proof.environment)||!same(baseline.environment,proof.environment)
  ||common.images.length!==baseline.images.length||results.length!==common.images.length||!rows.length)return no();
 const affected=results.filter(x=>x.pixels>0);
 const oldPictures=new Map(baseline.images.map(x=>[id(x),x])),newPictures=new Map(common.images.map(x=>[id(x),x]));
 const approved=new Map(rows.map(x=>[id(x),x]));
 if(affected.length!==rows.length||new Set(affected.map(id)).size!==rows.length||approved.size!==rows.length
  ||oldPictures.size!==baseline.images.length||newPictures.size!==common.images.length)return no();
 for(const diff of affected){
   const entry=approved.get(id(diff)), old=oldPictures.get(id(diff)), current=newPictures.get(id(diff));
   if(!entry||diff.region!=='footer'||!old||!current)return no();
   const o=old.geometry?.before?.rect,n=current.geometry?.before?.rect;
   if(!o||!n||o.x!==n.x||o.width!==entry.width||n.width!==entry.width
    ||o.height!==entry.cssHeight||n.height!==entry.cssHeight
    ||o.y!==entry.oldY||n.y!==entry.newY||Math.abs(o.y-n.y)>=FOOTER_CAPTURE_Y_LIMIT_CSS_PX
    ||entry.oldCrop[0]!==entry.width||entry.newCrop[0]!==entry.width
    ||Math.abs(entry.oldCrop[1]-entry.newCrop[1])>1||diff.width!==entry.width
    ||diff.height!==Math.max(entry.oldCrop[1],entry.newCrop[1])
    ||old.phase?.sha256!==entry.oldPNG||current.phase?.sha256!==entry.newPNG
    ||old.phase.method!=='raw-only'||current.phase.method!=='raw-only'
    ||old.phase.eligibility?.reason!==entry.oldReason||current.phase.eligibility?.reason!==entry.newReason
    ||!same(old.phase.contract,current.phase.contract)
    ||baseline.htmlHashes[diff.target]!==entry.oldSource||common.htmlHashes[diff.target]!==entry.newSource)return no();
 }
 return {accepted:true,reason:'exact-reviewed-raw-footer-captures',reviewedRun:proof.reviewedRun,cases:rows.length};
}

// Only exact captures already visually reviewed: the old page may choose a raw
// crop while the new body permits phase stabilization. Compare the actual
// footer contract, original and normalized pixel hashes, and subpixel geometry
// rather than allowing a general exception for English pages or body edits.
export function inspectReviewedFooterPhaseTransition({cohort,common,baseline,results,rawResults,contractDifferences,interactionChanged,newErrors}) {
 const reject={accepted:false};
 if(cohort!=='existing'||interactionChanged!==false||newErrors.length||results.length!==common.images.length
   || baseline.images.length!==common.images.length)return reject;
 const registry=reviewedFooterRasterRegistry.reviewedPhaseTransitions??[];
 const byKey=a=>new Map(a.map(x=>[id(x),x]));
 const old=byKey(baseline.images), recent=byKey(common.images), raw=byKey(rawResults), result=byKey(results);
 const pixelDifferences=results.filter(d=>d.pixels>0);
 const changed=new Set([...pixelDifferences,...contractDifferences].map(id));
 const bodyProof=c=>{const {flowShadows,...footer}=c;return footer;};
 const isTrusted=(proof)=>{
  if(!same(common.environment,proof.environment)||!same(baseline.environment,proof.environment)
    ||changed.size!==proof.rows.length||contractDifferences.length!==proof.rows.filter(x=>x.contractChanged!==false).length
    ||pixelDifferences.length!==proof.rows.filter(x=>x.pixels>0).length
    ||new Set(proof.rows.map(id)).size!==proof.rows.length)return false;
  return proof.rows.every(row=>{
   const k=id(row),a=old.get(k),b=recent.get(k),x=raw.get(k),y=result.get(k);
   if(!changed.has(k)||!a||!b||!x||!y||row.region!=='footer'||contractDifferences.some(d=>id(d)===k)!==(row.contractChanged!==false))return false;
   const ar=a.geometry?.before?.rect, br=b.geometry?.before?.rect;
   if(!ar||!br||!Number.isFinite(ar.y)||!Number.isFinite(br.y)||ar.x!==br.x
    ||ar.height!==br.height||ar.width!==br.width||ar.y!==row.oldY||br.y!==row.newY
    ||Math.abs(ar.y-br.y)>=FOOTER_CAPTURE_Y_LIMIT_CSS_PX)return false;
   return [a.sha256,b.sha256,a.phase?.sha256,b.phase?.sha256,a.phase?.method,b.phase?.method,
           x.pixels,x.exactPixels,y.pixels,y.exactPixels,baseline.htmlHashes[row.target],common.htmlHashes[row.target]].every((v,i)=>v===row.identity[i])
     &&row.identity.length===12&&same(bodyProof(a.phase.contract),bodyProof(b.phase.contract))
     &&same(a.phase.eligibility?.eligible,row.oldEligible)&&same(b.phase.eligibility?.eligible,row.newEligible)
     &&(a.phase.eligibility?.reason??null)===row.oldReason
     &&(b.phase.eligibility?.reason??null)===row.newReason;
  });
 };
 const matches=registry.filter(isTrusted);
 return matches.length===1?{accepted:true,reason:'exact-reviewed-footer-phase-transition',reviewedRun:matches[0].reviewedRun,cases:matches[0].rows.length}:reject;
}
