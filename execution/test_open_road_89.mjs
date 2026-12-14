import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {matches,activities,modes,activityURL} from '../experiments/slideways-open-road/mode-guide.mjs'
import {topics,describe} from '../experiments/slideways-open-road/guide-topics.mjs'

test('both home screens name the same seven actions and distinguish choices',()=>{
 for(const name of ['index.html','drive.html']){
  const html=readFileSync(new URL('../experiments/slideways-open-road/'+name,import.meta.url),'utf8')
  const rows=[...html.matchAll(/data-scene="(\w+)".*?<b>(.*?)<\/b><small>(.*?)<\/small>/g)]
  assert.equal(rows.length,7)
  for(const [,key,title,hint] of rows){
   assert.equal(title,modes[key][0])
   assert.ok(hint.startsWith(['school','challenges','exam'].includes(key)?'Choose':'Start'))
  }
 }
})
test('topic links resolve to real launches, including every coached lesson and named drill',()=>{
 assert.equal(topics.length,10)
 for(const t of topics){
  assert.equal(new Set(t.ids).size,t.ids.length)
  assert.equal(matches('','',t).length,t.ids.length,t.name)
 }
 for(const a of activities){
  const d=describe(a)
  assert.ok(d.level&&d.time&&d.title&&a.detail,a.id)
  if(a.lesson||a.scenario||a.variant)assert.ok(d.areas.length,a.id)
 }
 assert.ok(describe(activities.find(a=>a.id==='lotRoad')).areas.length>=2)
 assert.equal(matches('','',topics[0])[0].id,'lotRoad')
})
test('first result addresses the driver’s request',()=>{
 for(const [query,id] of Object.entries({
  'driving test':'mock10',beginner:'hazard-queue','lane change':'mergePair','icy roads':'hazard-ice',
  bike:'turns-cycleRight',merging:'freeway','emergency vehicles':'lesson-sirens',parking:'lotRoad',
  'I want to practice backing out of a parking space':'parkRoad','how do I merge onto the highway':'freeway',
  'dog walkers':'lesson-leash','practice turns':'turns-leftGap','stop signs':'lesson-stop',
  'night driving':'hazard-tire',rain:'lesson-wet','free drive':'exploreRoad','parallel parking':'yard-parallel'
 }))assert.equal(matches(query)[0]?.id,id,query)
 assert.deepEqual(matches('bike').map(a=>a.id),['turns-cycleRight','surroundLab'])
 assert.deepEqual(matches('emergency vehicles').map(a=>a.id),['lesson-sirens','lesson-rescue'])
 assert.equal(matches('backing out').some(a=>a.lesson==='returner'),false)
})
test('landing-page links preserve the selected activity and support feedback after a lesson',()=>{
 for(const a of activities){
  const params=after=>new URL(activityURL(a,after),'https://example.org/').searchParams
  assert.equal(params(false).get('activity'),a.id)
  assert.equal(params(false).get('mode'),'guide')
  assert.equal(params(false).has('feedback'),false)
  assert.equal(params(true).get('feedback'),a.lesson?'after':null)
 }
})
test('the original lesson names still work in search',()=>{
 for(const a of activities.filter(a=>a.lesson))assert.ok(matches(a.title).includes(a),a.title)
})
