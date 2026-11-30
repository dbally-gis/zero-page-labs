// 3D Gaussian splatting, small enough to train in a browser tab.
//
// Follows Kerbl et al., "3D Gaussian Splatting for Real-Time Radiance Field Rendering"
// (SIGGRAPH 2023): each blob is a 3D Gaussian with a centre, a covariance Σ, an opacity
// and a colour. To draw a view, every blob is projected to a 2D Gaussian on screen
// (Σ' = J W Σ Wᵀ Jᵀ, plus a 0.3 px blur so tiny blobs still cover a pixel), the blobs are
// sorted by depth, and each pixel stacks them front to back:
//
//   C = Σ_i c_i α_i T_i + T_end · background,   T_i = Π_{j<i} (1 − α_j),
//   α_i = min(0.99, o_i · exp(−½ dᵀ Σ'⁻¹ d)), skipped when below 1/255.
//
// Simplifications for a browser toy, said plainly on the page: one colour per blob (the
// paper uses spherical harmonics so colour can change with viewing angle), Σ = L Lᵀ from a
// lower-triangular L instead of scale + rotation, no densification or pruning, and the
// starting points come from the toy scene itself where real pipelines use structure from motion.

import { mulberry32 } from './splat-core.mjs';

export const S3 = 13; // x, y, z, L00, L10, L11, L20, L21, L22, opacity logit, r, g, b
export const LOWPASS = 0.3;
export const ALPHA_MIN = 1 / 255;
export const ALPHA_MAX = 0.99;
const sigmoid = (x) => 1 / (1 + Math.exp(-x));

/** Project every blob into a camera. Returns per-blob screen data and the depth order. */
export function project(p, n, cam, { sigmas = 3 } = {}) {
  const { R, t, fx, fy, cx, cy } = cam;
  const u = new Float32Array(n), v = new Float32Array(n), z = new Float32Array(n);
  const ka = new Float32Array(n), kb = new Float32Array(n), kc = new Float32Array(n);
  const rad = new Float32Array(n);
  const visible = [];
  for (let i = 0; i < n; i++) {
    const o = i * S3;
    const X = p[o], Y = p[o + 1], Z = p[o + 2];
    const xc = R[0] * X + R[1] * Y + R[2] * Z + t[0];
    const yc = R[3] * X + R[4] * Y + R[5] * Z + t[1];
    const zc = R[6] * X + R[7] * Y + R[8] * Z + t[2];
    if (zc < 0.2) continue;
    const s = screenCov(p, o, R, fx, fy, xc, yc, zc);
    const det = s.A * s.C - s.B * s.B;
    if (!(det > 0)) continue;
    u[i] = fx * (xc / zc) + cx; v[i] = fy * (yc / zc) + cy; z[i] = zc;
    ka[i] = s.C / det; kb[i] = -s.B / det; kc[i] = s.A / det;
    const mid = 0.5 * (s.A + s.C);
    rad[i] = sigmas * Math.sqrt(mid + Math.sqrt(Math.max(0.1, mid * mid - det)));
    if (u[i] + rad[i] < 0 || v[i] + rad[i] < 0 || u[i] - rad[i] > cam.w || v[i] - rad[i] > cam.h) continue;
    visible.push(i);
  }
  visible.sort((a, b) => z[a] - z[b]);
  return { u, v, z, ka, kb, kc, rad, order: Int32Array.from(visible) };
}

/** Screen covariance Σ' = M Σ Mᵀ + 0.3 I with M = J·R (2 × 3), and the pieces the gradient needs. */
function screenCov(p, o, R, fx, fy, xc, yc, zc) {
  const l0 = p[o + 3], l1 = p[o + 4], l2 = p[o + 5], l3 = p[o + 6], l4 = p[o + 7], l5 = p[o + 8];
  // Σ = L Lᵀ, L = [[l0,0,0],[l1,l2,0],[l3,l4,l5]]
  const S00 = l0 * l0, S01 = l0 * l1, S02 = l0 * l3;
  const S11 = l1 * l1 + l2 * l2, S12 = l1 * l3 + l2 * l4, S22 = l3 * l3 + l4 * l4 + l5 * l5;
  const iz = 1 / zc, iz2 = iz * iz;
  const J00 = fx * iz, J02 = -fx * xc * iz2, J11 = fy * iz, J12 = -fy * yc * iz2;
  const M = [
    J00 * R[0] + J02 * R[6], J00 * R[1] + J02 * R[7], J00 * R[2] + J02 * R[8],
    J11 * R[3] + J12 * R[6], J11 * R[4] + J12 * R[7], J11 * R[5] + J12 * R[8],
  ];
  // MΣ rows
  const a0 = M[0] * S00 + M[1] * S01 + M[2] * S02, a1 = M[0] * S01 + M[1] * S11 + M[2] * S12, a2 = M[0] * S02 + M[1] * S12 + M[2] * S22;
  const b0 = M[3] * S00 + M[4] * S01 + M[5] * S02, b1 = M[3] * S01 + M[4] * S11 + M[5] * S12, b2 = M[3] * S02 + M[4] * S12 + M[5] * S22;
  return {
    A: a0 * M[0] + a1 * M[1] + a2 * M[2] + LOWPASS,
    B: a0 * M[3] + a1 * M[4] + a2 * M[5],
    C: b0 * M[3] + b1 * M[4] + b2 * M[5] + LOWPASS,
    M, S: [S00, S01, S02, S11, S12, S22], J: [J00, J02, J11, J12], MS: [a0, a1, a2, b0, b1, b2],
  };
}

