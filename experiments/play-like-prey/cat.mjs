// Play Like Prey: the cat's interest model. Pure and deterministic (seeded); no DOM.
// World units are metres, side-on: x along the floor (0..room width), y height above the floor.
//
// How it works, simply: the cat's interest rises with hunting EVENTS, not with time the toy spends moving.
//   - A dash counts when it ends: the toy moves off at least 0.15 m, then freezes. Any speed counts.
//   - A dash that ends where the cat can reach earns interest: full if it went away from the cat, half if toward it.
//   - Pounces and catches earn more; misses build frustration, which drags interest down.
//   - A toy held out of reach earns nothing and slowly frustrates the cat.
//   - Interest fades on its own, faster if the toy never stops or sits still too long.
//   - Each toy wears off with use; swapping helps only as much as the new toy is fresher than the old one.
// Every rule names the finding it rests on, or has source: null (our assumption). Every number is our choice.

export const ROOM = { w: 6, h: 2.4 }; // default room; the page narrows w on small screens
export const ROUND_S = 60;
export const DT = 1 / 60;
export const COATS = ['tabby', 'tuxedo', 'ragdoll']; // cosmetic only: nothing below reads the coat

export const TOYS = {
  wand: { name: 'Feather wand', source: 'moving-toys-preferred' },
  mouse: { name: 'Toy mouse', source: 'mouse-sized-preferred' },
  ribbon: { name: 'Ribbon', source: null },
};

// Shown on the page as the rules table. `source` is a claim id, or null for our own assumption.
export const RULES = {
  startInterest: { value: 0.35, unit: 'interest at the start of a round', source: null },
  fade: { value: 0.12, unit: 'of the current interest lost each second', source: null },
  dashGain: { value: 0.18, unit: 'per dash that ends within reach and moved away from the cat', source: 'movement-away-triggers-chase' },
  towardShare: { value: 0.5, unit: 'of that for a dash toward the cat', source: null },
  reflexBoost: { value: 0.15, unit: 'extra for the first dash after the toy sat still 2 s or more', source: 'vision-reflexive-chase' },
  dashMinM: { value: 0.15, unit: 'm: the least a toy must move to count as a dash', source: null },
  stopS: { value: 0.2, unit: 's still: counts as a stop', source: 'pause-then-pounce' },
  dashEveryS: { value: 1, unit: 's: at most one dash counts in this time', source: null },
  watchGain: { value: 0.03, unit: '/s while a toy within reach is moving', source: 'moving-toys-preferred' },
  steadyLoss: { value: 0.15, unit: '/s once the toy has moved for 3 s without a stop', source: 'jerky-random-movement' },
  stillLoss: { value: 0.06, unit: '/s once the toy has been still for 2 s', source: 'moving-toys-preferred' },
  stillSpeed: { value: 0.1, unit: 'm/s: slower than this counts as still', source: null },
  forgetS: { value: 3, unit: 's: a toy that has not moved for this long is no longer hunted', source: 'vision-reflexive-chase' },
  jumpM: { value: 1, unit: 'm moved in under 0.1 s is a jump, not a dash, and earns nothing', source: null },
  pounceGain: { value: 0.05, unit: 'per pounce', source: 'play-mirrors-predatory-sequence' },
  catchGain: { value: 0.15, unit: 'per catch, and frustration is cleared', source: 'let-cat-catch' },
  catchChance: { value: 0.45, unit: 'chance a pounce that lands on the toy catches it', source: 'hunt-success-under-half' },
  missFrustration: { value: 0.25, unit: 'frustration per miss', source: 'let-cat-catch' },
  outOfReachFrustration: { value: 0.05, unit: '/s frustration once the toy has been out of reach for 3 s', source: 'laser-no-catch-frustration' },
  frustrationDrag: { value: 0.06, unit: '/s interest lost per unit of frustration', source: 'laser-no-catch-frustration' },
  missesToFrustrated: { value: 3, unit: 'misses in a row before it gives up for 2 s', source: null },
  frustrationFade: { value: 0.05, unit: '/s: frustration wears off on its own', source: null },
  habituationS: { value: 30, unit: 's of play with one toy to fall to about 37 % appeal', source: 'habituation-repeat-toy' },
  noveltyBoost: { value: 0.4, unit: 'times how much fresher the new toy is than the one put down', source: 'novel-toy-rebound' },
  ribbonAppeal: { value: 0.8, unit: 'appeal of the ribbon (wand and mouse are 1)', source: null },
  reachM: { value: 0.9, unit: 'm: the highest a pounce reaches', source: null },
  stalkAt: { value: 0.3, unit: 'interest needed to start stalking', source: null },
  boredBelow: { value: 0.12, unit: 'interest below which it gives up and lies down', source: null },
  approach: { value: '0.4 → 2', unit: 'm/s stalking: slow when far, faster as it closes in', source: 'hunting-approach-speeds-up' },
  chaseAt: { value: 1.8, unit: 'm: a toy that ran off beyond this in the last half second is chased', source: 'play-mirrors-predatory-sequence' },
  chaseSpeed: { value: 3.5, unit: 'm/s chasing', source: 'play-mirrors-predatory-sequence' },
  wiggleRange: { value: 1.2, unit: 'm: close enough to crouch and wiggle', source: null },
  minWiggleS: { value: 0.4, unit: 's: the shortest wiggle before a pounce', source: null },
  pounceS: { value: 0.45, unit: 's: how long a pounce takes', source: null },
  catchHoldS: { value: 1.6, unit: 's the cat holds a caught toy; the toy\'s motion is ignored meanwhile', source: null },
  pauseToPounce: { value: 0.25, unit: 's: a stop this long within wiggle range sets off the pounce', source: 'pause-then-pounce' },
  closePounceM: { value: 0.5, unit: 'm: a toy this close is pounced on even while moving', source: null },
  wiggleLimit: { value: 2.5, unit: 's of wiggling before it pounces anyway', source: null },
  landM: { value: 0.35, unit: 'm: how close to the toy a pounce must land', source: null },
};

