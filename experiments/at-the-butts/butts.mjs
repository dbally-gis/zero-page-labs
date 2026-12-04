// At the Butts, 1545 — a day of three matches: read the wind, draw, hold briefly, loose.
import {
  MARK_Y, PX_PER_M, DRAW_TIME, MAX_HOLD, CREEP_DRAW, FLIGHT_S, RIVALS, MATCH_TO,
  drawAt, wobbleAmp, wobbleAt, newWind, windAt, resolve, rivalAim, order, scoreEnd,
  describeWind, callArrow, explainArrow, matchWinner, nextRival, leadOf,
} from './rules.mjs';
import { createRange, createButt, drawPlan, landingPx, artUrls, portraitUrl } from './scene.mjs';

const $ = (id) => document.getElementById(id);
const stage = $('stage');
const range = createRange($('scene'));
const butt = createButt($('buttview'));
const sight = createButt($('aim-view'), { crop: true });
const touch = matchMedia('(pointer: coarse)').matches;
const phone = matchMedia('(max-width: 600px)');
const fitPhone = () => {
  $('scene').setAttribute('viewBox', phone.matches ? '150 0 1000 900' : '0 0 1600 900');
  $('buttview').setAttribute('viewBox', phone.matches ? '298 0 1000 900' : '0 0 1600 900');
};
phone.addEventListener('change', fitPhone); fitPhone();
artUrls().forEach((u) => { const i = new Image(); i.src = u; });

const SHOW_FLIGHT = FLIGHT_S / 2;   // shown at double speed
let tally = { you: 0, rival: 0 };
let rivalIx = 0, endNo = 0, lead = 'you';
const day = [];                     // finished matches: { name, you, rival, winner }
const rival = () => RIVALS[rivalIx];
const shots = () => order(lead);
let wind, arrows = [], turn, clock = 0, last = 0;
let phase = 'brief';                // brief | ready | drawing | flight | look | rival | end
let aim = { x: 0, y: MARK_Y + 0.3 };
let draw = null;                    // { start, full, ph, wob }
let keys = new Set();
let flightAnim = null;

function startMatch(ix) {
  rivalIx = ix; endNo = 0;
  tally = { you: 0, rival: 0 };
  newEnd();
}

function newEnd() {
  wind = newWind(Math.random, rival().wind);
  lead = leadOf(endNo);
  arrows = []; turn = 0;
  butt.clear(); sight.clear();
  $('calls').replaceChildren();
  plan();
  board();
  nextTurn();
}

const plan = () => drawPlan($('plan'), arrows, tally, rival().name);
function board() {
  $('board').hidden = false;
  $('board-match').textContent = `Match ${rivalIx + 1} of ${RIVALS.length} · end ${endNo + 1}`;
  $('board-rival').textContent = `${rival().name}, ${rival().role}`;
  $('board-face').src = portraitUrl(rival().id);
  $('board-score').textContent = `You ${tally.you} · ${rival().name.split(' ')[0]} ${tally.rival} · first to ${MATCH_TO}`;
}

function nextTurn() {
  const who = shots()[turn];
  showView('range');
  hide('shot-card');
  if (who === 'you') {
    phase = 'ready';
    range.figure('archer');
    range.archer('brace');
    banner(`Your shot: arrow ${Math.floor(turn / 2) + 1} of 2${turn === 0 ? ' · you lead this end' : ''}`);
    $('hud').hidden = false;
  } else {
    phase = 'rival';
    range.figure(`rival-${rival().id}`);
    range.archer('brace');
    $('hud').hidden = true;
    banner(`${rival().name} takes his stand…`);
    const [h0, h1] = rival().skill.hold;
    const hold = h0 + Math.random() * (h1 - h0);
    const drawsAt = 1.2 + DRAW_TIME * 0.4;            // he comes up to full draw, holds, looses
    setTimeout(() => { if (phase === 'rival') range.archer('draw', { x: 0, y: 0 }); }, drawsAt * 1000);
    setTimeout(() => {
      if (phase !== 'rival') return;
      const w = windAt(wind, clock);
      const ph = [0, 1, 2, 3].map(() => Math.random() * 6.28);
      const shot = { who: 'rival', aim: rivalAim(w, rival().skill), wob: wobbleAt(clock, wobbleAmp(hold), ph), draw: 1, wind: w, hold, crept: false };
      loose(shot);
    }, (1.2 + DRAW_TIME + hold) * 1000);
  }
}

