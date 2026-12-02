// Soil memory — the one rule the whole game turns on.
//
// Every bed remembers the family of the last crop lifted from it. Plant the same family again and
// the bed's tilth falls hard; rotate to another family and it falls a little; plant a legume, or
// leave the bed fallow for a night, and it climbs back. Tilth is a direct multiplier on what the
// bed pays, so the obvious move — replant whatever earned most — is the move that ruins the bed.
//
// Moisture lives here too, because it is the other thing a bed carries from one day to the next.

import { FAMILIES } from './crops.js';

/** Tilth runs 0–100. Below this a bed is TIRED: it pays badly and blight takes hold in it. */
export const TIRED_TILTH = 38;
/** A bed drier than this will not advance its crop a stage overnight. */
export const DRY_MOISTURE = 30;

/**
 * What planting `family` into a bed that last grew `lastFamily` does to its tilth, before the crop
 * is lifted. Repeating a family is the punished move; the first planting of a fresh bed is free.
 */
export function rotationPenalty(family, lastFamily) {
  if (lastFamily === null) return 0;
  if (family === lastFamily) return -22;
  return -4;
}

/** What lifting a ripe crop of `family` leaves behind in the bed: legumes give, fruit takes. */
export function harvestDrain(family) {
  return FAMILIES[family].feeds;
}

/** A night with nothing planted: the bed rests and recovers. */
export const FALLOW_RECOVERY = 13;

/** Tilth kept inside 0–100 whatever the arithmetic asked for. */
export function clampTilth(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * The share of a crop's price a bed actually pays, from its tilth: a dead bed pays 40%, a perfect
 * bed pays 115%. This is the number the dilemma box quotes.
 */
export function yieldMultiplier(tilth) {
  return 0.4 + 0.75 * (tilth / 100);
}

/** The tilth band shown on a bed, for its colour and its label. */
export function tilthBand(tilth) {
  if (tilth >= 75) return { id: 'rich', label: 'RICH SOIL', ink: '#63cbb4' };
  if (tilth >= TIRED_TILTH) return { id: 'fair', label: 'FAIR SOIL', ink: '#e8a33d' };
  return { id: 'tired', label: 'TIRED SOIL', ink: '#e2574c' };
}

/**
 * Overnight evaporation for one bed: its crop's thirst, plus whatever the weather adds, less what
 * mulch holds back. Beds carry their moisture into the next morning — this is the only thing that
 * empties them.
 */
export function evaporation(bed, crop, weatherDrain) {
  const thirst = crop === null ? 5 : crop.thirst * 11;
  const held = bed.mulched ? 0.55 : 1;
  return Math.round((thirst + weatherDrain) * held);
}

/** Moisture kept inside 0–100. */
export function clampMoisture(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}
