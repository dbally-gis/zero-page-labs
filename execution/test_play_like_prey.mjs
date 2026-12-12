import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CATCH_HOLD_S, COATS, DT, EDGE_M, ROOM, ROUND_S, RULES, TOYS, fill, freshness, holdsToy, newCat, step, summary, switchToy } from '../experiments/play-like-prey/cat.mjs';

const pageData = JSON.parse(readFileSync(new URL('../experiments/play-like-prey/data/page.json', import.meta.url), 'utf8'));
const html = readFileSync(new URL('../experiments/play-like-prey/index.html', import.meta.url), 'utf8');
const ui = readFileSync(new URL('../experiments/play-like-prey/play-like-prey.mjs', import.meta.url), 'utf8');
const sourcesById = Object.fromEntries(pageData.sources.map(s => [s.id, s]));
const TOY_IDS = Object.keys(TOYS);

// ---------- helpers ----------
// Drive a cat with a toy path: path(t, cat) -> {x, y}. `hold` repeats each position for n steps (a slow input device).
function run(path, { seconds = 10, seed = 1, coat = 'tabby', cat = newCat({ seed, coat }), onStep, each, hold = 1 } = {}) {
  const phases = new Set();
  const trace = [];
  let held = null;
  for (let i = 0; i < Math.round(seconds / DT); i++) {
    each?.(cat, i);
    const pos = path(cat.t, cat);
    if (i % hold === 0) held = pos;
    step(cat, held);
    phases.add(cat.phase);
    trace.push(cat.interest);
    onStep?.(cat);
  }
  return { cat, phases, trace };
}
const scoreOf = (path, opts = {}) => summary(run(path, { seconds: ROUND_S, seed: 7, ...opts }).cat).score;
const meanScore = (make, opts = {}) => {
  let s = 0;
  for (let seed = 1; seed <= 6; seed++) s += summary(run(make(), { seconds: ROUND_S, seed, ...opts }).cat).score;
  return s / 6;
};

// Prey-like play: dash (now and then a long run, now and then back past the cat) then freeze. Built around the cat.
function dart({ v = 3, freeze = 1, y = 0.05 } = {}) {
  let seg = null;
  return (t, c) => {
    if (!seg || t >= seg.end) {
      const k = seg ? seg.k + 1 : 0;
      const from = seg ? seg.to : { x: c.x + 1 };
      const dir = k % 4 === 3 ? -1 : 1;
      const reach = k % 5 === 4 ? 2.6 : 0.8 + 0.5 * (k % 3);
      const toX = Math.min(c.roomW - 0.4, Math.max(0.4, c.x + c.facing * dir * reach));
      const moveS = Math.abs(toX - from.x) / v;
      seg = { k, from, to: { x: toX }, start: t, moveEnd: t + moveS, end: t + moveS + freeze };
    }
    const u = seg.moveEnd > seg.start ? Math.min(1, (t - seg.start) / (seg.moveEnd - seg.start)) : 1;
    return { x: seg.from.x + (seg.to.x - seg.from.x) * u, y };
  };
}
const sweep = () => t => ({ x: 3 + 1.2 * Math.sin(t * 1.5), y: 0.05 });
const still = () => () => ({ x: 3, y: 0.05 });
const high = (y = 2.2) => t => ({ x: 3 + 0.8 * Math.sin(t * 2) * (Math.floor(t) % 2), y });
const rotateEvery = s => (c, i) => { if (i && i % Math.round(s / DT) === 0) switchToy(c, TOY_IDS[(i / Math.round(s / DT)) % 3]); };

// ---------- the round ----------
test('a round lasts 60 seconds', () => assert.equal(ROUND_S, 60));

test('the same seed and inputs replay exactly', () => {
  assert.deepEqual(run(dart(), { seed: 4 }).trace, run(dart(), { seed: 4 }).trace);
});

test('the coat is cosmetic: identical inputs give identical interest for every coat', () => {
  const traces = COATS.map(coat => run(dart(), { seconds: 20, coat, seed: 9 }).trace);
  for (const t of traces.slice(1)) assert.deepEqual(t, traces[0]);
});

// ---------- what the page teaches: the ranking must come out right ----------
test('prey-like darting beats slow dragging, sweeping, a still toy and out-of-reach play', () => {
  const good = meanScore(() => dart({ v: 3 }));
  assert.ok(good >= 45, `darting scored ${good}`);
  for (const [name, make] of [['slow drag', () => t => ({ x: 3 + 1.5 * Math.sin(t * 0.4), y: 0.05 })], ['sweep', sweep], ['still', still], ['high darts', () => dart({ y: 2.2 })], ['high bob', () => (t, c) => ({ x: c.x + 0.3, y: 1.2 + 0.8 * Math.abs(Math.sin(t * 3)) })]]) {
    const s = meanScore(make);
    assert.ok(s < good / 2.5, `${name} scored ${s} against darting ${good}`);
  }
});

test('fast and medium darts both count: speed is not what matters', () => {
  const fast = meanScore(() => dart({ v: 5 }));
  const medium = meanScore(() => dart({ v: 1.5 }));
  assert.ok(Math.abs(fast - medium) < 15, `fast ${fast} vs medium ${medium}`);
});

