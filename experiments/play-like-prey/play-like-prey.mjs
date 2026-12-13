import { COATS, DT, ROOM, ROUND_S, RULES, TOY_EDGE_M, TOYS, fill, holdsToy, newCat, step, summary, switchToy } from './cat.mjs';

const $ = id => document.getElementById(id);
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
};
const [page, meta] = await Promise.all(['data/page.json', 'art/meta.json'].map(u => fetch(u).then(r => r.json())));
const sourceIndex = Object.fromEntries(page.sources.map((s, i) => [s.id, i + 1]));
const STORE = 'zpl-play-like-prey-v1';
const COAT_NAMES = { tabby: 'Tabby', tuxedo: 'Tuxedo', ragdoll: 'Ragdoll' };
const PHASE_TEXT = {
  watch: 'Watching', alert: 'Watching closely', stalk: 'Stalking', chase: 'Chasing!', wiggle: 'Bottom wiggle… ready',
  pounce: 'Pounce!', catch: 'Caught it!', bored: 'Bored', frustrated: 'Frustrated: no catch',
};
const RULE_TEXT = {
  startInterest: 'Interest at the start',
  fade: 'Interest fades on its own',
  dashGain: 'A dash away, ending in reach',
  reflexBoost: 'A still toy that suddenly moves',
  towardShare: 'A dash toward the cat',
  dashMinM: 'What counts as a dash',
  stopS: 'What counts as a stop',
  dashEveryS: 'Dashes counted at most once a second',
  watchGain: 'A moving toy holds attention',
  steadyLoss: 'A toy that never stops',
  stillLoss: 'A toy left still',
  stillSpeed: 'What counts as still',
  forgetS: 'A toy that stays still stops being prey',
  jumpM: 'A jump is not a dash',
  pounceGain: 'Each pounce',
  catchGain: 'Each catch',
  catchChance: 'Chance a landed pounce catches',
  missFrustration: 'Frustration after each miss',
  outOfReachFrustration: 'A toy kept out of reach',
  frustrationDrag: 'Frustration pulls interest down',
  missesToFrustrated: 'Giving up for a moment',
  frustrationFade: 'Frustration wears off',
  habituationS: 'Getting used to the same toy',
  noveltyBoost: 'Switching to a fresher toy',
  ribbonAppeal: 'The ribbon',
  reachM: 'How high a pounce reaches',
  stalkAt: 'Interest needed to stalk',
  boredBelow: 'Interest below which it lies down',
  approach: 'Stalking speed',
  chaseAt: 'When it chases',
  chaseSpeed: 'Chasing speed',
  wiggleRange: 'Close enough to wiggle',
  minWiggleS: 'The shortest wiggle',
  pounceS: 'How long a pounce takes',
  catchHoldS: 'Holding a caught toy',
  pauseToPounce: 'The pause that sets off a pounce',
  closePounceM: 'Too close to wait',
  wiggleLimit: 'It will not wiggle forever',
  landM: 'How close a pounce must land',
};
const params = new URLSearchParams(location.search);
const SEED = Number(params.get('seed')) || null; // replay the same round (used by QA)
const PERF = params.has('perf'); // time each draw (used by QA)
window.__drawMs = [];
const swing = { x: null, y: null, vx: 0, vy: 0 }; // the drawn toy: a damped spring hanging from the hand
const look = { last: null, stepPhase: 0, prevPhase: null, landedAt: -1e9 };
const TOY_HEIGHT_M = { wand: 0.42, mouse: 0.16, ribbon: 0.34 }; // drawn sizes; a toy mouse is about mouse-sized
const SPRING_W = 16, SPRING_Z = 0.32; // rad/s and damping ratio: swings a few times, settles in about half a second
const CAT_M = 1.7; // a pose canvas is this many metres wide, so a crouched cat is about 0.8 m nose to tail-tip (ours)

const saved = (() => { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } })();
const state = {
  coat: COATS.includes(saved.coat) ? saved.coat : 'tabby',
  toy: 'wand',
  cat: null, running: false, frame: 0, last: 0, acc: 0,
  pointer: { x: 2.4, y: 0.25 }, keys: new Set(),
};
const save = () => { try { localStorage.setItem(STORE, JSON.stringify({ coat: state.coat })); } catch { /* convenience only */ } };

