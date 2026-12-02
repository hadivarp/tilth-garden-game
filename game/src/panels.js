// Every panel around the beds: the header and its rule, the season calendar, the rail (what is in
// hand, the sky, the seed pouch, the harvest basket, the market quota), the choice box and the
// footer legends. The beds are the hero; these are the margins that explain them.

import { INK, drawCard, drawMeter, display, label, write, writeFit, FONT } from './palette.js';
import { CALENDAR, RAIL, DILEMMA, FOOTER, BOARD } from './layout.js';
import { SEASONS, WEATHERS, DAYS_PER_SEASON, RUN_DAYS, seasonOfDay, weatherForDay, dayWithinSeason } from './weather.js';
import { FAMILIES, CROPS, STAGES, stepsToRipe, seasonPrice } from './crops.js';
import { THREAT_ORDER, THREATS } from './threats.js';
import { TOOLS, toolById, CAN_CAPACITY, REFILL_COST } from './tools.js';
import { pouchRows, basketRows, basketValue, currentSeason } from './garden.js';
import { seedPrice, marketLine, seasonFavourite, seasonLedger } from './market.js';
import { tilthBand } from './soil.js';
import { drawWateringCan } from './plants.js';

/** The one sentence the whole game runs on, printed where it cannot be missed. */
export const THE_RULE = 'EVERY BED REMEMBERS ITS LAST CROP — ROTATE THE FAMILY OR THE SOIL GOES TIRED AND THE YIELD COLLAPSES';

/** What the game holds, counted from the data itself so the line can never overstate it. */
export function inventoryLine() {
  return [
    `${CROPS.length} CROPS`,
    `${Object.keys(FAMILIES).length} FAMILIES`,
    `${STAGES.length} GROWTH STAGES`,
    `${TOOLS.length} TOOLS`,
    `${THREAT_ORDER.length} THREATS`,
    `${SEASONS.length} SEASONS`,
    `${RUN_DAYS} DAYS`,
  ].join('  ·  ');
}

/** A small weather mark: the sky in one glyph, drawn rather than typed. */
function drawWeatherGlyph(ctx, weather, cx, cy, r) {
  ctx.fillStyle = weather.ink;
  if (weather.glyph === 'sun' || weather.glyph === 'heat') {
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = weather.ink;
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r * 0.82, cy + Math.sin(a) * r * 0.82);
      ctx.lineTo(cx + Math.cos(a) * r * 1.15, cy + Math.sin(a) * r * 1.15);
      ctx.stroke();
    }
    return;
  }
  ctx.beginPath();
  ctx.arc(cx - r * 0.4, cy, r * 0.5, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.3, cy - r * 0.15, r * 0.62, 0, Math.PI * 2);
  ctx.fill();
  if (weather.glyph === 'rain' || weather.glyph === 'frost') {
    ctx.strokeStyle = weather.ink;
    ctx.lineWidth = 2.5;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(cx + i * r * 0.5, cy + r * 0.7);
      ctx.lineTo(cx + i * r * 0.5 - (weather.glyph === 'rain' ? 3 : 0), cy + r * 1.3);
      ctx.stroke();
    }
  }
}

/** The title bar: the game's name, the rule it runs on, and the purse. */
export function drawHeader(ctx, state) {
  ctx.fillStyle = INK.deep;
  ctx.fillRect(0, 0, BOARD.width, 84);
  write(ctx, 'TILTH', 24, 50, display(40, 700), INK.amber);
  write(ctx, 'A GARDEN THAT REMEMBERS', 158, 32, label(12, 700), INK.faint);
  writeFit(ctx, THE_RULE, 158, 56, BOARD.width - 158 - 560, 15, INK.parchment);

  const season = currentSeason(state);
  const chips = [
    { k: 'COINS', v: `${state.coins}c`, ink: INK.amber },
    { k: 'CAN', v: `${state.can.water}/${CAN_CAPACITY}`, ink: state.can.water === 0 ? INK.alarm : INK.water },
    { k: 'BASKET', v: `${basketValue(state)}c`, ink: INK.leaf },
    { k: 'EARNED', v: `${state.earned}c`, ink: INK.rich },
    { k: 'DAY', v: `${state.day}/${RUN_DAYS}`, ink: season.ink },
  ];
  let x = BOARD.width - 24;
  for (const chip of [...chips].reverse()) {
    const w = 104;
    x -= w;
    drawCard(ctx, x, 18, w - 8, 48, INK.card, INK.cardEdge, 8);
    write(ctx, chip.k, x + (w - 8) / 2, 38, label(11, 700), INK.faint, 'center');
    write(ctx, chip.v, x + (w - 8) / 2, 59, label(19, 700), chip.ink, 'center');
  }
}

