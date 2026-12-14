// The battle's lifecycle: spawn a map into units, roll initiative for the turn order, and
// resolve each unit's turn (move along a path, then act) including the enemy AI. A unit's turn
// is: start-of-turn statuses, move up to its move points, spend an action.
//
// state.status is 'active' | 'won' | 'lost'. The UI calls beginTurn once, then applyMove and
// applyAbility for the player, and endUnitTurn when a turn is done; the enemy AI plans a turn
// with enemyTurn and the UI applies that plan the same way.

import { ABILITY } from './abilities.js';
import { BOSS } from './boss.js';
import {
  adjacentTargets,
  applyDamage,
  blastTargets,
  canSee,
  healAmount,
  hitBreakdown,
  lineTargets,
  pushTarget,
  rollDamage,
} from './combat.js';
import { burnAt, distance, findPath, isPassable, lineOfSight, reachableTiles, tileKey } from './grid.js';
import { ARCHETYPE } from './units.js';

let nextUnitId = 1;

export function spawnUnit(state, type, side, x, y) {
  const archetype = ARCHETYPE[type];
  const unit = {
    id: nextUnitId++,
    type,
    name: archetype.name,
    role: archetype.role,
    faction: archetype.faction,
    shape: archetype.shape,
    side,
    x,
    y,
    hp: archetype.hp,
    maxHp: archetype.hp,
    move: archetype.move,
    speed: archetype.speed,
    hit: archetype.hit,
    damage: [...archetype.damage],
    heal: archetype.heal ? [...archetype.heal] : null,
    abilities: [...archetype.abilities],
    actionUsed: false,
    moved: 0,
    movedThisTurn: false,
    guard: false,
    pinned: false,
    hitBonus: 0,
    extraActions: 0,
    flash: 0,
    boss: false,
    enraged: false,
    echoesCalled: false,
    enrageDamage: 0,
  };
  state.units.push(unit);
  return unit;
}

export function spawnBoss(state, x, y) {
  const unit = spawnUnit(state, 'vanguard', 'enemy', x, y);
  unit.type = BOSS.id;
  unit.name = BOSS.name;
  unit.role = BOSS.role;
  unit.faction = BOSS.faction;
  unit.shape = BOSS.shape;
  unit.hp = BOSS.hp;
  unit.maxHp = BOSS.hp;
  unit.move = BOSS.move;
  unit.speed = BOSS.speed;
  unit.hit = BOSS.hit;
  unit.damage = [...BOSS.damage];
  unit.abilities = [...BOSS.abilities];
  unit.heal = null;
  unit.boss = true;
  unit.enrageDamage = BOSS.enrageDamage;
  return unit;
}

export function createBattle(map, random) {
  const state = {
    map,
    grid: { rows: map.rows, cols: map.rows[0].length, height: map.rows.length },
    random,
    units: [],
    order: [],
    active: 0,
    round: 1,
    cp: 7,
    cpMax: 7,
    status: 'active',
    log: [],
  };
  nextUnitId = 1;
  for (const spawn of map.allies) spawnUnit(state, spawn.type, 'ally', spawn.x, spawn.y);
  for (const spawn of map.enemies) spawnUnit(state, spawn.type, 'enemy', spawn.x, spawn.y);
  if (map.boss) spawnBoss(state, map.boss.x, map.boss.y);
  rollInitiative(state);
  return state;
}

/** Speed decides the order, highest first; ties go to allies, then to the lower id. */
export function rollInitiative(state) {
  state.order = state.units
    .filter((unit) => unit.hp > 0)
    .sort((a, b) => b.speed - a.speed || (a.side === 'ally' ? 0 : 1) - (b.side === 'ally' ? 0 : 1) || a.id - b.id)
    .map((unit) => unit.id);
  state.active = 0;
}

/** A summon joins the order right after the active unit, without disturbing the turn. */
export function addToOrder(state, unit) {
  const at = Math.min(state.order.length, state.active + 1);
  state.order.splice(at, 0, unit.id);
}

/** A fallen unit leaves the order; the active index shifts if it pointed past it. */
export function removeFromOrder(state, unitId) {
  const index = state.order.indexOf(unitId);
  if (index === -1) return;
  state.order.splice(index, 1);
  if (index < state.active) state.active -= 1;
}

export function activeUnit(state) {
  return state.units.find((unit) => unit.id === state.order[state.active]) ?? null;
}