const R = Object.fromEntries(Object.entries(RULES).map(([k, r]) => [k, r.value]));
const APPEAL = { wand: 1, mouse: 1, ribbon: R.ribbonAppeal };
const POUNCE_S = R.pounceS;
export const CATCH_HOLD_S = R.catchHoldS;
const FRUSTRATED_S = 2;
export const EDGE_M = 0.65; // half a crouched cat's length, so it never walks out of the picture
export const TOY_EDGE_M = EDGE_M - R.landM + 0.05; // the toy stays where a pounce can reach it
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newCat({ seed = 1, coat = 'tabby', roomW = ROOM.w } = {}) {
  return {
    coat, roomW, t: 0, x: Math.min(1, roomW / 4), facing: 1, interest: R.startInterest, phase: 'watch', phaseT: 0, speed: 0,
    toy: 'wand', exposure: { wand: 0, mouse: 0, ribbon: 0 }, toyTime: { wand: 0, mouse: 0, ribbon: 0 },
    prev: null, anchor: null, stillT: 0, stillBefore: 0, lastFleeT: -Infinity, movingT: 0, highT: 0, lastDashT: -Infinity, sinceMove: Infinity,
    pounce: null, missesInRow: 0, frustration: 0, rand: rng(seed),
    log: { away: 0, toward: 0, dashes: 0, reachDashes: 0, longestMove: 0, longestStill: 0, steady: 0, still: 0, switches: 0, pounces: 0, catches: 0, misses: 0,
      highUp: 0, bored: 0, chase: 0, interestSum: 0, peak: 0, events: [] },
  };
}

/** How much a toy still appeals after the time already spent playing with it (1 = fresh). */
export function freshness(cat, toy = cat.toy) {
  return Math.exp(-cat.exposure[toy] / R.habituationS);
}

/** Swap toys. The boost is in proportion to how much fresher the new toy is than the one put down. */
export function switchToy(cat, toy) {
  if (!APPEAL[toy] || toy === cat.toy) return cat;
  const boost = R.noveltyBoost * Math.max(0, freshness(cat, toy) - freshness(cat));
  cat.interest = clamp(cat.interest + boost);
  cat.toy = toy;
  if (boost > 0) cat.log.switches += 1;
  cat.log.events.push({ t: cat.t, kind: 'switch', boost });
  return cat;
}

function setPhase(cat, phase) {
  if (cat.phase !== phase) { cat.phase = phase; cat.phaseT = 0; }
}

