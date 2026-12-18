import { buildStrands } from './build.mjs';
import { findCrossings } from './geometry.mjs';
import { BY_ID, CATALOG, INDUSTRIES, loadKnotRecord } from './knots/catalog.mjs';
import { T, ROPE, WHIPPING, PolyCurve, createStage, paintTube, ropeMaterial, ropeTube } from './rope3d.mjs';
import { GUIDE, diagramSVG } from './diagram.mjs';
import { blendLines, endOf as endOfKnot, moveStep, moves, pullAnchor, setAmount, spanIndices, stepRanges, tightLines } from './tutorial.mjs';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

// ---------- scene ----------
const canvas = $('#rope');
const { renderer, scene, camera } = createStage(canvas);
const world = new T.Group(); scene.add(world);

const state = {
  knot: null, lines: [], strands: [], crossings: [],
  progress: 0, goal: 0, speed: 1,
  colour: 'rope', focus: null, ghost: true, xray: false, mirror: false, turntable: false, view: '3d', follow: true,
  base: [], tight: null, snug: 0, moves: [], move: -1,
  orbit: { yaw: 0, pitch: 0, dist: 6 }, aim: null, home: null, target: new T.Vector3(),
};

function strandMeshes(knot, lines) {
  return lines.map((pts, k) => {
    const spec = knot.strands[k];
    const tube = ropeTube(pts, knot.radius);
    const { curve, geo, segs, radial, map } = tube;
    const solid = ropeMaterial({ map });
    const faded = ropeMaterial({ map, transparent: true, opacity: 0.13, depthWrite: false });
    const xray = ropeMaterial({ map, transparent: true, opacity: 0.42, depthWrite: false });
    const mesh = new T.Mesh(geo, [solid, faded, xray]);
    // The finished shape, shown faintly ahead of the working end.
    const ghost = new T.Mesh(geo.clone(), ropeMaterial({ transparent: true, opacity: 0.12, depthWrite: false }));
    ghost.renderOrder = -1;
    const capGeo = new T.SphereGeometry(knot.radius * 0.995, 16, 10);
    const startCap = new T.Mesh(capGeo, new T.MeshStandardMaterial({ roughness: 0.82 }));
    startCap.position.copy(curve.pts[0]);
    const whipMat = new T.MeshStandardMaterial({ color: WHIPPING, roughness: 0.6 });
    const whip = new T.Mesh(new T.CylinderGeometry(knot.radius * 1.04, knot.radius * 1.04, knot.radius * 3, 16), whipMat);
    const whipCap = new T.Mesh(capGeo, whipMat);
    const group = new T.Group();
    group.add(ghost, mesh, startCap, whip, whipCap);
    world.add(group);
    return { k, spec, tube, curve, geo, mesh, ghost, segs, radial, startCap, whip, whipCap, mats: { solid, faded, xray } };
  });
}

// Colour for a point along strand k: its part colour, or the plain rope colour.
function colourAt(k, f) {
  const knot = state.knot;
  if (state.colour === 'parts') {
    const p = knot.parts.find((q) => q.ranges.some(([s, a, b]) => s === k && f >= a - 1e-9 && f <= b + 1e-9));
    if (p) return p.color;
  }
  return ROPE[knot.strands[k].color];
}

function paint() {
  dirty = true;
  state.strands.forEach((s) => {
    const attr = paintTube(s.tube, (f) => colourAt(s.k, f));
    s.ghost.geometry.setAttribute('color', attr);
    s.startCap.material.color.set(colourAt(s.k, 0));
  });
  state.props.forEach((obj) => {
    obj.traverse((child) => {
      if (!child.material) return;
      const m = child.material;
      m.transparent = state.xray; m.opacity = state.xray ? 0.3 : 1; m.depthWrite = !state.xray; m.needsUpdate = true;
    });
  });
  renderLegend();
  if (state.view === 'diagram') drawDiagram();
}

