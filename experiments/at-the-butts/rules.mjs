// At the Butts, 1545 — wind, flight, scoring and history, kept pure for tests.
// Units: metres in the plane of the butt's face. x is right of the prick, y is height above the ground.
import { art } from './art/meta.mjs';

export const sources = {
  toxophilus: ['Roger Ascham, Toxophilus (1545), Cambridge English Classics text', 'https://archive.org/download/englishworks01asch/englishworks01asch_djvu.txt'],
  ascham: ['Roger Ascham (Wikipedia)', 'https://en.wikipedia.org/wiki/Roger_Ascham'],
  statute: ['Statutes of the Realm, vol. 3: 33 Hen. VIII c. 9 (1541)', 'https://archive.org/download/the-statutes-of-the-realm-3/The_Statutes_of_the_Realm-3_djvu.txt'],
  repeal: ['Unlawful Games Act 1541 (Wikipedia)', 'https://en.wikipedia.org/wiki/Unlawful_Games_Act_1541'],
  maryrose: ['Longbows and arrows (Mary Rose Trust)', 'https://maryrose.org/discover/collections/the-weaponry-of-the-mary-rose/longbows-and-arrows/'],
  stirland: ['Ann Stirland, PhD thesis on the Mary Rose crew (UCL, 1992)', 'https://discovery.ucl.ac.uk/id/eprint/1317543/1/246214.pdf'],
  sinking: ['Mary Rose (Wikipedia)', 'https://en.wikipedia.org/wiki/Mary_Rose'],
  hall: ['Hall’s Chronicle (1809 edition)', 'https://archive.org/download/hallschronicleco00halluoft/hallschronicleco00halluoft_djvu.txt'],
  purse: ['The Privy Purse Expences of King Henry VIII, 1529–1532', 'https://archive.org/download/privypurseexpen00nicogoog/privypurseexpen00nicogoog_djvu.txt'],
  scoring: ['Archery for pleasure or practice (Will’s Commonplace Book)', 'http://willscommonplacebook.blogspot.com/2013/12/archery-for-pleasure-or-practice-in.html'],
  longbow: ['English longbow (Wikipedia)', 'https://en.wikipedia.org/wiki/English_longbow'],
};

// --- The butt, measured from the painting (art/meta.mjs) ---------------------------------------
export const PX_PER_M = 360;                                   // butt-view units per metre (game scale)
const B = art.butt;
export const MARK_Y = (B.base - B.mark[1]) / PX_PER_M;          // height of the prick above the ground
export const MARK_R = B.markR / PX_PER_M;                       // radius of the white
export const BUTT_TOP = (B.base - B.profile[0][0]) / PX_PER_M;  // crest of the mound

/** Half-width of the turf mound at height y (metres). 0 above the crest. */
export function halfWidthAt(y) {
  if (y > BUTT_TOP || y < 0) return 0;
  const py = B.base - y * PX_PER_M;
  const p = B.profile;
  for (let i = 1; i < p.length; i++) {
    if (py <= p[i][0]) {
      const t = (py - p[i - 1][0]) / (p[i][0] - p[i - 1][0]);
      return (p[i - 1][1] + t * (p[i][1] - p[i - 1][1])) / PX_PER_M;
    }
  }
  return p[p.length - 1][1] / PX_PER_M;
}

/** Metres on the butt face to butt-view units. */
export const buttPx = (x, y) => [B.mark[0] + x * PX_PER_M, B.base - y * PX_PER_M];

// --- The shot ------------------------------------------------------------------------------------
export const RANGE_M = 219.5;      // twelve score yards: the 1541 Act barred a man over 24 from marks of eleven score or under
export const DESCENT = Math.tan(30 * Math.PI / 180); // the arrow comes down at about 30° (game estimate)
export const DRIFT = 0.35;         // metres sideways per m/s of side wind
export const LENGTH = 0.9;         // metres of length per m/s of wind behind you (game scale; gentler than Ascham's)
export const SPREAD = 0.09;        // metres of scatter from the loose itself
export const DRAW_TIME = 1.1;      // seconds to come to full draw
export const MAX_HOLD = 3.5;       // seconds a full draw can be held before the arm gives
export const CREEP_DRAW = 0.97;    // how much of the draw is left when the arm gives
export const FLIGHT_S = 6;         // our estimate of time aloft at 240 yards (no measured Tudor figure exists)

/** Draw fraction after `held` seconds of drawing. */
export const drawAt = (held) => Math.min(1, Math.max(0, held / DRAW_TIME));

/** Wobble amplitude (metres at the butt) after `hold` seconds at full draw. Ascham: "Holdynge must not be longe". */
export const wobbleAmp = (hold) => 0.05 + 0.55 * (Math.max(0, hold) / 3) ** 2;

/** Wobble offset at time t for a given amplitude and phase set. */
export function wobbleAt(t, amp, ph) {
  return {
    x: amp * (Math.sin(2.1 * t + ph[0]) + 0.6 * Math.sin(3.7 * t + ph[1])) / 1.6,
    y: amp * (Math.sin(1.7 * t + ph[2]) + 0.6 * Math.sin(4.3 * t + ph[3])) / 1.6,
  };
}

