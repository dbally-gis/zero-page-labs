// Shared 3D rope pieces for the viewer and the quiz: the laid-rope look, tubes along a path, and the stage.
import * as T from '../vendor/three-0.160.1.module.min.js';
import { cumulative } from './geometry.mjs';

export { T };
export const ROPE = { white: '#eadfc8', red: '#c9432b' };
export const WHIPPING = '#20211e';
export const BACKDROP = '#e8e3d6';

// ---------- rope look: three laid strands ----------
function layTexture() {
  // Going once round the rope crosses three strands, so shade depends on (along + 3 * around).
  const W = 64, H = 96;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const img = g.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const s = (x / W + (3 * y) / H) % 1;
    const v = Math.round(255 * (0.62 + 0.38 * Math.pow(Math.sin(Math.PI * s), 0.7)));
    const i = (y * W + x) * 4;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const tex = new T.CanvasTexture(c);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
export const LAY = layTexture();

export class PolyCurve extends T.Curve {
  constructor(points) {
    super();
    this.pts = points.map((p) => new T.Vector3(...p));
    this.cum = cumulative(points);
    this.total = this.cum.at(-1);
  }
  getPoint(u, target = new T.Vector3()) {
    const s = Math.min(1, Math.max(0, u)) * this.total;
    let lo = 0, hi = this.cum.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (this.cum[m] < s) lo = m; else hi = m; }
    const t = (s - this.cum[lo]) / (this.cum[hi] - this.cum[lo] || 1);
    return target.copy(this.pts[lo]).lerp(this.pts[hi], t);
  }
}

export const ropeMaterial = (opts) => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, side: T.DoubleSide, ...opts });

// A rope tube along a path, with a per-vertex colour buffer and its own copy of the lay texture.
export function ropeTube(points, radius) {
  const curve = new PolyCurve(points);
  const segs = points.length - 1, radial = 14;
  const geo = new T.TubeGeometry(curve, segs, radius, radial, false);
  geo.setAttribute('color', new T.Float32BufferAttribute(new Float32Array((segs + 1) * (radial + 1) * 3), 3));
  const map = LAY.clone(); map.needsUpdate = true;
  map.repeat.set(curve.total / (radius * 2.6), 1);
  return { curve, geo, segs, radial, map };
}

// Colour a tube along its length: colourAt(f) gives a CSS colour for rope fraction f.
export function paintTube(tube, colourAt) {
  const c = new T.Color();
  const attr = tube.geo.getAttribute('color');
  for (let i = 0; i <= tube.segs; i++) {
    c.set(colourAt(i / tube.segs)).convertSRGBToLinear();
    for (let j = 0; j <= tube.radial; j++) attr.setXYZ(i * (tube.radial + 1) + j, c.r, c.g, c.b);
  }
  attr.needsUpdate = true;
  return attr;
}

// Renderer, camera and lights shared by both pages.
export function createStage(canvas) {
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  } catch {
    try {
      renderer = new T.WebGLRenderer({ canvas, antialias: false });
    } catch (err) {
      const box = canvas.parentElement;
      if (box) {
        const msg = document.createElement('p');
        msg.style.cssText = 'position:absolute;inset:16px;margin:auto;max-width:340px;height:fit-content;padding:12px 14px;background:#f7f3ea;border:1px solid #20211e;font:13px/1.45 "IBM Plex Mono",monospace;color:#20211e;z-index:5';
        msg.textContent = `3D WebGL could not start in this browser (${err?.message || 'no WebGL context'}). Try enabling hardware acceleration in Chrome or switch to Diagram view.`;
        box.append(msg);
      }
      throw err;
    }
  }
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    const box = canvas.parentElement;
    if (box && !box.querySelector('.gl-lost')) {
      const msg = document.createElement('p');
      msg.className = 'gl-lost';
      msg.style.cssText = 'position:absolute;left:14px;bottom:14px;margin:0;padding:8px 10px;background:#f7f3ea;border:1px solid #fa4c25;font:12px/1.4 "IBM Plex Mono",monospace;color:#20211e;z-index:5';
      msg.textContent = 'WebGL context lost — reload the page to restore 3D.';
      box.append(msg);
    }
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const scene = new T.Scene();
  scene.background = new T.Color(BACKDROP);
  const camera = new T.PerspectiveCamera(32, 4 / 3, 0.1, 100);
  scene.add(new T.HemisphereLight('#fffaf0', '#8f8676', 1.5));
  const key = new T.DirectionalLight('#fff4e0', 2.2); key.position.set(3, 5, 6); scene.add(key);
  const rim = new T.DirectionalLight('#dfe8ff', 0.9); rim.position.set(-5, -2, -4); scene.add(rim);
  return { renderer, scene, camera, lights: { key, rim } };
}

// A finished knot as one group: solid rope, rounded ends, whipping on the working end.
// colourAt(k, f) gives the colour of strand k at rope fraction f.
export function finishedKnot(knot, lines, colourAt) {
  const group = new T.Group();
  const capGeo = new T.SphereGeometry(knot.radius * 0.995, 16, 10);
  const whipMat = new T.MeshStandardMaterial({ color: WHIPPING, roughness: 0.6 });
  const tubes = lines.map((pts, k) => {
    const tube = ropeTube(pts, knot.radius);
    paintTube(tube, (f) => colourAt(k, f));
    group.add(new T.Mesh(tube.geo, ropeMaterial({ map: tube.map })));
    const cap = (f) => {
      const m = new T.Mesh(capGeo, new T.MeshStandardMaterial({ roughness: 0.82, color: colourAt(k, f) }));
      m.position.copy(tube.curve.getPoint(f));
      group.add(m);
    };
    cap(0);
    if (knot.strands[k].working) {
      const tan = tube.curve.getTangent(1 - 1e-4), tip = tube.curve.getPoint(1);
      const whip = new T.Mesh(new T.CylinderGeometry(knot.radius * 1.04, knot.radius * 1.04, knot.radius * 3, 16), whipMat);
      whip.position.copy(tip).addScaledVector(tan, -knot.radius * 1.5);
      whip.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), tan);
      const end = new T.Mesh(capGeo, whipMat); end.position.copy(tip);
      group.add(whip, end);
    } else cap(1);
    return tube;
  });
  return { group, tubes };
}
