import {W,H,clamp,cos,sin,PART_POWER} from './engine.js?v=6';
export const colors=['#53e6ff','#ffde42','#b88dff','#40ffbc','#ffae66','#90faff','#ff7441','#fffbbd','#ffe280','#40ffbc'];
const pal={K:'#0b0b25',d:'#242144',p:'#502762',l:'#8960c0',w:'#fffde5',r:'#ff3956',R:'#a51f52',a:'#fe8d33',y:'#ffca26',Y:'#fff37b',s:'#ffe0ac',b:'#893e2a',h:'#57212a',x:'#43203b',o:'#d16a2c',g:'#7595b7',v:'#a7dbfc',t:'#17ceef',c:'#547bff',n:'#2345b6',m:'#fc64bd',u:'#64fff4',f:'#16bc83',e:'#a0ff58'};
const hero=[
'        KKKKKK      ',
'      KKaayyyaKK    ',
'     KayYyyYyyyaK   ',
'    KaYYyyyYyKKyaK  ',
'    KyyyyaayyKyyyK  ',
'   KgayyyyyyKyyyyaK ',
'   KvKaaaaaooyyyyyKK',
'   KhhKKKKKooooaaaKK',
'  KbhbhhhbbKKKKKKK  ',
'  KhbbhssbbsKsKsK   ',
'   KbsbhsswsKswKK   ',
'  KbhbbsassssssK    ',
'   KhhhKsssrrsK     ',
' rraKKKrrKKKKKrK  Kg',
'  KrraKncaaarrcK KvK',
'      KccKvKnccKKgK ',
'     KdnKKwKnnKddK  ',
'     KggKdyyydKKK   ',
'      KKcnKnncK     ',
'      KdnKKKndK     ',
'      KbhK KbbhK    ',
'      KKKK KKKKK    '];
const foes=[
[' K          K ',' KmK      KmK ',' KRpKKKKKKpRK ','  KpppplpppK  ',' KKpdddKdddKK ',' KddKKKKKKKdK ','KddKKKKKKKKKdK','KKKmKKKKKKmKKK',' KKRrmKKmrrKK ',' KKKRRKKRRKKK ','  KKKKrrKKKK  ','  KdKKKKKKdK  ',' KKKK    KKKK '],
['K            K','KpK   KK   KpK','KmlKKKppKKKlmK',' KppllllpplpK ','  KKdKKKKdKK  ',' KmKmyKKymKmK ',' KKdKrKKrKdKK ','   KKdKKdKK   ','    KpKKpK    ','    KK  KK    '],
['   KKKKKKKK   ',' KKggrrrrggKK ','KggddddddddggK','KgdgpggggpgdgK','KgdgddddddgdgK','KdddKKKKKKdddK','KdgKryrryrKgdK','KdgKKKKKKKKgdK','KdpdggggggdpdK','KdggddddddggdK',' KKKdgddgdKKK ',' KgdKKKKKKdgK ',' KKKK    KKKK '],
['     KKKK     ','    KlmmrK    ','    KpmlpK    ','  KKKppppKKK  ',' KplllmlllpK  ','KplpKKKKKKppK ','KlKKKryyrKKKlK','KpKKKrwwrKKKpK',' KdpKKrrKKpdK ',' KdppppppppdK ',' KdKpKKKKpKdK ',' K KpK  KpK K ','    K    K    '],
[' KKK      KKK ',' KayK    KyaK ',' KroaKKKKaoRK ','  KRaayyaaRK  ',' KrrRrrrrRrrK ','KRoKKKKKKKKoRK','KRRyrKKKKryRRK',' KKrryKKyrrKK ','  KRKKKKKKRK  ','  KrKKyyKKrK  ','   KrrKKrrK   ','    KpKKpK    ','     K  K     '],
['   K     K    ','  KeK   KeK   ','  KffKKKffK   ','  KfeeeeefK   ',' KfeffueeffK  ','KffKKKKKKKffK ','KfKKmyKKymKfK ','KfKKrrKKrrKfK ',' KfdKKKKKdfK  ',' KfffeeefffK  ',' KfKKfffKKfK  ',' KK KKKKK KK  '],
[' K                K ',' KmK            KmK ',' KmRK    KK    KRmK ',' KmrpKKKKrrKKKKprmK ','  KrplpppyyppplprK  ',' KKlplrrrYYrrrlplKK ',' KppprRppyyppRrpppK ',' KpppKKppppppKKpppK ','KplpdKKKKKKKKKKdplpK','KppKKmKKKKKKKKmKKppK','KdKKKrmrKKKKrmrKKKdK','KddKKKryrKKryrKKKddK',' KdKKKKKKKKKKKKKKdK ',' KppdKKKKrrKKKKdppK ',' KpdpKrsrssrsrKpdpK ',' KpKppKrrrrrrKppKpK ','  K KppKKKKKKppK K  ','    KpppKKKKpppK    ','    KpKK    KKpK    ','    KK        KK    ']
];
function sprite(lines,over={}){
 const s=document.createElement('canvas');s.width=Math.max(...lines.map(l=>l.length));s.height=lines.length;
 const c=s.getContext('2d');
 lines.forEach((line,y)=>[...line].forEach((k,x)=>{if(k!==' '){c.fillStyle=over[k]||pal[k];c.fillRect(x,y,1,1)}}));
 return s
}
export const heroes=[{}, {c:'#fd7739',n:'#bb353e',r:'#7fffe6',a:'#ffb02d'}, {c:'#d393ff',n:'#8141ce',r:'#15eaff',a:'#5195e7',y:'#92e4fc',Y:'#fff'}, {c:'#52ffe3',n:'#248594',a:'#95c0dc',y:'#d6f8ff',Y:'#fff',r:'#d974da'}].map(o=>sprite(hero,o));
const monsters=foes.map(l=>sprite(l));
monsters.push(sprite(foes[2],{d:'#492784',g:'#ae7bff',r:'#f9baff'}),sprite(foes[1],{p:'#e79115',l:'#ffec38',r:'#ffffde',m:'#ffee68',R:'#cb5b00'}));
const robot=sprite([
'        KKK        ',
'        KYK        ',
'         K         ',
'     KKKKgKKKK     ',
'    KuwwwwwwwuK    ',
'   KtuuuuuuuuutK   ',
'   KuKKKKKKKKKuK   ',
'   KtKdwwdwwdKtK   ',
'   KcKduuduudKcK   ',
'    KnKKKKKKKnK    ',
' KKK KwwtttwwK KKK ',
'KuwuKtgKyYyKgtKuwuK',
'KtttKtgKYyaKgtKtttK',
'KgnnK cnKKKnc KgnnK',
' KKK  KtttttK  KKK ',
'       KKKKK       ',
'       aYYYa       ',
'        aya        '
]);
export const robotFace=robot.toDataURL();
const finalBoss=sprite(foes[6],{r:'#ff852b',p:'#9c1544',l:'#f23559',m:'#fff4b1',d:'#480a3a',R:'#ff3354',y:'#fff'});
const gems=[['  K  ',' KwuK','KuutK','KttcK',' KnK ','  K  '],[' KKK ','KrrrK','Krw rK'.replace(' ', 'w'),'Kw wwK'.replace(' ', 'w'),'KrrrK',' KKK '],['KK  KK','KvKKvK','KrKKrK','KrKKrK','KrrrrK',' KKKK '],['  KyK  ',' KyYyK ','KyYwYyK','KayYyaK',' KayyK ','  KaK  ']].map(l=>sprite(l));
gems[3]=sprite([' KKKKKKK ','KyyYYYyyK','KyooyyoyK','KaaaaaaaK','KKKKYKKKK','KobKYKboK','KooKKKooK',' KKKKKKK ']);
gems.push(...[
 ['KKKKKKK','KwuuuuK','KtuuctK',' KtcctK',' KtccK ','  KtK  ','   K   '],
 ['  KwK  ',' KuvuK ','Kuvwv uK'.replace(' ',''),' KwwwK ','KuvwvuK',' KuvuK ','  KwK  '],
 ['   KaaK','  KyyK ',' KYYK  ','KwwyyK ',' KKyyK ','  KyK  ','  KK   '],
 ['  KKK  ',' KyYyK ','KywYyaK','KyaaYaK','KyYYyaK',' KyaaK ','  KKK  ']
].map(v=>sprite(v)));
gems.push(sprite([
 '    K    ','   KwK   ','  KwvVK  ',' KwvvVPK ','KwvVVMMPK',
 ' KvVVMlK ','  KVMlK  ','   KPK   ','    K    '
],{V:'#c280ff',M:'#9741e4',P:'#6124ae'}));
const crown=sprite(['K   K   K','Ky KyK yK','KYyYYYyYK',' KaaYaaK ',' KYYYYYK ','  KKKKK  ']);
export function logo(){
 const glyph={
 V:['1100011','1100011','1100011','1100011','1100011','0110110','0011100'],
 O:['0111110','1100011','1100011','1100011','1100011','1100011','0111110'],
 L:['110000','110000','110000','110000','110000','110000','111111'],
 T:['1111111','1111111','0011100','0011100','0011100','0011100','0011100'],
 R:['1111110','1100011','1100011','1111110','1111000','1101100','1100111'],
 U:['1100011','1100011','1100011','1100011','1100011','1100011','0111110'],
 S:['0111111','1100000','1100000','0111110','0000011','0000011','1111110'],
 H:['1100011','1100011','1100011','1111111','1100011','1100011','1100011']};
 let c=document.createElement('canvas');c.width=324;c.height=172;let x=c.getContext('2d');
 x.transform(1,-.035,-.18,1,33,12);
 const paint=(w,left,y,tones)=>{
   const rects=[];for(let l of w){glyph[l].forEach((line,j)=>[...line].forEach((k,i)=>{if(k==='1')rects.push([left+i*9,y+j*10])}));left+=glyph[l][0].length*9+8}
   for(let [off,a,color] of [[7,6,'#080621'],[5,4,'#070824'],[4,2,'#31267a'],[0,4,'#0b0d35'],[2,1,'#1d2a69']]){
    x.fillStyle=color;for(let [p,q] of rects)x.fillRect(p-a,q+off-a,9+a*2,10+a*2)
   }
   for(let [p,q] of rects){x.fillStyle=tones[(q-y)/10];x.fillRect(p,q,10,11)}
   for(let [p,q] of rects)if(!rects.some(([a,b])=>a===p&&b===q-10)){x.fillStyle='#ffffcf';x.fillRect(p,q,9,2)}
 };
 paint('VOLT',9,5,['#fff','#fff','#f3ffff','#ddfcff','#86ebff','#53d5ff','#3797ff']);
 paint('RUSH',1,78,['#fff775','#ffe83e','#ffdd20','#ffd01d','#ffb316','#ff9210','#ff7010']);
 return c.toDataURL()
}
function icon(n){
 const c=document.createElement('canvas');c.width=c.height=24;let v=c.getContext('2d');
 const ink='#070a27',wh='#fff9d2',gold='#ffca28',cyan='#51eafe',base=colors[n%8];
 function box(x,y,w,h,col){v.fillStyle=col;v.fillRect(x,y,w,h)}
 function line(x,y,b,d,s,col){
   const count=Math.max(Math.abs(b-x),Math.abs(d-y),1);
   for(let j=0;j<=count;j++)box(Math.round(x+(b-x)*j/count)-Math.floor(s/2),Math.round(y+(d-y)*j/count)-Math.floor(s/2),s,s,col)
 }
 function disk(x,y,r,color){for(let j=-r;j<=r;j++){let z=Math.round(Math.sqrt(r*r-j*j));box(x-z,y+j,2*z+1,1,color)}}
 function star(x,y,c){line(x-3,y,x+3,y,2,c);line(x,y-3,x,y+3,2,c);box(x-1,y-1,2,2,wh)}
 function bolt(c){for(let [x,y,w] of [[13,2,6],[11,4,7],[9,6,7],[7,8,7],[5,10,14],[4,12,14],[10,14,6],[9,16,5],[8,18,4],[7,20,3]])box(x,y,w,2,c);line(14,3,8,10,1,wh)}
 switch(n){
 case 0:case 17:case 18:bolt(n===0?cyan:n===17?gold:'#ff4856');break;
 case 1:case 3:case 10:case 22:
 for(let j=0;j<2;j++){disk(12,12,10-j*5,base);disk(12,12,8-j*5,ink)}
 if(n===1){for(let [x,y] of [[5,5],[20,8],[11,21]]){disk(x,y,3,gold);disk(x-1,y-1,1,wh)}}
 if(n===10)star(12,12,wh);if(n===22){line(12,6,12,12,2,wh);line(12,12,16,14,2,wh)}break;
 case 2:for(let i=0;i<3;i++){let y=i===1?6:17,x=4+8*i;if(i!==2)line(x,y,x+8,23-y,2,'#da90ff');disk(x,y,4,base);disk(x,y,2,wh)}break;
 case 4:box(4,7,16,11,'#7497d9');box(6,5,12,13,wh);box(6,9,12,6,ink);box(8,11,8,2,cyan);box(1,6,3,7,gold);box(20,6,3,7,gold);box(10,18,4,4,base);break;
 case 5:for(let j=0;j<6;j++){let a=Math.round(j*256/6),x=12+Math.round(cos(a)*9),y=12+Math.round(sin(a)*9);line(12,12,x,y,2,cyan);disk(x,y,2,wh)}disk(12,12,3,wh);break;
 case 6:case 7:case 16:disk(10,14,8,base);disk(10,14,5,wh);for(let i=0;i<3;i++)line(6+i*5,10+i*3,10+i*5,2+i*3,3,base);star(9,14,gold);break;
 case 8:case 9:case 11:for(let j=0;j<2;j++){let y=6+9*j;line(4,y+4,11,y-1,4,n===8?'#ff7b68':n===9?gold:cyan);line(11,y-1,19,y+4,4,n===8?'#ff7b68':n===9?gold:cyan);box(10,y-2,4,2,wh)}break;
 case 12:case 19:case 21:case 23:
 disk(7,9,5,'#ff486c');disk(16,9,5,'#ff486c');for(let j=0;j<11;j++)box(2+j,10+j,20-j*2,1,'#ff486c');
 if(n!==12)star(12,11,wh);box(5,6,3,2,wh);break;
 case 13:for(let i=0;i<10;i++)box(3+i,4,18-i*2,11+Math.floor(i*.82),i===0?wh:'#549bff');star(12,11,wh);break;
 case 14:line(6,9,6,16,6,'#ff5b65');line(18,9,18,16,6,'#ff5b65');box(6,15,12,6,'#ff5b65');box(3,3,6,5,wh);box(15,3,6,5,wh);break;
 case 15:box(4,6,16,14,'#2fcb80');box(6,4,12,18,'#2fcb80');star(12,13,wh);break;
 case 32:case 33:case 34:case 35:case 36:case 37:case 38:case 39:case 40:case 41:{
   const cc=['#5edaff','#60ffc7','#ff6d73','#ffc03a','#ffe863','#a7eeff','#ff95ec','#ff884a','#ffd42e','#ab8cff'][n-32];
   for(let j=0;j<4;j++){box(5+j*4,1,2,22,cc);box(1,5+j*4,22,2,cc)}
   box(3,3,18,18,cc);box(5,5,14,14,ink);
   const mark=['M','X','O','!','II','*','+','S','$','R'][n-32];
   v.font='bold 14px monospace';v.textAlign='center';v.fillStyle=wh;v.fillText(mark,12,17);break
 }
 case 42:box(5,5,14,14,'#38ce9e');for(let i=1;i<=4;i++){box(i*4,2,2,19,gold);box(2,i*4,19,2,gold)}box(7,7,10,10,ink);star(12,12,cyan);break;
 case 43:box(1,10,22,4,wh);box(5,5,14,14,'#8296d2');for(let i=0;i<3;i++)box(6+4*i,6,2,12,cyan);box(16,8,3,8,gold);break;
 case 44:disk(12,12,10,'#1663a3');disk(12,12,8,cyan);disk(12,12,6,ink);star(12,12,wh);break;
 case 45:for(let i=0;i<4;i++){const a=i*64;disk(12+cos(a)*6,12+sin(a)*6,4,'#71c0ff')}disk(12,12,4,wh);disk(12,12,2,ink);break;
 case 46:line(5,20,12,13,7,gold);line(12,13,7,5,4,wh);line(12,13,20,8,4,wh);disk(12,13,4,'#7092ef');star(12,13,cyan);break;
 case 27:box(6,4,12,10,gold);box(8,13,8,3,gold);box(10,14,4,6,gold);box(5,19,14,3,gold);box(8,5,2,6,wh);for(let x of [1,18]){box(x,6,5,7,gold);box(x+1,8,4,3,ink)}break;
 case 28:box(4,3,16,17,'#607acc');box(6,5,15,16,wh);box(5,4,14,15,'#47d9fe');box(8,5,1,14,ink);star(14,11,wh);break;
 case 29:disk(12,12,10,'#cb9aff');disk(12,12,8,'#483388');box(8,6,8,3,wh);box(14,8,3,4,wh);box(11,11,4,3,wh);box(11,16,3,2,wh);break;
 case 30:box(3,5,18,16,'#fff0cf');box(3,5,18,5,'#ff535b');box(6,2,3,5,wh);box(15,2,3,5,wh);star(12,15,'#2d59d9');break;
 case 31:box(4,10,16,11,'#788db5');box(7,3,10,8,'#adbedf');box(9,5,6,5,ink);box(11,13,3,5,ink);break;
 default:disk(12,12,9,'#f78c18');disk(12,11,8,gold);disk(12,11,5,'#dc6c10');star(12,11,wh)
 }
 return c.toDataURL()
}
export const icons=Array.from({length:47},(_,i)=>icon(i));
export const gearIcon=i=>i<24?i:i<34?i+8:25;
export const faces=heroes.map(h=>h.toDataURL());
export const enemies=monsters.map(h=>h.toDataURL());
export const pickup=gems.map(h=>h.toDataURL());
export function arenaFloor(theme){
 const map=document.createElement('canvas');map.width=W+360;map.height=H+360;
 const c=map.getContext('2d');c.translate(180,180);
 const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 rect(-180,-180,W+360,H+360,'#060b1e');
 for(let i=-170;i<W+180;i+=55)for(let j=-170;j<H+180;j+=55){
  rect(i,j,51,51,'#111632');rect(i+2,j+3,47,45,'#0c1026');
  for(let k=0;k<6;k++)rect(i+3,j+7+k*7,45,2,'#182043')
 }
 for(let x=-80;x<W+150;x+=72)for(let y of [-68,H+24]){
  rect(x,y,68,44,'#343d60');rect(x+2,y+4,64,38,'#232540');rect(x+9,y+8,40,24,'#0b102b');
  for(let j=0;j<4;j++)rect(x+12,y+11+j*5,34,2,'#25294d');rect(x+54,y+10,6,7,'#c3466d');rect(x+54,y+23,6,5,'#33aeae')
 }
 for(let i=0;i<H;i+=80)for(let x of [-65,W+22]){
  rect(x,i,42,78,'#111736');for(let j=0;j<2;j++){rect(x+3+j*21,i,15,78,'#37416b');rect(x+5+j*21,i,4,78,'#4a5378')}
  rect(x-2,i+8,44,16,'#202b50');rect(x-2,i+9,44,4,'#404a6a')
 }
 const hues=[['#192448','#1d2a51','#2a375e'],['#261f49','#29254f','#383363'],['#132d43','#193448','#214558']][theme];
 rect(-17,-17,W+34,H+34,'#10152b');
 for(let i=-4;i<W;i+=28)for(let j=0;j<14;j+=2){rect(i+12-j,-14+j,13,2,'#c89036');rect(i+12-j,H+j,13,2,'#c89036')}
 for(let i=0;i<H;i+=26)for(let j=0;j<14;j+=2){rect(-14+j,i+j,2,13,'#c89036');rect(W+j,i+j,2,13,'#c89036')}
 c.save();c.beginPath();c.rect(0,0,W,H);c.clip();rect(0,0,W,H,'#141c39');
 for(let x=0;x<W;x+=80)for(let y=0;y<H;y+=74){
  rect(x+2,y+2,78,72,hues[(x+y)%3?0:1]);rect(x+2,y+2,77,2,hues[2]);
  for(let i of [6,72])for(let j of [7,66])rect(x+i,y+j,3,3,'#111b38');
  if((x/80*17+y/74*11)%9===0)for(let i=0;i<4;i++)rect(x+21,y+23+i*7,37,4,'#111835');
  if((x+y)%7===0)rect(x+11,y+16,10,2,hues[2])
 }
 c.globalAlpha=.23;
 for(let i=0;i<2;i++){c.strokeStyle='#82a4dd';c.lineWidth=i?2:5;c.beginPath();c.arc(W/2,H/2,i?95:110,0,Math.PI*2);c.stroke()}
 c.fillStyle='#7f99c7';c.beginPath();for(let [x,y] of [[10,-70],[-42,12],[-5,12],[-18,71],[45,-12],[10,-12],[42,-70]])c.lineTo(W/2+x,H/2+y);c.fill();
 c.restore();return map
}
const parts=icons.slice(42).map(src=>{const img=new Image();img.src=src;return img});
const palettes=[
 ['#192448','#3a5180','#79b9ff'],['#1e2443','#514264','#ffb045'],
 ['#132e43','#24516a','#44e0ce'],['#14294a','#284b76','#74dfff'],['#241f46','#50406e','#e69dff']
];
const tiles=palettes.map(([dark,edge,neon],id)=>{
  const tile=document.createElement('canvas');tile.width=560;tile.height=370;
  const g=tile.getContext('2d'),box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  box(0,0,560,370,'#0c172f');
  for(let i=0;i<7;i++)for(let j=0;j<5;j++){
    const x=i*80,y=j*74;
    box(x+2,y+2,78,72,dark);box(x+2,y+2,78,2,edge);
    for(const a of [6,72])for(const b of [7,66])box(x+a,y+b,3,3,'#0a1932');
    if((i*13+j*11)%8===0)for(let z=0;z<4;z++)box(x+20,y+22+z*8,40,4,'#0d1a35');
  }
  g.globalAlpha=.45;
  if(id===3){g.translate(560,0);g.rotate(Math.PI/2)}
  for(const y of [14,22,28])box(0,y,id===3?370:560,3,edge);
  box(40,20,50,5,neon);box(236,20,24,5,neon);
  if(id===1||id===3||id===4)for(let j=0;j<3;j++)for(let i=0;i<9;i++){
    const x=90+j*18+2*i;
    box(x,158+i*3,8,3,edge);box(x,206-i*3,8,3,edge)
  }
  if(id===2)for(let i=0;i<4;i++){
    box(196+i*48,212,28,4,edge);box(220,220+i*18,4,11,edge)
  }
  return tile
});
export const mapPreviews=palettes.map(([dark,edge,neon],id)=>{
  const el=document.createElement('canvas');el.width=92;el.height=46;
  const c=el.getContext('2d'),b=(x,y,w,h,t)=>{c.fillStyle=t;c.fillRect(x,y,w,h)};
  b(0,0,92,46,'#081328');
  const a=id===3?30:id===0?12:0,d=id===1||id===4?10:id===0?4:0;
  b(a,d,92-2*a,46-2*d,dark);
  for(let x=a;x<92-a;x+=9)for(let y=d;y<46-d;y+=9)b(x,y,2,2,edge);
  for(let j=0;j<2;j++){
    if(id!==3)b(a,j?45-d:d,92-2*a,1,neon);
    if(id===0||id===3)b(j?91-a:a,d,1,46-2*d,neon);
    if(id===2)for(let i=0;i<4;i++){b(i*22+6,6+j*24,12,8,edge);b(i*22+6,6+j*24,12,2,neon)}
    if(id===3)b(30+17*j,9+j*22,14,6,edge);
    if(id===4){b(16+53*j,11,7,15,edge);b(31+23*j,22,6,13,edge)}
  }
  if(id===1)for(let x=5;x<86;x+=16)for(let y=-4;y<=4;y++)b(x-Math.abs(y),23+y,3,neon);
  b(42,19,9,9,'#061434');b(44,21,5,5,'#ffe462');b(45,22,2,2,'#fff');
  return el.toDataURL()
});
// Outer ring = actual damage radius. Keep the stride visible over bright floors.
function paintTrail(c,trails,t,reduce,evolved){
  if(!trails.length)return;
  c.save();
  // Paint all the pools first so overlapping pools never erase the treads.
  const visible=trails.filter(({x,y},i)=>!trails.some((o,j)=>j>i&&(o.x-x)**2+(o.y-y)**2<12**2));
  for(const {x,y,r,ttl} of visible){
    c.globalAlpha=Math.min(1,ttl/18);
    const glow=c.createRadialGradient(x,y,1,x,y,r);
    glow.addColorStop(0,evolved?'#ffffafee':'#fff46ed9');
    glow.addColorStop(.42,'#ff9a16b8');glow.addColorStop(.84,'#fb5a0988');glow.addColorStop(1,'#dc481b4c');
    c.fillStyle=glow;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
    c.lineWidth=evolved?2.4:2;c.strokeStyle=evolved?'#fff9abcd':'#ffb927';c.stroke();
  }
  for(const {x,y,r,heading,born,ttl} of visible){
    const fade=Math.min(1,ttl/18),age=t-born;
    c.globalAlpha=fade;
    c.save();c.translate(x,y);c.rotate(heading*Math.PI/128+Math.PI/2);
    const step=born%2?4:-4;
    c.fillStyle='#873617';c.fillRect(step-6,-11,12,12);c.fillRect(step-5,3,10,8);
    c.fillStyle='#ffffc5';c.fillRect(step-4,-10,8,9);c.fillRect(step-3,4,6,5);
    c.fillStyle='#ffa829';c.fillRect(step-4,-5,8,2);c.restore();
    if(!reduce)for(let j=0;j<7;j++){
      const a=born*23+j*37,phase=(age*1.25+j*7)%26;
      const px=Math.round(x+cos(a)*r*.64),py=Math.round(y+sin(a)*r*.58-phase);
      c.globalAlpha=fade*(1-phase/28);c.fillStyle='#ff6b0c';c.fillRect(px-1,py,6,9);
      c.fillStyle=evolved?'#fff':'#ffed58';c.fillRect(px,py-3,4,8)
    }
  }
  c.restore()
}

