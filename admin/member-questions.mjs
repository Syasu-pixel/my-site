import {mountMemberSupport} from './member-support.mjs';
import {memberQuestionsClient,mountMemberQuestionsNav} from './member-questions-nav.mjs';
const root=document.documentElement,english=new URL(location.href).searchParams.get('lang')==='en';
const tr=(ja,en)=>english?en:ja,$=id=>document.getElementById(id);
root.lang=english?'en':'ja';
if(english){
 const labels={'./':'Overview','./inquiries.html':'Inquiries','./search.html':'Search','./articles.html':'Articles','./health.html':'Site checks','./comments.html':'Comments','./members.html':'Members','./affiliate.html':'Affiliate','./modelike.html':'Modelike','./software-audit.html':'Software audit'};
 for(const nav of document.querySelectorAll('.side .nav,.mobile-admin-nav')){
  nav.setAttribute('aria-label','Admin navigation');
  for(const a of nav.querySelectorAll('a[href]')){const name=labels[a.getAttribute('href')];if(name)a.textContent=name;}
 }
}

document.title=tr('会員からの質問｜運営ダッシュボード','Member questions | Admin dashboard');
for(const [id,ja,en] of [['pageTitle','会員からの質問','Member questions'],['dashboard','運営ダッシュボード','Admin dashboard'],['logout','ログアウト','Sign out'],['snapshot','会員本人と運営だけの非公開のやり取りです。','Private conversation between the member and the operator.']])$(id).textContent=tr(ja,en);
$('lang').href=english?'./member-questions.html':'./member-questions.html?lang=en';
$('lang').textContent=english?'日本語':'English';
$('theme').setAttribute('aria-label',tr('ライト／ダークを切り替える','Switch light/dark theme'));
$('theme').onclick=()=>{root.dataset.dcTheme=root.dataset.dcTheme==='dark'?'light':'dark';try{localStorage.setItem('dc-theme',root.dataset.dcTheme);}catch{}};
const service='https://pavitnsnmoaiospswiys.supabase.co';
const key='sb_publishable_J3Muz4RVr7sqDsSTen1LNA_y_mgKAyG'; // Existing project publishable key, not an admin credential.
let version=0,mounted=null,client,api,nav;
const unavailable=()=>{$('memberQuestionStatus').textContent=tr('会員からの質問を表示できません。管理者のログインまたは接続を確認してください。','Questions are unavailable. Check the administrator sign-in or connection.');};
const destroy=()=>{version++;mounted?.();mounted=null;$('logout').hidden=true;$('operatorBox').replaceChildren();$('memberQuestionStatus').textContent='';};
async function open(){
 destroy();if(!api||document.hidden){unavailable();return}
 const seq=version;$('memberQuestionStatus').textContent=tr('管理者権限を確認しています…','Checking administrator access…');
 try{
  const summary=await api.run('?summary=1');
  if(seq!==version||!Number.isSafeInteger(summary.pendingCount)||summary.pendingCount<0)return;
  $('memberQuestionStatus').textContent='';$('logout').hidden=false;
  mounted=mountMemberSupport($('operatorBox'),(query,body)=>api.run(query,body),()=>seq===version,{english,onCount:n=>nav?.set(n),attachmentStatus:()=>api.attachmentStatus(),attachment:(number,action,payload)=>api.attachment(number,action,payload),attachmentUpload:(number,record,signal)=>api.attachmentUpload(number,record,signal)});
 }catch{if(seq===version)unavailable();}
}
if(location.origin==='https://denkicontrol.com'&&window.supabase?.createClient){
 client=window.supabase.createClient(service,key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
 // Dedicated page and sidebar share authenticated adapter and discard inflight responses on sign-out.
 api=memberQuestionsClient(client);api.onInvalidation(()=>{destroy();unavailable();});
 nav=mountMemberQuestionsNav(client,{transport:api});
 client.auth.onAuthStateChange((event,session)=>{
  if(event==='SIGNED_OUT'||!session){api.invalidate();return;}
  if(event==='SIGNED_IN'||event==='TOKEN_REFRESHED'||event==='USER_UPDATED'){api.invalidate();setTimeout(()=>void open(),0);}
 });
 $('logout').onclick=async()=>{api.invalidate();await client.auth.signOut();location.replace('./login.html')};
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)void open();});
 window.addEventListener('pageshow',e=>{if(e.persisted)void open()});
 void open();
}else unavailable();