test('rotating toys during a round beats sticking with one', () => {
  const same = meanScore(() => dart());
  const rotated = meanScore(() => dart(), { each: (c, i) => { if (i === 1200) switchToy(c, 'mouse'); if (i === 2400) switchToy(c, 'ribbon'); } });
  assert.ok(rotated > same + 5, `rotated ${rotated} vs same ${same}`);
});

test('a slower screen gives nearly the same score for the same hand motion', () => {
  const fast = meanScore(() => dart());
  for (const hold of [2, 3]) {
    const slow = meanScore(() => dart(), { hold });
    assert.ok(slow > fast * 0.75, `hold ${hold}: ${slow} vs ${fast}`);
  }
});

// ---------- tricks that are not dashes ----------
test('a twitch or a teleport never counts as a dash', () => {
  for (const [name, path] of [['twitch', t => ({ x: 3 + (Math.floor(t / 0.25) % 2) * 0.02, y: 0.05 })], ['teleport', t => ({ x: Math.floor(t / 0.3) % 2 ? 1 : 5, y: 0.05 })]]) {
    assert.equal(run(path, { seconds: 10 }).cat.log.dashes, 0, name);
  }
});

test('a quick human flick (1.5 m in 0.2 s, then a stop) counts as a dash', () => {
  const path = t => { const k = Math.floor(t / 1.2), u = t % 1.2; return { x: 1.5 + 1.5 * (k % 2) + (u < 0.2 ? (k % 2 ? -1 : 1) * 7.5 * u : (k % 2 ? -1.5 : 1.5)), y: 0.05 }; };
  assert.ok(run(path, { seconds: 8 }).cat.log.dashes >= 6);
});

// ---------- the sourced rules ----------
test('a dash away from the cat earns more than the same dash toward it', () => {
  const gainOf = toward => {
    const cat = newCat(); cat.x = 2; cat.phase = 'bored'; cat.interest = 0.5;
    const from = toward ? 4 : 3, to = toward ? 3 : 4;
    const hold = c => { c.x = 2; c.phase = 'frustrated'; c.phaseT = 0; }; // keep the cat where it is
    run(t => ({ x: t < 0.1 ? from : t < 0.4 ? from + (to - from) * (t - 0.1) / 0.3 : to, y: 0.05 }), { seconds: 0.7, cat, each: hold });
    return cat.interest;
  };
  const away = gainOf(false), toward = gainOf(true);
  assert.ok(away - toward > RULES.dashGain.value * 0.3, `away ${away} vs toward ${toward}`);
});

test('a dash only earns when it ends within reach', () => {
  const dashAt = y => { const cat = newCat(); cat.phase = 'bored'; run(t => ({ x: t < 0.3 ? 3 + t * 3 : 3.9, y }), { seconds: 0.7, cat }); return cat.log.dashes; };
  assert.equal(dashAt(0.05), 1);
  assert.equal(dashAt(RULES.reachM.value + 0.2), 0);
});

test('only one dash counts per second', () => {
  const cat = newCat(); cat.phase = 'bored';
  run(t => ({ x: 2 + (Math.floor(t / 0.4) % 2) * 0.5, y: 0.05 }), { seconds: 4, cat }); // a dash every 0.4 s
  assert.ok(cat.log.dashes <= 4 && cat.log.dashes >= 3, `dashes ${cat.log.dashes}`);
});

test('a stop within range after moving sets off a pounce', () => {
  const cat = newCat(); cat.x = 2; cat.interest = 0.6; cat.phase = 'wiggle'; cat.phaseT = 1;
  const { phases } = run(t => ({ x: 2.8 + (t < 0.6 ? 0.4 * t : 0.24), y: 0.05 }), { seconds: 1.2, cat });
  assert.ok(phases.has('pounce'));
});

test('the cat never wiggles forever: it pounces by the wiggle limit', () => {
  const cat = newCat(); cat.x = 2; cat.interest = 0.9; cat.phase = 'wiggle'; cat.phaseT = 0; cat.sinceMove = 0;
  run(t => ({ x: 2.9 + (Math.floor(t / 0.24) % 2) * 0.3, y: 0.05 }), { seconds: RULES.wiggleLimit.value + 0.2, cat });
  assert.ok(cat.log.pounces >= 1);
});

test('a toy that has not moved for 3 s is no longer hunted', () => {
  const { cat } = run(still(), { seconds: 30, cat: Object.assign(newCat(), { interest: 0.9 }) });
  assert.equal(cat.log.pounces, 0);
  assert.ok(['watch', 'bored'].includes(cat.phase));
});

test('a toy held out of reach cannot be pounced on and builds frustration', () => {
  const { cat } = run(high(), { seconds: 15 });
  assert.equal(cat.log.pounces, 0);
  assert.ok(cat.frustration > 0.3, `frustration ${cat.frustration}`);
  const eager = newCat(); eager.x = 2; eager.interest = 0.9; eager.phase = 'wiggle'; eager.phaseT = 1; eager.stillT = 1;
  run(t => ({ x: 2.6 + 0.3 * (t < 0.3 ? t : 0.3), y: RULES.reachM.value + 0.1 }), { seconds: 3, cat: eager });
  assert.equal(eager.log.pounces, 0);
});

