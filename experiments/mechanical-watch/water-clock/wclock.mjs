// The water-and-sand page: an outflow vessel of any taper, a constant-head inflow clock, an hourglass and Su Song's wheel.
import * as F from './flow.mjs';
import { NOTES } from './wcontent.mjs';

const $ = (id) => document.getElementById(id);
const f = (n, d = 2) => +n.toFixed(d);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const RUN = 24;                         // seconds on screen for the 12-hour outflow and inflow runs
const state = { paused: reduced, k: 0, t1: 0, t2: 0, head: true, D: 4, t3: 0, t4: 0 };

// ---------- 1. outflow ----------
const V = { x: 0, top: 10, bottom: 150, rTop: 52 };
function profile(k) {
  // radius at height y above the bottom (0…1): rTop · y^k, with a flat floor so the vessel has a base
  const pts = [];
  for (let i = 0; i <= 40; i++) { const y = i / 40; pts.push([V.rTop * Math.max(0.12, y ** k), V.bottom - y * (V.bottom - V.top)]); }
  return pts;
}
function vessel() {
  const k = state.k, pts = profile(k), T = 12, t = (state.t1 / RUN) * T, h = F.level(t, T, k);
  const right = pts.map(([r, y]) => `${f(V.x + r)} ${f(y)}`), left = pts.map(([r, y]) => `${f(V.x - r)} ${f(y)}`).reverse();
  const water = pts.filter((_, i) => i / 40 <= h + 1e-9);
  const hy = V.bottom - h * (V.bottom - V.top), hr = V.rTop * Math.max(0.12, h ** k);
  const wpath = h > 0.001 ? `M${water.map(([r, y]) => `${f(V.x + r)} ${f(y)}`).join(' L')} L${f(V.x + hr)} ${f(hy)} L${f(V.x - hr)} ${f(hy)} L${water.slice().reverse().map(([r, y]) => `${f(V.x - r)} ${f(y)}`).join(' L')} Z` : '';
  const mk = F.marks(12, k).map((m, i) => {
    const y = V.bottom - m * (V.bottom - V.top), r = V.rTop * Math.max(0.12, m ** k);
    const gapAbove = i > 0 ? (F.marks(12, k)[i - 1] - m) * (V.bottom - V.top) : 99;
    return i === 0 || i === 12 ? '' : gapAbove < 7 && i % 3 ? `<line class="v-mark" x1="${f(V.x + r - 7)}" x2="${f(V.x + r)}" y1="${f(y)}" y2="${f(y)}"/>` : `<line class="v-mark" x1="${f(V.x + r - 7)}" x2="${f(V.x + r)}" y1="${f(y)}" y2="${f(y)}"/><text class="v-num" x="${f(V.x + r + 4)}" y="${f(y + 3)}">${i}</text>`;
  }).join('');
  const flowing = h > 0.001;
  $('w-vessel').innerHTML = `<path class="v-water" d="${wpath}"/><path class="v-wall" d="M${right.join(' L')} M${left.join(' L')} M${f(V.x - V.rTop * 0.12)} ${V.bottom} L${f(V.x + V.rTop * 0.12)} ${V.bottom}"/>
    ${mk}${flowing ? `<path class="v-stream" d="M${V.x} ${V.bottom} Q${V.x + 2} ${V.bottom + 10} ${V.x + 3} ${V.bottom + 22}"/>` : ''}
    <text class="v-cap" x="${V.x}" y="${V.bottom + 34}">${flowing ? `hour ${Math.min(12, Math.floor(t) + 1)} of 12` : 'empty'}</text>`;
  // level against time, with the even line for comparison
  const X = (tt) => 30 + (tt / 12) * 280, Y = (hh) => 100 - hh * 86;
  let d = '';
  for (let i = 0; i <= 120; i++) { const tt = (i / 120) * 12; d += `${i ? 'L' : 'M'}${f(X(tt))} ${f(Y(F.level(tt, 12, k)))}`; }
  $('w-lchart').innerHTML = `<line class="c-axis" x1="30" x2="310" y1="100" y2="100"/><line class="c-axis" x1="30" x2="30" y1="10" y2="100"/>
    <path class="c-even" d="M${X(0)} ${Y(1)} L${X(12)} ${Y(0)}"/><path class="c-curve" d="${d}"/>
    <circle class="c-dot" cx="${f(X(Math.min(12, t)))}" cy="${f(Y(h))}" r="4"/>
    ${[0, 3, 6, 9, 12].map((v) => `<text x="${X(v)}" y="112">${v} h</text>`).join('')}<text class="c-left" x="150" y="18">water level</text>`;
  $('w-k-out').textContent = NOTES.kName(k);
  $('w-k-note').textContent = NOTES.outflow(k, F.marks(12, k));
}

