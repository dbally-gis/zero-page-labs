// Side-by-side live XPBD physics comparison: Reef knot vs Granny knot.
// Renders both knots in a shared split-viewport WebGL stage with zero-allocation in-place tube updates,
// synchronized camera orbiting, and direct 3D dragging of any rope end.
import { buildStrands } from './build.mjs';
import { diagramSVG } from './diagram.mjs';
import { bracketInvariant, clearance, findCrossings, mirrorPoly, pmul, resample, samePoly } from './geometry.mjs';
import { granny, reef } from './knots/reef.mjs';
import { RopeSim, applyBendTension, bendMetrics } from './physics.mjs';
import { LAY, ROPE, T, WHIPPING, createStage, ropeMaterial } from './rope3d.mjs';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

const canvas = $('#rope');
const stage = $('#stage');
const { renderer, scene, camera } = createStage(canvas);
renderer.setScissorTest(true);

const RADIAL = 12;
const CAP_GEO = new T.SphereGeometry(reef.radius * 0.995, 14, 10);
const RING_GEO = new T.TorusGeometry(reef.radius * 1.45, reef.radius * 0.22, 10, 20);
const RING_MAT = new T.MeshBasicMaterial({ color: '#D55E00' });

// Build an indexed cylindrical tube geometry once; updateTubeInPlace mutates positions & normals with zero GC.
function createDynamicTube(count, radius, colorHex, totalLen) {
  const segs = count - 1;
  const verts = (segs + 1) * (RADIAL + 1);
  const pos = new Float32Array(verts * 3);
  const norm = new Float32Array(verts * 3);
  const uv = new Float32Array(verts * 2);
  const col = new Float32Array(verts * 3);
  const c = new T.Color(colorHex).convertSRGBToLinear();
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    for (let j = 0; j <= RADIAL; j++) {
      const k = i * (RADIAL + 1) + j;
      uv[k * 2] = u;
      uv[k * 2 + 1] = j / RADIAL;
      col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
    }
  }
  const indices = [];
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < RADIAL; j++) {
      const a = i * (RADIAL + 1) + j;
      const b = (i + 1) * (RADIAL + 1) + j;
      const cIdx = (i + 1) * (RADIAL + 1) + (j + 1);
      const d = i * (RADIAL + 1) + (j + 1);
      indices.push(a, b, d, b, cIdx, d);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new T.BufferAttribute(norm, 3));
  geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
  geo.setAttribute('color', new T.BufferAttribute(col, 3));
  geo.setIndex(indices);
  const map = LAY.clone();
  map.needsUpdate = true;
  map.repeat.set(totalLen / (radius * 2.6), 1);
  const mesh = new T.Mesh(geo, ropeMaterial({ map }));
  const capMat = new T.MeshStandardMaterial({ color: colorHex, roughness: 0.82 });
  const whipMat = new T.MeshStandardMaterial({ color: WHIPPING, roughness: 0.6 });
  const cap0 = new T.Mesh(CAP_GEO, capMat);
  const cap1 = new T.Mesh(CAP_GEO, colorHex === ROPE.white ? whipMat : capMat);
  const ring0 = new T.Mesh(RING_GEO, RING_MAT);
  const ring1 = new T.Mesh(RING_GEO, RING_MAT);
  return { geo, mesh, cap0, cap1, ring0, ring1, count, radius };
}

// Parallel-transport (Bishop) frame tube update directly from flat Float64Array sim.pos.
const _cos = Float32Array.from({ length: RADIAL + 1 }, (_, j) => Math.cos((j / RADIAL) * Math.PI * 2));
const _sin = Float32Array.from({ length: RADIAL + 1 }, (_, j) => Math.sin((j / RADIAL) * Math.PI * 2));
const _vA = new T.Vector3(), _vB = new T.Vector3(), _q = new T.Quaternion(), _zAxis = new T.Vector3(0, 0, 1);

