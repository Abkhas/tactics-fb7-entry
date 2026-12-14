// The four shots: scripted battles with the player's choices made for it, so each one reaches a
// known moment (a full priced-orders aim, a boss telegraph, the victory ledger) and renders it
// the same way every time. tooling/make-shots.mjs opens the page with ?shot=<id> and captures it.

import { abilityTargets, beginTurn, createBattle, planTelegraph, pushLog, unitAt } from './battle.js';
import { createRandom } from './random.js';
import { MAPS } from './maps.js';
import { createCampaign } from './campaign.js';

/** Put `unit` on a free, walkable tile `reach` away from `foe`, straight if the order needs a line. */
function placeNear(state, unit, foe, reach, straightOnly) {
  const spots = [];
  for (let y = 0; y < state.grid.height; y += 1) {
    for (let x = 0; x < state.grid.cols; x += 1) {
      const d = Math.abs(x - foe.x) + Math.abs(y - foe.y);
      if (d !== reach) continue;
      if (state.grid.rows[y][x] === 'v' || state.grid.rows[y][x] === 'd') continue;
      if (unitAt(state, x, y)) continue;
      const straight = x === foe.x || y === foe.y;
      if (straightOnly && !straight) continue;
      spots.push({ x, y, straight });
    }
  }
  const spot = spots.find((entry) => entry.straight) ?? spots[0];
  if (!spot) return false;
  unit.x = spot.x;
  unit.y = spot.y;
  return true;
}

/** Put `helper` on the far side of `foe` from `unit` (a pincer), if the shore allows. */
function pincer(state, helper, unit, foe) {
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const x = foe.x + dx;
    const y = foe.y + dy;
    if (!state.grid.rows[y] || state.grid.rows[y][x] === undefined) continue;
    if (state.grid.rows[y][x] === 'v' || state.grid.rows[y][x] === 'd') continue;
    if (unitAt(state, x, y)) continue;
    const ax = Math.sign(foe.x - unit.x) * Math.sign(foe.x - x);
    const ay = Math.sign(foe.y - unit.y) * Math.sign(foe.y - y);
    if (!(ax < 0 || ay < 0)) continue;
    helper.x = x;
    helper.y = y;
    return true;
  }
  return false;
}

export const SHOTS = [
  {
    id: 'title',
    name: 'Title',
    screen: 'title',
    caption: 'TIDELEDGER: a turn-based tactics campaign on the drowned coast.',
  },
  {
    id: 'battle',
    name: 'Battle',
    screen: 'battle',
    mapId: 'mudflat-mile',
    caption: 'Aimed order: the HIT breakdown, the 85 lethal line, DMG and KILL, three priced orders.',
    setup(state) {
      const unit = state.units.find((entry) => entry.side === 'ally' && entry.type === 'tidewarden');
      const target = state.units.find((entry) => entry.side === 'enemy' && entry.type === 'harrower') ?? state.units.find((entry) => entry.side === 'enemy');
      if (!unit || !target) return null;
      state.round = 3;
      state.order = [unit.id, ...state.order.filter((id) => id !== unit.id)];
      state.active = 0;
      beginTurn(state);
      state.combo = 2;
      state.morale.ally = 4;
      // Put the warband's skirmisher behind the ruins so the breakdown shows cover as well.
      let coverSpot = null;
      for (let y = 0; y < state.grid.height && !coverSpot; y += 1) {
        for (let x = 0; x < state.grid.cols && !coverSpot; x += 1) {
          if (!'ch'.includes(state.grid.rows[y][x]) || unitAt(state, x, y)) continue;
          if (Math.abs(x - target.x) + Math.abs(y - target.y) > 4) continue;
          coverSpot = { x, y };
        }
      }
      if (coverSpot) {
        target.x = coverSpot.x;
        target.y = coverSpot.y;
      }
      placeNear(state, unit, target, 2, true);
      const scout = state.units.find((entry) => entry.side === 'ally' && entry.type === 'reefscout');
      if (scout) {
        pincer(state, scout, unit, target);
        target.marked = true;
      }
      target.hp = Math.min(target.hp, 9);
      pushLog(state, 'Splashcaller hexes the mender.', 'bad');
      pushLog(state, 'Reefscout slips round the Harrower.', 'good');
      pushLog(state, 'The tide falls; the crew holds.', 'info');
      const legal = abilityTargets(state, unit, 'reefbreak').some((tile) => tile.x === target.x && tile.y === target.y);
      return { unit, abilityId: 'reefbreak', aim: legal ? { x: target.x, y: target.y } : null };
    },
  },
  {
    id: 'boss',
    name: 'Boss telegraph',
    screen: 'battle',
    mapId: 'salt-gate',
    caption: 'The boss telegraph footer: the Brine Herald names its next order, tile and damage band.',
    setup(state) {
      const boss = state.units.find((entry) => entry.boss);
      if (!boss) return null;
      state.round = 2;
      state.order = [boss.id, ...state.order.filter((id) => id !== boss.id)];
      state.active = 0;
      beginTurn(state);
      state.telegraph = planTelegraph(state, boss);
      const unit = state.units.find((entry) => entry.side === 'ally' && entry.type === 'tidewarden');
      const prey = state.units.find((entry) => entry.side === 'enemy' && !entry.boss);
      let aim = null;
      if (unit && prey) {
        placeNear(state, unit, prey, 1, false);
        const legal = abilityTargets(state, unit, 'undertow').some((tile) => tile.x === prey.x && tile.y === prey.y);
        if (legal) aim = { x: prey.x, y: prey.y };
      }
      return { unit, abilityId: aim ? 'undertow' : null, aim, bossTurn: true };
    },
  },
  {
    id: 'victory',
    name: 'Victory',
    screen: 'won',
    mapId: 'mudflat-mile',
    caption: 'Victory: the ledger turns, the rank rung and the stamps earned are read out.',
    setup(state) {
      for (const unit of state.units) if (unit.side === 'enemy') unit.hp = 0;
      state.order = state.order.filter((id) => state.units.some((unit) => unit.id === id && unit.hp > 0));
      state.stats.kills = 3;
      state.bestCombo = 3;
      state.status = 'won';
      const campaign = createCampaign(createRandom(7));
      campaign.cleared = [MAPS[0].id];
      campaign.stats.kills = 3;
      campaign.stats.bestCombo = 3;
      campaign.stats.lethalHits = 2;
      campaign.salvage = 6;
      campaign.ledger = ['first-blood', 'first-clear', 'combo-3', 'lethal'];
      return { unit: state.units.find((entry) => entry.side === 'ally'), campaign };
    },
  },
];

export function shotById(id) {
  return SHOTS.find((shot) => shot.id === id) ?? SHOTS[0];
}

/** Build and play the scripted battle for a shot. Returns { state, ui } ready to draw. */
export function stageShot(shot) {
  if (!shot.mapId) return { state: null, ui: {} };
  const map = MAPS.find((entry) => entry.id === shot.mapId) ?? MAPS[0];
  const state = createBattle(map, createRandom(map.tideSeed));
  const scripted = shot.setup ? shot.setup(state) : null;
  const unit = scripted?.unit ?? state.units.find((entry) => entry.side === 'ally');
  const ui = {
    activeUnit: unit ?? null,
    abilityId: scripted?.abilityId ?? null,
    aim: scripted?.aim ?? null,
    path: [],
    moving: false,
    pops: [],
    campaign: scripted?.campaign ?? null,
  };
  return { state, ui };
}
