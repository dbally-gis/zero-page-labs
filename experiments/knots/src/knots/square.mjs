import { cylinder, line, smoothstep } from './coil.mjs';
import { cloveOn, Path3 } from './lash.mjs';
import { part } from './parts.mjs';

// Square lashing: binds two spars that cross at right angles.
// Upright along y at the origin; the crossbar along x lies in front of it, touching (+z is front).
// Each wrapping turn hugs the spars: half a turn round the front of the crossbar, a short run back through
// the angle between the spars, half a turn round the back of the upright, and so on round the crossing.
// Each turn lies outside the last on the crossbar and inside the last on the upright, which keeps the short
// runs at the corners lying side by side instead of crossing.

const r = 0.05;               // rope radius
const P = 0.3;                // upright radius
const Pc = 0.3;               // crossbar radius
const zc = P + Pc;            // crossbar centre, in front of the upright
const ON = 0.005;             // rope lying on a spar
const Rw = P + r + ON;        // rope centre on the upright
const Rc = Pc + r + ON;       // rope centre on the crossbar

const WRAPS = 3, FRAPS = 3; // the third frapping pass only runs to where the rope leaves for the finishing hitch
const S = 0.2;               // spacing between turns (wider than the rope so the corner runs stay apart)
const a = Array.from({ length: WRAPS }, (_, i) => Rw + 0.06 + i * S);                // x on the crossbar: outward
const b = Array.from({ length: WRAPS }, (_, i) => Rc + 0.06 + (WRAPS - 1 - i) * S);  // y on the upright: inward

// Frapping turns: between the spars, round the corner runs. Behind the crossbar at the sides,
// in front of the upright at the top and bottom.
const zGapBack = zc - Rc - 0.002;
const zGapFront = Rw + 0.008;
const rho = 0.1;
const c = Array.from({ length: FRAPS }, (_, i) => 0.69 + i * 0.13);
const d = Array.from({ length: FRAPS }, (_, i) => 0.69 + i * 0.13);
const frapZ = (y, dk) => zGapBack + (zGapFront - zGapBack) * smoothstep(0.5, dk, Math.abs(y));

const yc = -1.55;             // middle of the starting clove hitch
const xc = 1.55;              // middle of the finishing clove hitch
const CS = 2.3 * r;           // where the rope enters and leaves a clove hitch, from its middle

const deg = Math.PI / 180;
const steps = (a0, a1, per = 4) => {
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / per));
  return Array.from({ length: n + 1 }, (_, i) => (a0 + ((a1 - a0) * i) / n) * deg);
};
// Round the front of the crossbar at x, theta from a0 to a1 (0 = front, 90 = top, -90 = bottom).
const crossbar = (x, a0, a1) => steps(a0, a1).map((t) => [x, Rc * Math.sin(t), zc + Rc * Math.cos(t)]);
// Round the back of the upright at height y, phi from a0 to a1 (0 = right side, 90 = back, 180 = left side).
const upright = (y, a0, a1) => steps(a0, a1).map((t) => [Rw * Math.cos(t), y, -Rw * Math.sin(t)]);
// A short straight run, sampled finely.
const run = (p, q, step = 0.02) => {
  const n = Math.max(1, Math.ceil(Math.hypot(...p.map((v, i) => q[i] - v)) / step));
  return Array.from({ length: n + 1 }, (_, i) => p.map((v, k) => v + ((q[k] - v) * i) / n));
};
const rect = (x0, y0, x1, y1, z, step = 0.02) => run([x0, y0, 0], [x1, y1, 0], step).map(([x, y]) => [x, y, z(x, y)]);
const corner = (cx, cy, a0, a1, z) => steps(a0, a1, 6).map((t) => [cx + rho * Math.cos(t), cy + rho * Math.sin(t)]).map(([x, y]) => [x, y, z(x, y)]);

