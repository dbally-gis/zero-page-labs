// The quartz page: a plan of the movement, the counting chain, the motor, and the controls.
import * as Q from './quartz.mjs';
import { PARTS, NOTES } from './qcontent.mjs';

const NS = 'http://www.w3.org/2000/svg';
const $ = (id) => document.getElementById(id);
const f = (n) => +n.toFixed(2);

// ---------- geometry (movement plan, millimetre-ish units) ----------
const ROTOR = [12, -12];
const SEC = [0, 0];
// pitch radius = module × teeth / 2, with one module per meshing pair, so the teeth really mesh
const M1 = 0.3, M2 = 0.5, M3 = 0.34375, M4 = (11 + 0.34375 * 4) / 34;   // M4 puts the centre wheel at the third wheel's distance
const R = { rotorPinion: M1 * 3, fifth: M1 * 30, fifthPinion: M2 * 4, seconds: M2 * 12, secondsPinion: M3 * 4, third: M3 * 32, thirdPinion: M4 * 4, centre: M4 * 30 };
// the fifth wheel sits where it meshes with both the rotor pinion and the seconds wheel
function meet(a, ra, b, rb) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy);
  const x = (ra * ra - rb * rb + d * d) / (2 * d), h = Math.sqrt(Math.max(0, ra * ra - x * x));
  const ux = dx / d, uy = dy / d;
  return [a[0] + ux * x - uy * h, a[1] + uy * x + ux * h];
}
const FIFTH = meet(ROTOR, R.rotorPinion + R.fifth, SEC, R.fifthPinion + R.seconds);
const THIRD = [Math.cos(Math.PI * 5 / 6) * (R.secondsPinion + R.third), -Math.sin(Math.PI * 5 / 6) * (R.secondsPinion + R.third)];
const BATTERY = [-22, 22];
const IC = [25, 21];
const XTAL = [35, 31];

function gear(r, teeth, cls, spokes = 4) {
  const depth = Math.min(1.1, r * 0.12), pts = [];
  for (let i = 0; i < teeth; i++) {
    const a0 = (i / teeth) * 2 * Math.PI, w = (Math.PI / teeth);
    for (const [a, rr] of [[a0 - w * 0.55, r - depth], [a0 - w * 0.3, r], [a0 + w * 0.3, r], [a0 + w * 0.55, r - depth]]) pts.push(`${f(Math.cos(a) * rr)},${f(Math.sin(a) * rr)}`);
  }
  const rim = r - depth - Math.max(0.8, r * 0.12);
  let s = `<polygon class="${cls}" points="${pts.join(' ')}"/>`;
  if (r > 4) {
    s += `<circle class="cut" r="${f(rim)}"/>`;
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * 360;
      s += `<rect class="${cls}" x="-0.55" y="0" width="1.1" height="${f(rim + 0.4)}" transform="rotate(${a})"/>`;
    }
  }
  return s;
}
const pinion = (r, n) => gear(r, n, 'steel');
const arbor = () => `<circle class="pivot" r="0.9"/><circle class="ruby" r="0.5"/>`;

