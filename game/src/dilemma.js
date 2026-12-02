// The choice box. Once a morning the garden always holds one decision that is sharper than the
// rest; this file finds it and writes it out with the real numbers, both sides, so the board never
// says "think about it" when it could say what the two moves actually cost.
//
// Every candidate is scored by how much it is worth getting right, and the best one is shown.

import { bedValue, cropOf, isRipe, currentSeason, quotaStatus } from './garden.js';
import { cropById, seasonPrice, stepsToRipe, CROPS, FAMILIES } from './crops.js';
import { yieldMultiplier, rotationPenalty, harvestDrain, clampTilth, DRY_MOISTURE, TIRED_TILTH } from './soil.js';
import { THREATS } from './threats.js';
import { toolById } from './tools.js';
import { DAYS_PER_SEASON, dayWithinSeason } from './weather.js';
import { seasonFavourite } from './market.js';

/** One choice, as the box draws it: a headline, two priced sides, and the rule it turns on. */
function choice(weight, headline, left, right, rule) {
  return { weight, headline, left, right, rule };
}

/** The water the garden is asking for this morning, against what the can holds. */
function waterChoice(state) {
  const thirsty = state.beds
    .map((bed, index) => ({ bed, index, crop: cropOf(bed) }))
    .filter((row) => row.crop !== null && row.bed.moisture < DRY_MOISTURE + 12 && !isRipe(row.bed));
  if (thirsty.length === 0 || state.can.water >= thirsty.length * 2) return null;
  const sorted = [...thirsty].sort((a, b) => bedValue(state, b.bed) - bedValue(state, a.bed));
  const best = sorted[0];
  const rest = sorted.slice(1);
  if (rest.length === 0) return null;
  const restValue = rest.reduce((sum, row) => sum + bedValue(state, row.bed), 0);
  return choice(
    60 + Math.abs(bedValue(state, best.bed) - restValue),
    `${state.can.water} CANS LEFT — ${thirsty.length} BEDS BELOW ${DRY_MOISTURE + 12}%`,
    { label: `Save the ${best.crop.name}`, detail: `bed ${best.index + 1} at ${best.bed.moisture}% — worth ${bedValue(state, best.bed)}c` },
    { label: `Save the other ${rest.length}`, detail: `beds ${rest.map((r) => r.index + 1).join(', ')} — ${restValue}c between them` },
    'a bed under 30% does not grow tonight',
  );
}

/** The rotation trap: the bed you want to replant is the bed that remembers the family. */
function rotationChoice(state) {
  const open = state.beds
    .map((bed, index) => ({ bed, index }))
    .filter((row) => row.bed.cropId === null && row.bed.lastFamily !== null);
  if (open.length === 0) return null;
  const spot = open.sort((a, b) => b.bed.tilth - a.bed.tilth)[0];
  const season = currentSeason(state).id;
  const held = CROPS.filter((crop) => (state.pouch[crop.id] ?? 0) > 0);
  const repeat = held.filter((crop) => crop.family === spot.bed.lastFamily)
    .sort((a, b) => seasonPrice(b, season) - seasonPrice(a, season))[0];
  const rotate = held.filter((crop) => crop.family !== spot.bed.lastFamily)
    .sort((a, b) => seasonPrice(b, season) - seasonPrice(a, season))[0];
  if (repeat === undefined || rotate === undefined) return null;
  const repeatTilth = clampTilth(spot.bed.tilth + rotationPenalty(repeat.family, spot.bed.lastFamily));
  const rotateTilth = clampTilth(spot.bed.tilth + rotationPenalty(rotate.family, spot.bed.lastFamily));
  const repeatPay = Math.round(seasonPrice(repeat, season) * yieldMultiplier(repeatTilth));
  const rotatePay = Math.round(seasonPrice(rotate, season) * yieldMultiplier(rotateTilth));
  return choice(
    70 + Math.abs(repeatPay - rotatePay) * 2,
    `BED ${spot.index + 1} REMEMBERS ${spot.bed.lastFamily.toUpperCase()} — SOIL AT ${spot.bed.tilth}%`,
    { label: `${repeat.name} again`, detail: `soil ${spot.bed.tilth}% → ${repeatTilth}%, pays ${repeatPay}c` },
    { label: `Rotate to ${rotate.name}`, detail: `soil ${spot.bed.tilth}% → ${rotateTilth}%, pays ${rotatePay}c` },
    'repeat a family and the bed loses 22 tilth; rotate and it loses 4',
  );
}

/**
 * The choice the game is really about: a bed is ripe, and lifting it leaves the soil remembering
 * that family. What goes in next is worth more than what comes out, and both sides are priced
 * here — the same crop again against the rotation.
 */
