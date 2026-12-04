// At the Butts: painted views (imagegen art, cut out by execution/prepare_butts_art.py).
// The range is seen over the archer's shoulder; the butt close-up is a hand-coloured woodcut.
import { art } from './art/meta.mjs';
import { MARK_Y, MARK_R, PX_PER_M, BUTT_TOP, RANGE_M, NIGHT, halfWidthAt, buttPx } from './rules.mjs';

const NS = 'http://www.w3.org/2000/svg';
const ART = new URL('./art/', import.meta.url).href;
export const INK = '#2b2117';
export const COLOURS = { you: '#a3322b', rival: '#244a86' };

export function el(tag, attrs = {}, parent) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (parent) parent.append(n);
  return n;
}
const title = (node, text) => node.append(Object.assign(el('title'), { textContent: text }));

const FIGURES = ['archer', 'rival-walter', 'rival-hugh', 'rival-richard'];
export const artUrls = () => ['range', 'range-night', 'butt', 'arrow-red', 'arrow-blue', 'pennant', 'smoke',
  ...FIGURES.flatMap((f) => [`${f}-draw`, `${f}-brace`]), 'portrait-walter', 'portrait-hugh', 'portrait-richard']
  .map((n) => `${ART}${n}.webp`);
/** The woodcut portrait of a rival, by id. */
export const portraitUrl = (id) => `${ART}portrait-${id}.webp`;
const figMeta = (fig, pose) => art[`${fig.replace('-', '_')}_${pose}`];

// --- Range view ----------------------------------------------------------------------------------
const R = art.range;
const S = R.markR / MARK_R;                 // range px per metre at the butt (the mark's painted size)
const HORIZON = 400, BUTT_FOOT = 436, D0 = RANGE_M;

/** A point on the butt face (metres) in range-view units. */
export const rangePx = (x, y) => [R.mark[0] + x * S, R.mark[1] - (y - MARK_Y) * S];
/** A point on the ground `z` metres beyond (+) or short of (−) the butt, `x` metres to the side. */
export function groundPx(x, z) {
  const d = Math.max(D0 + z, 12);
  return [R.mark[0] + x * S * D0 / d, HORIZON + (BUTT_FOOT - HORIZON) * D0 / d];
}

