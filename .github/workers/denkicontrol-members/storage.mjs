import {articles,games,products,badges} from './catalog.mjs';
import {growBadges,grantMemberBadges} from './growth-badges.mjs';
import {qualified} from './software-notices/qualified-data.mjs';
import {parseVersion} from './software-notices/version-compare.mjs';
import {check,shape} from './auth.mjs';
import {selectableCountry} from './release/v39-assets/country-preference.mjs';
const canonicalName=value=>value.normalize('NFKC').toLowerCase();
const reservedNames=new Set(['admin','support','denkiControl'.toLowerCase(),'電気コントロール','公式']);
const articleKeys=new Set(articles);
const validRevision=n=>Number.isSafeInteger(n) && n>=0;
const defaultProfile=()=>({name:'',icon:'helmet',photo:'',stars:[],favorites:[],software:{},display:[],earned:[]});
function list(keys,valid,max) {
  check(Array.isArray(keys) && keys.length<=max && keys.length===new Set(keys).size &&
    keys.every(k=>typeof k==='string' && valid(k)));
}
function validate(next,previous,expanded=false,growth=false,now=0,activeGameFavorites=false) {
  const keys=['name','icon','photo','stars','favorites','software','display'];
  // Backward-compatible clients may omit country; an explicit GLOBAL clears it.
  const provided=next&&typeof next==='object'&&Object.hasOwn(next,'country');
  shape(next,provided?[...keys,'country']:keys);
  check(!provided||selectableCountry(next.country)||(Object.hasOwn(previous,'country')&&next.country===previous.country));
  // Preserve every existing stored preference on an unrelated save. An old
  // market code is not writable as a new selection, but it is not a migration.
  if(!provided&&Object.hasOwn(previous,'country'))next.country=previous.country;
  check(typeof next.name==='string' && (next.name===previous.name ||
    /^[\p{L}\p{M}\p{N}_ー・－-]{2,16}$/u.test(next.name.normalize('NFC'))));
  next.name=next.name.normalize('NFC');
  check(['helmet','bolt','chip','tool','games'].includes(next.icon));
  // Cropped RGBA pixels only. No SVG, URLs, metadata or uploaded image file in storage.
  check(typeof next.photo==='string' && (next.photo==='' ||
    (next.photo.length===87384 && /^[A-Za-z0-9+/]+==$/.test(next.photo) && atob(next.photo).length===65536)));
  list(next.stars,k=>articleKeys.has(k),articles.length);
  list(next.favorites,k=>Object.hasOwn(games,k),Object.keys(games).length);
  if(activeGameFavorites){const active=new Set(['shiwake-line','volt-rush','midnight-factory','ponkotsu-robo']);check(next.favorites.every(id=>active.has(id)||previous.favorites.includes(id)));}
  check(next.software && typeof next.software==='object' && !Array.isArray(next.software));
  for(const [id,item] of Object.entries(next.software)) {
    check(expanded?Object.hasOwn(qualified,id):Object.hasOwn(products,id));
    if(expanded&&Object.hasOwn(item,'checkedOn')){
      shape(item,['ver','notify','checkedOn']);
      check(typeof item.checkedOn==='string'&&(item.checkedOn===''||(/^\d{4}-\d{2}-\d{2}$/.test(item.checkedOn)&&Number.isFinite(Date.parse(item.checkedOn))&&Date.parse(item.checkedOn)<=Date.now()+86400000)));
    }else shape(item,['ver','notify']);
    check(typeof item.notify==='boolean' && typeof item.ver==='string' && item.ver.length<=48 && (expanded?!!parseVersion(item.ver,qualified[id].adapter):/^[0-9]{1,3}\.[0-9]{1,5}[A-Z]?$/.test(item.ver)));
  }
  if(growth){
    check(Array.isArray(next.display)&&next.display.length<=3&&next.display.every(x=>typeof x==='string'));
    return growBadges(previous,next,now);
  }
  const earned=new Set(previous.earned);
  if(next.stars.length>=3) earned.add('shelf');
  if(next.stars.length>=5) earned.add('archive');
  if(Object.keys(next.software).length>=2) earned.add('watcher');
  if(Object.keys(next.software).length>=3) earned.add('suite');
  if(earned.has('archive') && earned.has('suite')) earned.add('master');
  list(next.display,k=>Object.hasOwn(badges,k) && earned.has(k),3);
  return {...next,earned:[...earned]};
}
function validSlot(data) {
  check(typeof data.game==='string' && Object.hasOwn(games,data.game) &&
    Number.isInteger(data.slot) && data.slot>=1 && data.slot<=10);
}
// Recheck the scope inside each write. Expired/replaced sessions and stale
// revisions cannot resurrect a deleted save or overwrite the other account.
const authorized='EXISTS(SELECT 1 FROM dc_session WHERE session_key=? AND scope=? AND subject=? AND expires>?)';
export async function storage(c,row,route,data) {
  const {stmt,now,sessionKey}=c, {subject,scope}=row;
  const guard=[sessionKey,scope,subject,now];
  // Owner pilot only: two accounts. Pin the observed peer revision inside
  // the write so simultaneous claims cannot both win, including legacy names.
  const peers=async()=>stmt("SELECT revision,json_extract(details,'$.name') AS name,json_extract(details,'$.holds') AS holds FROM dc_profile WHERE subject<>?",subject).all();
  const ownerOfficial=name=>c.ownerScope&&row.kind==='official'&&['電気コントロール','denkicontrol','運営'].includes(canonicalName(name));
  const taken=(name,others)=>!!name&&((!ownerOfficial(name)&&(reservedNames.has(canonicalName(name))||
    /公式|運営|管理者|電気コントロール|denkicontrol|^admin$|^support$|^official$/.test(canonicalName(name).replace(/[_・-]/g,''))))||
    others.some(x=>JSON.parse(x.holds||'[]').some(h=>h.until>now&&h.name===canonicalName(name)))||
    others.some(x=>x.name&&canonicalName(x.name)===canonicalName(name)));
  const busy=async name=>c.pilot? (taken(name,[])||!!(await stmt(`SELECT 1 FROM dc_profile WHERE json_extract(details,'$.normalized')=? AND subject<>?
      UNION ALL SELECT 1 FROM dc_hold WHERE name=? AND subject<>? AND until_at>? LIMIT 1`,canonicalName(name),subject,canonicalName(name),subject,now).first())):taken(name,(await peers()).results);
  const sharedBusy=async name=>c.ownerScope&&(!c.sharedDB||!!await c.sharedDB.prepare(
    "SELECT 1 FROM dc_profile WHERE json_extract(details,'$.normalized')=? UNION ALL SELECT 1 FROM dc_hold WHERE name=? AND subject<>? AND until_at>? LIMIT 1").bind(canonicalName(name),canonicalName(name),subject,now).first());
  if(route==='/name-check'){
    shape(data,['scope','name']);
    check(typeof data.name==='string'&&/^[\p{L}\p{M}\p{N}_ー・－-]{2,16}$/u.test(data.name.normalize('NFC')));
    if(c.pilot)await c.throttle(subject,'name',60,30);
    return {available:!await busy(data.name)&&!await sharedBusy(data.name)};
  }
  if(route==='/me' || route==='/profile') {
    const stored=await stmt('SELECT revision,renamed_at,details FROM dc_profile WHERE subject=?',subject).first();
    const saved=stored?JSON.parse(stored.details):defaultProfile(), revision=stored?.revision??0;
    // Founding entitlement is permanent even before an existing profile is edited. It is
    // sourced from the authenticated immutable registration record, never client state.
    // Normal profile saves persist the same earned array and stable registration timestamp.
    const details=c.pilot&&c.badgeGrowth?grantMemberBadges(saved,row,now,c.ownerScope):saved;
    // Exclude reservation history from the API and from user-editable fields.
    const holds=(details.holds||[]).filter(h=>h.until>now);
    delete details.holds; delete details.normalized;
    let renamedAt=stored?.renamed_at??null;
    if(route==='/me') {
      shape(data,[]);
      if(c.pilot){
        // Only public decision types and dates for the signed-in member. No free-text audit fields.
        const notices=await stmt(`SELECT action,stamp FROM dc_audit WHERE number=? AND stamp>? AND stamp<=?
          AND action IN ('承認','差し戻し','警告','7日間停止','30日間停止','停止解除')
          ORDER BY stamp DESC,id DESC LIMIT 5`,row.code,now-90*86400,now).all();
        return {scope,kind:row.kind,number:row.code,revision,renamedAt,profile:details,saves:[],notices:notices.results};
      }
      const saves=await stmt(`SELECT game,slot,revision,written_at,payload IS NOT NULL AS occupied
        FROM dc_save WHERE subject=? ORDER BY game,slot`,subject).all();
      return {scope,kind:row.kind,number:row.code,revision,renamedAt,profile:details,saves:saves.results};
    }
    shape(data,['scope','revision','profile']);
    check(validRevision(data.revision));
    check(data.revision===revision,409,'stale');
    const fresh=validate(data.profile,details,c.softwareQualified===true,c.badgeGrowth===true,now,c.activeGameFavorites===true);
    const other=c.pilot?[]:(await peers()).results;
    check(other.length<=1,409,'stale');
    if(fresh.name!==details.name) {
      check(c.pilot?!!fresh.name&&!await busy(fresh.name)&&!await sharedBusy(fresh.name):!taken(fresh.name,other),409,'duplicate');
      check(renamedAt===null || now-renamedAt>=259200,409,'cooldown');
      const before=canonicalName(details.name),after=canonicalName(fresh.name);
      if(before&&before!==after)holds.push({name:before,until:now+30*86400});
      renamedAt=details.name?now:null;
    }
    if(c.pilot){
      await c.throttle(subject,'profile',60,15);
      if(fresh.photo&&fresh.photo!==details.photo){
        await c.throttle(subject,'picture',3600,5);
        await c.throttle(subject,'picture',86400,20);
      }
      const norm=canonicalName(fresh.name);
      check(!!norm);
      if(c.ownerScope){
        check(c.sharedDB&&await stmt('SELECT 1 WHERE '+authorized,...guard).first(),403,'access');
        // Reserve atomically against ordinary profiles and other holds. Keep the reservation on interruption;
        // there is no cross-D1 atomic transaction. Same owner can safely retry.
        const held=await c.sharedDB.prepare(`INSERT INTO dc_hold(name,subject,until_at)
          SELECT ?,?,253402300799 WHERE NOT EXISTS(SELECT 1 FROM dc_profile WHERE json_extract(details,'$.normalized')=?)
          ON CONFLICT(name) DO UPDATE SET subject=excluded.subject,until_at=excluded.until_at
          WHERE dc_hold.subject=excluded.subject OR dc_hold.until_at<=? RETURNING subject`).bind(norm,subject,norm,now).first();
        check(held?.subject===subject,409,'duplicate');
      }
      let changed;try{changed=await stmt(`INSERT INTO dc_profile(subject,revision,renamed_at,details)
        SELECT ?,?,?,? WHERE ${authorized} AND NOT EXISTS(SELECT 1 FROM dc_hold WHERE name=? AND subject<>? AND until_at>?)
        AND (?=0 OR EXISTS(SELECT 1 FROM dc_profile WHERE subject=?))
        ON CONFLICT(subject) DO UPDATE SET revision=excluded.revision,renamed_at=excluded.renamed_at,details=excluded.details
        WHERE dc_profile.revision=? RETURNING revision`,
        subject,revision+1,renamedAt,JSON.stringify({...fresh,normalized:norm}),...guard,norm,subject,now,revision,subject,revision).first();}catch(error){
          if(String(error).includes('profile_name'))check(false,409,'duplicate');throw error;
        }
      check(changed,409,'stale');
      if(c.ownerScope&&canonicalName(details.name)&&canonicalName(details.name)!==norm){
        await c.sharedDB.prepare('UPDATE dc_hold SET until_at=? WHERE name=? AND subject=?').bind(now+2592000,canonicalName(details.name),subject).run();
      }
      return {revision:changed.revision,renamedAt,profile:fresh};
    }
    const result=await stmt(`INSERT INTO dc_profile(subject,revision,renamed_at,details)
      SELECT ?,?,?,? WHERE ${authorized}
      AND (SELECT COALESCE(SUM(revision+1),0) FROM dc_profile WHERE subject<>?)=?
      AND (?=0 OR EXISTS(SELECT 1 FROM dc_profile WHERE subject=?))
      ON CONFLICT(subject) DO UPDATE SET revision=excluded.revision,renamed_at=excluded.renamed_at,details=excluded.details
      WHERE dc_profile.revision=? RETURNING revision`,
      subject,revision+1,renamedAt,JSON.stringify({...fresh,holds:holds.filter(h=>h.name!==canonicalName(fresh.name))}),...guard,subject,other.length?other[0].revision+1:0,revision,subject,revision).first();
    check(result,409,'stale');
    return {revision:result.revision,renamedAt,profile:fresh};
  }
  if(route==='/load') {
    shape(data,['scope','game','slot']);
    validSlot(data);
    const saved=await stmt('SELECT revision,payload,written_at FROM dc_save WHERE subject=? AND game=? AND slot=?',
      subject,data.game,data.slot).first();
    return {revision:saved?.revision??0,payload:saved?.payload?JSON.parse(saved.payload):null,writtenAt:saved?.written_at??null};
  }
  if(route==='/save') {
    shape(data,['scope','game','slot','revision','payload']);
    validSlot(data);
    const {game,slot,revision,payload}=data;
    check(validRevision(revision) && (payload===null || (typeof payload==='object' && !Array.isArray(payload))));
    const json=payload===null?null:JSON.stringify(payload);
    check(!json || new TextEncoder().encode(json).length<=131072,413,'size');
    const written=await stmt(`INSERT INTO dc_save(subject,game,slot,revision,written_at,payload)
      SELECT ?,?,?,?,?,? WHERE ${authorized} AND (?=0 OR EXISTS(SELECT 1 FROM dc_save WHERE subject=? AND game=? AND slot=?))
      ON CONFLICT(subject,game,slot) DO UPDATE SET revision=excluded.revision,written_at=excluded.written_at,payload=excluded.payload
      WHERE dc_save.revision=? RETURNING revision`,
      subject,game,slot,revision+1,now,json,...guard,revision,subject,game,slot,revision).first();
    check(written,409,'stale');
    return {revision:written.revision,writtenAt:now};
  }
  check(false,404,'missing');
}
