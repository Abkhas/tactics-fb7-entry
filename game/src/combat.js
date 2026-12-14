// Combat maths: the HIT breakdown the orders panel shows (base hit, cover, flanking, status),
// the damage roll, line attacks, heals and support effects. Every number a shot resolves from
// is also returned as a breakdown, so the panel and the fight can never disagree.

import { ABILITY } from './abilities.js';
import { coverAt, distance, lineOfSight, ringDistance } from './grid.js';

/** Percent chance to hit `target` from `attacker` with `abilityId`, with each term named. */
export function hitBreakdown(state, attacker, target, abilityId) {
  const ability = ABILITY[abilityId];
  const terms = [{ label: 'Base hit', value: attacker.hit }];
  if (ability.kind === 'attack') {
    const cover = coverAt(state.grid, target.x, target.y);
    if (cover > 0) terms.push({ label: `Cover (${target.x},${target.y})`, value: -cover });
    const flankers = state.units.filter(
      (unit) => unit.side === attacker.side && unit.id !== attacker.id && unit.hp > 0 && distance(unit, target) === 1,
    ).length;
    if (flankers > 0) terms.push({ label: `Flanked by ${flankers}`, value: 10 * flankers });
    if (attacker.hitBonus) terms.push({ label: 'Fuse mark', value: attacker.hitBonus });
    if (target.guard) terms.push({ label: 'Target guards', value: -10 });
  }
  const total = Math.max(5, Math.min(100, terms.reduce((sum, term) => sum + term.value, 0)));
  return { ability, terms, total };
}

/** Roll damage: the archetype's range, plus the boss's enrage bonus. */
export function rollDamage(state, attacker) {
  const [lo, hi] = attacker.damage;
  const bonus = attacker.enraged ? attacker.enrageDamage : 0;
  return state.random.range(lo, hi) + bonus;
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

/** True when a line attack in `direction` has any target. */
export function lineHasTarget(state, attacker, direction, reach) {
  return lineTargets(state, attacker, direction, reach).length > 0;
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

export function pushTarget(state, attacker, target) {
  const dx = Math.sign(target.x - attacker.x);
  const dy = Math.sign(target.y - attacker.y);
  const x = target.x + dx;
  const y = target.y + dy;
  const blocked = state.units.some((unit) => unit.hp > 0 && unit.x === x && unit.y === y);
  const tile = state.grid.rows[y]?.[x];
  if (blocked || tile === undefined || tile === 'v') return false;
  target.x = x;
  target.y = y;
  return true;
}
