import { coil, cylinder, line } from './coil.mjs';
import { cloveOn, Path3 } from './lash.mjs';
import { part } from './parts.mjs';

// Shear lashing: two poles side by side (sheer legs, an A-frame), bound so they can open like scissors.
// Pole A on the left, pole B on the right, both along y, with a small gap between them. +z is front.
// Clove hitch on A; eight turns round both poles, each laid above the last; two frapping turns through the gap,
// round the turns; clove hitch on B.

const r = 0.05;
const P = 0.3;                 // pole radius
const GAP = 0.16;              // between the poles: room for the frapping to pass
const X0 = P + GAP / 2;        // pole centres at x = -X0 and +X0
const Rw = P + r + 0.005;      // rope centre on a pole
const WRAPS = 8, PITCH = 2 * r + 0.02;

const yc = -1.5;               // starting clove hitch on A
const CS = 2.3 * r, CW = 6.8 * r;
const y0 = yc + CW + 0.45;     // the first turn starts here, at the front of A
const yEnd = y0 + WRAPS * PITCH;

// Frapping: loops in the gap (x = 0), round the turns' front and back runs.
const Zf = [Rw + 2 * r + 0.012, Rw + 4 * r + 0.024];
const yb = [y0 - 0.14, y0 - 0.25];
const yt = [yEnd + 0.16, yEnd + 0.27, yEnd + 0.38];
const rho = 0.08;

const ycB = yt.at(-1) + CW + 0.3; // finishing clove hitch on B, above everything

const A = { origin: [-X0, yc, 0], dir: [0, 1, 0], n0: [0, 0, -1], n90: [-1, 0, 0] };  // arrives at the back, heading out
const B = { origin: [X0, ycB, 0], dir: [0, 1, 0], n0: [0, 0, 1], n90: [1, 0, 0] };     // arrives at the front, heading out

const run = (p, q, step = 0.02) => {
  const n = Math.max(1, Math.ceil(Math.hypot(...p.map((v, i) => q[i] - v)) / step));
  return Array.from({ length: n + 1 }, (_, i) => p.map((v, k) => v + ((q[k] - v) * i) / n));
};

// One turn round both poles, starting at the front of A heading right, rising PITCH as it goes.
// Front run, round B, back run, round A. `stopAt` ends the turn early on the back run at that x.
function turn(y, stopAt = null) {
  const per = 2 * (2 * X0) + 2 * Math.PI * Rw;
  const pts = [];
  let s = 0;
  const at = (x, z) => pts.push([x, y + (PITCH * s) / per, z]);
  const step = 0.02;
  for (let x = -X0; x < X0; x += step, s += step) at(x, Rw);
  for (let a = 0; a < Math.PI; a += step / Rw, s += step) at(X0 + Rw * Math.sin(a), Rw * Math.cos(a));
  for (let x = X0; x > -X0; x -= step, s += step) {
    if (stopAt !== null && x <= stopAt) return pts;
    at(x, -Rw);
  }
  for (let a = Math.PI; a < 2 * Math.PI; a += step / Rw, s += step) at(-X0 + Rw * Math.sin(a), Rw * Math.cos(a));
  return pts;
}

// A frapping loop in the gap, in the (y, z) plane at x = 0: rounded rectangle corners.
const arcYZ = (cy, cz, a0, a1) => {
  const n = Math.max(3, Math.ceil(Math.abs(a1 - a0) / 8));
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    return [0, cy + rho * Math.sin(t), cz + rho * Math.cos(t)];
  });
};

