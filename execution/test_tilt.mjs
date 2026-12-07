import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  sources, challengers, COURSES, ZONES, zoneAt, strike, record, newRider, verdict, chequeMarks, opponentAim, gallopBob,
} from '../experiments/westminster-tilt/rules.mjs';

const never = () => 0.99; // rng that never triggers the unhorsing roll
const always = () => 0;
const centre = (id) => ZONES.find((z) => z.id === id).centre;

test('all four 1511 challengers are selectable', () => {
  assert.deepEqual(challengers.map((c) => c.motto), ['Cueur Loyal', 'Vaillant Desir', 'Bon Vouloir', 'Joyeulx Penser']);
  assert.deepEqual(challengers.map((c) => c.name), ['Henry VIII', 'Sir Thomas Knyvet', 'Sir William Courtenay', 'Sir Edward Neville']);
});

test('a bout is three courses', () => assert.equal(COURSES, 3));

test('zones cover every height without gaps', () => {
  for (let y = -50; y < 320; y += 0.5) assert.ok(zoneAt(y), `no zone at ${y}`);
  assert.equal(zoneAt(10).id, 'miss');
  assert.equal(zoneAt(60).id, 'helm');
  assert.equal(zoneAt(130).id, 'body');
  assert.equal(zoneAt(185).id, 'saddle');
  assert.equal(zoneAt(230).id, 'tilt');
});

test('a spear broken on the body scores 1', () => assert.equal(strike(centre('body'), never).points, 1));
test('a spear broken on the helm scores 2', () => assert.equal(strike(centre('helm'), never).points, 2));
test('unhorsing scores 3', () => {
  const r = strike(centre('helm'), always);
  assert.equal(r.unhorsed, true);
  assert.equal(r.points, 3);
});
test('a glancing helm hit is an attaint without a broken spear', () => {
  const r = strike(centre('helm') + 25, never);
  assert.equal(r.attaint, 'head');
  assert.equal(r.broken, false);
  assert.equal(r.points, 0);
});
test('a spear broken on the saddle subtracts 1', () => assert.equal(strike(185, never).points, -1));

test('tilt strikes cost 2, then 3, and three forfeit the prize', () => {
  const you = newRider(), them = newRider();
  record(you, strike(230)); assert.equal(you.score, -2);
  record(you, strike(230)); assert.equal(you.score, -5);
  record(you, strike(230));
  for (let i = 0; i < 3; i++) record(them, strike(5));
  assert.equal(verdict(you, them).winner, 'them');
  assert.match(verdict(you, them).reason, /tilt/);
});

test('unhorsing outranks three helm strikes', () => {
  const you = newRider(), them = newRider();
  record(you, strike(centre('helm'), always));
  for (let i = 0; i < 3; i++) record(them, strike(centre('helm'), never));
  assert.ok(them.score > you.score, 'premise: the helm striker has more points');
  assert.equal(verdict(you, them).winner, 'you');
});

test('three helm strikes outrank more spears', () => {
  const you = newRider(), them = newRider();
  for (let i = 0; i < 3; i++) record(you, strike(centre('helm') + 25, never)); // 3 unbroken attaints, 0 points
  for (let i = 0; i < 3; i++) record(them, strike(centre('body'), never)); // 3 points
  assert.equal(verdict(you, them).winner, 'you');
});

test('otherwise most spears wins, and a level bout is undecided', () => {
  const a = newRider(), b = newRider();
  record(a, strike(centre('body'), never)); record(b, strike(5));
  assert.equal(verdict(a, b).winner, 'you');
  assert.equal(verdict(newRider(), newRider()).winner, null);
});

test('cheque marks follow the 1520 layout', () => {
  const r = newRider();
  record(r, strike(centre('helm'), never)); // head attaint + broken
  record(r, strike(centre('body'), never)); // body attaint + broken
  record(r, strike(230)); // tilt fault
  assert.deepEqual(chequeMarks(r), { aboveTop: 1, belowTop: 1, middle: 2, bottom: 1 });
});

test('a saddle break is a fault, not a counted lance', () => {
  const r = newRider();
  record(r, strike(185, never));
  assert.deepEqual(chequeMarks(r), { aboveTop: 0, belowTop: 0, middle: 0, bottom: 1 });
});

test('opponents land mostly in their chosen zone', () => {
  let s = 1;
  const rng = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (const c of challengers) {
    let hits = 0;
    for (let i = 0; i < 2000; i++) if (zoneAt(opponentAim(c, rng)).id === c.aim) hits++;
    assert.ok(hits / 2000 > 0.45 && hits / 2000 < 0.95, `${c.motto}: ${hits / 2000}`);
  }
});

test('the gallop bob stays within a lance-steadying range', () => {
  for (let t = 0; t < 5; t += 0.01) assert.ok(Math.abs(gallopBob(t, 1.3)) <= 27);
});

