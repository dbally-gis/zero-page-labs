// A tiny still life and pinhole cameras: the "photos" the 3D splats learn from.
// Ray-traced here so the page needs no downloads: a red ball, a blue box and a
// yellow ball on a checked disc, lit by one sun with hard shadows.

export const PAPER = [0xf4 / 255, 0xf1 / 255, 0xe9 / 255];
export const TARGET = [0, 0.32, 0];

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; };

/**
 * A pinhole camera looking from `eye` at `target`. Camera axes: x right, y down, z forward,
 * so a world point p sits at R·p + t in camera space and at (fx·x/z + cx, fy·y/z + cy) on screen.
 */
export function lookAt(eye, target, fovDeg, w, h) {
  const f = norm(sub(target, eye));
  const r = norm(cross(f, [0, 1, 0]));
  const d = cross(f, r);
  const R = [...r, ...d, ...f];
  const t = [-dot(r, eye), -dot(d, eye), -dot(f, eye)];
  const fy = h / 2 / Math.tan((fovDeg * Math.PI) / 360);
  return { R, t, fx: fy, fy, cx: w / 2, cy: h / 2, w, h, eye };
}

/** A camera on a sphere around the scene: azimuth and elevation in degrees. */
export function orbit(azDeg, elDeg, w, h, { radius = 3.6, fov = 40 } = {}) {
  const az = (azDeg * Math.PI) / 180, el = (elDeg * Math.PI) / 180;
  const eye = [TARGET[0] + radius * Math.cos(el) * Math.sin(az), TARGET[1] + radius * Math.sin(el), TARGET[2] + radius * Math.cos(el) * Math.cos(az)];
  return lookAt(eye, TARGET, fov, w, h);
}

/** 20 training cameras: 14 around at 20°, 6 higher at 50°. The held-out camera sits between them. */
export function trainingCameras(w, h) {
  const cams = [];
  for (let k = 0; k < 14; k++) cams.push(orbit((360 / 14) * k, 20, w, h));
  for (let k = 0; k < 6; k++) cams.push(orbit(30 + 60 * k, 50, w, h));
  return cams;
}
export const heldOutCamera = (w, h) => orbit(360 / 28 + 3, 34, w, h);

const SPHERES = [
  { c: [-0.45, 0.42, 0.1], r: 0.42, col: [0.86, 0.14, 0.1] },
  { c: [0.38, 0.18, 0.62], r: 0.18, col: [0.96, 0.74, 0.12] },
];
const BOX = { c: [0.5, 0.3, -0.3], half: [0.3, 0.3, 0.3], turn: 0.55, col: [0.16, 0.32, 0.76] };
const FLOOR_R = 1.7;
const SUN = norm([0.55, 1, 0.4]);

function hitSphere(o, d, s) {
  const oc = sub(o, s.c);
  const b = dot(oc, d), c = dot(oc, oc) - s.r * s.r;
  const disc = b * b - c;
  if (disc < 0) return Infinity;
  const t = -b - Math.sqrt(disc);
  return t > 1e-4 ? t : Infinity;
}

function boxLocal(v, turn) { // rotate a world vector into the box's frame (about y)
  const co = Math.cos(-turn), si = Math.sin(-turn);
  return [co * v[0] + si * v[2], v[1], -si * v[0] + co * v[2]];
}
function boxWorld(v, turn) {
  const co = Math.cos(turn), si = Math.sin(turn);
  return [co * v[0] + si * v[2], v[1], -si * v[0] + co * v[2]];
}

function hitBox(o, d) {
  const lo = boxLocal(sub(o, BOX.c), BOX.turn), ld = boxLocal(d, BOX.turn);
  let t0 = -Infinity, t1 = Infinity, axis = 0;
  for (let k = 0; k < 3; k++) {
    if (Math.abs(ld[k]) < 1e-12) { if (Math.abs(lo[k]) > BOX.half[k]) return { t: Infinity }; continue; }
    let a = (-BOX.half[k] - lo[k]) / ld[k], b = (BOX.half[k] - lo[k]) / ld[k];
    if (a > b) [a, b] = [b, a];
    if (a > t0) { t0 = a; axis = k; }
    t1 = Math.min(t1, b);
  }
  if (t0 > t1 || t0 < 1e-4) return { t: Infinity };
  const n = [0, 0, 0];
  n[axis] = -Math.sign(ld[axis]);
  return { t: t0, n: boxWorld(n, BOX.turn) };
}

