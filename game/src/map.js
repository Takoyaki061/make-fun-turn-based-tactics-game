// The Ashford Crossing map: a river split by one bridge and two fords,
// pinewoods for cover, hills for height, braziers that mend nearby keepers.
import { COLS, ROWS, TERRAIN, inBoard } from './config.js';

const GLYPH = { '.': 'plain', f: 'forest', h: 'hill', '~': 'river', B: 'bridge', ':': 'ford', r: 'rock', b: 'brazier' };

const ROWS_TEXT = [
  '.f...f~.h...',
  '..h...:..f..',
  '.f....~..f.h',
  '....rb~.f...',
  '..f...B..r..',
  '.h....~b..f.',
  '....f.~.h...',
  '..f...:..f..',
  '.h..f.~...h.',
];

export const MAP = ROWS_TEXT.map((row) => [...row].map((g) => GLYPH[g] || 'plain'));

export function terrainAt(x, y) {
  if (!inBoard(x, y)) return TERRAIN.rock;
  return TERRAIN[MAP[y][x]];
}
export function terrainNameAt(x, y) {
  if (!inBoard(x, y)) return 'Off the map';
  return TERRAIN[MAP[y][x]].name;
}
export function braziers() {
  const out = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (MAP[y][x] === 'brazier') out.push({ x, y });
  return out;
}
export function terrainBlurb(x, y) {
  const t = terrainAt(x, y);
  const bits = [];
  if (!t.passable) bits.push('impassable');
  else bits.push('move cost ' + t.cost);
  if (t.cover > 0) bits.push('cover: attackers -' + t.cover + '% hit');
  if (t.cover < 0) bits.push('exposed: attackers +' + (-t.cover) + '% hit');
  if (t.def) bits.push('+' + t.def + ' defence');
  if (t.atk) bits.push('+' + t.atk + ' attack, +' + t.hit + '% hit');
  if (MAP[y] && MAP[y][x] === 'brazier') bits.push('mends adjacent keepers +4 HP each round');
  return bits.join(' · ');
}
