// One bed card. Everything a gardener needs to decide about a bed is printed on the bed itself:
// what is growing, which of the five stages it has reached, how wet the soil is, how tired it is,
// what it would pay if lifted now, and — when something is wrong — the threat by name with the
// one tool that answers it.
//
// Every label here is laid out against a measured width, so no two can ever run into each other.

import { cropOf, isRipe, bedValue } from './garden.js';
import { FAMILIES, STAGES, stageName, stageOf, stepsToRipe } from './crops.js';
import { tilthBand, DRY_MOISTURE } from './soil.js';
import { visibleThreat } from './threats.js';
import { toolById } from './tools.js';
import { drawPlant, drawBareSoil, drawStagePips } from './plants.js';
import { INK, drawCard, drawMeter, display, label, write, writeFit, cardPath } from './palette.js';
import { isTender } from './day.js';

/** Where the parts of a bed card sit, measured down from its top edge. */
const ROW = { header: 24, plantTop: 32, plantHeight: 162, ground: 184, stage: 216, water: 237, soil: 253 };

/** The soil colour a bed shows at its moisture: dark and damp, or pale and dusty. */
function soilInk(moisture) {
  const t = Math.max(0, Math.min(1, moisture / 100));
  const mix = (a, b) => Math.round(a + (b - a) * t);
  return `rgb(${mix(0x6b, 0x4a)}, ${mix(0x52, 0x34)}, ${mix(0x40, 0x26)})`;
}

/** The badge across the top of a threatened bed: name, what it is doing, and the counter. */
function drawThreatBadge(ctx, threat, x, y, w) {
  const tool = toolById(threat.counter);
  drawCard(ctx, x, y, w, 30, '#2b1a18', threat.ink, 6);
  const counterW = writeFit(ctx, `${tool.name} ${tool.cost}c`, x + w - 10, y + 20, 112, 13, INK.amber, { align: 'right' });
  const nameW = writeFit(ctx, `⚠ ${threat.name}`, x + 10, y + 20, 92, 14, threat.ink);
  writeFit(ctx, threat.state, x + 16 + nameW, y + 20, w - nameW - counterW - 34, 11, INK.parchmentDim, { weight: 400, floor: 9 });
}

/** The family chip in a bed's header: the thing the soil actually remembers. */
function drawFamilyChip(ctx, family, right, y) {
  const info = FAMILIES[family];
  const w = 64;
  drawCard(ctx, right - w, y - 15, w, 20, '#00000055', info.ink, 5);
  write(ctx, info.name, right - w / 2, y, label(12, 700), info.ink, 'center');
  return w;
}

/**
 * Draw bed `index`. `selected` draws the amber frame that says the next tool use lands here;
 * `pouring` dims nothing but marks the bed the can is over this instant.
 */
