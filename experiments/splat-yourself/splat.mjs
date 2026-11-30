import { blobsFromSlider, fitSize, renderRGBA, shape, STRIDE } from './splat-core.mjs';
import { start3D } from './splat3d-view.mjs';

const $ = (id) => document.getElementById(id);
const fmt = (n) => n.toLocaleString('en-US');
const FIT_LONG = 256;
const MAX_BYTES = 25 * 1024 * 1024;

// ── The tool ──────────────────────────────────────────────────────────────────

const fitCanvas = $('fit-canvas');
const photoCanvas = $('photo-canvas');
const stage = $('stage');
const slider = $('blobs');
const worker = new Worker(new URL('./splat-worker.mjs', import.meta.url), { type: 'module' });

let jobId = 0;
let source = null; // { pixels, w, h, bitmap }
let restartTimer = 0;
let loadToken = 0; // only the latest picked picture may start a fit
let fittedBlobs = 0;

function displayLong() {
  const css = stage.getBoundingClientRect().width || 900;
  return Math.min(1100, Math.round(css * Math.min(2, window.devicePixelRatio || 1)));
}

function blobs() { return blobsFromSlider(Number(slider.value)); }

function status(text) { $('status').textContent = text; }

async function loadBlob(blob, label, token = ++loadToken) {
  if (!blob.type.startsWith('image/')) { status('That file is not a picture. Try a JPEG or PNG.'); return; }
  if (blob.size > MAX_BYTES) { status('That picture is over 25 MB. Try a smaller one.'); return; }
  let bitmap;
  try { bitmap = await createImageBitmap(blob); } catch { if (token === loadToken) status('That picture could not be opened. Try a JPEG or PNG.'); return; }
  if (token !== loadToken) return;
  const { w, h } = fitSize(bitmap.width, bitmap.height, FIT_LONG);
  const small = document.createElement('canvas');
  small.width = w; small.height = h;
  const ctx = small.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, w, h);
  source = { pixels: ctx.getImageData(0, 0, w, h).data, w, h, bitmap };
  stage.style.aspectRatio = `${w} / ${h}`;
  status(label ? `Splatting ${label}.` : '');
  start();
}

async function loadSample(button) {
  for (const b of document.querySelectorAll('[data-sample]')) b.setAttribute('aria-pressed', String(b === button));
  const token = ++loadToken;
  const response = await fetchSample(button.dataset.sample);
  if (response && token === loadToken) loadBlob(response, `the ${button.textContent.trim().toLowerCase()}`, token);
}

// Samples are files on this site, read with an <img>, so no request carries a visitor's photo.
function fetchSample(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      c.getContext('2d').drawImage(img, 0, 0);
      c.toBlob((b) => resolve(b), 'image/png');
    };
    img.onerror = () => { status('The sample could not be loaded.'); resolve(null); };
    img.src = src;
  });
}

function start() {
  if (!source) return;
  jobId += 1;
  const n = blobs();
  $('download').disabled = true;
  worker.postMessage({ type: 'fit', id: jobId, pixels: source.pixels, w: source.w, h: source.h, n, display: displayLong(), steps: 360 });
}

worker.onmessage = (event) => {
  const msg = event.data;
  if (msg.id !== jobId) return;
  if (msg.type === 'frame') {
    if (fitCanvas.width !== msg.dw || fitCanvas.height !== msg.dh) { fitCanvas.width = msg.dw; fitCanvas.height = msg.dh; }
    fitCanvas.getContext('2d').putImageData(new ImageData(msg.rgba, msg.dw, msg.dh), 0, 0);
    fitCanvas.setAttribute('aria-label', `The photo drawn with ${fmt(msg.n)} blobs`);
    $('stat-blobs').textContent = fmt(msg.n);
    $('stat-step').textContent = `${msg.step} / ${msg.steps}`;
    $('stat-psnr').textContent = msg.step ? `${msg.psnr.toFixed(1)} dB` : '—';
    const pct = Math.round((100 * msg.step) / msg.steps);
    $('progress-bar').style.width = `${pct}%`;
    document.querySelector('.progress .bar').setAttribute('aria-valuenow', String(pct));
    $('progress-label').textContent = msg.done ? `Done · ${fmt(msg.n)} blobs` : `Fitting · step ${msg.step}`;
    if (msg.done) { fittedBlobs = msg.n; $('download').disabled = false; }
  } else if (msg.type === 'export') {
    const c = document.createElement('canvas');
    c.width = msg.w; c.height = msg.h;
    c.getContext('2d').putImageData(new ImageData(msg.rgba, msg.w, msg.h), 0, 0);
    c.toBlob((blob) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `splat-${fittedBlobs}-blobs.png`;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      $('download').disabled = false;
    }, 'image/png');
  }
};
worker.onerror = () => status('Fitting stopped unexpectedly. Reload the page to try again.');

