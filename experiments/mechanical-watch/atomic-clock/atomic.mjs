// Atomic time from the atom to the wrist: a caesium resonance that steers quartz, the WWVB time code, and GPS ranging.
// Pure functions, so the page and the tests agree.

// ---------- 1. the caesium clock ----------
export const F_CS = 9_192_631_770;            // Hz, exact by definition of the second
export const F_XO = 5_000_000;                 // a 5 MHz quartz oscillator, multiplied up to the caesium frequency

// Two ways to watch the atoms. T is the free time between the two microwave pulses; tau the time in each.
export const MODES = {
  beam: { name: 'Beam', T: 0.005, tau: 0.00006, spread: true },      // a thermal beam: atoms at about 100 m/s; NIST gives ~100 Hz for beam standards
  fountain: { name: 'Fountain', T: 0.5, tau: 0.01 },   // tossed about a metre; NIST: ≈0.5 s between passes gives a 1 Hz line
};
// Ramsey's method: the chance an atom is flipped, against the detuning δ (Hz) of the microwaves.
// Fringes ½(1 + cos 2πδT) under a single-pulse envelope; the central fringe is 1/(2T) wide at half height.
function ramsey(delta, T, tau) {
  const x = Math.PI * delta * tau * 2;          // the envelope: a pulse of length tau, drawn as sinc²
  const env = x === 0 ? 1 : (Math.sin(x) / x) ** 2;
  return env * 0.5 * (1 + Math.cos(2 * Math.PI * delta * T));
}
// A beam's atoms come out of the oven at a spread of speeds, so their times between the arms differ and the
// outer fringes wash out, leaving the central one, the caesium line, standing tallest. A fountain tosses every
// atom the same way, so its fringes stay sharp. The spread (±40%, Gaussian weights) is set by eye.
const SPREAD = Array.from({ length: 21 }, (_, i) => { const u = (i - 10) / 10; return [1 + 0.4 * u, Math.exp(-((u / 0.5) ** 2) / 2)]; });
const SPREAD_SUM = SPREAD.reduce((s, [, w]) => s + w, 0);
export function flipped(delta, M) {
  if (!M.spread) return ramsey(delta, M.T, M.tau);
  let p = 0;
  for (const [k, w] of SPREAD) p += w * ramsey(delta, M.T * k, M.tau * k);
  return p / SPREAD_SUM;
}
export const linewidth = ({ T }) => 1 / (2 * T);

// The servo: probe either side of the line at ±half its width; more flips on the high side means the
// oscillator is low, and the difference pushes it back. Returns the new detuning after one probe cycle.
export function servoStep(delta, mode, gain = 0.35) {
  const w = linewidth(mode), h = w / 2;
  const err = flipped(delta + h, mode) - flipped(delta - h, mode);    // > 0 when δ is below the line
  return delta + gain * err * w;
}
// fractional frequency and what it would do to a clock
export const fractional = (delta) => delta / F_CS;
export const secondsPerDay = (delta) => fractional(delta) * 86400;

