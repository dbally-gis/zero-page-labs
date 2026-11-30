// Splat Yourself: fit soft coloured ellipses ("2D Gaussian splats") to a picture.
//
// Each blob i has a centre (mx, my), two log radii (lsx, lsy), a turn (th), an opacity
// logit (op) and a colour (r, g, b). A pixel's colour is the weighted average of the
// blobs over it, with a little of the background colour mixed in where blobs are thin:
//
//   C(p) = (Σ o_i w_i(p) c_i + EPS·bg) / (Σ o_i w_i(p) + EPS)
//   w_i(p) = exp(-½ dᵀ Σ_i⁻¹ d),  d = p − centre,  Σ_i⁻¹ = R diag(1/sx², 1/sy²) Rᵀ
//
// Fitting is plain gradient descent (Adam) on the squared colour error, with
// hand-written gradients. No model weights, no network: it all runs where it is loaded.

export const STRIDE = 9; // mx, my, lsx, lsy, th, op, r, g, b
export const EPS = 0.1;
export const CUTOFF = 12.5; // skip a pixel when q > 12.5, i.e. weight below 0.2%
const MIN_SCALE = 0.35;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const sigmoid = (x) => 1 / (1 + Math.exp(-x));

/** RGBA bytes (as from getImageData) to RGB floats in 0..1. */
export function rgbaToTarget(rgba, w, h) {
  const out = new Float32Array(w * h * 3);
  for (let p = 0; p < w * h; p++) {
    out[p * 3] = rgba[p * 4] / 255;
    out[p * 3 + 1] = rgba[p * 4 + 1] / 255;
    out[p * 3 + 2] = rgba[p * 4 + 2] / 255;
  }
  return out;
}

export function meanColour(target) {
  const m = [0, 0, 0];
  const n = target.length / 3;
  for (let p = 0; p < n; p++) for (let k = 0; k < 3; k++) m[k] += target[p * 3 + k];
  return m.map((v) => v / n);
}

/** Place n blobs, more of them where the picture has edges, each coloured from the pixel under it. */
export function initSplats(target, w, h, n, seed = 1) {
  const rand = mulberry32(seed);
  const lum = new Float32Array(w * h);
  for (let p = 0; p < w * h; p++) lum[p] = 0.299 * target[p * 3] + 0.587 * target[p * 3 + 1] + 0.114 * target[p * 3 + 2];
  const imp = new Float32Array(w * h);
  let total = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const gx = lum[y * w + Math.min(x + 1, w - 1)] - lum[y * w + Math.max(x - 1, 0)];
    const gy = lum[Math.min(y + 1, h - 1) * w + x] - lum[Math.max(y - 1, 0) * w + x];
    total += Math.hypot(gx, gy);
  }
  const floor = (total / (w * h)) * 0.5 + 1e-4;
  const cdf = new Float64Array(w * h);
  let run = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const gx = lum[y * w + Math.min(x + 1, w - 1)] - lum[y * w + Math.max(x - 1, 0)];
    const gy = lum[Math.min(y + 1, h - 1) * w + x] - lum[Math.max(y - 1, 0) * w + x];
    imp[y * w + x] = Math.hypot(gx, gy) + floor;
    run += imp[y * w + x];
    cdf[y * w + x] = run;
  }
  const meanImp = run / (w * h);
  const base = Math.sqrt((w * h) / n) * 0.7;
  const p = new Float32Array(n * STRIDE);
  for (let i = 0; i < n; i++) {
    const r = rand() * run;
    let lo = 0, hi = w * h - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (cdf[mid] < r) lo = mid + 1; else hi = mid; }
    const px = lo % w, py = (lo / w) | 0;
    const s = base * Math.min(2, Math.max(0.5, Math.sqrt(meanImp / imp[lo])));
    const o = i * STRIDE;
    p[o] = px + rand();
    p[o + 1] = py + rand();
    p[o + 2] = Math.log(Math.max(MIN_SCALE, s));
    p[o + 3] = Math.log(Math.max(MIN_SCALE, s * (0.8 + 0.4 * rand())));
    p[o + 4] = rand() * Math.PI;
    p[o + 5] = 1;
    p[o + 6] = target[lo * 3];
    p[o + 7] = target[lo * 3 + 1];
    p[o + 8] = target[lo * 3 + 2];
  }
  return p;
}

/** Shape terms for blob i: inverse-covariance (a, b, c), radii, opacity and reach in pixels. */
export function shape(p, i) {
  const o = i * STRIDE;
  const sx = Math.exp(p[o + 2]), sy = Math.exp(p[o + 3]);
  const u = 1 / (sx * sx), v = 1 / (sy * sy);
  const co = Math.cos(p[o + 4]), si = Math.sin(p[o + 4]);
  return {
    mx: p[o], my: p[o + 1], sx, sy, u, v, co, si,
    a: co * co * u + si * si * v,
    b: co * si * (u - v),
    c: si * si * u + co * co * v,
    o: sigmoid(p[o + 5]),
    reach: 3.6 * Math.max(sx, sy),
  };
}