function stagePlan() {
  const [rx, ry] = ROTOR;
  return `
  <defs>
    <radialGradient id="q-plate" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#efe2bd"/><stop offset=".6" stop-color="#d9c48f"/><stop offset="1" stop-color="#bba36a"/></radialGradient>
    <linearGradient id="q-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3dc98"/><stop offset=".45" stop-color="#d4b25c"/><stop offset=".55" stop-color="#e7cc84"/><stop offset="1" stop-color="#a98a3e"/></linearGradient>
    <linearGradient id="q-steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f1f3f5"/><stop offset=".5" stop-color="#aeb5bd"/><stop offset="1" stop-color="#7d858f"/></linearGradient>
    <radialGradient id="q-cell" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#fbfbfb"/><stop offset=".55" stop-color="#c9cdd2"/><stop offset=".9" stop-color="#9aa1a9"/><stop offset="1" stop-color="#6e757d"/></radialGradient>
    <linearGradient id="q-copper" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9a36a"/><stop offset=".45" stop-color="#b9652d"/><stop offset=".55" stop-color="#d98a4c"/><stop offset="1" stop-color="#8a4519"/></linearGradient>
    <linearGradient id="q-iron" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9aa0a6"/><stop offset="1" stop-color="#5d636a"/></linearGradient>
    <pattern id="q-wind" width="0.7" height="4" patternUnits="userSpaceOnUse"><rect width="0.7" height="4" fill="url(#q-copper)"/><line x1="0.05" y1="0" x2="0.05" y2="4" stroke="#6b3412" stroke-width="0.12" opacity=".7"/></pattern>
    <filter id="q-sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0.5" dy="0.8" stdDeviation="0.6" flood-color="#3a2a10" flood-opacity=".35"/></filter>
    <filter id="q-hot" x="-30%" y="-30%" width="160%" height="160%"><feMorphology in="SourceAlpha" operator="dilate" radius=".45" result="d"/><feFlood flood-color="#fa4c25"/><feComposite in2="d" operator="in" result="o"/><feMerge><feMergeNode in="o"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>
  <g class="part" data-part="plate"><circle class="plate" r="54"/><circle class="plate-edge" r="54"/><circle class="plate-ring" r="50.5"/></g>

  <g class="part" data-part="centre" filter="url(#q-sh)"><g class="spin" id="g-centre">${gear(R.centre, 60, 'brass', 5)}</g>${arbor()}</g>
  <g class="part" data-part="third" filter="url(#q-sh)" transform="translate(${f(THIRD[0])} ${f(THIRD[1])})"><g class="spin" id="g-third">${gear(R.third, 64, 'brass', 4)}${pinion(R.thirdPinion, 8)}</g>${arbor()}</g>
  <g class="part" data-part="seconds" filter="url(#q-sh)"><g class="spin" id="g-seconds">${gear(R.seconds, 24, 'brass', 3)}${pinion(R.secondsPinion, 8)}</g>${arbor()}</g>
  <g class="part" data-part="fifth" filter="url(#q-sh)" transform="translate(${f(FIFTH[0])} ${f(FIFTH[1])})"><g class="spin" id="g-fifth">${gear(R.fifth, 60, 'brass', 4)}${pinion(R.fifthPinion, 8)}</g>${arbor()}</g>

  <g class="part" data-part="stator" filter="url(#q-sh)">
    <path class="iron" d="M-7 -41 h7 v12 L${f(rx - 3.2)} ${f(ry - 4.6)} a5.4 5.4 0 0 0 0 9.2 L-3 -10 L-7 -24 Z"/>
    <path class="iron" d="M26 -41 h7 v14 L${f(rx + 3.4)} ${f(ry + 4.4)} a5.4 5.4 0 0 0 0 -8.8 L26 -27 Z"/>
    <circle class="stator-hole" cx="${rx}" cy="${ry}" r="4.2"/>
  </g>
  <g class="part" data-part="coil" filter="url(#q-sh)">
    <rect class="iron" x="-8" y="-44" width="42" height="5" rx="1"/>
    <rect class="winding" id="winding" x="-1" y="-46.5" width="28" height="10" rx="2.5"/>
    <rect class="coil-glow" id="coil-glow" x="-1" y="-46.5" width="28" height="10" rx="2.5"/>
    <text class="pole" id="pole-l" x="${rx - 7.4}" y="${ry + 1.2}"></text><text class="pole" id="pole-r" x="${rx + 7.4}" y="${ry + 1.2}"></text>
  </g>
  <g class="part" data-part="rotor" transform="translate(${rx} ${ry})">
    <g id="rotor"><circle r="3.4" class="mag-s"/><path d="M0 -3.4 A3.4 3.4 0 0 1 0 3.4 Z" class="mag-n"/><text class="mag-t" x="1.6" y="0.9">N</text><text class="mag-t" x="-1.6" y="0.9">S</text></g>
    ${pinion(R.rotorPinion, 6)}${arbor()}
  </g>

  <g class="part" data-part="circuit" filter="url(#q-sh)">
    <path class="board" d="M4 10 L46 10 A54 54 0 0 1 22 46 L4 46 Z"/>
    <path class="trace" d="M8 16 H20 M8 20 H18 M30 16 H42 M30 24 L33 27 M19 28 V40 H10 M-8 26 H6 M28 -27 V6 M-4 -27 V2 H6 V12"/>
    <circle class="pad" cx="8" cy="16" r="1.1"/><circle class="pad" cx="42" cy="16" r="1.1"/><circle class="pad" cx="10" cy="40" r="1.1"/>
  </g>
  <g class="part" data-part="ic" transform="translate(${IC[0]} ${IC[1]})" filter="url(#q-sh)"><circle class="blob" r="5.8"/><circle class="blob-hi" cx="-1.6" cy="-1.8" r="2.4"/></g>
  <g class="part" data-part="crystal" transform="translate(${XTAL[0]} ${XTAL[1]}) rotate(-40)" filter="url(#q-sh)">
    <rect class="can" x="-1.6" y="-5.5" width="3.2" height="11" rx="1.6"/><rect class="can-hi" x="-1" y="-4.6" width="0.7" height="9.2" rx=".35"/>
    <path class="lead" d="M-0.6 5.5 v2.6 M0.6 5.5 v2.6"/>
  </g>
  <g class="part" data-part="battery" transform="translate(${BATTERY[0]} ${BATTERY[1]})" filter="url(#q-sh)">
    <circle class="cell" r="15"/><circle class="cell-rim" r="13.4"/><text class="cell-t" y="-2">+</text><text class="cell-s" y="5">1.55 V</text>
    <path class="strap" d="M12 4 L30 4 L30 0"/>
  </g>
  <g class="tags" id="tags"></g>`;
}

