import { launchAudio } from './sound.mjs';
// Wind game: five rounds of rising wind; tilt the rod so the rocket comes down inside its field.
import { flyInWind, stars, score, MPH, modelTilt, screenX } from './wind.mjs';
import { FT } from './model.mjs';
import { el, rocket, exhaust } from './art.mjs';

const H = 420, GROUND = 372, ROUNDS = 5;
let W = 760;                       // narrower drawing on phones, so the labels stay readable
const $ = (id) => document.getElementById(id);
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

let data, game, raf = null;

/* ---------- a game: five winds, each a little stronger, from either side ---------- */
function newGame() {
  const top = data.wind.maxWindMph;
  game = {
    round: 0,
    winds: Array.from({ length: ROUNDS }, (_, i) => ({
      mph: Math.min(top, Math.round(3 + i * 3.5 + Math.random() * 3)),
      dir: Math.random() < 0.5 ? 1 : -1,           // +1 blows left to right on screen
    })),
    results: [],
    last: null,                                   // the previous flight, drawn faded
  };
  $('w-tilt').value = 0;
  renderRound();
  drawField();
}

const wind = () => game.winds[Math.min(game.round, ROUNDS - 1)];
const kit = () => data.kits.find((k) => k.name === $('w-kit').value);
const engine = () => $('w-engine').value;
const fieldFt = () => data.wind.fieldFt[engine()[0]];

function tiltText(deg) {
  if (deg === 0) return 'straight up';
  return `${Math.abs(deg)}° to the ${deg < 0 ? 'left' : 'right'}`;
}

function renderPickers() {
  const kitBox = $('w-kit');
  kitBox.replaceChildren(...data.kits.map((k) => new Option(`${k.name} (${k.recovery})`, k.name)));
  kitBox.value = 'Alpha III';
  kitBox.addEventListener('change', () => { renderEngines(); if (!raf) drawField(); });
  renderEngines();
}

function renderEngines() {
  const box = $('w-engine');
  const keep = box.value;
  box.replaceChildren(...kit().engines.map((c) => new Option(`${c} · ${data.wind.fieldFt[c[0]]}-ft field`, c)));
  box.value = kit().engines.includes(keep) ? keep : (kit().engines.includes('B6-4') ? 'B6-4' : kit().engines[0]);
}

function renderRound() {
  const done = game.round >= ROUNDS;
  const total = game.results.reduce((s, r) => s + r.stars, 0);
  const w = wind();
  $('w-round').textContent = done ? `Game over: ${total} of ${ROUNDS * 3} stars` : `Round ${game.round + 1} of ${ROUNDS}`;
  $('w-wind').textContent = done ? '' : `Wind ${w.mph} mph, blowing ${w.dir > 0 ? 'left to right' : 'right to left'}`;
  $('w-launch').disabled = done;
  $('w-new').hidden = !done && game.results.length === 0;
  for (const id of ['w-kit', 'w-engine', 'w-tilt', 'w-new']) $(id).disabled = false;
  $('w-rounds').replaceChildren(...game.results.map((r, i) => {
    const li = document.createElement('li');
    li.innerHTML = `<span>${i + 1}. ${r.mph} mph · ${r.kit} · ${r.engine} · ${tiltText(r.tilt)}</span><span class="w-stars" role="img" aria-label="${r.stars} of 3 stars">${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)}</span>`;
    return li;
  }));
}

/* ---------- the field, side on ---------- */
let view;