function drawWorld(c,m,cx,cy,vw,vh,t){
  const x0=cx-vw/2-40,y0=cy-vh/2-40,x1=cx+vw/2+40,y1=cy+vh/2+40;
  const [,edge,accent]=palettes[m.id];
  function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  c.save();c.beginPath();c.rect(Math.max(m.left,x0),m.top,Math.min(m.right,x1)-Math.max(m.left,x0),m.height);c.clip();
  for(let x=Math.floor(x0/560)*560;x<x1;x+=560)for(let y=Math.floor(y0/370)*370;y<y1;y+=370)c.drawImage(tiles[m.id],x,y);
  c.restore();
  function rail(start,end,y,flip){
    if(flip){if(y<x0-60||y>x1+60)return;c.save();c.transform(0,1,1,0,0,0)}
    else if(y<y0-60||y>y1+60)return;
    const a=Math.floor(start/60)*60;
    box(a,y-8,end-a+60,16,'#080e20');
    for(let i=a;i<=end;i+=60){
      box(i,y-6,56,12,edge);box(i+3,y-5,20,4,accent);box(i+36,y-1,10,4,'#0b1533')
    }
    if(flip)c.restore()
  }
  rail(x0,x1,m.top-3);rail(x0,x1,m.bottom+3);rail(y0,y1,m.left-3,true);rail(y0,y1,m.right+3,true);
  for(const b of m.blocks){
    if(b.right<x0||b.x>x1||b.bottom<y0||b.y>y1)continue;
    const {x,y,w,h}=b;
    box(x+5,y+9,w,h,'#050a1990');box(x,y,w,h,'#060e22');
    box(x+3,y+3,w-6,h-6,edge);box(x+5,y+5,w-10,4,'#7790ae');
    box(x+8,y+12,w-16,h-34,'#11203c');
    if(b.type===2){
      for(let j=15;j<w-16;j+=25){box(x+j,y+15,17,h-40,edge);box(x+j+3,y+15,4,h-40,'#6786a8')}
      box(x+6,y+h/2-10,w-12,12,'#0d1935')
    }else{
      for(let j=16;j<h-27;j+=28){
        box(x+12,y+j,w-24,23,edge);
        for(let a=19;a<w-31;a+=21)box(x+a,y+j+4,14,14,'#15243d');
        box(x+19,y+j+4,9,5,(t%68<52)?accent:'#7695a8')
      }
    }
    for(let j=8;j<w-15;j+=20)for(let i=0;i<5;i++)box(x+j+8-2*i,y+h-18+i*2,10,2,'#edb648')
  }
}

