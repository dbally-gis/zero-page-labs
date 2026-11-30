// Runs one fit at a time off the main thread. A new "fit" message replaces the current one.
import { createFit, step, renderRGBA, rgbaToTarget, STRIDE } from './splat-core.mjs';

let job = null;

self.onmessage = (event) => {
  const msg = event.data;
  if (msg.type === 'fit') {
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