const refs = (node, ids) => [...ids].sort((a, b) => sourceIndex[a] - sourceIndex[b]).forEach((id, i) => {
  const a = el('a', '', String(sourceIndex[id]));
  a.href = `#src-${id}`;
  node.append(i ? ', ' : '', a);
});
const refLabel = ids => el('span', 'refs', ids.length > 1 ? 'Sources ' : 'Source ');
// A narrow screen shows a shorter room, so the floor the cat can reach stays a good share of the play area.
const narrow = matchMedia('(max-width: 720px)'); // the same breakpoint the CSS uses for the stage shape
const roomW = () => (narrow.matches ? 3.5 : ROOM.w);

// ---------- choices ----------
function drawChoices() {
  $('coats').replaceChildren(...COATS.map(coat => {
    const b = el('button', 'choice');
    b.type = 'button';
    b.dataset.coat = coat;
    b.setAttribute('aria-pressed', String(coat === state.coat));
    const img = el('img');
    img.src = `art/${coat}-idle.webp`;
    img.alt = '';
    b.append(img, el('span', '', COAT_NAMES[coat]));
    return b;
  }));
  $('toys').replaceChildren(...Object.entries(TOYS).map(([id, toy], i) => {
    const b = el('button', 'choice');
    b.type = 'button';
    b.dataset.toy = id;
    b.setAttribute('aria-pressed', String(id === state.toy));
    const img = el('img');
    img.src = `art/toy-${id}.webp`;
    img.alt = '';
    b.append(img, el('span', '', toy.name));
    b.title = `${toy.name} (key ${i + 1})`;
    b.setAttribute('aria-label', toy.name);
    return b;
  }));
}

// ---------- the room ----------
const stage = $('stage');
const px = () => stage.clientWidth / (state.cat?.roomW ?? roomW()); // pixels per metre
const floorY = () => stage.clientHeight - 18;

function toWorld(clientX, clientY) {
  const r = stage.getBoundingClientRect();
  return { x: (clientX - r.left) / px(), y: Math.min(ROOM.h, Math.max(0, (floorY() - (clientY - r.top)) / px())) };
}

function pose(cat) {
  if (cat.phase === 'watch') return cat.interest > 0.5 ? 'alert' : 'idle';
  if (cat.phase === 'chase') return 'run';
  if (cat.phase === 'catch' && state.toy !== 'mouse') return `catch-${state.toy}`;
  return cat.phase;
}

const SAY = { catch: 'The cat caught the toy.', frustrated: 'The cat is frustrated: three misses in a row.', bored: 'The cat has lost interest and lies down.', chase: 'The cat is chasing.' };
function announce(cat) { // a quiet status line for screen readers: only the moments that matter
  if (!state.running || cat.phase === state.lastSaid) return;
  state.lastSaid = cat.phase;
  if (SAY[cat.phase]) $('sr-status').textContent = SAY[cat.phase];
}

