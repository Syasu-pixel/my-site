import {beforeReviewedAccounts,verifyColumnAssets} from './reviewed-home-accounts.mjs';
import {reviewedShell} from './arcade-entrance.mjs';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {beforeCountryAdditional} from './country-header-preservation.mjs';
import {checkReviewedNavigationDelta,normalizeReviewedHomeShare,beforeMemberTerms,beforeCountryPrivacy,beforeSupportPrivacy,supportPrivacyProof,beforeAppearancePrivacy,appearancePrivacyProof} from './check-reviewed-navigation-delta.mjs';

// Strictly compare production-style generated additional pages with each pinned side’s versioned builder.
// This does NOT replace screenshot / browser interaction reviews.
const [baseRoot,baseOut,headRoot,headOut]=process.argv.slice(2);
if([baseRoot,baseOut,headRoot,headOut].some(x=>!x))throw Error('Usage: node scripts/check-donation-main-diff.mjs BASE_ROOT BASE_OUT HEAD_ROOT HEAD_OUT');
const file=(root,path)=>readFile(resolve(root,path),'utf8');
const baseManifest=JSON.parse(await file(baseRoot,'.github/site-shells/additional/manifest.json'));
const headManifest=JSON.parse(await file(headRoot,'.github/site-shells/additional/manifest.json'));
const basePaths=baseManifest.pages.map(x=>x.path);
const headPaths=headManifest.pages.map(x=>x.path);
// Exact one-time country release: require every generated additional page to
// reverse to the prior page through the scoped country inverse. Existing shell
// contracts still run, so unrelated markup, CSS or JavaScript cannot pass.
const countryTemplate=async root=>{try{return await file(root,'.github/site-shells/ui-proposal/header.njk')}catch(error){if(error.code==='ENOENT')return '';throw error;}};
const marker='<div class="dc-country-settings">';
const countryBase=(await countryTemplate(baseRoot)).includes(marker),countryHead=(await countryTemplate(headRoot)).includes(marker);
const countryIntroduced=!countryBase&&countryHead;
const countryRetained=countryBase&&countryHead;
assert.ok(!countryBase||countryHead,'Released country menu cannot be removed');
const countryPrivacyProof=Object.freeze({
 'privacy-policy/index.html':['5ac7fde9b0ba270eb3c0de56faa00547ba807e3e6e12c51c4b52fd8f2d0bc322','ec4acee893743f0e2352f84414ef8a70d8d5c4321945e98348449202aa5f2db0'],
 'en/privacy-policy/index.html':['3d231ffb68d02a51c8a51137eaeab25656b099d6bf3da76941543d50d4b6c368','12a236dcdc0d8b5f23a459eac203736bb57d478b8e91f3cd10e2ece20a833ada']
});

const operatorPath='en/profile/index.html', japon='profile/index.html';
const columnPaths=['columns/index.html','columns/electricity-from-power-plant.html','columns/japan-50hz-60hz-history.html','columns/bird-on-power-line.html','columns/phone-charger-ac-dc.html','columns/watt-and-kwh.html','columns/power-outage-at-home.html'];
const addingColumns=columnPaths.every(p=>!basePaths.includes(p)&&headPaths.includes(p));
const columnRelease=headManifest.japaneseColumnRelease;
const approvedColumnMetaTransition=Object.freeze({
  "columns/why-outlet-slots-differ.html": [
    "a8998eaeda349659be1c7d39812a9a185346a1f37e704bc6b8d441ad9b7bcbf1",
    "7db9d7c1b1a949b1c8763d66f98121e4fa45ad189b569b97b92ee81ca8518d99",
    "e151da197964d43c03bf560a75d9d14c5ce4a613d3d6fbe9c9a019dae5310c46",
    "3ebc71f645dc4608c1b7dd0afcaa7a37eeab1fc1d367a8773f5e64aa3a25c9f0"
  ],
  "columns/bird-on-power-line.html": [
    "151d113fa563555690eb1eff2490bc31ac5623cf86dea78fa50e75e23185b562",
    "bd88bcac8ff6db61040f274e5f5a40bb73da64564858561d085da5b6eda14059",
    "d16a2b851e0bdec672be8ad376d0411a37863f7865b7d8a4cc9ed0f1d0b55e72",
    "7a52c43334404e0304b178a2478e331d56cd66441b539dbbe84d1205b094f272"
  ],
  "columns/phone-charger-ac-dc.html": [
    "38261100a8b955a20a9186327c3e23eb95cc76e5da7053eea35c04358edf7df1",
    "6cf84a97c8de747eac58428e307c50ac079dd1ce54886e34b84ea54db486b9c5",
    "e2c58cebfaa482fb942883f404bc5f159761f379f7216d62f73c2c296de48b88",
    "7ab6eaa8e2310c1bd4976c0fcacebe96f52a6bd69d6841cd3e73f297e5dcc998"
  ],
  "columns/watt-and-kwh.html": [
    "949b1f90c705ccc08a87cae1bc0fe86fb03626f17ecbec6541422a988085e2e3",
    "94ce960baf71b9f4dc119525b725011ad9059ffb85f1d3f675cda5eed06596e6",
    "2f14c2dcdce517f4b3ac881ce3322a812eaf08634552f31ea9ea188a4303a0ec",
    "35d1522e50e2698d990f7d9f4a97e4a504e4a24631d5b6cbb1470ed138d99176"
  ],
  "columns/power-outage-at-home.html": [
    "a0af943d2f985a9ea60871068e7a47decc99aabec6f2819f16e2ee8252f9b23e",
    "6b8721c562072a4150a540d5926d5d9464ffb8ae4ebb64202546feccce04da87",
    "cdea12e697c19948aac4f78aee5cd0c3d1b413eaf4e1c2357f1fbe569f406f9d",
    "beb8c667eed54ef7370642052326642379c64c8f2395c7e27d8554639b6bede0"
  ]
});
const columnMetaRelease=headManifest.metaDescriptionRelease20261211;
const columnMetaTransition=columnMetaRelease?.reviewedTransition??{};
if(columnMetaRelease){
  assert.equal(columnMetaRelease.approval,'owner-approved-2026-12-11','Missing exact column metadata approval');
  assert.deepEqual(Object.keys(columnMetaTransition).sort(),[
    'columns/bird-on-power-line.html','columns/phone-charger-ac-dc.html','columns/power-outage-at-home.html',
    'columns/watt-and-kwh.html','columns/why-outlet-slots-differ.html',
  ],'Unexpected column metadata scope');
  assert.deepEqual(columnMetaTransition,approvedColumnMetaTransition,'Unapproved column metadata fingerprints');
  for(const row of Object.values(columnMetaTransition))assert.ok(Array.isArray(row)&&row.length===4&&row.every(v=>/^[0-9a-f]{64}$/.test(v)),'Missing exact column metadata fingerprints');
}

if(addingColumns){
  assert.deepEqual(columnRelease?.pages,columnPaths,'Unexpected column release scope');
  assert.ok(/^Sentinel_[0-9a-f]+$/.test(columnRelease?.approval??''),'Missing column release authorization reference');
  assert.deepEqual(Object.keys(columnRelease?.reviewedTransition??{}),['index.html',...columnPaths],'Exact homepage and seven-column proof required');
}

// Owner-approved B02 post-category transition; every added page and authored asset is pinned.
const b02Index='columns/index.html';
const b02Pages=Object.freeze({
  "columns/why-bundled-extension-cord-heats.html": [
    "93bf93650858714771d32590b6906b66a2756615fed3e5a1d1aeed2f47e10d67",
    "db26a28498e3f1bd8e26115f334a06658bad1f826a58a3a193d3127e0a2d0af3"
  ],
  "columns/why-doorknob-static-in-winter.html": [
    "90987e74399cdd8ef3493f425bbd66179e3c7fc6740cc75406b14d2e5bf99442",
    "4864b53a74c4be01c517c43f044706962623e42d6a07ac586300a9e3148e20a8"
  ],
  "columns/why-led-bulbs-use-fewer-watts.html": [
    "d405a5fe155efd5f8d2376d93b7ffb5b0ebecb3ec0e6e85cc18f79fa76777a2a",
    "38667bfef54d35eb111bc863e3469a4566da31a261f9938dcd014c71d8e18d38"
  ],
  "columns/why-outlet-slots-differ.html": [
    "a8998eaeda349659be1c7d39812a9a185346a1f37e704bc6b8d441ad9b7bcbf1",
    "7db9d7c1b1a949b1c8763d66f98121e4fa45ad189b569b97b92ee81ca8518d99"
  ],
  "columns/why-washing-machine-needs-earth.html": [
    "90290e25c5af6397a81e0591b8177052741465ad8122821f400503b58db7bca1",
    "f77178cc40684a64a3a7583a4efe3c619552be6546048d2e71798a56edc76a67"
  ]
});
const b02Paths=Object.keys(b02Pages);
const addingB02=b02Paths.some(p=>!basePaths.includes(p)&&headPaths.includes(p));

