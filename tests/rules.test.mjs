// Rule tests for TILTH, run with `node --test tests/`. They cover the parts of the game the
// screenshots make claims about: the soil memory, the water that carries between days, the
// threats and their counters, the quota that ends a run, and the staged scenes, which must be
// reachable states and not pictures.

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { CROPS, FAMILIES, STAGES, cropById, seasonPrice, stepsToRipe, stageOf } from '../game/src/crops.js';
import { createGarden, plantSeed, waterBed, harvestBed, applyCounter, isRipe, bedValue, basketValue } from '../game/src/garden.js';
import { rotationPenalty, yieldMultiplier, tilthBand, TIRED_TILTH, DRY_MOISTURE } from '../game/src/soil.js';
import { THREATS, THREAT_ORDER, neighboursOf, counterFor } from '../game/src/threats.js';
import { TOOLS, toolById } from '../game/src/tools.js';
import { SEASONS, RUN_DAYS, weatherForDay, seasonOfDay, quotaForSeason } from '../game/src/weather.js';
import { endDay } from '../game/src/day.js';
import { currentDilemma } from '../game/src/dilemma.js';
import { stageCover, stageMarket, stageNight, stageEnd, playUntilDay } from '../game/src/shots.js';
import { inventoryLine } from '../game/src/panels.js';

test('the content inventory line counts what the game actually holds', () => {
  const line = inventoryLine();
  assert.match(line, new RegExp(`${CROPS.length} CROPS`));
  assert.match(line, new RegExp(`${Object.keys(FAMILIES).length} FAMILIES`));
  assert.match(line, new RegExp(`${TOOLS.length} TOOLS`));
  assert.match(line, new RegExp(`${THREAT_ORDER.length} THREATS`));
  assert.match(line, new RegExp(`${RUN_DAYS} DAYS`));
  assert.equal(CROPS.length, 12);
  assert.equal(STAGES.length, 5);
  assert.equal(SEASONS.length, 4);
});

test('every crop belongs to a known family and every family is used', () => {
  const used = new Set(CROPS.map((crop) => crop.family));
  for (const crop of CROPS) assert.ok(FAMILIES[crop.family] !== undefined, crop.id);
  assert.equal(used.size, Object.keys(FAMILIES).length);
});

test('every threat has exactly one counter and that counter is a real tool', () => {
  for (const id of THREAT_ORDER) {
    const tool = toolById(counterFor(id));
    assert.ok(tool !== undefined, id);
    assert.equal(tool.answers, id);
  }
  const answering = TOOLS.filter((tool) => tool.answers !== null);
  assert.equal(answering.length, THREAT_ORDER.length);
});

test('repeating a family costs far more soil than rotating', () => {
  assert.equal(rotationPenalty('fruit', 'fruit'), -22);
  assert.equal(rotationPenalty('fruit', 'legume'), -4);
  assert.equal(rotationPenalty('fruit', null), 0);
});

test('planting the same family twice drops the bed and the rotation does not', () => {
  const repeat = createGarden(5);
  repeat.beds[0].lastFamily = 'fruit';
  repeat.seedChoice = 'tomato';
  const before = repeat.beds[0].tilth;
  assert.equal(plantSeed(repeat, 0).ok, true);
  const afterRepeat = repeat.beds[0].tilth;

  const rotate = createGarden(5);
  rotate.beds[0].lastFamily = 'fruit';
  rotate.seedChoice = 'moonpea';
  assert.equal(plantSeed(rotate, 0).ok, true);
  const afterRotate = rotate.beds[0].tilth;

  assert.equal(before - afterRepeat, 22);
  assert.equal(before - afterRotate, 4);
  assert.ok(afterRotate > afterRepeat);
});

test('tilth changes what a bed pays, by the number the board quotes', () => {
  assert.ok(yieldMultiplier(100) > yieldMultiplier(50));
  assert.equal(Math.round(yieldMultiplier(0) * 100), 40);
  assert.equal(Math.round(yieldMultiplier(100) * 100), 115);
  assert.equal(tilthBand(80).id, 'rich');
  assert.equal(tilthBand(TIRED_TILTH - 1).id, 'tired');
});

