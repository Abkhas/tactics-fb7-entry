// The four factions: the player's SIGNAL corps and three hostile forces, each with a colour
// and a soft tint for panels. The boss belongs to the Null Choir, the towers' own faction.

export const FACTION = {
  signal: { name: 'SIGNAL Corps', colour: '#1f6feb', soft: '#dce8ff' },
  cinder: { name: 'Cinder Legion', colour: '#e0532b', soft: '#ffe2d5' },
  tide: { name: 'Tide Cult', colour: '#0f8f9e', soft: '#d2f1f1' },
  choir: { name: 'Null Choir', colour: '#a832cd', soft: '#f1d8fb' },
};

export const ALLY_FACTION = 'signal';
export const ALLY_SIDE = 'ally';
export const ENEMY_SIDE = 'enemy';
export const BOSS_FACTION = 'choir';

export function factionOf(id) {
  return FACTION[id] ?? FACTION.signal;
}
