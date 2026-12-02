// The look of TILTH: an ink-dark ground with warm parchment cards, botanical greens and one
// amber accent. Every colour the game draws is named here, so the garden has one palette and the
// beds stay the brightest thing on the screen.

export const INK = {
  /** The ground the whole board sits on. */
  night: '#141a17',
  deep: '#0e1310',
  /** Card and panel surfaces, lightest where the gardener looks most. */
  card: '#1d2622',
  cardEdge: '#2e3b34',
  parchment: '#efe3c8',
  parchmentDim: '#c9bda4',
  /** Bare soil, in the two shades a bed shows wet and dry. */
  soilWet: '#4a3426',
  soilDry: '#6b5240',
  /** Type. */
  text: '#f2ecdc',
  faint: '#92a096',
  /** The accents: amber leads, the rest carry meaning. */
  amber: '#f0b93e',
  leaf: '#7fc96b',
  water: '#6fb2e8',
  alarm: '#e2574c',
  rich: '#63cbb4',
};

/** The one font stack the whole game draws in. */
export const FONT = '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif';
/** The stack used for numbers, labels and anything that must line up in a column. */
export const MONO = '"SF Mono", "Menlo", "Consolas", "Liberation Mono", monospace';

/** A font string at a size and weight, in the display face. */
export function display(size, weight = 700) {
  return `${weight} ${size}px ${FONT}`;
}

/** A font string at a size and weight, in the label face. */
export function label(size, weight = 700) {
  return `${weight} ${size}px ${MONO}`;
}

/** A rounded rectangle path, the shape every card in the game is cut from. */
export function cardPath(ctx, x, y, w, h, r = 10) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** A filled card with a hairline edge: the panel shape used across the board. */
export function drawCard(ctx, x, y, w, h, fill = INK.card, edge = INK.cardEdge, r = 10) {
  cardPath(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = edge;
  ctx.stroke();
}

/** A small filled bar, used for moisture, tilth and the quota. */
export function drawMeter(ctx, x, y, w, h, fraction, ink, track = '#2b3630') {
  ctx.fillStyle = track;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = ink;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, fraction)) * w, h);
}

/** Text drawn once, left-aligned, in one call. */
export function write(ctx, text, x, y, font, ink, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = ink;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y);
}

/**
 * Text that is never allowed to run into whatever is beside it: it is set at `size`, stepped down
 * to `floor` while it is too wide, and cut with an ellipsis only if it still will not fit. Every
 * label on the board that sits next to another label goes through here, so no two can ever collide.
 */
export function writeFit(ctx, text, x, y, maxWidth, size, ink, { align = 'left', weight = 700, face = MONO, floor = 10 } = {}) {
  let at = size;
  ctx.font = `${weight} ${at}px ${face}`;
  while (ctx.measureText(text).width > maxWidth && at > floor) {
    at -= 1;
    ctx.font = `${weight} ${at}px ${face}`;
  }
  let shown = text;
  while (ctx.measureText(shown).width > maxWidth && shown.length > 1) {
    shown = `${shown.slice(0, -2)}…`;
  }
  ctx.fillStyle = ink;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(shown, x, y);
  return ctx.measureText(shown).width;
}

/** The width `text` would take at a font, for laying one label out after another. */
export function widthOf(ctx, text, font) {
  ctx.font = font;
  return ctx.measureText(text).width;
}
