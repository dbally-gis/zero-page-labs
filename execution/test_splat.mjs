import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  STRIDE, initSplats, lossAndGrad, meanColour, createFit, step, accumulate, resolve, mse, psnr,
  blobsFromSlider, sliderFromBlobs, fitSize, MIN_BLOBS, MAX_BLOBS,
} from '../experiments/splat-yourself/splat-core.mjs';

const dir = new URL('../experiments/splat-yourself/', import.meta.url);

/** A small test picture: a colour ramp with a red disc and a dark bar. */
function picture(w = 48, h = 32) {
  const t = new Float32Array(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = (y * w + x) * 3;
    let r = x / w, g = y / h, b = 0.5;
    if ((x - 16) ** 2 + (y - 14) ** 2 < 64) { r = 0.9; g = 0.1; b = 0.1; }
    if (x > 32 && x < 38) { r = 0.05; g = 0.05; b = 0.1; }
    t[k] = r; t[k + 1] = g; t[k + 2] = b;
  }
  return { t, w, h };
}

test('analytic gradients match finite differences for every kind of parameter', () => {
  const { t, w, h } = picture(24, 18);
  const n = 6;
  const p = initSplats(t, w, h, n, 7);
  for (let i = 0; i < n; i++) p[i * STRIDE + 5] = 0.3 + 0.1 * i; // varied opacities
  const bg = meanColour(t);
  const { grad } = lossAndGrad(p, n, t, w, h, bg);
  const names = ['mx', 'my', 'lsx', 'lsy', 'th', 'op', 'r', 'g', 'b'];
  const h0 = 1e-3;
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < STRIDE; k++) {
      const idx = i * STRIDE + k;
      const keep = p[idx];
      p[idx] = keep + h0; const up = lossAndGrad(p, n, t, w, h, bg).loss;
      p[idx] = keep - h0; const down = lossAndGrad(p, n, t, w, h, bg).loss;
      p[idx] = keep;
      const numeric = (up - down) / (2 * h0);
      const tol = 2e-2 * Math.max(1e-3, Math.abs(numeric), Math.abs(grad[idx])) + 2e-4;
      assert.ok(Math.abs(numeric - grad[idx]) < tol, `blob ${i} ${names[k]}: analytic ${grad[idx]} numeric ${numeric}`);
    }
  }
});

test('fitting raises PSNR by at least 5 dB', () => {
  const { t, w, h } = picture();
  const fit = createFit(t, w, h, 150, { steps: 200 });
  const start = psnr(mse(resolve(accumulate(fit.p, fit.n, w, h), fit.bg), t));
  for (let s = 0; s < 200; s++) step(fit);
  assert.ok(fit.psnr - start >= 5, `start ${start.toFixed(2)} dB, end ${fit.psnr.toFixed(2)} dB`);
});

test('more blobs give a closer fit', () => {
  const { t, w, h } = picture();
  const end = (n) => { const fit = createFit(t, w, h, n, { steps: 150 }); for (let s = 0; s < 150; s++) step(fit); return fit.psnr; };
  const few = end(40), many = end(400);
  assert.ok(many > few + 1, `40 blobs ${few.toFixed(2)} dB, 400 blobs ${many.toFixed(2)} dB`);
});

test('the same picture and seed give the same blobs', () => {
  const { t, w, h } = picture();
  assert.deepEqual(initSplats(t, w, h, 80, 3), initSplats(t, w, h, 80, 3));
});

test('fitted colours stay in range and blobs stay on the picture', () => {
  const { t, w, h } = picture();
  const fit = createFit(t, w, h, 120, { steps: 60 });
  for (let s = 0; s < 60; s++) step(fit);
  for (let i = 0; i < fit.n; i++) {
    const o = i * STRIDE;
    assert.ok(fit.p[o] >= 0 && fit.p[o] <= w && fit.p[o + 1] >= 0 && fit.p[o + 1] <= h);
    for (let k = 6; k < 9; k++) assert.ok(fit.p[o + k] >= 0 && fit.p[o + k] <= 1);
    for (let k = 0; k < STRIDE; k++) assert.ok(Number.isFinite(fit.p[o + k]));
  }
});

