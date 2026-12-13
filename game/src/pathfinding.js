// Movement ranges (Dijkstra over terrain costs) and attack-range tiles.
// Enemy-occupied tiles block; allies can be passed through but not stopped on.
import { COLS, ROWS, inBoard, key, manhattan } from './config.js';
import { terrainAt } from './map.js';
import { unitAt } from './units.js';

export function moveRange(state, unit) {
  const best = new Map();
  const start = key(unit.x, unit.y);
  best.set(start, { x: unit.x, y: unit.y, cost: 0, prev: null });
  const queue = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    if (cur.cost > best.get(key(cur.x, cur.y)).cost) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (!inBoard(x, y)) continue;
      const t = terrainAt(x, y);
      const flies = unit.cls === 'wraith';
      if (!t.passable && !flies) continue;
      const occ = unitAt(state, x, y);
      if (occ && occ.side !== unit.side) continue;
      const cost = cur.cost + (flies ? 1 : t.cost);
      if (cost > unit.move) continue;
      const k = key(x, y);
      if (!best.has(k) || cost < best.get(k).cost) {
        best.set(k, { x, y, cost, prev: key(cur.x, cur.y) });
        queue.push({ x, y, cost });
      }
    }
  }
  // Cannot end on an occupied tile (own start tile excepted).
  for (const [k, node] of [...best]) {
    const occ = unitAt(state, node.x, node.y);
    if (occ && occ.id !== unit.id) best.delete(k);
  }
  return best;
}

export function pathTo(range, x, y) {
  const path = [];
  let k = key(x, y);
  while (k && range.has(k)) {
    const node = range.get(k);
    path.unshift({ x: node.x, y: node.y });
    k = node.prev;
  }
  return path;
}

export function attackTiles(unit, fromX = unit.x, fromY = unit.y, rMin = unit.rMin, rMax = unit.rMax) {
  const tiles = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const d = Math.abs(x - fromX) + Math.abs(y - fromY);
    if (d >= rMin && d <= rMax) tiles.push({ x, y });
  }
  return tiles;
}

export function targetsInRange(state, unit, sideWanted, fromX = unit.x, fromY = unit.y, rMin = unit.rMin, rMax = unit.rMax) {
  return state.units.filter((u) => {
    if (!u.alive || u.side !== sideWanted || u.id === unit.id) return false;
    const d = Math.abs(u.x - fromX) + Math.abs(u.y - fromY);
    return d >= rMin && d <= rMax;
  });
}

export const distance = manhattan;
