// Draws the movement into SVG and moves it. The stage can lie flat (the running
// view) or tilt back and lift its layers apart (the take-apart view); both are
// the same drawing under one projection.

import { ARBOR, ESC, ESC_LOCAL, BALANCE_R, PLATE_R, polar, rot, buildEscapement } from './model.mjs';
import { buildParts, bankingPins, escapeDrawing, forkDrawing, hairspringPath, mainspringPath, POWER_PATH } from './shapes.mjs';

const ZS = 4;            // drawing units per unit of height
// Fully exploded, the parts rise in floors: first everything that pivots in the main plate, then the train and
// barrel bridges, then the winding wheels on the barrel bridge. The plate floor rises nearly as one, so its layout
// holds; where two of its parts stack (fork over escape wheel, centre wheel over barrel, hairspring and cock over
// the balance) the upper one rises a step more. The balance and its cock also slide forward, out from over the
// escapement, as exploded drawings pull a sub-assembly aside; their seat lines lead back. Units: chosen for legibility.
const EXPLODE = { plate: 0, escape: 40, fork: 48, fourth: 44, barrel: 40, balance: 44, centre: 52, third: 48, hairspring: 52, cock: 62, trainBridge: 118, barrelBridge: 118, winding: 160 };
const ASIDE = { balance: [0, 60], hairspring: [0, 60], cock: [0, 60] };
// Where each part's seat line drops from: its arbor, or for a bridge the pivot it holds.
const SEAT = { escape: 'escape', fork: 'pallet', fourth: 'fourth', barrel: 'barrel', balance: 'balance', centre: 'centre', third: 'third', hairspring: 'balance', cock: 'balance', trainBridge: 'third', barrelBridge: 'barrel', winding: 'crown' };
const TILT = 58;         // degrees the plate leans back when taken apart
const f = (n) => +n.toFixed(2);
const HUB = { barrel: 6, centre: 4.5, third: 4, fourth: 4, escape: 3.2, pallet: 2.4, balance: 3.6 };   // clearance round each hub for the power arrows
const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

