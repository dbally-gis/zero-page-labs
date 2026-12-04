// Drawing for the flood lab: the city map, its pins, and the measured curve.
import { CURVE, LOWEST, floodedShare } from './model.mjs';

const KX = Math.cos(45.4375 * Math.PI / 180) * 111320;
const KY = 110540;
export const toXY = (lat, lon) => [(lon - 12.335) * KX, -(lat - 45.4375) * KY];

const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const rgb = (c) => `rgb(${c.join(',')})`;

// Narrow screens: the map is zoomed so the historic centre fills the panel's height (every pin included,
// metres from the map origin, north to south), and is dragged sideways to see the rest of the frame.
const NARROW_Y = [-1500, 1550];
const PIN_SPAN = 2300;  // metres, west to east, the pins need with a margin: the zoom never hides one
const START_X = -460;   // first view centred between the westernmost and easternmost pins, so all show

export function cityMap(canvas, city) {
  const ctx = canvas.getContext('2d');
  let [x0, y0, x1, y1] = city.frame;
  let T = null, cx = START_X;
  const narrow = () => canvas.clientWidth < 600;
  function fit() {
    const dpr = Math.min(devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    [x0, y0, x1, y1] = city.frame;
    if (narrow()) {
      const [ny0, ny1] = NARROW_Y, s = Math.min(h / (ny1 - ny0), w / PIN_SPAN);
      cx = Math.max(x0 + w / 2 / s, Math.min(x1 - w / 2 / s, cx));
      T = { dpr, s, ox: w / 2 - cx * s, oy: (h - (ny1 - ny0) * s) / 2 - ny0 * s, w, h };
      return;
    }
    const s = Math.min(w / (x1 - x0), h / (y1 - y0)) * 0.96;
    T = { dpr, s, ox: (w - (x1 - x0) * s) / 2 - x0 * s, oy: (h - (y1 - y0) * s) / 2 - y0 * s, w, h };
  }
  // Move the narrow view sideways by dx screen pixels; false when there is nothing to pan or the edge is reached.
  function pan(dx) {
    if (!T) fit();
    if (!narrow()) return false;
    const before = cx, half = T.w / 2 / T.s;
    cx = Math.max(x0 + half, Math.min(x1 - half, cx - dx / T.s));
    T.ox = T.w / 2 - cx * T.s;
    return cx !== before;
  }
  const P = (x, y) => [(x * T.s + T.ox) * T.dpr, (y * T.s + T.oy) * T.dpr];
  function path(pts, close) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) { const [px, py] = P(pts[i][0], pts[i][1]); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    if (close) ctx.closePath();
  }
  // Water colour follows the lagoon level: dark at low water, brighter as it climbs toward the pavements.
  function draw(level) {
    if (!T) fit();
    const t = Math.max(0, Math.min(1, (level - 40) / 160));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = rgb(mix([11, 22, 34], [18, 64, 86], t));
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = 'rgba(80,120,150,.08)'; ctx.lineWidth = 1;
    for (let g = -3000; g <= 3000; g += 250) {
      path([[g, y0 - 600], [g, y1 + 600]]); ctx.stroke();
      path([[x0 - 600, g], [x1 + 600, g]]); ctx.stroke();
    }
    ctx.fillStyle = '#1a3045'; ctx.strokeStyle = '#3a5d7a'; ctx.lineWidth = 1 * T.dpr;
    for (const r of city.land) { path(r, true); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#2a4660';
    for (const r of city.squares) { path(r, true); ctx.fill(); }
    ctx.strokeStyle = '#6d8fab'; ctx.lineWidth = .8 * T.dpr; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const w of city.walks) { path(w); ctx.stroke(); }
  }
  function resize() { fit(); }
  return {
    draw, resize, pan, narrow,
    project(lat, lon) { if (!T) fit(); const [x, y] = toXY(lat, lon); return [x * T.s + T.ox, y * T.s + T.oy]; },
    metresToPx(m) { if (!T) fit(); return m * T.s; },
  };
}

