// The tuning-fork page: the fork and its coils, the index wheel close up, the dial, the hum, and the frequency ladder.
import * as K from './fork.mjs';
import { NOTES } from './fcontent.mjs';

const $ = (id) => document.getElementById(id);
const f = (n, d = 2) => +n.toFixed(d);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SLOW = [1, 1 / 36, 1 / 360, 1 / 1440];      // real time, then slower
const state = { paused: reduced, slow: 2, vib: 0, battery: true, amp: 1, audio: null };
const START = (10 * 3600 + 9 * 60 + 30) * K.F_FORK;   // the hands start at 10:09:30

// ---------- the fork ----------
function forkMarkup() {
  return `
  <defs><linearGradient id="f-steel" x1="0" x2="1"><stop offset="0" stop-color="#e8ebee"/><stop offset=".5" stop-color="#a7aeb6"/><stop offset="1" stop-color="#727a83"/></linearGradient></defs>
  <path class="f-base" d="M-14 128 h28 v26 h-28 Z"/>
  <text class="f-t" x="0" y="12">magnets</text>
  <g id="tine-l"><path class="f-tine" d="M-14 130 V20 h-9 V130 Z"/><g transform="translate(-18.5 30)"><rect class="f-mag" x="-9" y="-12" width="18" height="24" rx="3"/></g></g>
  <g id="tine-r"><path class="f-tine" d="M14 130 V20 h9 V130 Z"/><g transform="translate(18.5 30)"><rect class="f-mag" x="-9" y="-12" width="18" height="24" rx="3"/></g>
    <path class="f-finger" d="M23 10 h22 v4 h-22 Z"/><circle class="f-jewel" cx="45" cy="12" r="2.4"/></g>
  <path class="f-u" d="M-23 130 Q-23 150 0 150 Q23 150 23 130 L14 130 Q14 141 0 141 Q-14 141 -14 130 Z"/>
  <g class="f-coil"><rect x="-58" y="18" width="20" height="26" rx="4"/><text class="f-t" x="-48" y="56">coil</text></g>
  <g class="f-coil"><rect x="38" y="18" width="20" height="26" rx="4"/><text class="f-t" x="48" y="56">coil</text></g>
  <g id="f-glow"><rect class="f-glow" x="-58" y="18" width="20" height="26" rx="4"/><rect class="f-glow" x="38" y="18" width="20" height="26" rx="4"/></g>
  <rect class="f-cell" x="-62" y="160" width="40" height="16" rx="8"/><text class="f-t" x="-42" y="171" id="f-cell-t">1.3 V</text>
  <rect class="f-chip" x="20" y="160" width="36" height="16" rx="2"/><text class="f-t" x="38" y="171">transistor</text>`;
}
// the index wheel close up, with the finger coming in from the left and the pawl holding from the right
function wheelMarkup() {
  const R = 60, n = 60, pts = [];                   // only a sixtieth of the 300 teeth would fit, so the close-up shows 60 teeth at 5x
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * Math.PI, b = ((i + 0.75) / n) * 2 * Math.PI;
    pts.push(`${f(Math.cos(a) * (R - 5))},${f(Math.sin(a) * (R - 5))}`, `${f(Math.cos(b) * R)},${f(Math.sin(b) * R)}`);
  }
  return `<g id="iw"><polygon class="iw" points="${pts.join(' ')}"/><circle class="iw-hub" r="10"/><circle class="iw-pin" r="2.5"/></g>
    <g id="finger"><path class="f-finger" d="M-112 -45 L-46 -45 L-46 -41 L-112 -41 Z"/><circle class="f-jewel" cx="-45" cy="-43" r="4"/><text class="f-t" x="-110" y="-74">index finger</text><text class="f-t" x="-110" y="-64">(on a tine)</text></g>
    <g><path class="f-finger" d="M60 -72 L24 -60 L26 -56 L62 -68 Z"/><circle class="f-jewel" cx="25" cy="-58" r="4"/><text class="f-t" x="62" y="-78">pawl</text></g>`;
}