/** The season calendar: four seasons of seven days, every day's sky, today lit. */
export function drawCalendar(ctx, state) {
  const { x, y, w, h } = CALENDAR;
  drawCard(ctx, x, y, w, h, INK.card, INK.cardEdge, 10);
  write(ctx, 'SEASON', x + 14, y + 26, label(13, 700), INK.faint);
  write(ctx, 'CALENDAR', x + 14, y + 44, label(13, 700), INK.faint);
  const left = x + 110;
  const groupGap = 12;
  const groupW = (w - 124 - groupGap * 3) / 4;
  const cellW = groupW / DAYS_PER_SEASON;
  for (let s = 0; s < SEASONS.length; s += 1) {
    const gx = left + s * (groupW + groupGap);
    const season = SEASONS[s];
    const live = seasonOfDay(state.day).id === season.id;
    write(ctx, season.name, gx + groupW / 2, y + 18, label(12, 700), live ? season.ink : INK.faint, 'center');
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      const day = s * DAYS_PER_SEASON + d + 1;
      const cx = gx + d * cellW;
      const today = day === state.day;
      const past = day < state.day;
      ctx.fillStyle = today ? season.ink : past ? '#28332c' : '#1a211d';
      ctx.fillRect(cx + 1, y + 24, cellW - 2, h - 32);
      const sky = weatherForDay(state.seed, day);
      ctx.globalAlpha = past ? 0.35 : 1;
      drawWeatherGlyph(ctx, sky, cx + cellW / 2, y + 36, 7);
      ctx.globalAlpha = 1;
      write(ctx, String(day), cx + cellW / 2, y + 56, label(11, 700), today ? '#131a16' : past ? INK.faint : INK.parchmentDim, 'center');
    }
  }
}

/** The hand: which tool is held, how full the can is, and the whole belt with its keys. */
export function drawHandPanel(ctx, state) {
  const x = RAIL.x;
  const { y, h } = RAIL.sky;
  const w = 248;
  drawCard(ctx, x, y, w, h, INK.card, state.tool === 'can' ? INK.water : INK.cardEdge, 10);
  write(ctx, 'IN HAND', x + 14, y + 24, label(13, 700), INK.faint);
  const tool = toolById(state.tool);
  writeFit(ctx, tool.name, x + 14, y + 50, 150, 21, INK.text, { face: FONT });
  writeFit(ctx, tool.does, x + 14, y + 70, 160, 11, INK.parchmentDim, { weight: 400 });
  if (state.tool === 'can') {
    drawWateringCan(ctx, x + 204, y + 90, 0.8, false);
    for (let i = 0; i < CAN_CAPACITY; i += 1) {
      ctx.fillStyle = i < state.can.water ? INK.water : '#2b3630';
      ctx.fillRect(x + 14 + i * 20, y + 86, 16, 12);
    }
    write(ctx, `${state.can.water} of ${CAN_CAPACITY} cans left today`, x + 14, y + 116, label(12, 700),
      state.can.water === 0 ? INK.alarm : INK.water);
    write(ctx, `WELL: ${state.can.refills} refills left, ${REFILL_COST}c each  [R]`, x + 14, y + 134, label(11), INK.faint);
  } else {
    drawWateringCan(ctx, x + 204, y + 90, 0.66, false);
    write(ctx, `COSTS ${tool.cost}c each use`, x + 14, y + 96, label(13, 700), INK.amber);
    write(ctx, tool.answers === null ? 'a working tool' : `answers ${THREATS[tool.answers].name}`,
      x + 14, y + 116, label(12, 700), tool.answers === null ? INK.faint : THREATS[tool.answers].ink);
    write(ctx, 'PRESS 2 FOR THE WATERING CAN', x + 14, y + 136, label(11, 700), INK.water);
  }
}