/**
 * Draw a view. Returns colour (RGB floats), the final transmittance per pixel and the
 * projection, which the gradient pass reuses. `opacity` scales every blob (display only).
 */
export function render(p, n, cam, bg, { opacity = 1, alphaMin = ALPHA_MIN, sigmas = 3 } = {}) {
  const { w, h } = cam;
  const pr = project(p, n, cam, { sigmas });
  const color = new Float32Array(w * h * 3);
  const T = new Float64Array(w * h).fill(1);
  for (const i of pr.order) {
    const o = i * S3;
    const op = sigmoid(p[o + 9]) * opacity;
    const cr = p[o + 10], cg = p[o + 11], cb = p[o + 12];
    const { x0, x1, y0, y1 } = bounds(pr, i, w, h);
    const a = pr.ka[i], b = pr.kb[i], c = pr.kc[i], mu = pr.u[i], mv = pr.v[i];
    for (let y = y0; y <= y1; y++) {
      const dv = y + 0.5 - mv;
      for (let x = x0; x <= x1; x++) {
        const du = x + 0.5 - mu;
        let alpha = op * Math.exp(-0.5 * (a * du * du + 2 * b * du * dv + c * dv * dv));
        if (alpha < alphaMin) continue;
        if (alpha > ALPHA_MAX) alpha = ALPHA_MAX;
        const px = y * w + x;
        const wgt = T[px] * alpha;
        color[px * 3] += wgt * cr; color[px * 3 + 1] += wgt * cg; color[px * 3 + 2] += wgt * cb;
        T[px] *= 1 - alpha;
      }
    }
  }
  for (let px = 0; px < w * h; px++) for (let k = 0; k < 3; k++) color[px * 3 + k] += T[px] * bg[k];
  return { color, T, pr };
}

function bounds(pr, i, w, h) {
  const r = pr.rad[i];
  return {
    x0: Math.max(0, Math.floor(pr.u[i] - r)), x1: Math.min(w - 1, Math.ceil(pr.u[i] + r)),
    y0: Math.max(0, Math.floor(pr.v[i] - r)), y1: Math.min(h - 1, Math.ceil(pr.v[i] + r)),
  };
}

/**
 * Loss ½ Σ (C − target)² for one view and its gradient for every parameter, computed by
 * walking the blobs back to front, the order that lets transmittance be undone exactly.
 */