// ---------- the dial ----------
function dialMarkup() {
  let marks = '';
  for (let i = 0; i < 60; i++) marks += `<line class="${i % 5 ? 'mn' : 'hr'}" x1="0" y1="${i % 5 ? -42 : -40}" x2="0" y2="-45" transform="rotate(${i * 6})"/>`;
  return `<circle class="dial-face" r="47"/>${marks}<line class="hand h" id="h-hr" x1="0" y1="5" x2="0" y2="-24"/><line class="hand m" id="h-min" x1="0" y1="6" x2="0" y2="-36"/>
    <line class="hand s" id="h-sec" x1="0" y1="9" x2="0" y2="-40"/><circle class="hand-cap" r="2.2"/>`;
}

// ---------- the ladder ----------
function ladder() {
  const lo = -1, hi = 10, X = (hz) => 10 + ((K.decades(hz) - lo) / (hi - lo)) * 300;
  const ticks = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).map((e) => `<line class="l-tick" x1="${X(10 ** e)}" x2="${X(10 ** e)}" y1="62" y2="66"/>${e % 3 === 0 || e === -1 ? `<text x="${X(10 ** e)}" y="78" text-anchor="middle">${e === -1 ? '0.1' : e === 0 ? '1' : `10${'⁰¹²³⁴⁵⁶⁷⁸⁹'[e] ?? ''}`}</text>` : ''}`).join('');
  const rows = K.LADDER.map((r, i) => {
    const x = X(r.hz), y = { pendulum: 12, balance: 32, fork: 50, quartz: 32, caesium: 12 }[r.id], here = r.id === 'fork';
    const bar = r.hz2 ? `<rect class="l-band" x="${f(x)}" y="58" width="${f(X(r.hz2) - x)}" height="8"/>` : '';
    const anchor = x < 70 ? 'start' : x > 250 ? 'end' : 'middle';
    const label = r.href ? `<a href="${r.href}"><text class="l-name" x="${f(x)}" y="${y}" text-anchor="${anchor}">${r.name}</text></a>` : `<text class="l-name here" x="${f(x)}" y="${y}" text-anchor="${anchor}">${r.name}</text>`;
    return `${bar}<line class="l-stem${here ? ' here' : ''}" x1="${f(x)}" x2="${f(x)}" y1="${y + 4}" y2="62"/><circle class="l-dot${here ? ' here' : ''}" cx="${f(x)}" cy="62" r="${here ? 4.5 : 3.5}"/>${label}`;
  }).join('');
  $('f-ladder').innerHTML = `<line class="l-axis" x1="10" x2="310" y1="62" y2="62"/>${ticks}${rows}<text x="160" y="94" text-anchor="middle">vibrations a second (Hz), each step ten times the last</text>`;
}

// ---------- per frame ----------
function draw() {
  const v = state.vib, slowRate = SLOW[state.slow] * K.F_FORK, blur = slowRate > 30 && !state.paused;
  const x = blur ? 0 : K.tine(v, 2.2 * state.amp);
  $('tine-l').setAttribute('transform', `translate(${f(-x)} 0)`);
  $('tine-r').setAttribute('transform', `translate(${f(x)} 0)`);
  $('f-svg').classList.toggle('blur', blur && state.amp > 0);
  // the coils get a pulse each cycle as the magnets pass (drawn on the outward half)
  $('f-glow').classList.toggle('on', state.battery && !blur && (v % 1) < 0.25);
  // close-up: 60 teeth drawn, so one tooth is 6°; the finger moves with the tine
  const teeth = K.indexTeeth(v), phase = v - Math.floor(v);
  // clockwise: the teeth at the upper left move up and to the right, the way the finger pushes them
  $('iw').setAttribute('transform', `rotate(${f((teeth % 60) * 6)})`);
  // the finger carries its tooth through the push (one drawn pitch, 6° at radius 60) and slides back over the next
  const p = state.amp > 0.5 ? (phase < 0.5 ? K.indexTeeth(phase) : 1 - K.indexTeeth(phase - 0.5)) : 0;
  const pitch = 60 * 6 * Math.PI / 180;
  $('finger').setAttribute('transform', `translate(${f(p * pitch * 0.707)} ${f(-p * pitch * 0.707)})`);
  const s = K.secondsHand(START + v);
  $('h-sec').setAttribute('transform', `rotate(${f(s)})`);
  const totalS = (START + v) / K.F_FORK;
  $('h-min').setAttribute('transform', `rotate(${f((totalS / 60) % 60 * 6)})`);
  $('h-hr').setAttribute('transform', `rotate(${f((totalS / 3600) % 12 * 30)})`);
  $('f-count').textContent = NOTES.count(Math.floor(v), SLOW[state.slow]);
}