function draw() {
  const t0 = PERF ? performance.now() : 0;
  const cat = state.cat ?? newCat({ coat: state.coat });
  const k = px();
  const p = pose(cat);
  const img = $('cat');
  const src = `art/${state.coat}-${p}.webp`;
  if (!img.src.endsWith(src)) img.src = src;
  const box = meta.poses[state.coat][p]; // subject bounds as fractions of the canvas
  const w = CAT_M * k, h = w * meta.canvas[1] / meta.canvas[0];
  const centre = (box[0] + box[2]) / 2;
  const left = cat.x * k - centre * w;
  const top = floorY() - box[3] * h;
  img.style.width = `${w}px`;
  const now = performance.now();
  const dtv = look.last === null ? 0 : Math.min(0.05, (now - look.last) / 1000);
  look.last = now;
  // How the cat moves within a pose is drawn here; what it does comes from the model, which this never changes.
  const m = catMotion(cat, k, now, dtv);
  img.style.transform = `translate(${left + m.dx}px, ${top + m.dy}px) rotate(${m.rot * cat.facing}deg) scale(${cat.facing * m.sx}, ${m.sy})`;
  img.style.transformOrigin = `${centre * 100}% ${box[3] * 100}%`; // around the feet, so a squash stays on the floor
  // toy: in the cat's paws after a catch, otherwise on its string at the pointer
  const toy = $('toy');
  const held = state.cat && holdsToy(cat);
  const room = state.cat?.roomW ?? roomW();
  const tx = held ? cat.x + 0.35 * cat.facing : Math.min(room - TOY_EDGE_M, Math.max(TOY_EDGE_M, state.pointer.x)); // where the model has it
  const ty = held ? 0.05 : state.pointer.y;
  // The toy hangs on a damped spring from the hand, so it swings and settles. Drawing only: the model follows the hand.
  {
    if (held || swing.x === null) Object.assign(swing, { x: tx, y: ty, vx: 0, vy: 0 });
    else for (let s = 0; s < 4; s++) { // four small sub-steps keep the spring stable on slow frames
      const h = dtv / 4;
      swing.vx += (SPRING_W ** 2 * (tx - swing.x) - 2 * SPRING_Z * SPRING_W * swing.vx) * h;
      swing.vy += (SPRING_W ** 2 * (ty - swing.y) - 2 * SPRING_Z * SPRING_W * swing.vy) * h;
      swing.x += swing.vx * h; swing.y += swing.vy * h;
      if (swing.y < 0) { swing.y = 0; swing.vy *= -0.3; } // the floor
    }
  }
  const toyPx = { x: swing.x * k, y: floorY() - swing.y * k };
  const handX = tx * k; // the string hangs from the hand
  const [natW, natH] = meta.toys[state.toy];
  const th = Math.max(36, TOY_HEIGHT_M[state.toy] * k); // drawn height; width keeps the picture's shape
  const tw = th * natW / natH;
  const toySrc = `art/toy-${state.toy}.webp`;
  if (!toy.src.endsWith(toySrc)) toy.src = toySrc;
  toy.style.width = `${tw}px`;
  const toyTop = toyPx.y - th * 0.45; // the toy's middle is where the model has it
  toy.style.transform = `translate(${toyPx.x - tw / 2}px, ${toyTop}px)`;
  toy.style.opacity = held ? '0' : '1';
  const line = $('string-line');
  line.setAttribute('x1', handX); line.setAttribute('y1', 0);
  line.setAttribute('x2', toyPx.x); line.setAttribute('y2', toyTop + th * 0.04); // to the toy's tie
  $('string').style.opacity = held ? '0' : '1';
  // meter and labels
  const pct = Math.round(cat.interest * 100);
  $('meter-fill').style.width = `${pct}%`;
  $('meter-num').textContent = pct;
  $('meter').setAttribute('aria-valuenow', pct);
  $('meter').dataset.level = pct > 60 ? 'high' : pct > 25 ? 'mid' : 'low';
  announce(cat);
  const text = state.running ? PHASE_TEXT[cat.phase === 'watch' ? (p === 'alert' ? 'alert' : 'watch') : cat.phase] : '';
  if ($('phase').textContent !== text) $('phase').textContent = text;
  $('clock').textContent = state.running ? String(Math.ceil(ROUND_S - cat.t)) : String(ROUND_S);
  if (PERF) window.__drawMs.push(performance.now() - t0);
}