function drawField(flight, w = wind(), tilt = Number($('w-tilt').value)) {
  const svg = $('wind-sky');
  svg.querySelectorAll(':scope > :not(title)').forEach((n) => n.remove());
  const field = fieldFt();
  W = svg.getBoundingClientRect().width < 560 ? 440 : 760;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  // one scale for both directions, so the picture is true to shape
  let spanFt = Math.max(field * 0.75, 150), topFt = 250;
  const ghost = flight ? null : game.last;
  for (const f of [flight, ghost?.r].filter(Boolean)) {
    for (const p of f.track) spanFt = Math.max(spanFt, Math.abs(p.x) / FT * 1.1);
    topFt = Math.max(topFt, f.apogeeM / FT * 1.12);
  }
  const k = Math.min((W / 2 - 20) / spanFt, (GROUND - 24) / topFt);
  const X = (ft) => W / 2 + ft * k, Y = (ft) => GROUND - ft * k;
  view = { X, Y, k };

  svg.dataset.breeze = w.mph * w.dir;
  el('rect', { class: 'w-field', x: X(-field / 2), y: GROUND, width: field * k, height: 14 }, svg);
  for (const f of [0.25, 0.125]) el('rect', { class: 'w-ring', x: X(-field * f), y: GROUND, width: field * f * 2 * k, height: 14 }, svg);
  const lab = el('text', { class: 'w-label', x: W / 2, y: GROUND + 34, 'text-anchor': 'middle' }, svg);
  lab.textContent = `${engine()[0]}-engine field: ${field} ft across`;
  // scale bar
  const bar = [50, 100, 200, 500, 1000].find((b) => b * k > 70) ?? 1000;
  const sx0 = W - 16 - bar * k;                    // scale bar, top right, clear of the field label
  el('path', { class: 'w-scale', d: `M${sx0} 30 h${bar * k} M${sx0} 25 v10 M${W - 16} 25 v10` }, svg);
  el('text', { class: 'w-label', x: W - 16, y: 20, 'text-anchor': 'end' }, svg).textContent = `${bar} ft`;
  // windsock on a pole, blowing the way the wind goes
  const sx = w.dir > 0 ? 70 : W - 70;
  el('path', { class: 'pad', d: `M${sx} ${GROUND} V${GROUND - 70}` }, svg);
  const top = GROUND - 70, droop = Math.max(0, 1 - w.mph / 15) * 36, end = sx + w.dir * 44;
  el('path', { class: 'w-sock', d: `M${sx} ${top - 7} L${end} ${top + droop - 3} L${end} ${top + droop + 3} L${sx} ${top + 7} Z` }, svg);
  el('text', { class: 'w-label', x: sx, y: GROUND - 80, 'text-anchor': 'middle' }, svg).textContent = `${w.mph} mph`;
  // pad and tilted rod
  const rodLen = 46, rad = tilt * Math.PI / 180;
  el('path', { class: 'pad', d: `M${W / 2 - 14} ${GROUND} h28 M${W / 2} ${GROUND} l${Math.sin(rad) * rodLen} ${-Math.cos(rad) * rodLen}` }, svg);
  if (ghost) {
    const gx = (m) => X(screenX(m, ghost.dir) / FT);
    el('path', { class: 'w-ghost', d: 'M' + ghost.r.track.map((p) => `${gx(p.x).toFixed(1)} ${Y(p.y / FT).toFixed(1)}`).join(' L') }, svg);
    el('path', { class: 'w-land ghost', d: `M${gx(ghost.r.landX)} ${GROUND - 12} v24` }, svg);
  }
  view.trail = el('path', { class: 'trail', d: '' }, svg);
  view.marks = el('g', { class: 'events' }, svg);
  view.plume = exhaust(svg, 'field');
  view.model = rocket(kit(), svg, 'field').g;
  view.model.setAttribute('transform', `translate(${W/2} ${GROUND}) rotate(${tilt}) scale(.48)`);
}

