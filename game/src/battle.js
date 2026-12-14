// The battle's lifecycle: spawn a map into units, roll initiative, and resolve each unit's turn
// (move, then act) including the court AI. On top of the base rules TIDELEDGER adds:
//
//   tide    at the start of every round the water is rewritten from the map's flood lines and
//           the round's tide card (tide.js): shallow water costs 2 move, deep water stops all.
//   morale  each side has a morale pool. A landed hit costs the target's side 1 (2 on a kill),
//           a miss costs the attacker's side 1 (2 when the shot was on the lethal line, 85%+).
//           A side at 0 morale routs and the battle ends.
//   combo   an ally's consecutive hits add +1 damage each (up to +5); a miss resets it.
//   flank   a target with an ally on its far side is flanked: +15 HIT (combat.js).
//
// state.status is 'active' | 'won' | 'lost'. The UI calls beginTurn once, then applyMove and
// applyAbility for the player, and endUnitTurn when a turn is done; the court AI plans a turn
// with enemyTurn and the UI applies that plan the same way.

import { ABILITY } from './abilities.js';
import { BOSS } from './boss.js';
import { CP_PER_ROUND, MORALE_MAX, MORALE_START } from './config.js';
import {
  adjacentTargets,
  applyDamage,
  blastTargets,
  canSee,
  damageBand,
  healAmount,
  hitBreakdown,
  lineTargets,
  pullTarget,
  pushTarget,
  shiftUnit,
} from './combat.js';
import { burnAt, distance, findPath, isPassable, lineOfSight, reachableTiles, tileKey } from './grid.js';
import { CLASS } from './classes.js';
import { FOE } from './units.js';
import { cardFor, floodedRows, levelFor } from './tide.js';

let nextUnitId = 1;

export function spawnUnit(state, type, side, x, y, loadout) {
  const archetype = CLASS[type] ?? FOE[type];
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
    abilities: [...(loadout ?? archetype.skills?.slice(0, 3) ?? archetype.abilities)],
    actionUsed: false,
    moved: 0,
    movedThisTurn: false,
    guard: false,
    pinned: false,
    marked: false,
    blind: false,
    taunting: false,
    hitBonus: 0,
    forge: 0,
    extraActions: 0,
    flash: 0,
    boss: false,
    enraged: false,
  };
  state.units.push(unit);
  return unit;
}

export function spawnBoss(state, bossId, x, y) {
  const spec = BOSS[bossId];
  const unit = spawnUnit(state, FOE[spec.faction === 'deep' ? 'abyssgazer' : 'mudlark'].id, 'enemy', x, y, spec.abilities);
  unit.type = bossId;
  unit.name = spec.name;
  unit.role = spec.title;
  unit.faction = spec.faction;
  unit.shape = spec.shape;
  unit.hp = spec.hp;
  unit.maxHp = spec.hp;
  unit.move = spec.move;
  unit.speed = spec.speed;
  unit.hit = spec.hit;
  unit.damage = [...spec.damage];
  unit.heal = spec.heal ? [...spec.heal] : null;
  unit.abilities = [...spec.abilities];
  unit.boss = true;
  return unit;
}

/** A fresh battle for `map`. `crew` is an optional list of { classId, loadout, hp } from the
 *  campaign; without it the four starting classes deploy. */
