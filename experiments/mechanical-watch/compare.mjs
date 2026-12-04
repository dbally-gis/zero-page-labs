// Compare two real movements: a chooser, an accuracy chart of every calibre, and a side-by-side table.
import { MOVEMENTS, ROWS, PAIRS, SOURCES, rateText } from './movements.mjs';

const byId = Object.fromEntries(MOVEMENTS.map((m) => [m.id, m]));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const UNKNOWN = '<span class="unknown">not published</span>';

// chart geometry, in seconds a day
const LO = -25, HI = 45, RIGHT = 14, ROW = 26, TOP = 26;
let W = 640, LEFT = 150;   // set to the chart's on-screen width, so its text stays at its CSS size
const x = (s) => LEFT + ((s - LO) / (HI - LO)) * (W - LEFT - RIGHT);

function chart(a, b) {
  const rows = [...MOVEMENTS, { id: 'quartz', short: 'Quartz, for scale', rate: { lo: -0.5, hi: 0.5 } }];
  const h = TOP + rows.length * ROW + 8;
  const ticks = [-20, -10, 0, 10, 20, 30, 40].map((t) =>
    `<line class="c-grid${t === 0 ? ' zero' : ''}" x1="${x(t)}" x2="${x(t)}" y1="${TOP - 6}" y2="${h - 6}"/><text class="c-tick" x="${x(t)}" y="${TOP - 12}">${t > 0 ? '+' : t < 0 ? '−' : ''}${Math.abs(t)}</text>`).join('');
  const bars = rows.map((m, i) => {
    const y = TOP + i * ROW;
    const cls = (m.id === a ? 'a' : m.id === b ? 'b' : m.id === 'quartz' ? 'q' : '') + (m.rate.basis === 'reading' ? ' reading' : '');
    const x0 = x(m.rate.lo), x1 = Math.max(x(m.rate.hi), x0 + 2);
    const tag = m.id === a ? 'A ' : m.id === b ? 'B ' : '';
    return `<g class="c-row ${cls}" data-id="${m.id}">
      <text class="c-name" x="${LEFT - 10}" y="${y + 13}">${tag}${esc(m.short)}</text>
      <rect class="c-track" x="${LEFT}" y="${y + 4}" width="${W - LEFT - RIGHT}" height="12" rx="2"/>
      <rect class="c-bar" x="${x0}" y="${y + 4}" width="${x1 - x0}" height="12" rx="2"/>
    </g>`;
  }).join('');
  const pats = `<defs><pattern id="c-hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="4" class="c-hatch-bg"/><rect width="1.6" height="4" class="c-hatch-ln"/></pattern></defs>`;
  return `<svg viewBox="0 0 ${W} ${h + 14}" role="img" aria-labelledby="c-chart-t"><title id="c-chart-t">Published rate limits in seconds a day for each calibre; A is ${esc(byId[a].name)}, B is ${esc(byId[b].name)}</title>${pats}${ticks}${bars}<text class="c-axis" x="${W - RIGHT}" y="${h + 8}">seconds gained (+) or lost (−) a day</text></svg>`;
}

function table(a, b) {
  const A = byId[a], B = byId[b];
  const cell = (v) => (v === null || v === undefined ? UNKNOWN : esc(v));
  const body = ROWS.map(([label, get]) => {
    const va = get(A), vb = get(B);
    const same = va !== null && va === vb;
    return `<tr${same ? ' class="same"' : ''}><th scope="row">${label}</th><td>${cell(va)}</td><td>${cell(vb)}</td></tr>`;
  }).join('');
  const head = (m, k) => `<th scope="col"><span class="slot ${k}">${k.toUpperCase()}</span> ${esc(m.name)}<small>${esc(m.grade)}</small></th>`;
  const refs = (m) => m.src.map((k) => `<a href="${SOURCES[k].url}">${esc(SOURCES[k].title)}</a>`).join('; ');
  return `<table class="c-table"><thead><tr><td></td>${head(A, 'a')}${head(B, 'b')}</tr></thead><tbody>${body}</tbody>
    <tfoot><tr><th scope="row">Sources</th><td>${refs(A)}</td><td>${refs(B)}</td></tr></tfoot></table>`;
}

