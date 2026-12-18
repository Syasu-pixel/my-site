import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {COLUMN_COMMENT_PATHS as paths,COLUMN_COMMENT_RELEASE as release} from '../assets/article-comments/column-scope.mjs';
import {makeArticleClient,COMMENT_API_ORIGIN} from '../assets/article-comments/article-client.mjs';
import {attachProductionArticleComments,SITE_ORIGIN} from '../assets/article-comments/article-production-mount.mjs';
const json=(u,value,status=200)=>({ok:status<400,status,url:u,redirected:false,headers:new Headers({'content-type':'application/json'}),json:async()=>value});
function fixture(path,{origin=SITE_ORIGIN,canonical=SITE_ORIGIN+path,language='ja'}={}){
 let inserted=null;
 const root={matches:()=>true};
 const template={content:{childElementCount:1,firstElementChild:{cloneNode:()=>root}}};
 const slot={hidden:true,isConnected:true,querySelector:()=>inserted,querySelectorAll:()=>[template],append:e=>{inserted=e;}};
 const doc={documentElement:{lang:language},querySelectorAll:selector=>selector==='link[rel=canonical]'?[{getAttribute:()=>canonical}]:[slot]};
 return {doc,slot,location:{origin,pathname:path}};
}
for(const path of paths){
 test('registered exact route starts and queues only its own comment: '+path,async()=>{
  const rows=[],calls=[];
  const transport=async(u,o)=>{
   const p=new URL(u);assert.equal(p.origin,COMMENT_API_ORIGIN);assert.equal(p.searchParams.get('article'),path);assert.equal(p.searchParams.get('release'),release);
   const endpoint=p.pathname.split('/').at(-1); calls.push(endpoint);
   if(endpoint==='readiness')return json(u,{ready:true,release});
   if(endpoint==='session')return json(u,{ready:true});
   if(endpoint==='post'){
    const trial=JSON.parse(o.body);
    rows.push({path,state:'pending',body:trial.body});
    return json(u,{rows});
   }
   return json(u,{rows:[]});
  };
  const {doc,slot,location}=fixture(path);
  const visible=await attachProductionArticleComments({enabled:true,location,doc,allowedPaths:new Set([path]),releaseSha:release,fetcher:transport,mount:({client})=>({refresh:async()=>assert.deepEqual(await client.publicRows(),[]),client})});
  assert(visible);assert.equal(slot.hidden,false);
  assert.deepEqual(await visible.client.submit({action:'post',body:'synthetic'}),[{path,state:'pending',body:'synthetic'}]);
  assert.deepEqual(calls,['readiness','public','session','post']);
 });
}
test('scope derives exactly from six canonical sitemap pages and pinned digest',()=>{
 const sitemap=readFileSync(new URL('../sitemap.xml',import.meta.url),'utf8');
 assert.equal(paths.length,6);
 for(const path of paths)assert.equal(sitemap.split('<loc>'+SITE_ORIGIN+path+'</loc>').length,2,path);
 assert.equal(createHash('sha256').update('denkicontrol-comments/v1\n'+paths.join('\n')+'\n').digest('hex'),release);
});
test('wrong canonical/origin, unknown/category, wrong release and wrong language never call API',async()=>{
 const good=paths[0];for(const [path,extra,sha] of [[good,{origin:'https://example.invalid'},release],[good,{canonical:SITE_ORIGIN+'/columns/'},release],[good,{language:'en'},release],[good,{},'a'.repeat(64)],['/columns/index.html',{},release],['/columns/future.html',{},release]]){
  const f=fixture(path,extra);
  assert.equal(await attachProductionArticleComments({enabled:true,location:f.location,doc:f.doc,allowedPaths:new Set([path]),releaseSha:sha,fetcher:()=>assert.fail('should not request')}),null);
  assert.equal(f.slot.hidden,true);
  if(!paths.includes(path)||sha!==release)assert.throws(()=>makeArticleClient({path,releaseSha:sha,apiOrigin:COMMENT_API_ORIGIN}));
 }
});
test('extensionless routes normalize only when approved; server denial leaves form hidden',async()=>{
 const path=paths[0],f=fixture(path.replace('.html',''),{canonical:SITE_ORIGIN+path});
 let called=false;
 assert.equal(await attachProductionArticleComments({enabled:true,location:f.location,doc:f.doc,allowedPaths:new Set([path]),releaseSha:release,fetcher:async u=>{called=true;assert.equal(new URL(u).searchParams.get('article'),path);return json(u,{ready:false,release},503);}}),null);
 assert(called);assert.equal(f.slot.hidden,true);
});

