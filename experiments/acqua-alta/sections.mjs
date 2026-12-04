// Story sections below the lab, built from sourced claims (data/sources.json).
import { floodedShare, fmtLevel, fmtPct, interp } from './model.mjs';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hours = (iso, t0) => (Date.parse(iso + ':00Z') - t0) / 3600e3;
const firstStation = (o) => (o ? Object.entries(o)[0] : null);

// ---- nights -------------------------------------------------------------------------------------
function buildNights(S) {
  const out = [];
  const add = (cfg) => { if (cfg.inside?.length) out.push(cfg); };
  const c66 = S('curve-1966-11-04');
  add({
    id: '1966', label: '4 Nov 1966', peakId: 'peak-1966-11-04', curveId: 'curve-1966-11-04', measured: false,
    inside: c66?.series?.filter(([t]) => t >= '1966-11-03T18' && t <= '1966-11-05T05'),
    say: 'The flood that made the world look at Venice. No minute-by-minute record survives: the curve joins the day\'s recorded highs and lows with straight lines, so its shape between them is ours.',
  });
  const c19 = S('curve-2019-11-12-punta-salute'), o19 = firstStation(S('event-2019-11-12-sea-vs-city')?.series_outside);
  add({
    id: '2019', label: '12 Nov 2019', peakId: 'peak-2019-11-12', curveId: 'curve-2019-11-12-punta-salute', outsideId: 'event-2019-11-12-sea-vs-city', measured: true,
    inside: c19?.series, outside: o19?.[1], outsideName: o19?.[0],
    say: 'The second-highest tide on record, after 1966, less than a year before the MOSE gates first rose. Offshore, the platform peaked at +184 at 21:30; at 22:50 Punta della Salute peaked at +189, after rising 33 cm in under an hour.',
    cites: ['exceptional-tides-list', 'flood-2019-11-12-damage'],
  });
  const c20 = S('mose-2020-12-08'), o20 = firstStation(c20?.series_outside);
  add({
    id: '2020', label: '8 Dec 2020', peakId: 'mose-2020-12-08', curveId: 'mose-2020-12-08', measured: true,
    inside: c20?.series, outside: o20?.[1], outsideName: o20?.[0],
    say: 'The MOSE was working but stayed down: the forecast was under the threshold then in use, and the tide came in higher than forecast.',
    cites: ['mose-2020-12-08-not-raised-threshold', 'mose-threshold-130-interim'],
  });
  const c22 = S('mose-2022-11-22-inside'), o22 = firstStation(S('mose-2022-11-22-outside')?.series_outside);
  add({
    id: '2022', label: '22 Nov 2022', peakId: 'mose-2022-11-22-outside', curveId: 'mose-2022-11-22-inside', outsideId: 'mose-2022-11-22-outside', measured: true, mose: true,
    inside: c22?.series, outside: o22?.[1], outsideName: o22?.[0],
    say: 'The gates were up. Outside them the sea reached +173 at the offshore platform and over +200 against the barriers; inside, Punta della Salute stayed between +50 and +70.',
    cites: ['mose-2022-11-22-sea-levels', 'mose-2022-11-22-lagoon-level'],
  });
  return out;
}

