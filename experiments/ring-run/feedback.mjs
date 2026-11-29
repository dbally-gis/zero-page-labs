// Presentation follows judged results; it never decides whether a ring scored.
export function feedbackFor(event, streak) {
  const hit = event.kind !== 'miss';
  return {hit, tone:hit?'catch':'miss', points:hit?`+${event.points}`:'MISS',
    message:hit?`${event.kind==='risk'?'Little ring!':'Ring caught!'} +${event.points} · ${streak} in a row`:'MISS · No points — try the next pair'};
}
