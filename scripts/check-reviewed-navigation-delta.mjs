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
// Consultation-only disclosure: strip precisely the approved paragraph after proving the entire current fragment.
export const supportPrivacyProof=Object.freeze({"privacy-policy/index.html":["ja","ec4acee893743f0e2352f84414ef8a70d8d5c4321945e98348449202aa5f2db0","1d8b9e61e8d45a045415db803ee09e2e798e5eaa6e79898b774cc3ffa6b0fc98","21714346ec76bd328fea7b968c487711389f61b710405a9d5f87e70b7abda1cd","f67d185e7403e0d21cd8d9d0dbb4add669bd73c4e1a2b14a4fd3767ac6fba617","<p>運営への相談は、相談した会員本人と権限のある運営者だけが閲覧でき、一般公開しません。選択した添付ファイルは送信操作までブラウザー内に留まります。送信時に写真（JPEG・PNG・WebP）、PDF、TXTを最大3件まで一時保存します。第三者の機密情報、本人の許可がない個人情報、認証コードやパスワードを添付しないでください。送信済みファイルは送信から30日で閲覧できなくなり、定期処理で削除します。削除に失敗した場合は再試行し、未送信・失敗した一時ファイルも定期的に整理します。添付の保存期限が終了しても相談本文は残ります。安全な運用のため、ファイル形式・サイズ・回数・容量の自動制限や迷惑投稿への送信制限を設けています。</p>"],"en/privacy-policy/index.html":["en","12a236dcdc0d8b5f23a459eac203736bb57d478b8e91f3cd10e2ece20a833ada","eedd8b96947d6a95476892eb48dc5b4954bf8f367c9b8df730421ffea7f1f8d2","d6ab0de8513b388d001c5b885ba140b174a58345fc44fe3c4ff1e5df1d3212f6","c8d23fc07e0f73181a6afe72b14fa02ed5eff30de4f13622fbd392f1d29aedea","<p>Private consultations are accessible only to the member concerned and authorized operators; they are not published. Selected attachment files stay in the browser until you choose to send. Sending temporarily stores up to three photos (JPEG, PNG or WebP), PDF or TXT files. Do not attach third-party confidential information, personal data without the person’s permission, verification codes or passwords. Sent files become inaccessible 30 days after sending and are deleted by scheduled processing. Failed deletions are retried, and temporary files from incomplete or failed sends are also cleaned up periodically. The consultation message text remains when its attachments expire. For safe operation, automatic file type, size, frequency and storage limits apply, and spam may result in restrictions on sending.</p>"]});
// Exact admin detail disclosure, never a wildcard or policy-hash bypass.
export const appearancePrivacyProof=Object.freeze({"privacy-policy/index.html":["ja","1d8b9e61e8d45a045415db803ee09e2e798e5eaa6e79898b774cc3ffa6b0fc98","f0cf0edb09b824b992670bc8c2cbc5c592a1d7fc6a3bfa0a40855bf8ca851e64","f67d185e7403e0d21cd8d9d0dbb4add669bd73c4e1a2b14a4fd3767ac6fba617","b952d26f2674c55611a0d75d8e91b63a0eafd7f1173156299b94a40e47f9f1a4","<p>会員管理や画像の通報対応に必要な範囲で、権限を持つ運営者は専用の非公開管理画面から、会員番号、表示名、利用状態、登録日、本人が選択した国・地域、およびプロフィール画像・カバー画像・背景を確認することがあります。国・地域は本人が選択した任意の設定であり、実際の居住地や接続元の所在地を示すものではありません。これらの閲覧によって会員情報が一般公開されることはありません。</p>"],"en/privacy-policy/index.html":["en","eedd8b96947d6a95476892eb48dc5b4954bf8f367c9b8df730421ffea7f1f8d2","bcd30785a3249f4391f6ce996b196a2516c26113ebd9a7f407bfdc2631450096","c8d23fc07e0f73181a6afe72b14fa02ed5eff30de4f13622fbd392f1d29aedea","c48f5164fe201042dbdfe635a60ee66d92762158f6406290fec500e2eea8803a","<p>Where necessary for membership administration or reviewing image reports, authorized operators may view the member number, display name, account status, registration date, self-selected country or region, and profile, cover and background images in a restricted administration view. The country or region is an optional member-selected preference; it does not identify the member’s actual residence or a location inferred from network access. This administrative access does not make these details public.</p>"]});
function consultationFragment(path){
 const [lang,,,priorHash,nextHash,paragraph]=appearancePrivacyProof[path];
 const current=readFileSync(new URL('../.github/workers/denkicontrol-members/release/'+lang+'.html',import.meta.url),'utf8');
 assert.equal(sha(current),nextHash,'Unexpected admin-detail member fragment: '+path);
 assert.equal(current.split(paragraph).length,2,'Missing or duplicated admin-detail paragraph: '+path);
 const prior=current.replace(paragraph,'');
 assert.equal(sha(prior),priorHash,'Admin-detail paragraph must restore exact consultation fragment: '+path);
 return {prior,current,paragraph};
}
export function beforeAppearancePrivacy(path,html){
 if(!appearancePrivacyProof[path])return html;
 const {prior,current}=consultationFragment(path);
 assert.equal(html.split(current).length,2,'Missing or duplicated exact admin-detail member fragment: '+path);
 return html.replace(current,prior);
}
function countryFragment(path){
 const row=supportPrivacyProof[path], [lang,, ,priorHash,nextHash,paragraph]=row;
 const current=consultationFragment(path).prior;
 assert.equal(sha(current),nextHash,'Unexpected consultation member fragment: '+path);
 assert.equal(current.split(paragraph).length,2,'Missing or duplicated consultation paragraph: '+path);
 const prior=current.replace(paragraph,'');
 assert.equal(sha(prior),priorHash,'Consultation paragraph must restore the released country member fragment: '+path);
 return {prior,current,paragraph};
}
export function beforeSupportPrivacy(path,html){
 if(!supportPrivacyProof[path])return html;
 const {prior,current}=countryFragment(path);
 if(html.includes(consultationFragment(path).current))html=beforeAppearancePrivacy(path,html);
 assert.equal(html.split(current).length,2,'Missing or duplicated exact consultation member fragment: '+path);
 return html.replace(current,prior);
}

export function beforeCountryPrivacy(path,html){
 if(!memberFragments.has(path))return html;
 const [lang,oldHash,newHash,paragraph]=memberFragments.get(path);
 const sections=countryFragment(path).prior;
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
 const current=countryFragment(path);
 const sections=current.prior;
 html=beforeSupportPrivacy(path,html);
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
