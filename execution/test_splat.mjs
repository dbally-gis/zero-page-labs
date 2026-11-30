import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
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
  const worker = readFileSync(new URL('splat-worker.mjs', dir), 'utf8');
  assert.match(ui, /new Worker\(/);
  for (const src of [ui, worker, readFileSync(new URL('splat-core.mjs', dir), 'utf8')]) {
    assert.doesNotMatch(src, /\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket/);
  }
});

test('every sample photo the page offers is on disk', () => {
  const html = readFileSync(new URL('index.html', dir), 'utf8');
  const samples = [...html.matchAll(/data-sample="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(samples.length >= 3);
  for (const s of samples) assert.ok(existsSync(fileURLToPath(new URL(s, dir))), s);
});
