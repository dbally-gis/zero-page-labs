import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { MIN_PICKS, MAX_PICKS, finishTime, progress, raceLength, raceSpeed, results, togglePick, kmhToMph, formatKmh, formatSeconds, sanitizePicks, raceClock } from '../experiments/bird-race/race.mjs';

const dir = new URL('../experiments/bird-race/', import.meta.url);
const data = JSON.parse(readFileSync(new URL('data/racers.json', dir), 'utf8'));
const html = readFileSync(new URL('index.html', dir), 'utf8');
const sources = Object.fromEntries(data.sources.map(s => [s.id, s]));
const D = data.distanceM;
const PER_KMH = { 'm/s': 3.6, 'km/h': 1, mph: 1.609344 };

function* combos(items, k, start = 0, acc = []) {
  if (acc.length === k) { yield acc; return; }
  for (let i = start; i < items.length; i++) yield* combos(items, k, i + 1, [...acc, items[i]]);
}

// Step the race a millisecond at a time and record when each racer crosses the line.
function simulateFinishes(racers, mode) {
  const done = new Map();
  for (let t = 0; done.size < racers.filter(r => raceSpeed(r, mode)).length && t < 60; t += 0.001) {
    for (const r of racers) {
      const s = raceSpeed(r, mode);
      if (s && !done.has(r.id) && progress(s.kmh, t, D) >= 1) done.set(r.id, t);
    }
  }
  return [...done.keys()];
}

test('racers.json is rebuilt from the current claims', () => {
  execFileSync('python3', [fileURLToPath(new URL('build_bird_race.py', import.meta.url)), '--check'], { stdio: 'pipe' });
});

test('the race is 100 m', () => assert.equal(D, 100));

test('every speed is the number in its source quote, converted to km/h', () => {
  for (const r of data.racers) {
    for (const [mode, s] of Object.entries(r.speeds)) {
      if (!s) continue;
      const src = sources[s.source];
      assert.ok(src, `${r.id}/${mode}: source ${s.source} missing from the list`);
      assert.ok(src.quote.includes(s.quoted), `${r.id}: "${s.quoted}" not in "${src.quote}"`);
      const top = Math.max(...s.quoted.match(/\d+(?:\.\d+)?/g).map(Number));
      assert.ok(PER_KMH[s.unit], `${r.id}: unknown unit ${s.unit}`);
      assert.ok(Math.abs(top * PER_KMH[s.unit] - s.kmh) < 0.1, `${r.id}/${mode}: ${top} ${s.unit} -> ${s.kmh} km/h`);
    }
  }
});

