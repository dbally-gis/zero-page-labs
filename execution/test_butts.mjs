import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  sources, MARK_Y, MARK_R, BUTT_TOP, halfWidthAt, resolve, newWind, windAt, wobbleAmp, drawAt, DRAW_TIME, MAX_HOLD,
  rivalAim, RIVAL, order, scoreEnd, describeWind, callArrow, CREEP_DRAW, DRIFT,
  RIVALS, MATCH_TO, matchWinner, nextRival, leadOf, NIGHT, nightScore, heardArrow, feltWind,
} from '../experiments/at-the-butts/rules.mjs';

// rng pairs (u, v) with v = 0.25 make the Box–Muller scatter cos(π/2) = 0, so shots land exactly
const noScatter = () => { let i = 0; return () => (i++ % 2 === 0 ? 0.6 : 0.25); };          // v = 0.25 → cos = 0
const atMark = { x: 0, y: MARK_Y };

test('the mark sits inside the butt and below its crest', () => {
  assert.ok(MARK_Y > 0.5 && MARK_Y < BUTT_TOP);
  assert.ok(MARK_R > 0 && MARK_R < halfWidthAt(MARK_Y));
  assert.equal(halfWidthAt(BUTT_TOP + 0.01), 0);
  assert.ok(halfWidthAt(0.1) > halfWidthAt(1.5), 'the mound is wider at its foot');
});

test('a full draw at the mark in still air hits the prick', () => {
  const r = resolve({ aim: atMark }, noScatter());
  assert.equal(r.kind, 'butt');
  assert.ok(r.dist < 1e-9);
  assert.equal(r.white, true);
});

test('an arrow loosed before full draw lands shorter than a full draw', () => {
  const full = resolve({ aim: atMark, draw: 1 }, noScatter());
  const part = resolve({ aim: atMark, draw: 0.9 }, noScatter());
  assert.equal(part.kind, 'short');
  assert.ok(part.z < 0 && part.y <= full.y);
});

test('drawing takes DRAW_TIME to reach full draw', () => {
  assert.equal(drawAt(0), 0);
  assert.ok(drawAt(DRAW_TIME / 2) < 1);
  assert.equal(drawAt(DRAW_TIME), 1);
});

test('the wobble grows the longer a full draw is held', () => {
  for (let h = 0; h < MAX_HOLD; h += 0.25) assert.ok(wobbleAmp(h + 0.25) > wobbleAmp(h));
});

test('an arm that gives at the hold limit sends the arrow short', () => {
  const r = resolve({ aim: atMark, draw: CREEP_DRAW }, noScatter());
  assert.equal(r.kind, 'short');
});

test('a side wind from the left moves the strike to the right', () => {
  const r = resolve({ aim: atMark, wind: { cross: 2, head: 0 } }, noScatter());
  assert.ok(Math.abs(r.x - 2 * DRIFT) < 1e-9 && r.x > 0);
});

test('a following wind lands the arrow higher than still air', () => {
  const calm = resolve({ aim: atMark }, noScatter());
  const behind = resolve({ aim: atMark, wind: { cross: 0, head: 1 } }, noScatter());
  const face = resolve({ aim: atMark, wind: { cross: 0, head: -1 } }, noScatter());
  assert.ok(behind.y > calm.y && face.y < calm.y);
});

test('the wind changes during a single aim', () => {
  const w = newWind(() => 0.3);
  const a = windAt(w, 0), b = windAt(w, 1.5);
  assert.notEqual(a.cross, b.cross);
});

test('every arrow resolves to exactly one of butt, short, over, wide', () => {
  let s = 7; const rng = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const seen = new Set();
  for (let i = 0; i < 4000; i++) {
    const r = resolve({ aim: { x: (rng() - 0.5) * 6, y: rng() * 4 - 0.5 }, draw: 0.97 + rng() * 0.03, wind: { cross: (rng() - 0.5) * 8, head: (rng() - 0.5) * 4 } }, rng);
    assert.ok(['butt', 'short', 'over', 'wide'].includes(r.kind), r.kind);
    assert.ok(Number.isFinite(r.dist) && r.dist >= 0);
    if (r.kind === 'butt') assert.ok(Math.abs(r.x) <= halfWidthAt(r.y) && r.y <= BUTT_TOP);
    seen.add(r.kind);
  }
  assert.deepEqual([...seen].sort(), ['butt', 'over', 'short', 'wide']);
});

test('the rival aims off for the wind', () => {
  const a = rivalAim({ cross: 3, head: 0 }, { read: 0, aim: 0 });
  assert.ok(Math.abs(a.x + 3 * DRIFT) < 1e-9, 'aims left into a wind from the left');
  const r = resolve({ aim: a, wind: { cross: 3, head: 0 } }, noScatter());
  assert.ok(r.dist < 1e-9);
});

