// The loop. It holds the one game object, hands keys and clicks to commands.js, and draws
// whichever screen the game is on. Everything else lives in a file of its own.

import { createGarden } from './garden.js';
import { seedFromQuery } from './rng.js';
import { BOARD, fitBoard } from './layout.js';
import { attachInput } from './input.js';
import { runCommand } from './commands.js';
import { drawGarden } from './render.js';
import { drawTitle, drawNightReport, drawMarket, drawEnd } from './screens.js';
import { sceneFromQuery } from './shots.js';
import { INK } from './palette.js';
import { isMuted } from './audio.js';

/**
 * Everything the loop needs: the garden, which screen is up, and the short-lived view effects.
 * `?seed=` picks the run and `?shot=` lands on a staged moment; with neither, the title screen
 * opens on a fresh garden.
 */
function openGame(search) {
  const seed = seedFromQuery(search);
  const scene = sceneFromQuery(search);
  return {
    state: scene === null ? createGarden(seed) : scene.build(seed),
    screen: scene === null ? 'title' : scene.screen,
    view: { toast: null, toastInk: INK.parchment, toastFrames: 0, pouringBed: null, pourFrames: 0 },
  };
}

const game = openGame(window.location.search);
const canvas = document.getElementById('garden');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

/** Run a command and say what changed, for anyone listening with a screen reader. */
function run(command) {
  runCommand(game, command);
  announce();
}

/** The one line a screen reader is given after every action. */
function announce() {
  const state = game.state;
  const bed = state.beds[state.selectedBed];
  statusLine.textContent = `Day ${state.day}. Bed ${state.selectedBed + 1}: `
    + `${bed.cropId === null ? 'bare soil' : bed.cropId}, water ${bed.moisture} percent, soil ${bed.tilth} percent. `
    + `${state.can.water} cans left, ${state.coins} coins.`;
}

attachInput(canvas, () => game.screen, () => game.state, run);

/** Match the drawing buffer to the window and to the screen's pixel ratio. */
function resize() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * ratio);
  canvas.height = Math.floor(window.innerHeight * ratio);
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
}
window.addEventListener('resize', resize);
resize();

/** The screen the game is on, drawn into the fixed 1536×960 board. */
function drawScreen() {
  if (game.screen === 'title') drawTitle(ctx, game.state);
  else if (game.screen === 'night') drawNightReport(ctx, game.state);
  else if (game.screen === 'market') drawMarket(ctx, game.state);
  else if (game.screen === 'end') drawEnd(ctx, game.state);
  else drawGarden(ctx, game.state, game.view);
}

/** One frame: age the short-lived effects, fit the board to the window, draw. */
function frame() {
  if (game.view.toastFrames > 0 && (game.view.toastFrames -= 1) === 0) game.view.toast = null;
  if (game.view.pourFrames > 0) game.view.pourFrames -= 1;

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = INK.deep;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const ratio = canvas.width / window.innerWidth;
  const fit = fitBoard(window.innerWidth, window.innerHeight);
  ctx.setTransform(fit.scale * ratio, 0, 0, fit.scale * ratio, fit.offsetX * ratio, fit.offsetY * ratio);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, BOARD.width, BOARD.height);
  ctx.clip();
  drawScreen();
  if (isMuted()) {
    ctx.font = '700 13px "SF Mono", Menlo, monospace';
    ctx.fillStyle = INK.faint;
    ctx.textAlign = 'right';
    ctx.fillText('MUTED [M]', BOARD.width - 24, BOARD.height - 8);
  }
  ctx.restore();
  window.requestAnimationFrame(frame);
}

announce();
frame();
