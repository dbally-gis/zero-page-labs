// Acqua Alta: page wiring. Numbers come from data/sources.json (each with its source quote).
import { floodedShare, depthOver, classOf, lagoonLevel, fmtLevel, fmtPct, LOWEST, TOTAL_M2 } from './model.mjs';
import { cityMap, placePins, drawCurve } from './lab.mjs';
import { renderSections } from './sections.mjs';

const $ = (id) => document.getElementById(id);
const [sources, city] = await Promise.all([
  fetch('data/sources.json').then((r) => r.json()),
  fetch('data/city.json').then((r) => r.json()),
]);
const byId = new Map(sources.map((s, i) => [s.id, { ...s, n: i + 1 }]));
const S = (id) => byId.get(id);
const cite = (id) => (S(id) ? `<a class="cite" href="#src-${id}" title="Source ${S(id).n}">${S(id).n}</a>` : '');

// Tide classes: normal and sostenuta from the 2009 report; molto sostenuta and eccezionale as the tide
// centre names them (relayed by the press; the 110 and 140 thresholds are in an official report).
const classes = S('tide-normal-sostenuta') && S('alert-classes-cpsm')
  ? [{ from: -Infinity, name: 'Normal' }, { from: 80, name: 'Sostenuta' }, { from: 110, name: 'Molto sostenuta' }, { from: 140, name: 'Eccezionale' }]
  : null;
// With the gates up the page holds the lagoon at +70: the level measured inside on the first raising
// (3 Oct 2020) and the top of the +50 to +70 range on 22 Nov 2022. No official target level was found.
const held = S('mose-first-raising-lagoon-level') && S('mose-2022-11-22-lagoon-level') ? 70 : null;

const state = { sea: 85, mose: false, pin: -1, lagoon: null };
const params = new URLSearchParams(location.search);
if (params.has('tide')) state.sea = Math.max(40, Math.min(200, Number(params.get('tide')) || 85));

// pins: the Basilica door from the altimetry report, plus any sourced place with coordinates and a height
const pins = [];
for (const s of sources) {
  if (s.lat != null && s.lon != null && s.height_cm_zmps != null) pins.push({ name: s.place || s.claim, short: s.short, lat: s.lat, lon: s.lon, height: s.height_cm_zmps, kind: s.height_kind, id: s.id });
}

const map = cityMap($('map'), city);
const pinLayer = placePins($('pins'), map, pins, (i) => { state.pin = i; render(); });

function scaleBar() {
  const px = map.metresToPx(500);
  $('scale').querySelector('i').style.width = `${px}px`;
}

function lagoon() {
  if (state.lagoon != null) return state.lagoon;   // a replayed night supplies the measured level inside
  return lagoonLevel(state.sea, { closed: state.mose && held != null, held });
}

function render() {
  const sea = state.sea, lag = lagoon();
  const share = floodedShare(lag);
  $('sea').value = sea;
  $('sea-out').textContent = `${fmtLevel(sea)} cm`;
  $('mose').setAttribute('aria-pressed', state.mose);
  $('mose-state').textContent = state.mose ? 'raised' : 'down';
  $('r-lagoon').innerHTML = `${fmtLevel(lag)}<small> cm</small>`;
  $('r-lagoon-note').textContent = state.mose && held != null
    ? (state.lagoon != null ? `Measured inside; sea ${fmtLevel(sea)} outside` : sea > held ? `Held near +${held}; sea ${fmtLevel(sea)} outside` : 'Gates up; the sea is below +' + held)
    : 'Lagoon open to the sea';
  $('r-pct').innerHTML = `${fmtPct(share)}<small> %</small>`;
  $('r-bar').style.width = `${share ?? 100}%`;
  $('r-m2').textContent = share == null
    ? 'beyond +200 the survey stops'
    : `≈ ${Math.round(share / 100 * TOTAL_M2).toLocaleString('en-GB')} of ${TOTAL_M2.toLocaleString('en-GB')} m² of paving`;
  $('r-basilica').textContent = `${Math.round(depthOver(lag, LOWEST))} cm`;
  $('r-class').textContent = classes ? classOf(lag, classes).name : '—';
  map.draw(lag);
  pinLayer.update(lag, state.pin);
  drawCurve($('curve'), lag);
  sectionsApi?.update?.(state, lag);
}