// ---------- 2. inflow ----------
function inflow() {
  const T = 12, t = (state.t2 / RUN) * T, lv = F.inflowLevel(t, T, state.head);
  const supply = state.head ? 1 : 1 - F.inflowLevel(t, T, false);
  const fy = 150 - lv * 110;
  $('w-inflow').innerHTML = `
    <rect class="v-wall-r" x="-110" y="10" width="64" height="56" rx="3"/>
    <rect class="v-water" x="-109" y="${f(66 - 54 * Math.max(0.03, supply) * (state.head ? 0.85 : 1))}" width="62" height="${f(54 * Math.max(0.03, supply) * (state.head ? 0.85 : 1))}"/>
    ${state.head ? '<path class="v-stream" d="M-110 20 Q-118 28 -120 60"/><text class="v-small" x="-112" y="78">overflow</text><path class="v-stream" d="M-80 0 V12"/><text class="v-small" x="-80" y="-4">supply</text>' : ''}
    <path class="v-pipe" d="M-46 60 H-20"/>${lv < 1 ? '<path class="v-stream" d="M-20 60 Q-12 64 -10 150"/>' : ''}
    <rect class="v-wall-r" x="-30" y="40" width="70" height="112" rx="3"/>
    <rect class="v-water" x="-29" y="${f(fy)}" width="68" height="${f(151 - fy)}"/>
    <rect class="v-float" x="-4" y="${f(fy - 6)}" width="22" height="6" rx="2"/>
    <line class="v-scale" x1="60" y1="40" x2="60" y2="150"/>${Array.from({ length: 13 }, (_, i) => `<line class="v-mark" x1="56" x2="64" y1="${f(150 - (i / 12) * 110)}" y2="${f(150 - (i / 12) * 110)}"/>${i % 3 === 0 ? `<text class="v-num" x="70" y="${f(150 - (i / 12) * 110 + 3)}">${i}</text>` : ''}`).join('')}
    <path class="v-pointer" d="M18 ${f(fy - 3)} H56"/>`;
  const X = (tt) => 30 + (tt / 12) * 280, Y = (v) => 100 - v * 86;
  const line = (ch) => { let d = ''; for (let i = 0; i <= 60; i++) { const tt = (i / 60) * 12; d += `${i ? 'L' : 'M'}${f(X(tt))} ${f(Y(F.inflowLevel(tt, 12, ch)))}`; } return d; };
  $('w-ichart').innerHTML = `<line class="c-axis" x1="30" x2="310" y1="100" y2="100"/><line class="c-axis" x1="30" x2="30" y1="10" y2="100"/>
    <path class="c-curve${state.head ? '' : ' faint'}" d="${line(true)}"/><path class="c-curve alt${state.head ? ' faint' : ''}" d="${line(false)}"/>
    <circle class="c-dot" cx="${f(X(Math.min(12, t)))}" cy="${f(Y(lv))}" r="4"/>
    ${[0, 3, 6, 9, 12].map((v) => `<text x="${X(v)}" y="112">${v} h</text>`).join('')}<text class="c-left" x="34" y="18">float height</text>`;
  $('w-head').setAttribute('aria-pressed', String(state.head));
  $('w-head').textContent = state.head ? 'Overflow on' : 'Overflow off';
  $('w-in-note').textContent = NOTES.inflow(state.head);
}