// --- Drawing, holding, loosing -------------------------------------------------------------------
function startDraw() {
  if (phase !== 'ready') return;
  phase = 'drawing';
  draw = { start: clock, ph: [0, 1, 2, 3].map(() => Math.random() * 6.28), wob: { x: 0, y: 0 } };
  hide('hint');
}
function heldFull() { return draw ? Math.max(0, clock - draw.start - DRAW_TIME) : 0; }
function release(crept = false) {
  if (phase !== 'drawing') return;
  const f = crept ? CREEP_DRAW : drawAt(clock - draw.start);
  const shot = { who: 'you', aim: { ...aim }, wob: { ...draw.wob }, draw: f, wind: windAt(wind, clock), hold: heldFull(), crept };
  draw = null;
  loose(shot);
}

function loose(shot) {
  phase = 'flight';
  $('hud').hidden = true;
  const r = resolve(shot);
  const from = range.tipOf(shot.who === 'you' ? 'archer' : `rival-${rival().id}`);
  range.archer('draw', { x: 0, y: 0 });
  banner(shot.who === 'you' ? 'Loosed!' : `${rival().name} looses`);
  flightAnim = { t0: clock, from, to: landingPx(r), shot, r };
}

function land({ shot, r }) {
  flightAnim = null;
  range.flight(null);
  arrows.push({ who: shot.who, r, shot });
  const n = arrows.filter((a) => a.who === shot.who).length;    // this archer's arrow number
  butt.arrow(r, shot.who, true);
  sight.arrow(r, shot.who);
  plan();
  showView('butt');
  phase = 'look';
  const call = callArrow(r);
  const why = shot.who === 'you' ? explainArrow(shot) : '';
  const li = document.createElement('li');
  li.className = shot.who;
  li.innerHTML = `<b>${shot.who === 'you' ? 'You' : rival().name}:</b> ${stop(call)}`;
  $('calls').append(li);
  banner(call);
  $('shot-who').textContent = shot.who === 'you' ? `Your arrow ${n}` : `${rival().name}’s arrow ${n}`;
  $('shot-call').textContent = stop(call);
  $('shot-why').textContent = why ? `Why: ${why}.` : '';
  $('shot-wind').textContent = `At the loose: ${describeWind(shot.wind)}.`;
  $('next').textContent = turn + 1 < shots().length ? (shots()[turn + 1] === 'you' ? 'Your next arrow' : `${rival().name} shoots`) : 'Call the end';
  show('shot-card');
  $('next').focus({ preventScroll: true });
}

