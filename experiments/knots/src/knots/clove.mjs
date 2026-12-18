import { cylinder } from './coil.mjs';
import { part } from './parts.mjs';
// Clove hitch around a horizontal rail, built directly in 3D because it wraps a solid object.
// Front is +z, up is +y; the rail runs along x. Angle phi: 0 front, 90 top, 180 back, 270 bottom.
// Two wraps in the same direction; the middle part crosses diagonally over both ends.

const R = 0.34;          // rail radius
const r = 0.075;         // rope radius
const Rw = R + r + 0.004; // rope centre when lying on the rail
const S = -0.18, E = 0.18, WL = -0.52, WR = 0.52; // x of standing part, end, left wrap, right wrap

const smoothstep = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const onRail = (x, phiDeg, lift = 0) => {
  const p = (phiDeg * Math.PI) / 180, rr = Rw + lift;
  return [x, rr * Math.sin(p), rr * Math.cos(p)];
};

function build() {
  const pts = [];
  // Standing part hangs down in front of the rail.
  for (let y = -3.2; y < 0; y += 0.05) pts.push([S, y, Rw]);
  // First wrap: over the top, round the back, up the front.
  for (let a = 0; a <= 300; a += 3) pts.push(onRail(S + (WL - S) * smoothstep(0, 110, a), a));
  // The diagonal: lifts clear and rides over both the standing part and the end.
  for (let a = 303; a < 420; a += 3) {
    const x = WL + (WR - WL) * smoothstep(300, 420, a);
    const lift = (2 * r + 0.045) * smoothstep(300, 334, a) * (1 - smoothstep(386, 420, a));
    pts.push(onRail(x, a, lift));
  }
  // Second wrap, same direction, then the end tucks up under the diagonal.
  for (let a = 420; a <= 720; a += 3) pts.push(onRail(WR + (E - WR) * smoothstep(610, 715, a), a));
  for (let y = 0.05; y <= 3.0; y += 0.05) pts.push([E, y, Rw]);
  return pts;
}

export const clove = {
  id: 'clove',
  name: 'Clove hitch',
  aka: 'Two turns, one crossing',
  family: 'Hitches',
  set: 'scouting',
  use: 'Quick, adjustable hold on a rail, post or spar: starting a lashing, hanging a fender, tying off to a stanchion. It can slip on a smooth or turning post, so back it up for anything important.',
  radius: r,
  objects: [cylinder({ name: 'rail', axis: 'x', radius: R, from: -2.2, to: 2.2, color: '#8a6a48' })],
  camera: { position: [1.2, 1.0, 6.4], target: [0, 0, 0] },
  view: { clipY: [-1.7, 1.7] },
  tier: { yaw: -0.18, pitch: 0.25, note: 'Standing in front of the rail, looking slightly down as you lay the turns.' },
  // Snugging pulls the two turns closer together along the rail, keeping every point on the rail surface.
  snug: {
    transform: ([pts]) => [pts.map(([x, y, z]) => [x * 0.78, y, z])],
    pulls: [{ at: 0.19, dir: [0, -1, 0], text: 'Pull' }, { at: 0.81, dir: [0, 1, 0], text: 'Pull' }],
  },
  cues: [
    { at: 0.30, word: 'over', what: 'rail' },
    { at: 0.355, word: 'behind', what: 'rail' },
    { at: 0.61, word: 'over', what: 'rail' },
    { at: 0.665, word: 'behind', what: 'rail' },
  ],
  strands: [{ id: 'rope', path3D: build(), color: 'white', start: 0.26, working: true }],
  parts: [
    part('standing', 'Standing part', 'Hangs down; takes the load.', [0, 0, 0.26]),
    part('loop', 'First turn', 'Goes over the rail and round the back.', [0, 0.26, 0.443]),
    part('riding', 'Diagonal', 'Rides over both ends and pins them to the rail.', [0, 0.443, 0.571]),
    part('loop2', 'Second turn', 'Same direction as the first, beside it.', [0, 0.571, 0.736]),
    part('working', 'Working end', 'Tucked up under the diagonal.', [0, 0.736, 1]),
  ],
  intro: 'The standing part hangs down in front of the rail.',
  steps: [
    { to: 0.443, text: 'Take the end up over the rail, round the back and up the front.' },
    { to: 0.571, text: 'Cross diagonally over the standing part.' },
    { to: 0.736, text: 'Go over the rail again, beside the first turn, and round the back.' },
    { to: 1, text: 'Come up the front and tuck the end under the diagonal.' },
    { to: 1.12, snug: true, text: 'Pull both ends in opposite directions to trap them under the diagonal.' },
  ],
  check: 'Two turns side by side, with the diagonal crossing over both ends. The ends leave in opposite directions from under it.',
};