// ---------- 3. hourglass ----------
const GRAIN = 0.2;
function glass() {
  const T = F.sandRunTime(state.D, GRAIN), shownS = 20;          // the run is shown in 20 s whatever its length
  const t = (state.t3 / shownS) * T, left = Math.min(1, F.sandLeft(t, T));
  const neck = 2 + state.D * 0.9;
  // top bulb: sand surface falls as a cone empties; drawn simply as a level in a funnel
  const topY = 82 - 62 * Math.sqrt(left), botY = 162 - 62 * Math.sqrt(1 - left);
  $('w-glass').innerHTML = `
    <defs><clipPath id="g-top"><path d="M-50 18 L50 18 L50 30 Q50 72 ${neck} 90 L${-neck} 90 Q-50 72 -50 30 Z"/></clipPath>
    <clipPath id="g-bot"><path d="M${-neck} 90 L${neck} 90 Q50 108 50 150 L50 162 L-50 162 L-50 150 Q-50 108 ${-neck} 90 Z"/></clipPath></defs>
    <rect class="h-frame" x="-62" y="8" width="124" height="10" rx="2"/><rect class="h-frame" x="-62" y="162" width="124" height="10" rx="2"/>
    <rect class="h-sand" x="-50" y="${f(topY + 8)}" width="100" height="90" clip-path="url(#g-top)"/>
    ${left > 0 ? `<rect class="h-sand" x="${f(-neck * 0.45)}" y="88" width="${f(neck * 0.9)}" height="${f(botY - 86)}"/>` : ''}
    <path class="h-sand" d="M-50 162 L-50 ${f(botY + 18)} Q0 ${f(botY - 10)} 50 ${f(botY + 18)} L50 162 Z" clip-path="url(#g-bot)"/>
    <path class="h-wall" d="M-50 18 L-50 30 Q-50 72 ${-neck} 90 Q-50 108 -50 150 L-50 162 M50 18 L50 30 Q50 72 ${neck} 90 Q50 108 50 150 L50 162"/>`;
  $('w-d-out').textContent = `${state.D.toFixed(1)} mm`;
  $('w-run').textContent = NOTES.runTime(T);
  const X = (u) => 30 + u * 280, Y = (v) => 100 - v * 86;
  let water = '';
  for (let i = 0; i <= 60; i++) { const u = i / 60; water += `${i ? 'L' : 'M'}${f(X(u))} ${f(Y(F.level(u, 1, 0)))}`; }
  $('w-hchart').innerHTML = `<line class="c-axis" x1="30" x2="310" y1="100" y2="100"/><line class="c-axis" x1="30" x2="30" y1="10" y2="100"/>
    <path class="c-curve" d="M${X(0)} ${Y(1)} L${X(1)} ${Y(0)}"/><path class="c-curve alt" d="${water}"/>
    <circle class="c-dot" cx="${f(X(Math.min(1, t / T)))}" cy="${f(Y(left))}" r="4"/>
    <text x="${X(0)}" y="112">start</text><text x="${X(1)}" y="112">empty</text>
    <text class="c-left" x="${X(0.42)}" y="${Y(0.62)}">sand</text><text class="c-left alt-t" x="${X(0.12)}" y="${Y(0.3)}">water, straight-sided</text>`;
}