export function unitAt(state, x, y) {
  return state.units.find((unit) => unit.hp > 0 && unit.x === x && unit.y === y) ?? null;
}

export function occupied(state) {
  return new Set(state.units.filter((unit) => unit.hp > 0).map((unit) => tileKey(unit.x, unit.y)));
}

export function pushLog(state, text, tone = 'info') {
  state.log.unshift({ text, tone, round: state.round });
  if (state.log.length > 40) state.log.pop();
}

/** Start the active unit's turn: statuses tick, hazard terrain burns, the boss phase checks. */
export function beginTurn(state) {
  if (state.status !== 'active') return;
  const unit = activeUnit(state);
  if (!unit) return;
  if (unit.hp <= 0) {
    endUnitTurn(state);
    return;
  }
  unit.actionUsed = false;
  unit.moved = 0;
  unit.movedThisTurn = false;
  unit.extraActions = 0;
  unit.guard = false;
  const burn = burnAt(state.grid, unit.x, unit.y);
  if (burn > 0) {
    unit.hp = Math.max(0, unit.hp - burn);
    unit.flash = 0.35;
    pushLog(state, `${unit.name} burns for ${burn} on hazard ground.`, 'bad');
    if (unit.hp <= 0) {
      pushLog(state, `${unit.name} falls.`, unit.side === 'ally' ? 'bad' : 'good');
      removeFromOrder(state, unit.id);
      endUnitTurn(state);
      return;
    }
  }
  if (unit.boss && !unit.enraged && unit.hp / unit.maxHp <= BOSS.enrageAt) {
    unit.enraged = true;
    unit.hit += BOSS.enrageHit;
    pushLog(state, `${unit.name} enrages: +${BOSS.enrageHit} hit, +${BOSS.enrageDamage} damage.`, 'boss');
    if (!unit.echoesCalled) {
      unit.echoesCalled = true;
      BOSS.echoTiles.forEach((tile, index) => {
        if (!unitAt(state, tile.x, tile.y) && isPassable(state.grid, tile.x, tile.y)) {
          const echo = spawnUnit(state, BOSS.echoes[index] ?? 'echo', 'enemy', tile.x, tile.y);
          addToOrder(state, echo);
          pushLog(state, 'The Warden calls an echo from the tower.', 'boss');
        }
      });
    }
  }
}

export function endUnitTurn(state) {
  checkOutcome(state);
  if (state.status !== 'active') return;
  const unit = activeUnit(state);
  if (unit && unit.extraActions > 0) {
    unit.extraActions -= 1;
    unit.actionUsed = false;
    pushLog(state, `${unit.name} acts again.`, unit.side === 'ally' ? 'good' : 'bad');
    return;
  }
  if (unit) unit.pinned = false;
  let guard = 0;
  do {
    state.active += 1;
    guard += 1;
    if (state.active >= state.order.length) {
      state.active = 0;
      state.round += 1;
      state.cp = state.cpMax;
      rollInitiative(state);
      pushLog(state, `Round ${state.round}. Orders point: ${state.cp}.`, 'info');
    }
  } while (!activeUnit(state) && guard < 100);
  beginTurn(state);
}

export function checkOutcome(state) {
  const allies = state.units.filter((unit) => unit.side === 'ally' && unit.hp > 0);
  const enemies = state.units.filter((unit) => unit.side === 'enemy' && unit.hp > 0);
  if (allies.length === 0) {
    state.status = 'lost';
    pushLog(state, 'The squad is down. SIGNAL lost.', 'bad');
  } else if (enemies.length === 0) {
    state.status = 'won';
    pushLog(state, 'Field clear. SIGNAL holds.', 'good');
  }
}

/** The tiles the active unit can move to this turn (none if it is pinned or out of move). */
export function moveTiles(state, unit) {
  if (unit.pinned) return new Map();
  if (unit.actionUsed && unit.extraActions === 0) return new Map();
  const budget = unit.move - unit.moved;
  if (budget <= 0) return new Map();
  return reachableTiles(state.grid, unit, budget, occupied(state));
}

/** Walk `unit` along a path (a list of steps) that `tiles` allows, paying move points. */
export function applyMove(state, unit, path, tiles) {
  let moved = 0;
  for (const step of path) {
    const tile = tiles.get(tileKey(step.x, step.y));
    if (!tile) break;
    unit.x = step.x;
    unit.y = step.y;
    moved = tile.cost;
  }
  unit.moved += moved;
  unit.movedThisTurn = true;
  return moved;
}

