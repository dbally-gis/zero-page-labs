import { MAX_PICKS, MIN_PICKS, finishTime, formatKmh, formatSeconds, kmhToMph, progress, raceClock, raceLength, raceSpeed, results, sanitizePicks, togglePick } from './race.mjs';

const MODE_TEXT = {
  'level-airspeed': 'Level flight · airspeed',
  'level-groundspeed': 'Level flight · ground speed',
  dive: 'Dive',
  'courtship-display': 'Courtship dive',
  'migration-average': 'Migration average · ground speed',
  unknown: 'Not stated by the source',
  'listed-max-airspeed': 'Listed as "maximum airspeed", method not given',
  gliding: 'Fast gliding, method not given',
};
const MODE_NOTE = {
  level: 'Flapping or gliding along. Swifts, ducks and pigeons, at speeds tracked by radar, GPS or camera.',
  dive: 'Falling with gravity, wings folded. Only a few dives have ever been measured.',
};
const STORE = 'zpl-bird-race-v1';

const $ = id => document.getElementById(id);
const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
};

const data = await (await fetch('data/racers.json')).json();
const byId = Object.fromEntries(data.racers.map(r => [r.id, r]));
const sourceIndex = Object.fromEntries(data.sources.map((s, i) => [s.id, i + 1]));

const saved = (() => { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } })();
const ids = Object.keys(byId);
const state = {
  mode: saved.mode === 'dive' ? 'dive' : 'level',
  picks: {
    level: sanitizePicks(saved.picks?.level, ids) ?? [...data.defaultPicks.level],
    dive: sanitizePicks(saved.picks?.dive, ids) ?? [...data.defaultPicks.dive],
  },
  running: false,
  frame: 0,
};
const save = () => { try { localStorage.setItem(STORE, JSON.stringify({ mode: state.mode, picks: state.picks })); } catch { /* storage is a convenience */ } };

const picked = () => state.picks[state.mode].map(id => byId[id]);
const speedText = kmh => `${formatKmh(kmh)} km/h · ${formatKmh(kmhToMph(kmh))} mph`;
const statusTag = status => el('span', `tag ${status}`, status);
const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const noneText = (racer, part) => racer.none?.[state.mode]?.[part]
  ?? (part === 'lane' ? `No sourced ${state.mode === 'dive' ? 'dive' : 'level'} speed found`
    : `We found no sourced ${state.mode === 'dive' ? 'dive' : 'level-flight'} speed for this racer, so it stays at the start.`);
const refLinks = (node, idsList) => idsList.forEach((id, i) => {
  const a = el('a', '', String(sourceIndex[id]));
  a.href = `#src-${id}`;
  node.append(i ? ', ' : '', a);
});

function lane(racer) {
  const speed = raceSpeed(racer, state.mode);
  const row = el('div', `lane ${racer.kind}${speed ? '' : ' none'}`);
  row.dataset.id = racer.id;
  const label = el('div', 'lane-label');
  label.append(el('b', '', racer.name));
  const sub = el('span', 'lane-speed');
  if (speed) {
    sub.append(`${formatKmh(speed.kmh)} km/h `, statusTag(speed.status));
  } else {
    sub.textContent = noneText(racer, 'lane');
  }
  label.append(sub);
  const run = el('div', 'runway');
  const sprite = el('img', 'sprite');
  sprite.src = racer.art;
  sprite.alt = '';
  sprite.decoding = 'async';
  if (racer.kind === 'ghost') run.append(el('span', 'stamp', racer.stamp.toUpperCase()));
  run.append(sprite, el('span', 'time'));
  row.append(label, run);
  return row;
}

function drawTrack() {
  const track = $('track');
  track.replaceChildren(...picked().map(lane));
  track.style.setProperty('--lanes', picked().length);
  place(0);
  $('clock').textContent = formatSeconds(0);
}

function place(t) {
  for (const row of $('track').children) {
    const speed = raceSpeed(byId[row.dataset.id], state.mode);
    const f = speed ? progress(speed.kmh, t, data.distanceM) : 0;
    row.style.setProperty('--p', f);
    const time = row.querySelector('.time');
    if (speed && f >= 1) {
      time.textContent = `${formatSeconds(finishTime(speed.kmh, data.distanceM))} s`;
      row.classList.add('done');
    } else {
      time.textContent = '';
      row.classList.remove('done');
    }
  }
}