slider.addEventListener('input', () => {
  const n = blobs();
  $('blob-count').textContent = fmt(n);
  slider.setAttribute('aria-valuetext', `${fmt(n)} blobs`);
  $('download').disabled = true;
  clearTimeout(restartTimer);
  restartTimer = setTimeout(start, 220);
});

$('file').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (file) {
    for (const b of document.querySelectorAll('[data-sample]')) b.setAttribute('aria-pressed', 'false');
    loadBlob(file, 'your photo');
  }
  e.target.value = '';
});

for (const b of document.querySelectorAll('[data-sample]')) b.addEventListener('click', () => loadSample(b));

// Drop a photo anywhere on the stage.
for (const type of ['dragenter', 'dragover']) stage.addEventListener(type, (e) => { e.preventDefault(); $('drop-hint').hidden = false; });
for (const type of ['dragleave', 'drop']) stage.addEventListener(type, (e) => { e.preventDefault(); $('drop-hint').hidden = true; });
stage.addEventListener('drop', (e) => {
  const file = [...(e.dataTransfer?.files || [])].find((f) => f.type.startsWith('image/'));
  if (file) {
    for (const b of document.querySelectorAll('[data-sample]')) b.setAttribute('aria-pressed', 'false');
    loadBlob(file, 'your photo');
  } else status('Drop a picture file: JPEG or PNG.');
});

// Hold to compare with the photo.
const hold = $('hold');
function showPhoto(on) {
  if (on && source) {
    photoCanvas.width = fitCanvas.width; photoCanvas.height = fitCanvas.height;
    const ctx = photoCanvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source.bitmap, 0, 0, photoCanvas.width, photoCanvas.height);
  }
  photoCanvas.hidden = !on;
  hold.setAttribute('aria-pressed', String(on));
}
hold.setAttribute('aria-pressed', 'false');
hold.addEventListener('pointerdown', (e) => { hold.setPointerCapture?.(e.pointerId); showPhoto(true); });
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) hold.addEventListener(type, () => showPhoto(false));
hold.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); showPhoto(true); } });
hold.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') showPhoto(false); });
hold.addEventListener('blur', () => showPhoto(false));
hold.addEventListener('contextmenu', (e) => e.preventDefault());

$('download').addEventListener('click', () => {
  $('download').disabled = true;
  worker.postMessage({ type: 'export', id: jobId, longSide: 1600 });
});

loadSample(document.querySelector('[data-sample][aria-pressed="true"]'));

// ── The explainer ─────────────────────────────────────────────────────────────

const PAPER = [0xf4 / 255, 0xf1 / 255, 0xe9 / 255];
const ORANGE = [0xfa / 255, 0x4c / 255, 0x25 / 255];
const opacity = $('opacity');
const outlines = $('outlines');

// Panel 01: one blob in a 240 × 160 world, drawn at canvas size.
const one = { canvas: $('one-blob'), p: new Float32Array([120, 80, Math.log(34), Math.log(16), -0.5, 2.2, ...ORANGE]), drag: null };

function drawOne() {
  const { canvas, p } = one;
  const k = canvas.width / 240;
  const rgba = renderRGBA(p, 1, canvas.width, canvas.height, k, PAPER, Number(opacity.value) / 100);
  const ctx = canvas.getContext('2d');
  ctx.putImageData(new ImageData(rgba, canvas.width, canvas.height), 0, 0);
  if (outlines.checked) drawOutlines(ctx, p, 1, k, 1);
  // Handle on the long axis, so stretching has an obvious grip.
  const s = shape(p, 0);
  ctx.strokeStyle = '#20211e';
  ctx.lineWidth = 1.5 * (canvas.width / canvas.clientWidth || 1);
  ctx.beginPath();
  ctx.arc((s.mx + 2 * s.sx * s.co) * k, (s.my + 2 * s.sx * s.si) * k, 6 * (canvas.width / canvas.clientWidth || 1), 0, Math.PI * 2);
  ctx.stroke();
}

function worldPoint(e) {
  const r = one.canvas.getBoundingClientRect();
  return [((e.clientX - r.left) / r.width) * 240, ((e.clientY - r.top) / r.height) * 160];
}

one.canvas.addEventListener('pointerdown', (e) => {
  const [x, y] = worldPoint(e);
  const s = shape(one.p, 0);
  const dx = x - s.mx, dy = y - s.my;
  const inside = s.a * dx * dx + 2 * s.b * dx * dy + s.c * dy * dy < 1.5;
  one.drag = inside ? { kind: 'move', ox: dx, oy: dy } : { kind: 'shape' };
  one.canvas.setPointerCapture(e.pointerId);
  moveOne(e);
});
one.canvas.addEventListener('pointermove', (e) => { if (one.drag) moveOne(e); });
for (const type of ['pointerup', 'pointercancel']) one.canvas.addEventListener(type, () => { one.drag = null; });