/** Advance one fixed step with the toy at `toyPos` ({x, y} in metres). Returns the cat. */
export function step(cat, toyPos) {
  const dt = DT;
  const edge = TOY_EDGE_M; // the toy can't go where a pounce can't reach it
  const pos = { x: clamp(toyPos.x, edge, cat.roomW - edge), y: clamp(toyPos.y, 0, ROOM.h) };
  const prev = cat.prev ?? pos;
  cat.prev = pos;
  cat.anchor ??= pos;
  const speed = Math.hypot(pos.x - prev.x, pos.y - prev.y) / dt;
  const reachable = pos.y <= R.reachM;
  const holding = cat.phase === 'catch'; // the toy is in the cat's paws: its motion means nothing now
  const appeal = APPEAL[cat.toy] * freshness(cat);
  const log = cat.log;
  let gain = -R.fade * cat.interest;

  if (!holding) {
    if (speed > R.stillSpeed) {
      if (cat.stillT > 0) cat.stillBefore = cat.stillT;
      cat.stillT = 0;
      cat.sinceMove = 0;
      cat.movingT += dt;
      log.longestMove = Math.max(log.longestMove, cat.movingT);
      if (reachable) gain += R.watchGain * appeal;
      if (cat.movingT > 3) { gain -= R.steadyLoss; log.steady += dt; }
    } else {
      cat.stillT += dt;
      cat.sinceMove += dt;
      log.longestStill = Math.max(log.longestStill, cat.stillT);
      if (cat.stillT >= R.stopS && cat.movingT > 0) { // a dash has ended: judge it
        const moved = Math.hypot(pos.x - cat.anchor.x, pos.y - cat.anchor.y);
        const jump = moved >= R.jumpM && cat.movingT < 0.1;
        if (moved >= R.dashMinM && !jump) {
          const change = Math.abs(pos.x - cat.x) - Math.abs(cat.anchor.x - cat.x); // + away, - toward, ~0 across
          const away = change > 0.05, toward = change < -0.05;
          if (reachable) log.reachDashes += 1;
          if (reachable && away) log.away += 1;
          if (reachable && toward) log.toward += 1;
          if (reachable && (away || toward) && cat.t - cat.lastDashT >= R.dashEveryS) {
            const reflex = cat.stillBefore >= 2 ? R.reflexBoost : 0; // a still toy that suddenly moves
            gain += ((R.dashGain * (away ? 1 : R.towardShare) + reflex) * appeal) / dt;
            cat.lastDashT = cat.t;
            log.dashes += 1;
          }
        }
        cat.anchor = pos;
        cat.movingT = 0;
      }
      if (cat.stillT > 2) { gain -= R.stillLoss; log.still += dt; }
    }
    cat.highT = reachable ? 0 : cat.highT + dt;
    if (!reachable) log.highUp += dt;
    if (cat.highT > 3) cat.frustration = clamp(cat.frustration + R.outOfReachFrustration * dt);
    else cat.frustration = clamp(cat.frustration - R.frustrationFade * dt);
    cat.exposure[cat.toy] += dt;
  }
  cat.interest = clamp(cat.interest + gain * dt - cat.frustration * R.frustrationDrag * dt);

  // --- the hunt: watch, stalk (speeding up), chase, wiggle, pounce, then catch or miss ---
  cat.phaseT += dt;
  cat.speed = 0;
  const dx = pos.x - cat.x;
  if (speed > R.stillSpeed && Math.abs(pos.x - cat.x) > Math.abs(prev.x - cat.x) + 0.005) cat.lastFleeT = cat.t; // the toy is running away
  const fled = cat.t - cat.lastFleeT < 0.5; // it ran off within the last half second
  const live = cat.sinceMove < R.forgetS; // a toy that has stopped for good stops being prey
  if (Math.abs(dx) > 0.05 && cat.phase !== 'pounce' && cat.phase !== 'catch') cat.facing = Math.sign(dx);
  switch (cat.phase) {
    case 'watch':
    case 'bored':
      if (cat.interest < R.boredBelow) setPhase(cat, 'bored');
      else if (cat.interest > R.stalkAt && reachable && live) setPhase(cat, 'stalk');
      else setPhase(cat, 'watch');
      break;
    case 'frustrated':
      if (cat.phaseT > FRUSTRATED_S) setPhase(cat, 'watch');
      break;
    case 'stalk':
    case 'chase': {
      if (cat.interest < R.boredBelow) { setPhase(cat, 'bored'); break; }
      if (!reachable || !live) { setPhase(cat, 'watch'); break; }
      if (Math.abs(dx) < R.wiggleRange) { setPhase(cat, 'wiggle'); break; }
      // a toy that has run well out of range is chased; otherwise stalked, faster as the cat closes in
      if (Math.abs(dx) > R.chaseAt && fled) setPhase(cat, 'chase');
      else if (cat.phase === 'chase' && Math.abs(dx) < R.wiggleRange * 1.3) setPhase(cat, 'stalk');
      const closeness = 1 - clamp((Math.abs(dx) - R.wiggleRange) / 2.5);
      cat.speed = cat.phase === 'chase' ? R.chaseSpeed : 0.4 + (2 - 0.4) * closeness;
      cat.x += Math.sign(dx) * cat.speed * dt;
      if (cat.phase === 'chase') log.chase += dt;
      break;
    }
    case 'wiggle':
      if (cat.interest < R.boredBelow) { setPhase(cat, 'bored'); break; }
      if (!live) { setPhase(cat, 'watch'); break; }
      if (!reachable || Math.abs(dx) > R.wiggleRange * 1.4) { setPhase(cat, 'stalk'); break; }
      if (cat.phaseT > R.minWiggleS && (cat.stillT >= R.pauseToPounce || Math.abs(dx) < R.closePounceM || cat.phaseT >= R.wiggleLimit)) {
        cat.pounce = { fromX: cat.x, toX: pos.x };
        log.pounces += 1;
        cat.interest = clamp(cat.interest + R.pounceGain);
        setPhase(cat, 'pounce');
      }
      break;
    case 'pounce': {
      const f = clamp(cat.phaseT / POUNCE_S);
      cat.x = cat.pounce.fromX + (cat.pounce.toX - cat.pounce.fromX) * f;
      if (f >= 1) {
        cat.x = clamp(cat.x, EDGE_M, cat.roomW - EDGE_M);
        const onIt = Math.abs(pos.x - cat.x) < R.landM && reachable;
        if (onIt && cat.rand() < R.catchChance) {
          log.catches += 1;
          cat.missesInRow = 0;
          cat.frustration = 0;
          cat.interest = clamp(cat.interest + R.catchGain);
          log.events.push({ t: cat.t, kind: 'catch' });
          setPhase(cat, 'catch');
        } else {
          log.misses += 1;
          cat.missesInRow += 1;
          cat.frustration = clamp(cat.frustration + R.missFrustration);
          log.events.push({ t: cat.t, kind: 'miss', onIt });
          setPhase(cat, cat.missesInRow >= R.missesToFrustrated ? 'frustrated' : 'stalk');
          if (cat.phase === 'frustrated') cat.missesInRow = 0;
        }
      }
      break;
    }
    case 'catch':
      if (cat.phaseT > CATCH_HOLD_S) { setPhase(cat, 'watch'); cat.anchor = pos; cat.stillT = 0; cat.movingT = 0; }
      break;
  }
  cat.x = clamp(cat.x, EDGE_M, cat.roomW - EDGE_M); // keep the whole cat in the room
  cat.toyTime[cat.toy] += dt;
  if (cat.phase === 'bored') log.bored += dt;
  log.interestSum += cat.interest * dt;
  log.peak = Math.max(log.peak, cat.interest);
  cat.t += dt;
  return cat;
}

