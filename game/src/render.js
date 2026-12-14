// Drawing only: the battle state in, pixels out. The board fills its frame on the bright
// sheet, units are drawn large (a body, a class silhouette and a side ring), and every overlay
// (move reach, ability range, the aim preview, the boss's telegraph, floating numbers) sits
// under or over the units without hiding the board: overlays are tints on the tiles, never a
// curtain over them.
//
// Layout: the 1280x720 sheet holds the HUD column on the left and the board on the right.

import { BOARD, FONT, HUD, MONO, PALETTE, STRIP, VIEW } from './config.js';
import { factionOf } from './factions.js';
import { coverAt } from './grid.js';
import { abilityTargets, moveTiles } from './battle.js';
import { ABILITY } from './abilities.js';
import { RELICS, RANKS, STAMPS, rankFor } from './ledger.js';
import { MAPS } from './maps.js';
import { campaignScore } from './campaign.js';
import { CLASSES } from './classes.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_CAMPAIGN = 'campaign';
export const SCREEN_CAMP = 'camp';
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
  w: PALETTE.shallow,
  d: PALETTE.deep,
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

  function wrapText(value, x, y, maxWidth, lineHeight, size, colour, weight = '400') {
    font(size, weight);
    const words = value.split(' ');
    let line = '';
    let lineY = y;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        text(line, x, lineY, size, colour, weight);
        line = word;
        lineY += lineHeight;
      } else line = test;
    }
    if (line) text(line, x, lineY, size, colour, weight);
  }

  // ---- terrain ----

  function drawBoard(state) {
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
    } else if (symbol === 'v' || symbol === 'w' || symbol === 'd') {
      // Water: soft waves, deeper water darker and wider.
      const deep = symbol === 'v' || symbol === 'd';
      ctx.strokeStyle = deep ? '#6fa9c2' : '#a9cfdd';
      ctx.lineWidth = deep ? 2.5 : 1.8;
      for (let wave = 0; wave < 3; wave += 1) {
        const wy = rect.y + 26 + wave * 14;
        ctx.beginPath();
        ctx.moveTo(rect.x + 12, wy);
        ctx.quadraticCurveTo(cx - 6, wy - 6, cx, wy);
        ctx.quadraticCurveTo(cx + 6, wy + 6, rect.x + rect.w - 12, wy);
        ctx.stroke();
      }
      if (symbol === 'd') {
        ctx.fillStyle = 'rgba(34, 36, 44, 0.12)';
        ctx.fillRect(rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4);
      }
    }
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
      for (const tile of tiles.values()) tintTile(tile.x, tile.y, 'rgba(14, 116, 144, 0.14)');
      if (ui.path) for (const step of ui.path) tintTile(step.x, step.y, 'rgba(14, 116, 144, 0.4)');
    }
    if (ui.abilityId) {
      for (const tile of abilityTargets(state, unit, ui.abilityId)) {
        tintTile(tile.x, tile.y, 'rgba(233, 164, 0, 0.2)');
        const rect = tileRect(tile.x, tile.y);
        ctx.strokeStyle = 'rgba(233, 164, 0, 0.9)';
        ctx.lineWidth = 2;
        ctx.strokeRect(rect.x + 4.5, rect.y + 4.5, rect.w - 9, rect.h - 9);
      }
    }
  }

  function drawAim(state, ui) {
    if (!ui.aim) return;
    const rect = tileRect(ui.aim.x, ui.aim.y);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.strokeRect(rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4);
    const ability = ui.abilityId ? ABILITY[ui.abilityId] : null;
    if (ability?.shape === 'blast') {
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
    if (ability?.shape === 'line') {
      const dx = Math.sign(ui.aim.x - (ui.activeUnit?.x ?? 0));
      const dy = Math.sign(ui.aim.y - (ui.activeUnit?.y ?? 0));
      for (let step = 1; step <= (ability.reach ?? 3); step += 1) {
        const x = (ui.activeUnit?.x ?? 0) + dx * step;
        const y = (ui.activeUnit?.y ?? 0) + dy * step;
        if (x < 0 || y < 0 || x >= BOARD.cols || y >= BOARD.rows) break;
        const line = tileRect(x, y);
        ctx.strokeStyle = 'rgba(224, 83, 43, 0.7)';
        ctx.lineWidth = 2;
        ctx.strokeRect(line.x + 10, line.y + 10, line.w - 20, line.h - 20);
      }
    }
  }

  /** The boss's telegraphed tile: a dashed ring and a crosshair, red and unmissable. */
  function drawTelegraph(state) {
    const hint = state.telegraph;
    if (!hint) return;
    const rect = tileRect(hint.x, hint.y);
    ctx.save();
    ctx.strokeStyle = PALETTE.deepCourt;
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 7]);
    ctx.strokeRect(rect.x + 8, rect.y + 8, rect.w - 16, rect.h - 16);
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(rect.x + rect.w / 2 - 14, rect.y + rect.h / 2);
    ctx.lineTo(rect.x + rect.w / 2 + 14, rect.y + rect.h / 2);
    ctx.moveTo(rect.x + rect.w / 2, rect.y + rect.h / 2 - 14);
    ctx.lineTo(rect.x + rect.w / 2, rect.y + rect.h / 2 + 14);
    ctx.stroke();
    ctx.restore();
  }

  // ---- units ----

  function drawUnit(unit, ui) {
    const rect = tileRect(unit.x, unit.y);
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    const faction = factionOf(unit.faction);
    const active = ui.activeUnit && ui.activeUnit.id === unit.id;
    const flash = unit.flash > 0;
    const colour = unit.side === 'ally' ? PALETTE.crew : faction.colour;

    // Shadow and side ring.
    ctx.fillStyle = 'rgba(34, 36, 44, 0.18)';
    ctx.beginPath();
    ctx.ellipse(cx, rect.y + rect.h - 12, 20, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(cx, cy + 2, unit.boss ? 30 : 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = colour;
    ctx.lineWidth = active ? 4 : 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy + 2, unit.boss ? 30 : 24, 0, Math.PI * 2);
    ctx.stroke();

    // Body.
    ctx.fillStyle = flash ? PALETTE.white : colour;
    ctx.beginPath();
    ctx.arc(cx, cy - 4, unit.boss ? 17 : 13, 0, Math.PI * 2);
    ctx.fill();

    // Class silhouette: a different mark on the body per archetype shape.
    ctx.fillStyle = PALETTE.white;
    ctx.strokeStyle = PALETTE.white;
    ctx.lineWidth = 3;
    const top = cy - 4;
    switch (unit.shape) {
      case 'lancer':
        ctx.beginPath();
        ctx.moveTo(cx - 6, top + 8);
        ctx.lineTo(cx + 10, top - 8);
        ctx.lineTo(cx + 3, top + 9);
        ctx.closePath();
        ctx.fill();
        break;
      case 'scout':
        ctx.beginPath();
        ctx.moveTo(cx - 7, top + 7);
        ctx.lineTo(cx, top - 8);
        ctx.lineTo(cx + 7, top + 7);
        ctx.stroke();
        break;
      case 'patch':
        ctx.fillRect(cx - 2.5, top - 8, 5, 16);
        ctx.fillRect(cx - 8, top - 2.5, 16, 5);
        break;
      case 'relay':
        ctx.beginPath();
        ctx.arc(cx, top, 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, top, 2.5, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'bulwark':
        ctx.beginPath();
        ctx.moveTo(cx - 7, top - 7);
        ctx.lineTo(cx + 7, top - 7);
        ctx.lineTo(cx + 7, top + 2);
        ctx.lineTo(cx, top + 9);
        ctx.lineTo(cx - 7, top + 2);
        ctx.closePath();
        ctx.fill();
        break;
      case 'grunt':
        ctx.fillRect(cx - 7, top - 3, 14, 6);
        break;
      case 'gunner':
        ctx.beginPath();
        ctx.moveTo(cx - 5, top - 8);
        ctx.lineTo(cx + 4, top - 2);
        ctx.lineTo(cx - 2, top + 1);
        ctx.lineTo(cx + 5, top + 8);
        ctx.stroke();
        break;
      case 'sapper':
        ctx.fillRect(cx - 7, top - 8, 10, 7);
        ctx.fillRect(cx - 3, top - 2, 4, 10);
        break;
      case 'mortar':
        ctx.beginPath();
        ctx.arc(cx, top + 4, 8, Math.PI, Math.PI * 2);
        ctx.stroke();
        break;
      case 'acolyte':
        ctx.beginPath();
        ctx.arc(cx, top, 7, 0.4, Math.PI * 1.6);
        ctx.stroke();
        break;
      case 'brute':
        ctx.fillRect(cx - 7, top - 6, 14, 12);
        break;
      case 'seer':
        ctx.beginPath();
        ctx.moveTo(cx, top - 8);
        ctx.lineTo(cx + 8, top + 6);
        ctx.lineTo(cx - 8, top + 6);
        ctx.closePath();
        ctx.stroke();
        break;
      case 'echo':
        for (let dot = 0; dot < 3; dot += 1) {
          ctx.beginPath();
          ctx.arc(cx - 6 + dot * 6, top + (dot % 2 === 0 ? -4 : 4), 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      case 'boss':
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
    const pip = (colour) => {
      ctx.fillStyle = colour;
      ctx.fillRect(pipX, barY - 8, 6, 6);
      pipX += 9;
    };
    if (unit.guard) pip(PALETTE.crew);
    if (unit.pinned) pip(PALETTE.bad);
    if (unit.hitBonus) pip(PALETTE.gold);
    if (unit.marked) pip(PALETTE.court);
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
      ctx.fillStyle = unit.side === 'ally' ? PALETTE.crew : faction.colour;
      ctx.beginPath();
      ctx.arc(x + 12, STRIP.y + 18, 6, 0, Math.PI * 2);
      ctx.fill();
      const label = unit.name.split(' ').slice(-1)[0];
      text(label.slice(0, Math.max(3, Math.floor((chip - 22) / 6))), x + 22, STRIP.y + 22, 9.5, current ? PALETTE.white : PALETTE.ink, '600');
      text(`${unit.hp}`, x + 12, STRIP.y + 40, 10, current ? PALETTE.white : PALETTE.inkSoft, '700', MONO);
    }
  }

  // ---- screens ----

  function drawTitle(ui) {
    ctx.fillStyle = PALETTE.sheet;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // A decorative tide behind the title.
    for (let y = 0; y < 8; y += 1) {
      for (let x = 0; x < 16; x += 1) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#f1ead9' : '#ece4d1';
        ctx.fillRect(x * 80, y * 90, 80, 90);
      }
    }
    ctx.fillStyle = 'rgba(169, 211, 228, 0.35)';
    for (let band = 0; band < 3; band += 1) {
      ctx.beginPath();
      ctx.moveTo(0, 560 + band * 26);
      for (let x = 0; x <= VIEW.width; x += 40) {
        ctx.quadraticCurveTo(x + 20, 552 + band * 26, x + 40, 560 + band * 26);
      }
      ctx.lineTo(VIEW.width, 720);
      ctx.lineTo(0, 720);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(80, 96, 8, 96);
    text('TIDELEDGER', 112, 168, 72, PALETTE.ink, '800');
    text('TURN-BASED TACTICS · THE DROWNED COAST', 114, 210, 17, PALETTE.crew, '700', MONO);
    text('The tide rewrites the map every round. Priced orders decide the flank.', 114, 262, 19, PALETTE.inkSoft);
    text('85% is the lethal line: a hit there restores morale, a miss costs double.', 114, 290, 15, PALETTE.inkSoft);
    const cards = [
      { title: 'TIDE', body: 'Every round floods the flats by the map\'s flood lines. Shallow water costs 2 move; deep water stops all.' },
      { title: 'ORDERS', body: 'Each order is priced in command points. Three in hand, all in the book: 56 across 14 classes.' },
      { title: 'MORALE', body: 'Hits and kills break the other side\'s morale. A side at zero routs. Combos add damage.' },
    ];
    cards.forEach((card, index) => {
      const x = 114 + index * 356;
      ctx.fillStyle = PALETTE.panel;
      ctx.fillRect(x, 340, 330, 132);
      ctx.strokeStyle = PALETTE.line;
      ctx.strokeRect(x + 0.5, 340.5, 329, 131);
      text(card.title, x + 18, 370, 14, PALETTE.crew, '800', MONO);
      wrapText(card.body, x + 18, 398, 294, 17, 13, PALETTE.inkSoft);
    });
    text('14 classes · 56 skills · 36 tide cards · 28 relics · 28 foes · 10 bosses', 114, 524, 14, PALETTE.ink, '600', MONO);
    text('24 maps · 18 camp events · 24 ledger stamps · 20 ranks', 114, 546, 14, PALETTE.ink, '600', MONO);
    text('Press Space or click to begin the run', 114, 600, 20, PALETTE.gold, '700');
    text('24 maps · 10 bosses · one ledger · the Tidelord waits at the end', 114, 630, 13, PALETTE.inkSoft);
  }

  /** The campaign's map list: 24 rows, cleared ones stamped, the current one marked. */
  function drawCampaign(ui) {
    ctx.fillStyle = PALETTE.sheet;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const campaign = ui.campaign;
    text('THE LONG RUN', 64, 68, 30, PALETTE.ink, '800');
    text('24 maps · 10 bosses · clear the flats and the ledger turns', 64, 92, 13, PALETTE.inkSoft);
    const cols = 3;
    const rowH = 26;
    MAPS.forEach((map, index) => {
      const col = index % cols;
      const row = Math.floor(index / cols);
      const x = 64 + col * 396;
      const y = 126 + row * rowH;
      const cleared = campaign?.cleared?.includes(map.id);
      const current = campaign && index === campaign.mapIndex;
      if (current) {
        ctx.fillStyle = PALETTE.crewSoft;
        ctx.fillRect(x - 8, y - 17, 376, rowH - 2);
      }
      text(String(index + 1).padStart(2, '0'), x, y, 11, current ? PALETTE.crew : PALETTE.inkSoft, '700', MONO);
      text(map.name, x + 30, y, 12.5, cleared ? PALETTE.inkSoft : PALETTE.ink, cleared ? '400' : current ? '700' : '500');
      if (map.boss) text('BOSS', x + 330, y, 9, PALETTE.deepCourt, '700', MONO);
      if (cleared) text('✓', x + 358, y, 12, PALETTE.good, '700');
    });
    const score = campaign ? campaignScore(campaign) : 0;
    const rank = rankFor(score);
    const rung = RANKS.findIndex((entry) => entry.name === rank.name);
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(64, 360, VIEW.width - 128, 64);
    ctx.strokeStyle = PALETTE.line;
    ctx.strokeRect(64.5, 360.5, VIEW.width - 129, 63);
    text(`RANK ${rung + 1}/${RANKS.length} · ${rank.name}`, 80, 386, 15, PALETTE.gold, '700', MONO);
    text(`SCORE ${score} · STAMPS ${campaign ? campaign.ledger.length : 0}/${STAMPS.length}`, 80, 408, 12, PALETTE.inkSoft, '600', MONO);
    text('Press Space to march on', VIEW.width - 80, 396, 15, PALETTE.gold, '700', FONT, 'right');
  }

  function drawCamp(ui) {
    ctx.fillStyle = PALETTE.sheet;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const campaign = ui.campaign;
    text('CAMP', 64, 68, 30, PALETTE.ink, '800');
    if (!campaign) return;
    text(`Salvage ${campaign.salvage} · Relics ${campaign.relics.length} · Rank ${rankFor(campaignScore(campaign)).name}`, 64, 92, 13, PALETTE.inkSoft);
    if (campaign.campEvent) {
      text(campaign.campEvent.name, 64, 136, 20, PALETTE.ink, '700');
      wrapText(campaign.campEvent.text, 64, 160, 620, 18, 14, PALETTE.inkSoft);
    }
    text('THE CREW', 760, 136, 12, PALETTE.inkSoft, '700', MONO);
    campaign.crew.forEach((member, index) => {
      const cls = CLASSES.find((entry) => entry.id === member.classId);
      if (!cls) return;
      const y = 162 + index * 26;
      const hp = member.hp === null ? cls.hp : member.hp;
      text(cls.name, 760, y, 13, PALETTE.ink, '600');
      text(`${cls.role} · ${hp}/${cls.hp} HP`, 1000, y, 11, PALETTE.inkSoft, '500', MONO, 'right');
    });
    text('RELICS FOR SALE', 64, 214, 12, PALETTE.inkSoft, '700', MONO);
    const stock = RELICS.filter((relic) => !campaign.relics.includes(relic.id)).slice(0, 6);
    stock.forEach((relic, index) => {
      const y = 240 + index * 34;
      ctx.fillStyle = PALETTE.panel;
      ctx.fillRect(64, y, 620, 30);
      ctx.strokeStyle = PALETTE.line;
      ctx.strokeRect(64.5, y + 0.5, 619, 29);
      text(relic.name, 76, y + 19, 13, PALETTE.ink, '600');
      text(relic.text, 240, y + 19, 11, PALETTE.inkSoft);
      text(`${relic.cost} salvage`, 672 - 12, y + 19, 11, campaign.salvage >= relic.cost ? PALETTE.gold : PALETTE.inkSoft, '700', MONO, 'right');
    });
    text('Press 1-6 to buy · R to rest (2 salvage) · Space to march on', 64, 640, 15, PALETTE.gold, '700');
    text('The crew heals fully when the camp event is a rest; wounds otherwise carry into the next map.', 64, 664, 11, PALETTE.inkSoft);
  }

  function drawPanels(state, ui, screen) {
    if (screen === SCREEN_BATTLE) return;
    ctx.fillStyle = 'rgba(34, 36, 44, 0.35)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const w = screen === SCREEN_WON ? 760 : 620;
    const h = screen === SCREEN_WON ? 400 : 280;
    const x = (VIEW.width - w) / 2;
    const y = (VIEW.height - h) / 2;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    if (screen === SCREEN_WON) {
      text('FIELD HELD', x + 32, y + 56, 34, PALETTE.good, '800');
      text(`${state.map.name} is cleared. The ledger turns.`, x + 32, y + 84, 15, PALETTE.inkSoft);
      const campaign = ui.campaign;
      const stamps = campaign ? campaign.ledger.map((id) => STAMPS.find((stamp) => stamp.id === id)).filter(Boolean) : [];
      text(`STAMPS ${stamps.length}`, x + 32, y + 122, 13, PALETTE.ink, '700', MONO);
      stamps.slice(-6).forEach((stamp, index) => {
        const col = index % 2;
        const row = Math.floor(index / 2);
        const sx = x + 32 + col * 350;
        const sy = y + 150 + row * 42;
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 2;
        ctx.strokeRect(sx, sy - 14, 330, 32);
        text(stamp.name, sx + 10, sy + 6, 12, PALETTE.ink, '700');
        text(stamp.text, sx + 10, sy + 18, 9, PALETTE.inkSoft);
      });
      const score = campaign ? campaignScore(campaign) : 0;
      const rank = rankFor(score);
      const rung = RANKS.findIndex((entry) => entry.name === rank.name);
      const next = RANKS[rung + 1];
      // The run's figures, and how far the score reaches to the next rung.
      const stats = campaign
        ? `Kills ${campaign.stats.kills} · Best combo ${campaign.stats.bestCombo} · Lethal hits ${campaign.stats.lethalHits} · Salvage ${campaign.salvage}`
        : '';
      text(stats, x + 32, y + 258, 12, PALETTE.ink, '600', MONO);
      const span = next ? next.at - rank.at : 1;
      const into = next ? Math.min(1, (score - rank.at) / span) : 1;
      ctx.fillStyle = PALETTE.line;
      ctx.fillRect(x + 32, y + 276, w - 64, 8);
      ctx.fillStyle = PALETTE.gold;
      ctx.fillRect(x + 32, y + 276, (w - 64) * into, 8);
      text(next ? `${next.name} at ${next.at}` : 'The last rung', x + w - 32, y + 298, 10, PALETTE.inkSoft, '600', MONO, 'right');
      text(`RANK ${rung + 1}/${RANKS.length} · ${rank.name} · SCORE ${score}`, x + 32, y + h - 62, 14, PALETTE.gold, '700', MONO);
      text('Press Space or click to march on', x + 32, y + h - 28, 16, PALETTE.gold, '700');
    } else if (screen === SCREEN_LOST) {
      text('THE TIDE TAKES IT', x + 32, y + 64, 32, PALETTE.bad, '800');
      text('The crew is routed. The court holds the flats.', x + 32, y + 96, 15, PALETTE.inkSoft);
      text('Press Space or click to retry this map', x + 32, y + 228, 17, PALETTE.gold, '700');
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
    if (screen === SCREEN_CAMPAIGN) {
      drawCampaign(ui);
      return;
    }
    if (screen === SCREEN_CAMP) {
      drawCamp(ui);
      return;
    }
    ctx.fillStyle = PALETTE.sheet;
    ctx.fillRect(HUD.width, 0, VIEW.width - HUD.width, VIEW.height);
    drawStrip(state, ui);
    drawBoard(state);
    drawReach(state, ui);
    drawAim(state, ui);
    drawTelegraph(state);
    for (const unit of state.units) if (unit.hp > 0) drawUnit(unit, ui);
    drawFx(ui);
    ui.hud.draw(ctx, state, ui);
    drawPanels(state, ui, screen);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, resize, view };
}
