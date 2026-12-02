// The garden itself: six beds, the pouch, the basket, the can, and every action a gardener can
// take during a day. Nothing here advances time — day.js does that when the day is ended.

import { CROPS, cropById, stepsToRipe, seasonPrice } from './crops.js';
import { clampMoisture, clampTilth, rotationPenalty, harvestDrain, yieldMultiplier } from './soil.js';
import { CAN_CAPACITY, POUR_MOISTURE, REFILL_COST, REFILLS_PER_DAY, toolById } from './tools.js';
import { seasonOfDay, weatherForDay, quotaForSeason } from './weather.js';
import { makeRng } from './rng.js';

/** The garden is three beds wide and two deep: six beds, each big enough to read at a glance. */
export const BED_COLS = 3;
export const BED_COUNT = 6;

/** The coins a run opens with, named so the market can show where the purse came from. */
export const OPENING_PURSE = 52;

/** An empty bed, as the run starts it and as lifting a crop leaves it. */
function emptyBed(tilth) {
  return {
    cropId: null,
    steps: 0,
    moisture: 55,
    tilth,
    lastFamily: null,
    threat: null,
    cloche: 0,
    marigold: 0,
    mulched: false,
    plantedDay: 0,
    lostTo: null,
  };
}

/** A fresh run: day 1 of spring, a pouch of starter seed, an empty basket and a full can. */
export function createGarden(seed) {
  const rng = makeRng(seed);
  const state = {
    seed,
    rng,
    day: 1,
    coins: OPENING_PURSE,
    earned: 0,
    beds: [78, 64, 91, 55, 70, 46].map((tilth) => emptyBed(tilth)),
    pouch: { radish: 3, lettuce: 3, moonpea: 2, carrot: 2, tomato: 1, spinach: 1 },
    basket: {},
    can: { water: CAN_CAPACITY, refills: REFILLS_PER_DAY },
    tool: 'can',
    seedChoice: 'radish',
    selectedBed: 0,
    scarecrow: 0,
    quotaIndex: 0,
    settled: [null, null, null, null],
    night: null,
    over: null,
    ledger: [],
  };
  state.weather = weatherForDay(seed, state.day);
  state.forecast = [1, 2, 3].map((ahead) => weatherForDay(seed, state.day + ahead));
  return state;
}

/** The season the run is in today. */
export function currentSeason(state) {
  return seasonOfDay(state.day);
}

/**
 * The market's standing mark and what has been sold against it. Both are totals for the whole run
 * so far, so money a slow crop brings in late still counts toward the season it was sown in.
 */
export function quotaStatus(state) {
  return { need: quotaForSeason(state.quotaIndex), paid: state.earned };
}

/** The crop growing in a bed, or null for bare soil. */
export function cropOf(bed) {
  return bed.cropId === null ? null : cropById(bed.cropId);
}

/** Whether a bed's crop has reached RIPE and can be lifted. */
export function isRipe(bed) {
  const crop = cropOf(bed);
  return crop !== null && bed.steps >= stepsToRipe(crop);
}

/** What lifting this bed right now would pay: season price, soil share, aphid toll, all applied. */
export function bedValue(state, bed) {
  const crop = cropOf(bed);
  if (crop === null) return 0;
  const base = seasonPrice(crop, currentSeason(state).id);
  const withSoil = base * yieldMultiplier(bed.tilth);
  return Math.max(1, Math.round(bed.threat === 'aphids' ? withSoil * 0.5 : withSoil));
}

/** Put a line in the day's ledger, which the night report and the end screen read back. */
function note(state, text) {
  state.ledger.push({ day: state.day, text });
  if (state.ledger.length > 60) state.ledger.shift();
}

/**
 * Plant the chosen seed into a bed. The rotation penalty lands here, before anything grows: the
 * bed's remembered family decides how much tilth the planting costs.
 */
export function plantSeed(state, index) {
  const bed = state.beds[index];
  const crop = cropById(state.seedChoice);
  if (bed.cropId !== null) return { ok: false, why: 'that bed is already planted' };
  if ((state.pouch[crop.id] ?? 0) <= 0) return { ok: false, why: `no ${crop.name} seed left` };
  const penalty = rotationPenalty(crop.family, bed.lastFamily);
  state.pouch[crop.id] -= 1;
  bed.cropId = crop.id;
  bed.steps = 0;
  bed.plantedDay = state.day;
  bed.lostTo = null;
  bed.tilth = clampTilth(bed.tilth + penalty);
  note(state, penalty <= -22
    ? `${crop.name} after ${bed.lastFamily.toUpperCase()} again — soil down ${-penalty}`
    : `${crop.name} planted in bed ${index + 1}`);
  return { ok: true, penalty };
}

