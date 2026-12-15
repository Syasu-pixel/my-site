// Apply only to the separate dashboard build. The existing admin shell and login remain intact.
import {operatorUI,clearDecisionFields} from './operator-ui.mjs';
export function managementAssets(html,js,shell,style){
 const pilot=operatorUI(html,js,shell,style);
 const section=pilot['/ops/members.html'].match(/<section id="scores"[\s\S]*?<\/section>/)?.[0]?.replace(/<button type="button" id="drill".*?<\/p>/,'');
 const client=pilot['/ops/members.mjs'];
 const panel=client.slice(client.indexOf('let timer,reviewSeq'),client.indexOf('async function api('))
  .replaceAll("api('scores'","scoreApi('scores'");
 if(!section||!panel.includes('function scoreView')||!js.includes('data=body;render();')||!html.includes('<div id="board"'))throw Error('dashboard version');
 const bridge=`
async function scoreApi(path,input){
 const current=epoch,initial=user;
 if(!live||!initial||!data?.scoreDesk||path!=='scores')throw Error('disabled');
 const {data:{session}}=await sb.auth.getSession();
 if(current!==epoch||session?.user.id!==initial)throw Error('session');
 const res=await fetch(api+'/scores',{method:input?'POST':'GET',credentials:'omit',redirect:'error',
  cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000),
  headers:{Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:input?JSON.stringify(input):undefined});
 if(!res.ok||current!==epoch)throw Error('refresh');
 const result=await res.json();
 if(current!==epoch||user!==initial)throw Error('session');
 return result;
}
`;
 const out=clearDecisionFields(js).replace('12世代','13世代').replace('function clear(){','function clear(){reviewSeq++;runs.replaceChildren();$("scores").hidden=true;')
  .replace('data=body;render();','data=body;render();$("scores").hidden=!data.scoreDesk;')
  .replace(" ・ 保存 '+Number(p.slots)+'枠","")
  .replace("+title+'しますか？'", "+'「'+title+'」で確定しますか？'")
  .replace('ゲーム別のクラウド保存','ブラウザ内のゲーム記録')
  .replace('一般会員の保存記録はありません。','進行状況は各ブラウザに保存されます。')
  .replace('if(live&&window.supabase)',()=>panel+bridge+'if(live&&window.supabase)');
 if(!out.includes('async function scoreApi')||!out.includes('reviewSeq++;runs.replaceChildren()'))throw Error('dashboard hooks');
 return {'members.html':html.replace('<div id="board"',section+'<div id="board"'),'members.mjs':out};
}
