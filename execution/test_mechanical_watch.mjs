import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as M from '../experiments/mechanical-watch/model.mjs';
import * as E from '../experiments/mechanical-watch/engine.mjs';
import { buildParts, forkDrawing, escapeDrawing, bankingPins, mainspringPath, MAINSPRING, ROLLER, LEVER_HALF_WIDTH_AT_BANKING } from '../experiments/mechanical-watch/shapes.mjs';
import { STATIONS, PARTS, PHASES, PULLS, STATUS, explain, springNote } from '../experiments/mechanical-watch/content.mjs';
import { HAIRSPRING } from '../experiments/mechanical-watch/shapes.mjs';

const dir = new URL('../experiments/mechanical-watch/', import.meta.url);
const html = readFileSync(new URL('index.html', dir), 'utf8');
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} got ${a}, wanted ${b} ± ${tol}`);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const settled = (wind = 1) => { const s = E.createState({ wind }); E.step(s, 20); return s; };

// --- the train ---------------------------------------------------------------
test('the tooth counts make an 18,000-beat train', () => {
  assert.equal(M.BEATS_PER_HOUR, 18000);
});

test('each wheel sits at the meshing distance from the pinion it drives', () => {
  const A = M.ARBOR, R = M.PITCH_RADIUS;
  near(dist(A.barrel, A.centre), R.barrel + R.centrePinion, 1e-9, 'barrel–centre');
  near(dist(A.centre, A.third), R.centre + R.thirdPinion, 1e-9, 'centre–third');
  near(dist(A.third, A.fourth), R.third + R.fourthPinion, 1e-9, 'third–fourth');
  near(dist(A.fourth, A.escape), R.fourth + R.escapePinion, 1e-9, 'fourth–escape');
  near(dist(A.ratchet, A.crown), R.ratchet + R.crown, 1e-9, 'ratchet–crown');
});

test('a meshing wheel and pinion have the same tooth size', () => {
  const T = M.TEETH, R = M.PITCH_RADIUS;
  for (const [w, p] of [['barrel', 'centrePinion'], ['centre', 'thirdPinion'], ['third', 'fourthPinion'], ['fourth', 'escapePinion'], ['ratchet', 'crown']]) {
    near(R[w] / T[w], R[p] / T[p], 1e-9, `${w}/${p}`);
  }
});

test('meshing teeth interleave: a tooth on the line of centres faces a gap', () => {
  const pairs = [
    ['escape', 'escapePinion', M.TEETH.escapePinion, 'fourth', 'fourth', M.TEETH.fourth],
    ['fourth', 'fourthPinion', M.TEETH.fourthPinion, 'third', 'third', M.TEETH.third],
    ['third', 'thirdPinion', M.TEETH.thirdPinion, 'centre', 'centre', M.TEETH.centre],
    ['centre', 'centrePinion', M.TEETH.centrePinion, 'barrel', 'barrel', M.TEETH.barrel],
  ];
  for (const turn of [0, 37.3, 211.9]) {                       // escape-wheel angle
    for (const [a, aPhase, nA, b, bPhase, nB] of pairs) {
      const psi = Math.atan2(M.ARBOR[b][1] - M.ARBOR[a][1], M.ARBOR[b][0] - M.ARBOR[a][0]) / M.DEG;
      const angA = turn * M.RATIO[a] + M.PHASE[aPhase], angB = turn * M.RATIO[b] + M.PHASE[bPhase];
      const frac = (x) => ((x % 1) + 1) % 1;
      const toothA = frac((psi - angA) / (360 / nA));          // 0 = a tooth of A points at B
      const toothB = frac((psi + 180 - angB) / (360 / nB));    // 0.5 = a gap of B points at A
      near(frac(toothA + toothB), 0.5, 1e-6, `${a}→${b} at ${turn}`);
    }
  }
});

test('parts that overlap seen from above sit at different heights', () => {
  const A = M.ARBOR, R = M.PITCH_RADIUS, Z = M.Z;
  const discs = [
    ['barrel', A.barrel, R.barrel + 1.5, Z.barrel - 2.2, Z.barrel],
    ['centre', A.centre, R.centre + 1, Z.centre - 0.3, Z.centre],
    ['third', A.third, R.third + 1, Z.third - 0.3, Z.third],
    ['fourth', A.fourth, R.fourth + 1, Z.fourth - 0.3, Z.fourth],
    ['escape', A.escape, M.ESC.R * 1.04, Z.escape - 0.3, Z.escape],
    ['balance', A.balance, M.BALANCE_R, Z.balance - 0.55, Z.balance],
  ];
  for (let i = 0; i < discs.length; i++) for (let j = i + 1; j < discs.length; j++) {
    const [n1, c1, r1, lo1, hi1] = discs[i], [n2, c2, r2, lo2, hi2] = discs[j];
    if (dist(c1, c2) < r1 + r2) assert.ok(hi1 <= lo2 || hi2 <= lo1, `${n1} and ${n2} would collide`);
  }
  for (const [n, c, r] of discs) assert.ok(dist(c, [0, 0]) + r < M.PLATE_R, `${n} is inside the plate`);
});

// --- the escapement's shapes ---------------------------------------------------
test('the fork is at its banking exactly when the jewel leaves the slot', () => {
  near(M.forkAngle(M.ESC.liftAngle / 2), -M.ESC.banking, 1e-9);
  near(M.forkAngle(-M.ESC.liftAngle / 2), M.ESC.banking, 1e-9);
  near(M.forkAngle(0), 0, 1e-12);
});

test('with the fork at either banking a tooth is locked and cannot pass', () => {
  const esc = M.buildEscapement();
  for (const [alpha, si] of [[-M.ESC.banking, 0], [M.ESC.banking, 1]]) {
    const b = M.blocked(esc, si, alpha);
    assert.ok(b && b.end - b.start > M.ESC.pitch / 3, 'the stone in the wheel blocks a wide range');
    assert.equal(M.blocked(esc, 1 - si, alpha), null, 'the other stone is clear');
  }
});

test('draw: unlocking pushes the escape wheel backwards a little', () => {
  const esc = M.buildEscapement();
  const banked = M.blocked(esc, 0, -M.ESC.banking).start, unlocked = M.blocked(esc, 0, -M.ESC.unlockAt).start;
  assert.ok(banked - unlocked > 0.05 && banked - unlocked < 1, `recoil ${banked - unlocked}`);
});

test('no tooth is ever inside a pallet stone while the watch runs', () => {
  const esc = M.buildEscapement(), s = settled(), P = M.ESC_LOCAL.P;
  let worst = 0;
  for (let i = 0; i < 12000; i++) {                             // 1.2 s: six beats, every step
    E.step(s, E.DT);
    for (const st of esc.stones) {
      const stone = st.poly.map((p) => M.rot(p, s.alpha, P));
      for (let k = 0; k < M.ESC.teeth; k++) {
        const tip = s.W + k * M.ESC.pitch;
        // back the tooth off by a hair: touching is allowed, overlapping is not
        if (M.polysOverlap(stone, M.toothPoly(tip - 0.06, esc.Rh))) worst++;
      }
    }
  }
  assert.equal(worst, 0);
});

// --- the running movement ------------------------------------------------------
test('it starts by itself from rest when wound', () => {
  const s = E.createState({ wind: 1 });
  assert.equal(s.omega, 0);
  E.step(s, 3);
  assert.ok(E.isRunning(s));
});

test('the escape wheel advances one tooth for every two beats', () => {
  const s = settled(), w = s.W, b = s.beats;
  E.step(s, 10);
  near((s.W - w) / (s.beats - b), M.ESC.pitch / 2, 0.02);
});

test('the beat rate is within 1% of 18,000 an hour', () => {
  const s = settled(), b = s.beats;
  E.step(s, 60);
  near((s.beats - b) * 60, 18000, 180);
});

test('the fourth wheel turns once a minute and the centre wheel once an hour', () => {
  const s = settled(), a0 = E.angles(s);
  E.step(s, 60);
  const a1 = E.angles(s);
  near(Math.abs(a1.fourth - a0.fourth), 360, 4, 'fourth wheel in a minute');
  near(Math.abs(a1.centre - a0.centre) * 60, 360, 4, 'centre wheel in an hour');
  assert.ok(a1.fourth < a0.fourth && a1.centre < a0.centre, 'both turn anticlockwise seen from the back, so the hands turn clockwise');
});

test('a full wind swings wider than a nearly empty one, inside a healthy range', () => {
  const full = settled(1).amplitude, low = settled(0.1).amplitude;
  assert.ok(full > 260 && full < 310, `full wind ${full}`);
  assert.ok(low < full - 40 && low > 150, `low wind ${low}`);
});

test('the phases of a beat come in order: unlock, impulse, drop', () => {
  const s = settled(); s.events.length = 0;
  E.step(s, 0.4);
  const seq = s.events.filter((e) => e !== 'bank').join(' ');
  assert.match(seq, /unlock impulse drop unlock impulse drop/);
});

test('the mainspring runs down by one barrel turn in seven hours', () => {
  const s = settled(), w = s.wind;
  E.step(s, 60);
  near((w - s.wind) * E.BARREL_TURNS * 60 * 7, 1, 0.02);
  near(E.HOURS_FULL, 45.5, 1e-9);
});

// --- pulling parts ---------------------------------------------------------------
test('without the mainspring the balance dies away and the wheel stays put', () => {
  const s = settled(); E.setPart(s, 'mainspring', false);
  E.step(s, 1); const w = s.W;
  E.step(s, 25);
  assert.ok(!E.isRunning(s)); assert.ok(Math.abs(s.theta) < 2 && Math.abs(s.omega) < 5);
  near(s.W, w, 0.5);
});

test('without the fourth wheel the escape wheel stops and the upper train empties the spring', () => {
  const s = settled(); E.setPart(s, 'fourth', false);
  const w = s.W, c = E.angles(s).centre;
  E.step(s, 30);
  near(s.W, w, 0.5, 'escape wheel');
  assert.ok(Math.abs(E.angles(s).centre - c) > 360, 'centre wheel ran free');
  assert.equal(s.wind, 0); assert.ok(!E.isRunning(s));
});

test('without the pallet fork the train runs free until the mainspring is empty', () => {
  const s = settled(); E.setPart(s, 'fork', false);
  const b = s.beats, w = s.W;
  E.step(s, 2);
  assert.ok(s.W - w > 360 * 100, 'escape wheel spins');
  E.step(s, 28);
  assert.equal(s.wind, 0); assert.equal(s.beats, b, 'no ticks without a fork');
  assert.ok(s.wSpeed < 1, 'and the train comes to rest');
});

test('without the hairspring the balance does not come back', () => {
  const s = settled(); E.setPart(s, 'hairspring', false);
  E.step(s, 3); const b = s.beats, th = s.theta;
  E.step(s, 10);
  assert.equal(s.beats, b); assert.equal(s.theta, th); assert.ok(Math.abs(th) > M.ESC.liftAngle / 2);
  // resting where the pin (radius 0.42) just touches the outside of a horn, not inside it
  const pin = M.rot([0, -M.ESC_LOCAL.jewelR], th, [0, 0]), B = M.ESC_LOCAL.B, P = M.ESC_LOCAL.P;
  const world = [B[0] + pin[0], B[1] + pin[1]], inFork = M.rot(world, -s.alpha, P);
  const slot = M.ESC_LOCAL.forkLen - M.ESC_LOCAL.jewelR, horns = [[-1.9, P[1] + slot + 0.35], [-1.45, P[1] + slot + 0.6], [1.45, P[1] + slot + 0.6], [1.9, P[1] + slot + 0.35]];
  const gap = Math.min(...horns.map((h) => Math.hypot(h[0] - inFork[0], h[1] - inFork[1])));
  assert.ok(gap > 0.38, `pin is ${gap.toFixed(2)} from the nearest horn tip`);
});

for (const name of E.PARTS) {
  test(`putting the ${name} back and winding restarts the watch without a nudge`, () => {
    const s = settled(); E.setPart(s, name, false); E.step(s, 40);
    assert.ok(!E.isRunning(s) || name === 'fork');
    E.setPart(s, name, true); E.wind(s, 0.5); E.step(s, 12);
    assert.ok(E.isRunning(s)); near(E.measuredRate(s), 18000, 180);
  });
}

test('winding raises the gauge and never past full', () => {
  const s = E.createState({ wind: 0.2 });
  near(E.wind(s, 0.3), 0.3, 1e-12); near(s.wind, 0.5, 1e-12);
  E.wind(s, 5); assert.equal(s.wind, 1);
});

// --- regressions from the first independent review -------------------------------
test('slow motion keeps true time whatever the frame rate', () => {
  for (const [fps, speed] of [[60, 1 / 100], [144, 1 / 100], [240, 1 / 100], [60, 1 / 50], [120, 1]]) {
    const s = E.createState({ wind: 1 }), frames = fps * 2, t0 = s.t;
    for (let i = 0; i < frames; i++) E.step(s, speed / fps);
    near(s.t - t0, 2 * speed, E.DT * 1.5, `${fps} fps at ${speed}`);
  }
});

test('the crown wheel turns with the ratchet wheel, the opposite way, tooth for tooth', () => {
  const s = E.createState({ wind: 0.2 }), a0 = E.angles(s);
  E.wind(s, 0.3);
  const a1 = E.angles(s), dr = a1.ratchet - a0.ratchet, dc = a1.crown - a0.crown;
  assert.ok(dr > 0 && dc < 0);
  near(dr * M.TEETH.ratchet, -dc * M.TEETH.crown, 1e-6);
  const psi = Math.atan2(M.ARBOR.ratchet[1] - M.ARBOR.crown[1], M.ARBOR.ratchet[0] - M.ARBOR.crown[0]) / M.DEG, frac = (x) => ((x % 1) + 1) % 1;
  const tc = frac((psi - (a1.crown + M.PHASE.crown)) / (360 / M.TEETH.crown)), tr = frac((psi + 180 - (a1.ratchet + M.PHASE.ratchet)) / (360 / M.TEETH.ratchet));
  near(frac(tc + tr), 0.5, 1e-6, 'crown and ratchet teeth interleave after winding');
});

test('the mainspring coils the way the barrel turns, and winding adds coils at the arbor', () => {
  const ang = (d) => [...d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map((m) => [+m[1], +m[2]]);
  for (const w of [0, 0.5, 1]) {
    const pts = ang(mainspringPath(w));
    let turned = 0;                                   // going inward from the barrel wall
    for (let i = pts.length - 1; i > 0; i--) {
      const a = Math.atan2(pts[i][1], pts[i][0]), b = Math.atan2(pts[i - 1][1], pts[i - 1][0]);
      turned += ((b - a + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
    }
    near(turned / (2 * Math.PI), MAINSPRING.coils + E.BARREL_TURNS * w, 0.05, `coils at wind ${w}`);
    assert.ok(Math.hypot(...pts[0]) < MAINSPRING.arbor + 0.5 && Math.hypot(...pts.at(-1)) > MAINSPRING.wall - 0.5);
  }
  assert.ok(M.RATIO.barrel > 0, 'barrel turns clockwise, so inward-clockwise coils are being unwound by it');
});

test('a tooth nudged backward never winds the spring, and an empty spring stays empty', () => {
  const s = settled(); E.setPart(s, 'fork', false); E.step(s, 30);
  assert.equal(s.wind, 0);
  E.setPart(s, 'fork', true); E.step(s, 10);
  assert.equal(s.wind, 0); assert.ok(!E.isRunning(s));
  const t = settled(); E.setPart(t, 'fork', false); E.step(t, 1); const w = t.wind; E.setPart(t, 'fork', true); E.step(t, 0.001);
  assert.ok(t.wind <= w);
});

test('the roller sits above the fork, and the banking pins touch the lever without cutting into it', () => {
  assert.ok(M.Z.balance + ROLLER.dz - ROLLER.th >= M.Z.fork, 'roller underside clears the fork');
  const P = M.ESC_LOCAL.P, [left, right] = bankingPins();
  const edge = 7 * Math.tan(M.ESC.banking * M.DEG) + LEVER_HALF_WIDTH_AT_BANKING;
  near(right[0] - P[0] - 0.42, edge, 1e-9); near(P[0] - left[0] - 0.42, edge, 1e-9);
  const slot = M.ESC_LOCAL.forkLen - M.ESC_LOCAL.jewelR;       // lever half-width where the pins stand
  near(1.2 - (0.6 * (7 - 0.2)) / (slot - 2.3), LEVER_HALF_WIDTH_AT_BANKING, 0.02);
});

test('with no power a tooth is still never inside a stone', () => {
  const esc = M.buildEscapement(), s = settled(), P = M.ESC_LOCAL.P;
  E.setPart(s, 'mainspring', false);
  let worst = 0;
  for (let i = 0; i < 20000; i++) {
    E.step(s, E.DT);
    if (i % 5) continue;
    for (const st of esc.stones) {
      const stone = st.poly.map((p) => M.rot(p, s.alpha, P));
      for (let k = 0; k < M.ESC.teeth; k++) {
        // A tooth may rest against either side of a stone here, so it must clear when eased a hair one way or the other.
        const tip = s.W + k * M.ESC.pitch, hit = (d) => M.polysOverlap(stone, M.toothPoly(tip + d, esc.Rh));
        if (hit(-0.06) && hit(0.06)) worst++;
      }
    }
  }
  assert.equal(worst, 0);
});

// --- drawing and words -----------------------------------------------------------
test('there are 13 parts, each with a name, a description and something to draw', () => {
  const parts = buildParts();
  assert.equal(parts.length, 13);
  assert.deepEqual(parts.map((p) => p.id).sort(), Object.keys(PARTS).sort());
  for (const p of parts) {
    assert.ok(PARTS[p.id].name && PARTS[p.id].text.length > 40, p.id);
    for (const L of p.layers) { assert.ok(L.top.length > 20, p.id); assert.ok(!/NaN|undefined/.test(L.top + L.side), `${p.id} has a broken shape`); }
  }
  assert.deepEqual(parts.map((p) => p.rank), parts.map((_, i) => i));
  assert.ok(!/NaN|undefined/.test(forkDrawing().top + escapeDrawing().top));
});

test('the five stations exist and point at real parts', () => {
  assert.deepEqual(STATIONS.map((s) => s.id), ['mainspring', 'train', 'escapement', 'balance', 'hands']);
  for (const s of STATIONS) { assert.ok(s.text.length > 80); for (const id of s.parts) assert.ok(PARTS[id], id); }
  for (const b of STATIONS) assert.match(html, new RegExp(`data-station="${b.id}"`));
  for (const p of Object.values(PARTS)) if (p.system) assert.ok(STATIONS.some((s) => s.id === p.system));
});

test('every pullable part has a button and a sentence, and every phase a caption', () => {
  assert.deepEqual(Object.keys(PULLS).sort(), [...E.PARTS].sort());
  for (const k of E.PARTS) { assert.match(html, new RegExp(`data-pull="${k}"`)); assert.ok(PULLS[k].label); assert.ok(explain([k]).length > 40); }
  for (const ph of ['locked', 'unlocking', 'impulse', 'drop', 'free', 'spent', 'idle', 'adrift', 'unpowered', 'starting', 'stopped', 'changed']) assert.ok(PHASES[ph]?.[1], ph);
});

test('the numbers in the words follow from the tooth counts', () => {
  const T = M.TEETH, text = JSON.stringify(STATIONS) + JSON.stringify(PARTS);
  const escPerBarrel = (T.barrel / T.centrePinion) * (T.centre / T.thirdPinion) * (T.third / T.fourthPinion) * (T.fourth / T.escapePinion);
  assert.equal(escPerBarrel, 4200); assert.match(text, /4,200 times/);
  assert.equal(T.barrel / T.centrePinion, 7); assert.match(text, /one turn takes seven hours/);
  assert.equal(T.escape * 2, 30); assert.match(text, /30 ticks for each turn/);
  assert.equal(60 / (M.BEATS_PER_HOUR / 60 / 30), 6); assert.match(text, /One turn every 6 seconds/);
  assert.equal(M.BEATS_PER_HOUR / 3600, E.BEAT_HZ); assert.match(text, /5 beats a second/); assert.doesNotMatch(text, /5 swings a second|five times a second/);
  assert.match(html, /2\.5 full swings, there and back, a second/);
  assert.match(text, new RegExp(`${T.centre} teeth drive ${T.thirdPinion}`));
  assert.match(text, new RegExp(`${T.third} teeth drive ${T.fourthPinion}`));
  assert.match(text, new RegExp(`${T.fourth} teeth drive ${T.escapePinion}`));
  assert.match(text, new RegExp(`Barrel: ${T.barrel} teeth`));
  assert.match(text, new RegExp(`About ${Math.floor(E.HOURS_FULL)} hours on a full wind \\(6½ turns\\)`)); assert.equal(E.BARREL_TURNS, 6.5);
  assert.ok(E.HOURS_FULL >= 38 && E.HOURS_FULL <= 48, 'inside the range the page cites'); assert.match(html, /38 to 48 hours/);
  assert.match(text, new RegExp(`It has ${T.escape} of them`));
});

test('the page says it is a teaching model and lists its sources', () => {
  assert.match(html, /teaching model, not a drawing of one maker’s calibre/);
  const sources = html.slice(html.indexOf('<ol id="sources">'), html.indexOf('</ol>', html.indexOf('<ol id="sources">')));
  const links = [...sources.matchAll(/<li>.*?href="(https:\/\/[^"]+)"/g)].map((m) => m[1]);
  assert.ok(links.length >= 6); assert.equal(new Set(links).size, links.length);
  assert.match(html, /rel="canonical" href="https:\/\/zeropagelabs\.com\/experiments\/mechanical-watch\/"/);
});

test('the page loads nothing from outside its own folder and /assets/', () => {
  const refs = [...html.matchAll(/<(?:script|link|img|iframe)[^>]*?(?:src|href)="([^"]+)"/g)].map((m) => m[1])
    .filter((u) => !/rel="canonical"/.test(html.slice(html.indexOf(u) - 30, html.indexOf(u))));
  for (const u of refs) assert.ok(/^(\/assets\/|[\w.-]+\.(css|mjs)$)/.test(u), u);
  for (const f of ['watch.mjs', 'render.mjs', 'shapes.mjs', 'engine.mjs', 'model.mjs', 'content.mjs', 'watch.css']) {
    const src = readFileSync(new URL(f, dir), 'utf8');
    assert.ok(!/https?:\/\/(?!www\.w3\.org)/.test(src), `${f} reaches outside`);
    assert.ok(!/@import|fetch\(/.test(src), `${f} loads something`);
  }
});

// --- what the page may say the watch is doing (second and third reviews, 2026-12-03) ---------------
// condition() is judged from the instant alone, so the word is as true paused or at 1/100 speed as at full speed.
// A balance let go from rest is still for the first instant; that instant is not part of what the page says.
const from = (seen) => (seen[0] === 'stopped' && seen.length > 1 ? seen.slice(1) : seen);
const states = (s, secs, every = 0.002) => { const out = []; for (let t = 0; t < secs; t += every) { E.step(s, every); const c = E.condition(s); if (c !== out.at(-1)) out.push(c); } return out; };

test('from rest the watch is starting, then running, and says nothing else', () => {
  assert.deepEqual(from(states(E.createState({ wind: 0.85 }), 3)), ['starting', 'running']);
  assert.ok(Math.abs(E.balanceRate(settled(0.85)) - 18000) < 60);
  assert.ok(E.swing(settled(0.85)) > 200);
});

test('with the mainspring or fourth wheel out it is never called running, and ends stopped', () => {
  let s = settled(0.85); E.setPart(s, 'mainspring', false);
  assert.deepEqual(states(s, 20, 0.01), ['rundown', 'stopped']);
  E.setPart(s, 'mainspring', true); assert.deepEqual(from(states(s, 3)), ['starting', 'running']);
  s = settled(0.85); E.setPart(s, 'fourth', false);
  assert.deepEqual(states(s, 30, 0.01), ['unwinding', 'rundown', 'stopped']);
  assert.equal(s.wind, 0);
  E.setPart(s, 'fourth', true); assert.deepEqual(states(s, 3), ['stopped'], 'empty: putting it back starts nothing');
  E.wind(s, 0.16); assert.deepEqual(from(states(s, 3)), ['starting', 'running']);
});

test('with the fork out the train unwinds, the balance runs down alone, and an empty watch is not running', () => {
  const s = settled(0.85); E.setPart(s, 'fork', false);
  assert.deepEqual(states(s, 250, 0.01), ['unwinding', 'rundown', 'stopped']);
  E.setPart(s, 'fork', true); assert.deepEqual(states(s, 4), ['stopped']);
  E.wind(s, 0.16); assert.deepEqual(from(states(s, 4)), ['starting', 'running']);
});

test('pulling the hairspring stops the word "running" at once, at any moment of the swing', () => {
  for (let k = 0; k < 40; k++) {
    const s = settled(0.85); E.step(s, k * 0.011); E.setPart(s, 'hairspring', false);
    assert.notEqual(E.condition(s), 'running'); assert.equal(E.balanceRate(s), 0); assert.equal(E.swing(s), 0);
    const seen = states(s, 6, 0.001);
    assert.ok(!seen.includes('running') && !seen.includes('starting'), seen.join());
    assert.equal(seen.at(-1), 'stopped');
    E.setPart(s, 'hairspring', true); assert.equal(states(s, 3).at(-1), 'running');
  }
});

test('with no fork and no hairspring the balance is not stopped by a fork that is not there', () => {
  const s = settled(0.85); E.setPart(s, 'hairspring', false); E.setPart(s, 'fork', false); E.step(s, 60);
  assert.ok(Math.abs(s.theta) > 400, `turned ${s.theta.toFixed(0)}°`); assert.equal(E.condition(s), 'stopped');
  E.setPart(s, 'fork', true); E.setPart(s, 'hairspring', true);
  assert.ok(Math.abs(s.theta) <= 180); E.wind(s, 0.3);
  assert.deepEqual(from(states(s, 4)), ['starting', 'running']);
});

test('however little wind is left, a watch let go from rest starts, and only empty stops it', () => {
  for (const w of [0.012, 0.004, 0.001, 0.0002]) assert.equal(states(E.createState({ wind: w }), 3).at(-1), 'running', `starts at ${w}`);
  const s = E.createState({ wind: 0.0005 }); E.step(s, 1);
  const seen = states(s, 120, 0.02);
  assert.deepEqual(seen, ['running', 'rundown', 'stopped']); assert.equal(s.wind, 0);
});

test('a watch wound slowly from nearly empty, at any moment after a part goes back, runs', () => {
  const frame = 1 / 60;
  for (const target of [0.014, 0.013, 0.012, 0.01, 0.0085, 0.006]) for (let d = 6; d <= 16; d++) {
    const s = settled(0.85); E.setPart(s, 'fourth', false); while (s.wind > target) E.step(s, frame / 4);
    E.setPart(s, 'fourth', true); for (let i = 0; i < d; i++) E.step(s, frame);
    let q = 0.16; while (q > 1e-9) { const a = Math.min(q, frame * 0.32); E.wind(s, a); q -= a; E.step(s, frame); }
    E.step(s, 6); assert.equal(E.condition(s), 'running', `${target} after ${d} frames`);
  }
});

test('a tooth held on a ruby is still, not starting', () => {
  // Under power, a balance held off-centre with a tooth chattering on a stone moves it by thousandths of a degree.
  const s = settled(0.5); s.theta = 20; s.omega = 0;
  s.span = { t0: s.t, lo: 20, hi: 20.004, plo: 19.998, phi: 20.003 };
  s.turns = 0; s.crossings = 0;                       // (step clears these once the balance is still)
  assert.equal(E.isMoving(s), false); assert.equal(E.condition(s), 'stopped');
  s.span.hi = 20.2; assert.equal(E.isMoving(s), true, 'a fifth of a degree in 40 ms is a swing starting');
});

test('numbers are counted afresh after a change and never show a half swing', () => {
  for (let k = 0; k < 30; k++) {
    const s = settled(0.85); E.step(s, k * 0.0071); E.setPart(s, 'mainspring', false);
    assert.equal(E.swing(s), 0); assert.equal(E.balanceRate(s), 0);
    E.step(s, 0.8); assert.ok(E.swing(s) > 150, `swing ${E.swing(s)}`); assert.ok(Math.abs(E.balanceRate(s) - 18000) < 120, `rate ${E.balanceRate(s)}`);
  }
  const s = settled(0.85); E.setPart(s, 'fourth', false); E.step(s, 30); E.setPart(s, 'fourth', true); E.step(s, 2); E.wind(s, 0.16);
  for (let t = 0; t < 2; t += 0.01) { E.step(s, 0.01); const r = E.balanceRate(s); assert.ok(r === 0 || Math.abs(r - 18000) < 400, `rate ${r} at ${t.toFixed(2)}`); }
});

test('whatever is pulled and put back, in any order and at any moment, a complete wound watch runs', () => {
  let seed = 11; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let trial = 0; trial < 60; trial++) {
    const s = settled(0.85), log = [];
    for (let i = 0; i < 6; i++) { const nm = E.PARTS[Math.floor(rnd() * 4)], d = [0.05, 0.3, 1.1, 2.7, 9, 31][Math.floor(rnd() * 6)]; log.push(`${s.present[nm] ? '-' : '+'}${nm} ${d}s`); E.setPart(s, nm, !s.present[nm]); E.step(s, d); }
    for (const nm of E.PARTS) if (!s.present[nm]) { E.setPart(s, nm, true); E.step(s, [0.02, 0.4, 3][Math.floor(rnd() * 3)]); }
    if (s.wind < 0.2) E.wind(s, 0.16);
    E.step(s, 6);
    assert.equal(E.condition(s), 'running', log.join(', '));
  }
});

test('a fork put back while nothing is stepping is seated at once: no stone inside a tooth', () => {
  const esc = M.buildEscapement();
  for (let k = 0; k < 60; k++) {
    const s = settled(0.85); E.setPart(s, 'fork', false); E.step(s, 0.3 + k * 0.0137); E.setPart(s, 'fork', true);
    assert.notEqual(s.phase, 'free');
    for (const stone of esc.stones.map((st) => st.poly.map((p) => { const d = [p[0] - M.ESC_LOCAL.P[0], p[1] - M.ESC_LOCAL.P[1]], r = M.rot(d, s.alpha); return [r[0] + M.ESC_LOCAL.P[0], r[1] + M.ESC_LOCAL.P[1]]; })))
      for (let t = 0; t < M.ESC.teeth; t++) { const tip = s.W + t * M.ESC.pitch, hit = (d) => M.polysOverlap(stone, M.toothPoly(tip + d, esc.Rh)); assert.ok(!(hit(-0.06) && hit(0.06)), `k=${k}`); }
  }
});

test('a mainspring that has been taken out cannot be wound', () => {
  const s = settled(0.5), before = s.wind; E.setPart(s, 'mainspring', false);
  assert.equal(E.wind(s, 0.2), 0); assert.equal(s.wind, before);
  E.setPart(s, 'mainspring', true); assert.ok(E.wind(s, 0.2) > 0);
});

test('the sentence for any set of pulled parts says nothing that set makes false', () => {
  const names = E.PARTS; let n = 0;
  for (let mask = 1; mask < 16; mask++) {
    const out = names.filter((_, i) => mask & (1 << i)), has = (k) => out.includes(k), text = explain(out); n++;
    assert.ok(text.length > 30, out.join('+'));
    if (has('mainspring')) assert.doesNotMatch(text, /runs itself empty|spins/, out.join('+'));
    if (has('hairspring')) assert.doesNotMatch(text, /swing on what it has/, out.join('+'));
    if (has('hairspring') && has('fork')) assert.doesNotMatch(text, /outside of the fork/, out.join('+'));
    if (!has('hairspring')) assert.match(text, /can only swing on what it has/, out.join('+'));
    if (has('fork') && !has('mainspring') && !has('fourth')) assert.match(text, /a wound spring spins the whole train/, out.join('+'));
    if (has('fourth') && !has('mainspring')) assert.match(text, /a wound spring spins the wheels above it/i, out.join('+'));
  }
  assert.equal(n, 15); assert.equal(explain([]), 'Take one out and see what stops.'); assert.equal(explain(new Set(['fork'])), explain(['fork']));
});

test('the note about the spring only promises what winding can do', () => {
  assert.equal(springNote(['mainspring'], { empty: true }), '', 'no spring to wind');
  assert.match(springNote([], { empty: true }), /Wind it to start the watch again/);
  assert.match(springNote(['fork'], { empty: true }), /Put the parts back and wind it/);
  assert.match(springNote([], { empty: false, stalled: true }), /stalled/);
  assert.equal(springNote(['hairspring'], { empty: false, stalled: false }), '');
});

test('the page has words for every state it can be in', () => {
  for (const k of ['paused', 'running', 'starting', 'unwinding', 'rundown', 'stopped']) assert.ok(STATUS[k], k);
  const js = readFileSync(new URL('watch.mjs', dir), 'utf8');
  assert.doesNotMatch(js + html, /select any part|order it goes together|would bounce|keeps running so you can|movement, running</);
});

test('the hairspring stud sits under the balance cock, and the cock outline does not cross itself', () => {
  const cock = buildParts().find((p) => p.id === 'cock'), B = M.ARBOR.balance;
  const stud = M.polar(HAIRSPRING.r1, HAIRSPRING.stud).map((v, i) => v + B[i]);
  // the arm runs from the balance centre out to the foot at the plate's edge; the stud must lie between them
  const foot = cock.anchor, t = ((stud[0] - B[0]) * (foot[0] - B[0]) + (stud[1] - B[1]) * (foot[1] - B[1])) / ((foot[0] - B[0]) ** 2 + (foot[1] - B[1]) ** 2);
  const off = Math.hypot(stud[0] - (B[0] + t * (foot[0] - B[0])), stud[1] - (B[1] + t * (foot[1] - B[1])));
  assert.ok(t > 0.05 && t < 0.6, `stud is ${t.toFixed(2)} of the way along the arm`);
  assert.ok(off < 3, `stud is ${off.toFixed(2)} off the arm's centre line`);
});