/** Pour one can into a bed. The can is the day's whole water budget; the well sells two refills. */
export function waterBed(state, index) {
  const bed = state.beds[index];
  if (state.can.water <= 0) return { ok: false, why: 'the can is empty — press R to refill' };
  state.can.water -= 1;
  bed.moisture = clampMoisture(bed.moisture + POUR_MOISTURE);
  return { ok: true };
}

/** Refill the can at the well, for coins, while the well has any left today. */
export function refillCan(state) {
  if (state.can.refills <= 0) return { ok: false, why: 'the well is dry until tomorrow' };
  if (state.coins < REFILL_COST) return { ok: false, why: `a refill costs ${REFILL_COST}c` };
  state.can.refills -= 1;
  state.coins -= REFILL_COST;
  state.can.water = CAN_CAPACITY;
  return { ok: true };
}

/** Lift a ripe crop into the basket, and leave the bed's memory of its family behind. */
export function harvestBed(state, index) {
  const bed = state.beds[index];
  const crop = cropOf(bed);
  if (crop === null) return { ok: false, why: 'nothing is planted there' };
  if (!isRipe(bed)) return { ok: false, why: `${crop.name} is not ripe yet` };
  const value = bedValue(state, bed);
  const held = state.basket[crop.id] ?? { count: 0, coins: 0 };
  state.basket[crop.id] = { count: held.count + 1, coins: held.coins + value };
  const drain = harvestDrain(crop.family);
  const remembered = crop.family;
  Object.assign(bed, emptyBed(clampTilth(bed.tilth + drain)), { moisture: bed.moisture });
  bed.lastFamily = remembered;
  note(state, `${crop.name} lifted — worth ${value}c, soil ${drain >= 0 ? '+' : ''}${drain}`);
  return { ok: true, value, crop };
}

/** Use one of the five counter tools on a bed, paying its cost and clearing what it answers. */
export function applyCounter(state, index, toolId) {
  const bed = state.beds[index];
  const tool = toolById(toolId);
  if (state.coins < tool.cost) return { ok: false, why: `${tool.name} costs ${tool.cost}c` };
  state.coins -= tool.cost;
  if (toolId === 'marigold') {
    bed.marigold = 3;
    if (bed.threat === 'aphids') bed.threat = null;
  } else if (toolId === 'compost') {
    bed.tilth = clampTilth(bed.tilth + 28);
    if (bed.threat === 'blight') bed.threat = null;
  } else if (toolId === 'cloche') {
    bed.cloche = 3;
  } else if (toolId === 'mulch') {
    bed.mulched = true;
    if (bed.threat === 'drought') bed.threat = null;
  } else if (toolId === 'scarecrow') {
    state.scarecrow = 6;
    for (const other of state.beds) if (other.threat === 'crows') other.threat = null;
  }
  note(state, `${tool.name} used on bed ${index + 1} — ${tool.cost}c`);
  return { ok: true, tool };
}

/** The seeds the pouch holds, in the order the pouch panel lists them. */
export function pouchRows(state) {
  return CROPS.filter((crop) => (state.pouch[crop.id] ?? 0) > 0)
    .map((crop) => ({ crop, count: state.pouch[crop.id] }));
}

/**
 * The crops the basket holds. A lifted crop keeps the coins it was worth in the ground — the soil
 * share and the aphid toll are already in them — so the basket is a bill, not a count.
 */
export function basketRows(state) {
  return CROPS.filter((crop) => (state.basket[crop.id]?.count ?? 0) > 0).map((crop) => {
    const held = state.basket[crop.id];
    return { crop, count: held.count, coins: held.coins, each: Math.round(held.coins / held.count) };
    // `each` is the average of the lifts, not a price: two beds of one crop pay what their own
    // soil was worth, so the row shows `avg` and `coins` is the exact sum.
  });
}

/** Everything the basket would fetch, in coins. */
export function basketValue(state) {
  return basketRows(state).reduce((sum, row) => sum + row.coins, 0);
}
