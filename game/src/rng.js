// Seeded random numbers, so a run replays exactly and a screenshot can be staged by seed alone.
// Nothing else in TILTH calls Math.random.

/** A deterministic 32-bit generator (mulberry32) over a single integer seed. */
export function makeRng(seed) {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    /** A float in [0, 1). */
    float: next,
    /** An integer in [lo, hi]. */
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    /** True with probability p. */
    chance: (p) => next() < p,
    /** One member of a non-empty array. */
    pick: (items) => items[Math.floor(next() * items.length)],
  };
}

/** The seed a run starts from: the ?seed= query value, else a fixed opening garden. */
export function seedFromQuery(search, fallback = 7) {
  const given = new URLSearchParams(search).get('seed');
  const parsed = Number.parseInt(given ?? '', 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}