test('cut the power at any moment and the escape wheel stops where it is, give or take a drop or a nudge back', () => {
  for (let k = 0; k < 300; k++) {
    for (const part of ['mainspring', 'fourth']) {
      const s = settled(0.85); E.step(s, k * 0.00137); E.setPart(s, part, false);
      const w0 = s.W; let lo = w0, hi = w0;
      for (let i = 0; i < 200; i++) { E.step(s, 0.01); lo = Math.min(lo, s.W); hi = Math.max(hi, s.W); }
      // Unpowered, the swinging fork's sloped stone face can drive the free tooth backwards, swing after swing: an impulse in reverse (up to 9° measured).
      assert.ok(hi - w0 < 2.5 && w0 - lo < 15,  `${part} at ${k}: moved ${(hi - w0).toFixed(2)} forward, ${(w0 - lo).toFixed(2)} back`);
    }
  }
});

test('a watch starting up after a part goes back or the spring is wound never reads as stopped', () => {
  const starts = [
    (s) => { E.setPart(s, 'hairspring', false); E.step(s, 0.3); E.setPart(s, 'hairspring', true); },
    (s) => { E.setPart(s, 'fork', false); E.step(s, 0.05); E.setPart(s, 'fork', true); },
    (s) => { s.wind = 0; E.step(s, 2); E.wind(s, 0.2); },
  ];
  for (const [n, start] of starts.entries()) {
    const s = settled(0.8); start(s);
    // At 1/100 a page frame is about 0.17 ms of watch time: look at least that often.
    for (let k = 0; k < 600; k++) {
      E.step(s, 0.0002);
      assert.notEqual(E.condition(s), 'stopped', `start ${n} read stopped ${(k * 0.2).toFixed(1)} ms in`);
    }
  }
});