// Posts, stakes, logs, rails (cylinders) and metal rings / fishing hook eyes (tori).
function propMesh(o) {
  if (o.kind === 'ring') {
    const g = new T.Group();
    const mat = new T.MeshStandardMaterial({ color: o.color || '#767b80', roughness: 0.38, metalness: 0.45 });
    const torus = new T.Mesh(new T.TorusGeometry(o.major, o.tube, 18, 48), mat);
    if (o.axis === 'x') torus.rotation.y = Math.PI / 2;
    else if (o.axis === 'y') torus.rotation.x = Math.PI / 2;
    g.add(torus);
    if (o.shank) {
      const sh = new T.Mesh(new T.CylinderGeometry(o.tube, o.tube, o.shank.len, 16, 1), mat);
      sh.rotation.z = Math.PI / 2;
      sh.position.set(o.shank.x0 - o.center[0] - o.shank.len / 2, 0, 0);
      g.add(sh);
    }
    g.position.set(...o.center);
    world.add(g);
    return g;
  }
  const geo = new T.CylinderGeometry(o.radius, o.radius, o.to - o.from, 48, 1);
  geo.translate(0, (o.to + o.from) / 2, 0);
  if (o.axis === 'x') geo.rotateZ(-Math.PI / 2);
  const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color: o.color || '#8a6a48', roughness: 0.7 }));
  m.position.set(...o.center);
  world.add(m);
  return m;
}