/** A straight direction between two tiles (8-way), or null if they are not aligned. */
export function directionBetween(from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (dx === 0 && dy === 0) return null;
  if (dx !== 0 && dy !== 0 && Math.abs(dx) !== Math.abs(dy)) return null;
  return { x: Math.sign(dx), y: Math.sign(dy) };
}

/** Every tile an ability could be aimed at from `unit`. */
export function abilityTargets(state, unit, abilityId) {
  const ability = ABILITY[abilityId];
  if (abilityId === 'guard') return [{ x: unit.x, y: unit.y }];
  const found = [];
  for (let y = 0; y < state.grid.height; y += 1) {
    for (let x = 0; x < state.grid.cols; x += 1) {
      const tile = { x, y };
      const range = distance(unit, tile);
      if (range === 0 || range > ability.reach) continue;
      if (!isPassable(state.grid, x, y)) continue;
      if (ability.kind === 'attack') {
        const occupant = unitAt(state, x, y);
        if (abilityId === 'mortar') {
          if (!occupant || occupant.side !== unit.side) found.push(tile);
        } else if (occupant && occupant.side !== unit.side && canSee(state, unit, occupant)) {
          if (abilityId === 'volley' || abilityId === 'lance' || abilityId === 'pin') {
            if (directionBetween(unit, tile)) found.push(tile);
          } else found.push(tile);
        }
      } else if (ability.kind === 'heal') {
        const occupant = unitAt(state, x, y);
        if (occupant && occupant.side === unit.side && occupant.hp < occupant.maxHp) found.push(tile);
      } else if (ability.kind === 'support') {
        const occupant = unitAt(state, x, y);
        if (occupant && occupant.side === unit.side && occupant.id !== unit.id) found.push(tile);
      }
    }
  }
  return found;
}

/**
 * Resolve `unit`'s use of `abilityId` aimed at `targetTile`, spending CP and the action.
 * Returns the results (for floating numbers) or null when the shot is not legal.
 */
export function applyAbility(state, unit, abilityId, targetTile) {
  const ability = ABILITY[abilityId];
  if (state.status !== 'active' || unit.actionUsed) return null;
  if (unit.side === 'ally' && state.cp < ability.cost) return null;
  const legal = abilityTargets(state, unit, abilityId).some((tile) => tile.x === targetTile.x && tile.y === targetTile.y);
  if (!legal) return null;
  if (unit.side === 'ally') state.cp -= ability.cost;
  unit.actionUsed = true;
  const results = [];

  if (ability.kind === 'attack') {
    let targets = [];
    if (abilityId === 'mortar') targets = blastTargets(state, targetTile).filter((other) => other.side !== unit.side);
    else if (abilityId === 'sweep') targets = adjacentTargets(state, unit);
    else if (abilityId === 'lance') {
      const direction = directionBetween(unit, targetTile);
      targets = direction ? lineTargets(state, unit, direction, ability.reach) : [];
    } else {
      const occupant = unitAt(state, targetTile.x, targetTile.y);
      if (occupant && occupant.side !== unit.side) targets = [occupant];
    }
    for (const target of targets) {
      const breakdown = hitBreakdown(state, unit, target, abilityId);
      const roll = state.random.range(1, 100);
      const hit = roll <= breakdown.total;
      if (hit) {
        const dealt = applyDamage(target, rollDamage(state, unit));
        pushLog(state, `${unit.name} uses ${ability.name} on ${target.name}: ${dealt} damage.`, unit.side === 'ally' ? 'good' : 'bad');
        if (target.hp > 0 && abilityId === 'shove') pushTarget(state, unit, target);
        if (target.hp > 0 && abilityId === 'pin') target.pinned = true;
        results.push({ targetId: target.id, x: target.x, y: target.y, hit: true, amount: dealt, roll, total: breakdown.total });
      } else {
        pushLog(state, `${unit.name} uses ${ability.name} on ${target.name}: miss (${roll} vs ${breakdown.total}).`, 'info');
        results.push({ targetId: target.id, x: target.x, y: target.y, hit: false, amount: 0, roll, total: breakdown.total });
      }
      if (target.hp <= 0) {
        pushLog(state, `${target.name} falls.`, target.side === 'ally' ? 'bad' : 'good');
        if (target.boss) pushLog(state, 'The Null Warden is silenced.', 'boss');
        removeFromOrder(state, target.id);
      }
    }
    unit.hitBonus = 0;
  } else if (ability.kind === 'heal') {
    const target = unitAt(state, targetTile.x, targetTile.y);
    if (target) {
      const amount = healAmount(state, unit, 0);
      target.hp = Math.min(target.maxHp, target.hp + amount);
      if (abilityId === 'fuse') target.hitBonus += 10;
      pushLog(state, `${unit.name} uses ${ability.name} on ${target.name}: +${amount} HP.`, target.side === 'ally' ? 'good' : 'bad');
      results.push({ targetId: target.id, x: target.x, y: target.y, hit: true, amount, heal: true, roll: 0, total: 100 });
    }
  } else if (abilityId === 'guard') {
    unit.guard = true;
    pushLog(state, `${unit.name} guards: half damage until its next turn.`, 'good');
  } else {
    const target = unitAt(state, targetTile.x, targetTile.y);
    if (target) {
      target.extraActions += 1;
      if (abilityId === 'overclock') target.hitBonus += 15;
      pushLog(state, `${unit.name} uses ${ability.name} on ${target.name}: an extra action.`, target.side === 'ally' ? 'good' : 'bad');
    }
  }
  checkOutcome(state);
  return results;
}