function next() {
  if (phase !== 'look') return;
  turn++;
  if (turn < shots().length) return nextTurn();
  // The end: measure, score, show
  phase = 'end';
  hide('shot-card');
  const res = scoreEnd(arrows.map((a) => ({ who: a.who, dist: a.r.dist })));
  const nearest = arrows.reduce((a, b) => (b.r.dist < a.r.dist ? b : a));
  butt.measure(nearest.r);
  if (res.winner) tally[res.winner] += res.points;
  plan();
  board();                                   // still shows the end just shot
  endNo++;
  const name = rival().name;
  const endTitle = res.winner === 'you' ? `You win the end, ${res.points === 2 ? 'two points' : 'one point'}`
    : res.winner === 'rival' ? `${name} wins the end${res.points === 2 ? ', two points' : ''}` : 'A dead end: equal';
  $('end-reason').textContent = `Nearest the prick: ${nearest.who === 'you' ? 'your' : `${name}’s`} arrow, ${callArrow(nearest.r).replace(/^In the (white|butt), /, '').replace(/!$/, '').toLowerCase()}.`;
  $('end-score').textContent = `Points: you ${tally.you} · ${name} ${tally.rival} · first to ${MATCH_TO}`;
  const won = matchWinner(tally);
  $('match-note').hidden = !won;
  face(null);
  if (!won) {
    $('end-eyebrow').textContent = 'The marker’s call';
    $('end-title').textContent = endTitle;
    $('again').textContent = 'Shoot the next end';
    afterEnd = () => newEnd();
  } else {
    day.push({ name, you: tally.you, rival: tally.rival, winner: won });
    const nx = nextRival(rivalIx, won);
    $('end-eyebrow').textContent = `${endTitle} · match ${rivalIx + 1} of ${RIVALS.length}`;
    if (nx === 'done') {
      $('end-title').textContent = `You have beaten all three. The day is yours.`;
      $('match-note').textContent = `${day.filter((m) => m.winner === 'you').map((m) => `${m.name} ${m.you}–${m.rival}`).join(' · ')}. Matches shot: ${day.length}.`;
      $('again').textContent = 'Shoot the day again';
      face(null);
      afterEnd = () => { day.length = 0; startMatch(0); };
    } else if (won === 'you') {
      const n = RIVALS[nx];
      $('end-title').textContent = `You win the match, ${tally.you}–${tally.rival}`;
      $('match-note').textContent = `Next: ${n.name}, ${n.role}. ${n.line}`;
      face(n);
      $('again').textContent = `Face ${n.name}`;
      afterEnd = () => startMatch(nx);
    } else {
      $('end-title').textContent = `${name} takes the match, ${tally.rival}–${tally.you}`;
      $('match-note').textContent = 'Read the grass again before each arrow: the wind changes every end.';
      face(rival());
      $('again').textContent = `Rematch ${name}`;
      afterEnd = () => startMatch(rivalIx);
    }
  }
  banner('The marker measures');
  show('end-card');
  $('again').focus({ preventScroll: true });
}
let afterEnd = () => newEnd();
/** The portrait on the match card: the next rival, the one to rematch, or none. */
function face(r) {
  $('end-face').hidden = !r;
  if (r) { $('end-face').src = portraitUrl(r.id); $('end-face').alt = `${r.name}, ${r.role}`; }
}

// --- Views and overlays ---------------------------------------------------------------------------
function showView(v) {
  $('scene').classList.toggle('off', v !== 'range');
  $('buttview').classList.toggle('off', v !== 'butt');
  $('aim').hidden = v !== 'range';
}
/** End a call with a full stop unless it already ends with its own mark. */
function stop(t) { return /[.!?]$/.test(t) ? t : `${t}.`; }
function banner(t) { $('banner').textContent = t; }
function show(id) { $(id).hidden = false; }
function hide(id) { $(id).hidden = true; }

// --- The frame loop ---------------------------------------------------------------------------------
function frame(now) {
  const dt = Math.min(0.05, (now - (last || now)) / 1000);
  last = now; clock += dt;
  if (wind) {
    const w = windAt(wind, clock);
    range.wind(w, clock);
    range.stepGrass(dt, w);
  }
  // Keys nudge the aim, in metres per second
  const k = 0.9 * dt;
  if (phase === 'ready' || phase === 'drawing') {
    if (keys.has('ArrowLeft')) aim.x -= k;
    if (keys.has('ArrowRight')) aim.x += k;
    if (keys.has('ArrowUp')) aim.y += k;
    if (keys.has('ArrowDown')) aim.y -= k;
    aim.x = Math.max(-2.6, Math.min(2.6, aim.x)); aim.y = Math.max(-0.6, Math.min(2.6, aim.y));
  }
  if (phase === 'drawing') {
    const f = drawAt(clock - draw.start), h = heldFull();
    draw.wob = f < 1 ? { x: 0, y: 0 } : wobbleAt(clock, wobbleAmp(h), draw.ph);
    range.archer(f > 0.25 ? 'draw' : 'brace', draw.wob);
    gauge(f, h);
    if (h >= MAX_HOLD) release(true);
  } else if (phase === 'ready') gauge(0, 0);
  const showAim = phase === 'ready' || phase === 'drawing';
  const wob = draw ? draw.wob : { x: 0, y: 0 };
  sight.reticle(showAim, aim.x + wob.x, aim.y + wob.y);
  range.showAim(showAim, aim.x + wob.x, aim.y + wob.y);
  if (flightAnim) {
    const f = (clock - flightAnim.t0) / SHOW_FLIGHT;
    if (f >= 1 || flightAnim.skip) land(flightAnim);
    else range.flight(1 - (1 - f) ** 1.3, flightAnim.from, flightAnim.to);
  }
  requestAnimationFrame(frame);
}