/** How the cat moves within a pose. Purely visual: reads the model, never changes it. */
function catMotion(cat, k, now, dtv) {
  const m = { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1 };
  const t = now / 1000;
  if (look.prevPhase === 'pounce' && cat.phase !== 'pounce') look.landedAt = now;
  look.prevPhase = cat.phase;
  switch (cat.phase) {
    case 'pounce': { // a leap: up and over, nose up then down
      const f = Math.min(1, cat.phaseT / RULES.pounceS.value);
      m.dy = -0.35 * k * 4 * f * (1 - f);
      m.rot = -12 * (1 - 2 * f);
      break;
    }
    case 'wiggle': // the hip shake before the pounce
      m.dx = Math.sin(t * 2 * Math.PI * 7) * 0.012 * k;
      m.rot = Math.sin(t * 2 * Math.PI * 7) * 1.2;
      break;
    case 'stalk':
    case 'chase': { // a step bob that keeps time with the cat's speed
      look.stepPhase += (cat.speed * dtv * Math.PI) / (cat.phase === 'chase' ? 0.5 : 0.3);
      m.dy = -Math.abs(Math.sin(look.stepPhase)) * (cat.phase === 'chase' ? 0.03 : 0.01) * k;
      break;
    }
    default: // breathing
      m.sy = 1 + 0.012 * Math.sin((t * 2 * Math.PI) / 2.6);
  }
  const since = now - look.landedAt;
  if (since < 180) { const q = 0.1 * (1 - since / 180); m.sy *= 1 - q; m.sx = 1 + q * 0.6; } // landing squash
  return m;
}

// ---------- the round ----------
function keyMove(dt) {
  if (!state.keys.size) return;
  const v = (state.keys.has('Shift') ? 3 : 1.2) * dt;
  const p = state.pointer;
  if (state.keys.has('ArrowLeft')) p.x -= v;
  if (state.keys.has('ArrowRight')) p.x += v;
  if (state.keys.has('ArrowUp')) p.y += v;
  if (state.keys.has('ArrowDown')) p.y -= v;
  p.x = Math.min(state.cat?.roomW ?? ROOM.w, Math.max(0, p.x));
  p.y = Math.min(ROOM.h, Math.max(0, p.y));
}

function tick(now) {
  const elapsed = Math.min(0.1, (now - state.last) / 1000);
  state.last = now;
  state.acc += elapsed;
  // Spread this frame's pointer movement over the steps it covers, so a slow screen sees the same motion as a fast one.
  const steps = Math.floor(state.acc / DT);
  const from = state.lastPointer ?? state.pointer;
  for (let i = 1; i <= steps && state.cat.t < ROUND_S; i++) {
    keyMove(DT);
    const f = i / steps;
    step(state.cat, { x: from.x + (state.pointer.x - from.x) * f, y: from.y + (state.pointer.y - from.y) * f });
  }
  state.acc -= steps * DT;
  if (steps) state.lastPointer = { ...state.pointer };
  draw();
  if (state.cat.t >= ROUND_S) { finish(); return; }
  state.frame = requestAnimationFrame(tick);
}

function start() {
  cancelAnimationFrame(state.frame);
  state.cat = newCat({ seed: SEED ?? (Date.now() & 0xffff) + 1, coat: state.coat, roomW: roomW() });
  state.lastPointer = null;
  state.cat.toy = state.toy;
  state.running = true;
  state.last = performance.now();
  state.acc = 0;
  $('end').hidden = true;
  $('start').innerHTML = '<span aria-hidden="true">■</span> Stop';
  stage.focus({ preventScroll: true });
  const r = $('meter').closest('.stage-wrap').getBoundingClientRect();
  if (r.top < 0 || r.bottom > innerHeight) $('meter').closest('.stage-wrap').scrollIntoView({ block: 'start', behavior: 'auto' });
  state.frame = requestAnimationFrame(tick);
}

function stop() {
  cancelAnimationFrame(state.frame);
  state.running = false;
  $('start').innerHTML = '<span aria-hidden="true">▶</span> Start a round';
  draw();
}

function finish() {
  stop();
  draw();
  const s = summary(state.cat);
  $('e-toys').textContent = s.toysUsed;
  $('e-pounces').textContent = s.pounces;
  $('e-catches').textContent = s.catches;
  const item = r => {
    const line = page.endCard[r.key];
    const li = el('li', '', fill(line.text, r) + ' ');
    if (line.sources.length) { const s = refLabel(line.sources); refs(s, line.sources); li.append(s); }
    return li;
  };
  $('e-raised').replaceChildren(...(s.raised.length ? s.raised.map(item) : [el('li', 'none', 'Nothing this round. Try moving the toy away from the cat, then stopping.')]));
  $('e-bored').replaceChildren(...(s.bored.length ? s.bored.map(item) : [el('li', 'none', 'Nothing stood out. Nicely done.')]));
  $('end').hidden = false;
  $('end-title').focus({ preventScroll: true });
  $('end').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
}

