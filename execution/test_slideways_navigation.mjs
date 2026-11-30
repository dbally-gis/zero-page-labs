import test from 'node:test';import assert from 'node:assert/strict';
import {filterScenarios,scenarioPresentation,QUICK_START} from '../experiments/slideways/scenario-library.mjs';
const options=[...QUICK_START,'lesson:recover','area:lot','mode:catch','compare:tc'].map(value=>({value,text:value}));
test('quick start returns the featured activities without extra routes',()=>{assert.deepEqual(filterScenarios(options,'quick','').map(o=>o.value),QUICK_START);});
test('search crosses categories to distinguish watched and practiced recovery',()=>{assert.deepEqual(filterScenarios(options,'hazard','recovery').map(o=>o.value),['demo:recovery','lesson:recover']);});
test('search matches lesson descriptions',()=>{assert.deepEqual(filterScenarios(options,'all','red signal').map(o=>o.value),['hazard:fog']);});
test('empty search results do not fallback to unrelated scenarios',()=>{assert.equal(filterScenarios(options,'all','nonsensezz').length,0);});
test('exploration category includes area and route modes',()=>{assert.deepEqual(filterScenarios(options,'area','').map(o=>o.value),['world:suburb','world:city','area:lot','mode:catch']);});
test('launch actions distinguish observation from driving setup',()=>{assert.equal(scenarioPresentation('demo:donut').action,'Watch demonstration');assert.equal(scenarioPresentation('hazard:fog').action,'Set up lesson');assert.equal(scenarioPresentation('lesson:recover').action,'Practice lesson');});
