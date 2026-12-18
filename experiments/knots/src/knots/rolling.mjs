import { cylinder } from './coil.mjs';
import { part } from './parts.mjs';

// Rolling hitch (clove hitch with an extra turn on the loaded side).
// Grips a spar, rail or heavier rope against a pull along its length (here towards the left).
// Front is +z, up is +y; the rail runs along x. Angle phi: 0 front, 90 top, 180 back, 270 bottom.

const R = 0.34;           // spar radius
const r = 0.075;          // rope radius
const Rw = R + r + 0.005; // rope centre when lying on the spar
const S = -0.18, W1 = -0.54, W2 = -0.90, WR = 0.52, E = 0.16;

const smoothstep = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const onRail = (x, phiDeg, lift = 0) => {
  const p = (phiDeg * Math.PI) / 180, rr = Rw + lift;
  return [x, rr * Math.sin(p), rr * Math.cos(p)];
};

function build() {
  const pts = [];
  // Standing part leads down and left toward the load, staying below the spar before curving left.
  for (let s = 1; s > 0; s -= 0.015) {
    const x = S - 1.8 * Math.pow(s, 1.8);
    const y = -2.2 * s;
    pts.push([x, y, Rw]);
  }
  // Turn 1 on the loaded (left) side: up over the spar, round the back, shifting to W1.
  for (let a = 0; a <= 360; a += 3) {
    const x = S + (W1 - S) * smoothstep(55, 255, a);
    pts.push(onRail(x, a));
  }
  // Turn 2 on the loaded (left) side: over the top at W1, round the back, shifting to W2.
  for (let a = 363; a <= 660; a += 3) {
    const x = W1 + (W2 - W1) * smoothstep(420, 610, a);
    pts.push(onRail(x, a));
  }
  // Diagonal: lifts clear and rides over Turn 1, the standing part, and the working end.
  for (let a = 663; a < 780; a += 3) {
    const x = W2 + (WR - W2) * smoothstep(660, 780, a);
    const lift = (2 * r + 0.06) * smoothstep(660, 682, a) * (1 - smoothstep(758, 780, a));
    pts.push(onRail(x, a, lift));
  }
  // Turn 3 on the unloaded (right) side: over the spar, round the back, tucking up under the diagonal.
  for (let a = 780; a <= 1080; a += 3) {
    const x = WR + (E - WR) * smoothstep(970, 1075, a);
    pts.push(onRail(x, a));
  }
  for (let y = 0.05; y <= 2.4; y += 0.05) pts.push([E, y, Rw]);
  return pts;
}

export const rolling = {
  id: 'rolling',
  name: 'Rolling hitch',
  aka: 'Magnus / stopper hitch',
  family: 'Hitches',
  set: 'naval',
  use: 'Gripping a spar, pole or thicker rope against a pull along its length: relieving a jammed winch sheet, rigging a preventer, tying a tent guy to a pole.',
  radius: r,
  objects: [cylinder({ name: 'spar', axis: 'x', radius: R, from: -2.4, to: 2.2, color: '#8a6a48' })],
  camera: { position: [0.9, 1.0, 6.8], target: [-0.15, 0, 0] },
  view: { clipX: [-1.8, 1.4], clipY: [-1.6, 1.6] },
  tier: { yaw: -0.15, pitch: 0.25, note: 'Facing the spar with the load pulling down and left.' },
  snug: {
    transform: ([pts]) => [pts.map(([x, y, z]) => [x * 0.84, y, z])],
    pulls: [{ at: 0.16, dir: [-0.65, -0.75, 0], text: 'Load' }, { at: 0.84, dir: [0, 1, 0], text: 'Pull' }],
  },
  cues: [
    { at: 0.28, word: 'behind', what: 'spar' },
    { at: 0.50, word: 'behind', what: 'spar' },
    { at: 0.73, word: 'over', what: 'spar' },
    { at: 0.79, word: 'behind', what: 'spar' },
  ],
  strands: [{ id: 'rope', path3D: build(), color: 'white', start: 0.18, working: true }],
  parts: [
    part('standing', 'Standing part', 'Takes the pull toward the left along the spar.', [0, 0, 0.18]),
    part('loop', 'First loaded turn', 'Wraps the spar on the loaded side.', [0, 0.18, 0.40]),
    part('loop2', 'Second loaded turn', 'Adds a second gripping turn toward the pull.', [0, 0.40, 0.56]),
    part('riding', 'Diagonal', 'Crosses over the loaded turns and locks the standing part.', [0, 0.56, 0.70]),
    part('working', 'Locking turn & end', 'One turn on the unloaded side, tucked under the diagonal.', [0, 0.70, 1]),
  ],
  intro: 'The standing part leads off to the left where the load will pull.',
  steps: [
    { to: 0.40, text: 'Take the end up over the spar, round the back, and up in front on the loaded (left) side.' },
    { to: 0.56, text: 'Make a second turn round the spar on the loaded side, beside the first.' },
    { to: 0.70, text: 'Cross diagonally over the standing part to the unloaded (right) side.' },
    { to: 1, text: 'Take one turn round the spar on the right and tuck the end up under the diagonal.' },
    { to: 1.12, snug: true, text: 'Dress the turns tight together and test by pulling along the spar to the left.' },
  ],
  check: 'Two turns on the loaded side of the crossing and one turn on the unloaded side, with the diagonal pinning both ends.',
};
