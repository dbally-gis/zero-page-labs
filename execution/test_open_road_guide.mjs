import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {activities,matches,modes} from '../experiments/slideways-open-road/mode-guide.mjs'
import {drills} from '../experiments/slideways-open-road/living.mjs'
import {lessons} from '../experiments/slideways-open-road/instructor.mjs'
import {locations} from '../experiments/slideways-open-road/front.mjs'
const html=readFileSync(new URL('../experiments/slideways-open-road/drive.html',import.meta.url),'utf8')

test('guide links are unique and resolve to real controls or sessions',()=>{
 assert.equal(new Set(activities.map(a=>a.id)).size,activities.length)
 for(const item of activities){
  assert.ok(modes[item.group])
  if(item.scenario){assert.ok(drills[item.scenario]);continue}
  assert.ok(html.includes(item.button?'id="'+item.button+'"':'value="'+item.session+'"'),item.id)
 }
 for(const name of Object.keys(locations))assert.ok(matches('',name).length)
})
test('guide maps the instructor catalog in order with its topic labels',()=>{
 const rows=activities.filter(a=>a.lesson)
 assert.deepEqual(rows.map(a=>a.lesson),Object.keys(lessons))
 assert.equal(new Set(rows.map(a=>a.section)).size,9)
 for(const a of rows)assert.equal(a.title,lessons[a.lesson][0])
})
test('plain language searches reach drills across menus',()=>{
 for(const [term,ids] of Object.entries({'Parking':['lotRoad','parkRoad','yard-parallel','yard-garage','lesson-lot'],' blind spots ':['mergePair','lesson-blind','aidDemo'],squirrels:['hazard-squirrel'],deer:['lesson-dusk','lesson-fawn','hazard-deer'],cyclist:['turns-cycleRight'],impatient:['pressure-angry']})){
  for(const id of ids)assert.ok(matches(term).some(a=>a.id===id),id)
 }
 assert.deepEqual(matches('deer','exam'),[])
 assert.deepEqual(matches('no-match-xyz'),[])
})