function build() {
  const out = new Path3();
  // Short end, then a clove hitch round the upright below the crossbar. It arrives in front, heading right.
  out.push(line([[-1.05, yc - CS, Rw], [-0.4, yc - CS, Rw], [-0.02, yc - CS, Rw]]));
  out.mark('clove1');
  out.push(cloveOn({ origin: [0, yc, 0], dir: [0, 1, 0], n0: [0, 0, 1], n90: [1, 0, 0] }, { R: Rw, r }));
  out.mark('lead');
  // Up the front to the crossbar.
  out.push(line([[0.03, yc + CS, Rw], [0.3, yc + CS - 0.01, Rw + 0.02], [0.5, yc + CS + 0.03, Rw + 0.08], [0.5, -1.05, 0.8], [a[0], -0.55, zc + Rc - 0.005], [a[0], -0.1, zc + Rc], [a[0], 0, zc + Rc]], 0.02));

  for (let k = 0; k < WRAPS; k++) {
    out.mark(`wrap${k}`);
    const A = a[k], B = b[k], last = k === WRAPS - 1;
    // Up the front of the crossbar on the right (the first turn starts at the front).
    out.push(crossbar(A, k === 0 ? 0 : -90, 90));
    // Back through the angle between the spars, round the back of the upright above the crossbar.
    out.push(run([A, Rc, zc], [Rw, B, 0]));
    out.push(upright(B, 0, 180));
    // Forward again, and down the front of the crossbar on the left.
    out.push(run([-Rw, B, 0], [-A, Rc, zc]));
    out.push(crossbar(-A, 90, -90));
    if (!last) {
      // Back, round the back of the upright below the crossbar, and forward to the next turn, further out.
      out.push(run([-A, -Rc, zc], [-Rw, -B, 0]));
      out.push(upright(-B, 180, 0));
      out.push(run([Rw, -B, 0], [a[k + 1], -Rc, zc]));
    } else {
      // The last turn leaves the crossbar and drops between the spars: the first frapping turn.
      out.mark('frap');
      // It comes down outside the corner runs and joins the frapping at its left side.
      out.push(line([[-A, -Rc, zc], [-A + 0.01, -0.45, 0.5], [-0.74, -0.55, 0.41], [-c[0], -d[0] + rho, frapZ(d[0] - rho, d[0])]], 0.02));
      out.push(corner(-c[0] + rho, -d[0] + rho, 180, 270, (x, y) => frapZ(y, d[0])));
    }
  }

  for (let k = 0; k < FRAPS; k++) {
    const C = c[k], D = d[k], last = k === FRAPS - 1;
    const z = (x, y) => frapZ(y, D);
    const xFrom = -C + rho;
    out.push(rect(xFrom, -D, C - rho, -D, z));
    out.push(corner(C - rho, -D + rho, -90, 0, z));
    if (!last) {
      out.push(rect(C, -D + rho, C, D - rho, z));
      out.push(corner(C - rho, D - rho, 0, 90, z));
      // Across the top, stepping out to the next turn's width on the left.
      const Cn = c[k + 1];
      out.push(rect(C - rho, D, -Cn + rho, D, z));
      out.push(corner(-Cn + rho, D - rho, 90, 180, z));
      const zn = (x, y) => frapZ(y, d[k + 1]);
      out.push(rect(-Cn, D - rho, -Cn, -d[k + 1] + rho, (x, y) => (y > 0 ? z(x, y) : zn(x, y))));
      out.push(corner(-Cn + rho, -d[k + 1] + rho, 180, 270, zn));
    } else {
      out.push(rect(C, -D + rho, C, -0.45, z));
    }
  }

  out.mark('across');
  // Behind the crossbar to the finishing clove hitch, which arrives at the back heading up.
  const C = c.at(-1);
  out.push(line([[C, -0.45, frapZ(0.45, d.at(-1))], [C + 0.03, -0.3, zGapBack], [C + 0.25, -0.15, zGapBack], [xc - CS - 0.08, -0.06, zc - Rc], [xc - CS, -0.01, zc - Rc]], 0.02));
  out.mark('clove2');
  out.push(cloveOn({ origin: [xc, 0, zc], dir: [1, 0, 0], n0: [0, 0, -1], n90: [0, 1, 0] }, { R: Rc, r }));
  out.mark('end');
  // The end, laid up the back of the crossbar out of the way.
  out.push(line([[xc + CS, 0.02, zc - Rc], [xc + CS, 0.45, zc - Rc], [xc + CS + 0.01, 0.95, zc - Rc - 0.06]], 0.02));
  return out;
}

