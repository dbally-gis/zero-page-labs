import { cylinder, line, smoothstep } from './coil.mjs';
import { cloveOn, Path3 } from './lash.mjs';
import { part } from './parts.mjs';

// Diagonal lashing: binds two crossed spars that tend to spring apart (completes the Scouting lashing trio
// alongside square and shear lashings).
// Upright runs along y (z = 0); crossbar runs along x in front (z = zc = P + Pc).
// Sequence: timber-style collar around both spars, 3 diagonal turns across axis A (+x/+y to -x/-y),
// 3 diagonal turns across axis B (-x/+y to +x/-y), 2 frapping turns between the spars, clove hitch finish!

const r = 0.05;
const P = 0.3;
const Pc = 0.3;
const zc = P + Pc;
const ON = 0.008;
const Rw = P + r + ON;
const Rc = Pc + r + ON;

const deg = Math.PI / 180;
const steps = (a0, a1, per = 5) => {
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / per));
  return Array.from({ length: n + 1 }, (_, i) => (a0 + ((a1 - a0) * i) / n) * deg);
};
const run = (p, q, step = 0.025) => {
  const n = Math.max(1, Math.ceil(Math.hypot(...p.map((v, i) => q[i] - v)) / step));
  return Array.from({ length: n + 1 }, (_, i) => p.map((v, k) => v + ((q[k] - v) * i) / n));
};

// Crossbar front arc at x (theta: -90 bottom -> 0 front -> +90 top)
const cbar = (x, a0, a1, lift = 0) => steps(a0, a1).map((t) => [x, (Rc + lift) * Math.sin(t), zc + (Rc + lift) * Math.cos(t)]);
// Upright back arc at y (phi: 0 right -> 90 back -> 180 left)
const up = (y, a0, a1, lift = 0) => steps(a0, a1).map((t) => [(Rw + lift) * Math.cos(t), y, -(Rw + lift) * Math.sin(t)]);

const zGapBack = zc - Rc - 0.002;
const zGapFront = Rw + 0.008;
const frapZ = (y, dk) => zGapBack + (zGapFront - zGapBack) * smoothstep(0.5, dk, Math.abs(y));
const rect = (x0, y0, x1, y1, z, step = 0.025) => run([x0, y0, 0], [x1, y1, 0], step).map(([x, y]) => [x, y, z(x, y)]);

const xc = 1.98; // finishing clove hitch on right crossbar
const CS = 2.3 * r;

function build() {
  const out = new Path3();
  const s = 0.72;
  const zf = zc + Rc;
  const zb = -Rw;
  const zfB = zf + 0.14;
  const zbB = zb - 0.14;

  // 1. Timber-hitch-style starting collar entering below-left and pulling both spars together into Diagonal A
  const d0 = -0.115;
  out.push(line([[-0.95, -1.55, zb], [0.15, -1.32, zb], [s + d0, -s + d0 - 0.18, zb], [s + d0, -s + d0 - 0.18, zf], [s + d0, -s + d0, zf]], 0.025));
  out.mark('start');

  // 2. Three parallel diagonal turns along Diagonal A: (+x,-y) <-> (-x,+y), cleanly spaced perpendicularly by 0.163!
  for (let k = 0; k < 3; k++) {
    const d = (k - 1) * 0.115;
    const br = [s + d, -s + d];
    const tl = [-s + d, s + d];
    out.mark(`diagA${k}`);
    out.push(run([br[0], br[1], zf], [tl[0], tl[1], zf]));
    out.push(run([tl[0], tl[1], zf], [tl[0], tl[1], zb]));
    out.push(run([tl[0], tl[1], zb], [br[0], br[1], zb]));
    if (k < 2) {
      const dn = k * 0.115;
      out.push(run([br[0], br[1], zb], [s + dn, -s + dn, zf]));
    }
  }

  // 3. Transition behind lower crotch cleanly into Diagonal B: (-x,-y) <-> (+x,+y), riding outside Diag A on front & back!
  out.mark('diagB');
  const dA2 = 0.115;
  out.push(line([
    [s + dA2, -s + dA2, zb],
    [s + dA2, -1.04, zbB],
    [-s - d0, -1.04, zbB],
    [-s - d0, -1.04, zfB],
    [-s - d0, -s + d0, zfB],
  ], 0.025));

  for (let k = 0; k < 3; k++) {
    const d = (k - 1) * 0.115;
    const bl = [-s - d, -s + d];
    const tr = [s - d, s + d];
    out.push(run([bl[0], bl[1], zfB], [tr[0], tr[1], zfB]));
    out.push(run([tr[0], tr[1], zfB], [tr[0], tr[1], zbB]));
    out.push(run([tr[0], tr[1], zbB], [bl[0], bl[1], zbB]));
    if (k < 2) {
      const dn = k * 0.115;
      out.push(run([bl[0], bl[1], zbB], [-s - dn, -s + dn, zfB]));
    }
  }

  // 4. Two frapping turns between the spars around all diagonal wraps (using square lashing's smooth frapZ gap!)
  out.mark('frap');
  const dB2 = 0.115;
  const f0 = 1.22;
  out.push(line([
    [-s - dB2, -s + dB2, zbB],
    [-f0, -f0, zbB],
    [-f0, -f0, frapZ(-f0, f0)],
  ], 0.025));

  for (let k = 0; k < 2; k++) {
    const f = f0 + k * 0.14;
    const zfFn = (_, y) => frapZ(y, f);
    out.push(rect(-f, -f, f, -f, zfFn));
    if (k === 0) {
      out.push(rect(f, -f, f, f, zfFn));
      out.push(rect(f, f, -f, f, zfFn));
      const fn = f + 0.14;
      out.push(run([-f, f, 0], [-fn, -fn, 0], 0.025).map(([x, y]) => [x, y, frapZ(y, fn)]));
    } else {
      out.push(rect(f, -f, f, -0.45, zfFn));
    }
  }

  // 5. Lead behind the crossbar to the finishing clove hitch (same clean lead as square lashing!)
  out.mark('clove2');
  const fEnd = f0 + 0.14;
  out.push(line([
    [fEnd, -0.45, frapZ(0.45, fEnd)],
    [fEnd + 0.03, -0.30, zGapBack],
    [fEnd + 0.25, -0.15, zGapBack],
    [xc - CS - 0.08, -0.06, zc - Rc],
    [xc - CS, -0.01, zc - Rc],
  ], 0.025));
  out.push(cloveOn({ origin: [xc, 0, zc], dir: [1, 0, 0], n0: [0, 0, -1], n90: [0, 1, 0] }, { R: Rc, r }));
  out.push(line([[xc + CS, 0.02, zc - Rc], [xc + CS, 0.45, zc - Rc], [xc + CS + 0.01, 0.95, zc - Rc - 0.06]], 0.025));

  return { pts: out.points, f: out.fractions() };
}