test('the rival reads the wind with error', () => {
  let s = 11; const rng = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const xs = Array.from({ length: 50 }, () => rivalAim({ cross: 2, head: 0 }, RIVAL.skill, rng).x);
  assert.ok(new Set(xs.map((x) => x.toFixed(3))).size > 40);
});

test('an end is two arrows each, alternating, you first', () => {
  assert.deepEqual(order(), ['you', 'rival', 'you', 'rival']);
});

test('the rival leads every other end', () => {
  assert.deepEqual([0, 1, 2, 3].map(leadOf), ['you', 'rival', 'you', 'rival']);
  assert.deepEqual(order('rival'), ['rival', 'you', 'rival', 'you']);
});

test('a match goes to the first to five points', () => {
  assert.equal(MATCH_TO, 5);
  assert.equal(matchWinner({ you: 4, rival: 4 }), null);
  assert.equal(matchWinner({ you: 5, rival: 3 }), 'you');
  assert.equal(matchWinner({ you: 6, rival: 4 }), 'you', 'a two-point end can carry past five');
  assert.equal(matchWinner({ you: 2, rival: 5 }), 'rival');
});

test('a lost match is a rematch, a won one brings the next rival, the third ends the day', () => {
  assert.equal(RIVALS.length, 3);
  assert.equal(nextRival(0, 'rival'), 0);
  assert.equal(nextRival(0, 'you'), 1);
  assert.equal(nextRival(1, 'you'), 2);
  assert.equal(nextRival(2, 'rival'), 2);
  assert.equal(nextRival(2, 'you'), 'done');
});

test('each rival reads the wind better than the last', () => {
  for (let i = 1; i < RIVALS.length; i++) {
    assert.ok(RIVALS[i].skill.read < RIVALS[i - 1].skill.read);
    assert.ok(RIVALS[i].skill.aim <= RIVALS[i - 1].skill.aim);
    assert.ok(RIVALS[i].wind >= RIVALS[i - 1].wind);
  }
});

test('a steady archer wins fewer ends against each rival in turn', () => {
  let s = 17; const rng = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const steady = { read: 0.9, aim: 0.15 };
  const rates = RIVALS.map((rv) => {
    let wins = 0; const N = 1500;
    for (let e = 0; e < N; e++) {
      const wind = newWind(rng, rv.wind);
      const arrows = order(leadOf(e)).map((who) => {
        const sk = who === 'you' ? steady : rv.skill;
        return { who, dist: resolve({ aim: rivalAim(wind, sk, rng), wind }, rng).dist };
      });
      if (scoreEnd(arrows).winner === 'you') wins++;
    }
    return wins / N;
  });
  for (let i = 1; i < rates.length; i++) assert.ok(rates[i] < rates[i - 1] - 0.05, `win rates ${rates.map((r) => r.toFixed(2))}`);
  assert.ok(rates[0] > 0.55 && rates[2] < 0.45, `win rates ${rates.map((r) => r.toFixed(2))}`);
});

test('the nearest arrow wins the end', () => {
  const e = scoreEnd([{ who: 'you', dist: 0.5 }, { who: 'rival', dist: 0.2 }, { who: 'you', dist: 0.9 }, { who: 'rival', dist: 1.2 }]);
  assert.equal(e.winner, 'rival');
});

test('the winner scores one per arrow nearer than the loser’s nearest', () => {
  assert.equal(scoreEnd([{ who: 'you', dist: 0.1 }, { who: 'rival', dist: 0.5 }, { who: 'you', dist: 0.3 }, { who: 'rival', dist: 0.6 }]).points, 2);
  assert.equal(scoreEnd([{ who: 'you', dist: 0.1 }, { who: 'rival', dist: 0.5 }, { who: 'you', dist: 0.7 }, { who: 'rival', dist: 0.6 }]).points, 1);
});

test('the marker calls short, over, wide and white', () => {
  assert.match(callArrow({ kind: 'short', z: -10 }), /^Short by 11 yards/);
  assert.match(callArrow({ kind: 'over', z: 5 }), /^Over/);
  assert.match(callArrow({ kind: 'short', z: -0.5 }), /^Short by 1 yard$/);
  assert.match(callArrow({ kind: 'over', z: 0.3 }), /^Over the butt, 1 yard beyond$/);
  assert.match(callArrow({ kind: 'wide', x: 2 }), /right/);
  assert.match(callArrow({ kind: 'butt', dist: 0.1, white: true }), /white/);
});

test('wind words name the side it blows from', () => {
  assert.match(describeWind({ cross: 3, head: 0 }), /from your left/);
  assert.match(describeWind({ cross: -1, head: 0 }), /from your right/);
  assert.match(describeWind({ cross: 0, head: -1.5 }), /in your face/);
  assert.equal(describeWind({ cross: 0.1, head: 0.1 }), 'almost no wind');
});

test('every source URL appears on the page', () => {
  const html = readFileSync(new URL('../experiments/at-the-butts/index.html', import.meta.url), 'utf8');
  for (const [, url] of Object.values(sources)) assert.ok(html.includes(url), `missing ${url}`);
});