export function createBattle(map, random, crew) {
  const state = {
    map,
    grid: { rows: [...map.rows], cols: map.rows[0].length, height: map.rows.length },
    random,
    units: [],
    order: [],
    active: 0,
    round: 1,
    cp: CP_PER_ROUND,
    cpMax: CP_PER_ROUND,
    foeCp: CP_PER_ROUND,
    morale: { ally: MORALE_START, enemy: MORALE_START },
    moraleMax: MORALE_MAX,
    combo: 0,
    bestCombo: 0,
    tide: { level: 1, card: null, bonus: 0, foeHit: 0 },
    telegraph: null,
    edits: new Map(),
    loot: [],
    stats: { kills: 0, lethalHits: 0, misses: 0, tideEvents: 0 },
    status: 'active',
    log: [],
  };
  nextUnitId = 1;
  const roster = crew ?? [
    { classId: 'tidewarden' }, { classId: 'saltmender' }, { classId: 'reefscout' }, { classId: 'shellbulwark' },
  ];
  roster.forEach((member, index) => {
    const spot = map.allies[index] ?? map.allies[map.allies.length - 1];
    const unit = spawnUnit(state, member.classId, 'ally', spot.x, spot.y, member.loadout);
    if (member.hp) unit.hp = Math.min(unit.maxHp, member.hp);
  });
  for (const spawn of map.enemies) spawnUnit(state, spawn.type, 'enemy', spawn.x, spawn.y);
  if (map.boss) spawnBoss(state, map.boss.id, map.boss.x, map.boss.y);
  rollInitiative(state);
  rewriteTide(state);
  pushLog(state, `${map.name}. The tide is ${['LOW', 'RISING', 'HIGH', 'FALLING'][state.tide.level] ?? 'RISING'}.`, 'info');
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

// ---- the tide ----

/** Tiles a tide order has rewritten for good this battle: key → symbol. */
function applyEdits(state, rows) {
  const next = [...rows];
  for (const [key, symbol] of state.edits) {
    const [x, y] = key.split(',').map(Number);
    next[y] = next[y].slice(0, x) + symbol + next[y].slice(x + 1);
  }
  return next;
}

/** Rewrite the board for this round: flood lines, the round's card, and its effects. */
export function rewriteTide(state) {
  const card = cardFor(state.round, state.map.tideSeed ?? 0);
  const level = levelFor(state.round, card.delta);
  state.tide = { level, card, bonus: 0, foeHit: 0 };
  state.grid.rows = applyEdits(state, floodedRows(state.map, level));
  state.stats.tideEvents += 1;
  pushLog(state, `TIDE ${state.round}: ${card.name}. ${card.text}`, 'tide');
  applyTideCard(state, card);
  displaceFromWater(state);
}

function inWater(state, unit) {
  const symbol = state.grid.rows[unit.y]?.[unit.x];
  return symbol === 'w' || symbol === 'd' || symbol === 'v';
}

function applyTideCard(state, card) {
  const allies = state.units.filter((unit) => unit.hp > 0 && unit.side === 'ally');
  const foes = state.units.filter((unit) => unit.hp > 0 && unit.side === 'enemy');
  const inWaterUnits = state.units.filter((unit) => unit.hp > 0 && inWater(state, unit));
  switch (card.effect) {
    case 'brine':
      for (const unit of inWaterUnits) {
        unit.hp = Math.max(0, unit.hp - 3);
        unit.flash = 0.35;
      }
      pushLog(state, 'Brine scours everyone the water holds: 3 to each.', 'bad');
      break;
    case 'scour':
      for (const unit of inWaterUnits.filter((entry) => entry.side === 'enemy')) {
        unit.hp = Math.max(0, unit.hp - 4);
        unit.flash = 0.35;
      }
      break;
    case 'salvage':
    case 'bell':
      state.cp = Math.min(state.cpMax + 3, state.cp + 2);
      break;
    case 'ledger':
      state.cp = Math.min(state.cpMax + 3, state.cp + 1);
      break;
    case 'flood':
      state.cp = Math.min(state.cpMax + 3, state.cp + 1);
      break;
    case 'dread':
    case 'drain':
      state.morale.enemy = Math.max(0, state.morale.enemy - 1);
      break;
    case 'rip':
      state.morale.enemy = Math.max(0, state.morale.enemy - 1);
      break;
    case 'gift':
    case 'shoal':
      state.morale.ally = Math.min(state.moraleMax, state.morale.ally + 1);
      break;
    case 'gleam':
      state.cp = Math.min(state.cpMax + 3, state.cp + 1);
      state.morale.ally = Math.min(state.moraleMax, state.morale.ally + 1);
      break;
    case 'heal':
      for (const unit of allies) unit.hp = Math.min(unit.maxHp, unit.hp + 4);
      break;
    case 'shallows':
      for (const unit of allies) unit.hp = Math.min(unit.maxHp, unit.hp + 3);
      break;
    case 'mercy': {
      const weakest = [...allies].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (weakest) weakest.hp = Math.min(weakest.maxHp, weakest.hp + 8);
      break;
    }
    case 'murk':
      for (const unit of foes) unit.hp = Math.min(unit.maxHp, unit.hp + 5);
      break;
    case 'wrack':
    case 'wreck': {
      let placed = 0;
      for (const unit of state.units) {
        if (placed >= 3) break;
        const symbol = state.grid.rows[unit.y]?.[unit.x];
        if (unit.hp > 0 && symbol === '.') {
          state.edits.set(tileKey(unit.x, unit.y), 'c');
          placed += 1;
        }
      }
      state.grid.rows = applyEdits(state, state.grid.rows);
      break;
    }
    case 'undertow':
    case 'pull':
      for (const unit of state.units.filter((entry) => entry.hp > 0)) {
        const pool = nearestWater(state, unit);
        if (pool) pullTarget(state, pool, unit);
      }
      break;
    case 'gale':
      for (const unit of state.units.filter((entry) => entry.hp > 0)) {
        unit.hp = Math.max(0, unit.hp - 2);
        unit.flash = 0.35;
      }
      break;
    case 'hush':
      state.morale.ally = Math.min(state.moraleMax, state.morale.ally + 1);
      state.morale.enemy = Math.min(state.moraleMax, state.morale.enemy + 1);
      break;
    case 'lanterns':
      state.morale.ally = Math.min(state.moraleMax, state.morale.ally + 1);
      state.morale.enemy = Math.min(state.moraleMax, state.morale.enemy + 1);
      break;
    case 'clash':
      state.morale.ally = Math.max(0, state.morale.ally - 1);
      state.morale.enemy = Math.max(0, state.morale.enemy - 1);
      break;
    case 'fogbank':
      state.tide.foeHit = -10;
      break;
    case 'beacon':
      state.tide.bonus = 10;
      break;
    case 'vigil':
      for (const unit of allies) unit.guard = true;
      break;
    case 'howl':
      state.morale.enemy = Math.min(state.moraleMax, state.morale.enemy + 1);
      break;
    case 'lull':
      state.cp = Math.min(state.cpMax + 3, state.cp + 2);
      state.foeCp = Math.min(state.cpMax + 3, state.foeCp + 2);
      break;
    case 'drift': {
      const key = [...state.edits.keys()].find((entry) => state.edits.get(entry) === 'v');
      if (key) state.edits.delete(key);
      const pool = [...state.edits.keys()][0];
      if (!pool) {
        const [x, y] = tileKey(5 + (state.round % 3), 2 + (state.round % 4)).split(',').map(Number);
        state.edits.set(tileKey(x, y), 'v');
        state.grid.rows = applyEdits(state, state.grid.rows);
      }
      break;
    }
    default:
      break;
  }
  checkMorale(state);
}

function nearestWater(state, unit) {
  let best = null;
  for (let y = 0; y < state.grid.height; y += 1) {
    for (let x = 0; x < state.grid.cols; x += 1) {
      const symbol = state.grid.rows[y][x];
      if (symbol !== 'w' && symbol !== 'd' && symbol !== 'v') continue;
      const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
      if (!best || d < best.d) best = { x, y, d };
    }
  }
  return best;
}

/** A unit left standing where the tide now runs deep is dragged ashore and hurt. */
function displaceFromWater(state) {
  for (const unit of state.units.filter((entry) => entry.hp > 0)) {
    const symbol = state.grid.rows[unit.y]?.[unit.x];
    if (symbol !== 'd' && symbol !== 'v') continue;
    let spot = null;
    for (let radius = 1; radius <= 4 && !spot; radius += 1) {
      for (let dy = -radius; dy <= radius && !spot; dy += 1) {
        for (let dx = -radius; dx <= radius; dx += 1) {
          const x = unit.x + dx;
          const y = unit.y + dy;
          if (!isPassable(state.grid, x, y)) continue;
          if (state.units.some((other) => other.hp > 0 && other.id !== unit.id && other.x === x && other.y === y)) continue;
          spot = { x, y };
          break;
        }
      }
    }
    if (spot) {
      unit.x = spot.x;
      unit.y = spot.y;
    }
    unit.hp = Math.max(0, unit.hp - 4);
    unit.flash = 0.35;
    pushLog(state, `${unit.name} is caught by the tide: 4.`, unit.side === 'ally' ? 'bad' : 'good');
    if (unit.hp <= 0) fellUnit(state, unit);
  }
}

// ---- turns ----

/** Start the active unit's turn: statuses tick, hazards and shallows bite, the boss phase checks. */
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
  unit.marked = false;
  const burn = burnAt(state.grid, unit.x, unit.y);
  if (burn > 0) {
    unit.hp = Math.max(0, unit.hp - burn);
    unit.flash = 0.35;
    pushLog(state, `${unit.name} burns for ${burn} on hazard ground.`, 'bad');
  }
  if (state.grid.rows[unit.y]?.[unit.x] === 'w') {
    unit.hp = Math.max(0, unit.hp - 1);
    unit.flash = 0.35;
    pushLog(state, `${unit.name} wades the shallows: 1.`, unit.side === 'ally' ? 'bad' : 'good');
  }
  if (unit.hp <= 0) {
    fellUnit(state, unit);
    endUnitTurn(state);
    return;
  }
  if (unit.boss && !unit.enraged && unit.hp / unit.maxHp <= BOSS[unit.type].enrageAt) {
    unit.enraged = true;
    unit.hit += BOSS[unit.type].enrageHit;
    pushLog(state, `${unit.name} enrages: +${BOSS[unit.type].enrageHit} HIT, +${BOSS[unit.type].enrageDamage} DMG.`, 'boss');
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
      state.foeCp = state.cpMax;
      rollInitiative(state);
      rewriteTide(state);
      pushLog(state, `Round ${state.round}. Orders point: ${state.cp}.`, 'info');
    }
  } while (!activeUnit(state) && guard < 100);
  beginTurn(state);
  if (state.status === 'active' && activeUnit(state)?.boss) {
    state.telegraph = planTelegraph(state, activeUnit(state));
  }
}

