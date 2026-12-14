// The left column, painted on the sheet: the map header, the squad card of the active unit,
// the priced orders (each ability with its CP cost), the HIT breakdown for the aimed shot,
// and the boss footer on the final map. Plain rectangles and text; the HIT 90% bar shows the
// breakdown as one bar with a tick at the rolled total.

import { FONT, HUD, MONO, PALETTE } from './config.js';
import { ABILITY } from './abilities.js';
import { factionOf } from './factions.js';
import { bossPhase, BOSS } from './boss.js';
import { hitBreakdown } from './combat.js';
import { unitAt } from './battle.js';

export function createHud() {
  const fonts = new Map();
  function font(ctx, size, weight = '400', family = FONT) {
    const key = `${weight} ${size} ${family}`;
    if (!fonts.has(key)) fonts.set(key, `${weight} ${size}px ${family}`);
    ctx.font = fonts.get(key);
  }
  function text(ctx, value, x, y, size, colour, weight = '400', family = FONT, align = 'left') {
    font(ctx, size, weight, family);
    ctx.fillStyle = colour;
    ctx.textAlign = align;
    ctx.fillText(value, x, y);
  }
  function panel(ctx, x, y, w, h, fill = PALETTE.panel) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = PALETTE.line;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }
  function bar(ctx, x, y, w, h, fraction, colour, track = PALETTE.line) {
    ctx.fillStyle = track;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = colour;
    ctx.fillRect(x, y, Math.max(0, Math.min(1, fraction)) * w, h);
  }

  /** Shorten `value` with an ellipsis until it fits `maxW` pixels at `size`. */
  function fitText(ctx, value, maxW, size) {
    font(ctx, size);
    if (ctx.measureText(value).width <= maxW) return value;
    let cut = value;
    while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxW) cut = cut.slice(0, -1);
    return `${cut.trimEnd()}…`;
  }

  /** Break `value` into lines that fit `maxW` pixels at `size`. */
  function wrapText(ctx, value, maxW, size) {
    font(ctx, size);
    const lines = [];
    let line = '';
    for (const word of value.split(' ')) {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > maxW) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    if (line) lines.push(line);
    return lines;
  }

  /** Draw the whole column for `state` and the UI's current aim (`ui`). */
  function draw(ctx, state, ui) {
    const x = HUD.pad;
    const w = HUD.width - HUD.pad * 2;
    let y = 16;

    // ---- map header ----
    text(ctx, state.map.name.toUpperCase(), x, y + 14, 16, PALETTE.ink, '700');
    text(ctx, `ROUND ${state.round}`, x + w, y + 14, 14, PALETTE.inkSoft, '600', FONT, 'right');
    y += 26;
    text(ctx, state.map.subtitle, x, y + 12, 12, PALETTE.inkSoft);
    y += 30;

    const unit = ui.activeUnit;
    if (!unit) return;

    // ---- squad card ----
    const cardH = 92;
    panel(ctx, x, y, w, cardH);
    const faction = factionOf(unit.faction);
    ctx.fillStyle = faction.colour;
    ctx.fillRect(x, y, 5, cardH);
    text(ctx, unit.name, x + 14, y + 22, 17, PALETTE.ink, '700');
    text(ctx, `${unit.role} · ${faction.name}`, x + 14, y + 40, 11, PALETTE.inkSoft);
    text(ctx, `HP ${unit.hp}/${unit.maxHp}`, x + w - 12, y + 22, 13, unit.hp / unit.maxHp < 0.35 ? PALETTE.bad : PALETTE.ink, '700', FONT, 'right');
    bar(ctx, x + 14, y + 48, w - 26, 8, unit.hp / unit.maxHp, unit.side === 'ally' ? PALETTE.good : PALETTE.bad);
    const chips = [`MOV ${Math.max(0, unit.move - unit.moved)}`, `HIT ${unit.hit}`, `${unit.damage[0]}-${unit.damage[1]} DMG`];
    if (unit.guard) chips.push('GUARD');
    if (unit.pinned) chips.push('PINNED');
    chips.forEach((chip, index) => {
      text(ctx, chip, x + 14 + index * 82, y + 78, 11, PALETTE.inkSoft, '600', MONO);
    });
    y += cardH + HUD.gap;

    // ---- orders (priced) ----
    text(ctx, 'ORDERS', x, y + 10, 11, PALETTE.inkSoft, '700');
    text(ctx, `CP ${state.cp}/${state.cpMax}`, x + w, y + 10, 11, PALETTE.gold, '700', MONO, 'right');
    y += 18;
    const rows = unit.abilities.length;
    panel(ctx, x, y, w, rows * 26 + 8);
    unit.abilities.forEach((id, index) => {
      const ability = ABILITY[id];
      const rowY = y + 8 + index * 26;
      const selected = ui.abilityId === id;
      const affordable = state.cp >= ability.cost;
      if (selected) {
        ctx.fillStyle = PALETTE.allySoft;
        ctx.fillRect(x + 4, rowY, w - 8, 24);
        ctx.fillStyle = faction.colour;
        ctx.fillRect(x + 4, rowY, 3, 24);
      }
      text(ctx, ability.name, x + 14, rowY + 16, 13, affordable ? PALETTE.ink : PALETTE.inkSoft, selected ? '700' : '400');
      const summary = fitText(ctx, ability.summary, w - 66 - 76, 10);
      text(ctx, summary, x + 76, rowY + 16, 10, PALETTE.inkSoft);
      text(ctx, `${ability.cost} CP`, x + w - 12, rowY + 16, 11, affordable ? PALETTE.gold : PALETTE.inkSoft, '700', MONO, 'right');
    });
    y += rows * 26 + 8 + HUD.gap;

    // ---- HIT breakdown ----
    const shot = ui.aim;
    text(ctx, 'HIT BREAKDOWN', x, y + 10, 11, PALETTE.inkSoft, '700');
    y += 18;
    const target = shot ? unitAt(state, shot.x, shot.y) : null;
    if (shot && target) {
      const breakdown = hitBreakdown(state, unit, target, ui.abilityId);
      panel(ctx, x, y, w, 30 + breakdown.terms.length * 18 + 34);
      text(ctx, `${ABILITY[ui.abilityId].name} → ${target.name}`, x + 12, y + 20, 12, PALETTE.ink, '700');
      // The 90% bar: the total as a fill, 90 marked, and a segment per term.
      const barY = y + 30;
      bar(ctx, x + 12, barY, w - 24, 12, breakdown.total / 100, breakdown.total >= 90 ? PALETTE.good : breakdown.total >= 60 ? PALETTE.gold : PALETTE.bad);
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(x + 12 + (w - 24) * 0.9, barY - 3, 2, 18);
      text(ctx, `HIT ${breakdown.total}%`, x + 12, barY + 28, 14, PALETTE.ink, '700', MONO);
      text(ctx, breakdown.total >= 90 ? 'HIGH' : breakdown.total >= 60 ? 'EVEN' : 'LOW', x + w - 12, barY + 28, 11, PALETTE.inkSoft, '600', MONO, 'right');
      breakdown.terms.forEach((term, index) => {
        const termY = barY + 44 + index * 18;
        text(ctx, term.label, x + 12, termY, 11, PALETTE.inkSoft);
        text(ctx, term.value > 0 ? `+${term.value}` : `${term.value}`, x + w - 12, termY, 11, term.value > 0 ? PALETTE.good : PALETTE.bad, '700', MONO, 'right');
      });
      y += 30 + breakdown.terms.length * 18 + 34 + HUD.gap;
    } else {
      panel(ctx, x, y, w, 64, PALETTE.plain);
      text(ctx, 'Aim an order at a target', x + 12, y + 26, 12, PALETTE.inkSoft);
      text(ctx, 'to see its HIT breakdown.', x + 12, y + 44, 12, PALETTE.inkSoft);
      y += 64 + HUD.gap;
    }

    // ---- log (small) ----
    const logH = 70;
    panel(ctx, x, y, w, logH, PALETTE.plain);
    state.log.slice(0, 2).forEach((entry, index) => {
      const colour = entry.tone === 'good' ? PALETTE.good : entry.tone === 'bad' ? PALETTE.bad : entry.tone === 'boss' ? PALETTE.boss : PALETTE.inkSoft;
      const lines = wrapText(ctx, entry.text, w - 20, 9.5);
      text(ctx, lines[0], x + 10, y + 20 + index * 32, 9.5, colour);
      if (lines[1]) text(ctx, lines[1], x + 10, y + 32 + index * 32, 9.5, colour);
    });
    y += logH + HUD.gap;

    // ---- boss footer ----
    const boss = state.units.find((other) => other.boss);
    if (boss) {
      const h = 64;
      const bottom = 720 - 16 - h + 16;
      panel(ctx, x, bottom, w, h, PALETTE.bossSoft);
      ctx.fillStyle = PALETTE.boss;
      ctx.fillRect(x, bottom, 5, h);
      text(ctx, BOSS.name.toUpperCase(), x + 14, bottom + 20, 12, PALETTE.boss, '700');
      text(ctx, bossPhase(boss), x + w - 12, bottom + 20, 10, PALETTE.boss, '700', MONO, 'right');
      bar(ctx, x + 14, bottom + 30, w - 26, 10, boss.hp / boss.maxHp, PALETTE.boss);
      text(ctx, `HP ${boss.hp}/${boss.maxHp}`, x + 14, bottom + 56, 11, PALETTE.ink, '700', MONO);
      text(ctx, `HIT ${boss.hit} · ${boss.damage[0]}-${boss.damage[1]} DMG`, x + w - 12, bottom + 56, 10, PALETTE.inkSoft, '600', MONO, 'right');
    } else {
      const h = 40;
      const bottom = 720 - 16 - h + 16;
      panel(ctx, x, bottom, w, h, PALETTE.plain);
      text(ctx, `ENEMY FORCE ${state.units.filter((other) => other.side === 'enemy' && other.hp > 0).length}`, x + 12, bottom + 25, 11, PALETTE.enemy, '700', MONO);
      text(ctx, state.map.objective, x + w - 12, bottom + 25, 9, PALETTE.inkSoft, '400', FONT, 'right');
    }
  }

  return { draw };
}