$('sea').addEventListener('input', (e) => { sectionsApi?.stop(); state.sea = Number(e.target.value); state.lagoon = null; render(); });
const moseBtn = $('mose');
if (held == null) { moseBtn.disabled = true; moseBtn.title = 'Waiting for a sourced in-lagoon level'; }
moseBtn.addEventListener('click', () => { sectionsApi?.stop(); state.mose = !state.mose; state.lagoon = null; render(); });
addEventListener('resize', () => { map.resize(); pinLayer.position(); scaleBar(); render(); });

// Phones: drag the map sideways. Vertical swipes still scroll the page (touch-action: pan-y), and a tap
// under the drag threshold still reaches the pins.
{
  const box = document.querySelector('.lab-map');
  let drag = null;
  box.addEventListener('pointerdown', (e) => { if (map.narrow() && e.isPrimary) drag = { x: e.clientX, id: e.pointerId, moving: false }; });
  box.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!drag.moving && Math.abs(dx) < 6) return;
    if (!drag.moving) { drag.moving = true; box.setPointerCapture(e.pointerId); box.classList.add('dragging'); }
    drag.x = e.clientX;
    if (map.pan(dx)) { pinLayer.position(); render(); }
  });
  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (drag.moving) {
      // swallow the click that ends a drag, so it does not pick a pin; drop the guard if no click comes
      box.classList.remove('dragging');
      const eat = (c) => c.stopPropagation();
      box.addEventListener('click', eat, { capture: true, once: true });
      setTimeout(() => box.removeEventListener('click', eat, { capture: true }), 0);
    }
    drag = null;
  };
  box.addEventListener('pointerup', end);
  box.addEventListener('pointercancel', end);
}

const sectionsApi = renderSections($('sections'), {
  S, cite,
  setNight: ({ sea, lagoon: inside, mose }) => { state.sea = Math.round(sea); state.lagoon = inside; state.mose = mose; render(); },
});

// method notes
$('method').innerHTML = `
  <p><b>From the survey.</b> The share of paving under water comes from the city's survey: Insula's altimetry of 965,006 m² of public pedestrian paving, banded every 10 cm of height ${cite('insula-curve')}. Between band tops the page draws a straight line, so a level between two bands is an estimate within that band. Below +90 the survey gives one band (1.84 % lies under +90); the same report says +80 floods only 0.1 % ${cite('curve-80-text')}, so the page draws straight lines from the lowest point, +63 cm at the Basilica door ${cite('lowest-point')}, to 0.1 % at +80 and 1.84 % at +90. Those straight lines are ours.</p>
  <p><b>How good the survey is.</b> The curve rests on the city's paving database, gathered from many surveys of uneven density and precision ${cite('insula-curve-basis')}; the report itself calls the contour model drawn from it often imprecise ${cite('insula-model-imprecise')}. Read the curve as the city's best estimate, not a measurement to the centimetre.</p>
  <p><b>Not shown: which streets.</b> We found no public street-level elevation data for the historic centre, so the map shows the walkways but not their heights. Only the pins, places with a published height, turn wet.</p>
  <p><b>Gates up: +70 is ours.</b> With the gates raised the lab holds the lagoon at +70: the level measured inside on 3 October 2020 ${cite('mose-first-raising-lagoon-level')} and the top of the +50 to +70 range on 22 November 2022 ${cite('mose-2022-11-22-lagoon-level')}. It is not an official target; we found no published level the gates are run to hold.</p>
  <p><b>Still water.</b> The level is the level at Punta della Salute. Wind, waves from boats and water rising through drains before the tide reaches the stone are not modelled.</p>`;

// source list
$('source-list').innerHTML = sources.map((s) => `
  <li id="src-${s.id}"><b>${s.claim}</b> <a href="${s.url}" target="_blank" rel="noopener">${new URL(s.url).hostname.replace(/^www\./, '')} ↗</a>${s.page ? ` p. ${s.page}` : ''}
  <blockquote lang="${/[àèéìòù]|\bdi\b|\bil\b|\bla\b/.test(s.quote) ? 'it' : 'en'}">“${s.quote}”${s.gloss ? `<br><span lang="en">${s.gloss}</span>` : ''}</blockquote></li>`).join('');

$('source-count').textContent = sources.length;
// a citation opens the source list and jumps to its entry
document.addEventListener('click', (e) => {
  const a = e.target.closest('a.cite');
  if (a) $('source-box').open = true;
});
if (location.hash.startsWith('#src-')) $('source-box').open = true;

scaleBar();
render();

// test hook for browser QA only
if (params.has('qa')) window.__acqua = { state, render, floodedShare, lagoon };