test('existing Japanese and English mounts still use their own articles and do not submit',async()=>{
 for(const [path,language] of [['/articles/ohms-law-basic.html','ja'],['/en/articles/air-breaker-basic.html','en']]){
  const {doc,slot,location}=fixture(path,{language});
  const existingRelease='b'.repeat(64),calls=[];
  const result=await attachProductionArticleComments({enabled:true,location,doc,allowedPaths:new Set([path]),releaseSha:existingRelease,fetcher:async(u,o)=>{
   const target=new URL(u);assert.equal(o.method??'GET','GET');assert.equal(target.searchParams.get('article'),path);calls.push(target.pathname);
   return json(u,target.pathname.endsWith('/readiness')?{ready:true,release:existingRelease}:{rows:[]});
  },mount:args=>({refresh:async()=>assert.equal(args.lang,language)})});
  assert(result);assert.equal(slot.hidden,false);assert.equal(calls.length,2);
 }
});

test('B03 extends exactly five new canonical column routes and preserves previous release groups',async()=>{
 const {B03_COLUMN_COMMENT_PATHS:added,B03_COLUMN_COMMENT_RELEASE:b03Release,ALL_COLUMN_COMMENT_PATHS:all,isColumnCommentRelease}=await import('../assets/article-comments/column-scope.mjs');
 const sitemap=readFileSync(new URL('../sitemap.xml',import.meta.url),'utf8');
 assert.equal(added.length,5);
 assert.equal(new Set(all).size,67);
 for(const path of added){
   assert.equal(sitemap.split('<loc>'+SITE_ORIGIN+path+'</loc>').length,2,path);
   assert.equal(isColumnCommentRelease(path,b03Release),true);
   assert.equal(isColumnCommentRelease(path,release),false);
 }
 for(const path of paths)assert.equal(isColumnCommentRelease(path,release),true);
 assert.equal(createHash('sha256').update('denkicontrol-comments/v1\n'+added.join('\n')+'\n').digest('hex'),b03Release);
});

test('B04 adds only the five exact routes under a separate readiness release',async()=>{
 const {B04_COLUMN_COMMENT_PATHS:added,B04_COLUMN_COMMENT_RELEASE:b04Release,columnCommentReleaseGroups,isColumnCommentRelease}=await import('../assets/article-comments/column-scope.mjs');
 assert.deepEqual(added,["/columns/why-electric-kettle-stops-boiling.html","/columns/why-infrared-remotes-need-aiming.html","/columns/why-microwave-door-has-mesh.html","/columns/why-refrigerator-sides-are-warm.html","/columns/why-staircase-lights-switch-from-either-end.html"]);
 assert.equal(createHash('sha256').update('denkicontrol-comments/v1\n'+added.join('\n')+'\n').digest('hex'),b04Release);
 assert.deepEqual(columnCommentReleaseGroups.map(g=>g.paths.length),[6,5,5,5,5,5,5,5,6,5,5,5,5]);
 const sitemap=readFileSync(new URL('../sitemap.xml',import.meta.url),'utf8');
 for(const path of added){
  assert.equal(sitemap.split('<loc>'+SITE_ORIGIN+path+'</loc>').length,2,path);
  assert.equal(isColumnCommentRelease(path,b04Release),true);
  for(const g of columnCommentReleaseGroups.filter(group=>group.release!==b04Release))assert.equal(isColumnCommentRelease(path,g.release),false);
 }
 for(const g of columnCommentReleaseGroups.filter(group=>group.release!==b04Release))for(const path of g.paths){
  assert.equal(isColumnCommentRelease(path,g.release),true);
  assert.equal(isColumnCommentRelease(path,b04Release),false);
 }
});

