// The longcase page: the clock drawn whole, an escapement close-up, the dial, and the controls.
import * as C from './clock.mjs';
import { PARTS, PHASES, NOTES } from './gcontent.mjs';
import { escapeTeeth, palletShape } from './gshapes.mjs';

const $ = (id) => document.getElementById(id);
const f = (n) => +n.toFixed(2);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- layout (drawing units; the movement is drawn larger than the case and pendulum) ----------
const W = [0, 30];                                   // escape arbor
const P = [W[0] + C.ESC.pivot[0], W[1] + C.ESC.pivot[1]];  // anchor arbor
const S = [0, 2];                                    // pendulum suspension
const ROD = 228;                                     // suspension to bob centre, drawn
const BOB_R = 12;
const R = { escapePinion: 2.2, third: 16.5, thirdPinion: 2.4, centre: 19.2, centrePinion: 2.2, great: 26.4, barrel: 9 };
function meet(a, ra, b, rb, side = 1) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy);
  const x = (ra * ra - rb * rb + d * d) / (2 * d), h = Math.sqrt(Math.max(0, ra * ra - x * x));
  const ux = dx / d, uy = dy / d;
  return [a[0] + ux * x - side * uy * h, a[1] + uy * x + side * ux * h];
}
const CEN = [0, 64];
const THIRD = meet(W, R.escapePinion + R.third, CEN, R.thirdPinion + R.centre, -1);
const GREAT = [CEN[0] - Math.sin(35 * C.DEG) * (R.centrePinion + R.great), CEN[1] + Math.cos(35 * C.DEG) * (R.centrePinion + R.great)];
const LINE_X = GREAT[0] - R.barrel;                  // the line leaves the barrel's left side
const PULLEY_R = 4, HOOK = [LINE_X - 2 * PULLEY_R, 118];
const WEIGHT_TOP = { full: 130, empty: 250 };         // pulley centre, full and run down
const angle = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) / C.DEG;

// mesh phases: a driving tooth points along the line of centres when a wheel's gap faces it
const PH = {
  escapePinion: angle(W, THIRD),
  third: angle(THIRD, W) - 180 / C.TEETH.third,
  thirdPinion: angle(THIRD, CEN),
  centre: angle(CEN, THIRD) - 180 / C.TEETH.centre,
  centrePinion: angle(CEN, GREAT),
  great: angle(GREAT, CEN) - 180 / C.TEETH.great,
};

function gear(r, teeth, cls, spokes = 4, phase = 0) {
  const depth = Math.min(1.1, r * 0.12), pts = [];
  for (let i = 0; i < teeth; i++) {
    const a0 = ((i / teeth) * 360 + phase) * C.DEG, w = Math.PI / teeth;
    for (const [a, rr] of [[a0 - w * 0.55, r - depth], [a0 - w * 0.3, r], [a0 + w * 0.3, r], [a0 + w * 0.55, r - depth]]) pts.push(`${f(Math.cos(a) * rr)},${f(Math.sin(a) * rr)}`);
  }
  let s = `<polygon class="${cls}" points="${pts.join(' ')}"/>`;
  if (r > 5) {
    const rim = r - depth - Math.max(0.9, r * 0.1);
    s += `<circle class="cut" r="${f(rim)}"/>`;
    for (let i = 0; i < spokes; i++) s += `<rect class="${cls} spoke" x="-0.7" y="0" width="1.4" height="${f(rim + 0.4)}" transform="rotate(${f(i * 360 / spokes + phase)})"/>`;
    s += `<circle class="${cls}" r="${f(Math.min(2.6, r * 0.2))}"/>`;
  }
  return s;
}
const arbor = () => '<circle class="pivot" r="0.9"/>';

const ptsAttr = (pts, o = [0, 0]) => pts.map(([x, y]) => `${f(x + o[0])},${f(y + o[1])}`).join(' ');

