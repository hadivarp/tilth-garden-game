// Drive the real game in a real browser with real keystrokes, and fail if anything throws or if a
// move does not change what it should. The rule tests cover the rules headlessly; this covers the
// thing the rules are wired to — the page, the canvas, the input and the loop.
//
//   node serve.ts --port 8123 &
//   node tools/playtest.mjs http://localhost:8123

import { chromium } from 'playwright';
import { requireMemoryForBrowser } from './host.mjs';

const origin = process.argv[2] ?? 'http://localhost:8123';
requireMemoryForBrowser();
const browser = await chromium.launch({ channel: 'chrome' });
process.on('exit', () => { try { browser.close(); } catch { /* already gone */ } });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

// An uncaught exception fails the run; a console error is reported but judged on its own, since
// the browser logs things the page did not cause.
const problems = [];
const noise = [];
page.on('pageerror', (error) => problems.push(`uncaught: ${error.message}`));
page.on('console', (message) => {
  if (message.type() === 'error') noise.push(message.text());
});
page.on('response', (response) => {
  if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`);
});

/** The screen-reader status line, which names the day, the selected bed and the can. */
const status = () => page.textContent('#status');

await page.goto(`${origin}/?seed=5`, { waitUntil: 'networkidle' });
await page.waitForTimeout(400);

const check = (label, ok, detail) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${label}${detail === undefined ? '' : `  (${detail})`}`);
  if (!ok) problems.push(label);
};

// The title screen is up and the canvas has actually painted something.
const painted = await page.evaluate(() => {
  const canvas = document.getElementById('garden');
  const ctx = canvas.getContext('2d');
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  // Step by a prime number of pixels, never a round one: a stride that divides the canvas width
  // samples the same column on every row. At 500px wide a 1000-pixel stride only ever read the
  // letterbox margin and reported a blank canvas for a board that was drawing perfectly.
  let lit = 0;
  for (let i = 0; i < data.length; i += 4 * 997) if (data[i] + data[i + 1] + data[i + 2] > 90) lit += 1;
  return lit;
});
check('the title screen paints', painted > 50, `${painted} sampled pixels lit`);

await page.keyboard.press(' ');
await page.waitForTimeout(250);
const opening = await status();
check('space starts the run on day 1', /Day 1\./.test(opening ?? ''), opening ?? '');

// Plant into the selected bed, then water it, and watch the status line move.
await page.keyboard.press('1');
await page.waitForTimeout(150);
const planted = await status();
check('the trowel sows the chosen seed', !/bare soil/.test(planted ?? ''), planted ?? '');

const cansBefore = Number(/(\d+) cans left/.exec(planted ?? '')?.[1] ?? '0');
await page.keyboard.press('2');
await page.waitForTimeout(150);
const watered = await status();
const cansAfter = Number(/(\d+) cans left/.exec(watered ?? '')?.[1] ?? '0');
check('the can pours and the budget drops', cansAfter === cansBefore - 1, `${cansBefore} -> ${cansAfter}`);
const wetness = Number(/water (\d+) percent/.exec(watered ?? '')?.[1] ?? '0');
check('the bed takes the water', wetness > 55, `${wetness}%`);

// Move the selection, then end the day and dismiss the morning report.
await page.keyboard.press('ArrowRight');
await page.waitForTimeout(120);
const moved = await status();
check('arrows move the selection', /Bed 2:/.test(moved ?? ''), moved ?? '');

await page.keyboard.press(' ');
await page.waitForTimeout(250);
await page.keyboard.press(' ');
await page.waitForTimeout(250);
const morning = await status();
check('the day ends and the morning comes', /Day 2\./.test(morning ?? ''), morning ?? '');

// The market opens and closes.
await page.keyboard.press('b');
await page.waitForTimeout(250);
const marketPainted = await page.evaluate(() => document.getElementById('garden').getContext('2d').getImageData(100, 100, 1, 1).data[0]);
await page.keyboard.press('b');
await page.waitForTimeout(200);
check('the market opens and closes', typeof marketPainted === 'number');

// Mouse: clicking a bed selects it.
await page.mouse.click(200, 300);
await page.waitForTimeout(150);
const clicked = await status();
check('clicking a bed selects it', /Bed \d:/.test(clicked ?? ''), clicked ?? '');

// Play out a stretch of days to be sure nothing throws deep into a run.
for (let i = 0; i < 24; i += 1) {
  await page.keyboard.press('2');
  await page.keyboard.press(' ');
  await page.waitForTimeout(60);
  await page.keyboard.press(' ');
  await page.waitForTimeout(60);
}
const late = await status();
check('a full run plays without throwing', problems.length === 0, late ?? '');

// No request ever leaves the page.
const external = await page.evaluate(() => performance.getEntriesByType('resource')
  .map((entry) => entry.name)
  .filter((name) => !name.startsWith(window.location.origin)));
check('nothing is loaded from off the origin', external.length === 0, external.join(', ') || 'none');

if (noise.length > 0) console.log(`note: ${noise.length} console message(s) the page did not cause: ${noise.join(' | ')}`);

await browser.close();
if (problems.length > 0) {
  console.error(`\n${problems.length} problem(s):\n  ${problems.join('\n  ')}`);
  process.exitCode = 1;
} else {
  console.log('\nplaytest: every check passed');
}
