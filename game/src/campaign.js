// The campaign: which map a battle is on, the squad carried from map to map, and the three
// screens around a battle (title, briefing, result). A battle ends in 'won' or 'lost'; the
// campaign moves to the next map on a win, and the run ends after the third.

import { createRandom } from './random.js';
import { MAPS, mapById } from './maps.js';
import { createBattle } from './battle.js';

export const CAMPAIGN = { mapIndex: 0, seed: 1, wins: 0, losses: 0 };

export function startBattle(mapId, seed) {
  const map = mapById(mapId);
  const battle = createBattle(map, createRandom(seed));
  return { map, battle, index: MAPS.findIndex((entry) => entry.id === map.id) };
}

export function nextMapId(currentId) {
  const index = MAPS.findIndex((entry) => entry.id === currentId);
  return MAPS[index + 1]?.id ?? null;
}