function updateTubeInPlace(tube, simPos, startIdx) {
  const n = tube.count, r = tube.radius;
  const posArr = tube.geo.getAttribute('position').array;
  const normArr = tube.geo.getAttribute('normal').array;

  // Initial tangent and orthogonal normal.
  let p0 = startIdx * 3, p1 = (startIdx + 1) * 3;
  let tx = simPos[p1] - simPos[p0], ty = simPos[p1 + 1] - simPos[p0 + 1], tz = simPos[p1 + 2] - simPos[p0 + 2];
  let tl = Math.hypot(tx, ty, tz) || 1;
  tx /= tl; ty /= tl; tz /= tl;

  // Pick a stable initial normal orthogonal to t.
  let rx = Math.abs(tz) < 0.9 ? 0 : 1, ry = 0, rz = Math.abs(tz) < 0.9 ? 1 : 0;
  let nx = ty * rz - tz * ry, ny = tz * rx - tx * rz, nz = tx * ry - ty * rx;
  let nl = Math.hypot(nx, ny, nz) || 1;
  nx /= nl; ny /= nl; nz /= nl;

  let prevTx = tx, prevTy = ty, prevTz = tz;
  for (let i = 0; i < n; i++) {
    const k = (startIdx + i) * 3;
    const px = simPos[k], py = simPos[k + 1], pz = simPos[k + 2];
    if (i > 0) {
      const a = (startIdx + Math.max(0, i - 1)) * 3;
      const b = (startIdx + Math.min(n - 1, i + 1)) * 3;
      tx = simPos[b] - simPos[a]; ty = simPos[b + 1] - simPos[a + 1]; tz = simPos[b + 2] - simPos[a + 2];
      tl = Math.hypot(tx, ty, tz) || 1;
      tx /= tl; ty /= tl; tz /= tl;
      // Rotate previous normal smoothly into the new tangent plane (Bishop parallel transport).
      const cx = prevTy * tz - prevTz * ty;
      const cy = prevTz * tx - prevTx * tz;
      const cz = prevTx * ty - prevTy * tx;
      const cl = Math.hypot(cx, cy, cz);
      if (cl > 1e-6) {
        const dot = Math.max(-1, Math.min(1, prevTx * tx + prevTy * ty + prevTz * tz));
        const ang = Math.acos(dot);
        const ax = cx / cl, ay = cy / cl, az = cz / cl;
        const cs = Math.cos(ang), sn = Math.sin(ang), omc = 1 - cs;
        const adn = ax * nx + ay * ny + az * nz;
        const acx = ay * nz - az * ny, acy = az * nx - ax * nz, acz = ax * ny - ay * nx;
        const nnx = nx * cs + acx * sn + ax * adn * omc;
        const nny = ny * cs + acy * sn + ay * adn * omc;
        const nnz = nz * cs + acz * sn + az * adn * omc;
        nx = nnx; ny = nny; nz = nnz;
      }
      // Re-orthogonalize.
      const ndt = nx * tx + ny * ty + nz * tz;
      nx -= ndt * tx; ny -= ndt * ty; nz -= ndt * tz;
      nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      prevTx = tx; prevTy = ty; prevTz = tz;
    }
    const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx;
    const base = i * (RADIAL + 1);
    for (let j = 0; j <= RADIAL; j++) {
      const ca = _cos[j], sa = _sin[j];
      const vnx = nx * ca + bx * sa, vny = ny * ca + by * sa, vnz = nz * ca + bz * sa;
      const idx = (base + j) * 3;
      normArr[idx] = vnx; normArr[idx + 1] = vny; normArr[idx + 2] = vnz;
      posArr[idx] = px + vnx * r; posArr[idx + 1] = py + vny * r; posArr[idx + 2] = pz + vnz * r;
    }
  }
  tube.geo.getAttribute('position').needsUpdate = true;
  tube.geo.getAttribute('normal').needsUpdate = true;
  tube.geo.computeBoundingSphere();

  // End caps and interactive drag rings.
  const s0 = startIdx * 3, s1 = (startIdx + 1) * 3;
  const e0 = (startIdx + n - 1) * 3, e1 = (startIdx + n - 2) * 3;
  tube.cap0.position.set(simPos[s0], simPos[s0 + 1], simPos[s0 + 2]);
  tube.cap1.position.set(simPos[e0], simPos[e0 + 1], simPos[e0 + 2]);
  tube.ring0.position.copy(tube.cap0.position);
  _vA.set(simPos[s1] - simPos[s0], simPos[s1 + 1] - simPos[s0 + 1], simPos[s1 + 2] - simPos[s0 + 2]).normalize();
  tube.ring0.quaternion.copy(_q.setFromUnitVectors(_zAxis, _vA));
  tube.ring1.position.copy(tube.cap1.position);
  _vB.set(simPos[e0] - simPos[e1], simPos[e0 + 1] - simPos[e1 + 1], simPos[e0 + 2] - simPos[e1 + 2]).normalize();
  tube.ring1.quaternion.copy(_q.setFromUnitVectors(_zAxis, _vB));
}