export function planTelegraph(state, boss) {
  const spec = BOSS[boss.type];
  const abilityId = spec.telegraph;
  const targets = abilityTargets(state, boss, abilityId);
  const allies = state.units.filter((unit) => unit.hp > 0 && unit.side === 'ally');
  let best = null;
  for (const tile of targets) {
    const target = unitAt(state, tile.x, tile.y);
    const victim = target && target.side === 'ally' ? target : null;
    const score = victim ? 100 - victim.hp : 0;
    if (!best || score > best.score) best = { tile, score, victim };
  }
  const band = damageBand(state, boss);
  return {
    ability: ABILITY[abilityId]?.name ?? 'Strike',
    abilityId,
    x: best?.tile.x ?? allies[0]?.x ?? boss.x,
    y: best?.tile.y ?? allies[0]?.y ?? boss.y,
    band,
    phase: boss.hp / boss.maxHp <= spec.enrageAt ? 'II' : 'I',
  };
}

export function checkOutcome(state) {
  const allies = state.units.filter((unit) => unit.side === 'ally' && unit.hp > 0);
  const enemies = state.units.filter((unit) => unit.side === 'enemy' && unit.hp > 0);
  if (allies.length === 0) {
    state.status = 'lost';
    pushLog(state, 'The crew is lost to the tide.', 'bad');
  } else if (enemies.length === 0) {
    state.status = 'won';
    pushLog(state, 'The flats are held. The ledger turns.', 'good');
  }
}