function setPaused(p) {
  state.paused = p;
  if (p) hum(false);
  $('f-pause').setAttribute('aria-pressed', String(p)); $('f-pause').textContent = p ? 'Play' : 'Pause';
  status();
}
function status() {
  const word = state.paused ? 'PAUSED' : state.battery ? 'HUMMING' : state.amp > 0 ? 'RINGING DOWN' : 'STOPPED';
  $('f-status').textContent = word; $('f-status').dataset.state = state.paused ? 'paused' : state.battery ? 'running' : state.amp > 0 ? 'rundown' : 'stopped';
  $('f-status-note').textContent = NOTES.status(state.battery);
}
function hum(on) {
  if (on && !state.audio) {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.frequency.value = K.F_FORK; osc.type = 'sine'; gain.gain.value = 0.0001;
    osc.connect(gain).connect(ctx.destination); osc.start();
    gain.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + 0.15);
    state.audio = { ctx, osc, gain };
  } else if (!on && state.audio) {
    const { ctx, osc, gain } = state.audio;
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.1);
    setTimeout(() => { osc.stop(); ctx.close(); }, 150);
    state.audio = null;
  }
  $('f-hum').setAttribute('aria-pressed', String(!!state.audio)); $('f-hum').textContent = state.audio ? 'Stop the hum' : 'Hear the hum';
}

function init() {
  $('f-svg').innerHTML = forkMarkup();
  $('f-wheel').innerHTML = wheelMarkup();
  $('f-dial').innerHTML = dialMarkup();
  ladder();
  $('f-slow').addEventListener('input', (e) => { state.slow = +e.target.value; slowText(); });
  $('f-pause').addEventListener('click', () => setPaused(!state.paused));
  $('f-battery').addEventListener('click', () => {
    state.battery = !state.battery;
    $('f-battery').setAttribute('aria-pressed', String(!state.battery)); $('f-battery').textContent = state.battery ? 'Take out the battery' : 'Put the battery back';
    if (!state.battery) hum(false);
    $('f-hum').disabled = !state.battery;
    status();
  });
  $('f-hum').addEventListener('click', () => { if (state.battery) hum(!state.audio); });
  slowText(); setPaused(state.paused); draw();
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now;
    if (!state.paused) {
      // without the battery the fork rings down within a fraction of a second and the wheel stops
      state.amp = state.battery ? Math.min(1, state.amp + dt * 20) : state.amp * Math.exp(-dt * SLOW[state.slow] / 0.02);   // rings down within a few swings of watch time (set by eye)
      if (state.amp < 0.01) state.amp = 0;
      if (state.amp > 0.5) state.vib += dt * SLOW[state.slow] * K.F_FORK;   // a dying swing no longer pushes a tooth
      if (!state.battery) status();
    }
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  window.fork = { state, K, hum };
}
function slowText() {
  const s = SLOW[state.slow];
  $('f-slow-out').textContent = s === 1 ? 'Real time' : `${Math.round(1 / s).toLocaleString('en-US')}× slower`;
  $('f-slow-note').textContent = NOTES.slow(s);
}
init();