const LABELS = [
  ['battery', [-22, 22], [-62, 40]], ['circuit', [12, 38], [62, 50]], ['ic', IC, [62, 22]], ['crystal', XTAL, [62, 36]],
  ['coil', [13, -41.5], [62, -48]], ['stator', [29, -33], [62, -34]], ['rotor', ROTOR, [62, -20]],
  ['fifth', FIFTH, [62, -6]], ['seconds', [4.6, 3.8], [-62, 4]], ['third', THIRD, [-62, -14]], ['centre', [-7.4, 6], [-62, 18]],
];

// ---------- the counting chain ----------
function chainMarkup() {
  let lamps = '';
  for (let k = 1; k <= Q.STAGES; k++) {
    const hz = Q.stageHz(k);
    lamps += `<li><i class="lamp" id="lamp-${k}"></i><span>${hz >= 1 ? hz.toLocaleString('en-US') : hz}</span></li>`;
  }
  return lamps;
}

// tuning fork inside the can, drawn big
function forkMarkup() {
  return `<rect class="f-can" x="-15" y="-40" width="30" height="84" rx="14"/>
    <g id="fork"><path class="f-base" d="M-7 34 h14 v6 h-14 Z"/>
    <path class="f-tine" id="tine-l" d="M-7 34 V-26 a3 3 0 0 1 6 0 V34 Z"/>
    <path class="f-tine" id="tine-r" d="M1 34 V-26 a3 3 0 0 1 6 0 V34 Z"/>
    <path class="f-elec" d="M-5.6 30 V-20 M5.6 30 V-20"/></g>
    <path class="f-lead" d="M-4 44 v14 M4 44 v14"/>`;
}

// motor close-up
function motorMarkup() {
  return `<rect class="m-core" x="-34" y="-30" width="68" height="8" rx="2"/>
    <rect class="m-wind" x="-22" y="-35" width="44" height="18" rx="5"/>
    <rect class="m-glow" id="m-glow" x="-22" y="-35" width="44" height="18" rx="5"/>
    <path class="m-iron" d="M-34 -30 h8 v14 L-9 6 a10 10 0 0 0 0 14 L-26 30 h-8 Z"/>
    <path class="m-iron" d="M34 -30 h-8 v14 L9 6 a10 10 0 0 1 0 14 L26 30 h8 Z"/>
    <text class="m-pole" id="m-pole-l" x="-20" y="17"></text><text class="m-pole" id="m-pole-r" x="20" y="17"></text>
    <g transform="translate(0 13)"><g id="m-rotor"><circle r="8" class="mag-s"/><path d="M0 -8 A8 8 0 0 1 0 8 Z" class="mag-n"/><text class="m-mag" x="3.8" y="2">N</text><text class="m-mag" x="-3.8" y="2">S</text></g></g>
    <text class="m-cur" id="m-cur" x="0" y="-40"></text>`;
}