// ---------- 2. the WWVB time code ----------
// One frame a minute, one bit a second, UTC. At the start of each second the carrier drops by 17 dB;
// how long it stays low says what the bit is.
export const LOW = { 0: 0.2, 1: 0.5, M: 0.8 };
export const MARKERS = [0, 9, 19, 29, 39, 49, 59];
// [second, field, weight] for the BCD fields
export const FIELDS = [
  [1, 'min', 40], [2, 'min', 20], [3, 'min', 10], [5, 'min', 8], [6, 'min', 4], [7, 'min', 2], [8, 'min', 1],
  [12, 'hour', 20], [13, 'hour', 10], [15, 'hour', 8], [16, 'hour', 4], [17, 'hour', 2], [18, 'hour', 1],
  [22, 'day', 200], [23, 'day', 100], [25, 'day', 80], [26, 'day', 40], [27, 'day', 20], [28, 'day', 10], [30, 'day', 8], [31, 'day', 4], [32, 'day', 2], [33, 'day', 1],
  [40, 'dut1', 0.8], [41, 'dut1', 0.4], [42, 'dut1', 0.2], [43, 'dut1', 0.1],
  [45, 'year', 80], [46, 'year', 40], [47, 'year', 20], [48, 'year', 10], [50, 'year', 8], [51, 'year', 4], [52, 'year', 2], [53, 'year', 1],
];
const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
export const dayOfYear = (d) => Math.floor((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86400000) + 1;

// US daylight saving: from the second Sunday in March to the first Sunday in November.
// WWVB reports it with two bits (NIST SP 250-67): bit 57 changes at 0000 UTC on the day of the change, bit 58 24 hours later.
// So 00 standard time, 10 DST begins today, 11 DST in effect, 01 DST ends today.
function nthSunday(y, m, n) { const first = new Date(Date.UTC(y, m, 1)).getUTCDay(); return 1 + ((7 - first) % 7) + 7 * (n - 1); }
export function isDstDate(y, m, d) {
  const t = Date.UTC(y, m, d);
  return t >= Date.UTC(y, 2, nthSunday(y, 2, 2)) && t < Date.UTC(y, 10, nthSunday(y, 10, 1));
}
export function dstBits(d) {
  const y = d.getUTCFullYear(), m = d.getUTCMonth(), day = d.getUTCDate();
  return [isDstDate(y, m, day) ? 1 : 0, isDstDate(y, m, day - 1) ? 1 : 0];   // Date.UTC handles day 0
}

// the frame broadcast during the minute that starts at `d` (seconds ignored). dut1 in seconds, −0.9…+0.9.
export function wwvbFrame(d, { dut1 = 0, leapSecond = 0 } = {}) {
  const v = { min: d.getUTCMinutes(), hour: d.getUTCHours(), day: dayOfYear(d), year: d.getUTCFullYear() % 100, dut1: Math.round(Math.abs(dut1) * 10) / 10 };
  const bits = Array(60).fill(0);
  for (const s of MARKERS) bits[s] = 'M';
  for (const name of ['min', 'hour', 'day', 'year', 'dut1']) {
    let rest = v[name];
    for (const [s, field, w] of FIELDS.filter((f) => f[1] === name)) {
      if (rest + 1e-9 >= w) { bits[s] = 1; rest = Math.round((rest - w) * 10) / 10; }
    }
  }
  // DUT1 sign: seconds 36 and 38 for +, 37 for −
  if (dut1 >= 0) { bits[36] = 1; bits[38] = 1; } else bits[37] = 1;
  bits[55] = isLeap(d.getUTCFullYear()) ? 1 : 0;
  bits[56] = leapSecond ? 1 : 0;
  [bits[57], bits[58]] = dstBits(d);
  return bits;
}

// what a receiver makes of a frame
export function decodeWWVB(bits) {
  for (const s of MARKERS) if (bits[s] !== 'M') return null;
  const v = { min: 0, hour: 0, day: 0, year: 0, dut1: 0 };
  for (const [s, field, w] of FIELDS) if (bits[s] === 1) v[field] = Math.round((v[field] + w) * 10) / 10;
  if (bits[37] === 1 && bits[36] !== 1) v.dut1 = -v.dut1;
  return { ...v, leapYear: bits[55] === 1, leapSecond: bits[56] === 1, dst: `${bits[57]}${bits[58]}` };
}
// the carrier's level at a moment `t` seconds into the frame: 'low' or 'full'
export const carrierLow = (bits, t) => (t - Math.floor(t)) < LOW[bits[Math.floor(t) % 60]];

// ---------- 3. GPS ----------
export const C_LIGHT = 299_792_458;            // m/s, exact
export const rangeError = (ns) => ns * 1e-9 * C_LIGHT;   // metres
export const REL_US_PER_DAY = 38;              // satellite clocks gain about 38 µs a day against the ground (+45 gravity, −7 speed)
export const driftMetres = (days, usPerDay = REL_US_PER_DAY) => days * usPerDay * 1e-6 * C_LIGHT;

// Solve a flat (2D) position and clock bias from three or more pseudoranges by Gauss–Newton.
// sats: [[x, y], …] in metres; rho: measured ranges, each = true range + c·bias. Returns { x, y, bias (s) }.
export function solve2D(sats, rho, guess = [0, 0, 0], iters = 12) {
  let [x, y, b] = guess;                        // b in metres (c·bias)
  for (let k = 0; k < iters; k++) {
    // normal equations for J δ = r
    const JTJ = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], JTr = [0, 0, 0];
    sats.forEach(([sx, sy], i) => {
      const d = Math.hypot(x - sx, y - sy) || 1e-9;
      const J = [(x - sx) / d, (y - sy) / d, 1], r = rho[i] - (d + b);
      for (let a = 0; a < 3; a++) { JTr[a] += J[a] * r; for (let c = 0; c < 3; c++) JTJ[a][c] += J[a] * J[c]; }
    });
    const step = solve3(JTJ, JTr);
    if (!step) break;
    x += step[0]; y += step[1]; b += step[2];
  }
  return { x, y, bias: b / C_LIGHT };
}
function solve3(A, v) {
  const m = A.map((row, i) => [...row, v[i]]);
  for (let i = 0; i < 3; i++) {
    let p = i; for (let r = i + 1; r < 3; r++) if (Math.abs(m[r][i]) > Math.abs(m[p][i])) p = r;
    if (Math.abs(m[p][i]) < 1e-12) return null;
    [m[i], m[p]] = [m[p], m[i]];
    for (let r = 0; r < 3; r++) if (r !== i) { const k = m[r][i] / m[i][i]; for (let c = i; c < 4; c++) m[r][c] -= k * m[i][c]; }
  }
  return [m[0][3] / m[0][0], m[1][3] / m[1][1], m[2][3] / m[2][2]];
}
