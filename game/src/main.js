// The interactive shell: screens (title, campaign, camp, battle, won, lost), input (click a
// tile to move or aim, keys 1-3 for orders, Space to end a turn, Esc to cancel), the court's
// turns played on a timer, and the campaign loop between maps. Drawing is render.js; this file
// only decides what happens next.

import { createRenderer, SCREEN_BATTLE, SCREEN_CAMP, SCREEN_CAMPAIGN, SCREEN_LOST, SCREEN_TITLE, SCREEN_WON, tileAtPoint } from './render.js';
import { createHud } from './hud.js';
import {
  activeUnit,
  applyAbility,
  applyMove,
  beginTurn,
  createBattle,
  endUnitTurn,
  enemyTurn,
  moveTiles,
  occupied,
  pushLog,
} from './battle.js';
import { createCampaign, currentMap, recordBattle, buyRelic, restCrew, applyRelicsToBattle } from './campaign.js';
import { RELICS } from './ledger.js';
import { createRandom } from './random.js';
import { findPath } from './grid.js';

const canvas = document.getElementById('game');
const renderer = createRenderer(canvas);
const hud = createHud();

const game = {
  screen: SCREEN_TITLE,
  campaign: null,
  state: null,
  abilityId: null,
  aim: null,
  path: [],
  moving: false,
  pops: [],
  pending: null,
  pause: 0,
  recorded: false,
};

const ui = {
  hud,
  activeUnit: null,
  abilityId: null,
  aim: null,
  path: [],
  moving: false,
  pops: [],
  campaign: null,
};

function startRun() {
  game.campaign = createCampaign(createRandom(Date.now() % 100000));
  game.screen = SCREEN_CAMPAIGN;
}

function startBattle() {
  const map = currentMap(game.campaign);
  game.state = createBattle(map, createRandom(map.tideSeed + game.campaign.mapIndex * 31), game.campaign.crew);
  applyRelicsToBattle(game.campaign, game.state);
  for (const member of game.campaign.crew) {
    const unit = game.state.units.find((entry) => entry.side === 'ally' && entry.type === member.classId);
    if (unit && member.hp) unit.hp = Math.min(unit.maxHp, member.hp);
  }
  game.abilityId = null;
  game.aim = null;
  game.path = [];
  game.pops = [];
  game.pending = null;
  game.pause = 0.2;
  game.recorded = false;
  game.screen = SCREEN_BATTLE;
  beginTurn(game.state);
  scheduleCourt();
}

function scheduleCourt() {
  const state = game.state;
  if (!state || state.status !== 'active') return;
  const unit = activeUnit(state);
  if (!unit || unit.side !== 'enemy') return;
  game.pending = { unit, timer: 0.55, plan: null, stage: 'plan' };
}

function runCourt(dt) {
  if (!game.pending || !game.state) return;
  const pending = game.pending;
  pending.timer -= dt;
  if (pending.timer > 0) return;
  const state = game.state;
  if (state.status !== 'active') {
    game.pending = null;
    return;
  }
  if (pending.stage === 'plan') {
    const plan = enemyTurn(state, pending.unit);
    pending.plan = plan;
    pending.stage = 'act';
    pending.timer = 0.35;
    if (plan?.move && plan.move.path.length > 0) {
      applyMove(state, pending.unit, plan.move.path, plan.move.tiles);
    }
    return;
  }
  const plan = pending.plan;
  if (plan?.ability && plan.target) {
    const results = applyAbility(state, pending.unit, plan.ability, plan.target);
    if (results) popResults(results);
  }
  endUnitTurn(state);
  game.pending = null;
  if (state.status === 'active') {
    if (activeUnit(state)?.side === 'enemy') scheduleCourt();
    else game.pause = 0.15;
  } else finishBattle();
}

function finishBattle() {
  if (game.recorded) return;
  game.recorded = true;
  const state = game.state;
  for (const unit of state.units) {
    if (unit.side !== 'ally') continue;
    const member = game.campaign.crew.find((entry) => entry.classId === unit.type);
    if (member) member.hp = unit.hp > 0 ? unit.hp : null;
  }
  recordBattle(game.campaign, state);
  game.screen = state.status === 'won' ? SCREEN_WON : SCREEN_LOST;
}

function popResults(results) {
  for (const result of results) {
    game.pops.push({ x: result.x, y: result.y, amount: result.amount, hit: result.hit && !result.heal, heal: Boolean(result.heal), life: 1 });
  }
}

