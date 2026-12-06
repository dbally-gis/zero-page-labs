// The series index: a frequency ladder and seven cards.
import { PAGES, href } from './series.mjs';

const $ = (id) => document.getElementById(id);
const f = (n) => +n.toFixed(1);
const lo = -5.5, hi = 10.5, X = (hz) => 24 + ((Math.log10(hz) - lo) / (hi - lo)) * 592;
const sup = (e) => String(e).replace('-', '⁻').split('').map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c] ?? c).join('');

function ladder() {
  let ticks = '';
  for (let e = -5; e <= 10; e++) ticks += `<line class="l-tick" x1="${f(X(10 ** e))}" x2="${f(X(10 ** e))}" y1="112" y2="117"/>${e % 5 === 0 ? `<text x="${f(X(10 ** e))}" y="132" text-anchor="middle">${e === 0 ? '1 Hz' : `10${sup(e)}`}</text>` : ''}`;
  // row and anchor per page, chosen so no stem runs through another page's label
  const place = [[92, 'start'], [66, 'end'], [40, 'end'], [14, 'start'], [40, 'start'], [66, 'start'], [14, 'end']];
  const marks = PAGES.map((p, i) => {
    const x = X(p.hz), [y, anchor] = place[i];
    return `<line class="l-stem" x1="${f(x)}" x2="${f(x)}" y1="${y + 5}" y2="112"/><circle class="l-dot" cx="${f(x)}" cy="112" r="5"/>
      <a href="${href(p)}" aria-label="${p.title}"><text class="l-name" x="${f(x)}" y="${y}" text-anchor="${anchor}">${i + 1} ${p.title}</text><text class="l-num" x="${f(x)}" y="${y + 4}" text-anchor="middle">${i + 1}</text></a>`;
  }).join('');
  $('t-ladder').innerHTML = `<line class="l-axis" x1="24" x2="616" y1="112" y2="112"/>${ticks}${marks}
    <text x="320" y="160" text-anchor="middle">cycles a second (Hz)</text>`;
}

function cards() {
  $('t-list').innerHTML = PAGES.map((p, i) => `<li class="t-card">
    <a href="${href(p)}">
      <span class="t-num">${i + 1}</span>
      <h2>${p.title}</h2>
      <p class="t-line">${p.line}</p>
      <dl>
        <dt>Keeps the beat</dt><dd>${p.beat} <span class="t-hz">${p.hzText}</span></dd>
        <dt>Counts it</dt><dd>${p.count}</dd>
        <dt>When</dt><dd>${p.era}</dd>
      </dl>
      <span class="t-go">Open the page →</span>
    </a></li>`).join('');
}

ladder(); cards();
