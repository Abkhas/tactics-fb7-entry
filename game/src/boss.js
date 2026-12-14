// The Null Warden, the final map's boss: its own archetype and its own rules. It enrages at
// half HP and calls two echoes into the tower once, and the boss footer panel reads its phase.

import { BOSS_FACTION } from './factions.js';

export const BOSS = {
  id: 'warden',
  name: 'The Null Warden',
  role: 'Choir Warden',
  faction: BOSS_FACTION,
  shape: 'boss',
  hp: 110, move: 3, speed: 9, hit: 80, damage: [11, 14],
  abilities: ['sweep', 'mortar', 'pin'],
  blurb: 'Sweeps all who stand near. Mortar blasts from afar.',
  enrageAt: 0.5,
  enrageHit: 10,
  enrageDamage: 3,
  echoes: ['echo', 'echo'],
  echoTiles: [{ x: 8, y: 2 }, { x: 8, y: 6 }],
};

/** How the boss footer labels its current phase. */
export function bossPhase(unit) {
  if (unit.hp <= 0) return 'SILENCED';
  return unit.hp / unit.maxHp <= BOSS.enrageAt ? 'PHASE II · ENRAGED' : 'PHASE I · LISTENING';
}
