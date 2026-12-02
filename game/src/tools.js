// The tool belt. One tool is in hand at all times and is drawn in the hand panel — the watering
// can is the one you start the day holding. Five of the eight tools exist only to answer one
// named threat, so the counter for anything on the board is always a key away.

/**
 * The belt in key order (1–8). `cost` is coins spent each time the tool is used on a bed; the
 * three working tools are free. `answers` names the threat a tool clears, for the bed badges.
 */
export const TOOLS = [
  { key: '1', id: 'trowel', name: 'TROWEL', cost: 0, answers: null, does: 'plant the selected seed' },
  { key: '2', id: 'can', name: 'WATERING CAN', cost: 0, answers: null, does: 'pour 1 can into the bed' },
  { key: '3', id: 'basket', name: 'BASKET', cost: 0, answers: null, does: 'lift a ripe crop' },
  { key: '4', id: 'marigold', name: 'MARIGOLD', cost: 6, answers: 'aphids', does: 'clear aphids, 3 nights safe' },
  { key: '5', id: 'compost', name: 'COMPOST', cost: 14, answers: 'blight', does: 'clear blight, +28 tilth' },
  { key: '6', id: 'cloche', name: 'CLOCHE', cost: 10, answers: 'frost', does: 'cover the bed for 3 nights' },
  { key: '7', id: 'mulch', name: 'MULCH', cost: 8, answers: 'drought', does: 'halve this bed’s drying' },
  { key: '8', id: 'scarecrow', name: 'SCARECROW', cost: 20, answers: 'crows', does: 'guard every bed for 6 days' },
];

const BY_ID = new Map(TOOLS.map((tool) => [tool.id, tool]));

/** One tool by its id. */
export function toolById(id) {
  return BY_ID.get(id);
}

/** The tool a number key selects, or null for any other key. */
export function toolForKey(key) {
  return TOOLS.find((tool) => tool.key === key) ?? null;
}

/** How full the can is at the start of a day: the whole water budget for the morning. */
export const CAN_CAPACITY = 8;
/** What one pour puts into a bed. */
export const POUR_MOISTURE = 34;
/** What refilling at the well costs, and how many refills the well gives in a day. */
export const REFILL_COST = 5;
export const REFILLS_PER_DAY = 2;