const KIND = { reading: 'a short timing-machine reading', days: 'an average over days of testing', unstated: 'from a test whose length is not published' };
function caveatFor(A, B) {
  const notes = [];
  if (A.rate.basis !== B.rate.basis) notes.push(`${esc(A.short)}’s figure is ${KIND[A.rate.basis]}, ${esc(B.short)}’s ${KIND[B.rate.basis]}`);
  if (A.rate.cased !== B.rate.cased) {
    const [c, u] = A.rate.cased ? [A, B] : [B, A];
    notes.push(`${esc(c.short)} is tested as a cased watch, ${esc(u.short)} as a bare movement`);
  }
  return notes.length ? ` Not a like-for-like test: ${notes.join('; ')}.` : '';
}

function verdict(a, b) {
  const A = byId[a], B = byId[b];
  const span = (m) => m.rate.hi - m.rate.lo;
  const [wide, tight] = span(A) >= span(B) ? [A, B] : [B, A];
  const caveat = caveatFor(A, B);
  if (span(wide) === span(tight)) return `Both are allowed a ${span(A)}-second spread a day.${caveat}`;
  return `${esc(tight.short)} is allowed a spread of ${span(tight)} seconds a day (${rateText(tight.rate)}); ${esc(wide.short)} is allowed ${span(wide)} (${rateText(wide.rate)}), ${Math.round(span(wide) / span(tight) * 10) / 10} times as wide.${caveat}`;
}

export function mountCompare(root) {
  if (!root) return;
  const state = { a: PAIRS[0][0], b: PAIRS[0][1] };
  const opts = MOVEMENTS.map((m) => `<option value="${m.id}">${esc(m.name)}</option>`).join('');
  root.innerHTML = `
    <div class="c-pairs" role="group" aria-label="Ready-made comparisons">${PAIRS.map(([a, b, t]) => `<button type="button" data-a="${a}" data-b="${b}">${esc(t)}</button>`).join('')}</div>
    <div class="c-pick">
      <label><span class="slot a">A</span> <select id="c-a" aria-label="First movement">${opts}</select></label>
      <span class="c-vs">against</span>
      <label><span class="slot b">B</span> <select id="c-b" aria-label="Second movement">${opts}</select></label>
    </div>
    <p class="c-verdict" id="c-verdict" aria-live="polite"></p>
    <figure class="c-chart"><div id="c-chart"></div>
      <figcaption>Each bar is the maker’s or certifier’s published rate limit. Solid bars are averages over days of testing; striped bars are short readings on a timing machine (for ETA, just after full winding), a less demanding test than days of rating. Read “Tested as” before comparing: a cased watch on a wearing machine is a harder test than a bare movement on a bench. Quartz, about 15 seconds a month, is drawn for scale.</figcaption>
    </figure>
    <div class="c-table-wrap" id="c-table"></div>`;
  const selA = root.querySelector('#c-a'), selB = root.querySelector('#c-b');
  const draw = () => {
    const w = root.querySelector('.c-chart').clientWidth || 640;
    W = Math.max(330, Math.min(640, Math.round(w))); LEFT = W < 480 ? 142 : 150;
    selA.value = state.a; selB.value = state.b;
    root.querySelector('#c-chart').innerHTML = chart(state.a, state.b);
    root.querySelector('#c-table').innerHTML = table(state.a, state.b);
    root.querySelector('#c-verdict').innerHTML = verdict(state.a, state.b);
    for (const btn of root.querySelectorAll('.c-pairs button')) btn.setAttribute('aria-pressed', String(btn.dataset.a === state.a && btn.dataset.b === state.b));
  };
  selA.addEventListener('change', () => { state.a = selA.value; if (state.a === state.b) state.b = MOVEMENTS.find((m) => m.id !== state.a).id; draw(); });
  selB.addEventListener('change', () => { state.b = selB.value; if (state.a === state.b) state.a = MOVEMENTS.find((m) => m.id !== state.b).id; draw(); });
  root.querySelector('.c-pairs').addEventListener('click', (e) => {
    const btn = e.target.closest('button'); if (!btn) return;
    state.a = btn.dataset.a; state.b = btn.dataset.b; draw();
  });
  // a click on a chart row makes that calibre B (or A, if it already is B)
  root.querySelector('#c-chart').addEventListener('click', (e) => {
    const id = e.target.closest('.c-row')?.dataset.id;
    if (!id || id === 'quartz' || id === state.a) return;
    if (id === state.b) { state.b = state.a; state.a = id; } else state.b = id;
    draw();
  });
  draw();
  let width = root.clientWidth;
  new ResizeObserver(() => { if (root.clientWidth !== width) { width = root.clientWidth; draw(); } }).observe(root);
}
