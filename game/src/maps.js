// The 24 maps of the campaign: each is a drowned coast board built from a seed, with a channel
// of deep water, pools, cover, reefs and a flood line (elevation) the tide reads every round.
//
// Rows use the terrain letters in grid.js. Elevation is a parallel 8x12 grid of 0..4: the lower
// a tile, the sooner the tide floods it (tide.js reads it). Ten maps end in a boss.

import { createRandom } from './random.js';
import { FOES } from './units.js';

export const COLS = 12;
export const ROWS = 8;

/** The 24 map descriptors: name, seed, the boss on it (or null) and its court. */
export const MAP_DESCRIPTORS = [
  { id: 'mudflat-mile', name: 'Mudflat Mile', seed: 101, boss: null, court: 'court' },
  { id: 'saltwind-causeway', name: 'Saltwind Causeway', seed: 204, boss: null, court: 'court' },
  { id: 'salt-gate', name: 'The Salt Gate', seed: 307, boss: 'brineherald', court: 'court' },
  { id: 'wrackline-row', name: 'Wrackline Row', seed: 411, boss: null, court: 'court' },
  { id: 'drowned-steps', name: 'The Drowned Steps', seed: 512, boss: 'drownedprior', court: 'court' },
  { id: 'siltfen-crossing', name: 'Siltfen Crossing', seed: 615, boss: null, court: 'court' },
  { id: 'gullspit-reach', name: 'Gullspit Reach', seed: 718, boss: null, court: 'court' },
  { id: 'reef-flats', name: 'The Reef Flats', seed: 821, boss: 'reefbaron', court: 'court' },
  { id: 'kelpwick-shallows', name: 'Kelpwick Shallows', seed: 924, boss: null, court: 'court' },
  { id: 'sump-gardens', name: 'The Sump Gardens', seed: 1027, boss: 'sumpqueen', court: 'court' },
  { id: 'greenwall-deep', name: 'Greenwall Deep', seed: 1130, boss: 'kelpcolossus', court: 'court' },
  { id: 'halcyon-shoal', name: 'Halcyon Shoal', seed: 1233, boss: null, court: 'court' },
  { id: 'widows-wake', name: "The Widow's Wake", seed: 1336, boss: 'wakewidow', court: 'deep' },
  { id: 'barnacle-yard', name: 'Barnacle Yard', seed: 1439, boss: null, court: 'deep' },
  { id: 'shell-court', name: 'The Shell Court', seed: 1542, boss: 'barnacletyrant', court: 'deep' },
  { id: 'fogmoor-landing', name: 'Fogmoor Landing', seed: 1645, boss: null, court: 'deep' },
  { id: 'veil-grounds', name: 'The Veil Grounds', seed: 1748, boss: 'mistsovereign', court: 'deep' },
  { id: 'under-pull', name: 'Under Pull', seed: 1851, boss: null, court: 'deep' },
  { id: 'princes-trench', name: "The Prince's Trench", seed: 1954, boss: 'undertowprince', court: 'deep' },
  { id: 'cold-lantern-reef', name: 'Cold Lantern Reef', seed: 2057, boss: null, court: 'deep' },
  { id: 'marrow-gate', name: 'The Marrow Gate', seed: 2160, boss: null, court: 'deep' },
  { id: 'last-ledger', name: 'The Last Ledger', seed: 2263, boss: null, court: 'deep' },
  { id: 'tidelords-steps', name: "The Tidelord's Steps", seed: 2366, boss: null, court: 'deep' },
  { id: 'ledgers-end', name: "The Ledger's End", seed: 2469, boss: 'tidelord', court: 'deep' },
];

/** Flood line for a tile: low near water, high on the far banks, so the tide eats inward. */
function elevationFor(rows, x, y, jitter) {
  let nearest = 99;
  for (let ty = 0; ty < ROWS; ty += 1) {
    for (let tx = 0; tx < COLS; tx += 1) {
      if (rows[ty][tx] === 'v') nearest = Math.min(nearest, Math.abs(tx - x) + Math.abs(ty - y));
    }
  }
  return Math.max(0, Math.min(4, 1 + Math.floor(nearest / 2) + jitter));
}