export function drawBed(ctx, state, index, rect, selected, pouring) {
  const bed = state.beds[index];
  const crop = cropOf(bed);
  const { x, y, w, h } = rect;

  drawCard(ctx, x, y, w, h, INK.card, selected ? INK.amber : INK.cardEdge, 12);
  if (selected) {
    cardPath(ctx, x + 3, y + 3, w - 6, h - 6, 10);
    ctx.strokeStyle = '#f0b93e66';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Header: which bed, what is in it, and the family the soil will remember.
  write(ctx, `BED ${index + 1}`, x + 12, y + ROW.header, label(13, 700), INK.faint);
  let chipW = 0;
  if (crop !== null) chipW = drawFamilyChip(ctx, crop.family, x + w - 12, y + ROW.header);
  else if (bed.lastFamily !== null) {
    chipW = writeFit(ctx, `LAST: ${FAMILIES[bed.lastFamily].name}`, x + w - 12, y + ROW.header, 110, 12,
      FAMILIES[bed.lastFamily].ink, { align: 'right' });
  }
  writeFit(ctx, crop === null ? 'BARE SOIL' : crop.name.toUpperCase(), x + 70, y + ROW.header,
    w - 94 - chipW, 19, crop === null ? INK.parchmentDim : INK.text, { face: '"Iowan Old Style", Palatino, Georgia, serif' });

  // The soil band and the plant standing in it.
  const groundY = y + ROW.ground;
  ctx.save();
  cardPath(ctx, x + 6, y + ROW.plantTop, w - 12, ROW.plantHeight, 8);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, y + ROW.plantTop, 0, groundY);
  sky.addColorStop(0, '#16201c');
  sky.addColorStop(1, '#202b23');
  ctx.fillStyle = sky;
  ctx.fillRect(x + 6, y + ROW.plantTop, w - 12, ROW.plantHeight);
  ctx.fillStyle = soilInk(bed.moisture);
  ctx.fillRect(x + 6, groundY - 10, w - 12, ROW.plantHeight);
  const cx = x + w / 2;
  if (crop === null) drawBareSoil(ctx, cx, groundY + 8, w - 24);
  else drawPlant(ctx, crop, stageOf(crop, bed.steps), cx, groundY, state.seed, index);
  if (bed.cloche > 0) {
    ctx.strokeStyle = '#a9d8f5aa';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, groundY + 6, 92, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#a9d8f51a';
    ctx.fill();
    write(ctx, `CLOCHE ${bed.cloche}n`, x + 14, y + ROW.ground + 4, label(11, 700), '#a9d8f5');
  }
  if (bed.mulched) write(ctx, 'MULCHED', x + w - 14, y + ROW.ground + 4, label(11, 700), '#c9a06a', 'right');
  if (pouring) {
    ctx.fillStyle = '#6fb2e822';
    ctx.fillRect(x + 6, y + ROW.plantTop, w - 12, ROW.plantHeight);
  }
  ctx.restore();

  const threat = visibleThreat(bed, state.weather.id === 'frost', isTender(crop));
  if (threat !== null) drawThreatBadge(ctx, threat, x + 8, y + 38, w - 16);
  else if (crop === null && bed.lostTo !== null) {
    drawCard(ctx, x + 8, y + 38, w - 16, 30, '#2b1a18', INK.alarm, 6);
    writeFit(ctx, `LOST: ${bed.lostTo}`, x + 16, y + 58, w - 32, 12, INK.alarm);
  }

  // The read-out: stage, value, and the two bars that carry between days.
  const stage = crop === null ? -1 : stageOf(crop, bed.steps);
  if (crop !== null) {
    const ripe = isRipe(bed);
    drawStagePips(ctx, x + 18, y + ROW.stage - 5, stage, ripe ? INK.amber : INK.leaf);
    write(ctx, stageName(stage), x + 96, y + ROW.stage, label(14, 700), ripe ? INK.amber : INK.leaf);
    const daysLeft = Math.max(0, stepsToRipe(crop) - bed.steps);
    write(ctx, ripe ? `LIFT [3] → ${bedValue(state, bed)}c` : `${daysLeft}d → ${bedValue(state, bed)}c`,
      x + w - 12, y + ROW.stage, label(15, 700), ripe ? INK.amber : INK.parchmentDim, 'right');
  } else {
    write(ctx, bed.lastFamily === null ? 'NEVER PLANTED' : 'BARE — PRESS [1] TO SOW', x + 18, y + ROW.stage,
      label(13, 700), INK.faint);
  }

  const band = tilthBand(bed.tilth);
  const dry = bed.moisture < DRY_MOISTURE;
  write(ctx, 'WATER', x + 12, y + ROW.water, label(11, 700), INK.faint);
  drawMeter(ctx, x + 64, y + ROW.water - 9, 126, 10, bed.moisture / 100, dry ? INK.alarm : INK.water);
  write(ctx, `${bed.moisture}%`, x + 198, y + ROW.water, label(12, 700), dry ? INK.alarm : INK.water);
  write(ctx, 'SOIL', x + 12, y + ROW.soil, label(11, 700), INK.faint);
  drawMeter(ctx, x + 64, y + ROW.soil - 9, 126, 10, bed.tilth / 100, band.ink);
  write(ctx, `${bed.tilth}% ${band.label}`, x + 198, y + ROW.soil, label(12, 700), band.ink);
  return { stage, threat };
}

/** The stage names, for the legend under the beds. */
export const STAGE_LEGEND = STAGES.join('  ›  ');