/**
 * A wind for one end: a steady part and gusts. `cross` > 0 blows left to right; `head` > 0 is behind you.
 * `level` scales the whole wind, so later matches can be shot in a stiffer breeze.
 */
export function newWind(rng = Math.random, level = 1) {
  const sign = () => (rng() < 0.5 ? -1 : 1);
  return {
    cross: sign() * (1.2 + rng() * 3.0) * level,   // the steady part is always stronger than the gusts,
    head: sign() * rng() * 1.8 * level,
    gust: (0.4 + rng() * 0.8) * level,             // so a side wind keeps its side through an end
    ph: [rng() * 6.28, rng() * 6.28, rng() * 6.28, rng() * 6.28],
  };
}

/** The wind at time t (seconds). It "goeth by streames & not hole togither" (Ascham), so it never holds still. */
export function windAt(w, t) {
  const g = w.gust;
  return {
    cross: w.cross + g * (0.6 * Math.sin(0.9 * t + w.ph[0]) + 0.4 * Math.sin(2.3 * t + w.ph[1])),
    head: w.head + 0.5 * g * (0.6 * Math.sin(0.7 * t + w.ph[2]) + 0.4 * Math.sin(1.9 * t + w.ph[3])),
  };
}

function gauss(rng) {
  const u = Math.max(rng(), 1e-9), v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/**
 * Where an arrow goes. `aim` is where it would strike in still air at full draw; `wob` the wobble
 * at the loose; `draw` the draw fraction; `wind` the wind at the loose.
 * Returns kind: 'butt' | 'short' | 'over' | 'wide', the strike point, and distance from the prick.
 */
export function resolve({ aim, wob = { x: 0, y: 0 }, draw = 1, wind = { cross: 0, head: 0 } }, rng = Math.random) {
  const x = aim.x + wob.x + wind.cross * DRIFT + gauss(rng) * SPREAD;
  const long = wind.head * LENGTH - RANGE_M * (1 - draw * draw);   // metres beyond (+) or short of (−) the aim
  const y = aim.y + wob.y + long * DESCENT + gauss(rng) * SPREAD;
  const r = { x, y, z: 0, kind: 'butt', dist: 0, white: false };
  if (y < 0) {
    r.kind = 'short'; r.z = y / DESCENT; r.y = 0;                    // z < 0: lands in the grass before the butt
  } else if (y <= BUTT_TOP && Math.abs(x) <= halfWidthAt(y)) {
    r.kind = 'butt';
  } else {
    r.kind = Math.abs(x) > halfWidthAt(Math.min(y, BUTT_TOP)) && y <= BUTT_TOP ? 'wide' : 'over';
    r.z = y / DESCENT; r.y = 0;                                      // lands in the grass beyond
  }
  r.dist = r.kind === 'butt' ? Math.hypot(x, y - MARK_Y) : Math.hypot(x, r.z, MARK_Y);
  r.white = r.kind === 'butt' && r.dist <= MARK_R;
  return r;
}

/** Where the rival aims: he reads the wind with an error and aims off for it. */
export function rivalAim(windNow, skill, rng = Math.random) {
  const cross = windNow.cross + gauss(rng) * skill.read;
  const head = windNow.head + gauss(rng) * skill.read * 0.6;
  return {
    x: -cross * DRIFT + gauss(rng) * skill.aim,
    y: MARK_Y - head * LENGTH * DESCENT + gauss(rng) * skill.aim,
  };
}

/** The day's three rivals, all invented, each reading the wind better than the last. */
export const RIVALS = [
  { id: 'walter', name: 'Walter Byrd', role: 'a yeoman of the parish', wind: 0.85,
    skill: { read: 2.2, aim: 0.3, hold: [0.4, 1.8] },
    line: 'A neighbour who shoots every holy day because the law says he must.' },
  { id: 'hugh', name: 'Hugh Stringer', role: 'the bowyer’s journeyman', wind: 1,
    skill: { read: 1.3, aim: 0.19, hold: [0.3, 1.3] },
    line: 'He makes bows for the parish and knows to the inch how they cast.' },
  { id: 'richard', name: 'Richard Lane', role: 'a yeoman of the King’s Guard', wind: 1.2,
    skill: { read: 0.75, aim: 0.13, hold: [0.2, 0.9] },
    line: 'The young king once shot as far as any of his guard; this man is of that guard. The wind is stiffer for his match.' },
];
export const RIVAL = RIVALS[0];

export const ARROWS_EACH = 2;
/** Order of shooting in an end, alternating, `lead` first. */
export const order = (lead = 'you') => {
  const other = lead === 'you' ? 'rival' : 'you';
  return Array.from({ length: ARROWS_EACH * 2 }, (_, i) => (i % 2 === 0 ? lead : other));
};
/** Who leads end `n` (0-based) of a match: you lead the first, then it alternates. */
export const leadOf = (n) => (n % 2 === 0 ? 'you' : 'rival');

/** A match goes to the first archer to reach MATCH_TO points: one five-bar gate on the tally. */
export const MATCH_TO = 5;
export function matchWinner(tally) {
  if (tally.you >= MATCH_TO && tally.you > tally.rival) return 'you';
  if (tally.rival >= MATCH_TO && tally.rival > tally.you) return 'rival';
  return null;
}

/** After a match: the index of the next rival, the same one for a rematch, or 'done' when the day is won. */
export function nextRival(index, winner) {
  if (winner !== 'you') return index;
  return index + 1 < RIVALS.length ? index + 1 : 'done';
}

/**
 * Score an end (a reconstruction: no Tudor rulebook survives). The nearest arrow to the prick wins the end,
 * and the winner scores one for each of their arrows nearer than the loser's nearest.
 */
export function scoreEnd(arrows) {
  const best = (who) => Math.min(...arrows.filter((a) => a.who === who).map((a) => a.dist));
  const you = best('you'), rival = best('rival');
  if (you === rival) return { winner: null, points: 0 };
  const winner = you < rival ? 'you' : 'rival';
  const loserBest = winner === 'you' ? rival : you;
  return { winner, points: arrows.filter((a) => a.who === winner && a.dist < loserBest).length };
}

// --- The night round: Ascham's two lights ---------------------------------------------------------
/**
 * "Let him take his bowe on the nyght, and shoote at .ii. lightes, and there he shall be compelled to
 * looke alwayes at his marke, & neuer at his shafte" (Toxophilus). Ascham does not say where the lights
 * stood: we set one either side of the white, so the prick is the dark gap between them. You see neither
 * flight nor landing; you hear the arrow, and the marker's lantern shows them all at the end.
 */
export const NIGHT = {
  arrows: 6,
  wind: 0.6,                              // a quieter night wind, felt rather than seen
  lights: [-0.9, 0.9],                    // metres either side of the prick, at its height
  points: { white: 3, butt: 1 },
};

/** Score the night round: 3 for each arrow in the white, 1 for each other arrow in the butt. */
export function nightScore(results) {
  const white = results.filter((r) => r.white).length;
  const butt = results.filter((r) => r.kind === 'butt').length;
  return { white, butt, points: white * NIGHT.points.white + (butt - white) * NIGHT.points.butt, of: results.length * NIGHT.points.white };
}

/** What you hear of an arrow you cannot see. */
export function heardArrow(r) {
  if (r.kind === 'butt') return 'A thud: it found the butt';
  if (r.kind === 'short') return 'A hiss in the grass: it fell short';
  return 'Nothing: it flew on into the dark';
}

/** The wind as you feel it on your face, in words only. */
export const feltWind = (w) => {
  const d = describeWind(w);
  return d === 'almost no wind' ? 'You feel almost no wind' : `You feel ${d}`;
};

// --- Words ---------------------------------------------------------------------------------------
const strength = (v) => { const a = Math.abs(v); return a < 0.6 ? null : a < 1.8 ? 'light' : a < 3.2 ? 'steady' : 'strong'; };

/** Plain words for a wind, as a herald or marker might say it. */
export function describeWind(w) {
  const parts = [];
  const c = strength(w.cross);
  if (c) parts.push(`a ${c} side wind from your ${w.cross > 0 ? 'left' : 'right'}`);
  const h = strength(w.head * 1.6);
  if (h) parts.push(w.head > 0 ? `${parts.length ? 'a little' : 'a'} wind behind you` : `${parts.length ? 'a little' : 'a'} wind in your face`);
  return parts.length ? parts.join(', ') : 'almost no wind';
}

const M_TO_IN = 39.37;
const yards = (m) => { const n = Math.max(1, Math.round(m * 1.094)); return `${n} yard${n === 1 ? '' : 's'}`; };
/** The marker's call for one arrow. */
export function callArrow(r) {
  if (r.kind === 'short') return `Short by ${yards(-r.z)}`;
  if (r.kind === 'over') return `Over the butt, ${yards(r.z)} beyond`;
  if (r.kind === 'wide') return `Wide of the butt, ${r.x > 0 ? 'right' : 'left'}`;
  const inches = Math.round(r.dist * M_TO_IN);
  if (r.white) return inches <= 2 ? 'In the white, at the prick!' : `In the white, ${inches} in from the prick`;
  return `In the butt, ${inches < 36 ? `${inches} in` : `${(r.dist * 1.094).toFixed(1)} yards`} from the prick`;
}

/** Why the arrow went where it did, from the shot record. */
export function explainArrow(shot) {
  const bits = [];
  if (shot.draw < 0.995) bits.push(shot.crept ? 'your arm gave before you loosed' : 'you loosed before full draw');
  const c = shot.wind.cross * DRIFT;
  if (Math.abs(c) > 0.15) bits.push(`the wind carried it ${Math.round(Math.abs(c) * M_TO_IN)} in to the ${c > 0 ? 'right' : 'left'}`);
  if (shot.hold > 2) bits.push('you held long, and the bow shook');
  return bits.join('; ');
}
