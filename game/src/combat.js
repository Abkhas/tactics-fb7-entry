// Combat maths: the HIT breakdown the orders panel shows (base, cover, flank, mark, tide,
// status), the lethal line at 85, the damage band with its KILL reading, and the helpers a
// battle resolves an order with. Every number a shot resolves from is also returned as a
// breakdown, so the panel and the fight can never disagree.

import { ABILITY } from './abilities.js';
import { LETHAL_LINE } from './config.js';
import { coverAt, distance, lineOfSight, ringDistance, terrainAt } from './grid.js';

/** True when another ally of `attacker` stands on the far side of `target` (a pincer). */
export function isFlanking(state, attacker, target) {
  for (const friend of state.units) {
    if (friend.hp <= 0 || friend.side !== attacker.side || friend.id === attacker.id) continue;
    if (distance(friend, target) !== 1) continue;
    const ax = Math.sign(target.x - attacker.x);
    const ay = Math.sign(target.y - attacker.y);
    const fx = Math.sign(target.x - friend.x);
    const fy = Math.sign(target.y - friend.y);
    if (ax * fx < 0 || ay * fy < 0) return true;
  }
  return false;
}

/** The damage band for `attacker` with the combo and forge folded in. */
export function damageBand(state, attacker) {
  const combo = attacker.side === 'ally' ? Math.min(state.combo, 5 + (attacker.comboBonus ?? 0)) : 0;
  const forge = attacker.forge ?? 0;
  const bonus = (attacker.enraged ? attacker.enrageDamage : 0) + combo + forge;
  return [attacker.damage[0] + bonus, attacker.damage[1] + bonus];
}

/** Percent chance to hit `target` from `attacker` with `abilityId`, with each term named. */
export function hitBreakdown(state, attacker, target, abilityId) {
  const ability = ABILITY[abilityId];
  const terms = [{ label: 'Base hit', value: attacker.hit }];
  if (ability.kind === 'attack') {
    const cover = coverAt(state.grid, target.x, target.y);
    if (cover > 0) terms.push({ label: 'Cover', value: -cover });
    if (isFlanking(state, attacker, target)) terms.push({ label: 'Flank (pincer)', value: 15 });
    if (ability.flank && isFlanking(state, attacker, target)) terms.push({ label: 'Ambush', value: ability.flank });
    if (target.marked) terms.push({ label: 'Marked', value: 15 });
    if (attacker.blind) terms.push({ label: 'Fogged', value: -20 });
    if (attacker.hitBonus) terms.push({ label: 'Focus', value: attacker.hitBonus });
    if (ability.hitBonus) terms.push({ label: 'Feint', value: ability.hitBonus });
    if (attacker.side === 'ally' && state.tide && state.tide.bonus) terms.push({ label: 'Tide read', value: state.tide.bonus });
    const attackerTile = terrainAt(state.grid, attacker.x, attacker.y);
    if (attackerTile?.water === 'shallow') terms.push({ label: 'Unsteady (water)', value: -10 });
    const targetTile = terrainAt(state.grid, target.x, target.y);
    if (targetTile?.water === 'shallow') terms.push({ label: 'Target in water', value: 5 });
    if (target.guard) terms.push({ label: 'Target guards', value: -10 });
    if (state.tide && state.tide.foeHit) terms.push({ label: state.tide.card.name, value: state.tide.foeHit });
  }
  const total = Math.max(5, Math.min(100, terms.reduce((sum, term) => sum + term.value, 0)));
  return { ability, terms, total, lethal: total >= LETHAL_LINE };
}

/** The shot's whole reading: HIT, the damage band, and whether the top of it kills. */
export function shotReading(state, attacker, target, abilityId) {
  const breakdown = hitBreakdown(state, attacker, target, abilityId);
  const band = damageBand(state, attacker);
  return { ...breakdown, band, kill: target ? band[1] >= target.hp : false };
}

/** Roll damage: the band, rolled. */
export function rollDamage(state, attacker) {
  const [lo, hi] = damageBand(state, attacker);
  return state.random.range(lo, hi);
}

/** Apply damage, honouring Guard, and return the amount actually lost. */
export function applyDamage(target, amount) {
  const dealt = target.guard ? Math.max(1, Math.round(amount / 2)) : amount;
  target.hp = Math.max(0, target.hp - dealt);
  target.flash = 0.35;
  return dealt;
}

export function healAmount(state, healer, amount) {
  return healer.heal ? state.random.range(healer.heal[0], healer.heal[1]) + amount : amount;
}

/** Every enemy of `attacker` that a line attack from its tile reaches, nearest first. */
export function lineTargets(state, attacker, direction, reach) {
  const found = [];
  for (let step = 1; step <= reach; step += 1) {
    const x = attacker.x + direction.x * step;
    const y = attacker.y + direction.y * step;
    const unit = state.units.find((other) => other.x === x && other.y === y && other.hp > 0 && other.side !== attacker.side);
    if (unit) found.push(unit);
  }
  return found;
}

export function blastTargets(state, center) {
  return state.units.filter((unit) => unit.hp > 0 && ringDistance(unit, center) <= 1);
}

export function adjacentTargets(state, attacker) {
  return state.units.filter((unit) => unit.hp > 0 && unit.side !== attacker.side && distance(unit, attacker) === 1);
}

export function canSee(state, attacker, target) {
  return lineOfSight(state.grid, attacker, target);
}

/** Push `target` away from `attacker`; returns false when the shore stops it. */
export function pushTarget(state, attacker, target) {
  const dx = Math.sign(target.x - attacker.x);
  const dy = Math.sign(target.y - attacker.y);
  const x = target.x + dx;
  const y = target.y + dy;
  return shiftUnit(state, target, x, y);
}

/** Pull `target` one tile toward `attacker`. */
export function pullTarget(state, attacker, target) {
  const dx = Math.sign(attacker.x - target.x);
  const dy = Math.sign(attacker.y - target.y);
  return shiftUnit(state, target, target.x + dx, target.y + dy);
}

/** Move `target` to (x, y) when that tile is free and passable. */
export function shiftUnit(state, target, x, y) {
  const blocked = state.units.some((unit) => unit.hp > 0 && unit.id !== target.id && unit.x === x && unit.y === y);
  const tile = state.grid.rows[y]?.[x];
  if (blocked || tile === undefined || tile === 'v' || tile === 'd') return false;
  target.x = x;
  target.y = y;
  return true;
}