function makeRig(knot, id) {
  const baseLines = buildStrands(knot);
  const sim = new RopeSim(baseLines, knot.radius, { friction: 0.38, damping: 0.96, bendCompliance: 0.008 });
  const group = new T.Group();
  const tubes = sim.strands.map((st, sIdx) => {
    const colorHex = ROPE[knot.strands[sIdx].color];
    const totalLen = (st.count - 1) * sim.ds;
    const tube = createDynamicTube(st.count, knot.radius, colorHex, totalLen);
    group.add(tube.mesh, tube.cap0, tube.cap1, tube.ring0, tube.ring1);
    updateTubeInPlace(tube, sim.pos, st.start);
    return tube;
  });
  scene.add(group);
  const initLines = sim.getLines();
  const startSpanY = bendMetrics(initLines).spanY;
  const startTailX = initLines[1].at(-1)[0];
  return { id, knot, sim, group, tubes, startSpanY, startTailX, setTailX: startTailX };
}

const rigs = [makeRig(reef, 'reef'), makeRig(granny, 'granny')];

const state = {
  mode: 'set',
  tension: 160,
  friction: 0.38,
  paused: false,
  colour: 'rope',
  view: '3d',
  orbit: { yaw: 0.34, pitch: 0.38, dist: 4.4 },
  aim: null,
  dragEnd: null, // { rig, nodeIdx, plane }
};

function colourAtFor(knot, k, f) {
  if (state.colour === 'parts') {
    const p = knot.parts.find((q) => q.ranges.some(([s, a, b]) => s === k && f >= a - 1e-9 && f <= b + 1e-9));
    if (p) return p.color;
  }
  return ROPE[knot.strands[k].color];
}

function repaintTubes() {
  const c = new T.Color();
  rigs.forEach((rig) => {
    rig.tubes.forEach((tube, k) => {
      const segs = tube.count - 1;
      const attr = tube.geo.getAttribute('color');
      for (let i = 0; i <= segs; i++) {
        c.set(colourAtFor(rig.knot, k, i / segs)).convertSRGBToLinear();
        for (let j = 0; j <= RADIAL; j++) attr.setXYZ(i * (RADIAL + 1) + j, c.r, c.g, c.b);
      }
      attr.needsUpdate = true;
      tube.cap0.material.color.set(colourAtFor(rig.knot, k, 0));
      if (k === 0) tube.cap1.material.color.set(colourAtFor(rig.knot, k, 1));
    });
  });
  if (state.view === 'diagram') renderDiagrams();
}

function renderDiagrams() {
  const targets = [$('#diag-reef'), $('#diag-granny')];
  rigs.forEach((rig, idx) => {
    const lines = rig.sim.getLines();
    const crossings = findCrossings(lines);
    const reveal = lines.map((l) => l.length - 1);
    const { viewBox, svg } = diagramSVG({
      knot: rig.knot, lines, crossings, reveal,
      colourAt: (k, f) => colourAtFor(rig.knot, k, f),
      ghost: false, mirror: false, xray: false,
      clipX: [-2.6, 2.6], clipY: [-1.1, 1.1], pad: 0.35,
    });
    targets[idx].setAttribute('viewBox', viewBox);
    targets[idx].innerHTML = svg;
  });
}

const CAPTIONS = {
  set: 'Pulling all four ends equally: the reef nests flat while the granny twists out of plane.',
  load: 'Loading only the two upper standing parts: the reef holds while the granny’s tails creep inward.',
  slack: 'Tension off: grab any leg of either knot directly in 3D to pull it by hand.',
};

function resetAll() {
  rigs.forEach((rig) => {
    rig.sim.reset();
    rig.sim.friction = state.friction;
    rig.setTailX = rig.startTailX;
    rig.sim.strands.forEach((st, k) => updateTubeInPlace(rig.tubes[k], rig.sim.pos, st.start));
  });
  $('#topo-note').textContent = '';
  updateMetrics();
}

