// Printable step sheet: one numbered frame per step, each drawn by the shared diagram code at the end of that step,
// with the step's move shown as an arrow and every crossing it made labelled over or under.
import { buildStrands } from './build.mjs';
import { findCrossings } from './geometry.mjs';
import { BY_ID, loadKnotRecord } from './knots/catalog.mjs';
import { ROPE } from './rope3d.mjs';
import { diagramSVG } from './diagram.mjs';
import { blendLines, moves, pullAnchor, setAmount, spanIndices, startOf, stepRanges, tightLines } from './tutorial.mjs';

const $ = (s) => document.querySelector(s);
const rawId = location.hash.slice(1);
const id = BY_ID[rawId] ? rawId : 'bowline';
const knot = await loadKnotRecord(id);
const base = buildStrands(knot);
const tight = knot.snug ? tightLines(knot, base) : null;
const crossings = findCrossings(base);
const all = moves(knot, base, crossings);
const w = knot.strands.findIndex((s) => s.working);
const centre = all.length ? all.reduce((a, m) => a + m.x, 0) / all.length : 0;
let mirror = new URLSearchParams(location.search).has('left');

document.title = `${knot.name} step sheet — Zero Page Labs`;
$('#family').textContent = knot.family;
$('#name').textContent = knot.name;
$('#aka').textContent = knot.aka;
$('#use').textContent = knot.use;
$('#check').textContent = knot.check;
$('#back').href = new URL(`../#${id}`, import.meta.url).href;

function frame(i) {
  const step = knot.steps[i];
  const [from, to] = stepRanges(knot)[i];
  const lines = tight ? blendLines(base, tight, setAmount(knot, to)) : base;
  const reveal = lines.map((l, k) => Math.round(Math.min(1, k === w ? to : knot.strands[k].start) * (l.length - 1)));
  const opts = {
    knot, lines, crossings, reveal, colourAt: (k) => ROPE[knot.strands[k].color],
    ghost: false, mirror, xray: false, fitLines: base,
    clipX: knot.view?.clipX, clipY: knot.view?.clipY, back: Boolean(knot.view?.diagramBack),
    callouts: all.length > 0, markCentre: centre,
  };
  if (step.snug) {
    opts.pulls = (knot.snug.pulls || []).map((p) => {
      const { point: at } = pullAnchor(knot, lines, p);
      return { x: at[0] + p.dir[0] * 0.15, y: at[1] + p.dir[1] * 0.15, dir: p.dir, text: p.text };
    });
  } else {
    opts.arrow = spanIndices(knot, lines, from, Math.min(1, to));
    opts.marks = all.filter((m) => m.step === i).map((m) => ({ ...m, done: true }));
  }
  const { viewBox, svg } = diagramSVG(opts);
  const li = document.createElement('li');
  li.className = 'frame';
  li.innerHTML = `<svg viewBox="${viewBox}" role="img"></svg><p><b>${String(i + 1).padStart(2, '0')}</b> <span></span></p>`;
  li.querySelector('svg').innerHTML = svg;
  li.querySelector('svg').setAttribute('aria-label', `Step ${i + 1} diagram`);
  li.querySelector('span').textContent = step.text;
  return li;
}

function render() {
  $('#frames').replaceChildren(...knot.steps.map((_, i) => frame(i)));
  $('#mirror').setAttribute('aria-pressed', String(mirror));
}
$('#mirror').addEventListener('click', () => {
  mirror = !mirror;
  history.replaceState(null, '', `${mirror ? '?left' : location.pathname}#${id}`);
  render();
});
$('#print').addEventListener('click', () => print());
if (!all.length) {
  const key = $('.sheet-key');
  if (key) key.innerHTML = '<span class="key-arrow"></span> the move in this step';
}
addEventListener('hashchange', () => location.reload());
render();
window.__sheet = { knot, startOf: startOf(knot) };
