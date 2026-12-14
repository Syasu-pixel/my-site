// This menu can be used before the 3D renderer has even been downloaded.
;(()=>{
const base='dc.factory-tycoon.line01.v1', el=document.getElementById('start')
const get=window.factoryStorage.read
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
const current=()=>{try{return parent.gamePref?.current()}catch{return null}}
let lang=current()||new URLSearchParams(location.search).get('lang')||get(base+'.config')?.lang||(navigator.language.startsWith('ja')?'ja':'en')
const tr=(j,e)=>lang==='en'?e:j
const slot=k=>k===0?base:base+'.slot'+k
const record=k=>{
 const cached=get(slot(k)+'.summary')
 if(cached?.savedAt)return cached
 for(const suffix of ['', '.bak']){
  const s=get(slot(k)+suffix)
  if(s?.version===1&&s.level&&s.pos)return s
 }
}
let page='main',ask=-1
function render(){
 const records=[0,1,2].map(record),last=records.map((s,i)=>({s,i})).filter(a=>a.s).sort((a,b)=>b.s.savedAt-a.s.savedAt)[0]
 const summary=s=>s&&Number.isInteger(s.origin)?tr('創業編　自動化 ','Origins　Auto ')+s.origin+'/6　¥'+Math.round(s.cash).toLocaleString('en-US'):s?(Number(s.plants)||(s.wing?2+Object.keys(s.other||{}).length:1))+tr('棟',s.wing||Number(s.plants)>1?' plants':' plant')+'　Lv.'+Math.round(s.highest||1)+'　¥'+Math.round(s.cash).toLocaleString('en-US')+(Number.isInteger(s.job)?tr('　設計 #','　Project #')+(s.job+1):''):tr('空きデータ','Empty')
 const btn=(a,name,desc='',cls='')=>'<button class="'+cls+'" data-start="'+a+'"><span>'+name+(desc?'<small>'+desc+'</small>':'')+'</span><b>›</b></button>'
 const back=btn('main',tr('戻る','Back'),'','plain')
 let content=''
 if(page==='main'){
  if(last)content=btn('load'+last.i,tr('続きから','Continue'),summary(last.s),'gold')
  content+=btn('new',tr('ニューゲーム','New game'),tr('手仕事の町工場から、全自動の工場へ','Start by hand and automate your workshop'),last?'':'gold')+btn('lesson',tr('チュートリアル','Tutorial'),tr('自動化後の操作とライン設計・練習用','Practise managing an automated factory'))+
    '<section>'+(last?btn('slots',tr('データ選択','Load slot')):'')+btn('drill',tr('修理・納品体験','Event trial'))+btn('guide',tr('操作ガイド','Controls'))+'</section>'
 }else if(page==='guide'){
  content='<div class="keymap">'+[
   ['創業編','Origins','最初の1枚は手作業。売上で設備をそろえ、自動出荷を目指します。','Make the first plate by hand and invest the proceeds in automation.'],
   ['画面上','Top','工場の切替・設計案件・工場群・経営本部','Plants, projects, expansion and HQ'],
   ['画面下','Bottom','建設・ライン・製品・経営・鑑賞','Build, Line, Products, Finance and View'],
   ['納品','Orders','通常の売上に加え、期限内に全数納品でボーナス。','Finish orders before the deadline for a bonus on top of sales.'],
   ['修理','Repair','設備の「！」で原因を選択。常勤とアルバイトは自動で出動。','Tap ! to diagnose. Staff and temps respond automatically.'],
   ['設備を選択','Select','移動・入替・左右回転・詳細','Move, swap, rotate or inspect'],
   ['3D','3D','ドラッグで移動、右ドラッグで回転。ホイール・ピンチでズーム。','Drag to move, right-drag to orbit, pinch or scroll to zoom.'],
   ['R / Esc','R / Esc','方向変更・取消。スペースで一時停止。','Rotate or cancel. Space pauses.'],
   ['左上のロゴ','Logo','操作ガイドとタイトルへ戻るボタン','Help and return to title']
  ].map(a=>'<div><b>'+tr(...a)+'</b>'+tr(a[2],a[3])+'</div>').join('')+'</div>'+back
 }else if(page==='confirm'){
  content='<strong>'+tr('データ '+(ask+1)+' を上書きしますか？','Replace save '+(ask+1)+'?')+'</strong><p>'+summary(records[ask])+'</p>'+btn('new',tr('キャンセル','Cancel'),'','gold')+btn('fresh'+ask,tr('このデータを上書きして開始','Replace this save'))
 }else{
  content='<strong>'+tr(page==='new'?'新しく始める場所を選択':'再開するデータを選択',page==='new'?'Choose a new save':'Load a save')+'</strong>'+
   records.map((s,i)=>page==='slots'&&!s?'':btn((page==='slots'?'load':s?'ask':'fresh')+i,tr('データ ','Save ')+(i+1),summary(s),page==='new'&&!s?'gold':'')).join('')+back
 }
 el.innerHTML='<div class="opening"><div class="edition">FACTORY TYCOON　/　04.3</div><h1>'+tr('工場<em>王</em>','FACTORY<br><em>TYCOON</em>')+'</h1><div class="startList">'+content+'</div><button class="locale" data-start="lang">'+tr('日本語　/　EN','EN　/　日本語')+'</button></div>'
 el.classList.toggle('english',lang==='en')
 document.documentElement.lang=lang
}
el.onclick=async e=>{
 const a=e.target.closest('[data-start]')?.dataset.start
 if(!a)return
 if(a==='lang'){lang=tr('en','ja');put(base+'.config',{...get(base+'.config'),lang});try{if(parent!==window)parent.postMessage({type:'denko-select',value:lang},location.origin)}catch{};render();return}
 if(a==='again'){location.reload();return}
 if(a==='new'&&![0,1,2].some(record))return launch('fresh0')
 if(a.startsWith('ask')){ask=Number(a.at(-1));page='confirm'}
 else if(a==='lesson'||a==='drill'||/^(load|fresh)/.test(a))return launch(a)
 else page=a
 render()
}
async function launch(a){
 const drill=a==='drill',practice=a==='lesson'||drill
 window.factoryStart={lang,practice,drill,key:practice?base+'.training':slot(Number(a.at(-1))),fresh:practice||a.startsWith('fresh')}
 el.innerHTML='<div class="opening"><div class="edition">FACTORY TYCOON　/　04.3</div><h2>'+tr('工場を開いています','Opening factory')+'</h2><progress></progress></div>'
 try{await import('./game.js')}catch(err){
  console.error(err)
  el.innerHTML='<div class="opening">'+tr('起動できませんでした。保存データは残っています。','Unable to start. Your save is still available.')+'<button data-start="again">'+tr('再読み込み','Reload')+'</button></div>'
 }
}
window.addEventListener('message',e=>{if(!window.factoryStart&&e.source===parent&&e.origin===location.origin&&e.data?.type==='denko-locale'){lang=e.data.value;render()}})
render()
})()