const built = build();
const path3D = built.points;
export const fractions = built.fractions();
const f = fractions;

export const square = {
  id: 'square',
  name: 'Square lashing',
  aka: 'Spars crossing at right angles',
  family: 'Lashings',
  set: 'pioneering',
  use: 'Binding two poles that cross at right angles and bear on each other: a camp gadget, a flagpole frame, a trestle, a table.',
  radius: r,
  objects: [
    cylinder({ name: 'upright', axis: 'y', center: [0, 0, 0], radius: P, from: -2.3, to: 1.8, color: '#8a6a48' }),
    cylinder({ name: 'crossbar', axis: 'x', center: [0, 0, zc], radius: Pc, from: -2.0, to: 2.3, color: '#a07c55' }),
  ],
  camera: { position: [2.4, 1.7, 6.0], target: [0, 0, 0] },
  view: { clipX: [-1.4, 2.1], clipY: [-2.0, 1.2] },
  tier: { yaw: -0.25, pitch: 0.1, note: 'Standing in front of the crossing, slightly to the right.' },
  cuesOnly: true,
  cues: [
    { at: 0.068, word: 'over', what: 'short end' },
    { at: 0.105, word: 'behind', what: 'upright' },
    { at: 0.172, word: 'front of', what: 'crossbar' },
    { at: 0.212, word: 'behind', what: 'upright' },
    { at: 0.25, word: 'front of', what: 'crossbar' },
    { at: 0.33, word: 'outside', what: 'crossbar' },
    { at: 0.365, word: 'inside', what: 'upright' },
    { at: 0.472, word: 'outside', what: 'crossbar' },
    { at: 0.505, word: 'inside', what: 'upright' },
    { at: 0.62, word: 'between', what: 'spars' },
    { at: 0.71, word: 'behind', what: 'crossbar' },
    { at: 0.92, word: 'round', what: 'crossbar' },
    { at: 0.97, word: 'under', what: 'diagonal' },
  ],
  strands: [{ id: 'rope', path3D, color: 'white', start: f.clove1, working: true }],
  parts: [
    part('standing', 'Short end', 'The start of the rope. Often twisted round the running part to keep it out of the way.', [0, 0, f.clove1]),
    part('loop', 'Starting clove hitch', 'On the upright, just below the crossbar.', [0, f.clove1, f.lead]),
    part('other', 'Wrapping turns', 'Three turns round both spars: in front of the crossbar, behind the upright.', [0, f.lead, f.frap]),
    part('riding', 'Frapping turns', 'Between the spars, round the wrapping turns. They pull everything tight.', [0, f.frap, f.across]),
    part('loop2', 'Finishing clove hitch', 'On the crossbar, beside the lashing.', [0, f.across, f.end]),
    part('working', 'End', 'Laid along the crossbar out of the way.', [0, f.end, 1]),
  ],
  intro: 'The crossbar lies across the front of the upright. Start with a clove hitch on the upright, just below it.',
  steps: [
    { to: f.lead, text: 'Tie a clove hitch round the upright, just below the crossbar.' },
    { to: f.wrap1, text: 'Up in front of the crossbar, behind the upright, down in front of the crossbar on the other side, behind the upright below it. That is one wrapping turn.' },
    { to: f.wrap2, text: 'A second turn the same way: outside the first on the crossbar, inside it on the upright.' },
    { to: f.frap, text: 'A third turn, the same again. Pull each turn tight as you go.' },
    { to: f.across, text: 'Frapping: two turns between the spars, round the wrapping turns. Pull them hard; they tighten the whole lashing.' },
    { to: 1, text: 'Finish with a clove hitch round the crossbar.' },
  ],
  check: 'Three wrapping turns, each outside the last on the crossbar and inside the last on the upright. Frapping turns lie between the spars, not round them. A clove hitch at each end.',
};