/**
 * Sum every blob's weighted colour into an out-w × out-h grid. `scale` maps fit pixels
 * to output pixels, so the same blobs can be drawn larger than they were fitted.
 * Returns [Nr, Ng, Nb, D] per output pixel.
 */
export function accumulate(p, n, outW, outH, scale = 1, opacity = 1) {
  const acc = new Float32Array(outW * outH * 4);
  for (let i = 0; i < n; i++) {
    const s = shape(p, i);
    const ow = s.o * opacity;
    const o = i * STRIDE;
    const cr = p[o + 6], cg = p[o + 7], cb = p[o + 8];
    const x0 = Math.max(0, Math.floor((s.mx - s.reach) * scale));
    const x1 = Math.min(outW - 1, Math.ceil((s.mx + s.reach) * scale));
    const y0 = Math.max(0, Math.floor((s.my - s.reach) * scale));
    const y1 = Math.min(outH - 1, Math.ceil((s.my + s.reach) * scale));
    for (let y = y0; y <= y1; y++) {
      const dy = (y + 0.5) / scale - s.my;
      for (let x = x0; x <= x1; x++) {
        const dx = (x + 0.5) / scale - s.mx;
        const q = s.a * dx * dx + 2 * s.b * dx * dy + s.c * dy * dy;
        if (q > CUTOFF) continue;
        const wgt = ow * Math.exp(-0.5 * q);
        const k = (y * outW + x) * 4;
        acc[k] += wgt * cr; acc[k + 1] += wgt * cg; acc[k + 2] += wgt * cb; acc[k + 3] += wgt;
      }
    }
  }
  return acc;
}

/** Turn the sums into colours: C = (N + EPS·bg) / (D + EPS). */
export function resolve(acc, bg) {
  const n = acc.length / 4;
  const out = new Float32Array(n * 3);
  for (let p = 0; p < n; p++) {
    const inv = 1 / (acc[p * 4 + 3] + EPS);
    out[p * 3] = (acc[p * 4] + EPS * bg[0]) * inv;
    out[p * 3 + 1] = (acc[p * 4 + 1] + EPS * bg[1]) * inv;
    out[p * 3 + 2] = (acc[p * 4 + 2] + EPS * bg[2]) * inv;
  }
  return out;
}

export function toRGBA(colour) {
  const n = colour.length / 3;
  const out = new Uint8ClampedArray(n * 4);
  for (let p = 0; p < n; p++) {
    out[p * 4] = colour[p * 3] * 255 + 0.5;
    out[p * 4 + 1] = colour[p * 3 + 1] * 255 + 0.5;
    out[p * 4 + 2] = colour[p * 3 + 2] * 255 + 0.5;
    out[p * 4 + 3] = 255;
  }
  return out;
}

/** Draw blobs at outW × outH as RGBA bytes. */
export function renderRGBA(p, n, outW, outH, scale, bg, opacity = 1) {
  return toRGBA(resolve(accumulate(p, n, outW, outH, scale, opacity), bg));
}

export function mse(colour, target) {
  let sum = 0;
  for (let k = 0; k < target.length; k++) { const d = colour[k] - target[k]; sum += d * d; }
  return sum / target.length;
}

export const psnr = (m) => (m <= 0 ? 99 : 10 * Math.log10(1 / m));

/**
 * Loss L = ½ Σ (C − T)² over every pixel and channel, and its gradient for every parameter.
 * Returns { loss, mse, grad }.
 */