export class Painter{
 constructor(el){this.cv=el;this.c=el.getContext('2d');this.reset()}
 reset(){this.fx=[];this.burst=0;this.red=0;this.flash=0;this.traces=[];this.last=0}
 snapshot(s,move){
   for(const a of [s.p,s.helper,...s.enemies,...s.hazards,...s.drops]){
     a.oldX=a.x;a.oldY=a.y
   }
   if(move&&s.ticks%2===0){
     this.traces.push({x:s.p.x-s.p.face*8,y:s.p.y,t:8,c:s.boost?'#ffdb36':'#74edff'});
   }
 }
 burstAt(x,y,boss=false,charged=false){
   const active=this.fx.length,count=boss?40:active>180?0:active>115?3:charged?4:7;
   if(boss){this.burst=10;this.flash=4}
   this.fx.push({type:'pop',x,y,t:7,size:boss?75:23,c:boss?'#f94772':charged?'#ffcc26':'#a182ff'});
   for(let j=0;j<count;j++){
    const a=Math.random()*6.283,v=(1+Math.random()*4.5)*(boss?2:1);
    this.fx.push({type:'dust',x,y,v:Math.cos(a)*v,w:Math.sin(a)*v,t:6+(Math.random()*7|0),c:charged?j%2?'#ffb21f':'#fffaaf':j%2?'#ff78c4':'#79e9ff'})
   }
 }
 event(name,a,b,col,crit){
   const f=this.fx;
   if(name==='hit'&&f.length<130&&(crit||f.length<50))f.push({type:'text',x:a.x,y:a.y-15,t:15,d:b,c:crit?'#ffdf54':'#edf6ff',big:crit});
   if(name==='kill')this.burstAt(a.x,a.y,a.type===6,!!b);
   // Keep each KO visible without multiplying dust and damage labels.
   if(name==='swarmKO'&&f.length<90)f.push({type:'pop',x:a.x,y:a.y,t:7,size:a.special?23:14,c:a.special?'#e2aeff':b?'#ffd954':'#75f7ff'});
   if(name==='ring'||name==='zap')f.push({...a,type:name,t:name==='zap'?5:10});
   if(name==='hurt'){this.burst=6;this.red=12}
   if(name==='heal'&&a>0&&b)f.push({type:'text',x:b.x+18,y:b.y-35,t:20,d:'+'+a,c:'#6bffb0',big:true});
 }
 update(){
  if(this.flash)this.flash--;this.traces=this.traces.filter(a=>--a.t>0);if(this.burst>0)this.burst--;if(this.red>0)this.red--;
  for(let i=this.fx.length-1;i>=0;i--){let a=this.fx[i];if(--a.t<=0){this.fx.splice(i,1);continue}
    if(a.type==='dust'){a.x+=a.v;a.y+=a.w}
    if(a.type==='text')a.y-=1.25
  }
 }
 draw(s,stick,move,reduce,alpha=1){
  const mix=(e,key,k)=>e[k]===undefined?e[key]:e[k]+(e[key]-e[k])*alpha;
  const xx=e=>mix(e,'x','oldX'),yy=e=>mix(e,'y','oldY');
  const el=this.cv,c=this.c,w=el.clientWidth,h=el.clientHeight,p={...s.p,x:xx(s.p),y:yy(s.p)},t=s.ticks+alpha;
  if(!w||!h)return;
  const px=Math.min(devicePixelRatio,1.6,Math.max(1,Math.sqrt(2200000/(w*h))));
  if(el.width!==Math.round(w*px)||el.height!==Math.round(h*px)){el.width=Math.round(w*px);el.height=Math.round(h*px)}
  c.setTransform(px,0,0,px,0,0);c.imageSmoothingEnabled=false;c.fillStyle='#090e23';c.fillRect(0,0,w,h);
  const zoom=Math.min(Math.max(w/1230,h/835),Math.min(w/515,h/436));
  const vw=w/zoom,vh=h/zoom;
  const cam=(x,m,l,margin)=>l>m+margin*2?m/2:clamp(x,l/2-margin,m-l/2+margin);
  const m=s.world;
  const cx=Number.isFinite(m.width)?m.left+cam(p.x-m.left,m.width,vw,55):p.x;
  const cy=m.top+cam(p.y-m.top,m.height,vh,Math.max(98,85/zoom));
  const shake=()=>reduce?0:(Math.random()-.5)*this.burst;
  c.save();c.translate(w/2+shake(),h/2+shake()+5);c.scale(zoom,zoom);c.translate(-cx,-cy);
  const theme=s.wave<=3?0:s.wave<=6?1:2;
  if(!s.map&&s.revision===2){
    if(this.theme!==theme){this.floor=arenaFloor(theme);this.theme=theme}
    c.drawImage(this.floor,-180,-180)
  }else{
    drawWorld(c,m,cx,cy,vw,vh,t);
    if(!s.map){
      if(this.theme!==theme){this.floor=arenaFloor(theme);this.theme=theme}
      c.drawImage(this.floor,180,180,W,H,0,0,W,H)
    }
  }
  function box(x,y,b,d,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),b,d)}
  function circle(x,y,r,color,l=0){c.beginPath();c.arc(x,y,r,0,Math.PI*2);if(l){c.strokeStyle=color;c.lineWidth=l;c.stroke()}else{c.fillStyle=color;c.fill()}}
  function line(x,y,a,b,col,d=2){c.strokeStyle=col;c.lineWidth=d;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()}
  function image(img,x,y,k,flip=false){
   const a=Math.round(img.width*k),b=Math.round(img.height*k);
   if(flip){c.save();c.translate(Math.round(x),Math.round(y));c.scale(-1,1);c.drawImage(img,-Math.floor(a/2),-Math.floor(b/2),a,b);c.restore()}
   else c.drawImage(img,Math.round(x-a/2),Math.round(y-b/2),a,b)
  }
  function shadow(x,y,r){c.fillStyle='#08091b96';c.beginPath();c.ellipse(x,y,r,r*.39,0,0,7);c.fill()}
  if(!s.part){
    const {x,y}=m.bot,lit=s.bolts>=PART_POWER,co=lit?'#74fff1':'#b9c8ff';
    circle(x,y,38,'#081433cc');circle(x,y,40+3*sin(t*3),co,2);
    image(parts[s.map],x,y+sin(t*3)*4,2.1);
    box(x-29,y+30,58,6,'#041229');box(x-28,y+31,56*Math.min(s.bolts/PART_POWER,1),4,co);
    c.font='bold 17px monospace';c.textAlign='center';c.fillStyle=co;c.fillText(lit?'GET!':s.bolts+'/'+PART_POWER,x,y-47)
  }
  paintTrail(c,s.trails,t,reduce,s.evolved(6));
  for(const q of s.gates){
    if(q.ring&&!q.special){
      box(q.x-3,q.y-3,6,6,'#210e2c');box(q.x-2,q.y-2,4,4,q.ttl<=6?'#ffdca0':'#fd849f');continue
    }
    const radius=q.type===6?36:q.special===1?23:13,edge=radius+(reduce?0:q.ttl*.25);
    const tint=q.special===2?'#ffd75c':q.special===1?'#dbafff':'#ee88e8aa';
    for(const sign of [-1,1]){
      const x=q.x+sign*edge;
      line(x-sign*6,q.y-6,x,q.y,tint,2.5);line(x,q.y,x-sign*6,q.y+6,tint,2.5)
    }
    box(q.x-2,q.y-2,4,4,tint)
  }
  for(const q of s.drops){
    const x=xx(q),y=yy(q)+sin(t*5+q.x)*2;
    if(Math.abs(x-cx)>vw/2+25||Math.abs(y-cy)>vh/2+25)continue;
    if(q.fly)line(x,y,q.x+(q.oldX-q.x||0)*1.6,q.y+(q.oldY-q.y||0)*1.6,'#4affeb88',3);
    if(q.kind===8){
      circle(x,y,16,'#ac55ff55');image(gems[8],x,y,3.15);continue
    }
    if(q.kind||s.drops.length<120)circle(x,y,q.kind?15:9,q.kind?'#ffc64e44':'#44eeee20');
    image(gems[q.kind],x,y,q.kind?3.7:q.value>=5?4:2.65);
  }
  for(const enemy of s.enemies){
    const ex=xx(enemy),ey=yy(enemy);
    if(Math.abs(ex-cx)>vw/2+58||Math.abs(ey-cy)>vh/2+60)continue;
    const e=enemy;
    if(Math.abs(e.x-cx)>vw/2+50||Math.abs(e.y-cy)>vh/2+58)continue;
    if(e.delay<=19&&(e.type===4||e.type===6))line(e.x,e.y,e.x+e.dx*202,e.y+e.dy*202,'#ff425b9c',7);
    if(e.type===3&&e.delay<20)circle(e.x,e.y,18,'#f775ac',2);
    const boss=e.type===6;
    const crowd=s.siege&&(e.special===1||s.revision>=6&&!boss);
    if(e.special&&!crowd)circle(ex,ey,e.r+8,e.special===1?'#d28dff':'#ffe539',3);
    if(!crowd&&(e.slow||s.frost&&!boss))circle(e.x,e.y,e.r+5,'#7cecff99',3);
    const bob=sin(t*6+e.phase)*3;
    shadow(ex,ey+e.r,e.r);
    if(boss){circle(ex,ey,50+sin(t*4)*5,'#ff446d52',3);circle(ex,ey,44,'#d7145544')}
    if(e.hit>1)c.globalAlpha=.78;
    image(boss&&s.wave===10?finalBoss:monsters[e.special?6+e.special:e.type],ex,ey+bob-3,e.special===1?4.1:[2.55,2.15,3.15,2.7,2.8,2.35,4.5][e.type]*(e.hit>1?1.13:1),e.x>p.x);
    c.globalAlpha=1;
    if(e.hit>1)box(e.x-4,e.y-5,9,9,'#fff4bf');
    if(e.captain)image(crown,ex,ey-e.r-16,2.8);
    if(!boss&&!crowd&&e.hp<e.max&&e.max>=36){box(e.x-13,e.y-e.r-10,26,4,'#140e30');box(e.x-12,e.y-e.r-9,24*e.hp/e.max,2,'#ff6b91')}
  }
  for(const a of this.fx){
    if(a.type==='pop'&&a.t>2){
      const r=a.size*(8-a.t)/5;
      c.globalAlpha=a.t/7;
      circle(a.x,a.y,r,a.c,2);
      if(!reduce){box(a.x-r,a.y-1,2*r,3,'#fff294');box(a.x-1,a.y-r,3,2*r,'#fff');circle(a.x,a.y,r*.4,'#fff6cb')}
      c.globalAlpha=1
    }
    if(a.type==='ring'){const color=colors[a.k];c.globalAlpha=a.t/10;circle(a.x,a.y,a.r,color+'27');circle(a.x,a.y,a.r*(1-a.t*.045),color,3);c.globalAlpha=1}
    if(a.type==='zap'){
      const dx=a.x2-a.x,dy=a.y2-a.y;const color=colors[a.k];
      c.globalAlpha=a.t*.18;c.beginPath();c.moveTo(a.x,a.y);
      for(let i=1;i<7;i++)c.lineTo(a.x+dx*i/7+sin(i*43+t*9)*11,a.y+dy*i/7+cos(i*53+t*12)*10);
      c.lineTo(a.x2,a.y2);c.lineWidth=7;c.strokeStyle=color;c.stroke();c.lineWidth=2.5;c.strokeStyle='#f0ffff';c.stroke();c.globalAlpha=1
    }
    if(a.type==='dust'&&!reduce){line(a.x-a.v*2,a.y-a.w*2,a.x,a.y,a.c,a.t>6?4:2);box(a.x,a.y,3,3,'#fffde8')}
  }
  if(!reduce)for(const a of this.traces){
   c.globalAlpha=.055*a.t;
   line(a.x,a.y+7,a.x-p.face*16,a.y+8,a.c,4);
   box(a.x,a.y+20,4,3,'#a1b7fb')
  }
  c.globalAlpha=1;
  // Keep the pilot and incoming shots above floating damage numbers.
  for(let a of this.fx)if(a.type==='text'){
    c.globalAlpha=Math.min(1,a.t/6);c.textAlign='center';c.lineWidth=3;c.font='900 '+(a.big?20:15)+'px monospace';c.strokeStyle='#120f27';c.strokeText(a.d,a.x,a.y);c.fillStyle=a.c;c.fillText(a.d,a.x,a.y);c.globalAlpha=1
  }
  if(s.base.bot){
    const bx=xx(s.helper),by=yy(s.helper),level=s.base.botLevel??1;
    if(level>=5)circle(bx,by,23,level===10?'#ffe968':'#62ecef',2);
    image(robot,bx,by,2.1)
  }
  if(s.shield)circle(p.x,p.y,42,'#5deeff',3);
  if(s.boost)circle(p.x,p.y,35,'#ffcd42',2);
  if(s.gear[4]){let x=p.x+cos(t*2)*49,y=p.y+sin(t*2)*49;box(x-12,y-9,24,17,'#ffc657');box(x-8,y-6,16,9,'#13377a');box(x-5,y-4,10,5,'#98fff1');box(x-3,y+8,6,6,'#ff5b34')}
  for(const o of s.orbs){circle(o.x,o.y,17,'#fff05444');circle(o.x,o.y,12,'#f59f25');circle(o.x,o.y,8,'#fff35b');circle(o.x,o.y,5,'#fff')}
  const bob=move?Math.abs(sin(t*15))*6:sin(t*4)*1.6;
  if(move){const leg=sin(t*15)*7;box(p.x-11+leg,p.y+14,10,9,'#1e1632');box(p.x+4-leg,p.y+14,10,9,'#301130')}
  shadow(p.x,p.y+21,23);circle(p.x,p.y+16,19,'#51f9ff99',2);
  if(p.blink>0&&t%4<2)c.globalAlpha=.65;
  image(heroes[s.kit],p.x,p.y-bob-6,2.55,p.face===-1);c.globalAlpha=1;
  box(p.x-21,p.y+28,42,7,'#080b25');box(p.x-19,p.y+30,38*s.hp/s.maxHP,3,s.hp/s.maxHP>.3?'#40ffa4':'#ff455e');
  for(const d of s.hazards){
    if(d.wait){if(d.r===10){line(d.x,d.y,d.x+d.dx*130,d.y+d.dy*130,'#ff58744d',3);circle(d.x,d.y,13,'#ff8958',3)}else circle(d.x+d.dx*5,d.y+d.dy*5,5,'#fe6e8973');continue}
    const x=xx(d),y=yy(d);
    line(x-d.dx*3,y-d.dy*3,x,y,'#ff406988',7);
    circle(x,y,d.r+3,'#760639');circle(x,y,d.r,'#ff3952');circle(x,y,d.r*.55,'#fffbb2')
  }
  c.restore();
  if(!reduce&&this.flash){box(0,0,w,h,'rgba(255,239,106,'+this.flash*.043+')')}
  if(!reduce&&this.red>0){c.strokeStyle='rgba(255,33,65,'+this.red/18+')';c.lineWidth=16;c.strokeRect(0,0,w,h)}
  let boss=s.enemies.find(e=>e.type===6);
  if(boss){
    const x=(boss.x-cx)*zoom+w/2,y=(boss.y-cy)*zoom+h/2;
    if(x<18||x>w-18||y<70||y>h-28){
      c.save();c.translate(clamp(x,24,w-24),clamp(y,85,h-32));c.rotate(Math.atan2(y-h/2,x-w/2));c.fillStyle='#ff387a';c.beginPath();c.moveTo(14,0);c.lineTo(-9,-10);c.lineTo(-9,10);c.fill();c.restore()
    }
  }
  if(!this.radarOpen&&!s.part&&s.bolts>=PART_POWER){
    const x=(m.bot.x-cx)*zoom+w/2,y=(m.bot.y-cy)*zoom+h/2;
    if(x<24||x>w-24||y<85||y>h-48){
      const a=clamp(x,26,w-26),b=clamp(y,95,h-72);
      circle(a,b,16,'#0d1e3d');circle(a,b,16,'#54fff3',2);
      c.save();c.translate(a,b);c.rotate(Math.atan2(y-b,x-a));c.fillStyle='#77fff4';
      c.beginPath();c.moveTo(10,0);c.lineTo(-6,-8);c.lineTo(-3,0);c.lineTo(-6,8);c.fill();c.restore()
    }
  }
  if(stick){
    const {x,y,u,v}=stick;circle(x,y,49,'#0b122b77');circle(x,y,49,'#d1f4ffbb',2);
    const f= Math.max(1,Math.hypot(u,v)/43);circle(x+u/f,y+v/f,19,'#ffffffad')
  }
 }
}