/** Today's sky and the three days ahead — the forecast the night keeps. */
export function drawSkyPanel(ctx, state) {
  const x = RAIL.x + 256;
  const { y, h } = RAIL.sky;
  const w = RAIL.w - 256;
  drawCard(ctx, x, y, w, h, INK.card, INK.cardEdge, 10);
  write(ctx, 'TONIGHT', x + 14, y + 24, label(13, 700), INK.faint);
  drawWeatherGlyph(ctx, state.weather, x + 32, y + 52, 15);
  write(ctx, state.weather.name, x + 58, y + 50, display(18, 700), state.weather.ink);
  write(ctx, state.weather.drain < 0 ? `fills beds +${-state.weather.drain}%` : `dries beds −${state.weather.drain}%`,
    x + 58, y + 68, label(11), INK.parchmentDim);
  write(ctx, 'NEXT THREE NIGHTS', x + 14, y + 96, label(11, 700), INK.faint);
  for (let i = 0; i < state.forecast.length; i += 1) {
    const sky = state.forecast[i];
    const cx = x + 30 + i * 72;
    drawWeatherGlyph(ctx, sky, cx, y + 116, 11);
    write(ctx, `D${state.day + i + 1}`, cx, y + 142, label(11, 700), INK.faint, 'center');
  }
}

/** The seed pouch: what can be planted, what it costs, and what this season pays for it. */
export function drawPouch(ctx, state) {
  const x = RAIL.x;
  const { y, h } = RAIL.pouch;
  drawCard(ctx, x, y, RAIL.w, h, INK.card, INK.cardEdge, 10);
  write(ctx, 'SEED POUCH', x + 14, y + 24, label(13, 700), INK.faint);
  write(ctx, '[Q]/[E] choose  \u00b7  [1] plant  \u00b7  [B] buy', x + RAIL.w - 14, y + 24, label(11), INK.faint, 'right');
  const season = currentSeason(state).id;
  const rowH = 27;

  // The pouch rarely holds more than a few kinds at once, so the rest of the panel lists what the
  // market would sell today, dimmed. The gardener can see every crop that exists and what it costs
  // without leaving the garden, and the panel is never half empty.
  const held = pouchRows(state).map((row) => ({ ...row, owned: true }));
  const room = Math.max(0, Math.floor((h - 52) / rowH) - held.length);
  const buyable = CROPS
    .filter((crop) => (state.pouch[crop.id] ?? 0) === 0 && crop.hates !== season)
    .sort((a, b) => seasonPrice(b, season) - seasonPrice(a, season))
    .slice(0, room)
    .map((crop) => ({ crop, count: 0, owned: false }));

  const rows = [...held, ...buyable];
  for (let i = 0; i < rows.length; i += 1) {
    const { crop, count, owned } = rows[i];
    const ry = y + 36 + i * rowH;
    const chosen = owned && crop.id === state.seedChoice;
    if (chosen) drawCard(ctx, x + 8, ry, RAIL.w - 16, rowH - 3, '#2b3a31', INK.amber, 5);
    ctx.globalAlpha = owned ? 1 : 0.5;
    ctx.fillStyle = FAMILIES[crop.family].ink;
    ctx.fillRect(x + 16, ry + 8, 9, 9);
    writeFit(ctx, crop.name, x + 32, ry + 17, 158, 13, chosen ? INK.text : INK.parchmentDim,
      { weight: chosen ? 700 : 400 });
    write(ctx, FAMILIES[crop.family].name, x + 198, ry + 17, label(11, 700), FAMILIES[crop.family].ink);
    write(ctx, `${stepsToRipe(crop)}n`, x + 268, ry + 17, label(12), INK.faint);
    write(ctx, `${seasonPrice(crop, season)}c`, x + 322, ry + 17, label(12, 700),
      crop.loves === season ? INK.amber : INK.parchmentDim);
    if (owned) write(ctx, `\u00d7${count}`, x + RAIL.w - 62, ry + 17, label(13, 700), INK.leaf);
    else write(ctx, 'buy', x + RAIL.w - 62, ry + 17, label(11), INK.faint);
    write(ctx, `${seedPrice(crop)}c`, x + RAIL.w - 16, ry + 17, label(11), INK.faint, 'right');
    ctx.globalAlpha = 1;
  }

  const favourite = seasonFavourite(state);
  if (favourite !== null) {
    write(ctx, `${CROPS.length} crops in all \u00b7 ${currentSeason(state).name} pays 1.5\u00d7 for ${favourite.name}`,
      x + 14, y + h - 10, label(12, 700), INK.amber);
  }
}

