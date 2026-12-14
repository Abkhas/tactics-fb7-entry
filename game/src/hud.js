// The left column, painted on the sheet: the map header, the active unit's card, its three
// priced orders, the HIT breakdown for the aimed shot (with the lethal line at 85 marked, the
// damage band and the KILL reading), the morale pools and combo, the tide gauge, and at the
// foot either the boss telegraph or the ledger seal 14/56/36/28/28/10/24/18/24/20.

import { FONT, HUD, LETHAL_LINE, MONO, PALETTE } from './config.js';
import { ABILITY } from './abilities.js';
import { factionOf } from './factions.js';
import { bossPhase } from './boss.js';
import { hitBreakdown, shotReading } from './combat.js';
import { unitAt } from './battle.js';
import { LEDGER_TOTALS } from './campaign.js';

const SEAL = [
  LEDGER_TOTALS.classes,
  LEDGER_TOTALS.skills,
  LEDGER_TOTALS.tideCards,
  LEDGER_TOTALS.relics,
  LEDGER_TOTALS.foes,
  LEDGER_TOTALS.bosses,
  LEDGER_TOTALS.maps,
  LEDGER_TOTALS.campEvents,
  LEDGER_TOTALS.stamps,
  LEDGER_TOTALS.ranks,
].join('/');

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
  function fitText(ctx, value, maxW, size) {
    font(ctx, size);
    if (ctx.measureText(value).width <= maxW) return value;
    let cut = value;
    while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxW) cut = cut.slice(0, -1);
    return `${cut.trimEnd()}…`;
  }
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

  /** The orders panel: three priced orders, the aimed one highlighted. */
  function drawOrders(ctx, state, ui, unit, x, y, w) {
    text(ctx, 'PRICED ORDERS', x, y + 10, 10, PALETTE.inkSoft, '700');
    text(ctx, `CP ${state.cp}/${state.cpMax}`, x + w, y + 10, 11, PALETTE.gold, '700', MONO, 'right');
    y += 16;
    const rows = unit.abilities.length;
    const h = rows * 26 + 8;
    panel(ctx, x, y, w, h);
    unit.abilities.forEach((id, index) => {
      const ability = ABILITY[id];
      const rowY = y + 8 + index * 26;
      const selected = ui.abilityId === id;
      const affordable = state.cp >= ability.cost;
      if (selected) {
        ctx.fillStyle = PALETTE.crewSoft;
        ctx.fillRect(x + 4, rowY, w - 8, 24);
        ctx.fillStyle = factionOf(unit.faction).colour;
        ctx.fillRect(x + 4, rowY, 3, 24);
      }
      text(ctx, ability.name, x + 13, rowY + 16, 12.5, affordable ? PALETTE.ink : PALETTE.inkSoft, selected ? '700' : '400');
      const summary = fitText(ctx, ability.summary, w - 76 - 66, 9.5);
      text(ctx, summary, x + 76, rowY + 16, 9.5, PALETTE.inkSoft);
      text(ctx, `${ability.cost} CP`, x + w - 10, rowY + 16, 10.5, affordable ? PALETTE.gold : PALETTE.inkSoft, '700', MONO, 'right');
    });
    return y + h;
  }

  /** The HIT breakdown: one bar to 100 with the 85 lethal line ticked, HIT %, DMG, KILL, terms. */
  function drawBreakdown(ctx, state, ui, unit, x, y, w) {
    text(ctx, 'HIT BREAKDOWN', x, y + 10, 10, PALETTE.inkSoft, '700');
    y += 16;
    const aim = ui.aim;
    const target = aim ? unitAt(state, aim.x, aim.y) : null;
    if (!aim || !target || !ui.abilityId) {
      panel(ctx, x, y, w, 58, PALETTE.plain);
      text(ctx, 'Aim an order at a target', x + 12, y + 24, 11.5, PALETTE.inkSoft);
      text(ctx, 'to read HIT, DMG and KILL.', x + 12, y + 41, 11.5, PALETTE.inkSoft);
      return y + 58;
    }
    const reading = shotReading(state, unit, target, ui.abilityId);
    const terms = reading.terms;
    const h = 62 + terms.length * 16 + 14;
    panel(ctx, x, y, w, h);
    text(ctx, `${ABILITY[ui.abilityId].name} → ${fitText(ctx, target.name, 150, 11)}`, x + 12, y + 20, 11, PALETTE.ink, '700');
    const barY = y + 30;
    const barW = w - 24;
    bar(ctx, x + 12, barY, barW, 12, reading.total / 100, reading.total >= LETHAL_LINE ? PALETTE.good : reading.total >= 60 ? PALETTE.gold : PALETTE.bad);
    // The 85 lethal line, ticked and labelled.
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(x + 12 + barW * (LETHAL_LINE / 100) - 1, barY - 4, 2, 20);
    text(ctx, '85', x + 12 + barW * (LETHAL_LINE / 100), barY - 8, 8.5, PALETTE.inkSoft, '700', MONO, 'center');
    text(ctx, `HIT ${reading.total}%`, x + 12, barY + 30, 15, PALETTE.ink, '700', MONO);
    text(ctx, reading.lethal ? 'LETHAL' : reading.total >= 60 ? 'EVEN' : 'LOW', x + 104, barY + 30, 10.5, reading.lethal ? PALETTE.good : PALETTE.inkSoft, '700', MONO);
    // DMG band and KILL reading.
    text(ctx, `DMG ${reading.band[0]}-${reading.band[1]}`, x + w - 12, barY + 30, 12, PALETTE.ink, '700', MONO, 'right');
    if (reading.kill) text(ctx, 'KILL', x + w - 12, barY + 46, 10, PALETTE.bad, '800', MONO, 'right');
    else text(ctx, `HP ${target.hp}`, x + w - 12, barY + 46, 10, PALETTE.inkSoft, '600', MONO, 'right');
    terms.forEach((term, index) => {
      const termY = barY + 52 + index * 16;
      text(ctx, term.label, x + 12, termY, 10, PALETTE.inkSoft);
      text(ctx, term.value > 0 ? `+${term.value}` : `${term.value}`, x + w - 12, termY, 10, term.value > 0 ? PALETTE.good : PALETTE.bad, '700', MONO, 'right');
    });
    return y + h;
  }

  /** Two morale pools and the combo counter. */
  function drawMorale(ctx, state, x, y, w) {
    panel(ctx, x, y, w, 44, PALETTE.plain);
    text(ctx, 'MORALE', x + 10, y + 14, 9, PALETTE.inkSoft, '700');
    text(ctx, `CREW ${state.morale.ally}`, x + 10, y + 33, 11, PALETTE.crew, '700', MONO);
    bar(ctx, x + 62, y + 24, 58, 7, state.morale.ally / state.moraleMax, PALETTE.crew);
    text(ctx, `COURT ${state.morale.enemy}`, x + 130, y + 33, 11, PALETTE.court, '700', MONO);
    bar(ctx, x + 182, y + 24, 42, 7, state.morale.enemy / state.moraleMax, PALETTE.court);
    text(ctx, `COMBO ${state.combo}`, x + w - 10, y + 14, 9.5, state.combo > 0 ? PALETTE.gold : PALETTE.inkSoft, '700', MONO, 'right');
  }

  /** The tide gauge: stage name, the round's card, and how much of the board is under water. */
  function drawTide(ctx, state, x, y, w) {
    const stages = ['LOW', 'RISING', 'HIGH', 'FALLING'];
    const card = state.tide.card;
    panel(ctx, x, y, w, 40, PALETTE.shallow);
    text(ctx, `TIDE ${stages[state.tide.level] ?? 'RISING'}`, x + 10, y + 16, 10, PALETTE.crew, '800', MONO);
    text(ctx, card ? card.name : 'Calm', x + w - 10, y + 16, 10, PALETTE.ink, '700', FONT, 'right');
    text(ctx, card ? fitText(ctx, card.text, w - 20, 9) : '', x + 10, y + 31, 9, PALETTE.inkSoft);
  }

  /** The boss telegraph: the order it will land, where, and its damage band. */
  function drawTelegraph(ctx, state, x, y, w) {
    const boss = state.units.find((unit) => unit.boss && unit.hp > 0);
    const hint = state.telegraph;
    const h = 62;
    panel(ctx, x, y, w, h, PALETTE.deepSoft);
    ctx.fillStyle = PALETTE.deepCourt;
    ctx.fillRect(x, y, 5, h);
    text(ctx, (boss?.name ?? 'THE TIDELORD').toUpperCase(), x + 14, y + 18, 11, PALETTE.deepCourt, '800');
    text(ctx, boss ? bossPhase(boss) : 'THE LEDGER OPEN', x + w - 10, y + 18, 9, PALETTE.deepCourt, '700', MONO, 'right');
    if (boss) bar(ctx, x + 14, y + 25, w - 26, 8, boss.hp / boss.maxHp, PALETTE.deepCourt);
    if (hint) {
      text(ctx, `NEXT: ${hint.ability}`, x + 14, y + 45, 10.5, PALETTE.ink, '700');
      text(ctx, `(${hint.x},${hint.y}) · ${hint.band[0]}-${hint.band[1]} DMG`, x + w - 10, y + 45, 9.5, PALETTE.bad, '700', MONO, 'right');
      text(ctx, 'Read the tile before it breaks.', x + 14, y + 57, 8.5, PALETTE.inkSoft);
    }
  }

  /** The field log's last lines, filling the foot when no boss is on the board. */
  function drawLog(ctx, state, x, y, w) {
    const h = 62;
    panel(ctx, x, y, w, h, PALETTE.plain);
    text(ctx, 'FIELD LOG', x + 10, y + 14, 9, PALETTE.inkSoft, '700');
    const lines = state.log.slice(0, 3);
    if (lines.length === 0) text(ctx, 'The flats are quiet.', x + 10, y + 34, 10, PALETTE.inkSoft);
    lines.forEach((line, index) => {
      const colour = line.tone === 'good' ? PALETTE.good : line.tone === 'bad' ? PALETTE.bad : line.tone === 'boss' ? PALETTE.deepCourt : PALETTE.ink;
      text(ctx, `R${line.round} · ${fitText(ctx, line.text, w - 20, 9.5)}`, x + 10, y + 30 + index * 13, 9.5, colour);
    });
  }

  /** The seal: the ten figures of the ledger, in order. */
  function drawSeal(ctx, x, y, w) {
    panel(ctx, x, y, w, 34, PALETTE.plain);
    text(ctx, 'LEDGER SEAL', x + 10, y + 13, 8.5, PALETTE.inkSoft, '700');
    text(ctx, SEAL, x + w - 10, y + 13, 9, PALETTE.gold, '700', MONO, 'right');
    text(ctx, 'classes/skills/tides/relics/foes/bosses/maps/camp/stamps/ranks', x + 10, y + 26, 7, PALETTE.inkSoft, '400', MONO);
  }

  /** Draw the whole column for `state` and the UI's current aim (`ui`). */
  function draw(ctx, state, ui) {
    const x = HUD.pad;
    const w = HUD.width - HUD.pad * 2;
    let y = 14;

    // ---- map header ----
    text(ctx, state.map.name.toUpperCase(), x, y + 14, 15, PALETTE.ink, '700');
    text(ctx, `ROUND ${state.round}`, x + w, y + 14, 13, PALETTE.inkSoft, '600', MONO, 'right');
    y += 24;
    text(ctx, state.map.subtitle, x, y + 10, 10.5, PALETTE.inkSoft);
    y += 24;

    const unit = ui.activeUnit ?? state.units.find((entry) => entry.side === 'ally' && entry.hp > 0);
    if (!unit) return;

    // ---- unit card ----
    const cardH = 76;
    panel(ctx, x, y, w, cardH);
    const faction = factionOf(unit.faction);
    ctx.fillStyle = faction.colour;
    ctx.fillRect(x, y, 5, cardH);
    text(ctx, unit.name, x + 14, y + 21, 16, PALETTE.ink, '700');
    text(ctx, `${unit.role} · ${faction.name}`, x + 14, y + 37, 10, PALETTE.inkSoft);
    text(ctx, `HP ${unit.hp}/${unit.maxHp}`, x + w - 10, y + 21, 12, unit.hp / unit.maxHp < 0.35 ? PALETTE.bad : PALETTE.ink, '700', MONO, 'right');
    bar(ctx, x + 14, y + 44, w - 26, 7, unit.hp / unit.maxHp, unit.side === 'ally' ? PALETTE.good : PALETTE.bad);
    const chips = [`MOV ${Math.max(0, unit.move - unit.moved)}`, `HIT ${unit.hit}`, `${unit.damage[0]}-${unit.damage[1]} DMG`];
    if (unit.guard) chips.push('GUARD');
    if (unit.pinned) chips.push('PINNED');
    chips.forEach((chip, index) => text(ctx, chip, x + 14 + index * 78, y + 68, 9.5, PALETTE.inkSoft, '600', MONO));
    y += cardH + 8;

    // ---- priced orders ----
    y = drawOrders(ctx, state, ui, unit, x, y, w) + 8;

    // ---- HIT breakdown ----
    y = drawBreakdown(ctx, state, ui, unit, x, y, w) + 8;

    // ---- morale + combo ----
    drawMorale(ctx, state, x, y, w);
    y += 52;

    // ---- tide gauge ----
    drawTide(ctx, state, x, y, w);

    // ---- foot: boss telegraph, else the field log, then the seal ----
    const boss = state.units.find((other) => other.boss && other.hp > 0);
    const footY = 720 - 16 - 34 - 8 - 62;
    if (boss) drawTelegraph(ctx, state, x, footY, w);
    else drawLog(ctx, state, x, footY, w);
    drawSeal(ctx, x, 720 - 16 - 34, w);
  }

  return { draw, SEAL };
}