// ---------- knot loading and framing ----------
let loadSeq = 0;
async function loadKnot(id) {
  const seq = ++loadSeq;
  const entry = BY_ID[id] || BY_ID.overhand;
  const knot = await loadKnotRecord(entry.id);
  if (seq !== loadSeq) return; // superseded by a newer click
  world.clear();
  state.knot = knot;
  state.focus = null;
  state.base = state.lines = buildStrands(knot);
  state.tight = knot.snug ? tightLines(knot, state.base) : null;
  state.snug = 0;
  state.strands = strandMeshes(knot, state.lines);
  state.crossings = findCrossings(state.lines);
  state.moves = moves(knot, state.lines, state.crossings);
  state.props = (knot.objects || []).map(propMesh);
  state.move = -1;
  buildGuide();
  frame();
  renderInfo();
  paint();
  state.progress = state.goal = startOf();
  setGoal(knot.steps[0].to);
  history.replaceState(null, '', `#${knot.id}`);
  $$('[data-knot]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.knot === knot.id)));
  $('[data-angle=tier]').hidden = !knot.tier;
  $('#view-note').textContent = '';
  $('#part-note').textContent = '';
  $('#sheet-link').href = new URL(`../sheet.html#${knot.id}`, import.meta.url).href;
}

function frame() {
  const knot = state.knot;
  const box = new T.Box3();
  state.lines.forEach((pts) => pts.forEach((p) => box.expandByPoint(new T.Vector3(...p))));
  (knot.objects || []).forEach((o) => {
    const c = new T.Vector3(...o.center);
    box.expandByPoint(c.clone().addScalar(o.radius)).expandByPoint(c.clone().addScalar(-o.radius));
  });
  const v = knot.view || {};
  if (v.clipY) { box.min.y = Math.max(box.min.y, v.clipY[0]); box.max.y = Math.min(box.max.y, v.clipY[1]); }
  if (v.clipX) { box.min.x = Math.max(box.min.x, v.clipX[0]); box.max.x = Math.min(box.max.x, v.clipX[1]); }
  state.box = box;
  state.target = box.getCenter(new T.Vector3());
  const dir = new T.Vector3(...knot.camera.position).sub(new T.Vector3(...knot.camera.target)).normalize();
  state.home = { yaw: Math.atan2(dir.x, dir.z), pitch: Math.asin(dir.y), dist: fitDist(box), target: state.target.clone() };
  state.orbit = { ...state.home };
  state.aim = null;
}

// Camera distance that fits a box, seen from the front.
function fitDist(box) {
  const size = box.getSize(new T.Vector3());
  const tan = Math.tan((camera.fov * Math.PI) / 360);
  return 1.12 * Math.max(size.y / 2 / tan, size.x / 2 / (tan * camera.aspect)) + size.z / 2;
}

// Follow: frame the rope that moves in step j and the crossings it makes, never closer than half the knot.
function followStep(j) {
  const knot = state.knot, step = knot.steps[j];
  const box = new T.Box3();
  if (step.snug) {
    if (state.moves.length) state.moves.forEach((m) => box.expandByPoint(new T.Vector3(m.x, m.y, 0)));
    else box.copy(state.box);
    (knot.snug.pulls || []).forEach((p) => {
      const { point: at } = pullAnchor(knot, state.lines, p);
      box.expandByPoint(new T.Vector3(at[0] + p.dir[0] * 1.5, at[1] + p.dir[1] * 1.5, at[2] + (p.dir[2] || 0) * 1.5));
    });
  }
  else {
    const [from, to] = stepRanges(knot)[j];
    const [i0, i1] = spanIndices(knot, state.lines, from, to);
    const line = state.lines[knot.strands.findIndex((s) => s.working)];
    for (let i = i0; i <= i1; i++) box.expandByPoint(new T.Vector3(...line[i]));
    state.moves.filter((m) => m.step === j).forEach((m) => box.expandByPoint(new T.Vector3(m.x, m.y, 0)));
  }
  if (box.isEmpty()) return;
  const whole = state.box.getSize(new T.Vector3()), size = box.getSize(new T.Vector3());
  const min = 0.5 * Math.max(whole.x, whole.y);
  box.expandByVector(new T.Vector3(Math.max(0, min - size.x) / 2, Math.max(0, min - size.y) / 2, 0));
  // Keep the framed area inside the knot's own clip (the long standing part is cut off on purpose).
  const target = box.getCenter(new T.Vector3());
  // Keep the angle the learner chose (or is turning to); only move and zoom.
  const o = state.aim || state.orbit;
  const far = step.snug ? 1.3 : 1;
  state.aim = { yaw: o.yaw, pitch: o.pitch, dist: Math.min(state.home.dist * far, fitDist(box)), target };
}

// ---------- tying: one goal, approached forwards or backwards ----------
const working = () => state.strands.find((s) => s.spec.working);
const startOf = () => working().spec.start;
const endOf = () => endOfKnot(state.knot);

function setGoal(g) {
  state.goal = Math.min(endOf(), Math.max(startOf(), g));
  syncTransport();
}

function stepIndex(p) {
  // 0 = before the first step; i = within or at the end of step i.
  if (p <= startOf() + 1e-4) return 0;
  return Math.min(state.knot.steps.length, 1 + state.knot.steps.findIndex((s) => p <= s.to + 1e-4));
}
const stepEnd = (i) => (i <= 0 ? startOf() : state.knot.steps[i - 1].to);

const BASE_SPEED = 0.13; // rope fraction per second at 1×
function tick(dt) {
  if (!state.knot) return;
  if (state.progress !== state.goal) {
    const move = BASE_SPEED * state.speed * dt;
    const d = state.goal - state.progress;
    state.progress = Math.abs(d) <= move ? state.goal : state.progress + Math.sign(d) * move;
    applyProgress();
    if (state.progress === state.goal) syncTransport();
  }
  if (state.turntable && !drag) state.orbit.yaw += dt * 0.35;
  if (state.aim) {
    const o = state.orbit, a = state.aim, k = 1 - Math.pow(0.02, dt);
    let dy = a.yaw - o.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    o.yaw += dy * k; o.pitch += (a.pitch - o.pitch) * k; o.dist += (a.dist - o.dist) * k;
    if (a.target) state.target.lerp(a.target, k);
    const far = a.target ? state.target.distanceTo(a.target) : 0;
    if (Math.abs(dy) + Math.abs(a.pitch - o.pitch) + Math.abs(a.dist - o.dist) * 0.1 + far < 1e-3) state.aim = null;
  }
}

function revealedSegs(s) {
  const f = s.spec.working ? Math.min(1, state.progress) : s.spec.start;
  return Math.max(1, Math.round(f * s.segs));
}

// Setting the knot: blend every rope between its loose and snug shapes, keeping the mesh and its colours.
function applySnug() {
  const a = state.tight ? setAmount(state.knot, state.progress) : 0;
  if (a === state.snug) return;
  state.snug = a;
  state.lines = blendLines(state.base, state.tight, a);
  state.strands.forEach((s) => {
    const pts = state.lines[s.k];
    s.curve = new PolyCurve(pts);
    const g = new T.TubeGeometry(s.curve, s.segs, state.knot.radius, s.radial, false);
    ['position', 'normal'].forEach((n) => { s.geo.getAttribute(n).array.set(g.getAttribute(n).array); s.geo.getAttribute(n).needsUpdate = true; });
    s.geo.computeBoundingSphere();
    g.dispose();
    s.startCap.position.copy(s.curve.pts[0]);
  });
}

function applyProgress() {
  if (!state.knot) return;
  dirty = true;
  const knot = state.knot;
  applySnug();
  state.strands.forEach((s) => {
    const n = revealedSegs(s), per = s.radial * 6;
    // Material groups: 0 solid, 1 faded (another part is in focus), 2 x-ray.
    s.geo.clearGroups();
    if (state.focus !== null) {
      const ranges = knot.parts[state.focus].ranges.filter(([k]) => k === s.k)
        .map(([, a, b]) => [Math.round(a * s.segs), Math.min(n, Math.round(b * s.segs))]).filter(([a, b]) => b > a);
      let at = 0;
      ranges.forEach(([a, b]) => { if (a > at) s.geo.addGroup(at * per, (a - at) * per, 1); s.geo.addGroup(a * per, (b - a) * per, 0); at = b; });
      if (n > at) s.geo.addGroup(at * per, (n - at) * per, 1);
    } else {
      s.geo.addGroup(0, n * per, state.xray ? 2 : 0);
    }
    // The start cap fades with the part it belongs to.
    const capFaded = state.focus !== null && !knot.parts[state.focus].ranges.some(([k, a]) => k === s.k && a === 0);
    const capOpacity = capFaded ? 0.13 : state.xray && state.focus === null ? 0.42 : 1;
    Object.assign(s.startCap.material, { transparent: capOpacity < 1, opacity: capOpacity, depthWrite: capOpacity === 1 });
    s.ghost.visible = state.ghost && n < s.segs;
    s.ghost.geometry.setDrawRange(n * per, (s.segs - n) * per);
    const u = n / s.segs;
    const tip = s.curve.getPoint(u), tan = s.curve.getTangent(Math.max(1e-4, Math.min(1 - 1e-4, u)));
    const show = Boolean(s.spec.working);
    s.whip.visible = s.whipCap.visible = show;
    if (show) {
      s.whip.position.copy(tip).addScaledVector(tan, -knot.radius * 1.5);
      s.whip.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), tan);
      s.whipCap.position.copy(tip);
    }
  });
  $('#scrub').value = String(Math.round(((state.progress - startOf()) / (endOf() - startOf())) * 1000));
  markStep();
  updateGuide();
  if (state.view === 'diagram') drawDiagram();
}

