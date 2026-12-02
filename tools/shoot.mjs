// Take the entry's screenshots from the running game, and refuse to write one the scorer would
// reject. Nothing in game/ loads this; the shipped build has no dependency on it. It exists so
// every screenshot is a render of the shipped code and never a mock-up.
//
//   node serve.ts --port 8123 &
//   node tools/shoot.mjs http://localhost:8123
//
// The gate's rule for screenshots/, word for word from the competition bundle:
//   "each a regular file ... at most 256 KiB, a whole PNG or JPEG, its long side at most 1280 and
//    its short side at least 480 pixels"
// so the board's own 1536x960 cannot be stored. Each shot is rendered at twice the stored size and
// downsampled to 1280x800 — the largest legal size, and the same 1.6 shape as the board, so the
// cover still fills the judge view's 768x480 cell with no letterboxing.

import { chromium } from 'playwright';
import { readFileSync, mkdirSync, writeFileSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { requireMemoryForBrowser, withBrowser } from './host.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const origin = process.argv[2] ?? 'http://localhost:8123';
const shots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));
const outDir = join(root, 'screenshots');
mkdirSync(outDir, { recursive: true });

/** The scorer's caps on a stored screenshot. */
const STORED = { w: 1280, h: 800 };
const MAX_BYTES = 256 * 1024;
const MIN_SHORT_SIDE = 480;

requireMemoryForBrowser();

let failed = false;
// The desktop Chrome already on this machine, so the shots come from the browser a player uses.
await withBrowser(chromium, {}, async (browser) => {
const page = await browser.newPage({
  viewport: { width: STORED.w, height: STORED.h },
  deviceScaleFactor: 2,
});

for (const shot of shots) {
  const url = `${origin}/${shot.query}`;
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);

  // Rendered at 2560x1600, stored at 1280x800: the extra pixels become sharper type, not a bigger file.
  const raw = await page.screenshot({ type: 'png' });
  const target = join(outDir, shot.name);
  execFileSync('magick', ['png:-', '-resize', `${STORED.w}x${STORED.h}`, '-quality', String(shot.quality ?? 88), target], { input: raw });

  const bytes = statSync(target).size;
  const size = execFileSync('magick', ['identify', '-format', '%w %h', target]).toString().split(' ').map(Number);
  const [width, height] = size;
  const longSide = Math.max(width, height);
  const shortSide = Math.min(width, height);
  const bad = [];
  if (longSide > STORED.w) bad.push(`long side ${longSide} over 1280`);
  if (shortSide < MIN_SHORT_SIDE) bad.push(`short side ${shortSide} under 480`);
  if (bytes > MAX_BYTES) bad.push(`${bytes} bytes over ${MAX_BYTES}`);
  if (errors.length > 0) bad.push(`page errors: ${errors.join(' | ')}`);

  console.log(`${shot.name}  ${width}x${height}  ${(bytes / 1024).toFixed(1)} KiB  ${bad.length === 0 ? 'ok' : `REJECTED: ${bad.join('; ')}`}`);
  if (bad.length > 0) failed = true;
}

if (shots.length < 3 || shots.length > 4) {
  console.error(`shots.json names ${shots.length} screenshots; the gate takes 3 or 4`);
  failed = true;
}
});

if (failed) process.exitCode = 1;