test('B05 exact five adoption routes use a separate pinned read-only readiness handshake',async()=>{
 const scope=await import('../assets/article-comments/column-scope.mjs');
 const release=scope.B05_COLUMN_COMMENT_RELEASE, group=scope.columnCommentReleaseGroups.find(r=>r.release===release);
 assert.deepEqual(group.paths,[
  '/columns/bicycle-dynamo-light.html','/columns/indoor-solar-calculator.html','/columns/optical-mouse-tracking.html','/columns/quartz-clock-ticking.html','/columns/speaker-voice-coil.html'
 ]);
 assert.equal(group.release,release);
 assert.equal(createHash('sha256').update('denkicontrol-comments/v1\n'+group.paths.join('\n')+'\n').digest('hex'),release);
 const sitemap=readFileSync(new URL('../sitemap.xml',import.meta.url),'utf8');
 for(const path of group.paths){
  assert.equal(sitemap.split('<loc>'+SITE_ORIGIN+path+'</loc>').length,2);
  const f=fixture(path);
  const fakes=scope.columnCommentReleaseGroups.filter(row=>row!==group).map(row=>row.release);
  for(const fake of fakes)assert.equal(scope.isColumnCommentRelease(path,fake),false);
  const transport=async (u,o)=>{
   assert.equal(o.method,'GET');const target=new URL(u);
   assert.equal(target.origin,COMMENT_API_ORIGIN);
   assert.equal(target.searchParams.get('article'),path);
   assert.equal(target.searchParams.get('release'),release);
   return json(u,{ready:true,release:fakes[0]});
  };
  assert.equal(await attachProductionArticleComments({enabled:true,location:f.location,doc:f.doc,allowedPaths:new Set(group.paths),releaseSha:release,fetcher:transport}),null);
  assert.equal(f.slot.hidden,true);
 }
 assert.equal(scope.isColumnCommentRelease('/columns/index.html',release),false);
});

test('B06 uses distinct exact five canonical routes and a read-only readiness handshake',async()=>{
 const scope=await import('../assets/article-comments/column-scope.mjs');
 const release=scope.B06_COLUMN_COMMENT_RELEASE, group=scope.columnCommentReleaseGroups.at(5);
 assert.deepEqual(group.paths,["/columns/why-digital-kitchen-scale-knows-weight.html","/columns/why-electric-toothbrush-bristles-move.html","/columns/why-hair-dryer-makes-warm-air.html","/columns/why-motion-sensor-light-turns-on.html","/columns/why-wifi-weakens-through-walls.html"]);
 assert.equal(group.release,release);
 assert.equal(createHash('sha256').update('denkicontrol-comments/v1\n'+group.paths.join('\n')+'\n').digest('hex'),release);
 const sitemap=readFileSync(new URL('../sitemap.xml',import.meta.url),'utf8');
 const old=scope.columnCommentReleaseGroups.slice(0,5);
 for(const path of group.paths){
  assert.equal(sitemap.split('<loc>'+SITE_ORIGIN+path+'</loc>').length,2);
  const good=fixture(path),bad=fixture(path),reads=[];
  const net=reply=>async(u,o)=>{
   assert.equal(o.method??'GET','GET');const target=new URL(u);
   assert.equal(target.origin,COMMENT_API_ORIGIN);
   assert.equal(target.searchParams.get('article'),path);
   assert.equal(target.searchParams.get('release'),release);
   reads.push(target.pathname.split('/').at(-1));
   return json(u,target.pathname.endsWith('/readiness')?{ready:true,release:reply}:{rows:[]});
  };
  const allowedPaths=new Set(group.paths),mount=({client})=>({refresh:async()=>assert.deepEqual(await client.publicRows(),[]),client});
  const blocked=await attachProductionArticleComments({enabled:true,location:bad.location,doc:bad.doc,allowedPaths,releaseSha:release,fetcher:net(old[0].release),mount});
  assert.equal(blocked,null);assert.equal(bad.slot.hidden,true);
  const enabled=await attachProductionArticleComments({enabled:true,location:good.location,doc:good.doc,allowedPaths,releaseSha:release,fetcher:net(release),mount});
  assert.ok(enabled);assert.equal(good.slot.hidden,false);
  assert.deepEqual(reads,['readiness','readiness','public']);
  assert.equal(scope.isColumnCommentRelease(path,release),true);
  for(const g of old)assert.equal(scope.isColumnCommentRelease(path,g.release),false);
 }
 for(const g of old)for(const path of g.paths)assert.equal(scope.isColumnCommentRelease(path,release),false);
 assert.equal(scope.isColumnCommentRelease('/columns/index.html',release),false);
});

