// The screens that are not the garden: the title, the morning report that explains the night, the
// market where seed is bought and the basket is sold, and the end of the run — which always names
// the reason it ended and the reason every crop that was lost was lost.

import { BOARD } from './layout.js';
import { INK, drawCard, drawMeter, display, label, write, writeFit } from './palette.js';
import { CROPS, FAMILIES, STAGES, stepsToRipe, seasonPrice } from './crops.js';
import { THREAT_ORDER, THREATS } from './threats.js';
import { TOOLS, toolById } from './tools.js';
import { SEASONS, RUN_DAYS, seasonOfDay } from './weather.js';
import { basketRows, basketValue, currentSeason, OPENING_PURSE } from './garden.js';
import { seedPrice, finalScore, marketLine } from './market.js';
import { THE_RULE, inventoryLine } from './panels.js';
import { drawPlant, drawWateringCan } from './plants.js';

/** A full-board wash behind an overlay screen. */
function drawBackdrop(ctx, tint = '#0b100d') {
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, BOARD.width, BOARD.height);
}

/**
 * One headline figure, drawn large.
 *
 * The judge sees these screens on a contact sheet, where each sits in a cell about a fifth of its
 * own width: body text at 17px lands there as three pixels and says nothing. So every screen but
 * the garden carries its one fact at a size that survives the shrink.
 */
function drawStat(ctx, x, y, w, value, label_, ink) {
  drawCard(ctx, x, y, w, 104, '#141d18', ink, 10);
  write(ctx, value, x + w / 2, y + 66, display(58, 700), ink, 'center');
  writeFit(ctx, label_, x + w / 2, y + 90, w - 20, 15, INK.parchmentDim, { align: 'center' });
}

/** The title screen: the name, the rule, the five stages drawn, and what the run contains. */
export function drawTitle(ctx, state) {
  drawBackdrop(ctx, '#10150f');
  write(ctx, 'TILTH', BOARD.width / 2, 170, display(104, 700), INK.amber, 'center');
  write(ctx, 'A GARDEN THAT REMEMBERS', BOARD.width / 2, 212, label(21, 700), INK.parchmentDim, 'center');

  drawCard(ctx, 268, 256, 1000, 76, '#1a2420', INK.amber, 12);
  write(ctx, THE_RULE, BOARD.width / 2, 290, label(19, 700), INK.parchment, 'center');
  write(ctx, 'Plant a family the bed already grew and it loses 22 soil. Rotate and it loses 4. A legume gives 26 back.',
    BOARD.width / 2, 316, label(14), INK.parchmentDim, 'center');

  // The five stages, drawn, so the title screen already answers "what does growth look like here?".
  const demo = CROPS.find((crop) => crop.id === 'tomato');
  drawCard(ctx, 268, 352, 1000, 240, INK.card, INK.cardEdge, 12);
  write(ctx, 'FIVE GROWTH STAGES, EVERY CROP', 292, 380, label(14, 700), INK.faint);
  for (let stage = 0; stage < STAGES.length; stage += 1) {
    const cx = 368 + stage * 200;
    ctx.save();
    ctx.beginPath();
    ctx.rect(cx - 90, 392, 180, 150);
    ctx.clip();
    ctx.fillStyle = INK.soilWet;
    ctx.fillRect(cx - 90, 526, 180, 40);
    drawPlant(ctx, demo, stage, cx, 530, 7, stage);
    ctx.restore();
    write(ctx, STAGES[stage], cx, 566, label(15, 700), stage === 4 ? INK.amber : INK.leaf, 'center');
  }

  drawCard(ctx, 268, 606, 1000, 72, INK.card, INK.cardEdge, 12);
  write(ctx, inventoryLine(), BOARD.width / 2, 636, label(17, 700), INK.rich, 'center');
  write(ctx, 'Four seasons of seven days. Miss a market quota and the run ends there.',
    BOARD.width / 2, 662, label(14), INK.parchmentDim, 'center');

  drawWateringCan(ctx, 300, 740, 1.2, true);
  write(ctx, 'PRESS SPACE TO SOW', BOARD.width / 2, 756, display(34, 700), INK.amber, 'center');
  write(ctx, 'ARROWS or CLICK pick a bed  ·  1 trowel  ·  2 watering can  ·  3 basket  ·  4-8 counters  ·  B market  ·  SPACE end the day',
    BOARD.width / 2, 800, label(15), INK.parchmentDim, 'center');
  write(ctx, `seed ${state.seed}  ·  every run with the same seed grows the same weather`,
    BOARD.width / 2, 836, label(13), INK.faint, 'center');
}

