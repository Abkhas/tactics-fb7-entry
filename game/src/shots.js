// The screenshot scenes behind ?shot=NAME. Each one plays the real rules forward from a fresh
// battle (an ally autopilot picks orders by the same legality checks a player's clicks use, and
// the enemies use their own AI), then leaves the UI in a state worth photographing: a reach
// overlay, an aimed order with its HIT breakdown, a boss phase. The same seed always gives the
// same frame.

import { SCREEN_BATTLE, SCREEN_BRIEF, SCREEN_LOST, SCREEN_TITLE, SCREEN_WON } from './render.js';
import { startBattle } from './campaign.js';
import { ABILITY } from './abilities.js';
import { abilityTargets, activeUnit, applyAbility, applyMove, endUnitTurn, enemyTurn, moveTiles, occupied, unitAt } from './battle.js';
import { coverAt, findPath } from './grid.js';
import { hitBreakdown } from './combat.js';

const SCENES = {
  title: { map: 'outskirts', seed: 7, play: 0, screen: SCREEN_TITLE },
  brief: { map: 'outskirts', seed: 7, play: 0, screen: SCREEN_BRIEF },
  play: { map: 'outskirts', seed: 7, play: 12, screen: SCREEN_BATTLE, aim: true },
  tower: { map: 'tower', seed: 11, play: 16, screen: SCREEN_BATTLE, aim: true },
  won: { map: 'outskirts', seed: 7, play: 400, screen: SCREEN_WON },
  lost: { map: 'tower', seed: 3, play: 400, screen: SCREEN_LOST },
};

const average = (range) => (range[0] + range[1]) / 2;

/** How good one order on one target is: expected damage, plus a bonus for a kill or a finish. */
function shotScore(state, unit, abilityId, tile, target) {
  if (state.cp < ABILITY[abilityId].cost) return -1;
  const breakdown = hitBreakdown(state, unit, target, abilityId);
  const expected = average(unit.damage) * Math.min(1, breakdown.total / 100);
  const kill = target.hp <= expected ? 50 : 0;
  const finish = target.hp <= target.maxHp * 0.4 ? 12 : 0;
  return expected + kill + finish + breakdown.total / 50;
}

/** The best attacking order this unit could use from where it stands, or null. */
function bestAttack(state, unit) {
  let best = null;
  for (const id of unit.abilities) {
    if (ABILITY[id].kind !== 'attack') continue;
    for (const tile of abilityTargets(state, unit, id)) {
      const target = unitAt(state, tile.x, tile.y);
      if (!target || target.side === unit.side) continue;
      const score = shotScore(state, unit, id, tile, target);
      if (score > 0 && (!best || score > best.score)) best = { id, tile, score };
    }
  }
  return best;
}