export function lossAndGrad(p, n, cam, target, bg, opts = {}) {
  const { alphaMin = ALPHA_MIN, sigmas = 3 } = opts;
  const { w, h, R, fx, fy } = cam;
  const { color, T, pr } = render(p, n, cam, bg, { alphaMin, sigmas });
  const P = w * h;
  const g = new Float64Array(P * 3);
  const back = new Float64Array(P * 3); // light from everything behind the current blob
  let loss = 0;
  for (let px = 0; px < P; px++) for (let k = 0; k < 3; k++) {
    const d = color[px * 3 + k] - target[px * 3 + k];
    g[px * 3 + k] = d; loss += 0.5 * d * d;
    back[px * 3 + k] = T[px] * bg[k];
  }
  const Tcur = T; // walked back to each blob's own transmittance
  const grad = new Float32Array(n * S3);
  const order = pr.order;
  for (let oi = order.length - 1; oi >= 0; oi--) {
    const i = order[oi];
    const o = i * S3;
    const op = sigmoid(p[o + 9]);
    const cr = p[o + 10], cg = p[o + 11], cb = p[o + 12];
    const { x0, x1, y0, y1 } = bounds(pr, i, w, h);
    const a = pr.ka[i], b = pr.kb[i], c = pr.kc[i], mu = pr.u[i], mv = pr.v[i];
    let gu = 0, gv = 0, ga = 0, gb = 0, gc = 0, gop = 0, gr = 0, gg = 0, gbl = 0;
    for (let y = y0; y <= y1; y++) {
      const dv = y + 0.5 - mv;
      for (let x = x0; x <= x1; x++) {
        const du = x + 0.5 - mu;
        const e = Math.exp(-0.5 * (a * du * du + 2 * b * du * dv + c * dv * dv));
        let alpha = op * e;
        if (alpha < alphaMin) continue;
        const clamped = alpha > ALPHA_MAX;
        if (clamped) alpha = ALPHA_MAX;
        const px = y * w + x;
        const Ti = Tcur[px] / (1 - alpha);
        const g0 = g[px * 3], g1 = g[px * 3 + 1], g2 = g[px * 3 + 2];
        const k1 = 1 / (1 - alpha);
        const gAlpha = g0 * (Ti * cr - back[px * 3] * k1) + g1 * (Ti * cg - back[px * 3 + 1] * k1) + g2 * (Ti * cb - back[px * 3 + 2] * k1);
        const wgt = Ti * alpha;
        gr += g0 * wgt; gg += g1 * wgt; gbl += g2 * wgt;
        back[px * 3] += wgt * cr; back[px * 3 + 1] += wgt * cg; back[px * 3 + 2] += wgt * cb;
        Tcur[px] = Ti;
        if (clamped) continue;
        gop += gAlpha * e;
        const gq = -0.5 * gAlpha * alpha;
        gu -= gq * (2 * a * du + 2 * b * dv);
        gv -= gq * (2 * b * du + 2 * c * dv);
        ga += gq * du * du; gb += gq * du * dv; gc += gq * dv * dv;
      }
    }
    grad[o + 9] = gop * op * (1 - op);
    grad[o + 10] = gr; grad[o + 11] = gg; grad[o + 12] = gbl;
    chainGeometry(p, o, cam, R, fx, fy, a, b, c, gu, gv, ga, gb, gc, grad);
  }
  return { loss, grad, color };
}

/** From screen-space gradients (centre u, v and conic K) back to the 3D centre and L. */
function chainGeometry(p, o, cam, R, fx, fy, a, b, c, gu, gv, ga, gb, gc, grad) {
  const X = p[o], Y = p[o + 1], Z = p[o + 2];
  const t = cam.t;
  const xc = R[0] * X + R[1] * Y + R[2] * Z + t[0];
  const yc = R[3] * X + R[4] * Y + R[5] * Z + t[1];
  const zc = R[6] * X + R[7] * Y + R[8] * Z + t[2];
  const s = screenCov(p, o, R, fx, fy, xc, yc, zc);
  // K = Σ'⁻¹; dL/dΣ' = −K G_K K, with G_K = [[ga, gb], [gb, gc]] (gb is per off-diagonal entry)
  const ka0 = a * ga + b * gb, ka1 = a * gb + b * gc, kb0 = b * ga + c * gb, kb1 = b * gb + c * gc; // K·G_K
  const GA = -(ka0 * a + ka1 * b), GB = -(ka0 * b + ka1 * c), GC = -(kb0 * b + kb1 * c);
  // dL/dΣ = Mᵀ G' M, with G' = [[GA, GB], [GB, GC]]
  const M = s.M;
  const gm0 = [GA * M[0] + GB * M[3], GA * M[1] + GB * M[4], GA * M[2] + GB * M[5]];
  const gm1 = [GB * M[0] + GC * M[3], GB * M[1] + GC * M[4], GB * M[2] + GC * M[5]];
  const GS = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) GS[r][q] = M[r] * gm0[q] + M[3 + r] * gm1[q];
  // Σ = L Lᵀ → dL/dL = 2 G_Σ L (lower triangle)
  const L = [[p[o + 3], 0, 0], [p[o + 4], p[o + 5], 0], [p[o + 6], p[o + 7], p[o + 8]]];
  const GL = (r, q) => 2 * (GS[r][0] * L[0][q] + GS[r][1] * L[1][q] + GS[r][2] * L[2][q]);
  grad[o + 3] = GL(0, 0); grad[o + 4] = GL(1, 0); grad[o + 5] = GL(1, 1);
  grad[o + 6] = GL(2, 0); grad[o + 7] = GL(2, 1); grad[o + 8] = GL(2, 2);
  // dL/dM = 2 G' M Σ  (2 × 3), then M = J R → dL/dJ = (dL/dM) Rᵀ
  const MS = s.MS; // rows of MΣ
  const GM = [
    2 * (GA * MS[0] + GB * MS[3]), 2 * (GA * MS[1] + GB * MS[4]), 2 * (GA * MS[2] + GB * MS[5]),
    2 * (GB * MS[0] + GC * MS[3]), 2 * (GB * MS[1] + GC * MS[4]), 2 * (GB * MS[2] + GC * MS[5]),
  ];
  const gJ00 = GM[0] * R[0] + GM[1] * R[1] + GM[2] * R[2];
  const gJ02 = GM[0] * R[6] + GM[1] * R[7] + GM[2] * R[8];
  const gJ11 = GM[3] * R[3] + GM[4] * R[4] + GM[5] * R[5];
  const gJ12 = GM[3] * R[6] + GM[4] * R[7] + GM[5] * R[8];
  const iz = 1 / zc, iz2 = iz * iz, iz3 = iz2 * iz;
  // J depends on the camera-space centre: J00 = fx/z, J02 = −fx·x/z², J11 = fy/z, J12 = −fy·y/z²
  let gx = gJ02 * (-fx * iz2) + gu * fx * iz;
  let gy = gJ12 * (-fy * iz2) + gv * fy * iz;
  const gz = gJ00 * (-fx * iz2) + gJ02 * (2 * fx * xc * iz3) + gJ11 * (-fy * iz2) + gJ12 * (2 * fy * yc * iz3)
    - gu * fx * xc * iz2 - gv * fy * yc * iz2;
  grad[o] = R[0] * gx + R[3] * gy + R[6] * gz;
  grad[o + 1] = R[1] * gx + R[4] * gy + R[7] * gz;
  grad[o + 2] = R[2] * gx + R[5] * gy + R[8] * gz;
}