// ---------- the next move: a dashed guide along the path, over/under labels, hold and pull arrows ----------
const guide = { group: new T.Group(), mesh: null, cone: null, pulls: [], step: -1, per: 0, i0: 0, i1: 0 };
const guideMat = new T.MeshBasicMaterial({ color: GUIDE });

function buildGuide() {
  guide.group.clear();
  guide.mesh = guide.cone = null; guide.step = -1; guide.pulls = [];
  world.add(guide.group); // inside the world, so it mirrors with the rope
  $('#marks').replaceChildren();
}

// Guide geometry for step j: a thin tube along the path the end takes, inside the ghost, ending in a cone.
function guideForStep(j) {
  const knot = state.knot;
  guide.group.clear(); guide.mesh = guide.cone = null; guide.pulls = [];
  guide.step = j;
  const step = knot.steps[j];
  if (step.snug) {
    (knot.snug.pulls || []).forEach((p) => {
      const { strand } = pullAnchor(knot, state.lines, p);
      const dir = new T.Vector3(p.dir[0], p.dir[1], p.dir[2] || 0).normalize();
      const shaft = new T.Mesh(new T.CylinderGeometry(knot.radius * 0.35, knot.radius * 0.35, 0.7, 12), guideMat);
      const cone = new T.Mesh(new T.ConeGeometry(knot.radius * 1.4, knot.radius * 4, 18), guideMat);
      const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir);
      shaft.quaternion.copy(q); cone.quaternion.copy(q);
      const g = new T.Group(); g.add(shaft, cone);
      guide.group.add(g);
      guide.pulls.push({ ...p, g, dir, w: strand });
    });
    return;
  }
  const [from, to] = stepRanges(knot)[j];
  const [i0, i1] = spanIndices(knot, state.lines, from, Math.min(1, to));
  if (i1 - i0 < 4) return;
  const line = state.lines[knot.strands.findIndex((s) => s.working)];
  const pts = line.slice(i0, i1 + 1);
  const tube = new T.TubeGeometry(new PolyCurve(pts), pts.length - 1, knot.radius * 0.4, 8, false);
  guide.mesh = new T.Mesh(tube, guideMat);
  guide.per = 8 * 6; guide.i0 = i0; guide.i1 = i1;
  const end = new T.Vector3(...pts.at(-1)), back = new T.Vector3(...pts[Math.max(0, pts.length - 5)]);
  guide.cone = new T.Mesh(new T.ConeGeometry(knot.radius * 1.15, knot.radius * 3.2, 18), guideMat);
  guide.cone.position.copy(end);
  guide.cone.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), end.clone().sub(back).normalize());
  guide.group.add(guide.mesh, guide.cone);
}