function nightSvg(n, at) {
  const W = 760, H = 230, L = 40, R = 12, T = 14, B = 26;
  const t0 = Date.parse(n.inside[0][0] + ':00Z');
  const all = [...n.inside, ...(n.outside || [])];
  const tMax = Math.max(...all.map(([t]) => hours(t, t0)));
  const X = (h) => L + h / tMax * (W - L - R);
  const Y = (v) => T + (1 - (v + 20) / 240) * (H - T - B);
  const line = (s) => s.map(([t, v], i) => `${i ? 'L' : 'M'}${X(hours(t, t0)).toFixed(1)},${Y(v).toFixed(1)}`).join('');
  let grid = '';
  for (const v of [0, 80, 110, 140, 200]) grid += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#1f3448"/><text x="${L - 6}" y="${Y(v) + 3}" text-anchor="end">+${v}</text>`;
  for (let h = 0; h <= tMax; h += 6) grid += `<text x="${X(h)}" y="${H - 8}" text-anchor="middle">${h}h</text>`;
  const px = at == null ? null : X(at);
  return `<svg class="chart night-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Tide on ${esc(n.label)}">
    ${grid}
    ${n.outside ? `<path d="${line(n.outside)}" fill="none" stroke="#ff5a1f" stroke-width="1.4" stroke-dasharray="4 3"/>` : ''}
    <path d="${line(n.inside)}" fill="none" stroke="#3fc1d9" stroke-width="${n.measured ? 1.8 : 1.4}" ${n.measured ? '' : 'stroke-dasharray="2 3"'}/>
    ${n.measured ? '' : n.inside.map(([t, v]) => `<circle cx="${X(hours(t, t0))}" cy="${Y(v)}" r="2.6" fill="#3fc1d9"/>`).join('')}
    ${px != null ? `<line x1="${px}" x2="${px}" y1="${T}" y2="${H - B}" stroke="#dce8f0" stroke-width="1"/>` : ''}
    <text x="${W - R}" y="${T + 10}" text-anchor="end" style="fill:#3fc1d9">— Punta della Salute (the city)</text>
    ${n.outside ? `<text x="${W - R}" y="${T + 24}" text-anchor="end" style="fill:#ff5a1f">- - ${esc(n.outsideName)} (the sea)</text>` : ''}
  </svg>`;
}