function setMode(m) {
  state.mode = m;
  $$('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === m)));
  $('#caption').textContent = CAPTIONS[m];
  if (m === 'load') {
    rigs.forEach((rig) => { rig.setTailX = rig.sim.pos[rig.sim.endNode(1, 1) * 3]; });
  }
}

// ---------- layout & split rendering ----------
// Always stack Reef (top) directly over Granny (bottom) so horizontal ropes fill each pane cleanly.
const splitDir = 'v';
function resize() {
  const r = stage.getBoundingClientRect();
  if (!r.width || !r.height) return;
  renderer.setSize(r.width, r.height, false);
  stage.dataset.split = splitDir;
}
new ResizeObserver(resize).observe(stage);

function placeCamera() {
  const { yaw, pitch, dist } = state.orbit;
  camera.position.set(
    dist * Math.cos(pitch) * Math.sin(yaw),
    dist * Math.sin(pitch),
    dist * Math.cos(pitch) * Math.cos(yaw),
  );
  camera.lookAt(0, 0, 0);
}

function paneRect(paneIdx) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (splitDir === 'h') return { x: paneIdx * (w / 2), y: 0, w: w / 2, h };
  // WebGL scissor y=0 is bottom; pane 0 is top half, pane 1 is bottom half.
  return { x: 0, y: paneIdx === 0 ? h / 2 : 0, w, h: h / 2 };
}

function renderSplit() {
  placeCamera();
  rigs.forEach((rig, idx) => {
    const p = paneRect(idx);
    camera.aspect = p.w / Math.max(1, p.h);
    camera.updateProjectionMatrix();
    renderer.setViewport(p.x, p.y, p.w, p.h);
    renderer.setScissor(p.x, p.y, p.w, p.h);
    rigs.forEach((other, j) => { other.group.visible = j === idx; });
    renderer.render(scene, camera);
  });
}

// ---------- pointer interaction: grab any end handle OR orbit both knots ----------
const raycaster = new T.Raycaster();
const pointerNDC = new T.Vector2();
const dragPlane = new T.Plane();
const hitPt = new T.Vector3();

function paneForClient(clientX, clientY) {
  const r = canvas.getBoundingClientRect();
  const lx = clientX - r.left, ly = clientY - r.top;
  if (splitDir === 'h') {
    const idx = lx < r.width / 2 ? 0 : 1;
    const pw = r.width / 2;
    pointerNDC.set(((lx - idx * pw) / pw) * 2 - 1, -(ly / r.height) * 2 + 1);
    return { idx, aspect: pw / r.height };
  }
  const idx = ly < r.height / 2 ? 0 : 1;
  const ph = r.height / 2;
  pointerNDC.set((lx / r.width) * 2 - 1, -((ly - idx * ph) / ph) * 2 + 1);
  return { idx, aspect: r.width / ph };
}

function pickEndHandle(clientX, clientY) {
  const { idx, aspect } = paneForClient(clientX, clientY);
  const rig = rigs[idx];
  placeCamera();
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  raycaster.setFromCamera(pointerNDC, camera);
  // Allow grabbing any node on the four outer legs (outside the inner 20% bight) so dragging works zoomed in too.
  let best = null, bestD = 0.28;
  for (let s = 0; s < 2; s++) {
    const st = rig.sim.strands[s];
    const lo = Math.floor(st.count * 0.35), hi = Math.ceil(st.count * 0.65);
    for (let i = 0; i < st.count; i++) {
      if (i > lo && i < hi) continue;
      const nodeIdx = st.start + i;
      const k = nodeIdx * 3;
      const pt = new T.Vector3(rig.sim.pos[k], rig.sim.pos[k + 1], rig.sim.pos[k + 2]);
      const d = raycaster.ray.distanceToPoint(pt);
      if (d < bestD) { bestD = d; best = { rig, idx, nodeIdx, pt }; }
    }
  }
  return best;
}

let orbitDrag = null;
canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture(e.pointerId);
  state.aim = null;
  const picked = pickEndHandle(e.clientX, e.clientY);
  if (picked) {
    const camDir = new T.Vector3();
    camera.getWorldDirection(camDir);
    dragPlane.setFromNormalAndCoplanarPoint(camDir, picked.pt);
    picked.rig.sim.pinNode(picked.nodeIdx, picked.pt.x, picked.pt.y, picked.pt.z);
    state.dragEnd = picked;
    canvas.style.cursor = 'grabbing';
    return;
  }
  orbitDrag = { x: e.clientX, y: e.clientY };
});