// Pins at places with a published height (pavement, or a bank's flood-defence level; ≈ where the source
// says "tending to"). They turn wet when the lagoon passes their height.
const KIND = { defence: 'flood-defence level', approx: 'pavement' };
export function placePins(layer, map, pins, onPick) {
  layer.innerHTML = '';
  const els = pins.map((p, i) => {
    const b = document.createElement('button');
    b.className = 'pin'; b.type = 'button';
    b.setAttribute('aria-label', `${p.name}, ${KIND[p.kind] || 'pavement'} ${p.kind === 'approx' ? 'about ' : ''}+${p.height} cm`);
    const label = document.createElement('span'); label.className = 'pin-label';
    b.addEventListener('click', () => onPick(i));
    b.addEventListener('focus', () => onPick(i));
    layer.append(b, label);
    return { b, label, p };
  });
  function position() {
    for (const { b, label, p } of els) {
      const [x, y] = map.project(p.lat, p.lon);
      b.style.left = `${x}px`; b.style.top = `${y}px`;
      label.style.left = `${x}px`; label.style.top = `${y}px`;
    }
  }
  // Labels in pin order (most important first); one that would overlap a label already shown is hidden,
  // except the picked pin's, which always shows.
  function declutter(picked) {
    const shown = [];
    const order = els.map((e, i) => i).sort((a, c) => (a === picked ? -1 : c === picked ? 1 : a - c));
    for (const i of order) {
      const { label } = els[i];
      label.hidden = false;
      const r = label.getBoundingClientRect();
      const box = { l: r.left - 4, r: r.right + 4, t: r.top - 2, b: r.bottom + 2 };
      const hit = shown.some((s) => !(box.r < s.l || box.l > s.r || box.b < s.t || box.t > s.b));
      if (hit && i !== picked) label.hidden = true; else shown.push(box);
    }
  }
  function update(level, picked) {
    els.forEach(({ b, label, p }, i) => {
      const d = level - p.height;
      b.classList.toggle('wet', d > 0);
      b.setAttribute('aria-pressed', i === picked);
      label.classList.toggle('on', i === picked);
      label.innerHTML = `${p.short || p.name} ${d > 0 ? `<b>${Math.round(d)} cm</b>` : `${p.kind === 'approx' ? '≈' : ''}+${p.height}${p.kind === 'defence' ? ' defence' : ''}`}`;
    });
    declutter(picked);
  }
  position();
  return { position, update };
}

// The measured curve: share of walkway paving at or below each height, with the current level marked.
export function drawCurve(svg, level) {
  const W = 300, H = 170, L = 34, R = 16, Tp = 8, B = 22;
  const X = (h) => L + (h - 60) / (200 - 60) * (W - L - R);
  const Y = (p) => Tp + (1 - p / 100) * (H - Tp - B);
  const pts = [[LOWEST, 0], ...CURVE];
  const line = pts.map(([h, p], i) => `${i ? 'L' : 'M'}${X(h).toFixed(1)},${Y(p).toFixed(1)}`).join('');
  const area = `${line}L${X(200)},${Y(0)}L${X(LOWEST)},${Y(0)}Z`;
  const share = floodedShare(Math.min(level, 200));
  const lx = X(Math.max(60, Math.min(level, 200)));
  let ticks = '';
  for (const h of [80, 110, 140, 170, 200]) ticks += `<text x="${X(h)}" y="${H - 6}" text-anchor="middle">+${h}</text><line x1="${X(h)}" x2="${X(h)}" y1="${Y(0)}" y2="${Y(0) + 3}" stroke="#4b6a85"/>`;
  for (const p of [0, 50, 100]) ticks += `<text x="${L - 5}" y="${Y(p) + 3}" text-anchor="end">${p}%</text><line x1="${L}" x2="${W - R}" y1="${Y(p)}" y2="${Y(p)}" stroke="#1f3448"/>`;
  svg.innerHTML = `<style>text{font:9px ui-monospace,Menlo,monospace;fill:#8aa1b4}</style>${ticks}
    <path d="${area}" fill="rgba(63,193,217,.12)"/>
    <path d="${line}" fill="none" stroke="#3fc1d9" stroke-width="1.6"/>
    ${pts.slice(1).map(([h, p]) => `<circle cx="${X(h)}" cy="${Y(p)}" r="1.8" fill="#3fc1d9"/>`).join('')}
    <line x1="${lx}" x2="${lx}" y1="${Tp}" y2="${Y(0)}" stroke="#ff5a1f" stroke-width="1.2"/>
    ${share != null ? `<circle cx="${lx}" cy="${Y(share)}" r="3.6" fill="#ff5a1f"/>` : ''}`;
}
