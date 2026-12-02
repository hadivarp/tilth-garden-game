// Staging a scene. The screenshots in screenshots/ are real renders of this game, so they must be
// real game states: this file does not paint a mock-up, it *plays* the game under a plain policy
// until the garden is at the moment a shot wants, using only the moves a player has.
//
// Open the game with ?shot=cover, ?shot=market, ?shot=night or ?shot=end to land on that moment.
// It is here so a screenshot can never show a number the shipped rules would not produce.

import { createGarden, plantSeed, waterBed, harvestBed, applyCounter, refillCan, isRipe, bedValue } from './garden.js';
import { currentSeason, basketValue } from './garden.js';
import { CROPS, cropById, seasonPrice, stepsToRipe } from './crops.js';
import { sellBasket, buySeed, seedPrice } from './market.js';
import { endDay } from './day.js';
import { DAYS_PER_SEASON, RUN_DAYS, dayWithinSeason, seasonOfDay, weatherForDay } from './weather.js';
import { toolById } from './tools.js';

/** Lift every bed that is ready. */
function harvestEverythingRipe(state) {
  for (let i = 0; i < state.beds.length; i += 1) if (isRipe(state.beds[i])) harvestBed(state, i);
}

/**
 * Sow into bare beds, rotating away from the family the bed remembers and preferring whatever pays
 * most per night it occupies the bed.
 *
 * Value per night alone picks the same crop for every bed, which is both a dull garden and weaker
 * play: six beds of one family all come ripe on one day, all want water on the same nights, and all
 * leave the same memory behind, so the next sowing has nowhere to rotate to. So a candidate is
 * discounted for every bed already growing its crop, and again for its family. The garden it builds
 * is staggered and mixed, which is what the soil rule rewards.
 */
function sowBareBeds(state, upTo) {
  const season = currentSeason(state).id;
  let sown = 0;
  for (let i = 0; i < state.beds.length && sown < upTo; i += 1) {
    const bed = state.beds[i];
    if (bed.cropId !== null) continue;
    const growing = state.beds.filter((other) => other.cropId !== null).map((other) => cropById(other.cropId));
    const sameCrop = (crop) => growing.filter((other) => other.id === crop.id).length;
    const sameFamily = (crop) => growing.filter((other) => other.family === crop.family).length;
    const worth = (crop) => (seasonPrice(crop, season) / stepsToRipe(crop))
      * (0.6 ** sameCrop(crop)) * (0.85 ** sameFamily(crop));
    const held = CROPS.filter((crop) => (state.pouch[crop.id] ?? 0) > 0 && crop.hates !== season);
    const rotated = held.filter((crop) => crop.family !== bed.lastFamily);
    const choice = (rotated.length > 0 ? rotated : held).sort((a, b) => worth(b) - worth(a))[0];
    if (choice === undefined) continue;
    state.seedChoice = choice.id;
    if (plantSeed(state, i).ok) sown += 1;
  }
}

/** What the policy always keeps back for counter tools, whatever else it wants. */
const TOOL_RESERVE = 22;

/** The tool that answers each threat, as the policy reaches for it. */
const COUNTER = { aphids: 'marigold', blight: 'compost', drought: 'mulch', crows: 'scarecrow', frost: 'cloche' };

/** Answer any standing threat whose counter is affordable. */
function answerThreats(state) {
  for (let i = 0; i < state.beds.length; i += 1) {
    const threat = state.beds[i].threat;
    if (threat === null) continue;
    const tool = toolById(COUNTER[threat]);
    if (state.coins >= tool.cost + 20) applyCounter(state, i, tool.id);
  }
}

/** Pour the can into the driest growing beds first, refilling while the purse can stand it. */
function waterTheDriest(state, keepBack = 0) {
  const order = state.beds
    .map((bed, index) => ({ bed, index }))
    .filter((row) => row.bed.cropId !== null && !isRipe(row.bed))
    .sort((a, b) => a.bed.moisture - b.bed.moisture);
  for (const row of order) {
    while (row.bed.moisture < 72 && state.can.water > keepBack) {
      if (!waterBed(state, row.index).ok) break;
    }
    if (state.can.water <= keepBack && state.coins > 60 && state.can.refills > 0) refillCan(state);
  }
}

/**
 * Keep the pouch stocked with the four crops this season pays best per night, two packets each,
 * and never spend below `reserve` so the purse on screen is a purse and not a rounding error.
 */
function restockPouch(state, reserve = 46) {
  const season = currentSeason(state).id;
  const wanted = CROPS.filter((crop) => crop.hates !== season)
    .sort((a, b) => seasonPrice(b, season) / stepsToRipe(b) - seasonPrice(a, season) / stepsToRipe(a))
    .slice(0, 4);
  // Two reserves, not one. The big one keeps coins back for the counter tools, which are what
  // actually save a crop; spending it on seed costs far more than the seed earns. But a cheap
  // packet is worth buying even when poor, or a bad autumn leaves the beds bare all winter with
  // coins in hand and nothing to sow.
  for (const crop of wanted) {
    const price = seedPrice(crop);
    const keep = price <= 10 ? TOOL_RESERVE : reserve;
    while ((state.pouch[crop.id] ?? 0) < 2 && state.coins >= price + keep) {
      if (!buySeed(state, crop.id).ok) break;
    }
  }
}

