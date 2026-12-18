import { coil, cylinder, join, line, smoothstep } from './coil.mjs';
import { part } from './parts.mjs';

// Two half hitches: round a post, then two hitches round the standing part.
// Together the two hitches form a clove hitch on the standing part.
// Post stands along y at the origin. Front is +z. The standing part comes in from the right.

const r = 0.075;
const P = 0.32;                 // post radius
const Pw = P + r + 0.005;       // rope centre on the post
const Rh = 2 * r + 0.006;       // rope centre when wrapped on the standing part
const c = 1.55;                 // middle of the hitches along the standing part
const S = c - 0.1, E = c + 0.1, WL = c - 0.3, WR = c + 0.3;
const L = 0.3;                  // how far the crossing part rides above the turns

const post = { origin: [0, 0, 0], dir: [0, 1, 0], n0: [0, 0, 1], n90: [1, 0, 0] };
const sp = { origin: [0, 0, Pw], dir: [1, 0, 0], n0: [0, 0, 1], n90: [0, 1, 0] };

function build() {
  return join(
    line([[5.2, 0, Pw], [0, 0, Pw]]),
    // Round the post: front, left side, back.
    coil(post, [{ phi: 0, t: 0 }, { phi: -180, t: 0 }], { R: Pw }),
    // Back along behind, then under the standing part to come up in front of it.
    line([[0, 0, -Pw], [0.6, 0, -Pw], [1.0, -0.2, -Pw * 0.7], [S - 0.08, -0.55, 0.1], [S, -0.6, Pw + Rh], [S, -0.25, Pw + Rh], [S, 0, Pw + Rh]], 0.04),
    // First hitch, crossing part riding over both ends, second hitch.
    coil(sp, [
      { phi: 0, t: S }, { phi: 110, t: WL }, { phi: 300, t: WL },
      { phi: 336, t: WL + 0.12, lift: L }, { phi: 384, t: WR - 0.12, lift: L }, { phi: 420, t: WR },
      { phi: 610, t: WR }, { phi: 718, t: E },
    ], { R: Rh }),
    // Tail out, then laid along the standing part.
    line([[E, 0.05, Pw + Rh], [E, 0.4, Pw + Rh], [E + 0.25, 0.62, Pw + 0.12], [E + 0.9, 0.7, Pw + 0.05]], 0.04),
  );
}

export const halfhitches = {
  id: 'halfhitches',
  name: 'Two half hitches',
  aka: 'Tie up to a post or ring',
  family: 'Hitches',
  set: 'scouting',
  use: 'Tying a line to a post, ring or tree: a tent guy, a boat painter, a clothesline. Quick to tie and to untie when slack.',
  radius: r,
  objects: [cylinder({ name: 'post', axis: 'y', radius: P, from: -1.4, to: 1.4, color: '#8a6a48' })],
  camera: { position: [1.4, 1.3, 6.4], target: [0, 0, 0] },
  view: { clipX: [-0.6, 3.0], clipY: [-1.2, 1.2] },
  tier: { yaw: -0.22, pitch: 0.32, note: 'Facing the post, looking slightly down at the standing part.' },
  // Snugging slides both hitches along the standing part towards the post.
  snug: {
    transform: ([pts]) => {
      const n = pts.length - 1;
      return [pts.map(([x, y, z], i) => [x - 0.42 * smoothstep(0.49, 0.65, i / n), y, z])];
    },
    pulls: [{ at: 0.23, dir: [1, 0, 0], text: 'Pull' }, { at: 0.78, dir: [-1, 0, 0], text: 'Slide' }],
  },
  cues: [
    { at: 0.44, word: 'behind', what: 'post' },
    { at: 0.59, word: 'under', what: 'standing part' },
  ],
  strands: [{ id: 'rope', path3D: build(), color: 'white', start: 0.33, working: true }],
  parts: [
    part('standing', 'Standing part', 'Runs from the load to the post.', [0, 0, 0.38]),
    part('loop', 'Post turn', 'Takes the strain off the hitches.', [0, 0.38, 0.67]),
    part('loop2', 'First half hitch', 'Round the standing part, then across its own end.', [0, 0.67, 0.8]),
    part('riding', 'Second half hitch', 'The same again, turned the same way.', [0, 0.8, 0.89]),
    part('working', 'Working end', 'Tucked under the crossing, then laid along the standing part.', [0, 0.89, 1]),
  ],
  intro: 'The standing part comes in from the right to the post.',
  steps: [
    { to: 0.48, text: 'Take the end round the post.' },
    { to: 0.67, text: 'Bring it back under the standing part and up in front of it.' },
    { to: 0.8, text: 'Go over and round the standing part, then across your own end. That is the first half hitch.' },
    { to: 1, text: 'Make the second the same way, round the standing part, and tuck the end under the crossing.' },
    { to: 1.12, snug: true, text: 'Slide both hitches up towards the post and pull the standing part tight.' },
  ],
  check: 'Two hitches side by side on the standing part, turned the same way. Slid together, they make a clove hitch.',
};