export const DEFS = `
<defs>
  <linearGradient id="g-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6e6ad"/><stop offset=".3" stop-color="#d7b363"/><stop offset=".47" stop-color="#f3de9c"/><stop offset=".62" stop-color="#c99c47"/><stop offset="1" stop-color="#a2772b"/></linearGradient>
  <linearGradient id="g-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f8e7aa"/><stop offset=".32" stop-color="#d9ae52"/><stop offset=".48" stop-color="#f5dc93"/><stop offset=".64" stop-color="#c4913a"/><stop offset="1" stop-color="#9c6f24"/></linearGradient>
  <linearGradient id="g-steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbfcfc"/><stop offset=".38" stop-color="#d3d8da"/><stop offset=".52" stop-color="#8f989e"/><stop offset=".68" stop-color="#c7cdd0"/><stop offset="1" stop-color="#eef0f1"/></linearGradient>
  <linearGradient id="g-bridge" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3efe2"/><stop offset=".6" stop-color="#ddd6c2"/><stop offset="1" stop-color="#c3bba4"/></linearGradient>
  <radialGradient id="g-plate" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="#f0ebdc"/><stop offset=".7" stop-color="#ddd6c3"/><stop offset="1" stop-color="#c9c1aa"/></radialGradient>
  <radialGradient id="g-ruby" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#f08aa5"/><stop offset=".5" stop-color="#c32b55"/><stop offset="1" stop-color="#8a1637"/></radialGradient>
  <radialGradient id="g-blue" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#7fa1d0"/><stop offset="1" stop-color="#2f4d7c"/></radialGradient>
  <pattern id="p-hatch" width="2.2" height="2.2" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 1.1H2.2" stroke="#3a2f1c" stroke-width=".22" opacity=".28"/></pattern>
  <radialGradient id="g-perl" cx=".36" cy=".34" r=".7"><stop offset="0" stop-color="#fffdf7"/><stop offset=".45" stop-color="#ece6d6"/><stop offset=".85" stop-color="#d6ceb8"/><stop offset="1" stop-color="#c9bfa4"/></radialGradient>
  <pattern id="p-grain" width="4" height="3.5" patternUnits="userSpaceOnUse"><circle cx="0" cy="0" r="2.15" fill="url(#g-perl)"/><circle cx="4" cy="0" r="2.15" fill="url(#g-perl)"/><circle cx="2" cy="1.75" r="2.15" fill="url(#g-perl)"/><circle cx="0" cy="3.5" r="2.15" fill="url(#g-perl)"/><circle cx="4" cy="3.5" r="2.15" fill="url(#g-perl)"/></pattern>
  <linearGradient id="g-stripe" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".32" stop-color="#fff" stop-opacity=".42"/><stop offset=".5" stop-color="#fff" stop-opacity=".06"/><stop offset=".78" stop-color="#5a4c30" stop-opacity=".13"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <pattern id="p-geneva" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-32)"><rect width="8" height="8" fill="url(#g-stripe)"/></pattern>
  <filter id="f-sh1" x="-15%" y="-15%" width="140%" height="140%"><feDropShadow dx=".45" dy=".7" stdDeviation=".55" flood-color="#2b2010" flood-opacity=".38"/></filter>
  <filter id="f-sh2" x="-15%" y="-15%" width="140%" height="140%"><feDropShadow dx=".9" dy="1.4" stdDeviation="1" flood-color="#2b2010" flood-opacity=".34"/></filter>
  <filter id="f-sh3" x="-15%" y="-15%" width="140%" height="140%"><feDropShadow dx="1.4" dy="2.2" stdDeviation="1.5" flood-color="#2b2010" flood-opacity=".3"/></filter>
  <filter id="f-hot" x="-12%" y="-12%" width="124%" height="124%"><feMorphology in="SourceAlpha" operator="dilate" radius=".42" result="d"/><feFlood flood-color="#fa4c25"/><feComposite in2="d" operator="in" result="o"/><feMerge><feMergeNode in="o"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <style>
    .brass{fill:url(#g-brass)} .gold{fill:url(#g-gold)} .steel{fill:url(#g-steel)} .bridge{fill:url(#g-bridge)}
    .plate{fill:url(#g-plate)} .ruby{fill:url(#g-ruby)} .blue{fill:url(#g-blue)} .geneva{fill:url(#p-geneva)}
  </style>
  <marker id="m-arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4.2" markerHeight="4.2" orient="auto"><path d="M1 1.5L9 5L1 8.5Z" fill="#fa4c25"/></marker>
</defs>`;

// The order of the numbered dots on a narrow screen, following the power from spring to balance.
export const LEGEND = ['winding', 'mainspring', 'barrel', 'centre', 'third', 'fourth', 'escape', 'fork', 'balance', 'hairspring'];
// Where the numbered dots sit when they differ from the label anchors: clear of the small escapement parts.
const PIN_AT = { winding: [], mainspring: [], barrel: [], centre: [], third: [], fourth: [], escape: ['escape', [-9, -3]], fork: ['pallet', [26, 6], [0, 0]], balance: ['balance', [-17, 12]], hairspring: ['balance', [6, 5]] };
const RUN_LABELS = {      // id: [side, y, anchor offset from the part's arbor]
  winding: [-1, -100, [6, -6]],        // the crown wheel, on its side away from the barrel's teeth
  mainspring: [-1, -70, [-7, -9]],     // the coils, between the arbor and the barrel wall
  barrel: [-1, -48, [-32, -5]],        // the toothed rim, outside the coils
  centre: [-1, -14, [-21, 9]],
  escape: [-1, 30, [-7, -2]],
  fork: [-1, 49, [-2, 2]],
  hairspring: [-1, 66, [-9, 1]],
  balance: [-1, 86, [-17, 12]],
  third: [1, -8, [17, -6]],
  fourth: [1, 44, [15, 8]],
};