function updateGuide() {
  const knot = state.knot, j = moveStep(knot, state.progress);
  if (j !== guide.step) guideForStep(j);
  if (j !== state.move) {
    state.move = j;
    if (state.follow && state.view === '3d') followStep(j);
    renderMarks(j);
  }
  // Only the part of the move still to come is drawn.
  if (guide.mesh) {
    const at = Math.max(guide.i0, revealedSegs(working()));
    guide.mesh.geometry.setDrawRange((at - guide.i0) * guide.per, Math.max(0, guide.i1 - at) * guide.per);
    guide.mesh.visible = guide.cone.visible = at < guide.i1 - 2;
  }
  guide.pulls.forEach((p) => {
    const line = state.lines[p.w], at = line[Math.round(p.at * (line.length - 1))];
    const o = new T.Vector3(...at).addScaledVector(p.dir, knot.radius * 2);
    p.g.children[0].position.copy(o).addScaledVector(p.dir, 0.35);
    p.g.children[1].position.copy(o).addScaledVector(p.dir, 0.7 + knot.radius * 2);
  });
  $$('#marks .mark').forEach((el) => el.toggleAttribute('data-done', state.progress >= Number(el.dataset.at) - 1e-4));
}

// Labels sit over the 3D view in HTML; their screen positions follow the camera in placeMarks().
function renderMarks(j) {
  const knot = state.knot, step = knot.steps[j];
  const items = step.snug
    ? guide.pulls.map((p) => ({ pull: p, html: `<b>${p.text}</b>` }))
    : state.moves.filter((m) => m.step === j).map((m) => ({ m, html: `<b>${m.n}</b> ${m.word.toUpperCase()} <i></i>` }));
  $('#marks').replaceChildren(...items.map((it) => {
    const el = document.createElement('span');
    el.className = it.pull ? 'mark pull' : 'mark';
    el.innerHTML = `<span class="pill">${it.html}</span>`;
    if (it.m) { el.querySelector('i').textContent = it.m.what; el.dataset.at = String(it.m.at); el.dataset.word = it.m.word; }
    else el.dataset.at = '0';
    el._item = it;
    return el;
  }));
  placeMarks();
}

const v3 = new T.Vector3();
function placeMarks() {
  const els = $$('#marks .mark');
  if (!els.length) return;
  const r = canvas.getBoundingClientRect();
  world.updateMatrixWorld();
  // Labels go outwards from the knot's core, so they sit in clear space rather than over the rope.
  const ms = state.moves, core = ms.length ? new T.Vector3(ms.reduce((t, m) => t + m.x, 0) / ms.length, ms.reduce((t, m) => t + m.y, 0) / ms.length, 0) : state.target.clone();
  const centre = world.localToWorld(core).project(camera);
  els.forEach((el) => {
    const it = el._item;
    if (it.m) v3.set(it.m.x, it.m.y, it.m.z);
    else { const p = it.pull, line = state.lines[p.w], at = line[Math.round(p.at * (line.length - 1))]; v3.set(...at).addScaledVector(p.dir, 0.9 + state.knot.radius * 4); }
    world.localToWorld(v3);
    v3.project(camera);
    const x = (v3.x * 0.5 + 0.5) * r.width, y = (-v3.y * 0.5 + 0.5) * r.height;
    el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    // Outwards from the core, unless that runs off the stage (small screens): then the other way.
    const pw = el.firstChild.offsetWidth + 16;
    let side = v3.x >= centre.x ? 'r' : 'l';
    if (side === 'r' && x + pw > r.width && x - pw >= 0) side = 'l';
    else if (side === 'l' && x - pw < 0 && x + pw <= r.width) side = 'r';
    el.dataset.side = side;
  });
}

// ---------- side panel ----------
function renderInfo() {
  const k = state.knot;
  $('#family').textContent = k.family;
  $('#name').textContent = k.name;
  $('#aka').textContent = k.aka;
  $('#use').textContent = k.use;
  $('#check').textContent = k.check;
  $('#intro').textContent = k.intro;
  $('#steps').replaceChildren(...k.steps.map((s, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = s.text;
    b.addEventListener('click', () => { state.progress = stepEnd(i); applyProgress(); setGoal(stepEnd(i + 1)); });
    li.append(b);
    return li;
  }));
  $('#mistake').hidden = k.id !== 'granny';
}

