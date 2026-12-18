import { resample, smooth } from '../geometry.mjs';

// Building blocks for knots that wrap something solid: a post, a stake, a log, or another part of the rope.

const add = (a, b) => a.map((v, i) => v + b[i]);
const scale = (a, s) => a.map((v) => v * s);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
export const smoothstep = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// Rope wound round a straight axis.
// frame: origin, dir (along the axis), n0 (where phi = 0), n90 (where phi = 90). Angles in degrees.
// keys: [{ phi, t, lift }] — t is the distance along the axis, lift raises the rope off the surface (riding turns).
// Between keys, t and lift ease smoothly; phi advances evenly.
export function coil(frame, keys, { R, step = 3 }) {
  const pts = [];
  for (let k = 0; k < keys.length - 1; k++) {
    const a = keys[k], b = keys[k + 1];
    const n = Math.max(1, Math.round(Math.abs(b.phi - a.phi) / step));
    for (let i = k === 0 ? 0 : 1; i <= n; i++) {
      const s = smoothstep(0, 1, i / n);
      const phi = ((a.phi + ((b.phi - a.phi) * i) / n) * Math.PI) / 180;
      const t = a.t + (b.t - a.t) * s;
      const rr = R + (a.lift || 0) + ((b.lift || 0) - (a.lift || 0)) * s;
      pts.push(add(add(frame.origin, scale(frame.dir, t)), add(scale(frame.n0, rr * Math.cos(phi)), scale(frame.n90, rr * Math.sin(phi)))));
    }
  }
  return pts;
}

// Rope twisted round a curved axis (another part of the rope): `turns` full turns at distance rho.
// up(i) gives the direction that counts as "outward" at axis point i, so the twists can sit on a log.
export function twist(axis, { turns, rho, phase = 0, up }) {
  const out = [];
  const n = axis.length - 1;
  for (let i = 0; i <= n; i++) {
    const p = axis[i], q = axis[Math.min(n, i + 1)], o = axis[Math.max(0, i - 1)];
    const t = norm(q.map((v, d) => v - o[d]));
    let u = up(i);
    const dot = u.reduce((s, v, d) => s + v * t[d], 0);
    u = norm(u.map((v, d) => v - dot * t[d]));
    const b = cross(t, u);
    const th = phase + (2 * Math.PI * turns * i) / n;
    out.push(add(p, add(scale(u, rho * Math.cos(th)), scale(b, rho * Math.sin(th)))));
  }
  return out;
}

// A smooth run through the given points (no sharp corners), sampled about every `step` units.
export function line(points, step = 0.04) {
  return resample(smooth(points, 16), step);
}

// Join pieces into one path, dropping a point where one piece ends exactly where the next begins.
export function join(...pieces) {
  const out = [];
  for (const p of pieces) for (const q of p) {
    const last = out.at(-1);
    if (!last || Math.hypot(...q.map((v, d) => v - last[d])) > 1e-6) out.push(q);
  }
  return out;
}

// Cylinder props. The renderer draws them; the clearance test keeps rope out of them.
export function cylinder({ name, axis, center = [0, 0, 0], radius, from, to, color }) {
  const i = { x: 0, y: 1, z: 2 }[axis];
  const gap = (p) => {
    const along = p[i] - center[i];
    if (along < from || along > to) return Infinity;
    const off = p.map((v, d) => (d === i ? 0 : v - center[d]));
    return Math.hypot(...off) - radius;
  };
  return { kind: 'cylinder', name, axis, center, radius, from, to, color, gap };
}

// Ring / hook-eye props (torus with optional hook shank). Used for anchor bends and fishing knots.
export function ring({ name, center = [0, 0, 0], major, tube, axis = 'z', color = '#767b80', shank = null }) {
  const gap = (p) => {
    const dx = p[0] - center[0], dy = p[1] - center[1], dz = p[2] - center[2];
    const [u, v, n] = axis === 'x' ? [dy, dz, dx] : axis === 'y' ? [dx, dz, dy] : [dx, dy, dz];
    let d = Math.hypot(Math.hypot(u, v) - major, n) - tube;
    if (shank) {
      const sx = p[0] - shank.x0;
      if (sx <= 0 && sx >= -shank.len) {
        d = Math.min(d, Math.hypot(p[1] - center[1], p[2] - center[2]) - tube);
      }
    }
    return d;
  };
  return { kind: 'ring', name, axis, center, major, tube, radius: major + tube, color, shank, gap };
}

// Wrap a rope around the rim of a z-axis ring prop.
// keys: [{ alpha, beta, lift }] in degrees; alpha = angle around ring (0 = +x, +90 = +y),
// beta = angle around ring tube cross-section (0 = outer +x, 90 = front +z, 180 = hole -x, 270 = back -z).
export function torusWrap(center, major, baseRho, keys, step = 5) {
  const pts = [];
  for (let k = 0; k < keys.length - 1; k++) {
    const a = keys[k], b = keys[k + 1];
    const n = Math.max(1, Math.round(Math.abs(b.beta - a.beta) / step));
    for (let i = k === 0 ? 0 : 1; i <= n; i++) {
      const s = smoothstep(0, 1, i / n);
      const alpha = ((a.alpha + (b.alpha - a.alpha) * s) * Math.PI) / 180;
      const beta = ((a.beta + ((b.beta - a.beta) * i) / n) * Math.PI) / 180;
      const rho = baseRho + (a.lift || 0) + ((b.lift || 0) - (a.lift || 0)) * s;
      const R = major + rho * Math.cos(beta);
      pts.push([center[0] + R * Math.cos(alpha), center[1] + R * Math.sin(alpha), center[2] + rho * Math.sin(beta)]);
    }
  }
  return pts;
}
