"use strict";
const bilingual=(ja,en)=>`<span class="jpOnly" lang="ja">${ja}</span><span class="enOnly" lang="en">${en}</span>`;
const numerals=value=>value.toLocaleString('en-US');
const firstTitle=()=>bilingual('はじめての電気工事士','First-Year Electrician');
const proTitle=()=>bilingual('一人前の電気工事士','Qualified Electrician');
const masterTitle=()=>bilingual('町の電気マイスター','Master Electrician');
const springTitle=()=>bilingual('六つの春を見た人','Six Springs');
function runTitles(){
 const results=[firstTitle()];
 if(g.ending!==5)results.push(proTitle());
 if(g.ending===4)results.push(masterTitle());
 if(unlockedEndings(rememberRun()).length===6)results.push(springTitle());
 return results.join('<br>');
}
function languages(){
 return `<div class="tabbar languages">${[['ja','日本語'],['en','English'],['auto',bilingual('自動','Auto')]].map(([v,t])=>`<button type="button" data-do="language:${v}" data-language="${v}">${t}</button>`).join('')}</div>`;
}
function welcome(replay=false){
 const monthsBar=rookieGuide.months.map(([m,t,em,et])=>'<div><b>'+bi(m,em)+'</b>'+bi(t,et)+'</div>').join('');
 const firstButtons=btn(bi('4月から始める','Start in April')+'<small>'+bi('操作ガイド付き','With controls guide')+'</small>','guidedStart','orange')+
   btn(bi('ガイドをスキップして始める','Start without guide'),'enter','plain');
 const replayButtons=btn(bi('工房に戻る','Back to workshop'),'enter','orange')+btn(ctext(rookieGuide.label),'tour','plain');
 show('welcome',bi('電工びより','Spark Days'),'<div class="cupCover">'+arena()+'<div>'+bi('春から始まる、ふたりの約束','A promise made in spring')+'</div></div>'+
  '<div class="firstPitch"><h2>'+cupName()+'</h2><p>'+ctext(rookieGuide.opening)+'</p></div>'+
  '<div class="rookieRoute">'+monthsBar+'</div>'+
  '<p class="startTip">'+ctext(rookieGuide.firstMove)+' '+bi('週に2回行動できます。','You get two actions each week.')+'</p>'+
  '<div class="twocol startChoices">'+(replay?replayButtons:firstButtons)+'</div>'+
  '<div class="twocol">'+btn(bi('全国大会を体験','Try nationals'),'demo','plain')+btn(bi('セーブ・ロード','Save & load'),'slots','plain')+'</div>'+languages(),-1,false);
}
// A reloaded save can lead to a different ending. Count a run once on
// the board, and keep every ending it has unlocked for lifetime titles.
function unlockedEndings(list){
 return [...new Set([...(read('unlocked')||[]),...list.map(h=>h.ending)])];
}
function rememberRun(){
 const list=read('records')||[];
 const prior=g.history||[];
 const known=unlockedEndings(list.concat(prior));
 if(known.length!==(read('unlocked')||[]).length)save('unlocked',known);
 let changed=false;
 for(const entry of prior){
   const id=entry.runID||'v1-'+[entry.run,entry.ending,entry.points,...entry.stats].join('_');
   const priorScore=list.findIndex(a=>a.id===id);
   const rec={id,run:entry.run,points:entry.points,ending:entry.ending,side:entry.side,lv:entry.lv,perfect:entry.perfect};
   if(priorScore<0){list.push(rec);changed=true}
   else if(entry.points>list[priorScore].points){list[priorScore]=rec;changed=true}
 }
 if(changed)save('records',list.sort((a,b)=>b.points-a.points));
 return list;
}
function titles(all){
 const found=unlockedEndings(all),unlocked=found.length>0;
 const cards=[
 [firstTitle(),bilingual('3月末の仕事を終えて、初めて一年をクリアする。','Finish your first year by completing the March job.'),unlocked],
 [proTitle(),bilingual('月末の仕事12回のうち、6回以上でB評価以上を取る。','Earn B or better on at least six monthly jobs in a single year.'),found.some(h=>h!==5)],
 [masterTitle(),bilingual('全能力140以上、月末S評価8回以上、町の依頼18件以上で一年を終える。','Finish with every stat at 140+, eight monthly S grades and 18 town jobs.'),found.includes(4)],
 [springTitle(),bilingual('6つの結末をすべて見る。','Discover all six endings.'),found.length===6]
 ];
 return cards.map(([t,d,a])=>`<div class="card ${a?'selected':''}"><b>${ico(a?'star':'lock',a?'#ec9000':'#8795a2')} ${t}</b><p class="sub">${d}</p></div>`).join('')
}
function scoreParts(){
 const statPts=total().reduce((a,b)=>a+b,0)*3;
 const jobPts=[...g.main,...Object.values(g.jobs)].reduce((n,j)=>n+j.score,0);
 const data=[['能力の合計 × 3','Stat total × 3',statPts],['現場の得点合計','All job scores',jobPts],['実績の数 × 60','Achievements × 60',g.awards.length*60]];
 return `<div class="note scorecard"><div class="spread"><h3>${bilingual(g.phase==='end'?'総合点':'現在の総合点',g.phase==='end'?'Final score':'Current score')}</h3><strong>${numerals(scoreYear())}</strong></div>${data.map(([a,b,n])=>`<div class="spread">${bilingual(a,b)}<b>${numerals(n)}</b></div>`).join('')}</div>`;
}
function records(tab=0){
 const all=rememberRun();
 const list=all.slice(0,10).map((h,i)=>`<div class="card spread record"><b>#${i+1}</b><div>${endings[h.ending][0]}<p class="muted">Lv.${h.lv}　${bilingual('月末S','Monthly S')} × ${h.perfect}</p></div><b>${numerals(h.points)}</b></div>`).join('');
 show('records',bilingual('称号と記録','Titles & Scores'),
 tabs([bilingual('称号','Titles'),bilingual('自己ランキング','My top 10')],'records',tab)+
 scoreParts()+`<p class="muted">${bilingual('このブラウザだけの記録です。ゲーム内の称号は実際の資格とは関係ありません。','These records stay in this browser. In-game titles are fictional.')}</p>`+
 (tab===0?titles(all):list||avatar(bilingual('最初の一年を終えると、ここに得点が残るよ。','Complete a year and your score will appear here.')))+
 btn(bilingual('戻る','Back'),g.phase==='end'?'end':'diary','plain'),3,g.phase!=='end');
}
function progressCard(){
 return `<div class="spread"><b>${bilingual('3月末でクリア','Finish in March')}</b>${label(g.main.length+' / 12')}</div>${bar(g.main.length,12,'#1cb786')}<p class="sub">${bilingual('月末のB以上が6回で一人前','Qualify with 6 monthly grades of B or better')}　<b>${bilingual('現在 '+passed()+'回',passed()+' so far')}</b></p>`
}
