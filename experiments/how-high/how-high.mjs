import { launchAudio } from './sound.mjs';
import { simulate, delayVerdict, impulse, FT } from './model.mjs';
import { startWindGame } from './wind-game.mjs';
import { el, rocket, exhaust, skyline } from './art.mjs';

const MPH = 2.236936;
const ALL_ENGINES = ['A8-3', 'A8-5', 'B6-2', 'B6-4', 'B6-6', 'C6-5', 'C6-7'];
const SCALES = [200, 300, 400, 600, 800, 1000, 1200, 1600, 2000];
const GROUND = 780, TOP = 40, ROCKET_X = 300;
const LETTER = { A: 'up to 2.5', B: 'up to 5', C: 'up to 10' };

const $ = (id) => document.getElementById(id);
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

let data, kit, engine, playing = null;
const flights = [];

function motorFor(code) { return data.motors[code.split('-')[0]]; }
function fly(k, code) {
  return simulate({ kit: k, motor: motorFor(code), delayS: Number(code.split('-')[1]) });
}

/* ---------- pickers ---------- */
function renderKits() {
  const box = $('kits');
  box.replaceChildren();
  for (const k of data.kits) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'kit';
    b.setAttribute('aria-pressed', String(k === kit));
    const svg = el('svg', { viewBox: '-30 -100 60 104', 'aria-hidden': 'true', class: 'kit-art' });
    rocket(k, svg, 'kit-' + slug(k.name));
    const text = document.createElement('span');
    text.className = 'kit-text';
    text.innerHTML = `<b>${k.name}</b><span>${(k.massKg / 0.028349523125).toFixed(1)} oz · ${(k.diameterM / 0.0254).toFixed(2)} in wide · ${k.lengthIn} in long</span><span class="maker-line">Estes: up to ${fmt(k.projectedFt)} ft</span>`;
    b.append(svg, text);
    b.addEventListener('click', () => { kit = k; if (!k.engines.includes(engine)) engine = k.engines.at(-1); sync(); });
    box.append(b);
  }
}

function renderEngines() {
  const box = $('engines');
  box.replaceChildren();
  for (const code of ALL_ENGINES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `engine letter-${code[0]}`;
    b.textContent = code;
    const ok = kit.engines.includes(code);
    b.disabled = !ok;
    b.setAttribute('aria-pressed', String(code === engine));
    if (!ok) b.title = `Not on Estes's list for the ${kit.name}`;
    b.addEventListener('click', () => { engine = code; sync(); });
    box.append(b);
  }
  const off = ALL_ENGINES.filter((c) => !kit.engines.includes(c));
  $('engine-hint').textContent = off.length
    ? `Greyed out: not on Estes's recommended list for the ${kit.name}.`
    : `All of these are on Estes's recommended list for the ${kit.name}.`;
}

function renderCode() {
  const [, letter, thrust, delay] = engine.match(/^([ABC])(\d+)-(\d+)$/);
  const m = motorFor(engine);
  $('c-letter').textContent = letter;
  $('c-thrust').textContent = thrust;
  $('c-delay').textContent = delay;
  $('c-letter-text').textContent = `Total push, the class. ${letter === 'A' ? 'An' : 'A'} ${letter} engine has ${LETTER[letter]} newton-seconds; each letter doubles the one before. The ${m.name} is listed at ${m.impulseNs} N·s; the test-stand curve we fly adds up to ${impulse(m.samples).toFixed(2)}.`;
  $('c-thrust-text').textContent = `The label's average push, in newtons: ${thrust}. On the test stand this one averaged ${m.avgThrustN.toFixed(1)} N over a ${m.burnS} s burn.`;
  $('c-delay-text').textContent = `Seconds of coasting after the engine burns out, before the charge pops the ${kit.recovery} out: ${delay}.`;
  renderCurves();
}