function drawChips() {
  const chips = $('chips');
  const picks = state.picks[state.mode];
  chips.replaceChildren(...data.racers.map(racer => {
    const speed = raceSpeed(racer, state.mode);
    const on = picks.includes(racer.id);
    const chip = el('button', `chip ${racer.kind}${speed ? '' : ' none'}`);
    chip.type = 'button';
    chip.setAttribute('aria-pressed', String(on));
    chip.dataset.id = racer.id;
    const img = el('img');
    img.src = racer.art;
    img.alt = '';
    img.loading = 'lazy';
    const text = el('span', 'chip-text');
    text.append(el('b', '', racer.name), el('small', '', speed ? `${formatKmh(speed.kmh)} km/h · ${speed.status}` : 'none found'));
    chip.append(img, text);
    return chip;
  }));
  $('pick-count').textContent = `${picks.length} of ${MAX_PICKS}`;
}

function drawCards() {
  const cards = $('cards');
  cards.replaceChildren(...results(picked(), state.mode, data.distanceM).map(({ racer, speed, time, place }) => {
    const li = el('li', `card ${racer.kind}`);
    const head = el('div', 'card-head');
    head.append(el('span', 'place', place ? String(place) : '–'));
    const name = el('div', 'card-name');
    name.append(el('b', '', racer.name));
    if (racer.latin) name.append(el('i', '', racer.latin));
    head.append(name);
    li.append(head);
    if (!speed) {
      const note = el('p', 'none-note', noneText(racer, 'card'));
      const noneSources = racer.none?.[state.mode]?.sources ?? [];
      if (noneSources.length) { const refs = el('span', 'refs', ' Source '); refLinks(refs, noneSources); note.append(refs); }
      li.append(note);
      li.append(blurb(racer));
      return li;
    }
    const big = el('p', 'card-speed');
    big.append(el('b', '', speedText(speed.kmh)), ' ', statusTag(speed.status));
    li.append(big);
    if (speed.range) li.append(el('p', 'range', `Published as a range, ${formatKmh(speed.range[0])}–${formatKmh(speed.range[1])} km/h; it races at the top.`));
    const facts = el('dl', 'facts');
    const fact = (k, v) => { const d = el('div'); d.append(el('dt', '', k), el('dd', '', v)); facts.append(d); };
    fact('Kind of speed', speed.kindText ?? MODE_TEXT[speed.mode] ?? speed.mode);
    fact('How', speed.label);
    fact('100 m in', `${formatSeconds(time)} s`);
    li.append(facts, blurb(racer));
    const src = data.sources[sourceIndex[speed.source] - 1];
    const how = el('details', 'how');
    how.append(el('summary', '', 'Where this number comes from'));
    const q = el('blockquote', '', `“${src.quote}”`);
    const cite = el('p', 'cite');
    const a = el('a', '', new URL(src.url).hostname.replace(/^www\./, ''));
    a.href = src.url;
    a.rel = 'noopener';
    cite.append(`Method: ${src.method}. `, a, ` · `);
    const ref = el('a', '', `source ${sourceIndex[speed.source]}`);
    ref.href = `#src-${speed.source}`;
    cite.append(ref);
    how.append(q, cite);
    li.append(how);
    return li;
  }));
}

function blurb(racer) {
  const p = el('p', 'blurb', racer.blurb);
  if (racer.blurbSources?.length) {
    const refs = el('span', 'refs', ' Source ');
    refLinks(refs, racer.blurbSources);
    p.append(refs);
  }
  return p;
}

function drawMyths() {
  $('myths').replaceChildren(...data.myths.map(myth => {
    const card = el('article', 'myth-card');
    card.append(el('h3', '', myth.title));
    const says = el('p', 'says');
    says.append(el('span', 'tag myth', 'chart says'), ' ', myth.says);
    const truth = el('p', 'truth');
    truth.append(el('span', 'tag record', 'on the record'), ' ', myth.truth);
    const refs = el('p', 'refs', 'Sources: ');
    refLinks(refs, myth.sources);
    card.append(says, truth, refs);
    return card;
  }));
}