test('a cat goes through stalk, chase, wiggle and pounce in an ordinary round', () => {
  const { phases, cat } = run(dart(), { seconds: 30 });
  for (const p of ['stalk', 'chase', 'wiggle', 'pounce']) assert.ok(phases.has(p), `missing ${p}: ${[...phases]}`);
  assert.ok(cat.log.chase > 0.3, `chase ${cat.log.chase}`);
});

test('the cat chases a toy running away, and stalks a distant still toy slowly, faster as it closes in', () => {
  const stalkSpeedAt = x => { const c = newCat(); c.x = x; c.interest = 0.9; c.phase = 'stalk'; c.sinceMove = 0; step(c, { x: 5.5, y: 0.05 }); step(c, { x: 5.5, y: 0.05 }); return c; };
  const far = stalkSpeedAt(1), mid = stalkSpeedAt(3.2), near = stalkSpeedAt(4.1);
  assert.equal(far.phase, 'stalk');
  assert.ok(far.speed < 1, `a distant still toy is approached slowly: ${far.speed}`);
  assert.ok(far.speed < mid.speed && mid.speed < near.speed, `${far.speed} < ${mid.speed} < ${near.speed}`);
  const flee = newCat(); flee.x = 1; flee.interest = 0.9; flee.phase = 'stalk'; flee.sinceMove = 0;
  run(t => ({ x: 3.5 + 2 * t, y: 0.05 }), { seconds: 0.3, cat: flee });
  assert.equal(flee.phase, 'chase');
  assert.equal(flee.speed, RULES.chaseSpeed.value);
});

test('a bit under half of the pounces that land on the toy catch it', () => {
  let landed = 0, caught = 0;
  for (let seed = 1; seed <= 400; seed++) {
    const cat = newCat({ seed }); cat.x = 2; cat.interest = 0.8; cat.phase = 'wiggle'; cat.phaseT = 1; cat.stillT = 1; cat.sinceMove = 0.5;
    run(() => ({ x: 2.6, y: 0.05 }), { seconds: 0.6, cat });
    const ev = cat.log.events.find(e => e.kind === 'catch' || e.kind === 'miss');
    if (!ev) continue;
    landed += 1;
    if (ev.kind === 'catch') caught += 1;
  }
  assert.ok(landed > 350, `only ${landed} landed`);
  assert.ok(caught / landed > 0.38 && caught / landed < 0.5, `rate ${caught / landed}`);
});

test('a pounce that lands where the toy no longer is always misses', () => {
  for (let seed = 1; seed <= 50; seed++) {
    const cat = newCat({ seed }); cat.x = 2; cat.interest = 0.8; cat.phase = 'wiggle'; cat.phaseT = 1; cat.stillT = 1; cat.sinceMove = 0.5;
    run(t => ({ x: t < DT * 2 ? 2.6 : 4.5, y: 0.05 }), { seconds: 0.6, cat });
    assert.equal(cat.log.catches, 0);
  }
});

test('a toy right by either wall can still be caught', () => {
  for (const wall of [0, ROOM.w]) {
    let caught = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const cat = newCat({ seed }); cat.x = wall ? ROOM.w - 1.2 : 1.2; cat.interest = 0.9; cat.phase = 'wiggle'; cat.phaseT = 1; cat.stillT = 1; cat.sinceMove = 0.5;
      run(() => ({ x: wall, y: 0.05 }), { seconds: 0.7, cat });
      caught += cat.log.catches;
    }
    assert.ok(caught > 5, `wall ${wall}: ${caught} catches`);
  }
});

test('frustration starts on the third miss in a row, lasts about 2 s, and needs three new misses to return', () => {
  const cat = newCat(); cat.rand = () => 0.99;
  const spells = [];
  let longest = 0, cur = 0;
  run(dart(), { seconds: 50, cat, onStep: c => {
    if (c.phase === 'frustrated' && c.phaseT === 0) spells.push(c.log.misses);
    cur = c.phase === 'frustrated' ? cur + DT : 0; longest = Math.max(longest, cur);
  } });
  assert.equal(spells[0], 3);
  assert.equal(RULES.missesToFrustrated.value, 3);
  assert.ok(spells.length >= 2, `spells ${spells}`);
  for (let i = 1; i < spells.length; i++) assert.ok(spells[i] - spells[i - 1] >= 3, `${spells}`);
  assert.ok(longest > 1.5 && longest < 2.5, `frustrated for ${longest}`);
});

test('frustration drags interest down, and a catch clears it and lifts interest', () => {
  const a = Object.assign(newCat(), { frustration: 1, interest: 0.5, phase: 'bored' });
  const b = Object.assign(newCat(), { interest: 0.5, phase: 'bored' });
  run(still(), { seconds: 2, cat: a }); run(still(), { seconds: 2, cat: b });
  assert.ok(a.interest < b.interest - 0.05);
  const c = newCat(); c.rand = () => 0; c.frustration = 0.75; c.x = 2; c.interest = 0.5; c.phase = 'wiggle'; c.phaseT = 1; c.stillT = 1; c.sinceMove = 0.5;
  let before = 0;
  run(() => ({ x: 2.6, y: 0.05 }), { seconds: 0.6, cat: c, onStep: k => { if (k.phase === 'pounce') before = k.interest; } });
  assert.equal(c.log.catches, 1);
  assert.equal(c.frustration, 0);
  assert.ok(c.interest > before + RULES.catchGain.value * 0.8);
});