function escapement(o, id) {
  const teeth = escapeTeeth();
  const piv = [P[0] - W[0] + o[0], P[1] - W[1] + o[1]];
  const pe = palletShape('entry'), px = palletShape('exit');
  const ce = pe[3], cx = px[2];
  const armIn = (p) => [p[0] + o[0], p[1] + o[1]];
  // the anchor: an arched bar from pallet to pallet through its arbor
  const a1 = armIn(C.polar(C.ESC.R + 3.2, C.angleOf(C.PALLET.entry.heel) + 2)), a2 = armIn(C.polar(C.ESC.R + 3.2, C.angleOf(C.PALLET.exit.heel) + 4));
  return `
  <g class="part" data-part="escape">
    <g class="spin" id="${id}-escape" transform="translate(${o[0]} ${o[1]})">
      <polygon class="brass esc" points="${ptsAttr(teeth)}"/>
      <circle class="cut" r="${C.ESC.R - 5}"/>
      ${[0, 90, 180, 270].map((a) => `<rect class="brass spoke" x="-0.7" y="0" width="1.4" height="${C.ESC.R - 4.6}" transform="rotate(${a})"/>`).join('')}
      <circle class="brass" r="2.4"/>
      ${id === 's' ? gear(R.escapePinion, C.TEETH.escapePinion, 'steel', 0, PH.escapePinion) : ''}
    </g>
    <circle class="pivot" cx="${o[0]}" cy="${o[1]}" r="0.8"/>
  </g>
  <g class="part" data-part="anchor">
    <g id="${id}-anchor">
      <path class="steel anchor-bar" d="M${f(a1[0])} ${f(a1[1])} Q${f(piv[0])} ${f(piv[1] - 6)} ${f(a2[0])} ${f(a2[1])}"/>
      <polygon class="steel pallet" points="${ptsAttr(pe, o)}"/>
      <polygon class="steel pallet" points="${ptsAttr(px, o)}"/>
      <circle class="steel" cx="${f(piv[0])}" cy="${f(piv[1])}" r="2.2"/>
      <circle class="pivot" cx="${f(piv[0])}" cy="${f(piv[1])}" r="0.8"/>
      <path class="face-line" d="M${f(C.PALLET.entry.tip[0] + o[0])} ${f(C.PALLET.entry.tip[1] + o[1])} L${f(C.PALLET.entry.heel[0] + o[0])} ${f(C.PALLET.entry.heel[1] + o[1])} M${f(C.PALLET.exit.tip[0] + o[0])} ${f(C.PALLET.exit.tip[1] + o[1])} L${f(C.PALLET.exit.heel[0] + o[0])} ${f(C.PALLET.exit.heel[1] + o[1])}"/>
    </g>
  </g>`;
}