test('B07 uses distinct exact five canonical routes and a read-only readiness handshake',async()=>{
 const scope=await import('../assets/article-comments/column-scope.mjs');
 const release=scope.B07_COLUMN_COMMENT_RELEASE, group=scope.columnCommentReleaseGroups.at(6);
 assert.deepEqual(group.paths,["/columns/how-heat-pumps-warm-a-room-in-winter.html","/columns/how-radio-clocks-set-the-time.html","/columns/why-a-fan-swings-side-to-side.html","/columns/why-noise-cancelling-headphones-get-quiet.html","/columns/why-phone-screens-miss-gloved-fingers.html"]);
 assert.equal(group.release,release);
 assert.equal(createHash('sha256').update('denkicontrol-comments/v1\n'+group.paths.join('\n')+'\n').digest('hex'),release);
 const sitemap=readFileSync(new URL('../sitemap.xml',import.meta.url),'utf8');
 const old=scope.columnCommentReleaseGroups.slice(0,6);
 for(const path of group.paths){
  assert.equal(sitemap.split('<loc>'+SITE_ORIGIN+path+'</loc>').length,2);
  const good=fixture(path),bad=fixture(path),reads=[];
  const net=reply=>async(u,o)=>{
   assert.equal(o.method??'GET','GET');const target=new URL(u);
   assert.equal(target.origin,COMMENT_API_ORIGIN);
   assert.equal(target.searchParams.get('article'),path);
   assert.equal(target.searchParams.get('release'),release);
   reads.push(target.pathname.split('/').at(-1));
   return json(u,target.pathname.endsWith('/readiness')?{ready:true,release:reply}:{rows:[]});
  };
  const allowedPaths=new Set(group.paths),mount=({client})=>({refresh:async()=>assert.deepEqual(await client.publicRows(),[]),client});
  const blocked=await attachProductionArticleComments({enabled:true,location:bad.location,doc:bad.doc,allowedPaths,releaseSha:release,fetcher:net(old[0].release),mount});
  assert.equal(blocked,null);assert.equal(bad.slot.hidden,true);
  const enabled=await attachProductionArticleComments({enabled:true,location:good.location,doc:good.doc,allowedPaths,releaseSha:release,fetcher:net(release),mount});
  assert.ok(enabled);assert.equal(good.slot.hidden,false);
  assert.deepEqual(reads,['readiness','readiness','public']);
  assert.equal(scope.isColumnCommentRelease(path,release),true);
  for(const g of old)assert.equal(scope.isColumnCommentRelease(path,g.release),false);
 }
 for(const g of old)for(const path of g.paths)assert.equal(scope.isColumnCommentRelease(path,release),false);
 assert.equal(scope.isColumnCommentRelease('/columns/index.html',release),false);
});

