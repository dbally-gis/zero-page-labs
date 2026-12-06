// The tuning-fork watch: a fork kept humming by a transistor, an index wheel pushed one tooth per vibration,
// and gearing down to the hands. Pure functions, so the page and the tests agree.

export const F_FORK = 360;                       // Hz
export const INDEX_TEETH = 300;                  // teeth on the index wheel
// the index wheel turns F / teeth times a second; the train takes it down to one turn a minute for the seconds hand
export const indexTurnsPerSecond = () => F_FORK / INDEX_TEETH;            // 1.2
export const TRAIN_RATIO = indexTurnsPerSecond() * 60;                    // 72 index-wheel turns per seconds-hand turn

// One vibration: the finger on the tine pushes the wheel on the outward half; the pawl holds it on the way back.
const ease = (x) => x * x * (3 - 2 * x);
export function indexTeeth(vibrations) {
  const n = Math.floor(vibrations), phase = vibrations - n;
  return n + (phase < 0.5 ? ease(phase / 0.5) : 1);
}
export const indexAngle = (vibrations) => (indexTeeth(vibrations) * 360) / INDEX_TEETH;
export const secondsHand = (vibrations) => ((indexAngle(vibrations) / TRAIN_RATIO) % 360 + 360) % 360;
export const tine = (vibrations, amp = 1) => amp * Math.sin(2 * Math.PI * vibrations);

// The frequency ladder: what each kind of timekeeper counts, in hertz.
export const LADDER = [
  { id: 'pendulum', name: 'Seconds pendulum', hz: 0.5, href: '../grandfather-clock/' },
  { id: 'balance', name: 'Watch balance', hz: 2.5, hz2: 4, href: '../' },
  { id: 'fork', name: 'Tuning fork', hz: F_FORK },
  { id: 'quartz', name: 'Quartz crystal', hz: 32768, href: '../quartz/' },
  { id: 'caesium', name: 'Caesium atom', hz: 9192631770, href: '../atomic-clock/' },
];
export const decades = (hz) => Math.log10(hz);