const built = build();

export const diagonal = {
  id: 'diagonal',
  name: 'Diagonal lashing',
  aka: 'X-lashing / trestle brace',
  family: 'Lashings',
  set: 'pioneering',
  use: 'Pulling two crossed spars together when they tend to spring apart—such as the X-braces of a pioneering tower, bridge or camp trestle. Completes the classic scouting lashing trio.',
  radius: r,
  objects: [
    cylinder({ name: 'upright', axis: 'y', center: [0, 0, 0], radius: P, from: -2.2, to: 2.2, color: '#8a6a48' }),
    cylinder({ name: 'crossbar', axis: 'x', center: [0, 0, zc], radius: Pc, from: -2.2, to: 2.8, color: '#9c7c58' }),
  ],
  camera: { position: [1.5, 1.1, 8.2], target: [0.2, 0, zc / 2] },
  view: { clipX: [-2.1, 2.6], clipY: [-2.0, 2.0] },
  tier: { yaw: -0.18, pitch: 0.24, note: 'Facing the crossed spars, pulling the first diagonal tight before crossing with the second.' },
  cuesOnly: true,
  cues: [
    { at: built.f.start * 0.7, word: 'timber collar', what: 'round both spars' },
    { at: (built.f.diagA0 + built.f.diagB) / 2, word: '3× turns', what: 'diagonal A' },
    { at: (built.f.diagB + built.f.frap) / 2, word: '3× turns', what: 'diagonal B (X)' },
    { at: (built.f.frap + built.f.clove2) / 2, word: '2× frapping', what: 'between spars' },
    { at: built.f.clove2 + 0.04, word: 'clove hitch', what: 'on crossbar' },
  ],
  strands: [{ id: 'rope', path3D: built.pts, color: 'white', start: built.f.start * 0.35, working: true }],
  parts: [
    part('standing', 'Starting collar', 'Draws both spars tightly together across the crotch.', [0, 0, built.f.diagA0]),
    part('loop', 'First diagonal (3×)', 'Three parallel turns across the first diagonal axis.', [0, built.f.diagA0, built.f.diagB]),
    part('loop2', 'Second diagonal (3×)', 'Three crossing turns forming a crisp X across the front.', [0, built.f.diagB, built.f.frap]),
    part('riding', 'Frapping turns (2×)', 'Cinched tightly between the two spars to remove all slack.', [0, built.f.frap, built.f.clove2]),
    part('working', 'Finishing clove hitch', 'Locks off securely on the crossbar.', [0, built.f.clove2, 1]),
  ],
  intro: 'Start with a collar across both spars, lay three turns on each diagonal to form an X, frap twice between the spars, and lock with a clove hitch.',
  steps: [
    { to: built.f.diagA0, text: 'Begin with a diagonal collar around both spars to pull them tight together.' },
    { to: built.f.diagB, text: 'Lay three tight turns across the first diagonal.' },
    { to: built.f.frap, text: 'Change direction and lay three crossing turns across the opposite diagonal, forming an X.' },
    { to: built.f.clove2, text: 'Make two tight frapping turns between the spars around the lashing.' },
    { to: 1, text: 'Finish with a clove hitch around the crossbar.' },
  ],
  check: 'Three diagonal turns each way forming a tight X across the crossing, two frapping turns between the spars, locked with a clove hitch.',
};