test('B08 uses distinct exact five canonical routes and a read-only readiness handshake',async()=>{
 const scope=await import('../assets/article-comments/column-scope.mjs');
 const release=scope.B08_COLUMN_COMMENT_RELEASE, group=scope.columnCommentReleaseGroups.at(7);
 assert.deepEqual(group.paths,["/columns/where-dehumidifier-water-comes-from.html","/columns/why-evaporative-humidifiers-have-no-mist.html","/columns/why-gym-photos-vary-in-brightness.html","/columns/why-polarized-glasses-darken-lcd-screens.html","/columns/why-rice-cookers-rest-before-the-beep.html"]);
 assert.equal(group.release,release);
 assert.equal(createHash('sha256').update('denkicontrol-comments/v1\n'+group.paths.join('\n')+'\n').digest('hex'),release);
 const sitemap=readFileSync(new URL('../sitemap.xml',import.meta.url),'utf8');
 const old=scope.columnCommentReleaseGroups.slice(0,7);
 for(const path of group.paths){
  assert.equal(sitemap.split('<loc>'+SITE_ORIGIN+path+'</loc>').length,2);
  const good=fixture(path),bad=fixture(path),reads=[];
  const net=reply=>async(u,o)=>{
   assert.equal(o.method??'GET','GET');const target=new URL(u);
   assert.equal(target.origin,COMMENT_API_ORIGIN);
   assert.equal(target.searchParams.get('article'),path);
   assert.equal(target.searchParams.get('release'),release);
   reads.push(target.pathname.split('/').at(-1));
   return json(u,target.pathname.endsWith('/readiness')?{ready:true,release:reply}:{rows:[]});
  };
  const allowedPaths=new Set(group.paths),mount=({client})=>({refresh:async()=>assert.deepEqual(await client.publicRows(),[]),client});
  const blocked=await attachProductionArticleComments({enabled:true,location:bad.location,doc:bad.doc,allowedPaths,releaseSha:release,fetcher:net(old[0].release),mount});
  assert.equal(blocked,null);assert.equal(bad.slot.hidden,true);
  const enabled=await attachProductionArticleComments({enabled:true,location:good.location,doc:good.doc,allowedPaths,releaseSha:release,fetcher:net(release),mount});
  assert.ok(enabled);assert.equal(good.slot.hidden,false);
  assert.deepEqual(reads,['readiness','readiness','public']);
  assert.equal(scope.isColumnCommentRelease(path,release),true);
  for(const g of old)assert.equal(scope.isColumnCommentRelease(path,g.release),false);
 }
 for(const g of old)for(const path of g.paths)assert.equal(scope.isColumnCommentRelease(path,release),false);
 assert.equal(scope.isColumnCommentRelease('/columns/index.html',release),false);
});

test('B09 uses distinct exact six canonical routes and a read-only readiness handshake',async()=>{
 const scope=await import('../assets/article-comments/column-scope.mjs');
 const release=scope.B09_COLUMN_COMMENT_RELEASE, group=scope.columnCommentReleaseGroups.at(8);
 assert.deepEqual(group.paths,["/columns/how-a-record-needle-reads-music.html","/columns/how-elevator-cars-get-power.html","/columns/how-thermal-receipts-print-without-ink.html","/columns/why-elevators-have-counterweights.html","/columns/why-washing-machines-refill-during-spin.html","/columns/why-wireless-charging-stops-when-phones-shift.html"]);
 assert.equal(group.release,release);
 assert.equal(createHash('sha256').update('denkicontrol-comments/v1\n'+group.paths.join('\n')+'\n').digest('hex'),release);
 const sitemap=readFileSync(new URL('../sitemap.xml',import.meta.url),'utf8');
 const old=scope.columnCommentReleaseGroups.slice(0,8);
 for(const path of group.paths){
  assert.equal(sitemap.split('<loc>'+SITE_ORIGIN+path+'</loc>').length,2);
  const good=fixture(path),bad=fixture(path),reads=[];
  const net=reply=>async(u,o)=>{
   assert.equal(o.method??'GET','GET');const target=new URL(u);
   assert.equal(target.origin,COMMENT_API_ORIGIN);
   assert.equal(target.searchParams.get('article'),path);
   assert.equal(target.searchParams.get('release'),release);
   reads.push(target.pathname.split('/').at(-1));
   return json(u,target.pathname.endsWith('/readiness')?{ready:true,release:reply}:{rows:[]});
  };
  const allowedPaths=new Set(group.paths),mount=({client})=>({refresh:async()=>assert.deepEqual(await client.publicRows(),[]),client});
  const blocked=await attachProductionArticleComments({enabled:true,location:bad.location,doc:bad.doc,allowedPaths,releaseSha:release,fetcher:net(old[0].release),mount});
  assert.equal(blocked,null);assert.equal(bad.slot.hidden,true);
  const enabled=await attachProductionArticleComments({enabled:true,location:good.location,doc:good.doc,allowedPaths,releaseSha:release,fetcher:net(release),mount});
  assert.ok(enabled);assert.equal(good.slot.hidden,false);
  assert.deepEqual(reads,['readiness','readiness','public']);
  assert.equal(scope.isColumnCommentRelease(path,release),true);
  for(const g of old)assert.equal(scope.isColumnCommentRelease(path,g.release),false);
 }
 for(const g of old)for(const path of g.paths)assert.equal(scope.isColumnCommentRelease(path,release),false);
 assert.equal(scope.isColumnCommentRelease('/columns/index.html',release),false);
});

