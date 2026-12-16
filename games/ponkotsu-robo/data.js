'use strict';
const SAVE='ponkotsu-town-v1';
// [name, English name, icon, best waves required, cost in nuts]
const defenseTree=[
 ['放電リサイクル','Pulse recycle','burst',[4,12,20],[350,750,1250]],
 ['特殊装甲','Boss armor','shield',[4,8,12,16,20],[250,400,650,950,1250]],
 ['自動修復','Auto repair','repair',[4,8,12,16,20],[250,400,650,950,1250]],
 ['限界突破','Limit break','garage',[12,16,20],[900,1500,2100]],
 ['省エネ出撃','Efficiency','bolt',[24,28,32,36],[1500,2000,2500,3000]]
];
const defenseTotal=defenseTree.reduce((n,a)=>n+a[3].length,0);
const fresh=()=>({ver:1,en:false,music:true,fx:true,shake:true,gold:220,defense:defenseTree.map(()=>0),stage:0,hard:false,
  team:[0,1,2,3,4],lv:Array(16).fill(1),tech:[0,0,0,0],stars:Array(72).fill(0),times:Array(72).fill(0),seen:[],claims:[],wins:0,kills:0,drops:0,pulses:0,wave:0,guide:false});
const natural=n=>Number.isSafeInteger(n)&&n>=0&&n<1e10;
function checked(v){
 if(!v||v.ver!==1)throw Error();
 const d=fresh();
 for(const k in d){
   // Saves and transfer codes from before the workshop have no defense field.
   if(k==='defense'&&!Object.hasOwn(v,k))continue;
   const x=v[k];
   if(typeof d[k]==='boolean'?typeof x!=='boolean':Array.isArray(d[k])?(!Array.isArray(x)||!x.every(natural)||(d[k].length>0&&d[k].length!==x.length)):!natural(x))throw Error();
   d[k]=x;
 }
 if(d.stage>35||Math.max(...d.stars)>3||Math.max(...d.lv)>12||Math.min(...d.lv)<1||Math.max(...d.tech)>8||new Set(d.team).size!==5||d.team.some(i=>i>15||!owned(i,d))||!available(d.stage,d.hard,d))throw Error();
 if(d.defense.some((l,i)=>l>defenseTree[i][3].length||(l>0&&(!d.stars[5]||d.wave<defenseTree[i][3][l-1]))))throw Error();
 return d;
}
let P=fresh(),canSave=true;
function save(){try{localStorage.setItem(SAVE,JSON.stringify(P));canSave=true}catch{canSave=false}}
const T=(ja,en)=>P.en?en:ja, L=a=>a[+P.en],sum=a=>a.reduce((a,b)=>a+b,0),clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const chapter=n=>Math.floor(n/6),code=n=>(1+chapter(n))+'-'+(1+n%6), boss=n=>n%6===5;
const count=(d=P)=>d.stars.slice(0,36).filter(Boolean).length;
const available=(i,h,d=P)=>h?!!d.stars[chapter(i)*6+5]:i===0||!!d.stars[i-1];
const worlds=[
['ボルト町工場','Bolt Town','夜のうちに町の発電コアが消えた！ 倉庫で眠っていたボル太の目が、10年ぶりに光る。','The town core is missing. After ten years on the shelf, Bolt wakes up to track it down.','#0ba6df'],
['あかね埠頭','Copper Docks','港に続く小さなタイヤ跡。荷札には「旧型ロボ、全部回収」の文字が。','Tiny tread marks lead to the docks. A tag reads “Collect all outdated robots.”','#f07239'],
['風の丘発電所','Windmill Hill','風車の電気を横取りする影。追っていくと、仲間たちの古い設計図が落ちていた。','Someone is draining the turbines. Your crew’s old blueprints lie in the grass.','#29ae6d'],
['凍結プラント','Frost Works','冷凍庫いっぱいの交換部品。敵は廃棄された仲間を直そうとしているのかも。','Freezers full of spare parts. Is someone trying to repair the discarded machines?','#5386e4'],
['ネオン電脳街','Neon District','命令の発信元は初代工場長ロボ。最後の指示「みんなを守れ」を今も実行していた。','The first factory chief is still following his last order. Keep every robot safe.','#9c5ad4'],
['ゼロ号炉心','Core Zero','全員を止めれば、もう誰も壊れない。それが工場長の答えだった。動く楽しさを思い出させよう！','The Chief wants to stop every robot so nobody breaks again. Show him the joy of moving!','#de4953']];
const names=[
['目覚めの朝','Wake-up Call'],['ネジの行列','Screw Parade'],['路地裏ダッシュ','Alley Dash'],['鉄くずの壁','Tin Wall'],['裏口の大騒ぎ','Backdoor Bustle'],['親方、出勤！','The Foreman'],
['潮風ライン','Sea Breeze'],['荷さばき合戦','Cargo Chaos'],['夕焼けの追跡','Sunset Chase'],['出航5分前','Last Ferry'],['密輸コンテナ','Secret Cargo'],['波止場の怪力','Heavy Lifting'],
['追い風だ！','Tailwind'],['回る整備班','Pit Crew'],['風切り坂','Wind Run'],['高原の渋滞','Hilltop Jam'],['落雷注意報','Static Storm'],['風車の番人','Wind Keeper'],
['白い息','Cold Start'],['つるつる通路','Black Ice'],['耐寒テスト','Chill Test'],['氷の倉庫','Ice Vault'],['零下の攻防','Below Zero'],['吹雪の女王','Snow Queen'],
['深夜の起動','Boot at Midnight'],['赤信号無視','Red Light'],['迷子の電波','Lost Signal'],['空中回廊','Skywalk'],['停電まで1分','Lights Out'],['眠らない街','City of Sparks'],
['帰らずの門','Point of No Return'],['逆走ベルト','Wrong Way'],['溶ける足場','Hot Floor'],['最後の点検','Final Check'],['工場長の記憶','Lost Memories'],['おかえり、工場長','Welcome Home']];
const skills={
hit:['連打','Brawler','軽い身のこなしで連続パンチ。','Fast, reliable close-range hits.'],
guard:['装甲','Armor','受けるダメージを30%軽減。','Reduces incoming damage by 30%.'],
beam:['貫通','Pierce','直線上の相手を最大3体攻撃。','Hits up to three foes in a line.'],
push:['押出','Push','相手を押し戻し、一瞬止める。','Shoves a foe back and interrupts it.'],
heal:['修理','Repair','傷ついた近くの味方を優先して修理。','Repairs a nearby damaged ally first.'],
rush:['突進','Rush','最初の一撃が3倍ダメージ。','First strike deals triple damage.'],
slow:['冷却','Freeze','敵の移動と攻撃を2秒間半減。','Halves movement and attack speed for 2s.'],
splash:['範囲','Area','攻撃点の周囲にいる相手をまとめて攻撃。','Hits everyone near the impact.'],
drain:['回収','Recycle','与えたダメージの35%を自分のHPに。','Repairs itself for 35% of damage dealt.'],
surge:['加速','Haste','周囲の仲間の攻撃速度を35%アップ。重複なし。','Nearby allies attack 35% faster. Does not stack.'],
crit:['会心','Critical','3回目ごとに威力が3倍になる。','Every third hit deals triple damage.'],
chain:['連鎖','Chain','電撃が前線の最大5体に伝わる。','An arc leaps to up to five foes.'],
stomp:['衝撃','Stomp','広範囲に衝撃。相手を後退させる。','A wide impact pushes foes away.'],
siege:['突破','Breach','拠点に対して4倍の威力。','Deals quadruple damage to bases.'],
shell:['反射','Reflect','受けたダメージの25%を相手に返す。','Reflects 25% of damage taken.'],
spark:['逆転','Frenzy','HPが半分以下で攻撃間隔が半分に。','At half HP, attacks twice as quickly.']
};
// Name, paint, ability, cost, deploy delay, health, power, reach, speed, cooldown, size, required stage
const bots=[
['ボル太','Bolt','#ffc51f','hit',50,1.6,116,26,19,69,.78,51,0],
['カベ吉','Brick','#4a97ee','guard',85,3.9,395,16,15,44,1.44,60,0],
['スパコ','Sparky','#00ceb9','beam',125,4.8,93,38,186,48,1.48,48,0],
['リフトン','Forky','#ff7142','push',180,6.5,410,79,44,54,1.9,68,0],
['ナオール','Patch','#72dc85','heal',145,6,115,52,133,52,1.6,50,0],
['ダッシュ','Dash','#ff4f43','rush',75,2.7,121,38,19,145,.96,45,2],
['ヒエ丸','Frost','#59ddff','slow',135,4.4,136,36,163,44,1.3,53,4],
['ドスコイ','Sumo','#f59128','splash',235,7,540,94,25,38,1.95,71,6],
['マグ猫','Magcat','#ec73bb','drain',150,5.3,200,54,23,74,.97,51,9],
['ハヤテ','Whirl','#5adab8','surge',165,7.4,170,27,115,43,1.23,53,12],
['ドリル君','Drill','#f8da3c','crit',220,6.6,344,77,27,58,1.27,64,15],
['ビリリ','Zap','#aa85ff','chain',260,8.4,161,64,206,42,1.78,57,18],
['ガッタイ','Atlas','#4674ea','stomp',440,15,1040,175,51,34,2.75,95,24],
['特急号','Express','#efefff','siege',180,7,280,65,52,95,1.41,60,30],
['カメ仙人','Shelly','#9dd94d','shell',185,6,663,39,23,37,1.6,63,-1],
['ゼロ','Zero','#ed5266','spark',325,10,630,118,104,57,1.37,75,-2]];
function owned(i,d=P){const q=bots[i][12];return q===-1?sum(d.stars)>=28:q===-2?!!d.stars[35]:q===0||!!d.stars[q-1]}
function need(i){const q=bots[i][12];return q===-1?T('星を28個集める','Earn 28 stars'):code(q===-2?35:q-1)+T('をクリア',' clear')}
const foes=[
['ガラクタ','Scrap','#e74f43','hit',76,15,20,42,1.21,47],
['チビタイヤ','Roller','#f07c32','rush',60,13,14,112,.99,38],
['ブロッ君','Bunker','#a789b8','guard',260,25,21,31,1.52,62],
['ビーム鳥','Raybird','#e069ac','beam',90,29,163,43,1.8,48],
['オシダス','Shove','#e9b42c','push',203,51,40,48,1.9,58],
['バチバチ','Static','#a974f7','chain',124,32,160,42,2.12,51],
['メンテ子','Mender','#7de7a1','heal',140,48,119,42,1.72,47],
['ユキダル','Chiller','#78ceee','slow',138,38,173,47,1.65,54],
['クラッシュ','Crush','#f07353','splash',348,85,45,36,2.19,72],
['ノコノコ','Chomp','#af77d6','drain',213,43,28,61,1.28,58],
['ニセボル太','Fake Bolt','#fa6046','crit',140,32,35,78,1.13,51],
['バクソウ','Runner','#ff8e43','siege',230,48,35,85,1.52,54],
['ガラクタ親方','Scrap Boss','#ed4d36','stomp',1310,85,54,28,2.85,110],
['クレーン王','Crane King','#ffb51c','push',1690,112,93,31,1.85,114],
['トルネード','Cyclone','#5fd780','chain',1520,64,155,40,2.2,107],
['フブキ姫','Ice Queen','#77ddff','slow',2110,105,140,30,1.62,112],
['ネオン鬼','Neon Ogre','#df62dd','splash',2000,106,104,44,2.17,112],
['工場長ゼロ','Chief Zero','#e94e4f','stomp',3070,145,112,35,2.48,128]];
const stats=(i,l=P.lv[i])=>{let a=bots[i],f=1+(l-1)*.128+(l>=5?.22:0)+(l>=10?.3:0);return {hp:Math.round(a[6]*f),atk:Math.round(a[7]*f)}};
const price=i=>40+P.lv[i]*20+P.lv[i]**2*2,techPrice=i=>135+P.tech[i]*55;
const techs=[
['外壁補強','Base plating','自工場の最大HP','Factory HP','base',15],
['初期充電','Starter cell','戦闘開始時の電力','Starting power','bolt',25],
['発電効率','Dynamo','毎秒の発電量','Power per second','gear',5],
['急速チャージ','Quick charge','必殺技の充電速度','Pulse charging speed','burst',10]];
function researchStatus(i,d=P){
 const a=defenseTree[i],level=d.defense[i],wave=a[3][level],cost=a[4][level];
 const max=level===a[3].length,locked=!d.stars[5]||d.wave<wave;
 return {level,wave,cost,max,locked,can:!max&&!locked&&cost<=d.gold};
}
function research(i,level){
 if(!Number.isInteger(i)||!defenseTree[i])return false;
 const r=researchStatus(i);
 if(!r.can||r.level!==level)return false;
 P.gold-=r.cost;P.defense[i]++;
 save();return true;
}
function defenseLevel(i,d=P){
 return d.lv[i]===12 ? 12+d.defense[3] : d.lv[i];
}
function defenseStats(i,d=P){
 const v=stats(i,d.lv[i]),k=1+(defenseLevel(i,d)-d.lv[i])*.12;
 return {hp:Math.round(v.hp*k),atk:Math.round(v.atk*k)};
}
const missions=[
['初めての勝利','First victory',()=>count(),1,120],['小隊結成','Assemble a squad',()=>P.drops,25,140],
['親方に勝て！','Defeat the foreman',()=>count(),6,280],['ロボをLv.5に','A robot at Lv.5',()=>Math.max(...P.lv),5,220],
['撃破数','Foes defeated',()=>P.kills,100,250],['星の収集家','Star collector',()=>sum(P.stars),28,360],
['必殺技を発動','Use a pulse',()=>P.pulses,15,270],['風の丘を突破','Finish Windmill Hill',()=>count(),18,500],
['工場の合計Lv.','Total tech levels',()=>sum(P.tech),12,600],['防衛戦の突破WAVE','Survival waves',()=>P.wave,10,680],
['ベテラン部隊','Veteran crew',()=>P.drops,500,650],['究極進化したロボ','Robots at Lv.10',()=>P.lv.filter(l=>l>=10).length,3,800],
['町の電気を取り戻す','Light up the town',()=>count(),36,1100],['ハード勝利数','Hard stages cleared',()=>P.stars.slice(36).filter(Boolean).length,12,1200],
['撃破マスター','Scrap master',()=>P.kills,1500,1500],['星をすべて集める','All stars',()=>sum(P.stars),216,3000]];
const ready=i=>!P.claims.includes(i)&&missions[i][2]()>=missions[i][3];
try{let s=localStorage.getItem(SAVE);if(s)P=checked(JSON.parse(s))}catch{canSave=false}
const specials=[
 ['助っ人を招集','Scrap reinforcements','チビタイヤを2体呼ぶ。','Calls in two rollers.'],
 ['引き寄せ','Magnetic pull','味方を引き寄せ、足止めする。','Pulls your robots closer and stuns them.'],
 ['突風','Gust','味方全員を吹き飛ばす。','Blows your whole team back.'],
 ['急速冷凍','Deep freeze','4秒間、味方全員を冷却する。','Slows all your robots for four seconds.'],
 ['電力吸収','Power drain','こちらの電力を最大150奪う。','Drains up to 150 power.'],
 ['緊急停止','Shutdown','味方全体に攻撃し、2秒間停止させる。','Damages and disables every ally for two seconds.']
];
