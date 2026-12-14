// The three maps of the campaign, as ASCII terrain rows plus where each side starts, which
// enemies are on the field, and the objective. Terrain letters are explained in grid.js.
//
// Each map ends: the field is won when every enemy is down, and the tower is won when the
// Null Warden falls.

export const MAPS = [
  {
    id: 'outskirts',
    name: 'Cinder Outskirts',
    subtitle: 'Map 1 of 3 · Break the Legion picket',
    objective: 'Defeat every Cinder Legion unit.',
    rows: [
      '............',
      '..c......r..',
      '.cc...x..r..',
      '......x.....',
      '..x.........',
      '.....h......',
      '..r.....c...',
      '............',
    ],
    allies: [
      { type: 'vanguard', x: 1, y: 3 },
      { type: 'ranger', x: 1, y: 4 },
      { type: 'medic', x: 0, y: 4 },
    ],
    enemies: [
      { type: 'grunt', x: 9, y: 2 },
      { type: 'grunt', x: 9, y: 5 },
      { type: 'gunner', x: 10, y: 4 },
    ],
    boss: null,
  },
  {
    id: 'dyke',
    name: 'Tide Cult Dyke',
    subtitle: 'Map 2 of 3 · Hold the line against the tide',
    objective: 'Defeat every Tide Cult unit.',
    rows: [
      '.....v......',
      '..c..v..r...',
      '.....v..r...',
      '..h..v......',
      '.....v...c..',
      '..x..v......',
      '..r..v..x...',
      '.....v......',
    ],
    allies: [
      { type: 'vanguard', x: 1, y: 2 },
      { type: 'ranger', x: 1, y: 5 },
      { type: 'medic', x: 0, y: 3 },
      { type: 'conduit', x: 0, y: 5 },
    ],
    enemies: [
      { type: 'brute', x: 8, y: 2 },
      { type: 'brute', x: 10, y: 5 },
      { type: 'acolyte', x: 9, y: 4 },
      { type: 'seer', x: 10, y: 1 },
      { type: 'seer', x: 8, y: 6 },
    ],
    boss: null,
  },
  {
    id: 'tower',
    name: 'Null Tower',
    subtitle: 'Map 3 of 3 · Silence the Warden',
    objective: 'Defeat the Null Warden and every Null Choir unit.',
    rows: [
      '............',
      '..r......c..',
      '...x....h...',
      '.....v......',
      '.....v......',
      '...h....x...',
      '..c......r..',
      '............',
    ],
    allies: [
      { type: 'vanguard', x: 1, y: 2 },
      { type: 'ranger', x: 1, y: 4 },
      { type: 'medic', x: 0, y: 3 },
      { type: 'conduit', x: 0, y: 5 },
      { type: 'bastion', x: 1, y: 6 },
    ],
    enemies: [
      { type: 'echo', x: 9, y: 1 },
      { type: 'echo', x: 9, y: 6 },
      { type: 'watcher', x: 10, y: 3 },
      { type: 'chanter', x: 10, y: 5 },
    ],
    boss: { x: 10, y: 4 },
  },
];

export function mapById(id) {
  return MAPS.find((map) => map.id === id) ?? MAPS[0];
}
