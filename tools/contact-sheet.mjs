// Rebuild the judge's contact sheet locally, so the entry can be checked the way it is read.
//
// The bounty's judge view (dossier-view/v1) composes one JPEG from the dossier's images: the cover
// — the first screenshot by name — fitted inside 768x480, with the others in a row beneath it in
// smaller cells, never enlarged. This reproduces that geometry from screenshots/ with ImageMagick,
// so the cover can be read at the size the judge actually reads it at.
//
//   node tools/contact-sheet.mjs [out.jpg]
//
// Nothing in game/ uses this; it is a check on the screenshots, not part of the entry.

import { execFileSync } from 'node:child_process';
import { readdirSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const shotsDir = join(root, 'screenshots');
const out = process.argv[2] ?? join(root, 'contact-sheet.jpg');

/** The cover is the first screenshot by name; the rest follow it in that order. */
const shots = readdirSync(shotsDir).filter((name) => /\.(jpe?g|png)$/i.test(name)).sort();
if (shots.length === 0) throw new Error('screenshots/ holds no image');

/** The judge view's own geometry. */
const COVER = { w: 768, h: 480 };
const GROUND = '#0b100d';

const cover = join(shotsDir, shots[0]);
const rest = shots.slice(1).map((name) => join(shotsDir, name));
const cellW = rest.length > 0 ? Math.floor(COVER.w / rest.length) - 6 : 0;

const coverPath = join(shotsDir, '.cover.png');
const rowPath = join(shotsDir, '.row.png');

execFileSync('magick', [
  cover, '-resize', `${COVER.w}x${COVER.h}>`,
  '-background', GROUND, '-gravity', 'center', '-extent', `${COVER.w}x${COVER.h}`, coverPath,
]);

if (rest.length > 0) {
  execFileSync('magick', [
    'montage', ...rest, '-tile', `${rest.length}x1`,
    '-geometry', `${cellW}x+3+3`, '-background', GROUND, rowPath,
  ]);
}

execFileSync('magick', [
  coverPath, ...(rest.length > 0 ? [rowPath] : []),
  '-background', GROUND, '-gravity', 'center', '-append',
  '-quality', '86', out,
]);

for (const temp of [coverPath, rowPath]) rmSync(temp, { force: true });
console.log(`${out}: cover ${shots[0]} at ${COVER.w}x${COVER.h}, ${rest.length} beneath`);