export function createStage(svg, names) {
  const parts = buildParts();
  const covers = new Set(['cock', 'trainBridge', 'barrelBridge', 'winding']);
  let html = DEFS + '<g class="world">';
  for (const p of parts) {
    html += `<g class="part${covers.has(p.id) ? ' cover' : ''}" data-part="${p.id}"><title>${names[p.id]}</title><g class="lift"${p.id === 'plate' ? '' : ` filter="url(#f-sh${p.z < 2 ? 1 : p.z < 4.5 ? 2 : 3})"`}>`;
    p.layers.forEach((L, li) => {
      const inner = (body, k) => {
        const spun = L.spin ? `<g class="spin" data-key="${L.spin.key}" data-layer="${li}">${body}</g>` : body;
        return `<g class="flat" data-layer="${li}" data-k="${k}">${L.place ? `<g transform="${L.place}">${spun}</g>` : spun}</g>`;
      };
      for (let k = L.sides; k >= 1; k--) html += inner(`<path class="side${k === L.sides ? ' side-edge' : ''}" d="${L.side}"/>`, k);
      html += inner(L.top, 0);
    });
    html += '</g></g>';
    if (p.id === 'plate') html += '<g class="seats"></g>';
  }
  html += '<g class="power"></g></g><g class="labels"></g>';
  svg.innerHTML = html;

  const world = svg.querySelector('.world'), labelLayer = svg.querySelector('.labels'), power = svg.querySelector('.power'), seats = svg.querySelector('.seats');
  const nodes = parts.map((p) => {
    const g = svg.querySelector(`[data-part="${p.id}"]`);
    return {
      p, g, lift: g.querySelector('.lift'),
      flats: [...g.querySelectorAll('.flat')].map((n) => ({ n, L: p.layers[+n.dataset.layer], k: +n.dataset.k })),
      spins: [...g.querySelectorAll('.spin')].map((n) => ({ n, L: p.layers[+n.dataset.layer], side: !!n.querySelector('.side') })),
    };
  });
  const byId = Object.fromEntries(nodes.map((n) => [n.p.id, n]));
  const hair = svg.querySelector('.hairspring'), main = svg.querySelector('.mainspring');
  let view = { c: 1, s: 0, spread: 0, tilted: false }, drawnWind = -1, lastAngles = null;

  // labels: one per part, and one for the mainspring, which is drawn inside the barrel
  const tagIds = [...parts.map((p) => p.id), 'mainspring'];
  labelLayer.innerHTML = tagIds.map((id) => `<g class="tag" data-for="${id}"><path class="leader"/><circle class="leader-dot" r="1"/><text></text></g>`).join('');
  const labels = Object.fromEntries(tagIds.map((id) => [id, labelLayer.querySelector(`[data-for="${id}"]`)]));
  const tagName = (id) => (id === 'mainspring' ? 'mainspring' : names[id].toLowerCase());
  const anchorOf = (id) => {
    const A = id === 'fork' ? ARBOR.pallet : ARBOR[{ hairspring: 'balance', winding: 'crown', mainspring: 'barrel' }[id] || id];
    const off = RUN_LABELS[id][2];
    return [A[0] + off[0], A[1] + off[1]];
  };
  let fullBox = [-150, -120, 300, 230], current = fullBox;

  // The box that frames a set of parts, at the full view's proportions (flat view only).
  function focusBox(ids) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const id of ids) {
      const b = byId[id].g.getBBox();
      x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height);
    }
    const [, , FW, FH] = fullBox, pad = 9, aspect = FW / FH;
    let w = Math.max(x1 - x0 + 2 * pad, (y1 - y0 + 2 * pad) * aspect, FW * 0.3);
    w = Math.min(w, FW); const h = w / aspect;
    return [(x0 + x1) / 2 - w / 2, (y0 + y1) / 2 - h / 2, w, h];
  }

  const liftOf = (p) => (p.z * ZS + EXPLODE[p.id] * view.spread) * view.s;
  const aside = (p) => (ASIDE[p.id] || [0, 0]).map((v) => v * view.spread);
  const project = (p, pt, dz = 0) => { const d = aside(p); return [pt[0] + d[0], (pt[1] + d[1]) * view.c - liftOf(p) - dz * ZS * view.s]; };

  function setView({ spread, mode, wide, font, px = 640, zoom = null }) {
    const tilt = mode === 'apart' ? TILT * smooth(spread / 0.3) : 0;
    view = { c: Math.cos((tilt * Math.PI) / 180), s: Math.sin((tilt * Math.PI) / 180), spread: mode === 'apart' ? spread : 0, tilted: tilt > 0.5 };
    svg.classList.toggle('tilted', view.tilted);
    svg.classList.toggle('outlined', mode === 'running');
    for (const nd of nodes) {
      const d = aside(nd.p);
      nd.lift.setAttribute('transform', `translate(${f(d[0])} ${f(d[1] * view.c - liftOf(nd.p))})`);
      for (const { n, L, k } of nd.flats) {
        const y = -L.dz * ZS * view.s + (k ? (k / L.sides) * L.th * ZS * view.s : 0);
        n.setAttribute('transform', `translate(0 ${f(y)}) scale(1 ${f(view.c)})`);
      }
    }
    // frame and labels
    let box, fs = font;
    const place = (id, text, tx, ty, anchor, a) => {
      const g = labels[id]; g.style.display = ''; g.classList.remove('num');
      const t = g.querySelector('text');
      t.textContent = text; t.setAttribute('x', f(tx)); t.setAttribute('y', f(ty + fs * 0.34)); t.setAttribute('text-anchor', anchor);
      const len = text.length * fs * 0.602 + fs * 0.25;
      const lx = anchor === 'start' ? (a[0] > tx ? tx + len : tx - fs * 0.25) : (a[0] < tx ? tx - len : tx + fs * 0.25);
      g.querySelector('.leader').setAttribute('d', `M${f(lx)} ${f(ty)}L${f(a[0])} ${f(a[1])}`);
      const d = g.querySelector('.leader-dot'); d.setAttribute('cx', f(a[0])); d.setAttribute('cy', f(a[1])); d.setAttribute('r', f(fs * 0.2));
      g.querySelector('.leader').style.strokeWidth = f(fs * 0.06);
    };
    // A numbered dot on the part itself, for screens too narrow for names beside the drawing (the legend says which is which).
    const pin = (id, n, a, to) => {     // `to`: the part, when the dot has to sit beside it
      const g = labels[id]; g.style.display = ''; g.classList.add('num');
      const t = g.querySelector('text');
      t.textContent = n; t.setAttribute('x', f(a[0])); t.setAttribute('y', f(a[1] + fs * 0.36)); t.setAttribute('text-anchor', 'middle');
      g.querySelector('.leader').setAttribute('d', to ? `M${f(a[0])} ${f(a[1])}L${f(to[0])} ${f(to[1])}` : '');
      g.querySelector('.leader').style.strokeWidth = f(fs * 0.08);
      const d = g.querySelector('.leader-dot'); d.setAttribute('cx', f(a[0])); d.setAttribute('cy', f(a[1])); d.setAttribute('r', f(fs * 0.78));
    };
    for (const id in labels) labels[id].style.display = 'none';
    seats.innerHTML = '';
    if (mode === 'running') {
      const edge = wide ? 104 + font * 9.2 : 106;
      fullBox = [-edge, -120, 2 * edge, 230];
      box = zoom ? zoom.box : fullBox;
      if (zoom) {
        // Zoomed to a station: label only its parts, at the box's edges, at a steady size on screen.
        fs = Math.min(font, (12.5 / px) * box[2]);
        const ids = zoom.ids.flatMap((id) => (id === 'barrel' ? ['barrel', 'mainspring'] : [id])).filter((id) => RUN_LABELS[id]);
        const cx = box[0] + box[2] / 2, line = fs * 1.5, m = fs * 0.8;
        for (const side of [-1, 1]) {
          const mine = ids.map((id) => ({ id, a: anchorOf(id) })).filter((o) => (o.a[0] < cx ? -1 : 1) === side).sort((u, v) => u.a[1] - v.a[1]);
          let prev = box[1] + m;
          for (const o of mine) {
            const y = Math.min(Math.max(o.a[1], prev + line), box[1] + box[3] - m); prev = y;
            place(o.id, tagName(o.id), side < 0 ? box[0] + m : box[0] + box[2] - m, y, side < 0 ? 'start' : 'end', o.a);
          }
        }
      } else if (wide) {
        for (const [id, [side, y]] of Object.entries(RUN_LABELS)) place(id, tagName(id), side * (edge - 3), y, side < 0 ? 'start' : 'end', anchorOf(id));
      } else {
        fs = font * 0.78;
        // The fork lies under the balance, so its dot sits clear of both and a short leader goes to the pallet staff.
        LEGEND.forEach((id, i) => { const o = PIN_AT[id], A = ARBOR[o[0]], at = (q) => [A[0] + q[0], A[1] + q[1]]; pin(id, i + 1, o[1] ? at(o[1]) : anchorOf(id), o[2] && at(o[2])); });
      }
    } else {
      const col = 110, line = font * 1.32, colW = font * 15.5;
      // Labels stack from the bottom of the picture up, in the order the parts appear there, so leaders do not cross.
      const placed = nodes.map((nd) => ({ nd, a: project(nd.p, nd.p.anchor) })).sort((u, v) => v.a[1] - u.a[1] || u.nd.p.rank - v.nd.p.rank);
      let prev = Infinity;
      for (const { nd, a } of placed) {
        const y = Math.min(a[1], prev - line); prev = y;
        place(nd.p.id, `${String(nd.p.rank + 1).padStart(2, '0')} ${tagName(nd.p.id)}`, col, y, 'start', a);
      }
      // Seat lines: from each lifted part straight down to where it sits in the assembled movement.
      if (view.spread > 0.02) seats.innerHTML = nodes.filter((nd) => SEAT[nd.p.id]).map((nd) => {
        const A = ARBOR[SEAT[nd.p.id]], top = project(nd.p, A), y0 = A[1] * view.c - nd.p.z * ZS * view.s;
        return `<path d="M${f(top[0])} ${f(top[1])}L${f(A[0])} ${f(y0)}"/><circle cx="${f(A[0])}" cy="${f(y0)}" r=".9"/>`;
      }).join('');
      const top = Math.min(prev - line, -liftOf(parts[parts.length - 1]) - 75 * view.c - 4, -116 * view.c - 4);
      const bottom = PLATE_R * view.c + 1.7 * ZS * view.s + 6;
      box = [-106, top, 106 + col + colW, bottom - top];
    }
    labelLayer.style.fontSize = `${f(fs)}px`;
    current = box;
    svg.classList.toggle('zoomed', !!zoom);
    svg.setAttribute('viewBox', box.map(f).join(' '));
    if (lastAngles) frame(lastAngles, null, true);
  }

  function frame(a, sim, force) {
    lastAngles = a;
    for (const nd of nodes) for (const { n, L, side } of nd.spins) {
      if (side && !view.tilted && !force) continue;
      const ang = (a[L.spin.key] ?? 0) + L.spin.phase;
      n.setAttribute('transform', L.place ? `rotate(${f(ang)} ${f(L.spin.at[0])} ${f(L.spin.at[1])})` : `translate(${f(L.spin.at[0])} ${f(L.spin.at[1])}) rotate(${f(ang)})`);
    }
    hair.setAttribute('d', hairspringPath(a.balance));
    if (sim && Math.abs(sim.wind - drawnWind) > 0.003) { drawnWind = sim.wind; main.setAttribute('d', mainspringPath(sim.wind)); }
  }

  function setPower(reach, flowing) {      // reach: how many arbors along POWER_PATH still get power
    // One arrow per step, each stopping short of the hubs at its ends so the hubs and the escapement stay in view.
    const keys = POWER_PATH.slice(0, reach);
    power.innerHTML = keys.slice(1).map((k, i) => {
      const a = ARBOR[keys[i]], b = ARBOR[k], dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy);
      const ga = HUB[keys[i]] / n, gb = HUB[k] / n;
      return `<path marker-end="url(#m-arrow)" d="M${f(a[0] + dx * ga)} ${f(a[1] + dy * ga)}L${f(b[0] - dx * gb)} ${f(b[1] - dy * gb)}"/>`;
    }).join('');
    power.classList.toggle('flowing', flowing);
  }

  function mark({ hot = [], pulled = [], dimOthers = false }) {
    const low = Math.min(...nodes.filter((nd) => hot.includes(nd.p.id)).map((nd) => nd.p.z));
    for (const nd of nodes) {
      nd.g.classList.toggle('hot', hot.includes(nd.p.id));
      nd.g.classList.toggle('dim', dimOthers && !hot.includes(nd.p.id));
      nd.g.classList.toggle('over', dimOthers && nd.p.z > low);   // above the chosen part: see-through, so it never hides it
      nd.g.classList.toggle('pulled', pulled.includes(nd.p.id));
    }
    main.classList.toggle('gone', pulled.includes('mainspring'));
    for (const id in labels) {
      labels[id].classList.toggle('hot', hot.includes(id === 'mainspring' ? 'barrel' : id));
      labels[id].classList.toggle('out', pulled.includes(id));    // no label for a part that is not there
    }
  }

  return { parts, setView, frame, setPower, mark, world, fullBox: () => fullBox, box: () => current, focusBox };
}

