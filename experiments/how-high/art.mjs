// Artwork uses the host SVG's units. The simulation owns position and time.
export function el(name, attrs = {}, parent) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  parent?.append(node);
  return node;
}

function gradient(parent, id, colors, radial = false) {
  const grad = el(radial ? 'radialGradient' : 'linearGradient', { id }, parent);
  colors.forEach((color, i) => el('stop', { offset: i / (colors.length - 1), 'stop-color': color }, grad));
  return 'url(#' + id + ')';
}

// Paths are normalized to a 100-unit height, with zero at the top.
const statue =
  'M24 100 L29 94 27 90 36 68 39 42 34 39 26 21 23 18 23 13 18 11 20 8 Q17 5 24 0 Q22 4 28 7 L28 11 25 13 27 17 33 19 43 30 45 27 42 24 32 22 42 21 35 14 46 19 45 11 50 18 55 11 54 19 65 14 58 21 69 22 58 24 56 29 65 35 73 31 80 48 73 51 72 61 66 66 68 88 74 100Z';
const plinth =
  'M1 100 V94 H9 V88 H16 V80 H22 L27 43 H20 V38 H24 V20 H18 V15 H14 V10 H20 V6 H26 V0 H74 V6 H80 V10 H86 V15 H82 V20 H76 V38 H80 V43 H73 L78 80 H84 V88 H91 V94 H99 V100Z';
const shapes = {
  'landmark-saturn-v':
    'M46 0 H54 V6 L64 9 V13 L78 17 V27 L94 32 V89 L100 97 H86 V100 H65 V97 H58 V100 H42 V97 H35 V100 H14 V97 H0 L6 89 V32 L22 27 V17 L36 13 V9 L46 6Z',
  'landmark-washington': 'M0 100 L19 10 50 0 81 10 100 100Z',
  'landmark-gateway-arch': 'M0 100 C10 -33.333 90 -33.333 100 100 H90 C83 -25 17 -25 10 100Z',
  'landmark-empire-state':
    'M0 100V94H6V87H13V78H19V35H25V28H31V23H38V19H43V15H47V8H49V0H51V8H53V15H57V19H62V23H69V28H75V35H81V78H87V87H94V94H100V100Z',
};

function redwood() {
  // Uneven branch tiers taper into a broken crown above the bare trunk.
  let seed = 47;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let d = 'M50 0';
  for (const side of [1, -1]) {
    const points = [];
    for (let y = 1; y < 82; y += 1 + random() * 2) {
      const reach = Math.min(1, y / 28) * (21 + random() * 23);
      for (const [fraction, drop] of [
        [0.48, 0],
        [0.84, 0.4],
        [0.74, 0.64],
        [1, 0.9],
        [0.86, 1.3],
        [0.91, 1.7],
        [0.42, 1.4],
      ]) {
        points.push([50 + side * (4 + reach * fraction), y + drop]);
      }
    }
    if (side < 0) points.reverse();
    d += ' L' + points.map(([x, y]) => x.toFixed(1) + ' ' + y.toFixed(1)).join(' ');
    if (side > 0) d += ' L55 81 59 100 41 100 45 81';
  }
  return d + 'Z';
}

export function skyline(svg, landmarks, maxFt, ground, k) {
  const group = el('g', { class: 'skyline', 'aria-hidden': true }, svg);
  const entries = [...new Set(landmarks.filter((l) => l.ft <= maxFt).map((l) => l.source))];
  const widths = [58, 25, 49, 27, 110, 42];
  const gap = 6;
  const total = widths.slice(0, entries.length).reduce((a, b) => a + b, 0);
  const available = 250 - gap * (entries.length - 1);
  const factor = Math.min(1.7, available / total);
  let x = 24 + (available - total * factor) / 2;
  entries.forEach((source, i) => {
    const levels = landmarks.filter((l) => l.source === source);
    const visible = levels.filter((l) => l.ft <= maxFt);
    const height = visible.at(-1).ft * k;
    const width = widths[i] * factor;
    const g = el(
      'g',
      { 'data-landmark': source, transform: 'translate(' + x + ' ' + (ground - height) + ')' },
      group,
    );
    function shape(d, h, offset = 0, fill = '#153348') {
      el(
        'path',
        { d, fill, transform: 'translate(0 ' + offset + ') scale(' + width / 100 + ' ' + h / 100 + ')' },
        g,
      );
    }
    if (source === 'landmark-liberty') {
      const figure = levels[0].ft * k;
      shape(statue, figure, 0, '#14525b');
      if (height > figure) shape(plinth, height - figure, figure);
    } else if (source === 'landmark-hyperion') {
      shape(redwood(), height, 0, '#123f38');
    } else if (source === 'landmark-empire-state') {
      // Clip the mast when only the lower reference height fits.
      const full = levels.at(-1).ft * k;
      shape(shapes[source], full, height - full);
    } else {
      shape(shapes[source], height);
    }
    x += width + gap;
  });
}

