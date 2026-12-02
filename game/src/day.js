// Ending the day. Everything that happens while you are not looking happens here, once, in a
// fixed order, and every step writes a line into the night report — so the morning panel can
// always answer "why did that wilt?" with the actual reason and not a guess.

import { cropOf, isRipe, currentSeason, BED_COLS } from './garden.js';
import { stepsToRipe, growsIn } from './crops.js';
import {
  clampMoisture, clampTilth, evaporation, harvestDrain,
  DRY_MOISTURE, FALLOW_RECOVERY, TIRED_TILTH,
} from './soil.js';
import { neighboursOf } from './threats.js';
import { settleSeason } from './market.js';
import { CAN_CAPACITY, REFILLS_PER_DAY } from './tools.js';
import { weatherForDay, seasonOfDay, dayWithinSeason, DAYS_PER_SEASON, RUN_DAYS } from './weather.js';

/** A crop is tender — frost kills it — unless winter is the season it loves. */
export function isTender(crop) {
  return crop !== null && crop.loves !== 'winter';
}

/** One line of the night report: what happened, to which bed, and whether it cost you. */
function event(report, kind, bedIndex, text) {
  report.events.push({ kind, bed: bedIndex, text });
}

/**
 * Run the night. Returns the report the morning shows: every bed's growth, every threat that
 * landed, what the season settled at, and whether the run is over.
 */
export function endDay(state) {
  const season = currentSeason(state);
  const weather = state.weather;
  const report = { day: state.day, weather, season, events: [], grew: 0, lost: 0 };

  for (let index = 0; index < state.beds.length; index += 1) {
    const bed = state.beds[index];
    const crop = cropOf(bed);

    // 1. Frost, before anything grows: a cloche is the only thing between a tender crop and the cold.
    if (weather.id === 'frost' && isTender(crop) && bed.cloche > 0 && bed.steps >= 1) {
      event(report, 'saved', index, `CLOCHE held the frost off the ${crop.name} in bed ${index + 1}`);
    }
    if (weather.id === 'frost' && isTender(crop) && bed.cloche === 0 && bed.steps >= 1) {
      bed.lostTo = `frost on night ${state.day} — no cloche over bed ${index + 1}`;
      event(report, 'lost', index, `FROST killed the ${crop.name} in bed ${index + 1} — no cloche`);
      bed.cropId = null;
      bed.steps = 0;
      bed.threat = null;
      report.lost += 1;
      continue;
    }

    // 2. Crows take a ripe crop left standing, unless the scarecrow is up.
    if (crop !== null && isRipe(bed) && state.scarecrow === 0 && state.rng.chance(0.45)) {
      bed.lostTo = `crows on night ${state.day} — left ripe with no scarecrow`;
      event(report, 'lost', index, `CROWS took the ripe ${crop.name} from bed ${index + 1}`);
      bed.cropId = null;
      bed.steps = 0;
      bed.threat = null;
      bed.lastFamily = crop.family;
      bed.tilth = clampTilth(bed.tilth + harvestDrain(crop.family));
      report.lost += 1;
      continue;
    }

    // 3. Water leaves the bed. Mulch holds it; rain puts it back.
    bed.moisture = clampMoisture(bed.moisture - evaporation(bed, crop, weather.drain));

    // 4. Growth, but only in a bed with water left in it and only in a season the crop tolerates.
    if (crop !== null && !isRipe(bed)) {
      if (bed.threat === 'blight') {
        bed.steps = Math.max(0, bed.steps - 1);
        event(report, 'threat', index, `BLIGHT dragged the ${crop.name} in bed ${index + 1} back a stage`);
      } else if (bed.moisture < DRY_MOISTURE) {
        event(report, 'dry', index, `bed ${index + 1} was too dry to grow (${bed.moisture}% — needs ${DRY_MOISTURE}%)`);
      } else if (!growsIn(crop, season.id)) {
        event(report, 'cold', index, `${crop.name} will not grow in ${season.name}`);
      } else {
        bed.steps += 1;
        report.grew += 1;
        if (bed.steps >= stepsToRipe(crop)) {
          event(report, 'ripe', index, `${crop.name} in bed ${index + 1} is RIPE`);
        }
      }
    }

    // 5. A bare bed rests and takes some of its tilth back.
    if (crop === null) bed.tilth = clampTilth(bed.tilth + FALLOW_RECOVERY);

    // 6. New trouble. One standing threat per bed; the tired beds are where blight starts.
    if (bed.threat === null && crop !== null) {
      if (bed.tilth < TIRED_TILTH && state.rng.chance(0.45)) {
        bed.threat = 'blight';
        event(report, 'threat', index, `BLIGHT took hold in bed ${index + 1} — the soil is tired (${bed.tilth}%)`);
      } else if (weather.id === 'heat' && bed.moisture < 45 && !bed.mulched && state.rng.chance(0.55)) {
        bed.threat = 'drought';
        event(report, 'threat', index, `DROUGHT is drying bed ${index + 1} faster than the can fills it`);
      } else if (bed.marigold === 0 && state.rng.chance(0.14)) {
        bed.threat = 'aphids';
        event(report, 'threat', index, `APHIDS settled on the ${crop.name} in bed ${index + 1}`);
      }
    }
  }

  // 7. Aphids walk to a neighbouring bed. This is what makes a marigold worth six coins.
  for (let index = 0; index < state.beds.length; index += 1) {
    if (state.beds[index].threat !== 'aphids') continue;
    for (const next of neighboursOf(index, BED_COLS, state.beds.length)) {
      const bed = state.beds[next];
      if (bed.cropId !== null && bed.threat === null && bed.marigold === 0 && state.rng.chance(0.4)) {
        bed.threat = 'aphids';
        event(report, 'threat', next, `APHIDS spread from bed ${index + 1} into bed ${next + 1}`);
      }
    }
  }

  // 8. Cover wears out.
  for (const bed of state.beds) {
    if (bed.cloche > 0) bed.cloche -= 1;
    if (bed.marigold > 0) bed.marigold -= 1;
  }
  if (state.scarecrow > 0) state.scarecrow -= 1;

  // 9. The calendar turns. A season's last night settles its quota, and a short season ends the run.
  const wasLastDayOfSeason = dayWithinSeason(state.day) === DAYS_PER_SEASON;
  if (wasLastDayOfSeason) {
    const settled = settleSeason(state);
    report.settled = settled;
    if (!settled.paid) {
      state.over = {
        won: false,
        reason: `${season.name} closed ${settled.short}c short of its ${settled.need}c quota`,
        day: state.day,
      };
    }
  }

  state.day += 1;
  if (state.day > RUN_DAYS && state.over === null) {
    state.over = { won: true, reason: 'all four seasons paid their quota', day: RUN_DAYS };
  }

  // 10. Morning: the can is full again, the well is open again, and the sky is set for the day.
  state.can = { water: CAN_CAPACITY, refills: REFILLS_PER_DAY };
  state.weather = weatherForDay(state.seed, state.day);
  state.forecast = [1, 2, 3].map((ahead) => weatherForDay(state.seed, state.day + ahead));
  state.night = report;
  return report;
}

/** The season a forecast day falls in, for the three-day strip in the sky panel. */
export function forecastSeason(day) {
  return seasonOfDay(Math.min(day, RUN_DAYS));
}
