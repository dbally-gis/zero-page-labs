import { coil, cylinder, join, line, smoothstep } from './coil.mjs';
import { part } from './parts.mjs';

// Icicle hitch: grips even a smooth, wet, or tapered spar against a pull straight along its length.
// Four helical turns wrap toward the load, then a loop is thrown back over the end of the spar/coils.

const R = 0.30;
const r = 0.064;
const Rw = R + r + 0.008;
const rail = { origin: [0, 0, 0], dir: [1, 0, 0], n0: [0, 0, 1], n90: [0, 1, 0] };

function build() {
  const pitch = 0.22;
  // Four gripping coils stepping left-to-right from x = -0.82 to x = +0.06,
  // then the tail arches over the front of the coils to x = +0.58 and wraps back behind to lock!
  return join(
    // Standing part pulling to the left along the spar
    line([[-2.4, -1.6, Rw], [-1.35, -0.78, Rw], [-0.84, -0.34, Rw], [-0.82, 0, Rw]], 0.035),
    coil(rail, [
      { phi: 0, t: -0.82 },
      { phi: 360, t: -0.82 + pitch },
      { phi: 720, t: -0.82 + 2 * pitch },
      { phi: 1080, t: -0.82 + 3 * pitch },
      { phi: 1440, t: -0.82 + 4 * pitch },
      // Cross diagonally across the front of the coils (1440 -> 1510) and take ONE locking turn on the right (1510 -> 1800 = front)!
      { phi: 1475, t: 0.28, lift: 0.26 },
      { phi: 1510, t: 0.64, lift: 0.22 },
      { phi: 1560, t: 0.84 },
      { phi: 1680, t: 0.84 },
      { phi: 1790, t: 0.36 },
    ], { R: Rw, step: 5 }),
    // Working end tucks cleanly up under the riding collar at x = 0.36 and exits out to the right!
    line([
      [0.36, Rw * Math.sin((1790 * Math.PI) / 180), Rw * Math.cos((1790 * Math.PI) / 180)],
      [0.36, 0.16, Rw],
      [0.52, 0.18, Rw + 0.06],
      [1.15, 0.18, Rw + 0.12],
    ], 0.035),
  );
}

export const icicle = {
  id: 'icicle',
  name: 'Icicle hitch',
  aka: 'End-pull spar hitch',
  family: 'Hitches',
  set: 'naval',
  use: 'Gripping a smooth stainless-steel stanchion, wet spar or tapered post against a heavy pull straight along its length where a rolling hitch would slip.',
  radius: r,
  objects: [cylinder({ name: 'spar', axis: 'x', radius: R, from: -2.4, to: 2.0, color: '#8a6a48' })],
  camera: { position: [0.6, 0.8, 6.4], target: [-0.2, 0, 0] },
  view: { clipX: [-1.9, 1.5], clipY: [-1.4, 1.2] },
  tier: { yaw: -0.15, pitch: 0.24, note: 'Facing the smooth spar with the load pulling off to your left.' },
  snug: {
    transform: ([pts]) => [pts.map(([x, y, z]) => [x * 0.86, y, z])],
    pulls: [{ at: 0.08, dir: [-0.7, -0.7, 0], text: 'Load' }, { at: 0.96, dir: [1, 0.2, 0], text: 'Set' }],
  },
  cuesOnly: true,
  cues: [
    { at: 0.34, word: 'wraps 1–2', what: 'round spar' },
    { at: 0.62, word: 'wraps 3–4', what: 'round spar' },
    { at: 0.80, word: 'locking collar', what: 'right of coils' },
    { at: 0.92, word: 'tuck under', what: 'collar' },
  ],
  strands: [{ id: 'rope', path3D: build(), color: 'white', start: 0.14, working: true }],
  parts: [
    part('standing', 'Standing part', 'Takes the pull toward the left along the spar.', [0, 0, 0.16]),
    part('loop', 'First two wraps', 'Start the friction grip on the loaded side.', [0, 0.16, 0.46]),
    part('loop2', 'Next two wraps', 'Four tight coils build massive holding friction.', [0, 0.46, 0.74]),
    part('riding', 'Locking collar', 'Crosses to the unloaded side and pins the end.', [0, 0.74, 0.89]),
    part('working', 'Working end', 'Tucked cleanly under the locking collar.', [0, 0.89, 1]),
  ],
  intro: 'Lay four tight turns moving away from the direction of pull, then lock the end on the unloaded side.',
  steps: [
    { to: 0.46, text: 'Wrap two parallel turns round the spar moving away from the load.' },
    { to: 0.74, text: 'Add two more tight turns beside them (four wraps in all).' },
    { to: 0.89, text: 'Cross to the unloaded side and take one locking turn round the spar.' },
    { to: 1, text: 'Tuck the working end up under the crossing collar.' },
    { to: 1.12, snug: true, text: 'Dress all four coils tight together and pull left along the spar to seat it.' },
  ],
  check: 'Four stacked coils on the loaded side backed by a clean locking turn on the unloaded side.',
};