test('B10 uses distinct exact five canonical routes and a read-only readiness handshake',async()=>{
 const scope=await import('../assets/article-comments/column-scope.mjs');
 const release=scope.B10_COLUMN_COMMENT_RELEASE, group=scope.columnCommentReleaseGroups.at(9);
 assert.deepEqual(group.paths,["/columns/how-a-piezo-printer-makes-a-droplet.html","/columns/where-a-braking-trains-electricity-goes.html","/columns/why-automatic-doors-stay-open.html","/columns/why-electronic-paper-keeps-an-image.html","/columns/why-image-stabilization-cannot-freeze-a-tram.html"]);
 assert.equal(group.release,release);
 assert.equal(createHash('sha256').update('denkicontrol-comments/v1\n'+group.paths.join('\n')+'\n').digest('hex'),release);
 const sitemap=readFileSync(new URL('../sitemap.xml',import.meta.url),'utf8');
 const old=scope.columnCommentReleaseGroups.slice(0,9);
 for(const path of group.paths){
  assert.equal(sitemap.split('<loc>'+SITE_ORIGIN+path+'</loc>').length,2);
  const good=fixture(path),bad=fixture(path),reads=[];
  const net=reply=>async(u,o)=>{
   assert.equal(o.method??'GET','GET');const target=new URL(u);
   assert.equal(target.origin,COMMENT_API_ORIGIN);
   assert.equal(target.searchParams.get('article'),path);
   assert.equal(target.searchParams.get('release'),release);
   reads.push(target.pathname.split('/').at(-1));
   return json(u,target.pathname.endsWith('/readiness')?{ready:true,release:reply}:{rows:[]});
  };
  const allowedPaths=new Set(group.paths),mount=({client})=>({refresh:async()=>assert.deepEqual(await client.publicRows(),[]),client});
  const blocked=await attachProductionArticleComments({enabled:true,location:bad.location,doc:bad.doc,allowedPaths,releaseSha:release,fetcher:net(old[0].release),mount});
  assert.equal(blocked,null);assert.equal(bad.slot.hidden,true);
  const enabled=await attachProductionArticleComments({enabled:true,location:good.location,doc:good.doc,allowedPaths,releaseSha:release,fetcher:net(release),mount});
  assert.ok(enabled);assert.equal(good.slot.hidden,false);
  assert.deepEqual(reads,['readiness','readiness','public']);
  assert.equal(scope.isColumnCommentRelease(path,release),true);
  for(const g of old)assert.equal(scope.isColumnCommentRelease(path,g.release),false);
 }
 for(const g of old)for(const path of g.paths)assert.equal(scope.isColumnCommentRelease(path,release),false);
 assert.equal(scope.isColumnCommentRelease('/columns/index.html',release),false);
});