export function lossAndGrad(p, n, target, w, h, bg) {
  const acc = accumulate(p, n, w, h, 1, 1);
  const colour = resolve(acc, bg);
  const P = w * h;
  const gC = new Float32Array(P * 3);
  const invD = new Float32Array(P);
  let loss = 0;
  for (let q = 0; q < P; q++) {
    invD[q] = 1 / (acc[q * 4 + 3] + EPS);
    for (let k = 0; k < 3; k++) {
      const d = colour[q * 3 + k] - target[q * 3 + k];
      gC[q * 3 + k] = d;
      loss += 0.5 * d * d;
    }
  }
  const grad = new Float32Array(n * STRIDE);
  for (let i = 0; i < n; i++) {
    const s = shape(p, i);
    const o = i * STRIDE;
    const cr = p[o + 6], cg = p[o + 7], cb = p[o + 8];
    const x0 = Math.max(0, Math.floor(s.mx - s.reach)), x1 = Math.min(w - 1, Math.ceil(s.mx + s.reach));
    const y0 = Math.max(0, Math.floor(s.my - s.reach)), y1 = Math.min(h - 1, Math.ceil(s.my + s.reach));
    let gmx = 0, gmy = 0, ga = 0, gb = 0, gc = 0, gO = 0, gr = 0, gg = 0, gbl = 0;
    for (let y = y0; y <= y1; y++) {
      const dy = y + 0.5 - s.my;
      for (let x = x0; x <= x1; x++) {
        const dx = x + 0.5 - s.mx;
        const q = s.a * dx * dx + 2 * s.b * dx * dy + s.c * dy * dy;
        if (q > CUTOFF) continue;
        const wgt = Math.exp(-0.5 * q);
        const px = y * w + x;
        const id = invD[px];
        const g0 = gC[px * 3], g1 = gC[px * 3 + 1], g2 = gC[px * 3 + 2];
        const ow = s.o * wgt * id;
        gr += g0 * ow; gg += g1 * ow; gbl += g2 * ow;
        // dL/d(o·w): how much more of this blob's colour would help here
        const sP = (g0 * (cr - colour[px * 3]) + g1 * (cg - colour[px * 3 + 1]) + g2 * (cb - colour[px * 3 + 2])) * id;
        gO += sP * wgt;
        const gq = -0.5 * wgt * s.o * sP;
        gmx -= gq * (2 * s.a * dx + 2 * s.b * dy);
        gmy -= gq * (2 * s.b * dx + 2 * s.c * dy);
        ga += gq * dx * dx; gb += gq * 2 * dx * dy; gc += gq * dy * dy;
      }
    }
    const { co, si, u, v } = s;
    const gu = ga * co * co + gb * co * si + gc * si * si;
    const gv = ga * si * si - gb * co * si + gc * co * co;
    grad[o] = gmx;
    grad[o + 1] = gmy;
    grad[o + 2] = gu * -2 * u;
    grad[o + 3] = gv * -2 * v;
    grad[o + 4] = ga * 2 * si * co * (v - u) + gb * (co * co - si * si) * (u - v) + gc * 2 * si * co * (u - v);
    grad[o + 5] = gO * s.o * (1 - s.o);
    grad[o + 6] = gr; grad[o + 7] = gg; grad[o + 8] = gbl;
  }
  return { loss, mse: (2 * loss) / (P * 3), grad, colour };
}

const LR = [0.25, 0.25, 0.03, 0.03, 0.04, 0.05, 0.012, 0.012, 0.012];

/** A fit in progress: blobs, Adam moments and the step count. */
export function createFit(target, w, h, n, { seed = 1, steps = 360 } = {}) {
  return {
    target, w, h, n, steps, t: 0,
    bg: meanColour(target),
    p: initSplats(target, w, h, n, seed),
    m: new Float32Array(n * STRIDE),
    v: new Float32Array(n * STRIDE),
    psnr: 0,
  };
}

/** One Adam step. Learning rates ease down to a tenth over the fit. */
export function step(fit) {
  const { p, m, v, n, w, h } = fit;
  const { grad, mse: err } = lossAndGrad(p, n, fit.target, w, h, fit.bg);
  fit.psnr = psnr(err);
  fit.t += 1;
  const ease = 0.1 + 0.45 * (1 + Math.cos(Math.PI * Math.min(1, fit.t / fit.steps)));
  const b1 = 0.9, b2 = 0.999;
  const c1 = 1 - b1 ** fit.t, c2 = 1 - b2 ** fit.t;
  const maxLog = Math.log(Math.max(w, h) / 2), minLog = Math.log(MIN_SCALE);
  for (let k = 0; k < n * STRIDE; k++) {
    const g = grad[k];
    m[k] = b1 * m[k] + (1 - b1) * g;
    v[k] = b2 * v[k] + (1 - b2) * g * g;
    p[k] -= LR[k % STRIDE] * ease * (m[k] / c1) / (Math.sqrt(v[k] / c2) + 1e-12);
  }
  for (let i = 0; i < n; i++) {
    const o = i * STRIDE;
    p[o] = Math.min(w, Math.max(0, p[o]));
    p[o + 1] = Math.min(h, Math.max(0, p[o + 1]));
    p[o + 2] = Math.min(maxLog, Math.max(minLog, p[o + 2]));
    p[o + 3] = Math.min(maxLog, Math.max(minLog, p[o + 3]));
    p[o + 5] = Math.min(6, Math.max(-6, p[o + 5]));
    for (let k = 6; k < 9; k++) p[o + k] = Math.min(1, Math.max(0, p[o + k]));
  }
  return fit.psnr;
}

/** The blob slider runs 0..100 on a log scale from 50 to 5,000, rounded to two figures. */
export const MIN_BLOBS = 50, MAX_BLOBS = 5000;
export function blobsFromSlider(t) {
  const raw = MIN_BLOBS * (MAX_BLOBS / MIN_BLOBS) ** (t / 100);
  const mag = 10 ** (Math.floor(Math.log10(raw)) - 1);
  return Math.min(MAX_BLOBS, Math.max(MIN_BLOBS, Math.round(raw / mag) * mag));
}
export function sliderFromBlobs(n) {
  return Math.round((100 * Math.log(n / MIN_BLOBS)) / Math.log(MAX_BLOBS / MIN_BLOBS));
}

/** Fit size: the longer side becomes `longSide` pixels. */
export function fitSize(width, height, longSide = 256) {
  const k = longSide / Math.max(width, height);
  return { w: Math.max(1, Math.round(width * k)), h: Math.max(1, Math.round(height * k)) };
}
