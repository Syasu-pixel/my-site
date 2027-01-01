// Approved game-center entrance only. Keep the original candidate digests intact.
import assert from 'node:assert/strict';
import {beforeShoppingMarket} from './shopping-market-reversible.mjs';
import {createHash} from 'node:crypto';
const digest = text => createHash('sha256').update(text).digest('hex');
const cards = {
  "ja": "<a class=\"arc-door\" href=\"/games/\"><img alt=\"\" src=\"/games/factory.svg\"><span><small>DENKI CONTROL ARCADE</small><strong>息抜きに、電気のミニゲーム</strong></span><b><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.95\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M8 5h8c3 0 4 2 4.6 5l1.2 6.2C22.4 20 19 21 17 18l-2-2H9l-2 2c-2 3-5.4 2-4.8-1.8L3.4 10C4 7 5 5 8 5Z\"/><path d=\"M6 10.8h4m-2-2v4\"/><circle cx=\"15\" cy=\"12\" r=\"1.15\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"17.6\" cy=\"9.4\" r=\"1.15\" fill=\"currentColor\" stroke=\"none\"/></svg>ゲームセンターへ →</b></a>",
  "en": "<a class=\"arc-door\" href=\"/games/\"><img alt=\"\" src=\"/games/factory.svg\"><span><small>DENKI CONTROL ARCADE</small><strong>Take a break in the arcade</strong></span><b><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.95\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M8 5h8c3 0 4 2 4.6 5l1.2 6.2C22.4 20 19 21 17 18l-2-2H9l-2 2c-2 3-5.4 2-4.8-1.8L3.4 10C4 7 5 5 8 5Z\"/><path d=\"M6 10.8h4m-2-2v4\"/><circle cx=\"15\" cy=\"12\" r=\"1.15\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"17.6\" cy=\"9.4\" r=\"1.15\" fill=\"currentColor\" stroke=\"none\"/></svg>Visit the arcade →</b></a>"
};
const expected = {
  "ja": [
    "d8a75dee1ffa75d0a4d54a43343bf2950ad984f196336e30006df8d9c9572ca6",
    "cfcb4bc32f664d58cf10cca19e6465dbdeece1c4d1d0b78736a83b0b9376a6b7",
    "ac2690c3899aa6a9d19220d68e292a83f9013aa511c2329e2d28eef2c3600bf1"
  ],
  "en": [
    "e3da209d826f8e50ef9fb138594190098af2b49ecdca4b4cdc5d22d4a85c01fb",
    "af4c8b49e27733d87eb4f5872a4daa5a16684777854e7b1931216be8d02829ca",
    "999531a1b51978c124f470f8876ef012e54413488e2c4272f3e1efcd36db90af"
  ]
};
const marker = '<div class="featured-grid">';
function doorOffset(html) {
  assert.equal(html.split(marker).length,2,'Expected exactly one featured section');
  const end = html.indexOf('</section>',html.indexOf(marker));
  assert.ok(end>0,'Missing featured section boundary');
  return end + '</section>'.length;
}
export function addDoor(html,en) {
  const i=doorOffset(html);
  return html.slice(0,i)+cards[en?'en':'ja']+html.slice(i);
}
export function reviewedShell(path,html) {
  html=beforeShoppingMarket(path,html,{required:false});
  const lang=path.startsWith('en/')?'en':'ja', home=path==='index.html'||path==='en/index.html';
  const styles=html.match(/\/\* Denki Control Arcade: header and home entry only\. \*\/[\s\S]*?(?=<\/style>)/g);
  assert.equal(styles?.length,1,'Arcade style count: '+path);
  assert.equal(digest(styles[0]),'2a2de2a79ee3045d2f71bcaf7c43c96bc103898b04f04b1b6f8987cd03f69fce','Arcade CSS differs: '+path);
  let old=html.replace(styles[0],'');
  const entries=html.match(/<a class="arc-nav [^>]*>[\s\S]*?<\/a>/g);
  assert.equal(entries?.length,2,'Arcade nav count: '+path);
  const anchors=['<button class="dc-icon-button" id="dc-search-toggle"','<a class="dc-contact"','<span class="dc-contact"'];
  for(const [i,a] of entries.entries()){
    assert.equal(digest(a),expected[lang][i],'Wrong arcade nav: '+path);
    assert.ok(html.includes(a+anchors[i])||(i===1&&html.includes(a+anchors[2])),'Wrong arcade location: '+path);
    old=old.replace(a,'');
  }
  assert.equal(html.split('class="arc-door"').length,home?2:1,'Wrong home entry count: '+path);
  if(home){
    assert.equal(digest(cards[lang]),expected[lang][2]);
    const i=doorOffset(old);
    assert.ok(old.startsWith(cards[lang],i),'Wrong arcade entry: '+path);
    old=old.slice(0,i)+old.slice(i+cards[lang].length);
  }
  assert.ok(!old.includes('data-arcade')&&!old.includes('href="/games/"'),'Unexpected arcade entry: '+path);
  return old;
}