/** A side at 0 morale routs: the crew breaking loses the map, the court breaking wins it. */
export function checkMorale(state) {
  if (state.status !== 'active') return;
  if (state.morale.ally <= 0) {
    state.status = 'lost';
    pushLog(state, 'The crew\'s morale breaks: rout.', 'bad');
  } else if (state.morale.enemy <= 0) {
    state.status = 'won';
    pushLog(state, 'The court\'s morale breaks: they quit the field.', 'good');
  }
}

/** A unit at 0 HP leaves the field, with the morale and ledger consequences. */
export function fellUnit(state, unit) {
  if (unit.hp > 0) return;
  removeFromOrder(state, unit.id);
  if (unit.side === 'enemy') {
    state.stats.kills += 1;
    state.morale.enemy = Math.max(0, state.morale.enemy - 2);
    state.morale.ally = Math.min(state.moraleMax, state.morale.ally + 1);
    state.loot.push(unit.boss ? 3 : 1);
    pushLog(state, `${unit.name} falls.`, 'good');
    if (unit.boss) pushLog(state, `${unit.name} is felled. A crown line closes.`, 'boss');
  } else {
    state.morale.ally = Math.max(0, state.morale.ally - 2);
    pushLog(state, `${unit.name} falls.`, 'bad');
  }
  checkOutcome(state);
  checkMorale(state);
}