/** The enemy AI: one move and one action for `unit`, chosen by a small greedy plan. */
export function enemyTurn(state, unit) {
  if (unit.hp <= 0 || state.status !== 'active') return null;
  const foes = state.units.filter((other) => other.side === 'ally' && other.hp > 0);
  if (foes.length === 0) return null;

  // A hurt comrade first, when the unit can heal.
  const healAbility = unit.abilities.find((id) => ABILITY[id].kind === 'heal');
  if (healAbility) {
    const hurt = foes
      .map((ally) => ({ ally, spot: abilityTargets(state, unit, healAbility).find((tile) => tile.x === ally.x && tile.y === ally.y) }))
      .filter((entry) => entry.spot && entry.ally.hp < entry.ally.maxHp * 0.6)
      .sort((a, b) => a.ally.hp - b.ally.hp)[0];
    if (hurt) return { move: null, ability: healAbility, target: { x: hurt.ally.x, y: hurt.ally.y } };
  }

  const attackAbility = unit.abilities.find((id) => ABILITY[id].kind === 'attack') ?? 'strike';
  const inReach = abilityTargets(state, unit, attackAbility);
  const visible = inReach
    .map((tile) => unitAt(state, tile.x, tile.y))
    .filter((target) => target && target.side === 'ally' && canSee(state, unit, target))
    .sort((a, b) => a.hp - b.hp);
  if (visible.length > 0) {
    const target = visible[0];
    return { move: null, ability: attackAbility, target: { x: target.x, y: target.y } };
  }

  // Otherwise walk toward the nearest tile that can shoot something.
  const tiles = moveTiles(state, unit);
  let best = null;
  for (const tile of tiles.values()) {
    const probe = { ...unit, x: tile.x, y: tile.y };
    const reach = abilityTargets(state, probe, attackAbility);
    const target = reach
      .map((spot) => unitAt(state, spot.x, spot.y))
      .filter((other) => other && other.side === 'ally' && lineOfSight(state.grid, tile, other))
      .sort((a, b) => a.hp - b.hp)[0];
    if (!target) continue;
    const score = -target.hp - tile.cost;
    if (!best || score > best.score) best = { tile, target, score };
  }
  if (best) {
    const path = findPath(state.grid, unit, best.tile, occupied(state)) ?? [];
    return { move: { path, tiles }, ability: attackAbility, target: { x: best.target.x, y: best.target.y } };
  }

  // Nothing to shoot: close the distance to the nearest ally.
  const nearest = [...foes].sort((a, b) => distance(unit, a) - distance(unit, b))[0];
  let closest = null;
  for (const tile of tiles.values()) {
    if (!closest || distance(tile, nearest) < distance(closest, nearest)) closest = tile;
  }
  const path = closest ? findPath(state.grid, unit, closest, occupied(state)) ?? [] : [];
  return { move: { path, tiles }, ability: null, target: null };
}