/* ---------- a launch ---------- */
function launch() {
  if (raf) cancelAnimationFrame(raf);
  const w = wind(), tilt = Number($('w-tilt').value), code = engine();
  const shot = { w, tilt, code, kit: kit(), field: fieldFt() };   // what was flown, whatever changes later
  const r = flyInWind({
    kit: shot.kit, motor: data.motors[code.split('-')[0]], delayS: Number(code.split('-')[1]),
    windMS: w.mph * MPH, tiltDeg: modelTilt(tilt, w.dir),
  });
  drawField(r, w, tilt);
  $('w-result').textContent = '';
  for (const id of ['w-launch', 'w-kit', 'w-engine', 'w-tilt', 'w-new']) $(id).disabled = true;
  const sx = (m) => view.X(screenX(m, w.dir) / FT), sy = (m) => view.Y(m / FT);
  const speed = Math.max(1, r.landT / 9);                       // whole flight in about nine seconds
  $('w-caption').textContent = speed > 1.05 ? `Playing at ${speed.toFixed(0)}× speed.` : 'Playing in real time.';
  let i = 0, mark = false;
  const t0 = performance.now();
  const motor = data.motors[code.split('-')[0]];
  const burn = motor.samples.at(-1).time;
  const audio = launchAudio(motor, speed, reduced);
  const interval = r.track[1].t - r.track[0].t;
  const draw = (upTo) => {
    while (i < r.track.length - 1 && r.track[i + 1].t <= upTo) i++;
    const pts = r.track.slice(0, i + 1);
    view.trail.setAttribute('d', 'M' + pts.map((p) => `${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`).join(' L'));
    const p = r.track[i], prev = r.track[Math.max(0,i-1)];
    const angle = upTo >= r.deployT ? 160 : p.y < 1 ? tilt : Math.atan2(sx(p.x)-sx(prev.x), sy(prev.y)-sy(p.y))*180/Math.PI;
    view.model.setAttribute('transform', `translate(${sx(p.x)} ${sy(p.y)}) rotate(${angle}) scale(.48)`);
    view.plume(upTo, burn, time => {
      const sample = r.track[Math.min(i, Math.floor(time / interval))];
      return [sx(sample.x), sy(sample.y)];
    }, w.dir*w.mph/5, .56);
    if (!mark && !r.crashed && upTo >= r.deployT) {
      mark = true;
      audio.recover(shot.kit.recovery);
      el('circle', { class: 'burst', cx: sx(r.deployX), cy: sy(r.deployY), r: 7 }, view.marks);
    }
  };
  const step = (now) => {
    const t = reduced ? r.landT : Math.max(0, now - t0) / 1000 * speed;
    draw(t);
    if (t >= r.landT) { audio.land(r.crashed); finish(r, shot); return; }
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
}

function finish(r, { w, tilt, code, kit: k, field }) {
  raf = null;
  const landFt = r.landX / FT, s = score(r, field);
  el('path', { class: 'w-land', d: `M${view.X(screenX(landFt, w.dir))} ${view.Y(0) - 12} v24` }, view.marks);
  const up = -r.deployX / FT, drift = r.driftM / FT;
  const way = (ft) => `${fmt(Math.abs(ft))} ft ${ft >= 0 ? 'upwind' : 'downwind'}`;
  const thing = k.recovery;
  const where = s ? `inside the ${field}-ft field` : `outside the ${field}-ft field`;
  const story = r.crashed
    ? `Tilted that far, it hit the ground before the ${thing} came out. A real flight like that is dangerous: keep the rod nearer upright.`
    : `Climbing, it travelled ${way(up)} before the ${thing} came out at ${fmt(r.deployY / FT)} ft; under the ${thing} it drifted ${way(-drift)}.`
      + (r.tooLow ? ` That is too low to be safe, so no stars: keep the rod nearer upright.` : '');
  $('w-result').innerHTML = r.crashed
    ? `<b class="miss">Crashed</b> ${story}`
    : r.tooLow
    ? `<b class="miss">Too low</b> Landed ${fmt(Math.abs(landFt))} ft ${landFt >= 0 ? 'downwind' : 'upwind'} of the pad. ${story}`
    : `<b class="${s ? 'hit' : 'miss'}">${s ? '★'.repeat(s) : 'Missed'}</b> Landed ${fmt(Math.abs(landFt))} ft ${landFt >= 0 ? 'downwind' : 'upwind'} of the pad, ${where}. ${story}`;
  $('w-caption').textContent = `Peak ${fmt(r.apogeeM / FT)} ft. Flight time ${r.landT.toFixed(0)} s.`;
  game.results.push({ mph: w.mph, kit: k.name, engine: code, tilt, stars: s });
  game.round++;
  game.last = { r, dir: w.dir };
  renderRound();
  drawField();
  if (game.round < ROUNDS) $('w-caption').textContent += ' The faded line is that flight; the windsock shows the next wind.';
}

export function startWindGame(flightData) {
  data = flightData;
  renderPickers();
  const tiltBox = $('w-tilt');
  tiltBox.min = -data.wind.maxTiltDeg;
  tiltBox.max = data.wind.maxTiltDeg;
  const showTilt = () => {
    $('w-tilt-out').textContent = tiltText(Number(tiltBox.value));
    tiltBox.setAttribute('aria-valuetext', tiltText(Number(tiltBox.value)));
  };
  tiltBox.addEventListener('input', () => { showTilt(); if (!raf) drawField(); });
  $('w-engine').addEventListener('change', () => { if (!raf) drawField(); });
  $('w-launch').addEventListener('click', launch);
  $('w-new').addEventListener('click', () => {
    if (raf) { cancelAnimationFrame(raf); raf = null; }
    $('w-result').textContent = '';
    $('w-caption').textContent = 'Set the rod, then launch.';
    newGame();
  });
  addEventListener('resize', () => { if (!raf) drawField(); });
  newGame();
  showTilt();
}
