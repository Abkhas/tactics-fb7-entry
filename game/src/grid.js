// The board: terrain rows and the pure questions the rules ask of them: what a unit can walk
// on, what a move costs, how much cover a tile gives, and what blocks a shot.
//
// Terrain in a map's rows:
//   .  plain    walkable, no cover
//   c  cover    walkable, 25% cover, blocks shots through it
//   x  ruins    walkable, 15% cover
//   r  reef     walkable for 2 move, blocks shots
//   h  hazard   walkable, burns 2 HP at the start of a turn spent on it
//   v  channel  impassable deep water
//   w  shallow  flooded this round: walkable for 2 move, no cover (the tide's doing)
//   d  deep     flooded this round: impassable (the tide's doing)

export const TERRAIN = {
  '.': { name: 'Plain', cost: 1, cover: 0, blocks: false, passable: true },
  c: { name: 'Cover', cost: 1, cover: 25, blocks: true, passable: true },
  x: { name: 'Ruins', cost: 1, cover: 15, blocks: false, passable: true },
  r: { name: 'Reef', cost: 2, cover: 0, blocks: true, passable: true },
  h: { name: 'Hazard', cost: 1, cover: 0, blocks: false, passable: true, burn: 2 },
  v: { name: 'Channel', cost: 0, cover: 0, blocks: true, passable: false, water: 'deep' },
  w: { name: 'Shallow', cost: 2, cover: 0, blocks: false, passable: true, water: 'shallow' },
  d: { name: 'Deep tide', cost: 0, cover: 0, blocks: true, passable: false, water: 'deep' },
};

export function createGrid(rows) {
  return { rows, cols: rows[0].length, height: rows.length };
}

export function inBounds(grid, x, y) {
  return x >= 0 && y >= 0 && x < grid.cols && y < grid.height;
}

export function terrainAt(grid, x, y) {
  if (!inBounds(grid, x, y)) return null;
  return TERRAIN[grid.rows[y][x]] ?? TERRAIN['.'];
}

export function isPassable(grid, x, y) {
  const tile = terrainAt(grid, x, y);
  return tile !== null && tile.passable;
}

export function moveCost(grid, x, y) {
  const tile = terrainAt(grid, x, y);
  return tile === null || !tile.passable ? Infinity : tile.cost;
}

export function coverAt(grid, x, y) {
  return terrainAt(grid, x, y)?.cover ?? 0;
}

export function burnAt(grid, x, y) {
  return terrainAt(grid, x, y)?.burn ?? 0;
}

export function blocksSight(grid, x, y) {
  return terrainAt(grid, x, y)?.blocks ?? true;
}

export function distance(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

export function neighbours(x, y) {
  return [
    { x: x + 1, y },
    { x: x - 1, y },
    { x, y: y + 1 },
    { x, y: y - 1 },
  ];
}

export function tileKey(x, y) {
  return `${x},${y}`;
}

/** Chebyshev distance: 1 for any of the 8 tiles around a tile, used by blast shapes. */
export function ringDistance(a, b) {
  return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
}

/**
 * Every tile `unit` can walk to with `budget` move points: a Dijkstra over terrain costs that
 * refuses tiles in `occupied` (a Set of tile keys). Returns a Map of tile key to { x, y, cost }.
 */
export function reachableTiles(grid, start, budget, occupied) {
  const best = new Map([[tileKey(start.x, start.y), 0]]);
  const result = new Map();
  const open = [{ x: start.x, y: start.y, cost: 0 }];
  while (open.length > 0) {
    let pick = 0;
    for (let index = 1; index < open.length; index += 1) if (open[index].cost < open[pick].cost) pick = index;
    const current = open.splice(pick, 1)[0];
    for (const next of neighbours(current.x, current.y)) {
      if (!isPassable(grid, next.x, next.y)) continue;
      if (occupied.has(tileKey(next.x, next.y))) continue;
      const cost = current.cost + moveCost(grid, next.x, next.y);
      const key = tileKey(next.x, next.y);
      if (cost > budget || (best.has(key) && best.get(key) <= cost)) continue;
      best.set(key, cost);
      result.set(key, { x: next.x, y: next.y, cost });
      open.push({ x: next.x, y: next.y, cost });
    }
  }
  result.delete(tileKey(start.x, start.y));
  return result;
}

/** The shortest path (a list of steps) from start to goal over passable terrain, or null. */
export function findPath(grid, start, goal, occupied) {
  if (start.x === goal.x && start.y === goal.y) return [];
  const cameFrom = new Map([[tileKey(start.x, start.y), null]]);
  const queue = [{ x: start.x, y: start.y }];
  while (queue.length > 0) {
    const current = queue.shift();
    for (const next of neighbours(current.x, current.y)) {
      if (!isPassable(grid, next.x, next.y)) continue;
      const key = tileKey(next.x, next.y);
      if (cameFrom.has(key)) continue;
      if (occupied.has(key) && !(next.x === goal.x && next.y === goal.y)) continue;
      cameFrom.set(key, { x: current.x, y: current.y });
      if (next.x === goal.x && next.y === goal.y) {
        const path = [];
        let step = { x: next.x, y: next.y };
        while (step !== null && !(step.x === start.x && step.y === start.y)) {
          path.unshift(step);
          step = cameFrom.get(tileKey(step.x, step.y));
        }
        return path;
      }
      queue.push(next);
    }
  }
  return null;
}

/** The tiles strictly between two tiles on a straight row, column or diagonal (else none). */
export function lineBetween(from, to) {
  const dx = Math.sign(to.x - from.x);
  const dy = Math.sign(to.y - from.y);
  const steps = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y));
  if (steps === 0 || (dx !== 0 && dy !== 0 && Math.abs(to.x - from.x) !== Math.abs(to.y - from.y))) return null;
  const tiles = [];
  for (let step = 1; step < steps; step += 1) tiles.push({ x: from.x + dx * step, y: from.y + dy * step });
  return tiles;
}

/** True when a shot from `from` to `to` crosses no sight-blocking terrain. */
export function lineOfSight(grid, from, to) {
  const tiles = lineBetween(from, to);
  if (tiles === null) return true;
  return tiles.every((tile) => !blocksSight(grid, tile.x, tile.y));
}
