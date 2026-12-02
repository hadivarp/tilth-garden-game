// What the machine has left, for the tools that drive a browser.
//
// Nothing in game/ uses this. It exists because a headless Chrome is the heaviest thing this
// repository runs, and on a loaded machine it is the thing that gets killed — usually halfway
// through writing a screenshot, which leaves a truncated JPEG that looks like a rendering bug.
// Better to refuse to start than to produce a file nobody can trust.

import { execFileSync } from 'node:child_process';
import { freemem, totalmem } from 'node:os';

/**
 * The share of memory actually available, 0–100.
 *
 * `os.freemem()` is not usable for this on macOS: it counts only wholly free pages and ignores the
 * inactive and purgeable ones the kernel will hand over on demand, so it read 0.7% on a machine
 * with 45% genuinely free. `memory_pressure` reports the number the kernel acts on; os.freemem is
 * the fallback where that command does not exist.
 */
export function freeMemoryPercent() {
  try {
    const out = execFileSync('memory_pressure', { encoding: 'utf8', timeout: 5000 });
    const found = /System-wide memory free percentage:\s*(\d+)%/.exec(out);
    if (found !== null) return Number(found[1]);
  } catch {
    // Not macOS, or the command is unavailable: fall through to the portable reading.
  }
  return Math.round((freemem() / totalmem()) * 100);
}

/** Refuse to launch a browser when the machine is too tight for one, rather than be killed mid-write. */
export function requireMemoryForBrowser(floor = 12) {
  const free = freeMemoryPercent();
  if (free < floor) {
    console.error(`only ${free}% of memory is free and a browser needs at least ${floor}%: `
      + 'close something and run this again rather than trust what it would write');
    process.exit(2);
  }
  console.log(`memory ${free}% free`);
  return free;
}

/**
 * Run `work` with a browser and close it however that ends. Playwright leaves the process alive on
 * a thrown error, and a stray headless Chrome on a machine already short of memory is how the next
 * run gets killed instead.
 */
export async function withBrowser(chromium, options, work) {
  const browser = await chromium.launch({ channel: 'chrome', ...options });
  try {
    return await work(browser);
  } finally {
    await browser.close().catch(() => {});
  }
}
