// Take the entry's screenshots from the running game. It opens game/index.html in a real browser
// at the board's own 1536×960, waits for the canvas to settle, and writes each shot in shots.json
// to screenshots/ as a JPEG under the scorer's 256 KiB cap.
//
//   node serve.ts --port 8123 &
//   node tools/shoot.mjs http://localhost:8123
//
// Nothing here is part of the game: game/ never loads it, and the shipped build has no dependency
// on it. It exists so every screenshot is a render of the shipped code and never a mock-up.

import { chromium } from 'playwright';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const origin = process.argv[2] ?? 'http://localhost:8123';
const shots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));
const outDir = join(root, 'screenshots');
mkdirSync(outDir, { recursive: true });

// The desktop Chrome already on this machine, so the shots come from the browser a player uses.
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({
  viewport: { width: 1536, height: 960 },
  deviceScaleFactor: 2,
});

for (const shot of shots) {
  const url = `${origin}/${shot.query}`;
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  const buffer = await page.screenshot({ type: 'jpeg', quality: shot.quality ?? 82, scale: 'css' });
  writeFileSync(join(outDir, shot.name), buffer);
  console.log(`${shot.name}  ${(buffer.length / 1024).toFixed(1)} KiB  ${url}`);
  if (errors.length > 0) {
    console.error(`  page errors: ${errors.join(' | ')}`);
    process.exitCode = 1;
  }
}

await browser.close();