function drawSources() {
  $('sources').replaceChildren(...data.sources.map(s => {
    const li = el('li');
    li.id = `src-${s.id}`;
    li.append(el('b', '', `${s.bird}. `), `“${s.quote}” `);
    const a = el('a', '', s.url.replace(/^https?:\/\//, '').slice(0, 70) + (s.url.length > 78 ? '…' : ''));
    a.href = s.url;
    a.rel = 'noopener';
    li.append(a, el('span', `tag ${s.status}`, s.status));
    return li;
  }));
}

function drawMode() {
  for (const b of document.querySelectorAll('.mode')) {
    const on = b.dataset.mode === state.mode;
    b.setAttribute('aria-checked', String(on));
    b.tabIndex = on ? 0 : -1;
  }
  $('mode-note').textContent = MODE_NOTE[state.mode];
  document.body.dataset.mode = state.mode;
}

function redraw() {
  stop();
  drawMode();
  drawChips();
  drawTrack();
  drawCards();
  $('caption').textContent = 'Pick your racers, then press Race.';
}

function stop(why) {
  if (why && state.running) $('caption').textContent = why;
  cancelAnimationFrame(state.frame);
  state.running = false;
  $('go').innerHTML = '<span aria-hidden="true">▶</span> Race';
}

function race() {
  if (state.running) { stop('Stopped. Press Race to start again.'); return; }
  const length = raceLength(picked(), state.mode, data.distanceM);
  if (!length) { $('caption').textContent = 'None of these racers has a published speed here. Pick another.'; return; }
  const rate = Number($('slow').value) || 1;
  state.running = true;
  $('go').innerHTML = '<span aria-hidden="true">■</span> Stop';
  $('caption').textContent = 'And they’re off…';
  const start = performance.now();
  const tick = now => {
    const t = reducedMotion() ? length : Math.min(length, raceClock(now - start, rate));
    place(t);
    $('clock').textContent = formatSeconds(t);
    if (t < length) { state.frame = requestAnimationFrame(tick); return; }
    stop();
    const order = results(picked(), state.mode, data.distanceM).filter(r => r.time !== null);
    const [first] = order;
    let text = `${first.racer.name} wins in ${formatSeconds(first.time)} s.`;
    if (first.racer.kind === 'ghost') {
      text += first.speed.status === 'disputed'
        ? ' That number is disputed: reported, but never properly checked.'
        : ' None of the sources we found says how that number was measured.';
      const bird = order.find(r => r.racer.kind === 'bird');
      if (bird) text += ` Fastest measured bird: ${bird.racer.name}, ${formatSeconds(bird.time)} s.`;
    }
    $('caption').textContent = text;
  };
  state.frame = requestAnimationFrame(tick);
}

function setMode(mode) {
  if (mode === state.mode) return;
  state.mode = mode;
  save();
  redraw();
  document.querySelector(`.mode[data-mode="${mode}"]`).focus();
}
document.querySelector('.mode-row').addEventListener('click', e => {
  const b = e.target.closest('.mode');
  if (b) setMode(b.dataset.mode);
});
document.querySelector('.mode-row').addEventListener('keydown', e => {
  if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) || !e.target.closest('.mode')) return;
  e.preventDefault();
  setMode(state.mode === 'level' ? 'dive' : 'level');
});
$('chips').addEventListener('click', e => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  const { picks, refused } = togglePick(state.picks[state.mode], chip.dataset.id);
  if (refused) {
    $('caption').textContent = refused === 'max' ? `Six racers at most. Remove one first.` : `A race needs at least ${MIN_PICKS} racers.`;
    return;
  }
  state.picks[state.mode] = picks;
  save();
  redraw();
  $('chips').querySelector(`.chip[data-id="${chip.dataset.id}"]`)?.focus();
});
$('go').addEventListener('click', race);

drawSources();
drawMyths();
redraw();