function renderLegend() {
  const k = state.knot;
  $('#legend').replaceChildren(...k.parts.map((p, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-pressed', String(state.focus === i));
    b.title = p.note;
    b.innerHTML = `<i style="background:${p.color}"></i><span></span>`;
    b.querySelector('span').textContent = p.name;
    b.addEventListener('click', () => {
      state.focus = state.focus === i ? null : i;
      if (state.focus !== null && state.colour !== 'parts') setColour('parts');
      $('#part-note').textContent = state.focus === null ? '' : p.note;
      renderLegend(); applyProgress();
    });
    return b;
  }));
  $('#legend').dataset.mode = state.colour;
}

// The caption, the highlighted step and the guide all describe the move about to happen (or happening).
function markStep() {
  const k = state.knot, done = state.progress >= endOf() - 1e-4;
  const j = moveStep(k, state.progress);
  $$('#steps li').forEach((li, n) => li.toggleAttribute('data-current', n === j));
  $('#caption').textContent = done ? k.check : k.steps[j].text;
  $('#count').textContent = done ? 'TIED' : `STEP ${String(j + 1).padStart(2, '0')} / ${String(k.steps.length).padStart(2, '0')}`;
}

function syncTransport() {
  const moving = state.progress !== state.goal;
  const fwd = moving && state.goal > state.progress, back = moving && state.goal < state.progress;
  $('#tie').textContent = fwd ? 'Pause' : 'Tie ▶';
  $('#tie').setAttribute('aria-pressed', String(fwd));
  $('#untie').textContent = back ? 'Pause' : '◀ Untie';
  $('#untie').setAttribute('aria-pressed', String(back));
}

// ---------- 2D diagram: same rope data, flattened ----------
function drawDiagram() {
  if (!state.knot) return;
  const svg = $('#diagram');
  const k = state.knot, j = moveStep(k, state.progress);
  const reveal = state.strands.map((s) => Math.round(Math.min(1, s.spec.working ? state.progress : s.spec.start) * (state.lines[s.k].length - 1)));
  const focused = (n, i) => state.focus === null || k.parts[state.focus].ranges.some(([s, a, b]) => s === n && i / (state.lines[n].length - 1) >= a && i / (state.lines[n].length - 1) <= b);
  const step = k.steps[j];
  let arrow = null, marks = [], pulls = [];
  if (step.snug) {
    pulls = (k.snug.pulls || []).map((p) => {
      const { point: at } = pullAnchor(k, state.lines, p);
      return { x: at[0] + p.dir[0] * 0.15, y: at[1] + p.dir[1] * 0.15, dir: p.dir, text: p.text };
    });
  } else {
    const [from, to] = stepRanges(k)[j];
    const [i0, i1] = spanIndices(k, state.lines, Math.max(from, state.progress), Math.min(1, to));
    arrow = [i0, i1];
    marks = state.moves.filter((m) => m.step === j).map((m) => ({ ...m, done: state.progress >= m.at - 1e-4 }));
  }
  const cx = state.moves.length ? state.moves.reduce((a, m) => a + m.x, 0) / state.moves.length : 0;
  const { viewBox, svg: inner } = diagramSVG({
    knot: k, lines: state.lines, crossings: state.crossings, reveal, colourAt, focused,
    ghost: state.ghost, mirror: state.mirror, xray: state.xray, arrow, marks, pulls, markCentre: cx, fitLines: state.base,
    clipX: k.view?.clipX, clipY: k.view?.clipY, back: Boolean(k.view?.diagramBack), callouts: state.moves.length > 0,
  });
  svg.setAttribute('viewBox', viewBox);
  svg.innerHTML = inner;
}

// ---------- camera ----------
function placeCamera() {
  const { yaw, pitch, dist } = state.orbit;
  camera.position.set(
    state.target.x + dist * Math.cos(pitch) * Math.sin(yaw),
    state.target.y + dist * Math.sin(pitch),
    state.target.z + dist * Math.cos(pitch) * Math.cos(yaw),
  );
  camera.lookAt(state.target);
}

function resize() {
  const r = canvas.parentElement.getBoundingClientRect();
  if (!r.width || !r.height) return;
  renderer.setSize(r.width, r.height, false);
  camera.aspect = r.width / r.height;
  camera.updateProjectionMatrix();
  dirty = true;
}

let dirty = true; // set whenever the picture could have changed; idle frames skip rendering
let lastView = '';
function draw() {
  if (!state.knot) return;
  placeCamera();
  const v = `${state.orbit.yaw.toFixed(4)}|${state.orbit.pitch.toFixed(4)}|${state.orbit.dist.toFixed(4)}|${state.target.toArray().map((n) => n.toFixed(4))}`;
  if (!dirty && v === lastView) return;
  lastView = v; dirty = false;
  renderer.render(scene, camera);
  placeMarks();
}
new ResizeObserver(resize).observe(canvas.parentElement);

