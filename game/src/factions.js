// The three flags of the drowned coast: the player's TIDE CREW and the two courts that hold
// the ledger against it, each with a colour and a soft tint for panels.

export const FACTION = {
  crew: { name: 'Tide Crew', colour: '#0e7490', soft: '#d7eef3' },
  court: { name: 'Shallows Court', colour: '#e0532b', soft: '#ffe2d5' },
  deep: { name: 'Deep Court', colour: '#7c3aed', soft: '#ece4fb' },
};

export const ALLY_FACTION = 'crew';
export const ALLY_SIDE = 'ally';
export const ENEMY_SIDE = 'enemy';

export function factionOf(id) {
  return FACTION[id] ?? FACTION.crew;
}
