// The quartz movement as arithmetic: a crystal, a binary counter, a stepping motor and a gear train.
// Pure functions of time, so the page and the tests agree.

export const F = 32768;          // crystal frequency, Hz: 2^15
export const STAGES = 15;        // halvings from 32,768 Hz to 1 Hz

// Gear train from the motor's rotor to the hands. The rotor turns half a turn per pulse,
// so the seconds wheel must turn 30 times slower: 6° per step, 60 steps a turn.
// Tooth counts are one plausible choice, not a particular calibre.
export const TRAIN = {
  rotorPinion: 6, fifthWheel: 60, fifthPinion: 8, secondsWheel: 24,
  secondsPinion: 8, thirdWheel: 64, thirdPinion: 8, centreWheel: 60,
};
export const RATIO = {
  rotorToSeconds: (TRAIN.fifthWheel / TRAIN.rotorPinion) * (TRAIN.secondsWheel / TRAIN.fifthPinion),
  secondsToMinutes: (TRAIN.thirdWheel / TRAIN.secondsPinion) * (TRAIN.centreWheel / TRAIN.thirdPinion),
};

// A tuning-fork crystal runs fastest near its turnover temperature and slower either side:
// df/f = K (T − T0)², in parts per million.
export const TEMP = { K: -0.035, T0: 25 };   // Micro Crystal DS series, Vig, Witschi
export const ppmAt = (T) => TEMP.K * (T - TEMP.T0) ** 2 || 0;   // no −0 at the turnover
export const secondsPerDay = (ppm) => ppm * 1e-6 * 86400;

// Crystal cycles elapsed in t seconds of watch time.
export const cycles = (t) => Math.floor(t * F);

// The divider is a chain of 15 flip-flops, which together count crystal cycles in binary.
// Stage k puts out a square wave at F / 2^k Hz: bit k−1 of the cycle count.
export function dividerBits(n) {
  const bits = [];
  for (let k = 1; k <= STAGES; k++) bits.push(Math.floor(n / 2 ** (k - 1)) % 2);
  return bits;
}
export const stageHz = (k) => F / 2 ** k;

// Motor pulses issued by watch time t: one as each second completes, when the counter rolls over.
// With a low battery the watch warns by stepping two seconds at once, every two seconds.
export const LOW_GAP = 1 / 16; // seconds between the two pulses of a low-battery pair (drawn, not measured)
export function pulsesBy(t, low = false) {
  if (t < 1) return 0;
  if (!low) return Math.floor(t);
  const m = Math.floor(t / 2);
  if (m === 0) return 0;
  return t - 2 * m < LOW_GAP ? 2 * m - 1 : 2 * m;
}
function sinceLastPulse(t, low) {
  if (!low) return t - Math.floor(t);
  const m = Math.floor(t / 2), u = t - 2 * m;
  return u < LOW_GAP ? u : u - LOW_GAP;
}

// Each pulse reverses the current in the coil, so the rotor's magnet is pushed half a turn, always the same way round.
export const PULSE_MS = 7.8; // drawn length of one pulse
export function rotorTurns(t, low = false, pulseS = PULSE_MS / 1000) {
  const n = pulsesBy(t, low);
  if (n === 0) return 0;
  const frac = Math.min(1, Math.max(0, sinceLastPulse(t, low) / pulseS));
  return (n - 1 + 1 - (1 - frac) ** 3) / 2;   // in turns
}
export const inPulse = (t, low = false, pulseS = PULSE_MS / 1000) => pulsesBy(t, low) > 0 && sinceLastPulse(t, low) < pulseS;

export const polarity = (n) => (n % 2 === 0 ? 1 : -1);   // the sign of the n-th pulse alternates

export function hands(steps) {
  const sec = steps * 6;                                 // degrees
  const min = (steps / 60) * 6;
  const hr = (steps / 3600) * 30;
  return { sec: sec % 360, min: min % 360, hr: hr % 360 };
}
