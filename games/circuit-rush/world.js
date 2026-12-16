"use strict";
// All positions are in deck coordinates. The view can rotate independently.
const $=s=>document.querySelector(s), clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), hypot=Math.hypot;
const KEY='denkicontrol.skyworkshop.v1';
let prefs={};try{prefs=JSON.parse(localStorage.getItem(KEY))||{}}catch{}
let lang=window.parent.gamePref?.current()||prefs.lang||((navigator.language||'ja').startsWith('ja')?'ja':'en');
const t=(ja,en)=>lang==='ja'?ja:en;
function save(){try{localStorage.setItem(KEY,JSON.stringify(prefs))}catch{}}
let state='title',players=1,level=0,game=null,guide=prefs.guide!==false,practice=false,solo=prefs.solo||0,portrait=false;
const parts='LRIMSC';
const products={
 LR:['灯台ランプ','Beacon'],LLR:['双灯ランプ','Twin light'],LC:['誘導灯','Guide light'],MC:['送風ファン','Fan'],CS:['風速計','Anemometer'],
 IS:['受信機','Receiver'],IL:['通信灯','Link light'],IM:['電動リール','Winch'],SLC:['着陸灯','Landing light'],
 IMC:['自動操舵機','Autopilot'],SIC:['雲レーダー','Cloud radar'],ILR:['点滅ランプ','Flasher'],IMS:['追尾装置','Tracker'],
 MILR:['発電ユニット','Generator'],SLIR:['星空投影機','Projector'],MCSI:['運航制御盤','Flight control']
};
const labels={
 L:['LED','LED'],R:['抵抗器','Resistor'],I:['IC','IC'],M:['モーター','Motor'],S:['センサ','Sensor'],C:['電線','Wire'],i:['書込済IC','Flashed IC'],c:['圧着線','Crimped'],
 E:['消火器','Extinguisher'],K:['電源盤','Power'],A:['組立 A','Build A'],B:['組立 B','Build B'],T:['検査','Test'],D:['納品','Ship'],P:['仮置き','Tray'],F:['書込','Flash'],W:['圧着','Crimp'],X:['ゴミ箱','Trash'],Z:['不良品','Defect'],U:['未検査','Untested'],V:['合格品','Passed']
};
const word=n=>t(...(labels[n]||['',''])), product=r=>t(...products[r]);
const missions=[
 {name:['灯台の島','Beacon Isle'],intro:['LEDと抵抗器を同じ台に置いて、下の組立ボタンを押そう！','Place an LED and a resistor together, then press Build!'],win:['灯台が点灯。夜の航路が開いた！','The beacon shines. The night route is open!'],list:['LR','LLR','LR','LR','LLR'],time:110,life:60,stars:[320,850,1480],max:2,color:'#137dbe',
 spots:'L21 R81 A43 B63 T84 D50 X06 P23 P86'},
 {name:['風車の丘','Windmill Hill'],intro:['止まった風車を回そう。電線は圧着機で加工！','Restart the wind farm. Crimp wire before assembly!'],win:['風車が回り、工房に電力が戻った！','The turbines spin. Power is back!'],list:['MC','LC','CS','MC','CS'],time:120,life:58,stars:[340,870,1520],max:2,color:'#1a9480',
 spots:'M10 C03 W23 S80 L95 T73 D50 A42 B64 X06 P46 P92'},
 {name:['雲上通信局','Radio Ridge'],intro:['連絡が途絶えた通信局へ。ICは書込機にセットしよう。','Restore the radio link. Program ICs at the flash station.'],win:['通信復旧！ 飛行船から救援の注文が届いた。','Radio restored! A stranded airship calls for help.'],list:['IS','IL','IM','IS','IM','IL'],time:125,life:57,stars:[400,1100,1830],max:3,color:'#3c73c0',
 spots:'I04 F23 S10 L90 M85 T83 D50 A43 B63 X06 P30 P66'},
 {name:['飛行船ドック','Airship Dock'],intro:['出港まであと少し。金色の特急注文は得点2倍！','Ready the airship. Gold express orders pay double!'],win:['飛行船が離陸！ 観測所への道がつながった。','The airship lifts off for the observatory!'],list:['IMC','SLC','SIC','MC','SLC'],time:140,life:75,stars:[480,1210,2090],max:3,rush:true,color:'#b56430',
 spots:'C03 W23 I95 F73 M10 S90 L26 T41 D50 A44 B64 X06 P61 P86'},
 {name:['星読み天文台','Starwatch'],intro:['初回の検査中に火災！ 赤い消火器を取って、燃えた検査機へ。','Your first test catches fire! Grab the red extinguisher and return to the tester.'],win:['望遠鏡が星を捉えた。最後は空の都へ！','Stars in focus. Onward to the capital!'],list:['IMS','ILR','IS','SLIR','IM'],time:140,life:74,stars:[550,1380,2390],max:3,rush:true,color:'#7455be',
 spots:'I10 F22 S04 L90 R94 M56 A34 B74 T41 T61 D50 X06 P53 P96'},
 {name:['天空中央都市','Sky Capital'],intro:['火災、荷詰まり、書込機の停電。手分けして街を救おう！','Handle a fire, a jam and a power cut. Save the city!'],win:['全区画が点灯！ 空に浮かぶ街に明かりが戻った。','The entire capital is glowing. The sky is alive!'],list:['MILR','SIC','SLC','MCSI','SLIR','IMC','ILR'],time:160,life:82,stars:[640,1580,2690],max:3,rush:true,color:'#285098',
 spots:'I01 F23 C94 W83 R30 M70 L26 S06 A43 B63 D50 T21 T81 X96 P46 P66'}
];
// Ports, railways and power districts all use numbered assembly instructions.
// A route is the order in the work ticket, not a real-world wiring diagram.
const districts=[
 ['練習工房','Training','sky'],['港の工業区','Harbor Works','harbor'],
 ['夕暮れの鉄道都市','Sunset Railway','rail'],['夜の発電都市','Grid City','reactor']
];
const district=()=>Math.floor(level/6);
Object.assign(products,{
 R:['抵抗器','Resistor'],RR:['抵抗ペア','Matched pair'],RRR:['抵抗パック','Resistor pack'],L:['試験用LED','Test LED'],LL:['連結LED','LED pair'],
 RL:['標識灯','Marker'],RLL:['航海灯','Nav light'],LRL:['交互灯','Wigwag'],LRR:['常夜灯','Night light'],RLR:['足元灯','Step light'],RRL:['浮標灯','Buoy light'],
 C:['端子線','Lead'],CC:['接続線組','Cable pair'],RC:['終端プラグ','Terminator'],CR:['検出プローブ','Test probe'],CL:['作業灯','Work light'],RCL:['船内灯','Cabin light'],LCR:['進路灯','Route light'],CLR:['岸壁灯','Pier light'],CRL:['点検灯','Check light'],
 CM:['揚水ポンプ','Water pump'],SM:['追尾モーター','Pan motor'],MS:['回転計','Tachometer'],SC:['水位計','Level gauge'],LS:['光量計','Light meter'],SL:['感応灯','Auto light'],MCS:['冷却装置','Cooler'],CSM:['排水装置','Drain pump'],SMC:['昇降機','Dock lift'],CMS:['係船機','Capstan'],
 I:['制御チップ','Logic IC'],IR:['基準電源','Reference'],RI:['調整回路','Trimmer'],LI:['表示器','Display'],SI:['改札センサ','Gate sensor'],MI:['駆動回路','Drive unit'],IC:['通信端末','Terminal'],CI:['信号変換器','Converter'],
 RIL:['出発信号','Go signal'],LIR:['進入信号','Entry signal'],IRL:['注意信号','Caution'],RLI:['踏切警報灯','Crossing'],SRL:['駅名灯','Platform sign'],LSR:['停止位置灯','Stop marker'],CSL:['通過表示灯','Pass light'],SCL:['扉表示灯','Door light'],
 MSI:['車軸監視器','Axle sensor'],SIM:['自動ドア','Auto door'],ISM:['分岐制御器','Switch unit'],CMI:['架線点検機','Line scanner'],CIM:['集電装置','Collector'],MIC:['走行装置','Traction'],ISC:['閉塞信号機','Block signal'],CSI:['運行無線','Train radio'],
 RLLR:['駅舎照明','Hall lights'],LRRL:['車内照明','Car lights'],SILR:['案内表示器','Route sign'],LIRS:['車両検知器','Train sensor'],ISMC:['自動連結器','Coupler'],CSIM:['自動改札機','Fare gate'],CISM:['転車台','Turntable'],IMSC:['運転制御器','Driver unit'],SICL:['運行表示盤','Timetable'],
 RIRC:['電力計','Wattmeter'],IRRC:['分電器','Power tap'],CRIR:['調圧器','Regulator'],RCRI:['蓄電器','Energy bank'],ICCR:['給電端末','Charge port'],CCIR:['送電回路','Feeder'],CIRR:['整流装置','Rectifier'],RRCI:['電圧モニタ','Volt gauge'],
 MISC:['風力発電機','Wind plant'],SCIM:['水力発電機','Hydro plant'],ICMS:['冷却制御器','Fan control'],SMIC:['循環ポンプ','Circulator'],LSIC:['発光パネル','Light panel'],CLIS:['発電モニタ','Grid meter'],SLIC:['夜間制御器','Night relay'],ILSC:['負荷表示灯','Load light'],
 RILSC:['予備電源','Backup unit'],SICLR:['蓄電監視盤','Cell monitor'],CLISR:['送電表示盤','Line panel'],RSILC:['配電制御盤','Grid panel'],ICMSR:['発電制御盤','Plant panel'],MSICR:['負荷調整器','Balancer'],RIMCS:['回転制御器','Rotor drive'],CSMIR:['変電制御盤','Substation'],MLIRC:['整備ロボ','Service bot'],LIMCR:['充電ロボ','Charge bot'],
 RILCMS:['星光炉','Star core'],SMCLIR:['月光炉','Moon core'],MCISLR:['都市制御核','City core'],RLISCM:['夜明けの核','Dawn core'],CIMLSR:['送電中枢','Grid hub'],SRLMIC:['天空発電機','Sky dynamo']
});
// Stations rotate between different banks. Keep the central crossing and both spawns clear.
const layouts=[
 '43 63 21 81 01 94 23 83 30 70 26 76 06 96 46 66',
 '34 74 41 61 04 93 22 82 10 90 46 66 06 96 53 56',
 '33 73 13 93 10 90 31 71 05 95 36 76 16 56 52 54',
 '24 84 31 71 01 91 04 64 36 76 12 62 06 96 56 54',
 '44 64 23 83 03 94 21 81 10 90 26 86 06 96 41 61',
 '43 63 41 61 04 95 23 83 10 90 26 86 06 56 02 92'
];
function workshop(index,list){
 const z=Math.floor(index/6),i=index%6;
 const grid=layouts[(i+2*z)%6].split(' ');
 const used=[...new Set(list.join(''))];
 const rigs=(used.includes('I')?'F':'')+(used.includes('C')?'W':'');
 const prefix='ABT'+(index>=4?'T':'P');
 const bins=used.slice(z).concat(used.slice(0,z)).join('')+rigs;
 const symbols=prefix+bins+'XPP';
 const slots=grid.slice(4,12);
 const order=grid.slice(0,4).concat(slots.slice((3*i+z)%8),slots.slice(0,(3*i+z)%8),grid.slice(12));
 return 'D50 '+[...symbols].map((c,j)=>c+order[j]).join(' ')
}
function route(name,en,intro,hint,win,success,recipes,time,life,goals,mode=''){
 const id=missions.length-6,list=recipes.split(' '),zone=Math.floor(id/6);
 missions.push({name:[name,en],intro:[intro,hint],win:[win,success],list,time,life,goals,ordered:true,zone:zone+1,
  max:id<3?2:3,rush:mode.includes('+'),split:mode.includes('AB'),color:['#087ea4','#b84c30','#553695'][zone],spots:workshop(id,list)})
}
route('抵抗器の埠頭','Pier One','抵抗器の本数を確認して組立ボタンを押そう。','Count the resistors before pressing Build.','試験用の抵抗器が届き、港のクレーンが動き出した！','The dock cranes are moving again!','R RR RRR L LL',90,40,[4,6,8]);
route('双子の灯台','Twin Beacons','抵抗器とLED。順番を変えると別の灯りに！','Reverse the same two parts to build a different light.','双子の灯台に導かれて連絡船が到着！','The ferry follows the twin beacons home!','RL LR RLL LLR LRL RR LRR RLR RRL',105,42,[4,6,8]);
route('海底ケーブル','Cable Bay','電線は1本ずつ圧着。端子線だけの注文も来るよ。','Crimp every wire, even for a single lead.','海底の通信線がつながり、港に汽笛が響いた。','The cable is live. A ship sounds its horn.','C RC CR CC CL LC RCL LCR CLR CRL',116,42,[4,6,7]);
route('潮風の桟橋','Breeze Pier','3件同時に受注。金色の特急便は得点2倍！','Handle three tickets. Gold express orders pay double!','ポンプが回り、桟橋に船が戻ってきた。','The pumps are running. Boats return to the pier.','CM MC SM MS SC CS LS SL MCS SMC CSM CMS',115,47,[5,7,9],'+');
route('二つの造船台','Shipyards','注文票のA・Bを確認。指定の台で組み立てよう。','Use the bench marked A or B on each ticket.','両方のドックが開き、新しい船が進水！','Both docks open to launch a new ship!','RRL RLL SLC CSL SCL RCL CRL LCR MC CM MCS SMC',120,50,[5,7,9],'AB');
route('大船団出港','Fleet Launch','組立台指定と特急便が重なる港の最終便。','Meet bench assignments and express deadlines.','大船団が出港。次の仕事は夕暮れの鉄道都市だ！','The fleet sets sail for Sunset Railway!','CSM CMS LR RL CRL CLR MCS SMC RLLR LRRL SLC LLR RRR MS SL',125,44,[6,8,10],'AB+');
route('始発の駅','First Train','書込中に別の注文の部品を運ぶと速いよ。','While an IC programs, start a different order.','始発列車が山を越えて走り出した。','The first train climbs into the mountains.','I IR RI LI IL SI IS IM MI IC CI',120,48,[5,7,8]);
route('信号工場','Signal Shop','同じ3部品で5種類の信号を作り分けよう。','Build five different signals with the same three parts.','信号が青に変わり、急行がトンネルを抜けた！','A green signal sends the express through the tunnel!','ILR RIL LIR IRL RLI SRL LSR SCL CSL',125,51,[5,7,9],'+');
route('分岐の谷','Switch Valley','センサとモーターの順番に注意。台も指定されるよ。','Watch the sensor and motor sequence at each bench.','分岐器が動き、山あいの支線が復旧！','The mountain branch line is open again!','MSI SIM ISM IMS CMI CIM MIC IMC ISC CSI SIC',142,54,[5,7,8],'AB');
route('夕焼け車庫','Sunset Depot','同じ部品を連続で使う注文と、逆順の注文が混ざるよ。','Repeated parts and mirrored sequences share the line.','車庫に明かりが灯り、夜行列車が出発！','The depot glows as the night train pulls away!','LRRL RLLR RRR RIL IRL RRL LR LIR SILR SLIR LIRS SCL',135,46,[6,8,10],'+');
route('雲上の鉄橋','Sky Bridge','組立台ごとに予約を分けて、4部品を順に運ぼう。','Plan each bench separately for four-part orders.','鉄橋を渡る列車が都市の明かりを運んできた。','The train carries new lights across the bridge.','ISMC CSIM CISM IMSC MCSI SILR SLIR LIRS SICL MILR',155,59,[5,7,8],'AB');
route('中央ターミナル','Grand Central','信号・車両・改札を同時に復旧。特急便を見逃すな！','Repair gates, trains and signals under express deadlines.','全線開通！ 終着駅の向こうに、夜の発電都市が見える。','All lines running! Grid City glows beyond the terminus.','SICL MCSI CISM RLLR IMS SI CI RLI LSR MSI SCL MIC SILR CSIM ILR CMI',154,49,[6,7,9],'AB+');
route('蓄電街','Cell Quarter','抵抗器や電線を2つ使う電源回路に挑戦。','Fit pairs of resistors and wires into power units.','蓄電池に電力がたまり、街灯が灯った。','Batteries charged. The streetlights are back.','RIRC IRRC CRIR RCRI ICCR CCIR CIRR RRCI',153,55,[5,6,8],'+');
route('風と水の塔','Twin Towers','4部品の並べ替え。書込機と圧着機を並行して使おう。','Combine four parts. Run Flash and Crimp in parallel.','風車と水車が回り、塔の先に青い光が灯った。','The wind and water towers shine blue again.','MISC SCIM ICMS SMIC ISMC MCSI IMSC CISM CSIM LSIC CLIS SLIC ILSC',160,52,[5,7,8],'AB+');
route('変電区','Substation','5部品の制御盤が登場。先にICを用意しておこう。','Five-part panels arrive. Program ICs in advance.','変電区から商店街へ明かりが広がった。','Power spreads to the market district.','RILSC SICLR CLISR RSILC ICMSR MSICR RIMCS CSMIR MLIRC LIMCR',175,62,[5,7,8],'AB');
route('流星回廊','Star Arcade','1部品から5部品まで混在。短い注文を見極めよう。','Orders range from one to five parts. Spot the quick jobs.','流星に合わせて街の明かりが一斉に点滅！','The city lights dance with the meteor shower!','R ICMSR RIMCS C LIR RR CSMIR ICMS SLIC SI RILSC ICCR CLISR MI RLLR I MLIRC',155,51,[6,8,10],'+');
route('星光炉','Star Reactor','6部品すべてを使用。逆順で月光炉に変わるよ。','Use all six parts. Reverse the sequence for a moon core.','星と月の二つの炉が夜空の下で輝き出した。','Twin cores shine like the sun and moon.','RILCMS SMCLIR MCISLR RLISCM CIMLSR SRLMIC',190,68,[5,6,8],'AB+');
route('夜明けの中枢','Daybreak','全設備を総動員。6部品の大口注文と特急便が続くよ。','Balance six-part builds and a rush of express orders.','空の街すべてに電力が届いた。おつかれさま、電工チーム！','Every sky district is online. Great work, crew!','MCISLR RLISCM CIMLSR SMCLIR RILCMS SRLMIC ICMSR MSICR RIMCS CSMIR LIMCR RILSC MISC SLIC CISM RIRC MILR IMC RRL',200,58,[6,7,9],'AB+');
level=Number.isInteger(prefs.route)?clamp(prefs.route,0,missions.length-1):6;
const input=new Set(), dir=[[0,-1],[1,0],[0,1],[-1,0]], held=p=>p.item?.kind||'', dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
const all=k=>game.stations.filter(s=>s.k===k), cell=(x,y)=>game.board[y]?.[x], isBench=s=>s.k==='A'||s.k==='B';
const target=(i,j,n=players)=>missions[i].ordered?Math.round(missions[i].goals[j]*(n===2?1.55:1)):Math.round(missions[i].stars[j]*(n===2?1.5:1)/10)*10;
const contains=(r,items)=>{for(const ch of items){if(!r.includes(ch))return false;r=r.replace(ch,'')}return true};
const catalogKeys=[...new Set(missions.slice(6).flatMap(m=>m.list))];
const collected=r=>!!prefs['made.'+r];
const fits=(o,items,s)=> (!s||!o.bench||o.bench===s.k) && (game.cfg.ordered?o.r.startsWith(items):contains(o.r,items));
const ticket=(items,s)=>game.queue.find(o=>o.r.length===items.length&&fits(o,items,s));
const valid=(items,s)=>game.queue.some(o=>fits(o,items,s));
const shipment=item=>(item?.kind==='U'||item?.kind==='V')&&game.queue.find(o=>o.r===item.r&&(!game.cfg.ordered||o.id===item.order));
const mask=p=>1<<p.id;
// Each fault is tied to real work, never to idle time. The schedule counts
// tester starts for fires and jams, and IC starts for power cuts.
const drills={
 4:['76','S1'], 5:['04','K1 S1 J2'],
 8:['','J2'], 9:['06','S2'], 10:['46','S2 J4'], 11:['56','J2 S3 S6'],
 12:['','K2'], 13:['56','S2 K4'], 14:['66','K2 S3 J5'],
 15:['02','J2 S4 J6'], 16:['04','S2 K3 S5'], 17:['26','K1 S2 J3 S5 J7'],
 18:['46','K2 S3 J4'], 19:['02','S1 K3 J4 S6'], 20:['04','K1 S2 J3 S5'],
 21:['26','S2 J3 K3 S5 J7'], 22:['54','S1 K2 J3 S4 K5'],
 23:['44','K1 S2 J3 K4 S5 J6 S7 K8 J9 S10']
};
const faultWords={S:['検査機火災','Tester fire'],J:['荷詰まり','Belt jam'],K:['書込機停電','Flash outage']};
for(const [index,[point,plan]] of Object.entries(drills)){
 const cf=missions[index];
 cf.plan=plan.split(' ');
 if(point)cf.spots+=' E'+point;
 // Allocate one tray to a switch cabinet on routes with a power fault.
 if(plan.includes('K'))cf.spots=cf.spots.replace(/P(\d\d)(?!.*P)/,'K$1');
 if(cf.ordered)cf.time+=cf.plan.reduce((sum,q)=>sum+(q[0]==='S'?3:1),0)
}
const incidentTypes=cf=>[...new Set((cf.plan||[]).map(event=>event[0]))];
const bottleOwner=()=>game.alert?.carrier;
const blocked=s=>game.alert?.at===s;
function schedule(s){
 const g=game;
 if(!g.events.length)return;
 const n=++g.cycles[s.k];
 if(g.alert)return;
 const i=g.events.findIndex(event=>(event[0]==='K'?'F':'T')===s.k&&+event.slice(1)<=n);
 if(i<0)return;
 const kind=g.events.splice(i,1)[0][0];
 const at=kind==='J'?all('D')[0]:s;
 g.alert={kind,at,age:0,phase:'warn',carrier:null,worker:null,ring:0};
 const o=s.item?.r&&shipment(s.item);
 if(o&&!practice){o.life+=4;o.max+=4}
 sfx('crackle')
}
function updateIncident(dt){
 const a=game.alert;if(!a)return;
 a.age+=dt;
 if(a.phase==='warn'&&a.age>=(a.kind==='S'?1.2:.66)){
  a.phase='alarm';a.ring=.01;
  puff(a.at,a.kind==='S'?'#ff8e1f':'#ffe156',10)
 }
 if(a.phase==='alarm'&&(a.ring-=dt)<=0){
  sfx(a.kind==='S'?'alarm':'fault');a.ring=5
 }
}
function faultGoal(p){
 const a=game.alert;
 if(!a||a.worker||p.job)return null;
 if(a.kind==='S'){
  if(a.carrier&&a.carrier!==p)return null;
  return a.carrier?{s:a.at,text:t('燃えている検査機を消火','Spray the burning tester')}:
   {s:all('E')[0],text:a.phase==='warn'?t('火花！ 消火器を取ろう','Sparks! Grab extinguisher'):t('火災！ 消火器を取ろう','Fire! Grab extinguisher')}
 }
 if(a.kind==='K')return {s:all('K')[0],text:t('停電！ 黄色い電源盤へ','Outage! Reset yellow panel')};
 return {s:a.at,text:t('荷詰まり！ 納品口で解除','Jam! Clear the shipping belt')}
}
function emergencyButton(p){
 const goal=faultGoal(p);
 return goal&&(!p.tasks.length||(waitingOnFault(p)&&p.tasks[0]!==goal.s))?goal:null
}
function waitingOnFault(p){
 const a=game.alert;
 return a&&!a.worker&&p.tasks.length&&p.tasks[0]===a.at&&a.kind!=='J'&&!p.item
}
// Keep a queued collection and delivery intact across a trip to the emergency rack.
function divert(p,s){
 if(!waitingOnFault(p)||faultGoal(p)?.s!==s||s===game.alert.at)return;
 if(!p.saved)p.saved=p.tasks;
 p.tasks=[];p.route=[]
}
function respond(p,s){
 const g=game,a=g.alert;
 if(s.k==='E'){
  if(a?.kind!=='S')return say('検査機の火災時に使うよ','For tester fires only');
  if(a.carrier)return say((a.carrier.id+1)+'P が装備中',(a.carrier.id+1)+'P has it');
  a.carrier=p;p.hop=.23;sfx('take');puff(s,'#ffe874',5);
  return
 }
 if(s.k==='K'&&a?.kind!=='K')return say('電源は正常だよ','Power is on');
 if(a.worker)return say('相棒が復旧作業中','Your partner is on it');
 if(a.kind==='S'&&a.carrier!==p)return say('赤い消火器を取ってから戻ろう','Bring the red extinguisher',true);
 if(a.kind==='K'&&s.k!=='K')return say('黄色い電源盤で復旧しよう','Reset the yellow panel',true);
 a.phase='repair';a.worker=p;
 job(p,s,a.kind==='S'?1.52:a.kind==='J'?1.13:.79);
 p.job.rescue=a;
 sfx(a.kind==='S'?'spray':'press')
}
function recovered(p,s,a){
 const g=game;
 if(a.at.item)a.at.item.who|=mask(p);
 g.repairs[a.kind]++;g.score+=a.kind==='S'?90:45;
 g.recovery={s:a.at,left:1.15,kind:a.kind};g.alert=null;p.job=null;s.busy=null;
 puff(a.at,'#8bffdf',12);puff(s,'#ffffff',6);sfx('fixed');
 say(...({S:['消火成功！ 検査再開 ＋90','Fire out! Testing resumed +90'],K:['電源復旧！ 書込再開 ＋45','Power restored! Flash resumed +45'],J:['荷詰まり解消！ ＋45','Belt clear! +45']})[a.kind]);
 if(a.kind==='J'&&held(p)==='V')dispatch(p,s);
 checkLesson();
 for(const q of g.crew)if(q.saved){
  q.tasks=[...q.saved,...q.tasks];q.saved=null;q.route=[]
 }
}

