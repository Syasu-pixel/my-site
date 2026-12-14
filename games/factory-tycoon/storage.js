// Old and small saves remain plain JSON. Encode large floors into UTF-16 codes
// so that each of the three slots can keep a second recovery snapshot.
;(()=>{
 const prefix='~FT4~',limit=55296
 function encode(value){
  const text=JSON.stringify(value)
  if(text.length<75000||/[^\x00-\xff]/.test(text))return text
  const map=new Map(),out=[]
  let code=text.charCodeAt(0),next=256
  for(let i=1;i<text.length;i++){
   const b=text.charCodeAt(i),key=code*256+b,ref=map.get(key)
   if(ref!==undefined){code=ref;continue}
   out.push(String.fromCharCode(code))
   if(next<limit)map.set(key,next++)
   code=b
  }
  out.push(String.fromCharCode(code))
  return prefix+out.join('')
 }
 function decode(raw){
  if(!raw||!raw.startsWith(prefix))return JSON.parse(raw)
  const map=Array.from({length:256},(_,i)=>String.fromCharCode(i))
  let prev=raw[prefix.length]
  const out=[prev]
  for(let i=prefix.length+1;i<raw.length;i++){
   const code=raw.charCodeAt(i),word=code===map.length?prev+prev[0]:map[code]
   if(!word)throw Error('Damaged save')
   out.push(word)
   if(map.length<limit)map.push(prev+word[0])
   prev=word
  }
  return JSON.parse(out.join(''))
 }
 function read(key){try{return decode(localStorage.getItem(key))}catch{return null}}
 globalThis.factoryStorage={encode,decode,read}
})()
