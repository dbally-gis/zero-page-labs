import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { simulate, impulse, thrustAt, delayVerdict, G, FT } from '../experiments/how-high/model.mjs';
import { flyInWind, stars, MPH, CHUTE_CD, STREAMER_SINK, ROD_M, LOW_DEPLOY_FT, score, modelTilt, screenX } from '../experiments/how-high/wind.mjs';
import { AIR } from '../experiments/how-high/model.mjs';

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
  assert.match(html, /no connection to Estes, the NAR or NASA/);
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

/* ---------- wind game ---------- */
const windFly = (k, code, mph, tiltDeg) => flyInWind({ kit: k, motor: data.motors[code.split('-')[0]], delayS: Number(code.split('-')[1]), windMS: mph * MPH, tiltDeg });

test('in still air the side-on flight matches the straight-up model and lands on the pad', () => {
  const side = windFly(kit('Alpha III'), 'C6-5', 0, 0), up = fly(kit('Alpha III'), 'C6-5');
  assert.ok(Math.abs(side.apogeeM - up.apogeeM) / up.apogeeM < 0.005, `${side.apogeeM} vs ${up.apogeeM}`);
  assert.ok(Math.abs(side.landX) < 0.5);
});

test('on the way up the rocket turns into the wind (NASA: weathercocking)', () => {
  for (const k of data.kits) {
    const r = windFly(k, k.engines.at(-1), 10, 0);
    assert.ok(r.deployX < 0 && r.apogeeX < 0, `${k.name}: ${r.deployX}`);
  }
});

test('a parachute falls at the speed where its drag equals the weight, and drifts at the wind speed', () => {
  const k = kit('Alpha III'), m = data.motors.C6;
  const r = windFly(k, 'C6-5', 10, 0);
  const tail = r.track.filter((p) => p.t > r.landT - 6 && p.t < r.landT - 1);
  const a = tail[0], b = tail.at(-1), dt = b.t - a.t;
  const mass = k.massKg + m.totalMassKg - m.propMassKg;
  const terminal = Math.sqrt(2 * mass * G / (AIR * CHUTE_CD * Math.PI * (k.chuteIn * 0.0254 / 2) ** 2));
  assert.ok(Math.abs((a.y - b.y) / dt - terminal) / terminal < 0.02, `${(a.y - b.y) / dt} vs ${terminal}`);
  assert.ok(Math.abs((b.x - a.x) / dt - 10 * MPH) / (10 * MPH) < 0.02);
});

test('a streamer falls at its set speed and drifts at the wind speed', () => {
  const r = windFly(kit('Hi-Flier'), 'B6-4', 10, 0);
  const tail = r.track.filter((p) => p.t > r.landT - 4 && p.t < r.landT - 1);
  const dt = tail.at(-1).t - tail[0].t;
  assert.ok(Math.abs((tail[0].y - tail.at(-1).y) / dt - STREAMER_SINK) < 0.05);
  assert.ok(Math.abs((tail.at(-1).x - tail[0].x) / dt - 10 * MPH) < 0.05);
});

test('tilting the rod into the wind brings the landing upwind', () => {
  const at = (tilt) => windFly(kit('Alpha III'), 'B6-4', 10, tilt).landX;
  assert.ok(at(-20) < at(-10) && at(-10) < at(0) && at(0) < at(10));
});

test('the rod holds the rocket until thrust beats its weight, then lets it slide only along the rod', () => {
  const r = windFly(kit('Big Bertha'), 'B6-2', 15, -20);
  const early = r.track.filter((p) => p.t > 0 && Math.hypot(p.x, p.y) < 0.85);
  for (const p of early) assert.ok(Math.abs(Math.atan2(p.x, p.y) * 180 / Math.PI + 20) < 0.5, JSON.stringify(p));
});

test('stars: none outside the field, three inside its middle quarter', () => {
  assert.equal(stars(201, 400), 0);
  assert.equal(stars(-200, 400), 1);
  assert.equal(stars(99, 400), 2);
  assert.equal(stars(60, 400), 2);
  assert.equal(stars(49, 400), 3);
  assert.equal(stars(-50, 400), 3);
});