test('a catch is held for about 1.6 s, and the toy\'s motion means nothing while it is held', () => {
  const c = newCat(); c.rand = () => 0; c.x = 2; c.interest = 0.8; c.phase = 'wiggle'; c.phaseT = 1; c.stillT = 1; c.sinceMove = 0.5;
  let held = 0, done = false;
  run(t => ({ x: c.phase === 'catch' ? 2.6 + 0.8 * Math.sin(t * 20) : 2.6, y: 0.05 }), { seconds: 4, cat: c, onStep: k => {
    if (k.phase === 'catch' && !done) held += DT; else if (held > 0) done = true;
  } });
  assert.ok(Math.abs(held - CATCH_HOLD_S) < 0.1, `held ${held}`);
  assert.ok(holdsToy(Object.assign(newCat(), { phase: 'catch' })));
  assert.equal(c.log.steady, 0, 'wild motion while held did not count');
});

test('playing with the same toy wears off; a fresher toy gives a bigger boost than a well-used one', () => {
  const { cat } = run(dart(), { seconds: 30 });
  assert.ok(freshness(cat) < 0.5);
  assert.equal(freshness(cat, 'mouse'), 1);
  const boostTo = exposure => { const c = newCat(); c.interest = 0.2; c.exposure.wand = 40; c.exposure.mouse = exposure; switchToy(c, 'mouse'); return c.interest - 0.2; };
  assert.ok(boostTo(0) > boostTo(30) + 0.1, `${boostTo(0)} vs ${boostTo(30)}`);
  assert.equal(boostTo(40), 0);
});

test('switching back and forth between two used toys gives almost nothing', () => {
  const c = newCat(); c.interest = 0.2; c.exposure = { wand: 20, mouse: 20, ribbon: 20 };
  for (let i = 0; i < 10; i++) switchToy(c, i % 2 ? 'wand' : 'mouse');
  assert.ok(c.interest < 0.25, `interest ${c.interest}`);
  assert.equal(c.log.switches, 0);
});

test('the ribbon holds less interest than the wand for the same play', () => {
  const play = toy => { const c = newCat({ seed: 3 }); c.toy = toy; run(dart(), { seconds: 20, cat: c }); return c.log.interestSum; };
  assert.ok(play('ribbon') < play('wand'));
});

test('a still toy costs interest after 2 s; a never-stopping one after 3 s', () => {
  const s = newCat(); s.phase = 'bored';
  run(still(), { seconds: 4, cat: s });
  assert.ok(s.log.still > 1.5 && s.log.still < 2.5, `still ${s.log.still}`);
  const m = newCat(); m.phase = 'bored';
  run(sweep(), { seconds: 5, cat: m });
  assert.ok(m.log.steady > 1.5 && m.log.steady < 2.5, `steady ${m.log.steady}`);
});

test('the cat lies down bored when interest falls low', () => {
  const { phases } = run(still(), { seconds: 30 });
  assert.ok(phases.has('bored'));
  const c = Object.assign(newCat(), { interest: RULES.boredBelow.value + 0.05, phase: 'watch' });
  step(c, { x: 3, y: 0.05 });
  assert.notEqual(c.phase, 'bored');
  c.interest = RULES.boredBelow.value - 0.01; step(c, { x: 3, y: 0.05 });
  assert.equal(c.phase, 'bored');
});

test('the cat stays inside the room, for both room widths', () => {
  for (const roomW of [ROOM.w, 3.5]) for (const x of [0, roomW]) {
    const { cat } = run(() => ({ x, y: 0.05 }), { seconds: 10, cat: Object.assign(newCat({ roomW }), { interest: 0.9 }) });
    assert.ok(cat.x >= EDGE_M - 1e-9 && cat.x <= roomW - EDGE_M + 1e-9, `x ${cat.x} in ${roomW}`);
  }
});

// ---------- the end card ----------
test('the end card names what kept it interested and what cooled it off', () => {
  const good = summary(run(dart(), { seconds: ROUND_S, seed: 5 }).cat);
  for (const k of ['away', 'pauses', 'catch']) assert.ok(good.raised.some(r => r.key === k), `${k}: ${JSON.stringify(good.raised)}`);
  const sw = summary(run(sweep(), { seconds: ROUND_S }).cat);
  assert.ok(sw.bored.some(b => b.key === 'steady'));
  assert.ok(sw.bored.some(b => b.key === 'sameToy'));
  const once = summary(run(dart(), { seconds: ROUND_S, each: (c, i) => { if (i === 1800) switchToy(c, 'mouse'); } }).cat);
  assert.ok(once.raised.some(r => r.key === 'switch' && r.count === 1), JSON.stringify(once.raised));
});

