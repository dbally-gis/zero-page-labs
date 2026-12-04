// Page wiring: runs the simulation each frame, draws it, and connects the controls.

import * as E from './engine.mjs';
import { createStage, createInset, createDial, LEGEND } from './render.mjs';
import { STATIONS, PARTS, PHASES, TICK, STATUS, explain, springNote } from './content.mjs';
import { mountCompare } from './compare.mjs';

const $ = (id) => document.getElementById(id);
const app = $('app'), stageEl = $('stage');
const SPEEDS = [1, 1 / 2, 1 / 5, 1 / 10, 1 / 20, 1 / 50, 1 / 100];
const SPEED_NAMES = ['real time', '1/2', '1/5', '1/10', '1/20', '1/50', '1/100'];
const labels = Object.fromEntries(Object.entries(PARTS).map(([k, v]) => [k, v.label || v.name]));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const sim = E.createState({ wind: 0.85 });
E.step(sim, 16);                                  // arrive already swinging at full stride
const stage = createStage(stageEl, labels), inset = createInset($('inset')), dial = createDial($('dial'));
const order = stage.parts.map((p) => p.id);       // plate upward
const ui = { zoom: null, zanim: 0, mode: 'running', target: 'running', paused: reduced, speed: 0, station: null, part: null, spread: 0, pulled: new Set(), dirty: false, windQueue: 0, anim: null, shown: 'locked', queue: [], holdUntil: 0 };
const now0 = new Date(), clock0 = now0.getHours() * 3600 + now0.getMinutes() * 60 + now0.getSeconds();
const X0 = sim.X, W0 = sim.W;

// --- view ------------------------------------------------------------------
function applyView() {
  const cw = stageEl.clientWidth || 640, wide = cw >= 560;
  const font = ui.mode === 'running' ? Math.min(9, Math.max(4.4, 2496 / (cw - 221))) : Math.min(9, Math.max(4.4, 2592 / (cw - 186)));
  stage.setView({ spread: ui.spread, mode: ui.mode, wide, font, px: cw, zoom: ui.mode === 'running' ? ui.zoom : null });
  app.classList.toggle('narrow', !wide);
}
function animateSpread(to, done) {
  cancelAnimationFrame(ui.anim);
  const from = ui.spread, t0 = performance.now(), dur = reduced ? 0 : 900;
  const run = (t) => {
    const k = dur ? Math.min(1, (t - t0) / dur) : 1, e = k * k * (3 - 2 * k);
    ui.spread = from + (to - from) * e; $('explode').value = Math.round(ui.spread * 100); applyView(); stageNote();
    if (k < 1) ui.anim = requestAnimationFrame(run); else done?.();
  };
  ui.anim = requestAnimationFrame(run);
}
function pressMode(mode) {
  ui.target = mode;
  $('mode-running').setAttribute('aria-pressed', mode === 'running');
  $('mode-apart').setAttribute('aria-pressed', mode === 'apart');
}
// Zoom the flat drawing to a station's parts, or back out to the whole movement.
function zoomTo(ids) {
  cancelAnimationFrame(ui.zanim);
  const from = ui.zoom ? ui.zoom.box : stage.fullBox(), to = ids ? stage.focusBox(ids) : stage.fullBox();
  const keep = ids || ui.zoom?.ids, t0 = performance.now(), dur = reduced ? 0 : 650;
  if (!keep) return;
  const run = (t) => {
    const k = dur ? Math.min(1, (t - t0) / dur) : 1, e = k * k * (3 - 2 * k);
    ui.zoom = k >= 1 && !ids ? null : { ids: keep, box: from.map((v, i) => v + (to[i] - v) * e) };
    applyView();
    if (k < 1) ui.zanim = requestAnimationFrame(run);
  };
  ui.zanim = requestAnimationFrame(run);
}
function stageNote() {
  const st = ui.mode === 'running' && STATIONS.find((x) => x.id === ui.station);
  const say = ui.mode === 'apart' && ui.jewels
    ? ui.pulled.has('fork') ? 'The 12 jewels still in place, ringed in orange: hole jewels in the plate and bridges and the ruby pin under the balance. The pallet fork, with its two stones, is out.'
      : 'The 14 jewels drawn here, ringed in orange: hole jewels in the plate and bridges, the two pallet stones on the fork, and the ruby pin under the balance.'
    : ui.mode === 'apart'
    ? ui.spread < 0.03 ? 'The same movement, assembled. Slide towards Exploded to lift the parts apart.'
      : 'The same movement, lifted apart floor by floor: the parts that pivot in the main plate, then the bridges that hold their tops, then the winding wheels. Dotted lines drop to where each part sits.'
    : st ? `Zoomed in on the ${st.name.toLowerCase()}. Choose it again below, or press Esc, to see the whole movement.`
      : 'Seen from the back, with the bridges and winding wheels drawn as outlines so the wheels show. Click a wheel to name it, or pick a station below to zoom in; every part is listed under Take it apart.';
  if ($('stage-note').textContent !== say) $('stage-note').textContent = say;
}
function setMode(mode) {
  if (mode === ui.target) return;
  if (mode === 'running') jewels(false);
  pressMode(mode);
  const swap = () => {
    ui.mode = mode; app.dataset.mode = mode;
    document.querySelector('.panel-running').hidden = mode !== 'running';
    document.querySelector('.panel-apart').hidden = mode !== 'apart';
    stageNote();
    stageEl.setAttribute('aria-label', mode === 'running' ? 'The watch movement seen from the back' : 'The watch movement taken apart into thirteen labelled layers');
  };
  cancelAnimationFrame(ui.zanim); ui.zoom = null;
  if (mode === 'apart') { if (ui.mode !== 'apart') { swap(); ui.station = null; selectPart(ui.part || 'balance', false); } animateSpread(1); }
  else animateSpread(0, () => { swap(); ui.part = null; refreshMarks(); showCard(); applyView(); if (ui.station) zoomTo(STATIONS.find((x) => x.id === ui.station).parts); });
}