test('the game limits and field sizes come from the safety code quotes', () => {
  const quote = (id) => data.sources.find((s) => s.id === id).quote;
  assert.equal(data.wind.maxTiltDeg, 30);
  assert.match(quote('safety-launcher'), /within 30 degrees of the vertical/);
  assert.equal(data.wind.maxWindMph, 20);
  assert.match(quote('safety-wind'), /no greater than 20 miles per hour/);
  for (const [letter, ft] of Object.entries(data.wind.fieldFt)) assert.match(quote('safety-site'), new RegExp(`\\b${letter} ${ft}(?!\\d)`));
  assert.match(html, /<b>Our assumptions:<\/b>/);
});

test('even at the strongest allowed wind, some rocket, engine and rod tilt lands inside its field', () => {
  for (const mph of [10, data.wind.maxWindMph]) {
    let won = false;
    for (const k of data.kits) for (const code of k.engines) for (let tilt = -30; tilt <= 30 && !won; tilt += 2) {
      won = stars(windFly(k, code, mph, tilt).landX / FT, data.wind.fieldFt[code[0]]) > 0;
    }
    assert.ok(won, `${mph} mph`);
  }
});

test("the game's assumed numbers are the ones the page states", () => {
  assert.equal(CHUTE_CD, 0.75);
  assert.match(html, /a parachute has a drag coefficient of 0\.75/);
  assert.equal(STREAMER_SINK, 7);
  assert.match(html, /a streamer falls at 7 metres a second/);
  assert.ok(Math.abs(ROD_M - 3 * FT) < 0.03);
  assert.match(html, /3-ft rod/);
});

test('the charge fires the delay after burnout, and the parachute then drifts downwind', () => {
  for (const k of data.kits) for (const code of k.engines) {
    const r = windFly(k, code, 12, 0), burnout = data.motors[code.split('-')[0]].samples.at(-1).time;
    assert.ok(Math.abs(r.deployT - (burnout + Number(code.split('-')[1]))) <= 0.0011, `${k.name} ${code}`);
    assert.ok(!r.crashed && r.driftM > 0, `${k.name} ${code}: ${r.driftM}`);
  }
});

test('tilted far enough, an A8-5 flight hits the ground before ejection, and says so', () => {
  const r = windFly(kit('Alpha III'), 'A8-5', 20, -30);
  assert.equal(r.crashed, true);
  assert.equal(r.deployY, 0);
});

test('a charge that fires on the step the rocket lands, below ground, still counts as a crash', () => {
  const r = windFly(kit('Alpha III'), 'A8-5', 19, -30);
  assert.equal(r.crashed, true);
});

test('a parachute opening below 30 ft is flagged too low; a normal flight is not', () => {
  for (let mph = 0; mph <= 20; mph++) for (let tilt = -30; tilt <= 30; tilt += 3) {
    const r = windFly(kit('Alpha III'), 'A8-5', mph, tilt);
    assert.equal(r.tooLow, !r.crashed && r.deployY < 30 * 0.3048, `${mph} mph ${tilt}`);
    assert.ok(!(r.crashed && r.tooLow));
  }
  assert.equal(windFly(kit('Alpha III'), 'A8-5', 10, 0).tooLow, false);
  assert.equal(windFly(kit('Alpha III'), 'A8-5', 17, -30).tooLow, true);
});

test('the game scores a too-low or crashed flight 0 stars, wherever it lands', () => {
  const low = windFly(kit('Alpha III'), 'A8-5', 17, -30);
  assert.equal(score(low, 1000), 0);                        // inside even a 1000-ft field
  assert.ok(stars(low.landX / FT, 1000) > 0);               // would have scored, but opened too low
  const crash = windFly(kit('Alpha III'), 'A8-5', 20, -30);
  assert.equal(score(crash, 1000), 0);
  const ok = windFly(kit('Alpha III'), 'A8-5', 0, 0);
  assert.equal(score(ok, 100), stars(ok.landX / FT, 100));
  assert.ok(score(ok, 100) > 0);
  assert.match(readFileSync(new URL('wind-game.mjs', dir), 'utf8'), /s = score\(r, field\)/);
});

test('the page states the 30-ft too-low rule as ours', () => {
  assert.match(html, /opens below 30 ft is too low to be safe/);
  assert.equal(LOW_DEPLOY_FT, 30);
});

test('screen directions: tilting toward where the wind comes from is a tilt into the wind', () => {
  assert.equal(modelTilt(-10, 1), -10);    // wind blows left to right; rod leans left, into it
  assert.equal(modelTilt(-10, -1), 10);    // wind blows right to left; leaning left is downwind
  assert.equal(screenX(5, -1), -5);        // downwind is to the left when the wind blows that way
  assert.equal(screenX(5, 1), 5);
});