let drag = null;
const pointers = new Map();
canvas.addEventListener('pointerdown', (e) => {
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  canvas.setPointerCapture(e.pointerId);
  drag = { x: e.clientX, y: e.clientY, pinch: null };
  state.aim = null;
});
canvas.addEventListener('pointermove', (e) => {
  if (!pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (drag.pinch) state.orbit.dist = Math.max(2, Math.min(30, state.orbit.dist * (drag.pinch / d)));
    drag.pinch = d;
    return;
  }
  state.orbit.yaw -= (e.clientX - drag.x) * 0.008;
  state.orbit.pitch = Math.max(-1.5, Math.min(1.5, state.orbit.pitch + (e.clientY - drag.y) * 0.008));
  drag.x = e.clientX; drag.y = e.clientY;
});
const release = (e) => { pointers.delete(e.pointerId); if (!pointers.size) drag = null; else if (drag) drag.pinch = null; };
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);
canvas.addEventListener('wheel', (e) => { e.preventDefault(); state.aim = null; state.orbit.dist = Math.max(2, Math.min(30, state.orbit.dist * Math.exp(e.deltaY * 0.001))); }, { passive: false });
canvas.addEventListener('dblclick', () => { state.aim = { ...state.home, target: state.home.target.clone() }; });
canvas.addEventListener('keydown', (e) => {
  const o = state.orbit;
  if (e.key === 'ArrowLeft') o.yaw += 0.15; else if (e.key === 'ArrowRight') o.yaw -= 0.15;
  else if (e.key === 'ArrowUp') o.pitch = Math.min(1.5, o.pitch + 0.15); else if (e.key === 'ArrowDown') o.pitch = Math.max(-1.5, o.pitch - 0.15);
  else return;
  state.aim = null;
  e.preventDefault();
});