// --- selection ---------------------------------------------------------------
function refreshMarks() {
  const st = STATIONS.find((s) => s.id === ui.station);
  const hot = st ? st.parts : ui.part ? [ui.part] : [];
  stage.mark({ hot, pulled: [...ui.pulled], dimOthers: hot.length > 0 });
  document.querySelectorAll('#legend button').forEach((b) => {
    b.setAttribute('aria-pressed', hot.includes(b.dataset.part));
    b.parentElement.classList.toggle('out', ui.pulled.has(b.dataset.tag));
  });
  app.classList.toggle('picking', hot.length > 0);
  const sys = st ? st.id : ui.part ? PARTS[ui.part].system : null;
  document.querySelectorAll('[data-station]').forEach((b) => {
    b.setAttribute('aria-pressed', b.dataset.station === ui.station);
    b.classList.toggle('related', !ui.station && b.dataset.station === sys);
  });
  $('dial').classList.toggle('hot', ui.station === 'hands');
}
function showCard() {
  let st = STATIONS.find((s) => s.id === ui.station), part = ui.part && PARTS[ui.part];
  // Taken apart, the panel beside the stack already describes the part; here, show the job it belongs to.
  if (!st && part && ui.mode === 'apart') { st = STATIONS.find((s) => s.id === part.system); if (!st) part = null; }
  const set = (kicker, title, text, facts = []) => {
    $('card-kicker').textContent = kicker; $('card-title').textContent = title; $('card-text').textContent = text;
    $('card-facts').innerHTML = facts.map((x) => `<li>${x}</li>`).join('');
  };
  if (st) set(`Station ${STATIONS.indexOf(st) + 1} of ${STATIONS.length} · ${st.name}`, st.title, st.text, st.facts);
  else if (part) set(part.system ? STATIONS.find((s) => s.id === part.system).name : 'The frame', part.name, part.text);
  else set('Follow the power', 'Five stations, one direction', 'Power starts in the mainspring and ends at the hands. Pick a station above to see which parts do that job, or click a wheel on the drawing.');
}
function selectStation(id) {
  jewels(false);
  ui.station = ui.station === id ? null : id; ui.part = null;
  if (ui.mode === 'apart') showPart();
  else zoomTo(ui.station ? STATIONS.find((x) => x.id === ui.station).parts : null);
  refreshMarks(); showCard(); stageNote();
}
function showPart() {
  const id = ui.part, i = order.indexOf(id);
  $('part-count').textContent = id ? `PART ${i + 1} OF ${order.length}` : `${order.length} PARTS`;
  $('part-name').textContent = id ? PARTS[id].name : 'Pick a part';
  $('part-text').textContent = id ? PARTS[id].text : '';
  document.querySelectorAll('#part-list button').forEach((b) => b.setAttribute('aria-current', b.dataset.part === id));
}
function selectPart(id, toggle = true) {
  jewels(false);
  ui.part = toggle && ui.part === id && ui.mode === 'running' ? null : id; ui.station = null;
  if (ui.mode === 'running') zoomTo(null);   // also calls off a zoom that has not drawn its first frame yet
  showPart(); refreshMarks(); showCard(); stageNote();
}

