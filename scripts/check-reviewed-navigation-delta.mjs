import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=s=>createHash('sha256').update(s).digest('hex');
// An approval is a pinned transition, not a general permission to edit this page.
export function checkReviewedNavigationDelta(path,beforeSource,afterSource,beforeCandidate,afterCandidate,contract){
 const matches=contract.changes.filter(x=>x.path===path&&x.beforeSourceSha256===sha(beforeSource)&&x.afterSourceSha256===sha(afterSource));
 assert.equal(matches.length,1,'No unique reviewed navigation transition: '+path);
 const c=matches[0];
 assert.ok(['index.html','categories/control-basics.html'].includes(path),'Navigation path outside reviewed scope');
 assert.ok(c.before&&c.after&&c.before!==c.after,'Invalid navigation replacement');
 for(const [before,after,label] of [[beforeSource,afterSource,'source'],[beforeCandidate,afterCandidate,'candidate']]){
  assert.equal(before.split(c.before).length,2,'Reviewed fragment must be unique in '+label);
  assert.equal(after,before.replace(c.before,c.after),'Unexpected bytes beyond reviewed navigation '+label);
 }
 return true;
}

const approvedHomeShare = {
  "approval": "Sentinel_63be51bbd9248191bbf68fdf70e467b2",
  "pages": {
    "index.html": {
      "asset": "assets/share/home-share-ja-20261212.jpg",
      "sha256": "fc4beb70852b2995fcb43263f546f0526ca11e4db179047e5ca9307832afb5a3"
    },
    "en/index.html": {
      "asset": "assets/share/home-share-en-20261212.jpg",
      "sha256": "653924172d053cc9777200bd2819bdb53a1530bae4162a955a6523842ae996ac"
    }
  }
};
const originalHomeShare = "https://denkicontrol.com/assets/images/hero/hero-top.png";
export function normalizeReviewedHomeShare(path, html, release) {
 if(!release || !Object.hasOwn(approvedHomeShare.pages,path))return html;
 assert.equal(release.approval,approvedHomeShare.approval,'Unapproved home share image transition');
 assert.deepEqual(release.pages,approvedHomeShare.pages,'Wrong home share image scope or bytes');
 const [head,rest,...extra]=html.split('</head>');
 assert.equal(extra.length,0,'Ambiguous head: '+path);
 assert.ok(rest!==undefined,'Missing head: '+path);
 let normalized=head;
 for(const attribute of ['property="og:image"','name="twitter:image"']){
  const replacement='<meta '+attribute+' content="https://denkicontrol.com/'+release.pages[path].asset+'">';
  assert.equal(normalized.split(replacement).length,2,'Expected one approved home share tag: '+path);
  normalized=normalized.replace(replacement,'<meta '+attribute+' content="'+originalHomeShare+'">');
 }
 return normalized+'</head>'+rest;
}

// #2260 is a candidate, not publication approval. Keep the pre-membership
// manifest intact. Reverse just these four sections and their four TOC entries.
const memberFragments = new Map([
 ['privacy-policy/index.html',["ja","aa518b096eddffe28e32f4915025517ea81dc4546ccab43d5eb35130742c6c3c","21714346ec76bd328fea7b968c487711389f61b710405a9d5f87e70b7abda1cd","<p>国・地域の設定は任意です。サイトの初期表示言語と購入先の地域設定に利用し、公開プロフィールには表示しません。ブラウザーで選択した設定は端末内に保存し、マイページで選択した場合や明示的にアカウントへ保存した場合は会員設定として保存します。国・地域は後から変更または未選択に戻すことができます。退会時の削除とバックアップ保存期間は下記のとおりです。</p>"]],
 ['en/privacy-policy/index.html',["en","05ec466c743c568f245d72bfbb4c1f344051650248b497e57a82c4f13230751e","d6ab0de8513b388d001c5b885ba140b174a58345fc44fe3c4ff1e5df1d3212f6","<p>Country or region is an optional preference. We use it to choose the initial display language and regional shopping destinations; it is not shown on public profiles. A browser selection is stored in that browser. A choice made in My Page or explicitly saved to the account is stored as an account setting. You can change the country or region later or return it to an unselected setting. Account closure and backup retention are described below.</p>"]]
]);
// This checks the exact newly added paragraph inside the exact bilingual member fragment.
// It is used ONLY when the pinned PR base still has the previous policy text.
export function beforeCountryPrivacy(path,html){
 if(!memberFragments.has(path))return html;
 const [lang,oldHash,newHash,paragraph]=memberFragments.get(path);
 const sections=readFileSync(new URL('../.github/workers/denkicontrol-members/release/'+lang+'.html',import.meta.url),'utf8');
 assert.equal(sha(sections),newHash,'Unexpected updated member fragment: '+path);
 assert.equal(sections.split(paragraph).length,2,'Unexpected country paragraph: '+path);
 const previous=sections.replace(paragraph,'');
 assert.equal(sha(previous),oldHash,'Country paragraph must restore exact old fragment: '+path);
 assert.equal(html.split(sections).length,2,'Missing or duplicate country member policy: '+path);
 return html.replace(sections,previous);
}
export function beforeMemberTerms(path,html){
 if(!memberFragments.has(path))return html;
 const [lang,hash,updatedHash,countryParagraph]=memberFragments.get(path);
 const url=new URL('../.github/workers/denkicontrol-members/release/'+lang+'.html',import.meta.url);
 const sections=readFileSync(url,'utf8');
 assert.equal(sha(sections),updatedHash,'Unexpected updated membership text: '+path);
 assert.equal(sections.split(countryParagraph).length,2,'Missing or duplicate country privacy paragraph: '+path);
 assert.equal(sha(sections.replace(countryParagraph,'')),hash,'Country paragraph must restore the historical membership text: '+path);
 const headings=[...sections.matchAll(/id="(member-[a-z]+)"><h2>([^<]+)<\/h2>/g)];
 assert.deepEqual(headings.map(m=>m[1]),['member-terms','member-privacy','member-retention','member-safety']);
 const links=headings.map(([,id,label])=>'<li><a href="#'+id+'">'+label+'</a></li>').join('');
 for(const [part,anchor] of [[sections,'<section class="policy-card" id="article-comments">'],[links,'<li><a href="#article-comments">']]){
  assert.equal(html.split(anchor).length,2,'Missing or duplicate policy anchor: '+path);
  assert.equal(html.split(part+anchor).length,2,'Membership text or contents differ: '+path);
  html=html.replace(part+anchor,anchor);
 }
 assert.doesNotMatch(html,/(?:id="|href="#)member-/,'Unexpected membership markup: '+path);
 return html;
}
