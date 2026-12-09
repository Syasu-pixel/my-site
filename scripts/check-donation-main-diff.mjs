import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {checkReviewedNavigationDelta} from './check-reviewed-navigation-delta.mjs';

// Strictly compare production-style generated additional pages with each pinned side’s versioned builder.
// This does NOT replace screenshot / browser interaction reviews.
const [baseRoot,baseOut,headRoot,headOut]=process.argv.slice(2);
if([baseRoot,baseOut,headRoot,headOut].some(x=>!x))throw Error('Usage: node scripts/check-donation-main-diff.mjs BASE_ROOT BASE_OUT HEAD_ROOT HEAD_OUT');
const file=(root,path)=>readFile(resolve(root,path),'utf8');
const baseManifest=JSON.parse(await file(baseRoot,'.github/site-shells/additional/manifest.json'));
const headManifest=JSON.parse(await file(headRoot,'.github/site-shells/additional/manifest.json'));
const basePaths=baseManifest.pages.map(x=>x.path);
const headPaths=headManifest.pages.map(x=>x.path);
const operatorPath='en/profile/index.html', japon='profile/index.html';
const columnPaths=['columns/index.html','columns/electricity-from-power-plant.html','columns/japan-50hz-60hz-history.html','columns/bird-on-power-line.html','columns/phone-charger-ac-dc.html','columns/watt-and-kwh.html','columns/power-outage-at-home.html'];
const addingColumns=columnPaths.every(p=>!basePaths.includes(p)&&headPaths.includes(p));
const columnRelease=headManifest.japaneseColumnRelease;
if(addingColumns){
  assert.deepEqual(columnRelease?.pages,columnPaths,'Unexpected column release scope');
  assert.ok(/^Sentinel_[0-9a-f]+$/.test(columnRelease?.approval??''),'Missing column release authorization reference');
  assert.deepEqual(Object.keys(columnRelease?.reviewedTransition??{}),['index.html',...columnPaths],'Exact homepage and seven-column proof required');
}

// Owner-approved B02 post-category transition; every added page and authored asset is pinned.
const b02Index='columns/index.html';
const b02Pages=Object.freeze({
  "columns/why-bundled-extension-cord-heats.html": [
    "56cc557e60e9ce83c2c1b2cdd0bc53500d5b9e254e3c100ccf80dddc2bb5890a",
    "c527dda2409d5cc767eea7734c1d9ec46052f3f417c5af31d05559d8bf230826"
  ],
  "columns/why-doorknob-static-in-winter.html": [
    "9f62166900ce99a65b524667c7094d0e39074ebb3b794a276b7aa1a01828b1b0",
    "e2fe1b5d7052979f9c31b9a7487391689f461a2cf0fbbd02d28b0cdf7d6e828c"
  ],
  "columns/why-led-bulbs-use-fewer-watts.html": [
    "1ef05f6f7dab801c89049168e6c5c051dde2c5bd73d43188b8bd6506e1a96ccf",
    "6c3b515f3b4adf75b6421fa67e1a772f4f2ee37bfb5d689e566dca2da8994caf"
  ],
  "columns/why-outlet-slots-differ.html": [
    "2d5ef1e40b61a53e4e45e70d8a8485d5de5c2b53ecc2365e24a4a2f7cefd475b",
    "3edf37ba7efc33a1f234ab2358519b3e91d9beee3c0abcfe9e3b3cdc8e320f38"
  ],
  "columns/why-washing-machine-needs-earth.html": [
    "416dbf3ac720a0f4a1ed027a0ef6e7a143c64e8e7fcd719c00495aac03c53cb4",
    "32fefa12f3c50b542b006d1aebdf5c6f253e773023c016d696089a0592ed4188"
  ]
});
const b02Paths=Object.keys(b02Pages);
const addingB02=b02Paths.some(p=>!basePaths.includes(p)&&headPaths.includes(p));

