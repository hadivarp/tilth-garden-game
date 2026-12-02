// The five things that go wrong in a garden, and the one counter each of them has.
// Every threat names its own counter on the bed it sits on, so the board always says what to do.

/**
 * Each threat: what it does at night, which tool answers it, and the words the bed badge and the
 * night report use. `counter` is a tool id from tools.js — exactly one tool per threat.
 */
export const THREATS = {
  aphids: {
    id: 'aphids',
    name: 'APHIDS',
    ink: '#b7d94b',
    counter: 'marigold',
    state: 'spreading nightly',
    fix: 'plant a marigold border',
    toll: 'halves what the bed pays',
  },
  blight: {
    id: 'blight',
    name: 'BLIGHT',
    ink: '#9a6fd4',
    counter: 'compost',
    state: 'a stage back each night',
    fix: 'dig in compost',
    toll: 'drags the crop back toward seed',
  },
  frost: {
    id: 'frost',
    name: 'FROST',
    ink: '#a9d8f5',
    counter: 'cloche',
    state: 'frost falls tonight',
    fix: 'set a cloche over the bed',
    toll: 'kills a tender crop outright',
  },
  crows: {
    id: 'crows',
    name: 'CROWS',
    ink: '#8e96a3',
    counter: 'scarecrow',
    state: 'circling the ripe beds',
    fix: 'raise the scarecrow',
    toll: 'takes a ripe crop before morning',
  },
  drought: {
    id: 'drought',
    name: 'DROUGHT',
    ink: '#e2574c',
    counter: 'mulch',
    state: 'drying out overnight',
    fix: 'lay mulch on the bed',
    toll: 'empties the bed of water overnight',
  },
};

/** The threats in the order the legend and the inventory line list them. */
export const THREAT_ORDER = ['aphids', 'blight', 'frost', 'crows', 'drought'];

/** The tool that answers a threat, by threat id. */
export function counterFor(threatId) {
  return THREATS[threatId].counter;
}

/** The beds either side of bed `index` in a `cols`-wide garden: where aphids go next. */
export function neighboursOf(index, cols, total) {
  const found = [];
  const row = Math.floor(index / cols);
  if (index % cols > 0) found.push(index - 1);
  if (index % cols < cols - 1 && index + 1 < total) found.push(index + 1);
  if (index - cols >= 0) found.push(index - cols);
  if (index + cols < total) found.push(index + cols);
  return found.filter((i) => Math.floor(i / cols) !== row || Math.abs(i - index) === 1);
}

/**
 * The threat a bed should be showing right now, or null. A bed holds at most one standing threat
 * (`bed.threat`); a frost night is shown on every tender bed that has no cloche, because it is the
 * sky's threat and not the bed's.
 */
export function visibleThreat(bed, frostTonight, cropIsTender) {
  if (bed.threat !== null) return THREATS[bed.threat];
  if (frostTonight && cropIsTender && bed.cloche === 0) return THREATS.frost;
  return null;
}