/**
 * Starting blobs: points the training photos see on surfaces, each with that pixel's colour.
 * Real pipelines get such points by matching features across photos (structure from motion);
 * the toy scene can hand them over directly.
 */
export function initFromPhotos(photos, n, seed = 1) {
  const rand = mulberry32(seed);
  const hits = [];
  for (let v = 0; v < photos.length; v++) {
    const pts = photos[v].points;
    for (let k = 0; k < pts.length; k += 3) if (!Number.isNaN(pts[k])) hits.push([v, k]);
  }
  const p = new Float32Array(n * S3);
  for (let i = 0; i < n; i++) {
    const [v, k] = hits[Math.floor(rand() * hits.length)];
    const { points, rgb } = photos[v];
    const o = i * S3;
    const s = 0.035 * (0.7 + 0.6 * rand());
    p[o] = points[k] + (rand() - 0.5) * 0.02;
    p[o + 1] = points[k + 1] + (rand() - 0.5) * 0.02;
    p[o + 2] = points[k + 2] + (rand() - 0.5) * 0.02;
    p[o + 3] = s; p[o + 4] = 0; p[o + 5] = s; p[o + 6] = 0; p[o + 7] = 0; p[o + 8] = s;
    p[o + 9] = 0;
    p[o + 10] = rgb[k]; p[o + 11] = rgb[k + 1]; p[o + 12] = rgb[k + 2];
  }
  return p;
}

const LR3 = [0.0016, 0.0016, 0.0016, 0.0012, 0.0012, 0.0012, 0.0012, 0.0012, 0.0012, 0.05, 0.02, 0.02, 0.02];

export function createFit3D(photos, cams, bg, n, { seed = 1, steps = 1800 } = {}) {
  return {
    photos, cams, bg, n, steps, t: 0, rand: mulberry32(seed + 99),
    p: initFromPhotos(photos, n, seed),
    m: new Float32Array(n * S3), v: new Float32Array(n * S3),
  };
}

/** One Adam step on one randomly chosen training photo. Returns that photo's loss. */
export function step3D(fit) {
  const view = Math.floor(fit.rand() * fit.cams.length);
  const { loss, grad } = lossAndGrad(fit.p, fit.n, fit.cams[view], fit.photos[view].rgb, fit.bg);
  fit.t += 1;
  const ease = 0.1 + 0.45 * (1 + Math.cos(Math.PI * Math.min(1, fit.t / fit.steps)));
  const b1 = 0.9, b2 = 0.999, c1 = 1 - b1 ** fit.t, c2 = 1 - b2 ** fit.t;
  const { p, m, v } = fit;
  for (let k = 0; k < fit.n * S3; k++) {
    const gk = grad[k];
    m[k] = b1 * m[k] + (1 - b1) * gk;
    v[k] = b2 * v[k] + (1 - b2) * gk * gk;
    p[k] -= LR3[k % S3] * ease * (m[k] / c1) / (Math.sqrt(v[k] / c2) + 1e-12);
  }
  for (let i = 0; i < fit.n; i++) {
    const o = i * S3;
    p[o + 9] = Math.min(8, Math.max(-8, p[o + 9]));
    for (const d of [3, 5, 8]) if (Math.abs(p[o + d]) < 0.004) p[o + d] = p[o + d] < 0 ? -0.004 : 0.004; // keep L invertible
    for (let k = 10; k < 13; k++) p[o + k] = Math.min(1, Math.max(0, p[o + k]));
  }
  return loss;
}