// ---- movement ----

export function moveTiles(state, unit) {
  if (unit.pinned) return new Map();
  if (unit.actionUsed && unit.extraActions === 0) return new Map();
  const budget = unit.move - unit.moved;
  if (budget <= 0) return new Map();
  return reachableTiles(state.grid, unit, budget, occupied(state));
}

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

// ---- orders ----

/** Every tile an order could be aimed at from `unit` (what the player's clicks are checked against). */
export function abilityTargets(state, unit, abilityId) {
  const ability = ABILITY[abilityId];
  if (!ability) return [];
  const found = [];
  if (ability.shape === 'self') {
    if (ability.kind === 'attack') {
      const targets = adjacentTargets(state, unit);
      if (targets.length > 0) found.push({ x: unit.x, y: unit.y });
    } else found.push({ x: unit.x, y: unit.y });
    return found;
  }
  if (ability.shape === 'aura') {
    const friends = state.units.filter((other) => other.hp > 0 && other.side === unit.side && distance(other, unit) <= 1);
    if (ability.kind === 'heal' ? friends.some((friend) => friend.hp < friend.maxHp) : friends.length > 0) found.push({ x: unit.x, y: unit.y });
    return found;
  }
  for (let y = 0; y < state.grid.height; y += 1) {
    for (let x = 0; x < state.grid.cols; x += 1) {
      const tile = { x, y };
      const range = distance(unit, tile);
      if (range === 0 || range > ability.reach) continue;
      if (!isPassable(state.grid, x, y)) continue;
      const occupant = unitAt(state, x, y);
      if (ability.kind === 'attack') {
        if (ability.shape === 'single') {
          if (occupant && occupant.side !== unit.side && canSee(state, unit, occupant)) found.push(tile);
        } else if (ability.shape === 'line') {
          const direction = directionBetween(unit, tile);
          if (direction && lineTargets(state, unit, direction, ability.reach).length > 0) found.push(tile);
        } else if (ability.shape === 'blast') {
          if (blastTargets(state, tile).some((other) => other.side !== unit.side)) found.push(tile);
        } else if (ability.shape === 'sweep') {
          if (adjacentTargets(state, unit).length > 0) found.push(tile);
        }
      } else if (ability.kind === 'heal') {
        if (occupant && occupant.side === unit.side && occupant.hp < occupant.maxHp) found.push(tile);
      } else if (ability.kind === 'support') {
        const wantsEnemy = ['mark', 'blind', 'taunt', 'flank'].includes(ability.effect);
        if (occupant && (wantsEnemy ? occupant.side !== unit.side : occupant.side === unit.side && occupant.id !== unit.id)) found.push(tile);
      } else if (ability.kind === 'tide') {
        found.push(tile);
      } else if (ability.kind === 'guard') {
        if (occupant && occupant.side === unit.side) found.push(tile);
      }
    }
  }
  return found;
}