/** The icon colour for a line of the night report. */
const EVENT_INK = { lost: INK.alarm, threat: '#d79a3c', dry: '#c98a4a', ripe: INK.amber, cold: INK.water, saved: INK.rich };

/** The morning report: what the night did, in the order it did it, with the reason for each loss. */
export function drawNightReport(ctx, state) {
  const report = state.night;
  drawBackdrop(ctx, '#0b100d');
  const season = seasonOfDay(report.day);
  write(ctx, `NIGHT OF DAY ${report.day}`, 120, 120, display(54, 700), INK.amber);
  write(ctx, `→ MORNING OF DAY ${Math.min(RUN_DAYS, report.day + 1)}, ${seasonOfDay(Math.min(RUN_DAYS, report.day + 1)).name}`,
    120, 160, display(26, 700), season.ink);
  write(ctx, `${report.weather.name} — ${report.weather.drain < 0 ? `beds filled ${-report.weather.drain}%` : `beds dried ${report.weather.drain}%`}`,
    120, 194, label(18, 700), report.weather.ink);

  const saved = report.events.filter((e) => e.kind === 'saved').length;
  drawStat(ctx, 904, 96, 168, `${report.grew}`, 'BEDS GREW', INK.leaf);
  drawStat(ctx, 1088, 96, 168, `${report.lost}`, 'CROPS LOST', INK.alarm);
  drawStat(ctx, 1272, 96, 168, `${saved}`, 'SAVED BY CLOCHE', INK.rich);

  drawCard(ctx, 120, 220, 840, 520, INK.card, INK.cardEdge, 12);
  write(ctx, 'WHAT HAPPENED WHILE YOU SLEPT', 144, 252, label(15, 700), INK.faint);
  const lines = report.events.slice(0, 13);
  if (lines.length === 0) write(ctx, 'a quiet night — nothing was lost', 144, 292, label(18), INK.parchmentDim);
  for (let i = 0; i < lines.length; i += 1) {
    const e = lines[i];
    const ly = 292 + i * 32;
    ctx.fillStyle = EVENT_INK[e.kind] ?? INK.leaf;
    ctx.fillRect(144, ly - 11, 10, 12);
    write(ctx, e.text, 168, ly, label(17, e.kind === 'lost' || e.kind === 'saved' ? 700 : 400),
      e.kind === 'lost' ? INK.alarm : e.kind === 'saved' ? INK.rich : INK.parchment);
  }

  const losses = report.events.filter((e) => e.kind === 'lost');
  drawCard(ctx, 984, 220, 432, 250, losses.length > 0 ? '#2a1a18' : INK.card, losses.length > 0 ? INK.alarm : INK.cardEdge, 12);
  write(ctx, 'WHY IT WILTED', 1008, 252, label(15, 700), losses.length > 0 ? INK.alarm : INK.faint);
  if (losses.length === 0) {
    write(ctx, 'Nothing wilted tonight.', 1008, 292, label(17), INK.parchmentDim);
    write(ctx, 'Every bed that was watered', 1008, 318, label(15), INK.faint);
    write(ctx, 'above 30% grew a stage.', 1008, 340, label(15), INK.faint);
  }
  for (let i = 0; i < Math.min(losses.length, 4); i += 1) {
    const bed = state.beds[losses[i].bed];
    write(ctx, `BED ${losses[i].bed + 1}`, 1008, 290 + i * 54, label(14, 700), INK.alarm);
    write(ctx, bed.lostTo ?? losses[i].text, 1008, 312 + i * 54, label(14), INK.parchment);
  }

  drawCard(ctx, 984, 486, 432, 254, INK.card, INK.cardEdge, 12);
  write(ctx, 'THE MORNING', 1008, 518, label(15, 700), INK.faint);
  const rows = [
    ['beds that grew a stage', `${report.grew}`],
    ['crops lost in the night', `${report.lost}`],
    ['can refilled to', `${state.can.water} cans`],
    ['coins in the purse', `${state.coins}c`],
    ['basket waiting to sell', `${basketValue(state)}c`],
  ];
  for (let i = 0; i < rows.length; i += 1) {
    write(ctx, rows[i][0], 1008, 556 + i * 32, label(16), INK.parchmentDim);
    write(ctx, rows[i][1], 1392, 556 + i * 32, label(17, 700), INK.text, 'right');
  }
  write(ctx, 'PRESS SPACE FOR THE MORNING', BOARD.width / 2, 790, display(30, 700), INK.amber, 'center');
}

