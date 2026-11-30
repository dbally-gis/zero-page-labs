// The "Real splats are 3D" section: orbit a pretrained scene, compare with the real scene,
// jump to the camera training never saw, or train from scratch in a worker.

import { createDrawer } from './splat3d-gl.mjs';
import { orbit, PAPER } from './scene3d.mjs';
import { SCENE3D } from './scene3d-config.mjs';

const $ = (id) => document.getElementById(id);
const UNSEEN = { az: 360 / 28 + 3, el: 34 }; // must match heldOutCamera in scene3d.mjs

export function start3D() {
  const canvas = $('three-canvas');
  const truthCanvas = $('three-truth');
  const drawer = createDrawer(canvas, PAPER);
  const worker = new Worker(new URL('./splat-worker.mjs', import.meta.url), { type: 'module' });
  const view = { az: 205, el: 26 };
  let params = null;
  let pretrained = null;
  let showingPretrained = true; // false once a training run has replaced the trained blobs
  let trainId = 0;
  let training = false;
  let queued = false;
  let truthId = 0;

  function size() {
    const css = canvas.getBoundingClientRect().width || 480;
    const s = Math.round(css * Math.min(2, window.devicePixelRatio || 1));
    if (canvas.width !== s) { canvas.width = s; canvas.height = s; }
    return s;
  }

  function draw() {
    queued = false;
    if (!params) return;
    const s = size();
    drawer.draw(params, params.length / 13, orbit(view.az, view.el, s, s), { outlines: $('three-outlines').checked });
    const az = ((view.az - UNSEEN.az) % 360 + 540) % 360 - 180; // wrapped difference
    const unseen = Math.abs(az) < 0.5 && Math.abs(view.el - UNSEEN.el) < 0.5;
    $('three-badge').hidden = !unseen;
  }
  const redraw = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };

  // Turn the scene by dragging or with the arrow keys.
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, az: view.az, el: view.el }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    view.az = drag.az - (e.clientX - drag.x) * 0.5;
    view.el = Math.min(80, Math.max(4, drag.el + (e.clientY - drag.y) * 0.35));
    redraw();
  });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { drag = null; });
  canvas.addEventListener('keydown', (e) => {
    const keys = { ArrowLeft: [6, 0], ArrowRight: [-6, 0], ArrowUp: [0, 4], ArrowDown: [0, -4] };
    if (!keys[e.key]) return;
    e.preventDefault();
    view.az += keys[e.key][0];
    view.el = Math.min(80, Math.max(4, view.el + keys[e.key][1]));
    redraw();
  });
  window.addEventListener('resize', redraw);

  $('three-outlines').addEventListener('change', redraw);
  $('three-unseen').addEventListener('click', () => { view.az = UNSEEN.az; view.el = UNSEEN.el; redraw(); });

  // Hold to see the real (ray-traced) scene from the same camera.
  const hold = $('three-truth-btn');
  function showTruth(on) {
    hold.setAttribute('aria-pressed', String(on));
    if (!on) { truthCanvas.hidden = true; return; }
    const s = Math.min(480, canvas.width);
    truthId += 1;
    worker.postMessage({ type: 'trace3d', id: truthId, az: view.az, el: view.el, w: s, h: s });
  }
  hold.setAttribute('aria-pressed', 'false');
  hold.addEventListener('pointerdown', (e) => { hold.setPointerCapture?.(e.pointerId); showTruth(true); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) hold.addEventListener(t, () => showTruth(false));
  hold.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); showTruth(true); } });
  hold.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') showTruth(false); });
  hold.addEventListener('blur', () => showTruth(false));
  hold.addEventListener('contextmenu', (e) => e.preventDefault());

  function setProgress(step, steps, label) {
    $('three-progress-label').textContent = label;
    const pct = Math.round((100 * step) / steps);
    $('three-progress-bar').style.width = `${pct}%`;
    document.querySelector('#in-3d .bar').setAttribute('aria-valuenow', String(pct));
    $('three-step').textContent = step.toLocaleString('en-US');
  }
  const showScore = (db) => { $('three-psnr').textContent = `${db.toFixed(1)} dB`; };

  $('three-train').addEventListener('click', () => {
    if (training) {
      training = false;
      worker.postMessage({ type: 'stop3d' });
      $('three-train').textContent = 'Train from scratch';
      $('three-progress-label').textContent = 'Stopped';
      return;
    }
    training = true;
    trainId += 1;
    showingPretrained = false;
    $('three-restore').hidden = !pretrained;
    $('three-train').textContent = 'Stop';
    $('three-progress-label').textContent = 'Making the 20 training photos…';
    worker.postMessage({ type: 'train3d', id: trainId });
  });

  worker.onmessage = (event) => {
    const msg = event.data;
    if (msg.type === 'photos3d') drawPhotos(msg);
    else if (msg.type === 'score3d' && showingPretrained) showScore(msg.psnr);
    else if (msg.type === 'trace3d' && msg.id === truthId && hold.getAttribute('aria-pressed') === 'true') {
      truthCanvas.width = msg.w; truthCanvas.height = msg.h;
      const rgba = new Uint8ClampedArray(msg.w * msg.h * 4);
      for (let k = 0; k < msg.w * msg.h; k++) {
        rgba[k * 4] = msg.rgb[k * 3] * 255 + 0.5; rgba[k * 4 + 1] = msg.rgb[k * 3 + 1] * 255 + 0.5;
        rgba[k * 4 + 2] = msg.rgb[k * 3 + 2] * 255 + 0.5; rgba[k * 4 + 3] = 255;
      }
      truthCanvas.getContext('2d').putImageData(new ImageData(rgba, msg.w, msg.h), 0, 0);
      truthCanvas.hidden = false;
    } else if (msg.type === 'train3d' && msg.id === trainId && training) {
      params = msg.p;
      showScore(msg.psnr);
      setProgress(msg.step, msg.steps, msg.done ? 'Trained in your browser' : `Training · step ${msg.step.toLocaleString('en-US')}`);
      if (msg.done) { training = false; $('three-train').textContent = 'Train from scratch'; }
      redraw();
    }
  };
  function restore() {
    if (!pretrained) return;
    if (training) { training = false; worker.postMessage({ type: 'stop3d' }); $('three-train').textContent = 'Train from scratch'; }
    trainId += 1; // drop any message still on its way from the stopped run
    showingPretrained = true;
    params = pretrained;
    $('three-restore').hidden = true;
    setProgress(SCENE3D.steps, SCENE3D.steps, 'Trained ahead of time with this same code');
    worker.postMessage({ type: 'score3d', id: 0, p: pretrained.slice() });
    redraw();
  }
  $('three-restore').addEventListener('click', restore);

  worker.onerror = () => { $('three-progress-label').textContent = 'The 3D worker stopped. Reload to try again.'; };

  function drawPhotos({ size: s, photos }) {
    const box = $('three-photos');
    box.textContent = '';
    photos.forEach((rgb, i) => {
      const c = document.createElement('canvas');
      c.width = s; c.height = s;
      c.setAttribute('role', 'img');
      c.setAttribute('aria-label', `Training photo ${i + 1}`);
      const rgba = new Uint8ClampedArray(s * s * 4);
      for (let k = 0; k < s * s; k++) {
        rgba[k * 4] = rgb[k * 3] * 255 + 0.5; rgba[k * 4 + 1] = rgb[k * 3 + 1] * 255 + 0.5;
        rgba[k * 4 + 2] = rgb[k * 3 + 2] * 255 + 0.5; rgba[k * 4 + 3] = 255;
      }
      c.getContext('2d').putImageData(new ImageData(rgba, s, s), 0, 0);
      box.append(c);
    });
  }

  // The pretrained blobs: made by execution/build_splat3d.mjs with this same code.
  fetch(new URL('./scene3d-splats.bin', import.meta.url))
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then((buf) => {
      pretrained = new Float32Array(buf);
      if (!showingPretrained) { $('three-restore').hidden = false; return; } // keep the visitor's run
      params = pretrained;
      $('three-blobs').textContent = (params.length / 13).toLocaleString('en-US');
      setProgress(SCENE3D.steps, SCENE3D.steps, 'Trained ahead of time with this same code');
      worker.postMessage({ type: 'score3d', id: 0, p: params.slice() });
      redraw();
    })
    .catch(() => { $('three-progress-label').textContent = 'The trained scene could not be loaded. Try Train from scratch.'; });
  worker.postMessage({ type: 'photos3d' });
  $('three-renderer').textContent = drawer.kind === 'webgl2' ? 'WebGL2' : 'CPU';
}