test('dashes that mostly come toward the cat get their own line', () => {
  const cat = newCat(); cat.x = 1;
  const legs = [[5.5, 4.5], [4.5, 3.5], [3.5, 5.5]]; // two dashes toward the cat for every one away
  const path = t => { const [a, b] = legs[Math.floor(t / 1.5) % 3], u = t % 1.5; return { x: u < 0.4 ? a + (b - a) * u / 0.4 : b, y: 0.05 }; };
  const s = summary(run(path, { seconds: ROUND_S, cat, each: c => { c.x = 1; } }).cat);
  assert.ok(s.bored.some(b => b.key === 'toward'), JSON.stringify(s.bored));
});

test('no pounce and no catch get their own honest lines', () => {
  const never = summary(run(high(), { seconds: ROUND_S }).cat);
  assert.ok(never.bored.some(r => r.key === 'noPounce'));
  assert.ok(!never.bored.some(r => r.key === 'noCatch'));
  const missOnly = newCat(); missOnly.rand = () => 0.99;
  const s = summary(run(dart(), { seconds: ROUND_S, cat: missOnly }).cat);
  assert.ok(s.bored.some(b => b.key === 'noCatch'));
});

test('every end-card key the model can produce has a line, and every line reads cleanly', () => {
  const keys = new Set();
  const plays = [[dart(), {}], [sweep(), {}], [still(), {}], [high(), {}], [dart(), { each: (c, i) => { if (i === 600) switchToy(c, 'mouse'); } }]];
  for (const [path, opts] of plays) {
    const s = summary(run(path, { seconds: ROUND_S, seed: 2, ...opts }).cat);
    for (const r of [...s.raised, ...s.bored]) {
      keys.add(r.key);
      assert.ok(pageData.endCard[r.key], r.key);
      const text = fill(pageData.endCard[r.key].text, r);
      assert.doesNotMatch(text, /[{}]|\b1 times\b|\b0 times\b|\b1 misses\b/, `${r.key}: ${text}`);
    }
  }
  assert.ok(keys.size >= 8, [...keys].join());
});

test('counting words and units read naturally', () => {
  assert.equal(fill('{times}', { count: 1 }), 'once');
  assert.equal(fill('{times}', { count: 2 }), 'twice');
  assert.equal(fill('{times}', { count: 5 }), '5 times');
  assert.equal(fill('{misses}', { count: 1 }), '1 miss');
  assert.equal(fill('{n} s', { seconds: 12.6 }), '13 s');
  for (const [k, line] of Object.entries(pageData.endCard)) if (line.text.includes('{n}')) assert.match(line.text, /\{n\} s\b/, `${k} must say seconds`);
});

// ---------- the page's honesty ----------
test('rules either cite a finding or are explicitly our assumption, and every number is labelled ours', () => {
  const assumptions = ['startInterest', 'fade', 'towardShare', 'dashMinM', 'dashEveryS', 'stillSpeed', 'jumpM', 'missesToFrustrated', 'frustrationFade', 'ribbonAppeal', 'reachM', 'stalkAt', 'boredBelow', 'closePounceM', 'wiggleLimit', 'landM', 'wiggleRange', 'minWiggleS', 'pounceS', 'catchHoldS'];
  for (const [k, r] of Object.entries(RULES)) {
    assert.ok('source' in r && 'value' in r && r.unit, k);
    if (r.source === null) assert.ok(assumptions.includes(k), `${k} has no source but is not a listed assumption`);
    else assert.ok(sourcesById[r.source], `${k}: ${r.source} not shipped`);
  }
  for (const k of assumptions) assert.equal(RULES[k].source, null, k);
  assert.match(ui, /el\('span', 'ours', 'our choice'\)/, 'the rules table labels every number');
  assert.match(html, /Every number in the table is our own choice/);
});

test('toys cite sources where they have one, and the ribbon is our assumption', () => {
  assert.equal(TOYS.ribbon.source, null);
  for (const k of ['wand', 'mouse']) assert.ok(sourcesById[TOYS[k].source], k);
});

test('end-card and fact lines cite the right sources and keep their hedges', () => {
  for (const [k, line] of Object.entries(pageData.endCard)) assert.ok(line.sources.length, `${k} has no source`);
  assert.deepEqual(pageData.endCard.still.sources, ['moving-toys-preferred']);
  assert.ok(pageData.endCard.noCatch.sources.includes('laser-no-catch-frustration'));
  assert.match(pageData.endCard.toward.text, /In our model/);
  assert.match(pageData.endCard.toward.text, /our assumption/);
  assert.match(pageData.endCard.away.text, /appears to be/);
  const cecchetti = pageData.facts.find(f => f.sources.includes('play-reduces-predation'));
  assert.match(sourcesById['play-reduces-predation'].quote, /36% and 25%, respectively/);
  assert.match(cecchetti.text, /object play[^.]*25 %/, 'play is the 25 %');
  assert.match(cecchetti.text, /food cut it by 36 %/, 'food is the 36 %');
  for (const s of pageData.sources) assert.ok(!('claim' in s) && s.quote.length > 10 && s.url.startsWith('https://'), s.id);
});