test('every source is an https link', () => {
  for (const [, url] of Object.values(sources)) assert.match(url, /^https:\/\//);
});

test('the page cites its sources and carries both honesty notes', () => {
  const html = readFileSync(new URL('../experiments/westminster-tilt/index.html', import.meta.url), 'utf8');
  for (const [, url] of Object.values(sources)) assert.ok(html.includes(url), `page lacks ${url}`);
  assert.match(html, /1520/);
  assert.match(html, /never actually scored/);
});

// Scene and close-up geometry (2026-11-28 target-render pass)
test('both riders start in view, and each lance reaches the other rider at the meet', async () => {
  const { NEAR, FAR, MEET, laneX: xAt } = await import('../experiments/westminster-tilt/scene.mjs');
  const { art } = await import('../experiments/westminster-tilt/art/meta.mjs');
  const inside = (x, w) => Math.max(0, Math.min(1600, x + w / 2) - Math.max(0, x - w / 2)) / w;
  assert.ok(NEAR.h >= 360 && FAR.h >= 290, 'riders drawn large');
  assert.ok(FAR.atMeet < 1040, 'far rider meets left of the desktop aim panel');
  for (const foe of ['henry', 'knyvet', 'courtenay', 'neville']) {
    const wn = NEAR.h * art.knights.player.aspect, wf = FAR.h * art.knights[foe].aspect;
    assert.ok(inside(xAt(NEAR, 0), wn) >= 0.4 && inside(xAt(FAR, 0), wf) >= 0.4, `${foe}: both riders in view at the trumpet`);
    const nm = xAt(NEAR, MEET), fm = xAt(FAR, MEET);
    const nTip = nm - wn / 2 + art.knights.player.tip[0] * wn, fTip = fm - wf / 2 + art.knights[foe].tip[0] * wf;
    assert.ok(nTip > fm - wf / 2 && nTip < fm + wf / 2, `${foe}: your lance reaches him`);
    assert.ok(fTip > nm - wn / 2 && fTip < nm + wn / 2, `${foe}: his lance reaches you`);
  }
});

test('each down-the-lance close-up puts the visor in HELM and the rail at the TILT line', async () => {
  const { art } = await import('../experiments/westminster-tilt/art/meta.mjs');
  for (const foe of ['henry', 'knyvet', 'courtenay', 'neville']) {
    const a = art.aim[foe];
    assert.ok(a, `${foe}: placement exists`);
    const helm = ZONES.find((z) => z.id === 'helm');
    assert.ok(a.visor >= helm.top && a.visor < helm.bottom, `${foe}: visor ${a.visor} in HELM`);
    assert.ok(a.rail >= 190 && a.rail <= 215, `${foe}: rail ${a.rail} at the tilt line`);
    assert.ok(a.y <= 0 && a.y + a.h >= 260 && a.x <= 0 && a.x + a.w >= 400, `${foe}: painting covers the view`);
  }
});

test('on a phone the view rides with you: you from the trumpet, both riders at the meet', async () => {
  const { NEAR, FAR, MEET, laneX, phoneCamX, PHONE_VIEW_W } = await import('../experiments/westminster-tilt/scene.mjs');
  const { art } = await import('../experiments/westminster-tilt/art/meta.mjs');
  const shown = (x, w, t) => { const v0 = phoneCamX(t), v1 = v0 + PHONE_VIEW_W; return Math.max(0, Math.min(v1, x + w / 2) - Math.max(v0, x - w / 2)) / w; };
  const wn = NEAR.h * art.knights.player.aspect;
  for (const t of [0, 0.6, 1.2, 1.8, 2.4, MEET]) assert.ok(shown(laneX(NEAR, t), wn, t) >= 0.5, `you at least half in view at t=${t}`);
  for (const foe of ['henry', 'knyvet', 'courtenay', 'neville']) {
    const wf = FAR.h * art.knights[foe].aspect;
    assert.ok(shown(laneX(FAR, MEET), wf, MEET) >= 0.9, `${foe} in view at the meet`);
  }
});

test('page fixes from the 2026-12-06 review stay fixed', () => {
  const dir = new URL('../experiments/westminster-tilt/', import.meta.url);
  const html = readFileSync(new URL('index.html', dir), 'utf8'), js = readFileSync(new URL('tilt.mjs', dir), 'utf8'), css = readFileSync(new URL('tilt.css', dir), 'utf8');
  assert.match(js, /if \(!riding && \$\('countdown'\)\.hidden\) return;/, 'the arrow keys only steer while riding');
  assert.match(js, /addEventListener\('blur'/, 'a held key is released when the window loses focus');
  assert.match(css, /@media \(max-width: 1100px\)[\s\S]*\.overlay, \.overlay\.small \{ position: relative;/, 'overlays move below a short stage');
  assert.match(css, /\.card:focus-visible \{ outline: 3px solid var\(--red\)/);
  assert.doesNotMatch(html, /most lavish|\/ 08/);
  assert.match(html, /sight of the helm/);
  assert.match(html, /aria-live="polite"/);
  const title = html.match(/<title>(.*?)<\/title>/)[1];
  assert.ok(title.length <= 60, `title ${title.length} characters`);
});