export function createRange(svg) {
  svg.setAttribute('viewBox', '0 0 1600 900');
  const bg = el('image', { href: `${ART}range.webp`, x: 0, y: 0, width: 1600, height: 900, preserveAspectRatio: 'xMidYMid slice' }, svg);
  title(bg, 'Open fields: a cottage, a flagpole, and far down the range a turf butt with a white mark.');

  // Smoke from the cottage chimney and the pennant on the pole: both follow the wind
  const sw = 230, sh = sw / art.smoke.aspect;
  const smokeG = el('g', {}, svg);
  const smoke = el('image', { href: `${ART}smoke.webp`, x: 0, y: -sh, width: sw, height: sh, opacity: 0.85 }, smokeG);
  const pw = 190, ph = pw / art.pennant.aspect;
  const penG = el('g', {}, svg);
  el('image', { href: `${ART}pennant.webp`, x: 0, y: 0, width: pw, height: ph }, penG);

  const grass = el('g', { 'stroke-linecap': 'round' }, svg);
  // Night: the two lights on the butt, small at 240 yards, with a soft glow each
  const lightsG = el('g', { visibility: 'hidden', class: 'lights' }, svg);
  for (const lx of NIGHT.lights) {
    const [x, y] = rangePx(lx, MARK_Y);
    el('circle', { cx: x, cy: y, r: 5.5, fill: '#ffcf6b', opacity: 0.3, class: lx > 0 ? 'glow late' : 'glow' }, lightsG);
    el('circle', { cx: x, cy: y, r: 1.9, fill: '#fff4c8' }, lightsG);
  }
  const marker = el('g', { visibility: 'hidden' }, svg);
  el('circle', { r: 7, fill: 'none', stroke: '#fff', 'stroke-width': 4, opacity: 0.8 }, marker);
  el('circle', { r: 7, fill: 'none', stroke: COLOURS.you, 'stroke-width': 2 }, marker);

  // The archer: at rest, and at full draw. The group shakes with the hold.
  const archerG = el('g', {}, svg);
  // The figure at the stand: you, or the rival whose turn it is. Every figure shares the pose and frame.
  const pose = (p) => el('image', {}, archerG);
  const brace = pose('brace'), drawn = pose('draw');
  let figure = '';
  const setFigure = (fig) => {
    if (fig === figure) return;
    figure = fig;
    for (const [node, p] of [[brace, 'brace'], [drawn, 'draw']]) {
      const m = figMeta(fig, p);
      for (const [k, v] of Object.entries({ href: `${ART}${fig}-${p}.webp`, x: m.x, y: m.y, width: m.w, height: m.h })) node.setAttribute(k, v);
    }
  };
  setFigure('archer');
  drawn.setAttribute('visibility', 'hidden');

  const flight = el('line', { stroke: '#3a2c1c', 'stroke-width': 3, 'stroke-linecap': 'round', visibility: 'hidden' }, svg);

  let blades = [];
  return {
    svg,
    /** Wind in m/s: cross > 0 blows to the right; head > 0 blows away from the archer. */
    wind(w, t) {
      const v = Math.hypot(w.cross, w.head), s = Math.min(v / 4, 1);
      const dir = w.cross >= 0 ? 1 : -1;
      const along = Math.max(0.3, Math.abs(w.cross) / Math.max(v, 0.01)); // foreshortened when it blows along the range
      const droop = (1 - s) * 72 + Math.sin(t * 7.3) * 4 * s;
      penG.setAttribute('transform', `translate(${R.poleTop[0] + 2} ${R.poleTop[1] + 6}) scale(${dir * along} ${1 + 0.06 * Math.sin(t * 5.1)}) rotate(${droop})`);
      const rise = (1 - s) * 58;
      smokeG.setAttribute('transform', `translate(${R.chimney[0]} ${R.chimney[1]}) scale(${dir * (0.55 + 0.45 * s)} 1) rotate(${-rise})`);
      smoke.setAttribute('opacity', String(0.6 + 0.25 * Math.sin(t * 0.8)));
    },
    /** Start a handful of grass blades flying from the middle of the range (Ascham's test). */
    castGrass(rng = Math.random) {
      blades.forEach((b) => b.node.remove());
      blades = Array.from({ length: 16 }, () => ({
        node: el('line', { stroke: rng() < 0.5 ? '#f1e6b0' : '#5e4a1c', 'stroke-width': 4 }, grass),
        x: R.mid[0] + (rng() - 0.5) * 20, y: R.mid[1], z: 0,
        vx: (rng() - 0.5) * 40, vy: -210 - rng() * 70, spin: rng() * 6, len: 10 + rng() * 8, age: 0,
      }));
    },
    /** Move the blades: up with the throw, then carried by the wind, falling slowly. */
    stepGrass(dt, w) {
      for (const b of blades) {
        b.age += dt;
        b.vy += 120 * dt;                                    // they fall, gently: grass is light
        b.vy = Math.min(b.vy, 35);
        b.vx += ((w.cross * 26) - b.vx) * Math.min(1, dt * 2.5);
        b.z += w.head * 9 * dt;                              // carried down the range (+) or back toward you (−)
        b.x += b.vx * dt; b.y += b.vy * dt;
        const k = D0 / 2 / Math.max(D0 / 2 + b.z, 20);       // perspective about the middle of the range
        const px = R.mid[0] + (b.x - R.mid[0]) * k, py = HORIZON + (b.y - HORIZON) * k;
        const a = b.spin + b.age * 5, l = b.len * k;
        b.node.setAttribute('x1', px - Math.cos(a) * l); b.node.setAttribute('y1', py - Math.sin(a) * l);
        b.node.setAttribute('x2', px + Math.cos(a) * l); b.node.setAttribute('y2', py + Math.sin(a) * l);
        b.node.setAttribute('opacity', String(Math.max(0, 1 - b.age / 3.2)));
      }
      blades = blades.filter((b) => (b.age < 3.2) || (b.node.remove(), false));
    },
    get casting() { return blades.length > 0; },
    showAim(on, x, y) {
      marker.setAttribute('visibility', on ? 'visible' : 'hidden');
      if (on) { const [px, py] = rangePx(x, y); marker.setAttribute('transform', `translate(${px} ${py})`); }
    },
    /** Day or night: the night swaps the painting, hides the scenery you could not see and lights the mark. */
    night(on) {
      bg.setAttribute('href', `${ART}${on ? 'range-night' : 'range'}.webp`);
      for (const g of [smokeG, penG, grass]) g.setAttribute('visibility', on ? 'hidden' : 'visible');
      lightsG.setAttribute('visibility', on ? 'visible' : 'hidden');
      archerG.classList.toggle('dark', on);
    },
    /** Who stands at the mark: 'archer' (you) or 'rival-<id>'. */
    figure: setFigure,
    /** The tip of the drawn arrow for a figure, where its flight starts. */
    tipOf: (fig) => figMeta(fig, 'draw').tip,
    archer(state, wob = { x: 0, y: 0 }) {
      brace.setAttribute('visibility', state === 'draw' ? 'hidden' : 'visible');
      drawn.setAttribute('visibility', state === 'draw' ? 'visible' : 'hidden');
      archerG.setAttribute('visibility', state === 'away' ? 'hidden' : 'visible');
      archerG.setAttribute('transform', state === 'draw' ? `translate(${wob.x * 26} ${-wob.y * 18}) rotate(${wob.x * 1.4} 1200 900)` : '');
    },
    /** Draw the arrow in flight at fraction f of its path from `from` to `to` (range units). */
    flight(f, from, to) {
      if (f === null) { flight.setAttribute('visibility', 'hidden'); return; }
      const peak = Math.min(from[1], to[1]) - 330;
      const c = [(from[0] + to[0]) / 2, peak];
      const at = (u) => [(1 - u) ** 2 * from[0] + 2 * (1 - u) * u * c[0] + u * u * to[0], (1 - u) ** 2 * from[1] + 2 * (1 - u) * u * c[1] + u * u * to[1]];
      const p = at(f), q = at(Math.max(0, f - 0.02));
      const len = 46 * (1 - f) + 4, d = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1;
      flight.setAttribute('visibility', 'visible');
      flight.setAttribute('x1', p[0]); flight.setAttribute('y1', p[1]);
      flight.setAttribute('x2', p[0] - (p[0] - q[0]) / d * len); flight.setAttribute('y2', p[1] - (p[1] - q[1]) / d * len);
      flight.setAttribute('stroke-width', String(3.2 * (1 - f) + 0.9));
    },
  };
}