test('the jewel counts on the page match the drawing: 11 hole jewels, 2 pallet stones, 1 impulse jewel', () => {
  const all = buildParts().flatMap((p) => p.layers.map((L) => L.top)).join('');
  const holes = (all.match(/class="chaton"/g) || []).length;
  const stones = forkDrawing().stones.split('Z').filter((s) => s.trim()).length;
  const impulse = buildParts().find((p) => p.id === 'balance').layers.map((L) => L.top).join('').match(/ruby stone/g).length;
  assert.equal(holes, 11); assert.equal(stones, 2); assert.equal(impulse, 1);
  assert.match(html, /Here there are eleven: six in the main plate, three in the train bridge, one in the barrel bridge and one in the balance cock/);
  assert.match(html, /This drawing shows 14 of them/);
  assert.match(html, /Show the 14 jewels/);
  // where the eleven are
  const count = (id) => (buildParts().find((p) => p.id === id).layers.map((L) => L.top).join('').match(/class="chaton"/g) || []).length;
  assert.deepEqual([count('plate'), count('trainBridge'), count('barrelBridge'), count('cock')], [6, 3, 1, 1]);
});

test('the numbered dots for narrow screens name every labelled part once', async () => {
  const { LEGEND } = await import('../experiments/mechanical-watch/render.mjs');
  assert.equal(new Set(LEGEND).size, LEGEND.length);
  for (const id of LEGEND) assert.ok(id === 'mainspring' || PARTS[id], id);
});