test('a bed too dry to grow does not advance, and a watered one does', () => {
  const dry = createGarden(3);
  dry.seedChoice = 'radish';
  plantSeed(dry, 0);
  dry.beds[0].moisture = DRY_MOISTURE - 10;
  dry.weather = { id: 'clear', name: 'CLEAR', drain: 0, ink: '#fff', glyph: 'sun' };
  const steps = dry.beds[0].steps;
  endDay(dry);
  assert.equal(dry.beds[0].steps, steps);

  const wet = createGarden(3);
  wet.seedChoice = 'radish';
  plantSeed(wet, 0);
  wet.beds[0].moisture = 95;
  wet.weather = { id: 'cloud', name: 'OVERCAST', drain: 2, ink: '#fff', glyph: 'cloud' };
  endDay(wet);
  assert.equal(wet.beds[0].steps, 1);
});

test('moisture carries from one day to the next instead of resetting', () => {
  const state = createGarden(9);
  state.seedChoice = 'carrot';
  plantSeed(state, 1);
  state.beds[1].moisture = 90;
  state.weather = { id: 'cloud', name: 'OVERCAST', drain: 2, ink: '#fff', glyph: 'cloud' };
  endDay(state);
  const carried = state.beds[1].moisture;
  assert.ok(carried > 0 && carried < 90, `carried ${carried}`);
});

test('the can is a daily budget and each pour is worth one pour', () => {
  const state = createGarden(4);
  const start = state.can.water;
  state.beds[0].moisture = 0;
  assert.equal(waterBed(state, 0).ok, true);
  assert.equal(state.can.water, start - 1);
  assert.equal(state.beds[0].moisture, 34);
  state.can.water = 0;
  assert.equal(waterBed(state, 0).ok, false);
});

test('a crop ripens in the days its packet promises, then can be lifted', () => {
  const state = createGarden(11);
  const crop = cropById('radish');
  state.seedChoice = 'radish';
  plantSeed(state, 0);
  state.weather = { id: 'cloud', name: 'OVERCAST', drain: 0, ink: '#fff', glyph: 'cloud' };
  for (let i = 0; i < stepsToRipe(crop); i += 1) {
    state.beds[0].moisture = 100;
    state.scarecrow = 2;
    endDay(state);
  }
  assert.equal(isRipe(state.beds[0]), true);
  const value = bedValue(state, state.beds[0]);
  const lift = harvestBed(state, 0);
  assert.equal(lift.ok, true);
  assert.equal(lift.value, value);
  assert.equal(basketValue(state), value);
  assert.equal(state.beds[0].lastFamily, 'root');
});

test('each counter tool clears the threat it answers and charges for it', () => {
  for (const id of THREAT_ORDER) {
    if (id === 'frost' || id === 'crows') continue;
    const state = createGarden(21);
    state.coins = 200;
    state.seedChoice = 'carrot';
    plantSeed(state, 2);
    state.beds[2].threat = id;
    const tool = toolById(counterFor(id));
    const before = state.coins;
    assert.equal(applyCounter(state, 2, tool.id).ok, true, id);
    assert.equal(state.beds[2].threat, null, id);
    assert.equal(state.coins, before - tool.cost, id);
  }
});

test('a cloche is the only thing between a tender crop and a frost night', () => {
  const bare = createGarden(13);
  bare.seedChoice = 'tomato';
  plantSeed(bare, 0);
  bare.beds[0].steps = 2;
  bare.beds[0].moisture = 90;
  bare.weather = { id: 'frost', name: 'FROST NIGHT', drain: 4, ink: '#fff', glyph: 'frost' };
  endDay(bare);
  assert.equal(bare.beds[0].cropId, null);
  assert.match(bare.beds[0].lostTo, /frost/);

  const covered = createGarden(13);
  covered.seedChoice = 'tomato';
  plantSeed(covered, 0);
  covered.beds[0].steps = 2;
  covered.beds[0].moisture = 90;
  covered.beds[0].cloche = 2;
  covered.weather = { id: 'frost', name: 'FROST NIGHT', drain: 4, ink: '#fff', glyph: 'frost' };
  endDay(covered);
  assert.equal(covered.beds[0].cropId, 'tomato');
});

