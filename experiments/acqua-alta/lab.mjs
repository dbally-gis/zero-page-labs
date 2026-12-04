// Drawing for the flood lab: the city map, its pins, the measured curve and the painted wash.
import { CURVE, LOWEST, floodedShare } from './model.mjs';

const KX = Math.cos(45.4375 * Math.PI / 180) * 111320;
const KY = 110540;
export const toXY = (lat, lon) => [(lon - 12.335) * KX, -(lat - 45.4375) * KY];

const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const rgb = (c) => `rgb(${c.join(',')})`;

export function cityMap(canvas, city) {
  const ctx = canvas.getContext('2d');
  const [x0, y0, x1, y1] = city.frame;
  let T = null;
  function fit() {
    const dpr = Math.min(devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    const s = Math.min(w / (x1 - x0), h / (y1 - y0)) * 0.96;
    T = { dpr, s, ox: (w - (x1 - x0) * s) / 2 - x0 * s, oy: (h - (y1 - y0) * s) / 2 - y0 * s, w, h };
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
    draw, resize,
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

// The painted wash over the Piazzetta. Fractions of the painting's height, set by eye on the render:
// the front edge of the Molo and the foot of the facades. Illustrative only, as the caption says.
const EDGE = 0.855, FOOT = 0.79;
export function washLine(level) {
  if (level <= 100) return EDGE + (100 - level) * 0.00035;
  return EDGE - Math.min(1, (level - 100) / 60) * (EDGE - FOOT) - Math.max(0, level - 160) * 0.0004;
}
export function paintWash(canvas, level) {
  const dpr = Math.min(devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight;
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext('2d'); ctx.scale(dpr, dpr);
  const y = washLine(level) * h;
  const g = ctx.createLinearGradient(0, y, 0, h);
  g.addColorStop(0, 'rgba(96,140,150,.5)'); g.addColorStop(1, 'rgba(66,104,116,.72)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += 6) ctx.lineTo(x, y + Math.sin(x / 23) * 1.1 + Math.sin(x / 7.3) * .5);
  ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1; ctx.beginPath();
  for (let x = 0; x <= w; x += 6) ctx.lineTo(x, y + Math.sin(x / 23) * 1.1);
  ctx.stroke();
}