function gauge(f, h) {
  const g = $('gauge');
  g.style.setProperty('--draw', String(f));
  g.style.setProperty('--hold', String(Math.min(1, h / MAX_HOLD)));
  g.dataset.state = f < 1 ? (f > 0 ? 'drawing' : 'idle') : h > MAX_HOLD * 0.55 ? 'shaking' : 'full';
  $('gauge-label').textContent = f === 0 ? (touch ? 'Press and hold to draw' : 'Hold Space or the mouse to draw')
    : f < 1 ? 'Drawing…' : h > MAX_HOLD * 0.55 ? 'Your arm is shaking: loose!' : 'Full draw: let go to loose';
}

// --- Input --------------------------------------------------------------------------------------------
// Press anywhere on the picture to draw, drag to aim, let go to loose. Dragging inside the mark's
// close-up only aims. Keys: Space draws and looses, arrows aim, G casts up grass.
let drag = null;
const metresPerPx = () => 1140 / $('aim-view').getBoundingClientRect().width / PX_PER_M;
stage.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button, a, .overlay, .card')) return;
  if (phase !== 'ready' && phase !== 'drawing') { if (flightAnim) flightAnim.skip = true; return; }
  stage.setPointerCapture?.(e.pointerId);
  const inSight = !!e.target.closest('#aim');
  drag = { x: e.clientX, y: e.clientY, aim: { ...aim }, sight: inSight, id: e.pointerId };
  if (!inSight) startDraw();
  e.preventDefault();
});
stage.addEventListener('pointermove', (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const k = metresPerPx() * (drag.sight ? 1 : 0.6);
  aim.x = Math.max(-2.6, Math.min(2.6, drag.aim.x + (e.clientX - drag.x) * k));
  aim.y = Math.max(-0.6, Math.min(2.6, drag.aim.y - (e.clientY - drag.y) * k));
});
for (const ev of ['pointerup', 'pointercancel']) stage.addEventListener(ev, (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const wasSight = drag.sight; drag = null;
  if (!wasSight) release();
});
addEventListener('keydown', (e) => {
  if (e.target.closest?.('input, textarea')) return;
  if (e.code === 'Space' && (phase === 'look' || phase === 'end') && e.target.closest?.('button')) return; // Space presses Next
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) { if (phase === 'ready') startDraw(); else if (flightAnim) flightAnim.skip = true; } return; }
  if (e.key.startsWith('Arrow') && (phase === 'ready' || phase === 'drawing')) { e.preventDefault(); keys.add(e.key); }
  if ((e.key === 'g' || e.key === 'G') && phase === 'ready') cast();
});
addEventListener('keyup', (e) => {
  keys.delete(e.key);
  if (e.code === 'Space' && phase === 'drawing') { e.preventDefault(); release(); }
});
addEventListener('blur', () => { keys.clear(); if (phase === 'drawing') release(); });

function cast() { if (phase === 'ready' || phase === 'drawing') range.castGrass(); }
$('cast').addEventListener('click', cast);
$('next').addEventListener('click', next);
$('ready').addEventListener('click', () => { hide('brief'); show('hint'); startMatch(0); stage.scrollIntoView({ block: 'center', behavior: 'smooth' }); });
$('again').addEventListener('click', () => { hide('end-card'); afterEnd(); });

wind = newWind();
range.archer('brace');
plan();
showView('range');

// Browser QA only (?qa): lets a test bot read the wind and aim, so it can play a whole day.
if (new URLSearchParams(location.search).has('qa')) {
  window.__butts = {
    state: () => ({ phase, rivalIx, endNo, tally: { ...tally }, wind: windAt(wind, clock) }),
    aimAt: (x, y) => { aim = { x, y }; },
    pose: (fig, state) => { range.figure(fig); range.archer(state, { x: 0, y: 0 }); },
  };
}
requestAnimationFrame(frame);
