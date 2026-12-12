import {edges,roads,point,places} from './network.mjs'
import {tripScores,stopName} from './anticipation.mjs'

const ns='http://www.w3.org/2000/svg'
function svg(tag,attrs){
 const el=document.createElementNS(ns,tag)
 for(const [name,value] of Object.entries(attrs))el.setAttribute(name,value)
 return el
}
const time=t=>Math.floor(t/60)+'m '+Math.floor(t%60)+'s'
export function journey(panel,s,index,select){
 panel.replaceChildren()
 panel.hidden=!s.track?.length
 if(panel.hidden)return
 const stops=s.final?s.route.map(id=>places[id]):[]
 const positions=[...s.track,...stops]
 const xs=positions.map(a=>a.x),zs=positions.map(a=>a.z)
 const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...zs),bottom=Math.max(...zs)
 const scale=Math.min(450/Math.max(80,right-left),170/Math.max(60,bottom-top))
 const xy=a=>[248+(a.x-(left+right)/2)*scale,106+(a.z-(top+bottom)/2)*scale]
 const map=svg('svg',{viewBox:'0 0 496 212',role:'group','aria-label':'Drive route with selectable clips'})
 function line(points,stroke,width){
  map.append(svg('polyline',{points:points.map(p=>xy(p).join(',')).join(' '),fill:'none',stroke,'stroke-width':width,'stroke-linejoin':'round'}))
 }
 for(const road of roads){
  const edge=edges[road.a+road.b]
  line(Array.from({length:81},(_,i)=>point(edge,i*edge.len/80)),'#304f52',3)
 }
 line(s.track,'#70dcc7',3)
 stops.forEach((stop,i)=>{
  const [x,y]=xy(stop)
  const badge=svg('rect',{x:x-5,y:y-5,width:10,height:10,fill:i<s.visits?'#76ebd1':'#102224',stroke:'white'})
  const title=svg('title',{});title.textContent=stopName(s,i);badge.append(title);map.append(badge)
 })
 const used=[]
 s.results.forEach((item,i)=>{
  const t=item.sampleTime??item.cue??item.start
  const f=s.track.find(p=>p.t>=t)||s.track.at(-1)
  const [x,y]=xy(f)
  let cx=x,cy=y
  for(let k=1;k<120&&used.some(([a,b])=>Math.hypot(cx-a,cy-b)<22);k++){
   cx=Math.max(13,Math.min(483,x+13*Math.sqrt(k)*Math.cos(k*2.4)))
   cy=Math.max(13,Math.min(199,y+13*Math.sqrt(k)*Math.sin(k*2.4)))
  }
  used.push([cx,cy])
  const pin=svg('g',{role:'button',tabindex:0,'aria-label':'Clip '+(i+1)+' at '+time(t),'aria-pressed':index===i})
  pin.append(svg('line',{x1:x,y1:y,x2:cx,y2:cy,stroke:'#89a9aa'}))
  pin.append(svg('circle',{cx,cy,r:10,fill:index===i?'#ffc348':item.result==='Review'?'#ff9984':'#d7ede6'}))
  const label=svg('text',{x:cx,y:cy+4,'text-anchor':'middle',fill:'#102428','font-size':11,'font-weight':800})
  label.textContent=i+1;pin.append(label)
  pin.onclick=()=>{select(i);panel.querySelector('[aria-pressed=true]')?.focus({preventScroll:true})}
  pin.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pin.onclick()}}
  map.append(pin)
 })
 const title=document.createElement('strong'),hint=document.createElement('small')
 const e=s.results[index]
 title.textContent='Clip '+(index+1)+'  /  '+time(e.sampleTime??e.cue??e.start)+'  ·  '+edges[e.edge].road.name
 hint.textContent='Choose a numbered clip to review. Coral marks a concern. Gold marks your selection.'
 panel.append(title,map,hint)
 const stats=document.createElement('div');stats.className='tripScores'
 for(const [name,[good,n]] of Object.entries(tripScores(s))){
  const el=document.createElement('span'),value=document.createElement('b')
  value.textContent=Math.round(good*100/n)+'%'
  el.append(name,value);stats.append(el)
 }
 const details=document.createElement('details'),summary=document.createElement('summary')
 summary.textContent='Practice estimates · how they work'
 details.append(summary,'Speed, lane, following and comfort use time within simulation targets. Comfort tracks abrupt acceleration or cornering. Recovery counts contacts followed by three steady seconds within 18 seconds. Junctions use recorded errors. Anticipation counts early lifts or braking before a second movement or projected close approach. Only sampled skills appear.')
 if(stats.children.length)panel.append(stats,details)
}