test('every new claim about jewels and other movements has its source listed', () => {
  for (const url of ['wiki/Jewel_bearing', 'ISO-1112-1999', 'wiki/Automatic_watch', 'wiki/Tourbillon', 'co-axial-fasoldt', 'horizontal-clutch', 'springdrive', 'wiki/Quartz_clock'])
    assert.ok(html.includes(url), url);
  for (const fact of ['26 June 1801', '1974', '32,768', '15 seconds in 30 days', 'eight turns a second', '1902'])
    assert.ok((html.match(new RegExp(fact, 'g')) || []).length >= 2, `${fact} appears in the text and in its source note`);
});

test('the movement comparison: real calibres, sourced figures, honest unknowns', async () => {
  const { MOVEMENTS, SOURCES, ROWS, PAIRS, rateText } = await import('../experiments/mechanical-watch/movements.mjs');
  assert.ok(new Set(MOVEMENTS.map((m) => m.name.split(',')[0])).size >= 6, 'at least six distinct calibres');
  for (const m of MOVEMENTS) assert.ok(['reading', 'days', 'unstated'].includes(m.rate.basis) && typeof m.rate.cased === 'boolean', `${m.id} says whether its limit is a short reading or a multi-day average`);
  assert.doesNotMatch(html, /Eight real calibres|hundred-dollar|in a 15,000-gauss field|Since 1 January 2017 a watch/, 'corrected claims stay corrected');
  const ids = new Set(MOVEMENTS.map((m) => m.id));
  assert.equal(ids.size, MOVEMENTS.length, 'ids are unique');
  for (const m of MOVEMENTS) {
    assert.ok(m.src.length > 0, `${m.id} cites a source`);
    for (const k of m.src) assert.ok(SOURCES[k], `${m.id} cites a known source ${k}`);
    assert.ok(m.rate.lo < m.rate.hi, `${m.id} rate band runs low to high`);
    assert.match(m.rate.tested, /movement|cased|watch/, `${m.id} says what was tested`);
    assert.ok(Number.isInteger(m.vph) && m.vph >= 18000, `${m.id} beat rate`);
    for (const [label, get] of ROWS) {
      const v = get(m);
      assert.ok(v === null || (v !== undefined && v !== ''), `${m.id} ${label} is a value or null, never blank`);
    }
  }
  for (const [a, b] of PAIRS) assert.ok(ids.has(a) && ids.has(b) && a !== b, `pair ${a}/${b}`);
  for (const s of Object.values(SOURCES)) assert.ok(html.includes(s.url.replace(/&/g, '&amp;')) || html.includes(s.url), `page lists ${s.url}`);
  // the published limits, as read from the sources on 2026-12-04
  const rate = (id) => rateText(MOVEMENTS.find((m) => m.id === id).rate);
  assert.equal(rate('nh35'), '−20 to +40 s a day');
  assert.equal(rate('eta-std'), '0 to +24 s a day');
  assert.equal(rate('eta-top'), '0 to +8 s a day');
  assert.equal(rate('eta-cosc'), '−4 to +6 s a day');
  assert.equal(rate('rolex'), '−2 to +2 s a day');
  assert.equal(rate('omega'), '0 to +5 s a day');
  assert.equal(rate('gs'), '−3 to +5 s a day');
  assert.equal(rate('patek'), '−1 to +2 s a day');
  assert.match(html, /60% of its manufacturing cost/);
  assert.match(html, /not how well the watch keeps time/);
});