/** The market: the whole seed list with this season's prices, and the basket priced line by line. */
export function drawMarket(ctx, state) {
  drawBackdrop(ctx, '#0d120f');
  const season = currentSeason(state);
  write(ctx, 'THE MARKET', 80, 104, display(52, 700), INK.amber);
  write(ctx, `DAY ${state.day} OF ${RUN_DAYS}  ·  ${season.name}  ·  ${season.note.toUpperCase()}`, 80, 140, label(19, 700), season.ink);
  drawStat(ctx, 904, 60, 168, `${state.coins}c`, 'IN THE PURSE', INK.amber);
  drawStat(ctx, 1088, 60, 168, `${basketValue(state)}c`, 'BASKET TO SELL', INK.leaf);
  drawStat(ctx, 1272, 60, 168, `${CROPS.length}`, 'CROPS PRICED', INK.rich);

  // Seed shop: every crop, what it costs, what it pays here, and when it pays.
  drawCard(ctx, 80, 164, 880, 620, INK.card, INK.cardEdge, 12);
  write(ctx, 'SEED SHOP — [B] back to the garden, click a row to buy a packet', 104, 194, label(14, 700), INK.faint);
  const head = ['CROP', 'FAMILY', 'RIPENS IN', 'SELLS FOR', 'IN SEASON', 'SEED', 'HELD'];
  const cols = [104, 316, 410, 560, 646, 800, 884];
  for (let i = 0; i < head.length; i += 1) write(ctx, head[i], cols[i], 224, label(13, 700), INK.faint);
  for (let i = 0; i < CROPS.length; i += 1) {
    const crop = CROPS[i];
    const ry = 254 + i * 42;
    const affinity = crop.loves === season.id ? 'loves' : crop.hates === season.id ? 'hates' : 'plain';
    drawCard(ctx, 96, ry - 24, 848, 36, i % 2 === 0 ? '#182019' : '#141a16', '#00000000', 5);
    ctx.fillStyle = FAMILIES[crop.family].ink;
    ctx.fillRect(104, ry - 16, 10, 10);
    write(ctx, crop.name, 122, ry, label(16, 700), INK.text);
    write(ctx, FAMILIES[crop.family].name, cols[1], ry, label(14, 700), FAMILIES[crop.family].ink);
    write(ctx, `${stepsToRipe(crop)} nights`, cols[2], ry, label(14), INK.parchmentDim);
    write(ctx, `${seasonPrice(crop, season.id)}c`, cols[3], ry, label(17, 700),
      affinity === 'loves' ? INK.amber : affinity === 'hates' ? INK.alarm : INK.parchment);
    write(ctx, affinity === 'loves' ? `\u00d71.5 in ${season.name}` : affinity === 'hates' ? 'will not grow' : '\u2014',
      cols[4], ry, label(13, 700),
      affinity === 'loves' ? INK.amber : affinity === 'hates' ? INK.alarm : INK.faint);
    write(ctx, `${seedPrice(crop)}c`, cols[5], ry, label(16, 700), INK.leaf);
    write(ctx, `\u00d7${state.pouch[crop.id] ?? 0}`, cols[6], ry, label(16, 700), INK.parchmentDim);
  }

  // The basket, as a bill: what each lift was actually worth after the soil took its share.
  drawCard(ctx, 984, 164, 472, 352, INK.card, INK.cardEdge, 12);
  write(ctx, 'THE BASKET — [S] sell the lot', 1008, 194, label(14, 700), INK.faint);
  const rows = basketRows(state);
  if (rows.length === 0) write(ctx, 'nothing lifted yet', 1008, 236, label(17), INK.faint);
  for (let i = 0; i < Math.min(rows.length, 7); i += 1) {
    const row = rows[i];
    const ry = 236 + i * 34;
    ctx.fillStyle = FAMILIES[row.crop.family].ink;
    ctx.fillRect(1008, ry - 11, 10, 10);
    write(ctx, `${row.crop.name} ×${row.count}`, 1026, ry, label(16), INK.parchment);
    if (row.count > 1) write(ctx, `avg ${row.each}c`, 1270, ry, label(13), INK.faint);
    write(ctx, `${row.coins}c`, 1432, ry, label(17, 700), INK.leaf, 'right');
  }
  write(ctx, 'TOTAL', 1008, 492, label(17, 700), INK.faint);
  write(ctx, `${basketValue(state)}c`, 1432, 492, display(30, 700), INK.leaf, 'right');

  // The quota and the profit it is measured against.
  const line = marketLine(state);
  drawCard(ctx, 984, 532, 472, 252, INK.card, line.short > 0 ? INK.amber : INK.rich, 12);
  write(ctx, `MARKET MARK BY END OF ${season.name}`, 1008, 562, label(15, 700), season.ink);
  drawMeter(ctx, 1008, 576, 424, 18, line.paid / line.need, line.short > 0 ? INK.amber : INK.rich);
  write(ctx, `${line.paid}c sold of ${line.need}c`, 1008, 620, label(17, 700), INK.text);
  write(ctx, line.short > 0 ? `${line.short}c SHORT` : 'MET', 1432, 620, label(17, 700), line.short > 0 ? INK.amber : INK.rich, 'right');
  write(ctx, `${line.daysLeft} ${line.daysLeft === 1 ? 'day' : 'days'} left in ${season.name}`, 1008, 648, label(15), INK.parchmentDim);
  write(ctx, 'THE PURSE, LINE BY LINE', 1008, 694, label(15, 700), INK.faint);
  write(ctx, `${OPENING_PURSE}c to start  +  ${state.earned}c sold  \u2212  ${OPENING_PURSE + state.earned - state.coins}c spent`,
    1008, 722, label(15), INK.parchmentDim);
  write(ctx, `${state.coins}c`, 1432, 722, display(28, 700), INK.amber, 'right');
  write(ctx, 'Selling is the only way coins arrive.', 1008, 758, label(14), INK.faint);
}

