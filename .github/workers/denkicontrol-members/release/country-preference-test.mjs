import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHmac} from 'node:crypto';
import {database,fixture} from '../sqlite-test.mjs';import {service,origin,mirrorOwnerSnapshot} from './service.mjs';
import {ownerStoreSchema} from './owner-store-schema.mjs';
import {migrateOwners,ownerMigrationReadiness} from './owner-store-migrate.mjs';
import {tokenFor,unsubscribe} from '../software-notices/dispatch.mjs';
import {memberOperations} from '../admin-members.mjs';
const legacyMail=env=>createHmac('sha256',env.MEMBER_KEY).update(JSON.stringify(['mail',env.OWNER_EMAIL])).digest('hex');
const file=p=>readFileSync(new URL(p,import.meta.url),'utf8');
function setup(t){
 const primary=database(':memory:',false),owner=database(':memory:',false),schema=file('../pilot/schema.sql');
 const special=schema.replace("ordinal BETWEEN 1 AND 1099511627774","ordinal IN(0,1099511627775)").replace("kind TEXT NOT NULL CHECK(kind='regular')","kind TEXT NOT NULL CHECK((ordinal=0 AND kind='personal') OR (ordinal=1099511627775 AND kind='official'))");
 assert.notEqual(schema,special);
 owner.db.exec(ownerStoreSchema());
 for(const [store,sql] of [[primary,schema]]) {
  store.db.exec(sql);
  for(const p of ['../pilot/leaderboard.sql','notifications.sql','../appearance-schema.sql','../software-notices/schema.sql','../support/schema.sql'])store.db.exec(file(p));
  store.db.exec("CREATE TABLE dc_owner_check_receipt (id TEXT PRIMARY KEY,consumed_at INTEGER NOT NULL) STRICT");
 }
 const env={...fixture(primary),RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:{},PUBLIC_SIGNUP:'1',OWNER_SCOPE_ENABLED:'1',OWNER_MEMBERS:owner};
 const h=(...v)=>createHmac('sha256',env.MEMBER_KEY).update(JSON.stringify(v)).digest('hex');
 for(const [n,kind,key] of [[0,'personal',h('mail',env.OWNER_EMAIL)],[1099511627775,'official',h('owner-mail','official',env.OWNER_EMAIL)]]){
  const subject='synthetic-'+kind;
  owner.db.prepare("INSERT INTO dc_number VALUES(?,printf('%010X',?),?,?,?,'member-v1')").run(n,n,kind,subject,key);
  owner.db.prepare('INSERT INTO dc_identity VALUES(?,?,1)').run(subject,key);
 }
 primary.db.exec('UPDATE dc_gate SET opened=1');
 const messages=[],old=globalThis.fetch;
 globalThis.fetch=async(url,opts)=>{assert.equal(url,'https://api.resend.com/emails');messages.push(JSON.parse(opts.body));return Response.json({id:'synthetic'})};
 t.after(()=>{globalThis.fetch=old;primary.db.close();owner.db.close()});
 const svc=service({});
 function client(){const jar={};return {jar,call:async(route,body={})=>{const pending=[];const r=await svc.fetch(new Request(origin+'/member-api/'+route,{method:'POST',headers:{Origin:origin,'X-DC-Account':'1','Content-Type':'application/json',Cookie:Object.entries(jar).map(([k,v])=>k+'='+v).join('; ')},body:JSON.stringify(body)}),env,{waitUntil:p=>pending.push(p)});await Promise.all(pending);for(const c of r.headers.getSetCookie()){const [k,v]=c.split(';')[0].split('=');if(v)jar[k]=v;else delete jar[k]}return {status:r.status,body:await r.json()}}}}
 async function login(c,mail,expected){primary.db.exec('DELETE FROM dc_limit');owner.db.exec('DELETE FROM dc_limit');const n=messages.length;assert.equal((await c.call('request',{email:mail,lang:'ja',consent:true})).status,200);assert.equal(messages.length,n+1);assert.equal((await c.call('verify',{code:messages.at(-1).text.match(/\b[0-9]{8}\b/)[0],device:'shared'})).status,200);const me=await c.call('me');assert.equal(me.status,200);assert.equal(me.body.number,expected);return me.body}
 return {primary,owner,env,client,login,messages};
}
import {countries,storedCountries,validCountry,countryOrDefault,countrySelection,countryLabel,selectableCountry,suggestedLanguage} from './v39-assets/country-preference.mjs';
import {v39Assets} from './v39-build.mjs';
import {memberDesk} from '../member-desk.mjs';
import {runInNewContext} from 'node:vm';
const fields=(name,country)=>({name,icon:'helmet',photo:'',stars:[],favorites:[],software:{},display:[],...(country===undefined?{}:{country})});
test('allowlist only, 11 confirmed markets plus optional global; JP initial language, others EN',()=>{
 assert.equal(countries.length,12);assert.equal(new Set(countries.map(c=>c[0])).size,12);
 assert.ok(countries.every(([code,ja,en])=>selectableCountry(code)&&validCountry(code)&&ja&&en));assert.equal(storedCountries.length,22);assert.equal(validCountry('IN'),true);assert.equal(selectableCountry('IN'),false);assert.equal(countrySelection('IN'),'LEGACY');
 for(const v of [null,undefined,'','jp','ZZ','JP<script>','https://example.invalid',{},['JP']]){assert.equal(validCountry(v),false);assert.equal(countryOrDefault(v),'GLOBAL')}
 for(const [v] of countries)assert.equal(suggestedLanguage(v),v==='JP'?'ja':'en');
});
test('new optional country through real request/verify/profile; other member isolation, cross-browser, old client and stale revision',async t=>{
 const {primary,client,login}=setup(t),a=client(),b=client(),outsider=client();
 const me=await login(a,'country-test@example.invalid','0000000001');
 const save=(c,view,p)=>c.call('profile',{scope:view.scope,revision:view.revision,profile:p});
 assert.equal((await save(a,me,fields('CountryQA','XX'))).status,400);
 assert.equal((await save(a,me,fields('CountryQA','IN'))).status,400);
 assert.equal((await save(a,me,fields('CountryQA','US'))).status,200);
 // Simulate an existing stored value from before the supported-market change.
 primary.db.exec("UPDATE dc_profile SET revision=revision+1,details=json_set(details,'$.country','IN') WHERE json_extract(details,'$.name')='CountryQA'");
 const second=await login(b,'country-test@example.invalid','0000000001');
 assert.equal(second.profile.country,'IN');
 assert.equal((await save(b,second,fields('CountryQA','IN'))).status,200);
 const unchanged=(await b.call('me')).body;assert.equal(unchanged.profile.country,'IN');
 assert.equal((await save(b,unchanged,fields('CountryQA'))).status,200);
 const legacy=(await b.call('me')).body;assert.equal(legacy.profile.country,'IN');
 assert.equal((await save(b,legacy,fields('CountryQA','AE'))).status,400);
 const foreign=await login(outsider,'another@example.invalid','0000000002');
 assert.equal((await save(outsider,foreign,fields('OtherQA'))).status,200);
 assert.equal((await outsider.call('me')).body.profile.country,undefined);
 assert.equal((await outsider.call('profile',{scope:second.scope,revision:second.revision,profile:fields('CountryQA','JP')})).status,409);
 assert.equal((await save(b,legacy,fields('CountryQA','JP'))).status,200);
 assert.equal((await save(a,second,fields('CountryQA','GB'))).status,409);
 let latest=(await b.call('me')).body;
 const renamedAt=latest.renamedAt;
 assert.equal((await save(b,latest,fields('CountryQA'))).status,200);
 latest=(await b.call('me')).body;
 assert.equal(latest.profile.country,'JP');assert.equal(latest.renamedAt,renamedAt);
 assert.equal((await save(b,latest,fields('CountryQA','GLOBAL'))).status,200);
 latest=(await b.call('me')).body;assert.equal(latest.profile.country,'GLOBAL');
 // A deliberate rename starts the existing 72-hour name lock, not a country lock.
 assert.equal((await save(b,latest,fields('RenamedQA','GLOBAL'))).status,200);
 latest=(await b.call('me')).body;const lockedAt=latest.renamedAt;
 assert.ok(lockedAt>0);
 assert.notEqual((await save(b,latest,fields('BlockedQA','CA'))).status,200);
 assert.equal((await save(b,latest,fields('RenamedQA','CA'))).status,200);
 latest=(await b.call('me')).body;assert.equal(latest.profile.country,'CA');assert.equal(latest.renamedAt,lockedAt);
 assert.equal((await save(b,latest,fields('RenamedQA','GLOBAL'))).status,200);
 latest=(await b.call('me')).body;
 const report=await b.call('export',{scope:latest.scope});assert.equal(report.status,200);assert.equal(report.body.profile.country,'GLOBAL');
 assert.equal(primary.db.prepare("SELECT count(*) n FROM dc_profile WHERE json_extract(details,'$.country')='GLOBAL'").get().n,1);
});
test('owner 0/F each persists its own preference, never copies to other scope',async t=>{
 const {env,client,login}=setup(t),p=client();
 let zero=await login(p,env.OWNER_EMAIL,'0000000000');
 const save=(view,fields)=>p.call('profile',{scope:view.scope,revision:view.revision,profile:fields});
 assert.equal((await save(zero,fields('PersonalCountry','JP'))).status,200);
 assert.equal((await p.call('switch',{scope:zero.scope})).status,200);
 let f=(await p.call('me')).body;assert.equal(f.profile.country,undefined);assert.equal(f.number,'FFFFFFFFFF');
 assert.equal((await save(f,fields('OfficialCountry','US'))).status,200);
 assert.equal((await save(zero,fields('PersonalCountry','AE'))).status,409);
 assert.equal((await p.call('switch',{scope:f.scope})).status,200);
 zero=(await p.call('me')).body;assert.equal(zero.profile.country,'JP');
 assert.equal((await p.call('switch',{scope:zero.scope})).status,200);
 f=(await p.call('me')).body;assert.equal(f.profile.country,'US');
});
test('new and existing UI use same native optional selector, localized full names and account adapter',async()=>{
 const a=v39Assets(),source=a['/mypage/linked.mjs'],start=source.indexOf('function countryField('),end=source.indexOf('function profile(',start);
 assert.ok(a['/mypage/country-preference.mjs']);
 const render=(en,v)=>runInNewContext(source.slice(start,end)+';countryField(value)',{countries,countrySelection,countryLabel,esc:x=>x,t:(ja,english)=>en?english:ja,value:v});
 for(const en of [true,false]){const html=render(en,'AE');assert.equal((html.match(/<option /g)||[]).length,13);assert.match(html,/value="LEGACY" selected disabled/);assert.doesNotMatch(html,/<select[^>]*required/);assert.match(html,/aria-describedby="country-help"/);assert.match(html,en?/United Arab Emirates/:/アラブ首長国連邦/)}
 assert.match(source,/countryField\(a\?\.country\)/);
 const profile={name:'Test',icon:'helmet',photo:'',stars:[],favorites:[],software:{},display:[],earned:[],country:'CA'};
 let sent;
 const d=memberDesk(async(route,body)=>route==='me'?{scope:'opaque',number:'0000000001',profile,revision:0}:(sent=body,{revision:1,profile:{...profile,...body.profile}}));
 assert.equal((await d.refresh()).country,'CA');assert.equal((await d.save({icon:'chip'})).country,'CA');assert.equal(sent.profile.country,'CA');
 assert.equal((await d.save({country:'NL'})).country,'NL');assert.equal(sent.profile.country,'NL');
});
test('untouched optional onboarding country remains absent; deliberate GLOBAL choice after country preserves badge and notification settings',async t=>{
 const {primary,env,client,login}=setup(t),a=client(),b=client(),second=client();
 Object.assign(env,{MEMBER_SOFTWARE_CATALOG_ENABLED:'1',MEMBER_GAME_CATALOG_V39:'1',MEMBER_BADGE_GROWTH_ENABLED:'1'});
 const setupView=await login(a,'unset-country@example.invalid','0000000001');
 assert.equal(setupView.profile?.country,undefined);
 assert.equal((await a.call('profile',{scope:setupView.scope,revision:setupView.revision,profile:fields('UnsetQA')})).status,200);
 const after=await login(b,'unset-country@example.invalid','0000000001');
 assert.equal(after.profile.country,undefined);
 assert.equal(primary.db.prepare("SELECT count(*) n FROM dc_profile WHERE json_type(details,'$.country') IS NULL").get().n,1);
 const otherView=await login(second,'other-country@example.invalid','0000000002');
 const otherFields={...fields('OtherCountryQA','GB'),software:{softvt:{ver:'2.35',notify:true}},stars:['plc-basic'],favorites:['volt-rush']};
 assert.equal((await second.call('profile',{scope:otherView.scope,revision:otherView.revision,profile:otherFields})).status,200);
 const latest=(await second.call('me')).body;
 const update={scope:latest.scope,revision:latest.revision,profile:{...otherFields,country:'GLOBAL'}};
 assert.equal((await second.call('profile',update)).status,200);
 const r=(await second.call('me')).body;
 assert.equal(r.profile.country,'GLOBAL');assert.deepEqual(r.profile.software,latest.profile.software);
 assert.deepEqual(r.profile.stars,latest.profile.stars);assert.deepEqual(r.profile.favorites,latest.profile.favorites);
 assert.deepEqual(r.profile.earned,latest.profile.earned);assert.deepEqual(r.profile.display,latest.profile.display);
 assert.equal((await b.call('me')).body.profile.country,undefined);
});

test('country selector sizing and chevron scoped to real join and settings forms in generated CSS',()=>{
 const a=v39Assets(),css=a['/mypage/desk.css'],client=a['/mypage/linked.mjs'];
 assert.match(client,/country-select-wrap\"><select id="country-preference"/);
 const scope='#desk :is(#join-form,#settings-form)';
 assert.ok(css.includes(scope+' .country-select-wrap {'));
 assert.match(css,/country-select-wrap \{\s*position:relative;display:block;width:100%;max-width:430px;min-width:0/);
 assert.match(css,/#country-preference \{\s*display:block;box-sizing:border-box;width:100%;max-width:100%;min-width:0;\s*min-height:45px;appearance:none/);
 assert.ok(css.includes('html[data-dc-theme=dark] '+scope+' #country-preference {color-scheme:dark}'));
 assert.match(css,/country-select-wrap::after \{[\s\S]*?pointer-events:none/);
 assert.match(css,/#country-preference:focus-visible \{\s*outline:3px/);
 assert.match(css,/color:var\(--ink\);color-scheme:light/);
 assert.match(css,/text-overflow:ellipsis;white-space:nowrap;overflow:hidden/);
});
