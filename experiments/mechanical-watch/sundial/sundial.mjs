// The sundial page: a horizontal dial for a chosen place and date, the sun's path, and the gap to clock time.
import * as S from './sun.mjs';
import { PLACES, NOTES, hm, signed } from './scontent.mjs';

const $ = (id) => document.getElementById(id);
const f = (n, d = 2) => +n.toFixed(d);
const YEAR = 2026;
const today = new Date();
const state = {
  place: PLACES[0], doy: Math.min(S.daysIn(YEAR), S.doyOf(YEAR, today.getMonth(), today.getDate())), clock: 12 * 60,
  playing: false,
};

// everything about the chosen moment
function moment(clock = state.clock) {
  const p = state.place, dst = S.dstOn(p.dst, YEAR, state.doy);
  const g = S.gamma(state.doy, clock / 60 - (p.zone + dst), YEAR);   // γ wants UTC hours
  const eot = S.eqTime(g), decl = S.declination(g);
  const solar = S.solarMinutes(clock, eot, p.lon, p.zone + dst);
  const ha = S.hourAngle(solar);
  const sun = S.sunPosition(p.lat, decl, ha);
  return { dst, eot, decl, solar, ha, sun, gap: S.gap({ eot, lon: p.lon, zone: p.zone, dst }) };
}

// ---------- the dial ----------
function dial(mo) {
  const p = state.place, south = p.lat < 0, sgn = south ? -1 : 1, R = 88;
  const rot = (deg) => sgn * deg;                      // seen from above with the pole-ward direction at the top
  let lines = '';
  for (let h = 4; h <= 20; h++) {
    const ha = (h - 12) * 15;
    if (Math.abs(ha) > 120) continue;
    const a = rot(S.hourLine(p.lat, ha));
    const x = Math.sin(a * S.DEG), y = -Math.cos(a * S.DEG);
    lines += `<line class="d-hour${h === 12 ? ' noon' : ''}" x1="0" y1="0" x2="${f(x * R)}" y2="${f(y * R)}"/><text class="d-num" x="${f(x * (R + 9))}" y="${f(y * (R + 9) + 3)}">${h}</text>`;
    for (const q of [1, 2, 3]) {
      const aq = rot(S.hourLine(p.lat, ha + q * 3.75));
      if (h < 20 && Math.abs(ha + q * 3.75) <= 120) lines += `<line class="d-q" x1="${f(Math.sin(aq * S.DEG) * (R - 5))}" y1="${f(-Math.cos(aq * S.DEG) * (R - 5))}" x2="${f(Math.sin(aq * S.DEG) * R)}" y2="${f(-Math.cos(aq * S.DEG) * R)}"/>`;
    }
  }
  const up = mo.sun.alt > 0;
  const sa = rot(S.hourLine(p.lat, mo.ha));
  const len = up ? Math.min(R - 2, 22 + 30 / Math.max(0.15, Math.tan(mo.sun.alt * S.DEG))) : 0;
  const shadow = up && Math.abs(mo.ha) < 180 ? `<path class="d-shadow" d="M0 0 L${f(Math.sin((sa - 2.2) * S.DEG) * len)} ${f(-Math.cos((sa - 2.2) * S.DEG) * len)} L${f(Math.sin((sa + 2.2) * S.DEG) * len)} ${f(-Math.cos((sa + 2.2) * S.DEG) * len)} Z"/>` : '';
  $('s-dial').innerHTML = `<circle class="d-plate" r="${R + 16}"/><circle class="d-ring" r="${R}"/>${lines}${shadow}
    <path class="d-gnomon" d="M-2.2 0 L0 -58 L2.2 0 Z"/><circle class="d-root" r="2.6"/>
    <text class="d-compass" x="0" y="${-R - 22}">${south ? 'S' : 'N'}</text><text class="d-compass" x="0" y="${R + 30}">${south ? 'N' : 'S'}</text>
    <text class="d-compass" x="${sgn * (R + 26)}" y="4">E</text><text class="d-compass" x="${-sgn * (R + 26)}" y="4">W</text>`;
  // side view: the gnomon stands at the latitude
  const L = Math.abs(p.lat), gx = 84 * Math.cos(L * S.DEG), gy = 84 * Math.sin(L * S.DEG);
  $('s-side').innerHTML = `<line class="d-base" x1="6" y1="78" x2="154" y2="78"/><path class="d-gnomon" d="M20 78 L${f(20 + gx)} ${f(78 - gy)} L${f(20 + gx)} 78 Z"/>
    <path class="d-axis" d="M20 78 L${f(20 + 1.5 * gx)} ${f(78 - 1.5 * gy)}"/>
    <path class="d-arc" d="M52 78 A32 32 0 0 0 ${f(20 + 32 * Math.cos(L * S.DEG))} ${f(78 - 32 * Math.sin(L * S.DEG))}"/>
    <text x="${f(20 + 44 * Math.cos(L * S.DEG / 2))}" y="${f(78 - 44 * Math.sin(L * S.DEG / 2) + 3)}" class="d-lab d-halo">${L.toFixed(1)}°</text><text x="${f(20 + 1.5 * gx - 2)}" y="${f(78 - 1.5 * gy - 4)}" class="d-lab d-end">to the pole</text>`;
}

