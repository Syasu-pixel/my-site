// Approved preview #2217, 7554b55f6d6cb75d523105e6c8997afe9eb50ba5.
// Invert only the reviewed fragments before checking the original per-page digests.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';

const approved = {
  "ja": {
    "footer": "ae72d71089b57ee8212455f641bc4f354a8b0ae2c91536936fa9b779213381ee",
    "b09Rail": "b74211ebcef8a61faa6113c23eacc43229246e7f53145a5c8baa22c8e93af0b3",
    "b10Rail": "d908f61652b68d701c16fe88db920a56dead73bd5e5ac3288138f22ccee507d0",
    "b11Rail": "45eecee592fda6303877204288b522588bf0d0a744c649311849a877bca6146c",
    "rail": "e0f325342ef2141dda47432304368375915316751f075ba4add83b9751221d39",
    "old": "<div class=\"dc-footer-social\" aria-label=\"SNS\">\n    <a class=\"dc-footer-instagram\" href=\"https://www.instagram.com/denkicontrol/\" target=\"_blank\" rel=\"noopener noreferrer\">\n      <span class=\"dc-footer-instagram-mark\" aria-hidden=\"true\">◎</span>\n      <span>電気コントロール Instagram</span>\n    </a>\n  </div>"
  },
  "en": {
    "footer": "79248e98f0cbcea0de0bb48278333479ae8a5ed467bfef38d23461f14e4f2769",
    "b09Rail": "9db26e56e716b034c6ad6e674897ec03e10b31fbbf95fa3c2b32f3eed95d4d11",
    "b10Rail": "51fedd06fd6e7363d34dbbb8374de7a06968ba9eced6eb66d5873c7981f4b777",
    "b11Rail": "ed3109b1d9cda2a830087ff886bd23e77569dc3a1cf5969a91158f3f2bf07869",
    "rail": "53bb1c6c3535ba3801b75fe69d996f0aefa7149f7249c7d74c2a1c6417f1de4f",
    "old": "<div class=\"dc-footer-social\" aria-label=\"Social media\">\n    <a class=\"dc-footer-instagram\" href=\"https://www.instagram.com/denkicontrol/\" target=\"_blank\" rel=\"noopener noreferrer\">\n      <span class=\"dc-footer-instagram-mark\" aria-hidden=\"true\">◎</span>\n      <span>Denkicontrol Instagram</span>\n    </a>\n  </div>"
  }
};
const previousStyle = "\n\n/* Shared footer social link. */\n.dc-footer-social{display:flex;justify-content:center;margin:10px 0 6px!important}\n.dc-footer-instagram{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:36px;padding:7px 12px;border:1px solid #dbe7f3;border-radius:999px;background:#fff;color:#1d4ed8!important;font-size:12px;font-weight:900;line-height:1.3;text-decoration:none!important;box-shadow:0 4px 10px rgba(15,23,42,.04)}\n.dc-footer-instagram:hover,.dc-footer-instagram:focus-visible{border-color:#93c5fd;background:#eff6ff;outline:none}\n.dc-footer-instagram-mark{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border:2px solid currentColor;border-radius:6px;font-size:0;position:relative}\n.dc-footer-instagram-mark::before{content:\"\";width:6px;height:6px;border:2px solid currentColor;border-radius:50%}\n.dc-footer-instagram-mark::after{content:\"\";position:absolute;right:3px;top:3px;width:3px;height:3px;border-radius:50%;background:currentColor}\nhtml[data-dc-theme=dark] .dc-footer-instagram{background:#172536;border-color:#40566f;color:#9dc8ff!important}\nhtml[data-dc-theme=dark] .dc-footer-instagram:hover,html[data-dc-theme=dark] .dc-footer-instagram:focus-visible{background:#203349;border-color:#6280a3}\n";
const assetHashes = {
  "assets/columns/column-rail.css": "1975b2120ad98d2211e8f45c7a77fbc85ac18bc21f3cc348aaadad067fea7c27",
  "assets/columns/column-rail.js": "925b0ef470393f37be46e57928bbd483185255e8632da00aa1e85ceb8cc2d57a"
};
const digest = value => createHash('sha256').update(value).digest('hex');

export async function verifyColumnAssets(root) {
  for (const [file,hash] of Object.entries(assetHashes)) {
    assert.equal(digest(await readFile(resolve(root,file))),hash,'Column asset differs from preview: '+file);
  }
}

// Only the two exact B13 fragments may replace the corresponding B12 rails.
const approvedB13Rails = Object.freeze({
  'index.html': '0570fd8a03d9ba4fb0f5d963c5f6899fda5732ff000356825aa23f5aca0b6b46',
  'en/index.html': 'bba0d788f02df45f0a6de08a922243eb3d2694649e0731cf1f461dcc6c4a3365'
});

export function beforeReviewedAccounts(path,html,{b13RailTransition}={}) {
  const lang=path.startsWith('en/')?'en':'ja';
  const expected=approved[lang];
  const home=path==='index.html'||path==='en/index.html';
  function unique(pattern,label) {
    const matches=html.match(pattern)||[];
    assert.equal(matches.length,1,label+' count: '+path);
    return matches[0];
  }
  function replaceAt(needle,replacement) {
    assert.equal(html.split(needle).length,2,'Unexpected position or count: '+path);
    html=html.replace(needle,()=>replacement);
  }
  const pair=unique(/<div class="dc-footer-social"[^>]*>[\s\S]*?<\/div>/g,'Account buttons');
  const css=unique(/\/\* Shared footer accounts \*\/[\s\S]*?(?=<\/style>)/g,'Account CSS');
  assert.equal(digest(pair),expected.footer,'Account links or labels changed: '+path);
  assert.equal(digest(css),'ca24e5be3400f55353a1103b5d19dd4bfcbfaed93eeff46c390fdc70ec1d2d08','Account CSS changed: '+path);
  assert.ok(unique(/<footer\b[^>]*>[\s\S]*?<\/footer>/g,'Footer').includes(pair),'Accounts outside footer: '+path);
  replaceAt('</nav>\n  '+pair,'</nav>\n  '+expected.old);
  replaceAt(css+'</style>',previousStyle+'</style>');
  if (home) {
    const rail=unique(/<section class="info-box dc-column-rail"[\s\S]*?<\/section>/g,'Column rail');
    let expectedRail=expected.rail;
    if(b13RailTransition!==undefined){
      expectedRail=approvedB13Rails[path];
      assert.deepEqual(b13RailTransition,[expected.rail,expectedRail],'Invalid B13 rail transition: '+path);
    }
    assert.equal(digest(rail),expectedRail,'Column presentation or directory differs from approved preview: '+path);
    const latest='<section class="info-box info-box--latest" id="new">';
    replaceAt(rail+'\n            '+latest,latest);
    replaceAt('<link rel="stylesheet" href="/assets/columns/column-rail.css"></head>','</head>');
    replaceAt('<script src="/assets/columns/column-rail.js" defer></script></body>','</body>');
  }
  assert.doesNotMatch(html,/id="footer-accounts-|class="dc-footer-x"|id="column-rail"|\/assets\/columns\/column-rail\./);
  return html;
}
