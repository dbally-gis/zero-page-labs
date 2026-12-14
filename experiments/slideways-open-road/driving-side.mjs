// Physics, recordings and lesson scoring use the original county coordinates.
// Reflect at the boundary so the same encounter can be replayed on either side.
const key='open-road.driving-side'
export function preference(query,storage){
 const choice=new URLSearchParams(query).get('side')
 if(choice==='uk'||choice==='us')return choice
 try{return storage()?.getItem(key)==='uk'?'uk':'us'}catch{return 'us'}
}
export const uk=typeof location!=='undefined'&&preference(location.search,()=>localStorage)==='uk'
export const axis=uk?-1:1
const opposites={left:'right',right:'left',Left:'Right',Right:'Left',LEFT:'RIGHT',RIGHT:'LEFT','→':'←','←':'→','◀':'▶','▶':'◀','↗':'↖','↖':'↗','›':'‹','‹':'›'}
export function direction(value,reflect=uk){
 if(!reflect||typeof value!=='string')return value
 return value.replace(/\b(?:left|right)\b|[→←◀▶↗↖›‹]/gi,(word,index,s)=>{
  // Remaining time, supplies and paired control legends aren't directions.
  if(word==='right'&&/^ (now|away|here)\b/.test(s.slice(index+5)))return word
  if(word==='left'&&/\b(?:seconds?|minutes?|coffee|targets?|time|you|space|fuel|miles?|\d+s?) $/i.test(s.slice(0,index)))return word
  if(word==='←'&&s.slice(index+1).trimStart().startsWith('→')||word==='→'&&s.slice(0,index).trimEnd().endsWith('←'))return word
  return opposites[word]??word
 })
}
export function lettering(c,text,x,y,...args){
 if(!uk)return c.fillText(text,x,y,...args)
 c.save();c.translate(x,y);c.scale(-1,1)
 c.textAlign=({left:'right',right:'left',start:'end',end:'start'})[c.textAlign]||c.textAlign
 c.fillText(direction(text),0,0,...args);c.restore()
}
export function configureSide(select){
 select.value=uk?'uk':'us'
 select.onchange=()=>{
  try{localStorage.setItem(key,select.value)}catch{}
  // Rebuild static lettering and clear any previous mode deep link.
  const url=new URL(location.href)
  url.searchParams.delete('mode');url.searchParams.set('side',select.value)
  location.replace(url.href)
 }
 if(!uk)return
 document.body.classList.add('uk')
 if(document.body.classList.contains('roadLanding'))return
 // Present the original lesson IDs, scores and stored strings in driver coordinates.
 const seen=new WeakMap()
 function localize(node){
  if(node.nodeType===3){
   if(seen.get(node)===node.data||!node.parentElement||node.parentElement.closest('script,style,nav,header,#driveHome,#homeTools,#surround,[data-scene]'))return
   if(node.parentElement.closest('button')&&!/\b(left|right)\b/i.test(node.data))return
   const result=direction(node.data).replace(/\bZ Right\b/g,'X Right').replace(/\bX Left\b/g,'Z Left')
   if(result!==node.data){seen.set(node,result);node.data=result}
  }else for(const child of node.childNodes)localize(child)
 }
 localize(document.body)
 new MutationObserver(changes=>{
  for(const change of changes){
   if(change.type==='characterData')localize(change.target)
   else for(const node of change.addedNodes)localize(node)
  }
 }).observe(document.body,{subtree:true,childList:true,characterData:true})
}
