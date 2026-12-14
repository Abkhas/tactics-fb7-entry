// Boot, screens and input: title → briefing → battle → result, map after map, until the Null
// Warden falls. Turns are discrete, so the loop only advances floating text and paints; the
// battle itself advances one action at a time in battle.js.
//
// ?shot=NAME stages a screenshot scene instead of running the loop (shots.js), paints it twice
// and sets window.__shotReady for the headless capture. ?seed=N replays a battle exactly.

import { createRenderer, SCREEN_BATTLE, SCREEN_BRIEF, SCREEN_LOST, SCREEN_TITLE, SCREEN_WON, tileAtPoint } from './render.js';
import { createHud } from './hud.js';
import { createInput } from './input.js';
import { MAPS } from './maps.js';
import { nextMapId, startBattle } from './campaign.js';
import {
  abilityTargets,
  activeUnit,
  applyAbility,
  applyMove,
  beginTurn,
  endUnitTurn,
  enemyTurn,
  moveTiles,
  occupied,
  unitAt,
} from './battle.js';
import { findPath, tileKey } from './grid.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 7;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
const hud = createHud();

const ui = { hud, activeUnit: null, abilityId: null, aim: null, hover: null, path: null, pops: [], campaignDone: false };

let state = null;
let screen = SCREEN_TITLE;
let mapId = MAPS[0].id;

function announce(message) {
  status.textContent = message;
}

function spawnPops(results) {
  for (const result of results ?? []) {
    ui.pops.push({ x: result.x, y: result.y, amount: result.amount, hit: result.hit, heal: result.heal, life: 0.9 });
  }
}

function syncUi() {
  ui.activeUnit = activeUnit(state);
  if (!ui.activeUnit) return;
  if (ui.abilityId && !ui.activeUnit.abilities.includes(ui.abilityId)) {
    ui.abilityId = null;
    ui.aim = null;
  }
}

function startMap(id) {
  state = startBattle(id, seed).battle;
  mapId = id;
  ui.abilityId = null;
  ui.aim = null;
  ui.path = null;
  ui.pops = [];
  ui.campaignDone = false;
  syncUi();
  screen = SCREEN_BRIEF;
}

/** Let the enemy units act until an ally's turn comes up (or the battle ends). */
function settle() {
  let guard = 0;
  while (state.status === 'active' && guard < 60) {
    const unit = activeUnit(state);
    if (!unit) {
      endUnitTurn(state);
      guard += 1;
      continue;
    }
    if (unit.side === 'ally') break;
    const plan = enemyTurn(state, unit);
    if (plan) {
      if (plan.move) applyMove(state, unit, plan.move.path, plan.move.tiles);
      if (plan.ability && plan.target) spawnPops(applyAbility(state, unit, plan.ability, plan.target));
    }
    if (state.status !== 'active') break;
    endUnitTurn(state);
    guard += 1;
  }
  syncUi();
  checkScreen();
}

function checkScreen() {
  if (state.status === 'won') {
    screen = SCREEN_WON;
    ui.campaignDone = nextMapId(mapId) === null;
    announce(ui.campaignDone ? 'Campaign complete. The Warden is silent.' : 'Map complete.');
  } else if (state.status === 'lost') {
    screen = SCREEN_LOST;
    announce('Squad lost.');
  }
}

function beginBattle() {
  screen = SCREEN_BATTLE;
  beginTurn(state);
  settle();
}

function endTurn() {
  if (!ui.activeUnit || ui.activeUnit.side !== 'ally') return;
  endUnitTurn(state);
  syncUi();
  settle();
}

function retry() {
  startMap(mapId);
  announce('Map restarted.');
}

function afterWin() {
  if (ui.campaignDone) {
    mapId = MAPS[0].id;
    startMap(mapId);
    screen = SCREEN_TITLE;
    return;
  }
  startMap(nextMapId(mapId));
}