function chooseToy(id) {
  if (!TOYS[id]) return;
  state.toy = id;
  if (state.cat) switchToy(state.cat, id);
  for (const b of $('toys').children) b.setAttribute('aria-pressed', String(b.dataset.toy === id));
  if (state.running) stage.focus({ preventScroll: true }); // keep the arrow keys working
  draw();
}

// ---------- static sections ----------
function drawFacts() {
  $('facts').replaceChildren(...page.facts.map(f => {
    const card = el('article', 'fact');
    card.append(el('h3', '', f.title));
    const p = el('p', '', f.text + ' ');
    const s = refLabel(f.sources);
    refs(s, f.sources);
    p.append(s);
    card.append(p);
    return card;
  }));
}

function drawRules() {
  $('rules').tBodies[0].replaceChildren(...Object.entries(RULES).map(([k, r]) => {
    const tr = el('tr');
    tr.append(el('td', '', RULE_TEXT[k]));
    const v = el('td', '', `${r.value} ${r.unit} `);
    v.append(el('span', 'ours', 'our choice'));
    const based = el('td');
    if (r.source) { based.append(`“${page.sources[sourceIndex[r.source] - 1].quote}” `); const s = refLabel([r.source]); refs(s, [r.source]); based.append(s); }
    else based.append(el('b', '', 'Our assumption'));
    tr.append(v, based);
    return tr;
  }));
}

function drawSources() {
  $('sources').replaceChildren(...page.sources.map(s => {
    const li = el('li');
    li.id = `src-${s.id}`;
    li.append(`“${s.quote}” `);
    const a = el('a', '', s.url.replace(/^https?:\/\//, '').slice(0, 70) + (s.url.length > 78 ? '…' : ''));
    a.href = s.url;
    a.rel = 'noopener';
    li.append(a);
    return li;
  }));
}

// ---------- input ----------
stage.addEventListener('pointermove', e => { state.pointer = toWorld(e.clientX, e.clientY); if (!state.running) draw(); });
stage.addEventListener('pointerdown', e => { state.pointer = toWorld(e.clientX, e.clientY); });
stage.addEventListener('keydown', e => {
  if (e.key.startsWith('Arrow') || e.key === 'Shift') { state.keys.add(e.key); if (e.key.startsWith('Arrow')) e.preventDefault(); }
  const n = Number(e.key);
  if (n >= 1 && n <= 3) chooseToy(Object.keys(TOYS)[n - 1]);
});
stage.addEventListener('keyup', e => state.keys.delete(e.key));
stage.addEventListener('blur', () => state.keys.clear());
$('coats').addEventListener('click', e => {
  const b = e.target.closest('.choice');
  if (!b) return;
  state.coat = b.dataset.coat;
  if (state.cat) state.cat.coat = state.coat;
  save();
  preload(state.coat);
  if (state.running) stage.focus({ preventScroll: true }); // keep the arrow keys working
  for (const c of $('coats').children) c.setAttribute('aria-pressed', String(c.dataset.coat === state.coat));
  draw();
});
$('toys').addEventListener('click', e => { const b = e.target.closest('.choice'); if (b) chooseToy(b.dataset.toy); });
$('start').addEventListener('click', () => { if (state.running) { stop(); state.cat = null; draw(); } else start(); });
$('again').addEventListener('click', start);
new ResizeObserver(() => draw()).observe(stage);

// preload the chosen cat's poses so pose swaps don't flash (other coats load when picked)
const preloaded = new Set();
function preload(coat) {
  if (preloaded.has(coat)) return;
  preloaded.add(coat);
  Object.keys(meta.poses[coat]).forEach((p, i) => setTimeout(() => { new Image().src = `art/${coat}-${p}.webp`; }, i * 40));
}
preload(state.coat);

drawChoices();
drawFacts();
drawRules();
drawSources();
draw();