/** Build one map's rows, elevation and spawn tiles from its descriptor. */
function buildMap(descriptor, index) {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const random = createRandom(descriptor.seed + attempt * 17);
    const board = Array.from({ length: ROWS }, () => Array(COLS).fill('.'));
    const vertical = random.next() < 0.5;
    const jitter = Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => (random.next() < 0.3 ? 1 : 0)));

    // A channel of deep water, meandering, one or two tiles wide.
    if (vertical) {
      let x = 4 + random.range(0, 3);
      for (let y = 0; y < ROWS; y += 1) {
        board[y][x] = 'v';
        if (random.next() < 0.35) board[y][Math.min(COLS - 1, x + 1)] = 'v';
        x = Math.max(3, Math.min(8, x + (random.next() < 0.5 ? -1 : 1)));
      }
    } else {
      let y = 3 + random.range(0, 2);
      for (let x = 0; x < COLS; x += 1) {
        board[y][x] = 'v';
        if (random.next() < 0.35) board[Math.min(ROWS - 1, y + 1)][x] = 'v';
        y = Math.max(2, Math.min(5, y + (random.next() < 0.5 ? -1 : 1)));
      }
    }

    // Pools and inlets hanging off the channel.
    for (let pool = 0; pool < 3 + (index % 3); pool += 1) {
      const x = random.range(3, COLS - 2);
      const y = random.range(0, ROWS - 1);
      board[y][x] = 'v';
      if (random.next() < 0.5) board[Math.min(ROWS - 1, y + 1)][x] = 'v';
    }

    // Cover clusters, ruins, reefs and one hazard on the banks (never on the spawn columns).
    const scatter = (symbol, count) => {
      for (let n = 0; n < count; n += 1) {
        const x = random.range(2, COLS - 3);
        const y = random.range(0, ROWS - 1);
        if (board[y][x] === '.') board[y][x] = symbol;
      }
    };
    scatter('c', 3 + (index % 4));
    scatter('x', 2 + (index % 3));
    scatter('r', 1 + (index % 3));
    scatter('h', 1 + (index % 2));

    const rows = board.map((line) => line.join(''));

    // Spawns: the crew on the left, the court on the right. Every spawn tile must be dry land.
    const allies = [];
    const allySlots = [
      { x: 1, y: 3 }, { x: 1, y: 4 }, { x: 0, y: 3 }, { x: 0, y: 5 },
      { x: 2, y: 2 }, { x: 2, y: 5 },
    ];
    for (let slot = 0; slot < 3 + Math.min(2, Math.floor(index / 6)); slot += 1) allies.push(allySlots[slot]);
    const enemies = [];
    const enemySlots = [
      { x: 10, y: 2 }, { x: 10, y: 5 }, { x: 9, y: 4 }, { x: 11, y: 3 }, { x: 9, y: 2 },
      { x: 11, y: 5 }, { x: 8, y: 4 },
    ];
    for (const slot of enemySlots) if (rows[slot.y][slot.x] !== 'v') enemies.push(slot);
    const bossTile = { x: 10, y: 4 };

    // Make every spawn tile walkable.
    for (const tile of [...allies, ...enemies, bossTile]) {
      if (rows[tile.y][tile.x] === 'v') rows[tile.y] = rows[tile.y].slice(0, tile.x) + '.' + rows[tile.y].slice(tile.x + 1);
    }

    // Connectivity: from the first ally spawn, every enemy spawn must be reachable on dry land.
    const reachable = new Set([`${allies[0].x},${allies[0].y}`]);
    const queue = [allies[0]];
    while (queue.length > 0) {
      const current = queue.shift();
      for (const next of [{ x: current.x + 1, y: current.y }, { x: current.x - 1, y: current.y }, { x: current.x, y: current.y + 1 }, { x: current.x, y: current.y - 1 }]) {
        const key = `${next.x},${next.y}`;
        if (next.x < 0 || next.y < 0 || next.x >= COLS || next.y >= ROWS) continue;
        if (reachable.has(key) || rows[next.y][next.x] === 'v') continue;
        reachable.add(key);
        queue.push(next);
      }
    }
    if (![...enemies, bossTile].every((tile) => reachable.has(`${tile.x},${tile.y}`))) continue;

    const elevation = rows.map((_, y) => rows[y].split('').map((__, x) => elevationFor(rows, x, y, jitter[y][x])));
    const tier = Math.min(3, Math.floor(index / 8));
    const courtFoes = FOES.filter((foe) => foe.faction === descriptor.court);
    const roster = [];
    const count = 3 + Math.min(4, Math.floor(index / 5));
    for (let n = 0; n < count && n < enemies.length; n += 1) {
      const foe = courtFoes[(index * 3 + n * 5) % courtFoes.length];
      roster.push({ type: foe.id, x: enemies[n].x, y: enemies[n].y, tier });
    }

    return {
      id: descriptor.id,
      name: descriptor.name,
      number: index + 1,
      subtitle: `Map ${index + 1} of 24${descriptor.boss ? ' · Boss water' : ''}`,
      objective: descriptor.boss ? 'Fell the boss and every foe.' : 'Clear every foe from the flats.',
      court: descriptor.court,
      rows,
      elevation,
      allies,
      enemies: roster,
      boss: descriptor.boss ? { id: descriptor.boss, x: bossTile.x, y: bossTile.y } : null,
      tideSeed: descriptor.seed,
      depth: index,
    };
  }
  throw new Error(`map ${descriptor.id} could not be laid out`);
}

export const MAPS = MAP_DESCRIPTORS.map((descriptor, index) => buildMap(descriptor, index));

export function mapById(id) {
  return MAPS.find((map) => map.id === id) ?? MAPS[0];
}

export function mapIndex(id) {
  return MAPS.findIndex((map) => map.id === id);
}
