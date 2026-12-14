// Every ability a unit can hold, keyed by id: its name, reach, command-point price and a
// one-line summary. This file is data only; combat.js holds the rules for each kind.

export const ABILITY = {
  strike: { name: 'Strike', reach: 1, cost: 1, kind: 'attack', summary: 'Hit an adjacent enemy.' },
  volley: { name: 'Volley', reach: 3, cost: 1, kind: 'attack', summary: 'Shoot one enemy in a straight line.' },
  lance: { name: 'Lance', reach: 2, cost: 1, kind: 'attack', summary: 'Hit every enemy in a line, up to 2 away.' },
  patch: { name: 'Patch', reach: 2, cost: 1, kind: 'heal', summary: 'Heal a nearby ally.' },
  guard: { name: 'Guard', reach: 0, cost: 1, kind: 'support', summary: 'Take half damage until your next turn.' },
  relay: { name: 'Relay', reach: 3, cost: 1, kind: 'support', summary: 'Give a nearby ally an extra action.' },
  shove: { name: 'Shove', reach: 1, cost: 1, kind: 'attack', summary: 'Push an adjacent enemy back one tile.' },
  sweep: { name: 'Sweep', reach: 1, cost: 1, kind: 'attack', summary: 'Hit every enemy around you.' },
  mortar: { name: 'Mortar', reach: 5, cost: 2, kind: 'attack', summary: 'Blast a tile and the 8 around it.' },
  pin: { name: 'Pin', reach: 2, cost: 1, kind: 'attack', summary: 'Damage an enemy and stop its next move.' },
  fuse: { name: 'Fuse', reach: 2, cost: 1, kind: 'heal', summary: 'Heal an ally and raise its hit by 10.' },
  overclock: { name: 'Overclock', reach: 3, cost: 2, kind: 'support', summary: 'Give an ally an extra action and +15 hit.' },
};

/** The ability ids, in the order the orders panel lists them. */
export const ABILITY_ORDER = ['strike', 'lance', 'sweep', 'volley', 'mortar', 'pin', 'shove', 'patch', 'fuse', 'guard', 'relay', 'overclock'];