function stageMarkup() {
  const bobY = S[1] + ROD;
  return `
  <defs>
    <linearGradient id="g-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3dc98"/><stop offset=".45" stop-color="#d4b25c"/><stop offset=".55" stop-color="#e7cc84"/><stop offset="1" stop-color="#a98a3e"/></linearGradient>
    <linearGradient id="g-steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef0f2"/><stop offset=".5" stop-color="#a9b0b8"/><stop offset="1" stop-color="#737b85"/></linearGradient>
    <linearGradient id="g-wood" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5b3220"/><stop offset=".5" stop-color="#7a4529"/><stop offset="1" stop-color="#4f2b1b"/></linearGradient>
    <linearGradient id="g-lead" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6d7178"/><stop offset=".35" stop-color="#b9bec4"/><stop offset="1" stop-color="#4d5157"/></linearGradient>
    <radialGradient id="g-bob" cx=".38" cy=".35" r=".75"><stop offset="0" stop-color="#fff2c4"/><stop offset=".5" stop-color="#d9b55e"/><stop offset="1" stop-color="#8f6f2c"/></radialGradient>
    <filter id="g-sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0.5" dy="0.8" stdDeviation="0.6" flood-color="#3a2a10" flood-opacity=".35"/></filter>
    <filter id="g-hot" x="-30%" y="-30%" width="160%" height="160%"><feMorphology in="SourceAlpha" operator="dilate" radius=".55" result="d"/><feFlood flood-color="#fa4c25"/><feComposite in2="d" operator="in" result="o"/><feMerge><feMergeNode in="o"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>
  <g class="part" data-part="case">
    <path class="case" d="M-56 124 V-2 Q-56 -14 -40 -16 Q0 -30 40 -16 Q56 -14 56 -2 V124 H44 V300 H52 V332 H-52 V300 H-44 V124 Z"/>
    <path class="case-in" d="M-48 120 V0 Q-46 -8 -36 -9 Q0 -21 36 -9 Q46 -8 48 0 V120 Z"/>
    <rect class="case-in" x="-38" y="128" width="76" height="168" rx="2"/>
    <path class="case-line" d="M-58 124 H58 M-46 300 H46"/>
  </g>
  <g class="part" data-part="plates"><rect class="plate-outline" x="-46" y="4" width="80" height="114" rx="2"/>
    ${[[-42, 8], [30, 8], [-42, 114], [30, 114]].map(([x, y]) => `<circle class="pillar" cx="${x}" cy="${y}" r="2"/>`).join('')}</g>

  <g id="pend">
    <g class="part" data-part="rod"><line class="rod" x1="${S[0]}" y1="${S[1] + 5}" x2="${S[0]}" y2="${bobY + BOB_R}"/></g>
    <g class="part" data-part="bob" filter="url(#g-sh)"><g id="bob-g"><circle class="bob" cx="0" cy="${bobY}" r="${BOB_R}"/><circle class="bob-hi" cx="-3.5" cy="${bobY - 3.5}" r="3.6"/></g></g>
    <g class="part" data-part="nut"><g id="nut"><line class="rod" x1="0" y1="${bobY + BOB_R - 1}" x2="0" y2="${bobY + BOB_R + 7}"/><rect class="nut" x="-3" y="${bobY + BOB_R + 3}" width="6" height="3.4" rx="1"/></g></g>
    <g class="part" data-part="suspension"><rect class="spring" x="-1.2" y="${S[1]}" width="2.4" height="5.4"/><rect class="steel" x="-2.6" y="${S[1] - 2}" width="5.2" height="2.2" rx=".4"/><rect class="steel" x="-2.2" y="${S[1] + 5}" width="4.4" height="1.8" rx=".4"/></g>
  </g>
  <g id="crutch-g" class="part" data-part="crutch"><line class="crutch" x1="${P[0]}" y1="${P[1]}" x2="${P[0]}" y2="40"/><rect class="crutch-fork" x="-2" y="38" width="4" height="4.6" rx="1"/></g>

  <g class="part" data-part="great" filter="url(#g-sh)" transform="translate(${f(GREAT[0])} ${f(GREAT[1])})">
    <g id="s-great">${gear(R.great, C.TEETH.great, 'brass', 5, PH.great)}<circle class="barrel" r="${R.barrel}"/><circle class="barrel-line" r="${R.barrel - 0.6}"/></g>${arbor()}
    <rect class="square" x="-1.4" y="-1.4" width="2.8" height="2.8"/>
  </g>
  <g class="part" data-part="centre" filter="url(#g-sh)" transform="translate(${CEN[0]} ${CEN[1]})"><g id="s-centre">${gear(R.centre, C.TEETH.centre, 'brass', 4, PH.centre)}${gear(R.centrePinion, C.TEETH.centrePinion, 'steel', 0, PH.centrePinion)}</g>${arbor()}</g>
  <g class="part" data-part="third" filter="url(#g-sh)" transform="translate(${f(THIRD[0])} ${f(THIRD[1])})"><g id="s-third">${gear(R.third, C.TEETH.third, 'brass', 4, PH.third)}${gear(R.thirdPinion, C.TEETH.thirdPinion, 'steel', 0, PH.thirdPinion)}</g>${arbor()}</g>
  <g filter="url(#g-sh)">${escapement(W, 's')}</g>

  <g class="part" data-part="weight">
    <path class="line" id="line" d=""/>
    <g id="weight"><circle class="pulley" r="${PULLEY_R}"/><circle class="pivot" r="0.8"/><path class="steel" d="M-1 ${PULLEY_R} h2 v4 h-2 Z"/>
      <rect class="weight" x="${-PULLEY_R - 2}" y="${PULLEY_R + 4}" width="${2 * PULLEY_R + 4}" height="44" rx="2"/><rect class="weight-cap" x="${-PULLEY_R - 2}" y="${PULLEY_R + 4}" width="${2 * PULLEY_R + 4}" height="3" rx="1"/></g>
    <circle class="hook" cx="${HOOK[0]}" cy="${HOOK[1]}" r="1.1"/>
  </g>
  <g class="tags" id="tags"></g>`;
}

