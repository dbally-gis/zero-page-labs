// The flat diagram, drawn from the same rope data as the 3D view. Used by the viewer and the printable step sheet.
// Returns SVG markup: rope runs layered between any props, gaps at crossings, then the teaching aids on top
// (the next move as a dashed arrow, numbered over/under labels, and hold/pull arrows for setting the knot).

export const GUIDE = '#D55E00';
const INK = '#20211e';

const fmt = (v) => v.toFixed(3);
let clipSeq = 0;

// opts: { knot, lines, crossings, reveal: [laid point count per strand], colourAt(k, f), focused(k, i),
//         ghost, mirror, xray, arrow: [i0, i1] on the working strand, marks: [{x, y, n, word, what, done}],
//         pulls: [{x, y, dir, text}], fitLines (lines to frame; defaults to lines), pad }
export function diagramSVG(o) {
  const k = o.knot, depth = o.back ? -1 : 1, flip = (o.mirror ? -1 : 1) * depth;
  const P = ([x, y]) => `${fmt(x * flip)} ${fmt(-y)}`;
  const visible = o.reveal;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  (o.fitLines || o.lines).forEach((pts) => pts.forEach(([x, y]) => {
    minX = Math.min(minX, x * flip); maxX = Math.max(maxX, x * flip); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }));
  (k.objects || []).forEach((q) => {
    if (q.kind !== 'ring') return;
    const [cx, cy] = q.center, rx = q.axis === 'x' ? q.tube : q.major + q.tube, ry = q.axis === 'y' ? q.tube : q.major + q.tube;
    const xs = [cx - rx, cx + rx];
    if (q.shank) xs.push(q.shank.x0, q.shank.x0 - q.shank.len);
    xs.forEach((x) => { minX = Math.min(minX, x * flip); maxX = Math.max(maxX, x * flip); });
    minY = Math.min(minY, cy - ry); maxY = Math.max(maxY, cy + ry);
  });
  if (o.clipX) {
    const [x0, x1] = flip > 0 ? o.clipX : [-o.clipX[1], -o.clipX[0]];
    minX = Math.max(minX, x0); maxX = Math.min(maxX, x1);
  }
  if (o.clipY) { minY = Math.max(minY, o.clipY[0]); maxY = Math.min(maxY, o.clipY[1]); }
  const pad = o.pad ?? 0.4;
  const w = k.radius * 2, ink = 0.045;
  // Callout columns either side of the knot for the over/under labels, reserved whenever the knot has any,
  // so the drawing does not jump about from step to step.
  const fs = o.fontSize ?? Math.max(0.3, w * 2.3);
  const longest = (o.marks || []).reduce((n, m) => Math.max(n, `${m.n} ${m.word} ${m.what}`.length), 17);
  const col = o.callouts ? fs * 0.62 * longest + 0.6 : 0;
  let vx0 = minX - pad - col, vx1 = maxX + pad + col, vy0 = -maxY - pad, vy1 = -minY + pad;
  // Pre-compute stacked callout y positions so the viewBox never clips bottom callouts on wide, short knots.
  const laidMarks = (o.marks || []).map((m) => ({ ...m, sx: m.x * flip, side: m.x * flip >= (o.markCentre ?? 0) * flip ? 1 : -1 }));
  [-1, 1].forEach((side) => {
    const list = laidMarks.filter((m) => m.side === side).sort((a, b) => b.y - a.y);
    let last = Infinity;
    list.forEach((m) => {
      m.ly = Math.min(m.y, last - fs * 1.5);
      last = m.ly;
      if (o.callouts) {
        vy0 = Math.min(vy0, -m.ly - fs * 0.9);
        vy1 = Math.max(vy1, -m.ly + fs * 0.9);
      }
    });
  });
  (o.pulls || []).forEach((p) => {
    const l = Math.hypot(p.dir[0], p.dir[1]) || 1, ux = p.dir[0] / l, uy = p.dir[1] / l;
    const tx = (p.x + ux * 1.1) * flip, ty = -(p.y + uy * 1.1);
    vx0 = Math.min(vx0, tx - fs * 1.8); vx1 = Math.max(vx1, tx + fs * 1.8);
    vy0 = Math.min(vy0, ty - fs * 1.4); vy1 = Math.max(vy1, ty + fs * 1.4);
  });
  const bounds = { minX, maxX, minY, maxY, fs };
  const viewBox = `${vx0.toFixed(2)} ${vy0.toFixed(2)} ${(vx1 - vx0).toFixed(2)} ${(vy1 - vy0).toFixed(2)}`;
  const focused = o.focused || (() => true);
  // Split each rope into runs that share a colour, a focus state and a depth layer between the props.
  // Layer n lies behind every prop from n onwards (props sorted back to front by their centre depth).
  const props = [...(k.objects || [])].sort((p, q) => p.center[2] * depth - q.center[2] * depth);
  const layer = (z) => props.filter((q) => z * depth >= q.center[2] * depth).length;
  const runs = [];
  o.lines.forEach((pts, n) => {
    const last = pts.length - 1;
    let cur = [], key = null;
    for (let i = 0; i <= last; i++) {
      const p = pts[i];
      const ghost = i > visible[n];
      if (ghost && !o.ghost) break;
      const kk = [o.colourAt(n, i / last), focused(n, i), layer(p[2]), ghost].join('|');
      if (key !== null && kk !== key) { runs.push({ pts: cur, key }); cur = [cur.at(-1)]; }
      cur.push(p); key = kk;
    }
    if (cur.length > 1) runs.push({ pts: cur, key });
  });
  const path = (pts, colour, cap, widthAdd, extra = '') =>
    `<path d="M${pts.map(P).join('L')}" stroke="${colour}" stroke-width="${fmt(w + widthAdd)}" stroke-linecap="${cap}"${extra}/>`;
  const drawRun = (r, cap) => {
    const [colour, inFocus, , ghost] = r.key.split('|');
    const op = ghost === 'true' ? 0.18 : inFocus === 'true' ? 1 : 0.2;
    return `<g opacity="${op}">${path(r.pts, INK, cap, ink)}${path(r.pts, colour, cap, -ink)}</g>`;
  };
  const layerOf = (r) => Number(r.key.split('|')[2]);
  const top = props.length;
  let out = '';
  for (let n = 0; n <= top; n++) {
    // Rope tucked behind a prop is cut square where it disappears; rope on top keeps round ends.
    out += runs.filter((r) => layerOf(r) === n).map((r) => drawRun(r, n === top ? 'round' : 'butt')).join('');
    const q = props[n];
    if (!q) continue;
    const [cx, cy] = q.center;
    if (q.kind === 'ring') {
      const sx = cx * flip, sy = -cy, op = o.xray ? ' opacity="0.5"' : '';
      if (q.shank) {
        const x0 = q.shank.x0 * flip, x1 = (q.shank.x0 - q.shank.len) * flip;
        out += `<path d="M${fmt(x0)} ${fmt(sy)}L${fmt(x1)} ${fmt(sy)}" stroke="${INK}" stroke-width="${fmt(q.tube * 2 + 0.05)}" stroke-linecap="round"${op}/>`;
        out += `<path d="M${fmt(x0)} ${fmt(sy)}L${fmt(x1)} ${fmt(sy)}" stroke="#b8bdc2" stroke-width="${fmt(q.tube * 2 - 0.02)}" stroke-linecap="round"${op}/>`;
      }
      if (q.axis === 'z') {
        out += `<circle cx="${fmt(sx)}" cy="${fmt(sy)}" r="${fmt(q.major)}" stroke="${INK}" stroke-width="${fmt(q.tube * 2 + 0.05)}"${op}/>`;
        out += `<circle cx="${fmt(sx)}" cy="${fmt(sy)}" r="${fmt(q.major)}" stroke="#b8bdc2" stroke-width="${fmt(q.tube * 2 - 0.02)}"${op}/>`;
      } else {
        const rx = q.axis === 'x' ? q.tube : q.major + q.tube;
        const ry = q.axis === 'y' ? q.tube : q.major + q.tube;
        out += `<rect x="${fmt(sx - rx)}" y="${fmt(sy - ry)}" width="${fmt(rx * 2)}" height="${fmt(ry * 2)}" rx="${fmt(q.tube)}" fill="#b8bdc2" stroke="${INK}" stroke-width="0.03"${op}/>`;
      }
      continue;
    }
    const [x, y, w2, h2] = q.axis === 'x' ? [cx + q.from, -cy - q.radius, q.to - q.from, 2 * q.radius] : [cx - q.radius, -cy - q.to, 2 * q.radius, q.to - q.from];
    out += `<rect x="${flip < 0 ? -(x + w2) : x}" y="${y}" width="${w2}" height="${h2}" fill="${n % 2 ? '#d9c7ae' : '#cbb79e'}" stroke="${INK}" stroke-width="0.03"${o.xray ? ' opacity="0.5"' : ''}/>`;
  }
  // At each crossing, redraw a short piece of the upper strand so the lower one shows a gap.
  o.crossings.forEach((h) => {
    const [over, under] = h.a.z * depth > h.b.z * depth ? [h.a, h.b] : [h.b, h.a];
    if (over.seg >= visible[over.strand] || under.seg >= visible[under.strand]) return;
    if (layer(under.z) !== layer(over.z)) return; // a post, spar or log already separates them
    const line = o.lines[over.strand], last = line.length - 1;
    const span = Math.ceil((k.radius * 3.2) / 0.015);
    const lo = Math.max(0, over.seg - span), hi = Math.min(visible[over.strand], over.seg + span + 1);
    const colour = o.colourAt(over.strand, over.seg / last);
    const op = focused(over.strand, over.seg) ? 1 : 0.2;
    const edge = line.slice(Math.min(lo + 3, hi), Math.max(hi - 2, lo + 1));
    out += `<g opacity="${op}">${edge.length > 1 ? path(edge, INK, 'butt', ink) : ''}${path(line.slice(lo, hi + 1), colour, 'butt', -ink)}</g>`;
  });
  const { arrowSvg, labelsSvg } = aids({ ...o, marks: laidMarks }, P, w, flip, bounds);
  out += arrowSvg;
  if (o.clipX || o.clipY) {
    const cid = `kclip-${++clipSeq}`;
    const cx0 = o.clipX ? minX - 0.15 : vx0;
    const cx1 = o.clipX ? maxX + 0.15 : vx1;
    const cy0 = o.clipY ? -maxY - 0.15 : vy0;
    const cy1 = o.clipY ? -minY + 0.15 : vy1;
    out = `<defs><clipPath id="${cid}"><rect x="${fmt(cx0)}" y="${fmt(cy0)}" width="${fmt(cx1 - cx0)}" height="${fmt(cy1 - cy0)}"/></clipPath></defs><g clip-path="url(#${cid})">${out}</g>`;
  }
  out += labelsSvg;
  return { viewBox, svg: `<g fill="none" stroke-linejoin="round">${out}</g>` };
}

