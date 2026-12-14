// Unit archetypes: a shape with base stats, not an instance. The crew's classes (classes.js)
// and the two courts' 28 foes live here together; a battle spawns units from these, and each
// unit on the board keeps its own HP, position, morale mark and status.

import { CLASS } from './classes.js';

/**
 * The 28 foes of the two courts. Each carries three of the 56 orders, so an enemy's priced
 * orders are as real as the player's. Shallows Court holds the coast maps; Deep Court holds
 * the trench maps.
 */
export const FOES = [
  // ---- Shallows Court (14) ----
  { id: 'mudlark', name: 'Mudlark', role: 'Line', faction: 'court', shape: 'grunt', hp: 22, move: 3, speed: 9, hit: 68, damage: [5, 7], abilities: ['snare'] },
  { id: 'brineknife', name: 'Brineknife', role: 'Cutter', faction: 'court', shape: 'scout', hp: 20, move: 4, speed: 12, hit: 72, damage: [6, 8], abilities: ['cut', 'ambush'] },
  { id: 'shellbrute', name: 'Shellbrute', role: 'Breaker', faction: 'court', shape: 'brute', hp: 34, move: 3, speed: 8, hit: 70, damage: [9, 11], abilities: ['charge', 'brace'] },
  { id: 'tidepriest', name: 'Tidepriest', role: 'Mender', faction: 'court', shape: 'acolyte', hp: 22, move: 3, speed: 10, hit: 68, damage: [4, 6], heal: [7, 9], abilities: ['mend', 'fog'] },
  { id: 'wrackhound', name: 'Wrackhound', role: 'Hound', faction: 'court', shape: 'echo', hp: 18, move: 5, speed: 14, hit: 74, damage: [6, 8], abilities: ['dart'] },
  { id: 'harrower', name: 'Harrower', role: 'Marksman', faction: 'court', shape: 'gunner', hp: 26, move: 3, speed: 11, hit: 70, damage: [7, 9], abilities: ['crossfire'] },
  { id: 'siltmage', name: 'Siltmage', role: 'Tide', faction: 'court', shape: 'seer', hp: 20, move: 3, speed: 10, hit: 68, damage: [5, 7], abilities: ['silt', 'hex'] },
  { id: 'reefjaw', name: 'Reefjaw', role: 'Beast', faction: 'court', shape: 'brute', hp: 30, move: 3, speed: 9, hit: 72, damage: [8, 10], abilities: ['gore'] },
  { id: 'flatsentry', name: 'Flatsentry', role: 'Sentry', faction: 'court', shape: 'lancer', hp: 28, move: 4, speed: 10, hit: 74, damage: [6, 8], abilities: ['skewer'] },
  { id: 'gullpiper', name: 'Gullpiper', role: 'Caller', faction: 'court', shape: 'relay', hp: 18, move: 4, speed: 12, hit: 70, damage: [4, 6], abilities: ['mark'] },
  { id: 'splashcaller', name: 'Splashcaller', role: 'Shift', faction: 'court', shape: 'relay', hp: 22, move: 3, speed: 10, hit: 66, damage: [5, 7], abilities: ['lure', 'shoal'] },
  { id: 'eelwright', name: 'Eelwright', role: 'Binder', faction: 'court', shape: 'mortar', hp: 24, move: 3, speed: 10, hit: 72, damage: [7, 9], abilities: ['drag'] },
  { id: 'shoalguard', name: 'Shoalguard', role: 'Wall', faction: 'court', shape: 'bulwark', hp: 32, move: 3, speed: 8, hit: 68, damage: [7, 9], abilities: ['taunt', 'brace'] },
  { id: 'gibbersail', name: 'Gibbersail', role: 'Flank', faction: 'court', shape: 'scout', hp: 26, move: 4, speed: 12, hit: 70, damage: [6, 8], abilities: ['flankstep'] },

  // ---- Deep Court (14) ----
  { id: 'abyssgazer', name: 'Abyssgazer', role: 'Seer', faction: 'deep', shape: 'seer', hp: 24, move: 3, speed: 11, hit: 72, damage: [6, 8], abilities: ['hex'] },
  { id: 'paleleviathan', name: 'Pale Leviathan', role: 'Beast', faction: 'deep', shape: 'brute', hp: 44, move: 3, speed: 8, hit: 68, damage: [10, 13], abilities: ['surge'] },
  { id: 'trenchchanter', name: 'Trench Chanter', role: 'Mender', faction: 'deep', shape: 'acolyte', hp: 22, move: 3, speed: 10, hit: 68, damage: [4, 6], heal: [7, 9], abilities: ['springtide', 'reveal'] },
  { id: 'coldlantern', name: 'Cold Lantern', role: 'Marksman', faction: 'deep', shape: 'gunner', hp: 20, move: 3, speed: 12, hit: 74, damage: [5, 7], abilities: ['snapfire'] },
  { id: 'hollowmaw', name: 'Hollowmaw', role: 'Executioner', faction: 'deep', shape: 'brute', hp: 30, move: 3, speed: 10, hit: 70, damage: [8, 11], abilities: ['drown'] },
  { id: 'griefwake', name: 'Griefwake', role: 'Duelist', faction: 'deep', shape: 'lancer', hp: 26, move: 4, speed: 13, hit: 72, damage: [6, 9], abilities: ['feint'] },
  { id: 'marrowshell', name: 'Marrowshell', role: 'Wall', faction: 'deep', shape: 'bulwark', hp: 36, move: 3, speed: 8, hit: 66, damage: [7, 9], abilities: ['anchor'] },
  { id: 'drownedmask', name: 'Drowned Mask', role: 'Cleric', faction: 'deep', shape: 'patch', hp: 22, move: 3, speed: 10, hit: 70, damage: [5, 8], abilities: ['fog', 'cleanse'] },
  { id: 'widowtide', name: 'Widowtide', role: 'Binder', faction: 'deep', shape: 'mortar', hp: 24, move: 3, speed: 10, hit: 72, damage: [6, 8], abilities: ['root'] },
  { id: 'lanternjaw', name: 'Lanternjaw', role: 'Sapper', faction: 'deep', shape: 'sapper', hp: 28, move: 3, speed: 9, hit: 70, damage: [8, 10], abilities: ['shatter'] },
  { id: 'inkherald', name: 'Ink Herald', role: 'Flank', faction: 'deep', shape: 'relay', hp: 20, move: 4, speed: 12, hit: 68, damage: [5, 7], abilities: ['flankstep', 'mark'] },
  { id: 'pressurewisp', name: 'Pressure Wisp', role: 'Skirmish', faction: 'deep', shape: 'echo', hp: 18, move: 5, speed: 15, hit: 76, damage: [5, 7], abilities: ['dart', 'slipstream'] },
  { id: 'coralessence', name: 'Coral Essence', role: 'Forge', faction: 'deep', shape: 'patch', hp: 26, move: 3, speed: 9, hit: 68, damage: [5, 7], heal: [6, 8], abilities: ['plate'] },
  { id: 'thescriber', name: 'The Scriber', role: 'Scribe', faction: 'deep', shape: 'seer', hp: 22, move: 3, speed: 11, hit: 70, damage: [5, 7], abilities: ['crossfire', 'cleanse'] },
];

export const FOE = Object.fromEntries(FOES.map((entry) => [entry.id, entry]));

/** Every archetype a battle can spawn from, by id (classes, foes and bosses). */
export function archetype(id) {
  return CLASS[id] ?? FOE[id] ?? null;
}

/** The three orders a class brings by default: its first three skills. */
export function defaultLoadout(classId) {
  return CLASS[classId].skills.slice(0, 3);
}