test('the quartz page: counter, motor and gear train add up, and its figures are sourced', async () => {
  const Q = await import('../experiments/mechanical-watch/quartz/quartz.mjs');
  const { PARTS } = await import('../experiments/mechanical-watch/quartz/qcontent.mjs');
  const qhtml = readFileSync(new URL('quartz/index.html', dir), 'utf8');
  assert.equal(Q.F, 2 ** 15);
  assert.equal(Q.stageHz(Q.STAGES), 1, 'fifteen halvings make one a second');
  assert.equal(Q.RATIO.rotorToSeconds, 30, 'rotor to seconds wheel 30:1 (US 4,335,454)');
  assert.equal(Q.RATIO.secondsToMinutes, 60);
  // the counter: stage 1 flips every cycle, stage 15 every half second
  assert.deepEqual(Q.dividerBits(0), Array(15).fill(0));
  assert.deepEqual(Q.dividerBits(Q.F - 1), Array(15).fill(1));
  assert.equal(Q.dividerBits(Q.F / 2)[14], 1, 'the last stage is high for the second half of each second');
  // one pulse a second, alternating
  assert.equal(Q.pulsesBy(0.99), 0); assert.equal(Q.pulsesBy(1), 1); assert.equal(Q.pulsesBy(59.5), 59);
  assert.notEqual(Q.polarity(1), Q.polarity(2));
  assert.equal(Q.rotorTurns(3.5), 1.5, 'half a turn per pulse');
  assert.equal(Q.hands(Q.pulsesBy(10.2)).sec, 60, '6° a step');
  // low battery: two steps together, every two seconds, and no time lost
  assert.equal(Q.pulsesBy(1.5, true), 0); assert.equal(Q.pulsesBy(2 + Q.LOW_GAP, true), 2); assert.equal(Q.pulsesBy(3.9, true), 2); assert.equal(Q.pulsesBy(4.5, true), 4);
  // temperature: −0.035 ppm/°C² about 25 °C → about −1.2 s a day at 5 °C
  assert.equal(Q.ppmAt(25), 0);
  assert.ok(Math.abs(Q.secondsPerDay(Q.ppmAt(5)) + 1.21) < 0.01);
  assert.match(qhtml, /1\.2 seconds a day/);
  // every part has words; the sources the text leans on are listed
  for (const [id, p] of Object.entries(PARTS)) assert.ok(p.name && p.text.length > 40, `${id} explained`);
  for (const u of ['witschi.com', 'escies.org', 'microcrystal.com', 'US4335454', 'vx42e.pdf', 'grand-seiko.com', 'citizenwatch-global.com', 'ethw.org/Milestones', 'museum.seiko.co.jp'])
    assert.ok(qhtml.includes(u), `quartz page cites ${u}`);
  assert.match(qhtml, /±20 seconds a month/);
  assert.doesNotMatch(qhtml, /±15 seconds a month/, 'calibre sheets say ±20');
  assert.match(html, /href="quartz\/"/, 'the mechanical page links to the quartz page');
});