test('every number in the end card and fact cards comes from a cited quote (or a model rule for "our model" lines)', () => {
  const nums = text => (String(text).match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map(n => n.replace(/,/g, ''));
  const ruleNums = new Set(Object.values(RULES).flatMap(r => nums(r.value)).concat(nums(ROUND_S)));
  const check = (who, text, ids, allowRules) => {
    const ok = new Set(ids.flatMap(id => nums(sourcesById[id].quote)));
    if (allowRules) ruleNums.forEach(n => ok.add(n));
    for (const n of nums(text)) assert.ok(ok.has(n), `${who}: ${n} not in its cited quotes`);
  };
  for (const [k, line] of Object.entries(pageData.endCard)) check(k, line.text, line.sources, /our model/i.test(line.text));
  for (const f of pageData.facts) { check(f.title, f.text, f.sources, false); check(f.title, f.title, f.sources, false); }
});

test('a dash made while the cat holds the toy does not count', () => {
  const c = newCat(); c.rand = () => 0; c.x = 2; c.interest = 0.8; c.phase = 'wiggle'; c.phaseT = 1; c.stillT = 1; c.sinceMove = 0.5;
  let caughtAt = null, dashesAtCatch = null;
  run(t => {
    if (caughtAt === null) return { x: 2.6, y: 0.05 };
    const u = t - caughtAt; // during the hold: a full 1 m dash, then a stop
    return { x: 2.6 + Math.min(1, u / 0.3), y: 0.05 };
  }, { seconds: 2.2, cat: c, onStep: k => { if (k.phase === 'catch' && caughtAt === null) { caughtAt = k.t; dashesAtCatch = k.log.dashes; } } });
  assert.ok(caughtAt !== null);
  assert.equal(c.log.dashes, dashesAtCatch);
});

test('a toy creeping at 5 cm/s counts as still', () => {
  const c = newCat(); c.phase = 'bored';
  run(t => ({ x: 2 + 0.05 * t, y: 0.05 }), { seconds: 4, cat: c });
  assert.ok(c.log.still > 1.5, `still ${c.log.still}`);
});

test('every rule in the table has a name', () => {
  const block = ui.slice(ui.indexOf('const RULE_TEXT = {'), ui.indexOf('};', ui.indexOf('const RULE_TEXT = {')));
  for (const k of Object.keys(RULES)) assert.match(block, new RegExp(`\\b${k}: '`), `no name for ${k}`);
});

test('the page shows no score to beat', () => {
  assert.doesNotMatch(html, /e-score|average interest/i);
  assert.doesNotMatch(ui, /e-score|s\.score/);
  assert.match(html, /no score to beat/i);
});

test('frustration wears off, so a run of misses does not strand the cat', () => {
  const cat = Object.assign(newCat(), { frustration: 1, interest: 0.05, phase: 'bored' });
  let stalkedAt = null;
  run(dart(), { seconds: 40, cat, onStep: c => { if (stalkedAt === null && ['stalk', 'chase', 'wiggle'].includes(c.phase)) stalkedAt = c.t; } });
  assert.ok(stalkedAt !== null && stalkedAt < 30, `stalked again at ${stalkedAt}`);
  let stuck = 0;
  for (let seed = 1; seed <= 100; seed++) {
    let low = 0, longest = 0;
    run(dart({ freeze: 2 }), { seconds: ROUND_S, seed, onStep: c => { low = c.interest < 0.05 ? low + DT : 0; longest = Math.max(longest, low); } });
    if (longest >= 15) stuck += 1;
  }
  assert.ok(stuck <= 10, `${stuck} of 100 patient rounds stuck at zero for 15 s`);
});

test('the end card only says what happened', () => {
  const out = run(dart({ y: 2.2 }), { seconds: ROUND_S }).cat;
  assert.equal(out.log.away, 0, 'darts out of reach are not counted as darts away');
  const bob = run((t, c) => ({ x: 3, y: 0.05 + 0.6 * (Math.floor(t / 1.2) % 2) }), { seconds: ROUND_S, cat: Object.assign(newCat(), { x: 1 }) }).cat;
  assert.equal(bob.log.toward, 0, 'up-and-down movement is not toward the cat');
  const switched = summary(run(dart(), { seconds: ROUND_S, each: (c, i) => { if (i === 60) switchToy(c, 'mouse'); } }).cat);
  const line = switched.bored.find(b => b.key === 'sameToy');
  assert.ok(line && Math.round(line.seconds) === 59, `one toy for ${line?.seconds} s, not the whole round`);
  const rotated = summary(run(dart(), { seconds: ROUND_S, each: (c, i) => { if (i === 1200) switchToy(c, 'mouse'); if (i === 2400) switchToy(c, 'ribbon'); } }).cat);
  assert.ok(!rotated.bored.some(b => b.key === 'sameToy'));
  const inFlight = newCat(); inFlight.log.pounces = 1;
  assert.ok(!summary(inFlight).bored.some(b => b.key === 'noCatch'), 'no "never caught (0 misses)" line');
});

test('a jump spread over a slow frame (3 steps) is still a jump', () => {
  const cat = newCat(); cat.phase = 'bored';
  let i = 0;
  run(() => { const k = Math.floor(i / 90), f = Math.min(1, (i % 90) / 3); i++; const a = k % 2 ? 4.5 : 1.5, b = k % 2 ? 1.5 : 4.5; return { x: a + (b - a) * f, y: 0.05 }; }, { seconds: 10, cat });
  assert.equal(cat.log.dashes, 0);
});

// ---------- each rule acts at the size the table states ----------
const frozen = c => { c.x = 1; c.phase = 'frustrated'; c.phaseT = 0; }; // hold the cat still so only the rule acts

test('a move shorter than the dash minimum is not a dash', () => {
  const short = newCat(); run(t => ({ x: 3 + Math.min(0.1, t), y: 0.05 }), { seconds: 1, cat: short, each: frozen });
  const long = newCat(); run(t => ({ x: 3 + Math.min(0.3, t), y: 0.05 }), { seconds: 1, cat: long, each: frozen });
  assert.equal(short.log.dashes, 0);
  assert.equal(long.log.dashes, 1);
});

test('a still toy that suddenly moves gets the reflex boost', () => {
  const jumpAtDash = stillFor => {
    const c = newCat(); c.interest = 0.3;
    let last = c.interest, jump = null;
    run(t => ({ x: t < stillFor ? 3 : t < stillFor + 0.2 ? 3 + 2 * (t - stillFor) : 3.4, y: 0.05 }), { seconds: stillFor + 0.6, cat: c, each: frozen,
      onStep: k => { if (k.log.dashes === 1 && jump === null) jump = k.interest - last; last = k.interest; } });
    return jump;
  };
  const extra = jumpAtDash(2.5) - jumpAtDash(0.5);
  assert.ok(extra > RULES.reflexBoost.value * 0.7 && extra < RULES.reflexBoost.value * 1.1, `reflex extra ${extra}`); // toy freshness scales it a little
});

test('frustration pulls interest down at the stated rate', () => {
  const a = Object.assign(newCat(), { frustration: 1, interest: 0.5 });
  const b = Object.assign(newCat(), { interest: 0.5 });
  run(still(), { seconds: 2, cat: a, each: frozen }); run(still(), { seconds: 2, cat: b, each: frozen });
  const expected = RULES.frustrationDrag.value * 2 * (1 - RULES.frustrationFade.value); // frustration fades a little meanwhile
  assert.ok(Math.abs((b.interest - a.interest) - expected) < 0.03, `drag ${b.interest - a.interest} vs ${expected}`);
});

test('a moving toy within reach holds attention at the stated rate', () => {
  const near = newCat(); const far = newCat();
  const zig = y => t => ({ x: 3 + 0.4 * Math.sin(t * 4), y }); // never stops, so no dash; stays under 3 s
  run(zig(0.05), { seconds: 2.5, cat: near, each: frozen }); run(zig(RULES.reachM.value + 0.3), { seconds: 2.5, cat: far, each: frozen });
  const expected = RULES.watchGain.value * 2.5;
  assert.ok(Math.abs((near.interest - far.interest) - expected) < 0.03, `watch ${near.interest - far.interest} vs ${expected}`);
});

test('a toy that comes within half a metre is pounced on without a stop', () => {
  const cat = newCat(); cat.x = 2; cat.interest = 0.9; cat.phase = 'wiggle'; cat.phaseT = 0.5; cat.sinceMove = 0;
  run(t => ({ x: 2.4 + 0.05 * Math.sin(t * 30), y: 0.05 }), { seconds: 0.3, cat });
  assert.equal(cat.log.pounces, 1);
});

test('after a catch, the next dash is measured from where the toy was released', () => {
  const c = newCat(); c.rand = () => 0; c.x = 2; c.interest = 0.8; c.phase = 'wiggle'; c.phaseT = 1; c.stillT = 1; c.sinceMove = 0.5;
  let caught = null, released = null, dashes = null;
  run(t => {
    if (caught === null) return { x: 2.6, y: 0.05 };
    if (released === null) return { x: 3.6, y: 0.05 }; // moved while held: ignored
    return { x: 3.6 + Math.min(0.1, (t - released) * 0.5), y: 0.05 }; // then a tiny move: not a dash
  }, { seconds: 3.5, cat: c, onStep: k => {
    if (k.phase === 'catch' && caught === null) caught = k.t;
    if (caught !== null && released === null && k.phase !== 'catch') { released = k.t; dashes = k.log.dashes; }
  } });
  assert.ok(released !== null);
  assert.equal(c.log.dashes, dashes);
});

// ---------- end-card truth, line by line (fourth review) ----------
const cardOf = (log, extra = {}) => { const c = newCat(); c.t = ROUND_S; Object.assign(c.log, log); Object.assign(c, extra); return summary(c); };
const keysOf = s => [...s.raised, ...s.bored].map(r => r.key);

test('end-card thresholds: each line appears exactly when it should', () => {
  assert.ok(keysOf(cardOf({ away: 3, reachDashes: 3 })).includes('away'));
  assert.ok(!keysOf(cardOf({ away: 2, reachDashes: 2 })).includes('away'));
  assert.ok(keysOf(cardOf({ longestMove: 5 })).includes('steady'));
  assert.ok(!keysOf(cardOf({ longestMove: 4.9 })).includes('steady'));
  assert.ok(keysOf(cardOf({ longestStill: 4 })).includes('still'));
  assert.ok(!keysOf(cardOf({ longestStill: 3.9 })).includes('still'));
  assert.ok(keysOf(cardOf({ highUp: 5 })).includes('high'));
  assert.ok(!keysOf(cardOf({ highUp: 4.9 })).includes('high'));
  assert.ok(keysOf(cardOf({ toward: 5, away: 4 })).includes('toward'));
  assert.ok(!keysOf(cardOf({ toward: 5, away: 5 })).includes('toward'), 'toward only when it outnumbers away');
  assert.ok(keysOf(cardOf({}, { toyTime: { wand: 50, mouse: 10, ribbon: 0 } })).includes('sameToy'));
  assert.ok(!keysOf(cardOf({}, { toyTime: { wand: 49, mouse: 11, ribbon: 0 } })).includes('sameToy'));
  assert.ok(!keysOf(cardOf({ pounces: 6, catches: 2, misses: 4 })).includes('noCatch'), 'no "never caught" after catches');
  assert.ok(keysOf(cardOf({ pounces: 3, catches: 0, misses: 3 })).includes('noCatch'));
  assert.equal(cardOf({}, { toyTime: { wand: 58, mouse: 0.9, ribbon: 1.1 } }).toysUsed, 2);
});

test('the dash counts on the card agree: every away dash in reach is a dash in reach', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const { cat } = run(dart({ v: 6, freeze: 0.35 }), { seconds: ROUND_S, seed });
    assert.ok(cat.log.away + cat.log.toward <= cat.log.reachDashes, `seed ${seed}: ${cat.log.away}+${cat.log.toward} > ${cat.log.reachDashes}`);
  }
});