test('every speed carries a status, a kind of speed, a method and a source link', () => {
  for (const r of data.racers) for (const s of Object.values(r.speeds)) {
    if (!s) continue;
    assert.ok(['measured', 'estimated', 'disputed', 'myth', 'limit'].includes(s.status), `${r.id}: ${s.status}`);
    assert.ok(s.mode && s.method && s.label, r.id);
    assert.match(sources[s.source].url, /^https:\/\//);
    assert.ok(sources[s.source].quote.length > 5);
  }
});

test('ghost lanes carry only myth or disputed numbers; solid bird lanes never do', () => {
  for (const r of data.racers) for (const s of Object.values(r.speeds)) {
    if (!s) continue;
    if (r.kind === 'ghost') assert.ok(['myth', 'disputed'].includes(s.status), r.id);
    if (r.kind === 'bird') assert.ok(['measured', 'estimated'].includes(s.status), r.id);
  }
});

test('dive mode only ever shows a dive; level mode never shows a dive', () => {
  for (const r of data.racers) {
    if (r.kind === 'reference') continue;
    if (r.speeds.dive) assert.ok(['dive', 'courtship-display'].includes(r.speeds.dive.mode), r.id);
    if (r.speeds.level) assert.ok(!['dive', 'courtship-display'].includes(r.speeds.level.mode), r.id);
  }
});

test('birds with no sourced dive have none in dive mode (no made-up figure)', () => {
  const noDive = data.racers.filter(r => r.kind !== 'reference' && !r.speeds.dive);
  assert.ok(noDive.some(r => r.id === 'peregrine'), 'the cruising peregrine has no measured top dive');
  for (const r of noDive) assert.equal(raceSpeed(r, 'dive'), null);
  const [row] = results([noDive[0], data.racers.find(r => r.id === 'car')], 'dive', D).filter(x => x.racer === noDive[0]);
  assert.equal(row.time, null);
  assert.equal(row.place, null);
});

test('Usain Bolt and a vehicle are available in both modes', () => {
  const bolt = data.racers.find(r => r.id === 'sprinter');
  const car = data.racers.find(r => r.id === 'car');
  for (const m of ['level', 'dive']) { assert.ok(raceSpeed(bolt, m)); assert.ok(raceSpeed(car, m)); }
  assert.equal(car.speeds.level.status, 'limit');
});

test('finish order, stepped a millisecond at a time, matches the sorted sourced speeds for every 2–6 racer pick', () => {
  for (const mode of ['level', 'dive']) {
    const racing = data.racers.filter(r => raceSpeed(r, mode));
    let checked = 0;
    for (let k = MIN_PICKS; k <= Math.min(MAX_PICKS, racing.length); k++) {
      for (const pick of combos(racing, k)) {
        const expected = [...pick].sort((a, b) => raceSpeed(b, mode).kmh - raceSpeed(a, mode).kmh);
        const got = results(pick, mode, D).map(r => r.racer);
        // ties (e.g. a reference shared by both modes) may finish in either order
        got.forEach((r, i) => assert.equal(raceSpeed(r, mode).kmh, raceSpeed(expected[i], mode).kmh, `${mode}: ${pick.map(p => p.id)}`));
        checked++;
      }
    }
    const choose = (n, k) => (k === 0 ? 1 : (n * choose(n - 1, k - 1)) / k);
    let all = 0;
    for (let k = MIN_PICKS; k <= Math.min(MAX_PICKS, racing.length); k++) all += choose(racing.length, k);
    assert.equal(checked, all, `${mode}: every combination checked`);
    assert.ok(racing.length >= 6, `${mode}: at least six racers can race`);
  }
});

test('the stepped race agrees with results() on a full default field', () => {
  for (const mode of ['level', 'dive']) {
    const pick = data.defaultPicks[mode].map(id => data.racers.find(r => r.id === id));
    const stepped = simulateFinishes(pick, mode);
    const listed = results(pick, mode, D).filter(r => r.time !== null).map(r => r.racer.id);
    assert.deepEqual(stepped, listed, mode);
  }
});

test('a racer covers 100 m in distance ÷ speed, and the clock runs until the slowest finishes', () => {
  assert.ok(Math.abs(finishTime(36, 100) - 10) < 1e-9);
  assert.equal(progress(36, 5, 100), 0.5);
  assert.equal(progress(36, 50, 100), 1);
  assert.equal(progress(36, 0, 100), 0);
  assert.throws(() => finishTime(0, 100));
  const pick = data.defaultPicks.level.map(id => data.racers.find(r => r.id === id));
  const slowest = Math.min(...pick.map(r => raceSpeed(r, 'level').kmh));
  assert.ok(Math.abs(raceLength(pick, 'level', D) - finishTime(slowest, D)) < 1e-9);
});

test('a visitor can pick at least 2 and no more than 6 racers', () => {
  assert.deepEqual(togglePick(['a', 'b'], 'a'), { picks: ['a', 'b'], refused: 'min' });
  assert.deepEqual(togglePick(['a', 'b', 'c'], 'a'), { picks: ['b', 'c'], refused: null });
  const six = ['a', 'b', 'c', 'd', 'e', 'f'];
  assert.deepEqual(togglePick(six, 'g'), { picks: six, refused: 'max' });
  assert.deepEqual(togglePick(six.slice(0, 5), 'g').picks.length, 6);
  for (const m of ['level', 'dive']) {
    assert.ok(data.defaultPicks[m].length >= MIN_PICKS && data.defaultPicks[m].length <= MAX_PICKS);
  }
});

test('at least three "chart says / truth" cases, each citing listed sources', () => {
  assert.ok(data.myths.length >= 3);
  for (const m of data.myths) {
    assert.ok(m.says && m.truth);
    for (const id of m.sources) assert.ok(sources[id], `${m.title}: ${id}`);
  }
});

test('every racer has its illustration on disk', () => {
  for (const r of data.racers) assert.ok(existsSync(new URL(r.art, dir)), r.art);
});

test('a speed published in km/h is displayed as the number published, not double-rounded', () => {
  for (const r of data.racers) for (const s of Object.values(r.speeds)) {
    if (!s || s.unit !== 'km/h') continue;
    const top = Math.max(...s.quoted.match(/\d+(?:\.\d+)?/g).map(Number));
    assert.equal(formatKmh(s.kmh), formatKmh(top), `${r.id}: shows ${formatKmh(s.kmh)}, source says ${top}`);
  }
});

test('unit display: km/h to mph and rounding', () => {
  assert.ok(Math.abs(kmhToMph(160.9344) - 100) < 1e-9);
  assert.equal(formatKmh(43.6), '43.6');
  assert.equal(formatKmh(389.46), '389');
  assert.equal(formatKmh(72), '72');
});

test('the page has the level/dive switch and states the flying start', () => {
  assert.match(html, /data-mode="level"/);
  assert.match(html, /data-mode="dive"/);
  assert.match(html, /flying start/i);
  assert.match(html, /AI-generated/);
});

test('each speed is read in the unit its source uses', () => {
  for (const r of data.racers) for (const s of Object.values(r.speeds)) {
    if (!s) continue;
    const src = sources[s.source];
    if (s.unit === 'm/s') assert.match(`${src.quote} ${src.note}`, /m\/s|m s-1|ms-1|m s −1/, `${r.id}: no m/s in its source`);
    if (s.unit === 'km/h') assert.match(s.quoted, /km\/h|kph/, `${r.id}: km/h not quoted`);
    if (s.unit === 'mph') assert.match(s.quoted, /mph/, `${r.id}: mph not quoted`);
  }
});

test('places start at 1 and a racer with no speed has no place and does not stretch the clock', () => {
  const pere = data.racers.find(r => r.id === 'peregrine');
  const gyr = data.racers.find(r => r.id === 'gyrfalcon');
  const car = data.racers.find(r => r.id === 'car');
  const rows = results([pere, car, gyr], 'dive', D);
  assert.deepEqual(rows.map(r => [r.racer.id, r.place]), [['gyrfalcon', 1], ['car', 2], ['peregrine', null]]);
  assert.ok(Math.abs(raceLength([pere, car, gyr], 'dive', D) - finishTime(car.speeds.dive.kmh, D)) < 1e-9);
  assert.equal(raceLength([pere], 'dive', D), 0);
});

test('number formats: two decimals under 10 s, one above; whole km/h from 100', () => {
  assert.equal(formatSeconds(9.584), '9.58');
  assert.equal(formatSeconds(10.34), '10.3');
  assert.equal(formatKmh(99.94), '99.9');
  assert.equal(formatKmh(100.4), '100');
  assert.equal(formatKmh(136.79), '137');
});

test('stored picks are used only when they are 2–6 distinct known racers', () => {
  const ids = data.racers.map(r => r.id);
  assert.deepEqual(sanitizePicks(['car', 'sprinter'], ids), ['car', 'sprinter']);
  assert.equal(sanitizePicks(['peregrine', 'peregrine', 'peregrine'], ids), null);
  assert.equal(sanitizePicks(ids.slice(0, 7), ids), null);
  assert.equal(sanitizePicks(['car'], ids), null);
  assert.equal(sanitizePicks(['car', 'dodo'], ids), null);
  assert.equal(sanitizePicks('car,sprinter', ids), null);
  assert.equal(sanitizePicks(null, ids), null);
});

test('slow motion slows the race clock', () => {
  assert.equal(raceClock(2000, 1), 2);
  assert.equal(raceClock(2000, 0.25), 0.5);
  assert.equal(raceClock(2000, 0.1), 0.2);
  assert.equal(raceClock(-5, 1), 0);
});

test('each ghost lane is stamped with the status of its own claims', () => {
  for (const r of data.racers.filter(x => x.kind === 'ghost')) {
    const statuses = new Set(Object.values(r.speeds).filter(Boolean).map(s => s.status));
    assert.equal(r.stamp, statuses.has('disputed') ? 'disputed' : 'myth', r.id);
  }
  assert.equal(data.racers.find(r => r.id === 'needletail').stamp, 'myth');
  assert.equal(data.racers.find(r => r.id === 'peregrine-389').stamp, 'disputed');
});

test('every "chart says" side cites a chart claim, and every racer blurb source exists', () => {
  for (const m of data.myths) {
    assert.ok(m.sources.some(id => ['myth', 'disputed'].includes(sources[id].status)), `${m.title}: no chart source`);
  }
  for (const r of data.racers) for (const id of r.blurbSources) assert.ok(sources[id], `${r.id}: ${id}`);
});

test('the peregrine says its dives were timed, just not at top speed', () => {
  const pere = data.racers.find(r => r.id === 'peregrine');
  const { lane, card, sources: cited } = pere.none.dive;
  assert.match(lane, /could confirm/i);
  assert.match(card, /81 km\/h/);
  assert.ok(cited.includes('peregrine-dive-ponitz-measured'));
  assert.match(sources['peregrine-dive-ponitz-measured'].quote, /22\.5/);
});

test('every speed says what kind of speed it is, or that its source does not say', () => {
  const known = ['level-airspeed', 'level-groundspeed', 'dive', 'courtship-display', 'migration-average', 'unknown', 'listed-max-airspeed', 'gliding'];
  for (const r of data.racers) for (const s of Object.values(r.speeds)) {
    if (!s) continue;
    assert.ok(s.kindText || known.includes(s.mode), `${r.id}: ${s.mode}`);
    if (r.kind === 'reference') assert.ok(s.kindText, `${r.id} needs its own kind text`);
  }
});

// Every number written in the page's prose must come from somewhere the page cites or races.
function allowedNumbers() {
  const pool = new Set();
  const addText = text => (String(text).match(/\d[\d,]*(?:\.\d+)?/g) ?? []).forEach(n => pool.add(n.replace(/,/g, '')));
  for (const s of data.sources) { addText(s.quote); addText(s.note); addText(s.method); }
  for (const r of data.racers) for (const s of Object.values(r.speeds)) {
    if (!s) continue;
    for (const v of [s.kmh, ...(s.range ?? [])]) {
      pool.add(formatKmh(v)); pool.add(String(Math.round(v))); pool.add(formatKmh(kmhToMph(v))); pool.add(String(Math.round(kmhToMph(v))));
    }
  }
  pool.add(String(D));
  return pool;
}

test('every number in the descriptions and myth cards comes from a cited source or a raced speed', () => {
  const pool = allowedNumbers();
  const texts = [];
  for (const r of data.racers) {
    texts.push([r.id, r.blurb], [r.id, r.name]);
    for (const v of Object.values(r.none)) texts.push([r.id, v.lane], [r.id, v.card]);
  }
  for (const m of data.myths) texts.push([m.title, m.says], [m.title, m.truth], [m.title, m.title]);
  for (const [who, text] of texts) {
    for (const n of text.match(/\d[\d,]*(?:\.\d+)?/g) ?? []) {
      assert.ok(pool.has(n.replace(/,/g, '')), `${who}: ${n} is not in any cited source or raced speed`);
    }
  }
});

test('each "how" label names the method its source used', () => {
  const pairs = [[/radar/i, /radar/i], [/laser/i, /laser/i], [/GPS/, /GPS/], [/filmed/i, /video|camera/i], [/optical/i, /optical/i], [/wind tunnel/i, /wind tunnel/i]];
  for (const r of data.racers) for (const s of Object.values(r.speeds)) {
    if (!s) continue;
    for (const [inLabel, inMethod] of pairs) {
      if (inLabel.test(s.label)) assert.match(s.method, inMethod, `${r.id}: label "${s.label}" vs method "${s.method}"`);
    }
  }
});

test('six stored picks survive a reload; an object does not crash the check', () => {
  const ids = data.racers.map(r => r.id);
  assert.deepEqual(sanitizePicks(ids.slice(0, 6), ids), ids.slice(0, 6));
  assert.equal(sanitizePicks({}, ids), null);
  assert.equal(sanitizePicks({ length: 3 }, ids), null);
});

test('racers with no speed keep their pick order at the back', () => {
  const ghostLevel = data.racers.filter(r => !r.speeds.dive && r.kind !== 'reference').slice(0, 3);
  const car = data.racers.find(r => r.id === 'car');
  const rows = results([...ghostLevel, car], 'dive', D);
  assert.deepEqual(rows.map(r => r.racer.id), ['car', ...ghostLevel.map(r => r.id)]);
});

test('ten seconds switches to one decimal', () => {
  assert.equal(formatSeconds(9.999), '10.00');
  assert.equal(formatSeconds(10), '10.0');
});