function renderCurves() {
  const svg = $('curves');
  svg.querySelectorAll(':scope > :not(title)').forEach((n) => n.remove());
  const x0 = 34, y0 = 150, w = 310, h = 130, tMax = 2, fMax = 15;
  const X = (t) => x0 + t / tMax * w, Y = (f) => y0 - f / fMax * h;
  const axes = el('g', { class: 'axes' }, svg);
  el('path', { d: `M${x0} ${Y(fMax)} V${y0} H${x0 + w}` }, axes);
  for (const f of [5, 10, 15]) { el('text', { x: x0 - 6, y: Y(f) + 4, 'text-anchor': 'end' }, axes).textContent = f; }
  for (const t of [0.5, 1, 1.5, 2]) { el('text', { x: X(t), y: y0 + 16, 'text-anchor': 'middle' }, axes).textContent = `${t} s`; }
  el('text', { x: x0 - 6, y: Y(fMax) - 8, 'text-anchor': 'start' }, axes).textContent = 'newtons';
  const current = engine.split('-')[0];
  for (const [name, m] of Object.entries(data.motors)) {
    const pts = [[0, 0], ...m.samples.map((s) => [s.time, s.thrust])];
    const g = el('g', { class: `curve letter-${name[0]}${name === current ? ' on' : ''}` }, svg);
    el('path', { d: 'M' + pts.map(([t, f]) => `${X(t).toFixed(1)} ${Y(f).toFixed(1)}`).join(' L') }, g);
    const [lt] = pts[pts.length - 1];
    el('text', { x: X(lt) + 4, y: Y(1.2) }, g).textContent = name;
  }
}

/* ---------- the sky ---------- */
const sky = { scale: 400, layers: null };

function drawSky(maxFt, landmarks) {
  const svg = $('sky');
  svg.querySelectorAll(':scope > :not(title)').forEach((n) => n.remove());
  sky.scale = maxFt;
  const k = (GROUND - TOP) / maxFt;

  skyline(svg, landmarks, maxFt, GROUND, k);
  // height ticks on the right edge
  const ticks = el('g', { class: 'ticks' }, svg);
  const step = maxFt / 4;
  for (let f = step; f <= maxFt + 0.1; f += step) {
    const y = GROUND - f * k;
    el('path', { d: `M404 ${y} H420` }, ticks);
    el('text', { x: 400, y: y + 4, 'text-anchor': 'end' }, ticks).textContent = `${fmt(f)} ft`;
  }
  // landmarks, with labels nudged apart so they never overlap
  const marks = el('g', { class: 'marks' }, svg);
  let lastY = Infinity;
  for (const lm of landmarks.filter((l) => l.ft <= maxFt)) {
    const y = GROUND - lm.ft * k;
    const ly = Math.min(y, lastY - 18);
    lastY = ly;
    el('path', { d: `M8 ${y} H${ROCKET_X - 22}` }, marks);
    el('text', { x: 10, y: ly - 4 }, marks).textContent = `${lm.label} · ${fmt(lm.ft)} ft`;
  }
  el('ellipse', { cx: ROCKET_X + 22, cy: GROUND + 4, rx: 42, ry: 4, fill: '#17291680' }, svg);
  el('path', { d: 'M278 780 h44 l6 5 h-56 Z', fill: '#33404a', stroke: '#f7e3ad' }, svg);
  el('path', { class: 'pad', d: `M${ROCKET_X - 16} ${GROUND} h32 M${ROCKET_X} ${GROUND} v-70` }, svg);
  const flight = el('g', {}, svg);
  const trail = el('path', { class: 'trail', d: '' }, flight);
  const plume = exhaust(flight, 'main');
  const marker = el('g', { class: 'events' }, flight);
  const body = el('g', {}, flight);
  const r = rocket(kit, body, 'main');
  const chute = el('g', { class: 'chute', visibility: 'hidden' }, svg);
  if (kit.recovery === 'parachute') {
    el('path', { d: 'M-22 -38 Q0 -66 22 -38 Z' }, chute);
    el('path', { class: 'lines', d: 'M-22 -38 L0 0 M22 -38 L0 0 M0 -38 L0 0' }, chute);
  } else {
    el('path', { class: 'streamer', d: 'M0 0 C 6 -14 -6 -26 4 -44 C 10 -54 2 -62 6 -70' }, chute);
  }
  sky.layers = { k, trail, marker, body, plume, chute, rocketLen: r.len };
  place(0);
}

function yOf(ft) { return GROUND - ft * sky.layers.k; }

function place(hM) {
  const { body } = sky.layers;
  body.setAttribute('transform', `translate(${ROCKET_X} ${yOf(hM / FT)})`);
}

function pickScale(peakFt) {
  return SCALES.find((s) => s >= peakFt * 1.12) ?? SCALES.at(-1);
}

