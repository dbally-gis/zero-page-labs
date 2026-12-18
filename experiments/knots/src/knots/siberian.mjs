import { coil, cylinder, join, line, smoothstep } from './coil.mjs';
import { part } from './parts.mjs';

// Siberian hitch (Evenk hitch): a quick-release slipped figure-eight hitch tied round a tree or post.
// Famous among winter campers because you can tie and release it wearing thick mittens!

const P = 0.32;
const r = 0.068;
const Pw = P + r + 0.008;
const Rh = 2 * r + 0.018;
const post = { origin: [0, 0, 0], dir: [0, 1, 0], n0: [0, 0, 1], n90: [1, 0, 0] };
const sp = { origin: [0, 0, Pw], dir: [1, 0, 0], n0: [0, 0, 1], n90: [0, 1, 0] };

function build() {
  // Standing part enters from the right along y = 0, z = Pw -> wraps around the tree/post (front -> left -> back)
  // -> returns to the standing part at x = 1.45, wraps a figure-eight collar around the standing part,
  // and tucks a quick-release draw-bight cleanly through the collar (tail exiting down-right)!
  const c = 1.45;
  return join(
    line([[4.2, 0, Pw], [0, 0, Pw]], 0.035),
    coil(post, [{ phi: 0, t: 0 }, { phi: -180, t: 0 }], { R: Pw, step: 5 }),
    line([
      [0, 0, -Pw], [0.46, 0, -Pw], [0.74, -0.24, -Pw * 0.3],
      [c - 0.56, -Rh, Pw],
    ], 0.035),
    // Collar wrap around the standing part (bottom -> front -> top -> back -> bottom -> diagonal over -> front)
    coil(sp, [
      { phi: -90, t: c - 0.56 },
      { phi: 0, t: c - 0.54 },
      { phi: 120, t: c - 0.48 },
      { phi: 270, t: c - 0.28 },
      { phi: 340, t: c + 0.16, lift: 0.34 },
      { phi: 420, t: c + 0.36, lift: 0.24 },
      { phi: 540, t: c + 0.36 },
      { phi: 650, t: c + 0.22 },
    ], { R: Rh, step: 6 }),
    // Quick-release slipped bight poked up under the diagonal collar and looping cleanly out to the top!
    line([
      [c + 0.22, Rh * Math.sin((650 * Math.PI) / 180), Pw + Rh * Math.cos((650 * Math.PI) / 180)],
      [c + 0.04, -0.14, Pw + Rh],
      [c + 0.04, 0.38, Pw + Rh],
      [c + 0.10, 0.88, Pw + Rh],
      [c + 0.56, 0.94, Pw + Rh],
      [c + 0.78, 0.56, Pw + Rh],
      // Release tail exiting down-right cleanly outside the collar!
      [c + 0.66, 0.12, Pw + Rh],
      [c + 0.88, -0.40, Pw + 0.16],
      [c + 1.38, -0.54, Pw + 0.08],
    ], 0.035),
  );
}

export const siberian = {
  id: 'siberian',
  name: 'Siberian hitch',
  aka: 'Evenk hitch',
  family: 'Hitches',
  set: 'camping',
  use: 'Anchoring the fixed end of a tarp ridgeline to a tree in cold weather. Easy to tie with mittens on, holds steady tension, and drops cleanly off the tree with one tug on the release tail.',
  radius: r,
  objects: [cylinder({ name: 'tree', axis: 'y', radius: P, from: -1.3, to: 1.3, color: '#8a6a48' })],
  camera: { position: [1.3, 1.0, 6.4], target: [0.6, 0.05, 0] },
  view: { clipX: [-0.6, 3.0], clipY: [-1.1, 1.2] },
  tier: { yaw: -0.20, pitch: 0.28, note: 'Facing the tree, holding the standing ridgeline to your right while tucking the release bight.' },
  snug: {
    transform: ([pts]) => {
      const n = pts.length - 1;
      return [pts.map(([x, y, z], i) => [x - 0.32 * smoothstep(0.36, 0.46, i / n), y, z])];
    },
    pulls: [{ at: 0.16, dir: [1, 0, 0], text: 'Load' }, { at: 0.96, dir: [1, -0.2, 0], text: 'Release' }],
  },
  cuesOnly: true,
  cues: [
    { at: 0.40, word: 'behind', what: 'tree' },
    { at: 0.66, word: 'collar round', what: 'standing line' },
    { at: 0.84, word: 'slipped bight', what: 'under collar' },
  ],
  strands: [{ id: 'rope', path3D: build(), color: 'white', start: 0.30, working: true }],
  parts: [
    part('standing', 'Standing ridgeline', 'Takes the tarp or hammock line tension.', [0, 0, 0.34]),
    part('loop', 'Tree pass', 'Wraps round behind the tree trunk.', [0, 0.34, 0.56]),
    part('loop2', 'Figure-eight collar', 'Wraps round the standing line to trap the release bight.', [0, 0.56, 0.78]),
    part('riding', 'Release bight', 'Slipped loop tucked up under the collar.', [0, 0.78, 0.90]),
    part('working', 'Release tail', 'One sharp tug pulls the bight out and frees the whole line.', [0, 0.90, 1]),
  ],
  intro: 'Wrap the ridgeline round the tree and lock it on the standing part with a slipped quick-release collar.',
  steps: [
    { to: 0.56, text: 'Pass the end round behind the tree and back in front of the standing line.' },
    { to: 0.78, text: 'Wrap a figure-eight collar around the standing line.' },
    { to: 0.90, text: 'Poke a folded bight up through the collar instead of the bare end.' },
    { to: 1, text: 'Leave the release tail hanging clearly to the right.' },
    { to: 1.12, snug: true, text: 'Slide the collar snugly toward the tree and pull the standing line tight.' },
  ],
  check: 'A tidy slipped collar on the standing line with a clear draw-loop on top and free release tail hanging below.',
};
