import { coil, cylinder, join, line, smoothstep } from './coil.mjs';
import { part } from './parts.mjs';

// Taut-line hitch: an adjustable loop for a tent guy line, round a stake.
// The end wraps the standing part twice inside the loop (toward the stake),
// crosses over those turns, and finishes with one hitch outside the loop.
// Stake stands along y at the origin; the guy line comes in from the right (from the tent).

const r = 0.07;
const P = 0.16;                 // stake radius
const Pw = P + r + 0.005;
const Rh = 2 * r + 0.006;       // rope centre wrapped on the standing part
const L = 0.32;                  // lift of the crossing part over the inside turns
const a = 1.95;                 // where the end first meets the standing part

const stake = { origin: [0, 0, 0], dir: [0, 1, 0], n0: [0, 0, 1], n90: [1, 0, 0] };
const sp = { origin: [0, 0, Pw], dir: [1, 0, 0], n0: [0, 0, 1], n90: [0, 1, 0] };

function build() {
  const t1 = a - 0.18, t2 = a - 0.36, out = a + 0.5, tuck = out - 0.26;
  return join(
    line([[5.4, 0, Pw], [0, 0, Pw]]),
    coil(stake, [{ phi: 0, t: 0 }, { phi: -180, t: 0 }], { R: Pw }),
    line([[0, 0, -Pw], [0.7, 0, -Pw], [1.3, -0.25, -Pw * 0.6], [a - 0.1, -0.55, 0.12], [a, -0.6, Pw + Rh], [a, -0.25, Pw + Rh], [a, 0, Pw + Rh]], 0.04),
    coil(sp, [
      // Two turns inside the loop, each one nearer the stake.
      { phi: 0, t: a }, { phi: 180, t: a - 0.09 }, { phi: 360, t: t1 }, { phi: 540, t: t1 - 0.09 }, { phi: 690, t: t2 },
      // Cross over both turns to the far side…
      { phi: 716, t: t2 + 0.12, lift: L }, { phi: 770, t: out - 0.12, lift: L }, { phi: 800, t: out },
      // …and one hitch outside the loop, tucked under the crossing.
      { phi: 1010, t: out }, { phi: 1078, t: tuck },
    ], { R: Rh }),
    line([[tuck, 0.05, Pw + Rh], [tuck, 0.42, Pw + Rh], [tuck + 0.25, 0.64, Pw + 0.12], [tuck + 0.9, 0.72, Pw + 0.05]], 0.04),
  );
}

export const tautline = {
  id: 'tautline',
  name: 'Taut-line hitch',
  aka: 'Tent-line hitch',
  family: 'Hitches',
  set: 'scouting',
  use: 'An adjustable loop on a tent guy line or a clothesline. Slide the hitch to tighten the line; it grips under load.',
  radius: r,
  objects: [cylinder({ name: 'stake', axis: 'y', radius: P, from: -1.3, to: 0.9, color: '#8a6a48' })],
  camera: { position: [1.4, 1.2, 6.4], target: [0, 0, 0] },
  view: { clipX: [-0.5, 3.6], clipY: [-1.2, 1.2] },
  tier: { yaw: -0.22, pitch: 0.32, note: 'Kneeling beside the stake, looking down at the guy line.' },
  // Snugging slides the hitch away from the stake to take up slack in the guy line.
  snug: {
    transform: ([pts]) => {
      const n = pts.length - 1;
      return [pts.map(([x, y, z], i) => [x + 0.5 * smoothstep(0.43, 0.6, i / n), y, z])];
    },
    pulls: [{ at: 0.18, dir: [1, 0, 0], text: 'Load' }, { at: 0.68, dir: [1, 0, 0], text: 'Slide' }],
  },
  cues: [
    { at: 0.40, word: 'behind', what: 'stake' },
    { at: 0.55, word: 'under', what: 'standing part' },
  ],
  strands: [{ id: 'rope', path3D: build(), color: 'white', start: 0.3, working: true }],
  parts: [
    part('standing', 'Standing part', 'The guy line from the tent.', [0, 0, 0.37]),
    part('loop', 'Loop round the stake', 'Its size sets the tension in the line.', [0, 0.37, 0.615]),
    part('loop2', 'Two inside turns', 'Wrapped toward the stake, inside the loop. They do the gripping.', [0, 0.615, 0.74]),
    part('riding', 'Outside hitch', 'Crosses over the turns and locks them, outside the loop.', [0, 0.74, 0.9]),
    part('working', 'Working end', 'Tucked under the crossing.', [0, 0.9, 1]),
  ],
  intro: 'The guy line comes from the tent on the right, to the stake.',
  steps: [
    { to: 0.42, text: 'Take the end round the stake.' },
    { to: 0.615, text: 'Bring it back under the standing part and up in front of it.' },
    { to: 0.675, text: 'Wrap it once round the standing part, working toward the stake, inside the loop.' },
    { to: 0.74, text: 'Wrap a second time, nearer the stake.' },
    { to: 0.81, text: 'Cross over both turns to the outside of the loop.' },
    { to: 1, text: 'Make one hitch round the standing part there and tuck the end under the crossing.' },
    { to: 1.12, snug: true, text: 'Slide the hitch away from the stake to tighten the guy line. It grips once loaded.' },
  ],
  check: 'Two turns inside the loop, nearer the stake, and one hitch outside it, all on the standing part.',
};
