// One place for every tuning number, colour and layout constant. The game draws on a fixed
// 1280x720 logical sheet and the renderer scales that sheet to the window, so nothing below
// depends on the screen size.

export const VIEW = { width: 1280, height: 720 };

/** The left column: squad card, priced orders, hit breakdown, boss footer. */
export const HUD = { width: 316, pad: 18, gap: 10 };

/** The board: 12 x 8 tiles of 78 px, filling the rest of the sheet. */
export const BOARD = { x: 332, y: 84, tile: 78, cols: 12, rows: 8 };

/** The initiative strip along the board's top edge. */
export const STRIP = { x: BOARD.x, y: 16, height: 52, chip: 88, gap: 6 };

/** Command points a round hands out for priced orders. */
export const CP_PER_ROUND = 7;

/** The simulation's fixed step, in seconds. */
export const STEP = 1 / 60;

export const PALETTE = {
  backdrop: '#e7dfcd',
  sheet: '#f7f2e6',
  panel: '#fffdf8',
  ink: '#22242c',
  inkSoft: '#6a6f7d',
  line: '#d9d2c1',
  grid: '#ddd6c6',
  plain: '#fbf7ec',
  cover: '#d6e7d2',
  ridge: '#efe0bc',
  hazard: '#f8d6c4',
  void: '#c9dfe8',
  ally: '#1f6feb',
  allySoft: '#dce8ff',
  enemy: '#e0532b',
  enemySoft: '#ffe2d5',
  boss: '#a832cd',
  bossSoft: '#f1d8fb',
  gold: '#e9a400',
  good: '#2f8a5b',
  bad: '#c3362f',
  white: '#ffffff',
  shadow: 'rgba(34, 36, 44, 0.16)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const MONO = 'Consolas, "SF Mono", ui-monospace, monospace';