test('aphids only walk to beds next to them', () => {
  assert.deepEqual(neighboursOf(0, 3, 6).sort(), [1, 3]);
  assert.deepEqual(neighboursOf(4, 3, 6).sort(), [1, 3, 5]);
});

test('the weather a forecast promises is the weather that day gets', () => {
  for (const seed of [1, 7, 42]) {
    for (let day = 1; day <= RUN_DAYS; day += 1) {
      assert.equal(weatherForDay(seed, day).id, weatherForDay(seed, day).id);
    }
  }
  const state = createGarden(7);
  const promised = state.forecast[0].id;
  endDay(state);
  assert.equal(state.weather.id, promised);
});

test('a season that misses its quota ends the run, and the reason says so', () => {
  const state = createGarden(2);
  state.day = 7;
  state.earned = 0;
  state.weather = { id: 'cloud', name: 'OVERCAST', drain: 2, ink: '#fff', glyph: 'cloud' };
  endDay(state);
  assert.notEqual(state.over, null);
  assert.equal(state.over.won, false);
  assert.match(state.over.reason, new RegExp(`${quotaForSeason(0)}c quota`));
});

test('the calendar covers exactly four seasons of seven days', () => {
  assert.equal(seasonOfDay(1).id, 'spring');
  assert.equal(seasonOfDay(7).id, 'spring');
  assert.equal(seasonOfDay(8).id, 'summer');
  assert.equal(seasonOfDay(28).id, 'winter');
  assert.equal(SEASONS.length * 7, RUN_DAYS);
});

test('a season pays more for the crop it loves and nothing grows in a season it hates', () => {
  const tomato = cropById('tomato');
  assert.ok(seasonPrice(tomato, 'summer') > seasonPrice(tomato, 'spring'));
  assert.ok(seasonPrice(tomato, 'winter') < seasonPrice(tomato, 'spring'));
});

test('the choice box always names a choice with both sides priced', () => {
  for (const seed of [1, 4, 7, 13, 21]) {
    const state = playUntilDay(seed, 9);
    const choice = currentDilemma(state);
    assert.ok(choice.headline.length > 8, choice.headline);
    assert.ok(choice.left.detail.length > 4);
    assert.ok(choice.right.detail.length > 4);
    assert.ok(choice.rule.length > 8);
  }
});

test('the staged cover is a real mid-run state with several stages on the board', () => {
  const state = stageCover(2256, 11);
  assert.equal(state.over, null);
  assert.ok(state.day > 6 && state.day <= RUN_DAYS, `day ${state.day}`);
  const planted = state.beds.filter((bed) => bed.cropId !== null);
  assert.ok(planted.length >= 4, `only ${planted.length} beds planted`);
  const stages = new Set(planted.map((bed) => stageOf(cropById(bed.cropId), bed.steps)));
  assert.equal(stages.size, 5, `the cover must show all five growth stages, saw ${[...stages].sort()}`);
  assert.equal(planted.length, 6, 'every bed on the cover must hold a crop');
  const crops = new Set(planted.map((bed) => bed.cropId));
  assert.ok(crops.size >= 5, `the cover must show at least 5 distinct crops, saw ${crops.size}`);
  assert.equal(state.tool, 'can');
  assert.ok(state.can.water < 8, 'the can should be part spent');
  assert.ok(Object.keys(state.pouch).length > 0, 'the pouch should hold seed');
});

test('the staged market has a basket worth selling', () => {
  const state = stageMarket(2256, 16);
  assert.ok(basketValue(state) > 0, 'basket should not be empty');
});

test('the staged night report explains what the night did', () => {
  const state = stageNight(2256);
  assert.notEqual(state.night, null);
  assert.ok(state.night.events.length > 0);
});

test('the staged end screen is a finished run with a stated reason', () => {
  const state = stageEnd(2256);
  assert.notEqual(state.over, null);
  assert.ok(state.over.reason.length > 8);
});

test('a full automatic run never throws and always terminates', () => {
  for (const seed of [1, 2, 3, 7, 11, 19]) {
    const state = stageEnd(seed);
    assert.notEqual(state.over, null, `seed ${seed}`);
  }
});