function liftChoice(state) {
  const ready = state.beds
    .map((bed, index) => ({ bed, index }))
    .filter((row) => isRipe(row.bed))
    .sort((a, b) => bedValue(state, b.bed) - bedValue(state, a.bed))[0];
  if (ready === undefined) return null;
  const crop = cropOf(ready.bed);
  const season = currentSeason(state).id;
  const lifted = bedValue(state, ready.bed);
  const afterLift = clampTilth(ready.bed.tilth + harvestDrain(crop.family));
  const sowable = CROPS.filter((next) => (state.pouch[next.id] ?? 0) > 0 && next.hates !== season);
  const again = sowable.filter((next) => next.family === crop.family)
    .sort((a, b) => seasonPrice(b, season) - seasonPrice(a, season))[0] ?? crop;
  const other = sowable.filter((next) => next.family !== crop.family)
    .sort((a, b) => seasonPrice(b, season) - seasonPrice(a, season))[0];
  if (other === undefined) return null;
  const againTilth = clampTilth(afterLift - 22);
  const otherTilth = clampTilth(afterLift - 4);
  const againPay = Math.round(seasonPrice(again, season) * yieldMultiplier(againTilth));
  const otherPay = Math.round(seasonPrice(other, season) * yieldMultiplier(otherTilth));
  return choice(
    95 + lifted,
    `BED ${ready.index + 1} IS RIPE — LIFT ${lifted}c, AND THE SOIL REMEMBERS ${FAMILIES[crop.family].name}`,
    { label: `${again.name} again`, detail: `soil ${afterLift}% → ${againTilth}%, next lift ${againPay}c` },
    { label: `Rotate to ${other.name}`, detail: `soil ${afterLift}% → ${otherTilth}%, next lift ${otherPay}c` },
    'a repeated family costs 22 soil, a rotation costs 4',
  );
}

/** A standing threat, priced against the tool that answers it. */
function threatChoice(state) {
  const hit = state.beds
    .map((bed, index) => ({ bed, index }))
    .filter((row) => row.bed.threat !== null && row.bed.cropId !== null)
    .sort((a, b) => bedValue(state, b.bed) - bedValue(state, a.bed))[0];
  if (hit === undefined) return null;
  const threat = THREATS[hit.bed.threat];
  const tool = toolById(threat.counter);
  const crop = cropOf(hit.bed);
  const value = bedValue(state, hit.bed);
  return choice(
    55 + value,
    `${threat.name} ON BED ${hit.index + 1} — ${threat.state.toUpperCase()}`,
    { label: `${tool.name} now`, detail: `${tool.cost}c, ${tool.does}` },
    { label: 'Leave it standing', detail: `${threat.toll} — the ${crop.name} is worth ${value}c` },
    `every threat has one counter: ${threat.name.toLowerCase()} → ${tool.name.toLowerCase()}`,
  );
}

/** The season's quota, when the days left stop being comfortable. */
function quotaChoice(state) {
  const { need, paid } = quotaStatus(state);
  const left = DAYS_PER_SEASON - dayWithinSeason(state.day) + 1;
  const short = need - paid;
  if (short <= 0 || left > 3) return null;
  const favourite = seasonFavourite(state);
  const fast = CROPS.filter((crop) => (state.pouch[crop.id] ?? 0) > 0)
    .sort((a, b) => stepsToRipe(a) - stepsToRipe(b))[0];
  if (favourite === null || fast === undefined) return null;
  const season = currentSeason(state);
  return choice(
    90 + short,
    `${season.name} WANTS ${short}c MORE IN ${left} ${left === 1 ? 'DAY' : 'DAYS'}`,
    { label: `Plant ${fast.name}`, detail: `ripe in ${stepsToRipe(fast)} watered days, pays ${seasonPrice(fast, season.id)}c` },
    { label: `Plant ${favourite.name}`, detail: `${season.name} pays 1.5× — ${seasonPrice(favourite, season.id)}c — in ${stepsToRipe(favourite)} days` },
    'miss a quota and the run ends there',
  );
}

/** A tired bed, priced against the compost that would save it. */
function soilChoice(state) {
  const tired = state.beds
    .map((bed, index) => ({ bed, index }))
    .filter((row) => row.bed.tilth < TIRED_TILTH)
    .sort((a, b) => a.bed.tilth - b.bed.tilth)[0];
  if (tired === undefined) return null;
  const compost = toolById('compost');
  const after = clampTilth(tired.bed.tilth + 28);
  const sample = cropById('tomato');
  const season = currentSeason(state).id;
  const now = Math.round(seasonPrice(sample, season) * yieldMultiplier(tired.bed.tilth));
  const then = Math.round(seasonPrice(sample, season) * yieldMultiplier(after));
  return choice(
    50 + (then - now) * 2,
    `BED ${tired.index + 1} IS TIRED — SOIL ${tired.bed.tilth}%`,
    { label: 'Dig in compost', detail: `${compost.cost}c now, soil → ${after}%` },
    { label: 'Leave it fallow', detail: '+13 soil a night, but the bed earns nothing' },
    `under ${TIRED_TILTH}% a bed pays a fraction and blight moves in`,
  );
}

/**
 * The choice the board shows this morning: the heaviest of the candidates, or a plain opening line
 * on a morning where nothing is pressing.
 */
export function currentDilemma(state) {
  const found = [quotaChoice(state), liftChoice(state), rotationChoice(state), threatChoice(state), waterChoice(state), soilChoice(state)]
    .filter((candidate) => candidate !== null)
    .sort((a, b) => b.weight - a.weight);
  if (found.length > 0) return found[0];
  const favourite = seasonFavourite(state);
  const season = currentSeason(state);
  return choice(
    0,
    `${season.name} IS QUIET — ${season.note.toUpperCase()}`,
    { label: `Plant ${favourite?.name ?? 'anything'}`, detail: `${season.name} pays it 1.5×` },
    { label: 'Rest a bed', detail: 'fallow soil climbs 13 a night' },
    'the soil remembers whatever you planted last',
  );
}