/* ---------- flight ---------- */
function launch() {
  if (playing) cancelAnimationFrame(playing.raf);
  const r = fly(kit, engine);
  const peakFt = r.apogeeM / FT;
  drawSky(pickScale(peakFt), data.landmarks);
  $('readout').hidden = true;
  const instant = reduced || $('instant').checked;
  const audio = launchAudio(motorFor(engine), 1, instant);
  const box = $('sky').getBoundingClientRect();
  if (box.top < 0 || box.bottom > innerHeight) {
    scrollTo({ top: scrollY + box.top - 10, behavior: reduced ? 'auto' : 'smooth' });
  }
  const { trail, marker, chute } = sky.layers;
  const last = r.track.at(-1);
  const ejectFt = r.ejectAltM / FT;
  let popped = false;

  const pop = () => {
    popped = true;
    audio.recover(kit.recovery);
    const y = yOf(ejectFt);
    el('circle', { class: 'burst', cx: ROCKET_X, cy: y - sky.layers.rocketLen, r: 9 }, marker);
    // Keep the event clear of the landmark names even at compact scales.
    const baselines = [...$('sky').querySelectorAll('.marks text')].map(node => Number(node.getAttribute('y')));
    let labelY = Math.max(18, y - sky.layers.rocketLen + 4);
    while (baselines.some(b => Math.abs(b - labelY) < 19)) labelY += 19;
    el('text', { class: 'burst-label', x: ROCKET_X - 20, 'text-anchor': 'end', y: labelY }, marker).textContent = `${kit.recovery} out`;
  };
  const trailTo = (hFt) => trail.setAttribute('d', `M${ROCKET_X} ${GROUND} V${yOf(hFt)}`);
  const finish = () => {
    if (!popped) pop();
    trailTo(peakFt);
    place(0);
    chute.setAttribute('visibility', 'hidden');
    audio.land();
    playing = null;
    showResult(r);
  };

  if (instant) {
    trailTo(peakFt);
    place(r.apogeeM);
    pop();
    setCaption(`Top of the flight: ${fmt(peakFt)} ft.`);
    showResult(r);
    return;
  }

  const start = performance.now();
  const descentS = 2.5;
  const step = (now) => {
    const t = Math.max(0, (now - start) / 1000);
    sky.layers.plume(t, r.burnoutT, time => {
      const sample = r.track[Math.min(r.track.length-1, Math.floor(time / .02))];
      return [ROCKET_X, yOf(sample.h / FT)];
    });
    if (t <= last.t) {
      const i = Math.min(r.track.length - 1, Math.floor(t / 0.02));
      const p = r.track[i];
      place(p.h);
      trailTo(Math.max(p.h, 0) / FT);
      if (!popped && t >= r.ejectT) pop();
      const dir = p.v >= 0 ? 'climbing' : 'falling';
      setCaption(t < r.burnoutT ? `Engine burning · ${fmt(p.h / FT)} ft · ${fmt(p.v * MPH)} mph`
        : `${fmt(p.h / FT)} ft · ${dir} at ${fmt(Math.abs(p.v) * MPH)} mph`);
    } else if (t <= last.t + descentS) {
      if (!popped) pop();
      const u = (t - last.t) / descentS;
      const h = last.h * (1 - u);
      place(h);
      chute.setAttribute('visibility', 'visible');
      chute.setAttribute('transform', `translate(${ROCKET_X} ${yOf(h / FT) - sky.layers.rocketLen})`);
      setCaption(`Coming down under the ${kit.recovery} (drawn, not worked out)`);
    } else {
      setCaption(`Landed. Top of the flight: ${fmt(peakFt)} ft.`);
      finish();
      return;
    }
    playing.raf = requestAnimationFrame(step);
  };
  playing = { audio, raf: requestAnimationFrame(step) };
}

function setCaption(text) { $('sky-caption').textContent = text; }

function compare(peakFt) {
  const below = data.landmarks.filter((l) => l.ft <= peakFt).at(-1);
  const above = data.landmarks.find((l) => l.ft > peakFt);
  if (below && above) return `Higher than ${ref(below.label)} (${fmt(below.ft)} ft), lower than ${ref(above.label)} (${fmt(above.ft)} ft).`;
  if (above) return `Not as high as ${ref(above.label)} (${fmt(above.ft)} ft).`;
  return `Higher than ${ref(below.label)} (${fmt(below.ft)} ft).`;
}
const ref = (s) => s.startsWith('Hyperion') ? s : `the ${s}`;

function betterDelay(r) {
  const letter = engine.split('-')[0];
  const options = kit.engines.filter((c) => c.startsWith(letter) && c !== engine);
  let best = null;
  for (const c of options) {
    const d = Math.abs(Number(c.split('-')[1]) - r.bestDelayS);
    if (d < Math.abs(Number(engine.split('-')[1]) - r.bestDelayS) && (!best || d < best.d)) best = { c, d };
  }
  return best?.c;
}

