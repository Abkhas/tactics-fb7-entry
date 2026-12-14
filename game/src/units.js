// Unit archetypes: a shape with base stats, not an instance. A battle spawns units from these
// (world.js), and each unit on the board keeps its own HP, position and status.

export const ARCHETYPE = {
  // ---- SIGNAL Corps (the player's squad) ----
  vanguard: {
    name: 'Vanguard', role: 'Breaker', faction: 'signal', shape: 'lancer',
    hp: 34, move: 4, speed: 10, hit: 88, damage: [9, 12],
    abilities: ['strike', 'lance', 'shove'],
    blurb: 'Lance hits a whole line. Shove opens gaps.',
  },
  ranger: {
    name: 'Ranger', role: 'Skirmisher', faction: 'signal', shape: 'scout',
    hp: 26, move: 5, speed: 14, hit: 82, damage: [6, 9],
    abilities: ['strike', 'pin'],
    blurb: 'Fast flanker. Pin stops a move.',
  },
  medic: {
    name: 'Medic', role: 'Mender', faction: 'signal', shape: 'patch',
    hp: 24, move: 4, speed: 11, hit: 85, damage: [4, 6], heal: [9, 12],
    abilities: ['patch', 'fuse'],
    blurb: 'Patches allies. Fuse adds +10 hit.',
  },
  conduit: {
    name: 'Conduit', role: 'Relay', faction: 'signal', shape: 'relay',
    hp: 26, move: 4, speed: 12, hit: 86, damage: [5, 7],
    abilities: ['strike', 'relay'],
    blurb: 'Relay lets an ally act twice.',
  },
  bastion: {
    name: 'Bastion', role: 'Wall', faction: 'signal', shape: 'bulwark',
    hp: 46, move: 3, speed: 8, hit: 74, damage: [8, 10],
    abilities: ['strike', 'guard'],
    blurb: 'Guard halves incoming damage.',
  },

  // ---- Cinder Legion ----
  grunt: {
    name: 'Cinder Grunt', role: 'Line', faction: 'cinder', shape: 'grunt',
    hp: 20, move: 3, speed: 9, hit: 70, damage: [6, 8],
    abilities: ['strike'],
  },
  gunner: {
    name: 'Cinder Gunner', role: 'Marksman', faction: 'cinder', shape: 'gunner',
    hp: 16, move: 3, speed: 11, hit: 62, damage: [5, 7],
    abilities: ['volley'],
  },
  sapper: {
    name: 'Cinder Sapper', role: 'Breaker', faction: 'cinder', shape: 'sapper',
    hp: 22, move: 3, speed: 10, hit: 68, damage: [7, 9],
    abilities: ['strike', 'shove'],
  },
  mortar: {
    name: 'Cinder Mortar', role: 'Artillery', faction: 'cinder', shape: 'mortar',
    hp: 18, move: 2, speed: 7, hit: 58, damage: [8, 10],
    abilities: ['mortar'],
  },

  // ---- Tide Cult ----
  acolyte: {
    name: 'Tide Acolyte', role: 'Mender', faction: 'tide', shape: 'acolyte',
    hp: 20, move: 3, speed: 11, hit: 66, damage: [5, 7], heal: [7, 10],
    abilities: ['patch', 'pin'],
  },
  brute: {
    name: 'Tide Brute', role: 'Breaker', faction: 'tide', shape: 'brute',
    hp: 30, move: 3, speed: 8, hit: 72, damage: [9, 11],
    abilities: ['strike', 'sweep'],
  },
  seer: {
    name: 'Tide Seer', role: 'Conduit', faction: 'tide', shape: 'seer',
    hp: 22, move: 3, speed: 10, hit: 68, damage: [6, 8],
    abilities: ['volley', 'overclock'],
  },

  // ---- Null Choir ----
  echo: {
    name: 'Null Echo', role: 'Shade', faction: 'choir', shape: 'echo',
    hp: 18, move: 4, speed: 12, hit: 65, damage: [6, 8],
    abilities: ['strike'],
  },
  watcher: {
    name: 'Null Watcher', role: 'Marksman', faction: 'choir', shape: 'gunner',
    hp: 16, move: 3, speed: 11, hit: 64, damage: [5, 7],
    abilities: ['volley'],
  },
  chanter: {
    name: 'Null Chanter', role: 'Mender', faction: 'choir', shape: 'acolyte',
    hp: 20, move: 3, speed: 11, hit: 66, damage: [5, 7], heal: [7, 10],
    abilities: ['patch', 'pin'],
  },
};

export function archetype(id) {
  return ARCHETYPE[id];
}