/**
 * Resolve `unit`'s use of `abilityId` aimed at `targetTile`, spending CP and the action.
 * Returns the results (for floating numbers) or null when the order is not legal.
 */
export function applyAbility(state, unit, abilityId, targetTile) {
  const ability = ABILITY[abilityId];
  if (!ability || state.status !== 'active' || unit.actionUsed) return null;
  if (unit.side === 'ally' && state.cp < ability.cost) return null;
  if (unit.side === 'enemy' && state.foeCp < ability.cost) return null;
  const legal = abilityTargets(state, unit, abilityId).some((tile) => tile.x === targetTile.x && tile.y === targetTile.y);
  if (!legal) return null;
  if (unit.side === 'ally') state.cp -= ability.cost;
  else state.foeCp -= ability.cost;
  unit.actionUsed = true;
  const results = [];

  if (ability.kind === 'attack') {
    let targets = [];
    if (ability.shape === 'blast') targets = blastTargets(state, targetTile).filter((other) => other.side !== unit.side);
    else if (ability.shape === 'sweep') targets = adjacentTargets(state, unit);
    else if (ability.shape === 'line') {
      const direction = directionBetween(unit, targetTile);
      targets = direction ? lineTargets(state, unit, direction, ability.reach) : [];
    } else {
      const occupant = unitAt(state, targetTile.x, targetTile.y);
      if (occupant && occupant.side !== unit.side) targets = [occupant];
    }
    for (const target of targets) {
      const reading = hitBreakdown(state, unit, target, abilityId);
      const roll = state.random.range(1, 100);
      const hit = roll <= reading.total;
      if (hit) {
        let amount = state.random.range(...damageBand(state, unit)) + (ability.power ?? 0);
        if (ability.execute && target.hp <= target.maxHp * 0.35) amount = target.hp;
        const dealt = applyDamage(target, amount);
        if (unit.side === 'ally') {
          state.combo += 1;
          state.bestCombo = Math.max(state.bestCombo, state.combo);
          if (reading.lethal) state.stats.lethalHits += 1;
        }
        if (target.hp > 0 && ability.push) pushTarget(state, unit, target);
        if (target.hp > 0 && ability.pull) pullTarget(state, unit, target);
        if (target.hp > 0 && ability.pin) target.pinned = true;
        pushLog(state, `${unit.name} uses ${ability.name} on ${target.name}: ${dealt} damage${reading.lethal ? ' (lethal line)' : ''}.`, unit.side === 'ally' ? 'good' : 'bad');
        results.push({ targetId: target.id, x: target.x, y: target.y, hit: true, amount: dealt, roll, total: reading.total });
        if (target.hp > 0) state.morale[target.side === 'ally' ? 'ally' : 'enemy'] = Math.max(0, state.morale[target.side === 'ally' ? 'ally' : 'enemy'] - 1);
      } else {
        state.stats.misses += 1;
        state.morale[unit.side === 'ally' ? 'ally' : 'enemy'] = Math.max(0, state.morale[unit.side === 'ally' ? 'ally' : 'enemy'] - (reading.lethal ? 2 : 1));
        if (unit.side === 'ally') state.combo = 0;
        pushLog(state, `${unit.name} uses ${ability.name} on ${target.name}: miss (${roll} vs ${reading.total}).`, 'info');
        results.push({ targetId: target.id, x: target.x, y: target.y, hit: false, amount: 0, roll, total: reading.total });
      }
      if (target.hp <= 0) fellUnit(state, target);
      if (state.status !== 'active') break;
    }
    unit.hitBonus = 0;
  } else if (ability.kind === 'heal') {
    let targets = [];
    if (ability.shape === 'aura') targets = state.units.filter((other) => other.hp > 0 && other.side === unit.side && distance(other, unit) <= 1);
    else {
      const occupant = unitAt(state, targetTile.x, targetTile.y);
      if (occupant) targets = [occupant];
    }
    for (const target of targets) {
      const amount = healAmount(state, unit, ability.heal ?? 0);
      const before = target.hp;
      target.hp = Math.min(target.maxHp, target.hp + amount);
      if (ability.morale) state.morale[unit.side === 'ally' ? 'ally' : 'enemy'] = Math.min(state.moraleMax, state.morale[unit.side === 'ally' ? 'ally' : 'enemy'] + ability.morale);
      results.push({ targetId: target.id, x: target.x, y: target.y, hit: true, amount: target.hp - before, heal: true, roll: 0, total: 100 });
      pushLog(state, `${unit.name} uses ${ability.name} on ${target.name}: +${target.hp - before} HP.`, target.side === 'ally' ? 'good' : 'bad');
    }
  } else if (ability.kind === 'guard') {
    let targets = ability.shape === 'aura'
      ? state.units.filter((other) => other.hp > 0 && other.side === unit.side && distance(other, unit) <= 1)
      : [unit];
    for (const target of targets) {
      target.guard = true;
      if (ability.heal) target.hp = Math.min(target.maxHp, target.hp + ability.heal);
    }
    pushLog(state, `${unit.name} uses ${ability.name}: damage halved until the next turn.`, 'good');
    results.push({ targetId: unit.id, x: unit.x, y: unit.y, hit: true, amount: 0, heal: true, roll: 0, total: 100 });
  } else if (ability.kind === 'morale') {
    const side = unit.side === 'ally' ? 'ally' : 'enemy';
    state.morale[side] = Math.min(state.moraleMax, state.morale[side] + (ability.morale ?? 1));
    pushLog(state, `${unit.name} uses ${ability.name}: morale +${ability.morale ?? 1}.`, 'good');
  } else if (ability.kind === 'support') {
    const target = unitAt(state, targetTile.x, targetTile.y) ?? unit;
    applySupport(state, unit, ability, target);
  } else if (ability.kind === 'tide') {
    if (ability.cover) state.edits.set(tileKey(targetTile.x, targetTile.y), 'c');
    else state.edits.set(tileKey(targetTile.x, targetTile.y), '.');
    state.grid.rows = applyEdits(state, floodedRows(state.map, state.tide.level));
    pushLog(state, `${unit.name} uses ${ability.name}: the water shifts at (${targetTile.x},${targetTile.y}).`, 'tide');
  }
  checkOutcome(state);
  checkMorale(state);
  return results;
}