test('"kept moving" and "sat still" report the longest single stretch', () => {
  const c = newCat(); c.phase = 'bored';
  // still 4.5 s, moving 6 s, still 4.5 s, moving 6 s
  run(t => { const k = Math.floor(t / 10.5), u = t % 10.5; return { x: 2 + (u < 4.5 ? 0 : 0.5 * Math.sin((u - 4.5) * 2)) + k * 0.01, y: 0.05 }; }, { seconds: 21, cat: c, each: frozen });
  const s = summary(c);
  const steady = s.bored.find(b => b.key === 'steady'), still = s.bored.find(b => b.key === 'still');
  assert.ok(steady && steady.seconds > 5 && steady.seconds < 6.5, `steady ${steady?.seconds}`);
  assert.ok(still && still.seconds > 4 && still.seconds < 5, `still ${still?.seconds}`);
});

test('a toy that moved 2 s ago is still prey; one that stopped 3 s ago is not', () => {
  const wiggleWith = since => { const c = newCat(); c.x = 2; c.interest = 0.9; c.phase = 'wiggle'; c.phaseT = 1; c.stillT = since; c.sinceMove = since; step(c, { x: 2.8, y: 0.05 }); return c; };
  assert.equal(wiggleWith(2).phase, 'pounce');
  assert.equal(wiggleWith(3.5).phase, 'watch');
});