function moveOne(e) {
  const [x, y] = worldPoint(e);
  const p = one.p;
  if (one.drag.kind === 'move') {
    p[0] = Math.min(240, Math.max(0, x - one.drag.ox));
    p[1] = Math.min(160, Math.max(0, y - one.drag.oy));
  } else {
    const dx = x - p[0], dy = y - p[1];
    p[4] = Math.atan2(dy, dx);
    p[2] = Math.log(Math.min(70, Math.max(6, Math.hypot(dx, dy) / 2)));
  }
  requestAnimationFrame(drawOne);
}

one.canvas.addEventListener('keydown', (e) => {
  const p = one.p;
  const keys = { ArrowLeft: [-6, 0], ArrowRight: [6, 0], ArrowUp: [0, -6], ArrowDown: [0, 6] };
  if (keys[e.key]) { p[0] = Math.min(240, Math.max(0, p[0] + keys[e.key][0])); p[1] = Math.min(160, Math.max(0, p[1] + keys[e.key][1])); }
  else if (e.key === '+' || e.key === '=') p[2] = Math.min(Math.log(70), p[2] + 0.1);
  else if (e.key === '-') p[2] = Math.max(Math.log(6), p[2] - 0.1);
  else if (e.key === 'r' || e.key === 'R') p[4] += 0.2;
  else return;
  e.preventDefault();
  drawOne();
});

// Panels 02 and 03: live fits of the apple, drawn here so opacity and outlines can change.
const panels = [
  { canvas: $('few-blobs'), n: 30, fit: null },
  { canvas: $('many-blobs'), n: 2000, fit: null },
];

function drawPanel(panel) {
  const { canvas, fit } = panel;
  if (!fit) return;
  const k = canvas.width / fit.w;
  const h = Math.round(fit.h * k);
  if (canvas.height !== h) canvas.height = h;
  const rgba = renderRGBA(fit.p, fit.n, canvas.width, canvas.height, k, PAPER, Number(opacity.value) / 100);
  const ctx = canvas.getContext('2d');
  ctx.putImageData(new ImageData(rgba, canvas.width, canvas.height), 0, 0);
  if (outlines.checked) drawOutlines(ctx, fit.p, fit.n, k, 1);
}

function drawOutlines(ctx, p, n, k, sigmas) {
  ctx.save();
  ctx.strokeStyle = 'rgba(32,33,30,.55)';
  ctx.lineWidth = n > 500 ? 0.6 : 1;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const s = shape(p, i);
    ctx.moveTo((s.mx + sigmas * s.sx * s.co) * k, (s.my + sigmas * s.sx * s.si) * k);
    ctx.ellipse(s.mx * k, s.my * k, sigmas * s.sx * k, sigmas * s.sy * k, p[i * STRIDE + 4], 0, Math.PI * 2);
  }
  ctx.stroke();
  ctx.restore();
}

function redrawExplainer() {
  drawOne();
  for (const panel of panels) drawPanel(panel);
}
opacity.addEventListener('input', () => requestAnimationFrame(redrawExplainer));
outlines.addEventListener('change', redrawExplainer);
drawOne();

// Fit the apple only when the explainer comes into view, one count after the other.
let explainerStarted = false;
function startExplainer() {
  if (explainerStarted) return;
  explainerStarted = true;
  const helper = new Worker(new URL('./splat-worker.mjs', import.meta.url), { type: 'module' });
  const img = new Image();
  img.onload = () => {
    const { w, h } = fitSize(img.naturalWidth, img.naturalHeight, 192);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);
    const pixels = ctx.getImageData(0, 0, w, h).data;
    let index = 0;
    const next = () => {
      const panel = panels[index];
      helper.postMessage({ type: 'fit', id: index + 1, pixels, w, h, n: panel.n, params: true, steps: 300, seed: 5 });
    };
    helper.onmessage = (event) => {
      const msg = event.data;
      const panel = panels[msg.id - 1];
      if (!panel || msg.type !== 'frame') return;
      panel.fit = { p: msg.p, n: msg.n, w: msg.w, h: msg.h };
      drawPanel(panel);
      if (msg.done && ++index < panels.length) next();
      if (msg.done && index >= panels.length) helper.terminate();
    };
    next();
  };
  img.src = 'samples/apple.jpg';
}

if ('IntersectionObserver' in window) {
  new IntersectionObserver((entries, observer) => {
    if (entries.some((e) => e.isIntersecting)) { observer.disconnect(); startExplainer(); }
  }, { rootMargin: '200px' }).observe($('how'));
} else startExplainer();

// The 3D section starts its worker and loads its trained blobs only when it comes into view.
let threeStarted = false;
const begin3D = () => { if (!threeStarted) { threeStarted = true; start3D(); } };
if ('IntersectionObserver' in window) {
  new IntersectionObserver((entries, observer) => {
    if (entries.some((e) => e.isIntersecting)) { observer.disconnect(); begin3D(); }
  }, { rootMargin: '300px' }).observe($('in-3d'));
} else begin3D();