/** A greedy ally autopilot: heal, guard when hurt, shoot, or walk to a spot that can shoot. */
function autopilot(state) {
  const unit = activeUnit(state);
  if (!unit) return;

  const heal = unit.abilities.find((id) => ABILITY[id].kind === 'heal');
  if (heal) {
    const hurt = abilityTargets(state, unit, heal)
      .map((tile) => unitAt(state, tile.x, tile.y))
      .filter((friend) => friend && friend.side === unit.side && friend.hp < friend.maxHp * 0.6)
      .sort((a, b) => a.hp - b.hp)[0];
    if (hurt) {
      applyAbility(state, unit, heal, { x: hurt.x, y: hurt.y });
      return;
    }
  }
  if (unit.hp < unit.maxHp * 0.3 && unit.abilities.includes('guard')) {
    applyAbility(state, unit, 'guard', { x: unit.x, y: unit.y });
    return;
  }

  const direct = bestAttack(state, unit);
  if (direct) {
    applyAbility(state, unit, direct.id, direct.tile);
    return;
  }

  // Walk to the best shooting spot: the strongest shot, cover preferred, cheap terrain first.
  const tiles = moveTiles(state, unit);
  let spot = null;
  for (const tile of tiles.values()) {
    const probe = { ...unit, x: tile.x, y: tile.y };
    const shot = bestAttack(state, probe);
    if (!shot) continue;
    const score = shot.score + (coverAt(state.grid, tile.x, tile.y) > 0 ? 4 : 0) - tile.cost * 0.3;
    if (!spot || score > spot.score) spot = { tile, shot, score };
  }
  if (spot) {
    applyMove(state, unit, findPath(state.grid, unit, spot.tile, occupied(state)) ?? [], tiles);
    applyAbility(state, unit, spot.shot.id, spot.shot.tile);
    return;
  }

  // Nothing to shoot from anywhere: close in on the nearest enemy, keeping to cover.
  const foes = state.units.filter((other) => other.side === 'enemy' && other.hp > 0);
  if (foes.length === 0) return;
  const nearest = foes.sort((a, b) => Math.abs(a.x - unit.x) + Math.abs(a.y - unit.y) - (Math.abs(b.x - unit.x) + Math.abs(b.y - unit.y)))[0];
  let best = null;
  for (const tile of tiles.values()) {
    const d = Math.abs(tile.x - nearest.x) + Math.abs(tile.y - nearest.y);
    const score = -d + (coverAt(state.grid, tile.x, tile.y) > 0 ? 0.5 : 0);
    if (!best || score > best.score) best = { tile, score };
  }
  if (best) applyMove(state, unit, findPath(state.grid, unit, best.tile, occupied(state)) ?? [], tiles);
}

/** One active unit's turn, played by the autopilot (allies) or the enemy AI. */
function playTurn(state) {
  const unit = activeUnit(state);
  if (!unit || state.status !== 'active') return;
  if (unit.side === 'ally') autopilot(state);
  else {
    const plan = enemyTurn(state, unit);
    if (plan) {
      if (plan.move) applyMove(state, unit, plan.move.path, plan.move.tiles);
      if (plan.ability && plan.target) applyAbility(state, unit, plan.ability, plan.target);
    }
  }
  if (state.status === 'active') endUnitTurn(state);
}

/** Advance a battle `turns` active-unit turns with the autopilot on both sides. */
export function fastForward(state, turns) {
  for (let turn = 0; turn < turns && state.status === 'active'; turn += 1) playTurn(state);
}

/** The aimed shot for the active ally: the order with the most targets, at the weakest one. */
function pickAim(state) {
  const unit = activeUnit(state);
  if (!unit || unit.side !== 'ally') return null;
  let best = null;
  for (const id of unit.abilities) {
    const targets = abilityTargets(state, unit, id);
    const foes = targets
      .map((tile) => unitAt(state, tile.x, tile.y))
      .filter((target) => target && target.side !== unit.side)
      .sort((a, b) => a.hp - b.hp);
    if (foes.length > 0 && (!best || foes.length > best.count)) best = { abilityId: id, aim: { x: foes[0].x, y: foes[0].y }, count: foes.length };
  }
  return best;
}

/** Stage the named scene and return what main.js needs to paint it. */
export function stageShot(name, seed) {
  const scene = SCENES[name] ?? SCENES.play;
  const { battle } = startBattle(scene.map, seed ?? scene.seed);
  fastForward(battle, scene.play);
  let aim = null;
  if (scene.aim) {
    // Play on until an ally's turn has an aimed shot worth showing (at most a few rounds).
    for (let tries = 0; tries < 40 && battle.status === 'active'; tries += 1) {
      aim = pickAim(battle);
      if (aim) break;
      playTurn(battle);
    }
  }
  return {
    battle,
    screen: battle.status === 'won' ? SCREEN_WON : battle.status === 'lost' ? SCREEN_LOST : scene.screen,
    unit: activeUnit(battle),
    abilityId: aim ? aim.abilityId : null,
    aim: aim ? aim.aim : null,
  };
}
