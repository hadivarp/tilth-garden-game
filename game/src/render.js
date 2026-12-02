// Composing the garden board: the ground, the six beds, and every panel around them, in one pass
// over the state. Nothing here changes the game; it only draws what garden.js and day.js left.

import { BOARD, bedRect } from './layout.js';
import { INK } from './palette.js';
import { drawBed } from './beds.js';
import {
  drawHeader, drawCalendar, drawHandPanel, drawSkyPanel,
  drawPouch, drawSoilMemory, drawBasket, drawQuota, drawDilemma, drawFooter, drawToast,
} from './panels.js';
import { currentSeason } from './garden.js';
import { currentDilemma } from './dilemma.js';
import { drawWateringCan } from './plants.js';

/** The ground the board sits on, tinted by the season so the whole screen turns with the calendar. */
function drawGround(ctx, state) {
  const season = currentSeason(state);
  ctx.fillStyle = INK.night;
  ctx.fillRect(0, 0, BOARD.width, BOARD.height);
  const wash = ctx.createLinearGradient(0, 84, 0, BOARD.height);
  wash.addColorStop(0, season.ground);
  wash.addColorStop(1, INK.deep);
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = wash;
  ctx.fillRect(0, 84, BOARD.width, BOARD.height - 84);
  ctx.globalAlpha = 1;
}

/** Draw the whole garden board for one frame. */
export function drawGarden(ctx, state, view) {
  drawGround(ctx, state);
  drawHeader(ctx, state);
  drawCalendar(ctx, state);

  for (let index = 0; index < state.beds.length; index += 1) {
    const pouring = view.pouringBed === index && view.pourFrames > 0;
    drawBed(ctx, state, index, bedRect(index), index === state.selectedBed, pouring);
  }

  // The can tips over the bed it is pouring into, so watering is something you see and not infer.
  if (view.pourFrames > 0 && view.pouringBed !== null) {
    const r = bedRect(view.pouringBed);
    ctx.save();
    ctx.translate(r.x + r.w / 2 + 52, r.y + 66);
    ctx.rotate(-0.5);
    drawWateringCan(ctx, 0, 0, 0.95, true);
    ctx.restore();
  }

  drawDilemma(ctx, currentDilemma(state));
  drawHandPanel(ctx, state);
  drawSkyPanel(ctx, state);
  drawPouch(ctx, state);
  drawSoilMemory(ctx, state);
  drawBasket(ctx, state);
  drawQuota(ctx, state);
  drawFooter(ctx, state);
  drawToast(ctx, view.toast, view.toastInk);
}
