// The calendar and the sky: four seasons of seven days, and the weather each day brings.
// A run is 28 days long and ends; nothing here is endless.

/** Days in one season, and so the width of one block of the calendar strip. */
export const DAYS_PER_SEASON = 7;
/** The whole run: four seasons, twenty-eight days. */
export const RUN_DAYS = 28;

/** The four seasons in order, with the ground and sky each paints the garden in. */
export const SEASONS = [
  { id: 'spring', name: 'SPRING', ink: '#8fd86f', ground: '#2b3a2a', note: 'wet ground, cheap seed' },
  { id: 'summer', name: 'SUMMER', ink: '#f0b93e', ground: '#3a3524', note: 'fruit pays, soil bakes' },
  { id: 'autumn', name: 'AUTUMN', ink: '#e07b3c', ground: '#3a2b22', note: 'roots pay, frost begins' },
  { id: 'winter', name: 'WINTER', ink: '#79b6e0', ground: '#232c38', note: 'little grows, the market pays dear' },
];

/** Every kind of day, with what it does to evaporation and what it threatens. */
export const WEATHERS = {
  clear: { id: 'clear', name: 'CLEAR', drain: 6, ink: '#f0b93e', glyph: 'sun' },
  cloud: { id: 'cloud', name: 'OVERCAST', drain: 2, ink: '#9aa7b4', glyph: 'cloud' },
  rain: { id: 'rain', name: 'RAIN', drain: -22, ink: '#6fb2e8', glyph: 'rain' },
  heat: { id: 'heat', name: 'HEATWAVE', drain: 20, ink: '#e2574c', glyph: 'heat' },
  frost: { id: 'frost', name: 'FROST NIGHT', drain: 4, ink: '#a9d8f5', glyph: 'frost' },
};

/** Which season day `day` (1-based) falls in. */
export function seasonOfDay(day) {
  return SEASONS[Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON))];
}

/** The day's number within its own season, 1-based. */
export function dayWithinSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/**
 * The weather for a day, hashed from the run's seed and the day number alone. It is not drawn from
 * the run's random stream, so asking for day 11's sky on day 8 gives the sky day 11 will actually
 * have: the three-day forecast on screen is a promise the night keeps.
 */
export function weatherForDay(seed, day) {
  let h = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(day + 1, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 13), 0x27d4eb2f);
  const roll = ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  const season = seasonOfDay(day).id;
  if (season === 'spring') return roll < 0.42 ? WEATHERS.rain : roll < 0.74 ? WEATHERS.cloud : WEATHERS.clear;
  if (season === 'summer') return roll < 0.26 ? WEATHERS.heat : roll < 0.44 ? WEATHERS.cloud : WEATHERS.clear;
  if (season === 'autumn') return roll < 0.3 ? WEATHERS.rain : roll < 0.52 ? WEATHERS.frost : WEATHERS.cloud;
  return roll < 0.52 ? WEATHERS.frost : roll < 0.8 ? WEATHERS.cloud : WEATHERS.clear;
}

/**
 * The coins the market wants to have seen by the last day of each season, counted from the start
 * of the run and not from the start of the season. It is cumulative on purpose: a crop sown in
 * summer and lifted in autumn still pays the summer it was sown in, which is what lets the slow,
 * rich crops be worth planting at all. Miss a mark and the run ends there.
 */
export function quotaForSeason(seasonIndex) {
  return [80, 140, 280, 350][seasonIndex];
}