// [id, point on the part, label anchor]. Points that move are refreshed each frame.
const LABELS = [
  ['suspension', [0, 4], [-64, -6]], ['anchor', [-13, 17], [-64, 10]], ['escape', [-7, 38], [64, 4]], ['crutch', [3, 36], [64, 22]],
  ['third', [THIRD[0] + 9, THIRD[1] + 5], [64, 42]], ['centre', [CEN[0] + 7, CEN[1] + 9], [64, 64]], ['great', [GREAT[0] - 14, GREAT[1] + 14], [-64, 104]],
  ['plates', [33, 112], [64, 112]], ['weight', [HOOK[0] + 4, 160], [-64, 160]], ['rod', [0, 160], [64, 160]],
  ['bob', [0, S[1] + ROD], [64, 226]], ['nut', [0, S[1] + ROD + BOB_R + 5], [64, 252]], ['case', [-44, 290], [-64, 290]],
];

// ---------- the inset ----------
function insetMarkup() {
  return `<defs><filter id="i-sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0.25" dy="0.4" stdDeviation="0.3" flood-color="#3a2a10" flood-opacity=".35"/></filter></defs>
    <g filter="url(#i-sh)">${escapement([0, 0], 'i')}</g>
    <g id="i-marks"></g>`;
}

// ---------- the dial ----------
function dialMarkup() {
  const roman = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  let s = '<rect class="dial-plate" x="-50" y="-50" width="100" height="100" rx="3"/><circle class="dial-ring" r="46"/><circle class="dial-ring" r="34"/>';
  for (let i = 0; i < 60; i++) s += `<line class="${i % 5 ? 'mn' : 'hr'}" x1="0" y1="-46" x2="0" y2="${i % 5 ? -43.5 : -42}" transform="rotate(${i * 6})"/>`;
  roman.forEach((r, i) => { const a = i * 30 * C.DEG; s += `<text class="roman" x="${f(Math.sin(a) * 38.5)}" y="${f(-Math.cos(a) * 38.5 + 2)}" transform="rotate(${i * 30} ${f(Math.sin(a) * 38.5)} ${f(-Math.cos(a) * 38.5)})">${r}</text>`; });
  s += '<circle class="sub" cx="0" cy="-17" r="9.5"/>';
  for (let i = 0; i < 60; i += 5) s += `<line class="${i % 15 ? 'mn' : 'hr'}" x1="0" y1="-9.5" x2="0" y2="${i % 15 ? -8.2 : -7.4}" transform="translate(0 -17) rotate(${i * 6})"/>`;
  s += `<g transform="translate(0 -17)"><line class="hand s" id="h-sec" x1="0" y1="2" x2="0" y2="-8.4"/><circle class="hand-cap" r="0.9"/></g>
    <path class="hand h" id="h-hr" d="M-1.6 4 L-1.2 -20 L0 -24 L1.2 -20 L1.6 4 Z"/>
    <path class="hand m" id="h-min" d="M-1.1 5 L-0.8 -36 L0 -40 L0.8 -36 L1.1 5 Z"/><circle class="hand-cap" r="2"/>`;
  return s;
}

// ---------- state ----------
const START = (10 * 3600 + 9 * 60 + 30) * 6 + C.REST_PHI;   // escape wheel at 10:09:30 (6° a second), a tooth resting on the entry pallet
const state = {
  esc: C.newEscape(START), amp: C.A0, phase: 0, left: C.RUN_S - 3 * 3600,
  speed: 1, paused: reduced, dL: 0, rod: 'steel', T: 20, arc: 45, drift: 0, part: null,
  phaseName: 'locked', shownPhase: 'locked', phaseUntil: 0, A_MIN: C.A_MIN,
};
const SPEEDS = [0.1, 1, 60, 3600, 86400];
const TAU = 90;                                       // seconds for an unpowered swing to fall to 37%, set by eye