function build() {
  const out = new Path3();
  // Short end comes in from behind to the back of A.
  out.push(line([[0.25, yc - CS, -1.05], [-0.12, yc - CS, -Rw - 0.06], [-X0 + 0.02, yc - CS, -Rw]]));
  out.mark('clove1');
  out.push(cloveOn(A, { R: Rw, r }));
  out.mark('lead');
  // On round A the way the turns will go (back, outside, front), out from under the diagonal,
  // up over the hitch's top turn, and down to the front: the start of the first turn.
  out.push(coil(A, [
    { phi: 718, t: CS }, { phi: 764, t: CS + 0.02 }, { phi: 788, t: CS + 0.09, lift: 2 * r + 0.035 },
    { phi: 840, t: CW + 0.14, lift: 2 * r + 0.035 }, { phi: 900, t: y0 - yc },
  ], { R: Rw }));
  for (let k = 0; k < WRAPS; k++) {
    out.mark(`wrap${k}`);
    out.push(turn(y0 + k * PITCH, k === WRAPS - 1 ? 0.12 : null));
  }
  out.mark('frap');
  // From the last turn's back run, up through the gap and over to the front: the first frapping turn.
  const last = out.points.at(-1);
  out.push(line([last, [0.06, last[1] + 0.06, -Rw + 0.06], [0.01, yt[0] - 0.08, -0.24], [0, yt[0], -0.12], [0, yt[0], 0.1]], 0.02));
  for (let k = 0; k < Zf.length; k++) {
    const Z = Zf[k], Yb = yb[k];
    // Over the top to the front, down the front, under through the gap, up the back.
    out.push(run([0, yt[k], 0.1], [0, yt[k], Z - rho]));
    out.push(arcYZ(yt[k] - rho, Z - rho, 90, 0));
    out.push(run([0, yt[k] - rho, Z], [0, Yb + rho, Z]));
    out.push(arcYZ(Yb + rho, Z - rho, 0, -90));
    out.push(run([0, Yb, Z - rho], [0, Yb, -Z + rho]));
    out.push(arcYZ(Yb + rho, -Z + rho, -90, -180));
    out.push(run([0, Yb + rho, -Z], [0, yt[k + 1] - rho, -Z]));
    out.push(arcYZ(yt[k + 1] - rho, -Z + rho, 180, 90));
    out.push(run([0, yt[k + 1], -Z + rho], [0, yt[k + 1], 0.1]));
  }
  out.mark('across');
  // Up and out to the front of B for the finishing clove hitch, heading outward.
  out.push(line([[0, yt.at(-1), 0.1], [0, yt.at(-1) + 0.03, 0.3], [-0.04, yt.at(-1) + 0.17, Rw + 0.08], [-0.1, ycB - CS - 0.1, Rw + 0.05], [-0.04, ycB - CS, Rw + 0.01], [X0 - 0.01, ycB - CS, Rw]], 0.02));
  out.mark('clove2');
  out.push(cloveOn(B, { R: Rw, r }));
  out.mark('end');
  // The end runs straight out from under the hitch's diagonal, then hangs.
  out.push(line([[X0 + 0.01, ycB + CS, Rw], [X0 + 0.45, ycB + CS, Rw], [X0 + 0.9, ycB + CS - 0.25, Rw - 0.05]], 0.02));
  return out;
}

const built = build();
export const fractions = built.fractions();
const f = fractions;

export const shear = {
  id: 'shear',
  name: 'Shear lashing',
  aka: 'Two poles side by side',
  family: 'Lashings',
  set: 'pioneering',
  use: 'Binding two poles side by side so they can be spread like scissors: sheer legs, an A-frame, a gateway, or two short poles joined end to end.',
  radius: r,
  objects: [
    cylinder({ name: 'pole A', axis: 'y', center: [-X0, 0, 0], radius: P, from: -2.4, to: 2.6, color: '#8a6a48' }),
    cylinder({ name: 'pole B', axis: 'y', center: [X0, 0, 0], radius: P, from: -2.4, to: 2.6, color: '#a07c55' }),
  ],
  camera: { position: [1.6, 1.0, 6.4], target: [0, 0, 0] },
  view: { clipX: [-1.5, 1.9], clipY: [-2.2, 2.4] },
  tier: { yaw: -0.18, pitch: 0.12, note: 'Standing in front of the two poles as you lay each turn above the last.' },
  cuesOnly: true,
  cues: [
    { at: 0.055, word: 'round', what: 'pole A' },
    { at: 0.095, word: 'under', what: 'diagonal' },
    { at: 0.155, word: 'front of', what: 'poles' },
    { at: 0.19, word: 'behind', what: 'poles' },
    { at: 0.42, word: 'above', what: 'last turn' },
    { at: 0.58, word: 'above', what: 'last turn' },
    { at: 0.705, word: 'over', what: 'wrapping turns' },
    { at: 0.755, word: 'through', what: 'gap' },
    { at: 0.92, word: 'round', what: 'pole B' },
    { at: 0.97, word: 'under', what: 'diagonal' },
  ],
  strands: [{ id: 'rope', path3D: built.points, color: 'white', start: f.clove1, working: true }],
  parts: [
    part('standing', 'Short end', 'The start of the rope.', [0, 0, f.clove1]),
    part('loop', 'Starting clove hitch', 'On one pole, below where the lashing will go.', [0, f.clove1, f.lead]),
    part('other', 'Wrapping turns', 'Eight turns round both poles, each above the last. Not too tight, so the poles can open.', [0, f.lead, f.frap]),
    part('riding', 'Frapping turns', 'Through the gap between the poles, round the wrapping turns.', [0, f.frap, f.across]),
    part('loop2', 'Finishing clove hitch', 'On the other pole, above the lashing.', [0, f.across, f.end]),
    part('working', 'End', 'Left hanging, or tucked away.', [0, f.end, 1]),
  ],
  intro: 'Two poles lie side by side with a finger’s gap between them. Start with a clove hitch on one pole.',
  steps: [
    { to: f.lead, text: 'Tie a clove hitch round one pole.' },
    { to: f.wrap2, text: 'Wrap round both poles, laying each turn just above the last.' },
    { to: f.frap, text: 'Eight turns in all. Keep them snug but not tight: the poles must still open.' },
    { to: f.across, text: 'Frapping: two turns through the gap between the poles, round the wrapping turns. Pull them firm.' },
    { to: 1, text: 'Finish with a clove hitch round the other pole.' },
  ],
  check: 'Eight turns lying side by side round both poles, frapping turns through the gap between them, and a clove hitch on each pole. Spread the poles: the lashing should tighten, not slip.',
};

export const geometry = { X0, P, GAP, Rw, y0, yEnd };