/** The harvest basket: what has been lifted and what it is worth. */
export function drawBasket(ctx, state) {
  const x = RAIL.x;
  const { y, h } = RAIL.basket;
  drawCard(ctx, x, y, RAIL.w, h, INK.card, INK.cardEdge, 10);
  write(ctx, 'HARVEST BASKET', x + 14, y + 24, label(13, 700), INK.faint);
  write(ctx, '[S] sell the lot', x + RAIL.w - 14, y + 24, label(11), INK.faint, 'right');
  const rows = basketRows(state);
  if (rows.length === 0) {
    write(ctx, 'empty — lift a RIPE bed with [3]', x + 14, y + 52, label(13), INK.faint);
  }
  for (let i = 0; i < Math.min(rows.length, 2); i += 1) {
    const { crop, count, each, coins } = rows[i];
    const ry = y + 36 + i * 26;
    ctx.fillStyle = FAMILIES[crop.family].ink;
    ctx.fillRect(x + 16, ry + 8, 9, 9);
    writeFit(ctx, crop.name, x + 32, ry + 17, 190, 13, INK.parchmentDim, { weight: 400 });
    write(ctx, `×${count}`, x + 230, ry + 17, label(13, 700), INK.text);
    write(ctx, count === 1 ? `${each}c` : `avg ${each}c`, x + 280, ry + 17, label(12), INK.faint);
    write(ctx, `${coins}c`, x + RAIL.w - 16, ry + 17, label(13, 700), INK.leaf, 'right');
  }
  write(ctx, 'BASKET TOTAL', x + 14, y + h - 12, label(13, 700), INK.faint);
  write(ctx, `${basketValue(state)}c`, x + RAIL.w - 16, y + h - 12, label(20, 700), INK.leaf, 'right');
}

/** The market quota: the goal that ends the run if it is missed. */
export function drawQuota(ctx, state) {
  const x = RAIL.x;
  const { y, h } = RAIL.quota;
  const line = marketLine(state);
  const season = currentSeason(state);
  const ledger = seasonLedger(state);
  drawCard(ctx, x, y, RAIL.w, h, INK.card, line.short > 0 && line.daysLeft <= 1 ? INK.alarm : INK.cardEdge, 10);
  write(ctx, `MARKET MARK BY END OF ${season.name}`, x + 14, y + 24, label(13, 700), season.ink);
  write(ctx, `${line.daysLeft} ${line.daysLeft === 1 ? 'DAY' : 'DAYS'} LEFT`, x + RAIL.w - 14, y + 24, label(12, 700),
    line.daysLeft <= 1 ? INK.alarm : INK.faint, 'right');
  // Four pills, one per season: what was paid, what is running, what is still ahead.
  const pillW = (RAIL.w - 28 - 18) / 4;
  for (let i = 0; i < 4; i += 1) {
    const row = ledger[i];
    const px = x + 14 + i * (pillW + 6);
    const live = row.state === 'live';
    const ink = row.state === 'paid' ? INK.rich : row.state === 'missed' ? INK.alarm : live ? season.ink : INK.faint;
    drawCard(ctx, px, y + 30, pillW, 24, live ? '#20302a' : '#161d1a', ink, 5);
    write(ctx, row.season.name.slice(0, 3), px + 6, y + 46, label(11, 700), ink);
    write(ctx, row.state === 'ahead' ? `${row.need}c` : `${row.paid}/${row.need}`, px + pillW - 6, y + 46,
      label(11, 700), ink, 'right');
  }
  drawMeter(ctx, x + 14, y + 58, RAIL.w - 28, 10, line.paid / line.need, line.short > 0 ? INK.amber : INK.rich);
  write(ctx, `${line.paid}c of ${line.need}c sold this run`, x + 14, y + 84, label(14, 700), INK.text);
  write(ctx, line.short > 0 ? `${line.short}c SHORT` : 'QUOTA MET', x + RAIL.w - 14, y + 84, label(14, 700),
    line.short > 0 ? INK.amber : INK.rich, 'right');
}