function init() {
  const stage = $('g-stage');
  stage.innerHTML = stageMarkup();
  $('tags').innerHTML = LABELS.map(([id, at, to], i) => {
    const right = to[0] > 0;
    return `<g class="tag" data-tag="${id}"><path class="leader" d="M${f(at[0])} ${f(at[1])} L${to[0]} ${to[1]}"/><circle class="leader-dot" cx="${f(at[0])}" cy="${f(at[1])}" r=".8"/><text class="name" x="${to[0] + (right ? 1.5 : -1.5)}" y="${to[1] + 1.3}" text-anchor="${right ? 'start' : 'end'}">${PARTS[id].name}</text>
      <g class="num" transform="translate(${f(at[0])} ${f(at[1])})"><circle r="4.2"/><text y="1.7">${i + 1}</text></g></g>`;
  }).join('');
  const narrow = matchMedia('(max-width: 560px)');
  const fit = () => { stage.setAttribute('viewBox', narrow.matches ? '-60 -32 120 368' : '-112 -32 224 368'); stage.classList.toggle('narrow', narrow.matches); };
  narrow.addEventListener('change', fit); fit();
  $('g-inset').innerHTML = insetMarkup();
  $('g-dial').innerHTML = dialMarkup();

  stage.addEventListener('click', (e) => { const g = e.target.closest('[data-part],[data-tag]'); if (g) pick(g.dataset.part || g.dataset.tag); });
  const num = Object.fromEntries(LABELS.map(([id], i) => [id, i + 1]));
  $('g-parts').innerHTML = Object.entries(PARTS).sort(([a], [b]) => (num[a] ?? 99) - (num[b] ?? 99)).map(([id, p]) => `<li><button type="button" data-pick="${id}" aria-pressed="false">${num[id] ? `<b>${num[id]}</b>` : ''}${p.name}</button></li>`).join('');
  $('g-parts').addEventListener('click', (e) => { const b = e.target.closest('[data-pick]'); if (b) pick(b.dataset.pick); });

  $('g-speed').addEventListener('click', (e) => { const b = e.target.closest('[data-speed]'); if (b) setSpeed(+b.dataset.speed); });
  $('g-pause').addEventListener('click', () => setPaused(!state.paused));
  $('g-key').addEventListener('click', () => wind(C.KEY_TURN_S));
  $('g-full').addEventListener('click', () => wind(C.RUN_S));
  $('g-swing').addEventListener('click', () => {
    if (state.amp > 0) { state.amp = 0; } else { state.amp = C.A0; state.phase = 0; }
    status();
  });
  $('g-nut').addEventListener('input', (e) => { state.dL = +e.target.value / 1000; rateNotes(); });
  $('g-temp').addEventListener('input', (e) => { state.T = +e.target.value; rateNotes(); });
  $('g-rods').addEventListener('click', (e) => { const b = e.target.closest('[data-rod]'); if (!b) return; state.rod = b.dataset.rod; rateNotes(); });
  $('g-arc').addEventListener('input', (e) => { state.arc = +e.target.value; arcNote(); });
  $('g-reset').addEventListener('click', () => { state.drift = 0; });

  setSpeed(1); setPaused(state.paused); rateNotes(); arcNote(); status(); pick('escape', false);
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!state.paused) advance(dt * state.speed);
    draw(now);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  window.longcase = { state, C, advance, setSpeed, setPaused, wind };
}

function setSpeed(v) {
  state.speed = v;
  for (const b of document.querySelectorAll('[data-speed]')) b.setAttribute('aria-pressed', String(+b.dataset.speed === v));
  $('g-stage').classList.toggle('fast', v > 1);
}
function setPaused(p) {
  state.paused = p;
  $('g-pause').setAttribute('aria-pressed', String(p)); $('g-pause').textContent = p ? 'Play' : 'Pause';
  status();
}
function wind(s) { state.left = Math.min(C.RUN_S, state.left + s); status(); }