test('B11 uses distinct exact five canonical routes and a read-only readiness handshake',async()=>{
 const scope=await import('../assets/article-comments/column-scope.mjs');
 const release=scope.B11_COLUMN_COMMENT_RELEASE, group=scope.columnCommentReleaseGroups.at(10);
 assert.deepEqual(group.paths,["/columns/does-a-barcode-contain-the-price.html","/columns/how-an-electric-guitar-hears-a-string.html","/columns/how-parking-sonar-measures-distance.html","/columns/how-wipers-notice-rain-on-glass.html","/columns/why-photocopied-paper-feels-warm.html"]);
 assert.equal(group.release,release);
 assert.equal(createHash('sha256').update('denkicontrol-comments/v1\n'+group.paths.join('\n')+'\n').digest('hex'),release);
 const sitemap=readFileSync(new URL('../sitemap.xml',import.meta.url),'utf8');
 const old=scope.columnCommentReleaseGroups.slice(0,10);
 for(const path of group.paths){
  assert.equal(sitemap.split('<loc>'+SITE_ORIGIN+path+'</loc>').length,2);
  const good=fixture(path),bad=fixture(path),reads=[];
  const net=reply=>async(u,o)=>{
   assert.equal(o.method??'GET','GET');const target=new URL(u);
   assert.equal(target.origin,COMMENT_API_ORIGIN);
   assert.equal(target.searchParams.get('article'),path);
   assert.equal(target.searchParams.get('release'),release);
   reads.push(target.pathname.split('/').at(-1));
   return json(u,target.pathname.endsWith('/readiness')?{ready:true,release:reply}:{rows:[]});
  };
  const allowedPaths=new Set(group.paths),mount=({client})=>({refresh:async()=>assert.deepEqual(await client.publicRows(),[]),client});
  const blocked=await attachProductionArticleComments({enabled:true,location:bad.location,doc:bad.doc,allowedPaths,releaseSha:release,fetcher:net(old[0].release),mount});
  assert.equal(blocked,null);assert.equal(bad.slot.hidden,true);
  const enabled=await attachProductionArticleComments({enabled:true,location:good.location,doc:good.doc,allowedPaths,releaseSha:release,fetcher:net(release),mount});
  assert.ok(enabled);assert.equal(good.slot.hidden,false);
  assert.deepEqual(reads,['readiness','readiness','public']);
  assert.equal(scope.isColumnCommentRelease(path,release),true);
  for(const g of old)assert.equal(scope.isColumnCommentRelease(path,g.release),false);
 }
 for(const g of old)for(const path of g.paths)assert.equal(scope.isColumnCommentRelease(path,release),false);
 assert.equal(scope.isColumnCommentRelease('/columns/index.html',release),false);
});

test('B12 uses distinct exact five canonical routes and a read-only readiness handshake',async()=>{
 const scope=await import('../assets/article-comments/column-scope.mjs');
 const release=scope.B12_COLUMN_COMMENT_RELEASE, group=scope.columnCommentReleaseGroups.find(g=>g.release===release);
 assert.deepEqual(group.paths,["/columns/how-e-bikes-know-when-to-assist.html","/columns/how-touchless-faucets-sense-hands.html","/columns/why-gps-drifts-between-buildings.html","/columns/why-led-bulbs-may-not-dim-smoothly.html","/columns/why-paper-bag-vacuums-lose-suction.html"]);
 assert.equal(group.release,release);
 assert.equal(createHash('sha256').update('denkicontrol-comments/v1\n'+group.paths.join('\n')+'\n').digest('hex'),release);
 const sitemap=readFileSync(new URL('../sitemap.xml',import.meta.url),'utf8');
 const old=scope.columnCommentReleaseGroups.filter(g=>g.release!==release);
 for(const path of group.paths){
  assert.equal(sitemap.split('<loc>'+SITE_ORIGIN+path+'</loc>').length,2);
  const good=fixture(path),bad=fixture(path),reads=[];
  const net=reply=>async(u,o)=>{
   assert.equal(o.method??'GET','GET');const target=new URL(u);
   assert.equal(target.origin,COMMENT_API_ORIGIN);
   assert.equal(target.searchParams.get('article'),path);
   assert.equal(target.searchParams.get('release'),release);
   reads.push(target.pathname.split('/').at(-1));
   return json(u,target.pathname.endsWith('/readiness')?{ready:true,release:reply}:{rows:[]});
  };
  const allowedPaths=new Set(group.paths),mount=({client})=>({refresh:async()=>assert.deepEqual(await client.publicRows(),[]),client});
  const blocked=await attachProductionArticleComments({enabled:true,location:bad.location,doc:bad.doc,allowedPaths,releaseSha:release,fetcher:net(old[0].release),mount});
  assert.equal(blocked,null);assert.equal(bad.slot.hidden,true);
  const enabled=await attachProductionArticleComments({enabled:true,location:good.location,doc:good.doc,allowedPaths,releaseSha:release,fetcher:net(release),mount});
  assert.ok(enabled);assert.equal(good.slot.hidden,false);
  assert.deepEqual(reads,['readiness','readiness','public']);
  assert.equal(scope.isColumnCommentRelease(path,release),true);
  for(const g of old)assert.equal(scope.isColumnCommentRelease(path,g.release),false);
 }
 for(const g of old)for(const path of g.paths)assert.equal(scope.isColumnCommentRelease(path,release),false);
 assert.equal(scope.isColumnCommentRelease('/columns/index.html',release),false);
});

