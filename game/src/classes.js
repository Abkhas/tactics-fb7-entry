// The 14 classes of the Tide Crew: stats, the shape the renderer draws, and the four skills
// each class can learn. A unit carries three of them into a battle (its priced orders), so the
// player chooses the loadout at camp, and every class still has four skills in the book.
//
// skills per class x 14 classes = 56 orders in the book (abilities.js).

export const CLASSES = [
  {
    id: 'tidewarden', name: 'Tidewarden', role: 'Hold', shape: 'lancer', faction: 'crew',
    hp: 36, move: 4, speed: 10, hit: 86, damage: [8, 11],
    skills: ['hold', 'reefbreak', 'undertow', 'ebbcall'],
    blurb: 'Holds the line and reads the tide. Ebbcall drains a pool.',
  },
  {
    id: 'brinelancer', name: 'Brinelancer', role: 'Pierce', shape: 'lancer', faction: 'crew',
    hp: 32, move: 4, speed: 11, hit: 84, damage: [9, 12],
    skills: ['skewer', 'saltpierce', 'riposte', 'tidelunge'],
    blurb: 'Long line strikes. Saltpierce is the heaviest spear in the crew.',
  },
  {
    id: 'reefscout', name: 'Reefscout', role: 'Skirmish', shape: 'scout', faction: 'crew',
    hp: 26, move: 5, speed: 14, hit: 82, damage: [6, 9],
    skills: ['dart', 'mark', 'skirmish', 'slipstream'],
    blurb: 'Fast, and Mark hands the whole crew +15 HIT on one foe.',
  },
  {
    id: 'saltmender', name: 'Saltmender', role: 'Mend', shape: 'patch', faction: 'crew',
    hp: 26, move: 4, speed: 11, hit: 84, damage: [4, 6], heal: [9, 12],
    skills: ['mend', 'springtide', 'cleanse', 'tidewell'],
    blurb: 'The crew healer. Tidewell heals and lifts morale.',
  },
  {
    id: 'deltagunner', name: 'DeltaGunner', role: 'Marksman', shape: 'gunner', faction: 'crew',
    hp: 28, move: 3, speed: 12, hit: 82, damage: [7, 10],
    skills: ['snapfire', 'crossfire', 'harpoon', 'fusillade'],
    blurb: 'Ranged fire. Fusillade blasts a tile from five away.',
  },
  {
    id: 'sumpsapper', name: 'SumpSapper', role: 'Breaker', shape: 'sapper', faction: 'crew',
    hp: 30, move: 4, speed: 9, hit: 80, damage: [8, 10],
    skills: ['charge', 'breach', 'silt', 'detonate'],
    blurb: 'Shoves and blasts. Silt raises cover on a flooded tile.',
  },
  {
    id: 'undertow', name: 'Undertow', role: 'Flank', shape: 'scout', faction: 'crew',
    hp: 28, move: 5, speed: 13, hit: 86, damage: [8, 11],
    skills: ['cut', 'ambush', 'flankstep', 'drown'],
    blurb: 'The flanker. Flankstep sets up the pincer; Drown finishes.',
  },
  {
    id: 'kelpbinder', name: 'KelpBinder', role: 'Bind', shape: 'relay', faction: 'crew',
    hp: 30, move: 4, speed: 10, hit: 82, damage: [5, 8],
    skills: ['snare', 'root', 'drag', 'choke'],
    blurb: 'Pins and drags. Root pins a whole 3x3.',
  },
  {
    id: 'shellbulwark', name: 'ShellBulwark', role: 'Wall', shape: 'bulwark', faction: 'crew',
    hp: 48, move: 3, speed: 8, hit: 76, damage: [7, 10],
    skills: ['brace', 'shell', 'taunt', 'anchor'],
    blurb: 'The wall. Taunt pulls attention, Anchor guards the crew.',
  },
  {
    id: 'mistseer', name: 'MistSeer', role: 'Seer', shape: 'seer', faction: 'crew',
    hp: 26, move: 4, speed: 12, hit: 84, damage: [5, 7],
    skills: ['fog', 'foresight', 'hex', 'reveal'],
    blurb: 'Fog blinds, Foresight focuses, Reveal rallies morale.',
  },
  {
    id: 'driftherder', name: 'DriftHerder', role: 'Shift', shape: 'relay', faction: 'crew',
    hp: 30, move: 4, speed: 10, hit: 82, damage: [6, 9],
    skills: ['lure', 'shoal', 'scatter', 'gather'],
    blurb: 'Moves the board: raises sandbars and pulls foes together.',
  },
  {
    id: 'wakeduelist', name: 'WakeDuelist', role: 'Duel', shape: 'lancer', faction: 'crew',
    hp: 32, move: 4, speed: 13, hit: 88, damage: [7, 10],
    skills: ['parry', 'lunge', 'feint', 'flourish'],
    blurb: 'A precise duellist. Flourish cuts everything around it.',
  },
  {
    id: 'barnaclesmith', name: 'BarnacleSmith', role: 'Forge', shape: 'sapper', faction: 'crew',
    hp: 32, move: 3, speed: 9, hit: 80, damage: [8, 11],
    skills: ['rivet', 'plate', 'forge', 'shatter'],
    blurb: 'Fits the crew with plates and forges their damage.',
  },
  {
    id: 'leviathanrider', name: 'LeviathanRider', role: 'Beast', shape: 'brute', faction: 'crew',
    hp: 40, move: 4, speed: 9, hit: 80, damage: [10, 13],
    skills: ['trample', 'roar', 'gore', 'surge'],
    blurb: 'Rides something large. Roar is the crew\'s biggest morale lift.',
  },
];

export const CLASS = Object.fromEntries(CLASSES.map((entry) => [entry.id, entry]));

/** The class each starting crewmate belongs to, in squad order. */
export const STARTING_CREW = ['tidewarden', 'saltmender', 'reefscout', 'shellbulwark'];