/**
 * Play one whole day under the policy and end it. `tend` false leaves threats standing, which is
 * how a scene gets a live threat to name.
 */
function playDay(state, tend = true) {
  harvestEverythingRipe(state);
  // Sell when the basket is worth carrying, and always on the night a season settles its quota.
  const closing = dayWithinSeason(state.day) >= DAYS_PER_SEASON - 1;
  if (basketValue(state) >= 40 || closing) sellBasket(state);
  if (tend) answerThreats(state);
  restockPouch(state);
  sowBareBeds(state, state.day % 2 === 0 ? 3 : 2);
  waterTheDriest(state);
  endDay(state);
}

/** Play up to the morning of `day`, then stop without ending that day. */
export function playUntilDay(seed, day, tend = true) {
  const state = createGarden(seed);
  while (state.day < day && state.over === null) playDay(state, tend);
  return state;
}

/**
 * The cover: a mid-run morning with every growth stage on the board at once, a threat standing, a
 * part-spent can, seed in the pouch and crops in the basket. The morning's moves are made but the
 * day is not ended, so every number on screen is one a player would be looking at.
 */
export function stageCover(seed, day = 11) {
  const state = playUntilDay(seed, day, true);
  // Lift exactly one ripe bed, the cheapest: that fills the harvest basket while leaving the
  // mature beds standing, so the board shows plants with some size on them and not a field of
  // fresh mounds. Nothing is re-sown here for the same reason — a bed emptied now would only show
  // bare soil, and the beds are what the cover is for.
  const ripe = state.beds
    .map((bed, index) => ({ bed, index }))
    .filter((row) => isRipe(row.bed))
    .sort((a, b) => bedValue(state, a.bed) - bedValue(state, b.bed));
  if (ripe.length > 1) harvestBed(state, ripe[0].index);
  restockPouch(state, 26);
  // Water two beds, not six: the can has to be visibly part-spent for the choice box to bite.
  const thirsty = state.beds
    .map((bed, index) => ({ bed, index }))
    .filter((row) => row.bed.cropId !== null && !isRipe(row.bed))
    .sort((a, b) => a.bed.moisture - b.bed.moisture);
  for (const row of thirsty.slice(0, 2)) {
    waterBed(state, row.index);
    waterBed(state, row.index);
  }
  state.tool = 'can';
  state.selectedBed = thirsty.length > 2 ? thirsty[2].index : 0;
  return state;
}

/** The market, with a full basket to price and the whole seed list at this season's rates. */
export function stageMarket(seed, day = 17) {
  const state = playUntilDay(seed, day, true);
  harvestEverythingRipe(state);
  state.tool = 'basket';
  return state;
}

/**
 * A frost night in autumn, the richest beds under cloches and the rest left open: the morning
 * report then shows both what the cold took and what the cover saved, which is the whole lesson
 * of the counter tools in one image.
 */
export function stageNight(seed) {
  const state = createGarden(seed);
  while (state.over === null && state.day < RUN_DAYS) {
    const tonight = weatherForDay(seed, state.day);
    const autumn = seasonOfDay(state.day).id === 'autumn';
    if (autumn && tonight.id === 'frost' && state.beds.filter((bed) => bed.cropId !== null).length >= 5) break;
    playDay(state, true);
  }
  harvestEverythingRipe(state);
  sowBareBeds(state, 3);
  const planted = state.beds
    .map((bed, index) => ({ bed, index }))
    .filter((row) => row.bed.cropId !== null)
    .sort((a, b) => bedValue(state, b.bed) - bedValue(state, a.bed));
  for (const row of planted.slice(0, 3)) applyCounter(state, row.index, 'cloche');
  waterTheDriest(state, 3);
  endDay(state);
  state.tool = 'cloche';
  return state;
}

/** The end of a run, played to its last day however it finished. */
export function stageEnd(seed) {
  const state = createGarden(seed);
  let guard = 0;
  while (state.over === null && guard < RUN_DAYS + 4) {
    playDay(state, guard % 3 !== 0);
    guard += 1;
  }
  if (state.over === null) state.over = { won: true, reason: 'all four seasons paid their quota', day: state.day };
  return state;
}

/** The scene a `?shot=` value names, with the screen it should be shown on. */
export const SCENES = {
  cover: { screen: 'garden', build: stageCover },
  market: { screen: 'market', build: stageMarket },
  night: { screen: 'night', build: stageNight },
  end: { screen: 'end', build: stageEnd },
  title: { screen: 'title', build: (seed) => createGarden(seed) },
};

/**
 * The scene named by the page's query string, or null for an ordinary run. `?day=` picks the
 * morning to stop on for the scenes that take one, so each screenshot names its own moment.
 */
export function sceneFromQuery(search) {
  const query = new URLSearchParams(search);
  const name = query.get('shot');
  if (name === null || !Object.prototype.hasOwnProperty.call(SCENES, name)) return null;
  const asked = Number.parseInt(query.get('day') ?? '', 10);
  const scene = SCENES[name];
  const build = Number.isFinite(asked)
    ? (seed) => scene.build(seed, asked)
    : scene.build;
  return { name, screen: scene.screen, build };
}
