// Running a command against the game. One function per thing a gardener can ask for, and one
// place where every refusal turns into the line the board shows — so the game never fails silently.

import { createGarden, plantSeed, waterBed, harvestBed, applyCounter, refillCan, cropOf, isRipe } from './garden.js';
import { CROPS } from './crops.js';
import { endDay } from './day.js';
import { sellBasket, buySeed } from './market.js';
import { toolById } from './tools.js';
import { INK } from './palette.js';
import { playPlant, playWater, playHarvest, playNight, playRefuse, toggleMute } from './audio.js';

/** Put a line on the board for a few seconds. */
function say(game, text, ink = INK.parchment) {
  game.view.toast = text;
  game.view.toastInk = ink;
  game.view.toastFrames = 170;
}

/** Report a result from garden.js: its refusal, or the good line that goes with it. */
function report(game, result, good, ink = INK.leaf) {
  if (result.ok) {
    say(game, good, ink);
    return true;
  }
  say(game, result.why, INK.alarm);
  playRefuse();
  return false;
}

/** Use the tool in hand (or the one named) on the selected bed. */
function useTool(game, toolId) {
  const state = game.state;
  if (toolId !== null) state.tool = toolId;
  const index = state.selectedBed;
  const bed = state.beds[index];
  const tool = toolById(state.tool);

  if (tool.id === 'trowel') {
    const result = plantSeed(state, index);
    if (report(game, result, `${CROPS.find((c) => c.id === state.seedChoice).name} sown in bed ${index + 1}`
      + (result.penalty <= -22 ? ` — same family again, soil ${result.penalty}` : ''),
      result.penalty <= -22 ? INK.alarm : INK.leaf)) playPlant();
    return;
  }
  if (tool.id === 'can') {
    const result = waterBed(state, index);
    if (report(game, result, `bed ${index + 1} watered to ${bed.moisture}%`, INK.water)) {
      playWater();
      game.view.pouringBed = index;
      game.view.pourFrames = 26;
    }
    return;
  }
  if (tool.id === 'basket') {
    const crop = cropOf(bed);
    const result = harvestBed(state, index);
    if (report(game, result, `${crop?.name ?? 'crop'} lifted — ${result.value}c into the basket`, INK.amber)) playHarvest();
    return;
  }
  const result = applyCounter(state, index, tool.id);
  if (report(game, result, `${tool.name} on bed ${index + 1} — ${tool.does}`, INK.rich)) playPlant();
}

/** Every command the game answers to, by name. */
const HANDLERS = {
  start: (game) => { game.screen = 'garden'; },
  restart: (game) => {
    game.state = createGarden(game.state.seed + 1);
    game.screen = 'garden';
  },
  moveSelection: (game, command) => {
    const count = game.state.beds.length;
    game.state.selectedBed = (game.state.selectedBed + command.step + count) % count;
  },
  useTool: (game, command) => useTool(game, command.tool),
  useToolOn: (game, command) => {
    game.state.selectedBed = command.bed;
    useTool(game, null);
  },
  chooseSeed: (game, command) => {
    game.state.seedChoice = command.crop;
    say(game, `${CROPS.find((c) => c.id === command.crop).name} chosen — press 1 to sow it`, INK.leaf);
  },
  seedStep: (game, command) => {
    const held = CROPS.filter((crop) => (game.state.pouch[crop.id] ?? 0) > 0);
    if (held.length === 0) return;
    const at = Math.max(0, held.findIndex((crop) => crop.id === game.state.seedChoice));
    game.state.seedChoice = held[(at + command.step + held.length) % held.length].id;
  },
  refill: (game) => {
    const result = refillCan(game.state);
    if (report(game, result, `can refilled — ${game.state.can.refills} refills left today`, INK.water)) playWater();
  },
  sell: (game) => {
    const result = sellBasket(game.state);
    report(game, result, `basket sold for ${result.total}c`, INK.amber);
    if (result.ok) playHarvest();
  },
  buySeed: (game, command) => {
    const result = buySeed(game.state, command.crop);
    const crop = CROPS.find((c) => c.id === command.crop);
    if (report(game, result, `${crop.name} seed bought for ${result.price}c`, INK.leaf)) {
      game.state.seedChoice = command.crop;
      playPlant();
    }
  },
  openMarket: (game) => { game.screen = 'market'; },
  closeMarket: (game) => { game.screen = 'garden'; },
  endDay: (game) => {
    endDay(game.state);
    playNight();
    game.screen = game.state.over !== null ? 'end' : 'night';
  },
  dismissNight: (game) => { game.screen = game.state.over !== null ? 'end' : 'garden'; },
  mute: () => { toggleMute(); },
};

/** Run one command. Unknown names are ignored, so a new key is never a crash. */
export function runCommand(game, command) {
  const handler = HANDLERS[command.name];
  if (handler !== undefined) handler(game, command);
}

/** Whether the selected bed holds something ripe, for the hint line. */
export function selectedIsRipe(state) {
  return isRipe(state.beds[state.selectedBed]);
}
