import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { simulate, impulse, thrustAt, delayVerdict, G, FT } from '../experiments/how-high/model.mjs';

const dir = new URL('../experiments/how-high/', import.meta.url);
const data = JSON.parse(readFileSync(new URL('data/flight.json', dir), 'utf8'));
const html = readFileSync(new URL('index.html', dir), 'utf8');
const fly = (kit, code, cd) => simulate({ kit, motor: data.motors[code.split('-')[0]], delayS: Number(code.split('-')[1]), cd });
const kit = (name) => data.kits.find((k) => k.name === name);

test('each thrust curve adds up to its published total impulse (within 8 %)', () => {
  for (const m of Object.values(data.motors)) {
    const measured = impulse(m.samples);
    assert.ok(Math.abs(measured - m.impulseNs) / m.impulseNs < 0.08, `${m.name}: ${measured} vs ${m.impulseNs}`);
  }
});

test('thrust is zero before ignition and after burnout, and interpolates between samples', () => {
  const s = [{ time: 1, thrust: 10 }, { time: 2, thrust: 0 }];
  assert.equal(thrustAt(s, 0), 0);
  assert.equal(thrustAt(s, 0.5), 5);
  assert.equal(thrustAt(s, 1.5), 5);
  assert.equal(thrustAt(s, 3), 0);
});

test('with no air, the coast matches the textbook v²/2g', () => {
  const r = fly(kit('Alpha III'), 'C6-5', 0);
  const burnout = r.track.reduce((best, p) => Math.abs(p.t - r.burnoutT) < Math.abs(best.t - r.burnoutT) ? p : best);
  const predicted = burnout.h + burnout.v ** 2 / (2 * G);
  assert.ok(Math.abs(r.apogeeM - predicted) / predicted < 0.01, `${r.apogeeM} vs ${predicted}`);
});

test('air drag lowers the peak', () => {
  assert.ok(fly(kit('Alpha III'), 'C6-5', 0.75).apogeeM < fly(kit('Alpha III'), 'C6-5', 0).apogeeM);
});

test('a bigger engine letter always flies higher', () => {
  for (const k of data.kits) {
    const peaks = ['A8-3', 'B6-4', 'C6-5'].filter((c) => k.engines.includes(c)).map((c) => fly(k, c).apogeeM);
    for (let i = 1; i < peaks.length; i++) assert.ok(peaks[i] > peaks[i - 1], k.name);
  }
});

test('the heavy, wide Big Bertha flies lower than the Alpha III on the same engine', () => {
  assert.ok(fly(kit('Big Bertha'), 'C6-5').apogeeM < fly(kit('Alpha III'), 'C6-5').apogeeM);
});

test("on its biggest engine, each kit lands within 15 % of Estes's projected height", () => {
  for (const k of data.kits) {
    const ft = fly(k, k.engines.at(-1).startsWith('C6') ? 'C6-5' : k.engines.at(-1)).apogeeM / FT;
    assert.ok(Math.abs(ft - k.projectedFt) / k.projectedFt < 0.15, `${k.name}: ${ft} vs ${k.projectedFt}`);
  }
});

test('the delay verdict: within a second is good, otherwise early or late', () => {
  assert.equal(delayVerdict({ lateS: 0.9 }), 'good');
  assert.equal(delayVerdict({ lateS: -1.0 }), 'good');
  assert.equal(delayVerdict({ lateS: 1.04 }), 'good');   // shown as 1.0 s, so it must read on time
  assert.equal(delayVerdict({ lateS: 1.06 }), 'late');
  assert.equal(delayVerdict({ lateS: -1.5 }), 'early');
  assert.equal(delayVerdict({ lateS: 2 }), 'late');
});

test('the ejection fires exactly the delay after burnout', () => {
  const r = fly(kit('Alpha III'), 'B6-4');
  assert.ok(Math.abs(r.ejectT - (r.burnoutT + 4)) < 1e-9);
});

test('every kit and landmark cites a source on the page', () => {
  const ids = new Set(data.sources.map((s) => s.id));
  for (const item of [...data.kits, ...data.landmarks]) assert.ok(ids.has(item.source), item.source);
  assert.ok(ids.has('engine-code'));
  for (const s of data.sources) assert.ok(s.url.startsWith('https://') && s.quote.length > 10, s.id);
});

test('only engines Estes recommends for a kit can be flown', () => {
  for (const k of data.kits) {
    const quote = data.sources.find((s) => s.id === k.source).quote;
    for (const e of k.engines) assert.ok(quote.includes(e), `${k.name} ${e}`);
  }
});

test('the page says what is assumed and links the safety code', () => {
  assert.match(html, /Our assumption:/);
  assert.match(html, /Model Rocket Safety Code/);
  assert.match(html, /no connection to Estes or the NAR/);
});

test('the page is registered in data/experiments.json', () => {
  const list = JSON.parse(readFileSync(new URL('../data/experiments.json', import.meta.url), 'utf8'));
  assert.ok(list.experiments.some((e) => e.slug === 'how-high'));
});

test('from a real flight: late means falling at ejection, early means climbing', () => {
  for (const k of data.kits) for (const c of k.engines) {
    const r = fly(k, c);
    if (Math.abs(r.ejectV) > 0.5) assert.equal(Math.sign(r.lateS), -Math.sign(r.ejectV), `${k.name} ${c}`);
  }
  assert.equal(delayVerdict(fly(kit('Alpha III'), 'A8-5')), 'late');
  assert.equal(delayVerdict(fly(kit('Hi-Flier'), 'C6-5')), 'early');
});

test('the charge is recorded firing the delay after burnout, not at burnout', () => {
  const r = fly(kit('Alpha III'), 'B6-4');
  assert.ok(Math.abs(r.ejectAtT - (r.burnoutT + 4)) <= 0.0011, `${r.ejectAtT}`);
});

test('the best delay is the coast from burnout to the top', () => {
  const r = fly(kit('Alpha III'), 'C6-5');
  assert.ok(r.bestDelayS > 1 && Math.abs(r.bestDelayS - (r.apogeeT - r.burnoutT)) < 1e-9);
});

test('burning off propellant matters: an engine that never gets lighter flies lower', () => {
  const m = data.motors.C6;
  const heavy = simulate({ kit: kit('Alpha III'), motor: { ...m, propMassKg: 0 }, delayS: 5, cd: 0 });
  // drag off: with drag, extra mass can genuinely coast further, which would muddy the check
  assert.ok(heavy.apogeeM < fly(kit('Alpha III'), 'C6-5', 0).apogeeM);
});

test('the rocket stays on the pad until thrust beats its weight', () => {
  const k = kit('Alpha III');
  const weightN = (k.massKg + 0.02) * G;
  const motor = { samples: [{ time: 1, thrust: weightN }, { time: 1.5, thrust: 4 * weightN }, { time: 2, thrust: 0 }], totalMassKg: 0.02, propMassKg: 0.01 };
  const r = simulate({ kit: k, motor, delayS: 3 });
  assert.ok(r.track.filter((p) => p.t <= 0.9).every((p) => p.h === 0));
  assert.ok(r.apogeeM > 0);
});

test('on the way down, drag slows the fall: two seconds after the top it falls slower than in a vacuum', () => {
  const r = fly(kit('Alpha III'), 'A8-5');
  const p = r.track.reduce((best, q) => Math.abs(q.t - (r.apogeeT + 2)) < Math.abs(best.t - (r.apogeeT + 2)) ? q : best);
  assert.ok(p.v < 0 && -p.v < G * (p.t - r.apogeeT), `${p.v}`);
});
