import { coil, cylinder, join, line, smoothstep } from './coil.mjs';
import { part } from './parts.mjs';

// Marlinspike hitch: a temporary toggle hitch round a stick, spike or toggle.
// Used for hammock suspension and hauling tight line; pull the spike out and the knot disappears completely!

const R = 0.22;            // toggle / marlinspike radius
const r = 0.072;
const Rw = R + r + 0.012;
const spike = { origin: [0, 0, 0], dir: [1, 0, 0], n0: [0, 0, 1], n90: [0, 1, 0] };

function build() {
  // Toggle runs along x at the origin.
  // Standing part comes DOWN from the top at x = 0, goes BEHIND the toggle (at x = -0.36, z = -Rw),
  // curves across the FRONT of the standing part and toggle (forming a clean bight collar at x = 0, z = +Rw + 0.22),
  // goes BEHIND the toggle on the right (x = +0.36, z = -Rw), and exits down-right!
  // Pull the toggle out sideways -> rope immediately falls into a straight line!
  return join(
    // Standing part descending from top-center behind the toggle
    line([[0, 2.5, -Rw], [0, 0.95, -Rw], [-0.28, 0.45, -Rw], [-0.46, 0.0, -Rw]], 0.035),
    // Wrap around the front of the toggle on the left, cross OVER the standing part in front, wrap behind on the right!
    coil(spike, [
      { phi: 180, t: -0.46 },
      { phi: 270, t: -0.46 },
      { phi: 360, t: -0.34, lift: 0.16 },
      { phi: 405, t: 0.0, lift: 0.22 },
      { phi: 450, t: 0.34, lift: 0.16 },
      { phi: 540, t: 0.46 },
      { phi: 630, t: 0.46 },
    ], { R: Rw, step: 5 }),
    // Working tail drops cleanly down from behind the bottom-right of the toggle
    line([[0.46, -Rw, 0], [0.46, -0.58, -Rw], [0.22, -1.25, -Rw], [0.10, -2.4, -Rw]], 0.035),
  );
}

export const marlinspike = {
  id: 'marlinspike',
  name: 'Marlinspike hitch',
  aka: 'Toggle hitch / hammock hitch',
  family: 'Hitches',
  set: 'camping',
  use: 'Suspending a hammock from a toggle stick, rigging rope-ladder rungs, or getting a strong hand-grip on thin cord with a stick. Pull out the stick and the knot vanishes instantly.',
  radius: r,
  objects: [cylinder({ name: 'toggle', axis: 'x', radius: R, from: -1.8, to: 1.8, color: '#8a6a48' })],
  camera: { position: [0.5, 0.5, 6.0], target: [0, 0, 0] },
  view: { clipX: [-1.7, 1.7], clipY: [-1.7, 1.7] },
  tier: { yaw: -0.14, pitch: 0.22, note: 'Holding the toggle horizontally across the slip loop; pull the toggle out to release.' },
  snug: {
    transform: ([pts]) => [pts.map(([x, y, z]) => [x * 0.80, y, z])],
    pulls: [{ at: 0.10, dir: [0, 1, 0], text: 'Load' }, { at: 0.90, dir: [0, -1, 0], text: 'Hold' }],
  },
  cuesOnly: true,
  cues: [
    { at: 0.34, word: 'behind', what: 'toggle (left)' },
    { at: 0.52, word: 'over front of', what: 'toggle & standing' },
    { at: 0.70, word: 'behind', what: 'toggle (right)' },
  ],
  strands: [{ id: 'rope', path3D: build(), color: 'white', start: 0.22, working: true }],
  parts: [
    part('standing', 'Standing part', 'Takes the main load from above.', [0, 0, 0.26]),
    part('loop', 'Left toggle pass', 'Dips behind the toggle and comes up the front.', [0, 0.26, 0.44]),
    part('riding', 'Front collar', 'Rides cleanly across the front of the toggle and pins the standing part.', [0, 0.44, 0.62]),
    part('working', 'Right pass & tail', 'Dips behind the right side of the toggle and hangs down.', [0, 0.62, 1]),
  ],
  intro: 'Form a slip loop and slide a toggle stick across it so the collar pins the line against the wood.',
  steps: [
    { to: 0.44, text: 'Pass the line down behind the left side of the toggle and round underneath it.' },
    { to: 0.62, text: 'Bring the loop across the front of the toggle and over the standing part.' },
    { to: 1, text: 'Take the tail back behind the right side of the toggle and straight down.' },
    { to: 1.12, snug: true, text: 'Pull the standing part up to cinch the loop tight on the toggle.' },
  ],
  check: 'A single collar riding cleanly across the front of the toggle; slipping the toggle out leaves an unknotted rope.',
};
