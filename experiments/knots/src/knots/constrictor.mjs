import { coil, cylinder, join, line, smoothstep } from './coil.mjs';
import { part } from './parts.mjs';

// Constrictor knot: one of the strongest binding hitches ever invented.
// Like a clove hitch around a rail, EXCEPT the two ends cross over each other in an overhand
// underneath the diagonal riding turn, clamping down permanently under load.

const R = 0.34;
const r = 0.072;
const Rw = R + r + 0.006;
const rail = { origin: [0, 0, 0], dir: [1, 0, 0], n0: [0, 0, 1], n90: [0, 1, 0] };

function build() {
  // Standing part enters bottom-left at x = -0.34, curves RIGHT to cross OVER the working end (at x = 0, phi = 12°),
  // wraps over the top at x = -0.58, rides diagonally across the front OVER BOTH ENDS (lift = +0.34 so it clears the under-crossing!),
  // wraps round the right at x = +0.58, comes up in front, crosses UNDER the standing part, and tucks out under the diagonal!
  return join(
    // Standing part enters bottom-center-left, sweeps slightly right to pass OVER the tucked working end at x = 0!
    line([[-0.18, -2.5, Rw], [-0.18, -0.45, Rw], [-0.10, -0.14, Rw + 0.10], [0.06, 0.02, Rw + 0.19], [0.18, 0.18, Rw + 0.06]], 0.035),
    coil(rail, [
      { phi: 25, t: 0.18 },
      { phi: 120, t: -0.68 },
      { phi: 300, t: -0.68 },
      // Riding turn climbs high (+0.42) to clear the overhand crossing underneath it!
      { phi: 332, t: -0.40, lift: 0.40 },
      { phi: 360, t: 0.0, lift: 0.44 },
      { phi: 388, t: 0.40, lift: 0.40 },
      { phi: 420, t: 0.68 },
      { phi: 610, t: 0.68 },
      { phi: 700, t: 0.20 },
    ], { R: Rw, step: 4 }),
    // Working end dips UNDER the standing part at (0, 0) on the rail surface (z = Rw) and exits top-left!
    line([
      [0.20, Rw * Math.sin((700 * Math.PI) / 180), Rw * Math.cos((700 * Math.PI) / 180)],
      [0.02, -0.02, Rw],
      [-0.22, 0.24, Rw],
      [-0.30, 0.72, Rw],
      [-0.30, 2.4, Rw],
    ], 0.035),
  );
}

export const constrictor = {
  id: 'constrictor',
  name: 'Constrictor knot',
  aka: 'Binding hitch',
  family: 'Hitches',
  set: 'naval',
  use: 'Permanent or semi-permanent binding on a spar, sack neck, hose or rope whipping. Once pulled tight on a round object, it clamps down like a cable tie and often must be cut off.',
  radius: r,
  objects: [cylinder({ name: 'spar', axis: 'x', radius: R, from: -2.2, to: 2.2, color: '#8a6a48' })],
  camera: { position: [1.0, 0.9, 6.4], target: [0, 0, 0] },
  view: { clipX: [-1.8, 1.8], clipY: [-1.7, 1.7] },
  tier: { yaw: -0.18, pitch: 0.25, note: 'Facing the spar; unlike a clove hitch, the two ends cross in an overhand beneath the riding turn.' },
  snug: {
    transform: ([pts]) => [pts.map(([x, y, z]) => [x * 0.84, y, z])],
    pulls: [{ at: 0.12, dir: [0, -1, 0], text: 'Pull' }, { at: 0.88, dir: [0, 1, 0], text: 'Pull' }],
  },
  cuesOnly: true,
  cues: [
    { at: 0.34, word: 'over & behind', what: 'spar (turn 1)' },
    { at: 0.50, word: 'riding turn', what: 'over both ends' },
    { at: 0.70, word: 'round behind', what: 'spar (turn 2)' },
    { at: 0.82, word: 'under both', what: 'riding turn & standing' },
  ],
  strands: [{ id: 'rope', path3D: build(), color: 'white', start: 0.24, working: true }],
  parts: [
    part('standing', 'Standing part', 'Enters from below and forms half of the trapped overhand.', [0, 0, 0.26]),
    part('loop', 'First turn', 'Wraps over and behind the spar on the left.', [0, 0.26, 0.44]),
    part('riding', 'Riding turn', 'Rides diagonally over the entire overhand crossing to clamp it.', [0, 0.44, 0.58]),
    part('loop2', 'Second turn', 'Wraps round the spar on the right side.', [0, 0.58, 0.78]),
    part('working', 'Overhand tuck & end', 'Passes under BOTH the riding turn and the standing part.', [0, 0.78, 1]),
  ],
  intro: 'Start like a clove hitch, but tuck the end under both the riding turn and the standing part to trap an overhand knot underneath.',
  steps: [
    { to: 0.44, text: 'Take the end up over the spar and round the back on the left.' },
    { to: 0.58, text: 'Cross diagonally over the standing part to the right side.' },
    { to: 0.78, text: 'Go over and round the back of the spar on the right.' },
    { to: 1, text: 'Tuck the end under BOTH the riding turn and the standing part to complete the under-overhand.' },
    { to: 1.12, snug: true, text: 'Pull both ends hard in opposite directions—the overhand locks permanently under the riding turn.' },
  ],
  check: 'One crisp riding turn clamping an overhand crossing underneath it against the spar.',
};
