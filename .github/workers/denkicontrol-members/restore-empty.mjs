// One-way copy to empty storage only. Caller must present a device-specific
// confirmation and supply the game's own codec for wrapped factory data.
import {scanGuest} from './guest-import.mjs';
export async function restoreEmpty({api,store,locks,game,slot,confirmed,sharedDevice=false,codec}){
  if(confirmed!==true||sharedDevice||!locks?.request)return 'blocked';
  return locks.request('dc.guest.v1',async()=>{
    const {scope,number,kind,saves}=await api('me',{});
    if(!scope||!['personal','founder','regular'].includes(kind)||!/^[A-F0-9]{10}$/.test(number))return 'blocked';
    const owner='dc.guest.v1.owner',prior=store.getItem(owner);
    if(prior!==null&&prior!==number)return 'other-account';
    const target=saves?.find(s=>s.game===game&&s.slot===slot&&s.occupied);
    if(!target)return 'missing';
    const record=await api('load',{scope,game,slot});
    if(record.revision!==target.revision)return 'changed';
    const payload=record.payload;
    if(payload?.guestFormat!==1||!payload.parts||Array.isArray(payload.parts))return 'unsupported';
    if(game==='factory-tycoon'&&!codec)return 'codec-required';
    if(game==='volt-rush'&&Object.hasOwn(payload.parts,'vr1.run2'))return 'resume-required';
    const entries=Object.entries(payload.parts).map(([k,v])=>[k,game==='factory-tycoon'?codec.encode(v):JSON.stringify(v)]);
    const encoded=new Map(entries);
    if(!entries.length||entries.some(([k,v])=>k.endsWith('.bak')||typeof v!=='string'))return 'invalid';
    const decode=game==='factory-tycoon'?codec.decode:JSON.parse;
    const parsed=scanGuest({getItem:k=>encoded.get(k)??null},decode,{game,slot});
    if(parsed.issues.length||parsed.items.length!==1)return 'invalid';
    const safe=parsed.items[0].payload.parts;
    if(Object.keys(safe).length!==entries.length||entries.some(([k,v])=>JSON.stringify(safe[k])!==JSON.stringify(payload.parts[k])))return 'invalid';
    const final=await api('me',{});
    if(final.scope!==scope||final.number!==number||!final.saves?.some(s=>s.game===game&&s.slot===slot&&s.revision===record.revision&&s.occupied))return 'changed';
    if(store.getItem(owner)!==prior)return 'changed';
    const current=scanGuest(store,decode,{game,slot});
    if(current.items.length||current.issues.length)return 'conflict';
    if(entries.some(([k])=>store.getItem(k)!==null||store.getItem(k+'.bak')!==null))return 'conflict';
    const done=[];
    try{
      if(prior===null){store.setItem(owner,number);done.push([owner,number])}
      for(const [k,v] of entries){
        if(store.getItem(k)!==null||store.getItem(owner)!==number)throw Error();
        store.setItem(k,v);done.push([k,v]);
        if(store.getItem(k)!==v)throw Error();
      }
      return 'restored';
    }catch{
      for(const [k,v] of done.reverse())if(store.getItem(k)===v)store.removeItem(k);
      return 'retry';
    }
  });
}