function retryMap() {
  const campaign = game.campaign;
  campaign.lost = false;
  startBattle();
}

function advance() {
  switch (game.screen) {
    case SCREEN_TITLE:
      startRun();
      break;
    case SCREEN_CAMPAIGN:
    case SCREEN_CAMP:
      startBattle();
      break;
    case SCREEN_WON:
      game.screen = SCREEN_CAMPAIGN;
      break;
    case SCREEN_LOST:
      retryMap();
      break;
    default:
      break;
  }
}

function endTurn() {
  const state = game.state;
  if (!state || state.status !== 'active') return;
  const unit = activeUnit(state);
  if (!unit || unit.side !== 'ally') return;
  game.abilityId = null;
  game.aim = null;
  game.path = [];
  endUnitTurn(state);
  if (state.status !== 'active') finishBattle();
  else if (activeUnit(state)?.side === 'enemy') scheduleCourt();
}

function clickTile(tile) {
  const state = game.state;
  if (!state || state.status !== 'active') return;
  const unit = activeUnit(state);
  if (!unit || unit.side !== 'ally') return;

  if (game.abilityId) {
    game.aim = tile;
    const results = applyAbility(state, unit, game.abilityId, tile);
    if (results) {
      popResults(results);
      game.abilityId = null;
      game.aim = null;
      if (state.status !== 'active') finishBattle();
    }
    return;
  }

  const tiles = moveTiles(state, unit);
  const key = `${tile.x},${tile.y}`;
  if (tiles.has(key)) {
    const path = findPath(state.grid, unit, tile, occupied(state)) ?? [];
    const moved = applyMove(state, unit, path, tiles);
    if (moved > 0) pushLog(state, `${unit.name} moves ${moved}.`, 'info');
  }
}

function selectAbility(index) {
  const state = game.state;
  if (!state || state.status !== 'active') return;
  const unit = activeUnit(state);
  if (!unit || unit.side !== 'ally') return;
  const id = unit.abilities[index];
  if (!id) return;
  game.abilityId = game.abilityId === id ? null : id;
  game.aim = null;
}

// ---- input ----

canvas.addEventListener('click', (event) => {
  const rect = canvas.getBoundingClientRect();
  const ratio = canvas.width / rect.width;
  const px = ((event.clientX - rect.left) * ratio - renderer.view.x) / renderer.view.scale;
  const py = ((event.clientY - rect.top) * ratio - renderer.view.y) / renderer.view.scale;
  if (game.screen === SCREEN_TITLE || game.screen === SCREEN_CAMPAIGN || game.screen === SCREEN_CAMP || game.screen === SCREEN_WON || game.screen === SCREEN_LOST) {
    advance();
    return;
  }
  const tile = tileAtPoint(px, py);
  if (tile) clickTile(tile);
});

window.addEventListener('keydown', (event) => {
  if (event.key === ' ') {
    event.preventDefault();
    if (game.screen === SCREEN_BATTLE) endTurn();
    else advance();
    return;
  }
  if (event.key === 'Escape') {
    game.abilityId = null;
    game.aim = null;
    return;
  }
  if (game.screen === SCREEN_BATTLE && ['1', '2', '3', '4'].includes(event.key)) {
    selectAbility(Number(event.key) - 1);
    return;
  }
  if (game.screen === SCREEN_CAMP && game.campaign) {
    if (event.key === 'r' || event.key === 'R') {
      restCrew(game.campaign);
      return;
    }
    const index = Number(event.key) - 1;
    if (index >= 0 && index < 6) {
      const stock = RELICS.filter((relic) => !game.campaign.relics.includes(relic.id)).slice(0, 6);
      if (stock[index]) buyRelic(game.campaign, stock[index].id);
    }
  }
});

// ---- the loop ----

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.pause = Math.max(0, game.pause - dt);

  if (game.state && game.screen === SCREEN_BATTLE) {
    if (game.pause === 0) runCourt(dt);
    for (const unit of game.state.units) unit.flash = Math.max(0, unit.flash - dt);
    game.pops = game.pops.filter((pop) => {
      pop.life -= dt * 1.2;
      return pop.life > 0;
    });
    if (game.state.status !== 'active') finishBattle();
  }

  ui.activeUnit = game.state ? activeUnit(game.state) : null;
  ui.abilityId = game.abilityId;
  ui.aim = game.aim;
  ui.path = game.path;
  ui.moving = game.moving;
  ui.pops = game.pops;
  ui.campaign = game.campaign;
  renderer.draw(game.state, ui, game.screen);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
