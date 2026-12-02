// The market: where the basket turns into coins, where seed is bought, and where the season's
// quota is settled. Selling is the only way coins arrive, and the quota is the only way a run ends
// early, so this file holds both halves of the run's pressure.

import { CROPS, cropById, seasonPrice } from './crops.js';
import { basketRows, basketValue, currentSeason, quotaStatus } from './garden.js';
import { SEASONS, quotaForSeason, DAYS_PER_SEASON, dayWithinSeason, RUN_DAYS } from './weather.js';

/** A seed packet costs a third of what the crop fetches at its best, rounded up, never under 2c. */
export function seedPrice(crop) {
  return Math.max(2, Math.ceil((crop.price * 1.5) / 3));
}

/** The seed shop's rows: every crop, its packet price and how many are already in the pouch. */
export function shopRows(state) {
  return CROPS.map((crop) => ({ crop, price: seedPrice(crop), held: state.pouch[crop.id] ?? 0 }));
}

/** Buy one packet of seed, if the coins are there. */
export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  const price = seedPrice(crop);
  if (state.coins < price) return { ok: false, why: `${crop.name} seed costs ${price}c` };
  state.coins -= price;
  state.pouch[cropId] = (state.pouch[cropId] ?? 0) + 1;
  return { ok: true, price };
}

/** Sell the whole basket at once. The coins count toward this season's quota as well as the purse. */
export function sellBasket(state) {
  const rows = basketRows(state);
  if (rows.length === 0) return { ok: false, why: 'the basket is empty' };
  const total = basketValue(state);
  state.coins += total;
  state.earned += total;
  state.basket = {};
  return { ok: true, total, rows };
}

/** The market line shown under the beds: what the basket is worth and what the season still needs. */
export function marketLine(state) {
  const { need, paid } = quotaStatus(state);
  const held = basketValue(state);
  const short = Math.max(0, need - paid);
  return { held, need, paid, short, daysLeft: DAYS_PER_SEASON - dayWithinSeason(state.day) };
}

/** The crop this season pays most for, which is what "what the season rewards" means on screen. */
export function seasonFavourite(state) {
  const season = currentSeason(state).id;
  return CROPS.filter((crop) => crop.loves === season)
    .sort((a, b) => seasonPrice(b, season) - seasonPrice(a, season))[0] ?? null;
}

/** Settle the quota on the last day of a season: paid or the run is over. */
export function settleSeason(state) {
  const need = quotaForSeason(state.quotaIndex);
  const paid = state.earned;
  state.settled[state.quotaIndex] = { need, paid, met: paid >= need };
  if (paid >= need) {
    state.quotaIndex = Math.min(3, state.quotaIndex + 1);
    return { paid: true, need };
  }
  return { paid: false, need, short: need - paid };
}

/** Each season's quota as it stands: settled, running now, or still ahead. */
export function seasonLedger(state) {
  return SEASONS.map((season, index) => {
    const settled = state.settled[index];
    if (settled !== null) return { season, state: settled.met ? 'paid' : 'missed', paid: settled.paid, need: settled.need };
    if (index === state.quotaIndex) return { season, state: 'live', paid: state.earned, need: quotaForSeason(index) };
    return { season, state: 'ahead', paid: 0, need: quotaForSeason(index) };
  });
}

/** The final score of a finished run: every coin earned, plus what is still standing in the beds. */
export function finalScore(state) {
  return state.earned + basketValue(state);
}

/** How far through the run the garden is, as a fraction, for the progress bar. */
export function runProgress(state) {
  return Math.min(1, (state.day - 1) / RUN_DAYS);
}