function arrowHead([x, y], [dx, dy], size, P, flip) {
  const l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
  const b = [x - ux * size, y - uy * size];
  const a1 = [b[0] - uy * size * 0.55, b[1] + ux * size * 0.55], a2 = [b[0] + uy * size * 0.55, b[1] - ux * size * 0.55];
  return `<path d="M${P([x + ux * size * 0.25, y + uy * size * 0.25])}L${P(a1)}L${P(a2)}Z" fill="${GUIDE}" stroke="none"/>`;
}

function aids(o, P, w, flip, { minX, maxX, fs }) {
  let arrowSvg = '', labelsSvg = '';
  const k = o.knot, wk = k.strands.findIndex((s) => s.working);
  if (o.arrow && o.arrow[1] - o.arrow[0] > 4) {
    const line = o.lines[wk];
    const pts = line.slice(o.arrow[0], o.arrow[1] + 1);
    const end = pts.at(-1), back = pts[Math.max(0, pts.length - 6)];
    // Stop the dashes short of the head so the tip stays sharp.
    const head = w * 2.4;
    arrowSvg += `<path d="M${pts.slice(0, -Math.ceil(head / 0.015 / 1.5)).map(P).join('L')}" stroke="${GUIDE}" stroke-width="${fmt(w * 0.42)}" stroke-dasharray="${fmt(w * 1.1)} ${fmt(w * 0.7)}" stroke-linecap="round"/>`;
    arrowSvg += arrowHead(end, [end[0] - back[0], end[1] - back[1]], head, P, flip);
  }
  // Labels: a dot on the crossing, a thin leader out to a column beside the knot, and the words.
  // Screen side (left or right of the knot's core) decides the column; y positions were pre-spaced above.
  const marks = o.marks || [];
  marks.forEach((m) => {
    const colX = m.side > 0 ? maxX + 0.35 : minX - 0.35; // already in screen (flipped) x
    const tx = o.callouts ? colX : m.sx + m.side * w * 2.2;
    const ly = o.callouts ? m.ly : m.y;
    const label = `${m.word.toUpperCase()} ${m.what}`;
    const op = m.done ? 1 : 0.6;
    if (o.callouts) labelsSvg += `<path d="M${fmt(m.sx)} ${fmt(-m.y)}L${fmt(tx - m.side * 0.12)} ${fmt(-ly)}" stroke="${INK}" stroke-width="0.018" opacity="${op * 0.8}"/>`;
    labelsSvg += `<circle cx="${fmt(m.sx)}" cy="${fmt(-m.y)}" r="${fmt(w * 0.95)}" stroke="${GUIDE}" stroke-width="${fmt(w * 0.28)}" fill="${m.done ? GUIDE : '#fff'}" fill-opacity="${m.done ? 0.3 : 0.7}"/>`;
    labelsSvg += `<text x="${fmt(tx)}" y="${fmt(-ly + fs * 0.35)}" font-size="${fmt(fs)}" text-anchor="${m.side > 0 ? 'start' : 'end'}" fill="${INK}" opacity="${op}" stroke="#f7f3ea" stroke-width="${fmt(fs * 0.25)}" paint-order="stroke" font-family="IBM Plex Mono, monospace" font-weight="600"><tspan fill="${GUIDE}">${m.n}</tspan> ${m.word.toUpperCase()}<tspan font-weight="400"> ${m.what}</tspan></text>`;
  });
  (o.pulls || []).forEach((p) => {
    const l = Math.hypot(p.dir[0], p.dir[1]) || 1, ux = p.dir[0] / l, uy = p.dir[1] / l;
    const len = 0.85, a = [p.x, p.y], b = [p.x + ux * len, p.y + uy * len];
    labelsSvg += `<path d="M${P(a)}L${P([a[0] + ux * (len - w), a[1] + uy * (len - w)])}" stroke="${GUIDE}" stroke-width="${fmt(w * 0.5)}" stroke-linecap="round"/>`;
    labelsSvg += arrowHead(b, [ux, uy], w * 2.4, P, flip);
    const horiz = Math.abs(ux) >= Math.abs(uy);
    const sdx = ux * flip;
    const tx = horiz ? b[0] * flip : (b[0] + uy * 0.25 + 0.15) * flip;
    const ty = horiz ? -b[1] - fs * 0.75 : -b[1] - uy * fs * 0.9 + fs * 0.35;
    const anchor = horiz ? (sdx >= 0 ? 'end' : 'start') : (flip > 0 ? 'start' : 'end');
    labelsSvg += `<text x="${fmt(tx)}" y="${fmt(ty)}" font-size="${fmt(fs)}" text-anchor="${anchor}" fill="${INK}" stroke="#f7f3ea" stroke-width="${fmt(fs * 0.28)}" paint-order="stroke" font-family="IBM Plex Mono, monospace" font-weight="600">${p.text.toUpperCase()}</text>`;
  });
  return { arrowSvg, labelsSvg };
}