function hitFloor(o, d) {
  if (d[1] >= -1e-9) return Infinity;
  const t = -o[1] / d[1];
  const x = o[0] + t * d[0], z = o[2] + t * d[2];
  return t > 1e-4 && x * x + z * z <= FLOOR_R * FLOOR_R ? t : Infinity;
}

/** Nearest hit along a ray: { t, n, col } or null. */
function trace(o, d) {
  let best = { t: Infinity };
  for (const s of SPHERES) {
    const t = hitSphere(o, d, s);
    if (t < best.t) { const p = [o[0] + t * d[0], o[1] + t * d[1], o[2] + t * d[2]]; best = { t, n: norm(sub(p, s.c)), col: s.col }; }
  }
  const b = hitBox(o, d);
  if (b.t < best.t) best = { t: b.t, n: b.n, col: BOX.col };
  const tf = hitFloor(o, d);
  if (tf < best.t) {
    const x = o[0] + tf * d[0], z = o[2] + tf * d[2];
    const check = (Math.floor(x / 0.34) + Math.floor(z / 0.34)) & 1;
    best = { t: tf, n: [0, 1, 0], col: check ? [0.86, 0.8, 0.68] : [0.74, 0.66, 0.52] };
  }
  return best.t < Infinity ? best : null;
}

/** Shade one ray: Lambert light from the sun, hard shadows, a little sky fill. Returns { col, p }. */
export function shadeRay(o, d) {
  const hit = trace(o, d);
  if (!hit) return { col: PAPER, p: null };
  const p = [o[0] + hit.t * d[0], o[1] + hit.t * d[1], o[2] + hit.t * d[2]];
  const lit = Math.max(0, dot(hit.n, SUN));
  const shadow = lit > 0 && trace([p[0] + hit.n[0] * 1e-3, p[1] + hit.n[1] * 1e-3, p[2] + hit.n[2] * 1e-3], SUN) ? 0 : 1;
  const k = 0.32 + 0.68 * lit * shadow;
  return { col: hit.col.map((c) => Math.min(1, c * k)), p };
}

/** World-space direction of the ray through pixel centre (x + ½, y + ½). */
export function pixelRay(cam, x, y) {
  const dc = [(x + 0.5 - cam.cx) / cam.fx, (y + 0.5 - cam.cy) / cam.fy, 1];
  const R = cam.R;
  return norm([R[0] * dc[0] + R[3] * dc[1] + R[6] * dc[2], R[1] * dc[0] + R[4] * dc[1] + R[7] * dc[2], R[2] * dc[0] + R[5] * dc[1] + R[8] * dc[2]]);
}

/** A photo of the scene: RGB floats, plus the 3D point each pixel sees (NaN for background). */
export function photograph(cam, samples = 2) {
  const { w, h } = cam;
  const rgb = new Float32Array(w * h * 3);
  const points = new Float32Array(w * h * 3).fill(NaN);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = (y * w + x) * 3;
    for (let sy = 0; sy < samples; sy++) for (let sx = 0; sx < samples; sx++) {
      const d = pixelRay(cam, x - 0.5 + (sx + 0.5) / samples, y - 0.5 + (sy + 0.5) / samples);
      const { col, p } = shadeRay(cam.eye, d);
      for (let c = 0; c < 3; c++) rgb[k + c] += col[c] / (samples * samples);
      if (p && sx === 0 && sy === 0) { points[k] = p[0]; points[k + 1] = p[1]; points[k + 2] = p[2]; }
    }
  }
  return { rgb, points };
}
