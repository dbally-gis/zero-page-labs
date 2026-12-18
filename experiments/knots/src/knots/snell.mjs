import { coil, join, line, ring, smoothstep, torusWrap } from './coil.mjs';
import { helixKeys } from './shapes.mjs';
import { part } from './parts.mjs';

// Snell knot (traditional direct-pull hook snell): wraps 5 tight coils directly around the hook shank
// over the tag line so the main line pulls straight through the hook eye in line with the shank.

const r = 0.052;
const major = 0.30;
const tube = 0.072;
const ringC = [0.60, 0, 0];     // hook eye on the RIGHT, shank extending LEFT to x = -1.75!
const Rw = tube + r + 0.014;
const sy = 0.0;
const shankAx = { origin: [0, 0, 0], dir: [1, 0, 0], n0: [0, 0, 1], n90: [0, 1, 0] };

function build() {
  // Standing line comes from the right (+3.8), enters the hook eye from front-top, passes through the eye,
  // runs left along the top of the hook shank (y = +Rw) to x = -1.45, loops down under the shank,
  // and wraps 5 tight coils moving RIGHT along the shank over BOTH the shank AND the trapped line!
  const eye = torusWrap(ringC, major, Rw, [
    { alpha: 18, beta: 90 },
    { alpha: 165, beta: 180 },
    { alpha: 165, beta: 270 },
  ], 5);
  // Simpler direct pass through the right-side hook eye (hole centre at [0.60, 0, 0], left rim at x = 0.30):
  // Enter from [3.2, 0.14, Rw] -> through hole at [0.58, 0.04, 0] -> along top of shank [0.10, +Rw, 0] -> [-1.45, +Rw, 0]!
  const Rcoil = tube + 4 * r + 0.038; // clears BOTH the shank (radius tube) and the line lying on top of the shank (+Rw)!
  const xStart = -1.28, pitch = 0.22, turns = 5, xEnd = xStart + turns * pitch;
  return join(
    // Standing line enters from the right, passes cleanly through the hook eye hole and straight down the top of the shank!
    line([
      [3.2, 0.12, Rw + 0.04],
      [1.4, 0.10, Rw + 0.04],
      [0.64, 0.06, Rw + 0.02],
      [0.56, 0.04, -Rw - 0.06],
      [0.24, 0.14, -Rw - 0.08],
      [-0.06, Rw + 0.02, -0.02],
      [-0.65, Rw + 0.02, 0],
      [-1.48, Rw + 0.02, 0],
      // Double back cleanly outside the shank to start the 5 shank coils moving right toward the eye!
      [-1.68, Rw + 0.06, Rcoil * 0.65],
      [-1.64, -0.12, Rcoil],
      [xStart, 0, Rcoil],
    ], 0.035),
    // Five tight coils wrapped around BOTH the metal hook shank and the trapped line!
    coil(shankAx, helixKeys(turns, xStart, pitch), { R: Rcoil, step: 6 }),
    // Tag end exits smoothly upward along the shank (matching the coil's +y tangent at phi = 0!)
    line([
      [xEnd, 0, Rcoil],
      [xEnd + 0.14, 0.28, Rcoil * 0.7],
      [xEnd - 0.12, 0.46, Rcoil * 0.3],
      [-0.75, 0.48, 0.06],
    ], 0.035),
  );
}

export const snell = {
  id: 'snell',
  name: 'Snell knot',
  aka: 'Hook-shank snell',
  family: 'Fishing',
  set: 'fishing',
  use: 'Binding line directly onto a fishing hook shank (especially turned-eye bait hooks and circle hooks). Produces a straight-line pull that improves hook-setting angle.',
  radius: r,
  objects: [ring({ name: 'hook eye & shank', center: ringC, major, tube, axis: 'z', color: '#767b80', shank: { x0: 0.28, len: 2.2 } })],
  camera: { position: [-0.2, 0.6, 5.8], target: [-0.2, 0, 0] },
  view: { clipX: [-2.1, 2.5], clipY: [-0.9, 0.9] },
  tier: { yaw: 0.14, pitch: 0.22, note: 'Holding the hook shank horizontally with the eye on the right, coiling tightly toward the eye.' },
  snug: {
    transform: ([pts]) => {
      const n = pts.length - 1;
      return [pts.map(([x, y, z], i) => {
        const u = i / n;
        const w = smoothstep(0.42, 0.50, u) * (1 - smoothstep(0.90, 0.96, u));
        return [x + w * (-0.55 - x) * 0.18, y, z];
      })];
    },
    pulls: [{ at: 0.10, dir: [1, 0, 0], text: 'Pull' }, { at: 0.96, dir: [-1, 0, 0], text: 'Snug' }],
  },
  cuesOnly: true,
  cues: [
    { at: 0.24, word: 'through', what: 'hook eye' },
    { at: 0.38, word: 'along', what: 'hook shank' },
    { at: 0.68, word: '5× coils', what: 'round shank & line' },
  ],
  strands: [{ id: 'line', path3D: build(), color: 'white', start: 0.18, working: true }],
  parts: [
    part('standing', 'Standing line', 'Exits straight through the hook eye for a direct inline pull.', [0, 0, 0.22]),
    part('loop', 'Shank run', 'Passes through the eye and lies flat along the hook shank.', [0, 0.22, 0.45]),
    part('loop2', 'Five shank coils', 'Bind the line tightly onto the metal hook shank.', [0, 0.45, 0.90]),
    part('working', 'Tag end', 'Pulled tight under the coils and trimmed flush.', [0, 0.90, 1]),
  ],
  intro: 'Pass the line through the hook eye, lay it along the shank, and bind it down with five tight coils.',
  steps: [
    { to: 0.30, text: 'Feed the line straight through the eye of the hook.' },
    { to: 0.45, text: 'Run the line down along the length of the hook shank.' },
    { to: 0.90, text: 'Wrap five tight turns around both the shank and the line, working back toward the eye.' },
    { to: 1, text: 'Seat the tag end cleanly alongside the shank.' },
    { to: 1.12, snug: true, text: 'Moisten the coils and pull the standing line through the eye to bind the shank tight.' },
  ],
  check: 'Five even, side-by-side coils gripping the hook shank tightly with the standing line exiting straight out of the eye.',
};