// ---------- the sun's path across the sky ----------
// south of the equator the chart faces north: the sun still rises on the left (east) and sets on the right (west)
const show = (az) => (state.place.lat < 0 ? (540 - az) % 360 : az);
function sky(mo) {
  const X = (az) => 10 + (az / 360) * 300, Y = (alt) => 92 - alt * 0.9;
  let d = '', pen = false;
  for (let c = 0; c <= 1440; c += 10) {
    const s = moment(c).sun, x = X(show(s.az));
    if (s.alt > -2) { d += `${pen ? 'L' : 'M'}${f(x)} ${f(Y(s.alt))}`; pen = true; } else pen = false;
  }
  const labels = state.place.lat < 0 ? ['S', 'E', 'N', 'W', 'S'] : ['N', 'E', 'S', 'W', 'N'];
  $('s-sky').innerHTML = `${[30, 60].map((a) => `<line class="c-grid" x1="10" x2="310" y1="${Y(a)}" y2="${Y(a)}"/><text class="c-left" x="12" y="${Y(a) - 2}">${a}°</text>`).join('')}<rect class="k-ground" x="10" y="92" width="300" height="10"/><line class="k-hor" x1="10" x2="310" y1="92" y2="92"/>
    <path class="k-path" d="${d}"/>${labels.map((l, i) => `<text x="${10 + i * 75}" y="112">${l}</text>`).join('')}
    ${mo.sun.alt > 0 ? `<circle class="k-sun" cx="${f(X(show(mo.sun.az)))}" cy="${f(Y(mo.sun.alt))}" r="6"/>` : ''}
    <text x="312" y="14" class="k-end">${mo.sun.alt > 0 ? `altitude ${mo.sun.alt.toFixed(0)}°` : 'below the horizon'}</text>`;
}

// ---------- the equation of time through the year ----------
function eotChart() {
  const n = S.daysIn(YEAR), X = (doy) => 24 + ((doy - 1) / (n - 1)) * 290, Y = (e) => 60 - e * 2.6;
  let d = '';
  for (let doy = 1; doy <= n; doy += 2) d += `${doy === 1 ? 'M' : 'L'}${f(X(doy))} ${f(Y(S.eqTime(S.gamma(doy, 12, YEAR))))}`;
  const months = 'JFMAMJJASOND'.split('').map((c, i) => `<text x="${f(X(S.doyOf(YEAR, i, 15)))}" y="112">${c}</text>`).join('');
  const e = S.eqTime(S.gamma(state.doy, 12, YEAR));
  $('s-eot').innerHTML = `<line class="c-axis" x1="24" x2="314" y1="60" y2="60"/>
    ${[-15, -10, -5, 5, 10, 15].map((v) => `<line class="c-grid" x1="24" x2="314" y1="${Y(v)}" y2="${Y(v)}"/><text class="c-y" x="20" y="${Y(v) + 3}">${v > 0 ? '+' : '−'}${Math.abs(v)}</text>`).join('')}
    <path class="c-curve" d="${d}"/>${months}<text class="c-y" x="20" y="63">0</text>
    <text x="30" y="10" class="c-left">sun ahead of the clock’s average sun (min)</text>
    <circle class="c-dot" cx="${f(X(state.doy))}" cy="${f(Y(e))}" r="4"/>`;
}

// ---------- readouts ----------
function render() {
  const mo = moment(), p = state.place;
  dial(mo); sky(mo); eotChart();
  const date = S.dateOf(YEAR, state.doy).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  $('s-date-out').textContent = date;
  $('s-time-out').textContent = hm(state.clock);
  $('s-clock').textContent = hm(state.clock);
  $('s-sun').textContent = mo.sun.alt > 0 ? hm(mo.solar) : '—';
  $('s-total').textContent = NOTES.total(mo.gap, mo.sun.alt > 0);
  $('s-g-eot').textContent = signed(mo.gap.eot); $('s-g-lon').textContent = signed(mo.gap.longitude); $('s-g-dst').textContent = signed(mo.gap.dst);
  $('s-n-eot').textContent = NOTES.eot(mo.eot); $('s-n-lon').textContent = NOTES.longitude(p.lon, p.zone, mo.gap.longitude); $('s-n-dst').textContent = NOTES.dst(mo.dst);
  $('s-place-note').textContent = p.note;
  $('s-night').textContent = mo.sun.alt > 0 ? '' : NOTES.night;
  $('s-noon').textContent = hm(12 * 60 + mo.gap.total);
  for (const b of document.querySelectorAll('[data-place]')) b.setAttribute('aria-pressed', String(b.dataset.place === p.id));
  $('s-date').value = state.doy; $('s-time').value = state.clock;
}

function init() {
  $('s-places').innerHTML = PLACES.map((p) => `<button type="button" data-place="${p.id}" aria-pressed="false">${p.name}</button>`).join('');
  $('s-places').addEventListener('click', (e) => { const b = e.target.closest('[data-place]'); if (b) { state.place = PLACES.find((p) => p.id === b.dataset.place); render(); } });
  $('s-date').max = S.daysIn(YEAR);
  $('s-date').addEventListener('input', (e) => { state.doy = +e.target.value; render(); });
  $('s-time').addEventListener('input', (e) => { state.clock = +e.target.value; render(); });
  $('s-play').addEventListener('click', () => setPlaying(!state.playing));
  setPlaying(false); render();
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now;
    if (state.playing) { state.clock = (state.clock + dt * 60) % 1440; render(); }   // an hour a second
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  window.sundial = { state, S, moment, render, PLACES };
}
function setPlaying(p) {
  state.playing = p;   // never starts on its own, so reduced motion is respected
  $('s-play').setAttribute('aria-pressed', String(state.playing));
  $('s-play').textContent = state.playing ? 'Stop' : 'Run the day';
}
init();