test('B13 uses distinct exact five canonical routes and a read-only readiness handshake',async()=>{
 const scope=await import('../assets/article-comments/column-scope.mjs');
 const release=scope.B13_COLUMN_COMMENT_RELEASE, group=scope.columnCommentReleaseGroups.find(g=>g.release===release);
 assert.deepEqual(group.paths,["/columns/how-a-ups-keeps-devices-on.html","/columns/how-smoke-alarms-see-smoke.html","/columns/why-a-partial-shadow-changes-solar-output.html","/columns/why-car-windows-clear-differently.html","/columns/why-refrigerators-heat-to-defrost.html"]);
 assert.equal(group.release,release);
 assert.equal(createHash('sha256').update('denkicontrol-comments/v1\n'+group.paths.join('\n')+'\n').digest('hex'),release);
 const sitemap=readFileSync(new URL('../sitemap.xml',import.meta.url),'utf8');
 const old=scope.columnCommentReleaseGroups.filter(g=>g.release!==release);
 for(const path of group.paths){
  assert.equal(sitemap.split('<loc>'+SITE_ORIGIN+path+'</loc>').length,2);
  const good=fixture(path),bad=fixture(path),reads=[];
  const net=reply=>async(u,o)=>{
   assert.equal(o.method??'GET','GET');const target=new URL(u);
   assert.equal(target.origin,COMMENT_API_ORIGIN);
   assert.equal(target.searchParams.get('article'),path);
   assert.equal(target.searchParams.get('release'),release);
   reads.push(target.pathname.split('/').at(-1));
   return json(u,target.pathname.endsWith('/readiness')?{ready:true,release:reply}:{rows:[]});
  };
  const allowedPaths=new Set(group.paths),mount=({client})=>({refresh:async()=>assert.deepEqual(await client.publicRows(),[]),client});
  const blocked=await attachProductionArticleComments({enabled:true,location:bad.location,doc:bad.doc,allowedPaths,releaseSha:release,fetcher:net(old[0].release),mount});
  assert.equal(blocked,null);assert.equal(bad.slot.hidden,true);
  const enabled=await attachProductionArticleComments({enabled:true,location:good.location,doc:good.doc,allowedPaths,releaseSha:release,fetcher:net(release),mount});
  assert.ok(enabled);assert.equal(good.slot.hidden,false);
  assert.deepEqual(reads,['readiness','readiness','public']);
  assert.equal(scope.isColumnCommentRelease(path,release),true);
  for(const g of old)assert.equal(scope.isColumnCommentRelease(path,g.release),false);
 }
 for(const g of old)for(const path of g.paths)assert.equal(scope.isColumnCommentRelease(path,release),false);
 assert.equal(scope.isColumnCommentRelease('/columns/index.html',release),false);
});