// --- pull a part, wind -------------------------------------------------------
function setPull(name, out) {
  if (out) ui.pulled.add(name); else ui.pulled.delete(name);
  if (ui.paused) ui.dirty = true;                  // the picture is now a still of something that has not happened yet
  E.setPart(sim, name, !out);
  document.querySelector(`[data-pull="${name}"]`).setAttribute('aria-pressed', out);
  refreshMarks(); said();
}
function said() {
  // Stalled: every part in, power on, nothing moving. Said only once it has lasted, in both the visitor's time and
  // the watch's, so the instant of rest before a watch starts is never called a stall.
  const held = !ui.paused && E.isComplete(sim) && sim.wind > 0 && E.condition(sim) === 'stopped';
  if (!held) ui.heldSince = null; else if (!ui.heldSince) ui.heldSince = [performance.now(), sim.t];
  const stalled = held && performance.now() - ui.heldSince[0] > 700 && sim.t - ui.heldSince[1] > 0.05;
  const text = [explain(ui.pulled), springNote(ui.pulled, { empty: sim.wind <= 0, stalled })].filter(Boolean).join(' ');
  if ($('pull-said').textContent !== text) $('pull-said').textContent = text;
}

// --- tick sound --------------------------------------------------------------
let audio = null;
function click(kind) {
  if (!audio) return;
  const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
  const [freq, vol] = { unlock: [3200, 0.05], impulse: [2100, 0.09], drop: [1300, 0.16] }[kind];
  o.type = 'square'; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * 0.5, t + 0.012);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.02);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.025);
}

// --- the caption beside the close-up -------------------------------------------
// Unlocking and the drop are over in a blink even at 1/100 speed, so each phase
// that happened is held on screen long enough to read, in the order it happened.
function caption(t) {
  const c = E.condition(sim), P = sim.present, moving = E.isMoving(sim);
  // Words only keep pace with the drawing at 1/50 and slower (or paused); faster than that they would name steps already over.
  const named = ui.speed >= 5 || ui.paused;
  let phase = null, live = false;
  if (ui.paused && ui.dirty) phase = 'changed';
  else if (!P.fork) phase = sim.wSpeed <= 1 ? 'idle' : E.isDriven(sim) ? 'free' : 'spent';
  else if (!P.hairspring) phase = moving ? 'adrift' : 'stopped';
  else if (!E.isDriven(sim)) phase = moving ? 'unpowered' : 'stopped';
  else if (c === 'running') live = true;
  else phase = c === 'stopped' ? 'stopped' : 'starting';
  if (!live || !named) { ui.queue.length = 0; ui.holdUntil = 0; }
  else if (t < ui.holdUntil) phase = ui.shown;
  else if (ui.queue.length && !ui.paused) { phase = ui.queue.shift(); if (ui.queue.length > 3) ui.queue.splice(0, ui.queue.length - 3); ui.holdUntil = t + 280; }
  else phase = sim.phase;
  const [name, text] = phase ? PHASES[phase] : [TICK[0], TICK[ui.speed ? 2 : 1]];
  ui.shown = phase;
  if ($('phase-name').textContent !== name) $('phase-name').textContent = name;
  if ($('phase-text').textContent !== text) $('phase-text').textContent = text;
}