const paint = {
  'Hi-Flier': ['#ef3024', '#1b2029', '#171a21', 60, 5.7],
  'Alpha III': ['#20232b', '#ff6010', '#ff580d', 61, 7.2],
  'Big Bertha': ['#ffcd26', '#22242b', '#191d27', 83, 12],
};

export function rocket(kit, parent, id) {
  const [color, tip, fin, len, w] = paint[kit.name];
  const g = el('g', { class: 'rocket' }, parent);
  const shell = el('g', { transform: 'scale(' + w / 10 + ' ' + len / 100 + ')' }, g);
  const gloss = gradient(shell, id + '-gloss', ['#0006', '#fff7', '#fff1', '#0003', '#0009']);
  const path = (d, fill) => el('path', { d, fill }, shell);
  const big = kit.name === 'Big Bertha',
    alpha = kit.name === 'Alpha III';
  const nose = big ? 'M-5 -86 Q-5 -100 0 -100 Q5 -100 5 -86Z' : 'M-5 -78 Q-5 -91 0 -100 Q5 -91 5 -78Z';
  const tube = big ? 'M-5 -86H5V0H-5Z' : 'M-5 -78H5V0H-5Z';
  for (const side of [-1, 1]) {
    const wing = path(
      big ? 'M4 -25 Q16 -18 18 -1 L5 -4Z' : alpha ? 'M4 -23L17 -2V0H5Z' : 'M4 -26L16 -1L4 -5Z',
      fin,
    );
    wing.setAttribute('transform', 'scale(' + side + ' 1)');
  }
  path(nose, tip);
  path(tube, color);
  if (big) path('M-5 -80H5V-76H-5Z M-5 -28L5 -35V-28L-5 -21Z', '#d81f17');
  if (alpha) path('M-5 -75H5V-72H-5Z M-5 -20H5V0H-5Z', fin);
  path('M-5 -67H5V-65H-5Z M-5 -62H5V-61H-5Z', big ? '#17181a' : 'white');
  el(
    'text',
    {
      transform: 'translate(2 -32) rotate(-90)',
      fill: big ? '#141414' : 'white',
      'text-anchor': 'start',
      textLength: 27,
      lengthAdjust: 'spacingAndGlyphs',
    },
    shell,
  ).textContent = kit.name.toUpperCase();
  path(tube, gloss);
  path(nose, gloss);
  path('M-1 0L0 -22L1 0Z', fin);
  path('M-4 -2H4V0H-4Z', '#36363a');
  return { g, len };
}

// A bounded pool of soft-edged smoke parcels. Sample the flight history
// so a slow frame never leaves a gap in the plume.
export function exhaust(parent, id) {
  const smoke = el('g', { visibility: 'hidden' }, parent);
  const puff = gradient(smoke, id + '-smoke', ['#fffef6fa', '#f1ede4d9', '#d2d5d68a', '#a5a9af00'], true);
  const clouds = Array.from({ length: 72 }, () => el('circle', { fill: puff }, smoke));
  const flame = el('g', { visibility: 'hidden' }, parent);
  const halo = gradient(flame, id + '-fire', ['#fffde0', '#ffbb38ae', '#ff5d0000'], true);
  el('ellipse', { cy: 6, rx: 9, ry: 17, fill: halo }, flame);
  el('path', { d: 'M-2 0Q-4 5 0 16Q3 7 2 0Z', fill: '#ff8218' }, flame);
  el('path', { d: 'M-1.6 0L0 11L1.6 0Z', fill: '#fffde0' }, flame);
  return (t, burn, position, wind = 1, scale = 1) => {
    const burning = t >= 0 && t < burn;
    flame.setAttribute('visibility', burning ? 'visible' : 'hidden');
    const active = t >= 0 && t < burn + 3;
    smoke.setAttribute('visibility', active ? 'visible' : 'hidden');
    if (!active) return;
    const [x, y] = position(t);
    flame.setAttribute(
      'transform',
      'translate(' + x + ' ' + y + ') scale(' + scale + ' ' + scale * (1 + 0.23 * Math.sin(93 * t)) + ')',
    );
    clouds.forEach((cloud, i) => {
      const birth = (Math.min(t, burn) * i) / (clouds.length - 1);
      const age = Math.max(0, t - birth);
      const [px, py] = position(birth);
      const pad = birth < 0.12;
      cloud.setAttribute(
        'cx',
        px + scale * (wind * age * 5 + Math.sin(37 * i + age) * (pad ? 26 : 8) * Math.min(1, age * 3)),
      );
      cloud.setAttribute('cy', py + scale * (3 - age * 5 + Math.cos(13 * i) * age * 3));
      cloud.setAttribute('r', scale * (3 + Math.sqrt(age) * (pad ? 20 : 10) * (1 + 0.33 * Math.sin(7 * i))));
      cloud.setAttribute('opacity', Math.max(0, 1 - age / 3) ** 2 * (pad ? 0.38 : 0.67));
    });
  };
}
