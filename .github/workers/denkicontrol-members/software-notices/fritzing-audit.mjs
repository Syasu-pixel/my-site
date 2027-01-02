// Main application's stable version only. Never request binaries, commerce, parts, or developer channels.
const ensure=(x,m)=>{if(!x)throw Error(m)};
const semver=/^(?:0|[1-9]\d{0,2})\.(?:0|[1-9]\d{0,2})\.(?:0|[1-9]\d{0,2})$/;
function parts(v){ensure(typeof v==='string'&&semver.test(v),'stable version');return v.split('.').map(Number)}
function cmp(a,b){const x=parts(a),y=parts(b);for(let i=0;i<3;i++)if(x[i]!==y[i])return Math.sign(x[i]-y[i]);return 0}
const months=['January','February','March','April','May','June','July','August','September','October','November','December'];
const dateRE='([A-Z][a-z]+ [1-9][0-9]?, 20[0-9]{2})';
function stamp(s,now){const m=/^([A-Z][a-z]+) ([1-9][0-9]?), (20[0-9]{2})$/.exec(s),mon=m?months.indexOf(m[1]):-1;ensure(m&&mon>=0,'date');const y=Number(m[3]),d=Number(m[2]),v=new Date(Date.UTC(y,mon,d));ensure(v.getUTCMonth()===mon&&v.getUTCDate()===d&&+v<=+now,'invalid/future date');return v.toISOString().slice(0,10)}
function checkHtml(html,title){ensure(typeof html==='string'&&html.length<=1300000,'source body');const rows=[...html.matchAll(/<title>\s*([^<]+?)\s*<\/title>/g)];ensure(rows.length===1&&rows[0][1]===title,'product page identity')}
function one(html,p){const r=[...html.matchAll(p)];ensure(r.length===1,'ambiguous latest');return r[0]}
export function assess(history,home,download,{now=new Date(),previousTag=null,previousDate=null}={}){
 checkHtml(history,'Fritzing - electronics made easy');checkHtml(home,'Welcome to Fritzing');checkHtml(download,'Download Fritzing');
 const h=one(home,new RegExp('<a\\s+title="Download"\\s+href="/download/"\\s*>latest version, ([0-9.]+)</a> of Fritzing, released on <em>'+dateRE+'</em>','g'));
 const d=one(download,new RegExp('Version\\s+<strong>\\s*<a id="latest_release" href="/releases/([0-9-]+)">([0-9.]+)</a></strong>\\s*was released on <strong>'+dateRE+'</strong>','g'));
 parts(h[1]);ensure(h[1]===d[2]&&d[1]===h[1].replaceAll('.','-'),'download/home version mismatch');
 const date=stamp(h[2],now);ensure(date===stamp(d[3],now),'download/home date mismatch');
 // Require first date heading to match its own exact release link and changelog heading.
 const dated=[...history.matchAll(new RegExp('<h4>'+dateRE+'</h4>','g'))];ensure(dated.length>0&&dated.length<=300,'release history date list');
 const top=history.slice(dated[0].index,dated[1]?.index??history.length);
 const row=one(top,new RegExp('<a href="/releases/([0-9-]+)">([0-9.]+)</a>\\s*<p><h4>Changelog for Version ([0-9.]+)</h4>','g'));
 ensure(row[1]===d[1]&&row[2]===h[1]&&row[3]===h[1]&&stamp(dated[0][1],now)===date,'history version/date mismatch');
 // All remaining dated entries must chronologically precede current; stable numeric links cannot supersede it.
 for(let i=1;i<dated.length;i++){
  const oldDate=stamp(dated[i][1],now);ensure(oldDate<=date,'later history date');
  const segment=history.slice(dated[i].index,dated[i+1]?.index??history.length);
  const link=[...segment.matchAll(/<a href="\/releases\/([0-9-]+)">([0-9.]+)<\/a>/g)];
  for(const x of link)if(semver.test(x[2])){ensure(x[1]===x[2].replaceAll('.','-'),'history link mismatch');ensure(cmp(x[2],h[1])<0,'higher or duplicate stable version')}
 }
 if(previousTag)ensure(cmp(h[1],previousTag)>=0,'version downgrade');
 if(previousDate)ensure(date>=previousDate,'date downgrade');
 return {id:'fritzing',latest:h[1],releasedOn:date,releaseURL:'https://fritzing.org/releases/'+d[1]};
}
