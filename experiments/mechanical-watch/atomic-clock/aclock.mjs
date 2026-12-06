// The atomic clock page: a caesium beam or fountain steering quartz, the live WWVB frame and a watch decoding it, and GPS ranging.
import * as A from './atomic.mjs';
import { STATIONS, NOTES } from './acontent.mjs';

const $ = (id) => document.getElementById(id);
const f = (n, d = 2) => +n.toFixed(d);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const state = {
  paused: reduced, mode: 'beam', delta: 0.3 / A.MODES.beam.T, servo: true,
  atoms: [], nextAtom: 0, cycleAt: 0, flips: [], fast: false, vt0: 0, rt0: 0,
  rx: { phase: 'listening', bits: [], last: null, got: null, prevMarker: false, startSec: null },
  bias: 40, solved: false, days: 1,
};

// ---------- 1. caesium ----------
const mode = () => A.MODES[state.mode];
function tubeMarkup() {
  if (state.mode === 'beam') return `
    <rect class="t-body" x="8" y="58" width="304" height="74" rx="8"/>
    <g class="t-part"><rect x="14" y="78" width="30" height="34" rx="4" class="t-oven"/><text x="29" y="148">oven</text></g>
    <g class="t-part"><rect x="62" y="70" width="18" height="50" rx="3" class="t-mag"/><text x="71" y="148">magnet</text></g>
    <path class="t-cav" d="M118 132 V84 Q118 66 136 66 H206 Q224 66 224 84 V132"/>
    <rect class="t-arm" x="112" y="82" width="12" height="26" rx="2"/><rect class="t-arm" x="218" y="82" width="12" height="26" rx="2"/>
    <text x="171" y="56">microwave cavity</text><text x="171" y="148">free flight, time T</text>
    <path class="t-dim" d="M124 124 H218"/>
    <g class="t-part"><rect x="246" y="70" width="18" height="50" rx="3" class="t-mag"/><text x="255" y="148">magnet</text></g>
    <g class="t-part"><rect x="284" y="78" width="22" height="34" rx="4" class="t-det"/><text x="295" y="148">detector</text></g>
    <text x="295" y="14">flipped</text><rect class="t-meter-bg" x="284" y="20" width="22" height="40" rx="3"/><rect class="t-meter" id="t-meter" x="284" y="60" width="22" height="0" rx="3"/>
    <g id="t-atoms"></g>`;
  return `
    <rect class="t-body" x="110" y="6" width="100" height="160" rx="10"/>
    <rect class="t-cavbox" x="128" y="70" width="64" height="22" rx="4"/><text x="234" y="84" class="t-left">microwave cavity</text>
    <path class="t-dim" d="M226 18 V68"/><text x="234" y="40" class="t-left">up and back:</text><text x="234" y="50" class="t-left">time T</text>
    <ellipse class="t-trap" cx="160" cy="146" rx="26" ry="10"/><text x="234" y="150" class="t-left">laser-cooled atoms</text>
    <text x="60" y="96">flipped</text>
    <rect class="t-meter-bg" x="49" y="100" width="22" height="60" rx="3"/><rect class="t-meter" id="t-meter" x="49" y="160" width="22" height="0" rx="3"/>
    <g id="t-atoms"></g>`;
}
function setMode(m) {
  state.mode = m; state.atoms = []; state.flips = [];
  for (const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', String(b.dataset.mode === m));
  $('a-tube').innerHTML = tubeMarkup();
  $('a-tube-cap').textContent = NOTES.tubeCaption(m, mode());
  setKnock(+$('a-knock').value);
}
function setKnock(v) { state.delta = v / mode().T; csText(); }
function csText() {
  const d = state.delta, M = mode();
  $('a-knock-out').textContent = `${d >= 0 ? '+' : '−'}${fmtHz(Math.abs(d))}`;
  $('a-knock').value = Math.max(-0.45, Math.min(0.45, d * M.T)).toFixed(3);   // the slider follows the servo
  $('a-freq').textContent = `${A.F_CS.toLocaleString('en-US')} ${d >= 0 ? '+' : '−'} ${fmtHz(Math.abs(d))}`;
  $('a-xo-note').textContent = NOTES.quartz(d, A.fractional(d), A.secondsPerDay(d), state.servo, A.linewidth(M));
  $('a-res-note').textContent = NOTES.resonance(state.mode, A.linewidth(M), A.flipped(d, M));
  resChart();
}
const fmtHz = (x) => (x >= 10 ? `${x.toFixed(1)} Hz` : x >= 0.1 ? `${x.toFixed(2)} Hz` : x >= 0.001 ? `${x.toFixed(4)} Hz` : `${x.toExponential(1)} Hz`);
function resChart() {
  const M = mode(), span = 2.5 / M.T, X = (d) => 20 + ((d + span) / (2 * span)) * 290, Y = (p) => 120 - p * 100;
  let path = '';
  for (let i = 0; i <= 400; i++) { const d = -span + (2 * span * i) / 400; path += `${i ? 'L' : 'M'}${f(X(d))} ${f(Y(A.flipped(d, M)))}`; }
  const h = A.linewidth(M) / 2, d = Math.max(-span, Math.min(span, state.delta));
  const ticks = [-2, -1, 0, 1, 2].map((k) => { const v = k / M.T; return `<line class="c-tick" x1="${f(X(v))}" x2="${f(X(v))}" y1="120" y2="124"/><text x="${f(X(v))}" y="136">${k === 0 ? '0' : `${k > 0 ? '+' : '−'}${Math.round(Math.abs(v))}`}</text>`; }).join('');
  $('a-res').innerHTML = `<line class="c-axis" x1="20" x2="310" y1="120" y2="120"/><path class="c-curve" d="${path}"/>${ticks}
    <text x="165" y="148">microwaves minus the caesium frequency (Hz)</text><text x="22" y="14" class="c-left">all flipped</text><text x="${f(X(0) + 5)}" y="30" class="c-left c-line">the caesium line</text>
    <line class="c-now" x1="${f(X(d))}" x2="${f(X(d))}" y1="16" y2="120"/>
    ${state.servo ? [d - h, d + h].map((p) => `<circle class="c-probe" cx="${f(X(p))}" cy="${f(Y(A.flipped(p, M)))}" r="3.2"/>`).join('') : ''}
    <circle class="c-dot" cx="${f(X(d))}" cy="${f(Y(A.flipped(d, M)))}" r="4"/>`;
}
function stepAtoms(dt, now) {
  const M = mode(), P = A.flipped(state.delta, M);
  if (state.mode === 'beam') {
    if (now > state.nextAtom) { state.atoms.push({ x: 30, y: 95 + (Math.random() - 0.5) * 14, flip: null }); state.nextAtom = now + 90; }
    for (const a of state.atoms) {
      a.x += dt * 150;
      if (a.flip === null && a.x > 224) a.flip = Math.random() < P;
      if (a.x > 264 && !a.flip) a.y += dt * 60 * (a.y < 95 ? -1 : 1);   // unflipped atoms are steered away from the detector
      if (a.x > 290 && a.flip && !a.counted) { a.counted = true; state.flips.push(1); }
      if (a.x > 290 && !a.flip && !a.counted) { a.counted = true; state.flips.push(0); }
    }
    state.atoms = state.atoms.filter((a) => a.x < 300);
  } else {
    // one toss: up through the cavity and back, in about 1.2 s on screen
    if (now > state.nextAtom) {
      state.atoms = Array.from({ length: 14 }, () => ({ t: 0, dx: (Math.random() - 0.5) * 18, flip: null }));
      state.nextAtom = now + 1600;
    }
    for (const a of state.atoms) {
      a.t += dt / 1.2;
      if (a.flip === null && a.t > 0.82) { a.flip = Math.random() < P; state.flips.push(a.flip ? 1 : 0); }
      a.x = 160 + a.dx * (0.4 + a.t); a.y = 146 - 128 * (1 - (2 * a.t - 1) ** 2);
    }
    state.atoms = state.atoms.filter((a) => a.t < 1);
  }
  state.flips = state.flips.slice(-30);
  $('t-atoms').innerHTML = state.atoms.map((a) => `<circle class="atom${a.flip ? ' on' : ''}" cx="${f(a.x, 1)}" cy="${f(a.y, 1)}" r="${state.mode === 'beam' ? 2.4 : 3}"/>`).join('');
  const share = state.flips.length ? state.flips.reduce((s, v) => s + v, 0) / state.flips.length : 0;
  const m = $('t-meter'), full = state.mode === 'beam' ? 40 : 60, base = state.mode === 'beam' ? 60 : 160;
  m.setAttribute('height', f(share * full)); m.setAttribute('y', f(base - share * full));
  // the servo corrects once per probe cycle
  const cycle = state.mode === 'beam' ? 400 : 1600;
  if (now > state.cycleAt) {
    state.cycleAt = now + cycle;
    if (state.servo) { state.delta = A.servoStep(state.delta, M, 0.18); csText(); }
  }
}

// ---------- 2. radio ----------
const nowV = () => (state.fast ? state.vt0 + (Date.now() - state.rt0) * 10 : Date.now());
let frameMinute = null, frameBits = null;
const others = new Map();
function frameOther(m) { if (!others.has(m)) { others.set(m, A.wwvbFrame(new Date(m * 60000))); if (others.size > 4) others.delete(others.keys().next().value); } return others.get(m); }
function frameFor(ms) {
  const m = Math.floor(ms / 60000);
  if (m !== frameMinute) { frameMinute = m; frameBits = A.wwvbFrame(new Date(m * 60000)); drawFrame(); }
  return frameBits;
}
const FIELD = Object.fromEntries(A.FIELDS.map(([s, k]) => [s, k]));
for (const s of [36, 37, 38]) FIELD[s] = 'dut1';
for (const s of [55, 56, 57, 58]) FIELD[s] = 'flag';
function drawFrame() {
  $('a-frame').innerHTML = frameBits.map((b, s) => `<li class="b-${b} f-${A.MARKERS.includes(s) ? 'mark' : FIELD[s] || 'none'}" data-s="${s}" title="second ${s}"><i style="--low:${A.LOW[b]}"></i><span>${b}</span></li>`).join('');
}
function radio() {
  const ms = nowV(), bits = frameFor(ms), t = (ms % 60000) / 1000, s = Math.floor(t);
  const dm = new Date(Math.floor(ms / 60000) * 60000);
  $('a-live').textContent = state.fast ? `Running ten times fast, so this is the frame for ${pad(dm.getUTCHours())}:${pad(dm.getUTCMinutes())} UTC, not now.` : 'This is this minute’s frame, live, in UTC.';
  for (const li of $('a-frame').children) li.classList.toggle('now', +li.dataset.s === s);
  // the carrier over the last 4 seconds: full, or 17 dB down (about 14% of the amplitude)
  let d = '';
  for (let i = 0; i <= 200; i++) {
    const tt = ms / 1000 - 4 + (4 * i) / 200, m = Math.floor(tt / 60);
    const fr = m === frameMinute ? bits : frameOther(m);
    d += `${i ? 'L' : 'M'}${f(48 + i * 1.35)} ${A.carrierLow(fr, tt - m * 60) ? 46 : 12}`;
  }
  $('a-carrier').innerHTML = `<path class="car" d="${d}"/><text x="48" y="60">4 s ago</text><text x="318" y="60" class="c-end">now</text><text x="0" y="15">full</text><text x="0" y="49">−17 dB</text>`;
  receive(bits, s, Math.floor(ms / 60000));
}
// the watch: wait for two markers in a row (59 then 0), then collect a whole frame and decode it
function receive(bits, s, minute) {
  const rx = state.rx;
  if (rx.last === `${minute}:${s}`) return;
  rx.last = `${minute}:${s}`;
  const b = bits[s], marker = b === 'M';
  if (rx.phase === 'listening') {
    if (marker && s === 0 && rx.prevMarker) { rx.phase = 'reading'; rx.bits = ['M']; rx.minute = minute; }
  } else if (rx.phase === 'reading') {
    if (minute !== rx.minute) rx.phase = 'listening';
    else {
      rx.bits[s] = b;
      if (s === 59) { rx.got = A.decodeWWVB(rx.bits); rx.phase = rx.got ? 'set' : 'listening'; }
    }
  }
  rx.prevMarker = marker;
  watchText(s);
}
const pad = (n) => String(n).padStart(2, '0');
function watchText(s) {
  const rx = state.rx, d = new Date(nowV());
  const time = rx.phase === 'set' ? `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}` : '--:--:--';
  const bars = rx.phase === 'reading' ? 1 + (s % 3) : rx.phase === 'set' ? 3 : 0;
  $('a-watch').innerHTML = `<rect class="w-case" x="-46" y="-34" width="92" height="68" rx="16"/><rect class="w-lcd" x="-36" y="-22" width="72" height="40" rx="5"/>
    <text class="w-time" x="0" y="4">${time}</text><text class="w-small" x="-30" y="14">UTC</text>
    ${[0, 1, 2].map((i) => `<rect class="w-bar${i < bars ? ' on' : ''}" x="${14 + i * 6}" y="${10 - i * 3}" width="4" height="${4 + i * 3}"/>`).join('')}
    <text class="w-small" x="-30" y="-12">${rx.phase === 'set' ? 'RCVD' : rx.phase === 'reading' ? 'RX' : '…'}</text>`;
  $('a-decoded').innerHTML = NOTES.decoded(rx, s);
}
function stationsTable() {
  $('a-stations').querySelector('tbody').innerHTML = STATIONS.map((st) => `<tr><td>${st.name}</td><td>${st.where}</td><td>${st.khz}</td></tr>`).join('');
}

// ---------- 3. GPS ----------
const SATS = [[-110, -95], [-5, -110], [110, -80]];
const RX = [18, 52];
const K = 0.35;                                      // drawing units per nanosecond of clock error
function gps() {
  const bias = state.bias, true_ = SATS.map((s) => Math.hypot(RX[0] - s[0], RX[1] - s[1]));
  const rho = true_.map((r) => r + bias * K);
  let sol = null;
  if (state.solved) { const r = A.solve2D(SATS, rho, [0, 0, 0]); sol = { x: r.x, y: r.y, ns: (r.bias * A.C_LIGHT) / K }; }
  const ring = (i, r) => `<circle class="g-ring${state.solved ? ' solved' : ''}" cx="${SATS[i][0]}" cy="${SATS[i][1]}" r="${f(r, 1)}"/>`;
  const rings = rho.map((r, i) => ring(i, sol ? r - sol.ns * K : r)).join('');
  $('a-gps').innerHTML = `<path class="g-earth" d="M-160 82 Q0 22 160 82 V90 H-160 Z"/>
    <g class="g-rings">${rings}</g>
    ${SATS.map(([x, y], i) => `<g class="g-sat" transform="translate(${x} ${y})"><rect x="-4" y="-3" width="8" height="6" rx="1"/><rect class="g-panel" x="-13" y="-1.6" width="8" height="3.2"/><rect class="g-panel" x="5" y="-1.6" width="8" height="3.2"/><text y="-7">sat ${i + 1}</text></g>`).join('')}
    <g class="g-rx" transform="translate(${RX[0]} ${RX[1]})"><circle r="3.4"/><text y="14">receiver</text></g>
    ${sol ? `<circle class="g-fix" cx="${f(sol.x, 1)}" cy="${f(sol.y, 1)}" r="6"/>` : ''}`;
  $('a-bias-out').textContent = `${bias > 0 ? '+' : bias < 0 ? '−' : ''}${Math.abs(bias)} ns`;
  $('a-bias-note').textContent = NOTES.bias(bias, A.rangeError(bias), sol);
  $('a-solve').setAttribute('aria-pressed', String(state.solved));
  $('a-days-out').textContent = `${state.days} d`;
  $('a-rel-note').textContent = NOTES.relativity(state.days, A.REL_US_PER_DAY * state.days, A.driftMetres(state.days));
}

// ---------- page ----------
function setPaused(p) {
  state.paused = p;
  $('a-pause').setAttribute('aria-pressed', String(p)); $('a-pause').textContent = p ? 'Play' : 'Pause';
  $('a-status').textContent = p ? 'PAUSED' : 'RUNNING'; $('a-status').dataset.state = p ? 'paused' : 'running';
}
function init() {
  stationsTable();
  $('a-st-note').textContent = NOTES.stations;
  $('a-mode').addEventListener('click', (e) => { const b = e.target.closest('[data-mode]'); if (b) setMode(b.dataset.mode); });
  $('a-knock').addEventListener('input', (e) => setKnock(+e.target.value));
  $('a-kick').addEventListener('click', () => {
    const v = (0.2 + Math.random() * 0.25) * (Math.random() < 0.5 ? -1 : 1);
    $('a-knock').value = v.toFixed(2); setKnock(v);
  });
  $('a-servo').addEventListener('click', () => { state.servo = !state.servo; $('a-servo').setAttribute('aria-pressed', String(state.servo)); $('a-servo').textContent = state.servo ? 'Servo on' : 'Servo off'; csText(); });
  $('a-fast').addEventListener('click', () => {
    const v = nowV(); state.fast = !state.fast; state.vt0 = v; state.rt0 = Date.now();
    $('a-fast').setAttribute('aria-pressed', String(state.fast)); $('a-fast').textContent = state.fast ? 'Real time' : 'Ten times faster';
    state.rx = { phase: 'listening', bits: [], last: null, got: null, prevMarker: false };
  });
  $('a-bias').addEventListener('input', (e) => { state.bias = +e.target.value; gps(); });
  $('a-solve').addEventListener('click', () => { state.solved = !state.solved; gps(); });
  $('a-days').addEventListener('input', (e) => { state.days = +e.target.value; gps(); });
  $('a-pause').addEventListener('click', () => setPaused(!state.paused));
  setPaused(state.paused); setMode('beam'); gps(); radio();
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!state.paused) { stepAtoms(dt, now); radio(); }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  window.atomic = { state, A, setMode, setPaused, receive };
}
init();
