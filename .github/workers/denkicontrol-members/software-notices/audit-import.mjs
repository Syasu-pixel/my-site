// Scheduled pull only from the dedicated private audit bucket, no client input.
// The producer publishes a signed raw JSON package only after its official-source checks.
import {acceptSnapshot} from './snapshot.mjs';
export async function importSoftwareAudit(env,now){
 if(env.SOFTWARE_AUDIT_IMPORT_ENABLED!=='1')return {enabled:false};
 if(!env.SOFTWARE_AUDIT_BUCKET)throw Error('audit bucket missing');
 const object=await env.SOFTWARE_AUDIT_BUCKET.get('software-audit/latest-signed.json');
 if(!object||!Number.isSafeInteger(object.size)||object.size>220000||object.size<=0)throw Error('missing audit package');
 const buffer=new Uint8Array(await object.arrayBuffer());
 if(buffer.length!==object.size)throw Error('audit package length');
 const p=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buffer));
 if(!p||Object.keys(p).length!==2||typeof p.raw!=='string'||typeof p.signature!=='string')throw Error('audit package shape');
 const result=await acceptSnapshot(env,p.raw,p.signature,now);
 return {enabled:true,stamp:result.stamp,repeated:result.repeated,products:Object.keys(result.records).length};
}