canvas.addEventListener('pointermove', (e) => {
  if (state.dragEnd) {
    const { aspect } = paneForClient(e.clientX, e.clientY);
    placeCamera();
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    raycaster.setFromCamera(pointerNDC, camera);
    if (raycaster.ray.intersectPlane(dragPlane, hitPt)) {
      state.dragEnd.rig.sim.pinNode(state.dragEnd.nodeIdx, hitPt.x, hitPt.y, hitPt.z);
    }
    return;
  }
  if (orbitDrag) {
    state.orbit.yaw -= (e.clientX - orbitDrag.x) * 0.008;
    state.orbit.pitch = Math.max(-1.45, Math.min(1.45, state.orbit.pitch + (e.clientY - orbitDrag.y) * 0.008));
    orbitDrag.x = e.clientX; orbitDrag.y = e.clientY;
  }
});

const endDrag = () => {
  if (state.dragEnd) {
    state.dragEnd.rig.sim.unpinNode(state.dragEnd.nodeIdx);
    state.dragEnd = null;
    canvas.style.cursor = 'grab';
  }
  orbitDrag = null;
};
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('wheel', (e) => {
  e.preventDefault(); state.aim = null;
  state.orbit.dist = Math.max(2.2, Math.min(20, state.orbit.dist * Math.exp(e.deltaY * 0.001)));
}, { passive: false });
canvas.addEventListener('dblclick', () => { state.aim = { yaw: 0.34, pitch: 0.38, dist: 4.4 }; });

// ---------- metrics & topology verification ----------
const loop = (f, n = 400) => Array.from({ length: n }, (_, i) => f((2 * Math.PI * i) / n));
const TREFOIL = bracketInvariant(loop((t) => [Math.sin(t) + 2 * Math.sin(2 * t), Math.cos(t) - 2 * Math.cos(2 * t), -Math.sin(3 * t)])).poly;
const SQ_POLY = pmul(TREFOIL, mirrorPoly(TREFOIL));
const GR1_POLY = pmul(TREFOIL, TREFOIL);
const GR2_POLY = pmul(mirrorPoly(TREFOIL), mirrorPoly(TREFOIL));

function closeBend(lines) {
  const [red, white] = lines;
  const xs = [...red, ...white].map((p) => p[0]);
  const minX = Math.min(...xs) - 1, maxX = Math.max(...xs) + 1;
  const w0 = white[0], w1 = white.at(-1), r0 = red[0], r1 = red.at(-1);
  return resample([
    ...white, [maxX, w1[1], w1[2]], [maxX, -4, 0], [minX, -4, 0], [minX, r1[1], r1[2]],
    ...[...red].reverse(),
    [minX, r0[1], r0[2]], [minX, 4, 0], [maxX, 4, 0], [maxX, w0[1], w0[2]],
  ], 0.05);
}

function updateMetrics() {
  rigs.forEach((rig) => {
    const p = rig.id === 'reef' ? 'r' : 'g';
    const lines = rig.sim.getLines();
    const m = bendMetrics(lines);
    const collapse = Math.max(0, Math.round((1 - m.spanY / rig.startSpanY) * 100));
    const tailX = lines[1].at(-1)[0];
    const slip = Math.max(0, rig.setTailX - tailX);
    const cl = clearance(lines, rig.knot.radius).min;
    $(`#${p}-tilt`).textContent = `${m.legTiltDeg.toFixed(1)}°`;
    $(`#${p}-twist`).textContent = m.twistZ.toFixed(3);
    $(`#${p}-collapse`).textContent = `${collapse}%`;
    $(`#${p}-slip`).textContent = slip.toFixed(2);
    $(`#${p}-clear`).textContent = `${cl >= 0 ? '+' : ''}${cl.toFixed(3)}`;
  });
}

function verifyTopology() {
  const results = rigs.map((rig) => {
    const poly = bracketInvariant(closeBend(rig.sim.getLines())).poly;
    const ok = rig.id === 'reef'
      ? samePoly(poly, SQ_POLY)
      : (samePoly(poly, GR1_POLY) || samePoly(poly, GR2_POLY));
    return `${rig.knot.name}: ${ok ? 'intact ✓' : 'CHANGED ✖'}`;
  });
  $('#topo-note').textContent = `Kauffman bracket — ${results.join(' · ')}`;
  return results;
}