/** Screen point in the range view where an arrow ends its flight. */
export function landingPx(r) {
  if (r.kind === 'butt') return rangePx(r.x, r.y);
  return groundPx(r.x, r.z);
}

// --- Butt view (and the inset, which is the same picture cropped) ---------------------------------
const B = art.butt;
const ARROW_H = 190;

/** Height of the mound's crest above a point x metres from the prick (0 beyond its foot). */
function crestAt(x) {
  let lo = 0, hi = BUTT_TOP;
  if (halfWidthAt(0) < Math.abs(x)) return 0;
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (halfWidthAt(m) >= Math.abs(x)) lo = m; else hi = m; }
  return lo;
}

const VIEW_X = 2.15;                                             // metres either side of the prick the butt view shows
const clampX = (x, k = 1) => Math.max(-VIEW_X, Math.min(VIEW_X, x * k)) ;

/** Where an arrow shows in the butt view, and how it is drawn. Every arrow gets a spot. */
export function buttSpot(r) {
  if (r.kind === 'butt') { const [x, y] = buttPx(r.x, r.y); return { x, y, h: ARROW_H, rot: 0 }; }
  if (r.kind === 'short') {
    const k = 1 + (-r.z) / 25;                                  // nearer, so bigger and lower
    const y = B.base + 150 * (1 - 1 / (1 + (-r.z) / 8));
    return { x: B.mark[0] + clampX(r.x, k) * PX_PER_M, y, h: ARROW_H * 0.6 * Math.min(k, 2.2), rot: 64 * Math.sign(r.x || 1) };
  }
  const k = 1 / (1 + Math.min(r.z, 60) / 25);                    // beyond the butt, so smaller
  const x = clampX(r.x);
  if (r.kind === 'over' && Math.abs(x) <= halfWidthAt(0)) {     // its fletching shows just over the crest
    return { x: B.mark[0] + x * PX_PER_M, y: B.base - crestAt(x) * PX_PER_M + 10, h: ARROW_H * 0.5 * Math.max(k, 0.35), rot: 18 * Math.sign(r.x || 1), behind: true };
  }
  return { x: B.mark[0] + x * PX_PER_M, y: B.base - 70 * (Math.min(r.z, 60) / (Math.min(r.z, 60) + 10)), h: ARROW_H * 0.5 * Math.max(k, 0.35), rot: 60 * Math.sign(r.x || 1) };
}

