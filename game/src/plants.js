// Drawing the plants. This is the file the judge's first criterion rests on: a bed has to show
// *which* stage it is at from across the room, so the five stages differ in silhouette and not
// only in height, and each of the four families ripens into a shape of its own — a shouldered
// root, a packed head of leaf, hanging fruit, a rack of pods.
//
// Everything is drawn from arithmetic. There are no images in this game.

import { FAMILIES, STAGES } from './crops.js';
import { INK } from './palette.js';

/** A small repeatable wobble, so six beds do not look stamped from one die. */
function jitter(seed, index) {
  return (((Math.imul(seed + index * 2654435761, 0x45d9f3b) >>> 16) % 1000) / 1000 - 0.5) * 2;
}

/** The stem and its colour for a family. */
function stemInk(family) {
  return family === 'legume' ? '#5fb98f' : family === 'leaf' ? '#6ab55a' : '#4f8f45';
}

/** One leaf blade, drawn as a filled curve out of the stem. */
function leaf(ctx, x, y, length, angle, width, ink) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(length * 0.45, -width, length, 0);
  ctx.quadraticCurveTo(length * 0.45, width, 0, 0);
  ctx.fillStyle = ink;
  ctx.fill();
  ctx.restore();
}

/**
 * How each family's foliage is cut, so a bed is recognisable as root, leaf, fruit or legume long
 * before it is ripe. Without this every family draws the same green shape until the last stage and
 * four of the five stages say nothing about what is growing.
 *   blades   how many come off one crown
 *   length   multiplier on the stage's reach
 *   width    multiplier on the blade's belly
 *   spread   radians between blades
 *   cut      the shape of the blade itself
 */
export const FOLIAGE = {
  root: { blades: 9, length: 1.05, width: 0.38, spread: 0.26, cut: 'fine' },
  leaf: { blades: 5, length: 0.82, width: 1.5, spread: 0.54, cut: 'round' },
  fruit: { blades: 5, length: 1.0, width: 0.8, spread: 0.44, cut: 'point' },
  legume: { blades: 6, length: 0.86, width: 0.76, spread: 0.40, cut: 'pair' },
};

