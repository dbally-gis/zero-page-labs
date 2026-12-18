import { coil, cylinder, join, line, smoothstep } from './coil.mjs';
import { part } from './parts.mjs';

// Prusik hitch: symmetrical 3-wrap friction hitch tied with a cord loop around a thicker main climbing rope.
// Slides freely when pushed by hand, locks tightly under load in either direction.
// Main rope lies along x; the Prusik cord wraps 3 times cleanly inside its own bridge, exiting downward as the load loop.

const R = 0.24;            // main climbing rope radius
const r = 0.058;           // thinner Prusik accessory cord radius
const Rw = R + r + 0.012;  // cord centre on main rope
const rail = { origin: [0, 0, 0], dir: [1, 0, 0], n0: [0, 0, 1], n90: [0, 1, 0] };

function build() {
  // Symmetric 3 wraps on each side of the central bridge:
  // Outer wraps at x = ±0.56, middle wraps at x = ±0.36, inner wraps at x = ±0.16,
  // with the central horizontal collar bar riding in front (+z = Rw + 0.22) across the middle!
  const p = 0.28;
  return join(
    // Load loop leg 1 coming up from the bottom-left to the outer-left wrap
    line([[-0.18, -2.0, Rw + 0.02], [-0.56, -1.25, Rw + 0.02], [-3 * p, -0.52, Rw], [-3 * p, 0, Rw]], 0.035),
    // Three wraps stepping inward on the left side (-0.56 -> -0.36 -> -0.16)
    coil(rail, [
      { phi: 0, t: -3 * p },
      { phi: 180, t: -3 * p },
      { phi: 360, t: -2 * p },
      { phi: 540, t: -2 * p },
      { phi: 720, t: -1 * p },
      { phi: 900, t: -1 * p },
      { phi: 1020, t: -0.75 * p },
    ], { R: Rw, step: 6 }),
    // Central bridge bar rising over the front of all inner turns from left to right!
    coil(rail, [
      { phi: 1020, t: -0.75 * p },
      { phi: 1055, t: -0.45 * p, lift: 0.20 },
      { phi: 1080, t: 0, lift: 0.22 },
      { phi: 1105, t: 0.45 * p, lift: 0.20 },
      { phi: 1140, t: 0.90 * p },
    ], { R: Rw, step: 6 }),
    // Mirror-symmetric three wraps stepping outward on the right side (decreasing phi so the right load leg exits smoothly DOWN!)
    coil(rail, [
      { phi: 1140, t: 0.90 * p },
      { phi: 1080, t: 1.15 * p, lift: 0.04 },
      { phi: 900, t: 1.15 * p },
      { phi: 720, t: 2.15 * p },
      { phi: 540, t: 2.15 * p },
      { phi: 360, t: 3.15 * p },
      { phi: 180, t: 3.45 * p },
      { phi: 0, t: 3.85 * p },
    ], { R: Rw, step: 6 }),
    // Load loop leg 2 descending smoothly to bottom-right
    line([[3.85 * p, 0, Rw], [3.85 * p, -0.52, Rw], [0.56, -1.25, Rw + 0.02], [0.18, -2.0, Rw + 0.02]], 0.035),
  );
}

export const prusik = {
  id: 'prusik',
  name: 'Prusik hitch',
  aka: 'Three-wrap friction hitch',
  family: 'Hitches',
  set: 'climbing',
  use: 'Ascending a fixed climbing rope, backing up a rappel, or building a crevasse-rescue haul system. Slides freely by hand and bites in either direction under load.',
  radius: r,
  objects: [cylinder({ name: 'main rope', axis: 'x', radius: R, from: -2.2, to: 2.2, color: '#8a6a48' })],
  camera: { position: [0.4, 0.4, 6.2], target: [0, -0.3, 0] },
  view: { clipX: [-1.8, 1.8], clipY: [-1.8, 0.9] },
  tier: { yaw: -0.14, pitch: 0.22, note: 'Facing the main rope, feeding the cord loop through itself three times.' },
  snug: {
    transform: ([pts]) => [pts.map(([x, y, z]) => [x * 0.90, y, z])],
    pulls: [{ at: 0.04, dir: [0, -1, 0], text: 'Load' }, { at: 0.96, dir: [0, -1, 0], text: 'Load' }],
  },
  cuesOnly: true,
  cues: [
    { at: 0.24, word: 'wraps 1–3', what: 'round main rope' },
    { at: 0.50, word: 'central bridge', what: 'locks wraps' },
    { at: 0.76, word: 'mirror wraps', what: 'other side' },
  ],
  strands: [{ id: 'cord', path3D: build(), color: 'white', start: 0.08, working: true }],
  parts: [
    part('standing', 'Left loop leg', 'Carries load from the harness or carabiner.', [0, 0, 0.12]),
    part('loop', 'Left coils (3×)', 'Three neat wraps stepping inward toward the centre.', [0, 0.12, 0.46]),
    part('riding', 'Central bridge', 'Rides cleanly across the front, dividing the coils symmetrically.', [0, 0.46, 0.54]),
    part('loop2', 'Right coils (3×)', 'Three symmetric wraps stepping outward on the right.', [0, 0.54, 0.88]),
    part('working', 'Right loop leg', 'Completes the accessory cord loop.', [0, 0.88, 1]),
  ],
  intro: 'Pass a thinner cord loop around the main rope and wrap three symmetrical turns inside the central bridge.',
  steps: [
    { to: 0.46, text: 'Wrap three parallel turns around the main rope working inward from the left.' },
    { to: 0.54, text: 'Cross the central bridge cleanly across the front of the rope.' },
    { to: 0.88, text: 'Lay three matching turns working outward on the right side.' },
    { to: 1, text: 'Bring the twin legs out the bottom so all six coils sit side by side.' },
    { to: 1.12, snug: true, text: 'Dress the coils tight together and pull down on the loop to test the bite.' },
  ],
  check: 'Six parallel coils split evenly by the central bridge—three on each side—with both loop legs exiting cleanly out the centre.',
};