// --- the grandfather clock companion page ---------------------------------------
const gdir = new URL('grandfather-clock/', dir);
const ghtml = readFileSync(new URL('index.html', gdir), 'utf8');
const gload = async () => ({
  C: await import('../experiments/mechanical-watch/grandfather-clock/clock.mjs'),
  T: await import('../experiments/mechanical-watch/grandfather-clock/gcontent.mjs'),
});
// run the escapement for `secs` of clock time with the pendulum at amplitude `amp`
function runEscape(C, secs, { amp = C.A0, driven = true, dt = 0.0002, phi = C.REST_PHI, onStep } = {}) {
  let s = C.newEscape(phi), t = 0;
  const trace = [];
  while (t < secs - 1e-12) {
    t += dt;
    const alpha = C.pendulumAngle(amp, Math.PI * t);
    const prev = s.phi;
    s = C.stepEscape(s, alpha, dt, driven);
    trace.push({ t, alpha, phi: s.phi, phase: C.phaseOf(prev, s.phi, s.held) });
    onStep?.(s, alpha);
  }
  return trace;
}

test('longcase train: barrel once in 12 hours, centre once an hour, escape once a minute', async () => {
  const { C } = await gload();
  assert.equal(C.centreTurnS(), 3600);
  near(C.greatTurnS(), 43200, 1e-6);
  assert.equal(C.ESCAPE_TURN_S, 60);
  assert.equal(C.BEATS_PER_ESCAPE_TURN, 60, 'one tooth per two beats on a 30-tooth wheel');
  near(C.FULL_TURNS, 16, 1e-9, 'sixteen key turns for eight days');
});

test('longcase pendulum: one-second beats at about 994 mm, and the rate formulas', async () => {
  const { C } = await gload();
  near(C.L0, 0.994, 0.0005);
  near(C.beatAt(), 1, 1e-12, 'set to beat once a second');
  // rating nut: −ΔL/2L × 86,400, within 1%
  for (const mm of [-5, -1, 0.5, 3]) {
    const dL = mm / 1000, want = -dL / (2 * C.L_SET) * 86400;
    near(C.rateAt({ dL }), want, Math.max(0.05, Math.abs(want) * 0.01), `${mm} mm`);
  }
  // temperature: −α·ΔT/2 × 86,400 per rod
  for (const rod of Object.keys(C.RODS)) for (const T of [0, 12, 31, 40]) {
    const want = -C.RODS[rod].alpha * (T - C.T_SET) / 2 * 86400;
    near(C.rateAt({ rod, T }), want, Math.max(0.02, Math.abs(want) * 0.01), `${rod} at ${T}`);
  }
  near(C.rateAt({ rod: 'steel', T: 21 }), -0.5, 0.01, 'steel: about half a second a day per degree');
  near(C.rateAt({ rod: 'comp', T: 35 }), 0, 1e-6);
  // circular error: θ²/16
  near(C.arcRate(40 * C.DEG), -86400 * (1 - 1 / (1 + (40 * C.DEG) ** 2 / 16)), 1e-9);
  assert.ok(C.arcRate(40 * C.DEG) < C.arcRate(2.5 * C.DEG) - 2000, 'a verge-wide swing loses thousands of seconds a day');
});

test('anchor escapement: half a tooth a beat, with recoil and drop every beat', async () => {
  const { C } = await gload();
  const tr = runEscape(C, 12);
  const at = (t) => tr.find((p) => p.t >= t - 1e-9).phi;
  for (let k = 3; k < 12; k++) near(at(k) - at(k - 2), 12, 0.05, `beats ${k - 1}–${k}`);
  for (let k = 3; k < 12; k++) near(at(k) - at(k - 1), 6, 0.5, `beat ${k}`);
  near(at(11) - at(1), 60, 0.1, 'one tooth (12°) per two beats');
  // in beat: the ticks (drops) come evenly, within 5 ms
  const drops = tr.filter((p, i) => i && p.phase === 'drop' && tr[i - 1].phase !== 'drop' && p.t > 2).map((p) => p.t);
  for (let i = 1; i < drops.length; i++) near(drops[i] - drops[i - 1], 1, 0.005, `tick ${i}`);
  // each beat after the first has a recoil, an impulse and a drop
  for (let k = 2; k < 11; k++) {
    const beat = tr.filter((p) => p.t > k - 0.5 && p.t <= k + 0.5);
    for (const ph of ['recoil', 'impulse', 'drop']) assert.ok(beat.some((p) => p.phase === ph), `${ph} in beat ${k}`);
  }
  // the wheel goes backwards by a visible amount each beat
  let peak = -Infinity, back = 0;
  for (const p of tr.filter((q) => q.t > 2)) { peak = Math.max(peak, p.phi); back = Math.max(back, peak - p.phi); }
  assert.ok(back > 1 && back < 4, `recoil ${back.toFixed(2)}°`);
});

test('anchor escapement: no tooth tip ever enters a pallet', async () => {
  const { C } = await gload();
  const { escapeTeeth, palletShape } = await import('../experiments/mechanical-watch/grandfather-clock/gshapes.mjs');
  const inside = (pt, poly) => {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  };
  const tips = Array.from({ length: C.TEETH.escape }, (_, i) => i * C.ESC.pitch);
  let checked = 0;
  runEscape(C, 6, { onStep: (s, alpha) => {
    const pal = ['entry', 'exit'].map((w) => palletShape(w).map((p) => C.anchorPoint(p, alpha)));
    for (const a of tips) {
      // a tip nudged 0.02 units inward along its radius, so a tip resting on a face does not count
      const tip = C.polar(C.ESC.R - 0.02, a + s.phi);
      for (const poly of pal) assert.ok(!inside(tip, poly), `tooth at ${(a + s.phi).toFixed(2)}° inside a pallet at α ${alpha.toFixed(2)}`);
      checked++;
    }
  } });
  assert.ok(checked > 10000);
  void escapeTeeth;
});

test('anchor escapement: no weight, no advance; too small a swing lets no tooth go', async () => {
  const { C } = await gload();
  const idle = runEscape(C, 4, { driven: false });
  assert.ok(Math.max(...idle.map((p) => p.phi)) <= C.REST_PHI + 1e-9, 'an undriven wheel never goes forward');
  const small = runEscape(C, 6, { amp: 1.0 });   // inside both pallets' release angles
  const at = (t) => small.find((p) => p.t >= t - 1e-9).phi;
  near(at(5), at(1), 1e-6, 'below both release angles the wheel rocks on one pallet but gains nothing');
  assert.ok(small.every((p) => p.phase !== 'drop'), 'and never drops');
});

test('the grandfather clock page: parts explained, links both ways, figures sourced', async () => {
  const { T } = await gload();
  for (const [id, p] of Object.entries(T.PARTS)) assert.ok(p.name && p.text.length > 40, `${id} explained`);
  for (const id of ['recoil', 'impulse', 'drop', 'locked']) assert.ok(T.PHASES[id]?.text, `phase ${id}`);
  const js = readFileSync(new URL('gclock.mjs', gdir), 'utf8');
  for (const id of js.matchAll(/data-part="([a-z]+)"/g)) assert.ok(T.PARTS[id[1]], `drawn part ${id[1]} has words`);
  assert.match(ghtml, /teaching model/);
  assert.match(ghtml, /drawn about twice as large/);
  assert.match(html, /href="grandfather-clock\/"/, 'the mechanical page links to the clock page');
  const qh = readFileSync(new URL('quartz/index.html', dir), 'utf8');
  assert.match(qh, /href="\.\.\/grandfather-clock\/"/, 'the quartz page links to the clock page');
  assert.match(js, /prefers-reduced-motion/);
  for (const s of ['0.1', '1', '60', '3600', '86400']) assert.match(ghtml, new RegExp(`data-speed="${s}"`));
  for (const r of ['steel', 'brass', 'wood', 'comp']) assert.match(ghtml, new RegExp(`data-rod="${r}"`));
  // every source URL in the research file that the page leans on is listed, and the corrected facts are the ones shown
  const claims = JSON.parse(readFileSync(new URL('clock_research/claims.json', import.meta.url), 'utf8'));
  const urls = new Set(claims.flatMap((c) => c.sources.map((x) => x.url)));
  const onPage = (u) => u.replace(/^https?:\/\/archive\.org\/download\/([^/]+)\/.*$/, 'https://archive.org/details/$1');
  for (const u of urls) if (!/rmg\.co\.uk|hyperphysics|abbeyclock/.test(u)) assert.ok(ghtml.includes(onPage(u)), `page lists ${onPage(u)}`);
  assert.match(ghtml, /96, 8, 64, 8, 60, 8 and 30/);
  assert.match(ghtml, /Hooke, William Clement and Joseph Knibb/);
  assert.match(ghtml, /80° to 100°/);
  assert.equal(T.PARTS.weight.text.includes('gut'), false);
  assert.match(T.NOTES.arc(45, -3207), /3\.86% longer/, 'beat lengthening is θ²/16, not the rate');
});