function handleKey(key) {
  if (screen === SCREEN_TITLE) {
    if (key === ' ' || key === 'Enter') screen = SCREEN_BRIEF;
    return;
  }
  if (screen === SCREEN_BRIEF) {
    if (key === ' ' || key === 'Enter') beginBattle();
    return;
  }
  if (screen === SCREEN_WON) {
    if (key === ' ' || key === 'Enter') afterWin();
    return;
  }
  if (screen === SCREEN_LOST) {
    if (key === ' ' || key === 'Enter' || key === 'r') retry();
    return;
  }
  const unit = ui.activeUnit;
  if (!unit || unit.side !== 'ally') return;
  if (key === 'Escape') {
    ui.abilityId = null;
    ui.aim = null;
  } else if (key === ' ') {
    if (ui.abilityId) {
      ui.abilityId = null;
      ui.aim = null;
    } else endTurn();
  } else if (key === 'r') {
    retry();
  } else {
    const index = Number(key) - 1;
    if (index >= 0 && index < unit.abilities.length) {
      const id = unit.abilities[index];
      ui.abilityId = ui.abilityId === id ? null : id;
      ui.aim = null;
    }
  }
}

function handleClick(point) {
  if (screen === SCREEN_TITLE) {
    screen = SCREEN_BRIEF;
    return;
  }
  if (screen === SCREEN_BRIEF) {
    beginBattle();
    return;
  }
  if (screen === SCREEN_WON) {
    afterWin();
    return;
  }
  if (screen === SCREEN_LOST) {
    retry();
    return;
  }
  const tile = tileAtPoint(point.x, point.y);
  if (!tile) return;
  const unit = ui.activeUnit;
  if (!unit || unit.side !== 'ally') return;

  if (ui.abilityId) {
    const legal = abilityTargets(state, unit, ui.abilityId).some((spot) => spot.x === tile.x && spot.y === tile.y);
    if (legal) {
      spawnPops(applyAbility(state, unit, ui.abilityId, tile));
      ui.abilityId = null;
      ui.aim = null;
      endTurn();
    } else if (tile.x === unit.x && tile.y === unit.y) {
      ui.abilityId = null;
      ui.aim = null;
    }
    return;
  }

  const clicked = unitAt(state, tile.x, tile.y);
  if (clicked && clicked.side === 'enemy') {
    for (const id of unit.abilities) {
      const legal = abilityTargets(state, unit, id).some((spot) => spot.x === tile.x && spot.y === tile.y);
      if (legal) {
        ui.abilityId = id;
        ui.aim = tile;
        return;
      }
    }
    return;
  }

  const tiles = moveTiles(state, unit);
  if (tiles.has(tileKey(tile.x, tile.y))) {
    const path = findPath(state.grid, unit, tile, occupied(state)) ?? [];
    applyMove(state, unit, path, tiles);
    ui.path = null;
    syncUi();
  }
}

function handleHover(point) {
  const tile = tileAtPoint(point.x, point.y);
  ui.hover = tile;
  if (!tile) {
    ui.aim = null;
    ui.path = null;
    return;
  }
  const unit = ui.activeUnit;
  if (!unit || unit.side !== 'ally') return;
  if (ui.abilityId) {
    const legal = abilityTargets(state, unit, ui.abilityId).some((spot) => spot.x === tile.x && spot.y === tile.y);
    ui.aim = legal ? tile : null;
  } else {
    const tiles = moveTiles(state, unit);
    ui.path = tiles.has(tileKey(tile.x, tile.y)) ? findPath(state.grid, unit, tile, occupied(state)) ?? [] : null;
  }
}

function processEvents() {
  for (const event of input.take()) {
    if (event.type === 'click') handleClick(event);
    else if (event.type === 'hover') handleHover(event);
    else if (event.type === 'key') handleKey(event.key);
  }
}

const input = createInput(canvas);

if (shotName) {
  const scene = stageShot(shotName, seed);
  state = scene.battle;
  screen = scene.screen;
  ui.activeUnit = scene.unit ?? activeUnit(state);
  ui.abilityId = scene.abilityId ?? null;
  ui.aim = scene.aim ?? null;
  renderer.draw(state, ui, screen);
  window.__shotReady = true;
} else {
  startMap(MAPS[0].id);
  screen = SCREEN_TITLE;
  announce('SIGNALFALL. Press Space or click to begin.');
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    processEvents();
    for (const pop of ui.pops) pop.life -= dt;
    ui.pops = ui.pops.filter((pop) => pop.life > 0);
    for (const unit of state.units) unit.flash = Math.max(0, unit.flash - dt);
    renderer.draw(state, ui, screen);
  }
  requestAnimationFrame(frame);
}