// ---------- time ----------
function beat() { return C.beatAt({ dL: state.dL, rod: state.rod, T: state.T, amp: Math.max(state.amp, 0.01) }); }
function advance(h) {
  const driven = state.left > 0;
  const b = beat();
  if (state.speed <= 1) {
    // follow every swing: small steps of clock time through the escapement
    let rest = h;
    while (rest > 1e-9) {
      const d = Math.min(rest, 0.0015); rest -= d;
      swingAmp(d, driven);
      state.phase += (Math.PI * d) / b;
      const alpha = C.pendulumAngle(state.amp, state.phase);
      const prev = state.esc.phi;
      const r = C.stepEscape(state.esc, alpha, d, driven);
      state.esc = r;
      const name = C.phaseOf(prev, r.phi, r.held);
      state.phaseName = name;
      if (driven) state.left = Math.max(0, state.left - (r.phi - prev) / 6);
      if (state.amp > 0 && state.left > 0) state.drift += d * (1 / b - 1);
      if (state.left <= 0 && driven) break;
    }
  } else {
    // too fast to follow each swing: the escape wheel goes half a tooth a beat on average
    const running = driven && state.amp >= C.A_MIN;
    const run = running ? Math.min(h, state.left * b) : 0;
    if (running) {
      state.esc = { ...state.esc, phi: state.esc.phi + (6 * run) / b, on: { entry: null, exit: null } };
      state.left = Math.max(0, state.left - run / b);
      state.drift += run * (1 / b - 1);
    }
    state.phase += (Math.PI * h) / b;
    swingAmp(h - run, false);
    state.phaseName = running ? 'fast' : 'locked';
  }
  if (Math.abs(state.esc.phi) > 1e9) state.esc.phi %= 360 * 720;
}
function swingAmp(d, driven) {
  if (state.amp <= 0) return;
  if (driven && state.amp >= C.A_MIN) state.amp += (C.A0 - state.amp) * (1 - Math.exp(-d / 3));
  else state.amp *= Math.exp(-d / TAU);
  if (state.amp < 0.03) { state.amp = 0; status(); }
  else if (!driven || state.amp < C.A_MIN) statusSoon();
}
let statusTimer = 0;
function statusSoon() { if (!statusTimer) statusTimer = setTimeout(() => { statusTimer = 0; status(); }, 250); }

function status() {
  const running = state.amp > 0 && state.left > 0 && state.amp >= C.A_MIN;
  const word = state.paused ? 'PAUSED' : running ? 'RUNNING' : state.amp > 0 ? 'RUNNING DOWN' : 'STOPPED';
  $('g-status').textContent = word;
  $('g-status').dataset.state = state.paused ? 'paused' : running ? 'running' : state.amp > 0 ? 'rundown' : 'stopped';
  $('g-status-note').textContent = NOTES.status(state);
  $('g-swing').textContent = state.amp > 0 ? 'Stop the pendulum' : 'Give the pendulum a swing';
}

