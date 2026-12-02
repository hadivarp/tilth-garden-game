// The twelve crops of TILTH and the four plant families they belong to.
// A crop's family is the whole game: the soil remembers the last family grown in a bed, so what a
// crop *is* matters more than what it pays. Growth stages are shared by every crop; the art in
// plants.js draws each stage differently per family.

/**
 * The four families. `feeds` is what one season in this bed does to its tilth when the crop is
 * lifted: legumes leave the soil better than they found it, fruit strips it hardest.
 */
export const FAMILIES = {
  root: { id: 'root', name: 'ROOT', feeds: -14, ink: '#e8a33d', note: 'breaks the ground open' },
  leaf: { id: 'leaf', name: 'LEAF', feeds: -9, ink: '#7fc96b', note: 'fast, thirsty, cheap' },
  fruit: { id: 'fruit', name: 'FRUIT', feeds: -24, ink: '#e2574c', note: 'slow, rich, greedy' },
  legume: { id: 'legume', name: 'LEGUME', feeds: +26, ink: '#63cbb4', note: 'puts nitrogen back' },
};

/** The five growth stages every crop passes through, in order. */
export const STAGES = ['SEED', 'SPROUT', 'LEAFY', 'BUDDING', 'RIPE'];

/**
 * Every crop. `ripen` is the watered nights from sowing to RIPE — the whole point of the number is
 * that the crops pay off on different schedules, and that a season is seven days, so a nine-night
 * pumpkin has to be sown in one season and lifted in the next. `thirst` is water drawn per night,
 * `price` is the base coin value of one lift, `loves` the season that pays 1.5× and `hates` the
 * season in which it will not advance at all.
 */
export const CROPS = [
  { id: 'radish', name: 'Scarlet Radish', family: 'root', ripen: 4, thirst: 1, price: 9, loves: 'spring', hates: 'winter' },
  { id: 'carrot', name: 'Amber Carrot', family: 'root', ripen: 5, thirst: 2, price: 14, loves: 'autumn', hates: null },
  { id: 'parsnip', name: 'Night Parsnip', family: 'root', ripen: 6, thirst: 1, price: 30, loves: 'winter', hates: null },
  { id: 'lettuce', name: 'Lantern Lettuce', family: 'leaf', ripen: 4, thirst: 2, price: 8, loves: 'spring', hates: 'winter' },
  { id: 'spinach', name: 'Frost Spinach', family: 'leaf', ripen: 5, thirst: 2, price: 12, loves: 'winter', hates: null },
  { id: 'chard', name: 'Copper Chard', family: 'leaf', ripen: 6, thirst: 3, price: 20, loves: 'summer', hates: null },
  { id: 'tomato', name: 'Ember Tomato', family: 'fruit', ripen: 6, thirst: 3, price: 38, loves: 'summer', hates: 'winter' },
  { id: 'aubergine', name: 'Dusk Aubergine', family: 'fruit', ripen: 7, thirst: 3, price: 44, loves: 'summer', hates: 'winter' },
  { id: 'pumpkin', name: 'Hollow Pumpkin', family: 'fruit', ripen: 9, thirst: 2, price: 72, loves: 'autumn', hates: 'winter' },
  { id: 'moonpea', name: 'Moonpea', family: 'legume', ripen: 4, thirst: 2, price: 11, loves: 'spring', hates: null },
  { id: 'vetch', name: 'Clover Vetch', family: 'legume', ripen: 4, thirst: 1, price: 9, loves: 'autumn', hates: null },
  { id: 'ironbean', name: 'Ironbean', family: 'legume', ripen: 6, thirst: 2, price: 24, loves: 'summer', hates: null },
];

const BY_ID = new Map(CROPS.map((crop) => [crop.id, crop]));

/** One crop by its id. */
export function cropById(id) {
  return BY_ID.get(id);
}

/** The stage name a planting has reached, from how many growth steps it has taken. */
export function stageName(steps) {
  return STAGES[Math.min(steps, STAGES.length - 1)];
}

/** The watered nights a crop needs to reach RIPE. */
export function stepsToRipe(crop) {
  return crop.ripen;
}

/**
 * Which of the five stages a planting is showing, from the nights it has grown. The stages are
 * spread evenly over the crop's own ripening time, so a four-night radish and a nine-night pumpkin
 * both pass through all five and a bed always reads as early, middle or ready.
 */
export function stageOf(crop, steps) {
  if (steps >= crop.ripen) return 4;
  return Math.min(4, Math.floor((steps * 4) / crop.ripen));
}

/** What one lift of this crop fetches in this season, before soil and threats take their cut. */
export function seasonPrice(crop, season) {
  if (crop.loves === season) return Math.round(crop.price * 1.5);
  if (crop.hates === season) return Math.round(crop.price * 0.6);
  return crop.price;
}

/** Whether this crop will advance a stage at all in the given season. */
export function growsIn(crop, season) {
  return crop.hates !== season;
}
