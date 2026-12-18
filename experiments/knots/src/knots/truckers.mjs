import { coil, cylinder, join, line, smoothstep } from './coil.mjs';
import { part } from './parts.mjs';

// Trucker's hitch (wagoner's hitch): a mid-line fixed/slip pulley loop paired with an anchor rail,
// giving a 3:1 mechanical advantage for cinching cargo, roof racks or ridge lines drum-tight.
// Anchor rail stands along y at x = +1.95; standing line comes from the cargo load on the left (-3.4).

const r = 0.062;
const P = 0.24;            // anchor rail radius
const Pw = P + r + 0.012;
const post = { origin: [1.95, 0, 0], dir: [0, 1, 0], n0: [0, 0, 1], n90: [1, 0, 0] };

function build() {
  // 1. Standing line enters from left (-3.4, 0, 0) -> forms the mid-line pulley loop at x ≈ -0.65 (clean overhand collar + hanging eye below!)
  // 2. Main haul leg runs right from the pulley knot to the anchor rail at x = +1.95, wraps behind the rail,
  // 3. Returns left to pass THROUGH the hanging pulley eye at (-0.65, -0.58), and hauls back right as the 3:1 purchase tail!
  const h = 0.16;
  return join(
    // Standing line from cargo on the left -> forms a clean twisted/collared mid-line pulley eye at (-0.65, -0.52)
    line([
      [-3.4, 0.30, 0],
      [-1.85, 0.30, 0],
      [-1.05, 0.30, -h],          // passes UNDER collar return
      [-0.55, 0.28, 0],
      // Hanging pulley eye loop (x ≈ -0.65, y ∈ [-0.88, +0.28])
      [-0.22, -0.18, 0],
      [-0.24, -0.78, 0],
      [-0.65, -0.96, 0],
      [-1.08, -0.78, 0],
      [-1.05, -0.16, 0],
      [-1.05, 0.30, h],           // passes OVER standing line to lock the pulley eye!
      [-0.86, 0.72, 0],
      [-0.46, 0.72, 0],
      [-0.36, 0.30, h],           // over right neck
      [0.35, 0.30, Pw * 0.5],
      [1.95, 0.30, Pw],
    ], 0.035),
    // Around the anchor rail at x = +1.95 (front -> right -> back -> left? Wrap +phi: front -> right (+x) -> back!)
    coil(post, [
      { phi: 0, t: 0.30 },
      { phi: 90, t: 0.14 },
      { phi: 180, t: -0.12 },
    ], { R: Pw, step: 6 }),
    // Return haul line from behind anchor rail -> straight through the hanging pulley eye at (-0.65, -0.58) (back -> front!) -> hauls right!
    line([
      [1.95, -0.12, -Pw],
      [0.95, -0.26, -Pw],
      [-0.12, -0.44, -0.28],
      [-0.65, -0.56, -0.26],      // enters back of pulley eye
      [-0.65, -0.56, 0.28],       // emerges front of pulley eye (pulley turn!)
      [-0.10, -0.62, 0.34],
      [0.85, -0.62, Pw + 0.12],
      [2.15, -0.62, Pw + 0.14],
      [2.95, -0.62, Pw + 0.14],
    ], 0.035),
  );
}

export const truckers = {
  id: 'truckers',
  name: 'Trucker’s hitch',
  aka: 'Wagoner’s / lorry hitch',
  family: 'Hitches',
  set: 'camping',
  use: 'Cinching cargo on a truck bed or roof rack, or tensioning a tarp ridgeline drum-tight. The mid-line loop acts as a pulley for a 3:1 mechanical advantage before you tie off with two half hitches.',
  radius: r,
  objects: [cylinder({ name: 'anchor rail', axis: 'y', center: [1.95, 0, 0], radius: P, from: -1.2, to: 1.1, color: '#8a6a48' })],
  camera: { position: [0.3, 0.6, 7.6], target: [0.3, -0.1, 0] },
  view: { clipX: [-2.6, 2.8], clipY: [-1.3, 1.1] },
  tier: { yaw: -0.10, pitch: 0.20, note: 'Facing the cargo tie-down: pulley loop on your left, anchor rail on your right.' },
  snug: {
    transform: ([pts]) => {
      const n = pts.length - 1;
      return [pts.map(([x, y, z], i) => [x + 0.24 * smoothstep(0.84, 0.94, i / n), y, z])];
    },
    pulls: [{ at: 0.08, dir: [-1, 0, 0], text: 'Cargo' }, { at: 0.95, dir: [1, 0, 0], text: 'Haul 3:1' }],
  },
  cuesOnly: true,
  cues: [
    { at: 0.30, word: 'form', what: 'mid-line pulley loop' },
    { at: 0.60, word: 'round', what: 'anchor rail' },
    { at: 0.80, word: 'through', what: 'pulley loop' },
  ],
  strands: [{ id: 'rope', path3D: build(), color: 'white', start: 0.14, working: true }],
  parts: [
    part('standing', 'Cargo standing line', 'Runs from the load on the left.', [0, 0, 0.16]),
    part('loop', 'Pulley loop', 'Mid-line loop that multiplies your pulling force.', [0, 0.16, 0.48]),
    part('loop2', 'Anchor pass', 'Wraps around the trailer hook or anchor rail on the right.', [0, 0.48, 0.68]),
    part('working', 'Haul line (3:1)', 'Threads through the pulley loop and pulls back tight to lock off.', [0, 0.68, 1]),
  ],
  intro: 'Tie a mid-line pulley loop on the left, wrap the anchor rail on the right, then haul back through the pulley.',
  steps: [
    { to: 0.48, text: 'Form a mid-line slip or directional loop a couple of feet above the anchor rail.' },
    { to: 0.68, text: 'Take the working end down and around the anchor rail or tie-down hook.' },
    { to: 0.84, text: 'Bring the working end back up and thread it through the mid-line pulley loop.' },
    { to: 1, text: 'Pull the working end back toward the anchor to multiply your tension 3:1.' },
    { to: 1.12, snug: true, text: 'Haul hard on the purchase line, then pinch the loop and lock off with two half hitches.' },
  ],
  check: 'Clean mid-line pulley loop taking the return pass from the anchor rail so the haul leg doubles your tension.',
};