function rateNotes() {
  const mm = Math.round(state.dL * 10000) / 10;
  const nut = C.rateAt({ dL: state.dL });
  $('g-nut-out').textContent = mm === 0 ? '0 mm' : `${mm > 0 ? '+' : '−'}${Math.abs(mm)} mm`;
  $('g-nut-note').textContent = NOTES.nut(mm, nut);
  for (const b of document.querySelectorAll('[data-rod]')) b.setAttribute('aria-pressed', String(b.dataset.rod === state.rod));
  const tr = C.rateAt({ rod: state.rod, T: state.T });
  $('g-temp-out').textContent = `${state.T} °C`;
  $('g-temp-note').textContent = NOTES.temp(state.rod, state.T, tr);
  const all = C.rateAt({ dL: state.dL, rod: state.rod, T: state.T });
  $('g-rate').textContent = Math.abs(all) < 0.05 ? 'Keeps time' : `${all > 0 ? '+' : '−'}${Math.abs(all) >= 10 ? Math.abs(all).toFixed(0) : Math.abs(all).toFixed(1)} s a day`;
  tempChart();
}
function tempChart() {
  const X = (t) => 12 + ((t - 0) / 40) * 196, Y = (r) => 35 - r * 1.2;
  let paths = '';
  for (const [id, rod] of Object.entries(C.RODS)) {
    let d = '';
    for (let t = 0; t <= 40; t += 2) d += `${t ? 'L' : 'M'}${f(X(t))} ${f(Y(C.rateAt({ rod: id, T: t })))}`;
    paths += `<path class="t-curve${id === state.rod ? ' on' : ''}" d="${d}"/>`;
  }
  const ticks = [0, 10, 20, 30, 40].map((t) => `<text x="${f(X(t))}" y="68">${t}°</text>`).join('');
  $('g-tchart').innerHTML = `<line class="t-grid" x1="12" x2="208" y1="${f(Y(10))}" y2="${f(Y(10))}"/><line class="t-grid" x1="12" x2="208" y1="${f(Y(-10))}" y2="${f(Y(-10))}"/><line class="t-axis" x1="12" x2="208" y1="35" y2="35"/>${paths}${ticks}
    <text class="t-lab" x="210" y="${f(Y(10) + 3)}">+10 s</text><text class="t-lab" x="210" y="${f(Y(-10) + 3)}">−10 s</text>
    <circle class="t-dot" cx="${f(X(state.T))}" cy="${f(Y(C.rateAt({ rod: state.rod, T: state.T })))}" r="3"/>`;
}
function arcNote() {
  const r = C.arcRate(state.arc * C.DEG);
  $('g-arc-out').textContent = `${state.arc}°`;
  $('g-arc-note').textContent = NOTES.arc(state.arc, r);
  const X = (a) => 12 + (a / 50) * 196, Y = (s) => 6 + (-s / 4200) * 54;
  let d = '';
  for (let a = 0; a <= 50; a += 1) d += `${a ? 'L' : 'M'}${f(X(a))} ${f(Y(C.arcRate(a * C.DEG)))}`;
  $('g-achart').innerHTML = `<line class="t-axis" x1="12" x2="208" y1="6" y2="6"/><path class="t-curve on" d="${d}"/>
    <line class="a-mark" x1="${f(X(C.A0))}" x2="${f(X(C.A0))}" y1="2" y2="60"/><text class="a-lab" x="${f(X(C.A0) + 2)}" y="56">this clock</text>
    <rect class="a-verge" x="${f(X(40))}" y="2" width="${f(X(50) - X(40))}" height="58"/><text class="a-lab" x="${f(X(40) + 2)}" y="14">verge</text>
    ${[0, 10, 20, 30, 40, 50].map((a) => `<text x="${f(X(a))}" y="68">${a}°</text>`).join('')}
    <circle class="t-dot" cx="${f(X(state.arc))}" cy="${f(Y(r))}" r="3"/>`;
}

function pick(id, scroll = true) {
  state.part = id;
  for (const g of document.querySelectorAll('#g-stage [data-part]')) {
    g.classList.toggle('hot', g.dataset.part === id);
    g.classList.toggle('dim', g.dataset.part !== id && g.dataset.part !== 'case');
  }
  for (const g of document.querySelectorAll('#g-stage [data-tag]')) g.classList.toggle('hot', g.dataset.tag === id);
  for (const b of document.querySelectorAll('[data-pick]')) b.setAttribute('aria-pressed', String(b.dataset.pick === id));
  $('g-part-name').textContent = PARTS[id].name;
  $('g-part-text').innerHTML = PARTS[id].text;
  if (scroll && matchMedia('(max-width: 960px)').matches) $('g-part').scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
}