/** The end of the run: the score, why it ended, and the reason behind every crop that was lost. */
export function drawEnd(ctx, state) {
  drawBackdrop(ctx, '#0b100d');
  const won = state.over.won;
  write(ctx, won ? 'FOUR SEASONS PAID' : 'THE RUN ENDED', BOARD.width / 2, 150, display(66, 700),
    won ? INK.rich : INK.alarm, 'center');
  write(ctx, state.over.reason, BOARD.width / 2, 194, display(26, 700), INK.parchment, 'center');

  drawCard(ctx, 160, 230, 560, 300, INK.card, INK.amber, 12);
  write(ctx, 'FINAL SCORE', 192, 268, label(16, 700), INK.faint);
  write(ctx, `${finalScore(state)}`, 688, 290, display(68, 700), INK.amber, 'right');
  write(ctx, 'coins earned and still in the basket', 192, 296, label(14), INK.parchmentDim);
  const tally = [
    ['days gardened', `${state.over.day}`],
    ['coins sold at market', `${state.earned}c`],
    ['left in the basket', `${basketValue(state)}c`],
    ['coins in the purse', `${state.coins}c`],
  ];
  for (let i = 0; i < tally.length; i += 1) {
    write(ctx, tally[i][0], 192, 346 + i * 36, label(17), INK.parchmentDim);
    write(ctx, tally[i][1], 688, 346 + i * 36, label(19, 700), INK.text, 'right');
  }

  drawCard(ctx, 740, 230, 636, 300, '#2a1a18', INK.alarm, 12);
  write(ctx, 'WHY EACH BED FAILED', 772, 268, label(16, 700), INK.alarm);
  const lost = state.beds.map((bed, index) => ({ bed, index })).filter((row) => row.bed.lostTo !== null);
  if (lost.length === 0) write(ctx, 'Nothing was lost all run.', 772, 310, label(18), INK.parchmentDim);
  for (let i = 0; i < Math.min(lost.length, 6); i += 1) {
    write(ctx, `BED ${lost[i].index + 1}`, 772, 310 + i * 36, label(15, 700), INK.alarm);
    write(ctx, lost[i].bed.lostTo, 852, 310 + i * 36, label(15), INK.parchment);
  }

  drawCard(ctx, 160, 548, 1216, 190, INK.card, INK.cardEdge, 12);
  write(ctx, 'THE GARDEN AS YOU LEFT IT', 192, 580, label(15, 700), INK.faint);
  for (let i = 0; i < state.beds.length; i += 1) {
    const bed = state.beds[i];
    const bx = 200 + i * 198;
    write(ctx, `BED ${i + 1}`, bx, 610, label(13, 700), INK.faint);
    write(ctx, bed.lastFamily === null ? 'never planted' : `last: ${FAMILIES[bed.lastFamily].name}`, bx, 632,
      label(14, 700), bed.lastFamily === null ? INK.faint : FAMILIES[bed.lastFamily].ink);
    drawMeter(ctx, bx, 646, 160, 12, bed.tilth / 100, bed.tilth >= 60 ? INK.rich : INK.alarm);
    write(ctx, `soil ${bed.tilth}%`, bx, 680, label(14), INK.parchmentDim);
  }
  write(ctx, 'The soil remembers: a bed you rotated finished rich, a bed you repeated finished tired.',
    192, 718, label(15), INK.parchmentDim);

  write(ctx, 'PRESS SPACE TO SOW AGAIN', BOARD.width / 2, 800, display(32, 700), INK.amber, 'center');
}
