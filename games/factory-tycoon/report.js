// The dashboard total and the bars use the same rolling ledger. The newest
// 5-second window is the rightmost. Exact boundaries go to the older bucket.
export function profitBars(s){
 const values=Array(12).fill(0)
 for(const [t,gain] of s.history){
  const age=s.clock-t
  if(age<0||age>60)continue
  values[Math.max(0,11-Math.floor(age/5))]+=gain
 }
 return values
}
export function chartMarkup(tr){
 return '<div id="profitChart"><div class="chartLegend"><b>'+tr('全工場 · 直近60秒','All plants · 60s')+'</b><span>'+tr('黒字','Profit')+'</span><span>'+tr('赤字','Loss')+'</span></div>'+
 '<div class="plot" id="plot" role="group" aria-label="'+tr('5秒ごとの利益','Profit per 5 seconds')+'">'+
 Array.from({length:12},(_,i)=>'<button type="button" data-bar="'+i+'"><i></i></button>').join('')+
 '</div><div class="timeAxis"><span>'+tr('60秒前','60s ago')+'</span><span>'+tr('30秒前','30s ago')+'</span><span>'+tr('今','Now')+'</span></div>'+
 '<div id="bucketValue"></div></div>'
}
export function plotProfit(s,tr,money){
 const host=document.getElementById('plot')
 if(!host)return
 const values=profitBars(s)
 const high=Math.max(0,...values),low=Math.min(0,...values),range=high-low||1
 const origin=100*(-low)/range
 const signed=n=>(n>0?'+':n<0?'−':'')+money(Math.abs(n))
 const detail=i=>{
  const t=i===11?tr('直近5秒','Last 5s'):tr((60-i*5)+'〜'+(55-i*5)+'秒前',(60-i*5)+'–'+(55-i*5)+'s ago')
  return t+'　'+signed(values[i])
 }
 const read=i=>{
  document.getElementById('bucketValue').textContent=detail(i)
  for(const b of host.children)b.setAttribute('aria-pressed',String(+b.dataset.bar===i))
 }
 {
  host.onclick=e=>{
   const b=e.target.closest('[data-bar]')
   if(!b)return
   host.dataset.selected=b.dataset.bar
   read(+b.dataset.bar)
  }
 }
 host.style.setProperty('--zero',origin+'%')
 for(const [i,v] of values.entries()){
  const b=host.children[i],bar=b.firstElementChild,t=detail(i)
  b.title=t;b.setAttribute('aria-label',t)
  bar.style.height=100*Math.abs(v)/range+'%'
  bar.style.bottom=(origin+Math.min(0,v)*100/range)+'%'
  bar.className=v<0?'minus':v?'plus':'zero'
 }
 read(+(host.dataset.selected??11))
}