// ---------- per frame ----------
const mod = (a, m = 360) => ((a % m) + m) % m;
function draw(now) {
  const phi = state.esc.phi;
  const fast = state.speed > 1 && !state.paused;
  const alpha = fast ? 0 : C.pendulumAngle(state.amp, state.phase);
  const rot = (id, deg) => $(id).setAttribute('transform', `rotate(${f(mod(deg))})`);
  // escape wheel and anchor, on the stage and in the inset
  $('s-escape').setAttribute('transform', `translate(${W[0]} ${W[1]}) rotate(${f(mod(phi))})`);
  $('i-escape').setAttribute('transform', `rotate(${f(mod(phi))})`);
  $('s-anchor').setAttribute('transform', `rotate(${f(alpha)} ${P[0]} ${P[1]})`);
  $('i-anchor').setAttribute('transform', `rotate(${f(alpha)} ${C.ESC.pivot[0]} ${C.ESC.pivot[1]})`);
  rot('s-third', phi * C.RATIO.third);
  rot('s-centre', phi * C.RATIO.centre);
  rot('s-great', phi * C.RATIO.great);
  // pendulum and crutch
  $('pend').setAttribute('transform', `rotate(${f(alpha)} ${S[0]} ${S[1]})`);
  $('crutch-g').setAttribute('transform', `rotate(${f(alpha)} ${P[0]} ${P[1]})`);
  $('pend').classList.toggle('blur', fast && state.amp > 0);
  // the bob rests on the nut, so both move together (0.8 drawing units a millimetre)
  const nutY = f(state.dL * 1000 * 0.8);
  $('nut').setAttribute('transform', `translate(0 ${nutY})`);
  $('bob-g').setAttribute('transform', `translate(0 ${nutY})`);
  // the weight: its pulley hangs on a doubled line
  const frac = state.left / C.RUN_S;
  const wy = WEIGHT_TOP.empty - frac * (WEIGHT_TOP.empty - WEIGHT_TOP.full);
  const px = LINE_X - PULLEY_R;
  $('weight').setAttribute('transform', `translate(${f(px)} ${f(wy)})`);
  $('line').setAttribute('d', `M${f(LINE_X)} ${f(GREAT[1])} L${f(LINE_X)} ${f(wy)} M${f(HOOK[0])} ${HOOK[1]} L${f(HOOK[0])} ${f(wy)}`);
  // moving labels follow their parts
  const bobY = S[1] + ROD, swing = (y) => [f(S[0] - (y - S[1]) * Math.sin(alpha * C.DEG)), y];
  moveTag('bob', swing(bobY + state.dL * 800)); moveTag('nut', swing(bobY + BOB_R + 5 + state.dL * 800)); moveTag('rod', swing(160)); moveTag('weight', [HOOK[0], f(Math.min(wy + 30, 280))]);
  // dial
  const hd = C.hands(phi);
  $('h-sec').setAttribute('transform', `rotate(${f(hd.sec)})`);
  $('h-min').setAttribute('transform', `rotate(${f(hd.min)})`);
  $('h-hr').setAttribute('transform', `rotate(${f(hd.hr)})`);
  // the escapement phase, held long enough to read
  const ph = fast ? 'fast' : state.paused ? state.shownPhase : state.phaseName;
  if (ph !== state.shownPhase && (now > state.phaseUntil || ph === 'drop')) {
    state.shownPhase = ph; state.phaseUntil = now + (ph === 'drop' ? 350 : 120);
    const p = PHASES[ph];
    $('g-phase').textContent = p ? p.name : 'Too fast to follow';
    $('g-phase-note').textContent = p ? p.text : 'At this speed the pendulum is a blur; the escape wheel goes half a tooth a beat, on average.';
    $('g-phase').dataset.phase = ph;
  }
  // weight gauge
  const days = Math.floor(state.left / 86400), hrs = Math.floor((state.left % 86400) / 3600);
  $('g-left').textContent = state.left <= 0 ? 'Run down' : `${days} d ${hrs} h to run`;
  $('g-gauge').style.setProperty('--fill', `${f(frac * 100)}%`);
  $('g-drift').textContent = `${state.drift >= 0 ? '+' : '−'}${Math.abs(state.drift).toFixed(Math.abs(state.drift) < 10 ? 2 : 0)} s`;
  if ((state.left <= 0) !== state.wasDown) { state.wasDown = state.left <= 0; status(); }
}
const tagAt = {};
function moveTag(id, [x, y]) {
  const key = `${x},${y}`;
  if (tagAt[id] === key) return;
  tagAt[id] = key;
  const g = document.querySelector(`#tags [data-tag="${id}"]`);
  const lab = LABELS.find((l) => l[0] === id)[2];
  g.querySelector('.leader').setAttribute('d', `M${x} ${y} L${lab[0]} ${lab[1]}`);
  g.querySelector('.leader-dot').setAttribute('cx', x); g.querySelector('.leader-dot').setAttribute('cy', y);
  g.querySelector('.num').setAttribute('transform', `translate(${x} ${y})`);
}

init();
