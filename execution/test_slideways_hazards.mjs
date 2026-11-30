import test from 'node:test';
import assert from 'node:assert/strict';
import {FLOOD_DEPTHS,floodDescription,floodFeedback,fogFeedback} from '../experiments/slideways/hazards.mjs';
test('requested flood depths have distinct explanatory content',()=>{assert.deepEqual(FLOOD_DEPTHS,[1,6,12,36]);assert.equal(new Set(FLOOD_DEPTHS.map(floodDescription)).size,4);});
test('crossing never passes at the four depths in still or moving water',()=>{for(const n of FLOOD_DEPTHS)for(const moving of [false,true])assert.equal(floodFeedback('cross',n,moving).passed,false);});
test('avoiding floodwater passes at the four depths',()=>{for(const n of FLOOD_DEPTHS)assert.equal(floodFeedback('avoid',n).passed,true);});
test('fog pass requires low beams and stopping for red',()=>{for(const action of ['go','slow','stop'])for(const lights of ['off','low','high'])assert.equal(fogFeedback(action,lights).passed,action==='stop'&&lights==='low');});
test('fog feedback recognizes earlier slowing',()=>{assert.match(fogFeedback('stop','low',true).text,/easing off first/);});