// ---- small charts --------------------------------------------------------------------------------
function barChart(series, { W = 760, H = 180, label, highlight = () => false, fmtX = (x) => x, every = 10 }) {
  const L = 30, R = 8, T = 10, B = 22, max = Math.max(...series.map(([, v]) => v));
  const bw = (W - L - R) / series.length;
  const Y = (v) => T + (1 - v / max) * (H - T - B);
  let s = '';
  series.forEach(([x, v], i) => {
    s += `<rect x="${(L + i * bw + .5).toFixed(1)}" y="${Y(v).toFixed(1)}" width="${Math.max(1, bw - 1).toFixed(1)}" height="${(H - B - Y(v)).toFixed(1)}" fill="${highlight(x) ? '#ff5a1f' : '#4f8796'}"><title>${esc(fmtX(x))}: ${v}</title></rect>`;
    if (i % every === 0) s += `<text x="${L + i * bw + bw / 2}" y="${H - 7}" text-anchor="middle">${esc(fmtX(x))}</text>`;
  });
  for (const v of [0, Math.round(max / 2), max]) s += `<text x="${L - 5}" y="${Y(v) + 3}" text-anchor="end">${v}</text>`;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${s}</svg>`;
}

function lineChart(series, { W = 760, H = 170, label, yFmt = (v) => v, yTicks }) {
  const L = 34, R = 8, T = 10, B = 22;
  const xs = series.map(([x]) => x), ys = series.map(([, y]) => y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const X = (x) => L + (x - x0) / (x1 - x0) * (W - L - R), Y = (y) => T + (1 - (y - y0) / (y1 - y0)) * (H - T - B);
  const d = series.map(([x, y], i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join('');
  let s = `<path d="${d}" fill="none" stroke="#4f8796" stroke-width="1.4"/>`;
  for (let x = Math.ceil(x0 / 25) * 25; x <= x1; x += 25) s += `<text x="${X(x)}" y="${H - 7}" text-anchor="middle">${x}</text>`;
  for (const v of yTicks || [y0, y1]) s += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#d8d0bf"/><text x="${L - 5}" y="${Y(v) + 3}" text-anchor="end">${yFmt(v)}</text>`;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${s}</svg>`;
}

function dotChart(series, { W = 760, H = 170, label, x0, x1, y0 = 100, y1 = 200, mark = [] }) {
  const L = 34, R = 8, T = 10, B = 22;
  const X = (x) => L + (x - x0) / (x1 - x0) * (W - L - R), Y = (y) => T + (1 - (y - y0) / (y1 - y0)) * (H - T - B);
  let s = '';
  for (const v of [110, 140, 180]) s += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#d8d0bf"/><text x="${L - 5}" y="${Y(v) + 3}" text-anchor="end">+${v}</text>`;
  for (let x = Math.ceil(x0 / 25) * 25; x <= x1; x += 25) s += `<text x="${X(x)}" y="${H - 7}" text-anchor="middle">${x}</text>`;
  for (const [x, y] of series) {
    const hot = mark.includes(x);
    s += `<circle cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="${hot ? 3.6 : 2.4}" fill="${hot ? '#ff5a1f' : '#4f8796'}"><title>${x}: +${y}</title></circle>`;
    if (hot) s += `<text x="${X(x) + 6}" y="${Y(y) + 3}" style="fill:#1f1d1a">${x} +${y}</text>`;
  }
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${s}</svg>`;
}

// ---- sections ------------------------------------------------------------------------------------
export function renderSections(root, { S, cite, setNight }) {
  const val = (id, fb = '—') => (S(id)?.value ?? fb);
  const nights = buildNights(S);
  const parts = [];

  // 1. the record
  const c110 = S('count-ge110-punta-salute-1924-2025')?.series;
  const amax = [...(S('annual-max-punta-salute-1872-2019')?.series || []), ...(S('annual-max-2020-2025-inside-vs-sea')?.series_punta_salute || [])]
    .map(([y, v]) => [Number(y), Math.round(Number(v))]);
  const msl = S('mean-sea-level-annual-series')?.series;
  if (c110 || msl) {
    parts.push(`<section class="sec" id="record">
      <div class="side"><p class="k">01 · The record</p><h2>Tide records since <em>1872</em></h2>
        <p>Venice has recorded the tide since 1872, at Punta della Salute since 1923; before that, at gauges in several places ${cite('annual-max-punta-salute-1872-2019')}. Floods come more often now because the sea has risen and the city has sunk.</p></div>
      <div class="body">
        <div class="figs">
          <div class="fig"><div class="num">${val('msl-rise-rate-1872-2024')} mm</div><p class="k">a year, mean sea level rise 1872–2024 ${cite('msl-rise-rate-1872-2024')}</p></div>
          <div class="fig"><div class="num">+${val('msl-current-34cm')} cm</div><p class="k">mean sea level now, over the 1897 zero ${cite('msl-current-34cm')}</p></div>
          <div class="fig"><div class="num">${val('record-2019-28-events')}</div><p class="k">tides of +110 or more in 2019, the most in one year ${cite('record-2019-28-events')}</p></div>
          <div class="fig"><div class="num">${val('exceptional-tides-list')}</div><p class="k">exceptional tides (+140 or more) in the city, 1872–2019 ${cite('exceptional-tides-list')}</p></div>
        </div>
        ${amax.length ? `<p class="k">Highest tide of the year, in years that reached +110 ${cite('annual-max-punta-salute-1872-2019')}${cite('annual-max-2020-2025-inside-vs-sea')}</p>${dotChart(amax, { label: 'Highest tide of each year that reached +110 cm, 1872 to 2025', x0: 1870, x1: 2036, mark: [1966, 1979, 2019] })}
        <p class="say-dim">The source lists the year's highest tide only when it reached +110; years without a dot stayed below.</p>` : ''}
        ${c110 ? `<p class="k">Tides of +110 cm or more, per year ${cite('count-ge110-punta-salute-1924-2025')}</p>${barChart(c110, { label: 'Tides of +110 cm or more per year, 1924 to 2025', highlight: (y) => y >= 2020, every: 10 })}
        <p class="say-dim">Orange: since October 2020 the MOSE gates keep most of these out of the city; the counts from then on are the tides that reached it.</p>` : ''}
        ${msl ? `<p class="k">Mean sea level each year, cm above the 1897 zero ${cite('mean-sea-level-annual-series')}</p>${lineChart(msl, { label: 'Annual mean sea level at Venice since 1872', yTicks: [0, 20, 40], yFmt: (v) => `+${v}` })}` : ''}
        <p class="say-dim">The rise is relative: part of it is the sea, part is the ground sinking ${cite('rsl-subsidence-half')}${cite('eustasy-vs-subsidence-1994-2016')}.</p>
      </div></section>`);
  }

  // 2. the nights
  if (nights.length) {
    parts.push(`<section class="sec" id="nights">
      <div class="side"><p class="k">02 · Four nights</p><h2>Replay a <em>flood</em></h2>
        <p>Play a night and the lab above follows it. Measured curves come from the tide gauges, every 5 or 10 minutes.</p></div>
      <div class="body">
        <p class="say">A forecast is two tides added together. The astronomical tide, pulled by the Moon and Sun, can be worked out years ahead; the surge, pushed by wind and low pressure, is forecast day by day ${cite('forecast-observed-equals-sum')}${cite('forecast-astronomical-plus-meteo')}. On the evening of 12 November 2019 the two added up to about +140; the tide at Punta della Salute reached +189 ${cite('event-2019-11-12-forecast-miss')}${cite('event-2019-11-12-sea-vs-city')}.</p>
        <div class="chips" id="night-chips">${nights.map((n) => `<button type="button" data-night="${n.id}" aria-pressed="false">${esc(n.label)}</button>`).join('')}</div>
        <div id="night-view"></div>
      </div></section>`);
  }

  // 3. MOSE
  const seasons = S('mose-closures-by-season')?.series;
  parts.push(`<section class="sec" id="mose-sec">
    <div class="side"><p class="k">03 · The gates</p><h2>MOSE, <em>since 2020</em></h2>
      <p>${val('mose-gates-total')} gates lie across the three inlets. Raised, they shut the lagoon off from the sea ${cite('mose-gates-total')}.</p></div>
    <div class="body">
      <div class="figs">
        <div class="fig"><div class="num">${val('mose-gates-total')}</div><p class="k">gates in four barriers across the Lido, Malamocco and Chioggia inlets ${cite('mose-gates-by-inlet')}</p></div>
        <div class="fig"><div class="num">3 Oct 2020</div><p class="k">first raising against a real tide ${cite('mose-first-raising')}${cite('mose-first-raising-lagoon-level')}</p></div>
        <div class="fig"><div class="num">€${(val('mose-total-cost', 0) / 1000).toFixed(2)} bn</div><p class="k">cost to May 2022 ${cite('mose-total-cost')}</p></div>
        <div class="fig"><div class="num">€200–300k</div><p class="k">per raising, as reported ${cite('mose-cost-per-raising-2026')}</p></div>
      </div>
      <p class="say">When do the gates rise? At first, from 2020, only for a forecast of +130 cm ${cite('mose-threshold-130-interim')}; the long-term rule is a forecast of +110 ${cite('mose-threshold-current')}. Reports say the threshold went to +120 in 2023 and +110 from 2024 ${cite('mose-threshold-120-then-110')}; that step comes from the press, not from an official document.</p>
      ${seasons ? `<p class="k">Raisings per season ${cite('mose-closures-by-season')}</p>${barChart(seasons, { H: 150, label: 'MOSE raisings per season', every: 1, fmtX: (x) => String(x).replace(/ \(.*/, '*') })}<p class="say-dim">* season in progress.</p>` : ''}
      <p class="say">The ministry says the first hundred raisings, up to 12 March 2025, avoided more than €2.6 bn of damage ${cite('mose-100-raisings-avoided-damage')}; it does not say how that was worked out.</p>
      <p class="say-dim">The cost the gates don't show: the salt marshes of the lagoon are built mostly by sediment that storm surges stir up and spread, more than 70 % of it by one study, and closing the gates seriously reduces that supply ${cite('mose-salt-marsh-sediment')}.</p>
    </div></section>`);

  // 4. lagoon and defences (filled from lagoon claims when present)
  const lagoonIds = ['lagoon-area', 'three-inlets-comune', 'inlet-widths', 'tidal-range-mean-spring', 'tidal-exchange-spring-neap', 'saltmarsh-loss-1927-2002'];
  const defences = ['pavement-raise-120', 'passerelle-4km', 'passerelle-design-level', 'molo-raised-100', 'piazza-project-110', 'glass-barrier-basilica', 'siren-tones', 'sms-alert-110'];
  parts.push(`<section class="sec" id="lagoon">
    <div class="side"><p class="k">04 · The lagoon</p><h2>A city in a <em>lagoon</em></h2>
      <p>The tide reaches Venice through three gaps in the line of sandbanks that close the lagoon off from the Adriatic.</p></div>
    <div class="body">
      <ul class="plain">${lagoonIds.filter(S).map((id) => `<li>${esc(S(id).claim)} ${cite(id)}</li>`).join('')}</ul>
      <p class="k" style="margin-top:22px">Defences besides the gates</p>
      <ul class="plain">${defences.filter(S).map((id) => `<li>${esc(S(id).claim)} ${cite(id)}</li>`).join('')}</ul>
    </div></section>`);

  // 5. the century ahead
  const rcp26 = S('slr-venice-2100-rcp26'), rcp85 = S('slr-venice-2100-rcp85');
  parts.push(`<section class="sec slr" id="future">
    <div class="side"><p class="k">05 · The century ahead</p><h2>Add the <em>sea</em></h2>
      <p>Projections for Venice in 2100, sinking included, against 1986–2005: about ${rcp26?.value ?? '—'} cm with low emissions and ${rcp85?.value ?? '—'} cm with high ${cite('slr-venice-2100-rcp26')}${cite('slr-venice-2100-rcp85')}; a high-end case, unlikely but possible, reaches ${val('slr-venice-2100-high-end')} cm ${cite('slr-venice-2100-high-end')}.</p></div>
    <div class="body">
      <label class="k" for="rise">Sea-level rise: <b id="rise-out">0 cm</b></label><br>
      <input id="rise" type="range" min="0" max="120" step="1" value="0" list="rise-marks">
      <datalist id="rise-marks"><option value="47" label="low emissions"><option value="81" label="high emissions"></datalist>
      <div class="chips" style="margin-top:8px"><button type="button" data-rise="0">Today</button><button type="button" data-rise="${rcp26?.value ?? 47}">Low emissions, 2100</button><button type="button" data-rise="${rcp85?.value ?? 81}">High emissions, 2100</button></div>
      <div class="figs" style="margin-top:18px">
        <div class="fig"><div class="num" id="f-msl">+34</div><p class="k">mean sea level, cm</p></div>
        <div class="fig"><div class="num" id="f-below">0 %</div><p class="k">of walkway paving below mean sea level: under water every day, gates or no gates</p></div>
        <div class="fig"><div class="num" id="f-110">14 %</div><p class="k">under water when today's +110 alarm tide comes, without the gates</p></div>
      </div>
      <p class="say" id="f-closures"></p>
      <p class="say-dim">The walkway figures use today's pavements: raised pavements would change them. The rise is added to today's mean sea level (+${val('msl-current-34cm', 34)}) as a simplification; the projections are measured from 1986–2005.</p>
    </div></section>`);

  root.innerHTML = parts.join('');

  // ---- behaviour ----
  const view = root.querySelector('#night-view');
  let playing = null, current = null;
  function showNight(n, at = null) {
    current = n;
    const peak = S(n.peakId);
    const maxOf = (s) => Math.max(...s.map(([, v]) => v));
    const peaks = n.outside
      ? `${esc(n.outsideName)} peak +${maxOf(n.outside)} · ${n.mose ? `city +${esc(String(S(n.curveId)?.value ?? '').replace('-', ' to +'))} with the gates up` : `city peak +${maxOf(n.inside)}`}`
      : `peak +${esc(String(peak?.value ?? maxOf(n.inside)))} cm`;
    const ids = [...new Set([n.peakId, n.curveId, n.outsideId, ...(n.cites || [])].filter(Boolean))];
    view.innerHTML = `
      <p style="margin-top:14px"><span class="${n.measured ? 'tag-measured' : 'tag-recon'}">${n.measured ? 'Measured' : 'Reconstruction'}</span>
      <b style="margin-left:8px">${esc(n.label)}</b> · ${peaks} ${ids.map(cite).join('')}</p>
      ${nightSvg(n, at)}
      <p class="say">${esc(n.say)}</p>
      <button type="button" id="night-play">${playing ? 'Stop' : 'Play the night'}</button>`;
    view.querySelector('#night-play').addEventListener('click', () => (playing ? stop() : play(n)));
  }
  function frameAt(n, h) {
    const t0 = Date.parse(n.inside[0][0] + ':00Z');
    const toH = (s) => s.map(([t, v]) => [hours(t, t0), v]);
    const inside = interp(toH(n.inside), h);
    const outside = n.outside ? interp(toH(n.outside), h) : inside;
    return n.mose ? { sea: outside, lagoon: inside, mose: true } : { sea: inside, lagoon: null, mose: false };
  }
  function stop() { if (playing) cancelAnimationFrame(playing.raf); playing = null; if (current) showNight(current, null); }
  function play(n) {
    stop();
    const t0 = Date.parse(n.inside[0][0] + ':00Z');
    const end = Math.max(...n.inside.map(([t]) => hours(t, t0)));
    const start = performance.now(), dur = 12000;
    playing = { raf: 0 };
    const step = (now) => {
      const h = Math.min(end, (now - start) / dur * end);
      setNight(frameAt(n, h));
      showNight(n, h);
      if (h < end && playing) playing.raf = requestAnimationFrame(step); else { playing = null; showNight(n, h); }
    };
    playing.raf = requestAnimationFrame(step);
  }
  root.querySelectorAll('[data-night]').forEach((b) => b.addEventListener('click', () => {
    root.querySelectorAll('[data-night]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    stop();
    const n = nights.find((x) => x.id === b.dataset.night);
    showNight(n);
    // jump the lab to the peak of the night
    const t0 = Date.parse(n.inside[0][0] + ':00Z');
    const peakIdx = n.inside.reduce((best, p, i, a) => (p[1] > a[best][1] ? i : best), 0);
    const ref = n.mose && n.outside ? n.outside.reduce((b2, p) => (p[1] > b2[1] ? p : b2)) : n.inside[peakIdx];
    setNight(frameAt(n, hours(ref[0], t0)));
  }));

  // future
  const rise = root.querySelector('#rise');
  const mslNow = Number(val('msl-current-34cm', 34));
  function updateRise() {
    const r = Number(rise.value);
    root.querySelector('#rise-out').textContent = `${r} cm`;
    root.querySelector('#f-msl').textContent = fmtLevel(mslNow + r);
    root.querySelector('#f-below').textContent = `${fmtPct(floodedShare(mslNow + r))} %`;
    const s110 = floodedShare(110 + r);
    root.querySelector('#f-110').textContent = s110 == null ? 'over 86 %' : `${fmtPct(s110)} %`;
    let text = '';
    if (r >= 75) text = `With 75 cm more sea, modelling finds the lagoon would be closed more hours than open ${cite('mose-closures-under-slr-umgiesser')}.`;
    else if (r >= 50) text = `With 50 cm more sea, modelling finds the gates would close about once a day ${cite('mose-closures-under-slr-umgiesser')}.`;
    else if (r >= 30) text = `With 30 cm more sea, the gates would close about a hundred times a year ${cite('mose-closures-30cm-slr')}.`;
    else text = `The gates closed ${S('mose-closures-by-season')?.series?.find(([s]) => s === '2025/26')?.[1] ?? '—'} times in the 2025/26 season ${cite('mose-closures-by-season')}.`;
    if (r >= 47) text += ` Closing the inlets three weeks a year is virtually certain by 2100 even with low emissions ${cite('mose-closure-duration-projection')}; six months a year, the point at which one study judges today's defence inadequate and in need of new measures, is likely before 2100 with high emissions ${cite('mose-six-month-closure-inadequate')}.`;
    root.querySelector('#f-closures').innerHTML = text;
  }
  rise.addEventListener('input', updateRise);
  root.querySelectorAll('[data-rise]').forEach((b) => b.addEventListener('click', () => { rise.value = b.dataset.rise; updateRise(); }));
  updateRise();

  return { stop };
}
