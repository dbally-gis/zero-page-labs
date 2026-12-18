import { coil, cylinder, join, line, smoothstep } from './coil.mjs';
import { part } from './parts.mjs';

// Round turn and two half hitches: one full extra turn round the post takes the load,
// then two half hitches on the standing part lock it.
// Post stands along y at the origin. Front is +z. The standing part comes in from the right.

const r = 0.075;
const P = 0.32;                 // post radius
const Pw = P + r + 0.006;       // rope centre on the post
const Rh = 2 * r + 0.008;       // rope centre when wrapped on the standing part
const sy = 0.22;                // y height of the standing part
const c = 1.68;                 // middle of the two half hitches along x
const S = c - 0.1, E = c + 0.1, WL = c - 0.3, WR = c + 0.3;
const L = 0.3;                  // lift of the crossing part over the turns

const post = { origin: [0, 0, 0], dir: [0, 1, 0], n0: [0, 0, 1], n90: [1, 0, 0] };
const sp = { origin: [0, sy, Pw], dir: [1, 0, 0], n0: [0, 0, 1], n90: [0, 1, 0] };

function build() {
  return join(
    line([[5.2, sy, Pw], [0, sy, Pw]]),
    // Round turn (1.5 full revolutions around the post: front -> back -> front -> back),
    // stepping down cleanly so the two turns lie side by side without touching.
    coil(post, [
      { phi: 0, t: sy },
      { phi: -180, t: 0.10 },
      { phi: -360, t: -0.08 },
      { phi: -540, t: -0.24 },
    ], { R: Pw }),
    // Back along behind, then under the standing part to come up in front of it.
    line([
      [0, -0.24, -Pw], [0.65, -0.24, -Pw], [1.08, -0.36, -Pw * 0.65],
      [S - 0.08, sy - 0.62, 0.1], [S, sy - 0.64, Pw + Rh], [S, sy - 0.26, Pw + Rh], [S, sy, Pw + Rh],
    ], 0.04),
    // First half hitch, crossing part riding over both ends, second half hitch.
    coil(sp, [
      { phi: 0, t: S }, { phi: 110, t: WL }, { phi: 300, t: WL },
      { phi: 336, t: WL + 0.12, lift: L }, { phi: 384, t: WR - 0.12, lift: L }, { phi: 420, t: WR },
      { phi: 610, t: WR }, { phi: 718, t: E },
    ], { R: Rh }),
    // Tail out, then laid along the standing part.
    line([[E, sy + 0.05, Pw + Rh], [E, sy + 0.42, Pw + Rh], [E + 0.25, sy + 0.64, Pw + 0.12], [E + 0.9, sy + 0.72, Pw + 0.05]], 0.04),
  );
}

export const roundturn = {
  id: 'roundturn',
  name: 'Round turn and two half hitches',
  aka: 'Mooring hitch',
  family: 'Hitches',
  set: 'naval',
  use: 'Mooring a boat, tying a heavy line to a piling, ring or rail. The extra full turn takes the strain so you can hold the load with one hand while tying off, and it stays easy to untie.',
  radius: r,
  objects: [cylinder({ name: 'post', axis: 'y', radius: P, from: -1.4, to: 1.4, color: '#8a6a48' })],
  camera: { position: [1.5, 1.3, 6.6], target: [0, 0, 0] },
  view: { clipX: [-0.6, 3.1], clipY: [-1.2, 1.3] },
  tier: { yaw: -0.22, pitch: 0.3, note: 'Facing the piling, holding the strain with the round turn while tying the hitches.' },
  snug: {
    transform: ([pts]) => {
      const n = pts.length - 1;
      return [pts.map(([x, y, z], i) => [x - 0.42 * smoothstep(0.57, 0.72, i / n), y, z])];
    },
    pulls: [{ at: 0.18, dir: [1, 0, 0], text: 'Pull' }, { at: 0.82, dir: [-1, 0, 0], text: 'Slide' }],
  },
  cues: [
    { at: 0.37, word: 'behind', what: 'post' },
    { at: 0.455, word: 'over', what: 'post' },
    { at: 0.54, word: 'behind', what: 'post' },
    { at: 0.65, word: 'under', what: 'standing part' },
  ],
  strands: [{ id: 'rope', path3D: build(), color: 'white', start: 0.28, working: true }],
  parts: [
    part('standing', 'Standing part', 'Runs from the load to the post.', [0, 0, 0.31]),
    part('loop', 'Round turn', 'One and a half wraps round the post; absorbs most of the load by friction.', [0, 0.31, 0.72]),
    part('loop2', 'First half hitch', 'Round the standing part, then across its own end.', [0, 0.72, 0.83]),
    part('riding', 'Second half hitch', 'Turned the same way beside the first.', [0, 0.83, 0.91]),
    part('working', 'Working end', 'Tucked under the crossing and laid along the standing part.', [0, 0.91, 1]),
  ],
  intro: 'The standing part comes in from the right to the post.',
  steps: [
    { to: 0.48, text: 'Take the end all the way round the post once, back to the front.' },
    { to: 0.57, text: 'Go round the back of the post a second time to complete the round turn.' },
    { to: 0.72, text: 'Bring the end back under the standing part and up in front of it.' },
    { to: 0.83, text: 'Go over and round the standing part, then across your own end for the first half hitch.' },
    { to: 1, text: 'Make a second half hitch the same way and tuck the end under the crossing.' },
    { to: 1.12, snug: true, text: 'Slide both hitches up towards the post and pull the standing part tight.' },
  ],
  check: 'Two full bands of rope lying side by side across the front of the post, locked by two same-way half hitches on the standing part.',
};
