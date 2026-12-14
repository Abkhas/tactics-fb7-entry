// Drawing only: the battle state in, pixels out. The board fills its frame on the bright
// sheet, units are drawn large (a body, a class silhouette and a side ring), and every overlay
// (move reach, ability range, the aim preview, floating numbers) sits under or over the units
// without hiding the board: overlays are tints on the tiles, never a curtain over them.
//
// Layout: the 1280x720 sheet holds the HUD column on the left and the board on the right.

import { BOARD, FONT, HUD, MONO, PALETTE, STRIP, VIEW } from './config.js';
import { factionOf } from './factions.js';
import { coverAt, terrainAt } from './grid.js';
import { abilityTargets, moveTiles } from './battle.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_BRIEF = 'brief';
export const SCREEN_BATTLE = 'battle';
export const SCREEN_WON = 'won';
export const SCREEN_LOST = 'lost';

const FLOORS = {
  '.': PALETTE.plain,
  c: '#e2efdd',
  x: '#f0e6d2',
  r: PALETTE.ridge,
  h: PALETTE.hazard,
  v: PALETTE.void,
};

export function tileRect(x, y) {
  return { x: BOARD.x + x * BOARD.tile, y: BOARD.y + y * BOARD.tile, w: BOARD.tile, h: BOARD.tile };
}

