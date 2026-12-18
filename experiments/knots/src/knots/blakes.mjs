import { coil, cylinder, join, line, smoothstep } from './coil.mjs';
import { part } from './parts.mjs';

// Blake's hitch: the classic arborist tree-climbing friction hitch tied directly with the tail of the climbing line.
// Four upward coils around the standing line, then the tail drops down behind the bridge
// and tucks upward cleanly through the bottom two coils!

const R = 0.22;            // vertical standing climbing rope radius
const r = 0.062;           // hitch tail radius
const Rw = R + r + 0.014;
const ax = { origin: [0, 0, 0], dir: [0, 1, 0], n0: [0, 0, 1], n90: [1, 0, 0] };

function build() {
  const pitch = 0.26;
  return join(
    // Bridge coming from climber's harness at bottom-right up to coil 1
    line([[0.65, -1.85, Rw + 0.18], [0.42, -1.05, Rw + 0.18], [0.18, -0.56, Rw + 0.18], [0, -0.36, Rw + 0.18]], 0.035),
    coil(ax, [
      // Coil 1 & 2 stand proud on front (+0.18) to leave a clean tunnel for the tucked tail!
      { phi: 0, t: -0.36, lift: 0.18 },
      { phi: 90, t: -0.36 + 0.25 * pitch, lift: 0.02 },
      { phi: 270, t: -0.36 + 0.75 * pitch, lift: 0.02 },
      { phi: 360, t: -0.36 + pitch, lift: 0.18 },
      { phi: 450, t: -0.36 + 1.25 * pitch, lift: 0.02 },
      { phi: 630, t: -0.36 + 1.75 * pitch, lift: 0.02 },
      { phi: 720, t: -0.36 + 2 * pitch + 0.12, lift: 0.02 },
      // Coil 3 & 4 hug the standing line tightly above the exit gap
      { phi: 1080, t: -0.36 + 3 * pitch + 0.12 },
      { phi: 1440, t: -0.36 + 4 * pitch + 0.12 },
    ], { R: Rw, step: 6 }),
    // Tail drops down the LEFT side of the coils, passes BEHIND the lower bridge,
    // and tucks straight UP through the tunnel under coils 1 & 2, exiting cleanly between coils 2 & 3!
    line([
      [0, -0.36 + 4 * pitch + 0.12, Rw],
      [0.24, 0.92, Rw + 0.16],
      [-0.44, 0.92, Rw + 0.20],
      [-0.64, 0.12, Rw + 0.18],
      [-0.54, -0.66, Rw + 0.08],
      [-0.12, -0.84, Rw + 0.02],
      // Tuck straight UP right against the standing line (z = Rw) UNDER coils 1 & 2 (z = Rw + 0.18)!
      [-0.02, -0.46, Rw],
      [-0.02, -0.10, Rw],
      [0.02, 0.08, Rw + 0.06],
      [0.24, 0.10, Rw + 0.24],
      [0.72, 0.14, Rw + 0.28],
    ], 0.035),
  );
}

export const blakes = {
  id: 'blakes',
  name: 'Blake’s hitch',
  aka: 'Arborist climbing hitch',
  family: 'Hitches',
  set: 'arborist',
  use: 'The classic arborist tree-climbing hitch for ascending and descending on a single doubled rope. Does not bind or spill like a taut-line hitch and slides smoothly one-handed.',
  radius: r,
  objects: [cylinder({ name: 'climbing line', axis: 'y', radius: R, from: -1.9, to: 1.4, color: '#8a6a48' })],
  camera: { position: [0.6, 0.1, 6.2], target: [0, -0.2, 0] },
  view: { clipX: [-1.4, 1.4], clipY: [-1.7, 1.1] },
  tier: { yaw: -0.18, pitch: 0.18, note: 'Facing your climbing line, wrapping four coils up before tucking under the bottom two.' },
  snug: {
    transform: ([pts]) => [pts.map(([x, y, z]) => [x, y > -0.65 && y < 0.75 ? y * 0.87 : y, z])],
    pulls: [{ at: 0.05, dir: [0.3, -1, 0], text: 'Load' }, { at: 0.96, dir: [-1, 0.2, 0], text: 'Set' }],
  },
  cuesOnly: true,
  cues: [
    { at: 0.30, word: 'coils 1–2', what: 'up climbing line' },
    { at: 0.60, word: 'coils 3–4', what: 'up climbing line' },
    { at: 0.78, word: 'down behind', what: 'bridge' },
    { at: 0.90, word: 'tuck up under', what: 'bottom 2 coils' },
  ],
  strands: [{ id: 'tail', path3D: build(), color: 'white', start: 0.08, working: true }],
  parts: [
    part('standing', 'Bridge', 'Connects down to the climber’s harness.', [0, 0, 0.12]),
    part('loop', 'Bottom two coils', 'The tail will tuck up underneath these two coils.', [0, 0.12, 0.44]),
    part('loop2', 'Top two coils', 'Add friction above the tuck.', [0, 0.44, 0.74]),
    part('working', 'Drop & under-tuck', 'Drops down past the bridge and tucks up under the bottom two coils.', [0, 0.74, 1]),
  ],
  intro: 'Wrap the tail upward four times around the vertical climbing line, then tuck it back up under the bottom two wraps.',
  steps: [
    { to: 0.44, text: 'Make two loose upward wraps around the climbing line.' },
    { to: 0.74, text: 'Add two more upward wraps above them (four coils in all).' },
    { to: 0.84, text: 'Bring the tail down the side and behind the standing bridge.' },
    { to: 1, text: 'Tuck the tail cleanly upward underneath the bottom two coils.' },
    { to: 1.12, snug: true, text: 'Dress all four coils neatly stacked and test with a downward pull on the bridge.' },
  ],
  check: 'Four stacked coils with the tail running straight up underneath the bottom two coils and exiting cleanly between coils 2 and 3.',
};