// ---------- UI controls ----------
$$('[data-mode]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
$('#pause').addEventListener('click', (e) => {
  state.paused = !state.paused;
  e.currentTarget.setAttribute('aria-pressed', String(state.paused));
  e.currentTarget.textContent = state.paused ? 'Resume' : 'Pause';
});
$('#reset').addEventListener('click', resetAll);
$('#tension').addEventListener('input', (e) => {
  state.tension = Number(e.target.value);
  $('#tension-val').textContent = String(state.tension);
});
$('#friction').addEventListener('input', (e) => {
  state.friction = Number(e.target.value);
  $('#friction-val').textContent = state.friction.toFixed(2);
  rigs.forEach((rig) => { rig.sim.friction = state.friction; });
});
$$('[data-angle]').forEach((b) => b.addEventListener('click', () => {
  state.aim = {
    iso: { yaw: 0.34, pitch: 0.38, dist: 4.4 },
    front: { yaw: 0, pitch: 0.04, dist: 4.4 },
    side: { yaw: Math.PI / 2 - 0.12, pitch: 0.1, dist: 3.4 },
    top: { yaw: 0, pitch: 1.4, dist: 4.4 },
    wide: { yaw: 0.25, pitch: 0.25, dist: 10.5 },
  }[b.dataset.angle];
}));
$$('[data-colour]').forEach((b) => b.addEventListener('click', () => {
  state.colour = b.dataset.colour;
  $$('[data-colour]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  repaintTubes();
}));
$$('[data-view]').forEach((b) => b.addEventListener('click', () => {
  state.view = b.dataset.view;
  $$('[data-view]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  canvas.hidden = state.view !== '3d';
  $('#phys-diagrams').hidden = state.view !== 'diagram';
  $$('.angle-only').forEach((x) => { x.disabled = state.view !== '3d'; });
  if (state.view === 'diagram') renderDiagrams();
}));
$('#check-topo').addEventListener('click', verifyTopology);

// ---------- main loop ----------
let last = performance.now();
let simMsAvg = 0, fpsAvg = 60, frameCount = 0;

function stepOnce(dt) {
  const t0 = performance.now();
  rigs.forEach((rig) => {
    if (state.mode === 'slack') rig.sim.clearForces();
    else applyBendTension(rig.sim, state.mode, state.tension);
    rig.sim.step(dt);
    rig.sim.strands.forEach((st, k) => updateTubeInPlace(rig.tubes[k], rig.sim.pos, st.start));
  });
  const elapsed = performance.now() - t0;
  simMsAvg = simMsAvg ? simMsAvg * 0.9 + elapsed * 0.1 : elapsed;
}

function loopFrame(now) {
  const rawDt = (now - last) / 1000;
  last = now;
  const dt = Math.min(1 / 30, Math.max(1 / 240, rawDt));
  if (rawDt > 0) fpsAvg = fpsAvg * 0.92 + (1 / rawDt) * 0.08;

  if (!state.paused) stepOnce(1 / 60);

  if (state.aim) {
    const o = state.orbit, a = state.aim, k = 1 - Math.pow(0.015, dt);
    let dy = a.yaw - o.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    o.yaw += dy * k; o.pitch += (a.pitch - o.pitch) * k; o.dist += (a.dist - o.dist) * k;
    if (Math.abs(dy) + Math.abs(a.pitch - o.pitch) + Math.abs(a.dist - o.dist) * 0.1 < 1e-3) state.aim = null;
  }

  if (state.view === '3d') renderSplit();
  else if (frameCount % 3 === 0) renderDiagrams();
  frameCount++;
  if (frameCount % 15 === 0) {
    updateMetrics();
    $('#perf-sim').textContent = `Sim + mesh: ${simMsAvg.toFixed(2)} ms/frame`;
    $('#perf-fps').textContent = `FPS: ${Math.round(fpsAvg)}`;
  }
  requestAnimationFrame(loopFrame);
}

resize();
updateMetrics();
requestAnimationFrame(loopFrame);

// Test hook for deterministic browser inspection.
window.__physics = {
  state, rigs, stepOnce, renderSplit, updateMetrics, verifyTopology, setMode, resetAll,
  advance: (frames = 180) => {
    for (let i = 0; i < frames; i++) stepOnce(1 / 60);
    updateMetrics();
    renderSplit();
    return { simMsAvg, topo: verifyTopology() };
  },
};
