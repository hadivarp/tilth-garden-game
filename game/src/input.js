// Keyboard and mouse, turned into named commands. This file knows nothing about the rules: it
// reads a key or a click, works out which bed or which row it landed on, and hands a command name
// to commands.js. Every action is one key, so planting, watering and lifting answer at once.

import { BEDS, RAIL, bedAt, toBoard, fitBoard } from './layout.js';
import { toolForKey } from './tools.js';
import { pouchRows } from './garden.js';
import { CROPS } from './crops.js';

/** The arrow keys, as a step through the three-wide, two-deep grid. */
const ARROWS = {
  ArrowLeft: -1, ArrowRight: 1, ArrowUp: -BEDS.cols, ArrowDown: BEDS.cols,
  a: -1, d: 1, w: -BEDS.cols, s: BEDS.cols,
};

/** The command a key press means, or null. `screen` decides, because SPACE means four things. */
export function commandForKey(key, screen) {
  if (screen === 'title') return key === ' ' ? { name: 'start' } : null;
  if (screen === 'night') return key === ' ' || key === 'Enter' ? { name: 'dismissNight' } : null;
  if (screen === 'end') return key === ' ' || key === 'r' ? { name: 'restart' } : null;
  if (screen === 'market') {
    if (key === 'b' || key === 'Escape' || key === ' ') return { name: 'closeMarket' };
    if (key === 's') return { name: 'sell' };
    return null;
  }
  const tool = toolForKey(key);
  if (tool !== null) return { name: 'useTool', tool: tool.id };
  if (key === ' ') return { name: 'endDay' };
  if (key === 'q') return { name: 'seedStep', step: -1 };
  if (key === 'e') return { name: 'seedStep', step: 1 };
  if (key === 'r') return { name: 'refill' };
  if (key === 'b') return { name: 'openMarket' };
  if (key === 'm') return { name: 'mute' };
  if (key === 'Enter') return { name: 'useTool', tool: null };
  if (Object.prototype.hasOwnProperty.call(ARROWS, key)) return { name: 'moveSelection', step: ARROWS[key] };
  return null;
}

/** The command a click at board coordinates means on the garden screen. */
export function commandForGardenClick(state, bx, by) {
  const bed = bedAt(bx, by, state.beds.length);
  if (bed !== null) return { name: 'useToolOn', bed };
  if (bx >= RAIL.x && bx <= RAIL.x + RAIL.w) {
    const rows = pouchRows(state);
    const index = Math.floor((by - (RAIL.pouch.y + 36)) / 27);
    if (index >= 0 && index < Math.min(rows.length, 7)) return { name: 'chooseSeed', crop: rows[index].crop.id };
    if (by >= RAIL.basket.y && by <= RAIL.basket.y + RAIL.basket.h) return { name: 'sell' };
    if (by >= RAIL.quota.y && by <= RAIL.quota.y + RAIL.quota.h) return { name: 'openMarket' };
  }
  return null;
}

/** The command a click means on the market screen: a seed row buys a packet. */
export function commandForMarketClick(bx, by) {
  if (bx >= 96 && bx <= 944) {
    const index = Math.round((by - 254 + 24) / 42 - 0.5);
    if (index >= 0 && index < CROPS.length) return { name: 'buySeed', crop: CROPS[index].id };
  }
  if (bx >= 984 && by >= 164 && by <= 516) return { name: 'sell' };
  return { name: 'closeMarket' };
}

/**
 * Wire a canvas up to a handler. Returns the current fit, which the renderer also uses, so what is
 * clicked and what is drawn can never drift apart.
 */
export function attachInput(canvas, getScreen, getState, run) {
  const fitFor = () => fitBoard(canvas.clientWidth, canvas.clientHeight);
  window.addEventListener('keydown', (event) => {
    const command = commandForKey(event.key, getScreen());
    if (command === null) return;
    event.preventDefault();
    run(command);
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const point = toBoard(event.clientX - rect.left, event.clientY - rect.top, fitFor());
    const screen = getScreen();
    if (screen === 'title') run({ name: 'start' });
    else if (screen === 'night') run({ name: 'dismissNight' });
    else if (screen === 'end') run({ name: 'restart' });
    else if (screen === 'market') run(commandForMarketClick(point.x, point.y));
    else {
      const command = commandForGardenClick(getState(), point.x, point.y);
      if (command !== null) run(command);
    }
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    const point = toBoard(event.clientX - rect.left, event.clientY - rect.top, fitFor());
    const bed = bedAt(point.x, point.y, getState().beds.length);
    canvas.style.cursor = bed === null ? 'default' : 'pointer';
  });
  return fitFor;
}
