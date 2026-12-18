// Part colours, chosen from the Okabe-Ito set so they stay distinct for colour-blind readers.
// The same role keeps the same colour on every knot.
export const ROLE = {
  standing: { color: '#0072B2', label: 'Standing part' },
  working: { color: '#D55E00', label: 'Working end' },
  loop: { color: '#009E73', label: 'Loop' },
  loop2: { color: '#56B4E9', label: 'Second loop' },
  riding: { color: '#CC79A7', label: 'Riding turn' },
  other: { color: '#E69F00', label: 'Other rope' },
};

// part(role, name, note, ...ranges) where each range is [strandIndex, from, to] in rope fractions.
export const part = (role, name, note, ...ranges) => ({ role, name, note, color: ROLE[role].color, ranges });