// --- escapement close-up -----------------------------------------------------
// Drawn in the escapement's own frame, turned a quarter so the fork lies across; labels sit in the open
// space above and below the fork and their leaders follow the parts as they move.
export function createInset(svg) {
  const P = ESC_LOCAL.P, B = ESC_LOCAL.B, jr = ESC_LOCAL.jewelR;
  const fk = forkDrawing(), esc = buildEscapement(), pins = bankingPins();
  const cx = P[1] + 2.5, VR = 13.2, R = VR - 0.4;
  const screen = (q) => [q[1], -q[0]];                    // the quarter turn
  const mid = (poly) => [poly.reduce((t, q) => t + q[0], 0) / poly.length, poly.reduce((t, q) => t + q[1], 0) / poly.length];
  svg.setAttribute('viewBox', `${f(cx - VR)} ${-VR} ${2 * VR} ${2 * VR}`);
  svg.innerHTML = `<clipPath id="i-clip"><circle cx="${f(cx)}" cy="0" r="${R}"/></clipPath>
  <circle class="inset-bg" cx="${f(cx)}" cy="0" r="${R}"/>
  <g clip-path="url(#i-clip)"><g transform="rotate(-90)">
    <g class="i-rim"><circle class="inset-rim" cx="${f(B[0])}" cy="${f(B[1])}" r="${BALANCE_R - 1.2}"/><circle class="inset-rim-edge" cx="${f(B[0])}" cy="${f(B[1])}" r="${BALANCE_R - 0.05}"/><circle class="inset-rim-edge" cx="${f(B[0])}" cy="${f(B[1])}" r="${BALANCE_R - 2.35}"/></g>
    <g class="i-wheel">${escapeDrawing().top}</g>
    ${pins.map((c) => `<circle class="steel pin" cx="${f(c[0])}" cy="${f(c[1])}" r=".42"/>`).join('')}
    <g class="i-fork">${fk.top}</g>
    <g class="i-balance"><circle class="steel metal roller" r="3.3"/><circle class="ruby stone" cx="0" cy="${f(-jr)}" r=".42"/><circle class="steel arbor" r="1.1"/></g>
  </g></g>
  <circle class="inset-edge" cx="${f(cx)}" cy="0" r="${R}"/>
  <g class="i-tags"></g>`;
  const wheel = svg.querySelector('.i-wheel'), fork = svg.querySelector('.i-fork'), bal = svg.querySelector('.i-balance'), tagLayer = svg.querySelector('.i-tags');

  // Which stone and which banking pin show above the fork, and which below.
  const st = esc.stones.map((s) => ({ name: `${s.kind} stone`, c: mid(s.poly) }));
  const up = (q) => screen(q)[1] < 0;
  const [stoneUp, stoneDown] = up(st[0].c) ? [st[0], st[1]] : [st[1], st[0]];
  const pinUp = pins.find((c) => up(c)) || pins[0];
  const rimAt = [B[1] - Math.sqrt((BALANCE_R - 1.2) ** 2 - 8.8 ** 2), 8.8];      // the rim at lower left, clear of the escape wheel's teeth
  const wheelAt = screen(polar(6.4, 60));                                          // on the wheel's solid rim, inside the teeth
  const T = [   // [label, row (negative above the fork), where it points: fixed screen point or a function of the state]
    ['escape wheel', -3, () => wheelAt],
    [stoneUp.name, -2, (s) => screen(rot(stoneUp.c, s.alpha, P)), 'fork'],
    ['banking pin', -1, () => screen(pinUp)],
    ['pallet fork', 1, (s) => screen(rot([P[0], P[1] + 6.5], s.alpha, P)), 'fork'],
    [stoneDown.name, 2, (s) => screen(rot(stoneDown.c, s.alpha, P)), 'fork'],
    ['ruby pin', 3, (s) => screen([B[0] + rot([0, -jr], s.theta)[0], B[1] + rot([0, -jr], s.theta)[1]])],
    ['balance wheel', 4, () => rimAt],
  ];
  tagLayer.innerHTML = T.map(() => '<g class="i-tag"><path/><circle r=".18"/><text></text></g>').join('');
  const tags = [...tagLayer.children];
  let fs = 1;
  const layout = () => {
    const w = svg.clientWidth || 300;
    fs = Math.min(1.12, Math.max(0.8, (11 * 2 * VR) / w));   // about 11 px on screen
    tagLayer.style.fontSize = `${f(fs)}px`;
    T.forEach(([name, row], i) => {
      const y = Math.sign(row) * (3.5 + (Math.abs(row) - 1) * 2.25 * fs);   // clear of the fork arm and banking pins
      const len = name.length * fs * 0.602, half = Math.sqrt(Math.max(0, R * R - y * y));
      const x = Math.min(cx + 0.3, cx + half - len - 0.9);   // right of the stones' ends, inside the rim
      const t = tags[i].querySelector('text');
      t.textContent = name; t.setAttribute('x', f(x)); t.setAttribute('y', f(y + fs * 0.34));
      tags[i].dataset.x = x; tags[i].dataset.y = y; tags[i].dataset.len = len;
    });
  };
  layout();
  new ResizeObserver(layout).observe(svg);
  return {
    frame(s) {
      wheel.setAttribute('transform', `rotate(${f(s.W)})`);
      fork.setAttribute('transform', `rotate(${f(s.alpha)} ${f(P[0])} ${f(P[1])})`);
      bal.setAttribute('transform', `translate(${f(B[0])} ${f(B[1])}) rotate(${f(s.theta)})`);
      fork.style.display = s.present.fork ? '' : 'none';
      T.forEach(([, , at, needs], i) => {
        const g = tags[i], show = !needs || s.present[needs];
        g.style.display = show ? '' : 'none';
        if (!show) return;
        const [ax, ay] = at(s), x = +g.dataset.x, y = +g.dataset.y, len = +g.dataset.len;
        const lx = ax < x ? x - fs * 0.3 : x + len + fs * 0.3;
        g.querySelector('path').setAttribute('d', `M${f(lx)} ${f(y)}L${f(ax)} ${f(ay)}`);
        const c = g.querySelector('circle'); c.setAttribute('cx', f(ax)); c.setAttribute('cy', f(ay));
      });
    },
  };
}