test('out-of-reach frustration starts after 3 s, not before', () => {
  const c = newCat(); c.phase = 'bored';
  run(() => ({ x: 3, y: 2.2 }), { seconds: 2.9, cat: c });
  assert.equal(c.frustration, 0);
  run(() => ({ x: 3, y: 2.2 }), { seconds: 1.5, cat: c });
  assert.ok(c.frustration > 0);
});

test('a cat that loses interest while wiggling lies down instead of pouncing', () => {
  const c = newCat(); c.x = 2; c.interest = RULES.boredBelow.value - 0.02; c.phase = 'wiggle'; c.phaseT = 1; c.stillT = 1; c.sinceMove = 0.5;
  step(c, { x: 2.8, y: 0.05 });
  assert.equal(c.phase, 'bored');
});

test('the fact cards keep their hedges and cite every study they mention', () => {
  const fact = id => pageData.facts.find(f => f.sources.includes(id));
  assert.match(fact('hunt-success-under-half').text, /It is estimated/);
  const laser = fact('laser-arb-association');
  assert.ok(laser.sources.includes('laser-arb-replication') && /two owner surveys/.test(laser.text));
  assert.match(laser.text, /Surveys show a link, not a cause\./);
  assert.match(fact('social-interaction-preferred').text, /In one preference study/);
  assert.match(fact('play-reduces-predation').text, /In a trial with real households/);
  assert.match(sourcesById['play-reduces-predation'].quote, /grain-free food/, 'the shown quote names the food behind the 36 %');
});

test('a switch to a toy that is only slightly fresher still counts as a switch', () => {
  const c = newCat(); c.exposure.wand = 40; c.exposure.mouse = 36;
  switchToy(c, 'mouse');
  assert.equal(c.log.switches, 1);
});

test('a fast run away that stops beyond 1.8 m sets off a chase', () => {
  let chased = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const c = newCat({ seed }); c.x = 1.5; c.interest = 0.8; c.phase = 'stalk'; c.sinceMove = 0;
    run(t => ({ x: 2.2 + Math.min(2.6, t * 8), y: 0.05 }), { seconds: 1, cat: c }); // 2.6 m in about a third of a second, then still
    if (c.log.chase > 0) chased += 1;
  }
  assert.equal(chased, 30);
});