function applySupport(state, unit, ability, target) {
  switch (ability.effect) {
    case 'mark':
      target.marked = true;
      pushLog(state, `${target.name} is marked: +15 HIT from the crew.`, 'good');
      break;
    case 'cleanse':
      target.pinned = false;
      target.marked = false;
      target.blind = false;
      pushLog(state, `${target.name} is cleaned: pin and marks lifted.`, 'good');
      break;
    case 'focus':
      target.hitBonus += 20;
      pushLog(state, `${target.name} gains focus: +20 HIT.`, 'good');
      break;
    case 'guard':
      target.guard = true;
      pushLog(state, `${target.name} is plated: guard.`, 'good');
      break;
    case 'forge':
      target.forge += 3;
      pushLog(state, `${target.name}'s weapon is forged: +3 DMG.`, 'good');
      break;
    case 'blind':
      target.blind = true;
      pushLog(state, `${target.name} is fogged: -20 HIT.`, 'good');
      break;
    case 'taunt':
      target.taunting = true;
      pushLog(state, `${target.name} is taunted: it will come for ${unit.name}.`, 'good');
      break;
    case 'flank': {
      const direction = directionBetween(unit, target);
      const spot = direction ? { x: target.x + direction.x, y: target.y + direction.y } : null;
      if (spot && shiftUnit(state, unit, spot.x, spot.y)) pushLog(state, `${unit.name} slips behind ${target.name}.`, 'good');
      break;
    }
    case 'extra':
      unit.extraActions += 1;
      unit.actionUsed = false;
      pushLog(state, `${unit.name} gains an extra action.`, 'good');
      break;
    default:
      break;
  }
}