// ---------- controls ----------
function setColour(mode) {
  state.colour = mode;
  if (mode === 'rope') { state.focus = null; $('#part-note').textContent = ''; }
  $$('[data-colour]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.colour === mode)));
  if (!state.knot) return;
  paint(); applyProgress();
}
const toggle = (id, key, after) => $(id).addEventListener('click', (e) => {
  state[key] = !state[key];
  e.currentTarget.setAttribute('aria-pressed', String(state[key]));
  after?.();
});

// Knot picker: industry filter tabs + instant job/name search + compact horizontal pill strip.
let activeIndustry = 'all';
let searchQuery = '';

function filteredCatalog() {
  const q = searchQuery.trim().toLowerCase();
  return CATALOG.filter((c) => {
    if (activeIndustry !== 'all' && !c.sets.includes(activeIndustry)) return false;
    if (!q) return true;
    return `${c.name} ${c.family} ${c.tags}`.toLowerCase().includes(q);
  });
}

function renderPicker() {
  const list = filteredCatalog();
  if (!list.length) {
    $('#picker').innerHTML = '<p class="picker-empty">No knots match that search.</p>';
    return;
  }
  $('#picker').replaceChildren(...list.map((c) => {
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.knot = c.id;
    b.setAttribute('aria-pressed', String(state.knot?.id === c.id));
    b.textContent = c.name.replace(' knot', '');
    if (c.badge) { const m = document.createElement('small'); m.textContent = c.badge; b.append(' ', m); }
    b.addEventListener('click', () => loadKnot(c.id));
    return b;
  }));
}

$('#industries').replaceChildren(...INDUSTRIES.map((ind) => {
  const count = ind.id === 'all' ? CATALOG.length : CATALOG.filter((c) => c.sets.includes(ind.id)).length;
  const b = document.createElement('button');
  b.type = 'button'; b.dataset.industry = ind.id;
  b.setAttribute('aria-pressed', String(ind.id === activeIndustry));
  b.textContent = `${ind.name} (${count})`;
  b.addEventListener('click', () => {
    activeIndustry = ind.id;
    $$('[data-industry]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    renderPicker();
  });
  return b;
}));
$('#search').addEventListener('input', (e) => { searchQuery = e.target.value; renderPicker(); });
renderPicker();
if ($('#tag')) $('#tag').textContent = `${CATALOG.length} KNOTS · 3D + DIAGRAM`;
$('#tie').addEventListener('click', () => {
  if (!state.knot) return;
  if (state.goal > state.progress) setGoal(state.progress);
  else { if (state.progress >= endOf()) { state.progress = startOf(); applyProgress(); } setGoal(endOf()); }
});
$('#untie').addEventListener('click', () => {
  if (!state.knot) return;
  if (state.goal < state.progress) setGoal(state.progress);
  else { if (state.progress <= startOf()) { state.progress = endOf(); applyProgress(); } setGoal(startOf()); }
});
$('#to-start').addEventListener('click', () => { if (!state.knot) return; state.progress = state.goal = startOf(); applyProgress(); syncTransport(); });
$('#to-end').addEventListener('click', () => { if (!state.knot) return; state.progress = state.goal = endOf(); applyProgress(); syncTransport(); });
$('#prev').addEventListener('click', () => {
  if (!state.knot) return;
  // Untie back to the end of the previous step (or the start of this one if part-way through).
  setGoal(stepEnd(stepIndex(state.progress - 1e-3) - 1));
});
$('#next').addEventListener('click', () => { if (!state.knot) return; setGoal(stepEnd(Math.min(state.knot.steps.length, stepIndex(state.progress + 1e-3)))); });
$('#scrub').addEventListener('input', (e) => {
  if (!state.knot) return;
  state.progress = startOf() + (endOf() - startOf()) * (Number(e.target.value) / 1000);
  state.goal = state.progress;
  applyProgress(); syncTransport();
});
$('#speed').addEventListener('change', (e) => { state.speed = Number(e.target.value); });
$$('[data-colour]').forEach((b) => b.addEventListener('click', () => setColour(b.dataset.colour)));
toggle('#ghost', 'ghost', applyProgress);
toggle('#xray', 'xray', () => { paint(); applyProgress(); });
toggle('#turntable', 'turntable');
toggle('#mirror', 'mirror', () => { dirty = true; world.scale.x = state.mirror ? -1 : 1; if (state.view === 'diagram') drawDiagram(); });
$$('[data-angle]').forEach((b) => b.addEventListener('click', () => {
  if (!state.knot) return;
  const h = state.home;
  state.aim = {
    front: { ...h },
    back: { ...h, yaw: h.yaw + Math.PI, pitch: -h.pitch },
    side: { ...h, yaw: h.yaw + Math.PI / 2, pitch: 0.15 },
    top: { ...h, pitch: 1.35 },
    tier: { ...h, yaw: h.yaw + (state.knot.tier?.yaw || 0), pitch: state.knot.tier?.pitch ?? h.pitch },
  }[b.dataset.angle];
  // Keep framing the current move rather than jumping back to the whole knot.
  state.aim.target = state.target.clone();
  if (b.dataset.angle === 'front') state.aim = { ...h, target: h.target.clone() };
  $('#view-note').textContent = b.dataset.angle === 'tier' ? state.knot.tier.note : '';
}));
toggle('#follow', 'follow', () => { if (!state.knot) return; if (state.follow) followStep(moveStep(state.knot, state.progress)); else state.aim = { ...state.home, yaw: state.orbit.yaw, pitch: state.orbit.pitch, target: state.home.target.clone() }; });
$$('[data-view]').forEach((b) => b.addEventListener('click', () => {
  state.view = b.dataset.view; dirty = true;
  $$('[data-view]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  canvas.hidden = state.view !== '3d';
  $('#marks').hidden = state.view !== '3d';
  $('#diagram').toggleAttribute('hidden', state.view !== 'diagram'); // SVG has no .hidden property
  $$('.angle-only').forEach((x) => { x.disabled = state.view !== '3d'; });
  if (state.view === 'diagram') drawDiagram();
}));
document.addEventListener('keydown', (e) => {
  if (e.target.closest('input, select, textarea')) return;
  if (e.key === ' ' && e.target === document.body) { e.preventDefault(); (e.shiftKey ? $('#untie') : $('#tie')).click(); }
  else if (e.key === ',') $('#prev').click();
  else if (e.key === '.') $('#next').click();
});

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  tick(dt);
  if (state.view === '3d') draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

resize();
const first = location.hash.slice(1);
loadKnot(BY_ID[first] ? first : 'overhand');
window.addEventListener('hashchange', () => {
  const id = location.hash.slice(1);
  if (BY_ID[id] && state.knot?.id !== id) loadKnot(id);
});
// Test hook: run the loop by hand when the tab is in the background.
window.__knots = {
  state, loadKnot, applyProgress, paint,
  render: (dt = 0) => { if (dt) tick(dt); dirty = true; draw(); },
  settle: () => { state.progress = state.goal; applyProgress(); syncTransport(); },
};
