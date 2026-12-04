import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import {
  BANDS, ABOVE_200, TOTAL_M2, CURVE, ANCHOR_80, LOWEST, floodedShare, depthOver, classOf, lagoonLevel, interp, fmtLevel,
} from '../experiments/acqua-alta/model.mjs';

const dir = new URL('../experiments/acqua-alta/', import.meta.url);
const read = (p) => readFileSync(new URL(p, dir), 'utf8');
const sources = JSON.parse(read('data/sources.json'));
const city = JSON.parse(read('data/city.json'));
const byId = new Map(sources.map((s) => [s.id, s]));
const near = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;

test('the survey bands add up to the printed total of 965,006 m² within the source\'s own 6 m² rounding', () => {
  const sum = BANDS.reduce((s, [, m2]) => s + m2, 0) + ABOVE_200;
  assert.equal(sum, 965000);           // the bands as printed
  assert.equal(TOTAL_M2, 965006);      // the total as printed
  assert.ok(Math.abs(sum - TOTAL_M2) / TOTAL_M2 < 1e-5);
});

test('the model uses the same band areas as the cited source', () => {
  const series = byId.get('insula-curve').series;
  for (const [top, m2] of BANDS) assert.deepEqual(series.find(([h]) => h === top), [top, m2], `band to +${top}`);
  assert.deepEqual(series.find(([h]) => h === '>200'), ['>200', ABOVE_200]);
});

test('the flooded share at each 10 cm step from +90 to +200 equals the survey curve', () => {
  let acc = 0;
  for (const [top, m2] of BANDS) {
    acc += m2;
    assert.ok(near(floodedShare(top), acc / TOTAL_M2 * 100, 1e-9), `+${top}`);
  }
});

test('the curve matches the report text: 14 % at +110, "almost 29 %" at +120, "more than 54 %" at +140', () => {
  assert.equal(Math.round(floodedShare(110)), 14);
  assert.ok(floodedShare(120) < 29 && floodedShare(120) > 28.5);
  assert.ok(floodedShare(140) > 54 && floodedShare(140) < 55);
});

test('between steps the flooded share is linear between the neighbouring values', () => {
  for (let i = 1; i < CURVE.length; i++) {
    const [h0, p0] = CURVE[i - 1], [h1, p1] = CURVE[i];
    assert.ok(near(floodedShare((h0 + h1) / 2), (p0 + p1) / 2, 1e-9), `mid ${h0}-${h1}`);
    assert.ok(near(floodedShare(h0 + 3), p0 + (p1 - p0) * 0.3, 1e-9), `${h0}+3`);
  }
});

test('nothing floods at or below the lowest point, +63', () => {
  assert.equal(floodedShare(LOWEST), 0);
  assert.equal(floodedShare(40), 0);
  assert.ok(floodedShare(64) > 0);
});

test('below +90 the curve passes through the report\'s own 0.1 % at +80', () => {
  const [h80, p80] = ANCHOR_80;
  assert.equal(h80, 80);
  const c = sources.find((x) => x.id === 'curve-80-text');
  assert.ok(c, 'curve-80-text claim present');
  assert.equal(c.value, p80);
  assert.ok(near(floodedShare(80), 0.1, 1e-9));
  assert.ok(near(floodedShare((LOWEST + 80) / 2), 0.05, 1e-9));
  assert.ok(near(floodedShare(85), (0.1 + CURVE[0][1]) / 2, 1e-9));
  assert.ok(near(floodedShare(90), CURVE[0][1], 1e-9));
});

test('beyond +200 the model gives no share (the survey stops)', () => {
  assert.equal(floodedShare(200.5), null);
});

test('the flooded share never falls as the water rises', () => {
  let last = -1;
  for (let h = 40; h <= 200; h += 0.5) { const p = floodedShare(h); assert.ok(p >= last, `${h}`); last = p; }
});

test('depth over a pavement is never negative', () => {
  assert.equal(depthOver(60, 63), 0);
  assert.equal(depthOver(150, 63), 87);
});

test('an open lagoon follows the sea; a closed one holds its level unless the sea is lower', () => {
  assert.equal(lagoonLevel(150, { closed: false, held: 90 }), 150);
  assert.equal(lagoonLevel(150, { closed: true, held: 90 }), 90);
  assert.equal(lagoonLevel(70, { closed: true, held: 90 }), 70);
});

test('tide classes pick the highest threshold passed', () => {
  const cls = [{ from: -999, name: 'a' }, { from: 80, name: 'b' }, { from: 110, name: 'c' }, { from: 140, name: 'd' }];
  assert.equal(classOf(79, cls).name, 'a');
  assert.equal(classOf(80, cls).name, 'b');
  assert.equal(classOf(139, cls).name, 'c');
  assert.equal(classOf(194, cls).name, 'd');
});

test('interp is linear and clamps', () => {
  const s = [[0, 0], [10, 100]];
  assert.equal(interp(s, 5), 50);
  assert.equal(interp(s, -3), 0);
  assert.equal(interp(s, 30), 100);
});

test('levels print with a sign', () => {
  assert.equal(fmtLevel(85), '+85');
  assert.equal(fmtLevel(-20), '−20');
});

test('every source has a unique id', () => {
  assert.equal(new Set(sources.map((s) => s.id)).size, sources.length);
});

test('every source has an https url', () => {
  for (const s of sources) assert.match(s.url, /^https:\/\//, s.id);
});

test('every source has a verbatim quote', () => {
  for (const s of sources) assert.ok(String(s.quote).trim().length >= 12, s.id);
});

test('every quote was found in its source by the last quote check', () => {
  const checkPath = new URL('venice_research/quote_check.json', import.meta.url);
  assert.ok(existsSync(checkPath), 'run execution/verify_acqua_sources.py');
  const check = JSON.parse(readFileSync(checkPath, 'utf8'));
  const status = new Map(check.map((c) => [c.id, c.status]));
  for (const s of sources) {
    assert.ok(status.has(s.id), `${s.id} not checked`);
    assert.notEqual(status.get(s.id), 'missing', `${s.id} quote not found in source`);
  }
});

test('every pin has coordinates inside the map frame and a height', () => {
  const [x0, y0, x1, y1] = city.frame;
  const KX = Math.cos(45.4375 * Math.PI / 180) * 111320, KY = 110540;
  for (const s of sources.filter((x) => x.height_cm_zmps != null)) {
    assert.ok(Number.isFinite(s.lat) && Number.isFinite(s.lon), s.id);
    const x = (s.lon - 12.335) * KX, y = -(s.lat - 45.4375) * KY;
    assert.ok(x >= x0 && x <= x1 && y >= y0 && y <= y1, `${s.id} outside the map`);
    assert.ok(s.height_cm_zmps >= LOWEST && s.height_cm_zmps < 300, s.id);
  }
});

test('the city map has land, walkways and OSM attribution', () => {
  assert.ok(city.land.length >= 10);
  assert.ok(city.walks.length >= 3000);
  assert.match(city.attribution, /OpenStreetMap/);
});

test('the page credits OpenStreetMap', () => {
  assert.match(read('index.html'), /OpenStreetMap contributors/);
});

test('the painting is a still banner: no water level drawn on it', () => {
  const html = read('index.html');
  assert.doesNotMatch(html, /id="wash"|class="gauge"/);
});

test('the map does not claim street heights', () => {
  assert.match(read('index.html'), /not their heights/);
});

test('the art files exist', () => {
  for (const f of ['art/piazzetta.webp', 'art/piazzetta-900.webp']) assert.ok(existsSync(new URL(f, dir)), f);
});