test('a drawing at twice the size keeps the fitted picture', () => {
  const { t, w, h } = picture();
  const fit = createFit(t, w, h, 200, { steps: 80 });
  for (let s = 0; s < 80; s++) step(fit);
  const small = resolve(accumulate(fit.p, fit.n, w, h, 1), fit.bg);
  const big = resolve(accumulate(fit.p, fit.n, w * 2, h * 2, 2), fit.bg);
  const down = new Float32Array(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0; k < 3; k++) {
    let s = 0;
    for (const [ox, oy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) s += big[((y * 2 + oy) * w * 2 + x * 2 + ox) * 3 + k];
    down[(y * w + x) * 3 + k] = s / 4;
  }
  assert.ok(psnr(mse(down, small)) > 30);
});

test('the blob slider covers 50 to 5,000 and round-trips 1,000', () => {
  assert.equal(blobsFromSlider(0), MIN_BLOBS);
  assert.equal(blobsFromSlider(100), MAX_BLOBS);
  assert.equal(blobsFromSlider(sliderFromBlobs(1000)), 1000);
  let last = 0;
  for (let s = 0; s <= 100; s++) { const n = blobsFromSlider(s); assert.ok(n >= last); last = n; }
});

test('fit size keeps the aspect ratio with the long side at 256', () => {
  assert.deepEqual(fitSize(4000, 3000), { w: 256, h: 192 });
  assert.deepEqual(fitSize(1080, 1920), { w: 144, h: 256 });
});

test('the page runs fitting in a worker and sends the photo nowhere', () => {
  const ui = readFileSync(new URL('splat.mjs', dir), 'utf8');
  assert.match(ui, /new Worker\(/);
  const modules = readdirSync(fileURLToPath(dir)).filter((f) => f.endsWith('.mjs'));
  assert.ok(modules.length >= 7, modules.join(', '));
  for (const name of modules) {
    const src = readFileSync(new URL(name, dir), 'utf8');
    assert.doesNotMatch(src, /XMLHttpRequest|sendBeacon|WebSocket|navigator\.share/, name);
    // The only network read on the page: the trained 3D blobs, a file on this site.
    for (const m of src.matchAll(/\bfetch\(([^)]*\))/g)) assert.equal(m[1], "new URL('./scene3d-splats.bin', import.meta.url)", `${name}: ${m[0]}`);
  }
});

test('the shipped 3D blobs match the build settings and draw the unseen view well', () => {
  const buf = readFileSync(new URL('scene3d-splats.bin', dir));
  const p = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
  assert.equal(p.length, SCENE3D.blobs * S3);
  assert.ok(p.every(Number.isFinite));
  const held = heldOutCamera(SCENE3D.size, SCENE3D.size);
  const score = psnr(mse(render3D(p, SCENE3D.blobs, held, PAPER).color, photograph(held, 2).rgb));
  assert.ok(score > 33, `unseen view ${score.toFixed(2)} dB`);
});

test('every sample photo the page offers is on disk', () => {
  const html = readFileSync(new URL('index.html', dir), 'utf8');
  const samples = [...html.matchAll(/data-sample="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(samples.length >= 3);
  for (const s of samples) assert.ok(existsSync(fileURLToPath(new URL(s, dir))), s);
});

// ── 3D splats ────────────────────────────────────────────────────────────────
import { S3, render as render3D, lossAndGrad as lossAndGrad3D, createFit3D, step3D, ALPHA_MAX } from '../experiments/splat-yourself/splat3d.mjs';
import { orbit, trainingCameras, heldOutCamera, photograph, PAPER } from '../experiments/splat-yourself/scene3d.mjs';

function smallBlobs() {
  // four overlapping blobs near the scene centre, with skewed covariances
  const p = new Float32Array(4 * S3);
  const spec = [[-0.2, 0.3, 0.1], [0.1, 0.35, -0.05], [0.05, 0.2, 0.2], [0.25, 0.45, 0]];
  spec.forEach((c, i) => {
    const o = i * S3;
    p.set(c, o);
    p.set([0.18, 0.05, 0.12, -0.04, 0.03, 0.15].map((x, k) => x * (1 + 0.15 * i) * (k % 2 ? 1 : 1)), o + 3);
    p[o + 9] = -0.4 + 0.25 * i;
    p.set([0.9 - 0.2 * i, 0.2 + 0.15 * i, 0.4], o + 10);
  });
  return p;
}

test('3D: analytic gradients match finite differences for centre, covariance, opacity and colour', () => {
  const cam = orbit(25, 25, 22, 18, { fov: 30 });
  const p = smallBlobs();
  const target = new Float32Array(22 * 18 * 3).map((_, k) => 0.3 + 0.4 * Math.sin(k));
  const opts = { alphaMin: 0, sigmas: 9 };
  const loss = () => lossAndGrad3D(p, 4, cam, target, PAPER, opts).loss;
  const { grad } = lossAndGrad3D(p, 4, cam, target, PAPER, opts);
  const names = ['x', 'y', 'z', 'L00', 'L10', 'L11', 'L20', 'L21', 'L22', 'opacity', 'r', 'g', 'b'];
  for (let i = 0; i < 4; i++) for (let k = 0; k < S3; k++) {
    const idx = i * S3 + k, keep = p[idx], h0 = 1e-3;
    p[idx] = keep + h0; const up = loss();
    p[idx] = keep - h0; const down = loss();
    p[idx] = keep;
    const numeric = (up - down) / (2 * h0);
    const tol = 3e-2 * Math.max(Math.abs(numeric), Math.abs(grad[idx])) + 2e-3;
    assert.ok(Math.abs(numeric - grad[idx]) < tol, `blob ${i} ${names[k]}: analytic ${grad[idx]} numeric ${numeric}`);
  }
});

test('3D: one blob composites as α·colour over the background', () => {
  const cam = orbit(0, 0, 9, 9, { fov: 20 });
  const p = new Float32Array(S3);
  p.set([0, 0.32, 0, 0.3, 0, 0.3, 0, 0, 0.3, 0, 1, 0, 0]); // opacity ½, red, at the look-at point
  const { color } = render3D(p, 1, cam, [0, 0, 1]);
  const c = (4 * 9 + 4) * 3; // centre pixel
  assert.ok(Math.abs(color[c] - 0.5) < 0.02 && Math.abs(color[c + 2] - 0.5) < 0.02, `${color[c]} ${color[c + 2]}`);
});

test('3D: nearer blobs hide farther ones', () => {
  const cam = orbit(0, 0, 9, 9, { fov: 20 });
  const p = new Float32Array(2 * S3);
  p.set([0, 0.32, 0.5, 0.3, 0, 0.3, 0, 0, 0.3, 8, 1, 0, 0]);   // near, opaque red
  p.set([0, 0.32, -0.5, 0.3, 0, 0.3, 0, 0, 0.3, 8, 0, 0, 1], S3); // far, opaque blue
  const { color } = render3D(p, 2, cam, PAPER);
  const c = (4 * 9 + 4) * 3;
  assert.ok(color[c] > 0.95 && color[c + 2] < 0.05, `centre ${color.slice(c, c + 3)} (α capped at ${ALPHA_MAX})`);
});

test('3D: training on photos improves a view it never trained on', () => {
  const W = 40, H = 40;
  const cams = trainingCameras(W, H);
  const photos = cams.map((c) => photograph(c, 1));
  const held = heldOutCamera(W, H);
  const truth = photograph(held, 1).rgb;
  const fit = createFit3D(photos, cams, PAPER, 600, { steps: 250 });
  const score = () => psnr(mse(render3D(fit.p, fit.n, held, PAPER).color, truth));
  const before = score();
  for (let s = 0; s < 250; s++) step3D(fit);
  const after = score();
  assert.ok(after > before + 2, `held-out view ${before.toFixed(2)} → ${after.toFixed(2)} dB`);
});
import { SCENE3D } from '../experiments/splat-yourself/scene3d-config.mjs';

test('3D: gradients also match for blobs far off the optical axis (wide lens)', () => {
  // Off-axis centres make the Jacobian's dependence on x and y (dJ/dz terms) matter.
  const cam = orbit(10, 30, 40, 30, { fov: 60 });
  const p = new Float32Array(3 * S3);
  const spec = [[-1.05, 0.95, 0.4], [1.1, 0.15, -0.3], [0.9, 1.05, 0.6]];
  spec.forEach((c, i) => {
    const o = i * S3;
    p.set(c, o);
    p.set([0.22, 0.07, 0.14, -0.06, 0.05, 0.18].map((x) => x * (1 + 0.2 * i)), o + 3);
    p[o + 9] = 0.2 - 0.3 * i;
    p.set([0.3 + 0.2 * i, 0.7 - 0.2 * i, 0.5], o + 10);
  });
  const target = new Float32Array(40 * 30 * 3).map((_, k) => 0.5 + 0.4 * Math.cos(k * 0.7));
  const opts = { alphaMin: 0, sigmas: 9 };
  const { grad } = lossAndGrad3D(p, 3, cam, target, PAPER, opts);
  const loss = () => lossAndGrad3D(p, 3, cam, target, PAPER, opts).loss;
  for (let i = 0; i < 3; i++) for (let k = 0; k < 9; k++) { // centre and covariance
    const idx = i * S3 + k, keep = p[idx], h0 = 1e-3;
    p[idx] = keep + h0; const up = loss();
    p[idx] = keep - h0; const down = loss();
    p[idx] = keep;
    const numeric = (up - down) / (2 * h0);
    const tol = 1e-2 * Math.max(Math.abs(numeric), Math.abs(grad[idx])) + 1e-3;
    assert.ok(Math.abs(numeric - grad[idx]) < tol, `blob ${i} param ${k}: analytic ${grad[idx]} numeric ${numeric}`);
  }
});

test('3D: a blob held at the 0.99 opacity cap gets no shape gradient', () => {
  // Very wide and nearly opaque: every pixel is clamped, so moving or reshaping it changes nothing.
  const cam = orbit(0, 0, 12, 12, { fov: 20 });
  const p = new Float32Array(S3);
  p.set([0.05, 0.37, 0, 40, 0, 40, 0, 0, 40, 14, 0.9, 0.2, 0.1]);
  const target = new Float32Array(12 * 12 * 3).fill(0.3);
  const { grad } = lossAndGrad3D(p, 1, cam, target, PAPER);
  for (let k = 0; k < 10; k++) assert.ok(Math.abs(grad[k]) < 1e-9, `param ${k}: ${grad[k]}`);
  assert.ok(Math.abs(grad[10]) > 1e-3, 'colour still learns');
});
