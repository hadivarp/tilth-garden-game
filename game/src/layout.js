// Where everything sits. The board is a fixed 1536 by 960 and is scaled to whatever window it is
// opened in, so one set of numbers places every panel and every hit test agrees with what is drawn.
//
// The beds take the whole left two thirds and are the largest thing on the board by a wide margin:
// a plant is drawn about 150 px tall, which is still legible when the board is shrunk to a
// thumbnail. Everything else is a narrow rail or a band.

/** The board's own size. Everything below is in these coordinates. */
export const BOARD = { width: 1536, height: 960 };

/** The strip of 28 day cells under the header: the season calendar. */
export const CALENDAR = { x: 20, y: 90, w: 1496, h: 64 };

/** The grid of six beds. */
export const BEDS = { x: 20, y: 164, w: 1000, cols: 3, rows: 2, cellW: 325, cellH: 258, gap: 12 };

/** The choice box, directly under the beds where the eye lands after them. */
export const DILEMMA = { x: 20, y: 700, w: 1000, h: 122 };

/** The right rail, top to bottom. */
export const RAIL = {
  x: 1032,
  w: 484,
  sky: { y: 164, h: 148 },
  pouch: { y: 320, h: 178 },
  memory: { y: 506, h: 82 },
  basket: { y: 596, h: 132 },
  quota: { y: 728, h: 94 },
};

/** The band along the bottom: the threat legend on the left, the controls on the right. */
export const FOOTER = { x: 20, y: 830, w: 1496, h: 112 };

/** The rectangle of bed `index` in the grid. */
export function bedRect(index) {
  const col = index % BEDS.cols;
  const row = Math.floor(index / BEDS.cols);
  return {
    x: BEDS.x + col * (BEDS.cellW + BEDS.gap),
    y: BEDS.y + row * (BEDS.cellH + BEDS.gap),
    w: BEDS.cellW,
    h: BEDS.cellH,
  };
}

/** The bed under a board-space point, or null. */
export function bedAt(px, py, count) {
  for (let index = 0; index < count; index += 1) {
    const r = bedRect(index);
    if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) return index;
  }
  return null;
}

/** The row of a list panel a board-space point falls on, or null. */
export function rowAt(py, top, rowHeight, count) {
  const index = Math.floor((py - top) / rowHeight);
  return index >= 0 && index < count ? index : null;
}

/** Fit the fixed board into a window, keeping its shape and centring it. */
export function fitBoard(windowW, windowH) {
  const scale = Math.min(windowW / BOARD.width, windowH / BOARD.height);
  return {
    scale,
    offsetX: (windowW - BOARD.width * scale) / 2,
    offsetY: (windowH - BOARD.height * scale) / 2,
  };
}

/** Turn a mouse position in the window into board coordinates. */
export function toBoard(px, py, fit) {
  return { x: (px - fit.offsetX) / fit.scale, y: (py - fit.offsetY) / fit.scale };
}