/** The court AI: heal a hurt friend, take the best shot in reach, or close to the nearest one. */
export function enemyTurn(state, unit) {
  if (unit.hp <= 0 || state.status !== 'active') return null;
  const foes = state.units.filter((other) => other.side === 'ally' && other.hp > 0);
  if (foes.length === 0) return null;

  // A hurt comrade first, when the unit can heal and can pay.
  const healAbility = unit.abilities.find((id) => ABILITY[id].kind === 'heal' && state.foeCp >= ABILITY[id].cost);
  if (healAbility) {
    const targets = abilityTargets(state, unit, healAbility);
    const hurt = targets
      .map((tile) => unitAt(state, tile.x, tile.y))
      .filter((friend) => friend && friend.side === unit.side && friend.hp < friend.maxHp * 0.6)
      .sort((a, b) => a.hp - b.hp)[0];
    if (hurt) return { move: null, ability: healAbility, target: { x: hurt.x, y: hurt.y } };
  }

  // The best priced attack in reach now.
  let best = null;
  for (const abilityId of unit.abilities) {
    const ability = ABILITY[abilityId];
    if (ability.kind !== 'attack' || state.foeCp < ability.cost) continue;
    for (const tile of abilityTargets(state, unit, abilityId)) {
      const target = unitAt(state, tile.x, tile.y);
      if (!target || target.side === unit.side) continue;
      const reading = hitBreakdown(state, unit, target, abilityId);
      const score = reading.total + (100 - target.hp) * 0.5;
      if (!best || score > best.score) best = { abilityId, tile, score };
    }
  }
  if (best) return { move: null, ability: best.abilityId, target: { x: best.tile.x, y: best.tile.y } };

  // Otherwise walk toward a tile that can shoot something.
  const tiles = moveTiles(state, unit);
  let spot = null;
  for (const tile of tiles.values()) {
    const probe = { ...unit, x: tile.x, y: tile.y };
    for (const abilityId of unit.abilities) {
      const ability = ABILITY[abilityId];
      if (ability.kind !== 'attack' || state.foeCp < ability.cost) continue;
      for (const aim of abilityTargets(state, probe, abilityId)) {
        const target = unitAt(state, aim.x, aim.y);
        if (!target || target.side === unit.side) continue;
        const score = -target.hp - tile.cost;
        if (!spot || score > spot.score) spot = { tile, abilityId, aim, score };
      }
    }
  }
  if (spot) {
    const path = findPath(state.grid, unit, spot.tile, occupied(state)) ?? [];
    return { move: { path, tiles }, ability: spot.abilityId, target: { x: spot.aim.x, y: spot.aim.y } };
  }

  // Nothing to shoot: close the distance to the nearest foe.
  const nearest = [...foes].sort((a, b) => distance(unit, a) - distance(unit, b))[0];
  let closest = null;
  for (const tile of tiles.values()) {
    if (!closest || distance(tile, nearest) < distance(closest, nearest)) closest = tile;
  }
  const path = closest ? findPath(state.grid, unit, closest, occupied(state)) ?? [] : [];
  return { move: { path, tiles }, ability: null, target: null };
}