// ---------- page ----------
const state = { t: 0.2, exp: 0, battery: true, low: false, paused: false, temp: 25, part: null, trace: [], base: 0, tS: 0 };
const START = 10 * 3600 + 9 * 60 + 30;   // the hands start at 10:09:30

function init() {
  const stage = $('q-stage');
  stage.setAttribute('viewBox', '-98 -60 196 120');
  stage.innerHTML = stagePlan();
  // wide screens: names on leaders; narrow screens: numbered dots, matching the numbered part buttons
  $('tags').innerHTML = LABELS.map(([id, at, to], i) => {
    const right = to[0] > 0;
    return `<g class="tag" data-tag="${id}"><path class="leader" d="M${f(at[0])} ${f(at[1])} L${to[0]} ${to[1]}"/><circle class="leader-dot" cx="${f(at[0])}" cy="${f(at[1])}" r=".7"/><text class="name" x="${to[0] + (right ? 1 : -1)}" y="${to[1] + 1.2}" text-anchor="${right ? 'start' : 'end'}">${PARTS[id].name}</text>
      <g class="num" transform="translate(${f(at[0])} ${f(at[1])})"><circle r="3.6"/><text y="1.5">${i + 1}</text></g></g>`;
  }).join('');
  const narrow = matchMedia('(max-width: 560px)');
  const fit = () => { stage.setAttribute('viewBox', narrow.matches ? '-58 -58 116 116' : '-98 -60 196 120'); stage.classList.toggle('narrow', narrow.matches); };
  narrow.addEventListener('change', fit); fit();
  $('q-chain').innerHTML = chainMarkup();
  $('q-fork').innerHTML = forkMarkup();
  $('q-motor').innerHTML = motorMarkup();
  dialInit();

  stage.addEventListener('click', (e) => { const g = e.target.closest('[data-part],[data-tag]'); if (g) pick(g.dataset.part || g.dataset.tag); });
  const num = Object.fromEntries(LABELS.map(([id], i) => [id, i + 1]));
  $('q-parts').innerHTML = Object.entries(PARTS).sort(([a], [b]) => (num[a] ?? 99) - (num[b] ?? 99)).map(([id, p]) => `<li><button type="button" data-pick="${id}">${num[id] ? `<b>${num[id]}</b>` : ''}${p.name}</button></li>`).join('');
  $('q-parts').addEventListener('click', (e) => { const b = e.target.closest('[data-pick]'); if (b) pick(b.dataset.pick); });

  $('q-slow').addEventListener('input', (e) => { state.exp = +e.target.value; state.trace = []; slowNote(); });
  $('q-temp').addEventListener('input', (e) => { state.temp = +e.target.value; tempNote(); });
  $('q-pause').addEventListener('click', () => { state.paused = !state.paused; $('q-pause').setAttribute('aria-pressed', state.paused); $('q-pause').textContent = state.paused ? 'Play' : 'Pause'; });
  $('q-battery').addEventListener('click', () => { state.battery = !state.battery; $('q-battery').setAttribute('aria-pressed', !state.battery); $('q-battery').textContent = state.battery ? 'Take out the battery' : 'Put the battery back'; status(); });
  $('q-low').addEventListener('click', () => {
    // settle the seconds owed so far, then restart the pulse clock on a whole second: the hands never step back
    state.base += Math.floor(state.t - state.tS); state.tS = Math.floor(state.t);
    state.low = !state.low; $('q-low').setAttribute('aria-pressed', state.low); status(); });
  slowNote(); tempNote(); status(); pick('crystal', false);
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!state.paused && state.battery) state.t += dt * 2 ** -state.exp * (1 + Q.ppmAt(state.temp) * 1e-6);
    draw(dt);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  window.quartz = { state, Q };
}