/** While the cat holds the toy after a catch, the toy is in its paws. */
export function holdsToy(cat) {
  return cat.phase === 'catch';
}

/** The end card: what happened this round, sorted into what helped and what cooled the cat. Keys match page.json endCard.
 *  `interest` is the round's average, kept for tests; the page does not show it as a score. */
export function summary(cat) {
  const L = cat.log;
  const raised = [];
  const bored = [];
  const score = Math.round((100 * L.interestSum) / Math.max(cat.t, DT));
  if (L.away >= 3) raised.push({ key: 'away', count: L.away });
  if (L.reachDashes >= 5) raised.push({ key: 'pauses', count: L.reachDashes });
  if (L.switches >= 1) raised.push({ key: 'switch', count: L.switches });
  if (L.catches >= 1) raised.push({ key: 'catch', count: L.catches });
  if (L.longestMove >= 5) bored.push({ key: 'steady', seconds: L.longestMove });
  if (L.toward >= 4 && L.toward > L.away) bored.push({ key: 'toward', count: L.toward });
  if (L.longestStill >= 4) bored.push({ key: 'still', seconds: L.longestStill });
  if (L.highUp >= 5) bored.push({ key: 'high', seconds: L.highUp });
  const longestToy = Math.max(...Object.values(cat.toyTime));
  if (longestToy >= 50) bored.push({ key: 'sameToy', seconds: longestToy });
  if (L.pounces === 0) bored.push({ key: 'noPounce', count: 0 });
  else if (L.catches === 0 && L.misses > 0) bored.push({ key: 'noCatch', count: L.misses });
  const toysUsed = Object.values(cat.toyTime).filter(s => s >= 1).length;
  return { interest: score, score, peak: Math.round(100 * L.peak), raised, bored, catches: L.catches, misses: L.misses, pounces: L.pounces, toysUsed };
}

/** Fill an end-card line: {n} seconds, {times} as once / twice / N times, {misses} as 1 miss / N misses. */
export function fill(text, r) {
  const c = r.count ?? 0;
  return text
    .replace('{n}', String(Math.round(r.seconds ?? 0)))
    .replace('{times}', c === 1 ? 'once' : c === 2 ? 'twice' : `${c} times`)
    .replace('{misses}', c === 1 ? '1 miss' : `${c} misses`);
}
