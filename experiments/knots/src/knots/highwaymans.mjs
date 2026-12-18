import { coil, cylinder, join, line, smoothstep } from './coil.mjs';
import { part } from './parts.mjs';

// Highwayman's hitch: a classic quick-release draw-loop hitch around a rail or post.
// Holds steady weight on the standing end, yet vanishes completely off the rail with one sharp pull on the release end!

const R = 0.34;
const r = 0.068;
const Rw = R + r + 0.008;
const rail = { origin: [0, 0, 0], dir: [1, 0, 0], n0: [0, 0, 1], n90: [0, 1, 0] };

function build() {
  // Three interlocked bights around the horizontal rail:
  // 1. Standing bight passes behind the rail (x = -0.32 -> -0.60) and hangs a front loop down-left;
  // 2. Standing end rises as the load-bearing leg through the first bight;
  // 3. Release bight passes through the second bight across the front so pulling the release tail spills ALL three bights clean off the rail!
  return join(
    // Standing (load) leg entering from bottom-left
    line([[-0.42, -2.4, Rw], [-0.42, -0.52, Rw], [-0.42, 0, Rw]], 0.035),
    // Bight 1: over top of rail, round back, forming the initial collar around the rail
    coil(rail, [
      { phi: 0, t: -0.42 },
      { phi: 180, t: -0.42 },
      { phi: 280, t: -0.34 },
      { phi: 320, t: -0.18, lift: 0.34 },
      { phi: 360, t: 0.08, lift: 0.38 },
      { phi: 420, t: 0.44, lift: 0.34 },
      { phi: 540, t: 0.50 },
      { phi: 680, t: 0.50 },
    ], { R: Rw, step: 5 }),
    // Quick-release bight poked across the front cleanly under the lifted collar and looping out right!
    line([
      [0.50, Rw * Math.sin((680 * Math.PI) / 180), Rw * Math.cos((680 * Math.PI) / 180)],
      [0.24, -0.46, Rw + 0.02],
      [-0.10, -0.32, Rw],
      [-0.10, 0.14, Rw],
      [0.14, 0.22, Rw],
      [0.64, 0.14, Rw + 0.16],
      [1.06, 0.24, Rw + 0.16],
      [1.14, -0.18, Rw + 0.16],
      [0.74, -0.36, Rw + 0.16],
      // Release tail dropping cleanly down-right!
      [0.64, -0.82, Rw + 0.06],
      [0.64, -2.4, Rw],
    ], 0.035),
  );
}

export const highwaymans = {
  id: 'highwaymans',
  name: 'Highwayman’s hitch',
  aka: 'Quick-release draw hitch',
  family: 'Hitches',
  set: 'camping',
  use: 'Temporarily tying a boat painter, horse lead or light utility line to a rail when you need an instant, one-handed getaway release. Pull the standing end to cinch; pull the release end to spill it completely off the rail.',
  radius: r,
  objects: [cylinder({ name: 'rail', axis: 'x', radius: R, from: -2.0, to: 2.0, color: '#8a6a48' })],
  camera: { position: [0.6, 0.8, 6.4], target: [0.1, -0.2, 0] },
  view: { clipX: [-1.7, 1.7], clipY: [-1.8, 1.1] },
  tier: { yaw: -0.14, pitch: 0.24, note: 'Facing the rail: load leg hangs left, quick-release draw-loop and release tail hang right.' },
  snug: {
    transform: ([pts]) => {
      const n = pts.length - 1;
      return [pts.map(([x, y, z], i) => [x * 0.90, y - 0.14 * smoothstep(0.08, 0.0, i / n), z])];
    },
    pulls: [{ at: 0.05, dir: [0, -1, 0], text: 'Load' }, { at: 0.95, dir: [0, -1, 0], text: 'Release' }],
  },
  cuesOnly: true,
  cues: [
    { at: 0.28, word: 'bight 1 behind', what: 'rail' },
    { at: 0.50, word: 'collar over', what: 'front of rail' },
    { at: 0.78, word: 'draw-loop', what: 'locked on right' },
  ],
  strands: [{ id: 'rope', path3D: build(), color: 'white', start: 0.16, working: true }],
  parts: [
    part('standing', 'Load leg', 'Takes the steady pull on the left without spilling.', [0, 0, 0.18]),
    part('loop', 'First bight', 'Passes over and behind the rail on the left.', [0, 0.18, 0.42]),
    part('riding', 'Locking collar', 'Crosses the front and wraps right to trap the draw-loop.', [0, 0.42, 0.66]),
    part('loop2', 'Quick-release bight', 'Tucked under the collar so it collapses instantly when pulled.', [0, 0.66, 0.86]),
    part('working', 'Release tail', 'Pull this right-hand leg to drop the entire knot clean off the rail.', [0, 0.86, 1]),
  ],
  intro: 'Interlock three bights round the rail so the left leg holds the load and the right leg releases everything cleanly.',
  steps: [
    { to: 0.42, text: 'Pass a first bight over and behind the rail on the left.' },
    { to: 0.66, text: 'Bring the line across the front and take a locking turn on the right.' },
    { to: 0.86, text: 'Poke a final quick-release bight up under the front collar.' },
    { to: 1, text: 'Let the release tail hang clearly down on the right side.' },
    { to: 1.12, snug: true, text: 'Pull down on the left standing leg to cinch the collar—never pull the right leg until you want to release.' },
  ],
  check: 'Load leg hanging left, neat draw-loop locked on top-right, and release leg hanging right ready to spill clean.',
};
