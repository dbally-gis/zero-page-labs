import { coil, join, line, ring, smoothstep, torusWrap } from './coil.mjs';
import { part } from './parts.mjs';

// Buntline hitch: a clove hitch tied around its own standing part with the second half hitch
// tucked INSIDE (toward the ring), making a compact, self-tightening maritime hitch that resists shaking loose.

const r = 0.068;
const major = 0.48;
const tube = 0.082;
const ringC = [-0.48, 0, 0];
const Rw = tube + r + 0.015;
const Rh = 2 * r + 0.014;
const a1 = 18;
const sy = major * Math.sin((a1 * Math.PI) / 180);
const sz = Rw;
const sp = { origin: [0, sy, sz], dir: [1, 0, 0], n0: [0, 0, 1], n90: [0, 1, 0] };

function build() {
  const wrap = torusWrap(ringC, major, Rw, [
    { alpha: a1, beta: 90 },
    { alpha: a1, beta: 180 },
    { alpha: -14, beta: 270 },
  ], 5);
  const w0 = wrap[0], wEnd = wrap.at(-1);
  // Two half hitches tied BACKWARD (from outer x = 1.65 inward to inner x = 0.95 toward the ring!),
  // with the diagonal riding over both turns and the tail trapped closest to the ring!
  const c = 1.38;
  const WR = c + 0.34, WL = c - 0.34, S = c + 0.14, E = c - 0.14;
  return join(
    line([[4.4, sy, sz], [1.8, sy, sz], w0], 0.035),
    wrap,
    // Lead out behind the standing part past the hitch, rise in front on the OUTSIDE (right) side
    line([
      wEnd,
      [0.45, -0.34, -Rw - 0.06],
      [1.25, -0.46, -0.02],
      [S + 0.12, -0.44, sz + Rh],
      [S, sy - 0.20, sz + Rh],
      [S, sy, sz + Rh],
    ], 0.035),
    // Clove hitch tied INWARD toward the ring: outer turn -> diagonal riding left -> inner turn -> tail tucked under diagonal facing ring!
    coil(sp, [
      { phi: 0, t: S },
      { phi: 110, t: WR },
      { phi: 300, t: WR },
      { phi: 336, t: WR - 0.14, lift: 0.28 },
      { phi: 384, t: WL + 0.14, lift: 0.28 },
      { phi: 420, t: WL },
      { phi: 610, t: WL },
      { phi: 718, t: E },
    ], { R: Rh, step: 5 }),
    line([
      [E, sy + 0.04, sz + Rh],
      [E, sy + 0.38, sz + Rh],
      [E - 0.18, sy + 0.62, sz + 0.10],
      [E - 0.68, sy + 0.68, sz + 0.05],
    ], 0.035),
  );
}

export const buntline = {
  id: 'buntline',
  name: 'Buntline hitch',
  aka: 'Inside-out clove hitch',
  family: 'Hitches',
  set: 'naval',
  use: 'Securing halyards, flags, neckties or rigging to a shackle or ring where vibration would shake two half hitches loose. Because the final tuck sits closest to the ring, load jams it tighter.',
  radius: r,
  objects: [ring({ name: 'ring', center: ringC, major, tube, axis: 'z', color: '#767b80' })],
  camera: { position: [0.8, 0.9, 6.2], target: [0.45, 0.05, 0] },
  view: { clipX: [-1.1, 2.9], clipY: [-1.0, 1.2] },
  tier: { yaw: -0.18, pitch: 0.26, note: 'Facing the ring, tying the two half hitches working back toward the ring.' },
  snug: {
    transform: ([pts]) => {
      const n = pts.length - 1;
      return [pts.map(([x, y, z], i) => [x - 0.34 * smoothstep(0.45, 0.58, i / n), y, z])];
    },
    pulls: [{ at: 0.16, dir: [1, 0, 0], text: 'Pull' }, { at: 0.72, dir: [-1, 0, 0], text: 'Slide' }],
  },
  cuesOnly: true,
  cues: [
    { at: 0.35, word: 'through', what: 'ring' },
    { at: 0.64, word: 'outer half hitch', what: 'round standing part' },
    { at: 0.84, word: 'inner half hitch', what: 'toward ring' },
    { at: 0.94, word: 'tuck under', what: 'diagonal' },
  ],
  strands: [{ id: 'rope', path3D: build(), color: 'white', start: 0.28, working: true }],
  parts: [
    part('standing', 'Standing part', 'Runs from the load to the ring.', [0, 0, 0.30]),
    part('loop', 'Ring pass', 'Passes through the ring and out to the outside of the hitch.', [0, 0.30, 0.56]),
    part('loop2', 'Outer half hitch', 'Tied first, farther from the ring.', [0, 0.56, 0.74]),
    part('riding', 'Inner half hitch', 'Crosses diagonally back toward the ring so load pins the tail.', [0, 0.74, 0.90]),
    part('working', 'Working end', 'Tucked under the diagonal on the ring side.', [0, 0.90, 1]),
  ],
  intro: 'Pass the line through the ring, then tie a clove hitch round the standing part working back toward the ring.',
  steps: [
    { to: 0.56, text: 'Pass the end through the ring and lead it out along the standing part.' },
    { to: 0.74, text: 'Make the first half hitch round the standing part on the outside (farther from the ring).' },
    { to: 0.90, text: 'Cross diagonally back toward the ring and wrap the second half hitch inside the first.' },
    { to: 1, text: 'Tuck the working end up under the diagonal on the side closest to the ring.' },
    { to: 1.12, snug: true, text: 'Slide the hitch tight against the ring and pull the standing part to lock it.' },
  ],
  check: 'A neat clove hitch on the standing part whose tucked tail faces the ring rather than away from it.',
};
