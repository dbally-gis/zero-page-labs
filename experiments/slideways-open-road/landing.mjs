import {configureSide,uk} from './driving-side.mjs'
import {mountGuide} from './mode-guide.mjs'
mountGuide()
configureSide(document.getElementById('drivingSide'))
for(const a of document.querySelectorAll('a[href*="drive.html?"]')){
 const url=new URL(a.href)
 url.searchParams.set('side',uk?'uk':'us')
 a.href=url.href
}
// Keep ordinary direct links and the still image available while WebGL starts.
async function livingPreview(){
 const [{world},{countyHabitat},{front}]=await Promise.all([import('./world.mjs'),import('./county-habitat.mjs'),import('./front.mjs')])
 const display=document.createElement('canvas')
 const preview=front(world(document.getElementById('world'),display,countyHabitat,true))
 function frame(now){
  try{preview.draw(now);requestAnimationFrame(frame)}
  catch(error){fallback(error)}
 }
 frame(performance.now())
}
function fallback(error){
 console.warn('Scenery unavailable',error)
 document.getElementById('world').hidden=document.getElementById('still').hidden=true
}
livingPreview().catch(fallback)