// --- frame loop --------------------------------------------------------------
let last = performance.now();
const put = (id, text) => { const n = $(id); if (n.textContent !== text) n.textContent = text; };
function readouts() {
  // One reading of what the watch is doing drives the status word, the readout and the power path, every frame,
  // so none of them can disagree with the caption beside the close-up.
  const c = E.condition(sim), st = ui.paused ? 'paused' : c;
  const status = $('status');
  if (status.dataset.state !== st) { status.dataset.state = st; status.textContent = STATUS[st]; }
  // Numbers are shown only once measured since the parts last changed; a dash until then, nought when nothing swings.
  const moving = E.isMoving(sim), swinging = moving && sim.present.hairspring && c !== 'starting';
  const r = swinging ? Math.round(E.balanceRate(sim) / 100) * 100 : 0, a = swinging ? Math.round(E.swing(sim)) : 0;   // the step size limits the rate to the nearest hundred
  const show = (v, text) => (v ? text : moving ? '–' : '0');
  put('rate', show(r, r.toLocaleString('en-US'))); put('per-second', show(r, String(+(r / 3600).toFixed(1)))); put('amp', show(a, String(a)));
  const out = !sim.present.mainspring, pct = out ? 0 : Math.round(sim.wind * 100);
  if (ui.pct !== pct) { ui.pct = pct; $('gauge-fill').style.width = `${pct}%`; $('gauge').setAttribute('aria-valuenow', pct); }
  const hours = Math.round(sim.wind * E.HOURS_FULL);
  put('power-text', out ? 'Taken out' : sim.wind <= 0 ? 'Empty' : hours < 1 ? 'Less than an hour left' : `About ${hours} hour${hours === 1 ? '' : 's'} left`);
  if (out) ui.windQueue = 0;
  const full = out || (sim.wind >= 0.999 && ui.windQueue <= 0);
  if ($('wind').disabled !== full) $('wind').disabled = full;
  const reach = out || sim.wind <= 0 ? 0 : !sim.present.fourth ? 3 : !sim.present.fork ? 5 : 7;
  const flowing = !ui.paused && reach > 1 && (c === 'running' || c === 'starting' || c === 'unwinding');
  if (ui.power !== `${reach}${flowing}`) { ui.power = `${reach}${flowing}`; stage.setPower(reach, flowing); }
  said();
}
function tick(t) {
  const real = Math.min(0.05, (t - last) / 1000); last = t;
  if (ui.windQueue > 0) { const a = Math.min(ui.windQueue, real * 0.32); E.wind(sim, a); ui.windQueue -= a; }
  if (!ui.paused) {
    E.step(sim, real * SPEEDS[ui.speed]);
    for (const ev of sim.events.splice(0)) if (ev !== 'bank') { click(ev); ui.queue.push(ev === 'unlock' ? 'unlocking' : ev); }
  } else sim.events.length = 0;
  caption(t);
  stage.frame(E.angles(sim), sim); inset.frame(sim);
  dial.frame(clock0 + ((sim.X - X0) / 360) * 6, sim.present.fourth);
  readouts();
  requestAnimationFrame(tick);
}

