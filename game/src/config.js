// One place for every tuning number, colour and layout constant. The game draws on a fixed
// 1280x720 logical sheet and the renderer scales that sheet to the window, so nothing below
// depends on the screen size.

export const VIEW = { width: 1280, height: 720 };

/** The left column: crew card, priced orders, HIT breakdown, tide gauge, boss telegraph, seal. */
export const HUD = { width: 322, pad: 16, gap: 8 };

/** The board: 12 x 8 tiles, filling the rest of the sheet. */
export const BOARD = { x: 344, y: 88, tile: 77, cols: 12, rows: 8 };

/** The initiative strip along the board's top edge. */
export const STRIP = { x: BOARD.x, y: 20, height: 50, chip: 82, gap: 5 };

/** Command points a round hands out for priced orders. */
export const CP_PER_ROUND = 7;

/** The HIT a shot must reach to be a lethal line: it restores morale when it lands and costs
 *  double when it misses. */
export const LETHAL_LINE = 85;

/** Morale each side starts a battle with (the camp can raise the crew's). */
export const MORALE_START = 10;
export const MORALE_MAX = 14;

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
  shallow: '#d8ecf2',
  deep: '#a9d3e4',
  void: '#8fc2d8',
  sand: '#f3ead6',
  crew: '#0e7490',
  crewSoft: '#d7eef3',
  court: '#e0532b',
  courtSoft: '#ffe2d5',
  deepCourt: '#7c3aed',
  deepSoft: '#ece4fb',
  gold: '#e9a400',
  good: '#2f8a5b',
  bad: '#c3362f',
  white: '#ffffff',
  shadow: 'rgba(34, 36, 44, 0.16)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const MONO = 'Consolas, "SF Mono", ui-monospace, monospace';