function showResult(r) {
  const peakFt = r.apogeeM / FT;
  $('readout').hidden = false;
  $('r-peak').textContent = fmt(peakFt);
  $('r-peak-sub').textContent = `${fmt(r.apogeeM)} m. ${compare(peakFt)}`;
  $('r-speed').textContent = `${fmt(r.maxV * MPH)} mph`;
  $('r-burn').textContent = `${r.burnoutT.toFixed(2)} s`;
  $('r-top').textContent = `${r.apogeeT.toFixed(1)} s`;
  const v = delayVerdict(r);
  const gap = Math.abs(r.lateS).toFixed(1);
  const what = kit.recovery;
  const alt = betterDelay(r);
  const tip = alt ? ` The ${alt} would fit better.` : '';
  const text = {
    good: `On time: the ${what} comes out ${gap} s ${r.lateS < 0 ? 'before' : 'after'} the top, while the rocket is moving at ${fmt(Math.abs(r.ejectV) * MPH)} mph (with our drag guess).`,
    early: `Early: the ${what} comes out ${gap} s before the top, while the rocket is still climbing at ${fmt(r.ejectV * MPH)} mph (with our drag guess).${tip}`,
    late: `Late: the ${what} comes out ${gap} s after the top, when the rocket is already falling at ${fmt(Math.abs(r.ejectV) * MPH)} mph, ${fmt((r.apogeeM - r.ejectAltM) / FT)} ft below its peak (with our drag guess).${tip}`,
  }[v];
  const verdict = $('r-verdict');
  verdict.className = `verdict ${v}`;
  verdict.textContent = text;
  const biggest = kit.engines.at(-1).startsWith('C6') ? kit.engines.find((c) => c.startsWith('C6')) : kit.engines.at(-1);
  const top = fly(kit, biggest);
  $('r-maker').textContent = `Estes projects the ${kit.name} can reach ${fmt(kit.projectedFt)} ft. On a ${biggest.split('-')[0]}, the biggest engine it takes, this model says ${fmt(top.apogeeM / FT)} ft.`;
  flights.unshift({ kit: kit.name, engine, peakFt, verdict: v });
  renderLog();
}

function renderLog() {
  $('log-wrap').hidden = flights.length === 0;
  const max = Math.max(...flights.map((f) => f.peakFt), 1);
  $('log').replaceChildren(...flights.slice(0, 12).map((f) => {
    const li = document.createElement('li');
    li.innerHTML = `<span class="who">${f.kit} · ${f.engine}</span><span class="bar"><i style="width:${(f.peakFt / max * 100).toFixed(1)}%"></i></span><span class="ft">${fmt(f.peakFt)} ft</span><span class="v ${f.verdict}">${{ good: 'on time', early: 'early', late: 'late' }[f.verdict]}</span>`;
    return li;
  }));
}

function renderSources() {
  const items = data.sources.map((s) => `<li><a href="${s.url}">${new URL(s.url).hostname.replace(/^www\./, '')}</a>: ${s.claim}</li>`);
  for (const m of Object.values(data.motors)) {
    items.push(`<li><a href="${m.url}">thrustcurve.org</a>: Estes ${m.name} thrust curve (${m.curveSource === 'cert' ? 'certification test' : 'user-submitted'} data); ${m.impulseNs} N·s total impulse, ${m.avgThrustN} N average, ${m.burnS} s burn, ${(m.totalMassKg * 1000).toFixed(1)} g engine with ${(m.propMassKg * 1000).toFixed(1)} g of propellant.</li>`);
  }
  $('sources').innerHTML = items.join('');
}

/* ---------- state ---------- */
function sync() {
  playing?.audio.stop();
  renderKits();
  renderEngines();
  renderCode();
  history.replaceState(null, '', `#${slug(kit.name)}/${engine}`);
  if (playing) { cancelAnimationFrame(playing.raf); playing = null; }
  const r = fly(kit, engine);
  drawSky(pickScale(r.apogeeM / FT), data.landmarks);
  setCaption(`${kit.name} on a ${engine}, ready on the pad.`);
  $('readout').hidden = true;
}

function fromHash() {
  const [k, e] = decodeURIComponent(location.hash.slice(1)).split('/');
  kit = data.kits.find((x) => slug(x.name) === k) ?? data.kits.find((x) => x.name === 'Alpha III');
  engine = kit.engines.includes(e) ? e : (kit.engines.includes('B6-4') ? 'B6-4' : kit.engines[0]);
}

async function main() {
  data = await (await fetch('data/flight.json')).json();
  fromHash();
  renderSources();
  sync();
  $('launch').addEventListener('click', launch);
  $('clear').addEventListener('click', () => { flights.length = 0; renderLog(); });
  startWindGame(data);
}

main().catch((error) => { setCaption(`Couldn't load the flight data (${error.message}).`); });