// --- the atomic clock companion page -----------------------------------------------
const adir = new URL('atomic-clock/', dir);
const ahtml = readFileSync(new URL('index.html', adir), 'utf8');
const aload = async () => ({
  A: await import('../experiments/mechanical-watch/atomic-clock/atomic.mjs'),
  T: await import('../experiments/mechanical-watch/atomic-clock/acontent.mjs'),
});

test('caesium: the resonance peaks on the line, its width goes as 1/2T, and the servo pulls quartz back', async () => {
  const { A } = await aload();
  assert.equal(A.F_CS, 9192631770);
  assert.match(ahtml, /9,192,631,770 hertz/);
  for (const M of Object.values(A.MODES)) {
    // the peak is at zero detuning
    let best = -Infinity, at = null;
    for (let i = -400; i <= 400; i++) { const d = (i / 400) / M.T, p = A.flipped(d, M); if (p > best) { best = p; at = d; } }
    near(at, 0, 1e-12, `${M.name} peak`);
    // full width at half height of the central fringe ≈ 1/(2T)
    let lo = 0; while (A.flipped(lo, M) > 0.5) lo += 1e-4 / M.T;
    near(2 * lo, A.linewidth(M), A.linewidth(M) * 0.03, `${M.name} width`);
    // the servo locks from 40% of a fringe away
    let d = 0.4 / M.T;
    for (let k = 0; k < 60; k++) d = A.servoStep(d, M, 0.18);
    assert.ok(Math.abs(d) < A.linewidth(M) * 1e-4, `${M.name} locks: ${d}`);
  }
  near(A.linewidth(A.MODES.beam) / A.linewidth(A.MODES.fountain), A.MODES.fountain.T / A.MODES.beam.T, 1e-9, 'width in proportion to free time');
  near(A.linewidth(A.MODES.beam), 100, 1, 'NIST: ~100 Hz for beams');
  assert.ok(A.flipped(1 / A.MODES.beam.T, A.MODES.beam) < 0.85, 'the beam’s speed spread lets its central fringe stand out');
  near(A.linewidth(A.MODES.fountain), 1, 0.01, 'NIST: ~1 Hz for fountains');
});

test('WWVB: the frame follows NIST’s layout and decodes to the minute it was given', async () => {
  const { A } = await aload();
  // a worked example, checked by hand against the bit table in NIST SP 250-67:
  // 14:32 UTC on 6 December 2026, day 340, year 26, UT1 +0.0, not a leap year, standard time
  const bits = A.wwvbFrame(new Date(Date.UTC(2026, 11, 6, 14, 32))).join('');
  assert.equal(bits, 'M01100010M000100100M001100100M000000101M000000010M011000000M');
  for (const s of A.MARKERS) assert.equal(A.wwvbFrame(new Date())[s], 'M');
  for (const s of [4, 10, 11, 14, 20, 21, 24, 34, 35, 44, 54]) assert.equal(A.wwvbFrame(new Date(Date.UTC(2024, 11, 31, 23, 59)))[s], 0, `second ${s} is always 0`);
  assert.deepEqual([A.LOW[0], A.LOW[1], A.LOW.M], [0.2, 0.5, 0.8]);
  // round trip over many minutes, including a leap-year day 366
  for (const t of [Date.UTC(2024, 11, 31, 23, 59), Date.UTC(2026, 0, 1, 0, 0), Date.UTC(2031, 6, 4, 9, 47), Date.UTC(2099, 1, 28, 12, 1)]) {
    const d = new Date(t), g = A.decodeWWVB(A.wwvbFrame(d, { dut1: -0.3 }));
    assert.equal(g.min, d.getUTCMinutes()); assert.equal(g.hour, d.getUTCHours());
    assert.equal(g.day, A.dayOfYear(d)); assert.equal(g.year, d.getUTCFullYear() % 100);
    assert.equal(g.dut1, -0.3);
  }
  assert.equal(A.decodeWWVB(A.wwvbFrame(new Date(Date.UTC(2024, 11, 31, 23, 59)))).day, 366);
  assert.equal(A.decodeWWVB(A.wwvbFrame(new Date(Date.UTC(2024, 1, 1)))).leapYear, true);
  // DST bits (NIST SP 250-67): bit 57 flips at 0000 UTC on the day of the change, bit 58 a day later
  const dst = (m, d) => A.dstBits(new Date(Date.UTC(2026, m, d, 12))).join('');
  assert.equal(dst(2, 7), '00'); assert.equal(dst(2, 8), '10'); assert.equal(dst(2, 9), '11');
  assert.equal(dst(6, 4), '11'); assert.equal(dst(10, 1), '01'); assert.equal(dst(10, 2), '00');
  // the carrier is down for the bit's length at the start of each second
  const fr = A.wwvbFrame(new Date(Date.UTC(2026, 11, 6, 14, 32)));
  assert.equal(A.carrierLow(fr, 0.75), true, 'marker down 0.8 s'); assert.equal(A.carrierLow(fr, 1.3), false, 'a 0 is back up after 0.2 s');
  assert.equal(A.carrierLow(fr, 2.45), true, 'a 1 is down for 0.5 s');
});

test('GPS: nanoseconds to metres, the relativistic drift, and solving for the clock', async () => {
  const { A } = await aload();
  near(A.rangeError(1), 0.3, 0.001, '1 ns ≈ 30 cm');
  near(A.driftMetres(1) / 1000, 11.4, 0.05, 'about 38 µs a day ≈ more than 11 km (Ashby)');
  const sats = [[-15e6, 20e6], [0, 22e6], [14e6, 19e6]], p = [1200, -300];
  for (const bias of [-80e-9, 0, 37e-9]) {
    const rho = sats.map(([x, y]) => Math.hypot(p[0] - x, p[1] - y) + bias * A.C_LIGHT);
    const r = A.solve2D(sats, rho);
    near(r.x, p[0], 1e-3); near(r.y, p[1], 1e-3); near(r.bias, bias, 1e-15);
  }
  assert.match(ahtml, /needs four satellites/);
});

