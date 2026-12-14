// The tide: 36 cards that rewrite the board every round. Each round the tide turns one notch
// (low, rising, high, ebbing), draws the next card of its deck, and floods every tile whose
// flood line is under the water: shallow water costs 2 move, deep water can be crossed by no one.
//
// A card may also touch the battle: surge and ebb move the water a notch, brine scours whoever
// stands in it, salvage pays the crew command points, dread shakes a court's morale.

export const TIDE_CARDS = [
  { id: 'calm', name: 'Glass Calm', delta: 0, effect: 'calm', text: 'The water lies flat. No change.' },
  { id: 'surge', name: 'Surge', delta: 1, effect: 'surge', text: 'The water climbs a notch.' },
  { id: 'ebb', name: 'Ebb', delta: -1, effect: 'ebb', text: 'The water drops a notch.' },
  { id: 'brine', name: 'Brine Wash', delta: 0, effect: 'brine', text: 'Everyone standing in water takes 3.' },
  { id: 'salvage', name: 'Salvage Float', delta: 0, effect: 'salvage', text: 'The crew gains 2 CP.' },
  { id: 'dread', name: 'Dread Swell', delta: 1, effect: 'dread', text: 'The court loses 1 morale.' },
  { id: 'gift', name: 'Gift of the Tide', delta: -1, effect: 'gift', text: 'The crew gains 1 morale.' },
  { id: 'scour', name: 'Scouring Pull', delta: 0, effect: 'scour', text: 'Court units in water take 4.' },
  { id: 'heal', name: 'Salt Bloom', delta: 0, effect: 'heal', text: 'The crew heals 4.' },
  { id: 'wreck', name: 'Wreckage', delta: 0, effect: 'wreck', text: 'Exposed flats gain cover.' },
  { id: 'undertow', name: 'Undertow', delta: 0, effect: 'undertow', text: 'Every unit is pulled 1 toward water.' },
  { id: 'spring', name: 'Spring Tide', delta: 2, effect: 'spring', text: 'The water leaps two notches.' },
  { id: 'neap', name: 'Neap Tide', delta: -2, effect: 'neap', text: 'The water falls two notches.' },
  { id: 'lanterns', name: 'Lantern Tide', delta: 0, effect: 'lanterns', text: 'Both sides see: +1 morale each.' },
  { id: 'murk', name: 'Murk', delta: 1, effect: 'murk', text: 'The court heals 5 in the dark.' },
  { id: 'gleam', name: 'Gleam', delta: -1, effect: 'gleam', text: 'The crew gains 1 CP and 1 morale.' },
  { id: 'gale', name: 'Salt Gale', delta: 0, effect: 'gale', text: 'Every unit takes 2 from the spray.' },
  { id: 'hush', name: 'Hush', delta: 0, effect: 'hush', text: 'Both sides recover 1 morale.' },
  { id: 'rip', name: 'Rip Current', delta: 2, effect: 'rip', text: 'The water leaps; the court loses 1 morale.' },
  { id: 'shallows', name: 'Shallows Wide', delta: -1, effect: 'shallows', text: 'The water drops; the crew heals 3.' },
  { id: 'bell', name: 'Bell Buoy', delta: 0, effect: 'bell', text: 'The crew gains 2 CP.' },
  { id: 'fogbank', name: 'Fogbank', delta: 0, effect: 'fogbank', text: 'The court loses 2 HIT this round.' },
  { id: 'beacon', name: 'Beacon', delta: 0, effect: 'beacon', text: 'The crew gains 10 HIT this round.' },
  { id: 'wrack', name: 'Wrack Line', delta: 1, effect: 'wrack', text: 'The water climbs; a wreck gives cover.' },
  { id: 'pull', name: 'The Long Pull', delta: -1, effect: 'pull', text: 'The water drops; the court is dragged in.' },
  { id: 'salt', name: 'Salt in the Wound', delta: 0, effect: 'salt', text: 'Wounded court units take 3.' },
  { id: 'lull', name: 'Lull', delta: 0, effect: 'lull', text: 'Both sides gain 2 CP.' },
  { id: 'flood', name: 'Flood Bell', delta: 1, effect: 'flood', text: 'The water climbs; the crew gains 1 CP.' },
  { id: 'drain', name: 'Drain', delta: -1, effect: 'drain', text: 'The water drops; the court loses 1 morale.' },
  { id: 'shoal', name: 'Shoal Rise', delta: -1, effect: 'shoal', text: 'The water drops; the crew gains 1 morale.' },
  { id: 'clash', name: 'Clashing Tides', delta: 0, effect: 'clash', text: 'Both sides lose 1 morale.' },
  { id: 'vigil', name: 'Vigil', delta: 0, effect: 'vigil', text: 'The crew gains guard this round.' },
  { id: 'howl', name: 'Howl', delta: 1, effect: 'howl', text: 'The water climbs; every court unit gains 1 morale.' },
  { id: 'drift', name: 'Drift', delta: 0, effect: 'drift', text: 'The water shifts: one pool moves.' },
  { id: 'mercy', name: 'Mercy of the Deep', delta: 0, effect: 'mercy', text: 'The weakest crew member heals 8.' },
  { id: 'ledger', name: 'Ledger Tide', delta: 0, effect: 'ledger', text: 'The crew gains 1 CP.' },
];

/** The tide's four notches: 0 low, 1 rising, 2 high, 3 ebbing... it cycles 1,2,3,2. */
export const TIDE_STAGES = ['LOW', 'RISING', 'HIGH', 'FALLING'];

/** The level the tide reaches this round. */
export function levelFor(round, delta) {
  const cycle = [1, 2, 3, 2];
  return Math.max(0, Math.min(3, cycle[(round - 1) % 4] + delta));
}

/** The card drawn on `round` from a deck offset by the map's seed. */
export function cardFor(round, deckOffset) {
  return TIDE_CARDS[(deckOffset + (round - 1) * 7) % TIDE_CARDS.length];
}

/**
 * Rewrite a map's rows under `level`: every tile whose flood line is under the water becomes
 * shallow (or deep, one notch lower). The base channel stays deep.
 */
export function floodedRows(map, level) {
  return map.rows.map((line, y) =>
    line
      .split('')
      .map((symbol, x) => {
        if (symbol === 'v') return 'v';
        const elevation = map.elevation[y]?.[x] ?? 2;
        if (elevation <= level - 1) return 'd';
        if (elevation <= level) return 'w';
        return symbol;
      })
      .join(''),
  );
}

/** Count the tiles the tide holds this round. */
export function floodedCount(rows) {
  let count = 0;
  for (const line of rows) for (const symbol of line) if (symbol === 'w' || symbol === 'd') count += 1;
  return count;
}