function pick(id, scroll = true) {
  state.part = id;
  for (const g of document.querySelectorAll('#q-stage [data-part]')) {
    g.classList.toggle('hot', g.dataset.part === id);
    g.classList.toggle('dim', g.dataset.part !== id && g.dataset.part !== 'plate');
  }
  for (const g of document.querySelectorAll('#q-stage [data-tag]')) g.classList.toggle('hot', g.dataset.tag === id);
  for (const b of document.querySelectorAll('[data-pick]')) b.setAttribute('aria-pressed', String(b.dataset.pick === id));
  $('q-part-name').textContent = PARTS[id].name;
  $('q-part-text').innerHTML = PARTS[id].text;
  if (scroll && matchMedia('(max-width: 960px)').matches) $('q-part').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function slowNote() {
  const e = state.exp, n = 2 ** e;
  $('q-slow-out').textContent = e === 0 ? 'Real time' : `${n.toLocaleString('en-US')} times slower`;
  $('q-slow-note').textContent = NOTES.slow(e);
}
function tempChart(T) {
  const X = (t) => 10 + ((t + 10) / 60) * 200, Y = (ppm) => 8 - ppm * 1.2;   // 0 ppm at the top, −45 at the bottom
  let d = '';
  for (let t = -10; t <= 50; t += 1) d += `${t === -10 ? 'M' : 'L'}${f(X(t))} ${f(Y(Q.ppmAt(t)))}`;
  const ticks = [-10, 0, 10, 20, 30, 40, 50].map((t) => `<text x="${f(X(t))}" y="68">${t}°</text>`).join('');
  $('q-tchart').innerHTML = `<line class="t-axis" x1="10" x2="210" y1="8" y2="8"/><path class="t-curve" d="${d}"/>${ticks}
    <text class="t-lab" x="12" y="5">0 ppm</text>
    <circle class="t-dot" cx="${f(X(T))}" cy="${f(Y(Q.ppmAt(T)))}" r="3"/>`;
}
function tempNote() {
  const ppm = Q.ppmAt(state.temp), spd = Q.secondsPerDay(ppm);
  tempChart(state.temp);
  $('q-temp-out').textContent = `${state.temp} °C`;
  $('q-temp-note').textContent = NOTES.temp(state.temp, ppm, spd);
}
function status() {
  $('q-status').textContent = !state.battery ? 'STOPPED' : state.low ? 'LOW BATTERY' : 'RUNNING';
  $('q-status').dataset.state = !state.battery ? 'stopped' : state.low ? 'rundown' : 'running';
  $('q-status-note').textContent = NOTES.status(state);
}

// ---------- dial ----------
function dialInit() {
  let marks = '';
  for (let i = 0; i < 60; i++) marks += `<line class="${i % 5 ? 'mn' : 'hr'}" x1="0" y1="${i % 5 ? -42 : -40}" x2="0" y2="-45" transform="rotate(${i * 6})"/>`;
  $('q-dial').innerHTML = `<circle class="dial-face" r="47"/>${marks}
    <line class="hand h" id="h-hr" x1="0" y1="5" x2="0" y2="-24"/><line class="hand m" id="h-min" x1="0" y1="6" x2="0" y2="-36"/>
    <line class="hand s" id="h-sec" x1="0" y1="9" x2="0" y2="-40"/><circle class="hand-cap" r="2.2"/>`;
}

// ---------- per frame ----------
function draw() {
  const t = state.t, low = state.low, scale = 2 ** -state.exp, tr = t - state.tS;
  const n = state.base + Q.pulsesBy(tr, low);
  const steps = START + n;
  const hands = Q.hands(steps);
  // the pulse is lengthened on screen so it can be seen in real time
  const shown = Math.max(Q.PULSE_MS / 1000, 0.09 * scale);
  const turns = state.base / 2 + Q.rotorTurns(tr, low, shown);
  const pulsing = state.battery && Q.inPulse(tr, low, shown);
  const pol = Q.polarity(n);

  $('h-sec').setAttribute('transform', `rotate(${hands.sec})`);
  $('h-min').setAttribute('transform', `rotate(${f(hands.min)})`);
  $('h-hr').setAttribute('transform', `rotate(${f(hands.hr)})`);

  // gear train: rotor turns -> seconds wheel 30x slower, opposite ways at each mesh
  // seen from the back, so the train turns the other way from the hands; the stator's gaps park the magnet a little off square (15° here, by eye), which sets its direction
  const rotorDeg = -turns * 360 + 75;
  $('rotor').setAttribute('transform', `rotate(${f(rotorDeg)})`);
  $('m-rotor').setAttribute('transform', `rotate(${f(rotorDeg)})`);
  const fifthDeg = turns * 360 / (Q.TRAIN.fifthWheel / Q.TRAIN.rotorPinion);
  const secDeg = -(turns * 360 / Q.RATIO.rotorToSeconds + (START % 60) * 6);
  const thirdDeg = -secDeg / (Q.TRAIN.thirdWheel / Q.TRAIN.secondsPinion);
  const centreDeg = secDeg / Q.RATIO.secondsToMinutes;
  $('g-fifth').setAttribute('transform', `rotate(${f(fifthDeg)})`);
  $('g-seconds').setAttribute('transform', `rotate(${f(secDeg)})`);
  $('g-third').setAttribute('transform', `rotate(${f(thirdDeg)})`);
  $('g-centre').setAttribute('transform', `rotate(${f(centreDeg)})`);

  // coil and poles
  const pl = pulsing ? (pol > 0 ? 'S' : 'N') : '', pr = pulsing ? (pol > 0 ? 'N' : 'S') : '';
  $('coil-glow').classList.toggle('on', pulsing); $('m-glow').classList.toggle('on', pulsing);
  $('pole-l').textContent = pl; $('pole-r').textContent = pr; $('m-pole-l').textContent = pl; $('m-pole-r').textContent = pr;
  $('m-cur').textContent = pulsing ? (pol > 0 ? 'current →' : '← current') : 'no current';

  // the counter
  const cyc = Q.cycles(t);
  const bits = Q.dividerBits(cyc % Q.F);
  for (let k = 1; k <= Q.STAGES; k++) {
    const lamp = $(`lamp-${k}`), fast = Q.stageHz(k) * scale > 12;
    lamp.classList.toggle('blur', state.battery && fast);
    lamp.classList.toggle('on', state.battery && !fast && bits[k - 1] === 1);
  }
  $('q-count').textContent = `${(cyc % Q.F).toLocaleString('en-US')} of 32,768`;
  // the fork: its tines swing once per crystal cycle
  const fast = Q.F * scale > 12;
  const phase = (t * Q.F) % 1, amp = state.battery ? 1.6 : 0;
  const x = fast ? 0 : amp * Math.sin(phase * 2 * Math.PI);
  $('tine-l').setAttribute('transform', `translate(${f(-x)} 0)`);
  $('tine-r').setAttribute('transform', `translate(${f(x)} 0)`);
  $('fork').classList.toggle('blur', state.battery && fast);

  // the pulse trace: the last few seconds of watch time
  const svg = $('q-trace'), span = 4;
  let d = 'M0 20';
  const t0 = tr - span;
  for (let s = Math.max(1, Math.ceil(t0)); s <= tr; s++) {
    for (const ts of low ? (s % 2 === 0 ? [s, s + Q.LOW_GAP] : []) : [s]) {
      if (ts > tr || ts < t0) continue;
      const xx = ((ts - t0) / span) * 200, p = Q.polarity(state.base + Q.pulsesBy(ts + 1e-9, low));
      d += ` L${f(xx)} 20 L${f(xx)} ${20 - p * 14} L${f(xx + 3)} ${20 - p * 14} L${f(xx + 3)} 20`;
    }
  }
  d += ' L200 20';
  svg.querySelector('path').setAttribute('d', d);
}

init();