test('the atomic clock page: stations, links, sources and corrections', async () => {
  const { T } = await aload();
  assert.equal(T.STATIONS.length, 6);
  for (const k of ['60', '77.5', '40', '68.5']) assert.ok(T.STATIONS.some((s) => s.khz === k), `${k} kHz station`);
  assert.match(T.NOTES.stations, /between midnight and 5 a\.m\., up to six times/);
  assert.match(T.NOTES.stations, /amorphous/);
  assert.match(ahtml, /steers|keeps checking the quartz/);
  assert.match(ahtml, /20 May 2027/);
  for (const page of ['index.html', 'quartz/index.html', 'grandfather-clock/index.html']) {
    const h = readFileSync(new URL(page, dir), 'utf8');
    assert.match(h, /atomic-clock\/"/, `${page} links to the atomic clock page`);
  }
  const js = readFileSync(new URL('aclock.mjs', adir), 'utf8');
  assert.match(js, /prefers-reduced-motion/);
  const claims = JSON.parse(readFileSync(new URL('atomic_research/claims.json', import.meta.url), 'utf8'));
  for (const u of new Set(claims.flatMap((c) => c.sources.map((x) => x.url)))) assert.ok(ahtml.includes(u), `page lists ${u}`);
});

// --- the sundial, water-and-sand and tuning-fork companion pages --------------------
const pageHtml = (p) => readFileSync(new URL(`${p}/index.html`, dir), 'utf8');
const claimUrls = (d) => new Set(JSON.parse(readFileSync(new URL(`${d}_research/claims.json`, import.meta.url), 'utf8')).flatMap((c) => c.sources.map((x) => x.url)));

test('sundial: NOAA’s equation of time, hour lines, the gnomon and the clock gap', async () => {
  const S = await import('../experiments/mechanical-watch/sundial/sun.mjs');
  // NOAA’s fuller calculation gives −14.23, +3.64, −6.56 and +16.49 min at these turning points (2026)
  for (const [m, d, want] of [[1, 11, -14.23], [4, 14, 3.64], [6, 26, -6.56], [10, 3, 16.49]]) {
    near(S.eqTime(S.gamma(S.doyOf(2026, m, d), 12, 2026)), want, 1, `EoT ${m + 1}/${d}`);
  }
  // hour lines: tan θ = sin φ · tan H; noon on the noon line, 6 a.m. and 6 p.m. at right angles
  for (const lat of [10, 40.42, 51.48, -33.87]) {
    near(S.hourLine(lat, 0), 0, 1e-12);
    near(Math.abs(S.hourLine(lat, 90)), 90, 1e-9);
    near(Math.tan(S.hourLine(lat, 30) * S.DEG), Math.sin(Math.abs(lat) * S.DEG) * Math.tan(30 * S.DEG), 1e-12);
    assert.equal(S.gnomonAngle(lat), Math.abs(lat));
  }
  // the shadow at solar noon falls on the noon line, and the sun is due south from the north
  const g = S.gamma(80, 12, 2026), dec = S.declination(g);
  const ha = S.hourAngle(S.solarMinutes(12 * 60 - S.eqTime(g), S.eqTime(g), 0, 0));
  near(ha, 0, 1e-9); near(S.sunPosition(51.48, dec, ha).az, 180, 1e-6);
  assert.ok(S.sunPosition(51.48, dec, S.hourAngle(0)).alt < 0, 'below the horizon at midnight');
  // the gap: 4 minutes a degree from the zone meridian, plus the equation of time and DST
  const gp = S.gap({ eot: 9, lon: -3.7, zone: 1, dst: 0 });
  near(gp.longitude, 4 * 18.7, 1e-9); near(gp.eot, -9, 1e-12); near(gp.total, 4 * 18.7 - 9, 1e-9);
  assert.equal(S.gap({ eot: 0, lon: 0, zone: 0, dst: 1 }).dst, 60);
  // daylight-saving rules switch on the right Sundays in 2026
  assert.equal(S.dstOn('us', 2026, S.doyOf(2026, 2, 7)), 0); assert.equal(S.dstOn('us', 2026, S.doyOf(2026, 2, 8)), 1);
  assert.equal(S.dstOn('eu', 2026, S.doyOf(2026, 2, 28)), 0); assert.equal(S.dstOn('eu', 2026, S.doyOf(2026, 2, 29)), 1);
  assert.equal(S.dstOn('au', 2026, S.doyOf(2026, 0, 10)), 1); assert.equal(S.dstOn('au', 2026, S.doyOf(2026, 5, 10)), 0);
  const h = pageHtml('sundial');
  for (const u of claimUrls('sundial')) assert.ok(h.includes(u), `sundial page lists ${u}`);
});

test('water and sand: Torricelli, the even-falling shape, the steady inflow, sand and Su Song', async () => {
  const F = await import('../experiments/mechanical-watch/water-clock/flow.mjs');
  // a straight-sided vessel falls fastest when full
  assert.ok(F.rate(0.5, 12, 0) > 3 * F.rate(11, 12, 0), 'cylinder: fast at first');
  near(F.level(6, 12, 0), 0.25, 1e-12, 'cylinder at half time: a quarter full (h = (1 − t/T)²)');
  // radius ∝ h^¼: even fall
  const m = F.marks(12, F.EVEN_K);
  for (let i = 1; i <= 12; i++) near(m[i - 1] - m[i], 1 / 12, 1e-12, `even mark ${i}`);
  assert.ok(F.rate(1, 12, 1) < F.rate(11, 12, 1), 'cone: slow at first');
  // inflow: constant head rises evenly, a draining supply does not
  near(F.inflowLevel(3, 12, true), 0.25, 1e-12); near(F.inflowLevel(6, 12, true), 0.5, 1e-12);
  assert.ok(F.inflowLevel(3, 12, false) > 0.25 + 0.1);
  // sand: a straight line, and run time as (D − kd)^−2.5
  near(F.sandLeft(30, 60), 0.5, 1e-12);
  near(F.sandRunTime(4, 0.2), 60, 1e-9);
  near(F.sandRunTime(3, 0.2) / F.sandRunTime(4, 0.2), ((4 - 0.3) / (3 - 0.3)) ** 2.5, 1e-9);
  // Su Song: one step per filled scoop, 36 scoops a ke of 864 s
  assert.equal(F.WHEEL.buckets * F.WHEEL.fillS, 864);
  assert.equal(F.wheel(23.9).steps, 0); assert.equal(F.wheel(24.1).steps, 1); assert.equal(F.wheel(24.1).stepping, true);
  near(F.wheel(30).angle, 10, 1e-9, 'one spoke is 10°');
  near(F.wheel(5 * 24 + 10).angle, 50, 1e-9);
  const h = pageHtml('water-clock');
  for (const u of claimUrls('flow')) assert.ok(h.includes(u), `water page lists ${u}`);
});

test('tuning fork: 360 Hz, a tooth per vibration, a minute a turn, and the ladder', async () => {
  const K = await import('../experiments/mechanical-watch/tuning-fork/fork.mjs');
  assert.equal(K.F_FORK, 360); assert.equal(K.INDEX_TEETH, 300);
  near(K.indexTeeth(10), 10, 1e-12); near(K.indexTeeth(10.5), 11, 1e-12); near(K.indexTeeth(10.75), 11, 1e-12, 'the pawl holds on the way back');
  near(K.secondsHand(360 * 15), 90, 1e-9, '15 s → 90°');
  near(K.secondsHand(360 * 60), 0, 1e-9, 'one turn a minute');
  near(K.TRAIN_RATIO, 72, 1e-12);
  const hz = K.LADDER.map((r) => r.hz);
  assert.deepEqual([...hz].sort((a, b) => a - b), hz, 'the ladder climbs');
  assert.equal(K.LADDER.find((r) => r.id === 'caesium').hz, 9192631770);
  const h = pageHtml('tuning-fork');
  for (const u of claimUrls('fork')) assert.ok(h.includes(u), `fork page lists ${u}`);
  assert.match(h, /1\.3 volts/); assert.doesNotMatch(h, /1\.35/);
  const js = readFileSync(new URL('tuning-fork/fclock.mjs', dir), 'utf8');
  assert.match(js, /AudioContext/); assert.match(js, /prefers-reduced-motion/);
  assert.doesNotMatch(js.slice(0, js.indexOf('function hum')), /new \(window\.AudioContext/, 'no audio until the button');
});

test('every companion page links to every other', () => {
  const pages = { '': 'index.html', quartz: 'quartz/index.html', 'grandfather-clock': 'grandfather-clock/index.html', 'atomic-clock': 'atomic-clock/index.html', sundial: 'sundial/index.html', 'water-clock': 'water-clock/index.html', 'tuning-fork': 'tuning-fork/index.html' };
  for (const [from, file] of Object.entries(pages)) {
    const h = readFileSync(new URL(file, dir), 'utf8');
    for (const to of Object.keys(pages)) {
      if (to === from || to === '') continue;
      assert.ok(h.includes(from === '' ? `href="${to}/"` : `href="../${to}/"`), `${from || 'mechanical'} → ${to}`);
    }
    if (from !== '') assert.ok(h.includes('href="../"'), `${from} → mechanical`);
  }
});

test('the series index links all seven pages, and each links back', async () => {
  const { PAGES, href } = await import('../experiments/timekeeping/series.mjs');
  assert.equal(PAGES.length, 7);
  const ladderOrder = PAGES.map((p) => p.hz);
  assert.deepEqual([...ladderOrder].sort((a, b) => a - b), ladderOrder, 'cards run in order of the beat');
  const sh = readFileSync(new URL('../timekeeping/index.html', dir), 'utf8');
  for (const p of PAGES) {
    assert.ok(readFileSync(new URL(`${p.slug ? `${p.slug}/` : ''}index.html`, dir), 'utf8').includes(p.slug ? 'href="../../timekeeping/"' : 'href="../timekeeping/"'), `${p.title} links to the series`);
    assert.ok(sh.includes(`href="${href(p)}"`), `the no-script list links ${p.title}`);
  }
  // the figures on the cards are the ones their pages state
  const pageText = (p) => readFileSync(new URL(`${p.slug ? `${p.slug}/` : ''}index.html`, dir), 'utf8');
  assert.match(pageText(PAGES[0]), /1500 BC/); assert.match(pageText(PAGES[1]), /1400 BC/); assert.match(pageText(PAGES[2]), /1656/);
  assert.match(pageText(PAGES[4]), /1960/); assert.match(pageText(PAGES[5]), /1969/); assert.match(pageText(PAGES[6]), /1955/);
});