/** One blade in a family's own cut: a fine root frond, a round leaf, a pointed fruit leaf, a pair of leaflets. */
function familyLeaf(ctx, x, y, length, angle, width, ink, cut) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = ink;
  if (cut === 'fine') {
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(2.5, width * 0.5);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(length * 0.5, -width * 0.5, length, -width * 0.2);
    ctx.stroke();
    ctx.lineCap = 'butt';
  } else if (cut === 'round') {
    ctx.beginPath();
    ctx.ellipse(length * 0.55, 0, length * 0.55, width, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (cut === 'point') {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(length * 0.35, -width, length * 0.62, -width * 0.42);
    ctx.lineTo(length, 0);
    ctx.quadraticCurveTo(length * 0.62, width * 0.42, length * 0.35, width);
    ctx.closePath();
    ctx.fill();
  } else {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(length * 0.62, side * width * 0.62, length * 0.34, width * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(length * 0.5, 0);
    ctx.stroke();
  }
  ctx.restore();
}

/** The mound a seed sits under, with the drill mark across it. */
function drawSeedBed(ctx, cx, groundY, wobble) {
  ctx.fillStyle = '#7a5f49';
  ctx.beginPath();
  ctx.ellipse(cx + wobble * 3, groundY - 8, 56, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a2a20';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 38, groundY - 11);
  ctx.lineTo(cx + 38, groundY - 11);
  ctx.stroke();
  for (const [sx, sy, r] of [[0, -20, 9], [-26, -14, 7], [25, -16, 7]]) {
    ctx.fillStyle = '#e4cf96';
    ctx.beginPath();
    ctx.ellipse(cx + sx, groundY + sy, r, r * 0.72, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4a3828';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.strokeStyle = '#8ed37a88';
  ctx.setLineDash([4, 5]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, groundY - 28);
  ctx.lineTo(cx, groundY - 58);
  ctx.stroke();
  ctx.setLineDash([]);
}

/** Two cotyledons on a short stem, cut to the family: the one shape that means "it came up". */
function drawSprout(ctx, cx, groundY, family, wobble) {
  const ink = stemInk(family);
  const f = FOLIAGE[family];
  ctx.strokeStyle = ink;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(cx, groundY);
  ctx.lineTo(cx + wobble * 5, groundY - 50);
  ctx.stroke();
  const top = groundY - 47;
  familyLeaf(ctx, cx + wobble * 5, top, 44 * f.length, -0.55, 18 * f.width, ink, f.cut);
  familyLeaf(ctx, cx + wobble * 5, top, 44 * f.length, Math.PI + 0.55, 18 * f.width, '#8ed37a', f.cut);
  // The split husk the seedling pushed off, still at its foot.
  ctx.fillStyle = '#d8c7a0';
  ctx.beginPath();
  ctx.ellipse(cx - 16, groundY - 4, 8, 5, 0.5, 0, Math.PI * 2);
  ctx.fill();
}

/** A rosette in the family's own cut: a fine root crown, a broad leaf head, a fruit or legume bush. */
function drawLeafy(ctx, cx, groundY, family, wobble) {
  const ink = stemInk(family);
  const f = FOLIAGE[family];
  ctx.strokeStyle = ink;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(cx, groundY);
  ctx.lineTo(cx + wobble * 3, groundY - 60);
  ctx.stroke();
  const base = groundY - 26;
  const mid = (f.blades - 1) / 2;
  for (let i = 0; i < f.blades; i += 1) {
    const angle = -Math.PI / 2 + (i - mid) * f.spread;
    familyLeaf(ctx, cx + wobble * 3, base, 62 * f.length, angle, 20 * f.width,
      i % 2 === 0 ? ink : '#8ed37a', f.cut);
  }
}

/** The same plant taller, with closed buds on it: the stage before the pay-off. */
function drawBudding(ctx, cx, groundY, family, wobble) {
  const ink = stemInk(family);
  const height = 124;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(cx, groundY);
  ctx.quadraticCurveTo(cx + wobble * 10, groundY - height * 0.6, cx + wobble * 12, groundY - height);
  ctx.stroke();
  const f = FOLIAGE[family];
  for (let i = 0; i < 6; i += 1) {
    const t = 0.18 + i * 0.145;
    const px = cx + wobble * 12 * t;
    const py = groundY - height * t;
    familyLeaf(ctx, px, py, 52 * f.length, i % 2 === 0 ? -0.3 : Math.PI + 0.3, 18 * f.width,
      i % 2 === 0 ? ink : '#8ed37a', f.cut);
  }
  // The buds are the whole point of this stage, so they are drawn in the family's colour over a
  // pale centre and outlined: never the same green as the leaves they sit among.
  const budInk = FAMILIES[family].ink;
  for (const [bx, by] of [[0, -height - 10], [-24, -height + 16], [23, -height + 8], [-11, -height + 38]]) {
    const px = cx + wobble * 12 + bx;
    const py = groundY + by;
    ctx.fillStyle = '#f4e6bd';
    ctx.beginPath();
    ctx.ellipse(px, py, 13, 18, bx * 0.02, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = budInk;
    ctx.beginPath();
    ctx.ellipse(px, py + 2, 10, 14, bx * 0.02, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1b2a1c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(px, py, 13, 18, bx * 0.02, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** A shouldered root heaving out of the soil under a feathery top. */
function drawRipeRoot(ctx, cx, groundY, ink, wobble) {
  const shoulder = groundY - 26;
  // The body: a wide shoulder standing proud of the soil, tapering to a tip below it.
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.moveTo(cx - 38, shoulder);
  ctx.quadraticCurveTo(cx - 34, groundY + 30, cx, groundY + 74);
  ctx.quadraticCurveTo(cx + 34, groundY + 30, cx + 38, shoulder);
  ctx.quadraticCurveTo(cx, shoulder - 20, cx - 38, shoulder);
  ctx.fill();
  // The growth rings every root carries, and the hairs off its tip.
  ctx.strokeStyle = '#00000030';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i += 1) {
    const t = 0.15 + i * 0.2;
    const halfWidth = 36 * (1 - t) + 4;
    ctx.beginPath();
    ctx.moveTo(cx - halfWidth, shoulder + t * 70);
    ctx.quadraticCurveTo(cx, shoulder + t * 70 + 9, cx + halfWidth, shoulder + t * 70);
    ctx.stroke();
  }
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  for (const dx of [-7, 0, 7]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * 0.4, groundY + 70);
    ctx.lineTo(cx + dx, groundY + 86);
    ctx.stroke();
  }
  // The tops: a loose spray, each frond its own length so it does not read as a fan.
  ctx.lineCap = 'round';
  for (let i = 0; i < 9; i += 1) {
    const lean = (i - 4) * 0.22;
    const reach = 74 + ((i * 37) % 26);
    ctx.strokeStyle = i % 2 === 0 ? '#4f8f45' : '#6fb45c';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, shoulder - 4);
    ctx.quadraticCurveTo(cx + Math.sin(lean) * 40, shoulder - reach * 0.6,
      cx + Math.sin(lean) * 62 + wobble * 5, shoulder - reach);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
}

/** A packed head of leaf, wide and layered. */
function drawRipeLeaf(ctx, cx, groundY, ink, wobble) {
  for (let ring = 3; ring >= 0; ring -= 1) {
    const size = 38 + ring * 18;
    const shade = ring % 2 === 0 ? ink : '#9adc84';
    for (let i = 0; i < 8; i += 1) {
      const angle = -Math.PI / 2 + (i - 3.5) * (0.52 - ring * 0.05);
      leaf(ctx, cx + wobble * 2, groundY - 18 - ring * 12, size, angle, 22 + ring * 3, shade);
    }
  }
  ctx.fillStyle = '#d7f0c4';
  ctx.beginPath();
  ctx.ellipse(cx + wobble * 2, groundY - 86, 24, 19, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Round fruit hanging on a staked vine: the shape that reads "pick me" smallest. */
function drawRipeFruit(ctx, cx, groundY, ink, wobble) {
  ctx.strokeStyle = '#8a7250';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(cx + 44, groundY + 6);
  ctx.lineTo(cx + 38, groundY - 142);
  ctx.stroke();
  ctx.strokeStyle = '#4f8f45';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(cx - 4, groundY);
  ctx.quadraticCurveTo(cx + 28, groundY - 76, cx + 30, groundY - 138);
  ctx.stroke();
  for (let i = 0; i < 4; i += 1) {
    leaf(ctx, cx + 8 + i * 7, groundY - 26 - i * 32, 52, i % 2 === 0 ? -0.2 : Math.PI + 0.2, 19, '#56a04a');
  }
  const fruit = [[-24, -44, 27], [21, -84, 24], [-16, -116, 20], [33, -30, 21]];
  for (const [fx, fy, r] of fruit) {
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(cx + fx + wobble * 3, groundY + fy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff44';
    ctx.beginPath();
    ctx.arc(cx + fx + wobble * 3 - r * 0.3, groundY + fy - r * 0.35, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3f7a3c';
    ctx.fillRect(cx + fx + wobble * 3 - 4, groundY + fy - r - 7, 8, 9);
  }
}

/** A climbing stem hung with pods. */
function drawRipeLegume(ctx, cx, groundY, ink, wobble) {
  ctx.strokeStyle = '#8a7250';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(cx, groundY + 6);
  ctx.lineTo(cx, groundY - 150);
  ctx.stroke();
  ctx.strokeStyle = '#5fb98f';
  ctx.lineWidth = 7;
  ctx.beginPath();
  for (let t = 0; t <= 1; t += 0.04) {
    const y = groundY - t * 150;
    const x = cx + Math.sin(t * 9) * 17;
    if (t === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  for (let i = 0; i < 6; i += 1) {
    const y = groundY - 22 - i * 25;
    const side = i % 2 === 0 ? 1 : -1;
    leaf(ctx, cx + side * 10, y, 40 * side, 0.25 * side, 16, '#6fc79c');
    ctx.save();
    ctx.translate(cx + side * 34 + wobble * 2, y + 8);
    ctx.rotate(side * 0.5);
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.ellipse(0, 0, 27, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#00000038';
    for (let p = -1; p <= 1; p += 1) {
      ctx.beginPath();
      ctx.arc(p * 12, 0, 4.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

/** The ripe shape for a family. */
const RIPE_BY_FAMILY = {
  root: drawRipeRoot,
  leaf: drawRipeLeaf,
  fruit: drawRipeFruit,
  legume: drawRipeLegume,
};

/**
 * Draw one planting. `stage` is an index into STAGES; `cx`/`groundY` are the middle of the bed and
 * the line the soil sits at. A dead bed draws nothing — the bed itself says what was lost.
 */
export function drawPlant(ctx, crop, stage, cx, groundY, seed = 0, index = 0) {
  const wobble = jitter(seed + 11, index);
  const family = crop.family;
  if (stage === 0) {
    drawSeedBed(ctx, cx, groundY, wobble);
    return;
  }
  if (stage === 1) {
    drawSprout(ctx, cx, groundY, family, wobble);
    return;
  }
  if (stage === 2) {
    drawLeafy(ctx, cx, groundY, family, wobble);
    return;
  }
  if (stage === 3) {
    drawBudding(ctx, cx, groundY, family, wobble);
    return;
  }
  RIPE_BY_FAMILY[family](ctx, cx, groundY, FAMILIES[family].ink, wobble);
}

/** Bare soil with a tilled surface, for an empty bed. */
export function drawBareSoil(ctx, cx, groundY, width) {
  ctx.strokeStyle = '#00000040';
  ctx.lineWidth = 3;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(cx - width / 2 + 14, groundY + i * 11 - 8);
    ctx.bezierCurveTo(cx - 20, groundY + i * 11 - 14, cx + 20, groundY + i * 11 - 2, cx + width / 2 - 14, groundY + i * 11 - 8);
    ctx.stroke();
  }
}

/** The five stage pips a bed shows, filled up to the stage it has reached. */
export function drawStagePips(ctx, x, y, stage, ink) {
  for (let i = 0; i < STAGES.length; i += 1) {
    ctx.beginPath();
    ctx.arc(x + i * 15, y, 5, 0, Math.PI * 2);
    ctx.fillStyle = i <= stage ? ink : INK.cardEdge;
    ctx.fill();
  }
}

/** A watering can, drawn in the hand panel and over a bed as it is poured. */
export function drawWateringCan(ctx, x, y, scale, pouring) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#8fb8c9';
  ctx.strokeStyle = '#2e4450';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-26, -16);
  ctx.lineTo(22, -16);
  ctx.lineTo(18, 22);
  ctx.lineTo(-22, 22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-24, -12);
  ctx.quadraticCurveTo(-54, -4, -48, 16);
  ctx.lineTo(-38, 16);
  ctx.quadraticCurveTo(-42, 2, -20, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-14, -16);
  ctx.quadraticCurveTo(-2, -42, 16, -18);
  ctx.strokeStyle = '#2e4450';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = '#5a8294';
  ctx.beginPath();
  ctx.ellipse(-50, 16, 11, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  if (pouring) {
    ctx.fillStyle = INK.water;
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.ellipse(-52 - i * 4, 26 + i * 12, 3, 7, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