export function tileAtPoint(px, py) {
  const x = Math.floor((px - BOARD.x) / BOARD.tile);
  const y = Math.floor((py - BOARD.y) / BOARD.tile);
  if (x < 0 || y < 0 || x >= BOARD.cols || y >= BOARD.rows) return null;
  return { x, y };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / VIEW.width, height / VIEW.height);
    view.x = (width - VIEW.width * view.scale) / 2;
    view.y = (height - VIEW.height * view.scale) / 2;
  }

  function font(size, weight = '400', family = FONT) {
    const key = `${weight} ${size} ${family}`;
    if (!fonts.has(key)) fonts.set(key, `${weight} ${size}px ${family}`);
    ctx.font = fonts.get(key);
  }

  function text(value, x, y, size, colour, weight = '400', family = FONT, align = 'left') {
    font(size, weight, family);
    ctx.fillStyle = colour;
    ctx.textAlign = align;
    ctx.fillText(value, x, y);
  }

  function roundedRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // ---- terrain ----

  function drawBoard(state) {
    // The board frame: a thick ink border and a shadow, so the board reads as a table.
    const frameX = BOARD.x - 8;
    const frameY = BOARD.y - 8;
    const frameW = BOARD.cols * BOARD.tile + 16;
    const frameH = BOARD.rows * BOARD.tile + 16;
    ctx.fillStyle = PALETTE.shadow;
    ctx.fillRect(frameX + 6, frameY + 8, frameW, frameH);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(frameX, frameY, frameW, frameH);

    for (let y = 0; y < state.grid.height; y += 1) {
      for (let x = 0; x < state.grid.cols; x += 1) {
        const rect = tileRect(x, y);
        const symbol = state.grid.rows[y][x];
        ctx.fillStyle = FLOORS[symbol] ?? PALETTE.plain;
        ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
        ctx.strokeStyle = PALETTE.grid;
        ctx.lineWidth = 1;
        ctx.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.w - 1, rect.h - 1);
        drawTerrainMark(symbol, rect, state, x, y);
      }
    }
  }

  function drawTerrainMark(symbol, rect, state, x, y) {
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    if (symbol === 'c') {
      // Cover: a low block wall along the bottom of the tile.
      ctx.fillStyle = '#9dbb93';
      ctx.fillRect(rect.x + 12, rect.y + rect.h - 24, rect.w - 24, 12);
      ctx.fillStyle = '#7ea174';
      ctx.fillRect(rect.x + 18, rect.y + rect.h - 30, 16, 6);
      ctx.fillRect(rect.x + 42, rect.y + rect.h - 30, 16, 6);
    } else if (symbol === 'r') {
      ctx.fillStyle = '#c9a96b';
      ctx.beginPath();
      ctx.moveTo(rect.x + 8, rect.y + rect.h - 14);
      ctx.lineTo(rect.x + 26, rect.y + 16);
      ctx.lineTo(rect.x + 42, rect.y + rect.h - 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#b59352';
      ctx.beginPath();
      ctx.moveTo(rect.x + 34, rect.y + rect.h - 14);
      ctx.lineTo(rect.x + 52, rect.y + 24);
      ctx.lineTo(rect.x + rect.w - 8, rect.y + rect.h - 14);
      ctx.closePath();
      ctx.fill();
    } else if (symbol === 'x') {
      ctx.strokeStyle = '#c2a77a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(rect.x + 18, rect.y + rect.h - 18);
      ctx.lineTo(rect.x + 30, rect.y + 22);
      ctx.moveTo(rect.x + 44, rect.y + rect.h - 18);
      ctx.lineTo(rect.x + 34, rect.y + 30);
      ctx.stroke();
    } else if (symbol === 'h') {
      ctx.fillStyle = '#e2725a';
      ctx.beginPath();
      ctx.moveTo(cx, rect.y + 16);
      ctx.quadraticCurveTo(cx + 18, cy, cx, rect.y + rect.h - 18);
      ctx.quadraticCurveTo(cx - 18, cy, cx, rect.y + 16);
      ctx.fill();
    } else if (symbol === 'v') {
      // Void: a pale well of static.
      ctx.strokeStyle = '#9cc0cd';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 16, 0, Math.PI * 2);
      ctx.stroke();
      for (let ring = 1; ring < 3; ring += 1) {
        ctx.beginPath();
        ctx.arc(cx, cy, 6 + ring * 8, ring, ring + Math.PI * 1.2);
        ctx.stroke();
      }
    }
    // Cover pips on any tile with cover: one dot per 15%.
    const cover = coverAt(state.grid, x, y);
    if (cover > 0) {
      for (let pip = 0; pip < cover / 15; pip += 1) {
        ctx.fillStyle = '#6f9a63';
        ctx.beginPath();
        ctx.arc(rect.x + 10 + pip * 9, rect.y + 10, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // ---- overlays ----

  function tintTile(x, y, colour, inset = 3) {
    const rect = tileRect(x, y);
    ctx.fillStyle = colour;
    ctx.fillRect(rect.x + inset, rect.y + inset, rect.w - inset * 2, rect.h - inset * 2);
  }

  function drawReach(state, ui) {
    const unit = ui.activeUnit;
    if (!unit || unit.side !== 'ally') return;
    if (!ui.abilityId || ui.moving) {
      const tiles = moveTiles(state, unit);
      for (const tile of tiles.values()) tintTile(tile.x, tile.y, 'rgba(31, 111, 235, 0.16)');
      if (ui.path) for (const step of ui.path) tintTile(step.x, step.y, 'rgba(31, 111, 235, 0.42)');
    }
    if (ui.abilityId) {
      const targets = abilityTargets(state, unit, ui.abilityId);
      for (const tile of targets) {
        tintTile(tile.x, tile.y, 'rgba(233, 164, 0, 0.22)');
        const rect = tileRect(tile.x, tile.y);
        ctx.strokeStyle = 'rgba(233, 164, 0, 0.9)';
        ctx.lineWidth = 2;
        ctx.strokeRect(rect.x + 4.5, rect.y + 4.5, rect.w - 9, rect.h - 9);
      }
    }
  }

  function drawAim(state, ui) {
    if (!ui.aim || !ui.abilityId) return;
    const rect = tileRect(ui.aim.x, ui.aim.y);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.strokeRect(rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4);
    if (ui.abilityId === 'mortar') {
      // Blast preview: the 9 tiles the mortar would hit.
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          const x = ui.aim.x + dx;
          const y = ui.aim.y + dy;
          if (x < 0 || y < 0 || x >= BOARD.cols || y >= BOARD.rows) continue;
          const blast = tileRect(x, y);
          ctx.strokeStyle = 'rgba(224, 83, 43, 0.8)';
          ctx.lineWidth = 2;
          ctx.strokeRect(blast.x + 6, blast.y + 6, blast.w - 12, blast.h - 12);
        }
      }
    }
  }

  // ---- units ----

  function drawUnit(unit, ui) {
    const rect = tileRect(unit.x, unit.y);
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    const faction = factionOf(unit.faction);
    const active = ui.activeUnit && ui.activeUnit.id === unit.id;
    const flash = unit.flash > 0;

    // Shadow and side ring.
    ctx.fillStyle = 'rgba(34, 36, 44, 0.18)';
    ctx.beginPath();
    ctx.ellipse(cx, rect.y + rect.h - 12, 20, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = unit.side === 'ally' ? PALETTE.ally : faction.colour;
    ctx.beginPath();
    ctx.arc(cx, cy + 2, unit.boss ? 30 : 24, 0, Math.PI * 2);
    ctx.globalAlpha = 0.18;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = unit.side === 'ally' ? PALETTE.ally : faction.colour;
    ctx.lineWidth = active ? 4 : 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy + 2, unit.boss ? 30 : 24, 0, Math.PI * 2);
    ctx.stroke();

    // Body.
    ctx.fillStyle = flash ? PALETTE.white : unit.side === 'ally' ? PALETTE.ally : faction.colour;
    ctx.beginPath();
    ctx.arc(cx, cy - 4, unit.boss ? 17 : 13, 0, Math.PI * 2);
    ctx.fill();

    // Class silhouette: a different mark on the body per archetype shape.
    ctx.fillStyle = PALETTE.white;
    ctx.strokeStyle = PALETTE.white;
    ctx.lineWidth = 3;
    const top = cy - 4;
    switch (unit.shape) {
      case 'lancer': // a forward blade
        ctx.beginPath();
        ctx.moveTo(cx - 6, top + 8);
        ctx.lineTo(cx + 10, top - 8);
        ctx.lineTo(cx + 3, top + 9);
        ctx.closePath();
        ctx.fill();
        break;
      case 'scout': // a chevron
        ctx.beginPath();
        ctx.moveTo(cx - 7, top + 7);
        ctx.lineTo(cx, top - 8);
        ctx.lineTo(cx + 7, top + 7);
        ctx.stroke();
        break;
      case 'patch': { // a cross
        ctx.fillRect(cx - 2.5, top - 8, 5, 16);
        ctx.fillRect(cx - 8, top - 2.5, 16, 5);
        break;
      }
      case 'relay': { // a ring with a core
        ctx.beginPath();
        ctx.arc(cx, top, 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, top, 2.5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'bulwark': { // a shield
        ctx.beginPath();
        ctx.moveTo(cx - 7, top - 7);
        ctx.lineTo(cx + 7, top - 7);
        ctx.lineTo(cx + 7, top + 2);
        ctx.lineTo(cx, top + 9);
        ctx.lineTo(cx - 7, top + 2);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'grunt': // a bar
        ctx.fillRect(cx - 7, top - 3, 14, 6);
        break;
      case 'gunner': // a bolt
        ctx.beginPath();
        ctx.moveTo(cx - 5, top - 8);
        ctx.lineTo(cx + 4, top - 2);
        ctx.lineTo(cx - 2, top + 1);
        ctx.lineTo(cx + 5, top + 8);
        ctx.stroke();
        break;
      case 'sapper': { // a hammer head
        ctx.fillRect(cx - 7, top - 8, 10, 7);
        ctx.fillRect(cx - 3, top - 2, 4, 10);
        break;
      }
      case 'mortar': { // an arc
        ctx.beginPath();
        ctx.arc(cx, top + 4, 8, Math.PI, Math.PI * 2);
        ctx.stroke();
        break;
      }
      case 'acolyte': { // a crescent
        ctx.beginPath();
        ctx.arc(cx, top, 7, 0.4, Math.PI * 1.6);
        ctx.stroke();
        break;
      }
      case 'brute': { // a square fist
        ctx.fillRect(cx - 7, top - 6, 14, 12);
        break;
      }
      case 'seer': { // a triangle eye
        ctx.beginPath();
        ctx.moveTo(cx, top - 8);
        ctx.lineTo(cx + 8, top + 6);
        ctx.lineTo(cx - 8, top + 6);
        ctx.closePath();
        ctx.stroke();
        break;
      }
      case 'echo': { // a dotted ghost
        for (let dot = 0; dot < 3; dot += 1) {
          ctx.beginPath();
          ctx.arc(cx - 6 + dot * 6, top + (dot % 2 === 0 ? -4 : 4), 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'boss': { // a crown of eyes
        ctx.beginPath();
        ctx.arc(cx, top, 6, 0, Math.PI * 2);
        ctx.stroke();
        for (let eye = 0; eye < 4; eye += 1) {
          const angle = (eye / 4) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(cx + Math.cos(angle) * 10, top + Math.sin(angle) * 10, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      default:
        ctx.fillRect(cx - 5, top - 5, 10, 10);
    }

    // HP bar under the unit, then the status pips.
    const barW = 36;
    const barX = cx - barW / 2;
    const barY = rect.y + rect.h - 26;
    ctx.fillStyle = 'rgba(34, 36, 44, 0.15)';
    ctx.fillRect(barX, barY, barW, 5);
    ctx.fillStyle = unit.side === 'ally' ? PALETTE.good : PALETTE.bad;
    ctx.fillRect(barX, barY, barW * Math.max(0, unit.hp / unit.maxHp), 5);
    let pipX = barX;
    if (unit.guard) {
      ctx.fillStyle = PALETTE.ally;
      ctx.fillRect(pipX, barY - 8, 6, 6);
      pipX += 9;
    }
    if (unit.pinned) {
      ctx.fillStyle = PALETTE.bad;
      ctx.fillRect(pipX, barY - 8, 6, 6);
      pipX += 9;
    }
    if (unit.hitBonus) {
      ctx.fillStyle = PALETTE.gold;
      ctx.fillRect(pipX, barY - 8, 6, 6);
    }
    if (active) {
      ctx.fillStyle = PALETTE.ink;
      ctx.beginPath();
      ctx.moveTo(cx - 6, rect.y + 4);
      ctx.lineTo(cx + 6, rect.y + 4);
      ctx.lineTo(cx, rect.y + 12);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawFx(ui) {
    for (const pop of ui.pops) {
      const rect = tileRect(pop.x, pop.y);
      const life = Math.max(0, pop.life);
      ctx.globalAlpha = Math.min(1, life * 2);
      const colour = pop.heal ? PALETTE.good : pop.hit ? PALETTE.bad : PALETTE.inkSoft;
      const label = pop.heal ? `+${pop.amount}` : pop.hit ? `-${pop.amount}` : 'MISS';
      text(label, rect.x + rect.w / 2, rect.y + 26 - (1 - life) * 18, 16, colour, '800', MONO, 'center');
      ctx.globalAlpha = 1;
    }
  }

  // ---- initiative strip ----

  function drawStrip(state, ui) {
    const visible = state.order.length;
    const chip = Math.min(STRIP.chip, Math.floor((BOARD.cols * BOARD.tile - (visible - 1) * STRIP.gap) / Math.max(1, visible)));
    for (let index = 0; index < visible; index += 1) {
      const unit = state.units.find((other) => other.id === state.order[index]);
      if (!unit) continue;
      const x = STRIP.x + index * (chip + STRIP.gap);
      const current = ui.activeUnit && ui.activeUnit.id === unit.id;
      ctx.fillStyle = current ? PALETTE.ink : PALETTE.panel;
      roundedRect(x, STRIP.y, chip, STRIP.height, 6);
      ctx.fill();
      ctx.strokeStyle = current ? PALETTE.ink : PALETTE.line;
      ctx.stroke();
      const faction = factionOf(unit.faction);
      ctx.fillStyle = unit.side === 'ally' ? PALETTE.ally : faction.colour;
      ctx.beginPath();
      ctx.arc(x + 14, STRIP.y + 18, 6, 0, Math.PI * 2);
      ctx.fill();
      const label = unit.name.split(' ').slice(-1)[0];
      text(label.slice(0, Math.floor((chip - 26) / 6)), x + 26, STRIP.y + 22, 10, current ? PALETTE.white : PALETTE.ink, '600');
      text(`${unit.hp}`, x + 14, STRIP.y + 40, 10, current ? PALETTE.white : PALETTE.inkSoft, '700', MONO);
    }
  }

  // ---- screens ----

  function drawTitle(ui) {
    ctx.fillStyle = PALETTE.sheet;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // A decorative board behind the title.
    for (let y = 0; y < 8; y += 1) {
      for (let x = 0; x < 16; x += 1) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#f1ead9' : '#ece4d1';
        ctx.fillRect(x * 80, y * 90, 80, 90);
      }
    }
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(80, 96, 8, 96);
    text('SIGNALFALL', 112, 168, 76, PALETTE.ink, '800');
    text('FB8', 114, 214, 36, PALETTE.ally, '800', MONO);
    text('A turn-based tactics campaign on a bright signal sheet.', 114, 268, 20, PALETTE.inkSoft);
    text('Three maps. Initiative order. Priced orders. One tower, one Warden.', 114, 300, 16, PALETTE.inkSoft);
    const cards = [
      { title: 'MOVE', body: 'Click a tinted tile to walk there. Terrain costs move points; ridges cost 2.' },
      { title: 'ORDERS', body: 'Pick an order, then a target. Each order costs command points (CP).' },
      { title: 'HIT', body: 'The breakdown shows base, cover, flanking and status. 90% is marked.' },
    ];
    cards.forEach((card, index) => {
      const x = 114 + index * 356;
      ctx.fillStyle = PALETTE.panel;
      ctx.fillRect(x, 356, 330, 122);
      ctx.strokeStyle = PALETTE.line;
      ctx.strokeRect(x + 0.5, 356.5, 329, 121);
      text(card.title, x + 18, 386, 14, PALETTE.ally, '800', MONO);
      wrapText(card.body, x + 18, 414, 294, 16, 13, PALETTE.inkSoft);
    });
    text('Press Space or click to begin', 114, 540, 22, PALETTE.gold, '700');
    text('Keys: click to move and aim · 1-4 orders · Space end turn · Esc back', 114, 576, 13, PALETTE.inkSoft);
  }

  function wrapText(value, x, y, maxWidth, lineHeight, size, colour) {
    font(size);
    const words = value.split(' ');
    let line = '';
    let lineY = y;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        text(line, x, lineY, size, colour);
        line = word;
        lineY += lineHeight;
      } else line = test;
    }
    if (line) text(line, x, lineY, size, colour);
  }

  function drawPanels(state, ui, screen) {
    if (screen === SCREEN_BATTLE) return;
    ctx.fillStyle = 'rgba(34, 36, 44, 0.35)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const w = 620;
    const h = 300;
    const x = (VIEW.width - w) / 2;
    const y = (VIEW.height - h) / 2;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    if (screen === SCREEN_BRIEF) {
      text(state.map.name, x + 32, y + 56, 30, PALETTE.ink, '800');
      text(state.map.subtitle, x + 32, y + 84, 14, PALETTE.inkSoft);
      text(`Objective: ${state.map.objective}`, x + 32, y + 124, 15, PALETTE.ink);
      const allies = state.units.filter((unit) => unit.side === 'ally').length;
      const enemies = state.units.filter((unit) => unit.side === 'enemy').length;
      text(`Squad ${allies} · Enemy force ${enemies}`, x + 32, y + 152, 14, PALETTE.inkSoft);
      text(`Orders point: ${state.cp}`, x + 32, y + 180, 14, PALETTE.inkSoft);
      text('Press Space or click to deploy', x + 32, y + 248, 18, PALETTE.gold, '700');
    } else if (screen === SCREEN_WON) {
      text('FIELD CLEAR', x + 32, y + 64, 34, PALETTE.good, '800');
      text(`${state.map.name} is held.`, x + 32, y + 96, 16, PALETTE.inkSoft);
      text(state.round === 1 ? 'One round.' : `${state.round} rounds.`, x + 32, y + 124, 14, PALETTE.inkSoft);
      text('Press Space or click for the next map', x + 32, y + 248, 18, PALETTE.gold, '700');
    } else if (screen === SCREEN_LOST) {
      text('SIGNAL LOST', x + 32, y + 64, 34, PALETTE.bad, '800');
      text('The squad is down. The tower keeps its warden.', x + 32, y + 96, 16, PALETTE.inkSoft);
      text('Press Space or click to retry this map', x + 32, y + 248, 18, PALETTE.gold, '700');
    }
  }

  /** Paint one frame. `ui` holds the active unit, aim, overlays and pops from main.js. */
  function draw(state, ui, screen) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    ctx.fillStyle = PALETTE.sheet;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    if (screen === SCREEN_TITLE) {
      drawTitle(ui);
      return;
    }
    ctx.fillStyle = PALETTE.sheet;
    ctx.fillRect(HUD.width, 0, VIEW.width - HUD.width, VIEW.height);
    drawStrip(state, ui);
    drawBoard(state);
    drawReach(state, ui);
    drawAim(state, ui);
    for (const unit of state.units) if (unit.hp > 0) drawUnit(unit, ui);
    drawFx(ui);
    ui.hud.draw(ctx, state, ui);
    drawPanels(state, ui, screen);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, resize };
}
