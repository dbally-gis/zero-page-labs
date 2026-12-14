import test from 'node:test'
import assert from 'node:assert/strict'
import {controlsFor,variationLabel} from '../experiments/slideways-open-road/control-guide.mjs'
import {setupStation} from '../experiments/slideways-open-road/field-school.mjs'

const keys=state=>Object.fromEntries(controlsFor(state).rows)
test('Just Drive explains playback, cruise and mirror checks',()=>{
 const d=keys({roam:{}})
 assert.match(d.J,/Watch/)
 assert.match(d.C,/cruise/)
 assert.match(d.Y,/mirrors/)
 assert.equal(d.F,undefined)
})
test('Free Roam assigns the map, getting out and windshield washer',()=>{
 const d=keys({})
 assert.match(d.J,/map/)
 assert.match(d.F,/get out/)
 assert.match(d.D,/Wash/)
 assert.match(keys({walk:{}}).F,/Return/)
 assert.equal(keys({walk:{}}).C,undefined)
})
test('Driving lessons have hazard marks and mirror checks, not cruise or map',()=>{
 const d=keys({school:{}})
 assert.match(d.F,/hazard/)
 assert.match(d.C,/mirror/)
 assert.equal(d.J,undefined)
 assert.equal(d.B,undefined)
})
test('Parking and mock exam prompts identify the restart scope',()=>{
 const yard={id:'parallel'}
 assert.match(keys({school:{yard}}).B,/Hold/)
 assert.match(keys({school:{yard,book:{}}}).R,/entire exam/)
 assert.equal(keys({school:{yard}}).F,undefined)
 assert.equal(variationLabel({yard,book:{}}),'New exam')
})
test('Variation buttons only promise changes the yard makes',()=>{
 for(const id of ['three','hill','garage'])assert.equal(variationLabel({yard:{id}}),'')
 assert.equal(variationLabel({yard:{id:'parallel'}}),'New gap')
 assert.equal(variationLabel({yard:{id:'blind'}}),'New timing')
 assert.equal(variationLabel({lot:{},market:{}}),'New trip')
})
test('A gap exercise can repeat exactly or change the parked vehicle location',()=>{
 for(const id of ['bumper','flank']){
  const boxes=seed=>setupStation(id,'sedan',seed).yard.boxes
  assert.deepEqual(boxes(.13),boxes(.13))
  assert.notDeepEqual(boxes(.13),boxes(.75))
 }
})