// --- controls ----------------------------------------------------------------
function setPaused(p) {
  ui.paused = p; if (!p) ui.dirty = false; $('pause').textContent = p ? 'Play' : 'Pause'; $('pause').setAttribute('aria-pressed', p);
}
$('pause').addEventListener('click', () => setPaused(!ui.paused));
$('mode-running').addEventListener('click', () => setMode('running'));
$('mode-apart').addEventListener('click', () => setMode('apart'));
$('slow').addEventListener('input', (e) => {
  ui.speed = +e.target.value; e.target.setAttribute('aria-valuetext', SPEED_NAMES[ui.speed]);
  $('slow-now').textContent = ui.speed ? `${SPEED_NAMES[ui.speed]} speed` : '';
});
$('explode').addEventListener('input', (e) => { jewels(false); cancelAnimationFrame(ui.anim); if (ui.target !== ui.mode) pressMode(ui.mode); ui.spread = +e.target.value / 100; applyView(); stageNote(); });
$('wind').addEventListener('click', () => { ui.windQueue = Math.min(1 - sim.wind, ui.windQueue + 0.16); if (ui.paused) ui.dirty = true; });
$('sound').addEventListener('change', (e) => {
  if (e.target.checked) { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } else if (audio) { audio.suspend(); audio = null; }
});
document.querySelectorAll('[data-pull]').forEach((b) => b.addEventListener('click', () => setPull(b.dataset.pull, !ui.pulled.has(b.dataset.pull))));
document.querySelectorAll('[data-station]').forEach((b) => b.addEventListener('click', () => selectStation(b.dataset.station)));
stageEl.addEventListener('click', (e) => { const g = e.target.closest('[data-part]'); if (g) selectPart(g.dataset.part); });
// Show every jewel the drawing has: taken apart and exploded, so the ones under the wheels are in view too.
function jewels(on) {
  if (!!ui.jewels === on) return;
  if (on) setMode('apart');                  // first: going to Take it apart picks a part, which would turn this off
  ui.jewels = on;
  app.classList.toggle('jewels-on', on);
  $('show-jewels').setAttribute('aria-pressed', on);
  if (on) {
    ui.part = null; ui.station = null; showPart(); refreshMarks(); showCard(); animateSpread(1);
    $('stage').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
  }
  stageNote();
}
$('show-jewels').addEventListener('click', () => jewels(!ui.jewels));
$('legend').innerHTML = LEGEND.map((id, i) => `<li><button type="button" data-part="${id === 'mainspring' ? 'barrel' : id}" data-tag="${id}"><b>${i + 1}</b>${id === 'mainspring' ? 'Mainspring' : PARTS[id].label || PARTS[id].name}</button></li>`).join('');
$('legend').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) selectPart(b.dataset.part); });
$('part-list').innerHTML = order.map((id, i) => `<li><button type="button" data-part="${id}">${String(i + 1).padStart(2, '0')} ${PARTS[id].name}</button></li>`).join('');
$('part-list').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) selectPart(b.dataset.part, false); });
const stepPart = (d) => selectPart(order[(order.indexOf(ui.part || order[0]) + d + order.length) % order.length], false);
$('part-prev').addEventListener('click', () => stepPart(-1));
$('part-next').addEventListener('click', () => stepPart(1));
new ResizeObserver(() => { if (ui.zoom && ui.station) ui.zoom.box = (applyView(), stage.focusBox(ui.zoom.ids)); applyView(); }).observe(stageEl);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ui.station && ui.mode === 'running') selectStation(ui.station); });

setPaused(reduced);
applyView(); refreshMarks(); showCard(); stageNote();
requestAnimationFrame((t) => { last = t; tick(t); });

// Handle for tests and for poking at the model from the console.
window.watch = { sim, ui, E, setMode, setPull, selectStation, selectPart, setPaused };

mountCompare(document.getElementById('compare-app'));
