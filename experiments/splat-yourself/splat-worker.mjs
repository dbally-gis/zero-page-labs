// Runs one fit at a time off the main thread. A new "fit" message replaces the current one.
// The 3D messages (photos3d, train3d, stop3d, score3d, trace3d) drive the 3D section.
import { createFit, step, renderRGBA, rgbaToTarget, STRIDE, mse, psnr } from './splat-core.mjs';
import { createFit3D, step3D, render as render3D } from './splat3d.mjs';
import { trainingCameras, heldOutCamera, photograph, orbit, PAPER } from './scene3d.mjs';
import { SCENE3D } from './scene3d-config.mjs';

let job = null;
let job3 = null;
let photos3 = null;

function scene3() {
  if (!photos3) {
    const { size } = SCENE3D;
    const cams = trainingCameras(size, size);
    const held = heldOutCamera(size, size);
    photos3 = { cams, photos: cams.map((c) => photograph(c, 2)), held, truth: photograph(held, 2).rgb };
  }
  return photos3;
}
const heldScore = (p, n) => { const s = scene3(); return psnr(mse(render3D(p, n, s.held, PAPER).color, s.truth)); };

self.onmessage = (event) => {
  const msg = event.data;
  if (msg.type === 'photos3d') {
    const s = scene3();
    self.postMessage({ type: 'photos3d', size: SCENE3D.size, photos: s.photos.map((ph) => ph.rgb.slice()), held: s.truth.slice() });
  } else if (msg.type === 'score3d') {
    self.postMessage({ type: 'score3d', id: msg.id, psnr: heldScore(msg.p, msg.p.length / 13) });
  } else if (msg.type === 'trace3d') {
    const cam = orbit(msg.az, msg.el, msg.w, msg.h);
    self.postMessage({ type: 'trace3d', id: msg.id, w: msg.w, h: msg.h, rgb: photograph(cam, 1).rgb });
  } else if (msg.type === 'train3d') {
    const s = scene3();
    job3 = { id: msg.id, fit: createFit3D(s.photos, s.cams, PAPER, SCENE3D.blobs, { steps: SCENE3D.steps, seed: SCENE3D.seed }), last: 0 };
    post3(job3, false);
    setTimeout(run3, 0, job3);
  } else if (msg.type === 'stop3d') {
    job3 = null;
  } else if (msg.type === 'fit') {
    const target = rgbaToTarget(msg.pixels, msg.w, msg.h);
    job = {
      id: msg.id,
      fit: createFit(target, msg.w, msg.h, msg.n, { seed: msg.seed ?? 1, steps: msg.steps ?? 360 }),
      display: msg.display || 0,
      params: Boolean(msg.params),
      lastFrame: 0,
    };
    frame(job, false);
    setTimeout(run, 0, job);
  } else if (msg.type === 'export' && job && job.id === msg.id) {
    const { fit } = job;
    const k = msg.longSide / Math.max(fit.w, fit.h);
    const w = Math.round(fit.w * k), h = Math.round(fit.h * k);
    const rgba = renderRGBA(fit.p, fit.n, w, h, k, fit.bg);
    self.postMessage({ type: 'export', id: msg.id, w, h, rgba }, [rgba.buffer]);
  }
};

function run(current) {
  if (current !== job) return; // replaced by a newer fit
  const { fit } = current;
  const until = performance.now() + 40;
  while (fit.t < fit.steps && performance.now() < until) step(fit);
  const done = fit.t >= fit.steps;
  if (done || performance.now() - current.lastFrame > 160) frame(current, done);
  if (!done) setTimeout(run, 0, current);
}

function run3(current) {
  if (current !== job3) return;
  const { fit } = current;
  const until = performance.now() + 60;
  while (fit.t < fit.steps && performance.now() < until) step3D(fit);
  const done = fit.t >= fit.steps;
  if (done || performance.now() - current.last > 450) post3(current, done);
  if (!done) setTimeout(run3, 0, current);
}

function post3(current, done) {
  const { fit } = current;
  current.last = performance.now();
  const p = fit.p.slice();
  self.postMessage({ type: 'train3d', id: current.id, step: fit.t, steps: fit.steps, psnr: heldScore(fit.p, fit.n), p, done }, [p.buffer]);
}

function frame(current, done) {
  const { fit } = current;
  current.lastFrame = performance.now();
  const msg = { type: 'frame', id: current.id, step: fit.t, steps: fit.steps, psnr: fit.psnr, n: fit.n, w: fit.w, h: fit.h, bg: fit.bg, done };
  const transfer = [];
  if (current.display) {
    const k = current.display / Math.max(fit.w, fit.h);
    msg.dw = Math.round(fit.w * k);
    msg.dh = Math.round(fit.h * k);
    msg.rgba = renderRGBA(fit.p, fit.n, msg.dw, msg.dh, k, fit.bg);
    transfer.push(msg.rgba.buffer);
  }
  if (current.params) {
    msg.p = fit.p.slice(0, fit.n * STRIDE);
    transfer.push(msg.p.buffer);
  }
  self.postMessage(msg, transfer);
}
