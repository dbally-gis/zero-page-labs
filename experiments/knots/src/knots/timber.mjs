import { coil, cylinder, join, line, smoothstep, twist } from './coil.mjs';
import { part } from './parts.mjs';

// Timber hitch: for dragging or lifting a log, and for starting a diagonal lashing.
// Round the log, round the standing part, then twisted back round its own part three times.
// Log lies along x at the origin. Front is +z, up is +y. The standing part hangs below, in front.

const r = 0.075;
const G = 0.42;                  // log radius
const Gw = G + r + 0.005;        // rope lying on the log
const Gt = G + 3 * r + 0.02;     // the wrap lifted where the twists go under it
const rho = 2 * r + 0.01;        // twist radius round the wrap
const xs = -0.3;                 // standing part position along the log

const log = { origin: [0, 0, 0], dir: [1, 0, 0], n0: [0, 0, 1], n90: [0, 1, 0] };

// The wrap's x drifts right as it goes round so the turn clears the standing part.
const wrapX = (phi) => xs + 0.45 * Math.min(1, phi / 300);

function build() {
  const wrap = coil(log, [
    { phi: 0, t: xs }, { phi: 150, t: wrapX(150) },
    { phi: 175, t: wrapX(175), lift: Gt - Gw }, { phi: 285, t: wrapX(285), lift: Gt - Gw },
    { phi: 305, t: wrapX(300) },
  ], { R: Gw });
  // Half hitch round the standing part, below the log.
  const spAxis = { origin: [xs, 0, Gw], dir: [0, 1, 0], n0: [1, 0, 0], n90: [0, 0, 1] };
  const round = coil(spAxis, [{ phi: 0, t: -0.66 }, { phi: 360, t: -0.84 }], { R: 2 * r + 0.006 });
  // Twists: back along the wrap from the bottom-front, three times round it.
  // The twist axis is the lifted stretch of the wrap itself, walked backwards.
  const angle = ([, y, z]) => ((Math.atan2(y, z) * 180) / Math.PI + 360) % 360;
  const axis = wrap.filter((q) => angle(q) >= 178 && angle(q) <= 282).reverse();
  const twists = twist(axis, { turns: 3, rho, phase: 0, up: (i) => { const p = axis[i]; return [0, p[1], p[2]]; } });
  return join(
    line([[xs, -3.2, Gw], [xs, 0, Gw]]),
    wrap,
    line([wrap.at(-1), [0.12, -0.58, Gw + 0.02], [xs + 2 * r + 0.03, -0.64, Gw + 0.01], round[0]], 0.04),
    round,
    line([round.at(-1), [0.05, -0.9, Gw + 0.04], [0.3, -0.92, 0.36], twists[0]], 0.04),
    twists,
  );
}

export const timber = {
  id: 'timber',
  name: 'Timber hitch',
  aka: 'Log hitch',
  family: 'Hitches',
  set: 'scouting',
  use: 'Dragging or hoisting a log or spar, and starting a diagonal lashing. It holds while pulled and falls apart when the pull stops.',
  radius: r,
  objects: [cylinder({ name: 'log', axis: 'x', radius: G, from: -2.4, to: 2.4, color: '#8a6a48' })],
  // Seen from behind and below, where the twists are.
  camera: { position: [1.8, -2.4, -6.0], target: [0, 0, 0] },
  view: { clipX: [-1.6, 1.6], clipY: [-1.5, 0.9], diagramBack: true },
  tier: { yaw: -0.22, pitch: -0.1, note: 'Looking under and behind the log where you tuck the twists.' },
  // Snugging pulls the hitch tight below the log so the standing part traps the twists against the timber.
  snug: {
    transform: ([pts]) => {
      const n = pts.length - 1;
      return [pts.map(([x, y, z], i) => {
        const f = i / n;
        const drop = 0.22 * smoothstep(0.5, 0.56, f) * (1 - smoothstep(0.7, 0.75, f));
        return [x, y - drop, z];
      })];
    },
    pulls: [{ at: 0.2, dir: [0, -1, 0], text: 'Pull' }],
  },
  cues: [
    { at: 0.32, word: 'over', what: 'log' },
    { at: 0.41, word: 'behind', what: 'log' },
    { at: 0.72, word: 'against', what: 'log' },
  ],
  strands: [{ id: 'rope', path3D: build(), color: 'white', start: 0.26, working: true }],
  parts: [
    part('standing', 'Standing part', 'Takes the pull.', [0, 0, 0.26]),
    part('loop', 'Log turn', 'The pull squeezes the twists against the log.', [0, 0.26, 0.53]),
    part('loop2', 'Round the standing part', 'Turns the end back along its own part.', [0, 0.53, 0.73]),
    part('working', 'Twists', 'Three or more twists round its own part, following the curve of the log.', [0, 0.73, 1]),
  ],
  intro: 'The standing part hangs below the log, in front.',
  steps: [
    { to: 0.53, text: 'Pass the end over and round the log.' },
    { to: 0.69, text: 'Take it round the standing part.' },
    { to: 0.74, text: 'Bring it back to its own part, against the log.' },
    { to: 1, text: 'Twist it round its own part three times, following the log.' },
    { to: 1.12, snug: true, text: 'Pull the standing part to lock the twists against the log.' },
  ],
  check: 'The end goes round the standing part, then is twisted at least three times round its own part, all pressed against the log.',
};