function newShift(){
 const cfg=missions[level];input.clear();
 game={cfg,events:[...(cfg.plan||[])],cycles:{T:0,F:0},alert:null,recovery:null,repairs:{S:0,J:0,K:0},bag:[],stations:[],board:Array.from({length:7},()=>[]),crew:[],queue:[],count:0,time:cfg.time,started:false,elapsed:0,next:14,score:0,sent:0,defects:0,discarded:0,combo:0,top:0,miss:0,team:0,boost:0,hearts:0,particles:[],msg:null,motor:0,flights:[],active:0,passCount:0};
 for(const code of cfg.spots.split(' ')){
  const s={k:code[0],x:+code[1],y:+code[2],items:'',run:null,contributors:[],item:null,progress:0,busy:null,pulse:0};
  game.stations.push(s);game.board[s.y][s.x]=s;
 }
 for(let id=0;id<players;id++)game.crew.push({id,look:players===1?solo:id,x:players===1?5:id?6:4,y:2,dx:0,dy:1,step:0,item:null,moving:false,route:[],tasks:[],dash:0,cool:0,hop:0,acted:false,job:null,pointer:false});
 for(const p of game.crew)if(!walkable(p.x,p.y)){p.y=5;p.x=p.id?6:4}
 addOrder();if(level||players===2)addOrder();
}
function addOrder(){
 const g=game,i=g.count++,cf=g.cfg,urgent=cf.rush&&i%(level===23?2:3)===1;
 let r=cf.list[i%cf.list.length],bench='';
 if(cf.ordered){
  // Each run opens with a hand-picked pair. Deal the remaining blueprints without replacement.
  if(i===0)g.bag=cf.list.slice(2);
  if(i>=2){
   if(!g.bag.length)g.bag=[...cf.list];
   let eligible=g.bag.filter(r=>!g.queue.some(o=>o.r===r));
   if(!eligible.length)eligible=cf.list.filter(r=>!g.queue.some(o=>o.r===r));
   r=eligible[Math.floor(Math.random()*eligible.length)];
   if(g.bag.includes(r))g.bag.splice(g.bag.indexOf(r),1)
  }
  if(cf.split){
   const balance=g.queue.reduce((n,o)=>n+(o.bench==='A'?1:-1),0);
   bench=balance>0?'B':balance<0?'A':i%2?'B':'A'
  }
 }
 const buffer=cf.ordered&&cf.max===3?(level>=17?20:11)*(players===1?1:.52):0;
 const life=Math.round((cf.life+buffer+5*(r.length-2))*(urgent?(players===1?.8:.68):1));
 g.queue.push({id:i+1,r,bench,urgent,life,max:life});
}
function say(ja,en,bad=false,life=1.7){game.msg={ja,en,text:t(ja,en),bad,life};if(bad)sfx('fail')}
function puff(s,col,n=8){if(typeof serverSpark==="function")return serverSpark(s,col,n);for(let j=0;j<n;j++)game.particles.push({x:s.x,y:s.y,z:20,dx:(Math.random()-.5)*170,dy:(Math.random()-.5)*76,dz:60+Math.random()*115,col,life:.38+Math.random()*.37,size:2+Math.random()*4})}
function take(p,item){p.item=typeof item==='string'?{kind:item,who:mask(p)}:item;p.item.who|=mask(p);p.hop=.23;sfx('take')}
function job(p,s,duration){
 p.job={s,left:duration,duration};s.busy=p;sfx('press');
}
function finish(p,s){
 if(p.job.rescue)return recovered(p,s,p.job.rescue);
 take(p,{kind:'c',who:p.item.who});
 s.busy=null;p.job=null;sfx('shine');puff(s,'#ffd326');
}
// Commit to the parts on the bench at the instant the button is pressed.
// A later delivery, expiry or new ticket cannot change a rejected batch.
function pressBuild(p,s){
 if(!s||!isBench(s)||s.run||s.item||!s.items)return false;
 const ticketNow=ticket(s.items,s),duration=1.1+.2*s.items.length;
 const who=s.contributors.reduce((a,b)=>a|b,mask(p));
 const output={kind:ticketNow?'U':'Z',r:ticketNow?.r||s.items,order:ticketNow?.id,who};
 s.run={left:duration,duration,output,operator:p};
 s.items='';s.contributors=[];s.pulse=.28;
 game.started=true;game.msg=null;sfx('press');puff(s,'#ffcb48',5);
 return true
}
function tickBuild(s,dt){
 const run=s.run,was=run.left;
 run.left-=dt;
 if(Math.floor(run.left*5)!==Math.floor(was*5)){sfx('press');puff(s,'#ffef76',3)}
 if(run.left>0)return;
 const p=run.operator,bad=run.output.kind==='Z';
 s.item=run.output;s.run=null;
 if(bad){
  game.defects++;
  say(s.k+' で不良品発生！ ゴミ箱へ','Defect on '+s.k+'! Take it to Trash.',true,2.4)
 }else sfx('shine');
 puff(s,bad?'#ff5b44':'#91ff97',12);
 // Standing by the bench collects the result. Otherwise either worker can pick it up.
 if(!p.item&&!p.job&&!p.tasks.length&&!p.moving&&dist(p,s)<=1.48)collectBuild(p,s)
}
function collectBuild(p,s){
 const bad=s.item.kind==='Z';
 take(p,s.item);s.item=null;
 if(bad){
  // Stop a queued trip through the tester and shipping belt.
  p.tasks=[];p.route=[];p.saved=null
 }
}
function checkLesson(){
 const g=game;
 if(!practice||g.cfg.ordered||g.sent<3||g.trained||g.cfg.plan&&!g.repairs.S)return false;
 g.trained=true;prefs['trained'+level]=true;save();sfx('clear');say('練習クリア！ 続けるか、次の島へ','Training complete! Continue or move on.',false,3);
 return true
}
function dispatch(p,s){
 const g=game,o=shipment(p.item);
 if(!o)return say('注文が終了したよ。ゴミ箱へ','Order expired. Take it to Trash.',true);
 const team=(p.item.who|mask(p))===3;
 let points=(100+o.r.length*24+Math.round(o.life/o.max*40)+(team?50:0))*(o.urgent?2:1)*(g.boost>0?2:1);
 g.score+=points;g.sent++;g.top=Math.max(g.top,++g.combo);if(team)g.team++;
 const r=o.r;
 if(g.cfg.ordered&&!practice&&!collected(r)){prefs['made.'+r]=true;save()}
 g.queue.splice(g.queue.indexOf(o),1);p.item=null;
 g.hearts=.88;g.motor=1.65;g.flights.push({r,age:0,points,team});puff(s,'#fff049',23);sfx('sent');
 const learned=checkLesson();
 if(!learned&&g.combo%3===0){g.boost=16;sfx('bonus');say('連続納品！ 16秒間スコア2倍','Power surge! Double points for 16s',false,2)}
 else if(!learned)say((team?'連携成功！ ':'納品完了！ ')+'+'+points+' pt',(team?'Team delivery! ':'Delivered! ')+'+'+points+' pt',false,1.4);
 addOrder()
}
function handoff(p){
 const q=game.crew[1-p.id];if(!q)return;
 if(p.job||q.job||dist(p,q)>1.95)return say('近くの仲間に渡せるよ','Move closer to your partner');
 if(!p.item&&!q.item)return;
 [p.item,q.item]=[q.item,p.item];for(const m of [p,q]){if(m.item)m.item.who|=mask(m);m.hop=.23;m.tasks=[];m.route=[];m.saved=null}
 game.passCount++;sfx('ready');puff(p,'#b0f6ff',6)
}
function interact(p,s){
 if(!s||p.job)return;
 const k=s.k,h=held(p),no=(a,b)=>say(a,b,true);
 s.pulse=.2;
 if(k==='E'||k==='K'||blocked(s))return respond(p,s);
 if(h==='Z'&&k!=='X'){
  p.tasks=[];p.route=[];p.saved=null;
  return no('不良品は検査・納品できないよ。ゴミ箱へ！','Defects cannot be tested or shipped. Use Trash!')
 }
 if(s.busy)return no('相棒が作業中だよ','Your partner is working');
 if(parts.includes(k)){
  if(!h)take(p,k);
  else if(h===k){p.item=null;sfx('put')}
  else no('手がいっぱい。仮置き台を使おう','Hands full. Use a tray.');
 }else if(k==='W'){
  if(h==='C')job(p,s,1.1);else no('電線を持ってきてね','Bring wire here');
 }else if(k==='F'||k==='T'){
  if(s.item){
   if(h)return no('手を空けて取りに来よう','Free your hands first');
   if(s.progress<1)return say(k==='F'?'IC書き込み中…':'検査中…',k==='F'?'Programming…':'Testing…');
   s.item.kind=k==='F'?'i':'V';take(p,s.item);s.item=null;s.progress=0;
  }else if(h===(k==='F'?'I':'U')){
   s.item=p.item;p.item=null;s.progress=0;sfx('test');schedule(s)
  }else if(k==='F')no('ICをセットしてね','Load an IC here');
  else no('組み立てた基板をセットしよう','Load an assembled board');
 }else if(isBench(s)){
  if(s.run||s.item){
   if(h){
    p.tasks=[];p.route=[];
    return no(s.k+' の組立は確定済み。追加できないよ','Bench '+s.k+' is locked. No more parts.')
   }
   if(s.run)return say('組立中…','Building…');
   return collectBuild(p,s)
  }
  if(h&&'LRMSci'.includes(h)){
   const next=s.items+h.toUpperCase();
   if(!valid(next,s)){
    p.tasks=[];p.route=[];
    if(!game.cfg.ordered)return no('注文と違うよ。別の組立台も使えるよ','Check the order or try the other bench');
    const alt=game.stations.find(b=>isBench(b)&&!b.run&&!b.item&&b!==s&&valid(b.items+h.toUpperCase(),b));
    if(alt)return no(word(alt.k)+'に置けるよ','Use '+word(alt.k)+' instead');
    const o=game.queue.find(o=>fits(o,s.items,s)&&o.r.length>s.items.length);
    if(o)return no(s.k+' の次は '+word(o.r[s.items.length]),s.k+' needs '+word(o.r[s.items.length])+' next');
    return no('注文と台の番号を確認しよう','Check the sequence and bench');
   }
   s.items=next;s.contributors.push(p.item.who|mask(p));p.item=null;puff(s,'#fff49b',5);sfx(ticket(next,s)?'ready':'put');
  }else if(!h&&s.items){
   const ch=s.items.slice(-1);
   take(p,{kind:'CI'.includes(ch)?ch.toLowerCase():ch,who:s.contributors.pop()});
   s.items=s.items.slice(0,-1);
   say('最後の部品を外したよ','Removed last part');
  }else if(h==='C')no('先に電線を圧着しよう','Crimp the wire first');
  else if(h==='I')no('先にICに書き込もう','Program the IC first');
  else if(h==='U')no('組立完了！ 次は検査機へ','Assembled! Use the tester');
  else if(h==='V')no('合格品は納品口へ','Passed! Go to shipping');
  else no('注文票の部品を運ぼう','Bring parts from the order');
 }else if(k==='D'){
  if(h==='V')dispatch(p,s);
  else if(h==='U')no('検査がまだだよ','Test the board first');
  else no('合格品を持ってきてね','Bring a tested product');
 }else if(k==='P'){
  if(!h&&s.item){take(p,s.item);s.item=null}
  else if(h){const old=s.item;s.item=p.item;p.item=null;if(old)take(p,old);sfx('put')}
  else say('部品を置いて仲間に渡せるよ','Leave items here for your partner')
 }else if(k==='X'){
  if(h){
   if(h==='Z'){
    game.discarded++;
    say('不良品を捨てたよ。もう一度！','Defect discarded. Try again!')
   }
   p.item=null;puff(s,'#8cffff');sfx('bin')
  }else say('不良品や不要な部品を捨てよう','Discard defects and spare parts here')
 }
}
function closest(p){
 let score=Infinity,best=null;
 for(const s of game.stations){
  const d=dist(p,s),dot=((s.x-p.x)*p.dx+(s.y-p.y)*p.dy)/(d||1);
  if(d>1.48||dot<-.45&&d>1.1)continue;
  const v=d-dot*.56+(s.k==='P'&&!s.item&&!p.item? .27:0);
  if(v<score){score=v;best=s}
 }
 return best
}
function control(p){
 if(p.job)return;
 game.started=true;p.acted=true;p.pointer=false;p.route=[];p.tasks=[];p.saved=null;
 const s=closest(p);if(s){face(p,s);interact(p,s)}else say('作業台に近づこう','Move closer to a station')
}
function face(p,s){const d=dist(s,p)||1;p.dx=(s.x-p.x)/d;p.dy=(s.y-p.y)/d}
function dash(p){if(!p.cool&&!p.job){p.cool=.82;p.dash=.15;sfx('dash');puff(p,'#fffcde',5)}}
function walkable(x,y){return x>=-.1&&y>=-.1&&x<=10.1&&y<=6.1&&!game.stations.some(s=>Math.abs(s.x-x)<.786&&Math.abs(s.y-y)<.786)}
function routeFor(p,goal){
 const start={x:clamp(Math.round(p.x),0,10),y:clamp(Math.round(p.y),0,6)};
 const seen=new Set([start.y*11+start.x]),q=[[start]],gap=goal.k?1:0;
 for(const route of q){
  const last=route.at(-1);if(dist(last,goal)===gap){
   if(route.length>1&&dist(p,start)<.06)route.shift();
   return route
  }
  for(const next of dir.map(([dx,dy])=>({x:last.x+dx,y:last.y+dy})).sort((a,b)=>dist(a,goal)-dist(b,goal))){
   const id=next.y*11+next.x;
   if(!seen.has(id)&&walkable(next.x,next.y)){seen.add(id);q.push([...route,next])}
  }
 }
 return []
}
function orderWalk(p,s){
 if(!s)return;
 game.started=true;p.pointer=true;
 if(!s.k){p.tasks=[];p.route=[];p.saved=null}
 else {
  if(waitingOnFault(p)&&game.alert.at===s&&!game.alert.carrier&&game.alert.kind==='S'){
   say('赤い消火器を取ろう','Grab the red extinguisher');return
  }
  divert(p,s);
  // Queueing an empty tester during a nearby build should wait for that board first.
  if(s.k==='T'&&!s.item&&!p.tasks.length&&!p.item&&!p.job){
   const batch=game.stations.find(b=>b.run?.operator===p&&dist(p,b)<=1.48);
   if(batch)p.tasks.push(batch)
  }
 }
 if(p.tasks.length>=8)return say('予約は8件までだよ','Queue holds 8 actions');
 p.tasks.push(s);s.pulse=.18;sfx('tap')
}
function walkPath(p,dt,speed){
 const dest=p.tasks[0];if(!p.route.length)p.route=routeFor(p,dest);
 if(!p.route.length){p.tasks.shift();return}
 const point=p.route[0],d=dist(p,point);
 if(d>.001)face(p,point);
 p.moving=d>.01;
 if(d<=dt*speed){
  p.x=point.x;p.y=point.y;p.route.shift();
  if(!p.route.length){
   if(dest.k){face(p,dest);if((dest.k==='T'||dest.k==='F')&&dest.item&&!p.item&&dest.progress<1){
     const a=game.alert;
     if(!blocked(dest)||a.kind!=='S'||a.carrier!==p||a.worker||a.phase==='warn')return;
    }if(dest.busy||dest.run&&!p.item)return}
   p.tasks.shift();
   // Recheck a bot's reservation after the other player moves on this tick.
   if(dest.k&&(game.bot?.seat!==p.id||botMayUse(p,dest)))interact(p,dest)
  }
 }else {p.x+=dt*speed*p.dx;p.y+=dt*speed*p.dy}
}
function tickWorker(p,dt){
 for(const k of ['cool','hop','dash'])p[k]=Math.max(0,p[k]-dt);
 p.moving=false;
 if(p.tasks.length||p.job)p.acted=true;
 if(p.job){
  const j=p.job,was=j.left;j.left-=dt;
  if(!j.rescue&&Math.floor(j.left*5)!==Math.floor(was*5)){sfx('press');puff(j.s,'#ffef76',3)}
  if(j.left<=0)finish(p,j.s);
  return
 }
 const down=(a,b)=>(p.id===0&&input.has(a))||((players===1||p.id===1)&&input.has(b));
 let dx=+down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'),dy=+down('KeyS','ArrowDown')-down('KeyW','ArrowUp');
 if(portrait)[dx,dy]=[dy,-dx];
 const speed=p.dash?10.5:4.85;
 if(dx||dy){
  game.started=true;p.acted=true;p.route=[];p.tasks=[];p.saved=null;p.pointer=false;
  const mag=hypot(dx,dy);p.dx=dx/mag;p.dy=dy/mag;
  const x=p.x+p.dx*speed*dt,y=p.y+p.dy*speed*dt;
  if(walkable(x,p.y)){p.moving=true;p.x=x}
  if(walkable(p.x,y)){p.moving=true;p.y=y}
 }else if(p.tasks.length)walkPath(p,dt,speed);
 if(p.moving)p.step+=speed*dt*4.1
}
function tick(dt){
 const g=game;
 for(const p of g.crew)tickWorker(p,dt);
 if(g.msg&&(g.msg.life-=dt)<=0)g.msg=null;
 if(!g.started)return;
 updateIncident(dt);
 if(g.recovery&&(g.recovery.left-=dt)<=0)g.recovery=null;
 g.motor=Math.max(0,g.motor-dt);g.elapsed+=dt;g.boost=Math.max(0,g.boost-dt);g.hearts=Math.max(0,g.hearts-dt);
 for(const s of g.stations){
  s.pulse=Math.max(0,s.pulse-dt);
  if(s.run)tickBuild(s,dt);
  if((s.k==='T'||s.k==='F')&&s.item&&s.progress<1&&(!blocked(s)||g.alert.phase==='warn')){
   s.progress=Math.min(1,s.progress+dt/(s.k==='T'?2.4:2.8));
   if(s.progress===1){sfx('ready');puff(s,'#adff71',7)}
  }
 }
 for(const f of g.flights)f.age+=dt;g.flights=g.flights.filter(f=>f.age<2.4);
 for(const e of g.particles){e.life-=dt;e.z+=e.dz*dt;e.dz-=390*dt}
 g.particles=g.particles.filter(e=>e.life>0);
 if(!practice){
  const old=g.time;g.time=Math.max(0,g.time-dt);
  if(g.time<=0){endShift();return}
  if(g.time<10&&Math.floor(old)!==Math.floor(g.time))sfx('clock');
  for(const o of g.queue)o.life-=dt;
  for(const o of g.queue.filter(o=>o.life<=0)){
   g.queue.splice(g.queue.indexOf(o),1);g.combo=0;g.miss++;say('時間切れ　'+product(o.r),'Expired  '+products[o.r][1],true);addOrder()
  }
 }
 if(g.queue.length<g.cfg.max&&(g.next-=dt)<=0){addOrder();g.next=players===2?9:15;sfx('order')}
}
// Find the next useful action while allowing both workers to choose another order.
function suggest(p){
 const g=game,h=held(p),st=g.stations;
 const find=(k,pred=()=>true)=>st.filter(s=>s.k===k&&pred(s)).sort((a,b)=>dist(a,p)-dist(b,p))[0];
 const go=(s,a,b)=>({s,text:t(a,b)}),tray=()=>go(find('P',s=>!s.item)||find('P'),'仮置き台で手を空けよう','Free your hands at a tray');
 const stations=st.filter(isBench),benches=stations.filter(s=>!s.run&&!s.item).sort((a,b)=>b.items.length-a.items.length||dist(a,p)-dist(b,p));
 const qc=find('T',s=>s.item&&s.progress===1)||find('T',s=>s.item&&!blocked(s));
 const recycle=()=>go(find('X'),'注文が終了。ゴミ箱へ','Expired order. Use Trash.');
 const a=g.alert,help=faultGoal(p);
 if(p.job?.rescue)return go(null,a.kind==='S'?'消火中…':'復旧中…',a.kind==='S'?'Spraying…':'Restoring…');
 if(help)return help;
 if(p.job)return go(null,'端子を圧着中…','Crimping…');
 if(h==='Z')return go(find('X'),'不良品をゴミ箱に捨てよう','Take the defect to Trash');
 if(h==='U'||h==='V'){
  if(!shipment(p.item))return recycle();
  if(h==='V')return go(find('D'),'合格！ 納品口に運ぼう','Passed! Take it to shipping');
  const q=find('T',s=>!s.item);return q?go(q,'組立完了！ 検査機にセット','Place the board in a tester'):tray()
 }
 if(h==='C')return go(find('W'),'電線を圧着機へ運ぼう','Take wire to the crimper');
 if(h==='I'){const f=find('F',s=>!s.item);return f?go(f,'書込機にICをセット','Load the IC into the programmer'):tray()}
 if(h){
  const s=benches.find(s=>valid(s.items+h.toUpperCase(),s));
  if(s)return go(s,word(h)+'を'+word(s.k)+'に置こう','Place '+word(h)+' on '+word(s.k));
  if(g.cfg.ordered&&g.queue.some(o=>o.r.includes(h.toUpperCase())))return tray();
  return valid(h.toUpperCase())?tray():recycle()
 }
 if(qc&&qc.progress===1)return go(qc,'検査合格！ もう一度触って取ろう','Passed! Collect the product');
 const readyBench=stations.find(s=>s.item);
 if(readyBench)return go(readyBench,readyBench.k+' から'+word(held(readyBench))+'を取ろう','Collect '+(held(readyBench)==='Z'?'defect':'board')+' from '+readyBench.k);
 const done=benches.find(s=>ticket(s.items,s));
 if(done){
  const more=g.queue.some(o=>fits(o,done.items,done)&&o.r.length>done.items.length);
  return {build:done,text:t('「組立 '+done.k+'」を押そう'+(more?'・追加もOK':''),'Press Build '+done.k+(more?' or add more parts':''))}
 }
 const running=stations.find(s=>s.run?.operator===p)||stations.find(s=>s.run);
 if(running)return go(running,running.k+' で組立中…', 'Building on '+running.k+'…');
 const stranded=benches.find(s=>s.items&&!valid(s.items,s));
 if(stranded)return go(stranded,'使わない部品を組立台から外そう','Remove the spare part');
 const waiting=find('P',s=>s.item&&'UV'.includes(held(s))&&(!qc||held(s)==='V'));
 if(waiting)return go(waiting,'仮置きした製品を取ろう','Collect your product from the tray');
 if(qc&&(players===1||p.pointer&&dist(p,qc)<1.5))return go(qc,'検査中。緑で取り出せるよ','Collect on green when the test ends');
 const flashed=find('F',s=>s.item&&s.progress===1);
 if(g.cfg.ordered&&!practice){
  if(flashed&&benches.some(b=>valid(b.items+'I',b)))return go(flashed,'書込済みICを取ろう','Collect the IC');
  return go(null,'番号順に部品を選ぼう・注文で拡大','Pick parts in order • Tap a ticket')
 }
 const b=benches.find(b=>valid(b.items,b));if(!b)return go(null,'相棒が組立中！','Partner is assembling!');
 const o=g.queue.filter(o=>fits(o,b.items,b)).sort((a,b)=>a.life-b.life)[0];if(!o)return go(null,'次の注文を確認しよう','Check the next order');
 let r=o.r;for(const ch of b.items)r=r.replace(ch,'');
 if(g.cfg.ordered)r=r[0];
 if(r[0]==='I'&&g.alert?.kind==='K')return go(null,'電源復旧を待つか、別の注文へ','Wait for power or start another order');
 const f=find('F',s=>s.item&&!blocked(s));
 if(f&&r.includes('I')&&(f.progress===1||r.length===1))return go(f,'書込機からICを取ろう','Collect the programmed IC');
 const ready=find('P',s=>s.item&&r.includes(s.item.kind.toUpperCase()));
 if(ready)return go(ready,'仮置き台から部品を取ろう','Pick up the part on the tray');
 for(const q of g.crew)if(q!==p&&q.item&&r.length>1)r=r.replace(held(q).toUpperCase(),'');
 const ch=f?r.replace('I','')[0]||'I':r[0];
 if(ch==='I'&&f)return go(f,'書込済みICを取ろう','Take the IC');
 const s=find(ch);
 return go(s,(b.items?'次は':'')+word(ch)+'を取ろう','Pick up '+word(ch))
}