const addingOperator=!basePaths.includes(operatorPath)&&headPaths.includes(operatorPath);
const englishWithOperator=headPaths.includes(operatorPath);
const alternates='<link rel="alternate" hreflang="ja" href="https://denkicontrol.com/profile/">\n<link rel="alternate" hreflang="en" href="https://denkicontrol.com/en/profile/">\n';
const englishOperator=headManifest.englishOperatorProfile;
if(addingOperator)assert.ok(englishOperator?.sourceSha256&&englishOperator?.candidateSha256,'Missing approved English operator profile proof');
const englishService='en/services/gxworks2-online-support.html';
const scopedEnglish=['en/index.html',englishService,'en/contact/index.html','en/privacy-policy/index.html'];
const addingApprovedEnglishService=!basePaths.includes(englishService)&&headPaths.includes(englishService);
const englishRelease=headManifest.englishRelease;
const englishCategoryPaths=['en/categories/circuit-basics.html','en/categories/control-basics.html'];
const englishCategoryRelease=headManifest.englishCategoryRelease;
const reviewingEnglishCategories=JSON.stringify(baseManifest.englishCategoryRelease)!==JSON.stringify(englishCategoryRelease);
if(reviewingEnglishCategories){
  assert.ok(!addingApprovedEnglishService,'Category release must be separate from the four-page release');
  assert.deepEqual(Object.keys(englishCategoryRelease?.reviewedTransition||{}),englishCategoryPaths,'Unexpected English category release scope');
}
if(addingApprovedEnglishService){
  assert.deepEqual(headPaths.filter(p=>p!==englishService),basePaths,'Unexpected inventory change beyond the English consultation page');
  assert.equal(headPaths.length,basePaths.length+1,'English consultation must be the only additional page');
  assert.deepEqual(englishRelease?.pages,scopedEnglish,'English release scope is not approved');
  assert.deepEqual(Object.keys(englishRelease?.reviewedTransition||{}),scopedEnglish,'English release lacks the exact reviewed transition');
}else if(addingOperator){
  assert.ok(!reviewingEnglishCategories,'Operator profile must be separate from category refresh');
  assert.deepEqual(headPaths.filter(p=>p!==operatorPath),basePaths,'Only the English operator profile may be added');
  assert.equal(headPaths.length,basePaths.length+1,'Duplicate operator profile');
}else if(addingColumns){
  assert.ok(!reviewingEnglishCategories,'Japanese columns must be separate from English category refresh');
  assert.deepEqual(headPaths.filter(p=>!columnPaths.includes(p)),basePaths,'Existing page inventory changed');
  assert.equal(headPaths.length,basePaths.length+columnPaths.length,'Only the seven column pages may be added');
}else if(addingB02){
  assert.ok(!reviewingEnglishCategories,'B02 must be separate from English category refresh');
  assert.deepEqual(headPaths,[...basePaths,...b02Paths],'B02 must append only the exact five reviewed paths');
}else{
  assert.deepEqual(headPaths,basePaths,'Page inventory must remain unchanged');
}
const homeCss='<style data-donation-hidden="home">.support-card{display:none!important}</style>';
const categoryCss='\n/* Reversible donation-card visibility for category pages. */\n.support-card{display:none!important}\n';
// Allow exactly one link target change in the paused GX Works2 page.
// All other source/candidate pages, common header/footer and donation CSS
// must remain identical to the latest main publication.
const approvedServiceSourceBlob='2b0c7902bfd1c813bbb8c3b0d014dfe0c010ea0c';
const previousLink="<a href=\"mailto:kds_kurata@hm.aitai.ne.jp\" style=\"color:#1d4ed8;font-weight:800;overflow-wrap:anywhere\">通常のお問い合わせ（メール）</a>";
const updatedLink="<a href=\"/contact/\" style=\"color:#1d4ed8;font-weight:800;overflow-wrap:anywhere\">通常のお問い合わせ</a>";
const gitBlob=text=>createHash('sha1').update('blob '+Buffer.byteLength(text)+'\0').update(text).digest('hex');
const sha256=text=>createHash('sha256').update(text).digest('hex');
// PR #2098: exact, owner-reviewed Japanese disclosure. No other privacy edits are permitted.
const policyPath='privacy-policy/index.html';
const policyBefore='9fcef9e369feed8477fbb81ba5ca342a1f0714b2ae253d8d226c8e26f6dc31f5', policyAfter='3bf986168c6a90052b331bd3953e424a8b97e5c173e2672d22a8a2dcc78e897e';
const policySection="<section class=\"policy-card\" id=\"article-comments\"><h2>記事コメントの取り扱い</h2><p>日本語記事のコメント投稿には、会員登録やメールアドレスの入力は不要です。コメント本文、ニックネーム（未入力の場合は「匿名」）、投稿先の記事、投稿時刻などを、受付・掲載の判断・迷惑投稿の防止のために取り扱います。本文とニックネームは運営者が確認し、承認したものだけを該当記事に表示します。氏名、連絡先、勤務先やお客様、設備を特定できる情報は書かないでください。</p><p>投稿時に、同じブラウザーから自分の投稿を確認・編集できるよう、専用のCookieにランダムな識別子を保存します。有効期間は最大180日です。これはCookieの有効期間であり、コメントの保存期間ではありません。Cookieを削除すると、同じブラウザーでも自分の投稿を確認・編集できなくなります。</p><p>コメントと管理に必要な記録は、当サイトが利用するCloudflare D1に保存します。掲載内容の訂正や取り下げを希望する場合は、該当記事のURLと対象のコメントが分かる情報を添え、<a href=\"../contact/\">お問い合わせページ</a>からご連絡ください。確認のうえ対応します。</p></section>";
const policyIndex="<li><a href=\"#article-comments\">記事コメントの取り扱い</a></li>";
const policySectionAnchor='<section class="policy-card" id="ads">';
const policyIndexAnchor='<li><a href="#personal">個人情報の利用目的</a></li>';
function addReviewedPolicy(html){
  assert.equal(html.split(policySectionAnchor).length,2,'Policy section anchor not unique');
  assert.equal(html.split(policyIndexAnchor).length,2,'Policy index anchor not unique');
  assert.ok(!html.includes('id="article-comments"')&&!html.includes('href="#article-comments"'),'Policy disclosure already present');
  return html.replace(policySectionAnchor,policySection+policySectionAnchor).replace(policyIndexAnchor,policyIndexAnchor+policyIndex);
}
const firstElement=(html,tag)=>(html.match(new RegExp('<'+tag+'\\b[^>]*>[\\s\\S]*?<\\/'+tag+'>'))||[])[0]||'';
const navigation=JSON.parse(await file(headRoot,'.github/site-shells/additional/reviewed-navigation-deltas.json'));
assert.equal(navigation.version,1);
let homes=0,categories=0,other=0,updatedServiceLinks=0,navigationChanges=0;
for(const path of headPaths){
  if(addingB02&&Object.hasOwn(b02Pages,path)){
    const source=await file(headRoot,path),rendered=await file(resolve(headOut,'candidate'),path);
    assert.deepEqual([sha256(source),sha256(rendered)],b02Pages[path],'Exact B02 source/generated bytes differ: '+path);
    assert.equal(rendered.split('<link rel="canonical" href="https://denkicontrol.com/'+path+'">').length,2,'B02 canonical not unique: '+path);
    assert.equal((rendered.match(/<header\b[^>]*class="[^"]*\bdc-shell\b/g)||[]).length,1,'Expected one shared B02 header');
    assert.equal((rendered.match(/class="dc-footer-instagram"/g)||[]).length,1,'Expected one shared B02 footer');
    assert.doesNotMatch(rendered,/id="articleFeedbackCard"|data-article-comments-slot|noindex/,'B02 additional shell must not contain preview or duplicate feedback');
    continue;
  }
  if(addingColumns&&columnPaths.includes(path)){
    const proof=columnRelease.reviewedTransition[path];
    const source=await file(headRoot,path),rendered=await file(resolve(headOut,'candidate'),path);
    assert.deepEqual([sha256(source),sha256(rendered)],[proof.headSource,proof.headGenerated],'Japanese column exact bytes differ: '+path);
    const href=path==='columns/index.html'?'/columns/':'/'+path;
    assert.equal(rendered.split('<link rel="canonical" href="https://denkicontrol.com'+href+'">').length,2,'Missing/duplicate column canonical: '+path);
    assert.equal((rendered.match(/<header\b[^>]*class="[^"]*\bdc-shell\b/g)||[]).length,1,'Expected one shared column header: '+path);
    assert.equal((rendered.match(/class="dc-footer-instagram"/g)||[]).length,1,'Expected one shared column Instagram footer: '+path);
    assert.doesNotMatch(rendered,/id="articleFeedbackCard"|data-article-comments-slot|noindex/,'Unapproved controls or preview markup in generated columns');
    continue;
  }
  if(addingApprovedEnglishService&&scopedEnglish.includes(path)){
    const pair=englishRelease.reviewedTransition[path];
    const source=await file(headRoot,path);
    const rendered=await file(resolve(headOut,'candidate'),path);
    const previous=path===englishService?[null,null] : [sha256(await file(baseRoot,path)),sha256(await file(resolve(baseOut,'candidate'),path))];
    assert.deepEqual([pair.baseSource,pair.baseGenerated],previous,'English release baseline differs: '+path);
    assert.deepEqual([sha256(source),sha256(rendered)],[pair.headSource,pair.headGenerated],'English release differs from approved generated bytes: '+path);
    if(path==='en/index.html'){
      assert.equal(rendered.split(homeCss).length,2,'English home donation CSS must remain exactly once');
      homes++;
    }else other++;
    assert.equal((rendered.match(/class="dc-footer-profile-link"/g)||[]).length,1,'Expected one English profile footer link: '+path);
    assert.equal((rendered.match(/<header\b[^>]*class="[^"]*\bdc-shell\b/g)||[]).length,1,'Expected one shared English header: '+path);
    if(path===englishService){
      assert.match(rendered,/id="consultation-paused-title"/,'English pause notice absent');
      assert.match(rendered,/<main>[\s\S]*?<a href="\/en\/contact\//,'English consultation must link to English Contact');
      assert.doesNotMatch(rendered,/id="(?:generalConsultationForm|consultationForm|zip-input)"/,'English service must not expose an intake form');
    }
    continue;
  }
  if(addingOperator&&path===operatorPath){
    const source=await file(headRoot,path),rendered=await file(resolve(headOut,'candidate'),path);
    assert.deepEqual([sha256(source),sha256(rendered)],[englishOperator.sourceSha256,englishOperator.candidateSha256],'Operator profile differs from approved exact version');
    assert.match(rendered,/<a href="\/en\/profile\/">About the operator &amp; editorial policy<\/a>/);
    continue;
  }
  const before=await file(resolve(baseOut,'candidate'),path);
  const after=await file(resolve(headOut,'candidate'),path);
  const beforeSource=await file(baseRoot,path);
  const afterSource=await file(headRoot,path);
  const home=path==='index.html'||path==='en/index.html';
  const category=path.startsWith('categories/')||path.startsWith('en/categories/');
  if(home){assert.equal(after.split(homeCss).length,2,'Expected one home donation CSS block: '+path);homes++;}
  if(category){assert.equal(after.split(categoryCss).length,2,'Expected one category donation CSS block: '+path);categories++;}
  if(!home&&!category)other++;
  assert.equal(after.includes(homeCss),before.includes(homeCss),'Home donation visibility changed: '+path);
  assert.equal(after.includes(categoryCss),before.includes(categoryCss),'Category donation visibility changed: '+path);
  const profileLink='<nav class="dc-footer-profile-link" aria-label="'+(path.startsWith('en/')?'About this site':'サイト運営情報')+'">\n    <a href="'+(englishWithOperator&&path.startsWith('en/')?'/en/profile/':'/profile/')+'">'+(path.startsWith('en/')?'About the operator &amp; editorial policy':'運営者・編集方針')+'</a>\n  </nav>\n  ';
  assert.equal(after.split(profileLink).length,2,'Expected exactly one profile footer link: '+path);
  if(addingOperator&&path.startsWith('en/')){
    assert.equal(afterSource,beforeSource,'Existing English source changed: '+path);
    assert.equal(after.replace(profileLink,profileLink.replace('href="/en/profile/"','href="/profile/"')),before,'Unexpected English change beyond the operator footer: '+path);
    continue;
  }
  if(addingOperator&&path===japon){
    assert.equal(afterSource,beforeSource.replace('<meta property="og:type"',alternates+'<meta property="og:type"'),'Unexpected Japanese profile source change');
    const alternative='<a class="dc-alternative" href="/en/profile/" lang="en" hreflang="en"><span>English</span><span aria-hidden="true">→</span></a>';
    const beforeHeader=firstElement(before,'header'),afterHeader=firstElement(after,'header');
    assert.equal(afterHeader.split(alternative).length,2,'Missing Japanese profile language switch');
    assert.equal(afterHeader.replace(alternative,''),beforeHeader,'Unexpected Japanese profile header change');
    assert.equal(after.replace(afterHeader,beforeHeader).replace(alternates,''),before,'Unexpected Japanese profile change');
    continue;
  }
  if(reviewingEnglishCategories&&englishCategoryPaths.includes(path)){
    const proof=englishCategoryRelease.reviewedTransition[path];
    assert.deepEqual([proof.baseSource,proof.baseGenerated],[sha256(beforeSource),sha256(before)],'English category baseline differs: '+path);
    assert.deepEqual([proof.headSource,proof.headGenerated],[sha256(afterSource),sha256(after)],'English category differs from approved bytes: '+path);
    assert.equal(firstElement(after,'footer'),firstElement(before,'footer'),'Shared category footer changed');
    const consultation='<a class="dc-consult" href="/en/services/gxworks2-online-support.html"><span>GX Works2</span><strong>Online Consultation</strong></a>';
    const header=firstElement(after,'header');
    assert.equal(header.split(consultation).length,2,'Expected exactly one English consultation link: '+path);
    assert.equal(header.replace(consultation,'').replace('class="dc-contact" href="/en/contact/"','class="dc-contact" href="/en/contact/index.html"'),firstElement(before,'header'),'Unexpected English category header change: '+path);
    continue;
  }
  assert.equal(firstElement(after,'header'),firstElement(before,'header'),'Shared header changed: '+path);
  assert.equal(firstElement(after,'footer'),firstElement(before,'footer'),'Shared footer changed: '+path);
  if(addingColumns&&path==='index.html'){
    const proof=columnRelease.reviewedTransition[path];
    assert.deepEqual([sha256(beforeSource),sha256(before)],[proof.baseSource,proof.baseGenerated],'Japanese home baseline differs');
    assert.deepEqual([sha256(afterSource),sha256(after)],[proof.headSource,proof.headGenerated],'Japanese home differs from reviewed column placement');
    const css='  <link rel="stylesheet" href="/assets/columns/column-discovery.css">\n';
    const block=/<!-- columns-home-preview --><section[\s\S]*?<\/section>\n          /;
    for(const [a,b] of [[afterSource,beforeSource],[after,before]]){
      assert.match(a,block,'Missing Japanese home column shelf');
      assert.equal(a.replace(block,'').replace(css,''),b,'Bytes changed beyond named column shelf and CSS');
    }
    assert.equal((after.match(/class="electric-card" href="\/columns\//g)||[]).length,3,'Home must feature exactly three columns');
    assert.match(after,/class="electric-all" href="\/columns\/"/,'Missing all-columns route');
    navigationChanges++;
  }else if(addingB02&&path===b02Index){
    assert.deepEqual([beforeSource,before,afterSource,after].map(sha256),["7f35a120ed28410a432022be6c71b2125ef9c530d25f282d9bca69eaa5129825", "3ffbcc81211caf4278610f2c6a62c61650b73b8f6158665c66dc79cdb4f2dfde", "d2b2f2c283d1e2a4859fe303be9da3c14e8bc2f812d3d683477b3af74eeb49eb", "b1c4ff7136b89730b994fc86ff67e60dee8e962f5a01d1e222c6a7b5b3daf83d"],'B02 category input/output differs from planned transition');
    for(const [asset,digest] of Object.entries({
  "assets/images/columns/covers/why-bundled-extension-cord-heats-hero.webp": "75be7297fd708e87ff61336aeb769ef6257d4116b92c004a42c0877e69eab476",
  "assets/images/columns/covers/why-bundled-extension-cord-heats-ogp.jpg": "def8205e88899624af830398493be5f041e04eed14f45dfe5085c9bc0a4203ec",
  "assets/images/columns/covers/why-doorknob-static-in-winter-hero.webp": "55f48cbe24be93c825b2d4a860ec2f9e8d534e5dfcbc7d6182c4ce2df8d31e79",
  "assets/images/columns/covers/why-doorknob-static-in-winter-ogp.jpg": "1c25883608286fd8c099a2b707453451881b7c67e268362951816daffe62d0b0",
  "assets/images/columns/covers/why-led-bulbs-use-fewer-watts-hero.webp": "c73c98017bafc6185c767592ce5509f1a3fe9d57bd0d1384b65e0e5ac6f928d2",
  "assets/images/columns/covers/why-led-bulbs-use-fewer-watts-ogp.jpg": "1990e45e04d8dc757df36c3004763362bb67f2d251ef947951f65cf53db8794a",
  "assets/images/columns/covers/why-outlet-slots-differ-hero.webp": "dc09257a68742c17c702c94b4792a61a8e54fc031ed347365508f67e614d67c5",
  "assets/images/columns/covers/why-outlet-slots-differ-ogp.jpg": "8a62d8690a79d49490a463b792cdab3ccd19170e10962b10a47a624f53a287c0",
  "assets/images/columns/covers/why-washing-machine-needs-earth-hero.webp": "2133ed42e9c513d2b7d91176668e28d32d2d9ec81510d7fb7bd4a0792ae06ebd",
  "assets/images/columns/covers/why-washing-machine-needs-earth-ogp.jpg": "489732a85d1755367fcc3414cc55572b33e9a88948918577a1b40afc8f550320",
  "assets/images/columns/why-bundled-extension-cord-heats-body-v2.webp": "b333f4116c16108825691b529aaaed51ce03b1592282fdded0018a61839c1977",
  "assets/images/columns/why-doorknob-static-in-winter-body-v2.webp": "e3e411a5680b0b64c082f7f855ce2f03dd513df412178db551c59f75fb6abb22",
  "assets/images/columns/why-led-bulbs-use-fewer-watts-body-v2.webp": "dc2aa51ff8ba348c6776f93c2511c687dbad1a9b80e07463ec706ebb6c43b54b",
  "assets/images/columns/why-outlet-slots-differ-body-v2.webp": "b8dd19ca7803794e0fe04ae466438ad1d719682aa3c90be7de7d340f86525956",
  "assets/images/columns/why-washing-machine-needs-earth-body-v2.webp": "67eef9f69507320b2f1bc34d6dda8b70f5c41cf00e6d675ed04a505dea81f764",
  "assets/columns/b02-reading.css": "81944452ce9d2267114c8c01aac059cfbcf933f5d26f354ca1f9f6ac4acd3956"
})) {
      await assert.rejects(readFile(resolve(baseRoot,asset)),{code:'ENOENT'},'Unexpected pre-existing B02 artwork: '+asset);
      assert.equal(sha256(await readFile(resolve(headRoot,asset))),digest,'Exact B02 artwork or scoped CSS differs: '+asset);
    }
  }else if(beforeSource!==afterSource&&path==='columns/index.html'){
    // Owner approval Sentinel_0725c54f77788191977d0f1c0bb5d811: exact index-only artwork.
    const actual=[beforeSource,before,afterSource,after].map(sha256);
    const approved=[
      '5801e0ce743b863f480996310180bbf3fe363568c6edc7baadd072fc58f88833',
      '42c4bb620ef19a005cf40152943b15e6d83fb82076997db6084ab36e0cdd0715',
      '7f35a120ed28410a432022be6c71b2125ef9c530d25f282d9bca69eaa5129825',
      '3ffbcc81211caf4278610f2c6a62c61650b73b8f6158665c66dc79cdb4f2dfde',
    ];
    assert.deepEqual(actual,approved,'Column category artwork transition differs from the four reviewed hashes');
    for(const [asset,digest] of [
      ['assets/columns/column-category-hero.css','1514fba3b986ff0bc19eaeef3c5383922068ed5c518bad6c06abe65bf3a9ea88'],
      ['assets/images/columns/denki-columns-hero.webp','b337c454b24d239711c482afc3006d68e7559ebee23f2929de3884d28dd5fd60'],
      ['assets/images/columns/denki-columns-ogp.jpg','a3e1cfd37053de38c886a2ec9e8eb769e5c2049e8ced67b324a7c18ba46c1cc2'],
    ]) {
      await assert.rejects(readFile(resolve(baseRoot,asset)),{code:'ENOENT'},'Unexpected pre-existing category artwork: '+asset);
      assert.equal(sha256(await readFile(resolve(headRoot,asset))),digest,'Category artwork or scoped CSS differs: '+asset);
    }
    // Main-vs-PR checks above already enforce untouched common shell and donation visibility.
  }else if(beforeSource!==afterSource&&['index.html','categories/control-basics.html'].includes(path)){
    checkReviewedNavigationDelta(path,beforeSource,afterSource,before,after,navigation);navigationChanges++;
  }else if(beforeSource!==afterSource&&path===policyPath){
    assert.equal(sha256(beforeSource),policyBefore,'Policy baseline differs from reviewed source');
    assert.equal(sha256(afterSource),policyAfter,'Policy candidate differs from reviewed source');
    assert.equal(afterSource,addReviewedPolicy(beforeSource),'Unexpected source bytes beyond reviewed policy');
    assert.equal(after,addReviewedPolicy(before),'Unexpected generated bytes beyond reviewed policy');
  }else if(beforeSource!==afterSource&&path==='en/privacy-policy/index.html'&&sha256(beforeSource)==='7fbf57cd250954150c0ae0b271045b4dcea06d4d3d9344bb596ba4e50003a3cc'){
    // PR #2124: exact reviewed public English comment disclosure. Keep the prior selected-English transition below.
    const prior="Comments are available on Japanese-language articles and selected English-language articles.";
    const updated="Comments are available on Japanese-language articles and on public English-language articles that display a comment form.";
    assert.equal(beforeSource.split(prior).length,2,'Expected unique selected-English comment notice source');
    assert.equal(before.split(prior).length,2,'Expected unique selected-English comment notice output');
    assert.equal(sha256(before),'4a99d9e00f540f2f6e9eebc452110beba794a5985eeaee2fa9e8831d6d0ea26a','Public English comment notice generated baseline differs');
    assert.equal(afterSource,beforeSource.replace(prior,updated),'Unapproved public English policy source delta');
    assert.equal(after,before.replace(prior,updated),'Unapproved generated public English policy delta');
    assert.equal(sha256(afterSource),'983d354276879ace07a7cd5b5df9b402a6e282f9a5eedd5c8a14c6d23c6c0f8b','Public English comment notice source differs from pinned bytes');
    assert.equal(sha256(after),'085f2c02aee19a2951e81c4bb9c59ef8a83f5cfb5d433fefefc4bc32f99848e0','Public English comment notice output differs from pinned bytes');
  }else if(beforeSource!==afterSource&&path==='en/privacy-policy/index.html'){
    const prior='Comments are available on Japanese-language articles.';
    const updated='Comments are available on Japanese-language articles and selected English-language articles.';
    assert.equal(beforeSource.split(prior).length,2,'Expected unique prior English comment notice');
    assert.equal(before.split(prior).length,2,'Expected unique generated English comment notice');
    assert.equal(sha256(beforeSource),'f4fda23cf915e492fed02c3e2d85884afabb0aee2eaf06174e6cdb2115feff73','English comment notice baseline differs');
    assert.equal(afterSource,beforeSource.replace(prior,updated),'Unapproved English policy source delta');
    assert.equal(after,before.replace(prior,updated),'Unapproved generated English policy delta');
    assert.equal(sha256(afterSource),'7fbf57cd250954150c0ae0b271045b4dcea06d4d3d9344bb596ba4e50003a3cc','English comment notice source differs from pinned bytes');
    assert.equal(sha256(after),'4a99d9e00f540f2f6e9eebc452110beba794a5985eeaee2fa9e8831d6d0ea26a','English comment notice candidate differs from pinned bytes');
  }else if(beforeSource!==afterSource){
    assert.equal(path,'services/gxworks2-online-support.html','Unapproved source change: '+path);
    assert.equal(gitBlob(afterSource),approvedServiceSourceBlob,'GX Works2 source differs from reviewed link change');
    assert.equal(beforeSource.split(previousLink).length,2,'Previous contact link not unique in main');
    assert.equal(afterSource,beforeSource.replace(previousLink,updatedLink),'Unexpected change beyond the GX Works2 contact link');
    assert.equal(before.split(previousLink).length,2,'Previous candidate contact link not unique');
    assert.equal(after,before.replace(previousLink,updatedLink),'Unexpected generated HTML change beyond the contact link');
    assert.equal(firstElement(after,'header'),firstElement(before,'header'),'Shared header changed');
    assert.equal(firstElement(after,'footer'),firstElement(before,'footer'),'Shared footer changed');
    assert.match(after,/id="consultation-paused-title"/,'GX Works2 pause notice absent');
    assert.doesNotMatch(after,/id="(?:generalConsultationForm|consultationForm|zip-input)"/,'Public upload or contact form unexpectedly visible');
    updatedServiceLinks++;
  }else{
    assert.equal(after,before,'Unrelated generated HTML changed: '+path);
  }
}
// Historical GX transition is checked only when present; unchanged pages must pass.
assert.ok(updatedServiceLinks<=1,'Duplicated historical GX transition');

const articlePath='.github/article-components/integration-compat.css';
const beforeArticle=await file(baseRoot,articlePath),afterArticle=await file(headRoot,articlePath);
assert.equal(afterArticle,beforeArticle,'Article donation visibility CSS must remain unchanged');
const beforeCategory=await file(baseRoot,'.github/site-shells/additional/category.css');
const afterCategory=await file(headRoot,'.github/site-shells/additional/category.css');
assert.equal(afterCategory,beforeCategory,'Category donation visibility CSS must remain unchanged');
console.log(JSON.stringify({result:'PASS',mainVsPr:'unchanged pages or exact reviewed navigation/GX/Japanese policy transitions only; donation and shared shell preserved',pages:headPaths.length,reviewedEnglishTransition:addingApprovedEnglishService,homes,categories,unchangedOtherPages:other,updatedServiceLinks,navigationChanges,articleCss:'unchanged',categoryCss:'unchanged',screenshots:'not covered'},null,2));