test('the page labels the scoring as a reconstruction', () => {
  const html = readFileSync(new URL('../experiments/at-the-butts/index.html', import.meta.url), 'utf8');
  assert.match(html, /reconstruction/i);
});

test('the page does not credit Ascham with flags or smoke as wind cues', () => {
  const html = readFileSync(new URL('../experiments/at-the-butts/index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(html, /Ascham[^.]*\b(flag|pennant|smoke)/i);
});

test('a side wind keeps its side through an end, gusts and all, at every match strength', () => {
  let s = 3; const rng = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 300; i++) {
    const w = newWind(rng, RIVALS[i % 3].wind);
    for (let t = 0; t < 120; t += 0.37) assert.equal(Math.sign(windAt(w, t).cross), Math.sign(w.cross));
  }
});

test('the mark stands beyond eleven score, as the 1541 Act required of a man over 24', async () => {
  const { RANGE_M } = await import('../experiments/at-the-butts/rules.mjs');
  assert.ok(RANGE_M > 220 * 0.9144, `${RANGE_M} m is not beyond 220 yards`);
});

test('the butt view has a place for every arrow, overs included', async () => {
  const { buttSpot } = await import('../experiments/at-the-butts/scene.mjs');
  let s = 5; const rng = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const kinds = new Set();
  for (let i = 0; i < 3000; i++) {
    const r = resolve({ aim: { x: (rng() - 0.5) * 6, y: rng() * 4 - 0.5 }, draw: 0.97 + rng() * 0.03, wind: { cross: (rng() - 0.5) * 8, head: (rng() - 0.5) * 4 } }, rng);
    const spot = buttSpot(r);
    assert.ok(spot && Number.isFinite(spot.x) && Number.isFinite(spot.y), `${r.kind} has no spot`);
    assert.ok(spot.x >= 0 && spot.x <= 1600 && spot.y >= 0 && spot.y <= 900, `${r.kind} spot off the picture`);
    kinds.add(r.kind);
  }
  assert.equal(kinds.size, 4);
});

test('the page names every rival as invented', () => {
  const html = readFileSync(new URL('../experiments/at-the-butts/index.html', import.meta.url), 'utf8');
  const note = html.match(/<li>[^<]*invented[^<]*<\/li>/)?.[0] ?? '';
  for (const r of RIVALS) assert.ok(note.includes(r.name), `${r.name} is not named in the invented-things note`);
});

test('the two lights flank the white and stand on the turf', () => {
  for (const lx of NIGHT.lights) {
    assert.ok(Math.abs(lx) > MARK_R, 'a light sits outside the white');
    assert.ok(Math.abs(lx) < halfWidthAt(MARK_Y), 'a light sits on the butt');
  }
  assert.equal(NIGHT.lights[0], -NIGHT.lights[1], 'the prick is midway between them');
});

test('the night round scores three for the white and one for the rest of the butt', () => {
  const s = nightScore([
    { kind: 'butt', white: true }, { kind: 'butt', white: false }, { kind: 'short', white: false },
    { kind: 'over', white: false }, { kind: 'butt', white: true }, { kind: 'wide', white: false },
  ]);
  assert.deepEqual(s, { white: 2, butt: 3, points: 7, of: 18 });
});

test('at night you hear the arrow but are told nothing of where it struck', () => {
  const sounds = ['butt', 'short', 'over', 'wide'].map((kind) => heardArrow({ kind, x: 1.2, z: 30, dist: 0.4 }));
  assert.equal(new Set(sounds.slice(0, 3)).size, 3, 'butt, short and over sound different');
  assert.equal(sounds[2], sounds[3], 'over and wide both vanish into the dark');
  for (const t of sounds) assert.doesNotMatch(t, /\d|left|right|white|inch|yard/i);
});

test('the night wind is felt in words, without numbers', () => {
  assert.match(feltWind({ cross: 2, head: 0 }), /^You feel a steady side wind from your left/);
  assert.equal(feltWind({ cross: 0.1, head: 0 }), 'You feel almost no wind');
  assert.doesNotMatch(feltWind({ cross: -3.3, head: 1.2 }), /\d/);
});

test('the night wind keeps its side through the round', () => {
  let s = 9; const rng = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 200; i++) {
    const w = newWind(rng, NIGHT.wind);
    for (let t = 0; t < 120; t += 0.37) assert.equal(Math.sign(windAt(w, t).cross), Math.sign(w.cross));
  }
});

test('the page quotes Ascham on the two lights and says where we put them', () => {
  const html = readFileSync(new URL('../experiments/at-the-butts/index.html', import.meta.url), 'utf8');
  assert.match(html, /shoote at \.ii\. lightes/);
  assert.match(html, /a good shooter tolde me ones/);
  assert.match(html, /does not say where the two lights stood/);
});
