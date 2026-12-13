// EMBERLINE — board geometry, palette and terrain rules in one place.
export const COLS = 12;
export const ROWS = 9;
export const TILE = 60;
export const BOARD_X = 20;
export const BOARD_Y = 86;
export const PANEL_X = 764;
export const VIEW_W = 1280;
export const VIEW_H = 720;

export const PALETTE = {
  ink: '#0d1b22', panel: '#13272f', panelEdge: '#2a4a52', parchment: '#f2e3c2',
  muted: '#9db8b4', ember: '#ffb347', emberDeep: '#e8762d', teal: '#37c8b4',
  player: '#2fd4c0', enemy: '#ff6b5e', danger: '#ff5252', gold: '#ffd166',
  moveFill: 'rgba(64,196,255,0.34)', moveEdge: 'rgba(140,225,255,0.95)',
  atkFill: 'rgba(255,82,82,0.36)', atkEdge: 'rgba(255,140,120,0.95)',
  healFill: 'rgba(120,255,170,0.34)',
};

// cost: movement points to enter. cover: hit% penalty for attackers shooting in.
// def: flat damage reduction. atk/hit: bonuses for a unit standing here.
export const TERRAIN = {
  plain:  { name: 'Meadow',    cost: 1, cover: 0,  def: 0, atk: 0, hit: 0,  passable: true },
  forest: { name: 'Pinewood',  cost: 2, cover: 20, def: 1, atk: 0, hit: 0,  passable: true },
  hill:   { name: 'High Hill', cost: 2, cover: 0,  def: 0, atk: 2, hit: 10, passable: true },
  river:  { name: 'River',     cost: 99, cover: 0, def: 0, atk: 0, hit: 0,  passable: false },
  bridge: { name: 'Bridge',    cost: 1, cover: 0,  def: 0, atk: 0, hit: 0,  passable: true },
  ford:   { name: 'Ford',      cost: 3, cover: -10, def: 0, atk: 0, hit: -10, passable: true },
  rock:   { name: 'Crag',      cost: 99, cover: 0, def: 0, atk: 0, hit: 0,  passable: false },
  brazier:{ name: 'Brazier',   cost: 1, cover: 0,  def: 1, atk: 1, hit: 5,  passable: true },
};

export const key = (x, y) => x + ',' + y;
export const inBoard = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const manhattan = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const tileCenter = (x, y) => ({ px: BOARD_X + x * TILE + TILE / 2, py: BOARD_Y + y * TILE + TILE / 2 });