export function createButt(svg, { crop = false } = {}) {
  svg.setAttribute('viewBox', crop ? '235 60 1140 712' : '0 0 1600 900');
  el('image', { href: `${ART}butt.webp`, x: 0, y: 0, width: 1600, height: 900 }, svg);
  title(svg.lastChild, 'A turf butt with a round white paper mark and a wooden prick at its centre; the marker stands by with his staff.');
  const arrowsG = el('g', {}, svg);
  // Night: darkness over the butt. 'dark' leaves only the two lights; 'lantern' is the marker's lantern
  // held up at the end, lighting the butt around the mark.
  const gid = `lantern-${crop ? 'inset' : 'view'}`;
  const defs = el('defs', {}, svg);
  const grad = el('radialGradient', { id: gid, gradientUnits: 'userSpaceOnUse', cx: B.mark[0], cy: B.mark[1] + 60, r: 760 }, defs);
  el('stop', { offset: '0', 'stop-color': '#0b0d18', 'stop-opacity': 0 }, grad);
  el('stop', { offset: '0.45', 'stop-color': '#0b0d18', 'stop-opacity': 0.05 }, grad);
  el('stop', { offset: '1', 'stop-color': '#05060c', 'stop-opacity': 0.9 }, grad);
  const darkness = el('rect', { x: 0, y: 0, width: 1600, height: 900, fill: '#06070e', visibility: 'hidden' }, svg);
  const nightLights = el('g', { visibility: 'hidden', class: 'lights' }, svg);
  for (const lx of NIGHT.lights) {
    const [x, y] = buttPx(lx, MARK_Y);
    el('circle', { cx: x, cy: y, r: 70, fill: '#ffcf6b', opacity: 0.2, class: lx > 0 ? 'glow late' : 'glow' }, nightLights);
    el('circle', { cx: x, cy: y, r: 30, fill: '#ffd98a', opacity: 0.45 }, nightLights);
    el('circle', { cx: x, cy: y, r: 13, fill: '#fff6d6' }, nightLights);
  }
  const cord = el('line', { stroke: INK, 'stroke-width': 3, 'stroke-dasharray': '10 8', visibility: 'hidden' }, svg);
  const reticle = el('g', { visibility: 'hidden' }, svg);
  el('circle', { r: 26, fill: 'none', stroke: '#fff7e6', 'stroke-width': 9, opacity: 0.85 }, reticle);
  el('circle', { r: 26, fill: 'none', stroke: COLOURS.you, 'stroke-width': 5 }, reticle);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) el('line', { x1: dx * 34, y1: dy * 34, x2: dx * 52, y2: dy * 52, stroke: COLOURS.you, 'stroke-width': 5 }, reticle);

  return {
    svg,
    clear() { arrowsG.replaceChildren(); cord.setAttribute('visibility', 'hidden'); },
    /** 'day', 'dark' (only the lights show) or 'lantern' (the butt lit around the mark). */
    light(mode) {
      darkness.setAttribute('visibility', mode === 'day' ? 'hidden' : 'visible');
      darkness.setAttribute('fill', mode === 'lantern' ? `url(#${gid})` : '#06070e');
      nightLights.setAttribute('visibility', mode === 'day' ? 'hidden' : 'visible');
      arrowsG.setAttribute('visibility', mode === 'dark' ? 'hidden' : 'visible');
    },
    /** Stick an arrow where it landed. `latest` makes it thud in. */
    arrow(r, who, latest = false) {
      const spot = buttSpot(r);
      const sprite = who === 'you' ? 'arrow-red' : 'arrow-blue';
      const m = art[sprite], w = spot.h * m.aspect;
      const g = el('g', { transform: `translate(${spot.x} ${spot.y}) rotate(${spot.rot})`, class: latest ? 'thud' : '' }, arrowsG);
      el('image', { href: `${ART}${sprite}.webp`, x: -m.foot * w, y: -spot.h, width: w, height: spot.h }, g);
      el('circle', { r: 7, fill: COLOURS[who], stroke: '#f6efdc', 'stroke-width': 3 }, g);
      return spot;
    },
    /** A marker's cord from the prick to the nearest arrow. */
    measure(r) {
      const spot = buttSpot(r);
      cord.setAttribute('x1', B.mark[0]); cord.setAttribute('y1', B.mark[1]);
      cord.setAttribute('x2', spot.x); cord.setAttribute('y2', spot.y);
      cord.setAttribute('visibility', 'visible');
    },
    reticle(on, x, y) {
      reticle.setAttribute('visibility', on ? 'visible' : 'hidden');
      if (on) { const [px, py] = buttPx(x, y); reticle.setAttribute('transform', `translate(${px} ${py})`); }
    },
  };
}

