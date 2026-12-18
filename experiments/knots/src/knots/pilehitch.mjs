import { coil, cylinder, join, line, smoothstep } from './coil.mjs';
import { part } from './parts.mjs';

// Pile hitch: fast mooring hitch dropped over the top of a vertical post or bollard.
// A folded bight wraps around the post and flips right over the top so both legs lock under the bight!

const P = 0.34;
const r = 0.072;
const Pw = P + r + 0.008;
const post = { origin: [0, 0, 0], dir: [0, 1, 0], n0: [0, 0, 1], n90: [1, 0, 0] };

function build() {
  // Standing part comes from right-bottom to the post, wraps half-way around the back,
  // drops over the top of the post as the locking collar (sitting across both front legs!),
  // and returns around the back on the lower track to exit parallel to the right!
  return join(
    // Standing part entering from the right on the upper front track (y = +0.16)
    line([[3.2, 0.16, Pw], [0, 0.16, Pw]], 0.035),
    // Upper wrap around the left and back of the post
    coil(post, [
      { phi: 0, t: 0.16 },
      { phi: -180, t: 0.16 },
      { phi: -270, t: 0.24 },
    ], { R: Pw, step: 5 }),
    // Bight flipped over the front of the post (riding cleanly OVER both horizontal legs!)
    coil(post, [
      { phi: -270, t: 0.24 },
      { phi: -315, t: 0.36, lift: 0.22 },
      { phi: -360, t: 0.0, lift: 0.26 },
      { phi: -405, t: -0.36, lift: 0.22 },
      { phi: -450, t: -0.24 },
    ], { R: Pw, step: 5 }),
    // Lower wrap back around the back of the post (y = -0.18) exiting smoothly out the right side (+x)!
    coil(post, [
      { phi: -450, t: -0.24 },
      { phi: -540, t: -0.18 },
      { phi: -630, t: -0.18 },
    ], { R: Pw, step: 5 }),
    line([[Pw, -0.18, 0], [Pw + 0.35, -0.18, Pw * 0.7], [1.1, -0.18, Pw], [3.2, -0.18, Pw]], 0.035),
  );
}

export const pilehitch = {
  id: 'pilehitch',
  name: 'Pile hitch',
  aka: 'Bollard hitch / post hitch',
  family: 'Hitches',
  set: 'naval',
  use: 'Quickly securing a mooring line or temporary guy line to a piling or bollard whose top is accessible. Tied in the middle or end of a rope in seconds and never jams.',
  radius: r,
  objects: [cylinder({ name: 'piling', axis: 'y', radius: P, from: -1.3, to: 1.1, color: '#8a6a48' })],
  camera: { position: [1.1, 1.0, 6.2], target: [0.3, 0, 0] },
  view: { clipX: [-0.7, 2.6], clipY: [-1.2, 1.1] },
  tier: { yaw: -0.20, pitch: 0.32, note: 'Standing beside the piling, dropping the folded bight over the top of the post.' },
  snug: {
    transform: ([pts]) => {
      const n = pts.length - 1;
      return [pts.map(([x, y, z], i) => {
        const u = i / n;
        const w1 = smoothstep(0.14, 0.04, u);
        const w2 = smoothstep(0.86, 0.96, u);
        return [x + 0.16 * (w1 + w2), y, z];
      })];
    },
    pulls: [{ at: 0.12, dir: [1, 0, 0], text: 'Pull' }, { at: 0.88, dir: [1, 0, 0], text: 'Pull' }],
  },
  cuesOnly: true,
  cues: [
    { at: 0.32, word: 'behind', what: 'piling' },
    { at: 0.50, word: 'collar over', what: 'front & both legs' },
    { at: 0.68, word: 'behind', what: 'piling (lower turn)' },
  ],
  strands: [{ id: 'rope', path3D: build(), color: 'white', start: 0.22, working: true }],
  parts: [
    part('standing', 'Upper leg', 'Main mooring line entering from the right.', [0, 0, 0.24]),
    part('loop', 'Upper turn', 'Wraps round behind the piling.', [0, 0.24, 0.40]),
    part('riding', 'Flipped bight collar', 'Dropped over the top of the piling to pin both legs across the front.', [0, 0.40, 0.60]),
    part('loop2', 'Lower turn', 'Wraps back round behind the piling below the upper turn.', [0, 0.60, 0.76]),
    part('working', 'Lower leg', 'Exits parallel right below the standing leg.', [0, 0.76, 1]),
  ],
  intro: 'Take a bight around the piling and drop the end of the bight right over the top of the post.',
  steps: [
    { to: 0.40, text: 'Pass the upper leg around the back of the piling.' },
    { to: 0.60, text: 'Flip the bight over the top so the collar rides across the front of both legs.' },
    { to: 0.76, text: 'Bring the lower turn back around behind the piling.' },
    { to: 1, text: 'Lead the lower leg out parallel to the right.' },
    { to: 1.12, snug: true, text: 'Pull both legs evenly to draw the front collar tight against the piling.' },
  ],
  check: 'Two parallel turns hugging the piling with a single diagonal collar riding cleanly over both legs in front.',
};