// --- the dial side -----------------------------------------------------------
export function createDial(svg) {
  let marks = '';
  for (let i = 0; i < 12; i++) { const a = polar(42, i * 30 - 90), b = polar(i % 3 ? 38.5 : 35, i * 30 - 90); marks += `<path d="M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}"/>`; }
  for (let i = 0; i < 12; i++) { const a = polar(11, i * 30 - 90, [0, 22]), b = polar(9.3, i * 30 - 90, [0, 22]); marks += `<path d="M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}"/>`; }
  svg.innerHTML = `<circle class="dial-face" r="47"/><circle class="dial-sub" cx="0" cy="22" r="12.5"/><g class="dial-marks">${marks}</g>
    <path class="hand hour" d="M0 5V-24"/><path class="hand minute" d="M0 6V-37"/><g transform="translate(0 22)"><path class="hand second" d="M0 2.5V-10.5"/></g><circle class="hand-cap" r="2.2"/>`;
  const h = svg.querySelector('.hour'), m = svg.querySelector('.minute'), sec = svg.querySelector('.second');
  return {
    frame(seconds, hasSeconds) {
      h.setAttribute('transform', `rotate(${f((seconds / 43200) * 360)})`);
      m.setAttribute('transform', `rotate(${f((seconds / 3600) * 360)})`);
      sec.setAttribute('transform', `rotate(${f((seconds / 60) * 360)})`);
      sec.style.display = hasSeconds ? '' : 'none';
    },
  };
}