// --- The marker's plan -------------------------------------------------------------------------------
// A face-on drawing of the butt with a dot for each arrow, and the range below it with the arrows that
// fell short or flew over, drawn in the manner of a surveyor's sheet.
const PW = 420, PH = 560, FACE = { cx: 210, base: 210, k: 70 };   // 70 px per metre on the face drawing
const LANE = { top: 250, bottom: 520, x: 210 };

export function drawPlan(svg, arrows, tally, rivalName = 'Rival') {
  svg.setAttribute('viewBox', `0 0 ${PW} ${PH}`);
  svg.replaceChildren();
  const f = (x, y) => [FACE.cx + x * FACE.k, FACE.base - y * FACE.k];
  // Mound outline
  const pts = [];
  for (let y = 0; y <= BUTT_TOP + 1e-6; y += BUTT_TOP / 24) pts.push(f(-halfWidthAt(y), y));
  for (let y = BUTT_TOP; y >= -1e-6; y -= BUTT_TOP / 24) pts.push(f(halfWidthAt(Math.max(y, 0)), Math.max(y, 0)));
  el('polygon', { points: pts.map((p) => p.join(',')).join(' '), fill: '#d9cfa8', stroke: INK, 'stroke-width': 1.5 }, svg);
  for (let i = 1; i < 6; i++) { const y = BUTT_TOP * i / 6; const [a, yy] = f(-halfWidthAt(y), y); const [b] = f(halfWidthAt(y), y); el('line', { x1: a, y1: yy, x2: b, y2: yy, stroke: '#8a7a55', 'stroke-width': 0.8 }, svg); }
  const [mx, my] = f(0, MARK_Y);
  el('circle', { cx: mx, cy: my, r: MARK_R * FACE.k, fill: '#f6efdc', stroke: INK, 'stroke-width': 1.2 }, svg);
  el('circle', { cx: mx, cy: my, r: 2.5, fill: INK }, svg);
  el('line', { x1: 20, y1: FACE.base, x2: PW - 20, y2: FACE.base, stroke: INK, 'stroke-width': 1 }, svg);
  el('text', { x: 20, y: 24, class: 'plan-label' }, svg).textContent = 'THE BUTT, FACE ON';

  // The lane: stand at the bottom, butt at the top, twelve score between, short arrows plotted along it
  el('text', { x: 20, y: LANE.top - 8, class: 'plan-label' }, svg).textContent = 'THE RANGE, TWELVE SCORE';
  el('line', { x1: LANE.x, y1: LANE.top + 6, x2: LANE.x, y2: LANE.bottom, stroke: INK, 'stroke-width': 1.2, 'stroke-dasharray': '3 5' }, svg);
  el('path', { d: `M${LANE.x - 26} ${LANE.top + 14} q26 -18 52 0 z`, fill: '#d9cfa8', stroke: INK }, svg);
  el('rect', { x: LANE.x - 22, y: LANE.bottom, width: 44, height: 14, fill: 'none', stroke: INK }, svg);
  const laneY = (z) => LANE.top + 10 + (-z) / RANGE_M * (LANE.bottom - LANE.top - 10);
  for (let s = 1; s < 12; s++) { const y = laneY(-s * 20 * 0.9144); el('line', { x1: LANE.x - 4, y1: y, x2: LANE.x + 4, y2: y, stroke: INK }, svg); }
  el('text', { x: LANE.x + 30, y: LANE.bottom + 12, class: 'plan-small' }, svg).textContent = 'the stand';

  arrows.forEach((a, i) => {
    const r = a.r, c = COLOURS[a.who];
    let p;
    if (r.kind === 'butt') p = f(r.x, r.y);
    else if (r.kind === 'short') p = [LANE.x + Math.max(-150, Math.min(150, r.x * 8)), laneY(r.z)];
    else if (r.kind === 'over') p = f(Math.max(-2.8, Math.min(2.8, r.x)), Math.min(BUTT_TOP + 0.35, crestAt(r.x) + 0.35));
    else p = [Math.max(20, Math.min(PW - 20, f(r.x, 0)[0])), FACE.base - 4];
    el('circle', { cx: p[0], cy: p[1], r: 7, fill: c, stroke: '#f6efdc', 'stroke-width': 1.5 }, svg);
    el('text', { x: p[0], y: p[1] + 3.5, class: 'plan-num' }, svg).textContent = String(arrows.slice(0, i + 1).filter((b) => b.who === a.who).length);
  });

  // Tally: one stroke per point, as a scorer would keep it
  [['you', 'You'], ['rival', rivalName]].forEach(([who, label], j) => {
    const x = 26 + j * 0, y = 300 + j * 70;
    el('text', { x, y, class: 'plan-label', fill: COLOURS[who] }, svg).textContent = label.toUpperCase();
    for (let k = 0; k < tally[who]; k++) {
      const gx = x + (k % 5) * 9 + Math.floor(k / 5) * 54, five = k % 5 === 4;
      if (five) el('line', { x1: gx - 40, y1: y + 26, x2: gx + 2, y2: y + 10, stroke: INK, 'stroke-width': 2, class: 'stroke' }, svg);
      else el('line', { x1: gx, y1: y + 10, x2: gx, y2: y + 30, stroke: INK, 'stroke-width': 2, class: 'stroke' }, svg);
    }
  });
}
