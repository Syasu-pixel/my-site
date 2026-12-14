import {FPS,LIMITS,PAIRS,weaponPower} from './engine.js?v=12';
import {cards,pickups} from './data.js?v=12';

// Item durations are specified in simulation seconds.
export function timedEffect(text,speed){
  if(speed!==2)return text;
  return text.replace(/(\d+(?:\.\d+)?)(秒|s\b| seconds?\b)/g,
    (_,n,unit)=>(Number(n)/2)+(unit.startsWith(' ')?(Number(n)===2?' second':' seconds'):unit))
}
export function gearEffect(i,revision,l,T,speed){
  if(i===14&&revision<8)return l('結晶を吸い寄せる距離が48ずつ拡大。','Pull in crystals from 48 units farther per level.');
  return timedEffect(T(cards[i],2),speed)
}
export function gearSummary(s,i,l,T,speed=1){
  const seconds=t=>Math.max(0,t/FPS/speed).toFixed(1)+'s';
  const n=s.gear[i],evo=s.evolved(i),g=s.gear;
  const name=T(cards[i],evo?4:0),effect=gearEffect(i,s.revision,l,T,speed);
  let value='',pair='',bonus='';
  if(i<8){
    const count=[evo?3:n>=3?2:1,n+1+(evo?2:0),n+2+(evo?5:0),0,evo?4:1+Math.floor(n/2)][i];
    value=l('基礎威力 ','Base power ')+weaponPower(i,n,s.revision);
    if(i===0&&count>1&&s.revision>=4)value+=l('　追加対象 ','　Secondary ')+weaponPower(i,n,s.revision,1);
    if(count)value+='　·　'+(i===1?l('電球 ','Orbs '):l('最大対象 ','Targets '))+count;
    if(i===6)value+='　·　'+l('持続 ','Duration ')+seconds(45+9*n);
    const j=PAIRS[i];
    pair=evo?l('進化済み','Evolved'):l('進化条件　','Evolution　')+T(cards[i])+' Lv.4 '+(n===4?'✓':'')+' + '+T(cards[j])+(g[j]?' ✓':'');
    bonus=evo?T(cards[i],6):l('進化先　','Evolves into ')+T(cards[i],4);
  }else{
    const j=PAIRS.indexOf(i);
    if(j!==-1)pair=l('進化対象　','Paired with ')+T(cards[j])+(g[j]?' Lv.'+g[j]:'')+(s.evolved(j)?' ★':'');
    switch(i){
      case 8:value=l('攻撃力 ','Power ')+'+'+21*n+'%';break;
      case 9:value=l('攻撃速度 ','Attack speed ')+'+'+17*n+'%';break;
      case 10:value=l('射程・範囲 ','Range and area ')+'+'+16*n+'%';break;
      case 11:value=l('移動速度 ','Move speed ')+'+'+16.5*n+'/s';break;
      case 12:value=l('最大HP ','Max HP ')+'+'+25*n;break;
      case 13:value=l('被ダメージ ','Damage taken ')+'−'+14*n+'%';break;
      case 14:value=l('吸引距離 ','Pickup radius ')+s.pickupRadius;break;
      case 15:value='HP +'+2*n+' / '+5/speed+'s';break;
      case 16:value=l('会心率 ','Critical chance ')+'+'+11.5*n+'%';break;
      case 17:value=l('必要電力 ','Charge needed ')+s.capacity;break;
      case 19:value=s.used?l('使用済み','Spent'):l('復活可能　1回','1 revive left');break;
      case 21:value=l('ラッシュ開始時 ','On rush ')+'HP +'+(s.revision===2?12:5);break;
      case 24:value=s.shield?l('バリア展開中','Shield ready'):l('再生まで ','Recharges in ')+seconds((n===1?40:25)*FPS-s.barrierCD);break;
      case 25:value='XP +'+15*n+'%';break;
      case 26:value=l('基礎威力 ','Base power ')+36*n+'　·　'+(30-s.kills%30)+l('体で発動',' KOs to trigger');break;
      case 27:value=l('会心ダメージ ','Critical damage ')+'×'+(2+.4*n).toFixed(1);break;
      case 28:value='VOLT RUSH　'+(5+n)/speed+'s';break;
      case 29:value=l('凍結時間 ','Freeze ')+seconds(18*n);break;
      case 30:value=l('対ボス・精鋭 ','Bosses and elites ')+'+'+34*n+'%';break;
      case 31:value=s.hp<=s.maxHP*.35?l('発動中','Active'):l('待機中','Standby');break;
      case 32:value=l('次の回収まで ','Next pull in ')+seconds(240-s.ticks%240);break;
      case 33:value=s.boost?l('発動中　残り ','Active for ')+seconds(s.boost):l('ラッシュ待ち','Awaiting rush');break;
      default:value=l('装備中','Equipped')
    }
  }
  return {name,effect:i===21&&s.revision===2?l('ラッシュ開始時にHPを12回復。','Heal 12 HP when a rush starts.'):effect,value,pair,bonus,
    rank:'Lv.'+n+' / '+LIMITS[i],damage:i<8?s.damage[i]:null}
}
export function lootSummary(s,i,l,T,speed=1){
  const seconds=t=>Math.max(0,t/FPS/speed).toFixed(1)+'s';
  let value=l('取得済み','Collected');
  if(i===2&&s.revision>=8)value=s.magnetTime?l('全回収中　残り ','Pulling · ')+seconds(s.magnetTime):l('効果終了','Expired');
  if(i===4)value=s.shield?l('バリア展開中','Shield ready'):l('使用済み','Spent');
  if(i===5||i===6||i===9){
    const timer=i===9?s.stopTime:i===5?s.frost:s.sprint;
    value=timer?l('効果中　残り ','Active for ')+seconds(timer):l('効果終了','Expired')
  }
  if(i===0)value=l('累計電力 ','Total energy ')+s.bolts;
  if(i===7)value='+'+s.coins.coin*s.pickups[i]+l(' コイン',' coins');
  if(i===8)value=l('獲得経験値 ','XP gained ')+'+'+Math.floor(s.crystalXP/100);
  let effect=timedEffect(T(pickups[i],2),speed);
  if(i===2&&s.revision<8)effect=l('マップ中のアイテムを回収。','Pull in all drops across the map.');
  if(s.revision<5){
    if(i===3)effect=l('装備を自動強化し、20コインとHP12を獲得。全回収も発動。','Upgrade gear if possible, gain 20 coins, heal 12 HP and vacuum all drops.');
    if(i===7)effect=l('待機画面の強化に使える5コイン。','Earn 5 coins for permanent training.')
  }
  return {name:T(pickups[i]),effect,value,rank:'× '+s.pickups[i]}
}
