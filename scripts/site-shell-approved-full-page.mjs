import { execFileSync } from 'node:child_process';

export const approvedFullPageTarget = 'articles/air-breaker-basic.html';
export const approvedFullPageManifest = '.github/site-shells/reviewed-acb-full-page.json';
const devices = ['desktop', 'mobile'];
const sha = (x,n=64) => typeof x === 'string' && new RegExp(`^[0-9a-f]{${n}}$`).test(x);
const exact = (a,b) => a!==undefined && b!==undefined && JSON.stringify(a)===JSON.stringify(b);
const matches = (items, target, device, region) => items.filter(x=>x.target===target && x.device===device && x.region===region);

// Read only from the runner's fetched base and checked-out head Git objects.
// This deliberately does not consult PR-authored working tree approval files.
export function approvedFullPageGitInputs({ cwd, baseSha, headSha, readGit = (args) => execFileSync('git',args,{cwd,encoding:'utf8',stdio:['ignore','pipe','pipe']}) }){
  if(!sha(baseSha,40)||!sha(headSha,40))throw Error('Expected exact base and head Git SHAs');
  const blob=(commit,path)=>readGit(['rev-parse','--verify',`${commit}:${path}`]).trim();
  const approval=commit=>readGit(['show',`${commit}:${approvedFullPageManifest}`]);
  const trusted=approval(baseSha);
  const proposed=approval(headSha);
  if(trusted!==proposed)throw Error('Approval file changed on candidate head');
  return {trusted,blob:(side,path)=>blob(side==='base'?baseSha:headSha,path)};
}

export function inspectApprovedFullPage({cohort,scope,common,baseline,results,contractDifferences,interactionChanged,newErrors,readInputs}){
  const reject=reason=>({accepted:false,reason});
  const target=approvedFullPageTarget;
  const diffs=results.filter(x=>x.pixels>0);
  if(!diffs.some(x=>x.target===target&&x.region==='full'))return reject('no approved target full-page change');
  if(cohort!=='existing'||scope!=='all'||baseline.baselineOrigin!=='immutable-main'||
     baseline.sourceSha!==common.baseSha || baseline.baseSha!==common.baseSha ||
     baseline.headSha!==common.headSha || common.sourceSha!==common.headSha ||
     !common.targets.includes(target)||!exact(baseline.targets,common.targets))return reject('invalid comparison provenance or scope');
  // This route does not swallow unrelated regressions, even if ACB matches.
  if(contractDifferences.length||interactionChanged||newErrors.length||
     diffs.length!==devices.length||diffs.some(x=>x.target!==target||x.region!=='full'||!devices.includes(x.device)))
    return reject('unapproved render, shell or interaction difference');
  try {
    const {trusted,blob}=readInputs();
    const m=JSON.parse(trusted);
    if(m.version!==1||m.target!==target||!m.reference||!sha(m.reference.sourceCommit,40)||
       !Number.isSafeInteger(m.reference.artifactId)||typeof m.reference.ownerApproval!=='string'||!m.reference.ownerApproval.length)
      return reject('invalid trusted approval');
    // The trusted PNGs are whole-page captures from v6. Version 7 changes
    // footer-only phase proof, not whole-page paint; still require exact PNGs
    // with the same Chromium, OS, Node, viewport and raster mode on both sides.
    const expectedEnvironment={...m.environment,captureVersion:7};
    if(m.environment?.captureVersion!==6||!exact(common.environment,expectedEnvironment)||!exact(baseline.environment,expectedEnvironment))
      return reject('capture environment differs from trusted approval');
    if(!sha(m.baseline?.sourceBlob,40)||!sha(m.candidate?.sourceBlob,40)||
       blob('base',target)!==m.baseline.sourceBlob||blob('head',target)!==m.candidate.sourceBlob||
       !sha(m.baseline.htmlSha256)||!sha(m.candidate.htmlSha256)||
       baseline.htmlHashes[target]!==m.baseline.htmlSha256||common.htmlHashes[target]!==m.candidate.htmlSha256)
      return reject('source or generated HTML provenance mismatch');
    const assets=m.candidate.assets;
    const names=['arc','hero','ogp','position','ratings'].map(x=>`assets/images/air-breaker-basic/acb-${x}-20261123.png`);
    if(!assets||!exact(Object.keys(assets).sort(),names)||names.some(path=>!sha(assets[path],40)||blob('head',path)!==assets[path]))
      return reject('approved original asset provenance mismatch');
    if(!exact(Object.keys(m.baseline.fullPngSha256||{}).sort(),devices)||
       !exact(Object.keys(m.candidate.fullPngSha256||{}).sort(),devices))
      return reject('invalid approved device coverage');
    for(const device of devices){
      if(matches(diffs,target,device,'full').length!==1||matches(results,target,device,'full').length!==1)return reject('missing or duplicated changed full-page capture');
      for(const region of ['header','footer']){
        const found=matches(results,target,device,region);
        if(found.length!==1||found[0].pixels!==0)return reject('missing or materially changed ACB shell evidence');
      }
      for(const [side,evidence] of [['baseline',baseline],['candidate',common]]){
        const pins=m[side].fullPngSha256;
        const found=matches(evidence.images,target,device,'full');
        if(found.length!==1||!sha(pins[device])||found[0].sha256!==pins[device])
          return reject(`full-page PNG mismatch: ${side}/${device}`);
      }
    }
    return {accepted:true,target,reference:m.reference,approvedDifferences:diffs.map(({target,device,region,pixels,exactPixels})=>({target,device,region,pixels,exactPixels}))};
  }catch(e){return reject(`trusted approval unavailable or invalid: ${e.message}`);}
}
