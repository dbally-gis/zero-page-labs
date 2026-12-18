import { coil, cylinder, join, line, smoothstep } from './coil.mjs';
import { part } from './parts.mjs';

// Cow hitch: two opposing half-hitches round a rail (identical in form to a girth hitch tied with a single end).
// Unlike a clove hitch (where ends exit opposite ways), both ends exit the same side under the collar.

const R = 0.34;
const r = 0.074;
const Rw = R + r + 0.006;
const rail = { origin: [0, 0, 0], dir: [1, 0, 0], n0: [0, 0, 1], n90: [0, 1, 0] };

function build() {
  // Standing part hangs down at x = -0.18 in front of the rail.
  // First turn goes over the top, round the back, shifting left to x = -0.52.
  // Collar rides straight across the front from x = -0.52 to x = +0.52 (OVER both ends!).
  // Second turn goes the OPPOSITE way (down-back-over the top at x = +0.52), tucking DOWN under the collar at x = +0.18!
  return join(
    line([[-0.18, -2.6, Rw], [-0.18, 0, Rw]], 0.04),
    coil(rail, [
      { phi: 0, t: -0.18 },
      { phi: 120, t: -0.54 },
      { phi: 300, t: -0.54 },
      { phi: 340, t: -0.34, lift: 0.22 },
      { phi: 360, t: 0.0, lift: 0.24 },
      { phi: 360, t: 0.42, lift: 0.20 },
    ], { R: Rw, step: 4 }),
    line([
      [0.42, 0, Rw + 0.20],
      [0.62, -0.04, Rw + 0.08],
      [0.62, -0.22, Rw],
    ], 0.035),
    coil(rail, [
      { phi: 332, t: 0.62 },
      { phi: 270, t: 0.58 },
      { phi: 180, t: 0.54 },
      { phi: 90, t: 0.34 },
      { phi: 0, t: 0.18 },
    ], { R: Rw, step: 4 }),
    line([[0.18, 0, Rw], [0.18, -2.6, Rw]], 0.04),
  );
}

export const cowhitch = {
  id: 'cowhitch',
  name: 'Cow hitch',
  aka: 'Lanyard hitch / baggage tag',
  family: 'Hitches',
  set: 'scouting',
  use: 'Tying a light line, lanyard or temporary lead to a rail or post when both ends will share a gentle load. Unlike a clove hitch, both ends exit side by side.',
  radius: r,
  objects: [cylinder({ name: 'rail', axis: 'x', radius: R, from: -2.2, to: 2.2, color: '#8a6a48' })],
  camera: { position: [0.9, 0.9, 6.4], target: [0, -0.1, 0] },
  view: { clipX: [-1.8, 1.8], clipY: [-1.7, 1.1] },
  tier: { yaw: -0.16, pitch: 0.24, note: 'Facing the rail; notice how the second turn reverses direction so both ends hang down together.' },
  snug: {
    transform: ([pts]) => [pts.map(([x, y, z]) => [x * 0.80, y, z])],
    pulls: [{ at: 0.12, dir: [0, -1, 0], text: 'Pull' }, { at: 0.88, dir: [0, -1, 0], text: 'Pull' }],
  },
  cuesOnly: true,
  cues: [
    { at: 0.32, word: 'over & behind', what: 'rail (turn 1)' },
    { at: 0.50, word: 'collar across', what: 'both ends' },
    { at: 0.72, word: 'reverse turn', what: 'round rail' },
    { at: 0.84, word: 'tuck down', what: 'under collar' },
  ],
  strands: [{ id: 'rope', path3D: build(), color: 'white', start: 0.22, working: true }],
  parts: [
    part('standing', 'Standing part', 'Hangs down on the left under the collar.', [0, 0, 0.24]),
    part('loop', 'First turn', 'Wraps up over the rail and round the back on the left.', [0, 0.24, 0.44]),
    part('riding', 'Collar', 'Crosses straight across the front over both hanging ends.', [0, 0.44, 0.56]),
    part('loop2', 'Second (reverse) turn', 'Wraps the opposite way round the rail on the right.', [0, 0.56, 0.80]),
    part('working', 'Working end', 'Tucks down under the collar beside the standing part.', [0, 0.80, 1]),
  ],
  intro: 'The standing part hangs down in front of the rail. Make two opposing turns so both ends exit together.',
  steps: [
    { to: 0.44, text: 'Take the end up over the rail and round the back on the left.' },
    { to: 0.56, text: 'Bring it across the front to form the locking collar.' },
    { to: 0.80, text: 'Go down under and round the back of the rail in the opposite direction.' },
    { to: 1, text: 'Tuck the end down under the collar right beside the standing part.' },
    { to: 1.12, snug: true, text: 'Pull both hanging ends together to draw the collar tight.' },
  ],
  check: 'Two symmetric opposing turns on the rail with one straight horizontal collar pinning both hanging ends side by side.',
};