// Exact five adopted B03 source/rendered artifacts, based on owner-reviewed v7.
const b03Index='columns/index.html';
const b03Pages=Object.freeze({
  "columns/why-a-tv-uses-standby-power.html": [
    "a244827dd47606fb1eabf87af5233a4e0629208d44bb427610d80543aaa4a36f",
    "a61679223878e1c20a47abeb5d460b3492e8be56964d62fe593a5a79832fe508"
  ],
  "columns/why-ih-heats-the-pan.html": [
    "45dfd261f40b63beb61b2f6914e69899e1fff497c3bf6632c74b8d9dfbe1a642",
    "a80dae8e7fb426316c0a418e5ee106031c2cc2b6a89944dbdc567144f573df75"
  ],
  "columns/why-transit-ic-cards-need-no-battery.html": [
    "202f5248bd90e41c8d85daf2a1cf8f29bb7a5296912c17da96dcdb660f0e1c9b",
    "26f5ad5bdf9fbe0ee7b9235b7be53d16ba11b1f654673138ab4cb7bd5e276dac"
  ],
  "columns/why-two-dry-cells-make-three-volts.html": [
    "7b0fa9fb77b0d3b563c974843fabd878001b085a8a7c2b585f66b4457e086d60",
    "885e985b11601d3a385a95ed21197a78d3c49c65155f5e1cf33fab3dd08c5ae7"
  ],
  "columns/why-usb-c-charging-speeds-differ.html": [
    "20b2d32f4c2d98f54aef3200ce0cc3ae88a333754bae9324fb4b405e941fae4c",
    "7a1bd244dd2e86fded63b5772a22fc9708e49c474a3b8c8157d35f24c9b46a57"
  ]
});
const b04Paths=["columns/why-electric-kettle-stops-boiling.html", "columns/why-infrared-remotes-need-aiming.html", "columns/why-microwave-door-has-mesh.html", "columns/why-refrigerator-sides-are-warm.html", "columns/why-staircase-lights-switch-from-either-end.html"];
const b04=headManifest.b04ColumnRelease;
const addingB04=b04Paths.some(p=>!basePaths.includes(p)&&headPaths.includes(p));
if(addingB04){
  assert.equal(b04?.reviewSource,'b131c4346f9c4d061cb0d6edfc036ad812d4b957','Missing adopted B04 source');
  assert.deepEqual(Object.keys(b04.pageHashes),b04Paths,'B04 source proof path mismatch');
  assert.equal(Object.keys(b04.assetHashes).length,27,'B04 asset proof set mismatch');
  assert.equal(createHash('sha256').update(JSON.stringify(b04)).digest('hex'),'ddd62a7e7bfcbc13be79f6e860674342b9747a22fb54b5faeb222efa62ed3be1','B04 proof identity differs from the adopted release');
}
// Candidate-only scope, derived from the exact owner-adopted private fifth batch.
const b05Paths=["columns/bicycle-dynamo-light.html","columns/indoor-solar-calculator.html","columns/optical-mouse-tracking.html","columns/quartz-clock-ticking.html","columns/speaker-voice-coil.html"];
const b05=headManifest.b05ColumnAdoptedPreview;
const addingB05=b05Paths.some(p=>!basePaths.includes(p)&&headPaths.includes(p));
if(addingB05){
  assert.equal(b05?.reviewSource,'93ba768837ef3955719ad9e73b8d23b6f3c2d880','Missing adopted B05 preview source');
  assert.deepEqual(Object.keys(b05.pageHashes),b05Paths,'B05 page set differs from adopted preview');
  assert.equal(Object.keys(b05.assetHashes).length,27,'B05 exact 25 images and two scoped assets required');
  assert.equal(createHash('sha256').update(JSON.stringify(b05)).digest('hex'),'784c8021513db30bf9fbfc000d829b3645fe527f86fdce90939878d4a49e7cd9','B05 adopted preview fingerprint differs');
}
// Candidate-only exception: exact owner-adopted B06, after separate B05.
const b06Paths=["columns/why-digital-kitchen-scale-knows-weight.html","columns/why-electric-toothbrush-bristles-move.html","columns/why-hair-dryer-makes-warm-air.html","columns/why-motion-sensor-light-turns-on.html","columns/why-wifi-weakens-through-walls.html"];
const b06=headManifest.b06ColumnAdoptedPreview;
const addingB06=b06Paths.some(p=>!basePaths.includes(p)&&headPaths.includes(p));
if(addingB06){
  assert.ok(b05Paths.every(p=>basePaths.includes(p)),'B05 must be present before B06');
  assert.equal(b06?.reviewSource,'a14836030d7d7db0186b0a52ab5c3e42bcd94615','Wrong adopted B06 preview source');
  assert.equal(b06?.reviewManifest,'02e1755f4f9381b7b6ab73a241f96ad26e8d707996d4d7bba39f80443e025032','Wrong adopted B06 asset index');
  assert.deepEqual(Object.keys(b06.pageHashes),b06Paths,'B06 page scope differs from adopted preview');
  assert.equal(Object.keys(b06.assetHashes).length,22,'B06 requires exact 20 files of art and two scoped CSS/JS files');
  assert.equal(createHash('sha256').update(JSON.stringify(b06)).digest('hex'),'7f4b10ac7af83de02c610ee3c08cc3b3988a6cd1291b26c04149c404c6c949ae','B06 adopted preview fingerprint differs');
}
// Candidate-only exception: exact owner-adopted B07, after separate B06.
const b07Paths=["columns/how-heat-pumps-warm-a-room-in-winter.html","columns/how-radio-clocks-set-the-time.html","columns/why-a-fan-swings-side-to-side.html","columns/why-noise-cancelling-headphones-get-quiet.html","columns/why-phone-screens-miss-gloved-fingers.html"];
const b07=headManifest.b07ColumnAdoptedPreview;
const addingB07=b07Paths.some(p=>!basePaths.includes(p)&&headPaths.includes(p));
if(addingB07){
  assert.ok(b06Paths.every(p=>basePaths.includes(p)),'B06 must be present before B07');
  assert.equal(b07?.reviewSource,'01febe23fff3a3832ed770665770e212c30085f3','Wrong adopted B07 preview source');
  assert.equal(b07?.reviewManifest,'77a1ba637263b6b1e0f5f51953d5500f524f49b2c87d8adc8e2388969044e98b','Wrong adopted B07 asset index');
  assert.deepEqual(Object.keys(b07.pageHashes),b07Paths,'B07 page scope differs from adopted preview');
  assert.equal(Object.keys(b07.assetHashes).length,24,'B07 requires exact 21 files of art, one MP4 and two scoped CSS/JS files');
  assert.equal(createHash('sha256').update(JSON.stringify(b07)).digest('hex'),'7357839eaf5d3573726be1440da43b206115d435f48d94cdba4477569c87a5db','B07 adopted preview fingerprint differs');
}
// Candidate-only exception: exact owner-adopted B08, after separate B07.
const b08Paths=["columns/where-dehumidifier-water-comes-from.html","columns/why-evaporative-humidifiers-have-no-mist.html","columns/why-gym-photos-vary-in-brightness.html","columns/why-polarized-glasses-darken-lcd-screens.html","columns/why-rice-cookers-rest-before-the-beep.html"];
const b08=headManifest.b08ColumnAdoptedPreview;
const addingB08=b08Paths.some(p=>!basePaths.includes(p)&&headPaths.includes(p));
if(addingB08){
  assert.ok(b07Paths.every(p=>basePaths.includes(p)),'B07 must be present before B08');
  assert.equal(b08?.reviewSource,'8fddd265bace94a18cb748bcb35a3c7c2765c4a8','Wrong adopted B08 preview source');
  assert.equal(b08?.reviewManifest,'82a1f0257c6678c9537806a61f931e9da569fcb36544a286d37c8a38495a46b4','Wrong adopted B08 asset index');
  assert.deepEqual(Object.keys(b08.pageHashes),b08Paths,'B08 page scope differs from adopted preview');
  assert.equal(Object.keys(b08.assetHashes).length,18,'B08 requires exact 15 files of art and three scoped CSS/JS files');
  assert.equal(createHash('sha256').update(JSON.stringify(b08)).digest('hex'),'c136c3e0c8344588aad1a2bc14959c1e5682a394a42d3c2594ea47dc045df945','B08 adopted preview fingerprint differs');
}
// Candidate-only exception: exact owner-adopted B09, after separate B08.
const b09Paths=["columns/how-a-record-needle-reads-music.html","columns/how-elevator-cars-get-power.html","columns/how-thermal-receipts-print-without-ink.html","columns/why-elevators-have-counterweights.html","columns/why-washing-machines-refill-during-spin.html","columns/why-wireless-charging-stops-when-phones-shift.html"];
const b09=headManifest.b09ColumnAdoptedPreview;
const addingB09=b09Paths.some(p=>!basePaths.includes(p)&&headPaths.includes(p));
if(addingB09){
  assert.ok(b08Paths.every(p=>basePaths.includes(p)),'B08 must be present before B09');
  assert.equal(b09?.reviewSource,'4cb8c58eef64e8d222b9cf39bd49be378d08f1aa','Wrong adopted B09 preview source');
  assert.equal(b09?.reviewManifest,'eb0e32f72cc04f566ca65500c6012d60f2c6d97a737c9eee440c871dfebb196a','Wrong adopted B09 asset index');
  assert.deepEqual(Object.keys(b09.pageHashes),b09Paths,'B09 page scope differs from adopted preview');
  assert.equal(Object.keys(b09.assetHashes).length,22,'B09 requires exact 18 files of art and four scoped CSS/JS files');
  assert.equal(createHash('sha256').update(JSON.stringify(b09)).digest('hex'),'d882246ae63436482d9a28281a6c6a0fa59dbdc19ba72078490975d1315a8d91','B09 adopted preview fingerprint differs');
}
// Candidate-only exception: exact owner-adopted B10, after separate B09.
const b10Paths=["columns/how-a-piezo-printer-makes-a-droplet.html","columns/where-a-braking-trains-electricity-goes.html","columns/why-automatic-doors-stay-open.html","columns/why-electronic-paper-keeps-an-image.html","columns/why-image-stabilization-cannot-freeze-a-tram.html"];
const b10=headManifest.b10ColumnAdoptedPreview;
const addingB10=b10Paths.some(p=>!basePaths.includes(p)&&headPaths.includes(p));
if(addingB10){
  assert.ok(b09Paths.every(p=>basePaths.includes(p)),'B09 must be present before B10');
  assert.equal(b10?.reviewSource,'b0cba2933d0ab512373eb7cc1ca783f9d03328c1','Wrong adopted B10 preview source');
  assert.equal(b10?.reviewManifest,'85bdd9be6ece2af8aa62da0c2319447bbe574da2a06428289fa3df13313d944f','Wrong adopted B10 asset index');
  assert.deepEqual(Object.keys(b10.pageHashes),b10Paths,'B10 page scope differs from adopted preview');
  assert.equal(Object.keys(b10.assetHashes).length,18,'B10 requires exact 15 files of art and three scoped CSS/JS files');
  assert.equal(createHash('sha256').update(JSON.stringify(b10)).digest('hex'),'300e2398cf9d829a786ee650c61bbbbff42585096102ffa9c0effd24fc755296','B10 adopted preview fingerprint differs');
}
// Candidate-only exception: exact owner-adopted B11, after separate B10.
const b11Paths=["columns/does-a-barcode-contain-the-price.html","columns/how-an-electric-guitar-hears-a-string.html","columns/how-parking-sonar-measures-distance.html","columns/how-wipers-notice-rain-on-glass.html","columns/why-photocopied-paper-feels-warm.html"];
const b11=headManifest.b11ColumnAdoptedPreview;
const addingB11=b11Paths.some(p=>!basePaths.includes(p)&&headPaths.includes(p));
if(addingB11){
  assert.ok(b10Paths.every(p=>basePaths.includes(p)),'B10 must be present before B11');
  assert.equal(b11?.reviewSource,'1687181126235241efb3dd7a2a9556b9649e2161','Wrong adopted B11 preview source');
  assert.equal(b11?.reviewManifest,'138c1bf764d32eefc7abb5aeeb3024e6a99f8e18aaa6672d26209dc697583fb2','Wrong adopted B11 asset index');
  assert.deepEqual(Object.keys(b11.pageHashes),b11Paths,'B11 page scope differs from adopted preview');
  assert.equal(Object.keys(b11.assetHashes).length,18,'B11 requires exact 15 files of art and three scoped CSS/JS files');
  assert.equal(createHash('sha256').update(JSON.stringify(b11)).digest('hex'),'b79e21ca2acee8a0e9bbfacd8bf41b2747d42036f88b2e0169d443539681c10d','B11 adopted preview fingerprint differs');
}
// Candidate-only exception: exact owner-adopted B12, after separate B11.
const b12Paths=["columns/how-e-bikes-know-when-to-assist.html","columns/how-touchless-faucets-sense-hands.html","columns/why-gps-drifts-between-buildings.html","columns/why-led-bulbs-may-not-dim-smoothly.html","columns/why-paper-bag-vacuums-lose-suction.html"];
const b12=headManifest.b12ColumnAdoptedPreview;
const addingB12=b12Paths.some(p=>!basePaths.includes(p)&&headPaths.includes(p));
if(addingB12){
  assert.ok(b11Paths.every(p=>basePaths.includes(p)),'B11 must be present before B12');
  assert.equal(b12?.reviewSource,'3a783feeb7035bf0bc84f99044f5197ff65b6ecf','Wrong adopted B12 preview source');
  assert.equal(b12?.reviewManifest,'355b3473b562eadec98e57a8b37c21b3f41544df57aa30888ac8c4f4b3aa35e2','Wrong adopted B12 asset index');
  assert.deepEqual(Object.keys(b12.pageHashes),b12Paths,'B12 page scope differs from adopted preview');
  assert.equal(Object.keys(b12.assetHashes).length,19,'B12 requires exact 15 files of art and four scoped CSS/JS files');
  assert.equal(createHash('sha256').update(JSON.stringify(b12)).digest('hex'),'4aed3e0909ff024e3f113bfb6da14893ff0b58ed28e10d138d63ad7e6eeb4180','B12 adopted preview fingerprint differs');
}
// Exact adopted B13 and the separately requested B12 related-card retrofit.
const b13Paths=["columns/how-a-ups-keeps-devices-on.html","columns/how-smoke-alarms-see-smoke.html","columns/why-a-partial-shadow-changes-solar-output.html","columns/why-car-windows-clear-differently.html","columns/why-refrigerators-heat-to-defrost.html"];
const b13=headManifest.b13ColumnAdoptedPreview;
const addingB13=b13Paths.some(p=>!basePaths.includes(p)&&headPaths.includes(p));
if(addingB13){
  assert.ok(b12Paths.every(p=>basePaths.includes(p)),'B12 must be present before B13');
  assert.equal(b13?.reviewSource,'a786b972241a02873edec940c9fbcad443f12b93','Wrong adopted B13 preview source');
  assert.equal(b13?.reviewManifest,'25f657734f8e7e51d0a918ebae7a174490bf6a9af67d9c41aa0d4ffa885ca68a','Wrong adopted B13 archive');
  assert.deepEqual(Object.keys(b13.pageHashes),b13Paths,'B13 page scope differs from adopted preview');
  assert.equal(Object.keys(b13.assetHashes).length,18,'B13 requires exactly 15 artwork and 3 scoped files');
  assert.equal(createHash('sha256').update(JSON.stringify(b13)).digest('hex'),'a9921229d745765158229b0e3a9dbdf3fe2a521fe2ba992649e988990c207dd5','B13 adopted preview fingerprint differs');
}
const b12CardRetrofit=headManifest.b12RelatedCardTransition20261215;
const reviewingB12Cards=JSON.stringify(baseManifest.b12RelatedCardTransition20261215)!==JSON.stringify(b12CardRetrofit);
if(reviewingB12Cards){
  assert.deepEqual(Object.keys(b12CardRetrofit??{}),b12Paths,'Wrong B12 retrofit route scope');
  assert.equal(createHash('sha256').update(JSON.stringify(b12CardRetrofit)).digest('hex'),'03bf956da258190bfcf811414c8d92ef687e27de6f0c93a84f28902127f2b9b1','Wrong B12 retrofit reviewed fingerprint');
}
const b03Paths=Object.keys(b03Pages);
const addingB03=b03Paths.some(p=>!basePaths.includes(p)&&headPaths.includes(p));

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
}else if(addingB13){
  assert.ok(!reviewingEnglishCategories&&!addingB02&&!addingB03&&!addingB04&&!addingB05&&!addingB06&&!addingB07&&!addingB08&&!addingB09&&!addingB10&&!addingB11&&!addingB12,'B13 must be the only new batch');
  assert.deepEqual(headPaths,[...basePaths,...b13Paths],'B13 may add only the five adopted routes');
}else if(addingB12){
  assert.ok(!reviewingEnglishCategories&&!addingB02&&!addingB03&&!addingB04&&!addingB05&&!addingB06&&!addingB07&&!addingB08&&!addingB09&&!addingB10&&!addingB11,'B12 must remain a separate candidate');
  assert.deepEqual(headPaths,[...basePaths,...b12Paths],'B12 may add only the five adopted routes');
}else if(addingB11){
  assert.ok(!reviewingEnglishCategories&&!addingB02&&!addingB03&&!addingB04&&!addingB05&&!addingB06&&!addingB07&&!addingB08&&!addingB09&&!addingB10,'B11 must remain a separate candidate');
  assert.deepEqual(headPaths,[...basePaths,...b11Paths],'B11 may add only the five adopted routes');
}else if(addingB10){
  assert.ok(!reviewingEnglishCategories&&!addingB02&&!addingB03&&!addingB04&&!addingB05&&!addingB06&&!addingB07&&!addingB08&&!addingB09,'B10 must remain a separate candidate');
  assert.deepEqual(headPaths,[...basePaths,...b10Paths],'B10 may add only the five adopted routes');
}else if(addingB09){
  assert.ok(!reviewingEnglishCategories&&!addingB02&&!addingB03&&!addingB04&&!addingB05&&!addingB06&&!addingB07&&!addingB08,'B09 must remain a separate candidate');
  assert.deepEqual(headPaths,[...basePaths,...b09Paths],'B09 may add only the six adopted routes');
}else if(addingB08){
  assert.ok(!reviewingEnglishCategories&&!addingB02&&!addingB03&&!addingB04&&!addingB05&&!addingB06&&!addingB07,'B08 must remain a separate candidate');
  assert.deepEqual(headPaths,[...basePaths,...b08Paths],'B08 may add only the five adopted routes');
}else if(addingB07){
  assert.ok(!reviewingEnglishCategories&&!addingB02&&!addingB03&&!addingB04&&!addingB05&&!addingB06,'B07 must remain a separate candidate');
  assert.deepEqual(headPaths,[...basePaths,...b07Paths],'B07 may add only the five adopted routes');
}else if(addingB06){
  assert.ok(!reviewingEnglishCategories&&!addingB02&&!addingB03&&!addingB04&&!addingB05,'B06 must remain a separate candidate');
  assert.deepEqual(headPaths,[...basePaths,...b06Paths],'B06 may add only the five adopted routes');
}else if(addingB05){
  assert.ok(!reviewingEnglishCategories&&!addingB02&&!addingB03&&!addingB04,'B05 must remain a separate candidate');
  assert.deepEqual(headPaths,[...basePaths,...b05Paths],'B05 may add only the five adopted routes');
}else if(addingB04){
  assert.ok(!reviewingEnglishCategories&&!addingB02&&!addingB03,'B04 must remain a scoped separate release');
  assert.deepEqual(headPaths,[...basePaths,...b04Paths],'B04 must append only the exact five reviewed paths');
}else if(addingB03){
  assert.ok(!reviewingEnglishCategories&&!addingB02,'B03 must be separate from other category releases');
  assert.deepEqual(headPaths,[...basePaths,...b03Paths],'B03 must append only the exact five reviewed paths');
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
  if(addingB13&&b13Paths.includes(path)){
    const source=await file(headRoot,path),rendered=await file(resolve(headOut,'candidate'),path);
    assert.deepEqual([sha256(source),sha256(rendered)],b13.pageHashes[path],'Wrong B13 authored/generated proof: '+path);
    assert.equal(rendered.split('<link rel="canonical" href="https://denkicontrol.com/'+path+'">').length,2,'Wrong B13 canonical');
    assert.equal((rendered.match(/<header\b[^>]*class="[^"]*\bdc-shell\b/g)||[]).length,1,'B13 shell count');
    assert.equal((rendered.match(/class="dc-footer-instagram"/g)||[]).length,1,'B13 footer count');
    assert.doesNotMatch(rendered,/id="articleFeedbackCard"|data-article-comments-slot|noindex|chatgpt\.site/,'No inline test or duplicate controls');
    continue;
  }
  if(addingB12&&b12Paths.includes(path)){
    const source=await file(headRoot,path),rendered=await file(resolve(headOut,'candidate'),path);
    assert.deepEqual([sha256(source),sha256(rendered)],b12.pageHashes[path],'Wrong B12 authored/generated proof: '+path);
    assert.equal(rendered.split('<link rel="canonical" href="https://denkicontrol.com/'+path+'">').length,2,'Wrong B12 canonical');
    assert.equal((rendered.match(/<header\b[^>]*class="[^"]*\bdc-shell\b/g)||[]).length,1,'B12 shell count');
    assert.equal((rendered.match(/class="dc-footer-instagram"/g)||[]).length,1,'B12 footer count');
    assert.doesNotMatch(rendered,/id="articleFeedbackCard"|data-article-comments-slot|noindex|chatgpt\.site/,'No inline test or duplicate controls');
    continue;
  }
  if(addingB11&&b11Paths.includes(path)){
    const source=await file(headRoot,path),rendered=await file(resolve(headOut,'candidate'),path);
    assert.deepEqual([sha256(source),sha256(rendered)],b11.pageHashes[path],'Wrong B11 authored/generated proof: '+path);
    assert.equal(rendered.split('<link rel="canonical" href="https://denkicontrol.com/'+path+'">').length,2,'Wrong B11 canonical');
    assert.equal((rendered.match(/<header\b[^>]*class="[^"]*\bdc-shell\b/g)||[]).length,1,'B11 shell count');
    assert.equal((rendered.match(/class="dc-footer-instagram"/g)||[]).length,1,'B11 footer count');
    assert.doesNotMatch(rendered,/id="articleFeedbackCard"|data-article-comments-slot|noindex|chatgpt\.site/,'No inline test or duplicate controls');
    continue;
  }
  if(addingB10&&b10Paths.includes(path)){
    const source=await file(headRoot,path),rendered=await file(resolve(headOut,'candidate'),path);
    assert.deepEqual([sha256(source),sha256(rendered)],b10.pageHashes[path],'Wrong B10 authored/generated proof: '+path);
    assert.equal(rendered.split('<link rel="canonical" href="https://denkicontrol.com/'+path+'">').length,2,'Wrong B10 canonical');
    assert.equal((rendered.match(/<header\b[^>]*class="[^"]*\bdc-shell\b/g)||[]).length,1,'B10 shell count');
    assert.equal((rendered.match(/class="dc-footer-instagram"/g)||[]).length,1,'B10 footer count');
    assert.doesNotMatch(rendered,/id="articleFeedbackCard"|data-article-comments-slot|noindex|chatgpt\.site/,'No inline test or duplicate controls');
    continue;
  }
  if(addingB09&&b09Paths.includes(path)){
    const source=await file(headRoot,path),rendered=await file(resolve(headOut,'candidate'),path);
    assert.deepEqual([sha256(source),sha256(rendered)],b09.pageHashes[path],'Wrong B09 authored/generated proof: '+path);
    assert.equal(rendered.split('<link rel="canonical" href="https://denkicontrol.com/'+path+'">').length,2,'Wrong B09 canonical');
    assert.equal((rendered.match(/<header\b[^>]*class="[^"]*\bdc-shell\b/g)||[]).length,1,'B09 shell count');
    assert.equal((rendered.match(/class="dc-footer-instagram"/g)||[]).length,1,'B09 footer count');
    assert.doesNotMatch(rendered,/id="articleFeedbackCard"|data-article-comments-slot|noindex|chatgpt\.site/,'No inline test or duplicate controls');
    continue;
  }
  if(addingB08&&b08Paths.includes(path)){
    const source=await file(headRoot,path),rendered=await file(resolve(headOut,'candidate'),path);
    assert.deepEqual([sha256(source),sha256(rendered)],b08.pageHashes[path],'Wrong B08 authored/generated proof: '+path);
    assert.equal(rendered.split('<link rel="canonical" href="https://denkicontrol.com/'+path+'">').length,2,'Wrong B08 canonical');
    assert.equal((rendered.match(/<header\b[^>]*class="[^"]*\bdc-shell\b/g)||[]).length,1,'B08 shell count');
    assert.equal((rendered.match(/class="dc-footer-instagram"/g)||[]).length,1,'B08 footer count');
    assert.doesNotMatch(rendered,/id="articleFeedbackCard"|data-article-comments-slot|noindex|chatgpt\.site/,'No inline test or duplicate controls');
    continue;
  }
  if(addingB07&&b07Paths.includes(path)){
    const source=await file(headRoot,path),rendered=await file(resolve(headOut,'candidate'),path);
    assert.deepEqual([sha256(source),sha256(rendered)],b07.pageHashes[path],'Wrong B07 authored/generated proof: '+path);
    assert.equal(rendered.split('<link rel="canonical" href="https://denkicontrol.com/'+path+'">').length,2,'Wrong B07 canonical');
    assert.equal((rendered.match(/<header\b[^>]*class="[^"]*\bdc-shell\b/g)||[]).length,1,'B07 shell count');
    assert.equal((rendered.match(/class="dc-footer-instagram"/g)||[]).length,1,'B07 footer count');
    assert.doesNotMatch(rendered,/id="articleFeedbackCard"|data-article-comments-slot|noindex|chatgpt\.site/,'No inline test or duplicate controls');
    continue;
  }
  if(addingB06&&b06Paths.includes(path)){
    const source=await file(headRoot,path),rendered=await file(resolve(headOut,'candidate'),path);
    assert.deepEqual([sha256(source),sha256(rendered)],b06.pageHashes[path],'Wrong B06 authored/generated proof: '+path);
    assert.equal(rendered.split('<link rel="canonical" href="https://denkicontrol.com/'+path+'">').length,2,'Wrong B06 canonical');
    assert.equal((rendered.match(/<header\b[^>]*class="[^"]*\bdc-shell\b/g)||[]).length,1,'B06 shell count');
    assert.equal((rendered.match(/class="dc-footer-instagram"/g)||[]).length,1,'B06 footer count');
    assert.doesNotMatch(rendered,/id="articleFeedbackCard"|data-article-comments-slot|noindex|chatgpt\.site/,'No inline test or duplicate controls');
    continue;
  }
  if(addingB05&&b05Paths.includes(path)){
    const source=await file(headRoot,path),rendered=await file(resolve(headOut,'candidate'),path);
    assert.deepEqual([sha256(source),sha256(rendered)],b05.pageHashes[path],'Wrong B05 authored/generated proof: '+path);
    assert.equal(rendered.split('<link rel="canonical" href="https://denkicontrol.com/'+path+'">').length,2,'Wrong B05 canonical');
    assert.equal((rendered.match(/<header\b[^>]*class="[^"]*\bdc-shell\b/g)||[]).length,1,'B05 shell count');
    assert.equal((rendered.match(/class="dc-footer-instagram"/g)||[]).length,1,'B05 footer count');
    assert.doesNotMatch(rendered,/id="articleFeedbackCard"|data-article-comments-slot|noindex/,'No inline test or duplicate controls');
    continue;
  }
  if(addingB04&&b04Paths.includes(path)){
    const source=await file(headRoot,path),rendered=await file(resolve(headOut,'candidate'),path);
    assert.deepEqual([sha256(source),sha256(rendered)],b04.pageHashes[path],'Exact B04 source/generated bytes differ: '+path);
    assert.equal(rendered.split('<link rel="canonical" href="https://denkicontrol.com/'+path+'">').length,2);
    assert.equal((rendered.match(/<header\b[^>]*class="[^"]*\bdc-shell\b/g)||[]).length,1);
    assert.equal((rendered.match(/class="dc-footer-instagram"/g)||[]).length,1);
    assert.doesNotMatch(rendered,/id="articleFeedbackCard"|data-article-comments-slot|noindex/);
    continue;
  }
  if(addingB03&&Object.hasOwn(b03Pages,path)){
    const source=await file(headRoot,path),rendered=await file(resolve(headOut,'candidate'),path);
    assert.deepEqual([sha256(source),sha256(rendered)],b03Pages[path],'Exact B03 source/generated bytes differ: '+path);
    assert.equal(rendered.split('<link rel="canonical" href="https://denkicontrol.com/'+path+'">').length,2,'B03 canonical not unique: '+path);
    assert.equal((rendered.match(/<header\b[^>]*class="[^"]*\bdc-shell\b/g)||[]).length,1,'Expected one shared B03 header');
    assert.equal((rendered.match(/class="dc-footer-instagram"/g)||[]).length,1,'Expected one shared B03 footer');
    assert.doesNotMatch(rendered,/id="articleFeedbackCard"|data-article-comments-slot|noindex/,'B03 additional shell must not contain preview or duplicate feedback');
    continue;
  }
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
  let prior=await file(resolve(baseOut,'candidate'),path);
  let proposed=await file(resolve(headOut,'candidate'),path);
  // Both sides must independently contain the exact released country controls.
  // Reverse them only for historical arcade/CSS checks, without relaxing any source comparison.
  if(countryRetained){prior=beforeCountryAdditional(path,prior);proposed=beforeCountryAdditional(path,proposed);}
  else if(countryIntroduced)proposed=beforeCountryAdditional(path,proposed);
  const before=prior.includes('data-arcade')?reviewedShell(path,prior):prior;
  const priorPolicy=await file(baseRoot,path);
  let proposedPolicy=await file(headRoot,path);
  const appearancePolicy=appearancePrivacyProof[path];
  if(appearancePolicy&&sha256(priorPolicy)===appearancePolicy[1]&&proposedPolicy!==priorPolicy){
    assert.equal(sha256(proposedPolicy),appearancePolicy[2],'Unexpected admin-detail privacy policy bytes: '+path);
    proposedPolicy=beforeAppearancePrivacy(path,proposedPolicy);
    assert.equal(proposedPolicy,priorPolicy,'Admin-detail privacy inverse differs from released consultation policy: '+path);
    proposed=beforeAppearancePrivacy(path,proposed);
  }
  const supportPolicy=supportPrivacyProof[path];
  if(supportPolicy&&sha256(priorPolicy)===supportPolicy[1]&&proposedPolicy!==priorPolicy){
    assert.equal(sha256(proposedPolicy),supportPolicy[2],'Unexpected consultation privacy policy bytes: '+path);
    proposedPolicy=beforeSupportPrivacy(path,proposedPolicy);
    assert.equal(proposedPolicy,priorPolicy,'Consultation privacy inverse differs from released country policy: '+path);
    proposed=beforeSupportPrivacy(path,proposed);
  }
  const countryPolicy=countryPrivacyProof[path];
  if(countryPolicy&&sha256(priorPolicy)===countryPolicy[0]&&proposedPolicy!==priorPolicy){
    assert.equal(sha256(proposedPolicy),countryPolicy[1],'Unexpected country privacy policy bytes: '+path);
    proposedPolicy=beforeCountryPrivacy(path,proposedPolicy);
    assert.equal(proposedPolicy,priorPolicy,'Country privacy inverse differs from baseline: '+path);
    proposed=beforeCountryPrivacy(path,proposed);
  }

  // Only this exact B09 -> B10 pair: five new columns; the rest of each home stays byte-identical.
  if(addingB10 && (path==='index.html'||path==='en/index.html')){
    await verifyColumnAssets(headRoot);
    const [oldRail,newRail]={"index.html":["b74211ebcef8a61faa6113c23eacc43229246e7f53145a5c8baa22c8e93af0b3","d908f61652b68d701c16fe88db920a56dead73bd5e5ac3288138f22ccee507d0"],"en/index.html":["9db26e56e716b034c6ad6e674897ec03e10b31fbbf95fa3c2b32f3eed95d4d11","51fedd06fd6e7363d34dbbb8374de7a06968ba9eced6eb66d5873c7981f4b777"]}[path];
    const exactRail=(doc,expected)=>{
      const rails=doc.match(/<section class="info-box dc-column-rail"[\s\S]*?<\/section>/g)||[];
      assert.equal(rails.length,1,'Unexpected rail count: '+path);
      assert.equal(sha256(rails[0]),expected,'Column order, presentation or text mismatch: '+path);
      return rails[0];
    };
    const prevRail=exactRail(prior,oldRail),nextRail=exactRail(proposed,newRail);
    assert.equal(proposed.replace(nextRail,()=>prevRail),prior,'Unrelated home modification: '+path);
    proposed=proposed.replace(nextRail,()=>prevRail);
  }
  // Only this exact B10 -> B11 pair: five new columns; the rest of each home stays byte-identical.
  if(addingB11 && (path==='index.html'||path==='en/index.html')){
    await verifyColumnAssets(headRoot);
    const [oldRail,newRail]={"index.html":["d908f61652b68d701c16fe88db920a56dead73bd5e5ac3288138f22ccee507d0","45eecee592fda6303877204288b522588bf0d0a744c649311849a877bca6146c"],"en/index.html":["51fedd06fd6e7363d34dbbb8374de7a06968ba9eced6eb66d5873c7981f4b777","ed3109b1d9cda2a830087ff886bd23e77569dc3a1cf5969a91158f3f2bf07869"]}[path];
    const exactRail=(doc,expected)=>{
      const rails=doc.match(/<section class="info-box dc-column-rail"[\s\S]*?<\/section>/g)||[];
      assert.equal(rails.length,1,'Unexpected rail count: '+path);
      assert.equal(sha256(rails[0]),expected,'Column order, presentation or text mismatch: '+path);
      return rails[0];
    };
    const prevRail=exactRail(prior,oldRail),nextRail=exactRail(proposed,newRail);
    assert.equal(proposed.replace(nextRail,()=>prevRail),prior,'Unrelated home modification: '+path);
    proposed=proposed.replace(nextRail,()=>prevRail);
  }
  // Only this exact B11 -> B12 pair: five new columns; the rest of each home stays byte-identical.
  if(addingB13 && (path==='index.html'||path==='en/index.html')){
    const [oldRail,newRail]=b13.railHashes[path];
    const exactRail=(doc,expected)=>{
      const rails=doc.match(/<section class="info-box dc-column-rail"[\s\S]*?<\/section>/g)||[];
      assert.equal(rails.length,1,'Unexpected rail count: '+path);
      assert.equal(sha256(rails[0]),expected,'Column order, presentation or text mismatch: '+path);
      return rails[0];
    };
    const prevRail=exactRail(prior,oldRail),nextRail=exactRail(proposed,newRail);
    assert.equal(proposed.replace(nextRail,()=>prevRail),prior,'Unrelated home modification: '+path);
    proposed=proposed.replace(nextRail,()=>prevRail);
  }
  if(addingB12 && (path==='index.html'||path==='en/index.html')){
    await verifyColumnAssets(headRoot);
    const [oldRail,newRail]={"index.html":["45eecee592fda6303877204288b522588bf0d0a744c649311849a877bca6146c","e0f325342ef2141dda47432304368375915316751f075ba4add83b9751221d39"],"en/index.html":["ed3109b1d9cda2a830087ff886bd23e77569dc3a1cf5969a91158f3f2bf07869","53bb1c6c3535ba3801b75fe69d996f0aefa7149f7249c7d74c2a1c6417f1de4f"]}[path];
    const exactRail=(doc,expected)=>{
      const rails=doc.match(/<section class="info-box dc-column-rail"[\s\S]*?<\/section>/g)||[];
      assert.equal(rails.length,1,'Unexpected rail count: '+path);
      assert.equal(sha256(rails[0]),expected,'Column order, presentation or text mismatch: '+path);
      return rails[0];
    };
    const prevRail=exactRail(prior,oldRail),nextRail=exactRail(proposed,newRail);
    assert.equal(proposed.replace(nextRail,()=>prevRail),prior,'Unrelated home modification: '+path);
    proposed=proposed.replace(nextRail,()=>prevRail);
  }
  // Only the first transition from the Instagram-only shell needs inversion.
  // Later comparisons retain the account markup on both sides.
  if (prior.includes('class="dc-footer-instagram-mark"') && proposed.includes('id="footer-accounts-')) {
    if(path==='index.html')await verifyColumnAssets(headRoot);
    proposed=beforeReviewedAccounts(path,proposed);
  }
  // Preserve original comparison for pre-arcade snapshots. Never permit removal.
  const after=prior.includes('data-arcade')||proposed.includes('data-arcade')?reviewedShell(path,proposed):proposed;
  const beforeSource=priorPolicy;
  const afterSource=proposedPolicy;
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
  const homeShare=headManifest.homeSharingRelease20261212;
  if(home&&homeShare&&JSON.stringify(baseManifest.homeSharingRelease20261212)!==JSON.stringify(homeShare)){
    assert.equal(normalizeReviewedHomeShare(path,afterSource,homeShare),beforeSource,'Home source changed beyond share image URLs: '+path);
    assert.equal(normalizeReviewedHomeShare(path,after,homeShare),before,'Generated home changed beyond share image URLs: '+path);
    const {asset,sha256:digest}=homeShare.pages[path];
    await assert.rejects(readFile(resolve(baseRoot,asset)),{code:'ENOENT'},'Share image URL already exists: '+asset);
    const image=await readFile(resolve(headRoot,asset));
    assert.equal(image.subarray(0,3).toString('hex'),'ffd8ff','Share image is not JPEG: '+asset);
    assert.equal(sha256(image),digest,'Approved share image bytes differ: '+asset);
  }else if(addingColumns&&path==='index.html'){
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
  }else if(addingB13&&path===b03Index){
    assert.deepEqual([beforeSource,before,afterSource,after].map(sha256),b13.indexTransition,'Exact B13 index transition differs');
    for(const [asset,digest] of Object.entries(b13.assetHashes)){
      await assert.rejects(readFile(resolve(baseRoot,asset)),{code:'ENOENT'},'Unexpected preexisting B13 asset: '+asset);
      assert.equal(createHash('sha256').update(await readFile(resolve(headRoot,asset))).digest('hex'),digest,'B13 asset differs: '+asset);
    }
    const cardBlock=/<ul class="electric-grid">((?:<li><a class="electric-card" href="\/columns\/[a-z0-9-]+\.html">[\s\S]*?<\/a><\/li>){5})/;
    for(const [newHtml,oldHtml] of [[afterSource,beforeSource],[after,before]]){
      const section=newHtml.match(cardBlock);
      assert.ok(section,'First five cards must be one anchor per LI');
      assert.equal(newHtml.split('<span>全67本</span>').length,2,'B13 count marker must be unique');
      assert.equal(newHtml.replace(section[1],'').replace('<span>全67本</span>','<span>全62本</span>'),oldHtml,'Unrelated column list bytes changed');
      for(const p of b13Paths)assert.equal(section[1].split('href="/'+p+'"').length,2,'B13 card must occur once: '+p);
    }
    navigationChanges++;
  }else if(reviewingB12Cards&&b12Paths.includes(path)){
    assert.deepEqual([beforeSource,before,afterSource,after].map(sha256),b12CardRetrofit[path],'Wrong B12 retrofit source/output proof: '+path);
    for(const [now,old] of [[afterSource,beforeSource],[after,before]]){
      const previous=old.match(/<section><h2>第12弾のほかのコラム<\/h2><ul>[\s\S]*?<\/ul><\/section>/g);
      const card=now.match(/<nav class="next ogp-section" aria-label="ほかのコラム">[\s\S]*?<\/nav>/g);
      assert.equal(previous?.length,1);assert.equal(card?.length,1);
      const links=(s)=>s.match(/href="[^"]+"/g);
      assert.deepEqual(links(card[0]),links(previous[0]));
      assert.equal((card[0].match(/class="ogp-card"/g)||[]).length,4);
      assert.equal(now.replace(card[0],''),old.replace(previous[0],''),'B12 retrofit may change only its related-story block');
    }
  }else if(addingB12&&path===b03Index){
    assert.deepEqual([beforeSource,before,afterSource,after].map(sha256),b12.indexTransition,'Exact B12 index transition differs');
    for(const [asset,digest] of Object.entries(b12.assetHashes)){
      await assert.rejects(readFile(resolve(baseRoot,asset)),{code:'ENOENT'},'Unexpected preexisting B12 asset: '+asset);
      assert.equal(createHash('sha256').update(await readFile(resolve(headRoot,asset))).digest('hex'),digest,'B12 asset differs: '+asset);
    }
    const cardBlock=/<ul class="electric-grid">((?:<li><a class="electric-card" href="\/columns\/[a-z0-9-]+\.html">[\s\S]*?<\/a><\/li>){5})/;
    for(const [newHtml,oldHtml] of [[afterSource,beforeSource],[after,before]]){
      const section=newHtml.match(cardBlock);
      assert.ok(section,'First five cards must be one anchor per LI');
      assert.equal(newHtml.split('<span>全62本</span>').length,2,'B12 count marker must be unique');
      assert.equal(newHtml.replace(section[1],'').replace('<span>全62本</span>','<span>全57本</span>'),oldHtml,'Unrelated column list bytes changed');
      for(const p of b12Paths)assert.equal(section[1].split('href="/'+p+'"').length,2,'B12 card must occur once: '+p);
    }
    navigationChanges++;
  }else if(addingB11&&path===b03Index){
    assert.deepEqual([beforeSource,before,afterSource,after].map(sha256),b11.indexTransition,'Exact B11 index transition differs');
    for(const [asset,digest] of Object.entries(b11.assetHashes)){
      await assert.rejects(readFile(resolve(baseRoot,asset)),{code:'ENOENT'},'Unexpected preexisting B11 asset: '+asset);
      assert.equal(createHash('sha256').update(await readFile(resolve(headRoot,asset))).digest('hex'),digest,'B11 asset differs: '+asset);
    }
    const cardBlock=/<ul class="electric-grid">((?:<li><a class="electric-card" href="\/columns\/[a-z0-9-]+\.html">[\s\S]*?<\/a><\/li>){5})/;
    for(const [newHtml,oldHtml] of [[afterSource,beforeSource],[after,before]]){
      const section=newHtml.match(cardBlock);
      assert.ok(section,'First five cards must be one anchor per LI');
      assert.equal(newHtml.split('<span>全57本</span>').length,2,'B11 count marker must be unique');
      assert.equal(newHtml.replace(section[1],'').replace('<span>全57本</span>','<span>全52本</span>'),oldHtml,'Unrelated column list bytes changed');
      for(const p of b11Paths)assert.equal(section[1].split('href="/'+p+'"').length,2,'B11 card must occur once: '+p);
    }
    navigationChanges++;
  }else if(addingB10&&path===b03Index){
    assert.deepEqual([beforeSource,before,afterSource,after].map(sha256),b10.indexTransition,'Exact B10 index transition differs');
    for(const [asset,digest] of Object.entries(b10.assetHashes)){
      await assert.rejects(readFile(resolve(baseRoot,asset)),{code:'ENOENT'},'Unexpected preexisting B10 asset: '+asset);
      assert.equal(createHash('sha256').update(await readFile(resolve(headRoot,asset))).digest('hex'),digest,'B10 asset differs: '+asset);
    }
    const cardBlock=/<ul class="electric-grid">((?:<li><a class="electric-card" href="\/columns\/[a-z0-9-]+\.html">[\s\S]*?<\/a><\/li>){5})/;
    for(const [newHtml,oldHtml] of [[afterSource,beforeSource],[after,before]]){
      const section=newHtml.match(cardBlock);
      assert.ok(section,'First five cards must be one anchor per LI');
      assert.equal(newHtml.split('<span>全52本</span>').length,2,'B10 count marker must be unique');
      assert.equal(newHtml.replace(section[1],'').replace('<span>全52本</span>','<span>全47本</span>'),oldHtml,'Unrelated column list bytes changed');
      for(const p of b10Paths)assert.equal(section[1].split('href="/'+p+'"').length,2,'B10 card must occur once: '+p);
    }
    navigationChanges++;
  }else if(addingB09&&path===b03Index){
    assert.deepEqual([beforeSource,before,afterSource,after].map(sha256),b09.indexTransition,'Exact B09 index transition differs');
    for(const [asset,digest] of Object.entries(b09.assetHashes)){
      await assert.rejects(readFile(resolve(baseRoot,asset)),{code:'ENOENT'},'Unexpected preexisting B09 asset: '+asset);
      assert.equal(createHash('sha256').update(await readFile(resolve(headRoot,asset))).digest('hex'),digest,'B09 asset differs: '+asset);
    }
    const cardBlock=/<ul class="electric-grid">((?:<li><a class="electric-card" href="\/columns\/[a-z0-9-]+\.html">[\s\S]*?<\/a><\/li>){6})/;
    for(const [newHtml,oldHtml] of [[afterSource,beforeSource],[after,before]]){
      const section=newHtml.match(cardBlock);
      assert.ok(section,'First six cards must be one anchor per LI');
      assert.equal(newHtml.split('<span>全47本</span>').length,2,'B09 count marker must be unique');
      assert.equal(newHtml.replace(section[1],'').replace('<span>全47本</span>','<span>全41本</span>'),oldHtml,'Unrelated column list bytes changed');
      for(const p of b09Paths)assert.equal(section[1].split('href="/'+p+'"').length,2,'B09 card must occur once: '+p);
    }
    navigationChanges++;
  }else if(addingB08&&path===b03Index){
    assert.deepEqual([beforeSource,before,afterSource,after].map(sha256),b08.indexTransition,'Exact B08 index transition differs');
    for(const [asset,digest] of Object.entries(b08.assetHashes)){
      await assert.rejects(readFile(resolve(baseRoot,asset)),{code:'ENOENT'},'Unexpected preexisting B08 asset: '+asset);
      assert.equal(createHash('sha256').update(await readFile(resolve(headRoot,asset))).digest('hex'),digest,'B08 asset differs: '+asset);
    }
    const cardBlock=/<ul class="electric-grid">((?:<li><a class="electric-card" href="\/columns\/[a-z0-9-]+\.html">[\s\S]*?<\/a><\/li>){5})/;
    for(const [newHtml,oldHtml] of [[afterSource,beforeSource],[after,before]]){
      const section=newHtml.match(cardBlock);
      assert.ok(section,'First five cards must be one anchor per LI');
      assert.equal(newHtml.split('<span>全41本</span>').length,2,'B08 count marker must be unique');
      assert.equal(newHtml.replace(section[1],'').replace('<span>全41本</span>','<span>全36本</span>'),oldHtml,'Unrelated column list bytes changed');
      for(const p of b08Paths)assert.equal(section[1].split('href="/'+p+'"').length,2,'B08 card must occur once: '+p);
    }
    navigationChanges++;
  }else if(addingB07&&path===b03Index){
    assert.deepEqual([beforeSource,before,afterSource,after].map(sha256),b07.indexTransition,'Exact B07 index transition differs');
    for(const [asset,digest] of Object.entries(b07.assetHashes)){
      await assert.rejects(readFile(resolve(baseRoot,asset)),{code:'ENOENT'},'Unexpected preexisting B07 asset: '+asset);
      assert.equal(createHash('sha256').update(await readFile(resolve(headRoot,asset))).digest('hex'),digest,'B07 asset differs: '+asset);
    }
    const cardBlock=/<ul class="electric-grid">((?:<li><a class="electric-card" href="\/columns\/[a-z0-9-]+\.html">[\s\S]*?<\/a><\/li>){5})/;
    for(const [newHtml,oldHtml] of [[afterSource,beforeSource],[after,before]]){
      const section=newHtml.match(cardBlock);
      assert.ok(section,'First five cards must be one anchor per LI');
      assert.equal(newHtml.split('<span>全36本</span>').length,2,'B07 count marker must be unique');
      assert.equal(newHtml.replace(section[1],'').replace('<span>全36本</span>','<span>全31本</span>'),oldHtml,'Unrelated column list bytes changed');
      for(const p of b07Paths)assert.equal(section[1].split('href="/'+p+'"').length,2,'B07 card must occur once: '+p);
    }
    navigationChanges++;
  }else if(addingB06&&path===b03Index){
    assert.deepEqual([beforeSource,before,afterSource,after].map(sha256),b06.indexTransition,'Exact B06 index transition differs');
    for(const [asset,digest] of Object.entries(b06.assetHashes)){
      await assert.rejects(readFile(resolve(baseRoot,asset)),{code:'ENOENT'},'Unexpected preexisting B06 asset: '+asset);
      assert.equal(createHash('sha256').update(await readFile(resolve(headRoot,asset))).digest('hex'),digest,'B06 asset differs: '+asset);
    }
    const cardBlock=/<ul class="electric-grid">((?:<li><a class="electric-card" href="\/columns\/[a-z0-9-]+\.html">[\s\S]*?<\/a><\/li>){5})/;
    for(const [newHtml,oldHtml] of [[afterSource,beforeSource],[after,before]]){
      const section=newHtml.match(cardBlock);
      assert.ok(section,'First five cards must be one anchor per LI');
      assert.equal(newHtml.split('<span>全31本</span>').length,2,'B06 count marker must be unique');
      assert.equal(newHtml.replace(section[1],'').replace('<span>全31本</span>','<span>全26本</span>'),oldHtml,'Unrelated column list bytes changed');
      for(const p of b06Paths)assert.equal(section[1].split('href="/'+p+'"').length,2,'B06 card must occur once: '+p);
    }
    navigationChanges++;
  }else if(addingB05&&path===b03Index){
    assert.deepEqual([beforeSource,before,afterSource,after].map(sha256),b05.indexTransition,'Exact B05 index transition differs');
    for(const [asset,digest] of Object.entries(b05.assetHashes)){
      await assert.rejects(readFile(resolve(baseRoot,asset)),{code:'ENOENT'},'Unexpected preexisting B05 asset: '+asset);
      assert.equal(sha256(await readFile(resolve(headRoot,asset))),digest,'B05 asset differs: '+asset);
    }
    const cardBlock=/<ul class="electric-grid">((?:<li><a class="electric-card" href="\/columns\/[a-z0-9-]+\.html">[\s\S]*?<\/a><\/li>){5})/;
    for(const [newHtml,oldHtml] of [[afterSource,beforeSource],[after,before]]){
      const section=newHtml.match(cardBlock);
      assert.ok(section,'First five cards must be one anchor per LI');
      assert.equal(newHtml.split('<span>全26本</span>').length,2,'B05 count marker must be unique');
      assert.equal(newHtml.replace(section[1],'').replace('<span>全26本</span>','<span>全21本</span>'),oldHtml,'Unrelated column list bytes changed');
      for(const p of b05Paths)assert.equal(section[1].split('href="/'+p+'"').length,2,'B05 card must occur once: '+p);
    }
    navigationChanges++;
  }else if(addingB04&&path===b03Index){
    assert.deepEqual([beforeSource,before,afterSource,after].map(sha256),b04.indexTransition,'Exact B04 category transition differs');
    for(const [asset,digest] of Object.entries(b04.assetHashes))
      assert.equal(createHash('sha256').update(await readFile(resolve(headRoot,asset))).digest('hex'),digest,'B04 accepted asset differs: '+asset);
    assert.match(after,/<span>全21本<\/span>/,'B04 category count missing');
    for(const p of b04Paths)assert.equal(after.split('class="electric-card" href="/'+p+'"').length,2,'B04 category link must appear once: '+p);
    navigationChanges++;
  }else if(addingB03&&path===b03Index){
    assert.deepEqual([beforeSource,before,afterSource,after].map(sha256),["bca9d7c7fedd6faa48ee2f28a6e13ff41aebc6111816dedd8dbdc187fe77be44", "6f4f407662a19d68b814ccae5740571770e84c2ac279da0efa067432de6e0f67", "fbfc24c96844ad88988d8c5d4faa081764db84913c79d885d234ff69da21d54f", "35e88b3fbe1ac566d1358cef2d9fadde3e6b02a0e6e7bc2e799c37e7e1e835c4"],'B03 category source/rendered transition differs');
    for(const [asset,digest] of Object.entries({
  "assets/columns/b03-reading.css": "256e87bc9582c6ad0768dffb94df4667dabc745ba5e27013567e5cc694430df6",
  "assets/images/columns/why-two-dry-cells-make-three-volts-diagram.svg": "76bbc741d9542ae4fe52716de44f9b06b280fc91b958a011b4741d8cdbb887a1",
  "assets/images/columns/why-two-dry-cells-make-three-volts-hero.webp": "f835856a9123b3313bb926466e1f989323dfa70e82e3130ce943877631f8e258",
  "assets/images/columns/why-two-dry-cells-make-three-volts-ogp.jpg": "8e752f90059b017b44fc2f56ce056440d896ccfc53ed85ecf146431f874922cc",
  "assets/images/columns/why-ih-heats-the-pan-diagram.svg": "db0f38587354047cd75998a84b0a52bf946f7c6042893d8efd645bf1fcd0f342",
  "assets/images/columns/why-ih-heats-the-pan-hero.webp": "69e9c98aabf38a9eaa64e6103fcc6fd31234f08525f2b77af501ba86b63d4e5f",
  "assets/images/columns/why-ih-heats-the-pan-ogp.jpg": "ccb0511cd5938752a538086368212c992e7f8b0c356058ed6e53807c7ea4a4e2",
  "assets/images/columns/why-usb-c-charging-speeds-differ-diagram.svg": "83361b1c95875364753df0846af1d551d2a291c4bcc6869a05be3e0e13bd08af",
  "assets/images/columns/why-usb-c-charging-speeds-differ-hero.webp": "9661bf19f92129998563936b9029e7b85675acddb312ed4f19cb28a20a774a13",
  "assets/images/columns/why-usb-c-charging-speeds-differ-ogp.jpg": "37c6406c90567ad0694355fed31ad57ae108b412edae62d60c642ed76986026a",
  "assets/images/columns/why-a-tv-uses-standby-power-diagram.svg": "87b66c5cc9dec039417692b19cc034ca9e5dcc849b3ff78aef0555df27268aca",
  "assets/images/columns/why-a-tv-uses-standby-power-hero.webp": "4116f686f2b47322b1fb511b02bf561c5faedfa5e2a566443c6ca81879a64e03",
  "assets/images/columns/why-a-tv-uses-standby-power-ogp.jpg": "e7e237b89dcb319bc27b728965aa8a12da617a3e4f55b506a4c83377365cd498",
  "assets/images/columns/why-transit-ic-cards-need-no-battery-diagram.svg": "495eb2212b306b077d7d1597326848a111b3cc9e67323aa52d0cdd9b3c8042f9",
  "assets/images/columns/why-transit-ic-cards-need-no-battery-hero.webp": "8e38932a76e8fa2724e06aded226d927b609a08568b0281d5880f117652b07c3",
  "assets/images/columns/why-transit-ic-cards-need-no-battery-ogp.jpg": "0ab7960079cea92dfc74be6cd9a54c9234290e023766923492ccadf89498a64a"
})){
      assert.equal(createHash('sha256').update(await readFile(resolve(headRoot,asset))).digest('hex'),digest,'B03 approved asset differs: '+asset);
    }
    assert.match(after,/<span>全16本<\/span>/,'B03 category count missing');
    for(const p of b03Paths)assert.equal(after.split('class="electric-card" href="/'+p+'"').length,2,'B03 category link must appear once: '+p);
    navigationChanges++;
  }else if(addingB02&&path===b02Index){
    assert.deepEqual([beforeSource,before,afterSource,after].map(sha256),["7f35a120ed28410a432022be6c71b2125ef9c530d25f282d9bca69eaa5129825", "3ffbcc81211caf4278610f2c6a62c61650b73b8f6158665c66dc79cdb4f2dfde", "bca9d7c7fedd6faa48ee2f28a6e13ff41aebc6111816dedd8dbdc187fe77be44", "6f4f407662a19d68b814ccae5740571770e84c2ac279da0efa067432de6e0f67"],'B02 category input/output differs from planned transition');
    for(const [asset,digest] of Object.entries({
  "assets/images/columns/why-bundled-extension-cord-heats-hero.webp": "75be7297fd708e87ff61336aeb769ef6257d4116b92c004a42c0877e69eab476",
  "assets/images/columns/why-bundled-extension-cord-heats-ogp.jpg": "def8205e88899624af830398493be5f041e04eed14f45dfe5085c9bc0a4203ec",
  "assets/images/columns/why-doorknob-static-in-winter-hero.webp": "55f48cbe24be93c825b2d4a860ec2f9e8d534e5dfcbc7d6182c4ce2df8d31e79",
  "assets/images/columns/why-doorknob-static-in-winter-ogp.jpg": "1c25883608286fd8c099a2b707453451881b7c67e268362951816daffe62d0b0",
  "assets/images/columns/why-led-bulbs-use-fewer-watts-hero.webp": "c73c98017bafc6185c767592ce5509f1a3fe9d57bd0d1384b65e0e5ac6f928d2",
  "assets/images/columns/why-led-bulbs-use-fewer-watts-ogp.jpg": "1990e45e04d8dc757df36c3004763362bb67f2d251ef947951f65cf53db8794a",
  "assets/images/columns/why-outlet-slots-differ-hero.webp": "dc09257a68742c17c702c94b4792a61a8e54fc031ed347365508f67e614d67c5",
  "assets/images/columns/why-outlet-slots-differ-ogp.jpg": "8a62d8690a79d49490a463b792cdab3ccd19170e10962b10a47a624f53a287c0",
  "assets/images/columns/why-washing-machine-needs-earth-hero.webp": "2133ed42e9c513d2b7d91176668e28d32d2d9ec81510d7fb7bd4a0792ae06ebd",
  "assets/images/columns/why-washing-machine-needs-earth-ogp.jpg": "489732a85d1755367fcc3414cc55572b33e9a88948918577a1b40afc8f550320",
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
  }else if(beforeSource!==afterSource&&Object.hasOwn(columnMetaTransition,path)){
    // This release authorizes precisely one existing search-description value per listed column.
    const mask=value=>{
      const re=/(<meta name="description" content=")[^"]+(">)/g;
      assert.equal([...value.matchAll(re)].length,1,'Expected exactly one search description: '+path);
      return value.replace(re,'$1[SEARCH_DESCRIPTION]$2');
    };
    assert.deepEqual([beforeSource,before,afterSource,after].map(sha256),columnMetaTransition[path],'Column meta transition differs from approved bytes: '+path);
    assert.equal(mask(afterSource),mask(beforeSource),'Column source changed outside description: '+path);
    assert.equal(mask(after),mask(before),'Generated column changed outside description: '+path);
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
  }else if(beforeSource!==afterSource&&['categories/tools-guide.html','categories/comparison-guide.html'].includes(path)){
    const clampTransitions={
    "categories/tools-guide.html": [
        "c39acc9e99174d1fa2354cd2ff010c63e5cfe1ae38a6de57d0032506fbb959ab",
        "51a9e5863cdef02466c699d3a998be0566f846e19204daa630bf3e938d726337"
    ],
    "categories/comparison-guide.html": [
        "c8332bc91192979a145ecd200134e423d8ce17fec318f66de6e2d85bf5af36c5",
        "979485f4893790dfd2091acb23352f9cbb0a990b21d479de0dfdd7254c3fa59f"
    ]
};
    const torqueTransitions={"categories/tools-guide.html": ["51a9e5863cdef02466c699d3a998be0566f846e19204daa630bf3e938d726337", "9d0b23a84f5856ebc8a12a08501ad477e570e00d0169d593fbd5cbc1e02e9916"], "categories/comparison-guide.html": ["979485f4893790dfd2091acb23352f9cbb0a990b21d479de0dfdd7254c3fa59f", "cd2d02d0349febed43a6f39035fa633a6856b06a332536c38ab5535044ee4f3f"]};
    const actualTransition=[sha256(beforeSource),sha256(afterSource)];
    assert.ok([clampTransitions[path],torqueTransitions[path]].some(p=>p.every((hash,i)=>hash===actualTransition[i])),'Non-reviewed category change');
    const matches=navigation.changes.filter(x=>x.path===path&&x.beforeSourceSha256===sha256(beforeSource)&&x.afterSourceSha256===sha256(afterSource));
    assert.equal(matches.length,1,'Expected a single exact category navigation contract');
    const c=matches[0];
    for(const [from,to] of [[beforeSource,afterSource],[before,after]]){
      assert.equal(from.split(c.before).length,2,'Category anchor not unique');
      assert.equal(from.replace(c.before,c.after),to,'Non-navigation bytes changed');
    }
    navigationChanges++;
  }else if(beforeSource!==afterSource&&['index.html','categories/control-basics.html'].includes(path)){
    checkReviewedNavigationDelta(path,beforeSource,afterSource,before,after,navigation);navigationChanges++;
  }else if(beforeSource!==afterSource&&[policyPath,'en/privacy-policy/index.html'].includes(path)&&afterSource.includes('id="member-terms"')){
    const original=path===policyPath?policyAfter:'983d354276879ace07a7cd5b5df9b402a6e282f9a5eedd5c8a14c6d23c6c0f8b';
    assert.equal(sha256(beforeSource),original,'Unexpected pre-membership policy: '+path);
    assert.equal(beforeMemberTerms(path,afterSource),beforeSource,'Unexpected source edit outside membership: '+path);
    assert.equal(beforeMemberTerms(path,after),before,'Unexpected generated edit outside membership: '+path);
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
  }else if(beforeSource!==afterSource&&['en/index.html','en/categories/control-basics.html'].includes(path)&&afterSource.includes('articles/crimping-tools.html')&&!beforeSource.includes('articles/crimping-tools.html')){
    // Exact approved EN crimping V9 navigation: one existing-list card only.
    // Require unchanged source/generated bytes after the exact insertion is removed.
    const [baseSha,headSha,insertion]={"en/index.html":["e4fa8d1d094339763cf013135ff5989889ef4c68d5ea8c43eb5e754ba7f18161","6681d917819349e88e0e5f90c9d99bcf93de7a21caf9ec12db9a68642e0a34cb","                <li><a href=\"articles/crimping-tools.html\" title=\"Before buying a crimping tool, learn to match the full terminal model, wire type and size, and manufacturer-specified tooling and dies. Compare ferrules and RJ45 tools.\">Choosing a Crimping Tool</a></li>\n"],"en/categories/control-basics.html":["769851a9317acd14ad76ca9e3bf1e52f7514aabda1e1f4101d60a03a34c3587f","e9e0da9d9b98eea86e0090d93e1b920f999e9fb2671f62d8e226079761f310ec","            <a class=\"article-row\" href=\"../articles/crimping-tools.html\" data-control-category=\"wiring\">\n              <span class=\"article-row-media\" aria-hidden=\"true\"><img src=\"../../assets/images/crimping-tools-en/faithful-ogp.webp\" alt=\"\" loading=\"lazy\" decoding=\"async\"></span>\n              <div class=\"article-row-body\">\n              <span class=\"article-tag\">Control Basics</span>\n              <h3>Choosing a Crimping Tool</h3>\n              <p>Before buying a crimping tool, learn to match the full terminal model, wire type and size, and manufacturer-specified tooling and dies. Compare ferrules and RJ45 tools.</p>\n              </div>\n            </a>\n\n"]}[path];
    assert.deepEqual([sha256(beforeSource),sha256(afterSource)],[baseSha,headSha],'Unexpected crimping navigation source bytes: '+path);
    assert.equal(afterSource.split(insertion).length,2,'Expected exactly one crimping navigation insertion: '+path);
    assert.equal(after.split(insertion).length,2,'Expected exactly one generated crimping navigation insertion: '+path);
    assert.equal(afterSource.replace(insertion,''),beforeSource,'Unapproved crimping source change: '+path);
    assert.equal(after.replace(insertion,''),before,'Unapproved crimping generated change: '+path);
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
console.log(JSON.stringify({result:'PASS',mainVsPr:'unchanged pages or exact reviewed navigation/GX/Japanese policy/account and home rail transitions only; donation and shared shell preserved',pages:headPaths.length,reviewedEnglishTransition:addingApprovedEnglishService,homes,categories,unchangedOtherPages:other,updatedServiceLinks,navigationChanges,articleCss:'unchanged',categoryCss:'unchanged',screenshots:'not covered'},null,2));