// ---------- 4. Su Song ----------
function wheel() {
  const w = F.wheel(state.t4), N = F.WHEEL.buckets, R = 70;
  let spokes = '';
  for (let i = 0; i < N; i++) {
    const a = (i * 360) / N, x = Math.cos(a * Math.PI / 180) * R, y = Math.sin(a * Math.PI / 180) * R;
    const world = ((((a + w.angle + 40) % 360) + 540) % 360) - 180;   // the scoop under the spout is drawn on its own
    if (!w.stepping && Math.abs(world) < 3) continue;
    spokes += `<line class="s-spoke" x1="0" y1="0" x2="${f(x)}" y2="${f(y)}"/><g transform="translate(${f(x)} ${f(y)}) rotate(${f(-w.angle)})"><rect class="s-bucket" x="-5" y="-4" width="10" height="8" rx="1.5"/></g>`;
  }
  // the bucket being filled sits at the top of the working side, at about one o'clock
  const fillH = Math.max(0, Math.min(1, w.fill)) * 7;
  const tip = w.fill > 0.92 || w.stepping;
  $('w-wheel').innerHTML = `
    <g transform="rotate(${f(w.angle)})">${spokes}<circle class="s-hub" r="6"/></g>
    <circle class="s-rim" r="${R}"/>
    <path class="v-stream" d="M44 -110 Q48 -92 50 -64"/><rect class="v-wall-r" x="24" y="-124" width="40" height="14" rx="2"/>
    <g transform="translate(55 -48)"><rect class="s-bucket hot" x="-6" y="-5" width="12" height="9" rx="1.5"/><rect class="v-water" x="-5" y="${f(3 - fillH)}" width="10" height="${f(fillH)}"/></g>
    <g transform="rotate(${tip ? 6 : 0} 92 -40)"><line class="s-yard" x1="62" y1="-40" x2="122" y2="-40"/><rect class="s-weight" x="116" y="-36" width="10" height="12"/><circle class="s-pivot" cx="92" cy="-40" r="2.4"/></g>
    <path class="s-lock${w.stepping ? ' open' : ''}" d="M${f(Math.cos(-20 * Math.PI / 180) * (R + 10))} ${f(Math.sin(-20 * Math.PI / 180) * (R + 10))} l${w.stepping ? -2 : 0} ${w.stepping ? -10 : 0} l-10 6"/>
    <text class="v-small" x="96" y="-14">steelyard</text><text class="v-small" x="44" y="-130">constant-level tank</text>`;
  $('w-steps').textContent = NOTES.steps(w.steps, w.stepping);
}

// ---------- page ----------
function setPaused(p) {
  state.paused = p;
  $('w-pause').setAttribute('aria-pressed', String(p)); $('w-pause').textContent = p ? 'Play' : 'Pause';
  $('w-status').textContent = p ? 'PAUSED' : 'RUNNING'; $('w-status').dataset.state = p ? 'paused' : 'running';
}
function init() {
  $('w-k').addEventListener('input', (e) => { state.k = +e.target.value; state.t1 = 0; vessel(); });
  $('w-head').addEventListener('click', () => { state.head = !state.head; state.t2 = 0; inflow(); });
  $('w-d').addEventListener('input', (e) => { state.D = +e.target.value; state.t3 = 0; glass(); });
  $('w-pause').addEventListener('click', () => setPaused(!state.paused));
  for (const b of document.querySelectorAll('[data-restart]')) b.addEventListener('click', () => { state[b.dataset.restart] = 0; drawAll(); });
  setPaused(state.paused); drawAll();
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now;   // the first frame can stamp a time before `last`
    if (!state.paused) {
      state.t1 = Math.min(RUN + 3, state.t1 + dt); if (state.t1 >= RUN + 3) state.t1 = 0;
      state.t2 = Math.min(RUN + 3, state.t2 + dt); if (state.t2 >= RUN + 3) state.t2 = 0;
      state.t3 += dt; if (state.t3 > 23) state.t3 = 0;
      state.t4 += dt * 4;                      // Su Song's wheel runs four times fast
      drawAll();
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  window.water = { state, F, drawAll };
}
function drawAll() { vessel(); inflow(); glass(); wheel(); }
init();