/** The choice box: this morning's sharpest decision, both sides priced. */
export function drawDilemma(ctx, choice) {
  const { x, y, w, h } = DILEMMA;
  drawCard(ctx, x, y, w, h, '#1a2420', INK.amber, 12);
  write(ctx, 'THE CHOICE', x + 16, y + 22, label(13, 700), INK.faint);
  writeFit(ctx, choice.rule, x + w - 16, y + 22, w - 160, 12, INK.parchmentDim, { align: 'right', weight: 400 });
  writeFit(ctx, choice.headline, x + 16, y + 50, w - 32, 25, INK.amber, { face: FONT });
  const optionW = (w - 44) / 2;
  const sides = [choice.left, choice.right];
  for (let i = 0; i < 2; i += 1) {
    const ox = x + 16 + i * (optionW + 12);
    drawCard(ctx, ox, y + 60, optionW, 50, '#121a17', INK.cardEdge, 8);
    write(ctx, i === 0 ? 'A' : 'B', ox + 12, y + 82, display(19, 700), INK.faint);
    writeFit(ctx, sides[i].label, ox + 34, y + 82, optionW - 46, 18, INK.text, { face: FONT });
    writeFit(ctx, sides[i].detail, ox + 34, y + 102, optionW - 46, 14, INK.leaf);
  }
}

/** The footer: every threat with its counter, the content inventory, and the controls. */
export function drawFooter(ctx, state) {
  const { x, y, w, h } = FOOTER;
  drawCard(ctx, x, y, w, h, INK.card, INK.cardEdge, 10);
  write(ctx, 'EVERY THREAT HAS ONE COUNTER', x + 14, y + 22, label(12, 700), INK.faint);
  const chipW = (w - 28) / THREAT_ORDER.length;
  for (let i = 0; i < THREAT_ORDER.length; i += 1) {
    const threat = THREATS[THREAT_ORDER[i]];
    const tool = toolById(threat.counter);
    const cx = x + 14 + i * chipW;
    const live = state.beds.some((bed) => bed.threat === threat.id);
    drawCard(ctx, cx, y + 30, chipW - 10, 32, live ? '#2a1a18' : '#161d1a', live ? threat.ink : INK.cardEdge, 6);
    write(ctx, threat.name, cx + 10, y + 51, label(13, 700), threat.ink);
    write(ctx, `→ ${tool.name} [${tool.key}] ${tool.cost}c`, cx + chipW - 20, y + 51, label(12, 700),
      live ? INK.amber : INK.faint, 'right');
  }
  write(ctx, inventoryLine(), x + 14, y + 80, label(13, 700), INK.rich);
  write(ctx, 'ARROWS/CLICK pick a bed  ·  1-8 tools  ·  Q/E seed  ·  B buy  ·  S sell  ·  R refill  ·  SPACE end the day  ·  M mute',
    x + 14, y + 101, label(12), INK.faint);
  write(ctx, `STAGES: ${STAGES.join(' › ')}`, x + w - 14, y + 80, label(12, 700), INK.leaf, 'right');
}

/** A one-line message, shown for a few seconds after an action that could not be taken. */
export function drawToast(ctx, text, ink) {
  if (text === null) return;
  const w = Math.max(320, text.length * 11 + 48);
  drawCard(ctx, (BOARD.width - w) / 2, 786, w, 38, '#1a2420', ink, 8);
  write(ctx, text, BOARD.width / 2, 811, label(16, 700), ink, 'center');
}

/**
 * What each bed remembers. This is the rule the game turns on, so it gets a panel of its own: six
 * chips, each naming the family last lifted from that bed and the soil it was left in.
 */
export function drawSoilMemory(ctx, state) {
  const x = RAIL.x;
  const { y, h } = RAIL.memory;
  drawCard(ctx, x, y, RAIL.w, h, INK.card, INK.cardEdge, 10);
  write(ctx, 'WHAT EACH BED REMEMBERS', x + 14, y + 22, label(13, 700), INK.faint);
  write(ctx, 'plant that family again: −22 soil', x + RAIL.w - 14, y + 22, label(11), INK.parchmentDim, 'right');
  const cellW = (RAIL.w - 28) / state.beds.length;
  for (let i = 0; i < state.beds.length; i += 1) {
    const bed = state.beds[i];
    const cx = x + 14 + i * cellW;
    const family = bed.lastFamily === null ? null : FAMILIES[bed.lastFamily];
    write(ctx, `B${i + 1}`, cx, y + 42, label(11, 700), INK.faint);
    writeFit(ctx, family === null ? 'NEW' : family.name, cx + 20, y + 42, cellW - 26, 11,
      family === null ? INK.faint : family.ink);
    drawMeter(ctx, cx, y + 48, cellW - 10, 8, bed.tilth / 100, tilthBand(bed.tilth).ink);
    write(ctx, `${bed.tilth}%`, cx, y + 70, label(12, 700), tilthBand(bed.tilth).ink);
  }
}
